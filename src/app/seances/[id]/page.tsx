"use client";
// =====================================================================
// Une séance, en 3 onglets :
//  - Programme : exercices par partie (échauffement, corps, retour au calme),
//    durée, ordre, ajout depuis la bibliothèque, horaires calculés.
//  - Présences : un appui sur un joueur change son statut ; ressenti 1 à 5.
//  - Infos : lieu, objectif, matériel, sécurité, bilan ; copier, supprimer.
// =====================================================================
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { BoutonConfirmer } from "@/components/BoutonConfirmer";
import { BoutonFicheSeance } from "@/components/fiches/BoutonFicheSeance";
import { Bouton, BoutonLien, Carte, Chargement, Champ, MessageErreur, Pastille, Selecteur, TitrePage, ZoneTexte } from "@/components/ui";
import { listerEquipes, type Equipe } from "@/lib/donnees";
import {
  dupliquerSeance,
  enregistrerBlocs,
  enregistrerPresence,
  lireSeance,
  listerExercices,
  modifierSeance,
  supprimerSeance,
  type Bloc,
  type Exercice,
  type Seance,
} from "@/lib/donnees-seances";
import {
  PARTIES,
  STATUTS_PRESENCE,
  dureeTotale,
  filtrerExercices,
  horaires,
  messageErreur,
  statutSuivant,
  tauxPresence,
  type Partie,
} from "@/lib/regles";
import { aujourdhui, dateLongue } from "@/lib/dates";
import { ArrowDown, ArrowUp, Bandage, Check, CheckCheck, Copy, Minus, Plus, Printer, X } from "lucide-react";

type Onglet = "programme" | "presences" | "infos";

// ------------------------------------------------------------- Programme

