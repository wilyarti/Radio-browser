// Radio Map live system & decoder console overlay (mirrors ESP32 / Android SystemLog console)
(function () {
    const MAX = 500;
    const entries = [];
    let modal = null, pre = null, activeFilter = 'ALL';

    function fmtTime(d) {
        const p = (n, l = 2) => String(n).padStart(l, '0');
        return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' + p(d.getMilliseconds(), 3);
    }

    function matches(e, f) {
        if (!f || f === 'ALL') return true;
        if (f === 'DEC') return e.level === 'D' || e.tag === 'DEC' || e.tag === 'ICY' || e.tag === 'WASM';
        if (f === 'NET') return e.tag === 'NET' || e.tag === 'PLAY' || e.tag === 'HLS';
        if (f === 'ERR') return e.level === 'E' || e.level === 'W';
        return true;
    }

    function colorFor(e) {
        if (e.level === 'E') return '#ff6b6b';
        if (e.level === 'W') return '#ffb84d';
        if (e.level === 'D' || e.tag === 'DEC' || e.tag === 'WASM') return '#3fe0c5';
        if (e.tag === 'ICY') return '#93c5fd';
        return '#d6dce8';
    }

    function push(level, tag, msg) {
        const line = '[' + fmtTime(new Date()) + '] [' + level + '/' + tag + '] ' + String(msg);
        const e = { level, tag, msg: String(msg), line };
        entries.push(e);
        if (entries.length > MAX) entries.shift();
        if (modal && modal.classList.contains('open') && pre && matches(e, activeFilter)) {
            const div = document.createElement('div');
            div.style.color = colorFor(e);
            div.textContent = e.line;
            pre.appendChild(div);
            while (pre.childNodes.length > MAX) pre.removeChild(pre.firstChild);
            pre.scrollTop = pre.scrollHeight;
        }
    }

    // Hook console.warn / console.error / console.debug for radiomap messages
    const origWarn = console.warn.bind(console);
    const origErr = console.error.bind(console);
    const origDbg = console.debug.bind(console);
    const joinArgs = args => args.map(a => {
        if (a instanceof Error) return a.name + ': ' + a.message;
        if (typeof a === 'object' && a !== null) {
            try { return JSON.stringify(a); } catch { return String(a); }
        }
        return String(a);
    }).join(' ');

    console.warn = function (...a) {
        push('W', 'SYS', joinArgs(a));
        return origWarn(...a);
    };
    console.error = function (...a) {
        push('E', 'SYS', joinArgs(a));
        return origErr(...a);
    };
    console.debug = function (...a) {
        const s = joinArgs(a);
        if (s.includes('radiomap:') || s.includes('audio_engine')) {
            push('D', 'DEC', s.replace(/^radiomap:\s*/, ''));
        }
        return origDbg(...a);
    };
    window.addEventListener('error', ev => {
        push('E', 'SYS', (ev.message || 'Uncaught error') + (ev.filename ? ' @ ' + ev.filename + ':' + ev.lineno : ''));
    });
    window.addEventListener('unhandledrejection', ev => {
        const r = ev.reason;
        push('E', 'SYS', 'Unhandled rejection: ' + (r && r.message ? r.message : String(r)));
    });

    function renderAll() {
        if (!pre) return;
        pre.textContent = '';
        let count = 0;
        for (const e of entries) {
            if (!matches(e, activeFilter)) continue;
            const div = document.createElement('div');
            div.style.color = colorFor(e);
            div.textContent = e.line;
            pre.appendChild(div);
            count++;
        }
        if (!count) {
            const div = document.createElement('div');
            div.style.color = '#8a93a6';
            div.textContent = '(no log entries yet — play a station to see decoder output)';
            pre.appendChild(div);
        }
        pre.scrollTop = pre.scrollHeight;
    }

    function ensureModal() {
        if (modal) return;
        if (!document.getElementById('rm-console-style')) {
            const st = document.createElement('style');
            st.id = 'rm-console-style';
            st.textContent = `
#rm-console-ov{position:fixed;inset:0;z-index:40;background:rgba(6,8,12,.72);backdrop-filter:blur(6px);display:none;align-items:center;justify-content:center;padding:12px}
#rm-console-ov.open{display:flex}
#rm-console-box{width:min(680px,96vw);max-height:84vh;background:#0d0f14;border:1px solid #2a303c;border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px;color:#e8ebf1;box-shadow:0 18px 48px rgba(0,0,0,.6)}
#rm-console-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;font:700 14px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace}
#rm-console-flt{display:flex;gap:6px;flex-wrap:wrap}
.rmc-btn{background:#1f2430;color:#e8ebf1;border:1px solid #2a303c;border-radius:14px;padding:5px 11px;font:600 12px/1 system-ui,sans-serif;cursor:pointer}
.rmc-btn.on{background:#ffb84d;color:#1b1404;border-color:#ffb84d}
#rm-console-log{flex:1;min-height:260px;max-height:56vh;overflow:auto;background:#07090d;border:1px solid #1f2532;border-radius:10px;padding:8px 10px;font:11.5px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;word-break:break-word;user-select:text;-webkit-user-select:text}
#rm-console-ft{display:flex;justify-content:flex-end;gap:8px}`;
            document.head.appendChild(st);
        }
        modal = document.createElement('div');
        modal.id = 'rm-console-ov';
        modal.innerHTML =
            '<div id="rm-console-box">' +
            '  <div id="rm-console-hd"><span>&gt;_ System &amp; Decoder Console</span><button type="button" class="rmc-btn" id="rmc-close">✕</button></div>' +
            '  <div id="rm-console-flt">' +
            '    <button type="button" class="rmc-btn on" data-f="ALL">All</button>' +
            '    <button type="button" class="rmc-btn" data-f="DEC">Decoder</button>' +
            '    <button type="button" class="rmc-btn" data-f="NET">Net/Play</button>' +
            '    <button type="button" class="rmc-btn" data-f="ERR">Errors</button>' +
            '  </div>' +
            '  <div id="rm-console-log"></div>' +
            '  <div id="rm-console-ft">' +
            '    <button type="button" class="rmc-btn" id="rmc-clear">Clear</button>' +
            '    <button type="button" class="rmc-btn on" id="rmc-copy">Copy Log</button>' +
            '  </div>' +
            '</div>';
        modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
        document.body.appendChild(modal);
        pre = modal.querySelector('#rm-console-log');
        modal.querySelector('#rmc-close').addEventListener('click', () => modal.classList.remove('open'));
        modal.querySelector('#rmc-clear').addEventListener('click', () => { entries.length = 0; renderAll(); });
        modal.querySelector('#rmc-copy').addEventListener('click', () => {
            const btn = modal.querySelector('#rmc-copy');
            const text = entries.filter(e => matches(e, activeFilter)).map(e => e.line).join('\n');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(() => {
                    btn.textContent = 'Copied!';
                    setTimeout(() => { btn.textContent = 'Copy Log'; }, 1200);
                }).catch(() => {});
            }
        });
        modal.querySelectorAll('#rm-console-flt .rmc-btn').forEach(b => {
            b.addEventListener('click', () => {
                activeFilter = b.dataset.f || 'ALL';
                modal.querySelectorAll('#rm-console-flt .rmc-btn').forEach(x => x.classList.toggle('on', x === b));
                renderAll();
            });
        });
    }

    function open() {
        ensureModal();
        modal.classList.add('open');
        renderAll();
    }

    document.addEventListener('DOMContentLoaded', () => {
        const btn = document.getElementById('nlog');
        if (btn) btn.addEventListener('click', open);
    });

    window.SysLog = {
        i: (tag, msg) => push('I', tag, msg),
        d: (tag, msg) => push('D', tag, msg),
        w: (tag, msg) => push('W', tag, msg),
        e: (tag, msg) => push('E', tag, msg),
        open
    };
    push('I', 'SYS', 'RadioMap Web console ready (build ' + (window.RM_V || 'dev') + ')');
})();
