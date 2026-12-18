// GET /api/session : suis-je connecté ?  DELETE /api/session : déconnexion.
import { config, route } from "@/serveur/outils";
import { NOM_COOKIE } from "@/serveur/session";

export const GET = route(async () => Response.json({ connecte: true, email: config.emailCoach() }));

export const DELETE = route(
  async () =>
    Response.json(
      { ok: true },
      { headers: { "Set-Cookie": `${NOM_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` } },
    ),
  { publique: true },
);
