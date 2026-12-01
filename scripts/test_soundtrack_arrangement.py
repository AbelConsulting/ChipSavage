import unittest
from unittest.mock import patch

import generate_soundtrack as music


def collect_notes(name):
    with (
        patch.object(music, "SAMPLE_RATE", 10),
        patch.object(music, "add_note") as notes,
        patch.object(music, "add_drums") as drums,
        patch.object(music, "normalize_and_loop"),
    ):
        music.compose_track(name, music.ARRANGEMENTS[name])
    return notes.call_args_list, drums.call_count


class SoundtrackArrangementTests(unittest.TestCase):
    def test_lead_connects_close_notes_without_filling_intentional_rests(self):
        notes, _ = collect_notes("gameplay")
        beat = 60.0 / music.ARRANGEMENTS["gameplay"][1]
        lead = [call for call in notes if call.kwargs.get("voice") == "sax"]
        first_bar = [call for call in lead if call.args[1] < 4 * beat]
        self.assertEqual([call.args[3] for call in first_bar], [65, 69, 72, 74, 77, 74])
        self.assertAlmostEqual(first_bar[0].args[2], 0.79 * beat)
        self.assertAlmostEqual(first_bar[2].args[2], 0.34 * beat)
        self.assertEqual(music.connected_length(0, 0.5, 1), 0.5)

    def test_layers_follow_track_energy_and_menu_remains_percussion_free(self):
        menu, menu_drums = collect_notes("menu_theme")
        forest, _ = collect_notes("forest_theme")
        boss, _ = collect_notes("boss_battle")
        count = lambda notes, voice: sum(call.kwargs.get("voice") == voice for call in notes)
        self.assertEqual(menu_drums, 0)
        self.assertGreater(count(menu, "nylon"), 0)
        self.assertGreater(count(menu, "bell"), 0)
        self.assertGreater(count(forest, "bell"), 0)
        self.assertGreater(count(boss, "nylon"), count(forest, "nylon"))


if __name__ == "__main__":
    unittest.main()
