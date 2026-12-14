// Ressources 3D libres de droits -> assets/ (+ crédits automatiques)
//
//   node tools/assets.mjs pizza <recherche> [nombre=5] [--cc0]   liste des modèles Poly Pizza
//   node tools/assets.mjs pizza-get <ID> [nom]                    télécharge un modèle .glb
//   node tools/assets.mjs haven <hdris|textures|models> [catégorie]  liste Poly Haven
//   node tools/assets.mjs haven-get <id> [1k|2k|4k]               télécharge (HDRI .hdr, texture/model .gltf)
//
// Chaque téléchargement est noté dans assets/credits.json (titre, auteur, licence, texte de crédit).
// Clé Poly Pizza : POLY_PIZZA_API_KEY dans .env (jamais dans le code).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
const CREDITS = path.join(ASSETS, 'credits.json');
const UA = { 'User-Agent': 'MontageCl-asset-fetcher' };

function env(name) {
  const f = path.join(ROOT, '.env');
  if (fs.existsSync(f)) for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && m[1] === name) return m[2];
  }
  return process.env[name];
}

async function json(url, headers = {}) {
  const r = await fetch(url, { headers: { ...UA, ...headers } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function download(url, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  return dest;
}

function credit(entry) {
  fs.mkdirSync(ASSETS, { recursive: true });
  const all = fs.existsSync(CREDITS) ? JSON.parse(fs.readFileSync(CREDITS, 'utf8')) : {};
  all[entry.file] = entry;
  fs.writeFileSync(CREDITS, JSON.stringify(all, null, 2));
}

const slug = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pizzaKey = () => {
  const k = env('POLY_PIZZA_API_KEY');
  if (!k) throw new Error('POLY_PIZZA_API_KEY absent du .env');
  return { 'X-Auth-Token': k };
};

const [cmd, a, b, ...rest] = process.argv.slice(2);

if (cmd === 'pizza') {
  const n = Number(b) || 5;
  const d = await json(`https://api.poly.pizza/v1.1/search/${encodeURIComponent(a)}?Limit=32`, pizzaKey());
  let res = d.results;
  if (rest.includes('--cc0') || b === '--cc0') res = res.filter(m => m.Licence.startsWith('CC0'));
  for (const m of res.slice(0, n))
    console.log(`${m.ID}\t${m.Licence}\t${m['Tri Count']} tri\t${m.Animated ? 'animé ' : ''}${m.Title} (par ${m.Creator.Username})\t${m.Thumbnail}`);
  console.log(`(${d.total} résultats au total)`);
} else if (cmd === 'pizza-get') {
  const m = await json(`https://api.poly.pizza/v1.1/model/${a}`, pizzaKey());
  const file = `3d/${b || slug(m.Title)}.glb`;
  await download(m.Download, path.join(ASSETS, file));
  credit({ file, source: 'Poly Pizza', title: m.Title, author: m.Creator.Username, licence: m.Licence, attribution: m.Attribution, url: `https://poly.pizza/m/${m.ID}` });
  console.log(`assets/${file}  [${m.Licence}]`);
} else if (cmd === 'haven') {
  const d = await json(`https://api.polyhaven.com/assets?t=${a}${b ? `&c=${b}` : ''}`);
  for (const [id, x] of Object.entries(d).slice(0, 40)) console.log(`${id}\t${x.name}\t${(x.categories || []).join(',')}`);
} else if (cmd === 'haven-get') {
  const res = b || '2k';
  const info = await json(`https://api.polyhaven.com/info/${a}`);
  const files = await json(`https://api.polyhaven.com/files/${a}`);
  const type = ['hdris', 'textures', 'models'][info.type];
  const dir = path.join(ASSETS, type, a);
  if (type === 'hdris') {
    await download(files.hdri[res].hdr.url, path.join(dir, `${a}_${res}.hdr`));
  } else {
    const g = files.gltf[res].gltf;
    await download(g.url, path.join(dir, path.basename(g.url)));
    for (const [rel, inc] of Object.entries(g.include || {})) await download(inc.url, path.join(dir, rel));
  }
  credit({ file: `${type}/${a}`, source: 'Poly Haven', title: info.name, author: Object.keys(info.authors || {}).join(', '), licence: 'CC0 1.0', attribution: '', url: `https://polyhaven.com/a/${a}` });
  console.log(`assets/${type}/${a}  [CC0]`);
} else {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 9).join('\n'));
}
