/**
 * Scènes propres à certains formats (faux SMS, quiz, classement, dessins au trait…), pour
 * moteur-motion.js. Même contrat que TYPES : d → { html, prepare?(deb, fin), anime(racine, loc, duree) }.
 * `plein: true` = la scène porte déjà tout le texte : pas de sous-titres dessus.
 *
 * Ajouter une scène = une entrée ici + son nom dans CATALOGUE (moteur-motion.js) et dans
 * src/lib/plan-motion.ts (SCENES_MOTION, sceneMotionSchema, COMPLET).
 */
export const ICONES = 'https://cdn.jsdelivr.net/npm/lucide-static@1.95.0/icons/';

/** Charge les pictogrammes au trait et les photos cités dans les scènes, avant la première image. */
export async function chargerDessins(scenes) {
  const noms = new Set(), photos = new Set(), ico = {}, img = {};
  for (const s of scenes) {
    for (const x of [s, ...(s.dessins || []), ...(s.choses || []), s.a, s.b, ...(s.objets || []), ...(s.parties || []).map(p => p.objet)]) if (x?.icone) noms.add(x.icone);
    if (s.url && s.type !== 'extrait') photos.add(s.url);
  }
  await Promise.all([
    ...[...noms].map(async n => {
      try {
        const r = await fetch(`${ICONES}${n}.svg`);
        if (r.ok) ico[n] = (await r.text()).replace(/^[\s\S]*?<svg[^>]*>|<\/svg>[\s\S]*$/g, '').replace(/<(path|circle|rect|line|polyline|polygon|ellipse)\b/g, '<$1 class="tra" pathLength="1"');
      } catch { /* pictogramme absent : la scène se passe de lui */ }
    }),
    ...[...photos].map(u => new Promise(ok => { const i = new Image(); i.onload = () => { img[u] = [i.naturalWidth, i.naturalHeight]; ok(); }; i.onerror = ok; i.src = u; setTimeout(ok, 20000); })),
  ]);
  return { ico, img };
}

/* Bonhomme au trait : angles en degrés depuis la verticale basse, [haut, bas] de chaque membre. */
export const POSES = {
  debout: { bg: [-18, -8], bd: [18, 8], jg: [-9, -5], jd: [9, 5] },
  marche: { bg: [0, 0], bd: [0, 0], jg: [0, 0], jd: [0, 0], pas: 30 },
  court: { bg: [0, 0], bd: [0, 0], jg: [0, 0], jd: [0, 0], pas: 52, pench: 14 },
  joie: { bg: [-150, -165], bd: [150, 165], jg: [-16, -8], jd: [16, 8], saut: 1 },
  pense: { bg: [-20, 10], bd: [42, 165], jg: [-9, -5], jd: [9, 5] },
  triste: { bg: [-19, -7], bd: [19, 7], jg: [-11, -7], jd: [11, 7], tete: 14 },
  montre: { bg: [-18, -8], bd: [100, 95], jg: [-9, -5], jd: [9, 5] },
  pousse: { bg: [80, 86], bd: [88, 92], jg: [-34, -30], jd: [22, -14], pench: 20 },
  assis: { bg: [20, 60], bd: [26, 66], jg: [84, 4], jd: [88, 6] },
};
export const PERSONNAGES = Object.keys(POSES);
function bonhomme(nom, t) {
  const p = POSES[nom] || POSES.debout, vite = p.pas > 40 ? 11 : 6.5, s = p.pas ? Math.sin(t * vite) * p.pas : Math.sin(t * 2) * 2;
  const bout = (x, y, a, l) => [x + Math.sin(a * Math.PI / 180) * l, y + Math.cos(a * Math.PI / 180) * l];
  const saut = p.saut ? Math.abs(Math.sin(t * 5)) * 26 : p.pas ? Math.abs(Math.cos(t * vite)) * 7 : 0;
  const by = 200 - saut, [cx, cy] = bout(100, by, 180 - (p.pench || 0), 92);
  const membre = (x, y, [a, b], d, l1, l2, pli) => { const m = bout(x, y, a + d, l1), e = bout(...m, b + d + pli, l2); return `M${x} ${y}L${m[0].toFixed(1)} ${m[1].toFixed(1)}L${e[0].toFixed(1)} ${e[1].toFixed(1)}`; };
  const genou = d => (p.pas ? -Math.max(0, -d) * .9 : 0), coude = p.pas ? 38 : 0, dt = p.tete || 0;
  const traits = [
    `M100 ${by}L${cx.toFixed(1)} ${cy.toFixed(1)}`,
    membre(cx, cy + 10, p.bg, -s, 48, 44, coude), membre(cx, cy + 10, p.bd, p.pas ? s : -s, 48, 44, coude),
    membre(100, by, p.jg, p.pas ? s : 0, 54, 52, genou(s)), membre(100, by, p.jd, p.pas ? -s : 0, 54, 52, genou(-s)),
  ];
  return `<circle cx="${(cx + dt + (p.pench ? 8 : 0)).toFixed(1)}" cy="${(cy - 36 + dt * .6).toFixed(1)}" r="32"/><path d="${traits.join('')}"/>`;
}

