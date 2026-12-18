-- =====================================================================
-- Connexion par mot de passe (remplace le code par mail).
-- Le mot de passe n'est jamais gardé en clair : seulement une empreinte (scrypt).
-- Pour remettre à zéro (mot de passe oublié) : delete from acces;
-- puis rouvrir l'appli pour en choisir un nouveau.
-- =====================================================================
create table if not exists acces (
  id         int primary key default 1 check (id = 1),
  empreinte  text not null,
  cree_le    timestamptz not null default now()
);

-- Essais ratés, pour bloquer quelqu'un qui essaie de deviner.
create table if not exists essais_connexion (
  id       serial primary key,
  le       timestamptz not null default now()
);

drop table if exists codes_connexion;
