-- =====================================================================
-- Coach Mikel — Étape 1 : base de données
-- À coller dans Supabase > SQL Editor, puis "Run". Une seule fois.
--
-- Contenu :
--   1. profils  : le compte du coach (prénom, nom, club)
--   2. equipes  : les équipes du coach
--   3. joueurs  : les joueurs d'une équipe (le moins de données possible)
--   4. Sécurité : chaque coach ne voit QUE ses données (Row Level Security)
--   5. Règle mineurs : accord des parents obligatoire pour les moins de 15 ans
--   6. RGPD : fonction pour supprimer son compte et toutes ses données
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Profils (un par compte)
-- ---------------------------------------------------------------------
create table if not exists public.profils (
  id       uuid primary key references auth.users (id) on delete cascade,
  prenom   text not null default '' check (char_length(prenom) <= 40),
  nom      text not null default '' check (char_length(nom) <= 40),
  club     text not null default '' check (char_length(club) <= 80),
  cree_le  timestamptz not null default now()
);

-- Quand un coach crée son compte, on lui crée un profil vide automatiquement.
create or replace function public.creer_profil_auto()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profils (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists quand_compte_cree on auth.users;
create trigger quand_compte_cree
  after insert on auth.users
  for each row execute function public.creer_profil_auto();


-- ---------------------------------------------------------------------
-- 2. Équipes
-- ---------------------------------------------------------------------
create table if not exists public.equipes (
  id         uuid primary key default gen_random_uuid(),
  coach_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nom        text not null check (char_length(nom) between 1 and 60),
  categorie  text not null check (char_length(categorie) between 1 and 30),
  saison     text not null check (saison ~ '^\d{4}-\d{4}$'),
  cree_le    timestamptz not null default now()
);

create index if not exists equipes_coach_idx on public.equipes (coach_id);


-- ---------------------------------------------------------------------
-- 3. Joueurs
--    On garde volontairement peu d'infos : pas d'adresse, pas de date
--    de naissance complète (juste l'année), pas de téléphone.
-- ---------------------------------------------------------------------
create table if not exists public.joueurs (
  id                 uuid primary key default gen_random_uuid(),
  equipe_id          uuid not null references public.equipes (id) on delete cascade,
  coach_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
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

create index if not exists joueurs_equipe_idx on public.joueurs (equipe_id);
create index if not exists joueurs_coach_idx on public.joueurs (coach_id);


-- ---------------------------------------------------------------------
-- 5. Règle mineurs
--    On ne connaît que l'année de naissance. Pour ne prendre aucun risque,
--    on demande l'accord des parents si (année en cours - année de naissance) <= 15.
--    Exemple en 2026 : un joueur né en 2011 a 14 ou 15 ans -> accord demandé.
--    La même règle est codée dans l'appli (src/lib/regles.ts) et testée.
-- ---------------------------------------------------------------------
create or replace function public.verifier_accord_parents()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (extract(year from current_date)::int - new.annee_naissance) <= 15 then
    if not new.accord_parents then
      raise exception 'ACCORD_PARENTS_MANQUANT'
        using hint = 'Les moins de 15 ans ont besoin de l''accord des parents.';
    end if;
  end if;

  -- On note la date de l'accord la première fois qu'il est donné.
  if new.accord_parents and new.accord_parents_le is null then
    new.accord_parents_le := current_date;
  end if;
  if not new.accord_parents then
    new.accord_parents_le := null;
  end if;

  return new;
end;
$$;

drop trigger if exists avant_ecriture_joueur on public.joueurs;
create trigger avant_ecriture_joueur
  before insert or update on public.joueurs
  for each row execute function public.verifier_accord_parents();


-- ---------------------------------------------------------------------
-- 4. Sécurité : Row Level Security
--    Un coach ne peut lire et écrire que ses propres lignes.
-- ---------------------------------------------------------------------
alter table public.profils enable row level security;
alter table public.equipes enable row level security;
alter table public.joueurs enable row level security;

grant select, insert, update, delete on public.profils to authenticated;
grant select, insert, update, delete on public.equipes to authenticated;
grant select, insert, update, delete on public.joueurs to authenticated;

drop policy if exists "profil : le coach voit le sien" on public.profils;
create policy "profil : le coach voit le sien" on public.profils
  for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "equipes : le coach voit les siennes" on public.equipes;
create policy "equipes : le coach voit les siennes" on public.equipes
  for all to authenticated
  using (coach_id = (select auth.uid()))
  with check (coach_id = (select auth.uid()));

-- Pour un joueur, on vérifie aussi que l'équipe appartient bien au coach.
drop policy if exists "joueurs : le coach voit les siens" on public.joueurs;
create policy "joueurs : le coach voit les siens" on public.joueurs
  for all to authenticated
  using (coach_id = (select auth.uid()))
  with check (
    coach_id = (select auth.uid())
    and exists (
      select 1 from public.equipes e
      where e.id = equipe_id and e.coach_id = (select auth.uid())
    )
  );


-- ---------------------------------------------------------------------
-- 6. RGPD : supprimer son compte
--    Supprime le compte. Grâce aux "on delete cascade", le profil,
--    les équipes et les joueurs partent avec.
-- ---------------------------------------------------------------------
create or replace function public.supprimer_mon_compte()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'NON_CONNECTE';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.supprimer_mon_compte() from public, anon;
grant execute on function public.supprimer_mon_compte() to authenticated;
