-- =====================================================================
-- Équipes de départ du coach : U11 et U18, saison 2026-2027.
-- Créées une seule fois (la table "amorcage" s'en souvient), même si
-- le coach les supprime ensuite.
-- =====================================================================
create table if not exists amorcage (
  nom      text primary key,
  fait_le  timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from amorcage where nom = 'equipes_u11_u18') then
    insert into equipes (nom, categorie, saison) values
      ('U11', 'U11', '2026-2027'),
      ('U18', 'U18', '2026-2027');
    insert into amorcage (nom) values ('equipes_u11_u18');
  end if;
end;
$$;
