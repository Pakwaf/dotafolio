# DotaFolio — Squad Wrapped & Sel-O-Mètre Dota 2

> **Démo en ligne (GitHub Pages)** : [https://pakwaf.github.io/dotafolio/](https://pakwaf.github.io/dotafolio/)

**DotaFolio** est une application web 100 % côté client qui génère instantanément une carte récapitulative (*Squad Wrapped*) et une analyse d'ambiance all-chat (*Sel-O-Mètre*) pour n'importe quel joueur Dota 2 public, directement à partir de l'API publique **OpenDota** — sans création de compte ni clé API.

## Fonctionnalités

- **Recherche instantanée & Profils démo Pro** :
  - Recherche par pseudo Steam (`/search`) avec suggestions enrichies (avatar, pseudo, date du dernier match) ou saisie directe d'un **Steam ID32** numérique.
  - 4 boutons **Profil démo (Pro)** chargés dynamiquement depuis `/proPlayers` pour tester l'application en un clic.
- **Carte DotaFolio complète** :
  - **En-tête Profil** : avatar (avec fallback initiales), pseudo, badge de rang converti depuis `rank_tier` (ex. `62` → `Ancient II`, `80` → `Immortal`, `null` → `Non classé`), winrate global, total de parties, pastilles des 10 derniers matchs et série en cours.
  - **Top 3 Héros** : portrait officiel, nom localisé, nombre de parties, winrate et badge humoristique (*Arme secrète*, *Valeur sûre*, *Plaisir coupable*).
  - **Radar d'Escouade (Peers)** : identifie automatiquement **Le Carry Secret** (meilleur winrate en duo) et **Le Chat Noir** (pire winrate en duo) parmi les coéquipiers récurrents (`5+` parties ensemble, ou `2+` en repli), avec une carte dédiée **Loup Solitaire** pour les joueurs solo.
- **Sel-O-Mètre & Fallback « Silence Radio »** :
  - **Nuage de mots all-chat** (`my_word_counts`) filtrant les mots vides tout en conservant le lexique gaming court (`gg`, `wp`, `ez`, `ff`, `ty`, `gl`, `hf`, `bg`).
  - **Jauge Fair-Play vs Salé (0 à 100 %)** avec titre automatique (*Moine Zen*, *Compétiteur Courtois*, *Épicé*, *Mine de Sel Certifiée*).
  - **Fallback intelligent** : si les matchs du joueur ne sont pas assez parsés (< 3 mots exploitables), affiche un bloc **Silence Radio (chat non parsé)** accompagné d'un **Archétype de jeu** (*Marathonien*, *Bagarreur*, *Fantôme*, *Speedrunner*...) calculé depuis les derniers matchs (KDA moyen, durée moyenne, morts moyennes).
- **Export PNG haute définition (CORS-safe)** :
  - Téléchargement en un clic (`dotafolio-{pseudo}.png`) en haute résolution (`pixelRatio: 2`) grâce à `html-to-image`.
  - Si des images Steam externes bloquent le canvas par politique CORS, l'export relance automatiquement en remplaçant les images bloquées par des badges d'initiales assortis et informe discrètement l'utilisateur.

## Gestion du cache & quota OpenDota

L'API publique OpenDota impose une limite gratuite d'environ 60 requêtes/minute sans clé API. Pour préserver le quota et accélérer la navigation :

- **Cache `localStorage` avec TTL** :
  - **24 heures** pour les données de référence (`/heroStats` et `/proPlayers`).
  - **15 minutes** par `account_id` pour le bundle joueur (`/players/{id}`, `/wl`, `/heroes`, `/peers`, `/recentMatches`, `/wordcloud`).
- **Bouton « Rafraîchir »** : contourne le cache (`forceRefresh`) pour forcer un nouvel appel API.
- **Robustesse** :
  - Détection dédiée des réponses **HTTP 429** (rate limit) avec bandeau d'alerte clair.
  - Détection des profils privés ou vides avec guide pour activer **« Expose Public Match Data »** dans Dota 2 (*Paramètres → Social*).

## Stack technique

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React** (icônes)
- **html-to-image** (export PNG haute définition)
- **Polices** : Space Grotesk (titres, badges, KPIs) & Inter (corps de texte)

## Lancement en local

```bash
git clone https://github.com/Pakwaf/dotafolio.git
cd dotafolio
npm install
npm run dev
```

Build de production :

```bash
npm run build
npm run preview
```
