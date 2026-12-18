"use client";
// =====================================================================
// Liste des plays : recherche, filtres (thème, équipe), création.
// =====================================================================
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { Bouton, Carte, Champ, Chargement, MessageErreur, Selecteur, TitrePage, LISTE, LIGNE } from "@/components/ui";
import { listerEquipes, type Equipe } from "@/lib/donnees";
import { creerPlay, listerPlays, type ResumePlay } from "@/lib/donnees-plays";
import { messageErreur } from "@/lib/regles";
import { THEMES_PLAYS, contenuDeDepart, filtrerPlays, type Terrain } from "@/lib/regles-plays";
import { Plus, Star } from "lucide-react";

function ListePlays() {
  const router = useRouter();
  const [plays, setPlays] = useState<ResumePlay[] | null>(null);
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [erreur, setErreur] = useState("");
  const [texte, setTexte] = useState("");
  const [theme, setTheme] = useState("");
  const [equipe, setEquipe] = useState("");
  const [choixTerrain, setChoixTerrain] = useState(false);
  const [creation, setCreation] = useState(false);

  useEffect(() => {
    Promise.all([listerPlays(), listerEquipes().catch(() => [])])
      .then(([p, e]) => {
        setPlays(p);
        setEquipes(e);
      })
      .catch((e) => {
        setErreur(messageErreur(e));
        setPlays([]);
      });
  }, []);

  const visibles = useMemo(() => filtrerPlays(plays ?? [], { texte, theme, equipe }), [plays, texte, theme, equipe]);
  const nomEquipe = (id: string | null) => equipes.find((e) => e.id === id)?.nom;

  async function nouveau(terrain: Terrain) {
    setCreation(true);
    try {
      const p = await creerPlay({
        titre: "Nouveau play",
        terrain,
        equipe_id: equipe || null,
        theme: theme || "",
        notes: "",
        favori: false,
        contenu: contenuDeDepart(terrain),
      });
      router.push(`/plays/${p.id}`);
    } catch (e) {
      setErreur(messageErreur(e));
      setCreation(false);
    }
  }

  if (plays === null) return <Chargement />;

  return (
    <div className="space-y-4">
      <TitrePage>Mes plays</TitrePage>
      <MessageErreur>{erreur}</MessageErreur>

      {choixTerrain ? (
        <Carte className="space-y-3">
          <h2 className="text-lg font-bold">Sur quel terrain ?</h2>
          <div className="grid grid-cols-2 gap-2">
            <Bouton type="button" disabled={creation} onClick={() => nouveau("demi")}>
              Demi-terrain
            </Bouton>
            <Bouton type="button" disabled={creation} onClick={() => nouveau("complet")}>
              Terrain complet
            </Bouton>
          </div>
          <Bouton type="button" variante="secondaire" onClick={() => setChoixTerrain(false)}>
            Annuler
          </Bouton>
        </Carte>
      ) : (
        <Bouton type="button" onClick={() => setChoixTerrain(true)}>
          <Plus aria-hidden /> Nouveau play
        </Bouton>
      )}

      {plays.length > 0 && (
        <div className="space-y-3">
          <Champ label="Chercher" type="search" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Nom ou thème" />
          <div className="grid grid-cols-2 gap-3">
            <Selecteur label="Thème" value={theme} onChange={(e) => setTheme(e.target.value)}>
              <option value="">Tous</option>
              {THEMES_PLAYS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Selecteur>
            <Selecteur label="Équipe" value={equipe} onChange={(e) => setEquipe(e.target.value)}>
              <option value="">Toutes</option>
              {equipes.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nom}
                </option>
              ))}
            </Selecteur>
          </div>
        </div>
      )}

      {plays.length === 0 && !erreur && (
        <p className="text-doux">Pas encore de play. Crée le premier : place tes joueurs, dessine les flèches, puis appuie sur « Animer ».</p>
      )}
      {plays.length > 0 && visibles.length === 0 && <p className="text-doux">Aucun play ne correspond.</p>}

      <ul className={visibles.length ? LISTE : ""}>
        {visibles.map((p) => (
          <li key={p.id}>
            <Link href={`/plays/${p.id}`} className={`${LIGNE} justify-between`}>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-lg font-semibold">
                    {p.favori && <Star aria-label="Favori" size={16} className="shrink-0 fill-orange text-orange" />}
                    {p.titre}
                  </p>
                  <p className="text-doux">
                    {[p.theme, nomEquipe(p.equipe_id), p.terrain === "demi" ? "Demi-terrain" : "Terrain complet"]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="chiffres shrink-0 text-right text-sm text-doux">
                  {p.nb_etapes} {p.nb_etapes === 1 ? "étape" : "étapes"}
                </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PagePlays() {
  return (
    <Protege>
      <ListePlays />
    </Protege>
  );
}
