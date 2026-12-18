// GET /api/exercices : la bibliothèque.  POST : nouvel exercice.
import { lireJson, route } from "@/serveur/outils";
import { creerExercice, lireSaisieExercice, listerExercices } from "@/serveur/requetes-seances";

export const GET = route(async () => Response.json(await listerExercices()));
export const POST = route(async (r) => Response.json(await creerExercice(lireSaisieExercice(await lireJson(r))), { status: 201 }));
