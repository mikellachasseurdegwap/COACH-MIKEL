"use client";
// Fiche d'un joueur, en onglets : Infos (modifier / retirer), Progression
// (objectifs + notes du mois), Bien-être (ressenti du jour), Entretiens.
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { FormJoueur } from "@/components/FormJoueur";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { Carte, Chargement, MessageErreur, TitrePage } from "@/components/ui";
import { lireJoueur, modifierJoueur, supprimerJoueur, type Joueur } from "@/lib/donnees";
import { lireSuivi, type Suivi } from "@/lib/donnees-suivi";
import { Progression } from "@/components/suivi/Progression";
import { BienEtre } from "@/components/suivi/BienEtre";
import { Entretiens } from "@/components/suivi/Entretiens";

type Onglet = "infos" | "progression" | "bien-etre" | "entretiens";
const ONGLETS: { cle: Onglet; label: string }[] = [
  { cle: "infos", label: "Infos" },
  { cle: "progression", label: "Progrès" },
  { cle: "bien-etre", label: "Forme" },
  { cle: "entretiens", label: "Entretiens" },
];
import { messageErreur } from "@/lib/regles";

function FicheJoueur({ id }: { id: string }) {
  const router = useRouter();
  const [joueur, setJoueur] = useState<Joueur | null | undefined>(undefined);
  const [erreur, setErreur] = useState("");
  const [enregistre, setEnregistre] = useState(false);
  const [onglet, setOnglet] = useState<Onglet>("infos");
  const [suivi, setSuivi] = useState<Suivi | null>(null);

  useEffect(() => {
    lireJoueur(id)
      .then(setJoueur)
      .catch((e) => {
        setErreur(messageErreur(e));
        setJoueur(null);
      });
  }, [id]);

  // Le suivi se charge seulement quand on ouvre un autre onglet que "Infos".
  useEffect(() => {
    if (onglet === "infos" || suivi) return;
    lireSuivi(id)
      .then(setSuivi)
      .catch((e) => setErreur(messageErreur(e)));
  }, [onglet, suivi, id]);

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

      <div role="tablist" className="grid grid-cols-4 gap-1 rounded-2xl bg-bord/50 p-1">
        {ONGLETS.map((o) => (
          <button
            key={o.cle}
            role="tab"
            aria-selected={onglet === o.cle}
            onClick={() => setOnglet(o.cle)}
            className={`min-h-12 rounded-xl text-sm font-bold ${onglet === o.cle ? "bg-surface shadow" : "text-doux"}`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {onglet !== "infos" && !suivi && <Chargement />}
      {onglet === "progression" && suivi && <Progression joueurId={id} suivi={suivi} onMaj={setSuivi} />}
      {onglet === "bien-etre" && suivi && <BienEtre joueurId={id} suivi={suivi} onMaj={setSuivi} />}
      {onglet === "entretiens" && suivi && <Entretiens joueurId={id} suivi={suivi} onMaj={setSuivi} />}

      {onglet === "infos" && (
      <>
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
      </>
      )}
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
