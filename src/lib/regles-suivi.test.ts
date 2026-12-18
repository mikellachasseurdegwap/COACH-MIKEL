import { describe, expect, it } from "vitest";
import { alertesBienEtre, derniersMois, moisDe, pointsCourbe, tendance } from "./regles-suivi";

describe("alertesBienEtre", () => {
  it("rien à signaler quand tout va bien", () => {
    expect(alertesBienEtre({ sommeil: 4, fatigue: 2, douleur: 1, humeur: 4 })).toEqual([]);
  });
  it("alerte sur la douleur", () => {
    expect(alertesBienEtre({ sommeil: 4, fatigue: 2, douleur: 4, humeur: 4 })).toEqual(["douleur forte"]);
    expect(alertesBienEtre({ sommeil: 4, fatigue: 2, douleur: 3, humeur: 4 })).toEqual(["douleur"]);
  });
  it("cumule les raisons", () => {
    expect(alertesBienEtre({ sommeil: 1, fatigue: 5, douleur: 1, humeur: 1 })).toEqual(["très mal dormi", "épuisé", "moral bas"]);
  });
});

describe("mois", () => {
  it("formate le mois", () => {
    expect(moisDe(new Date(2026, 11, 18))).toBe("2026-12");
  });
  it("liste les derniers mois en passant l'année", () => {
    expect(derniersMois(3, new Date(2027, 0, 10))).toEqual(["2026-11", "2026-12", "2027-01"]);
  });
});

describe("pointsCourbe", () => {
  it("place 1 en bas et 5 en haut, saute les mois vides", () => {
    const p = pointsCourbe(["2026-10", "2026-11", "2026-12"], { "2026-10": 1, "2026-12": 5 }, 120, 60, 10);
    expect(p).toHaveLength(2);
    expect(p[0]).toMatchObject({ x: 10, y: 50 });
    expect(p[1]).toMatchObject({ x: 110, y: 10 });
  });
});

describe("tendance", () => {
  it("compare les deux dernières notes", () => {
    expect(tendance([2, 3])).toBe("↗");
    expect(tendance([4, 3])).toBe("↘");
    expect(tendance([3, 3])).toBe("→");
    expect(tendance([3])).toBeNull();
  });
});
