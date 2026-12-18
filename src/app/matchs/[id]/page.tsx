"use client";
// =====================================================================
// Fiche d'un match : score, feuille de match (convoqués + cinq de départ),
// feuille de stats, stats avancées, carte des tirs, score à la main,
// notes, modification et suppression.
// =====================================================================
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { FormMatch } from "@/components/matchs/FormMatch";
import { TableauStats } from "@/components/matchs/TableauStats";
import { Terrain } from "@/components/matchs/Terrain";
import { Bouton, BoutonLien, Carte, Champ, Chargement, MessageErreur, Selecteur, TitrePage } from "@/components/ui";
import {
  enregistrerFeuille,
  lireDetailMatch,
  modifierMatch,
  nomJoueur,
  supprimerMatch,
  type DetailMatch,
} from "@/lib/donnees-matchs";
import {
  LIEUX,
  STATUTS_MATCH,
  TIRS,
  ZONES_TIR,
  dateCourte,
  messageErreurMatch,
  nomPeriode,
  saisieDe,
  type LigneFeuille,
  type SaisieMatch,
  type ZoneTir,
} from "@/lib/regles-matchs";
import { adresseParZone, calculerMatch, issue, pourcentage, scoreFinal, statsAvancees } from "@/lib/stats-matchs";
import { Check, ClipboardList, Flag, Pencil, Play, Star } from "lucide-react";

/** Une case de stat avancée avec une explication simple. */
function Indicateur({ titre, valeur, aide, unite = "" }: { titre: string; valeur: number | null; aide: string; unite?: string }) {
  return (
    <div className="rounded-md border border-bord p-3">
      <p className="text-sm text-doux">{titre}</p>
      <p className="text-2xl font-bold tabular-nums">{valeur === null ? "–" : `${valeur}${unite}`}</p>
      <p className="text-xs text-doux">{aide}</p>
    </div>
  );
}

