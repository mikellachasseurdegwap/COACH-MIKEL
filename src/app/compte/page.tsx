"use client";
// =====================================================================
// Mon compte : profil du coach, thème, et "Mes données" (RGPD) :
// tout télécharger, tout supprimer, se déconnecter.
// =====================================================================
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Protege, useSession } from "@/components/Session";
import { ChoixDuTheme } from "@/components/Theme";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { Bouton, Carte, Champ, Chargement, MessageErreur, TitrePage } from "@/components/ui";
import {
  enregistrerProfil,
  exporterMesDonnees,
  lireProfil,
  supprimerMonCompte,
  type Profil,
} from "@/lib/donnees";
import { supabase } from "@/lib/supabase";
import { messageErreur } from "@/lib/regles";

function MonCompte() {
  const router = useRouter();
  const { session } = useSession();
  const idCoach = session!.user.id;
  const [profil, setProfil] = useState<Profil | null>(null);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [motSuppression, setMotSuppression] = useState("");

  useEffect(() => {
    lireProfil()
      .then((p) => setProfil(p ?? { id: idCoach, prenom: "", nom: "", club: "" }))
      .catch((e) => {
        setErreur(messageErreur(e));
        setProfil({ id: idCoach, prenom: "", nom: "", club: "" });
      });
  }, [idCoach]);

  if (!profil) return <Chargement />;

  async function enregistrer(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    try {
      await enregistrerProfil(profil!);
      setMessage("✅ Profil enregistré");
      setTimeout(() => setMessage(""), 2500);
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  /** Télécharge un fichier JSON avec toutes les données du coach. */
  async function telecharger() {
    setErreur("");
    try {
      const donnees = await exporterMesDonnees();
      const fichier = new Blob([JSON.stringify(donnees, null, 2)], { type: "application/json" });
      const lien = document.createElement("a");
      lien.href = URL.createObjectURL(fichier);
      lien.download = `coach-mikel-mes-donnees-${new Date().toISOString().slice(0, 10)}.json`;
      lien.click();
      URL.revokeObjectURL(lien.href);
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <div className="space-y-5">
      <TitrePage>Mon compte</TitrePage>
      <MessageErreur>{erreur}</MessageErreur>

      <Carte>
        <form onSubmit={enregistrer} className="space-y-4">
          <p className="text-doux">Connecté avec {session!.user.email}</p>
          <div className="grid grid-cols-2 gap-3">
            <Champ label="Prénom" value={profil.prenom} onChange={(e) => setProfil({ ...profil, prenom: e.target.value })} />
            <Champ label="Nom" value={profil.nom} onChange={(e) => setProfil({ ...profil, nom: e.target.value })} />
          </div>
          <Champ
            label="Club"
            placeholder="Ex. : BC Lyon 7"
            value={profil.club}
            onChange={(e) => setProfil({ ...profil, club: e.target.value })}
          />
          <Bouton type="submit">Enregistrer</Bouton>
          {message && (
            <p role="status" className="text-center font-semibold">
              {message}
            </p>
          )}
        </form>
      </Carte>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Thème</h2>
        <ChoixDuTheme />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Mes données</h2>
        <p className="text-doux">Tes données sont à toi. Pas de pub, pas de revente.</p>
        <Bouton variante="secondaire" onClick={telecharger}>
          ⬇️ Télécharger toutes mes données
        </Bouton>
        <Bouton
          variante="secondaire"
          onClick={async () => {
            await supabase().auth.signOut();
            router.replace("/");
          }}
        >
          Me déconnecter
        </Bouton>

        <Carte className="space-y-3 border-danger/50">
          <p className="font-semibold">Supprimer mon compte</p>
          <p className="text-sm text-doux">
            Efface ton compte, tes équipes et tous tes joueurs. On ne peut pas revenir en arrière.
            Tape <strong>SUPPRIMER</strong> pour débloquer le bouton.
          </p>
          <Champ label="Confirmation" value={motSuppression} onChange={(e) => setMotSuppression(e.target.value)} />
          {motSuppression.trim().toUpperCase() === "SUPPRIMER" && (
            <BoutonConfirmer
              confirmation="Dernier appui : tout effacer"
              onConfirmer={async () => {
                try {
                  await supprimerMonCompte();
                  router.replace("/");
                } catch (e) {
                  setErreur(messageErreur(e));
                }
              }}
            >
              Supprimer mon compte et mes données
            </BoutonConfirmer>
          )}
        </Carte>
      </section>
    </div>
  );
}

export default function PageCompte() {
  return (
    <Protege>
      <MonCompte />
    </Protege>
  );
}
