"use client";
// =====================================================================
// Demi-terrain de basket (dessin SVG, mesures FIBA en décimètres).
// - Affiche les tirs : rond plein = réussi, croix = raté.
// - Si onToucher est donné, le coach touche le terrain pour placer un tir.
// Coordonnées : x de 0 (gauche) à 1 (droite), y de 0 (ligne de fond) à 1 (milieu).
// =====================================================================
import type { MouseEvent } from "react";

export type PointTir = { id: string; x: number; y: number; reussi: boolean };

const L = 150; // largeur (dm)
const H = 140; // longueur du demi-terrain (dm)
const PANIER = { x: 75, y: 15.75 };
// Point où la ligne droite des coins rejoint l'arc à 3 pts (rayon 67,5 dm, coins à 9 dm).
const Y_COIN = PANIER.y + Math.sqrt(67.5 ** 2 - 66 ** 2);

export function Terrain({
  tirs = [],
  onToucher,
  repere,
  className = "",
}: {
  tirs?: PointTir[];
  onToucher?: (x: number, y: number) => void;
  /** Point à mettre en avant (le tir qu'on est en train de placer). */
  repere?: { x: number; y: number } | null;
  className?: string;
}) {
  function toucher(ev: MouseEvent<SVGSVGElement>) {
    if (!onToucher) return;
    const r = ev.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height));
    onToucher(x, y);
  }

  const trait = { fill: "none", stroke: "currentColor", strokeWidth: 0.8 };

  return (
    <svg
      viewBox={`0 0 ${L} ${H}`}
      onClick={toucher}
      role={onToucher ? "button" : "img"}
      aria-label={onToucher ? "Touche l'endroit du tir" : "Carte des tirs"}
      className={`w-full touch-manipulation rounded-xl text-nuit/70 dark:text-white/60 ${onToucher ? "cursor-crosshair" : ""} ${className}`}
      style={{ background: "var(--bois-1)" }}
    >
      {/* Contour et ligne médiane */}
      <rect x={0.5} y={0.5} width={L - 1} height={H - 1} {...trait} />
      {/* Raquette et cercle des lancers francs */}
      <rect x={50.5} y={0.5} width={49} height={57.5} {...trait} fill="var(--orange)" fillOpacity={0.15} />
      <circle cx={75} cy={58} r={18} {...trait} />
      {/* Ligne à 3 points */}
      <path d={`M9 0 L9 ${Y_COIN} A67.5 67.5 0 0 0 141 ${Y_COIN} L141 0`} {...trait} />
      {/* Planche et panier */}
      <line x1={66} y1={12} x2={84} y2={12} {...trait} strokeWidth={1.4} />
      <circle cx={PANIER.x} cy={PANIER.y} r={2.25} {...trait} stroke="var(--orange)" strokeWidth={1.2} />
      {/* Rond central */}
      <path d={`M57 ${H} A18 18 0 0 1 93 ${H}`} {...trait} />

      {tirs.map((t) =>
        t.reussi ? (
          <circle key={t.id} cx={t.x * L} cy={t.y * H} r={2.6} fill="#16a34a" stroke="white" strokeWidth={0.6} />
        ) : (
          <g key={t.id} stroke="#dc2626" strokeWidth={1.2}>
            <line x1={t.x * L - 2.2} y1={t.y * H - 2.2} x2={t.x * L + 2.2} y2={t.y * H + 2.2} />
            <line x1={t.x * L - 2.2} y1={t.y * H + 2.2} x2={t.x * L + 2.2} y2={t.y * H - 2.2} />
          </g>
        ),
      )}
      {repere && (
        <circle cx={repere.x * L} cy={repere.y * H} r={4} fill="var(--orange)" stroke="white" strokeWidth={1} />
      )}
    </svg>
  );
}
