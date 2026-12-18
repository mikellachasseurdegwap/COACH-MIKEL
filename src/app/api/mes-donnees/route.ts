// GET /api/mes-donnees : tout exporter (RGPD).  DELETE : tout effacer.
import { route } from "@/serveur/outils";
import { effacerTout, exporterTout } from "@/serveur/requetes";
import { exporterMatchs } from "@/serveur/requetes-matchs";

// Les matchs sont effacés avec les équipes (suppression en cascade).
export const GET = route(async () => Response.json({ ...(await exporterTout()), ...(await exporterMatchs()) }));

export const DELETE = route(async () => {
  await effacerTout();
  return Response.json({ ok: true });
});
