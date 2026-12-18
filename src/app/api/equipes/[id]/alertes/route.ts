// GET /api/equipes/:id/alertes : joueurs dont le ressenti récent demande de l'attention.
import { route } from "@/serveur/outils";
import { alertesEquipe } from "@/serveur/requetes-suivi";

export const GET = route(async (_r, ctx: RouteContext<"/api/equipes/[id]/alertes">) => Response.json(await alertesEquipe((await ctx.params).id)));
