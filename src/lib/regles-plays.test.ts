// Tests du modèle des plays animés (étapes, animation, validation).
import { describe, expect, it } from "vitest";
import {
  ajouterAction,
  ajouterDefense,
  ajouterEtape,
  ajouterPion,
  actionSous,
  changerTerrain,
  contenuDeDepart,
  dureeAnimation,
  etatAuDebut,
  etatPendant,
  filtrerPlays,
  lireContenu,
  momentAnimation,
  pionSous,
  recalerPasses,
  retirerEtape,
  retirerPion,
  validerPlay,
  TEMPS,
  type ContenuPlay,
} from "./regles-plays";

/** Un « passe et va » : 1 passe à 2, puis 1 coupe vers le panier. */
function passeEtVa(): ContenuPlay {
  let c = contenuDeDepart("demi");
  c = ajouterAction(c, 0, { type: "passe", pion: "a1", cible: "a2", vers: { x: 0, y: 0 } });
  c = ajouterEtape(c, 0);
  c = ajouterAction(c, 1, { type: "coupe", pion: "a1", vers: { x: 7.5, y: 2.5 } });
  return recalerPasses(c);
}

describe("play de départ", () => {
  it("met 5 attaquants et donne le ballon au meneur", () => {
    const c = contenuDeDepart("demi");
    expect(c.pions).toHaveLength(5);
    expect(c.ballon).toBe("a1");
    expect(c.etapes).toHaveLength(1);
  });
  it("ajoute un défenseur par attaquant, plus près du panier", () => {
    const c = ajouterDefense(contenuDeDepart("demi"), "demi");
    const defenseurs = c.pions.filter((p) => p.type === "defense");
    expect(defenseurs).toHaveLength(5);
    // Le défenseur du meneur est entre lui et le panier (y plus petit = plus haut).
    const d1 = defenseurs.find((d) => d.label === "1")!;
    expect(c.depart[d1.id].y).toBeLessThan(c.depart.a1.y);
  });
});

describe("étapes", () => {
  it("la fin d'une étape est le départ de la suivante", () => {
    const c = passeEtVa();
    expect(etatAuDebut(c, 0).porteur).toBe("a1");
    const e1 = etatAuDebut(c, 1);
    expect(e1.porteur).toBe("a2");
    expect(e1.positions.a1).toEqual(c.depart.a1); // 1 n'a pas encore bougé
    const fin = etatAuDebut(c, 2);
    expect(fin.positions.a1).toEqual({ x: 7.5, y: 2.5 });
  });

  it("un pion ne fait qu'un déplacement par étape (le nouveau remplace l'ancien)", () => {
    let c = contenuDeDepart("demi");
    c = ajouterAction(c, 0, { type: "coupe", pion: "a2", vers: { x: 10, y: 3 } });
    c = ajouterAction(c, 0, { type: "dribble", pion: "a2", vers: { x: 9, y: 4 } });
    expect(c.etapes[0].actions).toHaveLength(1);
    expect(c.etapes[0].actions[0].type).toBe("dribble");
  });

  it("garde une passe et un déplacement du même joueur", () => {
    let c = contenuDeDepart("demi");
    c = ajouterAction(c, 0, { type: "passe", pion: "a1", cible: "a2", vers: { x: 0, y: 0 } });
    c = ajouterAction(c, 0, { type: "coupe", pion: "a1", vers: { x: 7.5, y: 3 } });
    expect(c.etapes[0].actions.map((a) => a.type).sort()).toEqual(["coupe", "passe"]);
  });

  it("retirer une étape en garde toujours au moins une", () => {
    const c = retirerEtape(contenuDeDepart("demi"), 0);
    expect(c.etapes).toHaveLength(1);
  });

  it("retirer un pion efface ses actions et le ballon", () => {
    const c = retirerPion(passeEtVa(), "a1");
    expect(c.ballon).toBeNull();
    expect(c.etapes.flatMap((e) => e.actions)).toHaveLength(0);
  });

  it("numérote les nouveaux pions sans doublon", () => {
    const c = ajouterPion(contenuDeDepart("demi"), "attaque", { x: 5, y: 5 });
    expect(c.pions.at(-1)!.label).toBe("6");
    const c2 = ajouterPion(c, "defense", { x: 6, y: 6 });
    expect(c2.pions.at(-1)!.label).toBe("1");
  });
});

