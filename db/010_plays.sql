-- =====================================================================
-- Plays animés (étape 3) : les systèmes dessinés sur le terrain.
-- Le dessin (pions, étapes, flèches) est rangé en JSON dans "contenu" :
-- il est vérifié par src/lib/regles-plays.ts (lireContenu) avant d'arriver ici.
-- Rejouable sans casser (if not exists).
-- =====================================================================
create table if not exists plays (
  id          uuid primary key default gen_random_uuid(),
  titre       text not null check (char_length(titre) between 1 and 80),
  terrain     text not null default 'demi' check (terrain in ('demi', 'complet')),
  -- Équipe facultative : si l'équipe est supprimée, le play reste (sans équipe).
  equipe_id   uuid references equipes (id) on delete set null,
  theme       text not null default '' check (char_length(theme) <= 40),
  notes       text not null default '' check (char_length(notes) <= 2000),
  contenu     jsonb not null default '{}'::jsonb check (pg_column_size(contenu) < 200000),
  favori      boolean not null default false,
  cree_le     timestamptz not null default now(),
  modifie_le  timestamptz not null default now()
);
create index if not exists plays_equipe_idx on plays (equipe_id);

-- ---------------------------------------------------------------------
-- Un play d'exemple, créé une seule fois (même si le coach l'efface ensuite) :
-- « Passe et va » sur demi-terrain, en 2 étapes.
-- ---------------------------------------------------------------------
create table if not exists amorcage (
  nom      text primary key,
  fait_le  timestamptz not null default now()
);

do $$
begin
  if not exists (select 1 from amorcage where nom = 'play_exemple') then
    insert into plays (titre, terrain, theme, notes, contenu) values (
      'Exemple : passe et va',
      'demi',
      'Attaque placée',
      'Le meneur passe à l''aile puis coupe vers le panier. Il peut recevoir le ballon en retour.',
      '{
        "pions": [
          {"id": "a1", "type": "attaque", "label": "1"},
          {"id": "a2", "type": "attaque", "label": "2"},
          {"id": "a3", "type": "attaque", "label": "3"},
          {"id": "a4", "type": "attaque", "label": "4"},
          {"id": "a5", "type": "attaque", "label": "5"}
        ],
        "depart": {
          "a1": {"x": 7.5, "y": 8.6},
          "a2": {"x": 12.2, "y": 6.6},
          "a3": {"x": 2.8, "y": 6.6},
          "a4": {"x": 13.4, "y": 1.6},
          "a5": {"x": 1.6, "y": 1.6}
        },
        "ballon": "a1",
        "etapes": [
          {"note": "1 passe à 2.", "actions": [
            {"id": "x1", "type": "passe", "pion": "a1", "cible": "a2", "vers": {"x": 12.2, "y": 6.6}}
          ]},
          {"note": "1 coupe devant son défenseur vers le panier. 4 remonte pour libérer le coin.", "actions": [
            {"id": "x2", "type": "coupe", "pion": "a1", "vers": {"x": 7.5, "y": 2.4}},
            {"id": "x3", "type": "coupe", "pion": "a4", "vers": {"x": 12.8, "y": 4.2}}
          ]},
          {"note": "2 redonne à 1 qui marque.", "actions": [
            {"id": "x4", "type": "passe", "pion": "a2", "cible": "a1", "vers": {"x": 7.5, "y": 2.4}}
          ]}
        ]
      }'::jsonb
    );
    insert into amorcage (nom) values ('play_exemple');
  end if;
end;
$$;
