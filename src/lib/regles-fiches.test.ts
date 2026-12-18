import { describe, expect, it } from "vitest";
import {
  changerTableau,
  deplacer,
  deplacerVers,
  dupliquerCase,
  lireFiche,
  LIMITES,
  MODELES,
  modifierCase,
  nouvelleCase,
  retirerCase,
  taillePage,
} from "./regles-fiches";

const trois = () => [
  nouvelleCase("titre", { id: "a" }),
  nouvelleCase("texte", { id: "b" }),
  nouvelleCase("liste", { id: "c" }),
];
const ids = (l: { id: string }[]) => l.map((c) => c.id).join("");

describe("édition des cases", () => {
  it("monte et descend une case, sans sortir de la liste", () => {
    expect(ids(deplacer(trois(), "b", -1))).toBe("bac");
    expect(ids(deplacer(trois(), "c", 1))).toBe("abc");
    expect(ids(deplacer(trois(), "a", -1))).toBe("abc");
  });
  it("glisse une case à une position", () => {
    expect(ids(deplacerVers(trois(), "a", 2))).toBe("bca");
    expect(ids(deplacerVers(trois(), "c", 0))).toBe("cab");
  });
  it("duplique juste en dessous avec un nouvel id", () => {
    const l = dupliquerCase(trois(), "a");
    expect(l).toHaveLength(4);
    expect(l[1].type).toBe("titre");
    expect(l[1].id).not.toBe("a");
  });
  it("modifie sans changer l'id, et retire", () => {
    const l = modifierCase(trois(), "b", { titre: "But", id: "zzz" } as never);
    expect(l[1]).toMatchObject({ id: "b", titre: "But" });
    expect(ids(retirerCase(l, "b"))).toBe("ac");
  });
  it("tableau : ajoute et retire lignes et colonnes, garde au moins 1x1", () => {
    let t = [["a", "b"]];
    t = changerTableau(t, "ligne+");
    t = changerTableau(t, "colonne+");
    expect(t).toEqual([
      ["a", "b", ""],
      ["", "", ""],
    ]);
    t = changerTableau(
      changerTableau(changerTableau([["x"]], "ligne-"), "colonne-"),
      "ligne-",
    );
    expect(t).toEqual([["x"]]);
  });
});

describe("contrôle d'une fiche reçue", () => {
  it("accepte une fiche des modèles", () => {
    for (const m of MODELES)
      expect(lireFiche(m.fabriquer() as never)).not.toBeNull();
  });
  it("refuse sans titre ou avec un type inconnu", () => {
    expect(lireFiche({ titre: "", cases: [] })).toBeNull();
    expect(lireFiche({ titre: "x", cases: [{ type: "virus" }] })).toBeNull();
    expect(lireFiche({ titre: "x", cases: "non" })).toBeNull();
  });
  it("refuse une image qui n'est pas une image ou trop lourde", () => {
    expect(
      lireFiche({
        titre: "x",
        cases: [{ type: "image", image: "javascript:alert(1)" }],
      }),
    ).toBeNull();
    const lourde = "data:image/png;base64," + "A".repeat(LIMITES.image);
    expect(
      lireFiche({ titre: "x", cases: [{ type: "image", image: lourde }] }),
    ).toBeNull();
    expect(
      lireFiche({
        titre: "x",
        cases: [{ type: "image", image: "data:image/jpeg;base64,AAAA" }],
      }),
    ).not.toBeNull();
  });
  it("corrige les valeurs bizarres", () => {
    const f = lireFiche({
      titre: "x",
      format: "A9",
      cases: [
        {
          type: "lignes",
          largeur: 5,
          nb_lignes: 999,
          rubriques: ["objectif", "pirate"],
          lien_id: "pas-un-id",
        },
      ],
    })!;
    expect(f.format).toBe("A4");
    expect(f.cases[0]).toMatchObject({
      largeur: 6,
      nb_lignes: 40,
      rubriques: ["objectif"],
      lien_id: null,
    });
  });
});

it("taille de page en mm", () => {
  expect(taillePage("A4", "portrait")).toEqual({ largeur: 210, hauteur: 297 });
  expect(taillePage("A5", "paysage")).toEqual({ largeur: 210, hauteur: 148 });
});

it("prépare une fiche depuis une séance", async () => {
  const { ficheDepuisSeance } = await import("./regles-fiches");
  const f = ficheDepuisSeance({
    id: "6f225b17-9b07-4573-b157-340d300a7505",
    equipe_id: "f03fcdea-dbc0-4f7a-8490-abf1bef2bc1a",
    equipe_nom: "U11",
    date: "2026-12-20",
    heure: "18:00",
    lieu: "",
    theme: "Tir",
    objectif: "Tirer en course",
    materiel: "",
    securite: "",
    blocs: [
      {
        exercice_id: "f44f8dc0-b56e-4143-9d1b-73b9ddb47c04",
        titre: "Loup",
        partie: "echauffement",
        duree_min: 10,
        notes: "",
      },
      {
        exercice_id: null,
        titre: "Match",
        partie: "corps",
        duree_min: 20,
        notes: "3c3",
      },
    ],
  });
  expect(f.titre).toBe("Séance du 20/12/2026");
  expect(f.cases.map((c) => c.type)).toEqual([
    "titre",
    "champ",
    "champ",
    "champ",
    "texte",
    "separateur",
    "exercice",
    "separateur",
    "texte",
    "lignes",
  ]);
  expect(f.cases[3].texte).toBe("30 min");
  expect(lireFiche(f as never)).not.toBeNull();
});
