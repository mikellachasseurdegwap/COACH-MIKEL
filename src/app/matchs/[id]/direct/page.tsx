"use client";
// =====================================================================
// Prise de stats en direct, au bord du terrain (gros boutons, une main).
//
// Comment ça marche :
// 1. Le coach choisit le cinq de départ, puis lance le chrono.
// 2. Il touche un joueur sur le terrain, puis l'action (tir, rebond…).
//    Si la carte des tirs est activée, il touche ensuite l'endroit du tir.
// 3. Changement : toucher le joueur qui sort, puis le remplaçant sur le banc.
// 4. Les points de l'adversaire : boutons +1 / +2 / +3.
//
// Chaque action est gardée sur le téléphone puis envoyée au serveur.
// Sans réseau, elles attendent et partent dès que le réseau revient
// (rien n'est perdu si la page est rechargée).
// =====================================================================
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { Terrain } from "@/components/matchs/Terrain";
import { Bouton, Chargement, MessageErreur } from "@/components/ui";
import {
  envoyerActions,
  lireDetailMatch,
  modifierMatch,
  nomJoueur,
  supprimerAction,
  type DetailMatch,
  type JoueurMatch,
} from "@/lib/donnees-matchs";
import {
  FAUTES_MAX,
  LIBELLES_ACTION,
  dureePeriodeSecondes,
  estTroisPoints,
  formatChrono,
  messageErreurMatch,
  nomPeriode,
  saisieDe,
  type Action,
  type Match,
  type TypeAction,
} from "@/lib/regles-matchs";
import { calculerMatch, tempsAbsolu } from "@/lib/stats-matchs";
import { ArrowDown, ArrowLeftRight, ArrowUp, ChevronLeft, ChevronRight, Flag, Pause, Play, Undo2 } from "lucide-react";

// ------------------------------------------------------------------ Outils

/** Identifiant unique créé sur le téléphone (pour ne jamais enregistrer une action deux fois). */
function nouvelId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // Secours pour les vieux navigateurs : UUID v4 fait main.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Petite mémoire du téléphone (localStorage), qui ne plante jamais. */
const memoire = {
  lire<T>(cle: string, defaut: T): T {
    try {
      const v = localStorage.getItem(cle);
      return v ? (JSON.parse(v) as T) : defaut;
    } catch {
      return defaut;
    }
  },
  ecrire(cle: string, valeur: unknown) {
    try {
      localStorage.setItem(cle, JSON.stringify(valeur));
    } catch {
      /* mémoire pleine ou interdite : tant pis, le serveur a l'essentiel */
    }
  },
};

/** Chrono : période en cours, secondes déjà écoulées, et moment du dernier départ. */
type Chrono = { periode: number; base: number; lanceA: number | null };

function secondesEcoulees(c: Chrono, maintenant: number): number {
  return c.base + (c.lanceA !== null ? (maintenant - c.lanceA) / 1000 : 0);
}

/** Petit retour tactile quand le téléphone le permet. */
function vibrer() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(30);
}

// Boutons d'action d'un joueur (ordre pensé pour le pouce : les tirs en haut).
const BOUTONS: { type: TypeAction; texte: string; style: string }[] = [
  { type: "tir2_reussi", texte: "2 pts réussi", style: "bg-succes text-white" },
  { type: "tir2_rate", texte: "2 pts raté", style: "bg-surface border-2 border-danger text-danger" },
  { type: "tir3_reussi", texte: "3 pts réussi", style: "bg-succes text-white" },
  { type: "tir3_rate", texte: "3 pts raté", style: "bg-surface border-2 border-danger text-danger" },
  { type: "lf_reussi", texte: "LF réussi", style: "bg-succes text-white" },
  { type: "lf_rate", texte: "LF raté", style: "bg-surface border-2 border-danger text-danger" },
  { type: "rebond_off", texte: "Rebond off.", style: "bg-nuit text-white" },
  { type: "rebond_def", texte: "Rebond déf.", style: "bg-nuit text-white" },
  { type: "passe_d", texte: "Passe D", style: "bg-nuit text-white" },
  { type: "interception", texte: "Interception", style: "bg-nuit text-white" },
  { type: "contre", texte: "Contre", style: "bg-nuit text-white" },
  { type: "balle_perdue", texte: "Balle perdue", style: "bg-surface border border-bord" },
  { type: "faute", texte: "Faute", style: "bg-surface border border-bord" },
];

