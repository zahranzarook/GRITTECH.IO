"""Soundtracks for the motion-graphics videos: synthesized music (explainer) or a supplied beat (saas-launch, see its cues file), plus on-screen sound effects.

    python3 tools/motion/music.py saas-launch out.wav     (supplied beat + UI sounds, from saas-launch.cues.json)
    python3 tools/motion/music.py product-shoot-explainer out.wav

Every hit, transition whoosh and UI pop is timed to the scene times in the matching .html file.
Needs numpy and scipy.
"""
import sys
import wave
import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
rng = np.random.default_rng(7)


def note(n):  # MIDI note to Hz
    return 440.0 * 2 ** ((n - 69) / 12)


def env(n, a=0.005, d=0.2, curve=4.0):
    t = np.arange(n) / SR
    e = np.exp(-curve * t / max(d, 1e-4))
    att = np.clip(t / max(a, 1e-4), 0, 1)
    return e * att


def lp(x, f, order=2):
    return sosfilt(butter(order, min(f, SR / 2 - 100) / (SR / 2), 'low', output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f / (SR / 2), 'high', output='sos'), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo / (SR / 2), min(hi, SR / 2 - 100) / (SR / 2)], 'band', output='sos'), x)


def saw(f, n, detune=0.0):
    t = np.arange(n) / SR
    ph = (t * f * (1 + detune)) % 1.0
    return 2 * ph - 1


class Mix:
    def __init__(self, dur):
        self.L = np.zeros(int(dur * SR) + SR)
        self.R = np.zeros(int(dur * SR) + SR)
        self.dur = dur

    def add(self, t, x, gain=1.0, pan=0.0):
        i = int(t * SR)
        if i >= len(self.L):
            return
        x = x[: len(self.L) - i] * gain
        self.L[i:i + len(x)] += x * np.sqrt(0.5 * (1 - pan))
        self.R[i:i + len(x)] += x * np.sqrt(0.5 * (1 + pan))

    def write(self, path, fade_out=1.2):
        n = int(self.dur * SR)
        L, R = self.L[:n], self.R[:n]
        if getattr(self, 'raw', False):  # already mixed and levelled (a supplied beat): write as is
            data = (np.clip(np.stack([L, R], axis=1), -1, 1) * 32767).astype('<i2')
            with wave.open(path, 'wb') as w:
                w.setnchannels(2)
                w.setsampwidth(2)
                w.setframerate(SR)
                w.writeframes(data.tobytes())
            return
        # Gentle glue: soft saturation, then normalise to -1 dBFS.
        L, R = np.tanh(L * 1.1), np.tanh(R * 1.1)
        f = np.ones(n)
        k = int(fade_out * SR)
        f[-k:] = np.linspace(1, 0, k) ** 1.5
        f[: int(0.02 * SR)] = np.linspace(0, 1, int(0.02 * SR))
        L, R = L * f, R * f
        peak = max(np.abs(L).max(), np.abs(R).max(), 1e-9)
        L, R = L / peak * 0.89, R / peak * 0.89
        data = (np.stack([L, R], axis=1) * 32767).astype('<i2')
        with wave.open(path, 'wb') as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes(data.tobytes())


# ---- Instruments -------------------------------------------------------------------
def kick(soft=False):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t * 28)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.32, 3.5)
    click = hp(rng.standard_normal(n), 2000) * env(n, 0.0005, 0.008, 5) * 0.25
    return (body + click) * (0.7 if soft else 1.0)


def clap():
    n = int(0.3 * SR)
    noise = bp(rng.standard_normal(n), 900, 4200)
    e = np.zeros(n)
    for off in (0, 0.011, 0.022):
        i = int(off * SR)
        e[i:] += env(n - i, 0.0005, 0.03 if off < 0.02 else 0.16, 4)
    return noise * e * 0.6


def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR)
    return hp(rng.standard_normal(n), 7500) * env(n, 0.0005, 0.2 if open_ else 0.03, 4) * 0.35


