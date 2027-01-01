# robotics-lab

Ce dépôt contient un parcours d'initiation à la robotique par projets, et le tableau de bord
qui l'affiche. Ce fichier dit comment y travailler.

## Le dépôt

```
parcours/   le parcours : thématiques, concepts, notions, projets, sous-projets et leurs fiches
app/        le tableau de bord et le script qui le construit à partir de parcours/
projets/    un dossier par projet du parcours, pour ses livrables
commun/     le code partagé entre plusieurs projets
docs/       specs/ : une spécification par évolution du tableau de bord
site/       le tableau de bord construit ; ignoré par Git, jamais modifié à la main
```

## Le parcours

- `parcours/parcours.txt` est la source unique du parcours. Une ligne par élément ; le format
  est décrit en tête du fichier.
- `parcours/fiches/<code du projet>.txt` contient les fiches rédigées d'un projet et de ses
  sous-projets. Un bloc commence par `= PROJET` ou par `= SOUS <nom du sous-projet>`.
  Dans un bloc : `## ` ouvre une section, `### ` un intertitre, `- ` une liste, `1. ` des
  étapes, `[ ] ` une liste à cocher, `> ` un encadré. Dans le texte : `**gras**`,
  `[texte](url)`, et `[[…]]` pour un renvoi vers un sous-projet, un projet ou un code de notion.
- Trois titres de section sont réservés. « Sous-projets » et « Notions travaillées » sont
  remplis par l'application. « Essais de sortie » remplace la liste tirée de `parcours.txt`.
- La construction échoue quand une notion est travaillée dans moins de trois sous-projets ou
  moins de deux projets, quand un sous-projet porte plus de six notions, quand un projet du
  tronc n'a aucun sous-projet dans une thématique, ou quand un code ou un renvoi ne correspond
  à rien. Ces règles sont voulues : quand elles échouent, c'est le parcours qu'on corrige.

## Le tableau de bord

- `app/index.html` et `app/app.js` : la page, en HTML, CSS et JavaScript sans dépendance. Elle
  dessine le graphe des projets et les fiches des thématiques, des projets et des sous-projets.
- `app/build.py` lit `parcours/`, applique les contrôles et écrit dans `site/` : `data.js`, la
  page, et trois sorties de lecture (`taxonomie.md`, `projets.md`, `stats.json`). Il n'utilise
  que la bibliothèque standard.
- L'avancement coché dans la page est gardé par le navigateur. La spécification 0001, encore
  en brouillon, prévoit de le lire dans le dépôt et d'afficher les livrables dans les fiches.

## Contrôles

À lancer depuis la racine avant chaque commit. La CI lance les mêmes.

```
uv run app/build.py parcours/parcours.txt site site
node --check app/app.js
```

Le tableau de bord s'ouvre ensuite dans un navigateur : `site/index.html`.

## Les projets

- Un dossier par projet, nommé par son code sur deux chiffres et son nom :
  `projets/V01-veilleuse/`. Il contient `docs/`, `schemas/`, `simulation/`, `firmware/`,
  `outils/`, `donnees/` et `photos/`. Son README donne le chemin de chaque livrable attendu.
- Python partout : MicroPython pour le firmware, Python pour les outils et l'analyse. Le
  parcours passe à un firmware compilé au traceur (V8) ; son langage (C, C++ ou Rust) n'est
  pas choisi.
- Les mesures, les photos et les procès-verbaux sont des preuves relevées sur le banc. Ils ne
  se fabriquent pas.

## Python

Python passe par `uv` (`uv run`, `uv add`), jamais par `pip` ni par `conda`, même si un
environnement conda « base » est actif sur la machine.

## Langue

Français pour le contenu, la documentation et les commentaires ; les identifiants de `app/`
sont en français eux aussi. Les messages de commit sont en anglais, à l'impératif, comme
l'historique.

## Git

- `main` est protégée : tout passe par une branche et une pull request, fusionnée quand le
  contrôle `rust` est vert. Ce nom date de l'ancien socle ; il se renomme en même temps dans
  la CI et dans la protection de `main`.
- Les commits sont attribués au propriétaire seul, sans mention d'IA : ni `Co-Authored-By`,
  ni ligne « Generated with ».
- Ni secrets, ni sorties de construction dans le dépôt.
