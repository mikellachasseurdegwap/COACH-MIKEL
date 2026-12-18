// Tests de la session et des codes. Lancer avec : npm test
import { describe, expect, it } from "vitest";
import {
  DUREE_SESSION_MS,
  creerJeton,
  empreinteCode,
  jetonValide,
  lireCookie,
  memeEmail,
  nouveauCode,
} from "./session";

const SECRET = "secret-de-test";

describe("jeton de session", () => {
  it("accepte un jeton fabriqué avec le bon secret", () => {
    expect(jetonValide(creerJeton(SECRET), SECRET)).toBe(true);
  });
  it("refuse un jeton signé avec un autre secret", () => {
    expect(jetonValide(creerJeton("autre"), SECRET)).toBe(false);
  });
  it("refuse un jeton trafiqué (date changée)", () => {
    const [, signature] = creerJeton(SECRET).split(".");
    expect(jetonValide(`9999999999999.${signature}`, SECRET)).toBe(false);
  });
  it("refuse un jeton expiré", () => {
    const jeton = creerJeton(SECRET, 0);
    expect(jetonValide(jeton, SECRET, DUREE_SESSION_MS + 1)).toBe(false);
  });
  it("refuse un jeton vide ou mal formé", () => {
    expect(jetonValide(undefined, SECRET)).toBe(false);
    expect(jetonValide("n'importe quoi", SECRET)).toBe(false);
  });
});

describe("lireCookie", () => {
  it("trouve le bon cookie parmi plusieurs", () => {
    expect(lireCookie("a=1; cm_session=abc.def; b=2", "cm_session")).toBe("abc.def");
  });
  it("renvoie undefined si absent", () => {
    expect(lireCookie("a=1", "cm_session")).toBeUndefined();
    expect(lireCookie(null, "cm_session")).toBeUndefined();
  });
});

describe("codes", () => {
  it("fait toujours 6 chiffres", () => {
    for (let i = 0; i < 50; i++) expect(nouveauCode()).toMatch(/^\d{6}$/);
  });
  it("même code = même empreinte, code différent = empreinte différente", () => {
    expect(empreinteCode("123456", SECRET)).toBe(empreinteCode(" 123456 ", SECRET));
    expect(empreinteCode("123456", SECRET)).not.toBe(empreinteCode("123457", SECRET));
  });
});

describe("memeEmail", () => {
  it("ignore majuscules et espaces", () => {
    expect(memeEmail(" Coach@Exemple.fr ", "coach@exemple.fr")).toBe(true);
    expect(memeEmail("a@x.fr", "b@x.fr")).toBe(false);
  });
});
