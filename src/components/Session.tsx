"use client";
// =====================================================================
// Session du coach : sait si quelqu'un est connecté, partout dans l'appli.
// <Protege> renvoie vers /connexion si personne n'est connecté.
// =====================================================================
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigure } from "@/lib/supabase";
import { Chargement, Carte } from "./ui";

type EtatSession = { session: Session | null; chargement: boolean };

const ContexteSession = createContext<EtatSession>({ session: null, chargement: true });

export function FournisseurSession({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<EtatSession>({ session: null, chargement: supabaseConfigure });

  useEffect(() => {
    if (!supabaseConfigure) return;
    const s = supabase();
    // 1. Session déjà gardée sur l'appareil ?
    s.auth.getSession().then(({ data }) => setEtat({ session: data.session, chargement: false }));
    // 2. On écoute les changements (connexion, déconnexion, renouvellement).
    const { data } = s.auth.onAuthStateChange((_evenement, session) =>
      setEtat({ session, chargement: false }),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  return <ContexteSession.Provider value={etat}>{children}</ContexteSession.Provider>;
}

export function useSession() {
  return useContext(ContexteSession);
}

/** Message affiché tant que .env.local n'est pas rempli. */
export function ConfigManquante() {
  return (
    <Carte>
      <h2 className="text-lg font-bold">Supabase n&apos;est pas encore branché</h2>
      <p className="mt-2 text-doux">
        Copie <code>.env.example</code> en <code>.env.local</code>, mets l&apos;adresse et la clé
        publique de ton projet Supabase, puis relance <code>npm run dev</code>. Tout est expliqué
        dans le README.
      </p>
    </Carte>
  );
}

/** Enveloppe pour les pages réservées au coach connecté. */
export function Protege({ children }: { children: ReactNode }) {
  const { session, chargement } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (supabaseConfigure && !chargement && !session) router.replace("/connexion");
  }, [chargement, session, router]);

  if (!supabaseConfigure) return <ConfigManquante />;
  if (chargement || !session) return <Chargement />;
  return <>{children}</>;
}
