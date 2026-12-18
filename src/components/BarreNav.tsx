"use client";
// =====================================================================
// Barre de navigation en bas de l'écran (facile à atteindre avec le pouce).
// Icônes : bibliothèque Lucide (traits fins, toutes du même dessin).
// =====================================================================
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardList, FileText, Route, Trophy, Users, type LucideIcon } from "lucide-react";
import { useSession } from "./Session";

// Mon compte est accessible par la roue crantée en haut à droite.
const ONGLETS: { href: string; label: string; Icone: LucideIcon; aussi: string[] }[] = [
  { href: "/equipes", label: "Équipes", Icone: Users, aussi: ["/joueurs"] },
  { href: "/seances", label: "Séances", Icone: CalendarDays, aussi: [] },
  { href: "/fiches", label: "Fiches", Icone: FileText, aussi: [] },
  { href: "/bibliotheque", label: "Exos", Icone: ClipboardList, aussi: [] },
  { href: "/plays", label: "Plays", Icone: Route, aussi: [] },
  { href: "/matchs", label: "Matchs", Icone: Trophy, aussi: [] },
];

export function BarreNav() {
  const chemin = usePathname();
  const { connecte } = useSession();
  if (!connecte) return null;

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-bord bg-surface pb-[env(safe-area-inset-bottom)] print:hidden"
    >
      <ul className="mx-auto flex max-w-xl">
        {ONGLETS.map(({ href, label, Icone, aussi }) => {
          const actif = [href, ...aussi].some((h) => chemin.startsWith(h));
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={actif ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 font-display text-[13px] font-semibold tracking-wide uppercase ${
                  actif ? "text-texte" : "text-doux"
                }`}
              >
                {/* Trait orange au-dessus de l'onglet actif. */}
                {actif && <span aria-hidden className="absolute inset-x-3 top-0 h-[3px] rounded-b bg-orange" />}
                <Icone aria-hidden size={24} strokeWidth={actif ? 2.25 : 1.75} className={actif ? "text-orange" : ""} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
