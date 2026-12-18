"use client";
// =====================================================================
// Formulaire d'un match (création et modification) : date, heure,
// adversaire, lieu, compétition, format (périodes x minutes).
// =====================================================================
import { useState, type FormEvent } from "react";
import { Bouton, Champ, MessageErreur, Selecteur } from "@/components/ui";
import { LIEUX, messageErreurMatch, validerMatch, type Lieu, type SaisieMatch } from "@/lib/regles-matchs";

export function FormMatch({
  depart,
  texteBouton,
  onValider,
}: {
  depart: SaisieMatch;
  texteBouton: string;
  onValider: (m: SaisieMatch) => Promise<void>;
}) {
  const [match, setMatch] = useState<SaisieMatch>(depart);
  const [erreurs, setErreurs] = useState<Partial<Record<keyof SaisieMatch, string>>>({});
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const changer = <K extends keyof SaisieMatch>(cle: K, valeur: SaisieMatch[K]) =>
    setMatch((m) => ({ ...m, [cle]: valeur }));

  async function envoyer(ev: FormEvent) {
    ev.preventDefault();
    const propre = { ...match, adversaire: match.adversaire.trim(), competition: match.competition.trim() };
    const v = validerMatch(propre);
    setErreurs(v.erreurs);
    if (!v.ok) return;
    setEnvoi(true);
    setErreur("");
    try {
      await onValider(propre);
    } catch (e) {
      setErreur(messageErreurMatch(e));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-4" noValidate>
      <Champ
        label="Adversaire"
        placeholder="Ex. : Villeurbanne"
        value={match.adversaire}
        erreur={erreurs.adversaire}
        onChange={(e) => changer("adversaire", e.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <Champ
          label="Date"
          type="date"
          value={match.jour}
          erreur={erreurs.jour}
          onChange={(e) => changer("jour", e.target.value)}
        />
        <Champ
          label="Heure"
          type="time"
          value={match.heure ?? ""}
          erreur={erreurs.heure}
          onChange={(e) => changer("heure", e.target.value || null)}
        />
      </div>
      <Selecteur label="Lieu" value={match.lieu} onChange={(e) => changer("lieu", e.target.value as Lieu)}>
        {Object.entries(LIEUX).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </Selecteur>
      <Champ
        label="Compétition (facultatif)"
        placeholder="Ex. : Championnat, Coupe, Amical"
        value={match.competition}
        erreur={erreurs.competition}
        onChange={(e) => changer("competition", e.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <Champ
          label="Périodes"
          type="number"
          inputMode="numeric"
          min={1}
          max={8}
          value={match.nb_periodes}
          erreur={erreurs.nb_periodes}
          onChange={(e) => changer("nb_periodes", Number(e.target.value))}
        />
        <Champ
          label="Minutes par période"
          type="number"
          inputMode="numeric"
          min={1}
          max={20}
          value={match.duree_periode}
          erreur={erreurs.duree_periode}
          onChange={(e) => changer("duree_periode", Number(e.target.value))}
        />
      </div>
      <MessageErreur>{erreur}</MessageErreur>
      <Bouton type="submit" disabled={envoi}>
        {envoi ? "Enregistrement…" : texteBouton}
      </Bouton>
    </form>
  );
}
