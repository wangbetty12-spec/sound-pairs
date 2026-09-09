"""Generate file://-safe JavaScript manifests from the JSON data files."""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]

for source, target, global_name in [
    ("catalog.json", "catalog.js", "__SOUND_PAIRS_CATALOG__"),
    ("audio-map.json", "audio-map.js", "__SOUND_PAIRS_AUDIO_MAP__"),
    ("phoneme-guide.json", "phoneme-guide.js", "__SOUND_PAIRS_PHONEME_GUIDE__"),
]:
    data = json.loads((ROOT / "data" / source).read_text())
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (ROOT / "data" / target).write_text(f"window.{global_name} = {payload};\n")
    print(f"synced {source} -> {target}")
