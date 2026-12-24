# Courses à surveiller · spécification fonctionnelle

Version 0.22 · 24 décembre 2026 · [Retour au sommaire](README.md) · Ordinateur : les outils de la liste sur la ligne des pastilles, groupés à gauche (§ 3).

## 1. Rôle

**Vue Toutes de Ma saison** : pas d'onglet à part ; deux pastilles, Saison et Toutes, choisissent les courses affichées ([Objectif](module-objectif-specification.md), § 3) ; dans Toutes, un rond passe des cartes au tableau. L'adresse `courses-a-surveiller.html` renvoie à `objectif.html?vue=…`, avec son filtre.

Toutes les courses de l'utilisateur sur une seule page : celles qu'il a repérées, celles de sa saison, celles qu'il a courues. Sa première fonction est la veille : repérer une course, savoir quand s'ouvrent ses inscriptions, aller voir son site officiel. La page s'ouvre sur **toutes les courses** ; les filtres, derrière un bouton, resserrent la liste.

Aucune saisie à part : la page lit la liste de courses commune ([modèle de données](modele-donnees.md), § 4). Une course change de statut ou d'état dans sa fiche, et suit.

## 2. Les filtres

Un rond « Filtres » (le même que le Palmarès) ouvre un panneau repliable au-dessus de la liste. Rien n'est filtré à l'ouverture : toutes les courses, sauf les abandonnées, qui n'apparaissent nulle part. Les filtres se combinent : au choix **dans** un groupe (plusieurs statuts cumulables), **ET** entre groupes.

| Groupe | Choix (avec le nombre de courses de chacun) | Effet |
| --- | --- | --- |
| **Statut** | Confirmée · Option · **Repérée** · Courue | Les courses du ou des statuts choisis ; une course courue n'a plus que le statut « Courue » |
| **Inscriptions** | Ouvertes | À venir, pas encore inscrit, dont l'ouverture des inscriptions est atteinte (date et heure) : ce qu'il y a à faire maintenant |
| **Année** | Toutes · 2028 · 2027… | Les courses de cette année ; seulement s'il y a plus d'une année |

**Statut « Repérée »** : une course repérée, pas encore décidée (valeur stockée `a_surveiller`, inchangée ; seul le libellé change). Les « À venir » d'avant sont les statuts Confirmée et Option réunis.

**Ordre** : ce qui est à venir, du plus proche au plus lointain (sans date à la fin), puis les **courses passées**, les plus récentes d'abord : les courues, et les **repérées passées**. Une repérée est passée quand sa date l'est (à la fin du mois, si seul le mois est connu) : elle garde son statut, n'a plus de ligne Inscription et ne compte pas dans « Ouvertes ». Une course confirmée ou en option garde sa place tant qu'elle n'est pas marquée courue.

L'adresse `courses-a-surveiller.html?vue=surveiller` (ou `venir`, `courue`, `ouvertes`) ouvre la page préfiltrée ; `tout` ou sans paramètre : aucun filtre. Les filtres ne sont pas retenus d'une visite à l'autre.

## 3. Plan de page

