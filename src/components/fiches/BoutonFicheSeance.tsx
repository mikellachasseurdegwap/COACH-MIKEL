"use client";
// Bouton de la page séance : ouvre la fiche montée pour cette séance,
// ou en prépare une (déjà remplie avec le programme) à modifier librement.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bouton } from "@/components/ui";
import { creerFiche, listerFiches } from "@/lib/donnees-fiches";
import type { Seance } from "@/lib/donnees-seances";
import { messageErreur } from "@/lib/regles";
import { ficheDepuisSeance } from "@/lib/regles-fiches";
import { FileText } from "lucide-react";

export function BoutonFicheSeance({ seance }: { seance: Seance }) {
  const router = useRouter();
  const [existante, setExistante] = useState<string | null | undefined>(
    undefined,
  );
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    listerFiches(seance.id)
      .then((l) => setExistante(l[0]?.id ?? null))
      .catch(() => setExistante(null));
  }, [seance.id]);

  async function ouvrir() {
    if (existante) return router.push(`/fiches/${existante}`);
    setEnvoi(true);
    try {
      const f = await creerFiche(ficheDepuisSeance(seance));
      router.push(`/fiches/${f.id}`);
    } catch (e) {
      setErreur(messageErreur(e));
      setEnvoi(false);
    }
  }

  return (
    <div>
      <Bouton
        type="button"
        disabled={envoi || existante === undefined}
        onClick={ouvrir}
      >
        <FileText aria-hidden /> {existante ? "Ouvrir ma fiche montée" : "Monter ma fiche (libre)"}
      </Bouton>
      {erreur && <p className="mt-1 font-semibold text-danger">{erreur}</p>}
    </div>
  );
}
