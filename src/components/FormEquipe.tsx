"use client";
// Formulaire d'équipe (création et modification).
import { useState, type FormEvent } from "react";
import { CATEGORIES, messageErreur, saisonActuelle, validerEquipe, type SaisieEquipe } from "@/lib/regles";
import { Bouton, Champ, MessageErreur, Selecteur } from "./ui";

export function FormEquipe({
  depart,
  texteBouton,
  onValider,
}: {
  depart?: SaisieEquipe;
  texteBouton: string;
  onValider: (e: SaisieEquipe) => Promise<void>;
}) {
  const [equipe, setEquipe] = useState<SaisieEquipe>(
    depart ?? { nom: "", categorie: "U13", saison: saisonActuelle() },
  );
  const [erreurs, setErreurs] = useState<Partial<Record<keyof SaisieEquipe, string>>>({});
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  async function envoyer(ev: FormEvent) {
    ev.preventDefault();
    const v = validerEquipe(equipe);
    setErreurs(v.erreurs);
    if (!v.ok) return;
    setEnvoi(true);
    setErreur("");
    try {
      await onValider(equipe);
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-4" noValidate>
      <Champ
        label="Nom de l'équipe"
        placeholder="Ex. : U13 filles"
        value={equipe.nom}
        erreur={erreurs.nom}
        onChange={(e) => setEquipe({ ...equipe, nom: e.target.value })}
      />
      <Selecteur
        label="Catégorie"
        value={equipe.categorie}
        erreur={erreurs.categorie}
        onChange={(e) => setEquipe({ ...equipe, categorie: e.target.value })}
      >
        {CATEGORIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </Selecteur>
      <Champ
        label="Saison"
        placeholder="2026-2027"
        value={equipe.saison}
        erreur={erreurs.saison}
        onChange={(e) => setEquipe({ ...equipe, saison: e.target.value })}
      />
      <MessageErreur>{erreur}</MessageErreur>
      <Bouton type="submit" disabled={envoi}>
        {envoi ? "Enregistrement…" : texteBouton}
      </Bouton>
    </form>
  );
}
