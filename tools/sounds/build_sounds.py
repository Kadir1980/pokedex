"""Cut, normalise and encode the battle sounds (all CC0) into the app's snd/ folder.
usage: python3 -I build_sounds.py DOWNLOADS_DIR OUT_DIR"""
import json, os, subprocess, sys
import numpy as np
DL, OUT = sys.argv[1], sys.argv[2]
SR = 44100
C150 = '/oga/150-combat-sound-effects/150gameeffectsounds/'
M = C150 + '04_magic_spells/'
K = '/kenney-oga/'
KUI = K + 'interface-sounds/kenney_interfaceSounds/Audio/'
KJ = K + '85-short-music-jingles/jingleSounds_Kenney/OGG/jingles_HIT/'
KR = K + '50-rpg-sound-effects/RPGsounds_Kenney/OGG/'
BFH = '/oga-10/75-cc0-breaking-falling-hit-sfx/sfx_breaking_and_falling/'
def mel(n): return C150 + '01_combat_melee/' + n
# key: (source, options). start: seconds, 'onset' or 'peak-X'; dur: seconds; fade: fade-out; fin: fade-in; rev: reversed (the first dur seconds, played backwards)
SPEC = {
    'throw': ('/oga-9/air-woosh-move/air_move.wav', dict(start='peak-0.26', dur=0.6, fade=0.2, fin=0.05)),
    'whoosh': ('/oga-9/air-woosh-move/air_move.wav', dict(start='peak-0.13', dur=0.42, fade=0.16, fin=0.03)),
    'pop': ('/oga-11/3-pop-sounds/3pops/3pops/pop1.ogg', dict(start='onset', dur=0.22, fade=0.06)),
    'sparkle': (M + 'Healing Spell Impact 9_s08.wav', dict(start='onset', dur=0.95, fade=0.45)),
    'recall': (M + 'Healing Spell Impact 10_s08.wav', dict(start='onset', dur=0.62, rev=True, fin=0.12, fade=0.02)),
    'down': (M + 'Healing Spell Impact 12_s08.wav', dict(start='onset', dur=0.7, rev=True, fin=0.15, fade=0.02)),
    'buff': (M + 'Healing Spell Impact 15_s08.wav', dict(start='onset', dur=1.1, fade=0.5)),
    'heal': (M + 'Healing Spell Impact 10_s08.wav', dict(start='onset', dur=1.0, fade=0.4)),
    'change': (M + 'Healing Spell Impact 11_s08.wav', dict(start='onset', dur=1.9, fade=0.7)),
    'hit1': (mel('impact_punch_medium_000_48kHz_16bit_0.36s_bd322da3_s02.wav'), dict(start='onset', dur=0.36, fade=0.14)),
    'hit2': (mel('impact_punch_medium_001_48kHz_16bit_0.35s_bfeb7339_s02.wav'), dict(start='onset', dur=0.36, fade=0.14)),
    'hit3': (mel('impact_punch_medium_003_48kHz_16bit_0.36s_a434f34d_s02.wav'), dict(start='onset', dur=0.36, fade=0.14)),
    'hith1': (mel('impact_punch_heavy_000_48kHz_16bit_0.65s_8fb58ba7_s02.wav'), dict(start='onset', dur=0.5, fade=0.2)),
    'hith2': (mel('impact_punch_heavy_002_48kHz_16bit_0.46s_565485a1_s02.wav'), dict(start='onset', dur=0.46, fade=0.18)),
    'hith3': (mel('impact_punch_heavy_004_48kHz_16bit_0.54s_b437d453_s02.wav'), dict(start='onset', dur=0.5, fade=0.2)),
    'boom': (C150 + '03_explosions_destruction/low_frequency_explosion_001_48kHz_16bit_1s_a63b8c61_s04.wav', dict(start='onset', dur=0.7, fade=0.35)),
    'blast': (C150 + '03_explosions_destruction/explosion_crunch_000_48kHz_16bit_0.78s_e875be4e_s04.wav', dict(start='onset', dur=0.75, fade=0.3)),
    'crack': (KR + 'chop.ogg', dict(start='onset', dur=0.22, fade=0.08)),
    'thud': (BFH + 'bfh1_hit_06.ogg', dict(start='onset', dur=0.5, fade=0.2)),
    'rock': (BFH + 'bfh1_rock_breaking_01.ogg', dict(start='onset', dur=0.6, fade=0.25)),
    'metal': (KR + 'metalPot3.ogg', dict(start='onset', dur=0.75, fade=0.3)),
    'slash': (KR + 'knifeSlice2.ogg', dict(start='onset', dur=0.42, fade=0.12)),
    'slime': (mel('slime_000_48kHz_16bit_0.5s_691d3d6e_s04.wav'), dict(start='onset', dur=0.5, fade=0.15)),
    'fire': (M + 'Fire Spell Impact 4_s06.wav', dict(start='peak-0.1', dur=1.2, fade=0.5, fin=0.02)),
    'water': (M + 'Water Spell Impact 4_s06.wav', dict(start='peak-0.1', dur=1.2, fade=0.5, fin=0.02)),
    'elec': (M + 'Lightning Spell Impact 1_s06.wav', dict(start='peak-0.1', dur=1.3, fade=0.55, fin=0.02)),
    'ice': (M + 'Ice Spell Impact 5_s06.wav', dict(start='peak-0.1', dur=1.0, fade=0.45, fin=0.02)),
    'grass': (M + 'Plant Spell Impact 1_s07.wav', dict(start='peak-0.1', dur=1.2, fade=0.5, fin=0.02)),
    'earth': (M + 'Earth Spell Impact 4_s07.wav', dict(start='peak-0.1', dur=1.2, fade=0.5, fin=0.02)),
    'wind': (M + 'Wind Spell Impact 5_s07.wav', dict(start='peak-0.1', dur=1.2, fade=0.5, fin=0.02)),
    'psychic': (M + 'Healing Spell Impact 13_s08.wav', dict(start='peak-0.1', dur=1.2, fade=0.5, fin=0.02)),
    'fairy': (M + 'Healing Spell Impact 14_s08.wav', dict(start='peak-0.1', dur=1.1, fade=0.5, fin=0.02)),
    'rain': (M + 'Water Spell Impact 3_s06.wav', dict(start='onset', dur=1.7, fade=0.7, fin=0.1)),
    'sun': (M + 'Healing Spell Impact 1_s08.wav', dict(start='onset', dur=1.7, fade=0.7, fin=0.1)),
    'sand': (M + 'Wind Spell Impact 2_s07.wav', dict(start='onset', dur=1.7, fade=0.7, fin=0.1)),
    'snow': (M + 'Ice Spell Impact 2_s06.wav', dict(start='onset', dur=1.7, fade=0.7, fin=0.1)),
    'ping': (KUI + 'glass_002.ogg', dict(start='onset', dur=0.2, fade=0.05)),
    'ding': (KUI + 'glass_004.ogg', dict(start='onset', dur=0.7, fade=0.2)),
    'click': (KUI + 'click_002.ogg', dict(start=0, dur=0.09, fade=0.02)),
    'toggle': (KUI + 'toggle_002.ogg', dict(start='onset', dur=0.14, fade=0.03)),
    'start': (KJ + 'jingles_HIT03.ogg', dict(start='onset', dur=0.9, fade=0.1)),
    'win': (KJ + 'jingles_HIT11.ogg', dict(start='onset', dur=1.1, fade=0.15)),
    'lose': (KJ + 'jingles_HIT15.ogg', dict(start='onset', dur=1.3, fade=0.15)),
}
def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)
def envelope(x, win=256):
    win = max(1, min(win, len(x) // 4))
    k = np.ones(win) / win
    return np.convolve(np.abs(x), k, mode='same')
report = {}
for key, (src, o) in SPEC.items():
    x = load(DL + src)
    env = envelope(x)
    on = int(np.argmax(env > env.max() * 0.02))
    pk = int(np.argmax(env))
    st = o['start']
    if st == 'onset': s = on
    elif isinstance(st, str) and st.startswith('peak-'): s = max(on, pk - int(float(st[5:]) * SR))
    else: s = int(st * SR)
    seg = x[s:s + int(o['dur'] * SR)].copy()
    if o.get('rev'): seg = seg[::-1].copy()
    n = len(seg)
    if o.get('fin'):
        m = min(n, int(o['fin'] * SR)); seg[:m] *= np.linspace(0, 1, m)
    else:
        m = min(n, 64); seg[:m] *= np.linspace(0, 1, m)  # no click
    if o.get('fade'):
        m = min(n, int(o['fade'] * SR)); seg[n - m:] *= np.linspace(1, 0, m) ** 1.5
    # loudness: the loud part's RMS at -20 dBFS, peaks no higher than -1 dBFS
    e = envelope(seg, 1024)
    loud = seg[e > e.max() * 0.25]
    rms = np.sqrt((loud ** 2).mean()) if len(loud) else 1e-6
    g = 10 ** (-20 / 20) / max(rms, 1e-6)
    g = min(g, 10 ** (-1 / 20) / max(np.abs(seg).max(), 1e-6))
    seg *= g
    pcm = (np.clip(seg, -1, 1) * 32767).astype('<i2').tobytes()
    out = os.path.join(OUT, key + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-ar', str(SR), out], input=pcm, check=True)
    report[key] = dict(src=src.split('/')[-1], dur=round(n / SR, 3), gain_db=round(20 * np.log10(g), 1), peak_at=round((pk - s) / SR, 3), kb=round(os.path.getsize(out) / 1024, 1))
    print('%-8s %5.2fs  gain %+5.1f dB  peak at %+.2fs  %5.1f KB  <- %s' % (key, n / SR, 20 * np.log10(g), (pk - s) / SR, os.path.getsize(out) / 1024, src.split('/')[-1]))
print('total %.0f KB' % sum(r['kb'] for r in report.values()))
