// =====================================================================
// Petites briques d'interface réutilisées partout.
// Règle : gros boutons (au moins 48 px de haut) pour le pouce.
// =====================================================================
import type React from "react";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

type Variante = "principal" | "secondaire" | "danger";

const STYLES: Record<Variante, string> = {
  principal: "bg-orange text-[#131c31] hover:brightness-95",
  secondaire: "bg-surface text-texte border border-bord hover:border-texte/50",
  danger: "bg-danger text-white hover:brightness-110",
};

const BASE =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md px-5 font-display text-[17px] font-semibold uppercase tracking-wide transition active:translate-y-px disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0";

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
      <span className="mb-1 block text-sm font-semibold text-doux">{label}</span>
      <input
        className="min-h-12 w-full rounded-md border border-bord bg-surface px-3 text-base outline-none focus:border-orange focus:ring-2 focus:ring-orange/25"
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
      <span className="mb-1 block text-sm font-semibold text-doux">{label}</span>
      <select
        className="min-h-12 w-full rounded-md border border-bord bg-surface px-3 text-base outline-none focus:border-orange focus:ring-2 focus:ring-orange/25"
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
    <div className={`rounded-lg border border-bord bg-surface p-4 ${className}`}>{children}</div>
  );
}

export function MessageErreur({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-md bg-danger/10 p-3 font-semibold text-danger">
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
    <div className="mb-4 flex items-center gap-1">
      {retour && (
        <Link
          href={retour}
          aria-label="Retour"
          className="-ml-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-md text-doux hover:bg-bord/50 hover:text-texte"
        >
          <ChevronLeft aria-hidden size={28} strokeWidth={2.25} />
        </Link>
      )}
      <h1 className="text-[28px] leading-tight font-bold">{children}</h1>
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
      <span className="mb-1 block text-sm font-semibold text-doux">{label}</span>
      <textarea
        rows={3}
        className="w-full rounded-md border border-bord bg-surface px-3 py-3 text-base outline-none focus:border-orange focus:ring-2 focus:ring-orange/25"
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
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[13px] font-semibold [&_svg]:size-3.5 ${
        active ? "bg-orange text-[#131c31]" : "bg-fond text-texte ring-1 ring-bord ring-inset"
      }`}
    >
      {children}
    </span>
  );
}

/**
 * Listes façon tableau : un seul cadre, une ligne par élément, séparées par un trait.
 * <ul className={LISTE}> … <li><Link className={LIGNE}> …
 */
export const LISTE = "divide-y divide-bord overflow-hidden rounded-lg border border-bord bg-surface";
export const LIGNE = "flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-orange/5";
