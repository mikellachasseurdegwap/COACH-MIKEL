"use client";
// =====================================================================
// Connexion sans mot de passe.
// 1. Le coach tape son mail.
// 2. Il reçoit un mail avec un code (et un lien magique).
// 3. Il tape le code ici, OU il clique sur le lien : les deux marchent.
// Le code est pratique quand l'appli est installée sur le téléphone.
// =====================================================================
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase, supabaseConfigure } from "@/lib/supabase";
import { messageErreur } from "@/lib/regles";
import { useSession, ConfigManquante } from "@/components/Session";
import { Bouton, Champ, MessageErreur, TitrePage } from "@/components/ui";

export default function Connexion() {
  const router = useRouter();
  const { session } = useSession();
  const [etape, setEtape] = useState<"mail" | "code">("mail");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  // Déjà connecté (ou connecté par le lien magique) -> direction les équipes.
  useEffect(() => {
    if (session) router.replace("/equipes");
  }, [session, router]);

  if (!supabaseConfigure) return <ConfigManquante />;

  async function envoyerMail(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErreur("Cette adresse mail ne semble pas bonne.");
      return;
    }
    setEnvoi(true);
    const { error } = await supabase().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/connexion`, shouldCreateUser: true },
    });
    setEnvoi(false);
    if (error) setErreur(messageErreur(error));
    else setEtape("code");
  }

  async function verifierCode(e: FormEvent) {
    e.preventDefault();
    setErreur("");
    setEnvoi(true);
    const { error } = await supabase().auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: "email",
    });
    setEnvoi(false);
    if (error) setErreur(messageErreur(error));
    // Si c'est bon, onAuthStateChange met la session à jour et l'effet plus haut redirige.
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
            Mail envoyé à <strong className="text-texte">{email}</strong>. Tape le code reçu, ou
            clique sur le lien dans le mail.
          </p>
          <Champ
            label="Code reçu par mail"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6,10}"
            maxLength={10}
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
