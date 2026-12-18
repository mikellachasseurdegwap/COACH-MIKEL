// =====================================================================
// Session du coach : un cookie signé (impossible à fabriquer sans le secret).
// Contenu du cookie : "<date d'expiration>.<signature>".
// Fonctions pures, testées dans session.test.ts.
// =====================================================================
import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const NOM_COOKIE = "cm_session";
export const DUREE_SESSION_MS = 365 * 24 * 3600 * 1000; // 1 an : on se connecte une fois par appareil
export const DUREE_CODE_MS = 10 * 60 * 1000; // un code vaut 10 minutes
export const ESSAIS_MAX = 5; // 5 essais par code, puis il faut en redemander un

function signer(texte: string, secret: string): string {
  return createHmac("sha256", secret).update(texte).digest("base64url");
}

/** Fabrique la valeur du cookie de session. */
export function creerJeton(secret: string, maintenant = Date.now()): string {
  const expire = String(maintenant + DUREE_SESSION_MS);
  return `${expire}.${signer(`coach:${expire}`, secret)}`;
}

/** Vérifie le cookie : bonne signature et pas expiré. */
export function jetonValide(jeton: string | undefined, secret: string, maintenant = Date.now()): boolean {
  if (!jeton) return false;
  const [expire, signature] = jeton.split(".");
  if (!expire || !signature || !/^\d+$/.test(expire)) return false;
  const attendue = Buffer.from(signer(`coach:${expire}`, secret));
  const recue = Buffer.from(signature);
  if (attendue.length !== recue.length || !timingSafeEqual(attendue, recue)) return false;
  return Number(expire) > maintenant;
}

/** Lit un cookie dans l'en-tête "cookie" d'une requête. */
export function lireCookie(entete: string | null, nom: string): string | undefined {
  if (!entete) return undefined;
  for (const morceau of entete.split(";")) {
    const [cle, ...reste] = morceau.trim().split("=");
    if (cle === nom) return decodeURIComponent(reste.join("="));
  }
  return undefined;
}

/** Code à 6 chiffres, tiré au hasard de façon sûre. */
export function nouveauCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** On ne garde jamais le code en clair en base : seulement son empreinte. */
export function empreinteCode(code: string, secret: string): string {
  return createHash("sha256").update(`${secret}:${code.trim()}`).digest("hex");
}

/** Compare deux adresses mail sans tenir compte des majuscules ni des espaces. */
export function memeEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
