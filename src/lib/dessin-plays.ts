// =====================================================================
// Dessin d'un play sur un <canvas> : terrain, pions, ballon, flèches.
// La même fonction sert à l'écran, à l'animation et aux exports
// (image, PDF, GIF, vidéo) : ce qu'on exporte = ce qu'on voit.
// =====================================================================
import {
  FIBA,
  RAYON_PION,
  dimensions,
  distance,
  etatAuDebut,
  etatPendant,
  segmentAction,
  type Action,
  type ContenuPlay,
  type Etat,
  type Pion,
  type Point,
  type Terrain,
} from "./regles-plays";

/** Couleurs du dessin (thème parquet). Fixes pour que les exports soient lisibles partout. */
export const COULEURS = {
  bois: "#e9c49a",
  boisFonce: "#dcae7c",
  ligne: "#ffffff",
  raquette: "#c9773a",
  attaque: "#f26b1d",
  defense: "#14213d",
  plot: "#ffb703",
  texteAttaque: "#14213d",
  texteDefense: "#ffffff",
  fleche: "#14213d",
  passe: "#14213d",
  ecran: "#b42318",
  selection: "#2563eb",
  ballon: "#e85d04",
} as const;

export type OptionsDessin = {
  terrain: Terrain;
  contenu: ContenuPlay;
  /** Étape affichée (0 = première). */
  etape: number;
  /** Avancée dans l'étape : 0 = début (on montre les flèches), 1 = fin. */
  t?: number;
  /** Montrer les flèches de l'étape (par défaut : seulement quand t = 0). */
  fleches?: boolean;
  /** Pion ou action en surbrillance (pendant l'édition). */
  selection?: string | null;
  /** Flèche en cours de tracé avec le doigt. */
  brouillon?: { type: Action["type"]; de: Point; vers: Point } | null;
  /** Titre écrit en haut à gauche (pour les exports). */
  titre?: string;
};

/** Taille en pixels du canvas pour une largeur donnée (le terrain garde ses proportions). */
export function tailleCanvas(terrain: Terrain, largeurPx: number): { largeur: number; hauteur: number } {
  const d = dimensions(terrain);
  return { largeur: Math.round(largeurPx), hauteur: Math.round((largeurPx * d.hauteur) / d.largeur) };
}

/** Convertit un point en pixels (dans le canvas) en mètres sur le terrain. */
export function pixelsVersMetres(terrain: Terrain, largeurPx: number, px: Point): Point {
  const echelle = largeurPx / dimensions(terrain).largeur;
  return { x: px.x / echelle, y: px.y / echelle };
}

/**
 * Dessine tout le play à un moment donné.
 * ctx doit être déjà mis à l'échelle si besoin (écran Retina) : on dessine sur largeurPx.
 */
export function dessinerPlay(ctx: CanvasRenderingContext2D, largeurPx: number, o: OptionsDessin) {
  const d = dimensions(o.terrain);
  const k = largeurPx / d.largeur; // pixels par mètre
  const t = o.t ?? 0;
  const montrerFleches = o.fleches ?? t === 0;

  ctx.save();
  ctx.clearRect(0, 0, largeurPx, d.hauteur * k);
  ctx.scale(k, k); // à partir d'ici, on dessine en mètres
  dessinerTerrain(ctx, o.terrain);

  const debut = etatAuDebut(o.contenu, o.etape);
  const etat = t > 0 ? etatPendant(o.contenu, o.etape, t) : debut;
  const etape = o.contenu.etapes[o.etape];

  if (montrerFleches && etape) {
    for (const a of etape.actions) dessinerAction(ctx, a, debut, a.id === o.selection);
  }
  if (o.brouillon) {
    dessinerFleche(ctx, o.brouillon.type, o.brouillon.de, o.brouillon.vers, COULEURS.selection);
  }

  // Les plots d'abord, puis les défenseurs, puis les attaquants (au-dessus).
  const ordre: Record<Pion["type"], number> = { plot: 0, defense: 1, attaque: 2 };
  const pions = [...o.contenu.pions].sort((a, b) => ordre[a.type] - ordre[b.type]);
  for (const p of pions) {
    const pos = etat.positions[p.id];
    if (pos) dessinerPion(ctx, p, pos, p.id === o.selection);
  }
  dessinerBallon(ctx, etat);

  ctx.restore();

  if (o.titre) {
    ctx.save();
    ctx.font = `bold ${Math.max(12, Math.round(k * 0.6))}px system-ui, sans-serif`;
    ctx.fillStyle = "rgba(20,33,61,0.85)";
    ctx.textBaseline = "bottom";
    ctx.fillText(o.titre, k * 0.4, d.hauteur * k - k * 0.3);
    ctx.restore();
  }
}

// ------------------------------------------------------------- Terrain

