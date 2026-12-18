-- =====================================================================
-- Suivi des joueurs : objectifs, notes mensuelles, bien-être, entretiens.
-- Jamais de conseil médical : l'appli alerte le coach, qui oriente vers un pro.
-- =====================================================================
create table if not exists objectifs (
  id         uuid primary key default gen_random_uuid(),
  joueur_id  uuid not null references joueurs (id) on delete cascade,
  domaine    text not null check (domaine in ('tir', 'dribble', 'passe', 'defense', 'physique', 'comportement')),
  intitule   text not null check (char_length(intitule) between 1 and 200),
  atteint    boolean not null default false,
  cree_le    timestamptz not null default now()
);
create index if not exists objectifs_joueur_idx on objectifs (joueur_id);

-- Une note simple (1 à 5) par domaine et par mois.
create table if not exists evaluations (
  joueur_id    uuid not null references joueurs (id) on delete cascade,
  domaine      text not null check (domaine in ('tir', 'dribble', 'passe', 'defense', 'physique', 'comportement')),
  mois         text not null check (mois ~ '^\d{4}-\d{2}$'),
  note         int  not null check (note between 1 and 5),
  primary key (joueur_id, domaine, mois)
);

-- Ressenti du jour : sommeil, fatigue, douleur, humeur (1 à 5).
create table if not exists bien_etre (
  id           uuid primary key default gen_random_uuid(),
  joueur_id    uuid not null references joueurs (id) on delete cascade,
  date         date not null default current_date,
  sommeil      int not null check (sommeil between 1 and 5),   -- 1 = très mal dormi, 5 = très bien
  fatigue      int not null check (fatigue between 1 and 5),   -- 1 = en forme, 5 = épuisé
  douleur      int not null check (douleur between 1 and 5),   -- 1 = aucune, 5 = forte
  humeur       int not null check (humeur between 1 and 5),    -- 1 = pas bien, 5 = super
  commentaire  text not null default '' check (char_length(commentaire) <= 500),
  unique (joueur_id, date)
);

-- Entretiens individuels (notes du coach).
create table if not exists entretiens (
  id         uuid primary key default gen_random_uuid(),
  joueur_id  uuid not null references joueurs (id) on delete cascade,
  date       date not null default current_date,
  notes      text not null default '' check (char_length(notes) <= 4000),
  cree_le    timestamptz not null default now()
);