def shaker():
    n = int(0.08 * SR)
    return bp(rng.standard_normal(n), 5000, 11000) * env(n, 0.012, 0.05, 4) * 0.2


def bass(m, length):
    n = int(length * SR)
    x = saw(note(m), n) * 0.6 + np.sin(2 * np.pi * note(m - 12) * np.arange(n) / SR) * 0.6
    return lp(x, 700) * env(n, 0.004, length * 0.9, 3)


def pad(chord, length, bright=1800):
    n = int(length * SR)
    x = np.zeros(n)
    for m in chord:
        for d in (-0.004, 0.0, 0.005):
            x += saw(note(m), n, d)
    x = lp(x / (len(chord) * 3), bright, 2)
    t = np.arange(n) / SR
    shape = np.clip(t / 0.35, 0, 1) * np.clip((length - t) / 0.4, 0, 1)
    return x * shape * 0.5


def pluck(m, length=0.35, bright=3500):
    n = int(length * SR)
    x = saw(note(m), n) * 0.5 + saw(note(m), n, 0.006) * 0.5
    return lp(x, bright) * env(n, 0.002, length * 0.6, 4) * 0.5


def mallet(m, length=0.6):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = note(m)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)
    return x * env(n, 0.001, length * 0.5, 4) * 0.5


def riser(length):
    n = int(length * SR)
    x = rng.standard_normal(n)
    out = np.zeros(n)
    steps = 24
    for s in range(steps):
        a, b = s * n // steps, (s + 1) * n // steps
        f = 400 * (12000 / 400) ** (s / steps)
        out[a:b] = bp(x, f * 0.7, f * 1.3)[a:b]
    return out * np.linspace(0, 1, n) ** 2 * 0.5


def whoosh(length=0.7):
    n = int(length * SR)
    x = rng.standard_normal(n)
    t = np.linspace(0, 1, n)
    out = np.zeros(n)
    steps = 20
    for s in range(steps):
        a, b = s * n // steps, (s + 1) * n // steps
        k = s / steps
        f = 300 + 5000 * np.sin(np.pi * k)
        out[a:b] = bp(x, f * 0.6, f * 1.4)[a:b]
    return out * np.sin(np.pi * t) ** 2 * 0.55


def impact():
    n = int(1.8 * SR)
    t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (38 + 40 * np.exp(-t * 10)) * t) * env(n, 0.001, 1.2, 3)
    noise = lp(rng.standard_normal(n), 2500) * env(n, 0.001, 0.4, 4) * 0.4
    return (boom + noise) * 0.9


def pop(f=900):
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * (f + 700 * t / 0.07) * t) * env(n, 0.001, 0.05, 4) * 0.35


def chime(m=84):
    return (mallet(m, 1.0) + mallet(m + 7, 1.0) * 0.6 + mallet(m + 12, 1.0) * 0.3) * 0.6


def click():
    n = int(0.02 * SR)
    return hp(rng.standard_normal(n), 3000) * env(n, 0.0005, 0.01, 4) * 0.4


# ---- UI sounds (GRIT AI Office launch ad) -------------------------------------------
def keytap(space=False):
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    f = (140 if space else 210 + rng.random() * 70)
    body = np.sin(2 * np.pi * f * t) * env(n, 0.0005, 0.02, 4)
    tick = bp(rng.standard_normal(n), 1800, 7000) * env(n, 0.0003, 0.006, 4)
    up = np.zeros(n)
    k = int(0.045 * SR)
    up[k:] = bp(rng.standard_normal(n - k), 2500, 8000) * env(n - k, 0.0003, 0.004, 4) * 0.35
    return (body * 0.6 + tick + up) * (0.7 + 0.3 * rng.random())


def mouse():
    n = int(0.12 * SR)
    t = np.arange(n) / SR

    def part(g, f):
        return (hp(rng.standard_normal(n), 3000) * env(n, 0.0002, 0.0025, 4) + np.sin(2 * np.pi * f * t) * env(n, 0.0002, 0.01, 4) * 0.4) * g
    out = part(1.0, 3300)
    k = int(0.075 * SR)
    out[k:] += part(0.55, 2700)[: n - k]
    return out


