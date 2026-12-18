"use client";
// =====================================================================
// Calendrier des matchs : choix de l'équipe, matchs à venir et matchs
// joués (avec le résultat), ajout d'un match, lien vers les stats.
// =====================================================================
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Protege } from "@/components/Session";
import { FormMatch } from "@/components/matchs/FormMatch";
import { Bouton, BoutonLien, Carte, Chargement, MessageErreur, TitrePage } from "@/components/ui";
import { listerEquipes, type Equipe } from "@/lib/donnees";
import { creerMatch, listerMatchs } from "@/lib/donnees-matchs";
import { LIEUX, STATUTS_MATCH, dateCourte, matchVide, messageErreurMatch, type MatchListe } from "@/lib/regles-matchs";
import { issue, scoreFinal } from "@/lib/stats-matchs";
import { Bus, ChartColumn, House, Play, Plus } from "lucide-react";

/** Clé de mémoire du téléphone : dernière équipe choisie. */
const CLE_EQUIPE = "coach-mikel:matchs:equipe";

const PASTILLES = {
  victoire: { texte: "V", classe: "bg-succes text-white" },
  defaite: { texte: "D", classe: "bg-danger text-white" },
  nul: { texte: "N", classe: "bg-bord text-texte" },
};

function LigneMatch({ m }: { m: MatchListe }) {
  const score = scoreFinal(m, { nous: m.pts_nous_direct, eux: m.pts_eux_direct, nbActions: m.nb_actions });
  const resultat = m.statut === "termine" ? issue(score) : null;
  return (
    <li>
      <Link href={`/matchs/${m.id}`} className="flex min-h-16 items-center gap-3 px-4 py-2 hover:bg-orange/10">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md font-display text-lg font-bold ${
            resultat ? PASTILLES[resultat].classe : m.statut === "en_cours" ? "bg-orange text-nuit" : "bg-nuit text-white"
          }`}
        >
          {resultat ? PASTILLES[resultat].texte : m.statut === "en_cours" ? <Play aria-hidden size={18} /> : m.lieu === "domicile" ? <House aria-label="Domicile" size={18} /> : <Bus aria-label="Extérieur" size={18} />}
        </span>
        <span className="flex-1">
          <span className="block font-semibold">{m.adversaire}</span>
          <span className="block text-sm text-doux">
            {dateCourte(m.jour, m.heure)} · {LIEUX[m.lieu]}
            {m.competition ? ` · ${m.competition}` : ""}
          </span>
        </span>
        {score ? (
          <span className="text-lg font-bold tabular-nums">
            {score.nous}-{score.eux}
          </span>
        ) : (
          <span className="text-sm text-doux">{STATUTS_MATCH[m.statut]}</span>
        )}
        <span aria-hidden className="text-doux">›</span>
      </Link>
    </li>
  );
}

function Calendrier() {
  const [equipes, setEquipes] = useState<Equipe[] | null>(null);
  const [equipeId, setEquipeId] = useState<string>("");
  const [matchs, setMatchs] = useState<MatchListe[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [ajoutOuvert, setAjoutOuvert] = useState(false);

  // 1. Les équipes, puis l'équipe choisie la dernière fois.
  useEffect(() => {
    listerEquipes()
      .then((liste) => {
        setEquipes(liste);
        const memoire = localStorage.getItem(CLE_EQUIPE);
        setEquipeId(liste.find((e) => e.id === memoire)?.id ?? liste[0]?.id ?? "");
      })
      .catch((e) => setErreur(messageErreurMatch(e)));
  }, []);

  // 2. Les matchs de l'équipe choisie.
  const charger = useCallback(async () => {
    if (!equipeId) return;
    try {
      setMatchs(await listerMatchs(equipeId));
    } catch (e) {
      setErreur(messageErreurMatch(e));
    }
  }, [equipeId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement des données quand l'équipe change
    charger();
  }, [charger]);

  function choisir(id: string) {
    setEquipeId(id);
    setMatchs(null);
    setAjoutOuvert(false);
    localStorage.setItem(CLE_EQUIPE, id);
  }

  if (equipes === null) return erreur ? <MessageErreur>{erreur}</MessageErreur> : <Chargement />;
  if (equipes.length === 0) {
    return (
      <div className="space-y-4">
        <TitrePage>Matchs</TitrePage>
        <p className="text-doux">Crée d&apos;abord une équipe pour ajouter des matchs.</p>
        <BoutonLien href="/equipes">Aller aux équipes</BoutonLien>
      </div>
    );
  }

  const equipe = equipes.find((e) => e.id === equipeId);
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const aVenir = (matchs ?? []).filter((m) => m.statut !== "termine" && (m.jour >= aujourdhui || m.statut === "en_cours"));
  const joues = (matchs ?? []).filter((m) => !aVenir.includes(m)).reverse(); // le plus récent en haut

  return (
    <div className="space-y-5">
      <TitrePage>Matchs</TitrePage>

      {/* Choix de l'équipe */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Équipe">
        {equipes.map((e) => (
          <button
            key={e.id}
            role="tab"
            aria-selected={e.id === equipeId}
            onClick={() => choisir(e.id)}
            className={`min-h-12 shrink-0 rounded-md px-5 font-bold ${
              e.id === equipeId ? "bg-nuit text-white" : "border border-bord bg-surface"
            }`}
          >
            {e.nom}
          </button>
        ))}
      </div>

      <MessageErreur>{erreur}</MessageErreur>

      {equipe && <BoutonLien href={`/matchs/stats/${equipe.id}`} variante="secondaire"><ChartColumn aria-hidden /> Stats de la saison {equipe.nom}</BoutonLien>}

      {ajoutOuvert && equipe ? (
        <Carte>
          <h2 className="mb-3 text-lg font-bold">Nouveau match</h2>
          <FormMatch
            depart={matchVide(equipe.categorie)}
            texteBouton="Ajouter le match"
            onValider={async (saisie) => {
              await creerMatch(equipe.id, saisie);
              setAjoutOuvert(false);
              await charger();
            }}
          />
          <button className="mt-3 min-h-12 w-full font-semibold text-doux" onClick={() => setAjoutOuvert(false)}>
            Fermer
          </button>
        </Carte>
      ) : (
        <Bouton onClick={() => setAjoutOuvert(true)}><Plus aria-hidden /> Ajouter un match</Bouton>
      )}

      {matchs === null ? (
        <Chargement />
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="text-xl font-bold">À venir</h2>
            {aVenir.length === 0 ? (
              <p className="text-doux">Aucun match prévu.</p>
            ) : (
              <ul className="divide-y divide-bord overflow-hidden rounded-lg border border-bord bg-surface">
                {aVenir.map((m) => (
                  <LigneMatch key={m.id} m={m} />
                ))}
              </ul>
            )}
          </section>
          <section className="space-y-2">
            <h2 className="text-xl font-bold">Joués</h2>
            {joues.length === 0 ? (
              <p className="text-doux">Pas encore de match joué.</p>
            ) : (
              <ul className="divide-y divide-bord overflow-hidden rounded-lg border border-bord bg-surface">
                {joues.map((m) => (
                  <LigneMatch key={m.id} m={m} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default function PageMatchs() {
  return (
    <Protege>
      <Calendrier />
    </Protege>
  );
}
