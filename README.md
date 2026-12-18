# 🏀 Coach Mikel

Le bureau du coach de basket : équipes, joueurs, séances, plays, matchs et stats.
Application web installable (PWA), en français simple, mobile d'abord.

> **Étape 1 — Base** : connexion sans mot de passe, compte coach, équipes, joueurs,
> thème parquet clair et sombre, export et suppression des données (RGPD).

## Ce qu'il te faut

- [Node.js](https://nodejs.org) 22 ou plus (`node -v` pour vérifier)
- Un compte [Supabase](https://supabase.com) (gratuit)

## 1. Installer

```bash
git clone https://github.com/mikellachasseurdegwap/coach-mikel.git
cd coach-mikel
npm install
```

## 2. Préparer Supabase (une seule fois)

1. Sur supabase.com, crée un projet (région Europe, par exemple Paris ou Francfort).
2. **SQL Editor** > New query : colle tout le fichier
   `supabase/migrations/0001_base.sql`, puis **Run**. Ça crée les tables, la sécurité
   et la règle des moins de 15 ans.
3. **Authentication > URL Configuration** :
   - Site URL : `http://localhost:3000`
   - Redirect URLs : ajoute `http://localhost:3000/**`
4. **Authentication > Emails > Magic Link** : pour recevoir aussi un **code**,
   ajoute `{{ .Token }}` dans le modèle. Exemple :

   ```html
   <h2>Ton code Coach Mikel</h2>
   <p style="font-size:28px;font-weight:bold">{{ .Token }}</p>
   <p>Ou clique ici : <a href="{{ .ConfirmationURL }}">me connecter</a></p>
   ```
5. **Project Settings > API** (ou bouton **Connect**) : copie l'URL du projet et la clé
   publique (`anon` ou `publishable`). **Jamais** la clé `service_role`.

## 3. Brancher l'appli

```bash
cp .env.example .env.local
```

Ouvre `.env.local` et colle l'URL et la clé publique. Ce fichier reste sur ton ordi
(il n'est pas envoyé sur GitHub).

## 4. Lancer

```bash
npm run dev
```

Ouvre http://localhost:3000. Sur ton téléphone (même wifi) : `http://IP-de-ton-ordi:3000`.

## 5. Tester l'étape 1 (à la main)

1. **Connexion** : « Se connecter », tape ton mail, tape le code reçu → tu arrives sur « Mes équipes ».
2. **Équipe** : crée « U13 filles », catégorie U13 → tu arrives sur la page de l'équipe.
3. **Joueurs** : ajoute un adulte (né en 1998) → ça passe sans case à cocher.
   Ajoute un enfant (né en 2014) → la case « accord des parents » apparaît ;
   sans la cocher, l'appli refuse.
4. **Fiche joueur** : touche un joueur, change son numéro, « Enregistrer », puis « Retirer le joueur » (2 appuis).
5. **Thème** : « Mon compte » > Clair / Sombre / Auto.
6. **Mes données** : « Télécharger toutes mes données » → un fichier `.json`.
7. **Sécurité** : connecte-toi avec un 2ᵉ mail (navigation privée) → tu ne vois pas les équipes du 1ᵉʳ.
8. **Suppression** : avec le 2ᵉ compte, tape SUPPRIMER puis supprime le compte.

## 6. Tests automatiques

```bash
npm test        # règles : âge, accord des parents, validation, tri
npm run lint    # qualité du code
npm run build   # vérifie que l'appli se construit
```

Test de la base (optionnel, avec un PostgreSQL local) :

```bash
createdb essai
psql -d essai -f supabase/tests/00_faux_supabase.sql
psql -d essai -f supabase/migrations/0001_base.sql
psql -d essai -f supabase/tests/01_securite.sql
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
    donnees.ts         lecture/écriture des données (point unique, prêt pour le hors ligne)
    supabase.ts        connexion à Supabase
supabase/
  migrations/          le SQL à coller dans Supabase
  tests/               tests de sécurité de la base
```

## Choix techniques

- **Next.js 16 + TypeScript + Tailwind CSS 4**.
- **Supabase** pour les comptes et la base. Les pages parlent à Supabase depuis le
  navigateur ; la sécurité est faite dans la base (Row Level Security) : un coach ne
  voit que ses données. Ce choix rend le mode hors ligne (étape 6) plus simple.
- **Moins de données possible** sur les joueurs : prénom, nom (facultatif), année de
  naissance, numéro, poste, catégorie. Pas d'adresse, pas de téléphone.
- **Accord des parents** : on ne connaît que l'année de naissance, donc on le demande
  dès que le joueur *peut* avoir moins de 15 ans (année en cours − année de naissance ≤ 15).
  La règle est vérifiée dans l'appli **et** dans la base.

## Prochaines étapes

2. Séances et bibliothèque · 3. Éditeur de plays animés · 4. Matchs et stats ·
5. Espace joueurs · 6. Hors ligne et installation · 7. IA · 8. Le reste.
