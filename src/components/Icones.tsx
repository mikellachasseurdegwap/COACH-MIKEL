// =====================================================================
// Icônes maison quand Lucide n'a pas l'équivalent (même trait : 24 px, 2 px).
// =====================================================================

/** Ballon de basket (Lucide n'en a pas). */
export function IconeBallon({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2v20M5 5c3 3 3 11 0 14M19 5c-3 3-3 11 0 14" />
    </svg>
  );
}