const TIRS_A_PLACER: TypeAction[] = ["tir2_reussi", "tir2_rate", "tir3_reussi", "tir3_rate"];

// --------------------------------------------------------------- La page

function PriseDirect({ id }: { id: string }) {
  const router = useRouter();
  const CLE_CHRONO = `coach-mikel:chrono:${id}`;
  const CLE_ATTENTE = `coach-mikel:attente:${id}`;
  const CLE_SUPPR = `coach-mikel:suppressions:${id}`;
  const CLE_CARTE = "coach-mikel:carte-des-tirs";

  const [detail, setDetail] = useState<DetailMatch | null | undefined>(undefined);
  const [actions, setActions] = useState<Action[]>([]);
  const [attente, setAttente] = useState<Action[]>([]);
  const [suppressions, setSuppressions] = useState<string[]>([]);
  const [chrono, setChrono] = useState<Chrono>({ periode: 1, base: 0, lanceA: null });
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [selection, setSelection] = useState<string | null>(null);
  const [tirAPlacer, setTirAPlacer] = useState<TypeAction | null>(null);
  const [carteDesTirs, setCarteDesTirs] = useState(true);
  const [cinqChoisi, setCinqChoisi] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState("");
  const [reseauOk, setReseauOk] = useState(true);

  // ---------------------------------------------------------- Chargement
  useEffect(() => {
    lireDetailMatch(id)
      .then((d) => {
        const enAttente = memoire.lire<Action[]>(CLE_ATTENTE, []);
        const aSupprimer = memoire.lire<string[]>(CLE_SUPPR, []);
        const connues = new Set(d.actions.map((a) => a.id));
        const toutes = [...d.actions, ...enAttente.filter((a) => !connues.has(a.id))].filter(
          (a) => !aSupprimer.includes(a.id),
        );
        setDetail(d);
        setActions(toutes);
        setAttente(enAttente);
        setSuppressions(aSupprimer);
        setCarteDesTirs(memoire.lire(CLE_CARTE, true));
        setCinqChoisi(d.feuille.filter((l) => l.cinq_depart).map((l) => l.joueur_id).slice(0, 5));
        // Chrono : celui gardé sur le téléphone, sinon on repart de la dernière action.
        const derniere = toutes.reduce<Action | null>(
          (m, a) => (!m || a.periode > m.periode || (a.periode === m.periode && a.seconde > m.seconde) ? a : m),
          null,
        );
        setChrono(memoire.lire<Chrono>(CLE_CHRONO, { periode: derniere?.periode ?? 1, base: derniere?.seconde ?? 0, lanceA: null }));
      })
      .catch((e) => {
        setErreur(messageErreurMatch(e));
        setDetail(null);
      });
  }, [id, CLE_ATTENTE, CLE_SUPPR, CLE_CARTE, CLE_CHRONO]);

  // Le chrono avance : on rafraîchit l'écran 2 fois par seconde.
  useEffect(() => {
    if (chrono.lanceA === null) return;
    const t = setInterval(() => setMaintenant(Date.now()), 500);
    return () => clearInterval(t);
  }, [chrono.lanceA]);

  // Garde le chrono et la file d'attente sur le téléphone.
  useEffect(() => {
    if (detail) memoire.ecrire(CLE_CHRONO, chrono);
  }, [chrono, detail, CLE_CHRONO]);
  useEffect(() => {
    if (detail) {
      memoire.ecrire(CLE_ATTENTE, attente);
      memoire.ecrire(CLE_SUPPR, suppressions);
    }
  }, [attente, suppressions, detail, CLE_ATTENTE, CLE_SUPPR]);

  // ------------------------------------------------------ Envoi au serveur
  // Une seule synchronisation à la fois : d'abord les ajouts, puis les annulations.
  const enCours = useRef(false);
  const etat = useRef({ attente, suppressions });
  useEffect(() => {
    etat.current = { attente, suppressions };
  }, [attente, suppressions]);

  const synchroniser = useCallback(async () => {
    if (enCours.current) return;
    enCours.current = true;
    try {
      const lot = etat.current.attente;
      if (lot.length > 0) {
        await envoyerActions(id, lot);
        const envoyes = new Set(lot.map((a) => a.id));
        setAttente((liste) => liste.filter((a) => !envoyes.has(a.id)));
      }
      for (const actionId of etat.current.suppressions) {
        await supprimerAction(id, actionId);
        setSuppressions((liste) => liste.filter((x) => x !== actionId));
      }
      setReseauOk(true);
    } catch (e) {
      const code = e && typeof e === "object" && "code" in e ? String(e.code) : "";
      if (code === "RESEAU" || code === "ERREUR_SERVEUR") setReseauOk(false);
      else setErreur(messageErreurMatch(e));
    } finally {
      enCours.current = false;
    }
  }, [id]);

  // Envoie dès qu'il y a du nouveau, réessaie toutes les 5 s, et au retour du réseau.
  useEffect(() => {
    if (attente.length === 0 && suppressions.length === 0) return;
    synchroniser();
    const t = setInterval(synchroniser, 5000);
    window.addEventListener("online", synchroniser);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", synchroniser);
    };
  }, [attente, suppressions, synchroniser]);

  // ---------------------------------------------------------- Calculs
  const match: Match | null = detail?.match ?? null;
  const duree = match ? dureePeriodeSecondes(chrono.periode, match) : 600;
  const ecoule = Math.min(duree, secondesEcoulees(chrono, maintenant));
  const tempsMatch = match ? tempsAbsolu(chrono.periode, Math.floor(ecoule), match) : 0;
  const calcul = useMemo(
    () => (match ? calculerMatch(actions, match, tempsMatch) : null),
    [actions, match, tempsMatch],
  );

  // Le chrono s'arrête tout seul à la fin de la période.
  useEffect(() => {
    if (chrono.lanceA !== null && secondesEcoulees(chrono, maintenant) >= duree) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- arrêt automatique du chrono
      setChrono((c) => ({ ...c, base: duree, lanceA: null }));
      vibrer();
      setMessage(`Fin de la période ${chrono.periode}.`);
    }
  }, [maintenant, chrono, duree]);

  if (detail === undefined) return <Chargement />;
  if (detail === null || !match || !calcul) return <MessageErreur>{erreur || "Match introuvable."}</MessageErreur>;

  const parId = new Map(detail.joueurs.map((j) => [j.id, j]));
  // Joueurs disponibles : les convoqués, ou toute l'équipe si la feuille est vide.
  const effectif: JoueurMatch[] =
    detail.feuille.length > 0
      ? detail.joueurs.filter((j) => detail.feuille.some((l) => l.joueur_id === j.id))
      : detail.joueurs;
  const surTerrain = new Set(calcul.surTerrain);
  const dejaLance = actions.some((a) => a.type === "entree");
  const terrain = effectif.filter((j) => surTerrain.has(j.id));
  const banc = effectif.filter((j) => !surTerrain.has(j.id));
  // Un joueur peut être sur le terrain sans être convoqué (feuille changée après coup).
  for (const jid of surTerrain) {
    const j = parId.get(jid);
    if (j && !terrain.includes(j)) terrain.push(j);
  }

  // ---------------------------------------------------------- Actions
  /** Ajoute des actions au moment du chrono, et les met en file d'envoi. */
  function noter(liste: Omit<Action, "id" | "match_id" | "periode" | "seconde">[]) {
    const nouvelles: Action[] = liste.map((a) => ({
      ...a,
      id: nouvelId(),
      match_id: id,
      periode: chrono.periode,
      seconde: Math.floor(ecoule),
    }));
    setActions((x) => [...x, ...nouvelles]);
    setAttente((x) => [...x, ...nouvelles]);
    setErreur("");
    vibrer();
  }

  function action(type: TypeAction) {
    if (!selection) return;
    if (carteDesTirs && TIRS_A_PLACER.includes(type)) {
      setTirAPlacer(type); // on attend que le coach touche l'endroit du tir
      return;
    }
    noter([{ joueur_id: selection, type, x: null, y: null }]);
    const j = parId.get(selection);
    setMessage(`${nomJoueur(j)} : ${LIBELLES_ACTION[type]}`);
    if (type === "faute" && calcul && (calcul.joueurs[selection]?.fautes ?? 0) + 1 >= FAUTES_MAX) {
      setMessage(`${nomJoueur(j)} a ${FAUTES_MAX} fautes : il doit sortir.`);
    }
    setSelection(null);
  }

  function placerTir(x: number, y: number) {
    if (!selection || !tirAPlacer) return;
    // Si l'endroit touché ne correspond pas au bouton (2 ou 3 pts), on suit l'endroit.
    const reussi = tirAPlacer.endsWith("_reussi");
    const trois = estTroisPoints(x, y);
    const type = (`tir${trois ? 3 : 2}_${reussi ? "reussi" : "rate"}`) as TypeAction;
    noter([{ joueur_id: selection, type, x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 }]);
    setMessage(`${nomJoueur(parId.get(selection))} : ${LIBELLES_ACTION[type]}`);
    setTirAPlacer(null);
    setSelection(null);
  }

  function passerPlacement() {
    if (!selection || !tirAPlacer) return;
    noter([{ joueur_id: selection, type: tirAPlacer, x: null, y: null }]);
    setMessage(`${nomJoueur(parId.get(selection))} : ${LIBELLES_ACTION[tirAPlacer]}`);
    setTirAPlacer(null);
    setSelection(null);
  }

  function pointsAdverses(type: "adv_1" | "adv_2" | "adv_3") {
    noter([{ joueur_id: null, type, x: null, y: null }]);
    setMessage(LIBELLES_ACTION[type]);
  }

  /** Toucher un joueur du banc : changement (si un joueur du terrain est choisi) ou entrée. */
  function toucherBanc(jid: string) {
    const entrant = nomJoueur(parId.get(jid));
    if (selection && surTerrain.has(selection)) {
      noter([
        { joueur_id: selection, type: "sortie", x: null, y: null },
        { joueur_id: jid, type: "entree", x: null, y: null },
      ]);
      setMessage(`${entrant} remplace ${nomJoueur(parId.get(selection))}`);
      setSelection(null);
    } else if (surTerrain.size < 5) {
      noter([{ joueur_id: jid, type: "entree", x: null, y: null }]);
      setMessage(`${entrant} entre en jeu`);
    } else {
      setMessage("Touche d'abord le joueur qui sort, puis son remplaçant.");
    }
  }

  function sortir() {
    if (!selection) return;
    noter([{ joueur_id: selection, type: "sortie", x: null, y: null }]);
    setMessage(`${nomJoueur(parId.get(selection))} sort`);
    setSelection(null);
  }

  /** Annule la dernière action notée (un changement compte pour une seule action). */
  function annuler() {
    if (actions.length === 0) return;
    const derniere = actions[actions.length - 1];
    let aRetirer = [derniere];
    // Un changement = une sortie + une entrée notées ensemble : on annule les deux.
    const avant = actions[actions.length - 2];
    if (derniere.type === "entree" && avant?.type === "sortie" && avant.seconde === derniere.seconde && avant.periode === derniere.periode) {
      aRetirer = [avant, derniere];
    }
    const ids = new Set(aRetirer.map((a) => a.id));
    setActions((x) => x.filter((a) => !ids.has(a.id)));
    setAttente((x) => x.filter((a) => !ids.has(a.id)));
    // Même si l'action n'est pas encore partie, on demande la suppression (sans risque).
    setSuppressions((x) => [...x, ...ids]);
    setMessage(`Annulé : ${aRetirer.map((a) => LIBELLES_ACTION[a.type]).join(" + ")}`);
    setTirAPlacer(null);
  }

  // ---------------------------------------------------------- Chrono
  function marcheArret() {
    setChrono((c) =>
      c.lanceA === null
        ? { ...c, lanceA: Date.now() }
        : { ...c, base: Math.min(duree, secondesEcoulees(c, Date.now())), lanceA: null },
    );
    setMaintenant(Date.now());
  }
  function ajuster(delta: number) {
    setChrono((c) => {
      const s = Math.max(0, Math.min(duree, secondesEcoulees(c, Date.now()) + delta));
      return { ...c, base: s, lanceA: c.lanceA === null ? null : Date.now() };
    });
    setMaintenant(Date.now());
  }
  function periodeSuivante() {
    setChrono((c) => ({ periode: Math.min(12, c.periode + 1), base: 0, lanceA: null }));
    setMessage("");
  }
  function periodePrecedente() {
    setChrono((c) => ({ periode: Math.max(1, c.periode - 1), base: 0, lanceA: null }));
  }

  async function lancerMatch() {
    if (cinqChoisi.length === 0) return;
    noter(cinqChoisi.map((jid) => ({ joueur_id: jid, type: "entree" as const, x: null, y: null })));
    setMessage("C'est parti ! Lance le chrono.");
  }

  async function terminer() {
    try {
      await modifierMatch(id, { ...saisieDe(match!), statut: "termine" });
      setChrono((c) => ({ ...c, lanceA: null }));
      await synchroniser();
      router.push(`/matchs/${id}`);
    } catch (e) {
      setErreur(messageErreurMatch(e));
    }
  }

  const enAttente = attente.length + suppressions.length;
  const dernieres = [...actions].slice(-4).reverse();

  // ------------------------------------------------------------ Affichage
  return (
    <div className="space-y-4">
      {/* ---- Tableau de marque ---- */}
      <div className="sticky top-0 z-[5] -mx-4 bg-nuit px-4 py-3 text-white shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <Link href={`/matchs/${id}`} aria-label="Retour à la fiche du match" className="-ml-2 flex h-12 w-10 items-center justify-center">
            <ChevronLeft aria-hidden size={28} />
          </Link>
          <div className="text-center">
            <p className="text-xs opacity-80">Nous</p>
            <p className="font-display text-5xl leading-none font-bold tabular-nums">{calcul.nous}</p>
          </div>
          <div className="text-center">
            <p className="font-display text-sm font-bold tracking-wide text-orange uppercase">{nomPeriode(chrono.periode, match.nb_periodes)}</p>
            <p className={`font-display text-4xl leading-none font-bold tabular-nums ${chrono.lanceA === null ? "opacity-70" : ""}`}>
              {formatChrono(duree - ecoule)}
            </p>
          </div>
          <div className="text-center">
            <p className="max-w-24 truncate text-xs opacity-80">{match.adversaire}</p>
            <p className="font-display text-5xl leading-none font-bold tabular-nums">{calcul.eux}</p>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-[1fr_2fr_1fr] gap-2">
          <button onClick={() => ajuster(-10)} className="min-h-12 rounded-md bg-white/10 font-bold">−10 s</button>
          <button onClick={marcheArret} className="flex min-h-12 items-center justify-center gap-2 rounded-md bg-orange font-display text-lg font-bold text-[#131c31] uppercase">
            {chrono.lanceA === null ? <><Play aria-hidden size={20} /> Lancer</> : <><Pause aria-hidden size={20} /> Pause</>}
          </button>
          <button onClick={() => ajuster(10)} className="min-h-12 rounded-md bg-white/10 font-bold">+10 s</button>
        </div>
      </div>

      {/* État de l'envoi */}
      <p className={`text-center text-sm font-semibold ${enAttente === 0 ? "text-doux" : reseauOk ? "text-doux" : "text-danger"}`}>
        {enAttente === 0
          ? "Tout est enregistré"
          : reseauOk
            ? `Envoi de ${enAttente} action(s)…`
            : `Pas de réseau : ${enAttente} action(s) gardée(s) sur le téléphone`}
      </p>
      <MessageErreur>{erreur}</MessageErreur>
      {message && (
        <p role="status" className="rounded-md bg-orange/15 p-3 text-center font-semibold">
          {message}
        </p>
      )}

      {/* ---- Avant le match : choisir le cinq de départ ---- */}
      {!dejaLance ? (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Cinq de départ ({cinqChoisi.length}/5)</h2>
          {effectif.length === 0 && <p className="text-doux">Aucun joueur. Ajoute des joueurs à l&apos;équipe d&apos;abord.</p>}
          <div className="grid grid-cols-2 gap-2">
            {effectif.map((j) => {
              const choisi = cinqChoisi.includes(j.id);
              return (
                <button
                  key={j.id}
                  aria-pressed={choisi}
                  onClick={() =>
                    setCinqChoisi((c) => (choisi ? c.filter((x) => x !== j.id) : c.length < 5 ? [...c, j.id] : c))
                  }
                  className={`min-h-14 rounded-lg px-3 font-bold ${choisi ? "bg-orange text-nuit" : "border border-bord bg-surface"}`}
                >
                  {nomJoueur(j)}
                </button>
              );
            })}
          </div>
          <Bouton onClick={lancerMatch} disabled={cinqChoisi.length === 0}>
            C&apos;est parti avec ces {cinqChoisi.length} joueurs
          </Bouton>
        </section>
      ) : (
        <>
          {/* ---- Sur le terrain ---- */}
          <section className="space-y-2">
            <h2 className="font-bold">Sur le terrain {selection ? "· choisis l'action" : "· touche un joueur"}</h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {terrain.map((j) => {
                const l = calcul.joueurs[j.id];
                const fautes = l?.fautes ?? 0;
                const choisi = selection === j.id;
                return (
                  <button
                    key={j.id}
                    aria-pressed={choisi}
                    onClick={() => {
                      setSelection(choisi ? null : j.id);
                      setTirAPlacer(null);
                    }}
                    className={`min-h-20 rounded-lg p-2 text-center transition ${
                      choisi ? "bg-orange text-nuit ring-4 ring-orange/40" : "bg-surface border border-bord"
                    }`}
                  >
                    <span className="block text-2xl font-bold">{j.numero ?? "–"}</span>
                    <span className="block truncate text-sm font-semibold">{j.prenom}</span>
                    <span className={`block text-xs ${fautes >= FAUTES_MAX - 1 ? "font-bold text-danger" : "text-doux"}`}>
                      {l?.pts ?? 0} pts · {fautes} F
                    </span>
                  </button>
                );
              })}
              {terrain.length < 5 && (
                <p className="col-span-full text-sm text-doux">{5 - terrain.length} place(s) libre(s) : touche un joueur du banc.</p>
              )}
            </div>
          </section>

          {/* ---- Placement du tir ---- */}
          {selection && tirAPlacer ? (
            <section className="space-y-2">
              <h2 className="font-bold">Où était le tir ? ({LIBELLES_ACTION[tirAPlacer]})</h2>
              <Terrain onToucher={placerTir} />
              <div className="grid grid-cols-2 gap-2">
                <Bouton variante="secondaire" onClick={passerPlacement}>Passer</Bouton>
                <Bouton variante="secondaire" onClick={() => setTirAPlacer(null)}>Retour</Bouton>
              </div>
            </section>
          ) : (
            selection && (
              <section className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {BOUTONS.map((b) => (
                    <button
                      key={b.type}
                      onClick={() => action(b.type)}
                      className={`min-h-14 rounded-md font-display text-lg font-bold active:translate-y-px ${b.style}`}
                    >
                      {b.texte}
                    </button>
                  ))}
                  <button onClick={sortir} className="flex min-h-14 items-center justify-center gap-2 rounded-md border border-bord bg-surface font-display text-lg font-bold">
                    <ArrowDown aria-hidden size={20} /> Sortir
                  </button>
                </div>
                <p className="text-sm text-doux">Changement : touche maintenant le remplaçant sur le banc.</p>
              </section>
            )
          )}

          {/* ---- Banc ---- */}
          <section className="space-y-2">
            <h2 className="font-bold">Banc</h2>
            {banc.length === 0 ? (
              <p className="text-sm text-doux">Personne sur le banc.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {banc.map((j) => (
                  <button
                    key={j.id}
                    onClick={() => toucherBanc(j.id)}
                    className="inline-flex min-h-12 items-center gap-1.5 rounded-md border border-bord bg-surface px-3 font-semibold"
                  >
                    {selection && surTerrain.has(selection) ? <ArrowLeftRight aria-hidden size={16} /> : <ArrowUp aria-hidden size={16} />}
                    {nomJoueur(j)}
                    <span className="ml-1 text-xs text-doux">{calcul.joueurs[j.id]?.fautes ?? 0} F</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* ---- Adversaire ---- */}
          <section className="space-y-2">
            <h2 className="font-bold">Points de {match.adversaire}</h2>
            <div className="grid grid-cols-3 gap-2">
              {(["adv_1", "adv_2", "adv_3"] as const).map((t, i) => (
                <button key={t} onClick={() => pointsAdverses(t)} className="min-h-14 rounded-lg bg-danger text-xl font-bold text-white">
                  +{i + 1}
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ---- Dernières actions + annuler ---- */}
      {actions.length > 0 && (
        <section className="space-y-2">
          <Bouton variante="secondaire" onClick={annuler}><Undo2 aria-hidden /> Annuler la dernière action</Bouton>
          <ul className="space-y-1 text-sm">
            {dernieres.map((a) => (
              <li key={a.id} className="flex justify-between gap-2 rounded-lg bg-surface px-3 py-2">
                <span>
                  {a.joueur_id ? `${nomJoueur(parId.get(a.joueur_id))} · ` : ""}
                  {LIBELLES_ACTION[a.type]}
                </span>
                <span className="text-doux tabular-nums">
                  {nomPeriode(a.periode, match.nb_periodes)} {formatChrono(dureePeriodeSecondes(a.periode, match) - a.seconde)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---- Réglages et fin ---- */}
      <section className="space-y-2 border-t border-bord pt-4">
        <label className="flex min-h-12 items-center gap-3 font-semibold">
          <input
            type="checkbox"
            className="h-6 w-6 accent-[var(--orange)]"
            checked={carteDesTirs}
            onChange={(e) => {
              setCarteDesTirs(e.target.checked);
              memoire.ecrire(CLE_CARTE, e.target.checked);
            }}
          />
          Placer les tirs sur le terrain (carte des tirs)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Bouton variante="secondaire" onClick={periodePrecedente} disabled={chrono.periode <= 1}>
            <ChevronLeft aria-hidden /> Période préc.
          </Bouton>
          <Bouton variante="secondaire" onClick={periodeSuivante}>
            Période suiv. <ChevronRight aria-hidden />
          </Bouton>
        </div>
        <Bouton variante="secondaire" onClick={terminer}>
          <Flag aria-hidden /> Fin du match
        </Bouton>
      </section>
    </div>
  );
}

export default function PageDirect() {
  const { id } = useParams<{ id: string }>();
  return (
    <Protege>
      <PriseDirect id={id} />
    </Protege>
  );
}
