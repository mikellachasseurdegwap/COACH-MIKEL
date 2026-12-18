// =====================================================================
// Fiches libres : le coach monte sa fiche lui-même, case par case.
// Une fiche = un format de page (A4, A5…) + une liste de cases posées
// sur une grille de 6 colonnes (pleine largeur, moitié, tiers, deux tiers).
// Fonctions pures, testées dans regles-fiches.test.ts.
// =====================================================================

export type TypeCase =
  | "titre" // grand titre
  | "champ" // étiquette + valeur sur une ligne (ex. « Public : U11 »)
  | "texte" // paragraphe libre, avec un titre optionnel
  | "liste" // liste à puces ou à cocher
  | "tableau" // tableau libre (lignes x colonnes)
  | "exercice" // un exercice de la bibliothèque
  | "play" // un schéma de jeu (plays)
  | "terrain" // terrain vide pour dessiner au stylo après impression
  | "image" // photo ou image importée
  | "lignes" // lignes vides pour écrire à la main
  | "separateur"; // trait horizontal

/** Largeur sur la grille de 6 colonnes. */
export type Largeur = 2 | 3 | 4 | 6;

export type Case = {
  id: string;
  type: TypeCase;
  largeur: Largeur;
  /** Titre de la case (affiché en gras en haut). */
  titre: string;
  /** Texte libre (texte, champ = la valeur, liste = une ligne par point). */
  texte: string;
  /** Tableau : cellules ligne par ligne (la 1re ligne = en-têtes). */
  cellules: string[][];
  /** Exercice ou play lié. */
  lien_id: string | null;
  /** Exercice : rubriques à montrer. */
  rubriques: RubriqueExercice[];
  /** Image : data URL (déjà réduite côté téléphone). */
  image: string;
  /** Terrain : demi ou complet. Lignes : nombre de lignes. */
  terrain: "demi" | "complet";
  nb_lignes: number;
  /** Encadré ou non, fond coloré ou non. */
  cadre: boolean;
  fond: boolean;
  /** Liste : cases à cocher au lieu de puces. */
  a_cocher: boolean;
};

export type FormatPage = "A4" | "A5" | "A3";
export type Orientation = "portrait" | "paysage";

export type SaisieFiche = {
  titre: string;
  format: FormatPage;
  orientation: Orientation;
  equipe_id: string | null;
  seance_id: string | null;
  cases: Case[];
};

export const RUBRIQUES_EXERCICE = [
  ["objectif", "Objectif"],
  ["materiel", "Matériel"],
  ["organisation", "Organisation"],
  ["consignes", "Consignes"],
  ["criteres_reussite", "Critères de réussite"],
  ["plus_facile", "Plus facile"],
  ["plus_dur", "Plus dur"],
  ["securite", "Sécurité"],
  ["adaptations", "Adaptations"],
] as const;
export type RubriqueExercice = (typeof RUBRIQUES_EXERCICE)[number][0];
const NOMS_RUBRIQUES = RUBRIQUES_EXERCICE.map(([k]) => k) as string[];

export const TYPES_CASE: {
  type: TypeCase;
  nom: string;
  icone: string;
  aide: string;
}[] = [
  { type: "titre", nom: "Titre", icone: "🔠", aide: "Un grand titre" },
  {
    type: "champ",
    nom: "Info courte",
    icone: "🏷️",
    aide: "Ex. : Public, Date, Durée",
  },
  { type: "texte", nom: "Texte", icone: "📝", aide: "Un paragraphe libre" },
  {
    type: "liste",
    nom: "Liste",
    icone: "☑️",
    aide: "Points ou cases à cocher",
  },
  {
    type: "tableau",
    nom: "Tableau",
    icone: "▦",
    aide: "Lignes et colonnes libres",
  },
  {
    type: "exercice",
    nom: "Exercice",
    icone: "📚",
    aide: "Pris dans ta bibliothèque",
  },
  { type: "play", nom: "Schéma de jeu", icone: "✏️", aide: "Un de tes plays" },
  {
    type: "terrain",
    nom: "Terrain vide",
    icone: "🏀",
    aide: "Pour dessiner au stylo",
  },
  { type: "image", nom: "Image", icone: "🖼️", aide: "Photo ou capture" },
  {
    type: "lignes",
    nom: "Lignes à écrire",
    icone: "✍️",
    aide: "Pour noter à la main",
  },
  {
    type: "separateur",
    nom: "Trait",
    icone: "➖",
    aide: "Sépare deux parties",
  },
];

