// =====================================================================
// Mise en page commune à toutes les pages : bandeau bleu nuit en haut,
// contenu au centre, barre de navigation en bas.
// =====================================================================
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { Settings } from "lucide-react";
import "./globals.css";
import { FournisseurSession } from "@/components/Session";
import { BarreNav } from "@/components/BarreNav";
import { EtatReseau } from "@/components/EtatReseau";
import { scriptTheme } from "@/components/Theme";

// Polices téléchargées au moment du build et servies par l'appli (marche hors ligne).
const policeTexte = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--police-texte",
  display: "swap",
});
const policeTitre = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--police-titre",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Coach Mikel",
  applicationName: "Coach Mikel",
  appleWebApp: { capable: true, title: "Coach Mikel", statusBarStyle: "black-translucent" },
  description: "Le bureau du coach de basket : équipes, séances, plays, matchs et stats.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#131c31" },
    { media: "(prefers-color-scheme: dark)", color: "#1f2c47" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning : la classe "dark" est posée par le script avant React.
    <html lang="fr" suppressHydrationWarning className={`h-full antialiased ${policeTexte.variable} ${policeTitre.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTheme }} />
      </head>
      <body className="flex min-h-full flex-col">
        <FournisseurSession>
          <EtatReseau />
          <header className="border-b-[3px] border-orange bg-nuit pt-[env(safe-area-inset-top)] text-white print:hidden">
            <div className="mx-auto flex max-w-xl items-center justify-between py-1 pr-1 pl-4">
              <Link href="/" className="flex min-h-12 items-center gap-2.5">
                <Logo />
                <span className="font-display text-[22px] leading-none font-bold tracking-wide uppercase">
                  Coach Mikel
                </span>
              </Link>
              <Link
                href="/compte"
                aria-label="Mon compte et réglages"
                className="flex h-12 w-12 items-center justify-center rounded-md text-white/80 hover:bg-white/10 hover:text-white"
              >
                <Settings aria-hidden size={22} strokeWidth={2} />
              </Link>
            </div>
          </header>
          {/* Suspense : les infos de l'adresse (page, identifiant) arrivent au moment de l'affichage. */}
          <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 pb-28 print:max-w-none print:p-0">
            <Suspense fallback={<p className="p-6 text-center text-doux">Chargement…</p>}>{children}</Suspense>
          </main>
          <Suspense fallback={null}>
            <BarreNav />
          </Suspense>
        </FournisseurSession>
      </body>
    </html>
  );
}

/** Le ballon de l'icône de l'appli, en petit (mêmes tracés que icon.svg). */
function Logo() {
  return (
    <svg aria-hidden viewBox="-160 -160 320 320" className="h-7 w-7">
      <circle r="150" fill="#f26b1d" />
      <g fill="none" stroke="#131c31" strokeWidth="16" strokeLinecap="round">
        <line x1="-150" y1="0" x2="150" y2="0" />
        <line x1="0" y1="-150" x2="0" y2="150" />
        <path d="M-106 -106 C -40 -40, -40 40, -106 106" />
        <path d="M106 -106 C 40 -40, 40 40, 106 106" />
      </g>
    </svg>
  );
}
