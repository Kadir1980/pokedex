"""Packs the walking sprites of the Battle Frontier's fights: img/walk/<pokemon id>.webp and data/walk.json.

They come from PMDCollab/SpriteCollab (https://github.com/PMDCollab/SpriteCollab, CC BY-NC 4.0; every artist is listed in
data/walk-credits.json and named on the About page). Changed here: trimmed, packed into one sheet per Pokémon.

  git clone --depth 1 --filter=blob:none --no-checkout https://github.com/PMDCollab/SpriteCollab.git SC
  (check out sprite/*/ and portrait/*/)
  python3 tools/walk/build_walk.py SC [new]        (new: only those that are not in data/walk.json yet; all of them take 20 minutes)

A sheet starts with the 40 x 40 portrait, below it the animations: one column per frame, one row per direction (from
down against the clock; a single row where all look the same). data/walk.json:
  mon      id -> 'shadow|height|anim|anim|...' in the order of ANIMS; an anim is empty (missing), a number (the same as
           that one) or 'y,cell width,cell height,columns,rows,frame that hits,durations(.),feet x.y of each row(.)';
           durations are in 60ths of a second
  shiny    id -> 'from>to from>to ...' colours of the shiny form
data/walk-credits.json is the list of everybody who drew them.
"""
import io, json, os, re, sys, xml.etree.ElementTree as ET
from multiprocessing import Pool
from PIL import Image

SC = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'img', 'walk')
ANIMS = [('idle', ['Idle', 'Walk']), ('walk', ['Walk']), ('hit', ['Attack', 'Strike']), ('cast', ['Shoot', 'Charge', 'Attack']), ('hurt', ['Hurt']), ('sleep', ['Sleep', 'EventSleep']), ('faint', ['Faint'])]
CORE = json.load(open(os.path.join(ROOT, 'data', 'core.json'), encoding='utf-8'))
TRACK = json.load(open(os.path.join(SC, 'tracker.json'), encoding='utf-8'))
# the names of forms: the app's -> the collection's
# Mega Evolutions only for those a trainer of the Battle Frontier brings along
MEGAS = {448, 282, 475}
WORD = {'alolan': 'alola', 'galarian': 'galar', 'hisuian': 'hisui', 'paldean': 'paldea'}


def folder(pid, sid, label):
    if pid < 10000:
        return '%04d' % pid
    t = TRACK.get('%04d' % sid)
    if not t or (re.match(r'(mega|primal|stellar)', label, re.I) and not (label == 'Mega' and sid in MEGAS)):
        return None
    want = [WORD.get(w, w) for w in re.split(r'[^a-z]+', label.lower()) if w]
    for k, v in t['subgroups'].items():
        have = [w for w in re.split(r'[^a-z]+', v['name'].lower()) if w]
        if have and all(w in want for w in have) and os.path.exists(f'{SC}/sprite/%04d/{k}/Walk-Anim.png' % sid):
            return '%04d/%s' % (sid, k)
    return None