function Programme({ seance, onChange }: { seance: Seance; onChange: (blocs: Bloc[]) => void }) {
  const [blocs, setBlocs] = useState<Bloc[]>(seance.blocs);
  const [ajoutPartie, setAjoutPartie] = useState<Partie | null>(null);
  const [biblio, setBiblio] = useState<Exercice[]>([]);
  const [recherche, setRecherche] = useState("");
  const [etat, setEtat] = useState<"" | "enregistrement" | "ok" | "erreur">("");

  useEffect(() => {
    listerExercices().then(setBiblio).catch(() => setBiblio([]));
  }, []);

  /** Enregistre tout de suite chaque changement (pas de bouton "Enregistrer" à oublier). */
  async function sauver(nouveaux: Bloc[]) {
    setBlocs(nouveaux);
    onChange(nouveaux);
    setEtat("enregistrement");
    try {
      await enregistrerBlocs(seance.id, nouveaux);
      setEtat("ok");
    } catch {
      setEtat("erreur");
    }
  }

  const heures = horaires(seance.heure, blocs);
  const ordre = Object.keys(PARTIES) as Partie[];

  function deplacer(index: number, sens: -1 | 1) {
    const cible = index + sens;
    if (cible < 0 || cible >= blocs.length || blocs[cible].partie !== blocs[index].partie) return;
    const copie = [...blocs];
    [copie[index], copie[cible]] = [copie[cible], copie[index]];
    sauver(copie);
  }

  function ajouter(partie: Partie, ex: Exercice | null) {
    const nouveau: Bloc = ex
      ? {
          exercice_id: ex.id,
          titre: ex.titre,
          partie,
          duree_min: ex.duree_min,
          notes: "",
          objectif: ex.objectif,
        }
      : { exercice_id: null, titre: "Pause / Hydratation", partie, duree_min: 3, notes: "" };
    // On insère à la fin de sa partie pour garder l'ordre échauffement -> corps -> retour au calme.
    const fin = blocs.reduce((dernier, b, i) => (ordre.indexOf(b.partie) <= ordre.indexOf(partie) ? i : dernier), -1);
    const copie = [...blocs];
    copie.splice(fin + 1, 0, nouveau);
    sauver(copie);
    setAjoutPartie(null);
    setRecherche("");
  }

  const propositions = useMemo(
    () => filtrerExercices(biblio, { texte: recherche, categorie: seance.equipe_categorie }).slice(0, 30),
    [biblio, recherche, seance.equipe_categorie],
  );

  return (
    <div className="space-y-4">
      <p className="text-doux">
        Durée totale : <strong className="text-texte">{dureeTotale(blocs)} min</strong>
        {etat === "enregistrement" && " · enregistrement…"}
        {etat === "ok" && " · enregistré"}
        {etat === "erreur" && <span className="font-semibold text-danger"> · non enregistré, réessaie</span>}
      </p>

      {ordre.map((partie) => (
        <section key={partie} className="space-y-2">
          <h2 className="text-lg font-bold">{PARTIES[partie]}</h2>
          <ul className="space-y-2">
            {blocs.map((b, i) =>
              b.partie !== partie ? null : (
                <li key={`${i}-${b.titre}`}>
                  <Carte className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold">
                          {heures[i] && <span className="mr-2 text-orange">{heures[i]}</span>}
                          {b.exercice_id ? (
                            <Link href={`/bibliotheque/${b.exercice_id}`} className="underline decoration-dotted">
                              {b.titre}
                            </Link>
                          ) : (
                            b.titre
                          )}
                        </p>
                        {b.objectif && <p className="text-sm text-doux">{b.objectif}</p>}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button aria-label="Monter" className="h-10 w-10 flex items-center justify-center rounded-md border border-bord" onClick={() => deplacer(i, -1)}>
                          <ArrowUp aria-hidden size={18} />
                        </button>
                        <button aria-label="Descendre" className="h-10 w-10 flex items-center justify-center rounded-md border border-bord" onClick={() => deplacer(i, 1)}>
                          <ArrowDown aria-hidden size={18} />
                        </button>
                        <button
                          aria-label="Retirer"
                          className="flex h-10 w-10 items-center justify-center rounded-md border border-bord text-danger"
                          onClick={() => sauver(blocs.filter((_, j) => j !== i))}
                        >
                          <X aria-hidden size={18} />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">Durée</span>
                      <button
                        aria-label="Moins 1 minute"
                        className="h-10 w-10 rounded-lg border border-bord text-lg"
                        onClick={() => sauver(blocs.map((x, j) => (j === i ? { ...x, duree_min: Math.max(1, x.duree_min - 1) } : x)))}
                      >
                        −
                      </button>
                      <span className="w-14 text-center font-bold">{b.duree_min} min</span>
                      <button
                        aria-label="Plus 1 minute"
                        className="h-10 w-10 rounded-lg border border-bord text-lg"
                        onClick={() => sauver(blocs.map((x, j) => (j === i ? { ...x, duree_min: Math.min(120, x.duree_min + 1) } : x)))}
                      >
                        +
                      </button>
                    </div>
                    <input
                      className="min-h-10 w-full rounded-lg border border-bord bg-surface px-3 text-sm"
                      placeholder="Note pour ce jour (facultatif)"
                      defaultValue={b.notes}
                      onBlur={(e) => {
                        if (e.target.value !== b.notes) sauver(blocs.map((x, j) => (j === i ? { ...x, notes: e.target.value } : x)));
                      }}
                    />
                  </Carte>
                </li>
              ),
            )}
          </ul>

          {ajoutPartie === partie ? (
            <Carte className="space-y-3">
              <Champ label="Chercher un exercice" type="search" autoFocus value={recherche} onChange={(e) => setRecherche(e.target.value)} />
              <ul className="max-h-80 space-y-1 overflow-y-auto">
                {propositions.map((ex) => (
                  <li key={ex.id}>
                    <button className="w-full rounded-lg p-3 text-left hover:bg-orange/10" onClick={() => ajouter(partie, ex)}>
                      <span className="font-semibold">{ex.titre}</span>{" "}
                      <span className="text-sm text-doux">
                        · {ex.theme} · {ex.duree_min} min
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <Bouton variante="secondaire" onClick={() => ajouter(partie, null)}>
                <Plus aria-hidden /> Pause / hydratation
              </Bouton>
              <button className="min-h-12 w-full font-semibold text-doux" onClick={() => setAjoutPartie(null)}>
                Fermer
              </button>
            </Carte>
          ) : (
            <Bouton variante="secondaire" onClick={() => setAjoutPartie(partie)}>
              <Plus aria-hidden /> Ajouter un exercice
            </Bouton>
          )}
        </section>
      ))}
    </div>
  );
}

// -------------------------------------------------------------- Présences

function Presences({ seance }: { seance: Seance }) {
  const [liste, setListe] = useState(seance.presences);
  const [erreur, setErreur] = useState("");

  async function changer(joueurId: string, modif: Partial<(typeof liste)[number]>) {
    const avant = liste;
    const apres = liste.map((p) => (p.joueur_id === joueurId ? { ...p, ...modif, saisi: true } : p));
    setListe(apres);
    const p = apres.find((x) => x.joueur_id === joueurId)!;
    try {
      await enregistrerPresence(seance.id, { joueur_id: joueurId, statut: p.statut, ressenti: p.ressenti });
      setErreur("");
    } catch (e) {
      setListe(avant);
      setErreur(messageErreur(e));
    }
  }

  async function toutPresent() {
    for (const p of liste) if (!p.saisi) await changer(p.joueur_id, { statut: "present" });
  }

  if (liste.length === 0) {
    return (
      <p className="text-doux">
        Pas encore de joueurs dans cette équipe.{" "}
        <Link href={`/equipes/${seance.equipe_id}`} className="font-semibold text-orange underline">
          Ajouter des joueurs
        </Link>
      </p>
    );
  }

  const taux = tauxPresence(liste.filter((p) => p.saisi).map((p) => p.statut));

  return (
    <div className="space-y-3">
      <MessageErreur>{erreur}</MessageErreur>
      <p className="text-doux">
        Touche un joueur pour changer son statut.
        {taux !== null && (
          <>
            {" "}
            Présence : <strong className="text-texte">{taux} %</strong>
          </>
        )}
      </p>
      {liste.some((p) => !p.saisi) && (
        <Bouton variante="secondaire" onClick={toutPresent}>
          <CheckCheck aria-hidden /> Tout le monde présent
        </Bouton>
      )}
      <ul className="divide-y divide-bord overflow-hidden rounded-lg border border-bord bg-surface">
        {liste.map((p) => {
          const s = STATUTS_PRESENCE[p.statut];
          return (
            <li key={p.joueur_id} className="p-3">
              <button
                className="flex min-h-12 w-full items-center gap-3 text-left"
                onClick={() => changer(p.joueur_id, { statut: p.saisi ? statutSuivant(p.statut) : "present" })}
              >
                <MarquePresence statut={p.saisi ? p.statut : null} />
                <span className="flex-1 font-semibold">
                  {p.numero !== null && <span className="mr-2 text-doux">#{p.numero}</span>}
                  {p.prenom} {p.nom}
                </span>
                <span className="text-sm text-doux">{p.saisi ? s.label : "À noter"}</span>
              </button>
              {p.saisi && p.statut === "present" && (
                <div className="mt-2 flex items-center gap-1" role="group" aria-label={`Ressenti de ${p.prenom}`}>
                  <span className="mr-1 text-sm text-doux">Ressenti</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      aria-pressed={p.ressenti === n}
                      onClick={() => changer(p.joueur_id, { ressenti: p.ressenti === n ? null : n })}
                      aria-label={`Ressenti ${n} sur 5`}
                      className={`chiffres h-10 w-10 rounded-md border font-display text-lg font-bold ${p.ressenti === n ? "border-orange bg-orange text-[#131c31]" : "border-bord"}`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------------ Infos

function Infos({ seance, onMaj }: { seance: Seance; onMaj: (s: Seance) => void }) {
  const router = useRouter();
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [s, setS] = useState(seance);
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState("");
  const [dateCopie, setDateCopie] = useState(aujourdhui());

  useEffect(() => {
    listerEquipes().then(setEquipes).catch(() => {});
  }, []);

  async function enregistrer() {
    setErreur("");
    try {
      await modifierSeance(s.id, s);
      onMaj(s);
      setMessage("Enregistré");
      setTimeout(() => setMessage(""), 2500);
    } catch (e) {
      setErreur(messageErreur(e));
    }
  }

  return (
    <div className="space-y-4">
      <Selecteur label="Équipe" value={s.equipe_id} onChange={(e) => setS({ ...s, equipe_id: e.target.value })}>
        {equipes.map((e) => (
          <option key={e.id} value={e.id}>
            {e.nom}
          </option>
        ))}
      </Selecteur>
      <div className="grid grid-cols-2 gap-3">
        <Champ label="Date" type="date" value={s.date} onChange={(e) => setS({ ...s, date: e.target.value })} />
        <Champ label="Heure" type="time" value={s.heure ?? ""} onChange={(e) => setS({ ...s, heure: e.target.value || null })} />
      </div>
      <Champ label="Lieu" value={s.lieu} onChange={(e) => setS({ ...s, lieu: e.target.value })} />
      <Champ label="Thème" value={s.theme} onChange={(e) => setS({ ...s, theme: e.target.value })} />
      <ZoneTexte label="Objectif de la séance" value={s.objectif} onChange={(e) => setS({ ...s, objectif: e.target.value })} />
      <ZoneTexte label="Matériel" rows={2} value={s.materiel} onChange={(e) => setS({ ...s, materiel: e.target.value })} />
      <ZoneTexte label="Sécurité" rows={2} value={s.securite} onChange={(e) => setS({ ...s, securite: e.target.value })} />
      <ZoneTexte
        label="Bilan (après la séance)"
        aide="Ce qui a marché, ce qui est à revoir, pour la prochaine fois."
        rows={4}
        value={s.bilan}
        onChange={(e) => setS({ ...s, bilan: e.target.value })}
      />
      <MessageErreur>{erreur}</MessageErreur>
      <Bouton onClick={enregistrer}>Enregistrer</Bouton>
      {message && (
        <p role="status" className="text-center font-semibold">
          {message}
        </p>
      )}

      <Carte className="space-y-3">
        <h3 className="font-bold">Copier cette séance</h3>
        <Champ label="Nouvelle date" type="date" value={dateCopie} onChange={(e) => setDateCopie(e.target.value)} />
        <Bouton
          variante="secondaire"
          onClick={async () => {
            try {
              const { id } = await dupliquerSeance(s.id, dateCopie);
              router.push(`/seances/${id}`);
            } catch (e) {
              setErreur(messageErreur(e));
            }
          }}
        >
          <Copy aria-hidden /> Copier
        </Bouton>
      </Carte>

      <BoutonConfirmer
        confirmation="Supprimer cette séance ?"
        onConfirmer={async () => {
          try {
            await supprimerSeance(s.id);
            router.replace("/seances");
          } catch (e) {
            setErreur(messageErreur(e));
          }
        }}
      >
        Supprimer la séance
      </BoutonConfirmer>
    </div>
  );
}

// ------------------------------------------------------------------- Page

function DetailSeance({ id }: { id: string }) {
  const [seance, setSeance] = useState<Seance | null>(null);
  const [erreur, setErreur] = useState("");
  const [onglet, setOnglet] = useState<Onglet>("programme");

  const charger = useCallback(async () => {
    try {
      setSeance(await lireSeance(id));
    } catch (e) {
      setErreur(messageErreur(e));
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement au montage
    charger();
  }, [charger]);

  if (erreur) return <MessageErreur>{erreur}</MessageErreur>;
  if (!seance) return <Chargement />;

  const onglets: { cle: Onglet; label: string }[] = [
    { cle: "programme", label: "Programme" },
    { cle: "presences", label: "Présences" },
    { cle: "infos", label: "Infos & bilan" },
  ];

  return (
    <div className="space-y-4">
      <TitrePage retour="/seances">{seance.equipe_nom}</TitrePage>
      <p className="-mt-3 text-doux first-letter:uppercase">
        {dateLongue(seance.date)}
        {seance.heure && ` à ${seance.heure}`}
      </p>
      {seance.theme && <Pastille active>{seance.theme}</Pastille>}

      <BoutonFicheSeance seance={seance} />
      <BoutonLien href={`/seances/${id}/fiche`} variante="secondaire">
        <Printer aria-hidden /> Fiche BPJEPS automatique (imprimer / PDF)
      </BoutonLien>

      <div role="tablist" className="grid grid-cols-3 gap-1 rounded-lg bg-bord/50 p-1">
        {onglets.map((o) => (
          <button
            key={o.cle}
            role="tab"
            aria-selected={onglet === o.cle}
            onClick={() => setOnglet(o.cle)}
            className={`min-h-12 rounded-md text-sm font-bold ${onglet === o.cle ? "bg-surface shadow" : "text-doux"}`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {onglet === "programme" && <Programme seance={seance} onChange={(blocs) => setSeance({ ...seance, blocs })} />}
      {onglet === "presences" && <Presences key={seance.equipe_id} seance={seance} />}
      {onglet === "infos" && (
        <Infos
          seance={seance}
          onMaj={(s) => {
            // Si l'équipe change, on recharge (la liste des joueurs change).
            if (s.equipe_id !== seance.equipe_id) charger();
            else setSeance({ ...seance, ...s });
          }}
        />
      )}
    </div>
  );
}

export default function PageSeance() {
  const { id } = useParams<{ id: string }>();
  return (
    <Protege>
      <DetailSeance id={id} />
    </Protege>
  );
}

/** Case de présence : une couleur et une icône par statut (vide = pas encore noté). */
function MarquePresence({ statut }: { statut: string | null }) {
  const styles: Record<string, { classe: string; Icone: typeof Check }> = {
    present: { classe: "bg-succes text-white", Icone: Check },
    absent: { classe: "bg-danger text-white", Icone: X },
    excuse: { classe: "bg-doux text-surface", Icone: Minus },
    blesse: { classe: "bg-orange text-[#131c31]", Icone: Bandage },
  };
  const st = statut ? styles[statut] : null;
  if (!st) return <span aria-hidden className="h-8 w-8 shrink-0 rounded-md border-2 border-bord" />;
  return (
    <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${st.classe}`}>
      <st.Icone size={20} strokeWidth={2.5} />
    </span>
  );
}
