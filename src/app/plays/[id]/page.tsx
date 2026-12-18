"use client";
// Page d'un play : charge le play puis ouvre l'éditeur.
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Protege } from "@/components/Session";
import { EditeurPlay } from "@/components/plays/EditeurPlay";
import { Chargement, MessageErreur, TitrePage } from "@/components/ui";
import { lirePlay, type Play } from "@/lib/donnees-plays";
import { messageErreur } from "@/lib/regles";
import { lireContenu } from "@/lib/regles-plays";

function ChargerPlay({ id }: { id: string }) {
  const [play, setPlay] = useState<Play | null | undefined>(undefined);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    lirePlay(id)
      .then((p) => {
        // Le dessin est revérifié ici aussi (au cas où il viendrait d'une ancienne version).
        const contenu = lireContenu(p.contenu, p.terrain);
        if (!contenu) throw new Error("SAISIE_INVALIDE");
        setPlay({ ...p, contenu });
      })
      .catch((e) => {
        setErreur(messageErreur(e));
        setPlay(null);
      });
  }, [id]);

  if (play === undefined) return <Chargement />;
  if (play === null) {
    return (
      <div className="space-y-4">
        <TitrePage retour="/plays">Play introuvable</TitrePage>
        <MessageErreur>{erreur}</MessageErreur>
      </div>
    );
  }
  return (
    <div>
      <TitrePage retour="/plays">Plays</TitrePage>
      <EditeurPlay key={play.id} play={play} />
    </div>
  );
}

function PagePlay() {
  const { id } = useParams<{ id: string }>();
  return <ChargerPlay id={id} />;
}

export default function Page() {
  return (
    <Protege>
      <PagePlay />
    </Protege>
  );
}