def build(job):
    pid, path = job
    d = f'{SC}/sprite/{path}/'
    if not os.path.exists(d + 'Walk-Anim.png') or not os.path.exists(d + 'AnimData.xml'):
        return pid, None, None, set()
    x = ET.parse(d + 'AnimData.xml').getroot()
    A = {a.findtext('Name'): a for a in x.find('Anims')}

    def real(name):
        for _ in range(5):
            if name in A and A[name].find('CopyOf') is not None:
                name = A[name].findtext('CopyOf')
        return name if name in A and os.path.exists(d + name + '-Anim.png') else None

    sheets, spec, seen, tall = [], [], {}, 20
    for i, (key, names) in enumerate(ANIMS):
        r = next((q for q in map(real, names) if q), None)
        if not r:
            spec.append('')
            continue
        if r in seen:
            spec.append(str(seen[r]))
            continue
        e = A[r]
        fw, fh = int(e.findtext('FrameWidth')), int(e.findtext('FrameHeight'))
        im = Image.open(d + r + '-Anim.png').convert('RGBA')
        dur = [int(q.text) for q in e.find('Durations')]
        cols, rows = min(im.width // fw, len(dur)), max(1, im.height // fh)
        if not cols:
            spec.append('')
            continue
        try:
            sh = Image.open(d + r + '-Shadow.png').convert('RGBA')
        except OSError:
            sh = None
        box = None
        feet = []
        for row in range(rows):
            ax, ay = fw / 2, fh / 2 + 4
            if sh and sh.height >= (row + 1) * fh:
                s0 = sh.crop((0, row * fh, fw, row * fh + fh)).load()
                w = [(a, b) for b in range(fh) for a in range(fw) if s0[a, b][3] and s0[a, b][:3] == (255, 255, 255)]
                if w:
                    ax, ay = sum(a for a, _ in w) / len(w) + .5, sum(b for _, b in w) / len(w) + .5
            feet.append((ax, ay))
            for c in range(cols):
                b = im.crop((c * fw, row * fh, c * fw + fw, row * fh + fh)).getbbox()
                if b:
                    box = b if not box else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
        if not box:
            spec.append('')
            continue
        w, h = box[2] - box[0], box[3] - box[1]
        s = Image.new('RGBA', (w * cols, h * rows))
        for row in range(rows):
            for c in range(cols):
                s.paste(im.crop((c * fw + box[0], row * fh + box[1], c * fw + box[2], row * fh + box[3])), (c * w, row * h))
        if key == 'idle':
            f = s.crop((0, 0, w, h)).getbbox()
            tall = f[3] - f[1] if f else 20
        seen[r] = i
        hit = int(e.findtext('HitFrame') or cols // 2)
        spec.append([w, h, cols, rows, hit, '.'.join(map(str, dur[:cols])), '.'.join(str(round(v)) for a, b in feet for v in (a - box[0], b - box[1]))])
        sheets.append((s, len(spec) - 1))
    if not sheets:
        return pid, None, None, set()
    W = max([40] + [s.width for s, _ in sheets])
    sheet = Image.new('RGBA', (W, 40 + sum(s.height for s, _ in sheets)))
    p = f'{SC}/portrait/{path}/Normal.png'
    if not os.path.exists(p):
        p = f'{SC}/portrait/{path[:4]}/Normal.png'
    if os.path.exists(p):
        sheet.paste(Image.open(p).convert('RGBA').crop((0, 0, 40, 40)), (0, 0))
    y = 40
    for s, i in sheets:
        sheet.paste(s, (0, y))
        spec[i] = ','.join(map(str, [y] + spec[i]))
        y += s.height
    sheet.save(f'{OUT}/{pid}.webp', lossless=True, quality=100, method=6)
    # the colours of the shiny one, where it is the same drawing
    shiny = None
    q = d + '0000/0001/Walk-Anim.png'
    if len(path) == 4 and os.path.exists(q):
        a, b = Image.open(d + 'Walk-Anim.png').convert('RGBA'), Image.open(q).convert('RGBA')
        if a.size == b.size:
            m, bad, n = {}, 0, 0
            A8, B8 = a.tobytes(), b.tobytes()
            for i in range(0, len(A8), 4):
                u, v = tuple(A8[i:i + 4]), tuple(B8[i:i + 4])
                if u[3] and v[3]:
                    n += 1
                    k = m.setdefault(u[:3], {})
                    k[v[:3]] = k.get(v[:3], 0) + 1
            best = {u: max(k, key=k.get) for u, k in m.items()}
            bad = sum(sum(k.values()) - k[best[u]] for u, k in m.items())
            if n and bad / n < 0.04:
                h6 = lambda c: '%02x%02x%02x' % c
                shiny = ' '.join(f'{h6(u)}>{h6(v)}' for u, v in best.items() if u != v)
    ids = set()
    for f in (d + 'credits.txt', f'{SC}/portrait/{path}/credits.txt'):
        if os.path.exists(f):
            for l in open(f, encoding='utf-8', errors='replace'):
                c = l.split('\t')
                if len(c) > 1 and c[1]:
                    ids.add(c[1])
    return pid, '|'.join([x.findtext('ShadowSize') or '1', str(tall)] + spec), shiny, ids


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    jobs = [(m[0], f) for m in CORE['mon'] for f in [folder(m[0], m[1], str(m[3]))] if f]
    mon, shiny, ids, miss = {}, {}, set(), []
    old, known = {}, []
    if 'new' in sys.argv[2:]:
        old = json.load(open(os.path.join(ROOT, 'data', 'walk.json'), encoding='utf-8'))
        known = json.load(open(os.path.join(ROOT, 'data', 'walk-credits.json'), encoding='utf-8'))
        mon.update({int(k): v for k, v in old['mon'].items()})
        shiny.update({int(k): v for k, v in old['shiny'].items()})
        jobs = [j for j in jobs if j[0] not in mon]
    with Pool() as p:
        for pid, spec, sh, who in p.imap_unordered(build, jobs, 8):
            if not spec:
                miss.append(pid)
                continue
            mon[pid] = spec
            ids |= who
            if sh:
                shiny[pid] = sh
    names = {}
    for l in open(f'{SC}/credit_names.txt', encoding='utf-8', errors='replace').read().split('\n')[1:]:
        c = l.split('\t')
        if len(c) > 1:
            names[c[1]] = c[0]
    artists = sorted(({names.get(i) or ('' if i.startswith('<@') else i) for i in ids} | set(known)) - {'', 'CHUNSOFT'}, key=str.lower)
    out = {'mon': dict(sorted(mon.items())), 'shiny': dict(sorted(shiny.items()))}
    json.dump(artists, open(os.path.join(ROOT, 'data', 'walk-credits.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    json.dump(out, open(os.path.join(ROOT, 'data', 'walk.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(mon), 'packed,', len(shiny), 'shiny,', len(artists), 'artists, missing', sorted(miss))
