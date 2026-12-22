// Musique et bruitages d'un projet, avec le même code que le serveur (faceless/kit/son.js).
//   node tools/son.mjs projets/<dossier> <durée>   → build/musique.wav, build/sfx.wav, build/filtre.txt
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [d, duree] = [process.argv[2], +process.argv[3]], b = path.join(d, 'build');
const K = await import(pathToFileURL(path.resolve('faceless/kit/son.js')));
const son = JSON.parse(fs.readFileSync(path.join(b, 'son.json'), 'utf8')), sfx = K.lireBruitages(son.sfx, duree), m = K.MUSIQUES[son.musique] && son.musique !== 'aucune' ? son.musique : null;
const voix = process.argv[4] !== 'sans-voix'; let n = 0; const entrees = [], num = {};
if (voix) num.voix = n++;
if (m) { fs.writeFileSync(path.join(b, 'musique.wav'), K.enWav(K.fabriquerMusique(m).pcm, 2)); entrees.push('-stream_loop', '-1', '-i', `${b}/musique.wav`); num.musique = n++; }
if (sfx.length) { fs.writeFileSync(path.join(b, 'sfx.wav'), K.enWav(K.fabriquerBruitages(sfx, duree), 1)); entrees.push('-i', `${b}/sfx.wav`); num.bruitages = n++; }
fs.writeFileSync(path.join(b, 'filtre.txt'), K.melange({ ...num, duree }) ?? ''); fs.writeFileSync(path.join(b, 'entrees.txt'), entrees.join('\n'));
console.log(`son : musique ${m ?? 'aucune'}, ${sfx.length} bruitages`);
