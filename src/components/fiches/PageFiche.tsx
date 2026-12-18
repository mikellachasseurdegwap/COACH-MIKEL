"use client";
// =====================================================================
// Affichage d'une fiche, comme sur la feuille : sert à l'écran (aperçu et
// montage) et à l'impression. Les tailles sont en « cqw » (pourcentage de la
// largeur de la page) : la fiche garde la même allure sur un téléphone,
// un ordinateur ou une feuille A4/A5/A3.
// =====================================================================
import { useMemo } from "react";
import type { Exercice } from "@/lib/donnees-seances";
import { canvasDuPlay } from "@/lib/dessin-plays";
import {
  RUBRIQUES_EXERCICE,
  taillePage,
  type Case,
  type SaisieFiche,
} from "@/lib/regles-fiches";
import type { ContenuPlay, Terrain } from "@/lib/regles-plays";

/** Ce dont la page a besoin pour afficher les exercices et les plays liés. */
export type Sources = {
  exercices: Map<string, Exercice>;
  plays: Map<string, { titre: string; terrain: Terrain; contenu: ContenuPlay }>;
};

const COLONNES: Record<number, string> = {
  2: "col-span-2",
  3: "col-span-3",
  4: "col-span-4",
  6: "col-span-6",
};

const TERRAIN_VIDE: ContenuPlay = {
  pions: [],
  depart: {},
  ballon: null,
  etapes: [{ actions: [], note: "" }],
};

/** Image d'un terrain (vide ou avec un play), dessinée une fois puis gardée. */
function ImageTerrain({
  terrain,
  contenu,
  alt,
}: {
  terrain: Terrain;
  contenu: ContenuPlay;
  alt: string;
}) {
  // Dessiné seulement dans le navigateur (le canvas n'existe pas côté serveur).
  const src = useMemo(() => {
    if (typeof document === "undefined") return "";
    try {
      return canvasDuPlay(900, {
        terrain,
        contenu,
        etape: 0,
        t: 0,
        fleches: true,
      }).toDataURL("image/png");
    } catch {
      return "";
    }
  }, [terrain, contenu]);
  if (!src) return <div className="aspect-[15/14] w-full bg-black/5" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- image dessinée dans le téléphone (data URL)
    <img
      src={src}
      alt={alt}
      className="mx-auto block max-h-[60cqw] w-auto max-w-full"
    />
  );
}

function TitreCase({ c }: { c: Case }) {
  if (!c.titre) return null;
  return (
    <p className="mb-[0.6cqw] text-[2.1cqw] font-bold uppercase tracking-wide">
      {c.titre}
    </p>
  );
}

/** Une ligne de texte libre en paragraphes (les retours à la ligne sont gardés). */
const Texte = ({ t }: { t: string }) =>
  t ? <p className="whitespace-pre-wrap">{t}</p> : null;