function dessinerTerrain(ctx: CanvasRenderingContext2D, terrain: Terrain) {
  const d = dimensions(terrain);
  // Parquet : lames claires et foncées.
  ctx.fillStyle = COULEURS.bois;
  ctx.fillRect(0, 0, d.largeur, d.hauteur);
  ctx.fillStyle = COULEURS.boisFonce;
  for (let i = 0; i < d.largeur; i += 1.4) ctx.fillRect(i, 0, 0.03, d.hauteur);

  ctx.strokeStyle = COULEURS.ligne;
  ctx.lineWidth = 0.08;
  ctx.strokeRect(0.04, 0.04, d.largeur - 0.08, d.hauteur - 0.08);

  if (terrain === "demi") {
    // Repère du demi-terrain : x = largeur (0..15), y = profondeur depuis la ligne de fond.
    dessinerMoitie(ctx, (x, y) => ({ x, y }));
    // Ligne médiane en bas et demi-cercle central.
    ctx.beginPath();
    ctx.arc(7.5, 14, FIBA.rayonCentre, Math.PI, 2 * Math.PI);
    ctx.stroke();
  } else {
    // Moitié haute = repère du demi-terrain. Moitié basse : retournée.
    dessinerMoitie(ctx, (x, y) => ({ x, y }));
    dessinerMoitie(ctx, (x, y) => ({ x: 15 - x, y: 28 - y }));
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(15, 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.5, 14, FIBA.rayonCentre, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

/**
 * Dessine une moitié de terrain (raquette, ligne à 3 points, panier),
 * décrite dans le repère du demi-terrain puis placée avec « placer ».
 */
function dessinerMoitie(ctx: CanvasRenderingContext2D, placer: (x: number, y: number) => Point) {
  const trait = (pts: [number, number][], fermer = false) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const p = placer(x, y);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    if (fermer) ctx.closePath();
  };
  /** Arc de cercle dessiné point par point (marche quelle que soit l'orientation). */
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
    const pts: [number, number][] = [];
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return pts;
  };

  const g = 7.5 - FIBA.largeurRaquette / 2;
  const dr = 7.5 + FIBA.largeurRaquette / 2;
  const L = FIBA.longueurRaquette;

  // Raquette (remplie un peu plus foncée).
  trait([[g, 0], [dr, 0], [dr, L], [g, L]], true);
  ctx.fillStyle = COULEURS.raquette;
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();

  // Cercle des lancers francs.
  trait(arc(7.5, L, FIBA.rayonLancerFranc, 0, 2 * Math.PI));
  ctx.stroke();

  // Ligne à 3 points : deux droites dans les coins + l'arc.
  const c = FIBA.centrePanier;
  const r3 = FIBA.rayonTrois;
  const xc = FIBA.coinTrois;
  const yJonction = c + Math.sqrt(r3 * r3 - (7.5 - xc) ** 2);
  const angle = Math.acos((7.5 - xc) / r3);
  trait([[xc, 0], [xc, yJonction]]);
  ctx.stroke();
  trait([[15 - xc, 0], [15 - xc, yJonction]]);
  ctx.stroke();
  trait(arc(7.5, c, r3, angle, Math.PI - angle));
  ctx.stroke();

  // Zone de non-charge.
  trait(arc(7.5, c, FIBA.rayonNonCharge, 0, Math.PI));
  ctx.stroke();

  // Planche et cercle.
  ctx.save();
  ctx.lineWidth = 0.12;
  trait([[7.5 - FIBA.largeurPlanche / 2, FIBA.planche], [7.5 + FIBA.largeurPlanche / 2, FIBA.planche]]);
  ctx.stroke();
  ctx.strokeStyle = COULEURS.attaque;
  ctx.lineWidth = 0.07;
  trait(arc(7.5, c, FIBA.rayonCercle, 0, 2 * Math.PI));
  ctx.stroke();
  ctx.restore();
}

// -------------------------------------------------------- Pions, ballon

function dessinerPion(ctx: CanvasRenderingContext2D, p: Pion, pos: Point, choisi: boolean) {
  const r = RAYON_PION;
  ctx.save();
  if (p.type === "plot") {
    // Plot : petit triangle jaune.
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y - r * 0.8);
    ctx.lineTo(pos.x + r * 0.7, pos.y + r * 0.6);
    ctx.lineTo(pos.x - r * 0.7, pos.y + r * 0.6);
    ctx.closePath();
    ctx.fillStyle = COULEURS.plot;
    ctx.fill();
    ctx.lineWidth = 0.06;
    ctx.strokeStyle = COULEURS.fleche;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r, 0, 2 * Math.PI);
    ctx.fillStyle = p.type === "attaque" ? COULEURS.attaque : COULEURS.defense;
    ctx.fill();
    ctx.lineWidth = 0.07;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    // Texte : le numéro (attaque) ou « X » + numéro (défense).
    const texte = p.type === "defense" ? `X${p.label}` : p.label;
    ctx.fillStyle = p.type === "attaque" ? COULEURS.texteAttaque : COULEURS.texteDefense;
    ctx.font = `bold ${texte.length > 2 ? 0.42 : 0.6}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(texte, pos.x, pos.y + 0.03);
  }
  if (choisi) {
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, r + 0.22, 0, 2 * Math.PI);
    ctx.lineWidth = 0.1;
    ctx.strokeStyle = COULEURS.selection;
    ctx.stroke();
  }
  ctx.restore();
}

function dessinerBallon(ctx: CanvasRenderingContext2D, etat: Etat) {
  let pos: Point | null = etat.ballonEnVol;
  if (!pos && etat.porteur && etat.positions[etat.porteur]) {
    const p = etat.positions[etat.porteur];
    // Le ballon est tenu à côté du joueur (en bas à droite).
    pos = { x: p.x + RAYON_PION * 0.85, y: p.y + RAYON_PION * 0.85 };
  }
  if (!pos) return;
  const r = 0.3;
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, 2 * Math.PI);
  ctx.fillStyle = COULEURS.ballon;
  ctx.fill();
  ctx.lineWidth = 0.04;
  ctx.strokeStyle = "#14213d";
  ctx.stroke();
  // Les coutures.
  ctx.beginPath();
  ctx.moveTo(pos.x - r, pos.y);
  ctx.lineTo(pos.x + r, pos.y);
  ctx.moveTo(pos.x, pos.y - r);
  ctx.lineTo(pos.x, pos.y + r);
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------- Flèches

function dessinerAction(ctx: CanvasRenderingContext2D, a: Action, debut: Etat, choisie: boolean) {
  const s = segmentAction(a, debut);
  if (!s) return;
  const couleur = choisie ? COULEURS.selection : a.type === "ecran" ? COULEURS.ecran : COULEURS.fleche;
  dessinerFleche(ctx, a.type, s[0], s[1], couleur);
}

/**
 * Dessine une flèche selon le code habituel des coachs :
 * coupe = trait plein + flèche ; dribble = zigzag + flèche ;
 * passe = pointillés + flèche ; écran = trait plein terminé par une barre « T ».
 */
export function dessinerFleche(
  ctx: CanvasRenderingContext2D,
  type: Action["type"],
  de: Point,
  vers: Point,
  couleur: string,
) {
  const longueur = distance(de, vers);
  if (longueur < 0.2) return;
  const ux = (vers.x - de.x) / longueur;
  const uy = (vers.y - de.y) / longueur;
  // On part du bord du pion, pas de son centre.
  const marge = Math.min(RAYON_PION + 0.05, longueur / 3);
  const a = { x: de.x + ux * marge, y: de.y + uy * marge };
  const fin = type === "passe" ? { x: vers.x - ux * marge, y: vers.y - uy * marge } : vers;

  ctx.save();
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  ctx.lineWidth = 0.1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  if (type === "dribble") {
    // Zigzag : petites vagues perpendiculaires, ligne droite sur la fin pour la pointe.
    const l = distance(a, fin);
    const pas = 0.35;
    const n = Math.max(2, Math.floor((l - 0.5) / pas));
    ctx.moveTo(a.x, a.y);
    for (let i = 1; i <= n; i++) {
      const d = i * pas;
      const cote = i % 2 === 0 ? 0.22 : -0.22;
      ctx.lineTo(a.x + ux * d - uy * cote, a.y + uy * d + ux * cote);
    }
    ctx.lineTo(fin.x, fin.y);
  } else {
    if (type === "passe") ctx.setLineDash([0.3, 0.22]);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(fin.x, fin.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  if (type === "ecran") {
    // Barre perpendiculaire au bout.
    ctx.lineWidth = 0.14;
    ctx.beginPath();
    ctx.moveTo(fin.x - uy * 0.45, fin.y + ux * 0.45);
    ctx.lineTo(fin.x + uy * 0.45, fin.y - ux * 0.45);
    ctx.stroke();
  } else {
    // Pointe de flèche.
    const t = 0.45;
    const l = 0.25;
    ctx.beginPath();
    ctx.moveTo(fin.x, fin.y);
    ctx.lineTo(fin.x - ux * t - uy * l, fin.y - uy * t + ux * l);
    ctx.lineTo(fin.x - ux * t + uy * l, fin.y - uy * t - ux * l);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------- Canvas hors écran

/** Crée un canvas (hors écran) et y dessine le play : pour les exports. */
export function canvasDuPlay(largeurPx: number, o: OptionsDessin): HTMLCanvasElement {
  const { largeur, hauteur } = tailleCanvas(o.terrain, largeurPx);
  const canvas = document.createElement("canvas");
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext("2d")!;
  dessinerPlay(ctx, largeur, o);
  return canvas;
}
