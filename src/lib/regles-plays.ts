// =====================================================================
// Plays animés : le modèle et les calculs (sans écran, faciles à tester).
// Les tests sont dans regles-plays.test.ts.
//
// Comment un play est rangé :
// - des pions (attaquants, défenseurs, plots) ;
// - leur place de départ, et qui a le ballon au départ ;
// - des étapes. Chaque étape contient des actions (coupe, dribble, passe,
//   écran). La fin d'une étape donne le départ de la suivante : on ne
//   range donc que le départ, le reste se calcule.
//
// Les positions sont en mètres, sur le terrain affiché :
// - demi-terrain : 15 m de large (x), 14 m de profondeur (y), panier en haut ;
// - terrain complet : 15 m de large (x), 28 m de long (y), paniers en haut et en bas
//   (debout, pour bien tenir dans un téléphone). Sa moitié haute = le demi-terrain.
// =====================================================================

export type Terrain = "demi" | "complet";
export type TypePion = "attaque" | "defense" | "plot";
export type TypeAction = "coupe" | "dribble" | "passe" | "ecran";

export type Point = { x: number; y: number };
export type Pion = { id: string; type: TypePion; label: string };

export type Action = {
  id: string;
  type: TypeAction;
  /** Le pion qui fait l'action (pour une passe : celui qui passe). */
  pion: string;
  /** Où le pion arrive (coupe, dribble, écran). Pour une passe : ignoré. */
  vers: Point;
  /** Pour une passe : le pion qui reçoit. */
  cible?: string;
};

export type Etape = { actions: Action[]; note: string };

export type ContenuPlay = {
  pions: Pion[];
  depart: Record<string, Point>;
  /** Qui a le ballon au départ (id d'un pion), ou personne. */
  ballon: string | null;
  etapes: Etape[];
};

/** Ce qu'on voit à un moment donné : la place de chaque pion et le ballon. */
export type Etat = {
  positions: Record<string, Point>;
  porteur: string | null;
  /** Position du ballon quand il vole (passe en cours), sinon null. */
  ballonEnVol: Point | null;
};

export type SaisiePlay = {
  titre: string;
  terrain: Terrain;
  equipe_id: string | null;
  theme: string;
  notes: string;
  contenu: ContenuPlay;
};

// --------------------------------------------------------------- Limites

export const LIMITES = {
  titre: 80,
  theme: 40,
  notes: 2000,
  note: 300,
  pions: 20,
  etapes: 30,
  actionsParEtape: 20,
} as const;

/** Thèmes proposés pour ranger les plays. */
export const THEMES_PLAYS = [
  "Attaque placée",
  "Contre-attaque",
  "Remise en jeu",
  "ATO (temps mort)",
  "Fin de match",
  "Défense",
  "Presse",
  "Zone",
  "Autre",
] as const;

export const NOMS_ACTIONS: Record<TypeAction, string> = {
  coupe: "Coupe",
  dribble: "Dribble",
  passe: "Passe",
  ecran: "Écran",
};

// ------------------------------------------------------- Dimensions FIBA

/** Taille du terrain affiché, en mètres. */
export function dimensions(terrain: Terrain): { largeur: number; hauteur: number } {
  return terrain === "demi" ? { largeur: 15, hauteur: 14 } : { largeur: 15, hauteur: 28 };
}

/** Mesures officielles FIBA utiles au dessin (en mètres). */
export const FIBA = {
  centrePanier: 1.575, // distance ligne de fond -> centre du cercle
  planche: 1.2, // distance ligne de fond -> planche
  largeurPlanche: 1.8,
  rayonCercle: 0.225,
  largeurRaquette: 4.9,
  longueurRaquette: 5.8,
  rayonLancerFranc: 1.8,
  rayonTrois: 6.75,
  coinTrois: 0.9, // distance ligne de côté -> ligne à 3 points dans le coin
  rayonNonCharge: 1.25,
  rayonCentre: 1.8,
} as const;

/** Rayon d'un pion dessiné (m) et distance pour « toucher » un pion avec le doigt. */
export const RAYON_PION = 0.55;
export const RAYON_TOUCHE = 1.1;

