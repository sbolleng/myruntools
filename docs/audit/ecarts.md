# Audit · écarts entre pages

19 décembre 2026 · [Retour au sommaire](../README.md) · Passe d'harmonisation : la même action doit avoir le même rendu partout.

## Méthode

Un script ouvre les 17 pages en 390 px (téléphone, écran tactile) et en 1200 px, ainsi que 10 fenêtres : séance depuis l'accueil, Ma nutrition et le Calendrier ; repas depuis l'accueil et Ma nutrition ; fiche d'une course depuis Ma saison, Les courses et Mon palmarès ; import de Mes stats. Pour chaque élément qu'on peut toucher, il relève le texte, l'ordre, le style calculé, les icônes visibles, la taille et si l'élément est collé à l'écran. Il compare ensuite les éléments de même nom d'une page à l'autre, puis les formats de date, de durée et de distance.

Ce que la passe ne couvre pas : les états vides (lot 3) et le contenu des fenêtres de Mon profil et de Logistique (relu dans le code, pas ouvert).

## Ce qui est déjà cohérent

- Barre « + Repas / + Séance » : la même à l'accueil et dans Ma nutrition (corrigée le 19 déc.).
- « + Course » : même bouton, même place (à droite) dans Ma saison, Les courses et Mon palmarès.
- Fenêtres de séance (accueil, Ma nutrition, Calendrier) et feuilles de repas : identiques.
- Filtres de Les courses et de Mon palmarès : même rond, même pastille de compte, même « Réinitialiser les filtres ».
- Engrenage, onglets, liens « › » : même rendu partout.
- Formats : dates « mar. 20 oct. » (année seulement si ce n'est pas l'année en cours), temps « 02:45:00 », allures « 5:30 », heures « 8 h 42 ». « 45 min » et « 1 h 30 » ne figurent que dans des noms de séance écrits par le coureur.

## Écarts

| N° | Écart | Où | Rendu actuel | Recommandation | Lot |
| --- | --- | --- | --- | --- | --- |
| E01 | Trois façons de fermer une fenêtre | Toutes les fenêtres | **A** : croix en haut, « Enregistrer » collé en bas (séance, repas). **B** : « Annuler » et « Enregistrer » en haut, sans croix (fiche d'une course, « Réglages du plan » de Mon plan, Ma semaine de Mon profil). **C** : croix en haut et « Annuler / Importer » en bas, donc deux façons de fermer (import de Mes stats). | Le modèle A partout : la croix en haut, le bouton principal collé en bas, plus de « Annuler ». Étend B04 (fiche d'une course) aux trois autres fenêtres. | 2c |
| E02 | Hauteur des boutons sur écran tactile | Toutes les pages | 44 px dans les fenêtres et la barre d'ajout ; 35 px ailleurs (« + Course », « Importer », « Réglages du plan », « Synchroniser », « Partager »…) ; 33 px pour « Semaine ▾ » du Calendrier. Les champs font 44 px. Le lot 2b a porté à 44 px les ronds, les cases et les pastilles, pas les boutons `mrt-btn`. | Sur écran tactile, 44 px de haut pour tous les `mrt-btn`, comme les champs. Sur ordinateur, rien ne change. | 2c |
| E03 | Liens trop petits à toucher | Toutes les pages | Hauteur des liens : 20 px (« Calendrier › », « Ma nutrition › »), 15 px (« Se déconnecter »), 12 px (« Mentions légales »). | Zone de toucher de 44 px pour les liens `mrt-lien` et le pied de page, sans changer le dessin (même procédé qu'au lot 2b). | 2c |
| E04 | Libellé d'ajout écrit en toutes lettres | Mon profil (Mon matériel), Logistique | « + Ajouter un équipement », avec un « + » tapé au clavier. | « + Équipement », avec le « + » dessiné et le nom complet en infobulle (règle « Un seul libellé d'ajout »). | 2c |
| E05 | « + » tapé dans une pastille | Feuille d'un repas | « + Aliment libre » : un « + » tapé au clavier, pas l'icône. | Le « + » dessiné, comme sur les autres ajouts. | 2c |
| E06 | Place de l'ajout dans la barre d'outils | Mon plan | « + Préparatoire » à gauche, « Réglages du plan » à droite. Ailleurs, l'ajout est à droite. | « Réglages du plan » à gauche, « + Préparatoire » à droite. Fait partie de la barre d'outils commune (B15). | 2c (B15) |
| E07 | Choix de la vue | Calendrier, Les courses, Mes stats | Bouton Menu « Semaine ▾ » (Calendrier) et « Cartes ▾ » (Les courses) ; liste native avec le libellé « PÉRIODE » dans Mes stats (16 px, 44 px de haut). | Le bouton Menu partout : « 12 mois ▾ » dans Mes stats. Déjà prévu (B15). | 2c (B15) |
| E08 | Cases et boutons radio natifs | Préférences | Cases des modules et boutons radio du Thème et du Ton : natifs, 13 px, sans zone de toucher. | Thème et Ton en tuiles (B17, prévu) ; cases des modules en case commune (`mrt-coche`), 44 px touchables. | 2c (B17 étendu) |
| E09 | « Annuler » en lien | Choix d'un tracé (fichier GPX à plusieurs tracés) | « Annuler » en lien, sous des boutons. | La croix de la fenêtre, comme E01. | 2c |
| E10 | Taille de « Inscription ouverte » | Accueil, Ma saison | 12 px sur l'accueil, 12,8 px dans Ma saison. | La même taille : celle de Ma saison (texte secondaire). | 2c |
| E11 | Retour à aujourd'hui | Ma nutrition | Le Calendrier a un bouton « Aujourd'hui » ; Ma nutrition n'a que « ‹ » et « › », il faut revenir jour par jour. | Un « Aujourd'hui » quand on n'est pas sur le jour même, au même dessin que celui du Calendrier. À valider : c'est un ajout, pas une correction. | À trancher |

## Contrôles du banc proposés

Une fois les corrections faites, un groupe « harmonisation » dans `controles/design.js` :

- même action, même bouton : « + Repas » et « + Séance » (accueil, Ma nutrition), « + Course » (Ma saison, Les courses, Mon palmarès), avec la même classe, le même style, le même ordre et les mêmes icônes ;
- chaque fenêtre ouverte : une croix en haut et aucun « Annuler » ;
- sur écran tactile, aucun élément à toucher sous 44 px ;
- aucun « + » tapé au clavier dans un libellé de bouton.

## Suite

Lot 2c (19 décembre 2026) : E01 à E10 corrigés, E11 existait déjà ; le groupe « harmonisation » est au banc (`controles/design.js`). E02 : la zone de toucher de 44 px est une marge invisible, le dessin des boutons ne change pas.
