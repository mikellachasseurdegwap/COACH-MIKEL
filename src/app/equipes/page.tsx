"use client";
// Liste des équipes du coach + création d'une nouvelle équipe.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { FormEquipe } from "@/components/FormEquipe";
import { Bouton, Carte, Chargement, MessageErreur, TitrePage, LISTE, LIGNE } from "@/components/ui";
import { creerEquipe, listerEquipes, type Equipe } from "@/lib/donnees";
import { messageErreur } from "@/lib/regles";
import { ChevronRight, Plus } from "lucide-react";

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

      <ul className={equipes.length ? LISTE : ""}>
        {equipes.map((e) => (
          <li key={e.id}>
            <Link href={`/equipes/${e.id}`} className={LIGNE}>
              <span className="w-14 font-display text-3xl leading-none font-bold">{e.nom}</span>
              <span className="flex-1 text-doux">
                {e.categorie} · saison {e.saison}
              </span>
              <span className="chiffres text-right">
                <span className="block font-display text-2xl leading-none font-bold">{e.nb_joueurs}</span>
                <span className="text-xs text-doux">{e.nb_joueurs === 1 ? "joueur" : "joueurs"}</span>
              </span>
              <ChevronRight aria-hidden size={20} className="text-doux" />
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
        <Bouton onClick={() => setFormOuvert(true)}><Plus aria-hidden /> Nouvelle équipe</Bouton>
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
