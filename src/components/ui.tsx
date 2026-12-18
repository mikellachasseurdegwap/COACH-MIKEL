// =====================================================================
// Petites briques d'interface réutilisées partout.
// Règle : gros boutons (au moins 48 px de haut) pour le pouce.
// =====================================================================
import type React from "react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import Link from "next/link";

type Variante = "principal" | "secondaire" | "danger";

const STYLES: Record<Variante, string> = {
  principal: "bg-orange text-nuit hover:brightness-95",
  secondaire: "bg-surface text-texte border-2 border-bord hover:border-orange",
  danger: "bg-danger text-white hover:brightness-110",
};

const BASE =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-5 text-base font-bold transition active:scale-[0.98] disabled:opacity-50";

export function Bouton({
  variante = "principal",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return <button className={`${BASE} ${STYLES[variante]} ${className}`} {...props} />;
}

export function BoutonLien({
  href,
  variante = "principal",
  children,
}: {
  href: string;
  variante?: Variante;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={`${BASE} ${STYLES[variante]}`}>
      {children}
    </Link>
  );
}

/** Un champ avec son étiquette et son message d'erreur. */
export function Champ({
  label,
  erreur,
  aide,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; erreur?: string; aide?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      <input
        className="min-h-12 w-full rounded-xl border-2 border-bord bg-surface px-4 text-base outline-none focus:border-orange"
        aria-invalid={Boolean(erreur)}
        {...props}
      />
      {aide && !erreur && <span className="mt-1 block text-sm text-doux">{aide}</span>}
      {erreur && <span className="mt-1 block text-sm font-semibold text-danger">{erreur}</span>}
    </label>
  );
}

export function Selecteur({
  label,
  erreur,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; erreur?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      <select
        className="min-h-12 w-full rounded-xl border-2 border-bord bg-surface px-4 text-base outline-none focus:border-orange"
        {...props}
      >
        {children}
      </select>
      {erreur && <span className="mt-1 block text-sm font-semibold text-danger">{erreur}</span>}
    </label>
  );
}

export function Carte({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-bord bg-surface p-4 shadow-sm ${className}`}>{children}</div>
  );
}

export function MessageErreur({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-xl bg-danger/10 p-3 font-semibold text-danger">
      {children}
    </p>
  );
}

export function Chargement() {
  return <p className="p-6 text-center text-doux">Chargement…</p>;
}

/** Titre de page avec un lien retour optionnel. */
export function TitrePage({ children, retour }: { children: ReactNode; retour?: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      {retour && (
        <Link
          href={retour}
          aria-label="Retour"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl hover:bg-bord/50"
        >
          ←
        </Link>
      )}
      <h1 className="text-2xl font-extrabold">{children}</h1>
    </div>
  );
}


/** Zone de texte sur plusieurs lignes. */
export function ZoneTexte({
  label,
  aide,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; aide?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold">{label}</span>
      <textarea
        rows={3}
        className="w-full rounded-xl border-2 border-bord bg-surface px-4 py-3 text-base outline-none focus:border-orange"
        {...props}
      />
      {aide && <span className="mt-1 block text-sm text-doux">{aide}</span>}
    </label>
  );
}

/** Petite pastille (thème, catégorie…). */
export function Pastille({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${
        active ? "bg-orange text-nuit" : "bg-bord/60 text-texte"
      }`}
    >
      {children}
    </span>
  );
}
