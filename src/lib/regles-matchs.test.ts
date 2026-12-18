// Tests des règles du module Matchs (validation, terrain, format).
import { describe, expect, it } from "vitest";
import {
  estTroisPoints,
  formatChrono,
  formatParDefaut,
  lireSaisieMatchBrute,
  matchVide,
  nomPeriode,
  validerAction,
  validerMatch,
  zoneTir,
} from "./regles-matchs";

const ID = "11111111-2222-4333-8444-555555555555";
const JOUEUR = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

describe("validerMatch", () => {
  it("accepte un match complet", () => {
    const m = { ...matchVide("U11", "2026-12-20"), adversaire: "Bron", heure: "14:30" };
    expect(validerMatch(m).ok).toBe(true);
  });

  it("refuse un match sans adversaire ni date", () => {
    const v = validerMatch({ ...matchVide(), jour: "", adversaire: "  " });
    expect(v.ok).toBe(false);
    expect(v.erreurs.jour).toBeDefined();
    expect(v.erreurs.adversaire).toBeDefined();
  });

  it("refuse une heure ou un score impossible", () => {
    const v = validerMatch({ ...matchVide(), adversaire: "Bron", heure: "25:00", score_nous: -2 });
    expect(v.erreurs.heure).toBeDefined();
    expect(v.erreurs.score_nous).toBeDefined();
  });
});

describe("lireSaisieMatchBrute", () => {
  it("nettoie la saisie (espaces, heure avec secondes, scores vides)", () => {
    const s = lireSaisieMatchBrute({ jour: "2026-12-20", heure: "14:30:00", adversaire: " Bron ", score_nous: "" });
    expect(s.heure).toBe("14:30");
    expect(s.adversaire).toBe("Bron");
    expect(s.score_nous).toBeNull();
    expect(s.lieu).toBe("domicile");
  });
});

describe("format du match", () => {
  it("adapte la durée des périodes à la catégorie", () => {
    expect(formatParDefaut("U11")).toEqual({ nb_periodes: 4, duree_periode: 6 });
    expect(formatParDefaut("U18")).toEqual({ nb_periodes: 4, duree_periode: 10 });
    expect(formatParDefaut("Seniors")).toEqual({ nb_periodes: 4, duree_periode: 10 });
  });
  it("nomme les périodes et les prolongations", () => {
    expect(nomPeriode(2, 4)).toBe("Q2");
    expect(nomPeriode(5, 4)).toBe("P1");
  });
  it("affiche le chrono", () => {
    expect(formatChrono(65)).toBe("01:05");
    expect(formatChrono(-3)).toBe("00:00");
  });
});

describe("validerAction", () => {
  it("accepte un tir avec sa position", () => {
    const a = validerAction({ id: ID, joueur_id: JOUEUR, periode: 1, seconde: 30, type: "tir2_reussi", x: 0.5, y: 0.2 }, "m");
    expect(a).toMatchObject({ type: "tir2_reussi", x: 0.5, y: 0.2, match_id: "m" });
  });
  it("ignore la position pour une action qui n'est pas un tir", () => {
    const a = validerAction({ id: ID, joueur_id: JOUEUR, periode: 1, seconde: 0, type: "faute", x: 0.5, y: 0.2 }, "m");
    expect(a?.x).toBeNull();
  });
  it("refuse une action adverse avec un joueur, ou une action de joueur sans joueur", () => {
    expect(validerAction({ id: ID, joueur_id: JOUEUR, periode: 1, seconde: 0, type: "adv_2" }, "m")).toBeNull();
    expect(validerAction({ id: ID, joueur_id: null, periode: 1, seconde: 0, type: "tir2_reussi" }, "m")).toBeNull();
    expect(validerAction({ id: ID, joueur_id: null, periode: 1, seconde: 0, type: "adv_2" }, "m")).not.toBeNull();
  });
  it("refuse un type inconnu ou un identifiant cassé", () => {
    expect(validerAction({ id: ID, joueur_id: JOUEUR, periode: 1, seconde: 0, type: "dunk" }, "m")).toBeNull();
    expect(validerAction({ id: "x", joueur_id: JOUEUR, periode: 1, seconde: 0, type: "faute" }, "m")).toBeNull();
  });
});

describe("terrain", () => {
  it("sait si un tir est à 3 points", () => {
    expect(estTroisPoints(0.5, 0.15)).toBe(false); // sous le panier
    expect(estTroisPoints(0.5, 0.7)).toBe(true); // loin dans l'axe
    expect(estTroisPoints(0.03, 0.05)).toBe(true); // dans le coin
  });
  it("donne la zone du tir", () => {
    expect(zoneTir(0.5, 0.2, "tir2_reussi")).toBe("raquette");
    expect(zoneTir(0.15, 0.3, "tir2_rate")).toBe("mi_distance");
    expect(zoneTir(0.5, 0.2, "tir3_rate")).toBe("trois_points");
  });
});
