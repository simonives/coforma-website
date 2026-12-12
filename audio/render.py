#!/usr/bin/env python3
"""The Coforma song: verse, chorus, verse, chorus, bridge, solo, verse, chorus, outro.

Usage: python3 audio/render.py   -> audio/band-v1.m4a and audio/band-v1.mp3 (needs ffmpeg)
Give the files a new version number when the music changes, so caches never serve an old one.
"""
import array
import json
import math
import pathlib
import random
import subprocess
import tempfile
import wave

import synth as s

OUT = s.OUT
SR, STEP, BAR = s.SR, s.STEP, s.BAR
TAIL = 3.0
BITRATE = "112k"

# ---------------------------------------------------------------- new riffs
# Bridge: half-time and heavy, leaning on the flat second.
BRIDGE = [
    [(0, 6, 0, "o"), (6, 2, 1, "m"), (8, 3, 0, "o"), (11, 1, 0, "x"), (12, 4, 1, "o")],
    [(0, 6, 0, "o"), (6, 2, 1, "m"), (8, 4, 3, "o"), (12, 2, 1, "o"), (14, 2, 0, "o")],
]
BUILD = [(i, 1, semi, "m") for i, semi in enumerate([0, 0, 0, 0, 3, 3, 3, 3, 5, 5, 5, 5, 6, 6, 7, 7])]
STAB = [(0, 2, 0, "o")]
FINAL = [(0, 16, 0, "o")]

# Solo: (bar, step, length, semitones above D4, effect). D blues: 0 3 5 6 7 10 12.
SOLO = [
    # phrase 1: a question and an answer
    (0, 0, 3, 0, None), (0, 3, 1, 3, None), (0, 4, 4, 5, "bend"), (0, 10, 2, 3, None), (0, 12, 4, 0, "vib"),
    (1, 2, 2, 7, None), (1, 4, 2, 10, None), (1, 6, 6, 12, "bend"), (1, 14, 2, 10, None),
    (2, 0, 3, 7, None), (2, 3, 1, 6, None), (2, 4, 2, 5, None), (2, 6, 2, 3, None), (2, 8, 8, 5, "vib"),
    (3, 4, 1, 0, None), (3, 5, 1, 3, None), (3, 6, 1, 5, None), (3, 7, 1, 6, None), (3, 8, 8, 7, "bend"),
    # phrase 2: higher, with long bends
    (4, 0, 8, 12, "bend"), (4, 8, 2, 15, None), (4, 10, 2, 12, None), (4, 12, 4, 10, "vib"),
    (5, 0, 2, 12, None), (5, 2, 2, 10, None), (5, 4, 2, 7, None), (5, 6, 10, 10, "bend"),
    (6, 0, 8, 17, "bend"), (6, 8, 4, 15, None), (6, 12, 4, 12, "vib"),
    (7, 0, 2, 10, None), (7, 2, 2, 7, None), (7, 4, 2, 6, None), (7, 6, 2, 5, None), (7, 8, 8, 0, "sweep"),
    # phrase 3: switch stutters
    (8, 0, 8, 12, "stutter"), (8, 8, 8, 15, "stutter"),
    (9, 0, 8, 17, "stutter"), (9, 8, 4, 15, "stutter"), (9, 12, 4, 12, "stutter"),
    (10, 0, 6, 19, "stutter"), (10, 8, 6, 17, "stutter"), (11, 0, 16, 12, "sweep"),
    # phrase 4: the run and the dive upwards
    *[(12, i, 1, semi, None) for i, semi in enumerate([0, 3, 5, 6, 7, 6, 5, 3, 5, 6, 7, 10, 12, 10, 7, 6])],
    *[(13, i, 1, semi, None) for i, semi in enumerate([7, 10, 12, 15, 12, 10, 7, 10, 12, 15, 17, 18, 19, 18, 17, 15])],
    (14, 0, 4, 19, "bend"), (14, 4, 4, 22, "bend"), (14, 8, 8, 24, "vib"),
    (15, 0, 16, 12, "sweep"),
]


