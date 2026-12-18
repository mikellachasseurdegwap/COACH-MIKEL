"use client";
// =====================================================================
// Éditeur de plays animés.
// - Outils : Bouger, Coupe, Dribble, Passe, Écran, Ballon, Gomme.
// - Étapes : chaque étape part de la fin de la précédente.
// - Bouton « Animer » : joue tout le play.
// - Enregistrement automatique, Annuler, exports PDF / GIF / vidéo / image.
//
// Pour tracer une flèche : appuie sur un joueur et glisse jusqu'à l'arrivée.
// Ou bien : touche le joueur, puis touche l'endroit d'arrivée.
// =====================================================================
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { Bouton, Carte, Champ, MessageErreur, Selecteur } from "@/components/ui";
import { TerrainPlay } from "./TerrainPlay";
import { listerEquipes, type Equipe } from "@/lib/donnees";
import { dupliquerPlay, modifierPlay, supprimerPlay, type Play } from "@/lib/donnees-plays";
import { exporterGif, exporterImage, exporterPdf, exporterVideo, formatVideo } from "@/lib/export-plays";
import { messageErreur } from "@/lib/regles";
import {
  LIMITES,
  NOMS_ACTIONS,
  TEMPS,
  THEMES_PLAYS,
  actionSous,
  ajouterAction,
  ajouterDefense,
  ajouterEtape,
  ajouterPion,
  changerTerrain,
  dansTerrain,
  dimensions,
  distance,
  etatAuDebut,
  momentAnimation,
  nettoyerActions,
  pionSous,
  placerPion,
  recalerPasses,
  retirerAction,
  retirerEtape,
  retirerPion,
  validerPlay,
  type ContenuPlay,
  type Point,
  type Terrain,
  type TypeAction,
  type TypePion,
} from "@/lib/regles-plays";
import type { OptionsDessin } from "@/lib/dessin-plays";
import { ChevronLeft, ChevronRight, Circle, Copy, Eraser, FileText, Film, Hand, Image as ImageIcon, Pencil, Play as IconePlay, Shield, Square, Star, Trash2, Triangle, Undo2, Video } from "lucide-react";
import { IconeBallon } from "@/components/Icones";

type Outil = "bouger" | TypeAction | "ballon" | "gomme";

/** Petits dessins des traits, comme sur un schéma de basket (même tracé que sur le terrain). */
function Trait({ type }: { type: "coupe" | "dribble" | "passe" | "ecran" }) {
  return (
    <svg aria-hidden viewBox="0 0 32 16" className="h-4 w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {type === "coupe" && <path d="M3 8h22M20 3l6 5-6 5" />}
      {type === "dribble" && <path d="M3 8c2-4 4-4 5 0s3 4 5 0 3-4 5 0 3 2 4 1M20 3l6 5-6 5" />}
      {type === "passe" && <path d="M3 8h22M20 3l6 5-6 5" strokeDasharray="3 3" />}
      {type === "ecran" && <path d="M3 8h22M26 2v12" />}
    </svg>
  );
}

const OUTILS: { id: Outil; label: string; icone: ReactNode; aide: string }[] = [
  { id: "bouger", label: "Bouger", icone: <Hand size={20} />, aide: "Glisse un joueur pour le placer (à l'étape 1)." },
  { id: "coupe", label: "Coupe", icone: <Trait type="coupe" />, aide: "Glisse d'un joueur vers l'endroit où il court." },
  { id: "dribble", label: "Dribble", icone: <Trait type="dribble" />, aide: "Glisse du porteur vers l'endroit où il dribble." },
  { id: "passe", label: "Passe", icone: <Trait type="passe" />, aide: "Glisse du porteur du ballon vers un coéquipier." },
  { id: "ecran", label: "Écran", icone: <Trait type="ecran" />, aide: "Glisse d'un joueur vers l'endroit où il pose l'écran." },
  { id: "ballon", label: "Ballon", icone: <IconeBallon size={20} />, aide: "Touche le joueur qui a le ballon au départ (étape 1)." },
  { id: "gomme", label: "Gomme", icone: <Eraser size={20} />, aide: "Touche une flèche ou un pion pour l'effacer." },
];

