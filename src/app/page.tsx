"use client";
// Page d'accueil : présente l'appli, ou envoie le coach connecté vers ses équipes.
import { useSession } from "@/components/Session";
import { BoutonLien } from "@/components/ui";

export default function Accueil() {
  const { connecte } = useSession();

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-4xl leading-none font-bold">Le bureau du coach</h1>
        <p className="text-lg text-doux">
          Tes équipes U11 et U18, tes séances, tes plays et tes matchs au même endroit. Ça marche aussi au
          gymnase sans réseau.
        </p>
      </div>

      {connecte ? (
        <BoutonLien href="/equipes">Voir mes équipes</BoutonLien>
      ) : (
        <BoutonLien href="/connexion">Se connecter</BoutonLien>
      )}

      <section className="border-t border-bord pt-4 text-doux">
        <h2 className="mb-1 text-lg font-semibold text-texte">Tes données</h2>
        <p>
          Pas de pub et pas de revente. Tu peux tout exporter ou tout supprimer depuis Mon compte. L&apos;accord
          des parents est demandé pour les moins de 15 ans.
        </p>
      </section>
    </div>
  );
}
