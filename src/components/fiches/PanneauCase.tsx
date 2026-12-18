"use client";
// =====================================================================
// Panneau de réglage de la case choisie : son contenu, sa largeur,
// son cadre, et les boutons monter / descendre / copier / supprimer.
// =====================================================================
import { useState } from "react";
import { Bouton, Champ, Selecteur, ZoneTexte } from "@/components/ui";
import type { Exercice } from "@/lib/donnees-seances";
import type { ResumePlay } from "@/lib/donnees-plays";
import {
  changerTableau,
  LARGEURS,
  LIMITES,
  RUBRIQUES_EXERCICE,
  TYPES_CASE,
  type Case,
  type Largeur,
} from "@/lib/regles-fiches";
import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";

/** Réduit une photo dans le téléphone avant de la ranger dans la fiche. */
async function reduireImage(fichier: File): Promise<string> {
  const url = URL.createObjectURL(fichier);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = ko;
      i.src = url;
    });
    for (const [cote, qualite] of [
      [1400, 0.82],
      [1100, 0.75],
      [800, 0.7],
      [600, 0.6],
    ] as const) {
      const r = Math.min(1, cote / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * r);
      c.height = Math.round(img.height * r);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL("image/jpeg", qualite);
      if (data.length <= LIMITES.image) return data;
    }
    throw new Error("IMAGE_TROP_LOURDE");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function PetitBouton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-md border border-bord bg-surface px-2 text-sm font-semibold disabled:opacity-40"
      {...props}
    />
  );
}