function FicheMatch({ id }: { id: string }) {
  const router = useRouter();
  const [d, setD] = useState<DetailMatch | null | undefined>(undefined);
  const [erreur, setErreur] = useState("");
  const [feuille, setFeuille] = useState<LigneFeuille[]>([]);
  const [feuilleOuverte, setFeuilleOuverte] = useState(false);
  const [feuilleMsg, setFeuilleMsg] = useState("");
  const [reglages, setReglages] = useState(false);
  const [joueurCarte, setJoueurCarte] = useState("");
  const [scoreManuel, setScoreManuel] = useState({ nous: "", eux: "" });
  const [notes, setNotes] = useState("");
  const [enregistre, setEnregistre] = useState("");

  const charger = useCallback(async () => {
    try {
      const detail = await lireDetailMatch(id);
      setD(detail);
      setFeuille(detail.feuille);
      setNotes(detail.match.notes);
      setScoreManuel({ nous: detail.match.score_nous?.toString() ?? "", eux: detail.match.score_eux?.toString() ?? "" });
    } catch (e) {
      setErreur(messageErreurMatch(e));
      setD(null);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement des données au montage
    charger();
  }, [charger]);

  const calcul = useMemo(() => (d ? calculerMatch(d.actions, d.match) : null), [d]);

  if (d === undefined) return <Chargement />;
  if (d === null || !calcul) {
    return (
      <div className="space-y-4">
        <TitrePage retour="/matchs">Match introuvable</TitrePage>
        <MessageErreur>{erreur}</MessageErreur>
      </div>
    );
  }

  const { match, actions, joueurs } = d;
  const parId = new Map(joueurs.map((j) => [j.id, j]));
  const score = scoreFinal(match, { nous: calcul.nous, eux: calcul.eux, nbActions: actions.length });
  const resultat = match.statut === "termine" ? issue(score) : null;
  const avecStats = actions.length > 0;

  /** Enregistre les infos du match (avec un changement). */
  async function sauver(changement: Partial<SaisieMatch>, message = "Enregistré") {
    setErreur("");
    try {
      const saisie = { ...saisieDe(match), ...changement };
      await modifierMatch(id, saisie);
      setD((x) => (x ? { ...x, match: { ...x.match, ...saisie } } : x));
      setEnregistre(message);
      setTimeout(() => setEnregistre(""), 2500);
    } catch (e) {
      setErreur(messageErreurMatch(e));
    }
  }

  // ---- Feuille de match : convoquer / cinq de départ ----
  const convoque = (jid: string) => feuille.find((l) => l.joueur_id === jid);
  function basculerConvoque(jid: string) {
    setFeuille((f) => (convoque(jid) ? f.filter((l) => l.joueur_id !== jid) : [...f, { joueur_id: jid, cinq_depart: false }]));
  }
  function basculerCinq(jid: string) {
    setFeuille((f) => f.map((l) => (l.joueur_id === jid ? { ...l, cinq_depart: !l.cinq_depart } : l)));
  }
  const nbCinq = feuille.filter((l) => l.cinq_depart).length;

  // ---- Lignes du tableau de stats ----
  const idsStats = Object.keys(calcul.joueurs);
  const lignes = idsStats
    .map((jid) => ({ cle: jid, nom: nomJoueur(parId.get(jid)), lien: `/joueurs/${jid}`, ligne: calcul.joueurs[jid], num: parId.get(jid)?.numero ?? 999 }))
    .sort((a, b) => a.num - b.num);
  const avancees = statsAvancees(calcul.equipe, calcul.eux);

  // ---- Carte des tirs ----
  const tirs = actions
    .filter((a) => TIRS.includes(a.type) && a.x !== null && a.y !== null && (!joueurCarte || a.joueur_id === joueurCarte))
    .map((a) => ({ id: a.id, x: a.x as number, y: a.y as number, reussi: a.type.endsWith("_reussi") }));
  const zones = adresseParZone(actions, joueurCarte || undefined);

  return (
    <div className="space-y-5">
      <TitrePage retour="/matchs">{match.adversaire}</TitrePage>
      <p className="-mt-4 text-doux">
        {dateCourte(match.jour, match.heure)} · {LIEUX[match.lieu]}
        {match.competition ? ` · ${match.competition}` : ""}
      </p>
      <MessageErreur>{erreur}</MessageErreur>
      {enregistre && <p className="rounded-md bg-succes/10 p-3 font-semibold text-succes">{enregistre}</p>}

      {/* ---- Score ---- */}
      <Carte className="text-center">
        <p className="text-sm font-semibold text-doux">
          {STATUTS_MATCH[match.statut]}
          {resultat === "victoire" ? " · Victoire" : resultat === "defaite" ? " · Défaite" : resultat === "nul" ? " · Match nul" : ""}
        </p>
        <p className="font-display text-6xl leading-tight font-bold tabular-nums">{score ? `${score.nous} - ${score.eux}` : "– - –"}</p>
        <p className="text-sm text-doux">Nous - {match.adversaire}</p>
        {calcul.parPeriode.length > 0 && (
          <div className="mt-3 overflow-x-auto">
            <table className="mx-auto text-sm tabular-nums [&_td]:px-2 [&_th]:px-2">
              <thead className="text-doux">
                <tr>
                  <th />
                  {calcul.parPeriode.map((_, i) => (
                    <th key={i}>{nomPeriode(i + 1, match.nb_periodes)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th className="text-left">Nous</th>
                  {calcul.parPeriode.map((p, i) => (
                    <td key={i}>{p.nous}</td>
                  ))}
                </tr>
                <tr>
                  <th className="text-left">Eux</th>
                  {calcul.parPeriode.map((p, i) => (
                    <td key={i}>{p.eux}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Carte>

      <BoutonLien href={`/matchs/${id}/direct`}>
        {match.statut === "termine" ? (
          <>
            <Pencil aria-hidden /> Corriger les stats
          </>
        ) : (
          <>
            <Play aria-hidden /> {avecStats ? "Reprendre les stats en direct" : "Prendre les stats en direct"}
          </>
        )}
      </BoutonLien>

      {/* ---- Feuille de match ---- */}
      {feuilleOuverte ? (
        <Carte className="space-y-3">
          <h2 className="text-lg font-bold">Feuille de match</h2>
          <p className="text-sm text-doux">
            Coche les joueurs convoqués. L’étoile = dans le cinq de départ ({nbCinq}/5).
          </p>
          {joueurs.length === 0 && <p className="text-doux">Aucun joueur dans l&apos;équipe.</p>}
          <ul className="divide-y divide-bord">
            {joueurs.map((j) => {
              const l = convoque(j.id);
              return (
                <li key={j.id} className="flex items-center gap-2 py-1">
                  <button
                    onClick={() => basculerConvoque(j.id)}
                    aria-pressed={Boolean(l)}
                    className="flex min-h-12 flex-1 items-center gap-3 rounded-md px-2 text-left"
                  >
                    <span className={`flex h-7 w-7 items-center justify-center rounded-md border-2 ${l ? "border-orange bg-orange text-nuit" : "border-bord"}`}>
                      {l ? <Check aria-hidden size={18} strokeWidth={3} /> : null}
                    </span>
                    <span className="font-semibold">{nomJoueur(j)}</span>
                  </button>
                  {l && (
                    <button
                      onClick={() => basculerCinq(j.id)}
                      aria-pressed={l.cinq_depart}
                      aria-label="Cinq de départ"
                      className={`flex h-12 w-12 items-center justify-center rounded-md ${l.cinq_depart ? "text-orange" : "text-doux/40"}`}
                    >
                      <Star aria-hidden size={24} className={l.cinq_depart ? "fill-orange" : ""} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {nbCinq > 5 && <p className="text-sm font-semibold text-danger">Plus de 5 joueurs dans le cinq de départ.</p>}
          <MessageErreur>{feuilleMsg}</MessageErreur>
          <Bouton
            onClick={async () => {
              setFeuilleMsg("");
              try {
                await enregistrerFeuille(id, feuille);
                setD({ ...d, feuille });
                setFeuilleOuverte(false);
                setEnregistre("Feuille de match enregistrée");
                setTimeout(() => setEnregistre(""), 2500);
              } catch (e) {
                setFeuilleMsg(messageErreurMatch(e));
              }
            }}
          >
            Enregistrer la feuille ({feuille.length} joueurs)
          </Bouton>
        </Carte>
      ) : (
        <Bouton variante="secondaire" onClick={() => setFeuilleOuverte(true)}>
          <ClipboardList aria-hidden /> Feuille de match ({d.feuille.length} convoqués)
        </Bouton>
      )}

      {/* ---- Stats du match ---- */}
      {avecStats && (
        <>
          <section className="space-y-2">
            <h2 className="text-xl font-bold">Feuille de stats</h2>
            <TableauStats lignes={lignes} total={{ cle: "equipe", nom: "Équipe", ligne: calcul.equipe }} />
            <p className="text-xs text-doux">Touche un en-tête pour voir ce qu&apos;il veut dire. Fais glisser le tableau de côté.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-bold">Stats avancées</h2>
            <div className="grid grid-cols-2 gap-2">
              <Indicateur titre="Adresse effective" valeur={avancees.efg} unite="%" aide="Tirs, avec le bonus des 3 pts" />
              <Indicateur titre="Balles perdues" valeur={avancees.tov} unite="%" aide="Pour 100 possessions" />
              <Indicateur titre="Rebonds offensifs" valeur={avancees.ro} aide="Deuxièmes chances" />
              <Indicateur titre="Lancers francs" valeur={avancees.ftr} unite="%" aide="Lancers réussis pour 100 tirs" />
              <Indicateur titre="Rating offensif" valeur={avancees.ratingOff} aide="Points marqués / 100 possessions" />
              <Indicateur titre="Rating défensif" valeur={avancees.ratingDef} aide="Points encaissés / 100 possessions" />
              <Indicateur titre="Adresse réelle" valeur={avancees.ts} unite="%" aide="Tirs + lancers francs" />
              <Indicateur titre="Possessions" valeur={avancees.possessions} aide="Estimation" />
            </div>
            <p className="text-xs text-doux">Les 4 facteurs d&apos;un match : adresse effective, balles perdues, rebonds offensifs, lancers francs.</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-bold">Carte des tirs</h2>
            <Selecteur label="Joueur" value={joueurCarte} onChange={(e) => setJoueurCarte(e.target.value)}>
              <option value="">Toute l&apos;équipe</option>
              {idsStats.map((jid) => (
                <option key={jid} value={jid}>
                  {nomJoueur(parId.get(jid))}
                </option>
              ))}
            </Selecteur>
            <Terrain tirs={tirs} />
            <div className="grid grid-cols-3 gap-2 text-center">
              {(Object.keys(ZONES_TIR) as ZoneTir[]).map((z) => (
                <div key={z} className="rounded-md border border-bord p-2">
                  <p className="text-xs text-doux">{ZONES_TIR[z]}</p>
                  <p className="font-bold tabular-nums">
                    {zones[z].reussis}/{zones[z].tentes}
                  </p>
                  <p className="text-xs text-doux">{pourcentage(zones[z].reussis, zones[z].tentes) ?? "–"}%</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-doux">Rond vert = réussi, croix rouge = raté. Seuls les tirs placés sur le terrain apparaissent.</p>
          </section>
        </>
      )}

      {/* ---- Score à la main (sans stats en direct) ---- */}
      {!avecStats && (
        <Carte className="space-y-3">
          <h2 className="text-lg font-bold">Score final (sans stats en direct)</h2>
          <div className="grid grid-cols-2 gap-3">
            <Champ label="Nous" type="number" inputMode="numeric" min={0} value={scoreManuel.nous} onChange={(e) => setScoreManuel({ ...scoreManuel, nous: e.target.value })} />
            <Champ label={match.adversaire} type="number" inputMode="numeric" min={0} value={scoreManuel.eux} onChange={(e) => setScoreManuel({ ...scoreManuel, eux: e.target.value })} />
          </div>
          <Bouton
            onClick={() => {
              const nous = scoreManuel.nous === "" ? null : Number(scoreManuel.nous);
              const eux = scoreManuel.eux === "" ? null : Number(scoreManuel.eux);
              sauver({ score_nous: nous, score_eux: eux, statut: nous !== null && eux !== null ? "termine" : match.statut });
            }}
          >
            Enregistrer le score
          </Bouton>
        </Carte>
      )}

      {/* ---- Statut et notes ---- */}
      <Carte className="space-y-3">
        <h2 className="text-lg font-bold">Notes du coach</h2>
        <textarea
          value={notes}
          maxLength={2000}
          rows={4}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ce qui a marché, ce qu'il faut travailler…"
          className="w-full rounded-md border border-bord bg-surface p-3 text-base outline-none focus:border-orange"
        />
        <Bouton variante="secondaire" onClick={() => sauver({ notes })}>
          Enregistrer les notes
        </Bouton>
        {match.statut !== "termine" ? (
          <Bouton variante="secondaire" onClick={() => sauver({ statut: "termine" }, "Match terminé")}>
            <Flag aria-hidden /> Marquer le match comme terminé
          </Bouton>
        ) : (
          <Bouton variante="secondaire" onClick={() => sauver({ statut: avecStats ? "en_cours" : "a_venir" }, "Match rouvert")}>
            Rouvrir le match
          </Bouton>
        )}
      </Carte>

      {/* ---- Modifier / supprimer ---- */}
      {reglages ? (
        <Carte className="space-y-4">
          <h2 className="text-lg font-bold">Modifier le match</h2>
          <FormMatch
            depart={saisieDe(match)}
            texteBouton="Enregistrer"
            onValider={async (saisie) => {
              await modifierMatch(id, saisie);
              setD({ ...d, match: { ...match, ...saisie } });
              setReglages(false);
            }}
          />
          <BoutonConfirmer
            confirmation="Supprimer le match et ses stats ?"
            onConfirmer={async () => {
              try {
                await supprimerMatch(id);
                router.replace("/matchs");
              } catch (e) {
                setErreur(messageErreurMatch(e));
              }
            }}
          >
            Supprimer le match
          </BoutonConfirmer>
        </Carte>
      ) : (
        <Bouton variante="secondaire" onClick={() => setReglages(true)}>
          <Pencil aria-hidden /> Modifier le match
        </Bouton>
      )}
    </div>
  );
}

export default function PageMatch() {
  const { id } = useParams<{ id: string }>();
  return (
    <Protege>
      <FicheMatch id={id} />
    </Protege>
  );
}
