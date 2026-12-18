"use client";
// =====================================================================
// Montage d'une fiche : la page s'affiche comme sur la feuille. On ajoute
// des cases, on appuie sur une case pour la régler, puis on imprime
// (ou « Enregistrer en PDF »). Tout est enregistré tout seul.
// =====================================================================
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { PageFiche, type Sources } from "@/components/fiches/PageFiche";
import { PanneauCase } from "@/components/fiches/PanneauCase";
import {
  Bouton,
  Champ,
  Chargement,
  MessageErreur,
  Selecteur,
  TitrePage,
} from "@/components/ui";
import {
  dupliquerFiche,
  lireFiche,
  modifierFiche,
  supprimerFiche,
} from "@/lib/donnees-fiches";
import { lirePlay, listerPlays, type ResumePlay } from "@/lib/donnees-plays";
import { listerExercices, type Exercice } from "@/lib/donnees-seances";
import { messageErreur } from "@/lib/regles";
import {
  deplacer,
  dupliquerCase,
  FORMATS,
  modifierCase,
  nouvelleCase,
  retirerCase,
  taillePage,
  TYPES_CASE,
  type Case,
  type FormatPage,
  type Orientation,
  type SaisieFiche,
  type TypeCase,
} from "@/lib/regles-fiches";
import { lireContenu } from "@/lib/regles-plays";
import { Copy, Plus, Printer, Search, Trash2 } from "lucide-react";

type Etat = "enregistre" | "en_cours" | "attente" | "erreur";

