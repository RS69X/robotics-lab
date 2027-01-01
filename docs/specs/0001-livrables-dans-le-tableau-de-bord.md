# 0001 — Les livrables dans le tableau de bord

- **État :** brouillon du 2027-01-01, à relire. Rien n'en est réalisé.

## Intention

Le dépôt est la source unique, et le tableau de bord en est une vue construite. Un livrable
enregistré dans le dossier d'un projet apparaît, à la construction suivante, dans la fiche de
son projet et dans celle de son sous-projet. L'avancement se lit dans le dépôt : il ne se coche
plus dans un navigateur.

## État actuel

`app/build.py` compile `parcours/parcours.txt` et `parcours/fiches/*.txt` en `site/data.js`.
`app/app.js` dessine le graphe et les fiches. La section « Livrables » d'une fiche de projet
est du texte libre. Un sous-projet se marque fait à la main, et cette marque vit dans le
navigateur.

## Périmètre

1. **Déclaration.** Chaque livrable a un identifiant, une nature (document, schéma, programme,
   données, objet), le sous-projet qui le produit, et un chemin dans le dossier de son projet.
   Le chemin désigne un fichier ou un dossier. `projets/V01-veilleuse/README.md` donne les
   chemins des 18 livrables du premier projet.
2. **Résolution à la construction.** Pour chaque livrable déclaré, la construction note si le
   chemin existe et la date de son dernier commit.
3. **Affichage.** La fiche d'un projet liste ses livrables par nature, avec leur état. La fiche
   d'un sous-projet montre les siens. Un livrable présent s'ouvre dans le tableau de bord : le
   Markdown est mis en forme, les images SVG, PNG et JPEG sont affichées, le code source est
   montré en texte, un CSV en tableau, les autres fichiers sont proposés en lien.
4. **Avancement.** Deux faits restent séparés. « Preuves présentes » se déduit : tous les
   livrables du sous-projet existent. « Validé » est une décision du propriétaire, écrite avec
   sa date dans un fichier du dépôt. Le tableau de bord ne transforme jamais le premier en
   second.
5. **Essais de sortie.** Chaque essai de sortie d'un projet peut porter une valeur mesurée, son
   unité, le verdict et le chemin de la preuve, écrits par le propriétaire dans un fichier du
   dépôt.
6. **Plus rien de la page hébergée.** L'élément `<claude-header>` et le stockage
   `window.claude` sont retirés. Rien de ce qu'affiche le tableau de bord ne dépend de données
   gardées seulement dans le navigateur.

## Hors périmètre, candidats pour des lots suivants

- Un journal par projet avec le temps passé, pour comparer les durées réelles aux durées
  estimées.
- La nomenclature et les coûts, estimés et réels.
- Une galerie de photos, une visionneuse 3D, la modification des fichiers depuis le tableau de
  bord.
- Les fiches rédigées des autres projets et sous-projets.

## Critères d'acceptation proposés

À garder, modifier ou remplacer avant la réalisation.

- **A1.** Quand `projets/V01-veilleuse/docs/cadrage.md` existe, la fiche de « Le besoin et
  trois exigences » affiche son contenu mis en forme. Après suppression du fichier et
  reconstruction, la fiche montre le livrable comme manquant.
- **A2.** Les 18 livrables de V1 sont déclarés. La fiche du projet affiche le nombre de
  livrables présents, et ce nombre est égal au nombre de chemins déclarés qui existent.
- **A3.** La construction s'arrête sur une erreur quand un chemin déclaré sort du dossier de
  son projet, quand une déclaration nomme un sous-projet inconnu, ou quand deux livrables ont
  le même identifiant.
- **A4.** Un sous-projet dont tous les livrables existent est affiché « preuves présentes »,
  et non validé. Il n'est affiché validé que si le fichier de validation le dit.
- **A5.** Après effacement des données du site dans le navigateur, le tableau de bord affiche
  le même état.
- **A6.** `site/index.html` ouvert depuis le disque fonctionne sans serveur. Seules les polices
  demandent le réseau.
- **A7.** Les règles de couverture de la construction sont inchangées, et elle redonne 326
  notions et 291 sous-projets.
- **A8.** La construction a des tests pour le lecteur de déclarations et pour A3, et la CI les
  lance.

## Questions ouvertes

1. **Où vivent les déclarations.** Dans le fichier de fiches, à côté de chaque ligne de la
   section « Livrables », ou dans un fichier par dossier de projet.
2. **Technique.** Garder du JavaScript sans dépendance, ou passer à TypeScript avec une étape
   de construction. Il faut un rendu Markdown dans les deux cas : écrit à la main pour un
   sous-ensemble, ou une bibliothèque embarquée dans le dépôt.
3. **Gros fichiers.** Photos et vidéos : une taille limite, ou Git LFS.
4. **Hébergement.** En local seulement, ou aussi sur un hébergement statique.
