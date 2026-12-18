# Travailler à plusieurs sur Coach Mikel

Plusieurs fils de travail avancent en parallèle. Pour éviter les conflits :

- **Base de données** : un fichier SQL par module dans `db/`, rejouable sans casser
  (`create table if not exists`…). Numéros réservés :
  `001-009` base, équipes, séances (main) · `010-019` plays · `020-029` matchs et stats ·
  `030-039` hors ligne · `040+` suite.
- **Serveur** : `src/serveur/requetes-<module>.ts` + routes dans `src/app/api/<module>/`.
  Toutes les routes passent par `route()` de `src/serveur/outils.ts` (vérifie la connexion).
- **Pages** : `src/lib/donnees-<module>.ts` pour les appels au serveur (utilise `appel()`
  de `src/lib/donnees.ts`). Ne pas réécrire `donnees.ts`.
- **Règles et tests** : `src/lib/regles-<module>.ts` + `*.test.ts` (Vitest).
- **Navigation** : les onglets du bas existent déjà (`/equipes`, `/seances`,
  `/bibliotheque`, `/plays`, `/matchs`). « Mon compte » est le bouton ⚙️ en haut.
- **Interface** : réutiliser `src/components/ui.tsx` (Bouton, Champ, Carte…), français
  simple, gros boutons, thème parquet (couleurs `bg-surface`, `text-doux`, `bg-orange`…).
- Avant une PR : `npm test`, `npm run lint`, `npm run build`.