type Meta = Omit<Play, "id" | "contenu" | "cree_le" | "modifie_le">;
type Lecture = { debut: number; vitesse: number; seule: number | null };
type Enregistrement = "ok" | "attente" | "envoi" | "erreur";

/** Après chaque changement : on retire ce qui n'a plus de sens et on recale les passes. */
const propre = (c: ContenuPlay) => recalerPasses(nettoyerActions(c));

export function EditeurPlay({ play }: { play: Play }) {
  const router = useRouter();

  // ------------------------------------------------------------- État
  const [meta, setMeta] = useState<Meta>({
    titre: play.titre,
    terrain: play.terrain,
    equipe_id: play.equipe_id,
    theme: play.theme,
    notes: play.notes,
    favori: play.favori,
  });
  const [contenu, setContenu] = useState<ContenuPlay>(play.contenu);
  const [historique, setHistorique] = useState<ContenuPlay[]>([]);
  const [etape, setEtape] = useState(0);
  const [outil, setOutil] = useState<Outil>("coupe");
  const [selection, setSelection] = useState<string | null>(null);
  const [brouillon, setBrouillon] = useState<OptionsDessin["brouillon"]>(null);
  const [message, setMessage] = useState("");
  const [lecture, setLecture] = useState<Lecture | null>(null);
  const [image, setImage] = useState<{ etape: number; t: number; fleches: boolean } | null>(null);
  const [vitesse, setVitesse] = useState(1);
  const [enregistrement, setEnregistrement] = useState<Enregistrement>("ok");
  const [erreur, setErreur] = useState("");
  const [infosOuvertes, setInfosOuvertes] = useState(play.titre === "Nouveau play");
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [export_, setExport] = useState<{ nom: string; avancement: number } | null>(null);

  const glisse = useRef<{ pion: string; depuis: Point; bouge: boolean } | null>(null);
  const terrain = meta.terrain;
  const debut = useMemo(() => etatAuDebut(contenu, etape), [contenu, etape]);
  const etapeCourante = contenu.etapes[etape] ?? contenu.etapes[0];

  useEffect(() => {
    listerEquipes().then(setEquipes).catch(() => setEquipes([]));
  }, []);

  // Si on retire des étapes, on reste dans les limites.
  const etapeSure = Math.min(etape, contenu.etapes.length - 1);
  if (etapeSure !== etape) setEtape(etapeSure);

  // -------------------------------------------------- Modifier le play

  // Copie toujours à jour du dessin (pour les gestes rapides et l'enregistrement).
  const dernier = useRef(contenu);
  useEffect(() => {
    dernier.current = contenu;
  }, [contenu]);

  /** Remplace le dessin (sans toucher à l'historique). */
  const remplacer = useCallback((c: ContenuPlay) => {
    dernier.current = c;
    setContenu(c);
    setEnregistrement("attente");
  }, []);

  /** Change le dessin en gardant l'ancien pour « Annuler ». */
  const changer = useCallback(
    (f: (c: ContenuPlay) => ContenuPlay) => {
      const avant = dernier.current;
      const apres = propre(f(avant));
      if (apres === avant) return;
      setHistorique((h) => [...h.slice(-49), avant]);
      remplacer(apres);
    },
    [remplacer],
  );

  function annuler() {
    if (historique.length === 0) return;
    remplacer(historique[historique.length - 1]);
    setHistorique(historique.slice(0, -1));
    setSelection(null);
  }

  function changerMeta(m: Partial<Meta>) {
    setMeta((avant) => ({ ...avant, ...m }));
    setEnregistrement("attente");
  }

  function changerDeTerrain(vers: Terrain) {
    if (vers === terrain) return;
    changer((c) => changerTerrain(c, terrain, vers));
    changerMeta({ terrain: vers });
  }

  // ------------------------------------------- Enregistrement automatique
  const aEnvoyer = useRef({ meta, contenu });
  useEffect(() => {
    aEnvoyer.current = { meta, contenu };
  }, [meta, contenu]);

  const enregistrer = useCallback(async () => {
    const { meta: m, contenu: c } = aEnvoyer.current;
    if (!validerPlay({ ...m, contenu: c }).ok) {
      setEnregistrement("erreur");
      setErreur("Donne un nom au play pour l'enregistrer.");
      return;
    }
    setEnregistrement("envoi");
    try {
      await modifierPlay(play.id, { ...m, contenu: c });
      // Si rien n'a changé pendant l'envoi, c'est bon.
      setEnregistrement((e) => (aEnvoyer.current.meta === m && aEnvoyer.current.contenu === c ? "ok" : e === "envoi" ? "attente" : e));
      setErreur("");
    } catch (e) {
      setEnregistrement("erreur");
      setErreur(messageErreur(e));
    }
  }, [play.id]);

  useEffect(() => {
    if (enregistrement !== "attente") return;
    const minuteur = setTimeout(enregistrer, 900);
    return () => clearTimeout(minuteur);
  }, [enregistrement, meta, contenu, enregistrer]);

  // Prévient si on quitte la page avant la fin de l'enregistrement.
  useEffect(() => {
    const avertir = (e: BeforeUnloadEvent) => {
      if (enregistrement === "attente" || enregistrement === "envoi") e.preventDefault();
    };
    window.addEventListener("beforeunload", avertir);
    return () => window.removeEventListener("beforeunload", avertir);
  }, [enregistrement]);

  // ---------------------------------------------------------- Animation
  useEffect(() => {
    if (!lecture) return;
    let id = 0;
    const boucle = () => {
      const temps = performance.now() - lecture.debut;
      if (lecture.seule !== null) {
        // Une seule étape : petite pause, mouvement, puis fin.
        const ms = temps * lecture.vitesse;
        const t = Math.max(0, (ms - 300) / TEMPS.mouvement);
        if (t > 1.3) {
          setLecture(null);
          setImage(null);
          return;
        }
        setImage({ etape: lecture.seule, t: Math.min(1, t), fleches: t === 0 });
      } else {
        const m = momentAnimation(contenu.etapes.length, temps, lecture.vitesse);
        if (m.fini) {
          setLecture(null);
          setImage(null);
          return;
        }
        setImage({ etape: m.etape, t: m.t, fleches: m.fleches });
      }
      id = requestAnimationFrame(boucle);
    };
    id = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(id);
  }, [lecture, contenu.etapes.length]);

  const animer = (seule: number | null) => {
    setSelection(null);
    setMessage("");
    setLecture({ debut: performance.now(), vitesse, seule });
  };
  const arreter = () => {
    setLecture(null);
    setImage(null);
  };

  // ------------------------------------------------ Gestes sur le terrain

  function creerAction(type: TypeAction, pion: string, vers: Point) {
    if (type === "passe") {
      const cible = pionSous(vers, Object.fromEntries(Object.entries(debut.positions).filter(([id]) => id !== pion)));
      const recoit = contenu.pions.find((p) => p.id === cible);
      if (!cible || recoit?.type === "plot") {
        setMessage("Lâche la passe sur un coéquipier.");
        return false;
      }
      changer((c) => ajouterAction(c, etape, { type, pion, cible, vers }));
    } else {
      changer((c) => ajouterAction(c, etape, { type, pion, vers: dansTerrain(vers, terrain) }));
    }
    setMessage("");
    return true;
  }

  function appui(p: Point) {
    if (lecture) return;
    const idPion = pionSous(p, debut.positions);
    const pion = contenu.pions.find((x) => x.id === idPion);

    switch (outil) {
      case "bouger":
        if (!idPion) return setSelection(null);
        if (etape > 0) {
          setMessage("Les joueurs se placent à l'étape 1. Ici, utilise Coupe ou Dribble pour les faire bouger.");
          return;
        }
        setHistorique((h) => [...h.slice(-49), dernier.current]);
        glisse.current = { pion: idPion, depuis: p, bouge: false };
        setSelection(idPion);
        return;

      case "ballon":
        if (etape > 0) return setMessage("Le ballon se donne à l'étape 1. Ensuite, utilise Passe.");
        if (!idPion || pion?.type !== "attaque") return setMessage("Touche un attaquant (rond orange).");
        changer((c) => ({ ...c, ballon: c.ballon === idPion ? null : idPion }));
        setMessage("");
        return;

      case "gomme": {
        const idAction = actionSous(p, etapeCourante.actions, debut);
        if (idAction) return changer((c) => retirerAction(c, etape, idAction));
        if (idPion) {
          changer((c) => retirerPion(c, idPion));
          setMessage("Pion retiré. Appuie sur « Annuler » si c'était une erreur.");
        }
        return;
      }

      default: {
        // Coupe, dribble, passe, écran.
        // Deuxième toucher (mode « touche-touche ») : on termine la flèche.
        if (selection && debut.positions[selection] && idPion !== selection) {
          if (outil !== "passe" || idPion) {
            if (creerAction(outil, selection, p)) setSelection(null);
            return;
          }
        }
        if (!idPion) return setSelection(null);
        if (pion?.type === "plot") return setMessage("Un plot ne bouge pas. Utilise « Bouger » à l'étape 1.");
        if (outil === "passe" && idPion !== debut.porteur) {
          const porteur = contenu.pions.find((x) => x.id === debut.porteur);
          setMessage(porteur ? `Seul le porteur du ballon (n° ${porteur.label}) peut passer.` : "Personne n'a le ballon. Donne-le avec l'outil Ballon.");
          return;
        }
        if (outil === "dribble" && idPion !== debut.porteur) {
          setMessage("Seul le porteur du ballon dribble. Pour un joueur sans ballon, prends Coupe.");
          return;
        }
        glisse.current = { pion: idPion, depuis: p, bouge: false };
        setSelection(idPion);
        setMessage("");
      }
    }
  }

  function bouge(p: Point) {
    const g = glisse.current;
    if (!g) return;
    if (!g.bouge && distance(p, g.depuis) < 0.3) return;
    g.bouge = true;
    if (outil === "bouger") {
      // Pendant le glissé, on bouge sans remplir l'historique à chaque millimètre.
      remplacer(placerPion(dernier.current, g.pion, dansTerrain(p, terrain)));
    } else if (outil !== "ballon" && outil !== "gomme") {
      setBrouillon({ type: outil, de: debut.positions[g.pion], vers: p });
    }
  }

  function lache(p: Point) {
    const g = glisse.current;
    glisse.current = null;
    setBrouillon(null);
    if (!g) return;
    if (outil === "bouger") {
      if (g.bouge) {
        remplacer(propre(dernier.current));
        setSelection(null);
      } else {
        // Simple toucher sans glisser : on n'a rien changé.
        setHistorique((h) => h.slice(0, -1));
      }
      return;
    }
    if (outil === "ballon" || outil === "gomme") return;
    // Flèche glissée assez longue : on la crée. Sinon, on attend un deuxième toucher.
    if (g.bouge && distance(p, debut.positions[g.pion]) > 0.7) {
      if (creerAction(outil, g.pion, p)) setSelection(null);
    } else {
      setMessage(outil === "passe" ? "Touche maintenant le joueur qui reçoit." : "Touche maintenant l'endroit d'arrivée.");
    }
  }

  // ------------------------------------------------------------ Pions
  function ajouter(type: TypePion) {
    const { largeur, hauteur } = dimensions(terrain);
    // Nouveau pion au centre, un peu décalé s'il y en a déjà un.
    const n = contenu.pions.length;
    const place = dansTerrain({ x: largeur / 2 + ((n % 5) - 2) * 0.9, y: hauteur / 2 + 1.5 }, terrain);
    changer((c) => ajouterPion(c, type, place));
    setEtape(0);
    setOutil("bouger");
    setMessage("Nouveau pion au milieu du terrain : glisse-le à sa place.");
  }

  // ------------------------------------------------------------ Exports
  const donneesExport = { titre: meta.titre || "Play", terrain, contenu, notes: meta.notes };

  async function lancerExport(nom: string, f: (maj: (v: number) => void) => Promise<void>) {
    setExport({ nom, avancement: 0 });
    setErreur("");
    try {
      await f((v) => setExport({ nom, avancement: v }));
    } catch (e) {
      setErreur(
        e instanceof Error && e.message === "VIDEO_IMPOSSIBLE"
          ? "Ce navigateur ne sait pas faire de vidéo. Essaie le GIF."
          : messageErreur(e),
      );
    } finally {
      setExport(null);
    }
  }

  // ------------------------------------------------------------ Affichage
  const options: OptionsDessin = image
    ? { terrain, contenu, etape: image.etape, t: image.t, fleches: image.fleches }
    : { terrain, contenu, etape, selection, brouillon };

  const aideOutil = OUTILS.find((o) => o.id === outil)!.aide;
  const nbEtapes = contenu.etapes.length;
  const description = `Terrain ${terrain === "demi" ? "demi" : "complet"}, étape ${etape + 1} sur ${nbEtapes}, ${contenu.pions.length} pions, ${etapeCourante.actions.length} actions : ${etapeCourante.actions.map((a) => NOMS_ACTIONS[a.type]).join(", ") || "aucune"}.`;

  const texteEnregistrement = {
    ok: "Enregistré",
    attente: "Modifications…",
    envoi: "Enregistrement…",
    erreur: "Pas enregistré",
  }[enregistrement];

  return (
    <div className="space-y-3">
      {/* Titre + état de l'enregistrement */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setInfosOuvertes((v) => !v)}
          className="min-h-12 flex-1 truncate rounded-md text-left text-2xl font-bold"
          aria-expanded={infosOuvertes}
        >
          {meta.favori && <Star aria-label="Favori" size={20} className="mr-1.5 mb-1 inline fill-orange text-orange" />}
          {meta.titre || "Sans nom"} <Pencil aria-hidden size={16} className="ml-1 inline text-doux" />
        </button>
        <span
          className={`shrink-0 text-sm font-semibold ${enregistrement === "erreur" ? "text-danger" : "text-doux"}`}
          aria-live="polite"
        >
          {texteEnregistrement}
        </span>
      </div>

      {infosOuvertes && (
        <Carte className="space-y-3">
          <Champ
            label="Nom du play"
            value={meta.titre}
            maxLength={LIMITES.titre}
            onChange={(e) => changerMeta({ titre: e.target.value })}
            erreur={meta.titre.trim() ? undefined : "Donne un nom au play."}
          />
          <div className="grid grid-cols-2 gap-3">
            <Selecteur label="Thème" value={meta.theme} onChange={(e) => changerMeta({ theme: e.target.value })}>
              <option value="">—</option>
              {THEMES_PLAYS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Selecteur>
            <Selecteur
              label="Équipe"
              value={meta.equipe_id ?? ""}
              onChange={(e) => changerMeta({ equipe_id: e.target.value || null })}
            >
              <option value="">Toutes</option>
              {equipes.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nom}
                </option>
              ))}
            </Selecteur>
          </div>
          <div>
            <span className="mb-1 block font-semibold">Terrain</span>
            <div className="grid grid-cols-2 gap-2">
              {(["demi", "complet"] as const).map((t) => (
                <Bouton
                  key={t}
                  type="button"
                  variante={terrain === t ? "principal" : "secondaire"}
                  aria-pressed={terrain === t}
                  onClick={() => changerDeTerrain(t)}
                >
                  {t === "demi" ? "Demi-terrain" : "Terrain complet"}
                </Bouton>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block font-semibold">Notes du coach</span>
            <textarea
              value={meta.notes}
              maxLength={LIMITES.notes}
              rows={3}
              onChange={(e) => changerMeta({ notes: e.target.value })}
              placeholder="Quand l'utiliser, les points clés…"
              className="w-full rounded-md border border-bord bg-surface p-3 text-base outline-none focus:border-orange"
            />
          </label>
          <label className="flex min-h-12 items-center gap-3 font-semibold">
            <input
              type="checkbox"
              className="h-6 w-6 accent-orange"
              checked={meta.favori}
              onChange={(e) => changerMeta({ favori: e.target.checked })}
            />
            Play favori (en haut de la liste)
          </label>
        </Carte>
      )}

      <MessageErreur>{erreur}</MessageErreur>

      {/* Les étapes */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Étape précédente"
          disabled={etape === 0 || !!lecture}
          onClick={() => (setEtape(etape - 1), setSelection(null))}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-bord bg-surface disabled:opacity-40"
        >
          <ChevronLeft aria-hidden size={24} />
        </button>
        <div className="flex flex-1 gap-1 overflow-x-auto py-1" role="tablist" aria-label="Étapes">
          {contenu.etapes.map((e, i) => {
            const active = (image ? image.etape : etape) === i;
            return (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={!!lecture}
                onClick={() => (setEtape(i), setSelection(null))}
                className={`h-12 min-w-12 shrink-0 rounded-md px-3 font-bold ${
                  active ? "bg-nuit text-white" : "border border-bord bg-surface"
                }`}
              >
                {i + 1}
                {e.actions.length > 0 && <span className="ml-1 text-xs opacity-70">·{e.actions.length}</span>}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Étape suivante"
          disabled={etape >= nbEtapes - 1 || !!lecture}
          onClick={() => (setEtape(etape + 1), setSelection(null))}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-bord bg-surface disabled:opacity-40"
        >
          <ChevronRight aria-hidden size={24} />
        </button>
      </div>

      {/* Le terrain */}
      <TerrainPlay options={options} onAppui={appui} onGlisse={bouge} onLache={lache} description={description} />

      {/* Lecture */}
      <div className="grid grid-cols-[1fr_auto] gap-2">
        {lecture ? (
          <Bouton type="button" onClick={arreter}>
            <Square aria-hidden /> Arrêter
          </Bouton>
        ) : (
          <Bouton type="button" onClick={() => animer(null)}>
            <IconePlay aria-hidden /> Animer tout le play
          </Bouton>
        )}
        <button
          type="button"
          onClick={() => setVitesse((v) => (v === 1 ? 0.5 : 1))}
          className="min-h-12 rounded-lg border border-bord bg-surface px-4 font-bold"
          aria-label={vitesse === 1 ? "Vitesse normale. Passer au ralenti." : "Ralenti. Passer à la vitesse normale."}
        >
          {vitesse === 1 ? "Vitesse normale" : "Ralenti"}
        </button>
      </div>

      {message && (
        <p role="status" className="rounded-md bg-orange/15 p-3 font-semibold">
          {message}
        </p>
      )}

      {/* Outils */}
      <div>
        <div className="grid grid-cols-4 gap-2" role="toolbar" aria-label="Outils de dessin">
          {OUTILS.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={outil === o.id}
              onClick={() => (setOutil(o.id), setSelection(null), setMessage(""))}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-md text-sm font-semibold ${
                outil === o.id ? "bg-orange text-[#131c31]" : "border border-bord bg-surface"
              }`}
            >
              <span aria-hidden className="flex h-6 items-center">
                {o.icone}
              </span>
              {o.label}
            </button>
          ))}
          <button
            type="button"
            onClick={annuler}
            disabled={historique.length === 0}
            className="flex min-h-14 flex-col items-center justify-center rounded-md border border-bord bg-surface text-sm font-bold disabled:opacity-40"
          >
            <span aria-hidden className="flex h-6 items-center">
              <Undo2 size={20} />
            </span>
            Annuler
          </button>
        </div>
        <p className="mt-2 text-sm text-doux">{aideOutil}</p>
      </div>

      {/* Commentaire de l'étape */}
      <label className="block">
        <span className="mb-1 block font-semibold">Ce qui se passe à l&apos;étape {etape + 1}</span>
        <textarea
          value={etapeCourante.note}
          maxLength={LIMITES.note}
          rows={2}
          onChange={(e) => {
            const note = e.target.value;
            const c = dernier.current;
            remplacer({ ...c, etapes: c.etapes.map((x, i) => (i === etape ? { ...x, note } : x)) });
          }}
          placeholder="Ex. : 1 passe à 2 puis coupe au panier."
          className="w-full rounded-md border border-bord bg-surface p-3 text-base outline-none focus:border-orange"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <Bouton
          type="button"
          variante="secondaire"
          disabled={nbEtapes >= LIMITES.etapes}
          onClick={() => {
            changer((c) => ajouterEtape(c, etape));
            setEtape(etape + 1);
            setSelection(null);
          }}
        >
          + Étape
        </Bouton>
        <Bouton
          type="button"
          variante="secondaire"
          onClick={() => {
            changer((c) => retirerEtape(c, etape));
            setEtape(Math.max(0, etape - 1));
          }}
        >
          Retirer l&apos;étape {etape + 1}
        </Bouton>
        <Bouton type="button" variante="secondaire" onClick={() => animer(etape)} disabled={!!lecture}>
          <IconePlay aria-hidden /> Voir l&apos;étape {etape + 1}
        </Bouton>
        <Bouton type="button" variante="secondaire" onClick={() => setOutil("bouger")}>
          <Hand aria-hidden /> Placer les joueurs
        </Bouton>
      </div>

      {/* Ajouter des pions */}
      <Carte>
        <h2 className="mb-2 font-bold">Ajouter</h2>
        <div className="grid grid-cols-2 gap-2">
          <Bouton type="button" variante="secondaire" onClick={() => ajouter("attaque")}>
            <Circle aria-hidden className="fill-orange text-orange" /> Attaquant
          </Bouton>
          <Bouton type="button" variante="secondaire" onClick={() => ajouter("defense")}>
            <Circle aria-hidden className="fill-[#14213d] text-[#14213d]" /> Défenseur
          </Bouton>
          <Bouton type="button" variante="secondaire" onClick={() => ajouter("plot")}>
            <Triangle aria-hidden className="fill-[#ffb703] text-[#ffb703]" /> Plot
          </Bouton>
          <Bouton
            type="button"
            variante="secondaire"
            disabled={contenu.pions.some((p) => p.type === "defense")}
            onClick={() => {
              changer((c) => ajouterDefense(c, terrain));
              setMessage("Défense placée devant chaque attaquant. Tu peux la bouger à l'étape 1.");
            }}
          >
            <Shield aria-hidden /> Toute la défense
          </Bouton>
        </div>
      </Carte>

      {/* Exports */}
      <Carte>
        <h2 className="mb-2 font-bold">Exporter</h2>
        {export_ ? (
          <div role="status" className="space-y-2">
            <p className="font-semibold">{export_.nom} en préparation…</p>
            <div className="h-3 overflow-hidden rounded-full bg-bord">
              <div className="h-full bg-orange transition-all" style={{ width: `${Math.round(export_.avancement * 100)}%` }} />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Bouton type="button" variante="secondaire" onClick={() => lancerExport("Fiche PDF", () => exporterPdf(donneesExport))}>
              <FileText aria-hidden /> Fiche PDF
            </Bouton>
            <Bouton type="button" variante="secondaire" onClick={() => lancerExport("GIF", (maj) => exporterGif(donneesExport, maj))}>
              <Film aria-hidden /> GIF animé
            </Bouton>
            <Bouton
              type="button"
              variante="secondaire"
              onClick={() => lancerExport("Vidéo", (maj) => exporterVideo(donneesExport, maj))}
            >
              <Video aria-hidden /> Vidéo {formatVideo()?.extension === "webm" ? "(WebM)" : "(MP4)"}
            </Bouton>
            <Bouton
              type="button"
              variante="secondaire"
              onClick={() => lancerExport("Image", () => exporterImage(donneesExport, etape))}
            >
              <ImageIcon aria-hidden /> Image étape {etape + 1}
            </Bouton>
          </div>
        )}
      </Carte>

      {/* Copier / supprimer */}
      <div className="grid grid-cols-2 gap-2">
        <Bouton
          type="button"
          variante="secondaire"
          onClick={async () => {
            try {
              await enregistrer();
              const copie = await dupliquerPlay(play.id);
              router.push(`/plays/${copie.id}`);
            } catch (e) {
              setErreur(messageErreur(e));
            }
          }}
        >
          <Copy aria-hidden /> Dupliquer
        </Bouton>
        <BoutonConfirmer
          onConfirmer={async () => {
            await supprimerPlay(play.id);
            setEnregistrement("ok");
            router.push("/plays");
          }}
        >
          <Trash2 aria-hidden /> Supprimer
        </BoutonConfirmer>
      </div>
    </div>
  );
}
