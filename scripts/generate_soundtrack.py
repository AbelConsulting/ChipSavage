"""Generate the original Chip Savage arcade-rock soundtrack."""

from __future__ import annotations

import argparse
import math
import random
import shutil
import struct
import subprocess
import wave
from array import array
from dataclasses import dataclass
from pathlib import Path

SAMPLE_RATE = 22050
ROOT = Path(__file__).resolve().parents[1]
MUSIC_DIR = ROOT / "assets" / "audio" / "music"
BARS = 16
BEATS_PER_BAR = 4
TAU = 2 * math.pi


@dataclass(frozen=True)
class Track:
    root: int
    bpm: int
    minor: bool
    style: str
    energy: float
    seed: int


ARRANGEMENTS = {
    "menu_theme": Track(52, 104, False, "menu", 0.42, 101),
    "gameplay": Track(52, 132, False, "drive", 0.72, 103),
    "forest_theme": Track(55, 116, False, "forest", 0.55, 107),
    "city_theme": Track(52, 126, True, "city", 0.72, 109),
    "action_theme": Track(50, 144, True, "drive", 0.88, 113),
    "cave_ambient": Track(50, 100, True, "cave", 0.48, 127),
    "ambient_cave_loop": Track(45, 108, True, "cave", 0.58, 131),
    "boss_theme": Track(45, 138, True, "boss", 0.90, 137),
    "boss_battle": Track(40, 154, True, "boss", 1.00, 139),
}

# Each phrase is (beat, duration in beats, scale degree above the chord).
# The opening lift, strike, and landing recur as the tour's musical identity.
MELODIES = {
    "menu": (
        ((0.5, 0.42, 0), (1.0, 0.42, 2), (1.5, 0.9, 4), (3.0, 0.8, 2)),
        ((0.0, 0.7, 4), (1.0, 0.7, 3), (2.0, 1.4, 2)),
        ((0.5, 0.42, 0), (1.0, 0.42, 2), (1.5, 0.9, 4), (3.0, 0.8, 5)),
        ((0.0, 0.65, 4), (0.75, 0.65, 2), (1.5, 0.6, 1), (2.25, 1.4, 0)),
    ),
    "forest": (
        ((0.5, 0.42, 0), (1.0, 0.42, 2), (1.5, 0.9, 4), (3.0, 0.8, 2)),
        ((0.25, 0.45, 2), (0.75, 0.45, 4), (1.25, 0.6, 5), (2.0, 1.2, 4)),
        ((0.0, 0.45, 4), (0.5, 0.45, 5), (1.0, 0.8, 7), (2.25, 0.55, 5), (3.0, 0.7, 4)),
        ((0.0, 0.7, 3), (0.75, 0.7, 2), (1.5, 0.7, 1), (2.5, 1.0, 0)),
    ),
    "drive": (
        ((0.0, 0.4, 0), (0.5, 0.4, 2), (1.0, 0.85, 4), (2.25, 0.4, 2), (2.75, 0.9, 0)),
        ((0.25, 0.4, 0), (0.75, 0.4, 2), (1.25, 0.8, 4), (2.5, 0.5, 5), (3.0, 0.8, 4)),
        ((0.0, 0.4, 4), (0.5, 0.4, 5), (1.0, 0.9, 7), (2.25, 0.4, 5), (2.75, 0.9, 4)),
        ((0.0, 0.45, 4), (0.5, 0.45, 2), (1.0, 0.45, 1), (1.5, 0.9, 0), (3.0, 0.7, 2)),
    ),
    "city": (
        ((0.0, 0.3, 0), (0.75, 0.3, 0), (1.5, 0.6, 3), (2.5, 0.4, 4), (3.0, 0.7, 3)),
        ((0.25, 0.3, 2), (0.75, 0.3, 3), (1.5, 0.6, 4), (2.5, 0.45, 2), (3.25, 0.5, 0)),
        ((0.0, 0.3, 4), (0.75, 0.3, 4), (1.5, 0.6, 5), (2.5, 0.4, 7), (3.0, 0.7, 5)),
        ((0.25, 0.3, 4), (0.75, 0.3, 3), (1.5, 0.6, 2), (2.5, 0.4, 1), (3.0, 0.7, 0)),
    ),
    "cave": (
        ((0.5, 0.65, 0), (1.5, 0.65, 2), (2.5, 1.0, 4)),
        ((0.5, 0.6, 4), (1.5, 0.6, 3), (2.5, 1.0, 1)),
        ((0.5, 0.65, 2), (1.5, 0.65, 4), (2.5, 1.0, 5)),
        ((0.5, 0.6, 4), (1.5, 0.6, 2), (2.5, 1.0, 0)),
    ),
    "boss": (
        ((0.0, 0.3, 0), (0.5, 0.3, 0), (1.0, 0.4, 3), (1.5, 0.8, 4), (2.75, 0.9, 2)),
        ((0.0, 0.35, 4), (0.5, 0.35, 3), (1.0, 0.35, 2), (1.5, 0.8, 0), (2.75, 0.9, 1)),
        ((0.0, 0.3, 4), (0.5, 0.3, 4), (1.0, 0.4, 5), (1.5, 0.8, 7), (2.75, 0.9, 5)),
        ((0.0, 0.35, 4), (0.5, 0.35, 3), (1.0, 0.35, 2), (1.5, 0.35, 1), (2.0, 1.4, 0)),
    ),
}

