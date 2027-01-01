# robotics-lab

Un parcours d'initiation à la robotique par projets, et le tableau de bord qui l'affiche.

Le parcours part d'une veilleuse et mène à neuf objets finaux possibles. Chaque projet est un
objet complet, découpé en sous-projets par thématique ; un projet du tronc a au moins un
sous-projet dans chacune des dix thématiques. Le tableau de bord en donne la carte : le graphe
des projets et de leurs prérequis, et une fiche pour chaque thématique, chaque projet et chaque
sous-projet.

## État

- Le parcours est écrit : 10 thématiques, 74 concepts, 326 notions, 18 projets, 9 objets
  finaux, 291 sous-projets. Chaque notion est travaillée dans au moins trois sous-projets et
  deux projets.
- Le premier projet, La veilleuse, a sa fiche rédigée et son dossier de livrables, encore vide.
- Le tableau de bord affiche le graphe et les fiches. Il n'affiche pas encore les livrables :
  c'est l'objet de la [spécification 0001](docs/specs/0001-livrables-dans-le-tableau-de-bord.md),
  en brouillon.

## Les thématiques

| Code | Thématique |
| --- | --- |
| SYS | Ingénierie système |
| MEC | Mécanique |
| FAB | Fabrication et assemblage |
| ELE | Électronique et énergie |
| ACT | Actionneurs |
| PER | Capteurs et perception |
| CMD | Commande et modèles |
| LOG | Logiciel et liaisons |
| IA | Apprentissage et décision |
| USA | Usage, sûreté et exploitation |

## Les projets

| Niveau | Projets du tronc |
| --- | --- |
| 1 | La veilleuse, Le voyant |
| 2 | Le cadran, Le tournesol |
| 3 | Le plateau, La balance, Le chariot, La tourelle, Le traceur, La voix |
| 4 | La bille, Le patrouilleur, Le bras, Le compagnon, La molette |
| 5 | Le jumeau, La patte, Le nomade |

Objets finaux : La lampe robot, Le serpent, Le bras qui imite, Le rover explorateur,
L'équilibriste, Le quadrupède, Le manipulateur mobile, Le portraitiste, La nacelle.

Les prérequis, les durées estimées, le matériel et les essais de sortie de chaque projet sont
dans `parcours/parcours.txt` et se lisent dans le tableau de bord.

## Voir le tableau de bord

Il faut [uv](https://docs.astral.sh/uv/). Depuis la racine du dépôt :

```
uv run app/build.py parcours/parcours.txt site site
```

Puis ouvrir `site/index.html` dans un navigateur. La construction contrôle le parcours et
s'arrête sur une erreur s'il est incohérent.

## Organisation

```
parcours/   le parcours : parcours.txt, source unique, et fiches/, les fiches rédigées
app/        le tableau de bord (index.html, app.js) et le script qui le construit (build.py)
projets/    un dossier par projet du parcours, pour ses livrables
commun/     le code partagé entre plusieurs projets
docs/       specs/ : une spécification par évolution du tableau de bord
```

`site/` est produit par la construction et n'est pas versionné. La façon de travailler dans ce
dépôt est décrite dans [CLAUDE.md](CLAUDE.md).

## Licence

Sous licence, au choix :

- Apache, version 2.0 ([LICENSE-APACHE](LICENSE-APACHE))
- MIT ([LICENSE-MIT](LICENSE-MIT))

L'expression SPDX est `MIT OR Apache-2.0`.

Sauf mention contraire explicite, toute contribution soumise volontairement pour être intégrée
à ce dépôt, au sens de la licence Apache 2.0, est placée sous cette double licence, sans
condition supplémentaire.
