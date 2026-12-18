"use client";
// =====================================================================
// Bandeau "hors ligne" + envoi automatique des changements en attente.
// Enregistre aussi le service worker (appli utilisable sans réseau).
// =====================================================================
import { useEffect, useState } from "react";
import { lireFile, synchroniser } from "@/lib/horsligne";

export function EtatReseau() {
  const [enLigne, setEnLigne] = useState(true);
  const [enAttente, setEnAttente] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    // Service worker : seulement en production (en développement il gênerait les rechargements).
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }

    async function envoyer() {
      const { envoyes, restants } = await synchroniser();
      setEnAttente(restants);
      if (envoyes > 0) {
        setMessage(`✅ ${envoyes} changement${envoyes > 1 ? "s" : ""} envoyé${envoyes > 1 ? "s" : ""}`);
        setTimeout(() => setMessage(""), 3000);
      }
    }
    const majReseau = () => {
      setEnLigne(navigator.onLine);
      if (navigator.onLine) envoyer();
    };
    const majFile = (e: Event) => setEnAttente((e as CustomEvent<number>).detail);

    // eslint-disable-next-line react-hooks/set-state-in-effect -- état initial lu dans le navigateur
    setEnLigne(navigator.onLine);
    setEnAttente(lireFile().length);
    if (navigator.onLine) envoyer();

    window.addEventListener("online", majReseau);
    window.addEventListener("offline", majReseau);
    window.addEventListener("coach-mikel-file", majFile);
    // Filet de sécurité : on réessaie toutes les 30 s s'il reste des changements.
    const minuteur = setInterval(() => {
      if (navigator.onLine && lireFile().length > 0) envoyer();
    }, 30_000);
    return () => {
      window.removeEventListener("online", majReseau);
      window.removeEventListener("offline", majReseau);
      window.removeEventListener("coach-mikel-file", majFile);
      clearInterval(minuteur);
    };
  }, []);

  if (enLigne && enAttente === 0 && !message) return null;

  return (
    <div role="status" className="sticky top-0 z-20 bg-nuit px-4 py-2 text-center text-sm font-semibold text-white print:hidden">
      {!enLigne && "📴 Hors ligne : tu peux continuer, tout sera envoyé au retour du réseau. "}
      {enAttente > 0 && `⏳ ${enAttente} changement${enAttente > 1 ? "s" : ""} en attente.`}
      {message}
    </div>
  );
}