```
(37) [Saison] [Toutes]   (30) (⚲ 2)  (25) (▤)  (38) (Colonnes)  (31) 7 sur 17 courses       (22) [+ Course]
┌ panneau, replié par défaut ─────────────────────────────────────────────────────────────┐
│ (33) Statut  [Confirmée 5] [Option 2] [Repérée 3] [Courue 7]      Inscriptions [Ouvertes 1]   (35) ˄ │
│ (34) Année   [Toutes] [2028] [2027] [2026] [2025]                                         │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ (32) Réinitialiser                                                 (42) [Voir 7 courses] │
└──────────────────────────────────────────────────────────────────────────────────────────┘
┌──────────────────────────────┐ ┌──────────────────────────────┐ ┌──────────────────
│ (4) Confirmée ·     (5) [26 j]│ │ (4) Repérée ·   (3) 11 avr. 2027│ │ …
│     Préparatoire (3) 15 nov. 2026│ │     Préparatoire             │ │
│ (6) Trail du Lac             │ │ (6) Marathon de la Baie      │ │
│     Le Tour du Lac           │ │ (8) La Baie · Marathon       │ │
│ (8) Mont-Clair · Trail court │ │ Distance     42,195 km       │ │
│ Distance     24 km · 650 m D+│ │ (11) Inscription ○ Ouvre le… │ │
│ (11) Inscription ● Inscrit   │ │                              │ │
└──────────────────────────────┘ └──────────────────────────────┘ └──────────────────
┌ (39) ▸ Courses passées · 7 ──────────────────────────────────────────────────────────────┐
│ (40) 2026 · 3 courses                                                                    │
│ (41) 4 oct.   Semi de San Sebastián                                         01:56:05     │
│               21,1 km                                                       5:30 /km     │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

Téléphone : les outils passent sur une deuxième ligne.

```
(37) [Saison] [Toutes]            (22) [+ Course]
(30) (⚲ 2)  (31) 7 sur 17 courses   (38) (Colonnes)  (25) (▤)
```

Sur téléphone, le panneau passe sous la barre, les groupes l'un sous l'autre.

**Les pastilles (37) et « + Course » (22) sont les mêmes partout**, à la même place, sur téléphone comme sur ordinateur ; la vue Saison n'a qu'eux. Les outils de la liste (30, 25, 38, 31) n'existent que dans Toutes : ils agissent sur la même liste, donc ils se suivent, juste après les pastilles ; seul « + Course », une autre action, est à l'écart, au bord droit.

**À venir** : les cartes de la vue Saison, telles quelles ([Objectif](module-objectif-specification.md), § 3.1, disposition du téléphone à toutes les largeurs), côte à côte, 18 rem au moins (trois par rangée sur ordinateur, de la même hauteur dans une rangée), **une seule colonne sur téléphone** ; toujours par date, sans titre de mois : la date est sur la carte.

**Courses passées (39)** : un cadre à déplier, sous les cartes, fermé à l'ouverture ; **ouvert tout seul** quand un filtre est actif ou qu'aucune course à venir n'est affichée. Dedans, une ligne par course (41), rangées par année (40) ; les courses sans date en dernier, « Date à définir ». Le nombre de courses (31) n'est écrit que lorsqu'un filtre est actif.

| N° | Élément | Exemple | Place | Style |
| --- | --- | --- | --- | --- |
| 3 | Date | 15 nov. 2026 | À droite, sous le compteur (en haut sans compteur) | Libellé, Texte discret ; « À définir » sans date |
| 4 | Statut · rôle | Confirmée · Objectif, Repérée · Plaisir, Option · Printemps 2027 · Préparatoire | Ligne 1, à gauche ; passe à la ligne au besoin | Libellé, Texte discret (Accent pour le statut d'un Objectif) ; le nom du groupe d'options suit « Option » |
| 5 | Compteur | `26 j` | Ligne 1, à droite | Comme Objectif ([§ 5.1](module-objectif-specification.md)) ; **pas pour une course repérée**, qui n'est pas décidée |
| 6 | Course · Parcours | Trail du Lac, Le Tour du Lac dessous | Sous la date | Nom, **en entier**, sur plusieurs lignes au besoin |
| 8 | Lieu · format | Mont-Clair · Trail court | Sous le nom | Texte, Texte discret |
| — | Distance, Objectif | 24 km · 650 m D+ ; 02:45:00 | Sous le lieu | Comme Objectif |
| 11–13 | Inscription | ● Ouvre le 10 janv. 2027 à 12 h | Dernière ligne | Comme Objectif ([§ 3.5](module-objectif-specification.md)) |
| 39 | Courses passées | ▸ Courses passées · 40 | Sous les cartes, sur toute la largeur | Titre repliable commun (`mg-titre`, chevron), le nombre en Texte discret ; déroulé commun |
| 40 | Année | 2026 · 5 COURSES | En tête de chaque année | Libellé, Texte discret, filet dessous |
| 41 | Course passée | 13 déc. · Corrida de Noël, 10 km · 40 m D+ dessous · 01:06:40, 5:12 /km dessous | Une ligne : le jour, le nom et sa distance, le temps et son allure | Texte ; la seconde ligne en Petit, Texte discret (`mrt-sous`) ; 🥇 sur un record (même règle que le [Palmarès](module-palmares-specification.md), § 5) ; « DNF », « — » sans temps, « Repérée » pour une repérée passée ; toute la ligne ouvre la course |
| 22 | Ajouter | + Course (« Ajouter une course » en infobulle) | Haut de page, à droite | Bouton principal ; absent en lecture seule |
| 37 | Vue | Saison · Toutes | Ligne 1, à gauche | Pastilles de vue (`mrt-pastille is-vue`) : la choisie en contour et texte Accent, jamais pleine ; Saison d'office à chaque visite ; Toutes reprend le dernier affichage |
| 25 | Cartes / Tableau | Picto de l'autre affichage | Après le 30, à la même place en cartes et en tableau ; téléphone : ligne 2, au bord droit | Rond `mrt-rond`, « Afficher en tableau » ou « Afficher en cartes » en infobulle ; choix gardé sur l'appareil (`mrt-courses-affichage`), cartes par défaut |
| 38 | Colonnes | Picto à trois colonnes | Après le 25 (téléphone : à sa gauche), en tableau seulement | Rond `mrt-rond` ; ouvre le choix des colonnes |
| 30 | Filtres | Rond à trois traits, badge « 2 » | Juste après les pastilles ; téléphone : ligne 2, à gauche | Rond `mrt-rond` du Palmarès ; en Accent, avec le nombre de groupes filtrés, quand un filtre est actif ou le panneau ouvert ; ouvre et ferme le panneau |
| 31 | Compte | 7 sur 17 courses | Au bout des outils (téléphone : après le bouton Filtres) | Texte discret ; seulement avec un filtre actif |
| 32 | Réinitialiser | Réinitialiser (« Réinitialiser les filtres » en infobulle) | Pied du panneau, à gauche | Lien commun (`mrt-lien`) ; seulement avec un filtre actif |
| 42 | Voir les courses | Voir 12 courses, Voir 1 course, Aucune course | Pied du panneau, à droite ; le pied reste collé en bas de l'écran tant que le panneau est plus haut que lui (`mrt-pied-panneau`) | Bouton secondaire ; le nombre suit les choix ; ferme le panneau, les filtres restent ; inactif si rien ne correspond |
| 33 | Statut, Inscriptions | Pastilles avec compteurs | Panneau | Pastilles communes (`mrt-pastille`), cumulables dans un groupe ; Libellé en tête de chaque groupe |
| 34 | Année | Toutes · 2028 · 2027 | Panneau | Pastilles à choix unique ; seulement avec plus d'une année |
| 35 | Réduire | Chevron vers le haut | Panneau, en haut à droite | Rond `mrt-rond`, comme le Palmarès ; le panneau s'ouvre et se ferme en déroulé commun (`mrtDeroule`, fondu de 0,25 s et 0,2 s) |

Numéros repris d'Objectif ([§ 3.1](module-objectif-specification.md)) pour les éléments communs. Retirés : le lien « Site officiel » de la carte (14), à toucher à côté de la carte elle-même (il est sur la page de la course et dans le tableau) ; les titres de mois (17) ; Finishers (36), passé dans la fiche d'ajout ([Objectif](module-objectif-specification.md), § 3.9) ; le trait et les pastilles du chemin (1, 2) ; le rond Détails (15) ; la rangée de pastilles de vues (20) et le choix d'année (24), passés dans le panneau.

### 3.1 Affichage en tableau

Au choix (25), les mêmes courses, les mêmes filtres : un tableau dans un cadre, une ligne par course, en **deux groupes à plier**, comme au Palmarès : « À venir · 8 courses », ouvert, et « Courses passées · 40 courses », fermé (ouvert tout seul avec un filtre, comme le pli des cartes). Rien de passé : pas de titre de groupe.

| Colonne | Contenu | Exemple |
| --- | --- | --- |
| Date | Toujours là, en premier, sur une ligne ; l'heure de départ dessous si elle est connue ; « À définir » sans date | 15 nov. 2026 · 9 h |
| Événement | Toujours là : la course, en gras ; lien vers le site officiel quand il est renseigné ; le lieu dessous | **Trail du Lac** · Mont-Clair |
| Épreuve | Le nom de l'épreuve ; « — » sans épreuve | Le Tour du Lac |
| Distance · D+ | Comme sur la carte ; « — » si inconnue | 24 km · 650 m D+ |
| Inscription | L'état comme sur la carte (§ 5), sans lien ; « — » pour une course courue | ● Ouvre le 3 nov. 2026 à 12 h |

Les autres rubriques d'une page de course s'ajoutent par le rond Colonnes (38).

**Téléphone** : Date (l'année sous le jour), Événement (le nom entier, événement et épreuve, la distance dessous) et l'Inscription, sur plusieurs lignes, en vue sans glisser ; puis, en glissant, le Lieu. Une colonne ajoutée se range à sa place dans l'ordre de la page de course. **Le nom reste au bord gauche** quand le reste glisse.

Toucher une ligne ouvre la page de la course ; sur ordinateur, le lien du nom ouvre le site officiel.

**Colonnes triables, comme le Palmarès**, dans chaque groupe : chaque titre de colonne est un bouton avec le double triangle du Palmarès. Premier toucher : croissant ; deuxième : décroissant ; troisième : retour à l'ordre d'origine (date croissante, ou décroissante pour la seule Courue). La colonne triée est en Accent. Tri par Événement et Épreuve : alphabétique ; Distance : numérique ; Date : chronologique ; Inscription : les inscriptions déjà ouvertes d'abord, puis les plus proches, les inscrits puis les courues à la fin. Une valeur vide passe toujours en dernier. 

**Aucune course** (compte neuf), dans les trois vues, la page vide commune ([design](design.md), § 1) ; ni barre, ni vues, ni outils :

```
┌──────────────────────────────────────────────┐
│ (1) Aucune course pour l'instant. Ajoute la  │
│     prochaine, ou une course déjà courue.    │
│ (2) [ + Course ]                             │
└──────────────────────────────────────────────┘
```

**Des courses passées seulement**, vue Saison : la barre reste, « Courses courues » à déplier ([Objectif](module-objectif-specification.md), § 3.1), et la phrase « Aucune course à venir. Ajoute la prochaine : son compte à rebours s'affichera ici. », sans second bouton.

Au téléphone, le cadre du tableau et le panneau des filtres vont d'un bord à l'autre de l'écran ; les cartes d'une liste gardent leur marge.

## 4. La carte

- **Pas de tri ni de regroupement à choisir** en vue cartes : toujours par date ; pour un autre ordre, le tableau (colonnes triables).
- **La même carte que dans Saison**, avec le compteur, le rôle et l'objectif ; seul le tracé en filigrane reste propre à Saison. Cadre en pointillé, sans fond, pour une option ou une course repérée ; plein pour une confirmée ; en Accent pour un Objectif.
- **Toucher la carte, ou une ligne des courses passées, ouvre la page de la course** ([Objectif](module-objectif-specification.md), § 3.4). Ce sont des liens : un nouvel onglet est possible.
- **Groupe d'options** : pas de regroupement, une carte par course ; le nom du groupe suit le statut.

## 5. Ouverture des inscriptions

Le champ existait (`ouverture_inscriptions`, une date). Deux précisions s'y ajoutent ([modèle de données](modele-donnees.md), § 4 ; évolution 017) :

| Champ | Contenu | Saisie |
| --- | --- | --- |
| `ouverture_heure` | Heure locale d'ouverture (les dossards des grandes courses partent en quelques minutes) | Heure, facultative ; grisée en « mois seulement » |
| `ouverture_approx` | Vrai si seul le mois est connu ; la date est rangée au 1er du mois | Case « Mois seulement », à droite de la date : la date devient un mois |

Sans date d'ouverture, ni l'heure ni le mois seul ne sont rangés. États du dossard ([Objectif § 3.5](module-objectif-specification.md)), comparés à la date et à l'heure du jour :

| État | Condition | Texte |
| --- | --- | --- |
| Inscrit | `inscrit` | Inscrit · n° 412 |
| Inscription ouverte | Date passée ; ou date du jour et heure atteinte (ou sans heure) ; ou mois seul passé | Inscription ouverte |
| Ouvre bientôt | Date future ; ou date du jour et heure à venir | Ouvre le 10 janv. 2027 à 12 h (sans heure : « Ouvre le 10 janv. 2027 ») |
| Mois seul | Mois en cours ou à venir | Ouverture : janvier 2027 |
| Ouverture à venir | Pas de date | Ouverture à venir |

## 6. Menu

Le module est dans le catalogue sous le nom « Courses à surveiller » (onglet « Courses » ; clé rangée inchangée), **affiché par défaut pour tous, juste après Calendrier** ; chacun peut le décocher dans les Préférences. Les profils qui avaient déjà rangé leurs modules le reçoivent par l'évolution 018. Cinq onglets tiennent dans l'écran d'un téléphone (375 px) grâce à des onglets resserrés sur téléphone (marges 0,3 rem, texte 0,72 rem).

## 7. Hors périmètre

- Index UTMB et récupération automatique de pages de courses (Catalogue des courses, todo globale).
- Rappel automatique à l'ouverture des inscriptions (le Calendrier montre déjà le rendez-vous clé).

## 8. Jeu d'essai et résultats attendus

Données fictives du banc d'essai (groupe `courses`), 20 octobre 2026, 10 h. Courses d'Objectif plus deux repérées : « Marathon de la Baie » (11 avril 2027, site officiel, ouverture le 3 nov. 2026 à 12:00) et « Ultra des Lacs » (sans date, ouverture : janvier 2027, mois seul).

| Essai | Résultat attendu |
| --- | --- |
| Ouverture de la page | 17 courses : dix cartes à venir, puis « Courses passées · 7 », fermé ; aucun filtre : pas de badge, de compte ni de lien « Réinitialiser » ; panneau replié |
| Boutons | Le rond Filtres fait 32 px, comme ceux du Palmarès (picto de 15 px) ; Saison, Toutes (choisie, en contour) et « + Course », à la même place en Saison, en cartes et en tableau (375 et 1200 px). 1200 px : une ligne, Filtres et la bascule groupés après les pastilles, la bascule à la même place en cartes et en tableau. 390 px : ligne 2, Filtres à gauche, la bascule au bord droit |
| Repérée passée | Datée d'hier : dans « Courses passées », « Repérée » à la place du temps, absente d'« Ouvertes » ; une repérée du mois en cours, mois seul, reste en tête des cartes |
| Fiche « + Course » | Lien « Chercher sur Finishers ↗ », dans un nouvel onglet |
| Panneau | Statuts Confirmée, Option, Repérée 3, Courue 7 ; Ouvertes 1 ; la flèche le replie en déroulé (hauteur et fondu animés, panneau caché à la fin) |
| Repérée | Marathon de la Baie, Trail des Sommets, Ultra des Lacs, sans pli ; « Filtres · 1 actif », « 3 sur 17 courses » |
| Carte du Marathon | « Repérée · Préparatoire », pas de compteur ; « La Baie · Marathon » ; « 42,195 km » ; « Ouvre le 3 nov. 2026 à 12 h » ; pas de lien « Site officiel » ; Ultra des Lacs : date « À définir », « Ouverture : janvier 2027 » |
| Ouvertes | Seulement Ultra du Plateau (ouverture le 1er sept. 2026) ; le jour même, une ouverture à 08 h est comptée à 10 h, une ouverture à 14 h pas encore |
| Confirmée + Option | Trail du Lac, Corrida de Noël, Trail des Gorges, Trail des Cimes, Ultra du Plateau, Trail de la Forêt, Trail des Crêtes (7 courses) |
| Courue | « Courses passées » ouvert tout seul : 7 lignes, la plus récente d'abord, « 2026 · 3 courses », « 2025 · 4 courses » ; le jour, le nom et la distance, le temps et l'allure ; les mêmes 🥇 que le Palmarès ; années du panneau 2028, 2027, 2026, 2025 |
| Pied du panneau | Courue et 2025 : « Voir 4 courses » ferme le panneau, les filtres restent ; Courue et 2028 : « Aucune course », inactif |
| Aucun filtre | 17 courses, « Courses passées » de nouveau fermé |
| Toucher une carte | La page de la course (repérée, sans date) ; une ligne des courses passées : sa page, Résultat visible ; le crayon ouvre la fiche |
| + Course | Repérée seule filtrée : statut préchoisi Repérée ; sinon Confirmée ; Courue seule : fiche de résultat |
| Fiche | Date et heure d'ouverture relues ; « Mois seulement » : la date devient un mois, l'heure se vide ; enregistré au 1er du mois, sans heure ; sans date d'ouverture, ni mois seul ni heure |
| Ouverture le jour même | Avant l'heure : « Ouvre le 20 oct. 2026 à 14 h » ; après : « Inscription ouverte » |
| Tableau | Choisi par la bascule : colonnes Date, Événement, Épreuve, Distance · D+, Inscription (Repérée : Marathon de la Baie, Trail des Sommets, Ultra des Lacs, sans titre de groupe) ; l'heure sous la date (« 9 h ») ; « — » pour l'inscription d'une course courue ; sans filtre : « À venir · 10 courses » ouvert, « Courses passées · 7 courses » fermé, chacun se plie et se déplie ; toucher une ligne ouvre la page de la course ; le choix est gardé après rechargement, les filtres repartent à zéro ; tris des colonnes comme au § 3.1 |
| Ordinateur (1200 px) | Trois cartes par rangée, de la même hauteur ; le compteur en haut à droite, la date dessous |
| Téléphone (390 px) | Rien ne dépasse ; une colonne ; statut et compteur sur la même ligne, la date et le nom entier dessous. Tableau : Date, Événement, Inscription, Lieu ; « 15 nov. » et « 2026 » dessous, « 24 km · 650 m D+ » sous le nom, l'inscription entière ; en glissant, le nom reste au bord gauche |
| Menu | Onglet « Courses » après Calendrier ; les cinq onglets tiennent à 375 et 390 px |
| `?vue=courue` | Préfiltre Courue (7 courses, « Filtres · 1 actif ») |
| Site partagé | Lecture seule, pas de bouton d'ajout ; toucher une carte ouvre la page de la course, pas la fiche |
| Aucune course, vues Saison, Toutes et Tableau | La phrase et « + Course » dans un cadre, rien d'autre ; bord à bord à 390 px |
| Courses passées seulement, vue Saison | « Courses courues · 7 », fermé, puis « Aucune course à venir. Ajoute la prochaine… », « + Course » une seule fois, dans la barre |
