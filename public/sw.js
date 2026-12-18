// =====================================================================
// Service worker de Coach Mikel : l'appli s'ouvre même sans réseau.
// - Fichiers de l'appli (/_next/static, icônes) : gardés en cache.
// - Pages : réseau d'abord, sinon la dernière version gardée.
// - Lectures /api (GET) : réseau d'abord, sinon la dernière réponse gardée.
// Les écritures hors ligne sont gérées par l'appli (file d'attente, voir src/lib/horsligne.ts).
// =====================================================================
const VERSION = "coach-mikel-v3";
const PAGES_DE_BASE = ["/", "/equipes", "/seances", "/bibliotheque", "/fiches", "/plays", "/matchs", "/compte", "/connexion"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(VERSION)
      .then((c) => Promise.allSettled(PAGES_DE_BASE.map((p) => c.add(p))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((cles) => Promise.all(cles.filter((c) => c !== VERSION).map((c) => caches.delete(c))))
      .then(() => self.clients.claim()),
  );
});

async function reseauDabord(requete, cleCache) {
  const cache = await caches.open(VERSION);
  try {
    const reponse = await fetch(requete);
    if (reponse.ok) cache.put(cleCache ?? requete, reponse.clone());
    return reponse;
  } catch {
    const garde = await cache.match(cleCache ?? requete, { ignoreSearch: false });
    if (garde) return garde;
    throw new Error("hors ligne");
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || req.method !== "GET") return;

  // Fichiers de l'appli : le cache d'abord (ils ne changent jamais pour une même adresse).
  if (url.pathname.startsWith("/_next/static/") || /\.(png|svg|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (r) =>
          r ??
          fetch(req).then((rep) => {
            const copie = rep.clone();
            caches.open(VERSION).then((c) => c.put(req, copie));
            return rep;
          }),
      ),
    );
    return;
  }

  // Lectures de données.
  if (url.pathname.startsWith("/api/")) {
    e.respondWith(
      reseauDabord(req).catch(
        () => new Response(JSON.stringify({ erreur: "RESEAU" }), { status: 503, headers: { "Content-Type": "application/json" } }),
      ),
    );
    return;
  }

  // Morceaux de page que Next charge en arrière-plan (?_rsc=… ou en-tête RSC) :
  // réseau d'abord, sinon la dernière version gardée. Sans ça, la page reste
  // bloquée sur « Chargement… » hors ligne.
  const estRsc = url.searchParams.has("_rsc") || req.headers.get("RSC") === "1";
  if (estRsc) {
    e.respondWith(reseauDabord(req).catch(() => Response.error()));
    return;
  }

  // Pages : réseau d'abord ; hors ligne, la page gardée (ou la page d'une adresse proche).
  if (req.mode === "navigate") {
    e.respondWith(
      reseauDabord(req).catch(async () => {
        const cache = await caches.open(VERSION);
        // Ex. : /seances/xyz jamais ouverte -> on renvoie /seances
        const parent = "/" + url.pathname.split("/")[1];
        return (await cache.match(parent)) ?? (await cache.match("/")) ?? Response.error();
      }),
    );
  }
});
