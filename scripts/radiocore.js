// RadioCore: platform-neutral playback + queue + listen accounting for Radio Map.
// It talks to the platform only through a small HAL (mirrors hal.h for the ESP32 clock):
//   hal.play(id, url)        start streaming; report back with core.onPlaying() / core.onError(ERR.*)
//   hal.stop()               stop audio and release the stream
//   hal.nowPlaying(st)       show state { id, state: 'loading'|'playing'|'paused'|'stopped'|'failed', pos, len, label }
//   hal.persist(id, delta)   add { secs, plays, skips, t } to the per-station record and save it
//   hal.nowMs()              monotonic-ish wall clock in ms (listen time uses timestamps, never timer ticks)
//   hal.setTimer(ms, fn) / hal.clearTimer(h)    one-shot timer (stream start timeout)
//   hal.url(id)              stream URL for a station id
// Errors: only definitive station errors (not found, denied, geo-blocked, unplayable) auto-skip.
// Network loss, timeouts, offline, stalls: stay on the station and retry with backoff.
// BSD 2-Clause, (c) 2026 Zero Ultra Pty Ltd.
(function (root) {
    'use strict';
    const SKIP_SECS = 10, START_TIMEOUT_MS = 12000, RETRY_MIN_MS = 2000, RETRY_MAX_MS = 60000;
// same values/meaning as rc_err_t in hal.h
    const ERR = Object.freeze({
        NONE: 0, NOT_FOUND: 1, DENIED: 2, GEO: 3, UNSUPPORTED: 4,   // definitive: skip
        NETWORK: 10, TIMEOUT: 11, OFFLINE: 12, INSECURE: 13, UNKNOWN: 14
    }); // transient/unsure: stay
    const SKIPPABLE = new Set([ERR.NOT_FOUND, ERR.DENIED, ERR.GEO, ERR.UNSUPPORTED]);

    function RadioCore(hal) {
        const S = {
            list: [],
            label: '',
            fallback: () => [],
            pos: -1,
            id: -1,
            state: 'stopped',
            sess: null,
            timer: 0,
            failRun: 0,
            retry: 0,
            rtimer: 0,
            err: 0
        };
        const now = () => hal.nowMs();
        const emit = () => hal.nowPlaying({
            id: S.id,
            state: S.state,
            pos: S.pos,
            len: S.list.length,
            label: S.label,
            err: S.err,
            retryIn: S.retryIn || 0
        });
        const clearTimers = () => {
            hal.clearTimer(S.timer);
            hal.clearTimer(S.rtimer);
            S.timer = S.rtimer = 0;
        };

        function connect(id) {   // (re)open the stream for the current station, with a start timeout that only retries
            hal.clearTimer(S.timer);
            S.state = 'loading';
            S.retryIn = 0;
            S.timer = hal.setTimer(START_TIMEOUT_MS, () => {
                if (S.id === id && S.state === 'loading') core.onError(ERR.TIMEOUT);
            });
            emit();
            hal.play(id, hal.url(id));
        }

        // ---- listen accounting: timestamps only, so time in the background / with timers throttled still counts ----
        function sessPause() {
            const s = S.sess;
            if (s && s.since) {
                s.secs += (now() - s.since) / 1000;
                s.since = 0;
            }
        }

        function flush(final) {
            const s = S.sess;
            if (!s) return;
            if (s.since) {
                const t = now();
                s.secs += (t - s.since) / 1000;
                s.since = t;
            }
            const add = s.secs - s.flushed;
            s.flushed = s.secs;
            const skip = final && s.secs < SKIP_SECS && !s.failed ? 1 : 0;
            if (add > 0 || skip || final) hal.persist(s.id, {
                secs: Math.max(0, add),
                plays: 0,
                skips: skip,
                t: Math.floor(now() / 1000)
            });
            if (final) S.sess = null;
        }

        function endSession() {
            if (S.sess) flush(true);
        }

        // ---- queue ----
        function resolveQueue(id) {
            if (S.list.includes(id)) return {list: S.list, label: S.label};
            const fb = S.fallback();
            const list = fb.includes(id) ? fb : [id].concat(fb.filter(x => x !== id));
            return {list, label: 'favourites'};
        }

        function start(id) {
            endSession();
            clearTimers();
            S.id = id;
            S.retry = 0;
            S.err = ERR.NONE;
            S.sess = {id, secs: 0, flushed: 0, since: 0, failed: false};
            hal.persist(id, {secs: 0, plays: 1, skips: 0, t: Math.floor(now() / 1000)});
            connect(id);
        }

        function step(dir) {
            let list = S.list, label = S.label;
            if (!list.length) {
                list = S.fallback();
                label = 'favourites';
            }
            if (!list.length) return false;
            let pos = list.indexOf(S.id);
            if (pos < 0) pos = dir > 0 ? -1 : 0;   // not in this list: next = first, prev = last
            pos = (pos + dir + list.length) % list.length;   // wrap around at both ends
            S.list = list;
            S.label = label;
            S.pos = pos;
            start(list[pos]);
            return true;
        }

        const core = {
            // the list the user is looking at (search results, similar stations, For you, history...)
            setSource(list, label) {
                S.list = list.slice();
                S.label = label || '';
                S.pos = S.list.indexOf(S.id);
            },
            setFallback(fn) {
                S.fallback = fn;
            },   // () => [ids]: hearted first, then most listened
            playId(id) {
                const q = resolveQueue(id);
                S.list = q.list;
                S.label = q.label;
                S.pos = q.list.indexOf(id);
                S.failRun = 0;
                start(id);
            },
            next() {
                S.failRun = 0;
                return step(+1);
            },
            prev() {
                S.failRun = 0;
                return step(-1);
            },
            pause() {
                if (S.id < 0) return;
                flush(false);
                sessPause();
                clearTimers();
                hal.stop();
                S.state = 'paused';
                S.retry = 0;
                emit();
            },
            resume() {
                if (S.id < 0) return step(+1);
                clearTimers();
                S.retry = 0;
                S.err = ERR.NONE;
                if (!S.sess) S.sess = {id: S.id, secs: 0, flushed: 0, since: 0, failed: false};
                connect(S.id);
            },
            toggle() {
                S.state === 'playing' || S.state === 'loading' || S.state === 'retrying' ? core.pause() : core.resume();
            },
            stop() {
                endSession();
                clearTimers();
                hal.stop();
                S.id = -1;
                S.state = 'stopped';
                S.err = ERR.NONE;
                emit();
            },
            // ---- events from the HAL ----
            onPlaying() {
                if (S.id < 0) return;
                clearTimers();
                S.failRun = 0;
                S.retry = 0;
                S.err = ERR.NONE;
                S.state = 'playing';
                if (S.sess && !S.sess.since) S.sess.since = now();
                emit();
            },
            onStalled() {
                sessPause();
                if (S.state === 'playing') {
                    S.state = 'loading';
                    emit();
                }
            },   // buffering: never skip
            onError(code) {
                if (S.id < 0 || S.state === 'paused') return;
                clearTimers();
                sessPause();
                S.err = code;
                if (SKIPPABLE.has(code)) {   // definitive: this station is gone / denied / geo-locked / unplayable
                    if (S.sess) S.sess.failed = true;
                    S.state = 'failed';
                    emit();
                    if (++S.failRun < Math.min(S.list.length, 25)) {
                        const run = S.failRun;
                        step(+1);
                        S.failRun = run;
                    }   // stop after a lap of dead stations
                    else {
                        endSession();
                        hal.stop();
                    }
                    return;
                }
                hal.stop();
                if (code === ERR.INSECURE) {
                    S.state = 'failed';
                    emit();
                    return;
                }   // can never play here; wait for the user (no skip, no retry)
                // transient or unsure: stay on this station, retry with exponential backoff
                const wait = Math.min(RETRY_MAX_MS, RETRY_MIN_MS * Math.pow(2, S.retry++));
                S.retryIn = wait;
                S.state = 'retrying';
                emit();
                const id = S.id;
                S.rtimer = hal.setTimer(wait, () => {
                    if (S.id === id && S.state === 'retrying') connect(id);
                });
            },
            onOnline() {
                if (S.state === 'retrying') {
                    clearTimers();
                    S.retry = 0;
                    connect(S.id);
                }
            },   // network back: reconnect now
            onVisible() {
                if (S.state === 'retrying') {
                    clearTimers();
                    connect(S.id);
                }
            },
            onHidden() {
                flush(false);
            },   // app going to background: save what we have
            tick() {
                flush(false);
            },       // optional periodic save; accounting itself never depends on it
            inQueue(id) {
                return S.list.includes(id);
            },
            list() {
                return S.list.slice();
            },
            get state() {
                return {
                    id: S.id,
                    state: S.state,
                    pos: S.pos,
                    len: S.list.length,
                    label: S.label,
                    failRun: S.failRun,
                    err: S.err,
                    retry: S.retry
                };
            },
        };
        return core;
    }

    RadioCore.ERR = ERR;
    RadioCore.SKIPPABLE = SKIPPABLE;
    root.RadioCore = RadioCore;
})(typeof window !== 'undefined' ? window : globalThis);