RHYTHMS = {
    "menu": (0.0, 2.0),
    "forest": (0.0, 1.5, 2.5),
    "drive": (0.0, 0.75, 1.5, 2.5, 3.25),
    "city": (0.0, 0.75, 1.75, 2.5, 3.25),
    "cave": (0.0, 2.0),
    "boss": (0.0, 0.5, 1.5, 2.0, 2.5, 3.5),
}


def midi_hz(note: float) -> float:
    return 440.0 * 2.0 ** ((note - 69.0) / 12.0)


def add_note(samples: array, start: float, duration: float, note: float,
             amplitude: float, voice: str) -> None:
    first = max(0, int(start * SAMPLE_RATE))
    count = min(int(duration * SAMPLE_RATE), len(samples) - first)
    if count <= 0:
        return
    frequency = midi_hz(note)
    step = TAU * frequency / SAMPLE_RATE
    harmonics = min(6, max(1, int((SAMPLE_RATE / 2 - 1) / frequency)))
    attack = max(1, int(SAMPLE_RATE * (0.018 if voice == "lead" else 0.008)))
    release = max(1, int(SAMPLE_RATE * min(0.10, duration * 0.35)))
    for i in range(count):
        t = i / SAMPLE_RATE
        phase = step * i
        envelope = min(1.0, i / attack, (count - i - 1) / release)
        if voice == "bass":
            value = 0.85 * math.sin(phase)
            if harmonics >= 2:
                value += 0.15 * math.sin(2 * phase)
        elif voice == "chime":
            value = math.sin(phase)
            if harmonics >= 3:
                value += 0.25 * math.sin(3 * phase)
            envelope *= math.exp(-3.2 * t)
        else:
            if voice == "lead":
                phase += 0.10 * min(1.0, t * 3) * math.sin(TAU * 5 * t)
            value = math.sin(phase)
            for harmonic in range(2, harmonics + 1):
                value += math.sin(phase * harmonic) / (harmonic * harmonic)
            if voice in ("drive", "lead"):
                value = math.tanh(value * (2.2 if voice == "drive" else 1.5))
            else:
                envelope *= math.exp(-1.5 * t)
        samples[first + i] += value * amplitude * envelope


def add_drums(samples: array, track: Track, rng: random.Random) -> None:
    beat = 60.0 / track.bpm
    for bar in range(BARS):
        intensity = track.energy * (0.72 if 8 <= bar < 12 else 1.0)
        for eighth in range(8):
            start = (bar * 4 + eighth / 2) * beat
            first = int(start * SAMPLE_RATE)
            if eighth % 2 == 0 and eighth in (0, 4):
                count = min(int(0.20 * SAMPLE_RATE), len(samples) - first)
                for i in range(max(0, count)):
                    t = i / SAMPLE_RATE
                    phase = TAU * (110 * t - 145 * t * t)
                    samples[first + i] += math.sin(phase) * math.exp(-19 * t) * 0.24 * intensity
            if eighth in (2, 6):
                count = min(int(0.12 * SAMPLE_RATE), len(samples) - first)
                for i in range(max(0, count)):
                    t = i / SAMPLE_RATE
                    noise = rng.uniform(-1, 1)
                    samples[first + i] += (noise * 0.7 + math.sin(TAU * 185 * t) * 0.3) * math.exp(-25 * t) * 0.12 * intensity
            if track.energy >= 0.65 or eighth % 2 == 0:
                count = min(int(0.035 * SAMPLE_RATE), len(samples) - first)
                previous = 0.0
                for i in range(max(0, count)):
                    t = i / SAMPLE_RATE
                    noise = rng.uniform(-1, 1)
                    samples[first + i] += (noise - previous) * math.exp(-90 * t) * 0.025 * intensity
                    previous = noise