function ContenuCase({ c, sources }: { c: Case; sources: Sources }) {
  switch (c.type) {
    case "titre":
      return (
        <h2 className="text-[4.2cqw] leading-tight font-extrabold">
          {c.texte || " "}
        </h2>
      );
    case "champ":
      return (
        <p className="flex items-end gap-[1cqw]">
          <span className="font-bold whitespace-nowrap">{c.titre} :</span>
          <span className="min-h-[2.6cqw] flex-1 border-b border-dotted border-black/50">
            {c.texte}
          </span>
        </p>
      );
    case "texte":
      return (
        <>
          <TitreCase c={c} />
          <Texte t={c.texte} />
          {!c.texte && <div className="h-[6cqw]" />}
        </>
      );
    case "liste": {
      const lignes = c.texte.split("\n").filter((l) => l.trim());
      return (
        <>
          <TitreCase c={c} />
          <ul className="space-y-[0.4cqw]">
            {(lignes.length ? lignes : ["", ""]).map((l, i) => (
              <li key={i} className="flex gap-[1cqw]">
                <span aria-hidden>{c.a_cocher ? "☐" : "•"}</span>
                <span className="min-h-[2.4cqw] flex-1">{l}</span>
              </li>
            ))}
          </ul>
        </>
      );
    }
    case "tableau":
      return (
        <>
          <TitreCase c={c} />
          <table className="w-full table-fixed border-collapse">
            <tbody>
              {c.cellules.map((ligne, i) => (
                <tr key={i} className={i === 0 ? "bg-black/10 font-bold" : ""}>
                  {ligne.map((cel, j) => (
                    <td
                      key={j}
                      className="border border-black/50 p-[0.6cqw] align-top whitespace-pre-wrap"
                    >
                      {cel || (i === 0 ? "" : " ")}
                      {i > 0 && !cel && <div className="h-[4cqw]" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      );
    case "exercice": {
      const ex = c.lien_id ? sources.exercices.get(c.lien_id) : undefined;
      if (!ex)
        return (
          <p className="italic opacity-60">
            Choisis un exercice dans ta bibliothèque.
          </p>
        );
      return (
        <>
          <p className="mb-[0.6cqw] text-[2.4cqw] font-bold">
            {c.titre || ex.titre}
          </p>
          <div className="space-y-[0.6cqw]">
            {RUBRIQUES_EXERCICE.filter(
              ([k]) => c.rubriques.includes(k) && ex[k],
            ).map(([k, nom]) => (
              <p key={k} className="whitespace-pre-wrap">
                <span className="font-bold">{nom} : </span>
                {String(ex[k])}
              </p>
            ))}
            {c.texte && (
              <p className="whitespace-pre-wrap">
                <span className="font-bold">Notes : </span>
                {c.texte}
              </p>
            )}
          </div>
        </>
      );
    }
    case "play": {
      const p = c.lien_id ? sources.plays.get(c.lien_id) : undefined;
      if (!p)
        return (
          <p className="italic opacity-60">Choisis un de tes schémas de jeu.</p>
        );
      return (
        <>
          <p className="mb-[0.6cqw] text-[2.1cqw] font-bold">
            {c.titre || p.titre}
          </p>
          <ImageTerrain terrain={p.terrain} contenu={p.contenu} alt={p.titre} />
          <Texte t={c.texte} />
        </>
      );
    }
    case "terrain":
      return (
        <>
          <TitreCase c={c} />
          <ImageTerrain
            terrain={c.terrain}
            contenu={TERRAIN_VIDE}
            alt="Terrain vide"
          />
          <Texte t={c.texte} />
        </>
      );
    case "image":
      return (
        <>
          <TitreCase c={c} />
          {c.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={c.image}
              alt={c.titre || "Image"}
              className="mx-auto block max-h-[80cqw] w-auto max-w-full"
            />
          ) : (
            <p className="italic opacity-60">Ajoute une photo.</p>
          )}
          <Texte t={c.texte} />
        </>
      );
    case "lignes":
      return (
        <>
          <TitreCase c={c} />
          {Array.from({ length: c.nb_lignes }, (_, i) => (
            <div key={i} className="h-[4cqw] border-b border-black/40" />
          ))}
        </>
      );
    case "separateur":
      return (
        <div className="flex items-center gap-[1.5cqw]">
          {c.titre && (
            <span className="text-[2.4cqw] font-extrabold whitespace-nowrap uppercase">
              {c.titre}
            </span>
          )}
          <hr className="flex-1 border-t-[0.35cqw] border-black/70" />
        </div>
      );
  }
}

export function PageFiche({
  fiche,
  sources,
  selection,
  surCase,
}: {
  fiche: SaisieFiche;
  sources: Sources;
  /** Case choisie pendant le montage (encadrée en orange). */
  selection?: string | null;
  /** Appui sur une case (montage). Sans ça, la page est en simple lecture. */
  surCase?: (id: string) => void;
}) {
  const t = taillePage(fiche.format, fiche.orientation);
  return (
    <div className="@container w-full">
      <div
        className="page-fiche grid grid-cols-6 content-start gap-[1.6cqw] bg-white p-[4.5cqw] text-[1.9cqw] leading-snug text-black shadow-md print:min-h-0! print:shadow-none"
        style={{ minHeight: `${(t.hauteur / t.largeur) * 100}cqw` }}
      >
        {fiche.cases.map((c) => {
          const choisie = selection === c.id;
          const classes = [
            COLONNES[c.largeur] ?? "col-span-6",
            c.cadre
              ? "rounded-[0.8cqw] border-[0.25cqw] border-black/60 p-[1.4cqw]"
              : "",
            c.fond ? "bg-black/[0.06]" : "",
            "break-inside-avoid",
            surCase ? "cursor-pointer outline-offset-2" : "",
            choisie
              ? "outline-[3px] outline-orange outline"
              : surCase
                ? "hover:outline-2 hover:outline-dashed hover:outline-orange/60"
                : "",
            "print:outline-none",
          ].join(" ");
          return surCase ? (
            <button
              key={c.id}
              type="button"
              data-case={c.id}
              onClick={() => surCase(c.id)}
              className={`${classes} text-left`}
              aria-pressed={choisie}
            >
              <ContenuCase c={c} sources={sources} />
            </button>
          ) : (
            <div key={c.id} className={classes}>
              <ContenuCase c={c} sources={sources} />
            </div>
          );
        })}
        {fiche.cases.length === 0 && (
          <p className="col-span-6 py-[10cqw] text-center italic opacity-50">
            Page vide : ajoute ta première case.
          </p>
        )}
      </div>
    </div>
  );
}
