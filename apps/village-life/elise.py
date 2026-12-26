# Für Elise (Beethoven, public domain) the way a bread tuk-tuk plays it: a cheap music chip through a horn speaker on the roof
import numpy as np, os, subprocess
R = 44100; here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '../../workers/village-life/public/snd/elise.mp3')
N = {n: i for i, n in enumerate('C C# D D# E F F# G G# A A# B'.split())}; S = .152        # S = one sixteenth
hz = lambda n: 440 * 2 ** ((N[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
def bar(end): return f'E5 D#5 E5 D#5 E5 B4 D5 C5 A4:2 -:1 C4 E4 A4 B4:2 -:1 E4 G#4 B4 C5:2 -:1 E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4:2 -:1 C4 E4 A4 B4:2 -:1 E4 C5 B4 A4:{end}'
TUNE = (bar(2) + ' -:1 B4 C5 D5 E5:3 G4 F5 E5 D5:3 F4 E5 D5 C5:3 E4 D5 C5 B4:2 -:1 E4 E5:2 -:1 E5 D#5 ' + bar(5)[7:]).split()
BASS = {'A4:2': 'A2 E3 A3', 'B4:2': 'E2 E3 G#3', 'C5:2': 'A2 E3 A3', 'E5:3': 'C3 G3 C4', 'D5:3': 'G2 G3 B3', 'C5:3': 'A2 E3 A3', 'A4:5': 'A2 E3 A3'}
total = sum(int(n.split(':')[1]) if ':' in n else 1 for n in TUNE) * S + 1; x = np.zeros(int(total * R))
def note(t, f, d, v):
    q = np.arange(int(d * R)) / R; i = int(t * R); w = np.tanh(3.5 * np.sin(2 * np.pi * f * q)) * .6 + .35 * np.sin(4 * np.pi * f * q) + .16 * np.sin(6 * np.pi * f * q); e = np.minimum(1, q / .004) * np.exp(-q * 3.4) * np.minimum(1, (d - q) / .02); x[i:i + len(q)] += v * w * e
t = .05
for n in TUNE:
    p, k = (n.split(':') + ['1'])[:2]; k = int(k)
    if p != '-': note(t, hz(p), k * S + .16, .8)
    for i, b in enumerate(BASS.get(n, '').split()): note(t + i * S, hz(b) * 2, S + .12, .30)
    t += k * S
q = np.arange(len(x)) / R; x = np.interp(q + .0011 * np.sin(2 * np.pi * .9 * q), q, x)        # the motor makes the pitch swim a little
x = np.tanh(x * 1.5); T = len(x) / R; x *= np.interp(q, [0, 3.5, 6, T - 5, T], [.16, .55, 1, .8, .0])     # it comes, stops, and drives off
x = x / abs(x).max() * .8; print(round(T, 1), 's')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-af', 'highpass=f=420,lowpass=f=3300,equalizer=f=1500:t=q:w=1.2:g=5,aecho=0.8:0.6:55|120:0.22|0.12,alimiter=limit=0.7', '-b:a', '64k', out], input=x.astype('<f4').tobytes(), check=True)