def compose_track(name: str, track: Track) -> array:
    beat = 60.0 / track.bpm
    samples = array("f", [0.0]) * int(BARS * BEATS_PER_BAR * beat * SAMPLE_RATE)
    scale = (0, 2, 3, 5, 7, 8, 10) if track.minor else (0, 2, 4, 5, 7, 9, 11)
    progression = (0, 5, 3, 6) if track.minor else (0, 3, 5, 4)
    if name in ("ambient_cave_loop", "boss_battle"):
        progression = (0, 3, 5, 6)

    def pitch(degree: int) -> int:
        octave, index = divmod(degree, len(scale))
        return track.root + 12 * octave + scale[index]

    for bar in range(BARS):
        start = bar * 4 * beat
        chord = progression[bar % 4]
        breakdown = 8 <= bar < 12
        chorus = 4 <= bar < 8 or bar >= 12
        rhythm_voice = "clean" if track.style in ("menu", "forest", "cave") else "drive"
        rhythm = RHYTHMS[track.style]
        if name == "boss_battle":
            rhythm += (1.0, 3.0)
        for onset in rhythm:
            if breakdown and onset not in (0.0, 2.0):
                continue
            duration = (0.60 if rhythm_voice == "clean" else 0.32) * beat
            gain = 0.055 * (0.7 if breakdown else 1.0)
            add_note(samples, start + onset * beat, duration, pitch(chord), gain, rhythm_voice)
            add_note(samples, start + onset * beat, duration, pitch(chord + 4), gain * 0.65, rhythm_voice)
        for onset, degree in ((0.0, chord), (1.5, chord + 4), (2.0, chord), (3.0, chord + 4)):
            if breakdown and onset in (1.5, 3.0):
                continue
            add_note(samples, start + onset * beat, 0.40 * beat,
                     pitch(degree) - 12, 0.12, "bass")
        if name == "ambient_cave_loop":
            for onset, degree in ((0.25, 0), (1.25, 2), (2.25, 4), (3.25, 2)):
                add_note(samples, start + onset * beat, 0.4 * beat,
                         pitch(chord + degree) + 12, 0.025, "chime")
        for onset, duration, degree in MELODIES[track.style][bar % 4]:
            lead_note = pitch(chord + degree) + 12
            voice = "clean" if track.style in ("menu", "forest", "cave") else "lead"
            add_note(samples, start + onset * beat, duration * beat, lead_note, 0.11, voice)
            if track.style == "cave" and onset + 0.5 + duration < 4:
                add_note(samples, start + (onset + 0.5) * beat, duration * beat,
                         lead_note, 0.025, "chime")
            elif chorus and track.energy >= 0.70:
                add_note(samples, start + onset * beat, duration * beat,
                         pitch(chord + degree + 2) + 12, 0.035, "lead")
    add_drums(samples, track, random.Random(track.seed))
    normalize_and_loop(samples)
    return samples


def normalize_and_loop(samples: array, target_peak: float = 0.78) -> None:
    fade = min(int(0.012 * SAMPLE_RATE), len(samples) // 2)
    if fade > 1:
        for i in range(fade):
            gain = i / (fade - 1)
            samples[i] *= gain
            samples[-i - 1] *= gain
    peak = max((abs(value) for value in samples), default=0.0)
    if peak:
        scale = target_peak / peak
        for i in range(len(samples)):
            samples[i] *= scale


def write_wav(name: str, samples: array) -> Path:
    path = MUSIC_DIR / f"{name}.wav"
    MUSIC_DIR.mkdir(parents=True, exist_ok=True)
    pcm = array("h", (int(max(-1.0, min(1.0, value)) * 32767) for value in samples))
    if struct.pack("=h", 1) != struct.pack("<h", 1):
        pcm.byteswap()
    with wave.open(str(path), "wb") as output:
        output.setnchannels(1)
        output.setsampwidth(2)
        output.setframerate(SAMPLE_RATE)
        output.writeframes(pcm.tobytes())
    return path


def get_ffmpeg() -> str | None:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        try:
            import imageio_ffmpeg

            ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
        except (ImportError, RuntimeError):
            ffmpeg = None
    return ffmpeg


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate the original Chip Savage arcade-rock soundtrack.")
    parser.add_argument("--no-ogg", action="store_true", help="write WAV only; existing OGG files will not be updated")
    args = parser.parse_args()
    ffmpeg = None if args.no_ogg else get_ffmpeg()
    if not args.no_ogg and not ffmpeg:
        raise RuntimeError("ffmpeg is required to update OGG files; install it or explicitly use --no-ogg")

    for name, track in ARRANGEMENTS.items():
        samples = compose_track(name, track)
        path = write_wav(name, samples)
        if ffmpeg:
            subprocess.run(
                [ffmpeg, "-y", "-loglevel", "error", "-i", str(path),
                 "-c:a", "libvorbis", "-q:a", "5", str(path.with_suffix(".ogg"))],
                check=True,
            )
        print(f"{name}: {len(samples) / SAMPLE_RATE:.1f}s WAV" + (" + OGG" if ffmpeg else ""), flush=True)

    print(f"\nGenerated {len(ARRANGEMENTS)} original loops in {MUSIC_DIR}")


if __name__ == "__main__":
    main()
