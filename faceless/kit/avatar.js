// Avatars détourés (catégorie Démonstration) : un personnage = un dossier assets/avatars/<nom>/
// avec une image PNG transparente par pose et avatar.json (hauteur, centre des pieds).
// Aucune 3D : le personnage est une image posée sur le sol, avec une ombre douce, qui change de pose.
export async function chargeAvatar(nom) {
  const base = `/assets/avatars/${nom}/`;
  const poses = await (await fetch(base + 'avatar.json')).json();
  await Promise.all(Object.values(poses).map(p => new Promise(ok => { const i = new Image(); i.onload = ok; i.src = base + p.fichier; p.src = i.src; })));
  return { nom, poses };
}
// HTML de l'avatar : pieds centrés en (x, sol), taille = hauteur du personnage en px.
// pose = nom de la pose actuelle ; prec = pose précédente et k = avancée du fondu (0 → 1).
export function avatarHTML(av, { x, sol, taille, pose, prec = null, k = 1, ombre = true }) {
  const img = (nom, op, s) => { const p = av.poses[nom]; const e = taille / (p.h - p.teteY);
    return `<img src="${p.src}" style="position:absolute;left:${x - p.piedsX * e}px;top:${sol - p.h * e}px;width:${p.l * e}px;height:${p.h * e}px;opacity:${op};transform:scale(${s});transform-origin:${p.piedsX * e}px ${p.h * e}px">`; };
  let h = ombre ? `<div style="position:absolute;left:${x - taille * .2}px;top:${sol - taille * .018}px;width:${taille * .4}px;height:${taille * .045}px;border-radius:50%;background:radial-gradient(closest-side,rgba(70,45,15,.32),rgba(70,45,15,0))"></div>` : '';
  if (prec && prec !== pose && k < 1) h += img(prec, 1 - k, 1);
  h += img(pose, prec && prec !== pose ? k : 1, prec && prec !== pose ? .985 + .015 * k : 1);
  return h;
}
// pose à l'instant t d'après une liste [[début, pose], ...] ; fondu de `duree` s entre deux poses
export function poseA(liste, t, duree = .14) {
  const i = liste.findLastIndex(p => t >= p[0]); if (i < 0) return { pose: liste[0][1], prec: null, k: 1 };
  const k = Math.min(1, (t - liste[i][0]) / duree);
  return { pose: liste[i][1], prec: i > 0 ? liste[i - 1][1] : null, k };
}
