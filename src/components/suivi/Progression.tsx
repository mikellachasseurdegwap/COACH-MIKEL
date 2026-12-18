"use client";
// =====================================================================
// Progression d'un joueur : objectifs par domaine + une note par mois
// (1 à 5) avec une petite courbe. Utile pour les entretiens et les parents.
// =====================================================================
import { useState } from "react";
import { Bouton, Carte, Champ, MessageErreur, Selecteur } from "@/components/ui";
import { ajouterObjectif, marquerObjectif, noter, supprimerObjectif, type Suivi } from "@/lib/donnees-suivi";
import { DOMAINES, derniersMois, moisCourt, moisDe, pointsCourbe, tendance, type Domaine } from "@/lib/regles-suivi";
import { messageErreur } from "@/lib/regles";
import { Plus, X } from "lucide-react";

const LARGEUR = 300;
const HAUTEUR = 70;

function Courbe({ notes, mois }: { notes: Record<string, number>; mois: string[] }) {
  const points = pointsCourbe(mois, notes, LARGEUR, HAUTEUR);
  return (
    <svg viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} className="h-16 w-full" role="img" aria-label="Évolution des notes">
      {[1, 3, 5].map((n) => {
        const y = HAUTEUR - 10 - ((n - 1) / 4) * (HAUTEUR - 20);
        return <line key={n} x1="10" x2={LARGEUR - 10} y1={y} y2={y} stroke="var(--bord)" strokeDasharray="3 4" />;
      })}
      {points.length > 1 && (
        <polyline points={points.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="var(--orange)" strokeWidth="3" strokeLinejoin="round" />
      )}
      {points.map((p) => (
        <circle key={p.mois} cx={p.x} cy={p.y} r="5" fill="var(--orange)">
          <title>{`${moisCourt(p.mois)} : ${p.note}/5`}</title>
        </circle>
      ))}
    </svg>
  );
}

export function Progression({ joueurId, suivi, onMaj }: { joueurId: string; suivi: Suivi; onMaj: (s: Suivi) => void }) {
  const [domaineNouveau, setDomaineNouveau] = useState<Domaine>("tir");
  const [intitule, setIntitule] = useState("");
  const [erreur, setErreur] = useState("");
  const moisActuel = moisDe();
  const mois = derniersMois(6);

  async function essayer(action: () => Promise<void>) {
    setErreur("");
    try {
      await action();
    } catch (e) {
      setErreur(messageErreur(e));
    }
  }

  return (
    <div className="space-y-4">
      <MessageErreur>{erreur}</MessageErreur>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Note du mois ({moisCourt(moisActuel)})</h2>
        <p className="text-sm text-doux">1 = à travailler · 5 = très bien. Une note par mois suffit.</p>
        {(Object.keys(DOMAINES) as Domaine[]).map((d) => {
          const notes = Object.fromEntries(suivi.evaluations.filter((e) => e.domaine === d).map((e) => [e.mois, e.note]));
          const t = tendance(suivi.evaluations.filter((e) => e.domaine === d).map((e) => e.note));
          return (
            <Carte key={d} className="space-y-2">
              <p className="font-bold">
                {DOMAINES[d]} {t && <span className="text-orange">{t}</span>}
              </p>
              <div className="flex gap-1" role="group" aria-label={`Note ${DOMAINES[d]}`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    aria-pressed={notes[moisActuel] === n}
                    className={`chiffres h-11 flex-1 rounded-md border font-display text-lg font-bold ${notes[moisActuel] === n ? "border-orange bg-orange text-[#131c31]" : "border-bord"}`}
                    onClick={() =>
                      essayer(async () => {
                        await noter(joueurId, { domaine: d, mois: moisActuel, note: n });
                        onMaj({
                          ...suivi,
                          evaluations: [
                            ...suivi.evaluations.filter((e) => !(e.domaine === d && e.mois === moisActuel)),
                            { domaine: d, mois: moisActuel, note: n },
                          ].sort((a, b) => a.mois.localeCompare(b.mois)),
                        });
                      })
                    }
                  >
                    {n}
                  </button>
                ))}
              </div>
              {Object.keys(notes).length > 0 && <Courbe notes={notes} mois={mois} />}
            </Carte>
          );
        })}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Objectifs</h2>
        {suivi.objectifs.length === 0 && <p className="text-doux">Pas encore d&apos;objectif.</p>}
        <ul className="space-y-2">
          {suivi.objectifs.map((o) => (
            <li key={o.id}>
              <Carte className="flex items-center gap-3">
                <input
                  type="checkbox"
                  aria-label="Objectif atteint"
                  className="h-6 w-6 shrink-0 accent-[var(--orange)]"
                  checked={o.atteint}
                  onChange={(e) =>
                    essayer(async () => {
                      await marquerObjectif(o.id, e.target.checked);
                      onMaj({ ...suivi, objectifs: suivi.objectifs.map((x) => (x.id === o.id ? { ...x, atteint: !o.atteint } : x)) });
                    })
                  }
                />
                <span className={`flex-1 ${o.atteint ? "text-doux line-through" : ""}`}>
                  <span className="text-sm">{DOMAINES[o.domaine]}</span>
                  <br />
                  {o.intitule}
                </span>
                <button
                  aria-label="Supprimer l'objectif"
                  className="h-10 w-10 rounded-lg border border-bord text-danger"
                  onClick={() =>
                    essayer(async () => {
                      await supprimerObjectif(o.id);
                      onMaj({ ...suivi, objectifs: suivi.objectifs.filter((x) => x.id !== o.id) });
                    })
                  }
                >
                  <X aria-hidden size={18} />
                </button>
              </Carte>
            </li>
          ))}
        </ul>
        <Carte className="space-y-3">
          <Selecteur label="Domaine" value={domaineNouveau} onChange={(e) => setDomaineNouveau(e.target.value as Domaine)}>
            {Object.entries(DOMAINES).map(([cle, label]) => (
              <option key={cle} value={cle}>
                {label}
              </option>
            ))}
          </Selecteur>
          <Champ label="Nouvel objectif" placeholder="Ex. : réussir 6 lancers francs sur 10" value={intitule} onChange={(e) => setIntitule(e.target.value)} />
          <Bouton
            disabled={!intitule.trim()}
            onClick={() =>
              essayer(async () => {
                const o = await ajouterObjectif(joueurId, domaineNouveau, intitule);
                onMaj({ ...suivi, objectifs: [...suivi.objectifs, o] });
                setIntitule("");
              })
            }
          >
            <Plus aria-hidden /> Ajouter l&apos;objectif
          </Bouton>
        </Carte>
      </section>
    </div>
  );
}
