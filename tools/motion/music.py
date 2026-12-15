"""Original synthesized soundtracks for the motion-graphics videos (no samples, no licensed music).

    python3 tools/motion/music.py saas-launch out.wav     (hip-hop; keystrokes and clicks from saas-launch.cues.json)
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


# ---- Hip-hop kit and UI sounds (GRIT AI Office launch ad) ---------------------------
def boom():
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    f = 48 + 95 * np.exp(-t * 22)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.4, 3.2)
    click = hp(rng.standard_normal(n), 2500) * env(n, 0.0003, 0.006, 5) * 0.35
    return np.tanh((body + click) * 1.8) * 0.8


def snare():
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    tone = (np.sin(2 * np.pi * 190 * t) + 0.5 * np.sin(2 * np.pi * 330 * t)) * env(n, 0.001, 0.09, 4)
    noise = bp(rng.standard_normal(n), 1400, 9000) * env(n, 0.001, 0.2, 4)
    out = (tone * 0.5 + noise * 0.8) * 0.7
    c = clap()
    out[: len(c)] += c * 0.6
    return out


def hh(vel=1.0, open_=False):
    n = int((0.3 if open_ else 0.05) * SR)
    t = np.arange(n) / SR
    metal = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (317, 465, 533, 797, 1043, 1387))
    x = hp(metal * 0.3 + rng.standard_normal(n), 7000)
    return x * env(n, 0.0004, 0.22 if open_ else 0.025, 4) * 0.3 * vel


def snap():
    n = int(0.12 * SR)
    return (bp(rng.standard_normal(n), 1600, 4200) * env(n, 0.0004, 0.05, 4) + hp(rng.standard_normal(n), 5000) * env(n, 0.0002, 0.004, 4)) * 0.6


def sub808(m, length):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = note(m) * (1 + 0.35 * np.exp(-t * 40))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    rel = np.clip((length - t) / 0.06, 0, 1)
    x = np.tanh(x * 2.2) * env(n, 0.004, max(length, 0.3) * 1.6, 2) * rel
    return lp(x, 1400) * 0.8


def rhodes(m, length, vel=1.0):
    n = int((length + 0.25) * SR)
    t = np.arange(n) / SR
    f = note(m)
    index = 1.6 * vel * np.exp(-t * 5)
    x = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    tine = np.sin(2 * np.pi * f * 7 * t) * np.exp(-t * 40) * 0.12 * vel
    rel = np.clip((length + 0.25 - t) / 0.25, 0, 1)
    return (x + tine) * env(n, 0.002, 1.6, 2.5) * rel * vel


def keys_chord(chord, length, vel=1.0):
    n = int((length + 0.3) * SR)
    out = np.zeros(n)
    for i, m in enumerate(chord):
        o = int(i * 0.007 * SR)
        x = rhodes(m, length, vel)
        out[o:o + len(x)] += x[: n - o]
    return out / len(chord)


def whistle(m, length):
    n = int((length + 0.08) * SR)
    t = np.arange(n) / SR
    vib = 1 + 0.007 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.12) / 0.15, 0, 1)
    glide = 2 ** (-0.8 * np.exp(-t / 0.03) / 12)
    ph = 2 * np.pi * np.cumsum(note(m) * vib * glide) / SR
    x = np.sin(ph) + 0.06 * np.sin(2 * ph)
    breath = bp(rng.standard_normal(n), note(m) * 0.8, note(m) * 1.4) * 0.08
    shape = np.clip(t / 0.025, 0, 1) * np.clip((length + 0.08 - t) / 0.08, 0, 1)
    return (x + breath) * shape * 0.6


def crackle(dur):
    n = int(dur * SR)
    x = np.zeros(n)
    idx = rng.integers(0, n, int(dur * 26))
    x[idx] = rng.standard_normal(len(idx)) * rng.random(len(idx)) ** 3
    return bp(x, 900, 7000) * 2.5 + lp(rng.standard_normal(n), 4000) * 0.015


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


def slam():
    n = int(0.4 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(40 + 70 * np.exp(-t * 18)) / SR) * env(n, 0.001, 0.22, 3)
    air = lp(rng.standard_normal(n), 3500) * env(n, 0.001, 0.05, 4) * 0.5
    return np.tanh((body + air) * 1.5) * 0.7


def scratch(length=0.44):
    # A short vocal-ish sound pushed back and forth under a "record".
    src_n = int(0.8 * SR)
    ts = np.arange(src_n) / SR
    voice = saw(150, src_n) + saw(151.5, src_n)
    src = bp(voice, 500, 1600) + bp(rng.standard_normal(src_n), 800, 3000) * 0.3
    src *= np.clip(ts / 0.02, 0, 1)
    n = int(length * SR)
    t = np.arange(n) / SR
    v = np.cos(2 * np.pi * (2 / length) * t) * 1.8
    pos = 0.15 + np.cumsum(v) / SR
    x = np.interp(pos * SR, np.arange(src_n), src)
    gate = np.clip(np.abs(v) / 0.5, 0, 1)
    return hp(x * gate, 250) * np.clip((length - t) / 0.02, 0, 1) * 0.8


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


# ---- Tracks -------------------------------------------------------------------------
def saas_launch():
    """96 BPM hip-hop: swung hats with rolls, 808, Rhodes keys, whistle hook, scratches,
    plus every keystroke and mouse click from saas-launch.cues.json."""
    import json
    import os
    cues = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'saas-launch.cues.json')))
    bpm, dur = cues['bpm'], 60.0
    b = 60 / bpm          # 0.625 s a beat
    BAR = 4 * b           # 2.5 s a bar
    m = Mix(dur)

    def st(bar, step):    # 16th-note step with swing on the off 16ths
        return bar * BAR + step * b / 4 + (0.03 if step % 2 else 0)

    # Fmaj9, Em7, Am9, Dm9 over G: a bright, bouncy loop.
    chords = [(29, [57, 60, 64, 67]), (28, [55, 59, 62, 64]), (33, [55, 59, 60, 64]), (31, [57, 60, 62, 65])]
    hook_a = [(0, 76, .5), (.5, 79, .5), (1, 81, .75), (2, 79, .5), (2.5, 76, .5), (3, 74, .9)]
    hook_b = [(.5, 72, .5), (1, 74, .5), (1.5, 76, 1.25), (3, 79, .9)]
    hook_bars = {4, 5, 11, 12, 13, 20, 21, 22}

    m.add(0, crackle(dur), 0.05)
    for bar in range(23):
        root, ch = chords[bar % 4]
        t0 = bar * BAR
        intro, hire, ask = bar <= 1, bar in (8, 9), bar in (14, 15)
        breakdown, build = bar == 16, bar == 17
        soft = 0.55 if (hire or ask) else 1.0   # room for the typing
        # Keys: on the one, a push on the "and" of 2, a stab on 4.
        bright = 1100 if intro else 4200
        for beat, length, vel in ((0, 1.4 * b, 1.0), (1.5, 0.45 * b, .7), (2.75, 0.4 * b, .65), (3.25, .7 * b, .8)):
            if intro and t0 + beat * b >= 3.75:
                continue
            x = lp(keys_chord(ch, length, vel), bright)
            tt = t0 + beat * b + (0.03 if (beat * 4) % 2 else 0)
            m.add(tt, x, 0.34 * soft, -0.3)
            m.add(tt + 0.012, x, 0.3 * soft, 0.3)
        if intro:
            for step in (4, 12):
                if st(bar, step) < 3.75:
                    m.add(st(bar, step), snap(), 0.45, 0.2)
            continue
        # Drums.
        kicks = [0, 7, 10] + ([13] if bar % 2 else [])
        if hire or ask:
            kicks = [0, 10]
        if breakdown:
            kicks = []
        if build:
            kicks = [0, 8]
        for i, s in enumerate(kicks):
            m.add(st(bar, s), boom(), 0.95)
            nxt = kicks[i + 1] if i + 1 < len(kicks) else 16
            bass_note = root + (7 if (s == 13) else 0)
            m.add(st(bar, s), sub808(bass_note, (nxt - s) * b / 4 + 0.02), 0.62 * soft)
        if breakdown:
            m.add(t0, sub808(root, BAR), 0.4)
        for s in (4, 12):
            if hire or ask:
                m.add(st(bar, s), snap(), 0.55, 0.15)
            elif not (build and s == 12):
                m.add(st(bar, s), snare(), 0.6)
        if bar % 2 == 0 and not (hire or ask or breakdown):
            m.add(st(bar, 15), snare(), 0.16)
        if build:   # snare roll into the drop at 45 s
            for k in range(8):
                m.add(t0 + 3 * b + k * b / 8, snare(), 0.18 + 0.05 * k)
        # Hats: swung 8ths and 16ths, with rolls at the end of phrases.
        roll = bar % 4 == 3 and not build
        for s in range(16):
            if roll and s >= 12:
                continue
            if s % 2 == 0:
                m.add(st(bar, s), hh(0.9 if s % 4 == 2 else 0.6), 1.0, 0.25)
            elif s in (3, 11) or (s == 15 and not ask):
                m.add(st(bar, s), hh(0.4), 1.0, 0.25)
        if roll:
            for k in range(12):
                m.add(t0 + 3 * b + k * b / 12, hh(0.35 + 0.05 * k), 1.0, -0.2 + 0.04 * k)
        elif bar % 4 == 1 and not (hire or ask):
            for k in range(6):
                m.add(t0 + 3.5 * b + k * b / 12, hh(0.4 + 0.08 * k), 1.0, 0.3)
        if bar % 2 and not (hire or ask):
            m.add(st(bar, 6), hh(0.5, True), 1.0, -0.25)
        # Whistle hook.
        if bar in hook_bars:
            for beat, mn, ln in (hook_a if bar % 2 == 0 else hook_b):
                m.add(t0 + beat * b, whistle(mn, ln * b), 0.24, 0.1)

    # Ending: last chord rings out with the final whistle note.
    t_end = 23 * BAR
    m.add(t_end, boom(), 1.0)
    m.add(t_end, sub808(29, 2.0), 0.6)
    m.add(t_end, lp(keys_chord([57, 60, 64, 67, 72], 2.2, 1.0), 4000), 0.4, -0.3)
    m.add(t_end + 0.012, lp(keys_chord([57, 60, 64, 67, 72], 2.2, 1.0), 4000), 0.36, 0.3)
    m.add(t_end, whistle(76, 1.6), 0.2)
    m.add(t_end, chime(84), 0.35)

    # ---- Sound design on the picture.
    # Typing and clicks (same keystroke formula as saas-launch.html).
    for s in cues['typing']:
        n = len(s['text'])
        dt = (s['t1'] - s['t0']) / n
        for i, ch in enumerate(s['text']):
            k = s['t0'] + dt * (i + 0.3 * np.sin(i * 7.3))
            m.add(k, keytap(ch == ' '), 0.85, 0.15 * np.sin(i))
    for c in cues['clicks']:
        m.add(c - 0.01, mouse(), 1.1)
    # "You can't." stop and the drop.
    m.add(3.75, slam(), 0.7)
    m.add(3.75, riser(1.25), 0.4)
    m.add(5.0, impact(), 0.5)
    for i in range(8):                      # one slam per word
        m.add(5.0 + i * b, slam(), 0.35, -0.3 + 0.08 * i)
    for t in (10.0, 27.5, 50.0):            # scratches into new sections
        m.add(t, scratch(), 0.42, -0.15)
    m.add(10.625, slam(), 0.3)
    m.add(11.25, impact(), 0.6)
    m.add(11.875, pop(800), 0.45)
    m.add(13.125, pop(1000), 0.3)
    for t in (14.45, 20.0, 35.0, 40.0, 52.3):
        m.add(t - 0.3, whoosh(0.6), 0.35)
    m.add(14.9, whoosh(0.9), 0.4)           # laptop rises
    for i in range(6):                      # team tags
        m.add(16.25 + i * b, pop(850 + i * 60), 0.42, -0.5 if i % 2 == 0 else 0.5)
    m.add(24.85, whoosh(0.5), 0.3)          # card flip
    m.add(25.0, sparkle(), 0.5)
    m.add(25.0, impact(), 0.35)
    for i in range(6):                      # confetti pops
        m.add(25.02 + i * 0.05, pop(1100 + i * 90), 0.22, -0.6 + 0.24 * i)
    m.add(25.625, slam(), 0.3)
    for i in range(6):                      # carousel steps
        m.add(27.5 + i * 2 * b - 0.05, whoosh(0.35), 0.22, 0.3 if i % 2 else -0.3)
    m.add(37.6, whoosh(0.3), 0.25)          # message sent
    for t in (38.125, 38.75, 39.375):
        m.add(t, pop(950), 0.4, -0.3)
    m.add(40.0, slam(), 0.4)
    m.add(40.625, slam(), 0.35)
    for i in range(4):                      # ticks
        m.add(41.875 + i * b, ding(86 + [0, 2, 4, 7][i]), 0.3, -0.3 + 0.2 * i)
    m.add(42.5, riser(2.5), 0.28)
    m.add(45.0, impact(), 0.4)
    m.add(46.0, whoosh(0.9), 0.3)           # day to night
    for i in range(4):                      # notifications
        m.add(46.875 + i * b, ding(91), 0.28, 0.45)
    m.add(50.0, slam(), 0.4)
    m.add(51.25, slam(), 0.35)
    m.add(52.5, impact(), 0.5)
    m.add(53.125, pop(800), 0.35)
    m.add(53.75, pop(1000), 0.35)
    m.add(55.7, chime(88), 0.35)
    m.add(55.7, sparkle(), 0.3)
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
