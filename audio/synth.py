"""Instruments and effects for the Coforma soundtrack (pure Python, deterministic).

Plucked-string (Karplus-Strong) guitar and bass in drop D, and synthesised drums.
"""
import array
import math
import pathlib
import random

OUT = pathlib.Path(__file__).resolve().parent
SR = 44100
BPM = 108.0
STEP = 60.0 / BPM / 4  # one sixteenth
BAR = STEP * 16
SWING = 0.55  # share of each eighth taken by its first sixteenth (0.5 is straight)


def when(bar, step):
    return bar * BAR + step * STEP + ((SWING - 0.5) * 2 * STEP if step % 2 else 0.0)
D2 = 73.416  # low string of the guitar in drop D; the bass sits an octave below

# ---------------------------------------------------------------- the song
# Each event: (step 0-15, length in steps, semitones above D, style)
# styles: "m" palm muted, "o" open ringing, "x" dead-note scratch
VERSE_A = [(0, 2, 0, "m"), (3, 1, 0, "x"), (4, 1, 0, "m"), (6, 2, 3, "m"), (8, 1, 0, "x"),
           (9, 1, 0, "m"), (10, 2, 5, "m"), (13, 1, 0, "x"), (14, 2, 6, "m")]
VERSE_B = [(0, 2, 0, "m"), (3, 1, 0, "x"), (4, 1, 0, "m"), (6, 1, 10, "m"), (7, 1, 12, "m"),
           (10, 1, 0, "x"), (11, 1, 8, "m"), (12, 2, 7, "m"), (14, 1, 6, "m"), (15, 1, 5, "m")]
CHORUS = [
    [(0, 6, 0, "o"), (7, 1, 0, "x"), (8, 4, 0, "o"), (12, 2, 3, "o"), (14, 2, 5, "o")],
    [(0, 6, 8, "o"), (7, 1, 0, "x"), (8, 4, 7, "o"), (12, 4, 5, "o")],
]

KICK_VERSE = [0, 6, 9, 10]
KICK_CHORUS = [0, 2, 8, 10, 11]
SNARE = [4, 12]
GHOSTS = [7, 15]


# ---------------------------------------------------------------- tools
def buf(seconds):
    return array.array("d", bytes(8 * int(seconds * SR)))


def add(dst, src, at, gain=1.0):
    start = int(at * SR)
    end = min(len(dst), start + len(src))
    for i in range(max(0, start), end):
        dst[i] += src[i - start] * gain


def biquad(x, kind, freq, q=0.707, gain_db=0.0):
    w = 2 * math.pi * freq / SR
    cw, alpha = math.cos(w), math.sin(w) / (2 * q)
    if kind == "lp":
        b0, b1, b2 = (1 - cw) / 2, 1 - cw, (1 - cw) / 2
        a0, a1, a2 = 1 + alpha, -2 * cw, 1 - alpha
    elif kind == "hp":
        b0, b1, b2 = (1 + cw) / 2, -(1 + cw), (1 + cw) / 2
        a0, a1, a2 = 1 + alpha, -2 * cw, 1 - alpha
    else:  # peak
        amp = 10 ** (gain_db / 40)
        b0, b1, b2 = 1 + alpha * amp, -2 * cw, 1 - alpha * amp
        a0, a1, a2 = 1 + alpha / amp, -2 * cw, 1 - alpha / amp
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    y = array.array("d", bytes(8 * len(x)))
    x1 = x2 = y1 = y2 = 0.0
    for i, v in enumerate(x):
        o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, v, y1, o
        y[i] = o
    return y


def pluck(freq, seconds, rng, decay, bright, position=0.18):
    """Karplus-Strong string with a fractional delay, so it stays in tune."""
    period = SR / freq - 0.5  # the averaging filter adds half a sample
    n = int(period)
    frac = period - n
    noise, last = [], 0.0
    for _ in range(n + 2):
        last += bright * (rng.uniform(-1, 1) - last)
        noise.append(last)
    comb = max(1, int(position * n))  # where the pick strikes the string
    line = [noise[i] - noise[i - comb] for i in range(len(noise))]
    mean = sum(line) / len(line)
    line = [v - mean for v in line]
    out = buf(seconds)
    size = n + 2
    w = 0
    prev = 0.0
    for i in range(len(out)):
        a = line[(w - n) % size]
        b = line[(w - n - 1) % size]
        s = a + frac * (b - a)
        out[i] = s
        line[w] = decay * 0.5 * (s + prev)
        prev = s
        w = (w + 1) % size
    release = min(len(out), int(0.008 * SR))
    for k in range(release):  # stop the note without a click
        out[len(out) - 1 - k] *= k / release
    return out


def hz(semitones, octave=0):
    return D2 * 2 ** (semitones / 12 + octave)


# ---------------------------------------------------------------- guitar
def guitar_note(semi, length, style, rng):
    seconds = length * STEP
    if style == "x":
        seconds, decay, bright = STEP * 0.7, 0.90, 0.9
    elif style == "m":
        seconds, decay, bright = seconds * 0.85, 0.985, 0.55
    else:
        decay, bright = 0.997, 0.8
    out = buf(seconds)
    # Drop D power chord: root, fifth and octave through one amplifier.
    for ratio, level in ((1.0, 1.0), (1.4983, 0.75), (2.0, 0.55)):
        add(out, pluck(hz(semi) * ratio * rng.uniform(0.999, 1.001), seconds, rng, decay, bright),
            0.0, level)
    return out


