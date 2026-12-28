# Carnet

Appli de suivi de musculation, sans serveur : tout tient dans `index.html`, les données restent dans le téléphone.

`index.html` est fabriqué à partir de `src/`. Ne pas le modifier à la main.

## Modifier l'appli

```sh
npm install          # une seule fois
npm run test-build   # copie d'essai dans dist/, la version en ligne ne bouge pas
npm run build        # écrit index.html et change CACHE dans sw.js, avec un nouveau numéro de version
```

Envoyer ensuite `src/`, `index.html` et `sw.js` ensemble sur `main` : GitHub Pages met l'appli en ligne.

## Où trouver quoi

- `src/index.html` : squelette de la page ; `src/style.css` : tout le style
- `src/js/data/` : programme de départ, fiches et variantes des exercices
- `src/js/core/` : données, planning, progression, repos, bilans (sans affichage, sauf un message d'erreur de sauvegarde)
- `src/js/ui/` : écrans, feuilles, réglettes, boutons (`actions.js` relie chaque `data-a` du HTML à son action)
- `src/js/main.js` : démarrage

## À ne pas casser

- La clé `carnet-charles-v1` et la structure des données : toute évolution passe par une reprise des anciennes données (`core/migrations.js`, `normalizeCore`).
- L'ouverture sans réseau (`sw.js`).
- Aucune donnée personnelle dans ce dépôt : il est public.
