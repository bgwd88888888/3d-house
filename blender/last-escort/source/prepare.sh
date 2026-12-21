#!/bin/bash
# Evaluate a saved Blender scene without rebuilding or replacing the user's edits.
set -euo pipefail
cache="${1:?Specify a fresh cache directory}"
scene="${2:?Specify the .blend file}"
mkdir -p "$cache"
test ! -e "$cache/scene"
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --disable-autoexec "$scene" --python-exit-code 1 -P source/export.py -- "$cache"
python3 source/plates.py "$cache"
python3 source/effects.py "$cache"
clang++ -O3 -std=c++17 -fobjc-arc -framework Metal -framework Foundation source/dailies.mm -o "$cache/render"
