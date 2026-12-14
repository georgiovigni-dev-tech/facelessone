#!/bin/sh
# Effort vs Direction — fabrication complète. Rien à installer ici : tout vient
# de la bibliothèque Lemo-Opuscar, dont le chemin est donné par LIB.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-"/c/Users/HP RYZEN 7/lemo-opuscar"}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "LIB ne pointe pas sur la bibliothèque"; exit 1; }
PY="$LIB/.venv/Scripts/python.exe"
[ -x "$PY" ] || PY="$LIB/.venv/bin/python"
cd "$LIB"

mkdir -p "$HERE/out"

# 1. Les échantillons d'abord : ils arrivent avant le long rendu, pas après.
"$PY" core/audio/sampler.py --need "$HERE/mix.py"

# 2. Le minutage sonore, lu dans la page elle-même.
node core/render/events.mjs "$HERE"

# 3. L'image : 60 images par seconde, vertical.
node core/render/video.mjs "$HERE" --fps 60 --size 1080x1920 --out "$HERE/out/video.mp4"

# 4. Le son.
"$PY" "$HERE/mix.py"

# 5. Le master : −14 LUFS, sans grain (fond clair, style vectoriel).
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/film.mp4" 60

echo "fini → $HERE/out/film.mp4"