def guitar_track(bars, seed):
    rng = random.Random(seed)
    dry = buf(len(bars) * BAR + 0.5)
    for index, (_, events) in enumerate(bars):
        for step, length, semi, style in events:
            late = rng.uniform(-0.004, 0.006)
            add(dry, guitar_note(semi, length, style, rng), when(index, step) + late,
                0.6 if style == "x" else 1.0)
    pre = biquad(dry, "hp", 110)
    pre = biquad(pre, "peak", 900, 0.8, 6)
    driven = array.array("d", (math.tanh(9 * v + 0.25) - math.tanh(0.25) for v in pre))
    cab = biquad(driven, "hp", 80)
    cab = biquad(cab, "peak", 420, 1.0, -5)
    cab = biquad(cab, "peak", 2200, 1.0, 4)
    cab = biquad(cab, "lp", 4600, 0.8)
    return biquad(biquad(cab, "lp", 5200), "lp", 6000)


# ---------------------------------------------------------------- bass
def bass_track(bars):
    rng = random.Random(7)
    dry = buf(len(bars) * BAR + 0.5)
    for index, (section, events) in enumerate(bars):
        notes = list(events)
        if section == "verse":  # octave pop answering the guitar
            notes.append((2, 1, 12, "m"))
        for step, length, semi, style in notes:
            seconds = STEP * 0.6 if style == "x" else length * STEP * 0.92
            decay = 0.93 if style == "x" else 0.996
            note = pluck(hz(semi, -1), seconds, rng, decay, 0.85 if step == 2 else 0.45, 0.12)
            sub = buf(seconds)
            if style != "x":
                f = hz(semi, -1)
                for i in range(len(sub)):
                    sub[i] = math.sin(2 * math.pi * f * i / SR) * math.exp(-i / SR / 0.45)
                fade = min(len(sub), int(0.008 * SR))
                for k in range(fade):
                    sub[len(sub) - 1 - k] *= k / fade
            at = when(index, step) + rng.uniform(-0.002, 0.004)
            add(dry, note, at, 0.5 if style == "x" else 1.0)
            add(dry, sub, at, 0.45)
    low = biquad(biquad(dry, "lp", 130), "lp", 130)
    mid = array.array("d", (math.tanh(5 * v) for v in biquad(dry, "hp", 130)))
    mid = biquad(biquad(mid, "peak", 800, 1.0, 4), "lp", 2600)
    return array.array("d", (l + 0.55 * m for l, m in zip(low, mid)))


# ---------------------------------------------------------------- drums
def env(seconds, tau, make):
    out = buf(seconds)
    for i in range(len(out)):
        t = i / SR
        out[i] = make(t) * math.exp(-t / tau)
    return out


def drum_kit():
    rng = random.Random(11)
    noise = lambda t: rng.uniform(-1, 1)
    kick = env(0.35, 0.11, lambda t: math.sin(2 * math.pi * (50 * t + 100 * 0.03 * (1 - math.exp(-t / 0.03)))))
    add(kick, env(0.01, 0.002, noise), 0.0, 0.4)
    body = env(0.25, 0.06, lambda t: math.sin(2 * math.pi * 190 * t))
    rattle = biquad(biquad(env(0.3, 0.085, noise), "hp", 1400), "lp", 8000)
    snare = buf(0.3)
    add(snare, body, 0.0, 0.65)
    add(snare, rattle, 0.0, 0.9)
    hat = biquad(biquad(env(0.08, 0.018, noise), "hp", 7000), "hp", 7000)
    open_hat = biquad(env(0.4, 0.14, noise), "hp", 6500)
    crash = biquad(env(1.6, 0.55, noise), "hp", 3500)
    return kick, snare, hat, open_hat, crash


# ---------------------------------------------------------------- mix
def room(x, level):
    """A few short echoes, darkened: enough to put the players in one room."""
    wet = array.array("d", x)
    for delay, gain in ((0.017, 0.5), (0.029, 0.4), (0.043, 0.3), (0.061, 0.22), (0.083, 0.15)):
        d = int(delay * SR)
        for i in range(d, len(x)):
            wet[i] += x[i - d] * gain
    wet = biquad(wet, "lp", 5000)
    return array.array("d", (a + level * w for a, w in zip(x, wet)))


def compress(left, right, threshold=0.45, ratio=3.0):
    level = 0.0
    attack, release = math.exp(-1 / (0.008 * SR)), math.exp(-1 / (0.12 * SR))
    for i in range(len(left)):
        x = max(abs(left[i]), abs(right[i]))
        k = attack if x > level else release
        level = k * level + (1 - k) * x
        if level > threshold:
            g = (threshold + (level - threshold) / ratio) / level
            left[i] *= g
            right[i] *= g


def peak_of(*channels):
    return max(max(abs(v) for v in c) for c in channels) or 1.0
