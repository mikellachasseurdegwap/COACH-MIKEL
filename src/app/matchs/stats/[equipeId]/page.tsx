"use client";
// =====================================================================
// Stats de la saison d'une équipe :
// bilan, moyennes des joueurs (par match, total, sur 40 min), stats
// avancées, évolution match après match, carte des tirs de la saison,
// comparateur de joueurs et comparateur de matchs.
// =====================================================================
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { Protege } from "@/components/Session";
import { Courbe } from "@/components/matchs/Courbe";
import { TableauStats, type Mode } from "@/components/matchs/TableauStats";
import { Terrain } from "@/components/matchs/Terrain";
import { Carte, Chargement, MessageErreur, Selecteur, TitrePage } from "@/components/ui";
import { lireSaison, nomJoueur, type Saison } from "@/lib/donnees-matchs";
import { TIRS, ZONES_TIR, messageErreurMatch, type ZoneTir } from "@/lib/regles-matchs";
import {
  adresseParZone,
  bilanSaison,
  calculerMatch,
  evaluation,
  moyenne,
  pourcentage,
  rebonds,
  scoreFinal,
  statsAvancees,
  type LigneStats,
} from "@/lib/stats-matchs";

const MODES: { cle: Mode; texte: string }[] = [
  { cle: "moyenne", texte: "Par match" },
  { cle: "total", texte: "Total" },
  { cle: "sur40", texte: "Sur 40 min" },
];

/** "12/12" (jour/mois) pour l'axe des courbes. */
const jourMois = (jour: string) => `${jour.slice(8, 10)}/${jour.slice(5, 7)}`;

function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-bold">{titre}</h2>
      {children}
    </section>
  );
}

/** Une ligne du comparateur : la meilleure valeur est mise en avant. */
function LigneCompare({
  titre,
  a,
  b,
  plusPetitMieux = false,
  unite = "",
}: {
  titre: string;
  a: number | null;
  b: number | null;
  plusPetitMieux?: boolean;
  unite?: string;
}) {
  const meilleurA = a !== null && b !== null && a !== b && (plusPetitMieux ? a < b : a > b);
  const meilleurB = a !== null && b !== null && a !== b && !meilleurA;
  const cellule = (v: number | null, meilleur: boolean) => (
    <td className={`px-2 py-2 text-center tabular-nums ${meilleur ? "font-extrabold text-orange" : ""}`}>
      {v === null ? "–" : `${v}${unite}`}
    </td>
  );
  return (
    <tr className="border-t border-bord">
      {cellule(a, meilleurA)}
      <th scope="row" className="px-2 py-2 text-center text-sm font-semibold text-doux">
        {titre}
      </th>
      {cellule(b, meilleurB)}
    </tr>
  );
}

