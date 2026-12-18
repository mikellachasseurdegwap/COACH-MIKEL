-- =====================================================================
-- Coach Mikel — base de données (PostgreSQL sur Railway)
-- Lancé automatiquement à chaque mise en ligne par : npm run db:migrer
-- Tout est écrit pour pouvoir être relancé sans casser (if not exists).
--
-- L'appli sert à UN seul coach : pas de comptes multiples.
-- La connexion se fait par un code envoyé au mail du coach (COACH_EMAIL).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Profil du coach (une seule ligne, id = 1)
-- ---------------------------------------------------------------------
create table if not exists profil (
  id      int primary key default 1 check (id = 1),
  prenom  text not null default '' check (char_length(prenom) <= 40),
  nom     text not null default '' check (char_length(nom) <= 40),
  club    text not null default '' check (char_length(club) <= 80)
);
insert into profil (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Équipes
-- ---------------------------------------------------------------------
create table if not exists equipes (
  id         uuid primary key default gen_random_uuid(),
  nom        text not null check (char_length(nom) between 1 and 60),
  categorie  text not null check (char_length(categorie) between 1 and 30),
  saison     text not null check (saison ~ '^\d{4}-\d{4}$'),
  cree_le    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Joueurs : le moins de données possible (pas d'adresse, pas de téléphone,
-- juste l'année de naissance).
-- ---------------------------------------------------------------------
create table if not exists joueurs (
  id                 uuid primary key default gen_random_uuid(),
  equipe_id          uuid not null references equipes (id) on delete cascade,
  prenom             text not null check (char_length(prenom) between 1 and 40),
  nom                text not null default '' check (char_length(nom) <= 40),
  annee_naissance    int  not null check (annee_naissance between 1930 and 2100),
  numero             int  check (numero between 0 and 99),
  poste              text check (poste in ('meneur', 'arriere', 'ailier', 'ailier_fort', 'pivot')),
  categorie          text not null default '' check (char_length(categorie) <= 30),
  accord_parents     boolean not null default false,
  accord_parents_le  date,
  cree_le            timestamptz not null default now()
);
create index if not exists joueurs_equipe_idx on joueurs (equipe_id);

-- ---------------------------------------------------------------------
-- Règle mineurs (aussi codée dans src/lib/regles.ts, et testée).
-- On ne connaît que l'année : accord demandé si (année en cours - naissance) <= 15.
-- ---------------------------------------------------------------------
create or replace function verifier_accord_parents()
returns trigger
language plpgsql
as $$
begin
  if (extract(year from current_date)::int - new.annee_naissance) <= 15
     and not new.accord_parents then
    raise exception 'ACCORD_PARENTS_MANQUANT'
      using hint = 'Les moins de 15 ans ont besoin de l''accord des parents.';
  end if;
  if new.accord_parents and new.accord_parents_le is null then
    new.accord_parents_le := current_date;
  end if;
  if not new.accord_parents then
    new.accord_parents_le := null;
  end if;
  return new;
end;
$$;

drop trigger if exists avant_ecriture_joueur on joueurs;
create trigger avant_ecriture_joueur
  before insert or update on joueurs
  for each row execute function verifier_accord_parents();

-- ---------------------------------------------------------------------
-- Codes de connexion envoyés par mail (on garde seulement une empreinte).
-- ---------------------------------------------------------------------
create table if not exists codes_connexion (
  id         serial primary key,
  empreinte  text not null,
  expire_le  timestamptz not null,
  essais     int not null default 0,
  cree_le    timestamptz not null default now()
);
