"use client";
// Formulaire d'exercice (création et modification), format "fiche BPJEPS".
import { useState, type FormEvent } from "react";
import { CATEGORIES, THEMES, messageErreur, validerExercice, type SaisieExercice } from "@/lib/regles";
import { Bouton, Champ, MessageErreur, Selecteur, ZoneTexte } from "./ui";
import { Star } from "lucide-react";

export function FormExercice({
  depart,
  texteBouton,
  onValider,
}: {
  depart: SaisieExercice;
  texteBouton: string;
  onValider: (e: SaisieExercice) => Promise<void>;
}) {
  const [ex, setEx] = useState<SaisieExercice>(depart);
  const [erreurs, setErreurs] = useState<Partial<Record<keyof SaisieExercice, string>>>({});
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const maj = <K extends keyof SaisieExercice>(cle: K, valeur: SaisieExercice[K]) => setEx({ ...ex, [cle]: valeur });

  function basculerCategorie(c: string) {
    maj("categories", ex.categories.includes(c) ? ex.categories.filter((x) => x !== c) : [...ex.categories, c]);
  }

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    const v = validerExercice(ex);
    setErreurs(v.erreurs);
    if (!v.ok) return;
    setEnvoi(true);
    setErreur("");
    try {
      await onValider(ex);
    } catch (err) {
      setErreur(messageErreur(err));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-4" noValidate>
      <Champ label="Titre" value={ex.titre} erreur={erreurs.titre} onChange={(e) => maj("titre", e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Selecteur label="Thème" value={ex.theme} onChange={(e) => maj("theme", e.target.value)}>
          {THEMES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Selecteur>
        <Champ
          label="Durée (min)"
          inputMode="numeric"
          value={Number.isFinite(ex.duree_min) ? ex.duree_min : ""}
          erreur={erreurs.duree_min}
          onChange={(e) => maj("duree_min", Number(e.target.value))}
        />
      </div>
      <fieldset>
        <legend className="mb-1 font-semibold">Pour quelles catégories ?</legend>
        <p className="mb-2 text-sm text-doux">Rien de coché = pour tout le monde.</p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => basculerCategorie(c)}
              aria-pressed={ex.categories.includes(c)}
              className={`min-h-10 rounded-md border px-3 text-sm font-semibold ${
                ex.categories.includes(c) ? "border-orange bg-orange/20" : "border-bord"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </fieldset>
      <Champ
        label="Joueurs minimum"
        inputMode="numeric"
        aide="Facultatif"
        value={ex.joueurs_min ?? ""}
        erreur={erreurs.joueurs_min}
        onChange={(e) => maj("joueurs_min", e.target.value ? Number(e.target.value) : null)}
      />
      <ZoneTexte label="Objectif" value={ex.objectif} onChange={(e) => maj("objectif", e.target.value)} />
      <ZoneTexte label="Matériel" rows={2} value={ex.materiel} onChange={(e) => maj("materiel", e.target.value)} />
      <ZoneTexte label="Organisation (mise en place)" value={ex.organisation} onChange={(e) => maj("organisation", e.target.value)} />
      <ZoneTexte label="Consignes" rows={4} value={ex.consignes} onChange={(e) => maj("consignes", e.target.value)} />
      <ZoneTexte label="Critères de réussite" value={ex.criteres_reussite} onChange={(e) => maj("criteres_reussite", e.target.value)} />
      <ZoneTexte label="Pour simplifier" rows={2} value={ex.plus_facile} onChange={(e) => maj("plus_facile", e.target.value)} />
      <ZoneTexte label="Pour compliquer" rows={2} value={ex.plus_dur} onChange={(e) => maj("plus_dur", e.target.value)} />
      <ZoneTexte label="Sécurité" rows={2} value={ex.securite} onChange={(e) => maj("securite", e.target.value)} />
      <ZoneTexte
        label="Adaptations (mode inclusif)"
        aide="Fauteuil, handicap mental, débutants, groupes mixtes…"
        value={ex.adaptations}
        onChange={(e) => maj("adaptations", e.target.value)}
      />
      <label className="flex min-h-12 items-center gap-3">
        <input type="checkbox" className="h-6 w-6 accent-[var(--orange)]" checked={ex.favori} onChange={(e) => maj("favori", e.target.checked)} />
        <span className="flex items-center gap-1.5 font-semibold"><Star aria-hidden size={18} /> Favori</span>
      </label>
      <MessageErreur>{erreur}</MessageErreur>
      <Bouton type="submit" disabled={envoi}>
        {envoi ? "Enregistrement…" : texteBouton}
      </Bouton>
    </form>
  );
}