export function PanneauCase({
  c,
  exercices,
  plays,
  changer,
  monter,
  descendre,
  copier,
  supprimer,
  fermer,
}: {
  c: Case;
  exercices: Exercice[];
  plays: ResumePlay[];
  changer: (m: Partial<Case>) => void;
  monter?: () => void;
  descendre?: () => void;
  copier: () => void;
  supprimer: () => void;
  fermer: () => void;
}) {
  const [erreurImage, setErreurImage] = useState("");
  const type = TYPES_CASE.find((t) => t.type === c.type)!;
  const avecTitre = !["titre", "exercice", "play"].includes(c.type);

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 max-h-[62vh] overflow-y-auto rounded-t-3xl border-t-4 border-orange bg-fond p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl print:hidden">
      <div className="mx-auto max-w-xl space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-lg font-bold">
            {type.icone} {type.nom}
          </p>
          <button
            type="button"
            onClick={fermer}
            className="min-h-12 rounded-md bg-nuit px-4 font-bold text-white"
          >
            OK
          </button>
        </div>

        {/* Place de la case */}
        <div className="flex gap-2">
          <PetitBouton onClick={monter} disabled={!monter} aria-label="Monter">
            <ArrowUp aria-hidden size={16} /> Monter
          </PetitBouton>
          <PetitBouton
            onClick={descendre}
            disabled={!descendre}
            aria-label="Descendre"
          >
            <ArrowDown aria-hidden size={16} /> Descendre
          </PetitBouton>
          <PetitBouton onClick={copier}><Copy aria-hidden size={16} /> Copier</PetitBouton>
          <PetitBouton
            onClick={supprimer}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-md border border-danger px-2 text-sm font-semibold text-danger"
          >
            <Trash2 aria-hidden size={18} /> Retirer
          </PetitBouton>
        </div>

        <div>
          <p className="mb-1 font-semibold">Largeur</p>
          <div className="flex gap-2">
            {LARGEURS.map((l) => (
              <button
                key={l.valeur}
                type="button"
                onClick={() => changer({ largeur: l.valeur as Largeur })}
                className={`min-h-12 flex-1 rounded-md border-2 px-1 text-sm font-bold ${
                  c.largeur === l.valeur
                    ? "border-orange bg-orange text-nuit"
                    : "border-bord bg-surface"
                }`}
              >
                {l.nom}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-4">
          <label className="flex min-h-12 items-center gap-2 font-semibold">
            <input
              type="checkbox"
              className="h-6 w-6"
              checked={c.cadre}
              onChange={(e) => changer({ cadre: e.target.checked })}
            />
            Encadré
          </label>
          <label className="flex min-h-12 items-center gap-2 font-semibold">
            <input
              type="checkbox"
              className="h-6 w-6"
              checked={c.fond}
              onChange={(e) => changer({ fond: e.target.checked })}
            />
            Fond gris
          </label>
        </div>

        {/* Contenu selon le type */}
        {c.type === "exercice" && (
          <>
            <Selecteur
              label="Exercice"
              value={c.lien_id ?? ""}
              onChange={(e) => changer({ lien_id: e.target.value || null })}
            >
              <option value="">— choisir —</option>
              {exercices.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.titre} ({x.theme})
                </option>
              ))}
            </Selecteur>
            <Champ
              label="Titre affiché (vide = nom de l'exercice)"
              value={c.titre}
              onChange={(e) => changer({ titre: e.target.value })}
            />
            <div>
              <p className="mb-1 font-semibold">Ce que je montre</p>
              <div className="flex flex-wrap gap-2">
                {RUBRIQUES_EXERCICE.map(([k, nom]) => {
                  const actif = c.rubriques.includes(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() =>
                        changer({
                          rubriques: actif
                            ? c.rubriques.filter((r) => r !== k)
                            : [...c.rubriques, k],
                        })
                      }
                      className={`min-h-10 rounded-md border px-3 text-sm font-semibold ${
                        actif
                          ? "border-orange bg-orange text-nuit"
                          : "border-bord bg-surface"
                      }`}
                    >
                      {nom}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {c.type === "play" && (
          <>
            <Selecteur
              label="Schéma de jeu"
              value={c.lien_id ?? ""}
              onChange={(e) => changer({ lien_id: e.target.value || null })}
            >
              <option value="">— choisir —</option>
              {plays.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.titre}
                </option>
              ))}
            </Selecteur>
            <Champ
              label="Titre affiché (vide = nom du play)"
              value={c.titre}
              onChange={(e) => changer({ titre: e.target.value })}
            />
          </>
        )}

        {c.type === "terrain" && (
          <div className="flex gap-2">
            {(["demi", "complet"] as const).map((t) => (
              <PetitBouton
                key={t}
                onClick={() => changer({ terrain: t })}
                className={`min-h-12 flex-1 rounded-md border-2 text-sm font-bold ${c.terrain === t ? "border-orange bg-orange text-nuit" : "border-bord bg-surface"}`}
              >
                {t === "demi" ? "Demi-terrain" : "Terrain complet"}
              </PetitBouton>
            ))}
          </div>
        )}

        {avecTitre && c.type !== "champ" && (
          <Champ
            label="Titre de la case (facultatif)"
            value={c.titre}
            onChange={(e) => changer({ titre: e.target.value })}
          />
        )}
        {c.type === "champ" && (
          <div className="grid grid-cols-2 gap-2">
            <Champ
              label="Étiquette"
              value={c.titre}
              onChange={(e) => changer({ titre: e.target.value })}
            />
            <Champ
              label="Valeur (vide = à remplir au stylo)"
              value={c.texte}
              onChange={(e) => changer({ texte: e.target.value })}
            />
          </div>
        )}
        {c.type === "titre" && (
          <Champ
            label="Texte du titre"
            value={c.texte}
            onChange={(e) => changer({ texte: e.target.value })}
          />
        )}
        {c.type === "texte" && (
          <ZoneTexte
            label="Texte"
            rows={5}
            value={c.texte}
            onChange={(e) => changer({ texte: e.target.value })}
          />
        )}
        {c.type === "liste" && (
          <>
            <ZoneTexte
              label="Un point par ligne"
              rows={5}
              value={c.texte}
              onChange={(e) => changer({ texte: e.target.value })}
            />
            <label className="flex min-h-12 items-center gap-2 font-semibold">
              <input
                type="checkbox"
                className="h-6 w-6"
                checked={c.a_cocher}
                onChange={(e) => changer({ a_cocher: e.target.checked })}
              />
              Cases à cocher au lieu de puces
            </label>
          </>
        )}
        {["exercice", "play", "terrain", "image"].includes(c.type) && (
          <ZoneTexte
            label="Notes sous la case (facultatif)"
            rows={2}
            value={c.texte}
            onChange={(e) => changer({ texte: e.target.value })}
          />
        )}
        {c.type === "lignes" && (
          <Champ
            label="Nombre de lignes"
            type="number"
            min={1}
            max={40}
            value={c.nb_lignes}
            onChange={(e) =>
              changer({
                nb_lignes: Math.max(
                  1,
                  Math.min(40, Number(e.target.value) || 1),
                ),
              })
            }
          />
        )}

        {c.type === "image" && (
          <label className="block">
            <span className="mb-1 block font-semibold">Photo</span>
            <input
              type="file"
              accept="image/*"
              className="block w-full text-base"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setErreurImage("");
                try {
                  changer({ image: await reduireImage(f) });
                } catch {
                  setErreurImage("Image impossible à lire ou trop lourde.");
                }
              }}
            />
            {erreurImage && (
              <span className="mt-1 block font-semibold text-danger">
                {erreurImage}
              </span>
            )}
          </label>
        )}

        {c.type === "tableau" && (
          <div className="space-y-2">
            <div className="overflow-x-auto">
              <table className="border-collapse">
                <tbody>
                  {c.cellules.map((ligne, i) => (
                    <tr key={i}>
                      {ligne.map((cel, j) => (
                        <td key={j} className="p-0.5">
                          <textarea
                            rows={i === 0 ? 1 : 2}
                            value={cel}
                            aria-label={`Ligne ${i + 1}, colonne ${j + 1}`}
                            onChange={(e) =>
                              changer({
                                cellules: c.cellules.map((l, a) =>
                                  a === i
                                    ? l.map((x, b) =>
                                        b === j ? e.target.value : x,
                                      )
                                    : l,
                                ),
                              })
                            }
                            className={`w-32 rounded-lg border border-bord bg-surface p-2 text-sm outline-none focus:border-orange ${
                              i === 0 ? "font-bold" : ""
                            }`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <PetitBouton
                onClick={() =>
                  changer({ cellules: changerTableau(c.cellules, "ligne+") })
                }
              >
                + Ligne
              </PetitBouton>
              <PetitBouton
                onClick={() =>
                  changer({ cellules: changerTableau(c.cellules, "ligne-") })
                }
              >
                − Ligne
              </PetitBouton>
              <PetitBouton
                onClick={() =>
                  changer({ cellules: changerTableau(c.cellules, "colonne+") })
                }
              >
                + Col.
              </PetitBouton>
              <PetitBouton
                onClick={() =>
                  changer({ cellules: changerTableau(c.cellules, "colonne-") })
                }
              >
                − Col.
              </PetitBouton>
            </div>
          </div>
        )}

        <Bouton type="button" variante="secondaire" onClick={fermer}>
          Fermer
        </Bouton>
      </div>
    </div>
  );
}
