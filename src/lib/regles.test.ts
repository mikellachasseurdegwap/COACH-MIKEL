// Tests des règles métier. Lancer avec : npm test
import { describe, expect, it } from "vitest";
import {
  besoinAccordParents,
  messageErreur,
  saisonActuelle,
  trierJoueurs,
  validerEquipe,
  validerJoueur,
  type SaisieJoueur,
} from "./regles";

// Un joueur valide de base, qu'on modifie dans chaque test.
const joueurOk: SaisieJoueur = {
  prenom: "Lina",
  nom: "Martin",
  annee_naissance: 2000,
  numero: 7,
  poste: "meneur",
  categorie: "Seniors",
  accord_parents: false,
};

describe("besoinAccordParents", () => {
  it("demande l'accord pour un enfant de 10 ans", () => {
    expect(besoinAccordParents(2016, 2026)).toBe(true);
  });
  it("demande l'accord quand le joueur a peut-être 14 ans (né en 2011, en 2026)", () => {
    expect(besoinAccordParents(2011, 2026)).toBe(true);
  });
  it("ne demande plus l'accord à partir de 16 ans sûrs (né en 2010, en 2026)", () => {
    expect(besoinAccordParents(2010, 2026)).toBe(false);
  });
  it("ne demande rien pour un adulte", () => {
    expect(besoinAccordParents(1995, 2026)).toBe(false);
  });
});

describe("saisonActuelle", () => {
  it("en décembre 2026, c'est la saison 2026-2027", () => {
    expect(saisonActuelle(new Date(2026, 11, 18))).toBe("2026-2027");
  });
  it("en mars 2027, c'est encore 2026-2027", () => {
    expect(saisonActuelle(new Date(2027, 2, 1))).toBe("2026-2027");
  });
  it("en juillet 2027, on passe à 2027-2028", () => {
    expect(saisonActuelle(new Date(2027, 6, 1))).toBe("2027-2028");
  });
});

describe("validerEquipe", () => {
  it("accepte une équipe complète", () => {
    expect(validerEquipe({ nom: "U13 F", categorie: "U13", saison: "2026-2027" }).ok).toBe(true);
  });
  it("refuse un nom vide", () => {
    const r = validerEquipe({ nom: "   ", categorie: "U13", saison: "2026-2027" });
    expect(r.ok).toBe(false);
    expect(r.erreurs.nom).toBeDefined();
  });
  it("refuse une saison mal écrite", () => {
    expect(validerEquipe({ nom: "A", categorie: "U13", saison: "2026" }).erreurs.saison).toBeDefined();
    expect(validerEquipe({ nom: "A", categorie: "U13", saison: "2026-2028" }).erreurs.saison).toBeDefined();
  });
});

describe("validerJoueur", () => {
  it("accepte un adulte sans accord des parents", () => {
    expect(validerJoueur(joueurOk, 2026).ok).toBe(true);
  });
  it("refuse un moins de 15 ans sans accord des parents", () => {
    const r = validerJoueur({ ...joueurOk, annee_naissance: 2014 }, 2026);
    expect(r.ok).toBe(false);
    expect(r.erreurs.accord_parents).toBeDefined();
  });
  it("accepte un moins de 15 ans avec accord des parents", () => {
    expect(validerJoueur({ ...joueurOk, annee_naissance: 2014, accord_parents: true }, 2026).ok).toBe(true);
  });
  it("refuse un prénom vide et une année manquante", () => {
    const r = validerJoueur({ ...joueurOk, prenom: "", annee_naissance: null }, 2026);
    expect(r.erreurs.prenom).toBeDefined();
    expect(r.erreurs.annee_naissance).toBeDefined();
  });
  it("refuse un numéro hors 0-99", () => {
    expect(validerJoueur({ ...joueurOk, numero: 100 }, 2026).erreurs.numero).toBeDefined();
  });
  it("accepte un joueur sans numéro ni poste", () => {
    expect(validerJoueur({ ...joueurOk, numero: null, poste: null }, 2026).ok).toBe(true);
  });
});

describe("trierJoueurs", () => {
  it("trie par numéro puis prénom, les sans-numéro à la fin", () => {
    const liste = [
      { prenom: "Zoé", numero: null },
      { prenom: "Adam", numero: 12 },
      { prenom: "Bilal", numero: 4 },
      { prenom: "Ana", numero: null },
    ];
    expect(trierJoueurs(liste).map((j) => j.prenom)).toEqual(["Bilal", "Adam", "Ana", "Zoé"]);
  });
});

describe("messageErreur", () => {
  it("traduit l'erreur d'accord des parents", () => {
    expect(messageErreur({ message: "ACCORD_PARENTS_MANQUANT" })).toContain("accord des parents");
    expect(messageErreur({ code: "ACCORD_PARENTS_MANQUANT" })).toContain("accord des parents");
  });
  it("traduit un mot de passe faux", () => {
    expect(messageErreur({ code: "MOT_DE_PASSE_FAUX" })).toBe("Mot de passe faux. Réessaie.");
  });
  it("donne un message simple par défaut", () => {
    expect(messageErreur(new Error("boom"))).toBe("Oups, ça n'a pas marché. Réessaie.");
  });
});
