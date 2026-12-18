// =====================================================================
// Session du coach : un cookie signé (impossible à fabriquer sans le secret).
// Contenu du cookie : "<date d'expiration>.<signature>".
// Fonctions pures, testées dans session.test.ts.
// =====================================================================
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (mdp: string, sel: Buffer, longueur: number) => Promise<Buffer>;

export const NOM_COOKIE = "cm_session";
export const DUREE_SESSION_MS = 365 * 24 * 3600 * 1000; // 1 an : on se connecte une fois par appareil
export const ESSAIS_MAX = 10; // 10 essais ratés en 15 minutes = blocage
export const LONGUEUR_MIN_MDP = 8;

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

/** Le mot de passe est-il assez long ? */
export function motDePasseAssezLong(mdp: string): boolean {
  return mdp.length >= LONGUEUR_MIN_MDP;
}

/** Empreinte du mot de passe (scrypt + sel au hasard) : "sel.empreinte" en hexadécimal. */
export async function empreinteMotDePasse(mdp: string): Promise<string> {
  const sel = randomBytes(16);
  const cle = await scryptAsync(mdp, sel, 64);
  return `${sel.toString("hex")}.${cle.toString("hex")}`;
}

/** Vérifie un mot de passe contre l'empreinte gardée en base. */
export async function motDePasseCorrect(mdp: string, empreinte: string): Promise<boolean> {
  const [selHex, cleHex] = empreinte.split(".");
  if (!selHex || !cleHex) return false;
  const attendue = Buffer.from(cleHex, "hex");
  const calculee = await scryptAsync(mdp, Buffer.from(selHex, "hex"), attendue.length);
  return timingSafeEqual(attendue, calculee);
}
