# Procedural soundtrack assets

The original arcade-rock soundtrack is generated locally by `scripts/generate_soundtrack.py` using Python's standard library. Synthesized clean and overdriven guitar-like tones, bass, and drums carry a recurring musical lift, strike, and landing across the Underground Tour. The menu and forest use lighter arrangements, city courses use a syncopated riff, caves add echoing chimes, and action and boss tracks use heavier rhythms and harmonized leads. Separate environmental ambience is not played.

From the repository root, run `npm run audio:generate` to recreate both the mono 22.05 kHz WAV files and compact quality-5 OGG files. This requires `ffmpeg` with `libvorbis`, either on the system path or installed via `python -m pip install -r requirements-audio.txt`. The audio manager prefers OGG and falls back to WAV. For WAV-only experiments, run `python scripts/generate_soundtrack.py --no-ogg`; existing OGG files are not updated and will still be preferred by the game.

Generated tracks cover the names used by level configs and boss/menu playback:

- Music: `menu_theme`, `gameplay`, `forest_theme`, `city_theme`, `action_theme`, `cave_ambient`, `ambient_cave_loop`, `boss_theme`, `boss_battle`

WAV/OGG outputs are generated build assets; edit the arrangement parameters and synthesis in the Python generator, then regenerate rather than hand-editing audio files.