export function scenesPlus(o) {
  const { S, MA, L, H, M, LU, HU, HAUT, G, vertical, ico, img, scenes, mots, titre, monter, composer, enTete, para, paraitre, instants, esc, nu, nombre, decimales, borne, mix, sortie, doux, ressort } = o;
  const sur = S.surAccent || S.fond;
  const plein = (html, css = '') => `<div style="position:absolute;left:${-M - 40}px;top:${-HAUT - 40}px;width:${L + 80}px;height:${H + 80}px;padding:40px;overflow:hidden;${css}">${html}</div>`;
  const picto = (n, c, t, css = '') => {
    if (!ico[n]) return '';
    // Certaines manières posent le pictogramme sur une tuile (application, disque plat, verre).
    if (MA?.tuile) { const u = Math.round(t * .56), k = MA.surTuile ? o.surCouleur(c) : c; return `<div style="flex:none;width:${t}px;height:${t}px;display:grid;place-items:center;${MA.tuile(c)};${css}">${trait(n, k, u, '')}</div>`; }
    return trait(n, c, t, css);
  };
  const trait = (n, c, t, css) => `<svg class="ic lum" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${S.traitIcone || 1.6}" stroke-linecap="round" stroke-linejoin="round" style="overflow:visible;flex:none;${css}">${MA?.dessous(c, ico[n], t) || ''}${ico[n]}</svg>`;
  /** Trace un pictogramme trait après trait, comme à la main. */
  const tracer = (svg, k) => {
    if (!svg) return; const l = svg.querySelectorAll('.tra'), n = l.length; svg.querySelectorAll('.rem').forEach(g => { g.style.opacity = borne(k * 1.6 - .5); });
    l.forEach((p, i) => { const q = doux(k * (n * .6 + .4) - i * .6); p.style.strokeDasharray = 1; p.style.strokeDashoffset = 1 - q; p.style.opacity = q > .001 ? 1 : 0; });
  };
  o.picto = picto; o.tracer = tracer;

  /** Des textes lus mot pour mot par la voix (messages) : on retrouve leurs deux premiers mots. */
  const lus = (textes, deb, fin) => {
    const V = mots.map(m => nu(m[0])), at = []; let k = Math.max(0, mots.findIndex(m => m[1] >= deb - .05));
    for (const x of textes) {
      const c = String(x).split(/[\s\u00a0]+/).map(nu).filter(Boolean); let j = -1;
      for (let i = k; i < mots.length && mots[i][1] < fin; i++) if (V[i] === c[0] && (c.length < 2 || V[i + 1] === c[1])) { j = i; break; }
      if (j < 0) at.push(null); else { at.push(mots[j][1] - deb - .1); k = j + 1; }
    }
    // Rien de reconnu : au prorata de la longueur. Un message manquant : entre ses voisins.
    const poids = textes.map(x => String(x).length + 8), tot = poids.reduce((a, b) => a + b, 0);
    if (at.every(x => x == null)) { let vu = 0; return poids.map(p => { const x = vu / tot * (fin - deb - 1) + .1; vu += p; return x; }); }
    return at.map((x, i) => {
      if (x != null) return x; let a = i - 1, b = i + 1; while (a >= 0 && at[a] == null) a--; while (b < at.length && at[b] == null) b++;
      const va = a < 0 ? 0 : at[a], vb = b < at.length ? at[b] : fin - deb - 1; return va + (vb - va) * (i - a) / (b - a);
    });
  };
  /** Le compte à rebours : « trois, deux, un » dit par la voix, sinon son plus long silence. → [début, réponse] */
  const rebours = (d, deb, fin) => {
    if (d.revele != null) return [Math.max(0, d.revele - 3), d.revele];
    const w = mots.filter(m => m[1] >= deb && m[1] < fin), v = w.map(m => nu(m[0]));
    for (let i = 0; i < w.length - 2; i++) if (/^(trois|3)$/.test(v[i]) && /^(deux|2)$/.test(v[i + 1]) && /^(un|1)$/.test(v[i + 2])) return [w[i][1] - deb, (w[i + 3]?.[1] ?? w[i + 2][2] + .3) - deb];
    let g = 0, r = null;
    for (let i = 0; i < w.length - 1; i++) { const e = w[i + 1][1] - w[i][2]; if (e > g) { g = e; r = [w[i][2] - deb, w[i + 1][1] - deb]; } }
    if (g > 1.1) return r;
    const u = fin - deb; return [Math.max(.6, u * .62 - 2), u * .62];
  };
  const tics = (c, r, n) => [[c, 'tic'], [c + (r - c) / 3, 'tic'], [c + (r - c) * 2 / 3, 'tic'], [r, n]];
  const initiale = n => esc(String(n || 'A').replace(/^(u\/|@)/, '').slice(0, 1).toUpperCase());
  const avatar = (n, t, c = S.accent) => `<div class="ti" style="flex:none;width:${t}px;height:${t}px;border-radius:50%;background:${c};color:${sur};display:grid;place-items:center;font-size:${t * .46}px">${initiale(n)}</div>`;
  const abrege = v => v >= 1e6 ? nombre(v / 1e6, 1) + ' M' : v >= 1e4 ? nombre(v / 1e3, 0) + ' k' : nombre(v, 0);

  return {
    /* Une vraie vidéo, plein cadre : l'image exacte de chaque instant est fournie par extraits.js. */
    extrait: d => {
      const n0 = Math.round((d.debut_s || 0) * 30), v = d.vitesse || 1, IL = L + 80, IH = H + 80;
      return {
        surImage: true,
        html: `${plein(`<img class="xt" width="${IL}" height="${IH}" style="position:absolute;left:0;top:0;width:100%;height:100%">`, 'background:#000')}${d.texte ? `<div style="position:absolute;left:0;right:0;top:${vertical ? 10 : -HAUT * .35}px;color:#fff;text-shadow:0 0 22px #000a,0 3px 10px #0009">${titre(d.texte, { max: vertical ? 104 : 88, h: HU * .22, align: 'center' })}</div>` : ''}`,
        async anime(r, l) {
          monter(r, l, .15); const i = r.querySelector('.xt'), n = n0 + Math.max(0, Math.round(l * 30 * v)); if (this.n === n) return; this.n = n;
          const src = k => `/__extrait/${k}-${IL}x${IH}.jpg?u=${encodeURIComponent(d.url)}`; i.src = src(n);
          try { await i.decode(); this.bon = n; } catch { if (this.bon == null) throw new Error(`Extrait illisible (vidéo introuvable, privée ou trop courte) : ${d.url}`); i.src = src(this.bon); await i.decode(); }  // la vidéo est finie : sa dernière image reste
        },
      };
    },

    /* Dessins au trait : pictogrammes et bonshommes, un mot fort dessous. */
    dessin: d => {
      const l = d.dessins, n = l.length, c = vertical && n > 3 ? 2 : n, r = Math.ceil(n / c), noms = l.some(x => x.nom);
      const T = Math.min((LU - 40 * (c - 1)) / c, HU * (d.texte ? .56 : .8) / r - (noms ? 80 : 0), 620);
      const objet = (x, i) => {
        const col = x.fort ? S.accent : S.mono ? S.encre : n > 1 ? [S.accent, S.second, S.encre][i % 3] : S.accent;
        const image = x.personnage
          ? `<svg class="pe lum" width="${T}" height="${T}" viewBox="-40 0 280 320" fill="none" stroke="${x.fort ? S.accent : S.encre}" stroke-width="${S.traitPerso || 13}" stroke-linecap="round" stroke-linejoin="round" style="overflow:visible;color:${x.fort ? S.accent : S.encre}"></svg>`
          : picto(x.icone, col, T * .82, `margin:${T * .09}px`);
        return `<div class="it" style="display:flex;flex-direction:column;align-items:center">${image}${x.nom ? `<div style="font-size:${Math.round(48 * G)}px;line-height:1.15;text-align:center;max-width:${T + 30}px;margin-top:14px">${esc(x.nom)}</div>` : ''}</div>`;
      };
      return {
        html: `${d.sur ? para(d.sur, 56, 'text-align:center;margin-bottom:34px') : ''}<div style="display:grid;grid-template-columns:repeat(${c},1fr);gap:40px;justify-items:center">${l.map(objet).join('')}</div>${d.texte ? titre(d.texte, { max: 170, h: HU * .3, align: 'center', css: 'margin-top:48px;' }) : ''}`,
        prepare(deb, fin) { this.at = noms ? instants(l, deb, fin, l.map(x => x.nom || '')) : l.map((_, i) => .1 + i * .45); this.at[0] = Math.min(this.at[0], .5); },
        anime(r, t) {
          monter(r, t, .35); paraitre(r.querySelector('.pa'), t, 0);
          r.querySelectorAll('.it').forEach((c, i) => {
            const u = t - this.at[i], p = c.querySelector('.pe'); c.style.opacity = borne(u / .1);
            if (p) { p.innerHTML = bonhomme(l[i].personnage, t); p.style.transform = `translateY(${(1 - sortie(u / .5)) * 60}px) scale(${mix(.8, 1, ressort(u / .7))})`; }
            else { tracer(c.querySelector('.ic'), u / 1); c.style.transform = `translateY(${Math.sin(t * 1.7 + i) * 7}px)`; }
          });
        },
      };
    },

    /* Une vraie photo encadrée, qui avance lentement. */
    photo: d => {
      if (!img[d.url]) return { html: titre(d.texte || d.source || ' ', { max: 170, h: HU * .5 }), anime(r, l) { monter(r, l); } };
      const [w, h] = img[d.url], lh = Math.min(HU * (d.texte ? .66 : .9), LU * Math.max(.7, Math.min(1.25, h / w)));
      return {
        html: `<div class="ph" style="width:${LU}px;height:${lh}px;border-radius:${Math.min(S.rayon, 36)}px;overflow:hidden;border:${S.trait + 5}px solid ${S.cadre || '#fff'};box-shadow:0 30px 70px #0006"><img src="${esc(d.url)}" style="width:100%;height:100%;object-fit:cover;display:block"></div>${d.texte ? titre(d.texte, { max: 96, h: HU * .26, css: 'margin-top:44px;' }) : ''}`,
        anime(r, l, dur) { const k = sortie(l / .7), p = r.querySelector('.ph'); p.style.opacity = borne(l / .15); p.style.transform = `translateY(${(1 - k) * 160}px) rotate(${mix(-5, -1.2, k)}deg)`; p.firstElementChild.style.transform = `scale(${mix(1.03, 1.16, borne(l / dur))})`; monter(r, l, .3); },
      };
    },

    /* Un calcul posé ligne par ligne, puis le total. */
    calcul: d => {
      const T = [...d.lignes, ...(d.total ? [d.total] : [])], n = T.length, h = Math.min(170, HU * (d.titre ? .74 : .94) / n), dec = Math.max(...T.map(x => decimales(x.valeur))), uni = d.unite ? '\u202f' + d.unite : '';
      const ligne = (x, tot) => {
        const cv = composer((nombre(x.valeur, dec) + uni).replace(/ /g, '\u00a0'), { max: tot ? 92 : 62, min: 30, l: LU * .5, h: h * .8, num: true }), cn = composer(x.nom, { max: tot ? 58 : 50, min: 28, l: LU * .36, h: h * .8, police: 'Corps', inter: 1.1 });
        return `<div class="it carte" style="height:${h - 20}px;margin-bottom:20px;padding:0 34px;display:flex;align-items:center;justify-content:space-between;gap:20px;${tot ? `background:${S.encre};color:${S.fond};` : ''}"><span style="font-size:${cn.taille}px;line-height:1.1">${esc(x.nom)}</span><span class="ti va" style="font-size:${cv.taille}px;white-space:nowrap;font-variant-numeric:tabular-nums;color:${tot ? S.surTotal : x.valeur < 0 ? S.accent : S.encre}"></span></div>`;
      };
      return {
        html: enTete(d) + T.map((x, i) => ligne(x, d.total && i === n - 1)).join(''),
        prepare(deb, fin) { this.at = instants(T, deb, fin, T.map(x => `${x.nom} ${Math.trunc(Math.abs(x.valeur))}`)); },
        anime(r, l) { monter(r, l); r.querySelectorAll('.it').forEach((c, i) => { const u = l - this.at[i], k = sortie(u / .5); c.style.opacity = borne(u / .15); c.style.transform = `translateY(${(1 - k) * 50}px) scale(${mix(.95, 1, ressort(u / .7))})`; c.querySelector('.va').textContent = nombre(T[i].valeur * sortie(u / .8), dec) + uni; }); },
      };
    },

    /* Conversation : chaque bulle arrive quand la voix commence à la lire. */
    sms: d => {
      const l = d.messages, tb = Math.round((vertical ? 50 : 42) * G), haut = vertical ? 330 : 190, bas = vertical ? 300 : 90, bord = M * .7;
      const bulle = m => `<div class="bu" style="position:absolute;${m.moi ? 'right' : 'left'}:${bord}px;max-width:${L * .72}px;padding:26px 38px;border-radius:44px;border-bottom-${m.moi ? 'right' : 'left'}-radius:12px;background:${m.moi ? S.accent : S.doux};color:${m.moi ? sur : S.encre};font-size:${tb}px;line-height:1.26;transform-origin:${m.moi ? '100%' : '0'} 100%">${esc(m.t)}</div>`;
      const points = i => `<div class="po" data-i="${i}" style="position:absolute;left:${bord}px;padding:32px 36px;border-radius:44px;border-bottom-left-radius:12px;background:${S.doux};display:flex;gap:14px">${'<i style="width:20px;height:20px;border-radius:50%;background:currentColor"></i>'.repeat(3)}</div>`;
      return {
        plein: true,
        html: plein(`<div class="co" style="position:absolute;left:40px;width:${L}px;top:40px;height:${H}px">${l.map(bulle).join('')}${l.map((m, i) => m.moi ? '' : points(i)).join('')}</div>
          <div style="position:absolute;left:40px;width:${L}px;top:0;height:${haut + 40}px;padding:${vertical ? 180 : 80}px ${M}px 0;background:${S.fond};border-bottom:3px solid ${S.doux};display:flex;gap:30px;align-items:flex-start">${avatar(d.nom, 108, S.second)}<div class="ti" style="font-size:${Math.round(56 * G)}px;line-height:108px">${esc(d.nom)}</div></div>`, `background:${S.fond}`),
        prepare(deb, fin) {
          const r = this.racine, bu = [...r.querySelectorAll('.bu')]; let y = haut + 50;
          this.at = lus(l.map(m => m.t), deb, fin).map((x, i) => Math.max(x, .1 + i * .3));
          this.y = bu.map((b, i) => { const p = y; b.style.top = p + 'px'; y += b.offsetHeight + (l[i + 1]?.moi === l[i].moi ? 14 : 34); return p; });
          this.b = bu.map((b, i) => this.y[i] + b.offsetHeight);
          r.querySelectorAll('.po').forEach(p => { p.style.top = this.y[+p.dataset.i] + 'px'; });
          this.sons = this.at.map(a => [a, 'pop']);
        },
        anime(r, t) {
          const lim = H - bas; let dy = 0;
          this.at.forEach((a, i) => { const deb = l[i].moi ? a : a - .6, av = i ? Math.max(0, this.b[i - 1] - lim) : 0; dy += (Math.max(0, this.b[i] - lim) - av) * doux((t - deb + .05) / .35); });
          r.querySelector('.co').style.transform = `translateY(${-dy}px)`;
          r.querySelectorAll('.bu').forEach((b, i) => { const u = t - this.at[i]; b.style.opacity = borne(u / .08); b.style.transform = `translateY(${(1 - sortie(u / .35)) * 40}px) scale(${mix(.7, 1, ressort(u / .6))})`; });
          r.querySelectorAll('.po').forEach(p => { const u = t - this.at[+p.dataset.i] + .65; p.style.opacity = u > 0 && u < .65 ? borne(u / .1) : 0; [...p.children].forEach((x, i) => { x.style.transform = `translateY(${Math.sin(t * 12 - i) * 7}px)`; x.style.opacity = .45 + .4 * Math.sin(t * 12 - i); }); });
        },
      };
    },

    /* Une publication, ses arguments, son verdict. */
    post: d => {
      const args = d.points || [], fondC = S.cartePost || S.doux, c = composer(d.texte, { max: args.length ? 66 : 78, min: 38, l: LU - 110, h: HU * (args.length ? .3 : .5), police: 'Corps', inter: 1.22 }), h = Math.min(170, HU * .44 / Math.max(1, args.length)), vues = d.valeur || 12400, ta = S.tampon || S.accent;
      const argument = (x, i) => { const q = composer(x, { max: 62, min: 32, l: LU - 190, h: h - 34, inter: 1.1 }); return `<div class="it" style="display:flex;align-items:center;gap:32px;height:${h}px"><div class="ti" style="flex:none;width:96px;height:96px;border-radius:28px;background:${S.accent};color:${sur};display:grid;place-items:center;font-size:54px">${i + 1}</div><div class="ti" style="font-size:${q.taille}px;line-height:1.1">${esc(x)}</div></div>`; };
      return {
        html: `<div class="ca" style="position:relative;background:${fondC};color:${S.encrePost || S.encre};border-radius:44px;padding:50px 55px;box-shadow:0 30px 80px #0005"><div style="display:flex;gap:28px;align-items:center;margin-bottom:34px">${avatar(d.pseudo, 100)}<div><div class="ti" style="font-size:${Math.round(46 * G)}px">${esc(d.nom || String(d.pseudo).replace(/^(u\/|@)/, ''))}</div><div style="font-size:${Math.round(38 * G)}px;opacity:.6">${esc(d.pseudo)}</div></div></div><div style="font-size:${c.taille}px;line-height:1.22">${esc(d.texte)}</div><div style="display:flex;gap:56px;margin-top:38px;font-size:${Math.round(40 * G)}px;opacity:.75"><span>▲ <b class="v1"></b></span><span>↻ <b class="v2"></b></span></div>${d.verdict ? `<div class="ve ti" style="position:absolute;right:20px;bottom:-50px;padding:14px 40px;border:12px solid ${ta};color:${ta};background:${fondC};font-size:${Math.round(96 * G)}px;border-radius:18px;white-space:nowrap">${esc(d.verdict)}</div>` : ''}</div>
          ${args.length ? `<div class="ar" style="padding-top:70px">${args.map(argument).join('')}</div>` : ''}`,
        prepare(deb, fin) {
          const l = [...args, ...(d.verdict ? [d.verdict] : [])], x = instants(l, deb, fin, l, 2), dur = fin - deb;
          this.v = d.verdict ? Math.min(Math.max(x.pop(), dur * .6), Math.max(.5, dur - 1.6)) : 0; this.at = x;
          this.dec = args.length ? this.racine.querySelector('.ar').offsetHeight / 2 : 0;
          this.sons = [...x.map(a => [a, 'pop']), ...(d.verdict ? [[this.v, 'tampon']] : [])];
        },
        anime(r, t) {
          const k = sortie(t / .6), q = args.length ? doux((t - this.at[0] + .5) / .5) : 1, z = sortie(t / 2.6), ca = r.querySelector('.ca');
          ca.style.transform = `translateY(${(1 - k) * 200 + (1 - q) * this.dec}px) scale(${mix(.9, 1, k)})`; ca.style.opacity = borne(t / .12);
          r.querySelector('.v1').textContent = abrege(vues * z); r.querySelector('.v2').textContent = abrege(vues * .13 * z);
          r.querySelectorAll('.it').forEach((c, i) => { const u = t - this.at[i]; c.style.opacity = borne(u / .15); c.style.transform = `translateX(${(1 - sortie(u / .5)) * 220}px)`; });
          const v = r.querySelector('.ve'); if (v) { const u = t - this.v; v.style.opacity = u > 0 ? 1 : 0; v.style.transform = `rotate(-9deg) scale(${mix(2.6, 1, sortie(u / .28))})`; }
        },
      };
    },

    /* Question, choix, compte à rebours, bonne réponse. */
    quiz: d => {
      const n = d.choix.length, hb = Math.min(172, HU * .5 / n), R = 82, C = 2 * Math.PI * R;
      const bouton = (x, i) => { const c = composer(x, { max: 62, min: 32, l: LU - 230, h: hb - 50, inter: 1.1 }); return `<div class="it" style="display:flex;align-items:center;gap:34px;height:${hb - 26}px;margin-bottom:26px;padding:0 34px;border-radius:${S.rayon}px;background:${S.doux}"><div class="le ti" style="flex:none;width:86px;height:86px;border-radius:50%;background:${S.accent};color:${sur};display:grid;place-items:center;font-size:48px">${'ABCD'[i]}</div><div class="ti" style="font-size:${c.taille}px;line-height:1.1">${esc(x)}</div></div>`; };
      const avance = d.numero ? `<div style="display:flex;align-items:center;gap:30px;margin-bottom:40px"><div style="font-size:${Math.round(46 * G)}px;white-space:nowrap">Question ${d.numero}${d.sur_total ? '/' + d.sur_total : ''}</div>${d.sur_total ? `<div style="flex:1;height:18px;border-radius:9px;background:${S.doux}"><div style="width:${d.numero / d.sur_total * 100}%;height:100%;border-radius:9px;background:${S.accent}"></div></div>` : ''}</div>` : '';
      return {
        plein: true,
        html: `${avance}${titre(d.question, { max: 104, min: 46, h: HU * .26, css: 'margin-bottom:54px;' })}${d.choix.map(bouton).join('')}
          <div style="position:relative;height:200px;margin-top:16px"><div class="cr" style="position:absolute;left:50%;margin-left:-100px;width:200px;height:200px"><svg width="200" height="200"><circle cx="100" cy="100" r="${R}" fill="none" stroke="${S.doux}" stroke-width="20"/><circle class="an" cx="100" cy="100" r="${R}" fill="none" stroke="${S.accent}" stroke-width="20" stroke-dasharray="${C}" transform="rotate(-90 100 100)"/></svg><div class="nb ti" style="position:absolute;inset:0;display:grid;place-items:center;font-size:104px"></div></div>${d.explication ? `<div class="ex" style="position:absolute;inset:0;display:grid;place-items:center;text-align:center;font-size:${Math.round(50 * G)}px;line-height:1.25">${esc(d.explication)}</div>` : ''}</div>`,
        prepare(deb, fin) { [this.c, this.r] = rebours(d, deb, fin); this.at = instants(d.choix, deb, deb + this.c + 1, d.choix, 1.2).map((x, i) => Math.min(x, Math.max(.3, this.c - (n - i) * .25))); this.sons = tics(this.c, this.r, 'succes'); },
        anime(r, t) {
          monter(r, t); const fini = t >= this.r, k = borne((t - this.c) / (this.r - this.c)), cr = r.querySelector('.cr'), v = sortie((t - this.r) / .35);
          cr.style.opacity = t > this.c && !fini ? 1 : 0; cr.style.transform = `scale(${1 + .1 * Math.max(0, 1 - ((k * 3) % 1) * 4)})`;
          r.querySelector('.an').style.strokeDashoffset = C * k; r.querySelector('.nb').textContent = Math.max(1, 3 - Math.floor(k * 3));
          r.querySelectorAll('.it').forEach((c, i) => {
            const u = t - this.at[i], bon = i === d.bonne - 1, ok = bon && fini, le = c.querySelector('.le');
            c.style.opacity = borne(u / .15) * (fini && !bon ? mix(1, .28, v) : 1);
            c.style.transform = `translateX(${(1 - sortie(u / .5)) * -160}px) scale(${ok ? 1 + .05 * Math.sin(borne((t - this.r) / .5) * Math.PI) : 1})`;
            c.style.background = ok ? '#17a34a' : S.doux; c.style.color = ok ? '#fff' : ''; le.textContent = ok ? '✓' : 'ABCD'[i]; le.style.background = ok ? '#0c6b30' : S.accent; le.style.color = ok ? '#fff' : sur;
          });
          paraitre(r.querySelector('.ex'), t, this.r + .3);
        },
      };
    },

    /* Écran coupé en deux, compte à rebours, pourcentages. */
    choix: d => {
      const l = [d.a, d.b], lb = vertical ? L : L / 2, hb = vertical ? H / 2 : H;
      const moitie = (x, i) => {
        const c = composer(x.texte, { max: 104, min: 44, l: lb - 2 * M, h: hb * .3 });
        return `<div class="mt" style="position:absolute;left:${40 + (vertical ? 0 : i * lb)}px;top:${40 + (vertical ? i * hb : 0)}px;width:${lb}px;height:${hb}px;overflow:hidden;background:${i ? S.second : S.accent};color:${sur};${vertical ? `box-shadow:0 ${i ? 60 : -60}px 0 ${i ? S.second : S.accent}` : ''}"><div class="re" style="position:absolute;inset:0;background:#0003;transform-origin:50% 100%"></div><div style="position:absolute;inset:0;padding:${vertical ? (i ? 110 : 150) : 60}px ${M}px ${vertical ? (i ? 190 : 110) : 60}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;text-align:center">${x.icone ? picto(x.icone, 'currentColor', 230) : ''}<div class="ti" style="font-size:${c.taille}px;line-height:1.05">${esc(x.texte)}</div>${x.valeur != null ? `<div class="pc ti" style="font-size:${Math.round(150 * G)}px;line-height:1;font-variant-numeric:tabular-nums"></div>` : ''}</div></div>`;
      };
      return {
        plein: true,
        html: plein(`${l.map(moitie).join('')}<div class="ou ti" style="position:absolute;left:${40 + L / 2 - 105}px;top:${40 + H / 2 - 105}px;width:210px;height:210px;border-radius:50%;background:#111;color:#fff;border:14px solid #fff;display:grid;place-items:center;font-size:84px"></div>`),
        prepare(deb, fin) { [this.c, this.r] = rebours(d, deb, fin); this.at = [0, Math.min(this.c, Math.max(.35, instants(l, deb, fin, l.map(x => x.texte), .3)[1]))]; this.sons = tics(this.c, this.r, 'ding'); },
        anime(r, t) {
          const fini = t >= this.r, k = borne((t - this.c) / (this.r - this.c)), v = sortie((t - this.r) / .9), ou = r.querySelector('.ou'), compte = t > this.c && !fini;
          r.querySelectorAll('.mt').forEach((m, i) => {
            const u = sortie((t - this.at[i]) / .5), s = i ? 1 : -1, pc = m.querySelector('.pc'), x = l[i];
            m.style.transform = vertical ? `translateX(${(1 - u) * s * L * 1.1}px)` : `translateY(${(1 - u) * s * H * 1.1}px)`;
            tracer(m.querySelector('.ic'), (t - this.at[i] - .2) / .8); m.querySelector('.re').style.transform = `scaleY(${x.valeur != null ? v * x.valeur / 100 : 0})`;
            if (pc) { pc.style.display = fini ? '' : 'none'; pc.textContent = nombre(x.valeur * v, 0) + ' %'; }
            m.style.filter = fini && x.valeur != null && x.valeur < l[1 - i].valeur ? `brightness(${mix(1, .72, v)})` : '';
          });
          ou.textContent = compte ? Math.max(1, 3 - Math.floor(k * 3)) : 'OU'; ou.style.transform = `scale(${ressort((t - .3) / .6) * (1 + (compte ? .16 * Math.max(0, 1 - ((k * 3) % 1) * 4) : 0))})`;
        },
      };
    },

    /* Classement : le rang géant, et la colonne qui se remplit. */
    rang: d => {
      const rangs = scenes.filter(x => x.type === 'rang'), tot = Math.max(...rangs.map(x => x.rang)), pris = new Set(rangs.filter(x => x.t < d.t).map(x => x.rang)), medaille = r => (S.clair ? ['#a87400', '#66717d', '#a05a22'] : ['#f5c542', '#cfd6de', '#d08a4e'])[r - 1] || S.accent;
      const c = medaille(d.rang), wc = 150, h = Math.min(120, HU / tot), lx = LU - wc - 50, dec = d.valeur != null ? decimales(d.valeur) : 0, uni = d.unite ? '\u202f' + d.unite : '';
      const cv = d.valeur != null ? composer((nombre(d.valeur, dec) + uni).replace(/ /g, '\u00a0'), { max: 130, min: 48, l: lx, h: 180, num: true }) : null;
      const cases = Array.from({ length: tot }, (_, i) => i + 1).map(r => `<div class="${r === d.rang ? 'ici' : ''} ti" style="height:${h - 12}px;margin-bottom:12px;border-radius:${Math.min(20, S.rayon)}px;display:grid;place-items:center;font-size:${h * .46}px;background:${pris.has(r) ? medaille(r) : S.doux};color:${pris.has(r) ? S.fond : S.encre}">${r}</div>`).join('');
      return {
        html: `<div style="display:flex;gap:50px;align-items:center"><div style="flex:none;width:${wc}px">${cases}</div><div style="flex:1;min-width:0"><div class="nu ti lum" style="font-size:${HU * .3}px;line-height:.9;color:${c};transform-origin:0 60%">${d.rang}</div>${titre(d.nom, { max: 124, min: 48, l: lx, h: HU * .26, css: 'margin-top:24px;' })}${cv ? `<div class="nb ti" style="font-size:${cv.taille}px;color:${c};margin-top:20px;white-space:nowrap;font-variant-numeric:tabular-nums"></div>` : ''}${d.texte ? para(d.texte, 50, 'margin-top:24px') : ''}</div></div>`,
        prepare() { this.sons = [[.3, d.rang === 1 ? 'succes' : 'tampon']]; },
        anime(r, t) {
          const k = sortie(t / .6), nu_ = r.querySelector('.nu'), n = r.querySelector('.nb'), i = r.querySelector('.ici'), u = (t - .5) / .5;
          nu_.style.transform = `scale(${mix(d.rang === 1 ? 2.4 : 1.7, 1, k)}) rotate(${(1 - k) * -10}deg)`; nu_.style.opacity = borne(t / .1); monter(r, t, .2);
          if (n) { n.textContent = nombre(d.valeur * sortie((t - .35) / 1), dec) + uni; n.style.opacity = borne((t - .35) / .15); } paraitre(r.querySelector('.pa'), t, .7);
          i.style.background = u > 0 ? c : S.doux; i.style.color = u > 0 ? S.fond : ''; i.style.transform = `scale(${u > 0 ? mix(1.35, 1.08, ressort(u)) : 1})`;
        },
      };
    },

    /* Rien que le fond et les sous-titres : pour un récit lu. */
    recit: () => ({ html: '', anime() {} }),
  };
}

