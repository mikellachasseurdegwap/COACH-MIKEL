"use client";
// Bouton "danger" qui demande un deuxième appui avant d'agir.
import { useState, type ReactNode } from "react";
import { Bouton } from "./ui";

export function BoutonConfirmer({
  children,
  confirmation = "Appuie encore pour confirmer",
  onConfirmer,
}: {
  children: ReactNode;
  confirmation?: string;
  onConfirmer: () => Promise<void> | void;
}) {
  const [arme, setArme] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  async function cliquer() {
    if (!arme) {
      setArme(true);
      // Si le coach ne confirme pas dans les 4 secondes, on annule.
      setTimeout(() => setArme(false), 4000);
      return;
    }
    setEnvoi(true);
    try {
      await onConfirmer();
    } finally {
      setEnvoi(false);
      setArme(false);
    }
  }

  return (
    <Bouton type="button" variante={arme ? "danger" : "secondaire"} disabled={envoi} onClick={cliquer}>
      {envoi ? "Suppression…" : arme ? confirmation : children}
    </Bouton>
  );
}
