"use client";
// Liste des équipes du coach + création d'une nouvelle équipe.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { FormEquipe } from "@/components/FormEquipe";
import { Bouton, Carte, Chargement, MessageErreur, TitrePage } from "@/components/ui";
import { creerEquipe, listerEquipes, type Equipe } from "@/lib/donnees";
import { messageErreur } from "@/lib/regles";

function ListeEquipes() {
  const router = useRouter();
  const [equipes, setEquipes] = useState<Equipe[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [formOuvert, setFormOuvert] = useState(false);

  const charger = useCallback(async () => {
    try {
      const liste = await listerEquipes();
      setEquipes(liste);
      if (liste.length === 0) setFormOuvert(true); // première visite : on propose direct de créer
    } catch (e) {
      setErreur(messageErreur(e));
      setEquipes([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement des données au montage
    charger();
  }, [charger]);

  if (equipes === null) return <Chargement />;

  return (
    <div className="space-y-4">
      <TitrePage>Mes équipes</TitrePage>
      <MessageErreur>{erreur}</MessageErreur>

      {equipes.length === 0 && !erreur && (
        <p className="text-doux">Tu n&apos;as pas encore d&apos;équipe. Crée la première ci-dessous.</p>
      )}

      <ul className="space-y-3">
        {equipes.map((e) => (
          <li key={e.id}>
            <Link href={`/equipes/${e.id}`} className="block">
              <Carte className="flex items-center justify-between hover:border-orange">
                <div>
                  <p className="text-lg font-bold">{e.nom}</p>
                  <p className="text-doux">
                    {e.categorie} · {e.saison}
                  </p>
                </div>
                <span className="rounded-full bg-orange/15 px-3 py-1 font-bold text-texte">
                  {e.nb_joueurs} {e.nb_joueurs === 1 ? "joueur" : "joueurs"}
                </span>
              </Carte>
            </Link>
          </li>
        ))}
      </ul>

      {formOuvert ? (
        <Carte>
          <h2 className="mb-3 text-lg font-bold">Nouvelle équipe</h2>
          <FormEquipe
            texteBouton="Créer l'équipe"
            onValider={async (saisie) => {
              const equipe = await creerEquipe(saisie);
              router.push(`/equipes/${equipe.id}`);
            }}
          />
        </Carte>
      ) : (
        <Bouton onClick={() => setFormOuvert(true)}>+ Nouvelle équipe</Bouton>
      )}
    </div>
  );
}

export default function PageEquipes() {
  return (
    <Protege>
      <ListeEquipes />
    </Protege>
  );
}
