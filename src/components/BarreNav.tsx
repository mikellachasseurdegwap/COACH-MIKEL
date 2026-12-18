"use client";
// =====================================================================
// Barre de navigation en bas de l'écran (facile à atteindre avec le pouce).
// D'autres onglets arriveront aux étapes suivantes (Séances, Plays, Matchs…).
// =====================================================================
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "./Session";

const ONGLETS = [
  { href: "/equipes", label: "Équipes", icone: "🏀" },
  { href: "/compte", label: "Mon compte", icone: "👤" },
];

export function BarreNav() {
  const chemin = usePathname();
  const { connecte } = useSession();
  if (!connecte) return null;

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-bord bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-xl">
        {ONGLETS.map((o) => {
          const actif = chemin.startsWith(o.href) || (o.href === "/equipes" && chemin.startsWith("/joueurs"));
          return (
            <li key={o.href} className="flex-1">
              <Link
                href={o.href}
                aria-current={actif ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center text-sm font-semibold ${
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
