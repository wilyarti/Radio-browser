#!/usr/bin/env python3
"""Build trending.json from Sentry's listen_s metric (stdlib only).

Reads SENTRY_READ_TOKEN (a read-only internal-integration token) from the environment,
asks the org-level events endpoint for listen seconds per station over 24h and 7d,
and writes trending.json only when the ranking changed.
usage: trending.py [out.json]      (env SENTRY_READ_TOKEN)
"""
import json, os, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

ORG = 'zero-ultra-pty-ltd'
URL = 'https://sentry.io/api/0/organizations/%s/events/' % ORG
# Listening recorded before test traffic was tagged (test=1) can't be told apart from real listening: ignore it.
NOT_BEFORE = '2026-12-02T04:18:00Z'
WINDOWS = {'24h': timedelta(hours=24), '7d': timedelta(days=7)}
KEEP = 50
FIELDS = ['station_uuid', 'station_name', 'language', 'country', 'sum(value)', 'count_unique(sentry.trace_id)']
QUERY = 'metric.name:listen_s !test:1 !station_uuid:""'


def iso(d):
    return d.strftime('%Y-%m-%dT%H:%M:%S')


def fetch(token, start, end):
    qs = urllib.parse.urlencode([('dataset', 'tracemetrics'), ('start', iso(start)), ('end', iso(end)), ('query', QUERY),
                                 ('sort', '-sum(value)'), ('per_page', 100)] + [('field', f) for f in FIELDS])
    req = urllib.request.Request(URL + '?' + qs, headers={'Authorization': 'Bearer ' + token})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r).get('data') or []


def rank(rows):
    by = {}
    for r in rows:
        u = r.get('station_uuid')
        s = r.get('sum(value)') or 0
        if not u or s < 1:
            continue
        o = by.setdefault(u, {'uuid': u, 'name': '', 'language': '', 'country': '', 'listen_s': 0.0, 'sessions': 0})
        for k in ('name', 'language', 'country'):
            if not o[k]:
                o[k] = r.get('station_' + k if k == 'name' else k) or ''
        o['listen_s'] += s
        o['sessions'] += int(r.get('count_unique(sentry.trace_id)') or 0)
    out = sorted(by.values(), key=lambda o: (-o['listen_s'], o['uuid']))[:KEEP]
    for o in out:
        o['listen_s'] = int(round(o['listen_s']))
    return out


def build(token, now=None):
    now = now or datetime.now(timezone.utc).replace(microsecond=0)
    floor = datetime.strptime(NOT_BEFORE, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc) if NOT_BEFORE else None
    wins = {}
    for name, span in WINDOWS.items():
        start = now - span
        if floor and floor > start:
            start = floor
        wins[name] = rank(fetch(token, start, now) if start < now else [])
    return {'generated': now.strftime('%Y-%m-%dT%H:%M:%SZ'), 'since': NOT_BEFORE or None, 'windows': wins}


def same(a, b):
    strip = lambda d: {k: v for k, v in (d or {}).items() if k != 'generated'}
    return strip(a) == strip(b)


def main(argv):
    token = os.environ.get('SENTRY_READ_TOKEN', '')
    if not token:
        sys.exit('SENTRY_READ_TOKEN is not set')
    out = argv[1] if len(argv) > 1 else 'trending.json'
    new = build(token)
    try:
        with open(out) as f:
            old = json.load(f)
    except (OSError, ValueError):
        old = None
    if same(old, new):
        print('trending.json unchanged')
        return 0
    with open(out, 'w') as f:
        json.dump(new, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('wrote %s: %s' % (out, ', '.join('%s=%d' % (k, len(v)) for k, v in new['windows'].items())))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
