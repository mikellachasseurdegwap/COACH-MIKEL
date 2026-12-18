// GET /api/mes-donnees : tout exporter (RGPD).  DELETE : tout effacer.
import { route } from "@/serveur/outils";
import { effacerTout, exporterTout } from "@/serveur/requetes";
import { effacerPlays, exporterPlays } from "@/serveur/requetes-plays";

export const GET = route(async () => Response.json({ ...(await exporterTout()), plays: await exporterPlays() }));

export const DELETE = route(async () => {
  await effacerPlays();
  await effacerTout();
  return Response.json({ ok: true });
});
