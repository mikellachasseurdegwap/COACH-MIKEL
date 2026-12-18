// GET /api/fiches(?seance=ID) : la liste.  POST /api/fiches : créer une fiche.
import { lireJson, route } from "@/serveur/outils";
import { creerFiche, lireSaisieFiche, listerFiches } from "@/serveur/requetes-fiches";

export const GET = route(async (requete) =>
  Response.json(await listerFiches(new URL(requete.url).searchParams.get("seance"))),
);

export const POST = route(async (requete) => {
  const f = lireSaisieFiche(await lireJson(requete));
  return Response.json(await creerFiche(f), { status: 201 });
});
