"use client";
// =====================================================================
// Un exercice : lecture (fiche), modification, suppression.
// L'adresse /bibliotheque/nouveau sert à créer un exercice.
// =====================================================================
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { FormExercice } from "@/components/FormExercice";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { Bouton, Carte, Chargement, MessageErreur, Pastille, TitrePage } from "@/components/ui";
import { creerExercice, lireExercice, modifierExercice, supprimerExercice, type Exercice } from "@/lib/donnees-seances";
import { EXERCICE_VIDE, messageErreur } from "@/lib/regles";
import { Pencil, Star } from "lucide-react";

/** Une rubrique de la fiche, cachée si vide. */
function Rubrique({ titre, texte }: { titre: string; texte: string }) {
  if (!texte.trim()) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold tracking-wide text-doux uppercase">{titre}</h3>
      <p className="whitespace-pre-line text-texte">{texte}</p>
    </div>
  );
}

function FicheExercice({ id }: { id: string }) {
  const router = useRouter();
  const nouveau = id === "nouveau";
  const [ex, setEx] = useState<Exercice | null>(null);
  const [edition, setEdition] = useState(nouveau);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (nouveau) return;
    lireExercice(id)
      .then(setEx)
      .catch((e) => setErreur(messageErreur(e)));
  }, [id, nouveau]);

  if (nouveau) {
    return (
      <div className="space-y-4">
        <TitrePage retour="/bibliotheque">Nouvel exercice</TitrePage>
        <FormExercice
          depart={EXERCICE_VIDE}
          texteBouton="Créer l'exercice"
          onValider={async (saisie) => {
            const cree = await creerExercice(saisie);
            router.replace(`/bibliotheque/${cree.id}`);
          }}
        />
      </div>
    );
  }

  if (erreur) return <MessageErreur>{erreur}</MessageErreur>;
  if (!ex) return <Chargement />;

  if (edition) {
    return (
      <div className="space-y-4">
        <TitrePage retour="/bibliotheque">Modifier</TitrePage>
        <FormExercice
          depart={ex}
          texteBouton="Enregistrer"
          onValider={async (saisie) => {
            await modifierExercice(id, saisie);
            setEx({ ...ex, ...saisie });
            setEdition(false);
          }}
        />
        <Bouton variante="secondaire" onClick={() => setEdition(false)}>
          Annuler
        </Bouton>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <TitrePage retour="/bibliotheque">
        {ex.favori && <Star aria-label="Favori" size={22} className="mr-1.5 mb-1 inline fill-orange text-orange" />}
        {ex.titre}
      </TitrePage>
      <div className="flex flex-wrap gap-2">
        <Pastille>{ex.theme}</Pastille>
        <Pastille>{ex.duree_min} min</Pastille>
        <Pastille>{ex.categories.length ? ex.categories.join(", ") : "Toutes catégories"}</Pastille>
        {ex.joueurs_min && <Pastille>{ex.joueurs_min} joueurs min.</Pastille>}
      </div>
      <Carte className="space-y-4">
        <Rubrique titre="Objectif" texte={ex.objectif} />
        <Rubrique titre="Matériel" texte={ex.materiel} />
        <Rubrique titre="Organisation" texte={ex.organisation} />
        <Rubrique titre="Consignes" texte={ex.consignes} />
        <Rubrique titre="Critères de réussite" texte={ex.criteres_reussite} />
        <Rubrique titre="Pour simplifier" texte={ex.plus_facile} />
        <Rubrique titre="Pour compliquer" texte={ex.plus_dur} />
        <Rubrique titre="Sécurité" texte={ex.securite} />
        <Rubrique titre="Adaptations" texte={ex.adaptations} />
      </Carte>
      <Bouton onClick={() => setEdition(true)}><Pencil aria-hidden /> Modifier</Bouton>
      <BoutonConfirmer
        confirmation="Supprimer cet exercice ?"
        onConfirmer={async () => {
          try {
            await supprimerExercice(id);
            router.replace("/bibliotheque");
          } catch (e) {
            setErreur(messageErreur(e));
          }
        }}
      >
        Supprimer l&apos;exercice
      </BoutonConfirmer>
    </div>
  );
}

export default function PageExercice() {
  const { id } = useParams<{ id: string }>();
  return (
    <Protege>
      <FicheExercice id={id} />
    </Protege>
  );
}