// ------------------------------------------------------------ Petits outils

export const limiter = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Garde un point dans le terrain (avec une petite marge pour voir le pion entier). */
export function dansTerrain(p: Point, terrain: Terrain): Point {
  const { largeur, hauteur } = dimensions(terrain);
  const m = RAYON_PION;
  return { x: arrondi(limiter(p.x, m, largeur - m)), y: arrondi(limiter(p.y, m, hauteur - m)) };
}

/** Arrondi au centimètre : des fichiers plus petits et des tests stables. */
export const arrondi = (v: number) => Math.round(v * 100) / 100;

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export const melanger = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/** Distance d'un point à un segment [a, b] (pour toucher une flèche). */
export function distanceSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return distance(p, a);
  const t = limiter(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1);
  return distance(p, { x: a.x + t * dx, y: a.y + t * dy });
}

/** Mouvement doux (lent au début et à la fin), t entre 0 et 1. */
export const adoucir = (t: number) => {
  const u = limiter(t, 0, 1);
  return u * u * (3 - 2 * u);
};

/** Un identifiant court et unique pour un pion ou une action. */
export function nouvelId(prefixe: string, existants: Iterable<string>): string {
  const pris = new Set(existants);
  for (let i = 1; ; i++) {
    const id = `${prefixe}${i}`;
    if (!pris.has(id)) return id;
  }
}

// -------------------------------------------------------- Play de départ

/**
 * Un play neuf : 5 attaquants placés « 5 dehors », ballon au meneur,
 * une première étape vide.
 */
export function contenuDeDepart(terrain: Terrain): ContenuPlay {
  // Places sur le demi-terrain (panier en haut).
  const demi: Point[] = [
    { x: 7.5, y: 8.6 }, // 1 meneur, en haut
    { x: 12.2, y: 6.6 }, // 2 aile droite
    { x: 2.8, y: 6.6 }, // 3 aile gauche
    { x: 13.4, y: 1.6 }, // 4 coin droit
    { x: 1.6, y: 1.6 }, // 5 coin gauche
  ];
  const places = terrain === "demi" ? demi : demi.map((p) => versComplet(p));
  const pions: Pion[] = places.map((_, i) => ({ id: `a${i + 1}`, type: "attaque", label: String(i + 1) }));
  const depart: Record<string, Point> = {};
  pions.forEach((p, i) => (depart[p.id] = places[i]));
  return { pions, depart, ballon: "a1", etapes: [{ actions: [], note: "" }] };
}

/** Place des défenseurs entre chaque attaquant et le panier (au départ). */
export function ajouterDefense(c: ContenuPlay, terrain: Terrain): ContenuPlay {
  const panier = panierProche(terrain);
  const pions = [...c.pions];
  const depart = { ...c.depart };
  const attaquants = c.pions.filter((p) => p.type === "attaque");
  for (const a of attaquants) {
    if (pions.length >= LIMITES.pions) break;
    const pos = c.depart[a.id];
    if (!pos) continue;
    const id = nouvelId("d", pions.map((p) => p.id));
    pions.push({ id, type: "defense", label: a.label });
    const cible = panier(pos);
    // Un peu plus d'un mètre vers le panier.
    const d = distance(pos, cible) || 1;
    const t = Math.min(1.3 / d, 0.5);
    depart[id] = dansTerrain(melanger(pos, cible, t), terrain);
  }
  return { ...c, pions, depart };
}

/** Le panier le plus proche d'un point (pour placer la défense). */
function panierProche(terrain: Terrain): (p: Point) => Point {
  if (terrain === "demi") return () => ({ x: 7.5, y: FIBA.centrePanier });
  return (p) => (p.y < 14 ? { x: 7.5, y: FIBA.centrePanier } : { x: 7.5, y: 28 - FIBA.centrePanier });
}

// ------------------------------------------- Passer de demi à complet

/** Demi-terrain -> terrain complet : le demi-terrain devient la moitié haute (mêmes coordonnées). */
export const versComplet = (p: Point): Point => ({ x: arrondi(p.x), y: arrondi(p.y) });

