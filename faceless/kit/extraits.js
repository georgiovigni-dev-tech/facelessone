/**
 * Vraies vidéos dans une scène (« extrait »). La page demande une image par instant
 * (/__extrait/<n° d'image>-<l>x<h>.jpg?u=<adresse>) ; ce module, côté Node, la tire de la vidéo avec ffmpeg.
 * Une seule page de code pour les trois rendus : en ligne, machine de secours, et sur ce PC.
 */
import { spawn } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const PRIVEE = /^(0\.|10\.|127\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1?$|f[cd]|fe80|::ffff:)/i;
/** Seulement une vidéo publique en https : jamais une adresse interne du serveur. */
export async function adressePublique(u) {
  let x; try { x = new URL(u); } catch { return false; }
  if (x.protocol !== 'https:' || x.port || x.username) return false;
  try { const l = await lookup(x.hostname, { all: true }); return l.length > 0 && l.every(a => !PRIVEE.test(a.address)); } catch { return false; }
}

/** o : { ffmpeg (chemin), dossier (temporaire), local? (nom → chemin d'un fichier de ce PC), lot? (images tirées d'un coup) } */
export async function servirExtraits(page, o) {
  const LOT = o.lot || 120, faits = new Map(), permis = new Map();
  const tirer = (src, n, l, h, d) => new Promise((ok, ko) => {
    mkdirSync(d, { recursive: true });
    const p = spawn(o.ffmpeg, ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', '-ss', (n / 30).toFixed(3), ...(src.startsWith('https:') ? ['-protocol_whitelist', 'https,tls,tcp', '-rw_timeout', '20000000'] : []), '-i', src,
      '-an', '-sn', '-frames:v', String(LOT), '-vf', `fps=30,scale=${l}:${h}:force_original_aspect_ratio=increase,crop=${l}:${h}`, '-q:v', '3', '-start_number', String(n), path.join(d, '%07d.jpg')]);
    let err = ''; p.stderr.on('data', x => { err = (err + x).slice(-600); }); p.on('error', ko); p.on('close', c => c === 0 ? ok() : ko(new Error(err.trim() || `ffmpeg ${c}`)));
  });
  await page.route('**/__extrait/**', async route => {
    try {
      const u = new URL(route.request().url()), m = /\/__extrait\/(\d+)-(\d+)x(\d+)\.jpg$/.exec(u.pathname), src0 = u.searchParams.get('u') || ''; if (!m) return route.abort();
      const [n, l, h] = m.slice(1).map(Number), chezNous = o.local?.(src0), src = chezNous || (src0.startsWith('https:') ? src0 : null);
      if (!permis.has(src0)) permis.set(src0, chezNous || !src ? Promise.resolve(!!src && existsSync(src)) : adressePublique(src));
      if (!(await permis.get(src0)) || l > 2000 || h > 2600) return route.fulfill({ status: 403, body: 'vidéo refusée' });
      const lot = Math.floor(n / LOT) * LOT, cle = `${src0}|${lot}|${l}`, d = path.join(/*turbopackIgnore: true*/ o.dossier, 'x' + [...cle].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36));
      if (!faits.has(cle)) faits.set(cle, tirer(src, lot, l, h, d));
      await faits.get(cle); const f = path.join(d, String(n).padStart(7, '0') + '.jpg');
      if (!existsSync(f)) return route.fulfill({ status: 404, body: 'fin de la vidéo' });
      const corps = readFileSync(f); for (const [k] of faits) if (k.startsWith(src0 + '|') && +k.split('|')[1] < lot - LOT) faits.delete(k);
      return route.fulfill({ status: 200, contentType: 'image/jpeg', body: corps });
    } catch (e) { return route.fulfill({ status: 500, body: String(e.message).slice(0, 300) }); }
  });
  return () => rmSync(o.dossier, { recursive: true, force: true });
}