export const FORMATS: FormatPage[] = ["A4", "A5", "A3"];
export const LARGEURS: { valeur: Largeur; nom: string }[] = [
  { valeur: 6, nom: "Toute la largeur" },
  { valeur: 4, nom: "2/3" },
  { valeur: 3, nom: "Moitié" },
  { valeur: 2, nom: "1/3" },
];

export const LIMITES = {
  cases: 80,
  texte: 4000,
  titre: 120,
  lignesTableau: 30,
  colonnesTableau: 8,
  /** Une image (data URL) : ~600 Ko max. */
  image: 800_000,
  /** Toute la fiche en JSON : 4 Mo max. */
  total: 4_000_000,
};

// ------------------------------------------------------------ Création

let compteur = 0;
export function nouvelIdCase(): string {
  compteur += 1;
  return `c${Date.now().toString(36)}${compteur.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Une case neuve, avec des valeurs de départ utiles selon le type. */
export function nouvelleCase(
  type: TypeCase,
  reglages: Partial<Case> = {},
): Case {
  const base: Case = {
    id: nouvelIdCase(),
    type,
    largeur: 6,
    titre: "",
    texte: "",
    cellules: [],
    lien_id: null,
    rubriques: [],
    image: "",
    terrain: "demi",
    nb_lignes: 5,
    cadre: true,
    fond: false,
    a_cocher: false,
  };
  if (type === "titre") Object.assign(base, { texte: "Titre", cadre: false });
  if (type === "champ")
    Object.assign(base, {
      titre: "Public",
      texte: "",
      largeur: 3,
      cadre: false,
    });
  if (type === "texte") Object.assign(base, { titre: "Objectif" });
  if (type === "liste") Object.assign(base, { titre: "Consignes" });
  if (type === "tableau")
    Object.assign(base, {
      cellules: [
        ["Temps", "Situation", "Consignes"],
        ["", "", ""],
        ["", "", ""],
      ],
    });
  if (type === "exercice")
    base.rubriques = [
      "objectif",
      "organisation",
      "consignes",
      "criteres_reussite",
    ];
  if (type === "terrain" || type === "play" || type === "image")
    base.largeur = 3;
  if (type === "separateur") base.cadre = false;
  return { ...base, ...reglages, id: reglages.id ?? base.id };
}

// ------------------------------------------------------------ Édition

/** Monte (-1) ou descend (+1) une case dans la liste. */
export function deplacer(cases: Case[], id: string, sens: -1 | 1): Case[] {
  const i = cases.findIndex((c) => c.id === id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= cases.length) return cases;
  const copie = [...cases];
  [copie[i], copie[j]] = [copie[j], copie[i]];
  return copie;
}

/** Déplace une case à une position précise (glisser-déposer). */
export function deplacerVers(
  cases: Case[],
  id: string,
  position: number,
): Case[] {
  const i = cases.findIndex((c) => c.id === id);
  if (i < 0) return cases;
  const copie = [...cases];
  const [c] = copie.splice(i, 1);
  copie.splice(Math.max(0, Math.min(position, copie.length)), 0, c);
  return copie;
}

/** Copie une case juste en dessous d'elle. */
export function dupliquerCase(cases: Case[], id: string): Case[] {
  const i = cases.findIndex((c) => c.id === id);
  if (i < 0) return cases;
  const copie = { ...structuredClone(cases[i]), id: nouvelIdCase() };
  return [...cases.slice(0, i + 1), copie, ...cases.slice(i + 1)];
}

export function modifierCase(
  cases: Case[],
  id: string,
  changement: Partial<Case>,
): Case[] {
  return cases.map((c) =>
    c.id === id ? { ...c, ...changement, id: c.id } : c,
  );
}

export function retirerCase(cases: Case[], id: string): Case[] {
  return cases.filter((c) => c.id !== id);
}

/** Tableau : ajoute ou retire une ligne / une colonne. */
export function changerTableau(
  cellules: string[][],
  action: "ligne+" | "ligne-" | "colonne+" | "colonne-",
): string[][] {
  const nbCol = Math.max(1, ...cellules.map((l) => l.length));
  const t = cellules.length
    ? cellules.map((l) => [...l, ...Array(nbCol - l.length).fill("")])
    : [[""]];
  if (action === "ligne+" && t.length < LIMITES.lignesTableau)
    return [...t, Array(nbCol).fill("")];
  if (action === "ligne-" && t.length > 1) return t.slice(0, -1);
  if (action === "colonne+" && nbCol < LIMITES.colonnesTableau)
    return t.map((l) => [...l, ""]);
  if (action === "colonne-" && nbCol > 1) return t.map((l) => l.slice(0, -1));
  return t;
}

// ------------------------------------------------------------ Contrôle (serveur)

const txt = (v: unknown, max: number) => String(v ?? "").slice(0, max);
const TYPES = TYPES_CASE.map((t) => t.type) as string[];

/**
 * Nettoie une fiche reçue (on ne fait pas confiance à ce qui arrive).
 * Renvoie null si elle n'est pas valable.
 */
export function lireFiche(brut: Record<string, unknown>): SaisieFiche | null {
  const titre = txt(brut.titre, LIMITES.titre).trim();
  if (!titre) return null;
  const format = FORMATS.includes(brut.format as FormatPage)
    ? (brut.format as FormatPage)
    : "A4";
  const orientation: Orientation =
    brut.orientation === "paysage" ? "paysage" : "portrait";
  if (!Array.isArray(brut.cases) || brut.cases.length > LIMITES.cases)
    return null;

  const cases: Case[] = [];
  for (const b of brut.cases as Record<string, unknown>[]) {
    if (!b || typeof b !== "object" || !TYPES.includes(String(b.type)))
      return null;
    const image = txt(b.image, LIMITES.image + 1);
    if (
      image &&
      (image.length > LIMITES.image ||
        !/^data:image\/(png|jpeg|webp);base64,/.test(image))
    )
      return null;
    const largeur = [2, 3, 4, 6].includes(Number(b.largeur))
      ? (Number(b.largeur) as Largeur)
      : 6;
    const cellules = Array.isArray(b.cellules)
      ? (b.cellules as unknown[])
          .slice(0, LIMITES.lignesTableau)
          .map((l) =>
            Array.isArray(l)
              ? l.slice(0, LIMITES.colonnesTableau).map((x) => txt(x, 500))
              : [],
          )
      : [];
    cases.push({
      id: txt(b.id, 40) || nouvelIdCase(),
      type: b.type as TypeCase,
      largeur,
      titre: txt(b.titre, LIMITES.titre),
      texte: txt(b.texte, LIMITES.texte),
      cellules,
      lien_id:
        typeof b.lien_id === "string" && /^[0-9a-f-]{36}$/i.test(b.lien_id)
          ? b.lien_id
          : null,
      rubriques: Array.isArray(b.rubriques)
        ? (b.rubriques.filter((r) =>
            NOMS_RUBRIQUES.includes(String(r)),
          ) as RubriqueExercice[])
        : [],
      image,
      terrain: b.terrain === "complet" ? "complet" : "demi",
      nb_lignes: Math.max(
        1,
        Math.min(40, Math.round(Number(b.nb_lignes) || 5)),
      ),
      cadre: b.cadre !== false,
      fond: b.fond === true,
      a_cocher: b.a_cocher === true,
    });
  }
  const uuid = (v: unknown) =>
    typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null;
  const fiche: SaisieFiche = {
    titre,
    format,
    orientation,
    equipe_id: uuid(brut.equipe_id),
    seance_id: uuid(brut.seance_id),
    cases,
  };
  if (JSON.stringify(fiche).length > LIMITES.total) return null;
  return fiche;
}

// ------------------------------------------------------------ Modèles de départ

export type Modele = {
  id: string;
  nom: string;
  description: string;
  fabriquer: () => SaisieFiche;
};

const fiche = (
  titre: string,
  cases: Case[],
  format: FormatPage = "A4",
): SaisieFiche => ({
  titre,
  format,
  orientation: "portrait",
  equipe_id: null,
  seance_id: null,
  cases,
});

export const MODELES: Modele[] = [
  {
    id: "vide",
    nom: "Page blanche",
    description: "Tu pars de rien et tu ajoutes tes cases.",
    fabriquer: () =>
      fiche("Nouvelle fiche", [nouvelleCase("titre", { texte: "Ma fiche" })]),
  },
  {
    id: "seance",
    nom: "Fiche de séance",
    description: "En-tête, objectifs, tableau du déroulé, bilan.",
    fabriquer: () =>
      fiche("Fiche de séance", [
        nouvelleCase("titre", { texte: "Séance n°" }),
        nouvelleCase("champ", { titre: "Public", largeur: 2 }),
        nouvelleCase("champ", { titre: "Date", largeur: 2 }),
        nouvelleCase("champ", { titre: "Durée", largeur: 2 }),
        nouvelleCase("texte", { titre: "Objectif de la séance", largeur: 6 }),
        nouvelleCase("tableau", {
          titre: "Déroulé",
          cellules: [
            ["Temps", "Situation", "But / consignes", "Critères de réussite"],
            ["Échauffement", "", "", ""],
            ["Corps", "", "", ""],
            ["Corps", "", "", ""],
            ["Retour au calme", "", "", ""],
          ],
        }),
        nouvelleCase("terrain", { titre: "Schéma", largeur: 3 }),
        nouvelleCase("lignes", { titre: "Bilan", largeur: 3, nb_lignes: 8 }),
      ]),
  },
  {
    id: "exercice",
    nom: "Fiche d'exercice",
    description:
      "Schéma à gauche, but et consignes à droite, variables en bas.",
    fabriquer: () =>
      fiche("Fiche d'exercice", [
        nouvelleCase("titre", { texte: "Nom de l'exercice" }),
        nouvelleCase("terrain", { titre: "Schéma", largeur: 3 }),
        nouvelleCase("texte", { titre: "But", largeur: 3 }),
        nouvelleCase("liste", { titre: "Organisation", largeur: 3 }),
        nouvelleCase("liste", { titre: "Consignes", largeur: 3 }),
        nouvelleCase("texte", { titre: "Plus facile", largeur: 3, fond: true }),
        nouvelleCase("texte", { titre: "Plus dur", largeur: 3, fond: true }),
        nouvelleCase("liste", {
          titre: "Critères de réussite",
          a_cocher: true,
        }),
      ]),
  },
  {
    id: "match",
    nom: "Fiche d'avant-match",
    description: "Adversaire, 5 de départ, consignes attaque et défense.",
    fabriquer: () =>
      fiche("Avant-match", [
        nouvelleCase("titre", { texte: "Match contre …" }),
        nouvelleCase("champ", { titre: "Date", largeur: 2 }),
        nouvelleCase("champ", { titre: "Lieu", largeur: 2 }),
        nouvelleCase("champ", { titre: "RDV", largeur: 2 }),
        nouvelleCase("liste", { titre: "5 de départ", largeur: 2 }),
        nouvelleCase("liste", { titre: "En attaque", largeur: 2 }),
        nouvelleCase("liste", { titre: "En défense", largeur: 2 }),
        nouvelleCase("terrain", { titre: "Système", largeur: 3 }),
        nouvelleCase("texte", {
          titre: "Points forts de l'adversaire",
          largeur: 3,
        }),
      ]),
  },
];

/** Taille de la page en mm (pour l'aperçu et l'impression). */
export function taillePage(
  format: FormatPage,
  orientation: Orientation,
): { largeur: number; hauteur: number } {
  const t = { A5: [148, 210], A4: [210, 297], A3: [297, 420] }[format];
  return orientation === "portrait"
    ? { largeur: t[0], hauteur: t[1] }
    : { largeur: t[1], hauteur: t[0] };
}

// ------------------------------------------------------------ Depuis une séance

type SeancePourFiche = {
  id: string;
  equipe_id: string;
  equipe_nom: string;
  date: string;
  heure: string | null;
  lieu: string;
  theme: string;
  objectif: string;
  materiel: string;
  securite: string;
  blocs: {
    exercice_id: string | null;
    titre: string;
    partie: string;
    duree_min: number;
    notes: string;
  }[];
};

const NOMS_PARTIES: Record<string, string> = {
  echauffement: "Échauffement",
  corps: "Corps de séance",
  retour_calme: "Retour au calme",
};

/**
 * Prépare une fiche déjà remplie avec la séance : en-tête, objectif, puis une case
 * par exercice (liée à la bibliothèque si possible). Le coach la modifie ensuite librement.
 */
export function ficheDepuisSeance(s: SeancePourFiche): SaisieFiche {
  const total = s.blocs.reduce((t, b) => t + (b.duree_min || 0), 0);
  const cases: Case[] = [
    nouvelleCase("titre", {
      texte: `Séance ${s.theme ? "– " + s.theme : ""}`.trim(),
    }),
    nouvelleCase("champ", { titre: "Équipe", texte: s.equipe_nom, largeur: 2 }),
    nouvelleCase("champ", {
      titre: "Date",
      texte: [s.date.split("-").reverse().join("/"), s.heure ?? ""]
        .join(" ")
        .trim(),
      largeur: 2,
    }),
    nouvelleCase("champ", {
      titre: "Durée",
      texte: `${total} min`,
      largeur: 2,
    }),
  ];
  if (s.objectif)
    cases.push(nouvelleCase("texte", { titre: "Objectif", texte: s.objectif }));
  if (s.materiel)
    cases.push(
      nouvelleCase("texte", {
        titre: "Matériel",
        texte: s.materiel,
        largeur: 3,
      }),
    );
  if (s.securite)
    cases.push(
      nouvelleCase("texte", {
        titre: "Sécurité",
        texte: s.securite,
        largeur: s.materiel ? 3 : 6,
      }),
    );
  let partie = "";
  for (const b of s.blocs) {
    if (b.partie !== partie) {
      partie = b.partie;
      cases.push(
        nouvelleCase("separateur", { titre: NOMS_PARTIES[partie] ?? partie }),
      );
    }
    const titre = `${b.titre} (${b.duree_min} min)`;
    cases.push(
      b.exercice_id
        ? nouvelleCase("exercice", {
            titre,
            lien_id: b.exercice_id,
            texte: b.notes,
          })
        : nouvelleCase("texte", { titre, texte: b.notes }),
    );
  }
  cases.push(nouvelleCase("lignes", { titre: "Bilan", nb_lignes: 6 }));
  return {
    titre: `Séance du ${s.date.split("-").reverse().join("/")}`,
    format: "A4",
    orientation: "portrait",
    equipe_id: s.equipe_id,
    seance_id: s.id,
    cases,
  };
}
