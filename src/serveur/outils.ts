// =====================================================================
// Outils côté serveur : base de données, vérification de la session,
// envoi du mail, réponses d'erreur.
// =====================================================================
import pg from "pg";
import { NOM_COOKIE, jetonValide, lireCookie } from "./session";

// ---------------------------------------------------------- Configuration

/** Lit une variable d'environnement obligatoire. */
function variable(nom: string): string {
  const v = process.env[nom];
  if (!v) throw new ErreurApi(500, "CONFIG_MANQUANTE", `Variable ${nom} manquante.`);
  return v;
}

export const config = {
  secret: () => {
    const s = variable("SESSION_SECRET");
    // Sécurité : un secret trop court ou non remplacé rendrait la connexion devinable.
    if (s.length < 32 || s.includes("${{") || s.startsWith("remplace-moi")) {
      throw new ErreurApi(500, "CONFIG_MANQUANTE", "SESSION_SECRET trop faible.");
    }
    return s;
  },
  emailCoach: () => variable("COACH_EMAIL"),
};

// ------------------------------------------------------------ Base de données

// Les dates simples (type "date") restent du texte "2026-12-18" (pas de décalage d'heure).
pg.types.setTypeParser(1082, (valeur: string) => valeur);

// Un seul "pool" de connexions pour toute l'appli (gardé entre les rechargements en dev).
const global_ = globalThis as unknown as { poolCoachMikel?: pg.Pool };

export function db(): pg.Pool {
  if (!global_.poolCoachMikel) {
    global_.poolCoachMikel = new pg.Pool({ connectionString: variable("DATABASE_URL"), max: 5 });
  }
  return global_.poolCoachMikel;
}

// --------------------------------------------------------------- Erreurs

/** Erreur avec un code HTTP et un code lisible par l'appli. */
export class ErreurApi extends Error {
  constructor(
    public statut: number,
    public code: string,
    message?: string,
  ) {
    super(message ?? code);
  }
}

/**
 * Enveloppe chaque route : vérifie la session (sauf si publique)
 * et transforme les erreurs en réponses JSON propres.
 */
export function route<C>(
  traitement: (requete: Request, contexte: C) => Promise<Response>,
  options: { publique?: boolean } = {},
) {
  return async (requete: Request, contexte: C): Promise<Response> => {
    try {
      if (!options.publique) {
        const jeton = lireCookie(requete.headers.get("cookie"), NOM_COOKIE);
        if (!jetonValide(jeton, config.secret())) {
          return Response.json({ erreur: "NON_CONNECTE" }, { status: 401 });
        }
      }
      return await traitement(requete, contexte);
    } catch (e) {
      if (e instanceof ErreurApi) {
        if (e.statut >= 500) console.error(e.message);
        return Response.json({ erreur: e.code }, { status: e.statut });
      }
      // Erreur venant de la base : on garde le message de la règle "accord parents".
      const message = e instanceof Error ? e.message : String(e);
      if (message.includes("ACCORD_PARENTS_MANQUANT")) {
        return Response.json({ erreur: "ACCORD_PARENTS_MANQUANT" }, { status: 400 });
      }
      if (/invalid input syntax for type uuid/.test(message)) {
        return Response.json({ erreur: "INTROUVABLE" }, { status: 404 });
      }
      console.error(e);
      return Response.json({ erreur: "ERREUR_SERVEUR" }, { status: 500 });
    }
  };
}

/** Lit le corps JSON d'une requête (objet vide si absent ou cassé). */
export async function lireJson(requete: Request): Promise<Record<string, unknown>> {
  try {
    const corps = await requete.json();
    return corps && typeof corps === "object" ? corps : {};
  } catch {
    return {};
  }
}

// ------------------------------------------------------------------ Mail

/**
 * Envoie le code de connexion au coach.
 * Avec RESEND_API_KEY : vrai mail (service Resend).
 * Sans : le code s'affiche dans les journaux du serveur (pratique en local).
 */
export async function envoyerCode(email: string, code: string): Promise<void> {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) {
    console.log(`[Coach Mikel] Code de connexion pour ${email} : ${code}`);
    return;
  }
  const reponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_EXPEDITEUR ?? "Coach Mikel <onboarding@resend.dev>",
      to: [email],
      subject: `Ton code Coach Mikel : ${code}`,
      text: `Ton code de connexion : ${code}\n\nIl marche pendant 10 minutes.\nSi tu n'as rien demandé, ignore ce mail.`,
      html: `<p>Ton code de connexion Coach Mikel :</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p><p>Il marche pendant 10 minutes. Si tu n'as rien demandé, ignore ce mail.</p>`,
    }),
  });
  if (!reponse.ok) {
    throw new ErreurApi(502, "MAIL_NON_ENVOYE", `Resend a refusé : ${reponse.status} ${await reponse.text()}`);
  }
}
