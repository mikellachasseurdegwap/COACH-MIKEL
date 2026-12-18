"use client";
// =====================================================================
// Tableau de stats (feuille de stats d'un match, ou moyennes de la saison).
// Défile de côté sur téléphone ; la colonne du joueur reste visible.
// =====================================================================
import Link from "next/link";
import { evaluation, pourcentage, rebonds, sur40, type LigneStats } from "@/lib/stats-matchs";

export type LigneTableau = {
  cle: string;
  nom: string;
  lien?: string;
  ligne: LigneStats;
  /** Nombre de matchs (affiché si donné). */
  matchs?: number;
};

/** Façon d'afficher les chiffres : total, moyenne par match, ou ramenés à 40 minutes. */
export type Mode = "total" | "moyenne" | "sur40";

function minutes(secondes: number): string {
  if (secondes <= 0) return "–";
  const m = Math.floor(secondes / 60);
  const s = Math.round(secondes % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** "3/7" + pourcentage en dessous. */
function Tir({ r, t }: { r: number; t: number }) {
  const p = pourcentage(r, t);
  return (
    <span className="whitespace-nowrap">
      {Number.isInteger(r) ? r : r.toFixed(1)}/{Number.isInteger(t) ? t : t.toFixed(1)}
      {p !== null && <span className="block text-xs text-doux">{p}%</span>}
    </span>
  );
}

export function TableauStats({
  lignes,
  total,
  mode = "total",
}: {
  lignes: LigneTableau[];
  total?: LigneTableau;
  mode?: Mode;
}) {
  const afficherMatchs = lignes.some((l) => l.matchs !== undefined);

  /** Valeur d'une case selon le mode (sur 40 min : on divise par le temps de jeu). */
  function v(l: LigneTableau, valeur: number): string {
    if (mode === "sur40") {
      const r = sur40(valeur, l.ligne.secondes);
      return r === null ? "–" : String(r);
    }
    return Number.isInteger(valeur) ? String(valeur) : valeur.toFixed(1);
  }

  function rangee(l: LigneTableau, gras = false) {
    const s = l.ligne;
    return (
      <tr key={l.cle} className={`border-t border-bord ${gras ? "font-bold" : ""}`}>
        <th scope="row" className="sticky left-0 z-[1] bg-surface px-2 py-2 text-left font-semibold">
          {l.lien ? (
            <Link href={l.lien} className="underline decoration-orange underline-offset-2">
              {l.nom}
            </Link>
          ) : (
            l.nom
          )}
        </th>
        {afficherMatchs && <td>{l.matchs ?? ""}</td>}
        <td>{minutes(s.secondes)}</td>
        <td className="font-bold">{v(l, s.pts)}</td>
        <td><Tir r={s.t2r} t={s.t2t} /></td>
        <td><Tir r={s.t3r} t={s.t3t} /></td>
        <td><Tir r={s.lfr} t={s.lft} /></td>
        <td>{v(l, s.ro)}</td>
        <td>{v(l, s.rd)}</td>
        <td className="font-semibold">{v(l, rebonds(s))}</td>
        <td>{v(l, s.pd)}</td>
        <td>{v(l, s.int)}</td>
        <td>{v(l, s.ctr)}</td>
        <td>{v(l, s.bp)}</td>
        <td>{v(l, s.fautes)}</td>
        <td className={s.plusMoins > 0 ? "text-green-600" : s.plusMoins < 0 ? "text-danger" : ""}>
          {s.plusMoins > 0 ? "+" : ""}
          {Number.isInteger(s.plusMoins) ? s.plusMoins : s.plusMoins.toFixed(1)}
        </td>
        <td className="font-semibold">{v(l, evaluation(s))}</td>
      </tr>
    );
  }

  const entetes = [
    ...(afficherMatchs ? [["MJ", "Matchs joués"]] : []),
    ["Min", "Minutes jouées"],
    ["Pts", "Points"],
    ["2 pts", "Tirs à 2 points"],
    ["3 pts", "Tirs à 3 points"],
    ["LF", "Lancers francs"],
    ["RO", "Rebonds offensifs"],
    ["RD", "Rebonds défensifs"],
    ["Reb", "Rebonds"],
    ["PD", "Passes décisives"],
    ["Int", "Interceptions"],
    ["Ctr", "Contres"],
    ["BP", "Balles perdues"],
    ["F", "Fautes"],
    ["+/-", "Écart de score quand le joueur est sur le terrain"],
    ["Éval", "Évaluation"],
  ];

  return (
    <div className="overflow-x-auto rounded-2xl border border-bord bg-surface">
      <table className="w-full text-center text-sm tabular-nums [&_td]:px-2 [&_td]:py-2">
        <thead className="text-xs text-doux">
          <tr>
            <th className="sticky left-0 z-[1] bg-surface px-2 py-2 text-left">Joueur</th>
            {entetes.map(([court, long]) => (
              <th key={court} title={long} className="px-2 py-2 whitespace-nowrap">
                {court}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => rangee(l))}
          {total && rangee(total, true)}
        </tbody>
      </table>
    </div>
  );
}
