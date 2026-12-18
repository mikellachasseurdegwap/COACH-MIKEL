# 🏀 Coach Mikel

Le bureau du coach de basket : équipes, joueurs, séances, plays, matchs et stats.
Application web installable (PWA), en français simple, mobile d'abord.

> **Étape 1 — Base** : connexion sans mot de passe, compte coach, équipes, joueurs,
> thème parquet clair et sombre, export et suppression des données (RGPD).

## Où elle tourne

L'appli est en ligne sur **Railway** (une base PostgreSQL + l'appli Next.js).
Chaque envoi sur la branche `main` de GitHub la remet en ligne automatiquement,
et `npm run db:migrer` met la base à jour avant (voir `railway.json`).

Variables du service sur Railway : `DATABASE_URL`, `COACH_EMAIL`, `SESSION_SECRET`,
et en option `RESEND_API_KEY` (envoi du code par mail).

## Connexion

L'appli sert à **un seul coach**. Seule l'adresse `COACH_EMAIL` reçoit un code à
6 chiffres (valable 10 minutes, 5 essais). Une fois connecté, l'appareil reste
connecté **1 an**. Sans `RESEND_API_KEY`, le code s'affiche dans les journaux
(terminal en local, onglet Logs sur Railway).

## Lancer sur ton ordi (facultatif)

Il te faut [Node.js](https://nodejs.org) 22 ou plus et une base PostgreSQL
(par exemple l'adresse publique de la base Railway).

```bash
npm install
cp .env.example .env.local   # puis remplis les valeurs
npm run db:migrer            # crée les tables (ou les met à jour)
npm run dev                  # http://localhost:3000
```

## Tester l'étape 1 (à la main)

1. **Connexion** : « Se connecter », ton mail, le code reçu → « Mes équipes ».
2. **Équipe** : crée « U11 » → tu arrives sur la page de l'équipe.
3. **Joueurs** : un enfant né en 2016 → la case « accord des parents » apparaît ;
   sans la cocher, l'appli refuse.
4. **Fiche joueur** : touche un joueur, change son numéro, « Enregistrer », puis « Retirer le joueur » (2 appuis).
5. **Thème** : « Mon compte » > Clair / Sombre / Auto.
6. **Mes données** : « Télécharger toutes mes données » → un fichier `.json`.
7. **Autre mail** : avec une autre adresse, aucun code n'arrive.

## Tests automatiques

```bash
npm test        # règles (âge, accord des parents…) + connexion (cookie signé, codes)
npm run lint
npm run build
psql "$DATABASE_URL" -f db/tests/essai_regles.sql   # règle des moins de 15 ans dans la base
```

## Organisation du code

```
src/
  app/                 les pages (une par dossier)
    page.tsx           accueil
    connexion/         connexion par code ou lien magique
    equipes/           liste des équipes, puis [id] = une équipe et son effectif
    joueurs/[id]/      fiche d'un joueur
    compte/            profil, thème, mes données (RGPD)
  components/          briques d'interface (boutons, formulaires, barre du bas…)
  lib/
    regles.ts          règles métier (testées dans regles.test.ts)
    donnees.ts         appels au serveur depuis les pages (point unique, prêt pour le hors ligne)
  serveur/             côté serveur : session, requêtes SQL, envoi du mail
  app/api/             les routes du serveur (/api/equipes, /api/joueurs…)
db/                    le SQL de la base (+ tests)
scripts/migrer.mjs     installe / met à jour la base
```

## Choix techniques

- **Next.js 16 + TypeScript + Tailwind CSS 4**, base **PostgreSQL**, hébergé sur **Railway**.
- **Un seul coach** : pas de comptes, juste une connexion réservée à ton mail.
- **Moins de données possible** sur les joueurs : prénom, nom (facultatif), année de
  naissance, numéro, poste, catégorie. Pas d'adresse, pas de téléphone.
- **Accord des parents** : on ne connaît que l'année de naissance, donc on le demande
  dès que le joueur *peut* avoir moins de 15 ans (année en cours − année de naissance ≤ 15).
  La règle est vérifiée dans l'appli, sur le serveur **et** dans la base.

## Prochaines étapes

2. Séances et bibliothèque · 3. Éditeur de plays animés · 4. Matchs et stats ·
5. Espace joueurs · 6. Hors ligne et installation · 7. IA · 8. Le reste.
