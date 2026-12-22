"""Plays the app's jingles and effects with recorded instruments (VSCO 2 Community Edition, CC0) and cuts the loops of
the places from field recordings (the sounds of the Blanket app).
usage: python3 -I build_music.py VSCO2_DIR BLANKET_DIR OLD_DIR OUT_DIR [name ...]
OLD_DIR holds the effects as build_sounds.py cut them; the dull ones among them get more of what a phone can play.
The pieces are our own. Every sound is written down below as notes: (seconds, instrument, pitch, length, loudness, left/right)."""
import glob, os, re, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, resample, sosfilt

SR = 44100
VS, BL, OLD, OUT, ONLY = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], set(sys.argv[5:])
RNG = np.random.default_rng(7)
SEMI = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(n):  # C4 is middle C, 60
    m = re.fullmatch(r'([A-G])(#?)(-?\d)', n)
    return SEMI[m[1]] + (1 if m[2] else 0) + 12 * (int(m[3]) + 1)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)


def trim(x, thr=0.02):  # start right where the sound does
    e = np.abs(x).max(axis=1)
    i = int(np.argmax(e > e.max() * thr))
    return x[max(0, i - 60):]


def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x, axis=0)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x, axis=0)


def bar(x, near):
    """The same for struck bars (glockenspiel, marimba): their overtones are no multiples, so only the lowest one is asked."""
    m = x.mean(axis=1)[:SR]
    S = np.abs(np.fft.rfft(m * np.hanning(len(m)), 1 << 19))
    lo, hi = [int(440 * 2 ** ((near + o - 69) / 12) / SR * (1 << 19)) for o in (-0.6, 0.6)]
    return 69 + 12 * np.log2((lo + int(S[lo:hi].argmax())) * SR / (1 << 19) / 440) - near


def cents(x, near):
    """How far a sample is off its note, in semitones (YIN, 1/8 s right after the attack). A wrong octave does not matter
    here: only what is left of the nearest semitone counts."""
    m = x.mean(axis=1)[int(0.05 * SR):int(0.19 * SR)]
    n, top = len(m) // 2, int(SR / 40)
    if n < top // 2:
        return 0
    m = m - m.mean()
    d = np.array([((m[:n] - m[t:t + n]) ** 2).sum() for t in range(1, min(n, top))])
    c = d * np.arange(1, len(d) + 1) / np.maximum(1e-12, np.cumsum(d))
    good = [t for t in range(8, len(c) - 1) if c[t] < 0.2 and c[t] <= c[t + 1] and c[t] <= c[t - 1]]
    k = good[0] if good else 8 + int(np.argmin(c[8:-1]))
    a, b, g = d[k - 1], d[k], d[k + 1]
    off = 69 + 12 * np.log2(SR / (k + 1 + 0.5 * (a - g) / (a - 2 * b + g + 1e-12)) / 440) - near
    off -= round(off)
    return off if abs(off) < 0.45 else 0


def attack(x, slow):
    """Cut to where the note really speaks: right before a quarter of its full level, for slow instruments before half."""
    e = np.convolve(np.abs(x).max(axis=1), np.ones(220) / 220, 'same')
    i = max(0, int(np.argmax(e > (0.5 if slow else 0.25) * e.max())) - int((0.05 if slow else 0.009) * SR))
    x, k = x[i:].copy(), int((0.04 if slow else 0.004) * SR)
    x[:k] *= (np.sin(np.linspace(0, np.pi / 2, k)) ** 2)[:, None]
    return x


class Inst:
    # octave: the library files everything but the harp an octave lower than it sounds
    def __init__(self, folder, keep='', octave=12, slow=False, how=cents):
        self.notes, self.slow, self.how = {}, slow, how
        for p in sorted(glob.glob(os.path.join(glob.escape(os.path.join(VS, folder)), '*.wav'))):
            b = os.path.basename(p)
            m = re.search(r'_([A-G]#?-?\d)(?=[_.])', b)
            if m and re.search(keep, b):
                self.notes.setdefault(midi(m[1]) + octave, p)
        self.cache = {}

    def sample(self, n):
        if n not in self.cache:
            x = attack(load(self.notes[n]), self.slow)
            self.cache[n] = (x, n + self.how(x, n))
        return self.cache[n]

    def play(self, n, dur, rel):
        want = midi(n) if isinstance(n, str) else n
        key = min(self.notes, key=lambda k: abs(k - want))
        x, real = self.sample(key)
        k = 2 ** ((want - real) / 12)
        x = x[:int((dur + rel + 0.1) * SR * k) + 64]
        if abs(k - 1) > 1e-4:
            x = resample(np.pad(x, ((0, 256), (0, 0))), int((len(x) + 256) / k))
        e = np.ones(len(x))
        a, r = int(dur * SR), int(rel * SR)
        e[a:] = 0
        e[a:a + r] = (np.cos(np.linspace(0, np.pi, r)) / 2 + 0.5)[:max(0, len(x) - a)]
        return x * e[:, None]


