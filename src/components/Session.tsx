"use client";
// =====================================================================
// Session du coach : sait si le coach est connecté, partout dans l'appli.
// <Protege> renvoie vers /connexion si ce n'est pas le cas.
// =====================================================================
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { lireSession } from "@/lib/donnees";
import { Chargement } from "./ui";

type EtatSession = {
  connecte: boolean;
  email: string | null;
  chargement: boolean;
  /** Relit la session (après connexion ou déconnexion). */
  rafraichir: () => Promise<void>;
};

const ContexteSession = createContext<EtatSession>({
  connecte: false,
  email: null,
  chargement: true,
  rafraichir: async () => {},
});

export function FournisseurSession({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState({ connecte: false, email: null as string | null, chargement: true });

  const rafraichir = useCallback(async () => {
    try {
      const s = await lireSession();
      setEtat({ connecte: s.connecte, email: s.email, chargement: false });
    } catch {
      setEtat({ connecte: false, email: null, chargement: false });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture de la session au démarrage
    rafraichir();
  }, [rafraichir]);

  return <ContexteSession.Provider value={{ ...etat, rafraichir }}>{children}</ContexteSession.Provider>;
}

export function useSession() {
  return useContext(ContexteSession);
}

/** Enveloppe pour les pages réservées au coach connecté. */
export function Protege({ children }: { children: ReactNode }) {
  const { connecte, chargement } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!chargement && !connecte) router.replace("/connexion");
  }, [chargement, connecte, router]);

  if (chargement || !connecte) return <Chargement />;
  return <>{children}</>;
}
