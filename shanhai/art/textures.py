"""Godot import settings for runtime-assigned 3D materials."""
from pathlib import Path
import re

ASSETS = Path(__file__).resolve().parents[1] / "game/assets"


def set_option(data, field, value):
    return re.sub(rf'^{field}=.*$', f'{field}={value}', data, flags=re.M)


def setup(path):
    data = path.read_text()
    if 'importer="texture"' not in data:
        return
    compact = path.parent.name == "materials" and not path.name.startswith(("lin_portrait.", "mist.", "needle.", "moon.", "prunus.", "maple."))
    tuned = set_option(data, 'mipmaps/generate', 'true')
    if compact:
        tuned = set_option(tuned, 'compress/mode', '2')
    if 'nor_gl' in path.name or 'normal' in path.name.lower():
        tuned = set_option(tuned, 'compress/normal_map', '1')
    if path.name.startswith(('needle.', 'prunus.', 'maple.')):
        tuned = set_option(tuned, 'mipmaps/preserve_alpha_test_coverage', 'true')
        tuned = set_option(tuned, 'mipmaps/alpha_test_threshold', '0.34')
    if tuned != data:
        path.write_text(tuned)


if __name__ == "__main__":
    for group in ("materials", "landscape"):
        for item in (ASSETS / group).glob("*.import"):
            setup(item)