class One:  # an unpitched instrument: the pitch is a speed
    def __init__(self, path):
        self.p, self.x = path, None

    def play(self, n, dur, rel):
        if self.x is None:
            self.x = trim(load(os.path.join(VS, self.p)))
        k = n or 1
        x = self.x[:int((dur + rel) * SR * k) + 64]
        if k != 1:
            x = resample(x, int(len(x) / k))
        r = int(rel * SR)
        e = np.ones(len(x))
        a = int(dur * SR)
        e[a:] = 0
        e[a:a + r] = (np.cos(np.linspace(0, np.pi, r)) / 2 + 0.5)[:max(0, len(x) - a)]
        return x * e[:, None]


V1 = 'VSCO 1 Percussion/'
I = {
    'harp': Inst('Strings/Harp', octave=0), 'glock': Inst('Percussion/Glock', how=bar), 'marimba': Inst('Percussion/Marimba', how=bar), 'xylo': Inst('Percussion/Xylo', how=bar),
    'pizz': Inst('Strings/Violin Section/Pizz', '_v2_rr1'), 'cpizz': Inst('Strings/Cello Section/pizzT', '_v._?.*1'), 'spic': Inst('Strings/Violin Section/Spic', 'rr1'), 'cspic': Inst('Strings/Cello Section/spic', '1'),
    'violins': Inst('Strings/Violin Section/susVib', '_v[13]?', slow=True), 'violas': Inst('Strings/Viola Section/susvib', slow=True), 'celli': Inst('Strings/Cello Section/susvib', '_v3_1', slow=True), 'cellop': Inst('Strings/Cello Section/susvib', '_v1_1', slow=True),
    'trem': Inst('Strings/Violin Section/Trem', slow=True), 'ctrem': Inst('Strings/Cello Section/trem', slow=True), 'flute': Inst('Woodwinds/Flute/stac', 'rr1|_1'), 'clar': Inst('Woodwinds/Clarinet/stac', 'rr1|_1'), 'clarl': Inst('Woodwinds/Clarinet/susLong', slow=True),
    'bassoon': Inst('Woodwinds/Bassoon/stac', 'rr1|_1'), 'oboe': Inst('Woodwinds/Oboe/Stacc', 'rr1|_1'), 'horn': Inst('Brass/F Horn/sus', '_v2_1|D4|F4', slow=True), 'horns': Inst('Brass/F Horn/stac', 'v2.*1'), 'trp': Inst('Brass/Trumpet/stac', '_v2_rr1'), 'trpl': Inst('Brass/Trumpet/sus', slow=True),
    'timp1': One('Percussion/Timpani/Timpani1_Hit_v3_rr1_Sum.wav'), 'timp3': One('Percussion/Timpani/Timpani3_Hit_v3_rr1_Sum.wav'), 'timp3f': One('Percussion/Timpani/Timpani3_Hit_v4_rr1_Sum.wav'), 'timpp': One('Percussion/Timpani/Timpani2_Hit_v1_rr1_Sum.wav'), 'roll': One('Percussion/Timpani/Rolls/Timpani3_Roll_v5_rr1_Sum.wav'),
    'tri': One('Percussion/Triangle6-Hit_v1_rr1_Sum.wav'), 'trih': One('Percussion/Triangle3-Hit_v1_rr1_Sum.wav'), 'trim': One('Percussion/Triangle3-HitM_v1_rr1_Sum.wav'),
    'crash': One(V1 + 'varMetal/Cymbals/clash/crash_hit_mp_loose.wav'), 'crashf': One(V1 + 'varMetal/Cymbals/clash/crash_hit_ff_loose.wav'), 'susp': One(V1 + 'varMetal/Cymbals/susp/susp_hit_softmall_mp.wav'), 'swell': One(V1 + 'varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc.wav'),
    'gong': One(V1 + 'varMetal/Gong/gong_hit_mp.wav'), 'gongf': One(V1 + 'varMetal/Gong/gong_hit_mf.wav'),
    'bd': One(V1 + 'drums/bass/bdrum_muted_mf_1.wav'), 'bdf': One(V1 + 'drums/bass/bdrum_f_1.wav'), 'slap': One(V1 + 'drums/other/ethnic/congo/muted/ethnicHigh_hit_f_1.wav'), 'slapl': One(V1 + 'drums/other/ethnic/congo/muted/ethnicLow_hit_f_1.wav'),
    'hand': One(V1 + 'drums/other/ethnic/giant/hand/EthnicLargeHand_hit_f_1.wav'), 'handf': One(V1 + 'drums/other/ethnic/giant/hand/EthnicLargeHand_hit_ff_1.wav'), 'handp': One(V1 + 'drums/other/ethnic/giant/hand/EthnicLargeHand_hit_mp_2.wav'), 'mallet': One(V1 + 'drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_1.wav'),
    'tenor': One(V1 + 'drums/tenor/tenor_lower/tenor_ff_1.wav'), 'tenorh': One(V1 + 'drums/tenor/tenor_higher/tenorH_ff_2.wav'), 'rim': One(V1 + 'drums/other/ethnic/giant/EthnicLargeStick_rimshot_1.wav'),
    'gup': One('Miscellania Raw/Misc 2/glock_glisses/glock_fx_up_pentatonic_med_01.wav'), 'nepal': One('Miscellania Raw/Misc 2/NepaleseBells/fx_med_main.wav'), 'bells': One('Miscellania Raw/Misc 2/NepaleseBells/fx1_short_r03_main.wav'),
}