/** Terrain complet -> demi-terrain : on garde la moitié haute (on ramène le reste). */
export const versDemi = (p: Point): Point => ({ x: arrondi(p.x), y: arrondi(Math.min(p.y, 14 - RAYON_PION)) });

/** Change le terrain d'un play en déplaçant tous les points. */
export function changerTerrain(c: ContenuPlay, de: Terrain, vers: Terrain): ContenuPlay {
  if (de === vers) return c;
  const f = vers === "complet" ? versComplet : versDemi;
  const depart: Record<string, Point> = {};
  for (const [id, p] of Object.entries(c.depart)) depart[id] = dansTerrain(f(p), vers);
  return {
    ...c,
    depart,
    etapes: c.etapes.map((e) => ({
      ...e,
      actions: e.actions.map((a) => ({ ...a, vers: dansTerrain(f(a.vers), vers) })),
    })),
  };
}

// -------------------------------------------------- Calcul des étapes

/** Applique toutes les actions d'une étape : on obtient la fin de l'étape. */
export function appliquerEtape(etat: Etat, etape: Etape): Etat {
  const positions = { ...etat.positions };
  let porteur = etat.porteur;
  for (const a of etape.actions) {
    if (a.type === "passe") {
      if (a.cible && positions[a.cible]) porteur = a.cible;
    } else if (positions[a.pion]) {
      positions[a.pion] = { ...a.vers };
    }
  }
  return { positions, porteur, ballonEnVol: null };
}

/** L'état au tout début du play. */
export function etatInitial(c: ContenuPlay): Etat {
  const positions: Record<string, Point> = {};
  for (const p of c.pions) if (c.depart[p.id]) positions[p.id] = { ...c.depart[p.id] };
  const porteur = c.ballon && positions[c.ballon] ? c.ballon : null;
  return { positions, porteur, ballonEnVol: null };
}

/** L'état au début de l'étape n° indice (0 = première étape). */
export function etatAuDebut(c: ContenuPlay, indice: number): Etat {
  let etat = etatInitial(c);
  for (let i = 0; i < Math.min(indice, c.etapes.length); i++) etat = appliquerEtape(etat, c.etapes[i]);
  return etat;
}

/**
 * L'état pendant une étape, t entre 0 (début) et 1 (fin).
 * Les joueurs bougent tout le long de l'étape ; une passe part à la
 * moitié et arrive pile sur le receveur à la fin (même s'il coupe).
 */
export function etatPendant(c: ContenuPlay, indice: number, t: number): Etat {
  const debut = etatAuDebut(c, indice);
  const etape = c.etapes[indice];
  if (!etape) return debut;
  const fin = appliquerEtape(debut, etape);
  const u = adoucir(t);

  const positions: Record<string, Point> = {};
  for (const id of Object.keys(debut.positions)) {
    positions[id] = melanger(debut.positions[id], fin.positions[id] ?? debut.positions[id], u);
  }

  const passe = etape.actions.find((a) => a.type === "passe" && a.cible && positions[a.cible]);
  if (!passe || t <= 0.5) {
    if (passe && t >= 1) return { positions, porteur: fin.porteur, ballonEnVol: null };
    return { positions, porteur: debut.porteur, ballonEnVol: null };
  }
  if (t >= 1) return { positions, porteur: fin.porteur, ballonEnVol: null };
  // Ballon en l'air : de celui qui passe vers celui qui reçoit.
  const v = (t - 0.5) / 0.5;
  const de = positions[passe.pion] ?? debut.positions[passe.pion];
  const vers = positions[passe.cible!];
  return { positions, porteur: null, ballonEnVol: de ? melanger(de, vers, v) : vers };
}

/** Le pion qui a le ballon au début de l'étape (celui qui peut passer). */
export const porteurAuDebut = (c: ContenuPlay, indice: number) => etatAuDebut(c, indice).porteur;

// ------------------------------------------------------------ Modifier

/**
 * Ajoute une action à une étape, en remplaçant l'ancienne si besoin :
 * un pion ne fait qu'un déplacement par étape, et il n'y a qu'une passe par étape.
 */
