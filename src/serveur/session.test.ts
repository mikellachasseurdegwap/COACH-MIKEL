// Tests de la session et des codes. Lancer avec : npm test
import { describe, expect, it } from "vitest";
import {
  DUREE_SESSION_MS,
  creerJeton,
  empreinteMotDePasse,
  jetonValide,
  lireCookie,
  motDePasseAssezLong,
  motDePasseCorrect,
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

describe("mot de passe", () => {
  it("reconnaît le bon mot de passe et refuse un faux", async () => {
    const empreinte = await empreinteMotDePasse("parquet-orange-2026");
    expect(await motDePasseCorrect("parquet-orange-2026", empreinte)).toBe(true);
    expect(await motDePasseCorrect("parquet-orange-2027", empreinte)).toBe(false);
  });
  it("ne garde jamais le mot de passe en clair", async () => {
    expect(await empreinteMotDePasse("parquet-orange-2026")).not.toContain("parquet");
  });
  it("deux empreintes du même mot de passe sont différentes (sel au hasard)", async () => {
    expect(await empreinteMotDePasse("abcdefgh")).not.toBe(await empreinteMotDePasse("abcdefgh"));
  });
  it("refuse une empreinte cassée", async () => {
    expect(await motDePasseCorrect("x", "nimportequoi")).toBe(false);
  });
  it("demande au moins 8 caractères", () => {
    expect(motDePasseAssezLong("1234567")).toBe(false);
    expect(motDePasseAssezLong("12345678")).toBe(true);
  });
});