def arrangement():
    """Return the bars and the sections: bars are (section, guitar events, bass events)."""
    verse = lambda i: s.VERSE_A if i % 2 == 0 else s.VERSE_B
    chorus = lambda i: s.CHORUS[i % 2]
    parts = [
        ("Verse 1", "verse", [(verse(i), verse(i)) for i in range(16)]),
        ("Chorus 1", "chorus", [(chorus(i), chorus(i)) for i in range(8)]),
        ("Verse 2", "verse", [(verse(i), verse(i)) for i in range(16)]),
        ("Chorus 2", "chorus", [(chorus(i), chorus(i)) for i in range(8)]),
        ("Bridge", "bridge", [(BRIDGE[i % 2], BRIDGE[i % 2]) for i in range(7)] + [(BUILD, BUILD)]),
        ("Solo", "solo", [(verse(i), verse(i)) for i in range(12)]
                         + [(chorus(i), chorus(i)) for i in range(4)]),
        # verse 3 drops to bass and drums for four bars, then the guitars return
        ("Verse 3", "verse", [([], verse(i)) for i in range(4)]
                             + [(verse(i), verse(i)) for i in range(4, 16)]),
        ("Chorus 3", "chorus", [(chorus(i), chorus(i)) for i in range(8)]),
        ("Outro", "outro", [(chorus(i), chorus(i)) for i in range(4)]
                           + [(s.VERSE_A, s.VERSE_A), (s.VERSE_B, s.VERSE_B), (STAB, STAB), (FINAL, FINAL)]),
    ]
    bars, sections = [], []
    for title, kind, content in parts:
        sections.append({"name": title, "kind": kind, "bar": len(bars), "bars": len(content),
                         "at": round(len(bars) * BAR, 2)})
        bars.extend((kind, guitar, bass) for guitar, bass in content)
    return bars, sections


def drum_hits(kind, position, length):
    """Kick and snare steps for one bar."""
    if kind == "bridge":
        return [0, 3, 10], [8]
    if kind == "outro" and position >= length - 2:
        return [0], []  # the stab and the last chord
    if kind in ("chorus", "outro"):
        return s.KICK_CHORUS, s.SNARE
    return s.KICK_VERSE, s.SNARE


def drum_track(bars, sections):
    kick, snare, hat, open_hat, crash = s.drum_kit()
    rng = random.Random(13)
    out = s.buf(len(bars) * BAR + TAIL)
    kicks_at = []
    for sec in sections:
        kind, length = sec["kind"], sec["bars"]
        for position in range(length):
            index = sec["bar"] + position
            ending = kind == "outro" and position >= length - 2
            kicks, snares = drum_hits(kind, position, length)
            for step in kicks:
                at = s.when(index, step)
                kicks_at.append(at)
                s.add(out, kick, at, rng.uniform(0.9, 1.0))
            for step in snares:
                s.add(out, snare, s.when(index, step), rng.uniform(0.78, 0.88))
            if ending:
                s.add(out, crash, s.when(index, 0), 0.6)
                continue
            if kind != "bridge":
                for step in s.GHOSTS:
                    s.add(out, snare, s.when(index, step), rng.uniform(0.1, 0.2))
            loud = kind in ("chorus", "outro", "bridge") or (kind == "solo" and position >= 12)
            for step in range(0, 16, 4 if kind == "bridge" else 2):
                accent = 1.0 if step % 4 == 0 else 0.6
                s.add(out, open_hat if loud else hat, s.when(index, step) + rng.uniform(-0.002, 0.002),
                      accent * (0.22 if loud else 0.34) * rng.uniform(0.8, 1.1))
            if position == length - 1 or (kind == "verse" and position == 7):
                for step, level in ((10, 0.4), (11, 0.45), (13, 0.55), (14, 0.7), (15, 0.85)):
                    s.add(out, snare, s.when(index, step), level)
            if (kind in ("chorus", "outro") and position % 4 == 0) or (kind in ("solo", "bridge") and position == 0):
                s.add(out, crash, index * BAR, 0.45)
    return out, kicks_at


def duck(track, kicks_at, depth=0.45, recover=0.09):
    for at in kicks_at:
        start = int(at * SR)
        for k in range(int(recover * 3 * SR)):
            if start + k < len(track):
                track[start + k] *= 1 - depth * math.exp(-k / SR / recover)


# ---------------------------------------------------------------- lead guitar
def lead_note(semi, seconds, effect, rng):
    """A plucked string whose length can change while it rings: bends, vibrato, sweeps."""
    base = s.D2 * 4 * 2 ** (semi / 12)
    size = int(SR / 60)
    line = [0.0] * size
    period, last = int(SR / base), 0.0
    for i in range(size - period - 2, size):
        last += 0.85 * (rng.uniform(-1, 1) - last)
        line[i] = last
    out = s.buf(seconds)
    w, prev, n = 0, 0.0, len(out)
    for i in range(n):
        t, part = i / SR, i / n
        shift = 0.0
        if effect == "bend":
            shift = -2 * max(0.0, 1 - t / (STEP * 1.5))
        elif effect == "sweep":
            shift = 12 * part * part
        if effect in ("vib", "bend") and t > 0.22:
            shift += 0.3 * math.sin(2 * math.pi * 5.6 * t)
        read = (w - (SR / (base * 2 ** (shift / 12)) - 0.5)) % size
        j = int(read)
        value = line[j] + (read - j) * (line[(j + 1) % size] - line[j])
        out[i] = value
        line[w] = 0.999 * 0.5 * (value + prev)
        prev = value
        w = (w + 1) % size
    fade = min(n, int(0.006 * SR))
    for k in range(fade):
        out[n - 1 - k] *= k / fade
    return out