export function ajouterAction(c: ContenuPlay, indice: number, action: Omit<Action, "id">): ContenuPlay {
  const etape = c.etapes[indice];
  if (!etape) return c;
  const garde = etape.actions.filter((a) =>
    action.type === "passe" ? a.type !== "passe" : a.type === "passe" || a.pion !== action.pion,
  );
  if (garde.length >= LIMITES.actionsParEtape) return c;
  const id = nouvelId("x", c.etapes.flatMap((e) => e.actions.map((a) => a.id)));
  const etapes = c.etapes.map((e, i) => (i === indice ? { ...e, actions: [...garde, { ...action, id }] } : e));
  return { ...c, etapes };
}

export function retirerAction(c: ContenuPlay, indice: number, idAction: string): ContenuPlay {
  return {
    ...c,
    etapes: c.etapes.map((e, i) =>
      i === indice ? { ...e, actions: e.actions.filter((a) => a.id !== idAction) } : e,
    ),
  };
}

/** Ajoute un pion au départ du play. */
export function ajouterPion(c: ContenuPlay, type: TypePion, place: Point): ContenuPlay {
  if (c.pions.length >= LIMITES.pions) return c;
  const prefixe = type === "attaque" ? "a" : type === "defense" ? "d" : "p";
  const id = nouvelId(prefixe, c.pions.map((p) => p.id));
  const memeType = c.pions.filter((p) => p.type === type).map((p) => p.label);
  let label = "";
  if (type !== "plot") {
    for (let n = 1; n <= 99; n++) if (!memeType.includes(String(n))) { label = String(n); break; }
  }
  return { ...c, pions: [...c.pions, { id, type, label }], depart: { ...c.depart, [id]: place } };
}

/** Retire un pion et tout ce qui le concerne (ses actions, les passes vers lui, le ballon). */
export function retirerPion(c: ContenuPlay, idPion: string): ContenuPlay {
  const depart = { ...c.depart };
  delete depart[idPion];
  return {
    pions: c.pions.filter((p) => p.id !== idPion),
    depart,
    ballon: c.ballon === idPion ? null : c.ballon,
    etapes: c.etapes.map((e) => ({
      ...e,
      actions: e.actions.filter((a) => a.pion !== idPion && a.cible !== idPion),
    })),
  };
}

/** Déplace un pion à sa place de départ. */
export function placerPion(c: ContenuPlay, idPion: string, place: Point): ContenuPlay {
  if (!c.depart[idPion]) return c;
  return { ...c, depart: { ...c.depart, [idPion]: place } };
}

/** Ajoute une étape vide juste après l'étape n° indice. */
export function ajouterEtape(c: ContenuPlay, indice: number): ContenuPlay {
  if (c.etapes.length >= LIMITES.etapes) return c;
  const etapes = [...c.etapes];
  etapes.splice(indice + 1, 0, { actions: [], note: "" });
  return { ...c, etapes };
}

/** Retire une étape (il en reste toujours au moins une). */
export function retirerEtape(c: ContenuPlay, indice: number): ContenuPlay {
  if (c.etapes.length <= 1) return { ...c, etapes: [{ actions: [], note: "" }] };
  return { ...c, etapes: c.etapes.filter((_, i) => i !== indice) };
}

/** Retire les actions devenues impossibles (ex. passe d'un joueur qui n'a plus le ballon). */
export function nettoyerActions(c: ContenuPlay): ContenuPlay {
  let etat = etatInitial(c);
  const etapes = c.etapes.map((e) => {
    const actions = e.actions.filter((a) => {
      if (!etat.positions[a.pion]) return false;
      if (a.type === "passe") return a.pion === etat.porteur && !!a.cible && a.cible !== a.pion && !!etat.positions[a.cible];
      return true;
    });
    const propre = { ...e, actions };
    etat = appliquerEtape(etat, propre);
    return propre;
  });
  return { ...c, etapes };
}

// --------------------------------------------------------- Animation

export const TEMPS = {
  /** Pause au début de chaque étape pour lire les flèches (ms). */
  pause: 700,
  /** Durée du mouvement d'une étape (ms). */
  mouvement: 1500,
  /** Pause à la toute fin (ms). */
  fin: 1000,
} as const;

