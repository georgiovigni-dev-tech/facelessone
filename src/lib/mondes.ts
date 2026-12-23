/**
 * LES MONDES ET LES FAÇONS DE RACONTER du format « Histoire en blocs ».
 *
 * Chaque exemple envoyé par l'utilisateur donne deux choses : un monde (ses bâtiments, son ciel, sa lumière)
 * et une trame (l'ordre dans lequel l'histoire se raconte). Le serveur choisit les deux, jamais l'IA : il
 * écarte ce qui a servi dans les dernières vidéos du compte, donc deux vidéos de suite ne se ressemblent pas.
 *
 * Ajouter un monde : une entrée ici et dans faceless/kit/village-univers.js (même identifiant).
 * Ajouter une trame : une entrée dans TRAMES.
 */

export type Univers = "village" | "pluie" | "paris_nuit" | "tours" | "grande_ville" | "quartier" | "afrique" | "montagne" | "desert"
type Monde = { nom: string; cadre: string; mots: RegExp; noms: string[]; trames: string[] }

const F_AFRIQUE = ["Awa", "Koffi", "Fatou", "Moussa", "Aminata", "Kwame", "Adjoa", "Séna", "Ibrahim", "Mariam", "Yao", "Akissi"]

export const UNIVERS: Record<Univers, Monde> = {
  village: { nom: "Village en fête", cadre: "un village français ensoleillé, petites maisons à colombages, fanions, une mairie, un marché", mots: /\bvillage|campagne|ferme|\bmaire\b/, noms: ["Lucien", "Margot", "Gaston", "Odette", "Basile", "Colette", "Achille", "Suzon"], trames: ["regle", "fable", "premier"] },
  pluie: { nom: "Ville sous la pluie", cadre: "une ville du bord de mer où il pleut toujours, maisons étroites de toutes les couleurs, pavés mouillés, nuages lourds", mots: /pluie|orage|parapluie|\bmer\b|\bport\b|tempete|bretagne/, noms: ["Nael", "Maïwenn", "Soizic", "Erwan", "Plume", "Gwen", "Loïc", "Bleuenn"], trames: ["deux_camps", "sacrifice", "regle"] },
  paris_nuit: { nom: "Paris la nuit", cadre: "Paris la nuit, immeubles aux fenêtres allumées, guirlandes d'ampoules, boulangerie, librairie, tour de fer au loin", mots: /paris|\bnuit\b|noel|cafe\b|boulanger|police/, noms: ["Moussa", "Inès", "Bachir", "Capucine", "Octave", "Leïla", "Marius", "Salomé"], trames: ["fable", "enquete", "defi"] },
  tours: { nom: "La ville des tours", cadre: "une ville de tours géantes qui percent les nuages ; en bas des immeubles à étages numérotés, tout en haut les très riches", mots: /riche|pauvre|milliard|argent|etage|tour\b|ascenseur|immeuble|loyer|salaire/, noms: ["Théo", "Zara", "Milo", "Ayden", "Nora", "Isaac", "Lou", "Kenzo"], trames: ["echelle", "enquete", "deux_camps"] },
  grande_ville: { nom: "La grande ville", cadre: "une grande ville au soleil, palmiers, passages piétons, boutiques à stores colorés, taxis, gratte-ciel au fond", mots: /\bville|celebre|star|musique|chant|danse|taxi|voiture|supermarche|travail|bureau/, noms: ["Enzo", "Maya", "Rayan", "Lina", "Oscar", "Jade", "Samir", "Chloé"], trames: ["defi", "regle", "premier"] },
  quartier: { nom: "Le quartier", cadre: "un quartier de maisons colorées avec jardins et gros arbres ronds, gratte-ciel au loin ; beaucoup de scènes dans le salon et la chambre", mots: /famille|papi|mamie|grand (pere|mere)|maman|papa|frere|soeur|enfant|ecole|maladi|hopital|malade|mort|amour|ami\b|amitie|foot/, noms: ["Arthur", "Papi Jo", "Lola", "Mamie Rose", "Simon", "Élise", "Hugo", "Tonton Max"], trames: ["sacrifice", "defi", "premier"] },
  afrique: { nom: "Quartier africain", cadre: "un quartier africain animé : terre rouge, maisons colorées aux toits de tôle, marché, parasols, palmiers et baobabs", mots: /afri|benin|cotonou|togo|lome|senegal|dakar|ivoir|abidjan|mali\b|bamako|cameroun|douala|congo|kinshasa|nigeria|lagos|ghana|burkina|guinee|gabon|niger|tontine|maquis|\bcfa\b|\bfrancs?\b|\bzem\b|marche\b/, noms: F_AFRIQUE, trames: ["regle", "deux_camps", "echelle", "sacrifice"] },
  montagne: { nom: "Village sous la neige", cadre: "un village de montagne sous la neige : chalets en bois, sapins, ampoules de couleur, sommets blancs", mots: /neige|montagne|hiver|froid|\bski|chalet|glace|avalanche/, noms: ["Anouk", "Bruno", "Heidi", "Matteo", "Élan", "Clarisse", "Ugo", "Nils"], trames: ["premier", "enquete", "sacrifice"] },
  desert: { nom: "La cité du désert", cadre: "une cité du désert : maisons de terre claire, coupoles bleues, palmiers, dunes, ciel très bleu", mots: /desert|sable|oasis|chameau|\beau\b|soif|dune|sahara|maroc|egypte|roi\b|sultan|tresor/, noms: ["Yanis", "Samira", "Idriss", "Nour", "Tarek", "Salma", "Zohra", "Anir"], trames: ["fable", "echelle", "deux_camps"] },
}