def ding(m=88):
    out = np.zeros(int(0.9 * SR))
    a, b = mallet(m, 0.7), mallet(m + 5, 0.7)
    out[: len(a)] += a
    k = int(0.07 * SR)
    out[k:k + len(b)] += b[: len(out) - k]
    return out * 0.8


def sparkle():
    out = np.zeros(int(1.2 * SR))
    for i in range(9):
        x = mallet(int(rng.integers(91, 104)), 0.35)
        k = int((i * 0.07 + rng.random() * 0.03) * SR)
        out[k:k + len(x)] += x[: len(out) - k] * (1 - i / 12)
    return out * 0.6


def load_audio(path):
    import subprocess
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, '<i2').astype(np.float64).reshape(-1, 2) / 32768
    return x[:, 0], x[:, 1]


# ---- Tracks -------------------------------------------------------------------------
def saas_launch():
    """The supplied beat (see saas-launch.cues.json) with the on-screen sounds on top:
    every keystroke and mouse click, pops, notification dings and the confetti sparkle.
    The beat dips a little while someone types, so the keys come through."""
    import json
    import os
    here = os.path.dirname(os.path.abspath(__file__))
    cues = json.load(open(os.path.join(here, 'saas-launch.cues.json')))
    b, off, dur = 60 / cues['bpm'], cues['offset'], cues['duration']
    bt = lambda bar, beat=0: off + (bar * 4 + beat) * b   # same grid as the page
    m = Mix(dur)

    # Typing and clicks (same keystroke formula as saas-launch.html).
    for s in cues['typing']:
        n = len(s['text'])
        dt = (s['t1'] - s['t0']) / n
        for i, ch in enumerate(s['text']):
            m.add(s['t0'] + dt * (i + 0.3 * np.sin(i * 7.3)), keytap(ch == ' '), 0.9, 0.15 * np.sin(i))
    for c in cues['clicks']:
        m.add(c - 0.01, mouse(), 1.1)
    for i in range(3):                                   # "searching" dots
        m.add(bt(3, 1 + i), pop(900 + i * 120), 0.35)
    for i in range(6):                                   # team name tags
        m.add(bt(9, 2 + i), pop(850 + i * 60), 0.4, -0.5 if i % 2 == 0 else 0.5)
    for i in range(4):                                   # overnight notifications
        m.add(bt(17, 1 + 2 * i), ding(91), 0.3, 0.45)
    hire = cues['clicks'][3]
    m.add(hire + 0.05, whoosh(0.45), 0.25)               # card flip
    m.add(hire + 0.15, sparkle(), 0.45)
    for i in range(6):                                   # confetti pops
        m.add(hire + 0.17 + i * 0.05, pop(1100 + i * 90), 0.2, -0.6 + 0.24 * i)
    m.add(cues['clicks'][5] + 0.02, whoosh(0.3), 0.22)   # message sent
    for i in range(3):                                   # replies
        m.add(bt(22, 1 + i), pop(950), 0.38, -0.3)
    for i in range(4):                                   # ticks
        m.add(bt(26, i), ding(86 + [0, 2, 4, 7][i]), 0.28, -0.3 + 0.2 * i)
    m.add(cues['clicks'][6] + 0.05, sparkle(), 0.3)      # trial button

    # The beat, dipped about 5 dB under each typing run.
    L, R = load_audio(os.path.join(here, cues['beat']))
    n = int(dur * SR)
    L, R = np.pad(L, (0, max(0, n - len(L))))[:n], np.pad(R, (0, max(0, n - len(R))))[:n]
    t = np.arange(n) / SR
    duck = np.ones(n)
    for s in cues['typing']:
        a, z = s['t0'] - 0.25, s['t1'] + 0.1
        duck -= 0.45 * np.clip(np.minimum((t - a) / 0.08, (z - t) / 0.15), 0, 1)
    sfxL, sfxR = m.L[:n], m.R[:n]
    outL, outR = L * duck * 0.92 + sfxL, R * duck * 0.92 + sfxR
    # Peak limiter: only the few samples that would clip are turned down (2 ms lookahead, 60 ms release).
    from scipy.ndimage import minimum_filter1d
    need = np.minimum(1.0, 0.97 / np.maximum(np.maximum(np.abs(outL), np.abs(outR)), 1e-9))
    need = minimum_filter1d(need, int(0.004 * SR))
    gain, g, rel = np.empty_like(need), 1.0, np.exp(-1 / (0.06 * SR))
    for i, v in enumerate(need):
        g = v if v < g else v + (g - v) * rel
        gain[i] = g
    outL, outR = outL * gain, outR * gain
    m.L[:n], m.R[:n] = outL, outR
    m.raw = True
    return m


