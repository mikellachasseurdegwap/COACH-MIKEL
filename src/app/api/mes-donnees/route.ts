// GET /api/mes-donnees : tout exporter (RGPD).  DELETE : tout effacer.
import { route } from "@/serveur/outils";
import { effacerTout, exporterTout } from "@/serveur/requetes";

export const GET = route(async () => Response.json(await exporterTout()));

export const DELETE = route(async () => {
  await effacerTout();
  return Response.json({ ok: true });
});