function Editeur({ id }: { id: string }) {
  const router = useRouter();
  const [fiche, setFiche] = useState<SaisieFiche | null>(null);
  const [exercices, setExercices] = useState<Exercice[]>([]);
  const [plays, setPlays] = useState<ResumePlay[]>([]);
  const [playsCharges, setPlaysCharges] = useState<Sources["plays"]>(new Map());
  const [selection, setSelection] = useState<string | null>(null);
  const [ajout, setAjout] = useState(false);
  const [reglages, setReglages] = useState(false);
  const [erreur, setErreur] = useState("");
  const [etat, setEtat] = useState<Etat>("enregistre");
  const [zoom, setZoom] = useState(false);
  const premier = useRef(true);

  // La case choisie remonte en haut de l'écran, au-dessus du panneau de réglage.
  useEffect(() => {
    if (selection)
      document
        .querySelector(`[data-case="${selection}"]`)
        ?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [selection]);

  // Chargement : la fiche, la bibliothèque et la liste des plays.
  useEffect(() => {
    lireFiche(id)
      .then((f) =>
        setFiche({
          titre: f.titre,
          format: f.format,
          orientation: f.orientation,
          equipe_id: f.equipe_id,
          seance_id: f.seance_id,
          cases: f.cases,
        }),
      )
      .catch((e) => setErreur(messageErreur(e)));
    listerExercices()
      .then(setExercices)
      .catch(() => {});
    listerPlays()
      .then(setPlays)
      .catch(() => {});
  }, [id]);

  // Les plays utilisés dans la fiche : on charge leur dessin (une fois chacun).
  const idsPlays = useMemo(
    () => [
      ...new Set(
        (fiche?.cases ?? [])
          .filter((c) => c.type === "play" && c.lien_id)
          .map((c) => c.lien_id!),
      ),
    ],
    [fiche],
  );
  useEffect(() => {
    for (const pid of idsPlays) {
      if (playsCharges.has(pid)) continue;
      lirePlay(pid)
        .then((p) => {
          const contenu = lireContenu(p.contenu, p.terrain);
          if (contenu)
            setPlaysCharges((m) =>
              new Map(m).set(pid, {
                titre: p.titre,
                terrain: p.terrain,
                contenu,
              }),
            );
        })
        .catch(() => {});
    }
  }, [idsPlays, playsCharges]);

  // Enregistrement automatique, 0,7 s après le dernier changement.
  useEffect(() => {
    if (!fiche) return;
    if (premier.current) {
      premier.current = false;
      return;
    }
    setEtat("attente");
    const minuteur = setTimeout(async () => {
      setEtat("en_cours");
      try {
        await modifierFiche(id, {
          ...fiche,
          titre: fiche.titre.trim() || "Sans titre",
        });
        setEtat("enregistre");
      } catch (e) {
        setEtat("erreur");
        setErreur(messageErreur(e));
      }
    }, 700);
    return () => clearTimeout(minuteur);
  }, [fiche, id]);

  const sources: Sources = useMemo(
    () => ({
      exercices: new Map(exercices.map((e) => [e.id, e])),
      plays: playsCharges,
    }),
    [exercices, playsCharges],
  );

  const changerCases = useCallback((f: (cases: Case[]) => Case[]) => {
    setFiche((x) => (x ? { ...x, cases: f(x.cases) } : x));
  }, []);

  function ajouter(type: TypeCase) {
    const c = nouvelleCase(type);
    changerCases((cases) => {
      // Ajoutée sous la case choisie, sinon à la fin.
      const i = selection ? cases.findIndex((x) => x.id === selection) : -1;
      return i < 0
        ? [...cases, c]
        : [...cases.slice(0, i + 1), c, ...cases.slice(i + 1)];
    });
    setAjout(false);
    setSelection(c.id);
  }

  if (!fiche) {
    return erreur ? (
      <div className="space-y-4">
        <TitrePage retour="/fiches">Fiche introuvable</TitrePage>
        <MessageErreur>{erreur}</MessageErreur>
      </div>
    ) : (
      <Chargement />
    );
  }

  const index = fiche.cases.findIndex((c) => c.id === selection);
  const choisie = index >= 0 ? fiche.cases[index] : null;
  const t = taillePage(fiche.format, fiche.orientation);
  const TEXTE_ETAT: Record<Etat, string> = {
    enregistre: "Enregistré",
    en_cours: "Enregistrement…",
    attente: "…",
    erreur: "Pas enregistré",
  };

  return (
    <div className="space-y-3">
      {/* Taille de la feuille à l'impression */}
      <style>{`@media print { @page { size: ${t.largeur}mm ${t.hauteur}mm; margin: 0; } }`}</style>

      <div className="space-y-3 print:hidden">
        <TitrePage retour="/fiches">{fiche.titre}</TitrePage>
        <MessageErreur>{erreur}</MessageErreur>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-doux" aria-live="polite">
            {TEXTE_ETAT[etat]}
          </span>
          <button
            type="button"
            onClick={() => setReglages((r) => !r)}
            className="min-h-12 rounded-md px-3 font-bold underline"
          >
            {reglages ? "Fermer les réglages" : "Titre, format…"}
          </button>
        </div>

        {reglages && (
          <div className="space-y-3 rounded-lg border border-bord bg-surface p-4">
            <Champ
              label="Nom de la fiche"
              value={fiche.titre}
              maxLength={120}
              onChange={(e) => setFiche({ ...fiche, titre: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <Selecteur
                label="Format"
                value={fiche.format}
                onChange={(e) =>
                  setFiche({ ...fiche, format: e.target.value as FormatPage })
                }
              >
                {FORMATS.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </Selecteur>
              <Selecteur
                label="Sens"
                value={fiche.orientation}
                onChange={(e) =>
                  setFiche({
                    ...fiche,
                    orientation: e.target.value as Orientation,
                  })
                }
              >
                <option value="portrait">Portrait</option>
                <option value="paysage">Paysage</option>
              </Selecteur>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Bouton
                type="button"
                variante="secondaire"
                onClick={async () => {
                  try {
                    const copie = await dupliquerFiche(id);
                    router.push(`/fiches/${copie.id}`);
                  } catch (e) {
                    setErreur(messageErreur(e));
                  }
                }}
              >
                <Copy aria-hidden /> Copier la fiche
              </Bouton>
              <BoutonConfirmer
                confirmation="Oui, supprimer"
                onConfirmer={async () => {
                  await supprimerFiche(id);
                  router.push("/fiches");
                }}
              >
                <Trash2 aria-hidden size={18} /> Supprimer
              </BoutonConfirmer>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Bouton type="button" onClick={() => setAjout((a) => !a)}>
            <Plus aria-hidden /> Ajouter une case
          </Bouton>
          <Bouton
            type="button"
            variante="secondaire"
            onClick={() => {
              setSelection(null);
              setTimeout(() => window.print(), 50);
            }}
          >
            <Printer aria-hidden size={18} /> Imprimer / PDF
          </Bouton>
        </div>

        {ajout && (
          <div className="grid grid-cols-3 gap-2 rounded-lg border border-bord bg-surface p-3">
            {TYPES_CASE.map((x) => (
              <button
                key={x.type}
                type="button"
                onClick={() => ajouter(x.type)}
                className="flex min-h-20 flex-col items-center justify-center rounded-md border border-bord p-1 text-center hover:border-orange"
              >
                <span aria-hidden className="text-2xl">
                  {x.icone}
                </span>
                <span className="text-sm leading-tight font-bold">{x.nom}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-doux">
            Appuie sur une case pour la modifier, la déplacer ou changer sa
            largeur.
          </p>
          <button
            type="button"
            onClick={() => setZoom((z) => !z)}
            className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-md border border-bord bg-surface px-3 text-sm font-semibold"
          >
            <Search aria-hidden size={18} /> {zoom ? "Page entière" : "Agrandir"}
          </button>
        </div>
      </div>

      <div
        className={`${choisie ? "pb-[60vh]" : ""} ${zoom ? "-mx-4 overflow-x-auto px-4 print:mx-0 print:overflow-visible print:px-0" : ""}`}
      >
        <div className={zoom ? "w-[200%] print:w-full" : ""}>
          <PageFiche
            fiche={fiche}
            sources={sources}
            selection={selection}
            surCase={(cid) => {
              setAjout(false);
              setSelection(cid);
            }}
          />
        </div>
      </div>

      {choisie && (
        <PanneauCase
          key={choisie.id}
          c={choisie}
          exercices={exercices}
          plays={plays}
          changer={(m) =>
            changerCases((cases) => modifierCase(cases, choisie.id, m))
          }
          monter={
            index > 0
              ? () => changerCases((cases) => deplacer(cases, choisie.id, -1))
              : undefined
          }
          descendre={
            index < fiche.cases.length - 1
              ? () => changerCases((cases) => deplacer(cases, choisie.id, 1))
              : undefined
          }
          copier={() =>
            changerCases((cases) => dupliquerCase(cases, choisie.id))
          }
          supprimer={() => {
            changerCases((cases) => retirerCase(cases, choisie.id));
            setSelection(null);
          }}
          fermer={() => setSelection(null)}
        />
      )}
    </div>
  );
}

function PageEditeur() {
  const { id } = useParams<{ id: string }>();
  return <Editeur key={id} id={id} />;
}

export default function Page() {
  return (
    <Protege>
      <PageEditeur />
    </Protege>
  );
}
