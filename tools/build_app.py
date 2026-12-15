"""Builds index.html from the parts in src/ and refreshes files.json.

The app ships as one index.html (it also has to run as a single page inside Claude), but it is
written in small parts: src/styles/*.css and src/js/**/*.js, joined in the order of src/order.txt
into the template src/index.html (@@STYLES@@ and @@SCRIPTS@@ mark where they go).

The script parts are pieces of one script: they share one scope, inside one { 'use strict'; ... }
block, so a part can use anything declared in a part above it, and code that runs at load time
must come after what it uses.

files.json lists every file the app can load with a short hash, so the service worker caches
each version once and the app notices when a new version is out.

  python3 tools/build_app.py           build index.html and files.json
  python3 tools/build_app.py --check   fail when index.html or files.json are out of date
"""
import hashlib
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')

# never loaded by the app: sources, tooling, docs, and the Champions files the app reads from GitHub
SKIP_DIRS = ('src/', 'tools/', 'tests/', '.github/', '.claude/')
SKIP_FILES = {'files.json', 'README.md', 'CLAUDE.md', '.gitignore', '.nojekyll',
              'data/champions.json', 'data/champions-game.json'}


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def parts():
    css, js = [], []
    for line in read(os.path.join(SRC, 'order.txt')).splitlines():
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        if not os.path.isfile(os.path.join(SRC, line)):
            sys.exit(f'src/order.txt names {line}, which does not exist')
        (css if line.endswith('.css') else js).append(line)
    listed = set(css + js)
    for base in ('styles', 'js'):
        for d, _, files in os.walk(os.path.join(SRC, base)):
            for f in files:
                rel = os.path.relpath(os.path.join(d, f), SRC).replace(os.sep, '/')
                if rel not in listed:
                    sys.exit(f'{rel} is not in src/order.txt')
    return css, js


TOP_NAME = re.compile(r'^(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)', re.M)


def check_names(js):
    """All script parts share one scope, so a name declared twice breaks the page at load time ("already
    been declared") and the message does not say where. Say it here, with both files."""
    seen = {}
    for name in js:
        for m in TOP_NAME.finditer(read(os.path.join(SRC, name))):
            n = m.group(1)
            if n in seen:
                sys.exit(f'{n} is declared in both {seen[n]} and {name}; all script parts share one scope')
            seen[n] = name


def build_page():
    css, js = parts()
    check_names(js)
    join = lambda names: ''.join(read(os.path.join(SRC, n)) for n in names).rstrip('\n')
    page = read(os.path.join(SRC, 'index.html'))
    for mark in ('@@STYLES@@', '@@SCRIPTS@@'):
        if page.count(mark) != 1:
            sys.exit(f'src/index.html needs {mark} exactly once')
    return page.replace('@@STYLES@@', join(css)).replace('@@SCRIPTS@@', join(js))


def app_files():
    out = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=ROOT,
                         capture_output=True, text=True, check=True).stdout.split('\n')
    return sorted(p for p in out if p and p not in SKIP_FILES and not p.startswith(SKIP_DIRS)
                  and os.path.isfile(os.path.join(ROOT, p)))


def build_files(page):
    f, s = {}, {}
    for p in app_files():
        data = page.encode('utf-8') if p == 'index.html' else open(os.path.join(ROOT, p), 'rb').read()
        f[p] = hashlib.sha1(data).hexdigest()[:10]
        s[p] = len(data)
    v = hashlib.sha1(''.join(f'{p}:{h}\n' for p, h in f.items()).encode()).hexdigest()[:10]
    return json.dumps({'v': v, 'f': f, 's': s}, separators=(',', ':'))


def main():
    check = '--check' in sys.argv
    page = build_page()
    files = build_files(page)
    targets = {'index.html': page, 'files.json': files}
    stale = []
    for name, text in targets.items():
        path = os.path.join(ROOT, name)
        old = read(path) if os.path.exists(path) else None
        if name == 'files.json' and old:
            # the version only matters when a file changed: compare the lists, not the order
            same = json.loads(old).get('f') == json.loads(text)['f']
        else:
            same = old == text
        if same:
            continue
        stale.append(name)
        if not check:
            with open(path, 'w', encoding='utf-8', newline='\n') as fh:
                fh.write(text)
    if check:
        if stale:
            sys.exit(f'Out of date: {", ".join(stale)}. Run python3 tools/build_app.py and commit the result.')
        print('index.html and files.json are up to date.')
    else:
        print('Updated ' + ', '.join(stale) if stale else 'Nothing to update.')


if __name__ == '__main__':
    main()
