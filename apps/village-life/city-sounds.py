# our own city bus sounds: a big diesel passing by with a pair of air horns, and a short double toot further away
import numpy as np, os, subprocess
R = 44100; g = np.random.default_rng(7); here = os.path.dirname(os.path.abspath(__file__)); out = os.path.join(here, '../../workers/village-life/public/snd')
def lp(x, k): c = np.cumsum(np.concatenate([[0], x])); return (c[k:] - c[:-k]) / k
def noise(n, k): x = lp(g.normal(size=n + k - 1), k); return x / x.std()
def horn(d, notes, vib=.003):
    q = np.arange(int(d * R)) / R; e = np.minimum(1, np.minimum(q / .035, (d - q) / .10)); w = sum(np.sin(2 * np.pi * p * k * q * (1 - .02 * np.exp(-q * 30)) + vib * 40 * np.sin(31 * q)) / k ** .7 for p in notes for k in range(1, 9)); return np.tanh(w * .55) * e
def save(name, x, af): x = x / abs(x).max() * .8; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-af', af, '-b:a', '64k', os.path.join(out, name)], input=x.astype('<f4').tobytes(), check=True)
# a bus comes, passes and pulls away: the pitch of the engine climbs, drops for a gear change and falls a little after it has gone by
T = 6.5; n = int(R * T); t = np.arange(n) / R; near = np.exp(-((t - 2.9) / 1.35) ** 2)
rev = np.interp(t, [0, 2.2, 2.45, 2.7, 5, 6.5], [21, 29, 28, 20, 27, 29]) * np.interp(t, [0, 2.6, 3.4, 6.5], [1.03, 1.02, .95, .94]); ph = np.cumsum(rev) / R
eng = sum(np.sin(2 * np.pi * ph * k + k) * a for k, a in ((1, .5), (2, 1), (3, .9), (4, .55), (6, .5), (8, .25), (12, .16))) * (1 + .18 * noise(n, 700)); eng = np.tanh(eng * .7) + .22 * noise(n, 40) * (.6 + .4 * np.sin(2 * np.pi * ph * 2)) + .18 * noise(n, 9) * near
x = eng * (.05 + .95 * near); air = np.zeros(n)
for s, d in ((1.35, .22), (1.66, .62)): h = horn(d, (277, 349, 415)); i = int(s * R); air[i:i + len(h)] += h
save('bus.mp3', .55 * x + .30 * air, 'highpass=f=40,lowpass=f=5600,aecho=0.8:0.5:70|130:0.18|0.10,afade=t=in:d=0.4,afade=t=out:st=5.6:d=0.9,volume=3dB,alimiter=limit=0.7')
n = int(R * 1.9); y = np.zeros(n)
for s, d in ((.05, .16), (.29, .55)): h = horn(d, (392, 494)); i = int(s * R); y[i:i + len(h)] += h
save('toot.mp3', y, 'highpass=f=200,lowpass=f=3400,aecho=0.8:0.7:90|170|260:0.3|0.2|0.12,volume=2dB,alimiter=limit=0.7')
