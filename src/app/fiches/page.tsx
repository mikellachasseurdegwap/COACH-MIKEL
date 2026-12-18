"use client";
// =====================================================================
// Mes fiches : celles que j'ai montées, et des modèles pour démarrer.
// =====================================================================
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Protege } from "@/components/Session";
import { Carte, Chargement, MessageErreur, TitrePage } from "@/components/ui";
import { creerFiche, listerFiches, type ResumeFiche } from "@/lib/donnees-fiches";
import { messageErreur } from "@/lib/regles";
import { MODELES } from "@/lib/regles-fiches";

function ListeFiches() {
  const router = useRouter();
  const [fiches, setFiches] = useState<ResumeFiche[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [creation, setCreation] = useState(false);

  useEffect(() => {
    listerFiches()
      .then(setFiches)
      .catch((e) => {
        setErreur(messageErreur(e));
        setFiches([]);
      });
  }, []);

  async function partirDe(idModele: string) {
    const m = MODELES.find((x) => x.id === idModele)!;
    setCreation(true);
    try {
      const f = await creerFiche(m.fabriquer());
      router.push(`/fiches/${f.id}`);
    } catch (e) {
      setErreur(messageErreur(e));
      setCreation(false);
    }
  }

  if (fiches === null) return <Chargement />;

  return (
    <div className="space-y-5">
      <TitrePage>Mes fiches</TitrePage>
      <MessageErreur>{erreur}</MessageErreur>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Nouvelle fiche</h2>
        <div className="grid grid-cols-2 gap-2">
          {MODELES.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={creation}
              onClick={() => partirDe(m.id)}
              className="min-h-24 rounded-2xl border-2 border-bord bg-surface p-3 text-left hover:border-orange disabled:opacity-50"
            >
              <span className="block font-bold">{m.nom}</span>
              <span className="block text-sm text-doux">{m.description}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-doux">
          Tout se modifie ensuite : ajoute, déplace, agrandis ou retire les cases comme tu veux.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold">Mes fiches ({fiches.length})</h2>
        {fiches.length === 0 && <p className="text-doux">Aucune fiche pour l&apos;instant.</p>}
        <ul className="space-y-2">
          {fiches.map((f) => (
            <li key={f.id}>
              <Link href={`/fiches/${f.id}`}>
                <Carte className="flex items-center justify-between gap-3 hover:border-orange">
                  <span>
                    <span className="block font-bold">{f.titre}</span>
                    <span className="block text-sm text-doux">
                      {f.format} {f.orientation} · {f.nb_cases} case{f.nb_cases > 1 ? "s" : ""} · modifiée le{" "}
                      {new Date(f.modifie_le).toLocaleDateString("fr-FR")}
                    </span>
                  </span>
                  <span aria-hidden className="text-2xl">
                    ›
                  </span>
                </Carte>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <Protege>
      <ListeFiches />
    </Protege>
  );
}