/** Durée totale de l'animation (ms), selon la vitesse (1 = normal, 0.5 = lent). */
export function dureeAnimation(nbEtapes: number, vitesse = 1): number {
  return ((TEMPS.pause + TEMPS.mouvement) * nbEtapes + TEMPS.fin) / vitesse;
}

/**
 * Où en est l'animation après « temps » ms ?
 * Renvoie l'étape, l'avancée t (0 à 1), si on montre les flèches, et si c'est fini.
 */
export function momentAnimation(
  nbEtapes: number,
  temps: number,
  vitesse = 1,
): { etape: number; t: number; fleches: boolean; fini: boolean } {
  const ms = Math.max(0, temps) * vitesse;
  const parEtape = TEMPS.pause + TEMPS.mouvement;
  if (nbEtapes <= 0) return { etape: 0, t: 0, fleches: false, fini: true };
  const etape = Math.floor(ms / parEtape);
  if (etape >= nbEtapes) {
    return { etape: nbEtapes - 1, t: 1, fleches: false, fini: ms >= parEtape * nbEtapes + TEMPS.fin };
  }
  const dans = ms - etape * parEtape;
  if (dans < TEMPS.pause) return { etape, t: 0, fleches: true, fini: false };
  return { etape, t: (dans - TEMPS.pause) / TEMPS.mouvement, fleches: false, fini: false };
}

// ------------------------------------------------------- Toucher l'écran

/** Le pion sous le doigt (le plus proche, s'il est assez près). */
export function pionSous(p: Point, positions: Record<string, Point>, rayon = RAYON_TOUCHE): string | null {
  let meilleur: string | null = null;
  let dMin = rayon;
  for (const [id, pos] of Object.entries(positions)) {
    const d = distance(p, pos);
    if (d <= dMin) {
      dMin = d;
      meilleur = id;
    }
  }
  return meilleur;
}

/** Début et fin de la flèche d'une action (au début de l'étape). */
export function segmentAction(a: Action, etat: Etat): [Point, Point] | null {
  const de = etat.positions[a.pion];
  if (!de) return null;
  if (a.type === "passe") {
    if (!a.cible) return null;
    // La passe va vers l'endroit où le receveur sera à la fin de l'étape.
    return [de, a.vers ?? etat.positions[a.cible]];
  }
  return [de, a.vers];
}

/** L'action sous le doigt (la flèche la plus proche). */
export function actionSous(p: Point, actions: Action[], etat: Etat, rayon = 0.8): string | null {
  let meilleur: string | null = null;
  let dMin = rayon;
  for (const a of actions) {
    const s = segmentAction(a, etat);
    if (!s) continue;
    const d = distanceSegment(p, s[0], s[1]);
    if (d <= dMin) {
      dMin = d;
      meilleur = a.id;
    }
  }
  return meilleur;
}

/** Recalcule le bout des flèches de passe (le receveur a pu bouger). */
export function recalerPasses(c: ContenuPlay): ContenuPlay {
  let etat = etatInitial(c);
  const etapes = c.etapes.map((e) => {
    const fin = appliquerEtape(etat, e);
    const actions = e.actions.map((a) =>
      a.type === "passe" && a.cible && fin.positions[a.cible] ? { ...a, vers: { ...fin.positions[a.cible] } } : a,
    );
    etat = fin;
    return { ...e, actions };
  });
  return { ...c, etapes };
}

// ---------------------------------------------------------- Validation

const ID_OK = /^[a-z][a-z0-9]{0,15}$/;
const TYPES_PIONS: TypePion[] = ["attaque", "defense", "plot"];
const TYPES_ACTIONS: TypeAction[] = ["coupe", "dribble", "passe", "ecran"];

const nombre = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function lirePoint(v: unknown, terrain: Terrain): Point | null {
  if (!v || typeof v !== "object") return null;
  const x = nombre((v as Point).x);
  const y = nombre((v as Point).y);
  if (x === null || y === null) return null;
  return dansTerrain({ x, y }, terrain);
}

