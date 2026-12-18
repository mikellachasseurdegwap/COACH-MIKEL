-- =====================================================================
-- Fiches libres : le coach monte ses fiches lui-même (séance, exercice,
-- avant-match…). La mise en page (liste des cases) est rangée en JSON dans
-- "cases" ; elle est vérifiée par src/lib/regles-fiches.ts (lireFiche).
-- Rejouable sans casser (if not exists).
-- =====================================================================
create table if not exists fiches (
  id           uuid primary key default gen_random_uuid(),
  titre        text not null check (char_length(titre) between 1 and 120),
  format       text not null default 'A4' check (format in ('A3', 'A4', 'A5')),
  orientation  text not null default 'portrait' check (orientation in ('portrait', 'paysage')),
  -- Liens facultatifs : si l'équipe ou la séance disparaît, la fiche reste.
  equipe_id    uuid references equipes (id) on delete set null,
  seance_id    uuid references seances (id) on delete set null,
  cases        jsonb not null default '[]'::jsonb,
  cree_le      timestamptz not null default now(),
  modifie_le   timestamptz not null default now()
);
create index if not exists fiches_seance_idx on fiches (seance_id);
