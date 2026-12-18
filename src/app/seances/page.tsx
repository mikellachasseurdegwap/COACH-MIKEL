"use client";
// =====================================================================
// Séances : liste (à venir / passées), filtre par équipe, nouvelle séance.
// =====================================================================
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { Bouton, Carte, Chargement, Champ, MessageErreur, Selecteur, TitrePage, LISTE, LIGNE } from "@/components/ui";
import { listerEquipes, type Equipe } from "@/lib/donnees";
import { creerSeance, listerSeances, type SeanceResume } from "@/lib/donnees-seances";
import { messageErreur, validerSeance } from "@/lib/regles";
import { aujourdhui, dateCourte } from "@/lib/dates";
import { Plus } from "lucide-react";

function ListeSeances() {
  const router = useRouter();
  const [equipes, setEquipes] = useState<Equipe[]>([]);
  const [seances, setSeances] = useState<SeanceResume[] | null>(null);
  const [filtre, setFiltre] = useState("");
  const [erreur, setErreur] = useState("");
  const [formOuvert, setFormOuvert] = useState(false);
  const [nouvelle, setNouvelle] = useState({ equipe_id: "", date: aujourdhui(), heure: "18:00", theme: "" });

  const charger = useCallback(async () => {
    try {
      const [e, s] = await Promise.all([listerEquipes(), listerSeances()]);
      setEquipes(e);
      setSeances(s);
      setNouvelle((n) => ({ ...n, equipe_id: n.equipe_id || e[0]?.id || "" }));
    } catch (err) {
      setErreur(messageErreur(err));
      setSeances([]);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement au montage
    charger();
  }, [charger]);

  async function creer(e: FormEvent) {
    e.preventDefault();
    const saisie = { ...nouvelle, lieu: "", objectif: "", materiel: "", securite: "", bilan: "" };
    if (!validerSeance(saisie).ok) return setErreur("Choisis une équipe et une date.");
    try {
      const { id } = await creerSeance(saisie);
      router.push(`/seances/${id}`);
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  if (seances === null) return <Chargement />;

  const visibles = seances.filter((s) => !filtre || s.equipe_id === filtre);
  const auj = aujourdhui();
  const aVenir = visibles.filter((s) => s.date >= auj).reverse();
  const passees = visibles.filter((s) => s.date < auj);

  const Ligne = ({ s }: { s: SeanceResume }) => (
    <li>
      <Link href={`/seances/${s.id}`} className={`${LIGNE} justify-between`}>
          <div>
            <p className="chiffres font-semibold">
              {dateCourte(s.date)} {s.heure && `· ${s.heure}`}
            </p>
            <p className="text-doux">
              {s.equipe_nom}
              {s.theme && ` · ${s.theme}`}
            </p>
          </div>
          <div className="chiffres text-right text-sm text-doux">
            <p>{s.duree_totale} min</p>
            {s.nb_presents > 0 && <p>{s.nb_presents} présents</p>}
          </div>
      </Link>
    </li>
  );

  return (
    <div className="space-y-4">
      <TitrePage>Séances</TitrePage>
      <MessageErreur>{erreur}</MessageErreur>

      {formOuvert ? (
        <Carte>
          <form onSubmit={creer} className="space-y-3">
            <h2 className="text-lg font-bold">Nouvelle séance</h2>
            <Selecteur label="Équipe" value={nouvelle.equipe_id} onChange={(e) => setNouvelle({ ...nouvelle, equipe_id: e.target.value })}>
              {equipes.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nom}
                </option>
              ))}
            </Selecteur>
            <div className="grid grid-cols-2 gap-3">
              <Champ label="Date" type="date" value={nouvelle.date} onChange={(e) => setNouvelle({ ...nouvelle, date: e.target.value })} />
              <Champ label="Heure" type="time" value={nouvelle.heure} onChange={(e) => setNouvelle({ ...nouvelle, heure: e.target.value })} />
            </div>
            <Champ
              label="Thème"
              placeholder="Ex. : tir en course"
              value={nouvelle.theme}
              onChange={(e) => setNouvelle({ ...nouvelle, theme: e.target.value })}
            />
            <Bouton type="submit">Créer et préparer</Bouton>
          </form>
        </Carte>
      ) : (
        <Bouton onClick={() => setFormOuvert(true)} disabled={equipes.length === 0}>
          <Plus aria-hidden /> Nouvelle séance
        </Bouton>
      )}

      {equipes.length > 1 && (
        <Selecteur label="Équipe" value={filtre} onChange={(e) => setFiltre(e.target.value)}>
          <option value="">Toutes les équipes</option>
          {equipes.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nom}
            </option>
          ))}
        </Selecteur>
      )}

      <section className="space-y-2">
        <h2 className="text-xl font-bold">À venir</h2>
        {aVenir.length === 0 && <p className="text-doux">Aucune séance prévue.</p>}
        <ul className={aVenir.length ? LISTE : ""}>
          {aVenir.map((s) => (
            <Ligne key={s.id} s={s} />
          ))}
        </ul>
      </section>
      {passees.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold">Passées</h2>
          <ul className={LISTE}>
            {passees.map((s) => (
              <Ligne key={s.id} s={s} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function PageSeances() {
  return (
    <Protege>
      <ListeSeances />
    </Protege>
  );
}
