-- =====================================================================
-- Coach Mikel — module Matchs et stats (plage 020-029, voir CONTRIBUER.md)
-- Rejouable sans casser (if not exists).
--
-- 3 tables :
--   matchs          : le calendrier (date, adversaire, lieu…)
--   match_joueurs   : la feuille de match (joueurs convoqués, cinq de départ)
--   match_actions   : tout ce qui se passe pendant le match, action par action
--                     (tirs, rebonds, passes, changements…). Les stats sont
--                     recalculées à partir de cette liste (src/lib/stats-matchs.ts).
-- =====================================================================

create table if not exists matchs (
  id              uuid primary key default gen_random_uuid(),
  equipe_id       uuid not null references equipes (id) on delete cascade,
  jour            date not null,
  heure           time,
  adversaire      text not null check (char_length(adversaire) between 1 and 60),
  lieu            text not null default 'domicile' check (lieu in ('domicile', 'exterieur', 'neutre')),
  competition     text not null default '' check (char_length(competition) <= 60),
  -- Format du match : nombre de périodes et durée d'une période (minutes).
  nb_periodes     int  not null default 4 check (nb_periodes between 1 and 8),
  duree_periode   int  not null default 10 check (duree_periode between 1 and 20),
  statut          text not null default 'a_venir' check (statut in ('a_venir', 'en_cours', 'termine')),
  -- Score saisi à la main (si le coach n'a pas pris les stats en direct).
  score_nous      int  check (score_nous between 0 and 300),
  score_eux       int  check (score_eux between 0 and 300),
  notes           text not null default '' check (char_length(notes) <= 2000),
  cree_le         timestamptz not null default now()
);
create index if not exists matchs_equipe_idx on matchs (equipe_id, jour);

-- Feuille de match : qui est convoqué, et qui commence.
create table if not exists match_joueurs (
  match_id     uuid not null references matchs (id) on delete cascade,
  joueur_id    uuid not null references joueurs (id) on delete cascade,
  cinq_depart  boolean not null default false,
  primary key (match_id, joueur_id)
);

-- Actions du match. L'identifiant est créé par le téléphone : si l'envoi
-- est rejoué (réseau qui coupe), l'action n'est pas enregistrée deux fois.
create table if not exists match_actions (
  id          uuid primary key,
  match_id    uuid not null references matchs (id) on delete cascade,
  -- Joueur concerné (vide pour les points de l'adversaire).
  joueur_id   uuid references joueurs (id) on delete cascade,
  periode     int  not null check (periode between 1 and 12),
  -- Secondes écoulées dans la période (chrono du coach).
  seconde     int  not null default 0 check (seconde between 0 and 3600),
  type        text not null check (type in (
                'tir2_reussi', 'tir2_rate', 'tir3_reussi', 'tir3_rate',
                'lf_reussi', 'lf_rate',
                'rebond_off', 'rebond_def', 'passe_d', 'interception', 'contre',
                'balle_perdue', 'faute',
                'adv_1', 'adv_2', 'adv_3',
                'entree', 'sortie')),
  -- Position du tir sur le demi-terrain (0 à 1), pour la carte des tirs.
  x           real check (x between 0 and 1),
  y           real check (y between 0 and 1),
  cree_le     timestamptz not null default now(),
  -- Une action de joueur doit avoir un joueur, une action adverse non.
  check ((type like 'adv_%') = (joueur_id is null))
);
create index if not exists match_actions_match_idx on match_actions (match_id, periode, seconde);
