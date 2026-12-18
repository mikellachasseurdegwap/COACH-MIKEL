// Tests des petits outils d'export (le reste demande un vrai navigateur).
import { describe, expect, it } from "vitest";
import { nomFichier } from "./export-plays";

describe("nomFichier", () => {
  it("enlève les accents et les caractères bizarres", () => {
    expect(nomFichier("Écran / Haut : U18 !", "pdf")).toBe("ecran-haut-u18.pdf");
  });
  it("donne un nom même avec un titre vide", () => {
    expect(nomFichier("  ", "gif")).toBe("play.gif");
  });
});