/** « mots » : les sujets que cette trame raconte le mieux. */
export type Trame = { nom: string; mots: RegExp; voix: string; etapes: string[] }
/** L'ordre des idées relevé sur chaque exemple. Une étape = un à quatre moments. */
export const TRAMES: Record<string, Trame> = {
  regle: { nom: "La règle absurde", mots: /\binterdit|obligatoire|\bloi\b|regle|dans (ce|cette|un|une) (ville|village|pays)|doit\b|doivent/, voix: "le héros raconte (je)", etapes: [
    "La règle folle de la ville, dès la première phrase.", "4 exemples rapides et drôles de cette règle, un par phrase.", "Le héros se présente : prénom, et ce qui le gêne dans cette règle.", "Un enjeu personnel : quelqu'un ou quelque chose à perdre.",
    "Il essaie, il rate, deux fois, de pire en pire.", "Le jour décisif, avec un chiffre ou un compte à rebours.", "Il retourne la règle contre celui qui l'a inventée.", "Une chute qui boucle avec la première phrase."] },
  deux_camps: { nom: "Les deux camps et la triche", mots: /contre\b|tricher?|triche|guerre|rival|match|equipe|voisin|partag/, voix: "le héros raconte (je), c'est le plus petit ou le plus faible", etapes: [
    "Ce que les deux moitiés de la ville se disputent chaque jour.", "Ce que les gagnants ont, ce que les perdants subissent : 3 images de chaque côté.", "Le héros : son point faible, donné avec un chiffre.", "Pourquoi il faut gagner au moins une fois (un proche en a besoin).",
    "Un détail bizarre chez les gagnants.", "Il va voir seul, en passant là où personne d'autre ne peut passer.", "Il découvre la triche et la répare en silence.", "Le lendemain, tout le monde applique une ruse simple, et l'autre camp s'effondre.", "La récompense, en une image tendre.", "Une dernière phrase inquiétante : un mystère reste ouvert."] },
  fable: { nom: "Le monde à l'envers", mots: /interdit|envers|chef|\bmaire\b|\broi\b|poli|mensonge|verite/, voix: "un conteur parle (il, elle)", etapes: [
    "Ce qui est interdit ici et qui est normal partout ailleurs.", "Qui commande, et pourquoi il est le pire de tous.", "3 scènes du quotidien où tout est à l'envers, avec une réplique drôle (bulle).", "Un enfant ou un inconnu pense le contraire.",
    "Il croise le chef en pleine rue et ose lui parler.", "Le chef l'humilie devant toute la foule.", "Il répond une seule phrase, plus forte que tout. Silence total.", "Le pouvoir change de main ; sa première décision.", "Tout redevient normal… sauf une dernière personne."] },
  echelle: { nom: "De tout en bas à tout en haut", mots: /riche|pauvre|milliard|plus .* plus|niveau|etage|loterie|heritage/, voix: "le héros raconte (je), il est tout en bas", etapes: [
    "Une phrase qui dit comment on classe les gens ici.", "On monte marche par marche : les plus pauvres, les moyens, les riches, les intouchables (un détail fou à chaque niveau, avec un chiffre).", "Tout en haut, quelqu'un que personne n'a jamais vu.", "« Et moi… » : son niveau, sa vie, une image drôle et triste.",
    "Son ami d'en haut l'invite ; on le met dehors.", "Un matin, un évènement énorme renverse tout (bruit écrit à l'image).", "Il trouve un petit objet que personne n'a vu.", "Toute la ville le regarde : c'est lui qui est choisi.", "Une révélation qui fait peur, et on s'arrête là."] },
  defi: { nom: "Le défi impossible", mots: /apprend|reussi|champion|defi|jamais (su|pu)|entrain|concours|impossible/, voix: "le héros raconte (je), il arrive d'ailleurs", etapes: [
    "Ce que tout le monde sait faire ici, sauf les étrangers.", "4 personnes inattendues qui le font très bien.", "Le héros arrive et fait normalement : tout le monde s'arrête et le regarde.", "Il essaie. C'est une catastrophe.", "Il s'enferme et s'entraîne : jour un, jour dix, jour trente, avec un progrès visible.",
    "Il ressort et tente devant tout le monde.", "Il réussit ; la personne la plus admirée de la ville l'invite chez elle.", "Cette nuit-là, une dernière surprise drôle."] },
  sacrifice: { nom: "Le choix du cœur", mots: /papi|mamie|maman|souvenir|promesse|dernier jour|malad|mort|coeur|adieu|une seule fois|seul (souhait|voeu|souvenir)/, voix: "un enfant raconte (je), ton tendre et simple", etapes: [
    "Un pouvoir ou un objet que chacun reçoit et ne peut utiliser qu'une seule fois.", "Comment les autres s'en servent : une fois pour l'important, une fois pour une bêtise drôle.", "« Mais lui, il l'a utilisé pour moi, et je ne le savais pas. »", "Un souvenir : la pire journée du héros, puis le lendemain où tout se répare mystérieusement.",
    "Les années passent, la personne aimée s'affaiblit ; chaque soir elle pose la même petite question.", "Un soir, une mauvaise nouvelle, dite avec pudeur.", "Le héros utilise enfin son pouvoir : pas pour lui.", "Une journée simple à deux : deux ou trois petites choses.", "L'autre comprend et demande pourquoi. Une réponse courte qui boucle avec le début."] },
  premier: { nom: "Le premier qui…", mots: /premier|dernier arrive|celui qui|gagne/, voix: "le héros raconte (je)", etapes: [
    "Le premier (ou le dernier) qui fait une chose banale gagne ou perd tout.", "Ce que les gens font pour ne pas être celui-là : 4 trucs ridicules.", "Le tenant du titre : pourquoi personne ne le bat.", "Le héros a exactement le mauvais défaut.", "Son plan, préparé en trois étapes.",
    "Le grand jour, minute par minute.", "Tout rate, mais un hasard logique le fait gagner.", "Ce qu'il fait de sa victoire surprend tout le monde."] },
  enquete: { nom: "Le mystère", mots: /mystere|dispara|secret|etrange|pourquoi|qui a |vole|fantome|enquete/, voix: "le héros raconte (je), à voix basse", etapes: [
    "Une chose impossible arrive chaque jour à la même heure.", "Personne n'en parle : 3 réactions étranges.", "Le héros veut savoir, et on lui dit d'arrêter.", "Premier indice.", "Deuxième indice, qui accuse la mauvaise personne.", "Il se cache et attend l'heure exacte (compte à rebours).",
    "Il voit le vrai coupable, et sa raison est touchante.", "Il garde le secret… et le lendemain, c'est à son tour."] },
}