/** Fond hypnotique : des billes qui dévalent des rampes, calculé à partir de t seulement. */
export function hypno(L, H, S) {
  const c = document.createElement('canvas'); c.width = L; c.height = H; c.style.cssText = 'position:absolute;left:0;top:0';
  const x = c.getContext('2d'), N = 7, pas = H / (N - 1), cols = S.billes || [S.accent, S.second, '#ffd23f', '#3ddc97', '#7c5cff'], mix = (a, b, k) => a + (b - a) * k;
  const rampe = i => i % 2 === 0 ? [L * -.05, i * pas - pas * .1, L * .86, i * pas + pas * .38] : [L * 1.05, i * pas - pas * .1, L * .14, i * pas + pas * .38];
  const pos = u => {
    const i = Math.floor(u), f = u - i, [a, b, e, g] = rampe(i);
    if (f < .8) { const k = Math.pow(f / .8, 1.5); return [mix(a, e, k), mix(b, g, k)]; }
    const k = (f - .8) / .2, [a2, b2, e2, g2] = rampe(i + 1), x2 = e + (e > a ? 1 : -1) * L * .07, y2 = mix(b2, g2, (x2 - a2) / (e2 - a2)); return [mix(e, x2, k), mix(g, y2, k * k)];
  };
  c.dessine = t => {
    const g = x.createLinearGradient(0, 0, L, H); g.addColorStop(0, S.fond); g.addColorStop(1, S.doux); x.fillStyle = g; x.fillRect(0, 0, L, H); x.lineCap = 'round';
    for (let i = 0; i < N + 1; i++) { const [a, b, e, f] = rampe(i); for (const [d, l, col] of [[64, 34, '#0003'], [50, 26, cols[i % cols.length]]]) { x.lineWidth = l; x.strokeStyle = col; x.beginPath(); x.moveTo(a, b + d); x.lineTo(e, f + d); x.stroke(); } }
    const n = 16;
    for (let i = 0; i < n; i++) {
      const u = (t * .42 + i * N / n) % N, [px, py] = pos(u), R = 36; x.save(); x.translate(px, py); x.rotate(u * 9 * (Math.floor(u) % 2 ? -1 : 1));
      x.fillStyle = cols[(i + 2) % cols.length]; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); x.fillStyle = '#fff6'; x.beginPath(); x.arc(0, 0, R, -.5, 1.2); x.lineTo(0, 0); x.fill(); x.restore();
    }
  };
  return c;
}
