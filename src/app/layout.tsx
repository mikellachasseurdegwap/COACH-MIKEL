// =====================================================================
// Mise en page commune à toutes les pages : bandeau parquet en haut,
// contenu au centre, barre de navigation en bas.
// =====================================================================
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import "./globals.css";
import { FournisseurSession } from "@/components/Session";
import { BarreNav } from "@/components/BarreNav";
import { EtatReseau } from "@/components/EtatReseau";
import { scriptTheme } from "@/components/Theme";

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
    { media: "(prefers-color-scheme: light)", color: "#e9c49a" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1628" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning : la classe "dark" est posée par le script avant React.
    <html lang="fr" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTheme }} />
      </head>
      <body className="flex min-h-full flex-col">
        <FournisseurSession>
          <EtatReseau />
          <header className="parquet border-b-4 print:hidden border-orange pt-[env(safe-area-inset-top)]">
            <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
              <Link href="/" className="rounded-full bg-nuit px-4 py-2 text-lg font-extrabold text-white">
                🏀 Coach Mikel
              </Link>
              <Link
                href="/compte"
                aria-label="Mon compte et réglages"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-nuit text-xl"
              >
                ⚙️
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