/**
 * Vérifie et nettoie le contenu d'un play reçu (du serveur ou du navigateur).
 * Tout ce qui est bizarre est retiré ; renvoie null si ce n'est pas un play.
 */
export function lireContenu(v: unknown, terrain: Terrain): ContenuPlay | null {
  if (!v || typeof v !== "object") return null;
  const brut = v as Record<string, unknown>;
  if (!Array.isArray(brut.pions) || !Array.isArray(brut.etapes)) return null;

  const pions: Pion[] = [];
  const depart: Record<string, Point> = {};
  const departBrut = (brut.depart && typeof brut.depart === "object" ? brut.depart : {}) as Record<string, unknown>;
  for (const p of brut.pions.slice(0, LIMITES.pions)) {
    if (!p || typeof p !== "object") continue;
    const { id, type, label } = p as Record<string, unknown>;
    if (typeof id !== "string" || !ID_OK.test(id) || depart[id]) continue;
    if (!TYPES_PIONS.includes(type as TypePion)) continue;
    const place = lirePoint(departBrut[id], terrain);
    if (!place) continue;
    pions.push({ id, type: type as TypePion, label: String(label ?? "").slice(0, 3) });
    depart[id] = place;
  }

  const etapes: Etape[] = [];
  for (const e of brut.etapes.slice(0, LIMITES.etapes)) {
    if (!e || typeof e !== "object") continue;
    const actionsBrutes = Array.isArray((e as Etape).actions) ? (e as Etape).actions : [];
    const actions: Action[] = [];
    for (const a of actionsBrutes.slice(0, LIMITES.actionsParEtape)) {
      if (!a || typeof a !== "object") continue;
      const { id, type, pion, cible } = a as Record<string, unknown>;
      if (typeof id !== "string" || !ID_OK.test(id)) continue;
      if (!TYPES_ACTIONS.includes(type as TypeAction)) continue;
      if (typeof pion !== "string" || !depart[pion]) continue;
      const vers = lirePoint((a as Action).vers, terrain) ?? depart[pion];
      const action: Action = { id, type: type as TypeAction, pion, vers };
      if (type === "passe") {
        if (typeof cible !== "string" || !depart[cible]) continue;
        action.cible = cible;
      }
      actions.push(action);
    }
    etapes.push({ actions, note: String((e as Etape).note ?? "").slice(0, LIMITES.note) });
  }
  if (etapes.length === 0) etapes.push({ actions: [], note: "" });

  const ballon = typeof brut.ballon === "string" && depart[brut.ballon] ? brut.ballon : null;
  return recalerPasses(nettoyerActions({ pions, depart, ballon, etapes }));
}

/** Vérifie la fiche d'un play (titre, terrain…) avant d'enregistrer. */
export function validerPlay(p: SaisiePlay): { ok: boolean; erreurs: Partial<Record<keyof SaisiePlay, string>> } {
  const erreurs: Partial<Record<keyof SaisiePlay, string>> = {};
  const titre = p.titre.trim();
  if (!titre) erreurs.titre = "Donne un nom au play.";
  else if (titre.length > LIMITES.titre) erreurs.titre = `${LIMITES.titre} lettres maximum.`;
  if (p.terrain !== "demi" && p.terrain !== "complet") erreurs.terrain = "Choisis le terrain.";
  if (p.theme.length > LIMITES.theme) erreurs.theme = "Thème trop long.";
  if (p.notes.length > LIMITES.notes) erreurs.notes = "Notes trop longues.";
  return { ok: Object.keys(erreurs).length === 0, erreurs };
}

/** Recherche dans la liste des plays (sans tenir compte des accents ni des majuscules). */
export function filtrerPlays<T extends { titre: string; theme: string; equipe_id: string | null }>(
  liste: T[],
  filtre: { texte?: string; theme?: string; equipe?: string },
): T[] {
  const simple = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const texte = simple(filtre.texte?.trim() ?? "");
  return liste.filter(
    (p) =>
      (!texte || simple(`${p.titre} ${p.theme}`).includes(texte)) &&
      (!filtre.theme || p.theme === filtre.theme) &&
      (!filtre.equipe || p.equipe_id === filtre.equipe),
  );
}
