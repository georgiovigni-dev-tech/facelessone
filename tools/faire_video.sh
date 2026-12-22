#!/usr/bin/env bash
# Fabrique une vidéo faceless de bout en bout, sans réflexion :
#   tools/faire_video.sh <dossier>        (ex. six-verres)
# Il faut : projets/<dossier>/SCRIPT.md (section « ## Script », une phrase par ligne),
#           projets/<dossier>/scene.html (window.render, window.SFX), audio/<dossier>.mp3 (voix déposée dans le studio).
# Étapes (chacune sautée si son fichier existe déjà, sauf rendu/mixage) :
#   1 mots horodatés (Whisper)  2 calage script/voix  3 liste des bruitages  4 bruitages  5 musique
#   6 rendu des images  7 mixage -14 LUFS  8 export sorties/<dossier>.mp4
# Options : --test (seulement 1 planche de contrôle, pas de rendu complet)
set -e
cd "$(dirname "$0")/.."
N=$1; D=projets/$N; B=$D/build; PY="$HOME/whisper-env/Scripts/python.exe"; mkdir -p "$B"
grep -qs '"sans_voix": *true' "$D/plan.json" && SANS_VOIX=1
[ "$SANS_VOIX" ] || [ -f "audio/$N.mp3" ] || { echo "Voix manquante : audio/$N.mp3 (la déposer sur la carte du projet)"; exit 1; }
[ "$SANS_VOIX" ] || [ -f "$D/mots.json" ] || "$PY" -I tools/mots.py "audio/$N.mp3" "$D/mots.json"
[ -f "$D/plan.json" ] || "$PY" -I tools/cale.py "$D" | head -1
node tools/sfxlist.js "$D"; DUR=$(cat "$B/duree.txt")
if [ "$2" = "--test" ]; then node tools/render.js "$D" test | tail -1
  ls "$B/test"/*.jpg | head -24 > "$B/liste.txt"; ffmpeg -v error -y $(sed 's/^/-i /' "$B/liste.txt" | tr '\n' ' ') -filter_complex "hstack=$(wc -l < "$B/liste.txt"),scale=$((240 * $(wc -l < "$B/liste.txt"))):-2" "$B/planche.jpg"
  echo "Planche : $B/planche.jpg"; exit 0; fi
# Vidéo montée par plan : même musique et mêmes bruitages que le serveur (faceless/kit/son.js).
if [ -f "$D/plan.json" ]; then
  node tools/render.js "$D" | tail -1; mapfile -t VOIX < <([ "$SANS_VOIX" ] || printf '%s\n' -i "audio/$N.mp3")
  node tools/son.mjs "$D" "$DUR" $([ "$SANS_VOIX" ] && echo sans-voix); mapfile -t PISTES < "$B/entrees.txt"
  ffmpeg -v error -y "${VOIX[@]}" "${PISTES[@]}" -filter_complex "$(cat "$B/filtre.txt")" -map "[son]" -ar 44100 "$B/mix.wav"
  ffmpeg -v error -y -framerate 30 -i "$B/frames/f%05d.jpg" -i "$B/mix.wav" -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k -shortest -movflags +faststart "sorties/$N.mp4"
  echo "Vidéo : sorties/$N.mp4"; exit 0
fi
"$PY" -I tools/make_sfx.py "$B/sfx.json" "$DUR" "$B/sfx.wav"
[ -f "$B/music.wav" ] || "$PY" -I tools/make_music.py "$B" "$DUR"
node tools/render.js "$D" | tail -1
ffmpeg -v error -y -i "audio/$N.mp3" -i "$B/music.wav" -i "$B/sfx.wav" -filter_complex \
 "[0:a]aformat=sample_rates=44100:channel_layouts=stereo,acompressor=threshold=-20dB:ratio=3:attack=5:release=120[v];[1:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.13[m];[2:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=0.34[s];[v][m][s]amix=inputs=3:normalize=0:duration=longest,atrim=0:$DUR,loudnorm=I=-14:TP=-1.5:LRA=7" \
 -ar 44100 "$B/mix.wav"
ffmpeg -v error -y -framerate 30 -i "$B/frames/f%05d.jpg" -i "$B/mix.wav" -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k -shortest -movflags +faststart "sorties/$N.mp4"
echo "Vidéo : sorties/$N.mp4"
