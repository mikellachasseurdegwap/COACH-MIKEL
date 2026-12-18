"use client";
// =====================================================================
// Connexion sans mot de passe.
// 1. Le coach tape son mail.
// 2. Il reçoit un mail avec un code à 6 chiffres.
// 3. Il tape le code ici. Seule l'adresse du coach (COACH_EMAIL) reçoit un code.
// =====================================================================
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { demanderCode, verifierCode as envoyerCodeAuServeur } from "@/lib/donnees";
import { messageErreur } from "@/lib/regles";
import { useSession } from "@/components/Session";
import { Bouton, Champ, MessageErreur, TitrePage } from "@/components/ui";

export default function Connexion() {
  const router = useRouter();
  const { connecte, rafraichir } = useSession();
  const [etape, setEtape] = useState<"mail" | "code">("mail");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  // Déjà connecté -> direction les équipes.
  useEffect(() => {
    if (connecte) router.replace("/equipes");
  }, [connecte, router]);

  async function envoyerMail(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErreur("Cette adresse mail ne semble pas bonne.");
      return;
    }
    setEnvoi(true);
    try {
      await demanderCode(email.trim());
      setEtape("code");
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  async function verifierCode(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    setEnvoi(true);
    try {
      await envoyerCodeAuServeur(code.trim());
      await rafraichir(); // la session passe à "connecté" et l'effet plus haut redirige
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="space-y-5">
      <TitrePage>Connexion</TitrePage>

      {etape === "mail" ? (
        <form onSubmit={envoyerMail} className="space-y-4">
          <p className="text-doux">Pas de mot de passe. Tu reçois un code par mail.</p>
          <Champ
            label="Ton adresse mail"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <MessageErreur>{erreur}</MessageErreur>
          <Bouton type="submit" disabled={envoi}>
            {envoi ? "Envoi…" : "Recevoir mon code"}
          </Bouton>
        </form>
      ) : (
        <form onSubmit={verifierCode} className="space-y-4">
          <p className="text-doux">
            Si <strong className="text-texte">{email}</strong> est bien ton adresse de coach, tu
            viens de recevoir un code à 6 chiffres. Regarde aussi dans les spams.
          </p>
          <Champ
            label="Code reçu par mail"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="min-h-14 w-full rounded-xl border-2 border-bord bg-surface px-4 text-center text-2xl tracking-[0.4em] outline-none focus:border-orange"
          />
          <MessageErreur>{erreur}</MessageErreur>
          <Bouton type="submit" disabled={envoi || code.length < 6}>
            {envoi ? "Vérification…" : "Valider"}
          </Bouton>
          <Bouton type="button" variante="secondaire" onClick={() => setEtape("mail")}>
            Changer d&apos;adresse ou renvoyer
          </Bouton>
        </form>
      )}
    </div>
  );
}
