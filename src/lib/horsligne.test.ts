import { describe, expect, it } from "vitest";
import { ajouterALaFile, peutAttendre, type Changement } from "./horsligne";

const c = (chemin: string, methode: Changement["methode"], corps?: unknown, id = Math.random().toString()): Changement => ({
  id,
  chemin,
  methode,
  corps,
  le: 0,
});

describe("peutAttendre", () => {
  it("accepte les modifications", () => {
    expect(peutAttendre("PUT", "/api/seances/1/presences")).toBe(true);
    expect(peutAttendre("DELETE", "/api/joueurs/1")).toBe(true);
  });
  it("refuse les créations dont la page a besoin de la réponse", () => {
    expect(peutAttendre("POST", "/api/equipes")).toBe(false);
  });
  it("accepte les événements de match", () => {
    expect(peutAttendre("POST", "/api/joueurs/abc/entretiens")).toBe(true);
    expect(peutAttendre("POST", "/api/matchs/abc/actions")).toBe(false);
  });
  it("ne met jamais en attente la connexion ni l'effacement des données", () => {
    expect(peutAttendre("POST", "/api/connexion")).toBe(false);
    expect(peutAttendre("DELETE", "/api/mes-donnees")).toBe(false);
  });
});

describe("ajouterALaFile", () => {
  it("garde seulement le dernier PUT pour le même joueur", () => {
    let f: Changement[] = [];
    f = ajouterALaFile(f, c("/api/seances/1/presences", "PUT", { joueur_id: "a", statut: "absent" }));
    f = ajouterALaFile(f, c("/api/seances/1/presences", "PUT", { joueur_id: "b", statut: "present" }));
    f = ajouterALaFile(f, c("/api/seances/1/presences", "PUT", { joueur_id: "a", statut: "present" }));
    expect(f).toHaveLength(2);
    expect(f.map((x) => (x.corps as { joueur_id: string }).joueur_id)).toEqual(["b", "a"]);
    expect((f[1].corps as { statut: string }).statut).toBe("present");
  });
  it("garde tous les POST et DELETE, dans l'ordre", () => {
    let f: Changement[] = [];
    f = ajouterALaFile(f, c("/api/matchs/m/evenements", "POST", { type: "tir" }));
    f = ajouterALaFile(f, c("/api/matchs/m/evenements", "POST", { type: "tir" }));
    f = ajouterALaFile(f, c("/api/joueurs/1", "DELETE"));
    expect(f).toHaveLength(3);
  });
});