const nu = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ")
const hacher = (s: string) => { let h = 5381; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h }
export const IDS_UNIVERS = Object.keys(UNIVERS) as Univers[]
export const estUnivers = (x: unknown): x is Univers => typeof x === "string" && x in UNIVERS

export type MondeChoisi = { univers: Univers; trame: string; noms: string[] }

/**
 * Le monde et la trame d'une nouvelle vidéo. Priorité : le style choisi par l'utilisateur, puis ce que dit le
 * sujet, puis ce qui a le moins servi. « recents » : les choix des dernières vidéos, la plus récente en premier.
 */
export function choisirMonde(o: { sujet: string; style?: string | null; graine: string; recents?: Partial<MondeChoisi>[] }): MondeChoisi {
  const h = hacher(o.graine), recents = o.recents ?? [], sujet = nu(o.sujet), style = nu(o.style ?? "")
  const age = (v: string, cle: "univers" | "trame") => { const i = recents.findIndex((r) => r[cle] === v); return i < 0 ? 99 : i }
  const force = IDS_UNIVERS.find((u) => style && style.includes(nu(UNIVERS[u].nom).trim()))
  const parSujet = IDS_UNIVERS.filter((u) => UNIVERS[u].mots.test(sujet))
  // Le sujet guide, mais pas deux fois de suite le même monde quand un autre convient aussi.
  const liste = force ? [force] : parSujet.length > 1 ? parSujet.filter((u) => age(u, "univers") > 0) : parSujet.length ? parSujet : IDS_UNIVERS
  const univers = [...liste].sort((a, b) => age(b, "univers") - age(a, "univers") || (hacher(a + h) % 997) - (hacher(b + h) % 997))[0]
  const m = UNIVERS[univers], dites = Object.keys(TRAMES).filter((t) => TRAMES[t].mots.test(sujet) && age(t, "trame") > 0), trame = [...(dites.length ? dites : m.trames)].sort((a, b) => age(b, "trame") - age(a, "trame") || (hacher(a + h) % 997) - (hacher(b + h) % 997))[0]
  const pris = new Set(recents.slice(0, 4).flatMap((r) => r.noms ?? [])), noms = [...m.noms].sort((a, b) => Number(pris.has(a)) - Number(pris.has(b)) || (hacher(a + h) % 997) - (hacher(b + h) % 997)).slice(0, 4)
  return { univers, trame, noms }
}

/** Ce que l'IA lit : où ça se passe, dans quel ordre raconter, comment s'appellent les gens. */
export function consigneMonde(c: MondeChoisi) {
  const m = UNIVERS[c.univers], t = TRAMES[c.trame] ?? TRAMES.regle
  return {
    monde: `L'histoire se passe dans ${m.cadre}. Ne change pas de monde ; parle de ce qu'on y voit.`,
    trame: { nom: t.nom, voix: t.voix, etapes: t.etapes, consigne: "Suis ces étapes dans l'ordre avec TA propre histoire, tirée du sujet. N'écris jamais le nom des étapes." },
    noms_proposes: c.noms,
  }
}
