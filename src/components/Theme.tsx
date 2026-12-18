"use client";
// =====================================================================
// Thème clair / sombre / auto (suit le téléphone).
// Le choix est gardé sur l'appareil (localStorage).
// =====================================================================
import { useEffect, useState } from "react";
import { Moon, Smartphone, Sun, type LucideIcon } from "lucide-react";

export type ChoixTheme = "clair" | "sombre" | "auto";
const CLE = "coach-mikel-theme";

/**
 * Petit script lancé AVANT l'affichage pour éviter un flash blanc
 * quand le coach a choisi le thème sombre.
 */
export const scriptTheme = `(function(){try{var c=localStorage.getItem('${CLE}')||'auto';var s=c==='sombre'||(c==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',s);}catch(e){}})();`;

function appliquer(choix: ChoixTheme) {
  const sombre =
    choix === "sombre" || (choix === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", sombre);
}

export function ChoixDuTheme() {
  const [choix, setChoix] = useState<ChoixTheme | null>(null);

  // Lecture du choix gardé (seulement dans le navigateur).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique au montage
    setChoix((localStorage.getItem(CLE) as ChoixTheme) ?? "auto");
  }, []);

  function changer(c: ChoixTheme) {
    setChoix(c);
    localStorage.setItem(CLE, c);
    appliquer(c);
  }

  const options: { valeur: ChoixTheme; label: string; Icone: LucideIcon }[] = [
    { valeur: "clair", label: "Clair", Icone: Sun },
    { valeur: "sombre", label: "Sombre", Icone: Moon },
    { valeur: "auto", label: "Auto", Icone: Smartphone },
  ];

  return (
    <div role="radiogroup" aria-label="Thème" className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <button
          key={o.valeur}
          role="radio"
          aria-checked={choix === o.valeur}
          onClick={() => changer(o.valeur)}
          className={`flex min-h-12 items-center justify-center gap-1.5 rounded-md border px-2 text-sm leading-tight font-semibold ${
            choix === o.valeur ? "border-orange bg-orange/10 ring-1 ring-orange" : "border-bord bg-surface"
          }`}
        >
          <o.Icone aria-hidden size={18} className="shrink-0" />
          {o.label}
        </button>
      ))}
    </div>
  );
}
