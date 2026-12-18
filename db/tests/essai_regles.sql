-- Test de la base (à lancer sur une base d'essai, après npm run db:migrer).
-- Attendu : une erreur ACCORD_PARENTS_MANQUANT, puis Lina enregistrée avec une date d'accord.
\set ON_ERROR_STOP 0
insert into equipes (nom, categorie, saison) values ('Essai', 'U11', '2026-2027');
insert into joueurs (equipe_id, prenom, annee_naissance) select id, 'Lina', 2016 from equipes where nom = 'Essai';
insert into joueurs (equipe_id, prenom, annee_naissance, accord_parents) select id, 'Lina', 2016, true from equipes where nom = 'Essai' returning prenom, accord_parents_le;
delete from equipes where nom = 'Essai';
