"use client";
// =====================================================================
// Page d'une équipe : effectif (liste des joueurs), ajout d'un joueur,
// modification et suppression de l'équipe.
// =====================================================================
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { FormEquipe } from "@/components/FormEquipe";
import { FormJoueur } from "@/components/FormJoueur";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { Bouton, Carte, Chargement, MessageErreur, TitrePage } from "@/components/ui";
import {
  creerJoueur,
  lireEquipe,
  listerJoueurs,
  modifierEquipe,
  supprimerEquipe,
  type Equipe,
  type Joueur,
} from "@/lib/donnees";
import { POSTES, messageErreur, trierJoueurs } from "@/lib/regles";

function DetailEquipe({ id }: { id: string }) {
  const router = useRouter();
  const [equipe, setEquipe] = useState<Equipe | null | undefined>(undefined);
  const [joueurs, setJoueurs] = useState<Joueur[]>([]);
  const [erreur, setErreur] = useState("");
  const [ajoutOuvert, setAjoutOuvert] = useState(false);
  const [reglagesOuverts, setReglagesOuverts] = useState(false);

  const charger = useCallback(async () => {
    try {
      const [e, j] = await Promise.all([lireEquipe(id), listerJoueurs(id)]);
      setEquipe(e);
      setJoueurs(trierJoueurs(j));
    } catch (err) {
      setErreur(messageErreur(err));
      setEquipe(null);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement des données au montage
    charger();
  }, [charger]);

  if (equipe === undefined) return <Chargement />;
  if (equipe === null) {
    return (
      <div className="space-y-4">
        <TitrePage retour="/equipes">Équipe introuvable</TitrePage>
        <MessageErreur>{erreur}</MessageErreur>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <TitrePage retour="/equipes">{equipe.nom}</TitrePage>
      <p className="-mt-3 text-doux">
        {equipe.categorie} · Saison {equipe.saison}
      </p>
      <MessageErreur>{erreur}</MessageErreur>

      {/* ---- Effectif ---- */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">
          Effectif <span className="text-doux">({joueurs.length})</span>
        </h2>
        {joueurs.length === 0 && <p className="text-doux">Aucun joueur pour l&apos;instant.</p>}
        <ul className="divide-y divide-bord overflow-hidden rounded-2xl border border-bord bg-surface">
          {joueurs.map((j) => (
            <li key={j.id}>
              <Link href={`/joueurs/${j.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-orange/10">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-nuit font-bold text-white">
                  {j.numero ?? "–"}
                </span>
                <span className="flex-1">
                  <span className="block font-semibold">
                    {j.prenom} {j.nom}
                  </span>
                  <span className="block text-sm text-doux">
                    {j.poste ? POSTES[j.poste] : "Pas de poste"} · {j.annee_naissance}
                  </span>
                </span>
                <span aria-hidden className="text-doux">›</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {ajoutOuvert ? (
        <Carte>
          <h2 className="mb-3 text-lg font-bold">Ajouter un joueur</h2>
          <FormJoueur
            categorieEquipe={equipe.categorie}
            texteBouton="Ajouter ce joueur"
            onValider={async (saisie) => {
              const nouveau = await creerJoueur(id, saisie);
              setJoueurs((liste) => trierJoueurs([...liste, nouveau]));
            }}
          />
          <button className="mt-3 min-h-12 w-full font-semibold text-doux" onClick={() => setAjoutOuvert(false)}>
            Fermer
          </button>
        </Carte>
      ) : (
        <Bouton onClick={() => setAjoutOuvert(true)}>+ Ajouter un joueur</Bouton>
      )}

      {/* ---- Réglages de l'équipe ---- */}
      {reglagesOuverts ? (
        <Carte className="space-y-4">
          <h2 className="text-lg font-bold">Modifier l&apos;équipe</h2>
          <FormEquipe
            depart={{ nom: equipe.nom, categorie: equipe.categorie, saison: equipe.saison }}
            texteBouton="Enregistrer"
            onValider={async (saisie) => {
              await modifierEquipe(id, saisie);
              setEquipe({ ...equipe, ...saisie });
              setReglagesOuverts(false);
            }}
          />
          <BoutonConfirmer
            confirmation="Supprimer l'équipe et ses joueurs ?"
            onConfirmer={async () => {
              try {
                await supprimerEquipe(id);
                router.replace("/equipes");
              } catch (e) {
                setErreur(messageErreur(e));
              }
            }}
          >
            Supprimer l&apos;équipe
          </BoutonConfirmer>
        </Carte>
      ) : (
        <Bouton variante="secondaire" onClick={() => setReglagesOuverts(true)}>
          ⚙️ Modifier l&apos;équipe
        </Bouton>
      )}
    </div>
  );
}

export default function PageEquipe() {
  const { id } = useParams<{ id: string }>();
  return (
    <Protege>
      <DetailEquipe id={id} />
    </Protege>
  );
}
