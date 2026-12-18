"use client";
// Page d'accueil : présente l'appli, ou envoie le coach connecté vers ses équipes.
import { useSession, ConfigManquante } from "@/components/Session";
import { BoutonLien, Carte } from "@/components/ui";
import { supabaseConfigure } from "@/lib/supabase";

export default function Accueil() {
  const { session } = useSession();

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold leading-tight">
        Le bureau du coach,
        <br />
        <span className="text-orange">dans ta poche.</span>
      </h1>
      <p className="text-lg text-doux">
        Tes équipes, tes joueurs, tes séances et tes matchs au même endroit. Simple, en français, et
        tes données restent à toi.
      </p>

      {!supabaseConfigure ? (
        <ConfigManquante />
      ) : session ? (
        <BoutonLien href="/equipes">Voir mes équipes</BoutonLien>
      ) : (
        <BoutonLien href="/connexion">Se connecter</BoutonLien>
      )}

      <Carte>
        <ul className="space-y-2">
          <li>✅ Pas de pub, pas de revente de données.</li>
          <li>✅ Tu peux tout exporter et tout supprimer.</li>
          <li>✅ Accord des parents pour les moins de 15 ans.</li>
        </ul>
      </Carte>
    </div>
  );
}
