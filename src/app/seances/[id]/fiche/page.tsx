"use client";
// =====================================================================
// Fiche de séance au format formation (BPJEPS / diplômes fédéraux).
// Bouton "Imprimer" : le navigateur propose aussi "Enregistrer en PDF".
// Rubriques : public, objectifs, situations (organisation, consignes,
// critères de réussite, variables + / -), sécurité, adaptations, bilan.
// =====================================================================
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Protege } from "@/components/Session";
import { Bouton, Chargement, MessageErreur, TitrePage } from "@/components/ui";
import { lireProfil, type Profil } from "@/lib/donnees";
import { lireSeance, type Seance } from "@/lib/donnees-seances";
import { PARTIES, dureeTotale, horaires, messageErreur, type Partie } from "@/lib/regles";
import { dateLongue } from "@/lib/dates";
import { Printer } from "lucide-react";

function Ligne({ titre, texte }: { titre: string; texte?: string | null }) {
  if (!texte?.trim()) return null;
  return (
    <p className="whitespace-pre-line">
      <strong>{titre} : </strong>
      {texte}
    </p>
  );
}

function Fiche({ id }: { id: string }) {
  const [seance, setSeance] = useState<Seance | null>(null);
  const [profil, setProfil] = useState<Profil | null>(null);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    Promise.all([lireSeance(id), lireProfil()])
      .then(([s, p]) => {
        setSeance(s);
        setProfil(p);
      })
      .catch((e) => setErreur(messageErreur(e)));
  }, [id]);

  if (erreur) return <MessageErreur>{erreur}</MessageErreur>;
  if (!seance || !profil) return <Chargement />;

  const heures = horaires(seance.heure, seance.blocs);
  const presents = seance.presences.filter((p) => p.saisi && p.statut === "present").length;
  const parties = Object.keys(PARTIES) as Partie[];
  const educateur = `${profil.prenom} ${profil.nom}`.trim();
  // Matériel : celui de la séance + celui de chaque exercice, sans doublon.
  const materiel = [seance.materiel, ...seance.blocs.map((b) => b.materiel ?? "")]
    .map((m) => m.trim())
    .filter((m, i, t) => m && t.indexOf(m) === i)
    .join(" · ");

  return (
    <div className="space-y-4">
      <div className="space-y-3 print:hidden">
        <TitrePage retour={`/seances/${id}`}>Fiche de séance</TitrePage>
        <Bouton onClick={() => window.print()}><Printer aria-hidden /> Imprimer ou enregistrer en PDF</Bouton>
        <p className="text-sm text-doux">Astuce : dans la fenêtre d&apos;impression, choisis « Enregistrer en PDF ».</p>
      </div>

      <article className="space-y-4 rounded-lg border border-bord bg-surface p-4 text-[15px] leading-snug print:border-0 print:p-0">
        <header className="border-b-2 border-orange pb-2">
          <h1 className="text-2xl font-bold">Fiche de séance — {seance.equipe_nom}</h1>
          <p className="first-letter:uppercase">
            {dateLongue(seance.date)}
            {seance.heure && ` · ${seance.heure}`}
            {seance.lieu && ` · ${seance.lieu}`} · {dureeTotale(seance.blocs)} min
          </p>
        </header>

        <section className="grid gap-1 sm:grid-cols-2 print:grid-cols-2">
          <Ligne titre="Structure" texte={profil.club} />
          <Ligne titre="Éducateur" texte={educateur} />
          <Ligne
            titre="Public"
            texte={`${seance.equipe_categorie}, ${seance.presences.length} joueur${seance.presences.length > 1 ? "s" : ""}${
              presents ? ` (${presents} présent${presents > 1 ? "s" : ""})` : ""
            }`}
          />
          <Ligne titre="Thème" texte={seance.theme} />
        </section>

        <section className="space-y-1">
          <Ligne titre="Objectif de la séance" texte={seance.objectif || "À compléter"} />
          <Ligne titre="Matériel" texte={materiel} />
          <Ligne titre="Sécurité" texte={seance.securite} />
        </section>

        {parties.map((partie) => {
          const blocs = seance.blocs.map((b, i) => ({ b, i })).filter(({ b }) => b.partie === partie);
          if (blocs.length === 0) return null;
          return (
            <section key={partie} className="space-y-2">
              <h2 className="bg-nuit px-2 py-1 text-lg font-bold text-white print:bg-transparent print:px-0 print:text-black print:underline">
                {PARTIES[partie]} — {dureeTotale(blocs.map(({ b }) => b))} min
              </h2>
              {blocs.map(({ b, i }) => (
                <div key={i} className="fiche-bloc space-y-1 border-l-4 border-orange pl-3">
                  <p className="font-bold">
                    {heures[i] && `${heures[i]} · `}
                    {b.titre} ({b.duree_min} min)
                  </p>
                  <Ligne titre="Objectif" texte={b.objectif} />
                  <Ligne titre="Organisation" texte={b.organisation} />
                  <Ligne titre="Consignes" texte={b.consignes} />
                  <Ligne titre="Critères de réussite" texte={b.criteres_reussite} />
                  <Ligne titre="Pour simplifier" texte={b.plus_facile} />
                  <Ligne titre="Pour compliquer" texte={b.plus_dur} />
                  <Ligne titre="Sécurité" texte={b.securite} />
                  <Ligne titre="Adaptations" texte={b.adaptations} />
                  <Ligne titre="Note du jour" texte={b.notes} />
                </div>
              ))}
            </section>
          );
        })}

        <section className="fiche-bloc space-y-1 border-t-2 border-bord pt-2">
          <h2 className="text-lg font-bold">Bilan</h2>
          {seance.bilan ? (
            <p className="whitespace-pre-line">{seance.bilan}</p>
          ) : (
            <div className="h-28 rounded border border-dashed border-bord" aria-label="Espace pour écrire le bilan" />
          )}
        </section>
      </article>
    </div>
  );
}

export default function PageFiche() {
  const { id } = useParams<{ id: string }>();
  return (
    <Protege>
      <Fiche id={id} />
    </Protege>
  );
}
