"""Find the kick-drum hits in a video's beat and store them in its cues file, so the picture can bump on them.

    python3 tools/motion/beatmap.py saas-launch

Reads "beat" from tools/motion/<name>.cues.json, writes "kicks" (seconds) back into it. Needs numpy, scipy and ffmpeg.
"""
import json
import os
import re
import subprocess
import sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, find_peaks

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 22050


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<i2').astype(np.float32) / 32768


def kicks(x):
    low = sosfiltfilt(butter(4, 110 / (SR / 2), 'low', output='sos'), x)
    hop = 64
    e = np.sqrt(np.convolve(low ** 2, np.ones(hop * 4) / (hop * 4), 'same'))[::hop]
    rise = np.maximum(np.diff(e, prepend=e[0]), 0)
    rise /= np.percentile(rise, 99.5) + 1e-9
    peaks, _ = find_peaks(rise, height=0.6, distance=int(0.2 * SR / hop))
    return [round(float(i * hop / SR), 3) for i in peaks]


if __name__ == '__main__':
    name = sys.argv[1]
    cue_path = os.path.join(HERE, f'{name}.cues.json')
    cues = json.load(open(cue_path))
    cues['kicks'] = kicks(load(os.path.join(HERE, cues['beat'])))
    with open(cue_path, 'w') as f:
        text = json.dumps(cues, indent=2, ensure_ascii=False)
        # Keep number lists on one line each.
        text = re.sub(r'\[\s*([-0-9.,\s]+?)\s*\]', lambda m: '[' + ', '.join(v.strip() for v in m.group(1).split(',')) + ']', text)
        f.write(text)
        f.write('\n')
    print(f"{len(cues['kicks'])} kicks written to {cue_path}")