def run(ins, notes, at, step, dur, vel, pan0=-0.3, pan1=0.3, up=0.0):
    n = len(notes)
    return [(at + i * step, ins, p, dur, vel * (1 + up * i / max(1, n - 1)), pan0 + (pan1 - pan0) * i / max(1, n - 1)) for i, p in enumerate(notes)]


def chord(ins, notes, at, dur, vel, spread=0.5, roll=0.0):
    n = len(notes)
    return [(at + i * roll, ins, p, dur, vel, -spread / 2 + spread * i / max(1, n - 1)) for i, p in enumerate(notes)]


# name: (notes, options). wet: how much room, end: length in seconds, low: nothing below this many Hz, mid: more
# above 420 Hz, which is all a phone's speaker can play
PIECES = {
    # something for you: a harp opens up, a small bell on top
    'found': (run('harp', ['G4', 'C5', 'E5', 'A5', 'D6'], 0, 0.065, 0.7, 0.8, up=0.3) + chord('harp', ['C4', 'G4'], 0.33, 1.2, 0.5) + [(0.33, 'glock', 'E6', 1.0, 0.34, 0.2), (0.42, 'glock', 'G6', 1.0, 0.24, -0.2), (0.33, 'tri', 1, 0.8, 0.10, 0)], dict(end=1.7)),
    # a new level: wood and strings run up and land
    'levelup': (run('marimba', ['C5', 'E5', 'G5', 'B5'], 0, 0.07, 0.3, 0.6, up=0.4) + run('pizz', ['C5', 'E5', 'G5', 'B5'], 0, 0.07, 0.25, 0.5) + chord('pizz', ['C5', 'G5', 'E6'], 0.29, 0.5, 0.65) + chord('flute', ['G5', 'C6'], 0.29, 0.35, 0.42) + [(0.29, 'glock', 'C7', 0.9, 0.26, 0.15), (0.29, 'marimba', 'C4', 0.6, 0.7, 0), (0.29, 'trih', 1, 0.6, 0.10, 0)], dict(end=1.35)),
    # a wild one is beaten: short and light
    'won': (run('pizz', ['D5', 'G5', 'B5'], 0, 0.1, 0.3, 0.6) + run('marimba', ['D4', 'G4', 'B4'], 0, 0.1, 0.3, 0.5) + [(0.36, 'pizz', 'A5', 0.2, 0.55, 0), (0.36, 'marimba', 'A4', 0.3, 0.5, 0)] + chord('pizz', ['G4', 'D5', 'G5'], 0.54, 0.6, 0.62) + chord('clar', ['B4', 'D5'], 0.54, 0.3, 0.4) + [(0.54, 'marimba', 'G4', 0.7, 0.65, 0), (0.54, 'glock', 'B6', 0.9, 0.2, 0.2), (0.54, 'bd', 1, 0.3, 0.35, 0)], dict(end=1.5)),
    # a trainer is beaten: brass, strings and a drum
    'win': (chord('trp', ['C5', 'E5'], 0, 0.2, 0.5, 0.3) + chord('trp', ['G4', 'C5'], 0.2, 0.12, 0.42, 0.3) + chord('trp', ['C5', 'E5'], 0.33, 0.2, 0.5, 0.3) + chord('trp', ['E5', 'G5'], 0.56, 0.3, 0.6, 0.3) + chord('trp', ['D5', 'F5'], 0.86, 0.13, 0.48, 0.3) + chord('trp', ['E5', 'G5'], 1.0, 0.13, 0.5, 0.3)
            + chord('trpl', ['E5', 'G5', 'C6'], 1.16, 1.05, 0.46, 0.4) + chord('horn', ['C3', 'G3', 'C4', 'E4'], 0, 0.5, 0.42) + chord('horn', ['F3', 'A3', 'C4'], 0.56, 0.5, 0.42) + chord('horn', ['C3', 'G3', 'C4', 'E4'], 1.16, 1.15, 0.5)
            + chord('spic', ['C5', 'G5'], 0, 0.25, 0.4) + chord('spic', ['C5', 'A5'], 0.56, 0.25, 0.4) + chord('trem', ['C5', 'E5', 'G5'], 1.16, 1.0, 0.3, 0.8) + [(0, 'timp3', 1, 0.6, 0.55, 0), (0.56, 'timp3', 1.335, 0.5, 0.5, 0), (1.0, 'timp3', 1, 0.3, 0.4, 0), (1.16, 'timp3f', 1, 1.2, 0.7, 0), (1.16, 'crash', 1, 1.6, 0.4, 0)]
            + run('glock', ['G5', 'C6', 'E6', 'G6'], 1.2, 0.09, 0.9, 0.24), dict(end=3.0, wet=0.2)),
    # a badge: slower and bigger
    'badge': (chord('horn', ['G3', 'C4', 'E4'], 0, 0.42, 0.5) + chord('horn', ['F3', 'C4', 'F4'], 0.45, 0.42, 0.5) + chord('horn', ['G3', 'D4', 'G4'], 0.9, 0.62, 0.55) + [(0, 'trpl', 'G4', 0.4, 0.42, -0.1), (0.45, 'trpl', 'A4', 0.4, 0.44, -0.1), (0.9, 'trpl', 'B4', 0.3, 0.46, -0.1), (1.22, 'trpl', 'D5', 0.3, 0.5, -0.1)]
              + chord('trpl', ['E5', 'G5', 'C6'], 1.55, 1.6, 0.5, 0.4) + chord('horn', ['C3', 'G3', 'C4', 'E4'], 1.55, 1.7, 0.55) + chord('celli', ['C3', 'G3'], 0, 0.45, 0.4) + chord('celli', ['F3', 'A3'], 0.45, 0.45, 0.4) + chord('celli', ['G2', 'D3'], 0.9, 0.6, 0.45) + chord('celli', ['C3', 'G3'], 1.55, 1.7, 0.5)
              + chord('trem', ['C5', 'E5', 'G5', 'C6'], 1.55, 1.5, 0.32, 0.8) + [(0, 'timp3', 1, 0.45, 0.5, 0), (0.45, 'timp3', 1.335, 0.45, 0.5, 0), (0.9, 'timp3', 0.75, 0.6, 0.5, 0), (1.55, 'timp3f', 1, 1.6, 0.75, 0), (1.55, 'crashf', 1, 2.0, 0.34, 0), (0.62, 'swell', 1, 0.95, 0.32, 0)]
              + run('harp', ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'], 1.55, 0.07, 1.4, 0.5) + run('glock', ['C6', 'E6', 'G6', 'C7'], 2.0, 0.11, 1.0, 0.2), dict(end=4.0, wet=0.24)),
    # the end of a run: celli and a clarinet, going down
    'lose': (chord('cellop', ['A2', 'E3'], 0, 0.75, 0.6) + chord('cellop', ['G2', 'D3'], 0.75, 0.75, 0.55) + chord('cellop', ['F2', 'C3'], 1.5, 0.75, 0.5) + chord('cellop', ['E2', 'B2'], 2.25, 1.5, 0.5) + [(0, 'clarl', 'C5', 0.7, 0.5, 0.1), (0.75, 'clarl', 'B4', 0.7, 0.46, 0.1), (1.5, 'clarl', 'A4', 0.7, 0.42, 0.1), (2.25, 'clarl', 'G#4', 1.4, 0.4, 0.1), (0, 'timpp', 1, 1.0, 0.8, 0), (2.25, 'timpp', 0.75, 1.4, 0.8, 0)]
             + chord('harp', ['A3', 'E4'], 0, 0.8, 0.4) + chord('harp', ['E3', 'B3'], 2.25, 1.5, 0.4), dict(end=4.2, wet=0.3)),
    # a battle begins: drums and low strings
    'start': ([(0, 'timp1', 1, 0.3, 0.5, 0), (0.14, 'timp1', 1, 0.3, 0.55, 0), (0.28, 'timp1', 1.12, 0.3, 0.62, 0), (0.42, 'timp3f', 0.84, 1.1, 0.8, 0), (0.42, 'crashf', 1, 1.0, 0.22, 0), (0.42, 'mallet', 1, 0.6, 0.5, 0)] + chord('cspic', ['A2', 'E3'], 0, 0.16, 0.6) + chord('cspic', ['A2', 'E3'], 0.14, 0.16, 0.62) + chord('cspic', ['B2', 'F#3'], 0.28, 0.16, 0.66)
              + chord('cspic', ['C3', 'G3'], 0.42, 0.4, 0.8) + chord('spic', ['E4', 'A4', 'C5'], 0, 0.15, 0.42) + chord('spic', ['E4', 'A4', 'C5'], 0.14, 0.15, 0.44) + chord('spic', ['F#4', 'B4', 'D5'], 0.28, 0.15, 0.48) + chord('spic', ['G4', 'C5', 'E5'], 0.42, 0.3, 0.6) + chord('horn', ['C3', 'G3', 'E4'], 0.42, 0.6, 0.5), dict(end=1.6, wet=0.18)),
    # setting off, a new floor: a horn calls, the harp answers
    'setoff': ([(0, 'horn', 'G3', 0.3, 0.5, -0.1), (0.3, 'horn', 'C4', 0.3, 0.54, -0.1), (0.6, 'horn', 'D4', 0.16, 0.5, -0.1), (0.76, 'horn', 'G4', 1.1, 0.6, -0.1), (0.76, 'horn', 'C4', 1.1, 0.4, 0.1), (0.76, 'horn', 'E4', 1.1, 0.4, 0.2)] + run('pizz', ['C4', 'E4', 'G4', 'C5', 'D5'], 0, 0.15, 0.3, 0.42) + run('harp', ['C4', 'G4', 'D5', 'E5', 'G5', 'C6'], 0.76, 0.06, 1.2, 0.46) + chord('cellop', ['C3', 'G3'], 0, 1.8, 0.34) + [(0.76, 'timp3', 1, 0.9, 0.35, 0), (0.76, 'susp', 1, 1.0, 0.2, 0)], dict(end=2.3, wet=0.26, swell=0.12)),
    # feeling better: a warm chord and a harp that climbs
    'heal': (run('harp', ['C4', 'D4', 'G4', 'A4', 'C5', 'D5', 'G5', 'A5', 'C6'], 0, 0.06, 1.0, 0.55) + chord('violas', ['E4', 'G4'], 0.05, 1.1, 0.34) + chord('cellop', ['C3', 'G3'], 0.05, 1.1, 0.34) + chord('violins', ['C5', 'E5'], 0.1, 1.05, 0.3) + [(0.6, 'glock', 'E6', 1.0, 0.2, 0.2), (0.72, 'glock', 'C7', 1.0, 0.16, -0.2)], dict(end=2.1, wet=0.28, swell=0.25)),
    # stronger, weaker
    'buff': (run('pizz', ['D5', 'A5', 'D6'], 0, 0.055, 0.2, 0.6) + run('flute', ['D5', 'A5', 'D6'], 0, 0.055, 0.12, 0.42) + [(0.13, 'glock', 'D7', 0.6, 0.18, 0), (0, 'marimba', 'D4', 0.3, 0.5, 0)], dict(end=0.85)),
    'down': (run('clar', ['A4', 'F4', 'C#4'], 0, 0.085, 0.13, 0.6) + run('bassoon', ['A3', 'F3', 'C#3'], 0, 0.085, 0.15, 0.6) + run('cpizz', ['A3', 'F3', 'C#3'], 0, 0.085, 0.3, 0.5) + [(0.17, 'bd', 0.9, 0.3, 0.4, 0)], dict(end=0.85)),
    # it grows into something else
    'change': ([(0, 'swell', 1, 1.25, 0.6, 0)] + run('harp', ['C4', 'D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5'], 0.25, 0.066, 0.8, 0.42, up=0.8) + chord('trem', ['G4', 'D5'], 0.1, 1.05, 0.3, 0.8) + chord('violins', ['G4', 'D5', 'G5', 'B5'], 1.2, 0.8, 0.42) + chord('horn', ['G3', 'D4'], 1.2, 0.8, 0.4) + [(1.2, 'timp3', 0.75, 0.9, 0.5, 0), (1.2, 'crash', 1, 1.0, 0.25, 0)] + run('glock', ['G6', 'B6', 'D7'], 1.2, 0.08, 0.8, 0.2), dict(end=2.4, wet=0.24)),
    # back into the ball: the same, backwards
    'recall': ([(0, 'susp', 1.35, 0.5, 0.7, 0), (0, 'harp', 'D5', 0.4, 0.4, 0), (0.05, 'harp', 'A5', 0.4, 0.35, 0)], dict(end=0.5, rev=1, wet=0.1)),
    'sparkle': ([(0, 'glock', 'A6', 0.5, 0.3, -0.2), (0.06, 'glock', 'E7', 0.5, 0.24, 0.2), (0.12, 'glock', 'B6', 0.6, 0.22, 0), (0, 'trih', 1.1, 0.5, 0.1, 0), (0, 'harp', 'E6', 0.6, 0.4, 0)], dict(end=0.9)),
    'ding': ([(0, 'tri', 1, 0.7, 0.4, 0), (0, 'glock', 'E6', 0.6, 0.25, 0)], dict(end=0.9)),
    'ping': ([(0, 'glock', 'B5', 0.25, 0.4, 0), (0, 'xylo', 'B5', 0.1, 0.25, 0)], dict(end=0.4, wet=0.08)),
    # somebody falls: a soft body, three low strings, a drum far away; for one of yours slower and darker
    'ko': ([(0, 'slapl', 1, 0.15, 0.5, 0), (0.01, 'handp', 1, 0.3, 0.45, 0)] + run('pizz', ['D5', 'A4', 'D4'], 0.05, 0.085, 0.4, 0.7, 0, 0) + run('marimba', ['D4', 'A3', 'D3'], 0.05, 0.085, 0.4, 0.62, 0, 0) + [(0.22, 'bd', 1.1, 0.4, 0.4, 0), (0.22, 'harp', 'D4', 0.6, 0.4, 0)], dict(end=1.0, low=110, mid=0.6)),
    'fell': ([(0.01, 'handp', 0.85, 0.4, 0.45, 0)] + run('pizz', ['E4', 'C4', 'A3'], 0.06, 0.17, 0.6, 0.5, 0, 0) + [(0.06, 'clarl', 'E5', 0.18, 0.4, 0), (0.23, 'clarl', 'C5', 0.18, 0.4, 0), (0.4, 'clarl', 'A4', 0.65, 0.42, 0), (0.4, 'timpp', 0.84, 0.8, 0.4, 0), (0.4, 'cellop', 'A3', 0.75, 0.36, 0), (0.4, 'harp', 'A3', 0.9, 0.36, 0)], dict(end=1.7, wet=0.26, low=110, mid=0.4)),
    # a curse, and a door nobody saw
    'curse': ([(0, 'gong', 0.8, 1.9, 0.7, 0), (0, 'timpp', 0.75, 1.2, 0.8, 0)] + chord('ctrem', ['C#3', 'G3'], 0, 1.3, 0.42) + chord('trem', ['D4', 'G#4'], 0.1, 1.2, 0.2) + run('harp', ['G#4', 'D4', 'G#3', 'D3'], 0, 0.1, 0.9, 0.42), dict(end=2.4, wet=0.32)),
    'secret': (run('harp', ['C4', 'E4', 'G#4', 'C5', 'E5', 'G#5'], 0, 0.11, 1.1, 0.5) + [(0.55, 'nepal', 1, 1.4, 0.35, 0), (0.66, 'glock', 'G#6', 1.0, 0.16, 0.2)] + chord('cellop', ['C3', 'G#3'], 0, 1.3, 0.3), dict(end=2.3, wet=0.34, swell=0.2)),
    # hits: a hand on a big drum with a slap on top, so that a small speaker has something to play too
    'hit1': ([(0, 'hand', 1.25, 0.2, 0.5, 0), (0, 'slap', 0.9, 0.1, 0.9, 0)], dict(end=0.34, wet=0.03, low=130, mid=1.2)),
    'hit2': ([(0, 'hand', 1.12, 0.2, 0.5, 0), (0, 'slapl', 1.25, 0.12, 0.9, 0)], dict(end=0.34, wet=0.03, low=130, mid=1.2)),
    'hit3': ([(0, 'handp', 1.3, 0.2, 0.6, 0), (0, 'tenorh', 1, 0.12, 0.6, 0)], dict(end=0.34, wet=0.03, low=130, mid=1)),
    'hith1': ([(0, 'handf', 1, 0.32, 0.6, 0), (0, 'tenor', 1.1, 0.2, 0.8, 0), (0.004, 'slap', 0.75, 0.12, 0.9, 0), (0, 'rim', 0.9, 0.12, 0.5, 0)], dict(end=0.55, wet=0.05, low=110, mid=1.6)),
    'hith2': ([(0, 'handf', 0.9, 0.32, 0.6, 0), (0, 'tenorh', 0.9, 0.2, 0.8, 0), (0.004, 'slapl', 1, 0.12, 0.9, 0), (0, 'rim', 1.05, 0.12, 0.5, 0)], dict(end=0.55, wet=0.05, low=110, mid=1.6)),
    'hith3': ([(0, 'mallet', 1.2, 0.32, 0.6, 0), (0, 'tenor', 0.95, 0.2, 0.8, 0), (0.004, 'slap', 0.65, 0.12, 0.9, 0), (0, 'rim', 0.8, 0.12, 0.5, 0)], dict(end=0.55, wet=0.05, low=110, mid=1.2)),
    'boom': ([(0, 'bdf', 1.15, 0.6, 0.6, 0), (0, 'mallet', 0.95, 0.5, 0.6, 0), (0, 'timp1', 1.2, 0.5, 0.5, 0), (0, 'crashf', 0.7, 0.35, 0.3, 0), (0, 'tenor', 0.7, 0.2, 0.5, 0)], dict(end=0.9, wet=0.12, low=90, mid=1.4)),
    'thud': ([(0, 'handp', 0.9, 0.35, 0.7, 0), (0.01, 'slapl', 0.7, 0.15, 0.7, 0)], dict(end=0.5, wet=0.05, low=110, mid=1.2)),
}


def room(sec=1.5):
    """A small wooden hall: noise that dies away, the bright part sooner."""
    n = int(sec * SR)
    t = np.arange(n) / SR
    x = RNG.standard_normal((n, 2))
    y = lp(x, 5200) * np.exp(-t * 5.2)[:, None] + 0.5 * lp(x, 1800) * np.exp(-t * 3.4)[:, None]
    y[:int(0.004 * SR)] = 0
    y = hp(np.concatenate([np.zeros((int(0.014 * SR), 2)), y]), 180)
    return y / np.sqrt((y ** 2).sum(axis=0)).mean()


ROOM = room()


def loudness(x):  # the loudest 120 ms, in dB, the bass counting less, as for the ear
    p = np.convolve((hp(x, 220, 1) ** 2).mean(axis=1), np.ones(int(0.12 * SR)) / int(0.12 * SR), 'same')
    return 10 * np.log10(p.max() + 1e-12)


def save(name, x, rate='112k'):
    os.makedirs(os.path.dirname(os.path.join(OUT, name)) or OUT, exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', os.path.join(OUT, name + '.mp3')], input=pcm, check=True)


def render(notes, end, wet=0.16, low=85, mid=0, swell=0, rev=0):
    n = int((end + 0.6) * SR)
    x = np.zeros((n + 6 * SR, 2))
    for at, ins, p, dur, vel, pan in notes:
        rel = 0.35 if ins in ('harp', 'glock', 'marimba', 'xylo', 'tri', 'trih', 'crash', 'crashf', 'gong', 'gongf', 'nepal', 'susp', 'pizz', 'cpizz') else 0.12
        y = I[ins].play(p, dur, rel)
        # samples come at very different levels: the same loudness for all, whatever its peaks are
        p = np.sqrt(np.convolve((y ** 2).mean(axis=1), np.ones(2200) / 2200, 'same').max())
        y = y * min(0.24 / (p + 1e-9), 1.25 / (np.abs(y).max() + 1e-9))
        if swell and ins in ('violas', 'violins', 'cellop', 'celli'):
            k = min(len(y), int(swell * SR))
            y[:k] *= (np.sin(np.linspace(0, np.pi / 2, k)) ** 2)[:, None]
        g = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414
        s = int(at * SR)
        y = y[:len(x) - s]
        x[s:s + len(y)] += y * g * vel
    x = x + wet * np.stack([fftconvolve(x[:, c], ROOM[:, c])[:len(x)] for c in (0, 1)], axis=1)
    x = hp(x[:int(end * SR)], low)
    x = x + mid * hp(x, 420)
    f = int(min(0.45, end * 0.3) * SR)
    x[-f:] *= (np.cos(np.linspace(0, np.pi, f)) / 2 + 0.5)[:, None]
    if rev:
        x = x[::-1].copy()
    # one loudness for all, then soft edges instead of clipping
    x *= 10 ** ((-15.5 - loudness(x)) / 20)
    return np.tanh(x * 1.05) / 1.05


LIFT = {'fire': 3, 'wind': 2, 'earth': 1.4, 'sand': 2, 'throw': 1.6, 'whoosh': 1.6, 'blast': 1.6, 'grass': 0.6, 'water': 0.6}  # effect: how much more above 420 Hz

LOOPS = {  # place: (file, start, seconds, high-pass, low-pass)
    'birds': ('birds', 8, 34, 260, 12000), 'night': ('summer-night', 1, 24, 300, 9000), 'waves': ('waves', 6, 34, 90, 9000), 'wind': ('wind', 0.5, 26, 110, 7000),
    'rain': ('rain', 5, 26, 150, 9000), 'fire': ('fireplace', 0.5, 24, 90, 10000), 'stream': ('stream', 10, 24, 140, 9000), 'people': ('coffee-shop', 1, 24, 160, 5200),
}

if __name__ == '__main__':
    for name, (notes, o) in PIECES.items():
        if ONLY and name not in ONLY:
            continue
        x = render(notes, **o)
        save(name, x)
        print(f'{name:8s} {len(x) / SR:5.2f} s  loudest {loudness(x):6.1f} dB  peak {np.abs(x).max():.2f}  {os.path.getsize(os.path.join(OUT, name + ".mp3")) // 1024} kB', flush=True)
    for name, k in LIFT.items():
        if ONLY and name not in ONLY:
            continue
        x = hp(load(os.path.join(OLD, name + '.mp3')), 130)
        x = x + k * hp(x, 420)
        x *= 10 ** ((-20 - loudness(x)) / 20)
        save(name, np.tanh(x), '96k')
        print(f'{name:8s} lifted, loudest {loudness(x):6.1f} dB', flush=True)
    for name, (src, at, sec, lo, hi) in LOOPS.items():
        if ONLY and name not in ONLY:
            continue
        x = load(os.path.join(BL, 'data/resources/sounds', src + '.ogg'))
        have = len(x) / SR
        sec = min(sec, have - at - 0.1)
        x = lp(hp(x[int(at * SR):int((at + sec) * SR)], lo), hi)
        x *= 10 ** ((-24 - 10 * np.log10((x ** 2).mean() + 1e-12)) / 20)
        x = np.tanh(x)
        save('air/' + name, x, '80k')
        print(f'air/{name:8s} {len(x) / SR:5.1f} of {have:.0f} s  {os.path.getsize(os.path.join(OUT, "air", name + ".mp3")) // 1024} kB', flush=True)
