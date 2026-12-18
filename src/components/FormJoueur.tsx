"use client";
// =====================================================================
// Formulaire joueur (création et modification).
// La case "accord des parents" apparaît seulement si le joueur peut avoir
// moins de 15 ans, et elle est alors obligatoire.
// =====================================================================
import { useState, type FormEvent } from "react";
import {
  CATEGORIES,
  POSTES,
  besoinAccordParents,
  messageErreur,
  validerJoueur,
  type Poste,
  type SaisieJoueur,
} from "@/lib/regles";
import { Bouton, Champ, MessageErreur, Selecteur } from "./ui";

/** Convertit un champ texte en nombre (ou null si vide). */
function nombreOuNull(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

export function FormJoueur({
  depart,
  categorieEquipe,
  texteBouton,
  onValider,
}: {
  depart?: SaisieJoueur;
  categorieEquipe: string;
  texteBouton: string;
  onValider: (j: SaisieJoueur) => Promise<void>;
}) {
  const vide: SaisieJoueur = {
    prenom: "",
    nom: "",
    annee_naissance: null,
    numero: null,
    poste: null,
    categorie: categorieEquipe,
    accord_parents: false,
  };
  const [joueur, setJoueur] = useState<SaisieJoueur>(depart ?? vide);
  const [erreurs, setErreurs] = useState<Partial<Record<keyof SaisieJoueur, string>>>({});
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const mineur =
    joueur.annee_naissance !== null &&
    Number.isInteger(joueur.annee_naissance) &&
    String(joueur.annee_naissance).length === 4 &&
    besoinAccordParents(joueur.annee_naissance);

  async function envoyer(ev: FormEvent) {
    ev.preventDefault();
    // Si le joueur n'est pas mineur, la case n'a pas de sens : on la remet à "non".
    const aEnvoyer = mineur ? joueur : { ...joueur, accord_parents: false };
    const v = validerJoueur(aEnvoyer);
    setErreurs(v.erreurs);
    if (!v.ok) return;
    setEnvoi(true);
    setErreur("");
    try {
      await onValider(aEnvoyer);
      if (!depart) setJoueur(vide); // après un ajout, on vide le formulaire pour le suivant
    } catch (e) {
      setErreur(messageErreur(e));
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={envoyer} className="space-y-4" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <Champ
          label="Prénom"
          autoComplete="off"
          value={joueur.prenom}
          erreur={erreurs.prenom}
          onChange={(e) => setJoueur({ ...joueur, prenom: e.target.value })}
        />
        <Champ
          label="Nom"
          autoComplete="off"
          aide="Facultatif"
          value={joueur.nom}
          erreur={erreurs.nom}
          onChange={(e) => setJoueur({ ...joueur, nom: e.target.value })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Champ
          label="Année de naissance"
          inputMode="numeric"
          placeholder="2014"
          maxLength={4}
          value={joueur.annee_naissance ?? ""}
          erreur={erreurs.annee_naissance}
          onChange={(e) => setJoueur({ ...joueur, annee_naissance: nombreOuNull(e.target.value) })}
        />
        <Champ
          label="Numéro"
          inputMode="numeric"
          aide="Facultatif"
          maxLength={2}
          value={joueur.numero ?? ""}
          erreur={erreurs.numero}
          onChange={(e) => setJoueur({ ...joueur, numero: nombreOuNull(e.target.value) })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Selecteur
          label="Poste"
          value={joueur.poste ?? ""}
          erreur={erreurs.poste}
          onChange={(e) => setJoueur({ ...joueur, poste: (e.target.value || null) as Poste | null })}
        >
          <option value="">Pas de poste</option>
          {Object.entries(POSTES).map(([cle, label]) => (
            <option key={cle} value={cle}>
              {label}
            </option>
          ))}
        </Selecteur>
        <Selecteur
          label="Catégorie"
          value={joueur.categorie}
          onChange={(e) => setJoueur({ ...joueur, categorie: e.target.value })}
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Selecteur>
      </div>

      {mineur && (
        <label
          className={`flex min-h-12 items-start gap-3 rounded-xl border-2 p-3 ${
            erreurs.accord_parents ? "border-danger" : "border-bord"
          }`}
        >
          <input
            type="checkbox"
            className="mt-1 h-6 w-6 shrink-0 accent-[var(--orange)]"
            checked={joueur.accord_parents}
            onChange={(e) => setJoueur({ ...joueur, accord_parents: e.target.checked })}
          />
          <span>
            <span className="block font-semibold">J&apos;ai l&apos;accord des parents</span>
            <span className="block text-sm text-doux">
              Obligatoire pour les moins de 15 ans. Garde une trace écrite (papier signé ou mail).
            </span>
            {erreurs.accord_parents && (
              <span className="mt-1 block text-sm font-semibold text-danger">
                {erreurs.accord_parents}
              </span>
            )}
          </span>
        </label>
      )}

      <MessageErreur>{erreur}</MessageErreur>
      <Bouton type="submit" disabled={envoi}>
        {envoi ? "Enregistrement…" : texteBouton}
      </Bouton>
    </form>
  );
}