function StatsSaison({ equipeId }: { equipeId: string }) {
  const [saison, setSaison] = useState<Saison | null>(null);
  const [erreur, setErreur] = useState("");
  const [mode, setMode] = useState<Mode>("moyenne");
  const [joueurCourbe, setJoueurCourbe] = useState("");
  const [joueurCarte, setJoueurCarte] = useState("");
  const [cmpJ, setCmpJ] = useState<[string, string]>(["", ""]);
  const [cmpM, setCmpM] = useState<[string, string]>(["", ""]);

  useEffect(() => {
    lireSaison(equipeId)
      .then(setSaison)
      .catch((e) => setErreur(messageErreurMatch(e)));
  }, [equipeId]);

  const bilan = useMemo(() => (saison ? bilanSaison(saison.matchs) : null), [saison]);

  if (!saison || !bilan) return erreur ? <MessageErreur>{erreur}</MessageErreur> : <Chargement />;

  const parId = new Map(saison.joueurs.map((j) => [j.id, j]));
  const joueursTries = [...bilan.joueurs].sort(
    (a, b) => (parId.get(a.joueur_id)?.numero ?? 999) - (parId.get(b.joueur_id)?.numero ?? 999),
  );
  const ligneAffichee = (total: LigneStats, n: number) => (mode === "moyenne" ? moyenne(total, n) : total);

  const lignes = joueursTries.map((b) => ({
    cle: b.joueur_id,
    nom: nomJoueur(parId.get(b.joueur_id)),
    lien: `/joueurs/${b.joueur_id}`,
    matchs: b.matchs,
    ligne: ligneAffichee(b.total, b.matchs),
  }));
  const totalEquipe = {
    cle: "equipe",
    nom: "Équipe",
    matchs: bilan.matchsAvecStats,
    ligne: ligneAffichee(bilan.equipe, bilan.matchsAvecStats),
  };
  const avancees = statsAvancees(bilan.equipe, bilan.ptsEncaissesDirect);
  const n = bilan.matchsAvecScore;

  // Matchs avec stats en direct (pour la courbe d'un joueur et le comparateur de matchs).
  const matchsStats = saison.matchs.filter((m) => m.actions.length > 0);

  // Courbe d'un joueur
  const bj = bilan.joueurs.find((b) => b.joueur_id === joueurCourbe);

  // Carte des tirs de la saison
  const toutesActions = matchsStats.flatMap((m) => m.actions);
  const tirs = toutesActions
    .filter((a) => TIRS.includes(a.type) && a.x !== null && a.y !== null && (!joueurCarte || a.joueur_id === joueurCarte))
    .map((a) => ({ id: a.id, x: a.x as number, y: a.y as number, reussi: a.type.endsWith("_reussi") }));
  const zones = adresseParZone(toutesActions, joueurCarte || undefined);

  // Comparateur de joueurs : moyennes par match.
  const moyJ = cmpJ.map((jid) => {
    const b = bilan.joueurs.find((x) => x.joueur_id === jid);
    return b ? { b, m: moyenne(b.total, b.matchs) } : null;
  });
  const valJ = (i: number, f: (m: LigneStats, total: LigneStats) => number | null) => {
    const x = moyJ[i];
    return x ? f(x.m, x.b.total) : null;
  };

  // Comparateur de matchs : stats d'équipe de chaque match.
  const statsM = cmpM.map((mid) => {
    const m = matchsStats.find((x) => x.id === mid);
    if (!m) return null;
    const r = calculerMatch(m.actions, m);
    return { m, r, av: statsAvancees(r.equipe, r.eux), score: scoreFinal(m, { nous: r.nous, eux: r.eux, nbActions: m.actions.length }) };
  });
  const valM = (i: number, f: (x: NonNullable<(typeof statsM)[number]>) => number | null) => {
    const x = statsM[i];
    return x ? f(x) : null;
  };

  return (
    <div className="space-y-6">
      <TitrePage retour="/matchs">Stats {saison.equipe.nom}</TitrePage>
      <p className="-mt-5 text-doux">Saison {saison.equipe.saison}</p>

      {/* ---- Bilan ---- */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <Carte>
          <p className="text-3xl font-extrabold text-green-600">{bilan.victoires}</p>
          <p className="text-sm text-doux">Victoires</p>
        </Carte>
        <Carte>
          <p className="text-3xl font-extrabold text-danger">{bilan.defaites}</p>
          <p className="text-sm text-doux">Défaites</p>
        </Carte>
        <Carte>
          <p className="text-3xl font-extrabold">{saison.matchs.length}</p>
          <p className="text-sm text-doux">Matchs{bilan.nuls > 0 ? ` · ${bilan.nuls} nul(s)` : ""}</p>
        </Carte>
        <Carte className="col-span-3">
          <p className="text-sm text-doux">Moyenne par match ({n} avec score)</p>
          <p className="text-2xl font-extrabold tabular-nums">
            {n ? `${(bilan.ptsMarques / n).toFixed(1)} marqués · ${(bilan.ptsEncaisses / n).toFixed(1)} encaissés` : "–"}
          </p>
        </Carte>
      </div>

      {bilan.matchsAvecStats === 0 && (
        <p className="rounded-xl bg-orange/15 p-3">
          Pas encore de stats en direct. Ouvre un match et touche « Prendre les stats en direct » pour remplir cette page.
        </p>
      )}

      {/* ---- Joueurs ---- */}
      {bilan.joueurs.length > 0 && (
        <Section titre="Joueurs">
          <div className="flex gap-2" role="tablist" aria-label="Affichage">
            {MODES.map((m) => (
              <button
                key={m.cle}
                role="tab"
                aria-selected={mode === m.cle}
                onClick={() => setMode(m.cle)}
                className={`min-h-12 flex-1 rounded-full font-bold ${mode === m.cle ? "bg-nuit text-white" : "border-2 border-bord bg-surface"}`}
              >
                {m.texte}
              </button>
            ))}
          </div>
          <TableauStats lignes={lignes} total={totalEquipe} mode={mode} />
          <p className="text-xs text-doux">
            MJ = matchs joués. « Sur 40 min » : ce que ferait le joueur s&apos;il jouait 40 minutes (utile pour comparer
            titulaires et remplaçants).
          </p>
        </Section>
      )}

      {/* ---- Stats avancées ---- */}
      {bilan.matchsAvecStats > 0 && (
        <Section titre="Stats avancées de l'équipe">
          <div className="grid grid-cols-2 gap-2 text-center">
            {[
              ["Adresse effective", avancees.efg, "%"],
              ["Balles perdues / 100 poss.", avancees.tov, "%"],
              ["Rebonds off. par match", Math.round((bilan.equipe.ro / bilan.matchsAvecStats) * 10) / 10, ""],
              ["Lancers / 100 tirs", avancees.ftr, ""],
              ["Rating offensif", avancees.ratingOff, ""],
              ["Rating défensif", avancees.ratingDef, ""],
              ["Rating net", avancees.ratingNet, ""],
              ["Adresse réelle", avancees.ts, "%"],
            ].map(([titre, valeur, unite]) => (
              <div key={titre as string} className="rounded-xl border border-bord p-3">
                <p className="text-sm text-doux">{titre}</p>
                <p className="text-2xl font-extrabold tabular-nums">{valeur === null ? "–" : `${valeur}${unite}`}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-doux">Rating = points pour 100 possessions. Un rating net positif : l&apos;équipe marque plus qu&apos;elle n&apos;encaisse.</p>
        </Section>
      )}

      {/* ---- Évolution ---- */}
      <Section titre="Évolution du score">
        <Carte>
          <Courbe
            etiquettes={bilan.evolution.map((e) => jourMois(e.jour))}
            series={[
              { nom: "Marqués", couleur: "#16a34a", valeurs: bilan.evolution.map((e) => e.nous) },
              { nom: "Encaissés", couleur: "#dc2626", valeurs: bilan.evolution.map((e) => e.eux) },
            ]}
          />
        </Carte>
      </Section>

      {bilan.joueurs.length > 0 && (
        <Section titre="Évolution d'un joueur">
          <Selecteur label="Joueur" value={joueurCourbe} onChange={(e) => setJoueurCourbe(e.target.value)}>
            <option value="">Choisis un joueur</option>
            {joueursTries.map((b) => (
              <option key={b.joueur_id} value={b.joueur_id}>
                {nomJoueur(parId.get(b.joueur_id))}
              </option>
            ))}
          </Selecteur>
          {bj && (
            <Carte>
              <Courbe
                etiquettes={bj.parMatch.map((p) => jourMois(p.jour))}
                series={[
                  { nom: "Points", couleur: "#f26b1d", valeurs: bj.parMatch.map((p) => p.ligne.pts) },
                  { nom: "Évaluation", couleur: "#2563eb", valeurs: bj.parMatch.map((p) => p.eval) },
                ]}
              />
            </Carte>
          )}
        </Section>
      )}

      {/* ---- Carte des tirs de la saison ---- */}
      {bilan.matchsAvecStats > 0 && (
        <Section titre="Carte des tirs de la saison">
          <Selecteur label="Joueur" value={joueurCarte} onChange={(e) => setJoueurCarte(e.target.value)}>
            <option value="">Toute l&apos;équipe</option>
            {joueursTries.map((b) => (
              <option key={b.joueur_id} value={b.joueur_id}>
                {nomJoueur(parId.get(b.joueur_id))}
              </option>
            ))}
          </Selecteur>
          <Terrain tirs={tirs} />
          <div className="grid grid-cols-3 gap-2 text-center">
            {(Object.keys(ZONES_TIR) as ZoneTir[]).map((z) => (
              <div key={z} className="rounded-xl border border-bord p-2">
                <p className="text-xs text-doux">{ZONES_TIR[z]}</p>
                <p className="font-bold tabular-nums">
                  {zones[z].reussis}/{zones[z].tentes}
                </p>
                <p className="text-xs text-doux">{pourcentage(zones[z].reussis, zones[z].tentes) ?? "–"}%</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* ---- Comparateur de joueurs ---- */}
      {bilan.joueurs.length > 1 && (
        <Section titre="Comparer deux joueurs">
          <div className="grid grid-cols-2 gap-2">
            {[0, 1].map((i) => (
              <Selecteur
                key={i}
                label={i === 0 ? "Joueur A" : "Joueur B"}
                value={cmpJ[i]}
                onChange={(e) => setCmpJ((c) => (i === 0 ? [e.target.value, c[1]] : [c[0], e.target.value]))}
              >
                <option value="">Choisis</option>
                {joueursTries.map((b) => (
                  <option key={b.joueur_id} value={b.joueur_id}>
                    {nomJoueur(parId.get(b.joueur_id))}
                  </option>
                ))}
              </Selecteur>
            ))}
          </div>
          {moyJ[0] && moyJ[1] && (
            <div className="overflow-hidden rounded-2xl border border-bord bg-surface">
              <table className="w-full">
                <tbody>
                  <LigneCompare titre="Matchs" a={moyJ[0].b.matchs} b={moyJ[1].b.matchs} />
                  <LigneCompare titre="Minutes / match" a={valJ(0, (m) => Math.round(m.secondes / 6) / 10)} b={valJ(1, (m) => Math.round(m.secondes / 6) / 10)} />
                  <LigneCompare titre="Points" a={valJ(0, (m) => m.pts)} b={valJ(1, (m) => m.pts)} />
                  <LigneCompare titre="Rebonds" a={valJ(0, (m) => Math.round(rebonds(m) * 10) / 10)} b={valJ(1, (m) => Math.round(rebonds(m) * 10) / 10)} />
                  <LigneCompare titre="Passes D" a={valJ(0, (m) => m.pd)} b={valJ(1, (m) => m.pd)} />
                  <LigneCompare titre="Interceptions" a={valJ(0, (m) => m.int)} b={valJ(1, (m) => m.int)} />
                  <LigneCompare titre="Contres" a={valJ(0, (m) => m.ctr)} b={valJ(1, (m) => m.ctr)} />
                  <LigneCompare titre="Balles perdues" plusPetitMieux a={valJ(0, (m) => m.bp)} b={valJ(1, (m) => m.bp)} />
                  <LigneCompare titre="2 pts" unite="%" a={valJ(0, (_m, t) => pourcentage(t.t2r, t.t2t))} b={valJ(1, (_m, t) => pourcentage(t.t2r, t.t2t))} />
                  <LigneCompare titre="3 pts" unite="%" a={valJ(0, (_m, t) => pourcentage(t.t3r, t.t3t))} b={valJ(1, (_m, t) => pourcentage(t.t3r, t.t3t))} />
                  <LigneCompare titre="Lancers francs" unite="%" a={valJ(0, (_m, t) => pourcentage(t.lfr, t.lft))} b={valJ(1, (_m, t) => pourcentage(t.lfr, t.lft))} />
                  <LigneCompare titre="+/- / match" a={valJ(0, (m) => m.plusMoins)} b={valJ(1, (m) => m.plusMoins)} />
                  <LigneCompare titre="Évaluation" a={valJ(0, (_m, t) => Math.round((evaluation(t) / moyJ[0]!.b.matchs) * 10) / 10)} b={valJ(1, (_m, t) => Math.round((evaluation(t) / moyJ[1]!.b.matchs) * 10) / 10)} />
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {/* ---- Comparateur de matchs ---- */}
      {matchsStats.length > 1 && (
        <Section titre="Comparer deux matchs">
          <div className="grid grid-cols-2 gap-2">
            {[0, 1].map((i) => (
              <Selecteur
                key={i}
                label={i === 0 ? "Match A" : "Match B"}
                value={cmpM[i]}
                onChange={(e) => setCmpM((c) => (i === 0 ? [e.target.value, c[1]] : [c[0], e.target.value]))}
              >
                <option value="">Choisis</option>
                {matchsStats.map((m) => (
                  <option key={m.id} value={m.id}>
                    {jourMois(m.jour)} {m.adversaire}
                  </option>
                ))}
              </Selecteur>
            ))}
          </div>
          {statsM[0] && statsM[1] && (
            <div className="overflow-hidden rounded-2xl border border-bord bg-surface">
              <table className="w-full">
                <tbody>
                  <LigneCompare titre="Points marqués" a={valM(0, (x) => x.score?.nous ?? null)} b={valM(1, (x) => x.score?.nous ?? null)} />
                  <LigneCompare titre="Points encaissés" plusPetitMieux a={valM(0, (x) => x.score?.eux ?? null)} b={valM(1, (x) => x.score?.eux ?? null)} />
                  <LigneCompare titre="Tirs" unite="%" a={valM(0, (x) => pourcentage(x.r.equipe.t2r + x.r.equipe.t3r, x.r.equipe.t2t + x.r.equipe.t3t))} b={valM(1, (x) => pourcentage(x.r.equipe.t2r + x.r.equipe.t3r, x.r.equipe.t2t + x.r.equipe.t3t))} />
                  <LigneCompare titre="Adresse effective" unite="%" a={valM(0, (x) => x.av.efg)} b={valM(1, (x) => x.av.efg)} />
                  <LigneCompare titre="Rebonds" a={valM(0, (x) => rebonds(x.r.equipe))} b={valM(1, (x) => rebonds(x.r.equipe))} />
                  <LigneCompare titre="Rebonds off." a={valM(0, (x) => x.r.equipe.ro)} b={valM(1, (x) => x.r.equipe.ro)} />
                  <LigneCompare titre="Passes D" a={valM(0, (x) => x.r.equipe.pd)} b={valM(1, (x) => x.r.equipe.pd)} />
                  <LigneCompare titre="Interceptions" a={valM(0, (x) => x.r.equipe.int)} b={valM(1, (x) => x.r.equipe.int)} />
                  <LigneCompare titre="Balles perdues" plusPetitMieux a={valM(0, (x) => x.r.equipe.bp)} b={valM(1, (x) => x.r.equipe.bp)} />
                  <LigneCompare titre="Fautes" plusPetitMieux a={valM(0, (x) => x.r.equipe.fautes)} b={valM(1, (x) => x.r.equipe.fautes)} />
                  <LigneCompare titre="Rating offensif" a={valM(0, (x) => x.av.ratingOff)} b={valM(1, (x) => x.av.ratingOff)} />
                  <LigneCompare titre="Rating défensif" plusPetitMieux a={valM(0, (x) => x.av.ratingDef)} b={valM(1, (x) => x.av.ratingDef)} />
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}
    </div>
  );
}

export default function PageStatsSaison() {
  const { equipeId } = useParams<{ equipeId: string }>();
  return (
    <Protege>
      <StatsSaison equipeId={equipeId} />
    </Protege>
  );
}
