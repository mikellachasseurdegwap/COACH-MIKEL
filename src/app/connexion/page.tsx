"use client";
// =====================================================================
// Connexion par mot de passe.
// - Toute première ouverture : le coach CHOISIT son mot de passe.
// - Ensuite : il le tape une fois par appareil, et reste connecté 1 an.
// =====================================================================
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motDePasseChoisi, seConnecter } from "@/lib/donnees";
import { messageErreur } from "@/lib/regles";
import { useSession } from "@/components/Session";
import { Bouton, Champ, Chargement, MessageErreur, TitrePage } from "@/components/ui";

export default function Connexion() {
  const router = useRouter();
  const { connecte, rafraichir } = useSession();
  const [premiereFois, setPremiereFois] = useState<boolean | null>(null);
  const [mdp, setMdp] = useState("");
  const [mdp2, setMdp2] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  // Déjà connecté -> direction les équipes.
  useEffect(() => {
    if (connecte) router.replace("/equipes");
  }, [connecte, router]);

  // Le mot de passe a-t-il déjà été choisi ?
  useEffect(() => {
    motDePasseChoisi()
      .then((r) => setPremiereFois(!r.motDePasseChoisi))
      .catch((e) => {
        setErreur(messageErreur(e));
        setPremiereFois(false);
      });
  }, []);

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    if (premiereFois) {
      if (mdp.length < 8) return setErreur("Au moins 8 caractères, s'il te plaît.");
      if (mdp !== mdp2) return setErreur("Les deux mots de passe ne sont pas pareils.");
    }
    setEnvoi(true);
    try {
      await seConnecter(mdp);
      await rafraichir(); // la session passe à "connecté" et l'effet plus haut redirige
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  if (premiereFois === null) return <Chargement />;

  return (
    <form onSubmit={envoyer} className="space-y-4">
      <TitrePage>{premiereFois ? "Bienvenue coach !" : "Connexion"}</TitrePage>
      <p className="text-doux">
        {premiereFois
          ? "Choisis ton mot de passe. C'est la seule fois qu'on te le demande sur cet appareil pendant un an."
          : "Tape ton mot de passe. Tu resteras connecté 1 an sur cet appareil."}
      </p>
      <Champ
        label={premiereFois ? "Nouveau mot de passe" : "Mot de passe"}
        type="password"
        autoComplete={premiereFois ? "new-password" : "current-password"}
        aide={premiereFois ? "8 caractères minimum. Une petite phrase, c'est très bien." : undefined}
        required
        value={mdp}
        onChange={(e) => setMdp(e.target.value)}
      />
      {premiereFois && (
        <Champ
          label="Encore une fois"
          type="password"
          autoComplete="new-password"
          required
          value={mdp2}
          onChange={(e) => setMdp2(e.target.value)}
        />
      )}
      <MessageErreur>{erreur}</MessageErreur>
      <Bouton type="submit" disabled={envoi || !mdp}>
        {envoi ? "Un instant…" : premiereFois ? "Choisir ce mot de passe" : "Entrer"}
      </Bouton>
    </form>
  );
}
