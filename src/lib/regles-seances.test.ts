// Tests des règles des séances et de la bibliothèque.
import { describe, expect, it } from "vitest";
import {
  EXERCICE_VIDE,
  dureeTotale,
  filtrerExercices,
  horaires,
  statutSuivant,
  tauxPresence,
  validerExercice,
  validerSeance,
} from "./regles";

describe("horaires", () => {
  it("calcule l'heure de chaque bloc", () => {
    expect(horaires("18:00", [{ duree_min: 10 }, { duree_min: 20 }, { duree_min: 15 }])).toEqual([
      "18:00",
      "18:10",
      "18:30",
    ]);
  });
  it("passe l'heure pile", () => {
    expect(horaires("18:50", [{ duree_min: 15 }, { duree_min: 5 }])).toEqual(["18:50", "19:05"]);
  });
  it("sans heure de séance, pas d'horaires", () => {
    expect(horaires(null, [{ duree_min: 10 }])).toEqual([null]);
  });
});

describe("dureeTotale", () => {
  it("additionne les durées", () => {
    expect(dureeTotale([{ duree_min: 10 }, { duree_min: 25 }])).toBe(35);
    expect(dureeTotale([])).toBe(0);
  });
});

describe("présences", () => {
  it("fait tourner les statuts", () => {
    expect(statutSuivant("present")).toBe("absent");
    expect(statutSuivant("blesse")).toBe("present");
  });
  it("calcule le taux de présence", () => {
    expect(tauxPresence(["present", "present", "absent", "excuse"])).toBe(50);
    expect(tauxPresence([])).toBeNull();
  });
});

describe("validerExercice", () => {
  it("demande un titre", () => {
    expect(validerExercice(EXERCICE_VIDE).erreurs.titre).toBeDefined();
    expect(validerExercice({ ...EXERCICE_VIDE, titre: "Dribble miroir" }).ok).toBe(true);
  });
  it("refuse une durée de 0", () => {
    expect(validerExercice({ ...EXERCICE_VIDE, titre: "A", duree_min: 0 }).erreurs.duree_min).toBeDefined();
  });
});

describe("validerSeance", () => {
  const base = { equipe_id: "x", date: "2026-12-18", heure: "18:30", lieu: "", theme: "", objectif: "", materiel: "", securite: "", bilan: "" };
  it("accepte une séance normale", () => {
    expect(validerSeance(base).ok).toBe(true);
  });
  it("refuse sans date ou avec une heure bizarre", () => {
    expect(validerSeance({ ...base, date: "" }).erreurs.date).toBeDefined();
    expect(validerSeance({ ...base, heure: "25:00" }).erreurs.heure).toBeDefined();
  });
});

describe("filtrerExercices", () => {
  const liste = [
    { titre: "Dribble miroir", theme: "Dribble", categories: ["U11"], objectif: "tête haute", adaptations: "Fauteuil…", favori: true },
    { titre: "Pick and roll", theme: "Systèmes", categories: ["U18"], objectif: "écran", adaptations: "", favori: false },
    { titre: "Échauffement", theme: "Échauffement", categories: [], objectif: "", adaptations: "", favori: false },
  ];
  it("cherche sans tenir compte des accents", () => {
    expect(filtrerExercices(liste, { texte: "ecran" }).map((e) => e.titre)).toEqual(["Pick and roll"]);
  });
  it("une catégorie garde aussi les exercices pour tous", () => {
    expect(filtrerExercices(liste, { categorie: "U11" }).map((e) => e.titre)).toEqual(["Dribble miroir", "Échauffement"]);
  });
  it("filtre les exercices adaptés et les favoris", () => {
    expect(filtrerExercices(liste, { adaptes: true })).toHaveLength(1);
    expect(filtrerExercices(liste, { favoris: true })).toHaveLength(1);
  });
});
