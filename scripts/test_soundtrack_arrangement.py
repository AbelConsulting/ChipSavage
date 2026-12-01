import sys
import unittest
from unittest.mock import patch

import generate_soundtrack as music


def collect_notes(name):
    with (
        patch.object(music, "SAMPLE_RATE", 10),
        patch.object(music, "add_note") as notes,
        patch.object(music, "add_drums"),
        patch.object(music, "normalize_and_loop"),
    ):
        music.compose_track(name, music.ARRANGEMENTS[name])
    return notes.call_args_list


class SoundtrackArrangementTests(unittest.TestCase):
    def test_worlds_have_distinct_instrumentation(self):
        menu = collect_notes("menu_theme")
        cave = collect_notes("cave_ambient")
        deeper_cave = collect_notes("ambient_cave_loop")
        boss_course = collect_notes("boss_theme")
        boss = collect_notes("boss_battle")
        voices = lambda notes: {call.args[5] for call in notes}
        count = lambda notes, voice: sum(call.args[5] == voice for call in notes)
        self.assertIn("clean", voices(menu))
        self.assertNotIn("drive", voices(menu))
        self.assertIn("chime", voices(cave))
        self.assertIn("drive", voices(boss))
        self.assertIn("lead", voices(boss))
        self.assertGreater(count(deeper_cave, "chime"), count(cave, "chime"))
        self.assertGreater(count(boss, "drive"), count(boss_course, "drive"))

    def test_generated_loop_is_deterministic_and_preserves_full_bar_length(self):
        track = music.ARRANGEMENTS["forest_theme"]
        with patch.object(music, "SAMPLE_RATE", 2000):
            first = music.compose_track("forest_theme", track)
            second = music.compose_track("forest_theme", track)
        self.assertEqual(first, second)
        self.assertEqual(len(first), int(16 * 4 * 60.0 / track.bpm * 2000))
        self.assertEqual(first[0], 0)
        self.assertEqual(first[-1], 0)
        self.assertAlmostEqual(max(abs(sample) for sample in first), 0.78, places=5)

    def test_missing_ogg_encoder_fails_before_writing_audio(self):
        with (
            patch.object(sys, "argv", ["generate_soundtrack.py"]),
            patch.object(music, "get_ffmpeg", return_value=None),
            patch.object(music, "write_wav") as write_wav,
        ):
            with self.assertRaisesRegex(RuntimeError, "ffmpeg is required"):
                music.main()
            write_wav.assert_not_called()


if __name__ == "__main__":
    unittest.main()
