"use client";
// =====================================================================
// Ressenti du jour (sommeil, fatigue, douleur, humeur) avec alerte simple.
// Jamais de conseil médical : on oriente vers un professionnel.
// =====================================================================
import { useState } from "react";
import { Bouton, Carte, Champ, MessageErreur } from "@/components/ui";
import { enregistrerBienEtre, type BienEtreJour, type Suivi } from "@/lib/donnees-suivi";
import { MESSAGE_ALERTE, alertesBienEtre } from "@/lib/regles-suivi";
import { messageErreur } from "@/lib/regles";
import { aujourdhui, dateCourte } from "@/lib/dates";
import { Check, TriangleAlert } from "lucide-react";

const CRITERES = [
  { cle: "sommeil", label: "Sommeil", bas: "très mal", haut: "très bien" },
  { cle: "fatigue", label: "Fatigue", bas: "en forme", haut: "épuisé" },
  { cle: "douleur", label: "Douleur", bas: "aucune", haut: "forte" },
  { cle: "humeur", label: "Humeur", bas: "pas bien", haut: "super" },
] as const;

export function BienEtre({ joueurId, suivi, onMaj }: { joueurId: string; suivi: Suivi; onMaj: (s: Suivi) => void }) {
  const [jour, setJour] = useState<BienEtreJour>(
    () => suivi.bien_etre.find((b) => b.date === aujourdhui()) ?? { date: aujourdhui(), sommeil: 3, fatigue: 2, douleur: 1, humeur: 3, commentaire: "" },
  );
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const raisons = alertesBienEtre(jour);

  async function enregistrer() {
    setErreur("");
    try {
      await enregistrerBienEtre(joueurId, jour);
      onMaj({ ...suivi, bien_etre: [jour, ...suivi.bien_etre.filter((b) => b.date !== jour.date)] });
      setMessage("Enregistré");
      setTimeout(() => setMessage(""), 2500);
    } catch (e) {
      setErreur(messageErreur(e));
    }
  }

  return (
    <div className="space-y-4">
      <Carte className="space-y-4">
        <Champ label="Date" type="date" value={jour.date} onChange={(e) => setJour({ ...jour, date: e.target.value })} />
        {CRITERES.map((c) => (
          <div key={c.cle}>
            <p className="mb-1 font-semibold">{c.label}</p>
            <div className="flex gap-1" role="group" aria-label={c.label}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  aria-pressed={jour[c.cle] === n}
                  className={`chiffres h-11 flex-1 rounded-md border font-display text-lg font-bold ${jour[c.cle] === n ? "border-orange bg-orange text-[#131c31]" : "border-bord"}`}
                  onClick={() => setJour({ ...jour, [c.cle]: n })}
                >
                  {n}
                </button>
              ))}
            </div>
            <p className="mt-1 flex justify-between text-xs text-doux">
              <span>1 = {c.bas}</span>
              <span>5 = {c.haut}</span>
            </p>
          </div>
        ))}
        <Champ label="Commentaire" aide="Facultatif" value={jour.commentaire} onChange={(e) => setJour({ ...jour, commentaire: e.target.value })} />
        {raisons.length > 0 && (
          <p role="alert" className="rounded-md bg-danger/10 p-3 text-sm">
            <strong className="text-danger">À surveiller : {raisons.join(", ")}.</strong> {MESSAGE_ALERTE}
          </p>
        )}
        <MessageErreur>{erreur}</MessageErreur>
        <Bouton onClick={enregistrer}>Enregistrer le ressenti</Bouton>
        {message && <p className="text-center font-semibold">{message}</p>}
      </Carte>

      {suivi.bien_etre.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-bold">Derniers jours</h2>
          <ul className="divide-y divide-bord overflow-hidden rounded-lg border border-bord bg-surface">
            {suivi.bien_etre.map((b) => {
              const r = alertesBienEtre(b);
              return (
                <li key={b.date} className="flex items-center justify-between gap-2 p-3 text-sm">
                  <span className="font-semibold first-letter:uppercase">{dateCourte(b.date)}</span>
                  <span className="chiffres text-doux">
                    Som. {b.sommeil} · Fat. {b.fatigue} · Doul. {b.douleur} · Hum. {b.humeur}
                  </span>
                  {r.length ? (
                    <TriangleAlert aria-label="À surveiller" size={18} className="text-danger" />
                  ) : (
                    <Check aria-label="RAS" size={18} className="text-succes" />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
