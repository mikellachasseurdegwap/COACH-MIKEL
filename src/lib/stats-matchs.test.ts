// Tests des calculs de stats (score, temps de jeu, +/-, stats avancées, saison).
import { describe, expect, it } from "vitest";
import type { Action, Match, TypeAction } from "./regles-matchs";
import {
  adresseParZone,
  bilanSaison,
  calculerMatch,
  evaluation,
  ligneVide,
  moyenne,
  pourcentage,
  scoreFinal,
  statsAvancees,
  sur40,
  tempsAbsolu,
} from "./stats-matchs";

const FORMAT = { nb_periodes: 4, duree_periode: 10 };
let n = 0;
/** Petite aide pour écrire une action en une ligne. */
function act(type: TypeAction, joueur: string | null, periode = 1, seconde = 0, x?: number, y?: number): Action {
  n++;
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    match_id: "m",
    joueur_id: joueur,
    periode,
    seconde,
    type,
    x: x ?? null,
    y: y ?? null,
  };
}

describe("tempsAbsolu", () => {
  it("compte les périodes normales puis les prolongations de 5 min", () => {
    expect(tempsAbsolu(1, 30, FORMAT)).toBe(30);
    expect(tempsAbsolu(3, 0, FORMAT)).toBe(1200);
    expect(tempsAbsolu(5, 0, FORMAT)).toBe(2400); // début de la prolongation
    expect(tempsAbsolu(6, 10, FORMAT)).toBe(2400 + 300 + 10);
  });
});

describe("calculerMatch", () => {
  it("calcule le score et le score par période", () => {
    const r = calculerMatch(
      [act("tir2_reussi", "a"), act("tir3_reussi", "b"), act("adv_2", null), act("lf_reussi", "a", 2), act("adv_3", null, 2)],
      FORMAT,
    );
    expect(r.nous).toBe(6);
    expect(r.eux).toBe(5);
    expect(r.parPeriode).toEqual([
      { nous: 5, eux: 2 },
      { nous: 1, eux: 3 },
    ]);
  });

  it("remplit la ligne de stats du joueur", () => {
    const r = calculerMatch(
      [
        act("tir2_reussi", "a"),
        act("tir2_rate", "a"),
        act("tir3_rate", "a"),
        act("lf_reussi", "a"),
        act("lf_rate", "a"),
        act("rebond_off", "a"),
        act("rebond_def", "a"),
        act("passe_d", "a"),
        act("interception", "a"),
        act("contre", "a"),
        act("balle_perdue", "a"),
        act("faute", "a"),
      ],
      FORMAT,
    );
    const a = r.joueurs.a;
    expect(a).toMatchObject({ pts: 3, t2r: 1, t2t: 2, t3r: 0, t3t: 1, lfr: 1, lft: 2, ro: 1, rd: 1, pd: 1, int: 1, ctr: 1, bp: 1, fautes: 1 });
    // 3 pts + 2 reb + 1 pd + 1 int + 1 ctr - 3 ratés - 1 bp - 1 faute = 3
    expect(evaluation(a)).toBe(3);
  });

  it("calcule le temps de jeu avec les changements", () => {
    const r = calculerMatch(
      [
        act("entree", "a", 1, 0),
        act("entree", "b", 1, 0),
        act("sortie", "a", 1, 300), // a joue 5 min
        act("entree", "c", 1, 300),
        act("sortie", "c", 2, 60), // c joue de 5:00 (Q1) à 1:00 (Q2) = 6 min
      ],
      FORMAT,
      1500, // on arrête de compter à 25:00
    );
    expect(r.joueurs.a.secondes).toBe(300);
    expect(r.joueurs.c.secondes).toBe(360);
    expect(r.joueurs.b.secondes).toBe(1500); // jamais sorti
    expect(r.surTerrain).toEqual(["b"]);
  });

  it("par défaut, compte le temps jusqu'à la fin de la dernière période jouée", () => {
    const r = calculerMatch([act("entree", "a", 1, 0), act("tir2_reussi", "a", 2, 30)], FORMAT);
    expect(r.joueurs.a.secondes).toBe(1200);
  });

  it("une double entrée ne compte pas deux fois", () => {
    const r = calculerMatch([act("entree", "a", 1, 0), act("entree", "a", 1, 100), act("sortie", "a", 1, 200)], FORMAT);
    expect(r.joueurs.a.secondes).toBe(200);
  });

  it("calcule le +/- des joueurs sur le terrain uniquement", () => {
    const r = calculerMatch(
      [
        act("entree", "a", 1, 0),
        act("entree", "b", 1, 0),
        act("tir2_reussi", "a", 1, 10), // a +2, b +2
        act("sortie", "b", 1, 20),
        act("entree", "c", 1, 20),
        act("adv_3", null, 1, 30), // a -3, c -3
        act("lf_reussi", "c", 1, 40), // a +1, c +1
      ],
      FORMAT,
    );
    expect(r.joueurs.a.plusMoins).toBe(0);
    expect(r.joueurs.b.plusMoins).toBe(2);
    expect(r.joueurs.c.plusMoins).toBe(-2);
    expect(r.equipe.plusMoins).toBe(0); // 3 - 3
  });

  it("rejoue les actions dans l'ordre du chrono, même saisies dans le désordre", () => {
    const r = calculerMatch([act("sortie", "a", 1, 120), act("entree", "a", 1, 0)], FORMAT);
    expect(r.joueurs.a.secondes).toBe(120);
  });
});

