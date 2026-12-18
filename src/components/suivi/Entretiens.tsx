"use client";
// Entretiens individuels : notes datées du coach.
import { useState } from "react";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { Bouton, Carte, Champ, MessageErreur, ZoneTexte } from "@/components/ui";
import { ajouterEntretien, supprimerEntretien, type Suivi } from "@/lib/donnees-suivi";
import { messageErreur } from "@/lib/regles";
import { aujourdhui, dateLongue } from "@/lib/dates";

export function Entretiens({ joueurId, suivi, onMaj }: { joueurId: string; suivi: Suivi; onMaj: (s: Suivi) => void }) {
  const [date, setDate] = useState(aujourdhui());
  const [notes, setNotes] = useState("");
  const [erreur, setErreur] = useState("");

  return (
    <div className="space-y-4">
      <Carte className="space-y-3">
        <h2 className="text-lg font-bold">Nouvel entretien</h2>
        <Champ label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <ZoneTexte
          label="Notes"
          rows={5}
          aide="Ce qui a été dit, les objectifs fixés ensemble, la suite."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <MessageErreur>{erreur}</MessageErreur>
        <Bouton
          disabled={!notes.trim()}
          onClick={async () => {
            setErreur("");
            try {
              const e = await ajouterEntretien(joueurId, date, notes);
              onMaj({ ...suivi, entretiens: [e, ...suivi.entretiens].sort((a, b) => b.date.localeCompare(a.date)) });
              setNotes("");
            } catch (err) {
              setErreur(messageErreur(err));
            }
          }}
        >
          Enregistrer l&apos;entretien
        </Bouton>
      </Carte>
      {suivi.entretiens.map((e) => (
        <Carte key={e.id} className="space-y-2">
          <p className="font-bold first-letter:uppercase">{dateLongue(e.date)}</p>
          <p className="whitespace-pre-line">{e.notes}</p>
          <BoutonConfirmer
            confirmation="Supprimer cet entretien ?"
            onConfirmer={async () => {
              await supprimerEntretien(e.id);
              onMaj({ ...suivi, entretiens: suivi.entretiens.filter((x) => x.id !== e.id) });
            }}
          >
            Supprimer
          </BoutonConfirmer>
        </Carte>
      ))}
    </div>
  );
}
