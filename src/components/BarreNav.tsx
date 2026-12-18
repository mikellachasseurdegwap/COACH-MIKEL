"use client";
// =====================================================================
// Barre de navigation en bas de l'écran (facile à atteindre avec le pouce).
// D'autres onglets arriveront aux étapes suivantes (Séances, Plays, Matchs…).
// =====================================================================
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "./Session";

// Mon compte est accessible par le bouton ⚙️ en haut à droite.
const ONGLETS = [
  { href: "/equipes", label: "Équipes", icone: "👥", aussi: ["/joueurs"] },
  { href: "/seances", label: "Séances", icone: "📋", aussi: [] },
  { href: "/bibliotheque", label: "Exos", icone: "📚", aussi: [] },
  { href: "/fiches", label: "Fiches", icone: "📄", aussi: [] },
  { href: "/plays", label: "Plays", icone: "✏️", aussi: [] },
  { href: "/matchs", label: "Matchs", icone: "🏀", aussi: [] },
];

export function BarreNav() {
  const chemin = usePathname();
  const { connecte } = useSession();
  if (!connecte) return null;

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-10 print:hidden border-t border-bord bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-xl">
        {ONGLETS.map((o) => {
          const actif = [o.href, ...o.aussi].some((h) => chemin.startsWith(h));
          return (
            <li key={o.href} className="flex-1">
              <Link
                href={o.href}
                aria-current={actif ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center text-[11px] font-semibold ${
                  actif ? "text-orange" : "text-doux"
                }`}
              >
                <span aria-hidden className="text-2xl">
                  {o.icone}
                </span>
                {o.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