def lead_track(total_bars, first_bar):
    rng = random.Random(17)
    dry = s.buf(total_bars * BAR + TAIL)
    for bar, step, length, semi, effect in SOLO:
        note = lead_note(semi, length * STEP * 0.96, effect, rng)
        s.add(dry, note, s.when(first_bar + bar, step), 1.0)
    pre = s.biquad(s.biquad(dry, "hp", 200), "peak", 1200, 0.8, 7)
    driven = array.array("d", (math.tanh(12 * v) for v in pre))
    # the switch stutter chops the amplified sound, as a guitarist's pickup switch would
    for bar, step, length, _, effect in SOLO:
        if effect == "stutter":
            start = int(s.when(first_bar + bar, step) * SR)
            half = int(STEP * SR / 2)
            for k in range(int(length * STEP * SR)):
                if (k // half) % 2 and start + k < len(driven):
                    driven[start + k] = 0.0
    cab = s.biquad(s.biquad(driven, "hp", 140), "peak", 2400, 1.0, 3)
    cab = s.biquad(s.biquad(cab, "lp", 4200, 0.8), "lp", 5500)
    echo = array.array("d", cab)
    delay = int(3 * STEP * SR)
    for i in range(delay, len(echo)):
        echo[i] += echo[i - delay] * 0.28
    return echo


# ---------------------------------------------------------------- output
def encode(name, left, right, formats, loudness=-16):
    """Two-pass loudness so quiet and loud sections keep their difference."""
    scale = 0.9 / s.peak_of(left, right)
    pcm = array.array("h")
    for l, r in zip(left, right):
        pcm.append(int(l * scale * 32767))
        pcm.append(int(r * scale * 32767))
    target = f"loudnorm=I={loudness}:TP=-1.5:LRA=20"
    with tempfile.TemporaryDirectory() as tmp:
        wav = pathlib.Path(tmp) / "a.wav"
        with wave.open(str(wav), "wb") as f:
            f.setnchannels(2)
            f.setsampwidth(2)
            f.setframerate(SR)
            f.writeframes(pcm.tobytes())
        first = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(wav), "-af",
                                target + ":print_format=json", "-f", "null", "-"],
                               check=True, capture_output=True, text=True).stderr
        m, _ = json.JSONDecoder().raw_decode(first[first.rindex("{"):])
        second = (f"{target}:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
                  f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}")
        for ext in formats:
            codec = ["-c:a", "aac", "-b:a", BITRATE, "-movflags", "+faststart"] if ext == "m4a" \
                else ["-c:a", "libmp3lame", "-b:a", BITRATE]
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-af", second,
                            "-ar", str(SR), *codec, str(OUT / f"{name}.{ext}")], check=True)


def main():
    bars, sections = arrangement()
    solo = next(sec for sec in sections if sec["name"] == "Solo")

    drums, kicks_at = drum_track(bars, sections)
    drums = s.room(drums, 0.22)
    bass = s.bass_track([(kind, bass_events) for kind, _, bass_events in bars])
    duck(bass, kicks_at)
    rhythm = [(kind, guitar) for kind, guitar, _ in bars]
    left_gtr, right_gtr = s.guitar_track(rhythm, 3), s.guitar_track(rhythm, 5)
    lead = lead_track(len(bars), solo["bar"])

    n = len(drums)
    for track in (bass, left_gtr, right_gtr, lead):
        track.extend([0.0] * (n - len(track)))
        del track[n:]

    d_gain = 0.62 / s.peak_of(drums)
    b_gain = 0.48 / s.peak_of(bass)
    g_gain = 0.30 / s.peak_of(left_gtr, right_gtr)
    l_gain = 0.34 / s.peak_of(lead)
    # the rhythm guitars step back while the lead plays
    solo_from, solo_to = int(solo["at"] * SR), int((solo["at"] + solo["bars"] * BAR) * SR)
    mix_l, mix_r = s.buf(n / SR), s.buf(n / SR)
    del mix_l[n:], mix_r[n:]
    for i in range(min(n, len(mix_l))):
        g = g_gain * (0.7 if solo_from <= i < solo_to else 1.0)
        centre = drums[i] * d_gain + bass[i] * b_gain + lead[i] * l_gain
        mix_l[i] = math.tanh(1.2 * (centre + g * (left_gtr[i] * 0.95 + right_gtr[i] * 0.2)))
        mix_r[i] = math.tanh(1.2 * (centre + g * (right_gtr[i] * 0.95 + left_gtr[i] * 0.2)))
    s.compress(mix_l, mix_r)
    fade = int(1.5 * SR)
    for k in range(fade):
        for channel in (mix_l, mix_r):
            channel[len(channel) - 1 - k] *= k / fade

    encode("band-v1", mix_l, mix_r, ("m4a", "mp3"))
    print(f"rendered {len(bars)} bars, {len(mix_l) / SR:.1f} s")


if __name__ == "__main__":
    main()
