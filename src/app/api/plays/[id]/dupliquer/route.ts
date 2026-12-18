// POST /api/plays/:id/dupliquer : fait une copie du play.
import { route } from "@/serveur/outils";
import { dupliquerPlay } from "@/serveur/requetes-plays";

type Ctx = RouteContext<"/api/plays/[id]/dupliquer">;

export const POST = route(async (_r, ctx: Ctx) =>
  Response.json(await dupliquerPlay((await ctx.params).id), { status: 201 }),
);
