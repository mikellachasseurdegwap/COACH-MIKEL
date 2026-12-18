-- Vérifie : profil auto, règle des moins de 15 ans, isolation entre coachs (RLS), suppression de compte.
-- Résultats attendus : 2 erreurs voulues (ACCORD_PARENTS_MANQUANT, row-level security), B voit 0 équipe et 0 joueur.
\set ON_ERROR_STOP 0
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111','a@x.fr'),('22222222-2222-2222-2222-222222222222','b@x.fr');
select count(*) as profils_auto from public.profils;
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false);
insert into public.equipes (nom, categorie, saison) values ('U13 F','U13','2026-2027') returning nom, coach_id;
-- mineur sans accord -> doit échouer
insert into public.joueurs (equipe_id, prenom, annee_naissance) select id,'Lina',2014 from public.equipes limit 1;
-- mineur avec accord -> ok, date posée
insert into public.joueurs (equipe_id, prenom, annee_naissance, accord_parents) select id,'Lina',2014,true from public.equipes limit 1 returning prenom, accord_parents_le is not null as date_ok;
-- adulte -> ok
insert into public.joueurs (equipe_id, prenom, annee_naissance) select id,'Sam',1998 from public.equipes limit 1 returning prenom;
-- coach B ne voit rien et ne peut pas écrire dans l'équipe de A
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false);
select count(*) as equipes_vues_par_b from public.equipes;
select count(*) as joueurs_vus_par_b from public.joueurs;
insert into public.joueurs (equipe_id, prenom, annee_naissance) values ((select id from public.equipes limit 1),'Pirate',1990);
-- B supprime son compte
select public.supprimer_mon_compte();
reset role;
select count(*) as users_restants from auth.users;
select count(*) as joueurs_total from public.joueurs;