describe("pourcentages et stats avancées", () => {
  it("pourcentage arrondi, null si rien tenté", () => {
    expect(pourcentage(1, 3)).toBe(33);
    expect(pourcentage(0, 0)).toBeNull();
  });

  it("4 facteurs et ratings", () => {
    const l = { ...ligneVide(), pts: 50, t2r: 16, t2t: 30, t3r: 4, t3t: 10, lfr: 6, lft: 10, ro: 5, bp: 9 };
    const s = statsAvancees(l, 40);
    // possessions = 40 - 5 + 9 + 4.4 = 48.4
    expect(s.possessions).toBe(48.4);
    // eFG = (20 + 2) / 40 = 55 %
    expect(s.efg).toBe(55);
    expect(s.tov).toBe(18.6);
    expect(s.ftr).toBe(15);
    // TS = 50 / (2 × 44.4) = 56.3 %
    expect(s.ts).toBe(56.3);
    expect(s.ratingOff).toBe(103.3);
    expect(s.ratingDef).toBe(82.6);
    expect(s.ratingNet).toBe(20.7);
  });

  it("sans tirs : pas de division par zéro", () => {
    const s = statsAvancees(ligneVide(), 0);
    expect(s.efg).toBeNull();
    expect(s.ratingOff).toBeNull();
  });

  it("stats sur 40 minutes", () => {
    expect(sur40(10, 1200)).toBe(20); // 10 pts en 20 min -> 20 sur 40 min
    expect(sur40(3, 30)).toBeNull(); // moins d'une minute : pas de sens
  });
});

describe("score final", () => {
  it("prend le score des actions s'il y en a", () => {
    expect(scoreFinal({ score_nous: 10, score_eux: 12 }, { nous: 30, eux: 20, nbActions: 50 })).toEqual({ nous: 30, eux: 20 });
  });
  it("sinon le score saisi à la main", () => {
    expect(scoreFinal({ score_nous: 10, score_eux: 12 }, { nous: 0, eux: 0, nbActions: 0 })).toEqual({ nous: 10, eux: 12 });
    expect(scoreFinal({ score_nous: null, score_eux: null }, { nous: 0, eux: 0, nbActions: 0 })).toBeNull();
  });
});

describe("carte des tirs", () => {
  it("range les tirs par zone", () => {
    const z = adresseParZone([
      act("tir2_reussi", "a", 1, 0, 0.5, 0.15), // sous le panier
      act("tir2_rate", "a", 1, 0, 0.5, 0.4), // raquette (haut)
      act("tir2_rate", "a", 1, 0, 0.2, 0.3), // mi-distance
      act("tir3_reussi", "b", 1, 0, 0.5, 0.7),
      act("tir2_reussi", "a"), // sans position : ignoré
    ]);
    expect(z.raquette).toEqual({ reussis: 1, tentes: 2 });
    expect(z.mi_distance).toEqual({ reussis: 0, tentes: 1 });
    expect(z.trois_points).toEqual({ reussis: 1, tentes: 1 });
    expect(adresseParZone([act("tir3_reussi", "b", 1, 0, 0.5, 0.7)], "a").trois_points.tentes).toBe(0);
  });
});

describe("bilan de la saison", () => {
  const base: Omit<Match, "id" | "jour" | "adversaire"> = {
    equipe_id: "e",
    heure: null,
    lieu: "domicile",
    competition: "",
    nb_periodes: 4,
    duree_periode: 10,
    statut: "termine",
    score_nous: null,
    score_eux: null,
    notes: "",
    cree_le: "",
  };

  it("compte victoires, défaites, moyennes et évolution", () => {
    const bilan = bilanSaison([
      // Match 2 (plus récent) : saisi en direct, défaite 2-3
      { ...base, id: "m2", jour: "2026-12-12", adversaire: "Vénissieux", actions: [act("entree", "a"), act("tir2_reussi", "a"), act("adv_3", null)] },
      // Match 1 : score à la main, victoire 50-40
      { ...base, id: "m1", jour: "2026-12-05", adversaire: "Villeurbanne", score_nous: 50, score_eux: 40, actions: [] },
      // Match à venir : pas compté dans les victoires
      { ...base, id: "m3", jour: "2026-12-19", adversaire: "Bron", statut: "a_venir", actions: [] },
    ]);
    expect(bilan.victoires).toBe(1);
    expect(bilan.defaites).toBe(1);
    expect(bilan.matchsAvecScore).toBe(2);
    expect(bilan.ptsMarques).toBe(52);
    expect(bilan.evolution.map((e) => e.match_id)).toEqual(["m1", "m2"]); // dans l'ordre des dates
    expect(bilan.matchsAvecStats).toBe(1);
    expect(bilan.joueurs).toHaveLength(1);
    expect(bilan.joueurs[0]).toMatchObject({ joueur_id: "a", matchs: 1 });
    expect(bilan.joueurs[0].total.pts).toBe(2);
    expect(bilan.joueurs[0].total.plusMoins).toBe(-1);
  });

  it("moyenne par match", () => {
    expect(moyenne({ ...ligneVide(), pts: 25 }, 3).pts).toBe(8.3);
    expect(moyenne({ ...ligneVide(), pts: 25 }, 0).pts).toBe(0);
  });
});
