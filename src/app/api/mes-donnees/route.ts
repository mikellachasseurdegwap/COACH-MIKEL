// GET /api/mes-donnees : tout exporter (RGPD).  DELETE : tout effacer.
import { route } from "@/serveur/outils";
import { effacerTout, exporterTout } from "@/serveur/requetes";
import { exporterMatchs } from "@/serveur/requetes-matchs";
import { effacerPlays, exporterPlays } from "@/serveur/requetes-plays";
import { effacerFiches, exporterFiches } from "@/serveur/requetes-fiches";

// Les matchs sont effacés avec les équipes (suppression en cascade).
export const GET = route(async () =>
  Response.json({ ...(await exporterTout()), ...(await exporterMatchs()), plays: await exporterPlays(), fiches: await exporterFiches() }),
);

export const DELETE = route(async () => {
  await effacerFiches();
  await effacerPlays();
  await effacerTout();
  return Response.json({ ok: true });
});
