"use client";
// =====================================================================
// Petite courbe d'évolution (SVG, sans bibliothèque) : une ou deux séries
// de valeurs, match après match.
// =====================================================================

export type Serie = { nom: string; couleur: string; valeurs: number[] };

export function Courbe({ series, etiquettes }: { series: Serie[]; etiquettes: string[] }) {
  const n = etiquettes.length;
  if (n === 0) return <p className="text-doux">Pas encore de match avec des chiffres.</p>;

  const L = 320;
  const H = 160;
  const marge = { g: 28, d: 8, h: 10, b: 22 };
  const toutes = series.flatMap((s) => s.valeurs);
  const max = Math.max(1, ...toutes);
  const min = Math.min(0, ...toutes);
  const px = (i: number) => marge.g + (n === 1 ? (L - marge.g - marge.d) / 2 : (i * (L - marge.g - marge.d)) / (n - 1));
  const py = (v: number) => marge.h + ((max - v) * (H - marge.h - marge.b)) / (max - min || 1);
  // 3 graduations : min, milieu, max
  const graduations = [min, Math.round((min + max) / 2), max];

  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${L} ${H}`} className="w-full" role="img" aria-label={series.map((s) => s.nom).join(", ")}>
        {graduations.map((g) => (
          <g key={g}>
            <line x1={marge.g} x2={L - marge.d} y1={py(g)} y2={py(g)} stroke="var(--bord)" strokeWidth={1} />
            <text x={marge.g - 4} y={py(g) + 3} textAnchor="end" fontSize={9} fill="var(--doux)">
              {g}
            </text>
          </g>
        ))}
        {etiquettes.map((e, i) =>
          n <= 8 || i % Math.ceil(n / 8) === 0 ? (
            <text key={i} x={px(i)} y={H - 6} textAnchor="middle" fontSize={8} fill="var(--doux)">
              {e}
            </text>
          ) : null,
        )}
        {series.map((s) => (
          <g key={s.nom}>
            <polyline
              points={s.valeurs.map((v, i) => `${px(i)},${py(v)}`).join(" ")}
              fill="none"
              stroke={s.couleur}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            {s.valeurs.map((v, i) => (
              <circle key={i} cx={px(i)} cy={py(v)} r={3} fill={s.couleur}>
                <title>{`${s.nom} : ${v} (${etiquettes[i]})`}</title>
              </circle>
            ))}
          </g>
        ))}
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-sm">
        {series.map((s) => (
          <span key={s.nom} className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: s.couleur }} />
            {s.nom}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
