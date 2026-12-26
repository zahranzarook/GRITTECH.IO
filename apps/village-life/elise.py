# Für Elise (Beethoven, public domain) the way a real choon paan tuk-tuk plays it: one plain beep at a time from a cheap chip, a bit out
# of tune on the low notes, no gaps between notes, through a horn speaker on the roof. Our own recording, made from
# measurements of the notes, speed and tone of a street clip; no sound of the clip is used. usage: elise.py [output.mp3]
import numpy as np, os, subprocess, sys
R = 44100; S = .2134; out = (sys.argv + [os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../workers/village-life/public/snd/elise.mp3')])[1]
HZ = {'C5': 539, 'F5': 685, 'F#5': 723, 'G5': 769, 'G#5': 819, 'A#5': 917, 'C6': 1026, 'C#6': 1098, 'D#6': 1229, 'E6': 1307, 'F6': 1397, 'F#6': 1462}
TUNE = 'F6 E6 F6 E6 F6 C6 D#6 C#6 A#5:3 C5 F5 A#5 C6:3 F5 G5 C6 C#6:3 F5 F6 E6 F6 E6 F6 C6 D#6 C#6 A#5:3'.split()      # about eight seconds, the time he needs to cross
notes = [(HZ[n.split(':')[0]], int((n + ':1').split(':')[1])) for n in TUNE]; T = sum(k for _, k in notes) * S; x = np.zeros(int((T + .3) * R)); t = 0
for f, k in notes:
    q = np.arange(int(k * S * R)) / R; low = np.clip((950 - f) / 300, 0, 1); third = .03 + .22 * low       # the horn hardly carries the low notes, so their overtones stand out
    w = np.sin(2 * np.pi * f * q) + (.02 + .07 * low) * np.sin(4 * np.pi * f * q) + third * np.sin(6 * np.pi * f * q) + .02 * np.sin(10 * np.pi * f * q)
    i = int(t * R); x[i:i + len(q)] += w * np.minimum(1, q / .0012) * np.minimum(1, (q[-1] - q) / .0012) * (.72 + .28 * np.exp(-q * 5)); t += k * S
q = np.arange(len(x)) / R; x = np.interp(q * (1 - .0009 * np.clip(q - 4, 0, 3) / 3), q, x)       # it drives past: a hair lower on the way out
x *= np.interp(q, [0, 2, 3.8, 5.5, T - .8, T], [.3, .6, 1, .9, .35, .1]); x = x / abs(x).max() * .8; print(round(T, 1), 's')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-af', 'highpass=f=350,lowpass=f=6000,aecho=0.9:0.35:70|130:0.10|0.06,volume=-1dB', '-b:a', '96k', out], input=x.astype('<f4').tobytes(), check=True)