describe("animation", () => {
  it("la passe arrive sur le receveur à la fin, même s'il coupe", () => {
    let c = contenuDeDepart("demi");
    c = ajouterAction(c, 0, { type: "coupe", pion: "a2", vers: { x: 10, y: 2 } });
    c = ajouterAction(c, 0, { type: "passe", pion: "a1", cible: "a2", vers: { x: 0, y: 0 } });
    c = recalerPasses(c);
    expect(etatPendant(c, 0, 0.25).porteur).toBe("a1");
    const milieu = etatPendant(c, 0, 0.75);
    expect(milieu.porteur).toBeNull();
    expect(milieu.ballonEnVol).not.toBeNull();
    const fin = etatPendant(c, 0, 1);
    expect(fin.porteur).toBe("a2");
    expect(fin.positions.a2).toEqual({ x: 10, y: 2 });
  });

  it("à mi-chemin, le joueur est entre le départ et l'arrivée", () => {
    const c = passeEtVa();
    const p = etatPendant(c, 1, 0.5).positions.a1;
    expect(p.y).toBeGreaterThan(2.5);
    expect(p.y).toBeLessThan(c.depart.a1.y);
  });

  it("découpe le temps en pauses et mouvements", () => {
    expect(momentAnimation(2, 0)).toEqual({ etape: 0, t: 0, fleches: true, fini: false });
    const m = momentAnimation(2, TEMPS.pause + TEMPS.mouvement / 2);
    expect(m.etape).toBe(0);
    expect(m.t).toBeCloseTo(0.5);
    expect(momentAnimation(2, TEMPS.pause + TEMPS.mouvement + 10).etape).toBe(1);
    expect(momentAnimation(2, dureeAnimation(2)).fini).toBe(true);
  });

  it("en lent, tout dure deux fois plus longtemps", () => {
    expect(dureeAnimation(3, 0.5)).toBe(dureeAnimation(3) * 2);
  });
});

describe("toucher l'écran", () => {
  it("trouve le pion le plus proche du doigt", () => {
    const c = contenuDeDepart("demi");
    expect(pionSous({ x: 7.7, y: 8.4 }, c.depart)).toBe("a1");
    expect(pionSous({ x: 7.5, y: 12 }, c.depart)).toBeNull();
  });
  it("trouve la flèche touchée", () => {
    const c = passeEtVa();
    const etat = etatAuDebut(c, 1);
    const coupe = c.etapes[1].actions[0];
    expect(actionSous({ x: 7.6, y: 5 }, c.etapes[1].actions, etat)).toBe(coupe.id);
  });
});

describe("changer de terrain", () => {
  it("complet -> demi ramène dans la moitié haute ceux qui étaient en bas", () => {
    let c = contenuDeDepart("complet");
    c = { ...c, depart: { ...c.depart, a1: { x: 7.5, y: 25 } } };
    expect(changerTerrain(c, "complet", "demi").depart.a1.y).toBeLessThan(14);
  });
  it("demi -> complet -> demi redonne les mêmes places", () => {
    const c = passeEtVa();
    const aller = changerTerrain(c, "demi", "complet");
    expect(aller.depart.a1).toEqual(c.depart.a1); // la moitié haute = le demi-terrain
    const retour = changerTerrain(aller, "complet", "demi");
    expect(retour.depart).toEqual(c.depart);
  });
});

describe("lireContenu (sécurité)", () => {
  it("accepte un play normal", () => {
    const c = passeEtVa();
    expect(lireContenu(JSON.parse(JSON.stringify(c)), "demi")).toEqual(c);
  });
  it("refuse ce qui n'est pas un play", () => {
    expect(lireContenu(null, "demi")).toBeNull();
    expect(lireContenu("bonjour", "demi")).toBeNull();
    expect(lireContenu({ pions: 3 }, "demi")).toBeNull();
  });
  it("ramène les pions dans le terrain et retire le bizarre", () => {
    const c = lireContenu(
      {
        pions: [
          { id: "a1", type: "attaque", label: "1" },
          { id: "<script>", type: "attaque", label: "2" },
          { id: "a3", type: "dragon", label: "3" },
        ],
        depart: { a1: { x: 999, y: -5 }, "<script>": { x: 1, y: 1 }, a3: { x: 1, y: 1 } },
        ballon: "zz",
        etapes: [{ actions: [{ id: "x1", type: "passe", pion: "a1", cible: "a9", vers: { x: 1, y: 1 } }], note: 42 }],
      },
      "demi",
    )!;
    expect(c.pions.map((p) => p.id)).toEqual(["a1"]);
    expect(c.depart.a1.x).toBeLessThanOrEqual(15);
    expect(c.depart.a1.y).toBeGreaterThanOrEqual(0);
    expect(c.ballon).toBeNull();
    expect(c.etapes[0].actions).toHaveLength(0);
    expect(c.etapes[0].note).toBe("42");
  });
  it("retire une passe faite par un joueur qui n'a pas le ballon", () => {
    const c = contenuDeDepart("demi");
    const brut = { ...c, etapes: [{ actions: [{ id: "x1", type: "passe", pion: "a3", cible: "a2", vers: { x: 1, y: 1 } }], note: "" }] };
    expect(lireContenu(brut, "demi")!.etapes[0].actions).toHaveLength(0);
  });
});

describe("fiche et recherche", () => {
  const base = { titre: "Flex", terrain: "demi" as const, equipe_id: null, theme: "", notes: "", contenu: contenuDeDepart("demi") };
  it("demande un titre", () => {
    expect(validerPlay(base).ok).toBe(true);
    expect(validerPlay({ ...base, titre: "  " }).erreurs.titre).toBeDefined();
  });
  it("cherche sans accents et filtre par équipe", () => {
    const liste = [
      { titre: "Écran haut", theme: "Attaque placée", equipe_id: "u18" },
      { titre: "Sortie de zone", theme: "Remise en jeu", equipe_id: "u11" },
    ];
    expect(filtrerPlays(liste, { texte: "ecran" }).map((p) => p.titre)).toEqual(["Écran haut"]);
    expect(filtrerPlays(liste, { equipe: "u11" }).map((p) => p.titre)).toEqual(["Sortie de zone"]);
  });
});