def product_shoot_explainer():
    bpm, dur = 100, 60.0
    b = 60 / bpm  # 0.6 s per beat, 2.4 s per bar
    m = Mix(dur)
    prog = [(53, [53, 57, 60, 64]), (57, [57, 60, 64, 67]), (50, [50, 53, 57, 60]), (58, [58, 62, 65, 69])]  # Fmaj7 Am7 Dm7 Bbmaj7
    melody = [72, 76, 79, 76, 77, 76, 72, 74]
    for bar in range(25):
        t0 = bar * 4 * b
        root, chord = prog[bar % 4]
        if t0 < 50.4:
            m.add(t0, pad([c + 12 for c in chord], 4 * b, 1600), 0.45)
        groove = 7.2 <= t0 < 50.4
        for beat in range(4):
            t = t0 + beat * b
            if groove:
                if beat in (0, 2):
                    m.add(t, kick(True), 0.7)
                if beat in (1, 3):
                    m.add(t, clap(), 0.3, 0.15)
                m.add(t, bass(root - 12, b * 0.8), 0.45)
            if t >= 2.4 and t < 50.4:
                for s in range(4):
                    m.add(t + s * b / 4, shaker(), 0.6 if s % 2 else 0.35, 0.35)
            if t >= 14.4 and t < 50.4:  # mallet line
                for s in (0, 2):
                    tone = melody[(bar * 4 + beat) % 8] if s == 0 else chord[(beat + 1) % 4] + 24
                    m.add(t + s * b / 4, mallet(tone, 0.5), 0.3, -0.3 if s else 0.3)
    m.add(5.4, riser(1.8), 0.4)
    m.add(29.4, riser(1.8), 0.5)
    for w in (14.4, 31.2, 50.4):
        m.add(w - 0.35, whoosh(), 0.6)
    m.add(50.4, impact(), 0.55)
    m.add(50.4, pad([53 + 12, 57 + 12, 60 + 12, 64 + 12, 67 + 12], 9.6, 2400), 0.7)
    m.add(51.0, chime(84), 0.5)
    m.add(10.6, pop(700), 0.5)  # "Scrolled past" tag (B1 3.8 s)
    for i in range(7):
        m.add(7.5 + i * 0.6, pop(850 + i * 30), 0.5, -0.45 + i * 0.15)
    m.add(19.8, chime(88), 0.55)  # upload complete
    for i in range(5):
        m.add(23.1 + i * 0.6, pop(1000), 0.4, 0.5)
        if i != 3:
            m.add(24.3 + i * 0.6, click(), 0.6, 0.5)
    for i in range(5):
        m.add(35.8 + i * 0.3, pop(900 + i * 60), 0.45, -0.5 + i * 0.25)
    for i in range(10):
        m.add(44.2 + i * 0.25, pop(1100), 0.3, 0.5)
    return m


if __name__ == '__main__':
    name, out = sys.argv[1], sys.argv[2]
    track = {'saas-launch': saas_launch, 'product-shoot-explainer': product_shoot_explainer}[name]()
    track.write(out)
    print('wrote', out)
