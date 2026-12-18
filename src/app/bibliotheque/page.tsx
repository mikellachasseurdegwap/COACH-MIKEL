"use client";
// =====================================================================
// Bibliothèque d'exercices : recherche, filtres (thème, catégorie,
// exercices adaptés, favoris), et création d'un exercice.
// =====================================================================
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Protege } from "@/components/Session";
import { BoutonLien, Chargement, Champ, MessageErreur, Pastille, Selecteur, TitrePage, LISTE } from "@/components/ui";
import { listerExercices, type Exercice } from "@/lib/donnees-seances";
import { CATEGORIES, THEMES, filtrerExercices, messageErreur } from "@/lib/regles";
import { Accessibility, Plus, Star } from "lucide-react";

function Bibliotheque() {
  const [liste, setListe] = useState<Exercice[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [texte, setTexte] = useState("");
  const [theme, setTheme] = useState("");
  const [categorie, setCategorie] = useState("");
  const [adaptes, setAdaptes] = useState(false);
  const [favoris, setFavoris] = useState(false);

  useEffect(() => {
    listerExercices()
      .then(setListe)
      .catch((e) => {
        setErreur(messageErreur(e));
        setListe([]);
      });
  }, []);

  const resultats = useMemo(
    () => filtrerExercices(liste ?? [], { texte, theme, categorie, adaptes, favoris }),
    [liste, texte, theme, categorie, adaptes, favoris],
  );

  if (liste === null) return <Chargement />;

  return (
    <div className="space-y-4">
      <TitrePage>Bibliothèque</TitrePage>
      <MessageErreur>{erreur}</MessageErreur>
      <BoutonLien href="/bibliotheque/nouveau"><Plus aria-hidden /> Nouvel exercice</BoutonLien>

      <Champ label="Chercher" type="search" placeholder="Ex. : tir, écran, dribble…" value={texte} onChange={(e) => setTexte(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Selecteur label="Thème" value={theme} onChange={(e) => setTheme(e.target.value)}>
          <option value="">Tous</option>
          {THEMES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Selecteur>
        <Selecteur label="Catégorie" value={categorie} onChange={(e) => setCategorie(e.target.value)}>
          <option value="">Toutes</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Selecteur>
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => setAdaptes(!adaptes)}
          aria-pressed={adaptes}
          className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md border font-semibold ${adaptes ? "border-orange bg-orange/10 ring-1 ring-orange" : "border-bord bg-surface"}`}
        >
          <Accessibility aria-hidden size={18} /> Exercices adaptés
        </button>
        <button
          onClick={() => setFavoris(!favoris)}
          aria-pressed={favoris}
          className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-md border font-semibold ${favoris ? "border-orange bg-orange/10 ring-1 ring-orange" : "border-bord bg-surface"}`}
        >
          <Star aria-hidden size={18} /> Favoris
        </button>
      </div>

      <p className="text-doux">
        {resultats.length} exercice{resultats.length > 1 ? "s" : ""}
      </p>
      <ul className={resultats.length ? LISTE : ""}>
        {resultats.map((e) => (
          <li key={e.id}>
            <Link href={`/bibliotheque/${e.id}`} className="block px-4 py-3 hover:bg-orange/5">
                <p className="flex items-center gap-1.5 text-lg leading-snug font-semibold">
                  {e.favori && <Star aria-label="Favori" size={16} className="shrink-0 fill-orange text-orange" />}
                  {e.titre}
                </p>
                <p className="mt-1 text-doux">{e.objectif}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Pastille>{e.theme}</Pastille>
                  <Pastille>{e.duree_min} min</Pastille>
                  {e.categories.length === 0 ? <Pastille>Tous</Pastille> : <Pastille>{e.categories.join(", ")}</Pastille>}
                  {e.adaptations && (
                    <Pastille>
                      <Accessibility aria-hidden /> adapté
                    </Pastille>
                  )}
                </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PageBibliotheque() {
  return (
    <Protege>
      <Bibliotheque />
    </Protege>
  );
}
