"use client";
// Fiche d'un joueur : modifier ses infos ou le retirer de l'équipe.
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { FormJoueur } from "@/components/FormJoueur";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { Carte, Chargement, MessageErreur, TitrePage } from "@/components/ui";
import { lireJoueur, modifierJoueur, supprimerJoueur, type Joueur } from "@/lib/donnees";
import { messageErreur } from "@/lib/regles";

function FicheJoueur({ id }: { id: string }) {
  const router = useRouter();
  const [joueur, setJoueur] = useState<Joueur | null | undefined>(undefined);
  const [erreur, setErreur] = useState("");
  const [enregistre, setEnregistre] = useState(false);

  useEffect(() => {
    lireJoueur(id)
      .then(setJoueur)
      .catch((e) => {
        setErreur(messageErreur(e));
        setJoueur(null);
      });
  }, [id]);

  if (joueur === undefined) return <Chargement />;
  if (joueur === null) {
    return (
      <div className="space-y-4">
        <TitrePage retour="/equipes">Joueur introuvable</TitrePage>
        <MessageErreur>{erreur}</MessageErreur>
      </div>
    );
  }

  const retour = `/equipes/${joueur.equipe_id}`;

  return (
    <div className="space-y-4">
      <TitrePage retour={retour}>
        {joueur.prenom} {joueur.nom}
      </TitrePage>
      <MessageErreur>{erreur}</MessageErreur>

      <Carte>
        <FormJoueur
          depart={joueur}
          categorieEquipe={joueur.categorie}
          texteBouton="Enregistrer"
          onValider={async (saisie) => {
            await modifierJoueur(id, saisie);
            setJoueur({ ...joueur, ...saisie });
            setEnregistre(true);
            setTimeout(() => setEnregistre(false), 2500);
          }}
        />
        {enregistre && (
          <p role="status" className="mt-3 text-center font-semibold text-texte">
            ✅ Enregistré
          </p>
        )}
      </Carte>

      {joueur.accord_parents && joueur.accord_parents_le && (
        <p className="text-sm text-doux">
          Accord des parents noté le {new Date(joueur.accord_parents_le).toLocaleDateString("fr-FR")}.
        </p>
      )}

      <BoutonConfirmer
        confirmation="Retirer ce joueur pour de bon ?"
        onConfirmer={async () => {
          try {
            await supprimerJoueur(id);
            router.replace(retour);
          } catch (e) {
            setErreur(messageErreur(e));
          }
        }}
      >
        Retirer le joueur
      </BoutonConfirmer>
    </div>
  );
}

export default function PageJoueur() {
  const { id } = useParams<{ id: string }>();
  return (
    <Protege>
      <FicheJoueur id={id} />
    </Protege>
  );
}
