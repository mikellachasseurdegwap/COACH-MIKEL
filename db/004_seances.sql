-- =====================================================================
-- Étape 2 : bibliothèque d'exercices, séances, présences.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Exercices (la bibliothèque)
-- ---------------------------------------------------------------------
create table if not exists exercices (
  id                 uuid primary key default gen_random_uuid(),
  titre              text not null check (char_length(titre) between 1 and 80),
  theme              text not null default 'Autre',
  categories         text[] not null default '{}',   -- vide = toutes les catégories
  duree_min          int  not null default 10 check (duree_min between 1 and 120),
  joueurs_min        int  check (joueurs_min between 1 and 40),
  objectif           text not null default '',
  materiel           text not null default '',
  organisation       text not null default '',       -- mise en place
  consignes          text not null default '',
  criteres_reussite  text not null default '',
  plus_facile        text not null default '',       -- variables pour simplifier
  plus_dur           text not null default '',       -- variables pour complexifier
  securite           text not null default '',
  adaptations        text not null default '',       -- mode inclusif (fauteuil, débutants, mixte…)
  favori             boolean not null default false,
  cree_le            timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Séances
-- ---------------------------------------------------------------------
create table if not exists seances (
  id          uuid primary key default gen_random_uuid(),
  equipe_id   uuid not null references equipes (id) on delete cascade,
  date        date not null,
  heure       time,
  lieu        text not null default '',
  theme       text not null default '',
  objectif    text not null default '',
  materiel    text not null default '',
  securite    text not null default '',
  bilan       text not null default '',
  cree_le     timestamptz not null default now()
);
create index if not exists seances_equipe_date_idx on seances (equipe_id, date desc);

-- Les exercices d'une séance, dans l'ordre, rangés par partie.
create table if not exists seance_exercices (
  id           uuid primary key default gen_random_uuid(),
  seance_id    uuid not null references seances (id) on delete cascade,
  exercice_id  uuid references exercices (id) on delete set null,
  titre        text not null,                -- copie : la fiche reste lisible si l'exercice change
  partie       text not null default 'corps' check (partie in ('echauffement', 'corps', 'retour_calme')),
  ordre        int  not null default 0,
  duree_min    int  not null default 10 check (duree_min between 1 and 120),
  notes        text not null default ''
);
create index if not exists seance_exercices_seance_idx on seance_exercices (seance_id, ordre);

-- Présences + ressenti du joueur après la séance (1 = dur, 5 = top).
create table if not exists presences (
  seance_id  uuid not null references seances (id) on delete cascade,
  joueur_id  uuid not null references joueurs (id) on delete cascade,
  statut     text not null default 'present' check (statut in ('present', 'absent', 'excuse', 'blesse')),
  ressenti   int check (ressenti between 1 and 5),
  primary key (seance_id, joueur_id)
);

-- ---------------------------------------------------------------------
-- Bibliothèque de départ (une seule fois).
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from amorcage where nom = 'exercices_depart') then
    return;
  end if;

  insert into exercices (titre, theme, categories, duree_min, joueurs_min, objectif, materiel, organisation,
                         consignes, criteres_reussite, plus_facile, plus_dur, securite, adaptations) values
  ('Dribble miroir', 'Dribble', '{U9,U11,U13}', 8, 2,
   'Garder la tête haute en dribblant et réagir vite.',
   '1 ballon par joueur',
   'Par deux, face à face, à 2 m. Un meneur, un suiveur.',
   'Le meneur dribble et se déplace. Le suiveur copie tout (direction, main, vitesse). On change toutes les 45 s.',
   'Le suiveur ne regarde pas son ballon. Pas de perte de balle.',
   'Dribble sur place seulement.',
   'Ajouter des changements de main imposés au signal.',
   'Espace de 3 m entre les paires.',
   'Fauteuil : même jeu, dribble à côté de la roue. Débutants : marcher au lieu de courir.'),

  ('Relais dribble main faible', 'Dribble', '{U9,U11,U13,U15}', 10, 6,
   'Progresser main faible en vitesse.',
   '1 ballon par équipe, 4 plots',
   '3 colonnes sur la ligne de fond, un plot à mi-terrain et un sur la ligne opposée.',
   'Aller main faible, retour main forte. On passe le ballon au suivant dans la main. 3 tours.',
   'Ballon contrôlé à la main faible jusqu''au plot. Pas de marcher.',
   'Distance plus courte (jusqu''à mi-terrain).',
   'Slalom entre les plots ; finir par un tir en course.',
   'Couloirs larges entre les colonnes.',
   'Groupes mixtes : équipes équilibrées. Handicap mental : un seul consigne à la fois.'),

  ('Tir en course 2 colonnes', 'Tir', '{U11,U13,U15,U17,U18}', 10, 6,
   'Réussir le double pas des deux côtés.',
   '1 ballon pour 2, 1 panier',
   'Une colonne de passeurs à l''aile, une de tireurs au milieu.',
   'Le tireur part, reçoit la passe, fait son double pas et marque. Chacun change de colonne. Changer de côté à mi-temps.',
   'Bon pied d''appel, appui sur la planche, 7 réussites sur 10.',
   'Sans passe : départ dribble.',
   'Défenseur passif qui gêne ; finir main faible.',
   'Ne pas traverser sous le panier pendant un tir.',
   'Fauteuil : tir en course avec 2 poussées max après le dribble. Débutants : panier plus bas si possible.'),

  ('Concours de tir 5 positions', 'Tir', '{U11,U13,U15,U17,U18,Seniors}', 12, 2,
   'Travailler l''adresse à mi-distance.',
   '1 ballon pour 2',
   '5 positions autour de la raquette (coins, ailes, axe).',
   'Par deux : un tire, un rebondit. 5 tirs par position puis on change. On note le score.',
   'Pieds bien placés, coude sous le ballon, garder le bras en l''air.',
   'Se rapprocher du panier.',
   'Tirs après un dribble ou après une feinte ; reculer à 3 points pour les U18.',
   'Le rebondeur reste attentif au ballon.',
   'Fauteuil : positions adaptées à la portée. Groupes mixtes : objectifs différents selon le niveau.'),

  ('Passe et va (2c0, 3c0)', 'Passe', '{U11,U13,U15}', 10, 6,
   'Enchaîner passe et course vers l''avant.',
   '1 ballon pour 3',
   'Par 3 sur la largeur, de la ligne de fond.',
   'Remonter le terrain en se passant le ballon sans dribbler, celui qui passe court devant. Finir par un tir en course.',
   'Ballon qui ne touche pas le sol. Passes devant le receveur.',
   'Par 2, en marchant.',
   'Limite de temps (8 secondes) ; revenir en défense.',
   'Regarder devant soi pour éviter les collisions.',
   'Débutants : passes à terre autorisées. Fauteuil : distances plus courtes.'),

  ('Le chat et la souris (1c1 tout terrain)', 'Défense', '{U9,U11,U13}', 8, 2,
   'Défendre en restant entre l''attaquant et le panier.',
   '1 ballon pour 2',
   'Par 2 sur la ligne de fond, attaquant avec ballon.',
   'L''attaquant remonte le terrain en dribble, le défenseur glisse sans toucher. On change au retour.',
   'Défenseur fléchi, toujours entre l''attaquant et le panier, pas de croisement de pieds.',
   'Défenseur les mains dans le dos (pas de vol).',
   'Le défenseur peut voler le ballon ; finir en 1c1 au panier.',
   'Pas de contact, couloirs séparés.',
   'Fauteuil : défense en gardant la ligne, sans contact. Groupes mixtes : paires de même gabarit.'),

  ('Glissés défensifs', 'Défense', '{U11,U13,U15,U17,U18,Seniors}', 6, 1,
   'Améliorer les déplacements défensifs.',
   '4 plots',
   'Les joueurs en zigzag entre les plots sur la largeur.',
   'Pas chassés en position défensive, changement de direction à chaque plot (pivot pied arrière).',
   'Fesses basses, dos droit, mains actives, pieds qui ne se croisent pas.',
   'Plots plus rapprochés, rythme lent.',
   'Chrono ; suivre un attaquant qui dribble.',
   'Sol sec, chaussures lacées.',
   'Fauteuil : déplacements en poussées latérales. Basket santé : rythme libre, pauses.'),

  ('Box-out et rebond', 'Rebond', '{U13,U15,U17,U18,Seniors}', 8, 4,
   'Prendre la position au rebond défensif.',
   '1 ballon, 1 panier',
   '2 contre 2 autour de la raquette, le coach tire.',
   'Au tir, chaque défenseur se retourne, fait barrage avec le dos puis va chercher le ballon.',
   'Contact dos-ventre, ballon pris à deux mains, protégé sous le menton.',
   '1 contre 1 seulement.',
   '3c3 ; le rebondeur lance la contre-attaque.',
   'Pas de poussée avec les mains.',
   'Fauteuil : barrage avec le fauteuil, sans percuter. Débutants : sans opposition d''abord.'),

  ('Montée de balle 3c2 / 2c1', 'Jeu rapide', '{U13,U15,U17,U18,Seniors}', 12, 5,
   'Jouer vite le surnombre.',
   '1 ballon, 2 paniers',
   '3 attaquants contre 2 défenseurs, puis les 2 défenseurs repartent en 2c1.',
   'Attaquer vite, fixer et passer. Après le panier, les défenseurs contre-attaquent contre le tireur.',
   'Décision en moins de 6 s, panier facile.',
   '3c1.',
   '3c2 avec un 3e défenseur qui revient en retard.',
   'Bien regarder avant de traverser le terrain.',
   'Groupes mixtes : rôles tournants. Fauteuil : espace réduit à demi-terrain.'),

  ('Pick and roll (écran porteur)', 'Systèmes', '{U15,U17,U18,Seniors}', 12, 4,
   'Utiliser et jouer après un écran sur porteur.',
   '1 ballon, 1 panier',
   '2c2 : un meneur, un intérieur.',
   'L''intérieur pose l''écran, le meneur utilise l''écran au ras, l''intérieur roule vers le panier. Lire la défense : tir, passe ou pénétration.',
   'Écran immobile, épaule contre épaule, bon timing du roll.',
   'Défense passive.',
   'Défense qui change (switch) ; ajouter un 3e attaquant au coin.',
   'Pas d''écran en mouvement (faute).',
   'Fauteuil : écran avec le fauteuil, angle d''approche travaillé.'),

  ('Match à thème : 3 passes avant de tirer', 'Jeu', '{U9,U11,U13,U15}', 15, 6,
   'Faire jouer tout le monde et partager le ballon.',
   'Chasubles, 1 ballon',
   'Match 3c3 ou 4c4 sur demi-terrain.',
   'Au moins 3 passes avant chaque tir. Panier = 2 pts, panier après 5 passes = 3 pts.',
   'Tout le monde touche le ballon, peu de pertes.',
   '2 passes suffisent.',
   'Interdiction de dribbler plus de 2 fois.',
   'Respect des règles de contact.',
   'Groupes mixtes : chaque joueur doit marquer avant qu''un joueur marque deux fois. Fauteuil : règles de dribble handibasket.'),

  ('Échauffement articulaire et ballon', 'Échauffement', '{}', 8, 1,
   'Préparer le corps en douceur.',
   '1 ballon par joueur',
   'En cercle ou sur la ligne de fond.',
   'Chevilles, genoux, hanches, épaules, puis manipulation de balle (autour de la taille, en 8 entre les jambes), petites courses avec dribble.',
   'Tout le monde est chaud et attentif avant le corps de séance.',
   'Sans ballon.',
   'Ajouter des accélérations courtes.',
   'Progressif, pas d''étirement forcé à froid.',
   'Fauteuil : rotations de buste, bras, poignets, manipulation de balle assis. Basket santé : rythme libre.'),

  ('Retour au calme : lancers francs et étirements', 'Retour au calme', '{}', 8, 1,
   'Faire baisser le rythme et finir sur une réussite.',
   '1 ballon pour 2',
   'Par 2 sur chaque panier.',
   'Série de 10 lancers francs (noter le score), puis étirements doux et petit bilan en cercle.',
   'Routine de lancer franc toujours pareille. Chacun dit une chose réussie.',
   'Se rapprocher.',
   'Enchaîner 2 réussis d''affilée pour valider.',
   'Étirements doux, sans à-coups.',
   'Fauteuil : lancers depuis la ligne ou plus près. Débutants : panier plus bas si possible.'),

  ('Tir après réception (catch and shoot)', 'Tir', '{U15,U17,U18,Seniors}', 10, 2,
   'Tirer vite après une passe.',
   '2 ballons pour 3 joueurs',
   'Un passeur sous le panier, un tireur qui sort d''un coin à l''aile.',
   'Le tireur sort, montre les mains, reçoit et tire en un temps. Le passeur prend le rebond et repasse. 1 minute chacun.',
   'Pieds prêts avant la réception, déclenchement rapide.',
   'Sans déplacement.',
   'Ajouter une feinte de tir puis un dribble-tir.',
   'Le passeur ne se met pas sous le cercle pendant le tir.',
   'Fauteuil : réception en mouvement, tir à distance adaptée.');

  insert into amorcage (nom) values ('exercices_depart');
end;
$$;
