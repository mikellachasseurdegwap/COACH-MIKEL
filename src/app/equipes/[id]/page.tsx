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
import { Bouton, BoutonLien, Carte, Chargement, MessageErreur, TitrePage } from "@/components/ui";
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
import { lireAlertes, type Alerte } from "@/lib/donnees-suivi";
import { lireAssiduite, type Assiduite } from "@/lib/donnees-seances";
import { MESSAGE_ALERTE } from "@/lib/regles-suivi";
import { CalendarDays, Pencil, Plus, TriangleAlert } from "lucide-react";

function DetailEquipe({ id }: { id: string }) {
  const router = useRouter();
  const [equipe, setEquipe] = useState<Equipe | null | undefined>(undefined);
  const [joueurs, setJoueurs] = useState<Joueur[]>([]);
  const [erreur, setErreur] = useState("");
  const [ajoutOuvert, setAjoutOuvert] = useState(false);
  const [reglagesOuverts, setReglagesOuverts] = useState(false);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [assiduite, setAssiduite] = useState<Assiduite[]>([]);

  const charger = useCallback(async () => {
    try {
      const [e, j, a, p] = await Promise.all([lireEquipe(id), listerJoueurs(id), lireAlertes(id), lireAssiduite(id)]);
      setEquipe(e);
      setJoueurs(trierJoueurs(j));
      setAlertes(a);
      setAssiduite(p);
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

      {/* ---- Alertes bien-être ---- */}
      {alertes.length > 0 && (
        <div role="alert" className="space-y-2 rounded-lg border-2 border-danger/60 bg-danger/10 p-3">
          <p className="flex items-center gap-1.5 font-bold text-danger"><TriangleAlert aria-hidden size={18} /> Joueurs à surveiller</p>
          <ul className="space-y-1">
            {alertes.map((a) => (
              <li key={a.joueur_id}>
                <Link href={`/joueurs/${a.joueur_id}`} className="font-semibold underline">
                  {a.prenom} {a.nom}
                </Link>{" "}
                : {a.raisons.join(", ")}
              </li>
            ))}
          </ul>
          <p className="text-sm">{MESSAGE_ALERTE}</p>
        </div>
      )}

      {/* ---- Effectif ---- */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold">
          Effectif <span className="text-doux">({joueurs.length})</span>
        </h2>
        {joueurs.length === 0 && <p className="text-doux">Aucun joueur pour l&apos;instant.</p>}
        <ul className="divide-y divide-bord overflow-hidden rounded-lg border border-bord bg-surface">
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
                    {(() => {
                      const a = assiduite.find((x) => x.joueur_id === j.id);
                      return a && a.seances_notees > 0
                        ? ` · présent ${a.presences}/${a.seances_notees}${a.ressenti_moyen ? ` · ressenti ${a.ressenti_moyen}/5` : ""}`
                        : "";
                    })()}
                  </span>
                </span>
                <span aria-hidden className="text-doux">›</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <BoutonLien href={`/seances`} variante="secondaire">
        <CalendarDays aria-hidden /> Séances de l&apos;équipe
      </BoutonLien>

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
        <Bouton onClick={() => setAjoutOuvert(true)}><Plus aria-hidden /> Ajouter un joueur</Bouton>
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
          <Pencil aria-hidden /> Modifier l&apos;équipe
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
