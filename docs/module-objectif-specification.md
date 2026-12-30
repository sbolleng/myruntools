# Objectif · spécification fonctionnelle

Version 1.55 · 30 décembre 2026 · [Retour au sommaire](README.md) · Page d'une course : onglets à parts égales sur toute la largeur, avec ce qu'on y trouve (n° 111 et 123) ; toute la saisie se fait sous ces onglets, « Tout modifier » compris (§ 3.4 et 3.8).

## 1. Rôle

La page Objectif montre tout le chemin jusqu'à la course objectif : les courses étapes, leur statut, ce qu'il faut savoir sur chacune, et des outils dynamiques qui s'activent d'eux-mêmes à l'approche et le jour de la course. C'est le premier module livré et la preuve de concept du projet : premier module branché sur la base de données Supabase. Il porte aussi le socle commun décrit dans la [spécification générale](specification-generale.md).

## 2. Ce qui existe aujourd'hui

Les deux profils pilotes ont chacun leur version de la page, écrite à la main. Le nouveau module les remplace par une seule page alimentée par une liste de courses par utilisateur.

| Élément | Profil trail | Profil route | Dans le module |
| --- | --- | --- | --- |
| Objectif final | Oui | Oui | Une course marquée « objectif » |
| Étapes | Confirmées, objectifs, à choisir, horizon | Confirmées, objectifs, à choisir (avec options) | Les mêmes statuts pour tous |
| Cellules d'une étape | Objectif, Inscription, Rôle, Stratégie, Logistique | Objectif, Inscription, Rôle, Enchaînement, Logistique | Champs communs, chacun affiché s'il est rempli |
| Comptes à rebours | Oui | Oui | Sur chaque course datée |
| Graphique de difficulté | Oui | Non | Calculé depuis la liste des courses |
| Badges UTMB | Oui | Non | Pour les courses qui en ont |
| Suivi en course | Non | Oui (un semi-marathon) | Pour toute course qui a une stratégie de passage |
| Météo du jour J | Non | Oui (un semi-marathon) | Pour toute course qui a un lieu |
| Courses à surveiller | Tableau de repli | Tableau de veille | Sort de la page : module séparé |

Aujourd'hui, côté trail, les courses du graphique de difficulté sont saisies une deuxième fois dans le code. Avec une seule liste de courses, ce double emploi disparaît.

## 3. Contenu de la page

Le module a deux pages :

- **Ma saison** (`objectif.html`) : la vue d'ensemble. En tête, une ligne qui ne change jamais : les pastilles Saison et Toutes à gauche, « + Course » à droite. **Deux vues** : **Saison**, d'office à chaque visite : le **graphique de difficulté** (§ 5.2), affiché pour tous, repliable, puis les **courses courues**, à déplier (§ 3.1), puis la **saison** : une étape par course, dans l'ordre chronologique, la course objectif en dernier ; **Toutes** : toutes les courses, en cartes par mois ou en tableau, avec sur une deuxième ligne Filtres, Colonnes et la bascule Cartes / Tableau (l'ancienne page Les courses, [spécification](module-courses-a-surveiller-specification.md)). Toutes reprend Cartes ou Tableau comme la dernière fois sur l'appareil. L'adresse `objectif.html?vue=toutes` (ou `surveiller`, `venir`, `courue`, `ouvertes`, `tableau`) ouvre Toutes, préfiltrée ; l'ancienne adresse `courses-a-surveiller.html` y renvoie. Ni texte d'introduction, ni titre au-dessus, ni légende dessous.
- **Page d'une course** : tout ce qu'il faut savoir sur une course (§ 3.4). C'est une **modale** : elle s'ouvre au-dessus de la page d'origine (saison, Calendrier ou En un coup d'œil) quand on touche une course, sans changer de page. Elle garde son adresse (`course.html?id=…`) : on peut la mettre en favori pour le jour J ; ouverte ainsi, elle s'affiche au-dessus de la saison. Le bouton retour du téléphone la ferme.

**Construction en lots.** Premier lot : la saison et la page d'une course (cellules, comptes à rebours). Ensuite, chacun dans son lot : graphique de difficulté, badges UTMB, météo du jour J, suivi en course. Chacun est un module qu'on décide d'ajouter ou non, le moment venu.

### 3.1 Une étape de la saison (coup d'œil)

Une carte par étape, le long d'un trait vertical (pastille et trait selon le § 3.3). Maquette : `docs/maquettes/objectif.html?v=b`.

Plan de page d'une carte (ordinateur) :

```
(2)●  ┌──────────────────────────────────────────────────────────────────┐
 │    │ (4) Préparatoire                  (5) [25 j][23 h][59 min][56 s] │
 │    │ (6) Trail du Lac · Le Tour du Lac               (3) 15 nov. 2026 │
(1)   │ (8) Mont-Clair · Trail court                                     │
 │    │ Distance       24 km · 650 m D+                                  │
 │    │ (9) Objectif   (10) 02:45:00                                     │
 │    │ (11) Inscription   (12)● (13) Inscrit · n° 412                       │
 │    └──────────────────────────────────────────────────────────────────┘
```

(1) trait du chemin, (2) pastille du chemin. Quand la course a un tracé GPX, (14) le tracé s'ajoute en filigrane dans le fond de la carte, en bas à droite, derrière le texte (téléphone et ordinateur) :

```
 │    │ (8) Mont-Clair · Trail court                    ╭─╮              │
 │    │ Distance       24 km · 650 m D+               ╭╯ │  (14)        │
 │    │ (9) Objectif   (10) 02:45:00               ╭──╯  ╰─╮ filigrane  │
 │    │ (11) Inscription   (12)● (13) Inscrit · n° 412       ╰──           │
```
 Le n° 7 (lien officiel) a été retiré : le site officiel n'est que sur la page de la course.

| N° | Élément | Exemple | Place sur ordinateur | Style |
| --- | --- | --- | --- | --- |
| 4 | Rôle | PRÉPARATOIRE | Ligne 1, à gauche | Libellé ; Texte discret, Accent pour un Objectif |
| 5 | Compteur | `137 j` (le dernier jour : `05 h` `12 min`) | Ligne 1, à droite | Libellé, dans une case fine : les jours seuls sur une carte (depuis le 6 nov. 2026, pour une saison calme) ; chiffres en Accent, unités en Texte discret ; les quatre cases (j, h, min, s) sur la page de la course (n° 13) |
| 6 | Course · Parcours | Trail du Lac · Le Tour du Lac | Ligne 2, à gauche | Nom ; Texte (le jaune est réservé au titre de l'écran) |
| 3 | Date | 15 NOV. 2026 | Ligne 2, à droite | Libellé ; Texte discret. Le mois seul si la date est approximative (« JUILLET 2027 ») |
| 8 | Lieu · format | Mont-Clair · Trail court | Ligne 3 | Texte ; Texte discret |
| — | Distance | DISTANCE `24 km · 650 m D+` | Ligne 4 | Libellé à gauche, valeur en Texte |
| 9, 10 | Objectif | OBJECTIF `02:45:00` | Ligne 5 | Libellé à gauche, valeur en Accent ; ligne absente si l'objectif est vide |
| 11 à 13 | Inscription | INSCRIPTION ● Inscrit · n° 412 | Ligne 6 | Libellé à gauche, puis le point et l'état (§ 3.5) |
| 14 | Tracé en filigrane | Le tracé du GPX | Fond de la carte, en bas à droite : sous la date (3) jusqu'au bas de la carte, 62 % de sa largeur au plus (22 rem sur ordinateur), derrière le texte | Téléphone et ordinateur ; absent sans tracé ; carte d'étape, et bloc de chaque option dans un groupe (§ 3.6) ; pas dans En un coup d'œil ; le trait seul, sans fond ni départ ni arrivée, en couleur Texte à 9 % d'opacité, en Accent à 16 % sur la carte de l'Objectif ; même épaisseur quelle que soit la taille ; la carte reste lisible, rien ne bouge ; apparaît une fois la liste affichée (un tracé se télécharge par étape) ; ne reçoit pas le toucher : il ouvre la page de la course |

- **Trois styles de texte seulement**, un seul interligne (1,5), le même écart entre toutes les lignes : *Nom* (Space Grotesk 1 rem, 600), *Texte* (Space Grotesk 0,8 rem), *Libellé* (Space Grotesk 0,75 rem, Texte discret).
- **Distance** : la distance, puis le D+ s'il est connu ; ligne absente si les deux sont vides.
- **Objectif** : trois formes seulement, `hh:mm:ss` (« 02:45:00 »), « Finisher », ou « Sub » suivi d'une durée (« Sub 03:00:00 », « Sub 01:30:00 », « Sub 00:45:00 »). Les durées sont écrites `hh:mm:ss` sur tout le site, une seule forme de saisie (§ « Durées », design § 1).
- **Date approximative** (mois seul) : pour une course Confirmée, compteur jusqu'au 1er du mois, à minuit, puis « Ce mois-ci » jusqu'à la fin du mois ; pour une option, pas de compteur.
- **Sans compteur** (option dont seul le mois est connu) : la date remonte en ligne 1, à droite, son haut aligné sur celui du rôle.
- **Course · Parcours** trop longs pour une ligne : le parcours passe à la ligne suivante, sans le point.
- **Téléphone**, de haut en bas : statut et rôle à gauche (« Confirmée · Préparatoire », comme sur ordinateur), leur haut aligné sur celui du compteur à droite (un rôle trop long passe sur deux lignes, à côté du compteur et de la date) ; date juste sous le compteur, à droite ; un interligne ; nom ; puis les autres lignes sur toute la largeur. Pour une option, sans rôle ni compteur : date, un interligne, nom.
- Toucher la carte (hors lien d'inscription) ouvre la page de la course. Pas de lien vers le site officiel sur la carte : deux cibles voisines prêteraient à confusion ; il est sur la page de la course.
- Une option isolée ne porte pas le mot « Option » : son cadre et son trait en pointillé suffisent.

#### Le chemin déjà parcouru

En tête du chemin, au-dessus de la première étape, les courses courues tiennent sur une ligne à déplier : elles sont là où elles se placent dans le temps, sans repousser la prochaine course.

```
Fermé, à l'arrivée                        Ouvert
(103) ›  Courses courues · 7              (103) ⌄  Courses courues · 7
      │                                         │  (106) Voir les 7 courses
      ●  ┌───────────────────────┐        (104) •  (105) 8 mars  Trail A    03:00:23
      │  │ prochaine course      │              │        2026    24 km      7:18 /km
                                                •  4 oct.  Semi B     01:56:05
                                                │  2026    21,1 km    5:30 /km
                                                ●  ┌───────────────────────┐
                                                │  │ prochaine course      │
```

| N° | Élément | Exemple | Place | Style et comportement |
| --- | --- | --- | --- | --- |
| 103 | Titre à déplier | › Courses courues · 7 | En tête du chemin | Titre repliable commun et déroulé commun ; le chevron tient la place de la pastille, sur le trait ; le nombre en Texte discret. Fermé à chaque visite ; reste ouvert tant qu'on ne quitte pas la page (passage par Toutes, enregistrement) |
| 104 | Petit point | • | Sur le trait, face à chaque ligne | Texte discret, 0,5 rem : plus petit que la pastille d'une étape |
| 105 | Course courue | 4 oct. 2026 · Semi de San Sebastián, 21,1 km · 01:56:05, 5:30 /km | Une ligne | La ligne des « Courses passées » de Toutes ([Courses à surveiller](module-courses-a-surveiller-specification.md), n° 41), l'année sous le jour ; sans carte ni cadre, un filet entre deux lignes ; toute la ligne ouvre la page de la course, avec son résultat |
| 106 | Voir toutes | Voir les 7 courses | Sous le titre, avant les lignes | Lien d'action ; ouvre Toutes, filtrée sur Courue ; absent s'il y a trois courses courues au plus |

- **Les trois dernières** seulement, de la plus ancienne à la plus récente : la dernière courue touche la prochaine, le chemin se lit d'une traite.
- **Courues seulement** : une repérée dont la date est passée n'a pas été courue ; elle reste dans les « Courses passées » de Toutes, d'où deux noms différents. Le nombre (103) est celui du filtre Courue.
- **Rien à venir** : les courses courues restent, au-dessus de la phrase « Aucune course à venir… » ; le trait s'arrête au dernier point. **Rien de couru** : ni titre, ni trait au-dessus de la première étape.

### 3.2 Lien avec l'en-tête

- **D'ici là** : nombre d'étapes de la saison avant la course du cap. Les options d'un même groupe comptent pour une seule étape.
- **Prochaine course** : la première course Confirmée à venir de la saison, hors course du cap.

### 3.3 Statut, rôle et état d'une étape

La page montre les courses au statut Option ou Confirmée, à l'état À venir ([modèle de données](modele-donnees.md), § 4.1), datées du jour ou plus tard : les mêmes que celles de l'en-tête. S'y ajoutent les courses Confirmées dont la date est passée sans qu'elles soient marquées courues : elles restent en tête de la saison, compteur « Course courue », jusqu'à ce qu'on saisisse leur résultat (« Marquer comme courue ») ; elles ne comptent pas pour l'en-tête. Sur la page d'une telle course (date passée, pas celle du jour), un bandeau « À faire · Saisis ton résultat : la course a eu lieu le … » (n° 40, texte Alerte, filet à gauche) précède le bouton « Marquer comme courue » (n° 8) et remplace la ligne « Départ dans · Course courue » de la fiche (supprimée sur ce cas, décidé le 27 nov. 2026). Sur l'accueil, elle n'est ni « Prochaine course » ni une étape de « D'ici là » : elle attend dans « Aujourd'hui » (specification-generale, § 5 bis), jusqu'à l'enregistrement du résultat (décidé le 27 nov. 2026). Une course sans date, une Option passée ou une course À surveiller n'y figure pas.

| Cas | Signification | Rendu |
| --- | --- | --- |
| Confirmée | Course retenue (rôle Préparatoire ou Plaisir) | Trait plein, pastille pleine en Texte discret |
| Rôle Objectif (affiché « Objectif ») | Une course visée ; il peut y en avoir plusieurs, chacune ouvre une préparation ([Préparation](module-preparation-specification.md), § 2) ; l'ancien rôle « Objectif intermédiaire » s'affiche et s'enregistre en Objectif (évolution 023) | Pastille en Accent, cerclée ; cadre en Accent |
| Groupe d'options | Plusieurs courses au statut Option pour un même créneau | Trait et cadre en pointillé ; une seule étape (§ 3.6) |
| Option isolée | Course envisagée, pas encore retenue | Trait et cadre en pointillé, pastille vide |

### 3.4 Page d'une course

Une modale, comme le formulaire d'une course : au-dessus de la page d'origine, qui reste en place (position et vue conservées) et s'assombrit. Une seule colonne de lecture, du même gabarit que les pages du site sur ordinateur (contenu de 896 px, marges de 2 rem). Elle passe sous les fenêtres de saisie (formulaire d'une course, séance, plan), qui s'ouvrent par-dessus.

**Ouvrir** : toucher une course, où qu'elle soit (étape, option, jour ou case du Calendrier, rendez-vous clé, étape de « D'ici là », dernière course de l'accueil, ligne du Palmarès). Une course courue s'ouvre avec son résultat (§ 3.8), d'où qu'elle vienne, son adresse comprise. Un clic avec Ctrl, Cmd ou Maj, ou le bouton du milieu, ouvre l'adresse dans un nouvel onglet.

**Fermer** : la croix (barre du haut, sans lien de retour), Échap, un toucher à côté de la modale, ou le retour du navigateur ou du téléphone. Fermer ramène exactement là où on était. Quand la course a été ouverte par son adresse, la saison reste dessous. Une course supprimée, marquée courue ou sortie de la saison ferme la modale. « Course introuvable » (adresse d'une course effacée ou d'un autre) : la croix seule, qui ferme.

**Changer de course** : « course précédente » et « course suivante » changent la course dans la modale, sans la fermer ni ajouter d'entrée à l'historique ; l'adresse suit la course ouverte.

**Téléphone** : la modale prend tout l'écran, en montant du bas (animation courte, supprimée si l'appareil demande moins de mouvements) ; la croix la ferme. (Le bord transparent essayé d'abord a été abandonné : de la place perdue et des fermetures par erreur.)

Plan de page (piste C, retenue le 24 déc. 2026 parmi trois maquettes ; numéros stables ; (113) et (1) sont dans la barre du haut, fixe). En haut, la **tête** : le nom, la date, le lieu, le compte à rebours. Dessous, **trois onglets (111)**, à parts égales sur toute la largeur : Course, Parcours, Logistique, un volet chacun, avec sous le nom ce qu'on y trouve (123) ; un seul volet à la fois, son contenu visible d'emblée, rien à déplier. Le volet Course est une **grille de cases (112)** : un libellé, une valeur, un détail. **Aucun cadre** ; un seul filet, sous les onglets ; les cartes (logement, transport) gardent le leur. **L'Accent** est réservé à ce qui compte : le nom, le compte à rebours, l'objectif, le point « Inscrit », l'onglet ouvert.

La page se lit **sans crayon** : « Modifier la course » (113), dans la barre du haut, le même dans les trois volets, **liste tout ce qui se modifie** (121), une ligne chacun. **On ne quitte jamais la page de la course** : la saisie prend la place de la lecture, sous les mêmes onglets (§ 3.8). Dans une course modifiable, une case ou une zone vide reste affichée, avec un bouton pour la remplir (122) ; en lecture seule, elle disparaît.

```
                              (113) [Modifier la course ▾]  (1) ✕
(3)  Grand Trail des Crêtes · Le Tour du Grand Plateau
(34) dim. 28 févr. 2027 · 8 h 30
(33) Mont-Clair
(13) 130 j  22 h  29 min  57 s
(31) Résultats en direct ↗ (jour J)
(7)  Groupe · autres options : …
(8)  [Retenir cette course]  [Marquer comme courue]

(111) ┌───────────────────┐
     │      Course       │     Parcours            Logistique
(123) │Objectif, inscript.│  Carte et profil       Total 58 €
     ═════════════════════────────────────────────────────────────
      (fond plus clair)

(11) Objectif                           (vide : (122) [+ Objectif])
     06:45:00
     Sous 7 h dans tous les cas.

(9)  Distance       (9) Dénivelé    (2) Ma saison    (12) Inscription
     20 km              540 m D+        Étape 4 sur 6     ● Inscrit · n° 1287
(6)  Trail long         540 m D−        Objectif,         Dossard 58 €
                                        confirmée    (29) Site d'inscription ↗

(75) Météo
     Prévue ☁ 4° · 40 %  (nuage)
     Au sommet −3° · 45 km/h
     › Heure par heure

(18) À propos                       (vide : (122) [+ Description])
     Boucle par les crêtes…
(30) Site officiel ↗

(20) ‹ Course précédente                  Course suivante › (21)

Volet Parcours (25) : carte 26, plein écran 47, profil 32, GPX 27,
     points clés 83, ravitaillements 80, stratégie 16
Volet Logistique (17) : total, logement, transport, matériel, notes

« Modifier la course » ouvert (121)
     Épreuve et date
     Objectif
     Inscription
     Parcours et tracé
     Logistique
     À propos
     ─────────────────
(5)  Tout modifier

Volet Parcours, sans tracé ni stratégie
(28) [Importer un tracé]
     ─────────────────────────────────────────
     Ravitaillements
(82) [+ Ravitaillement]
     ─────────────────────────────────────────
(16) Stratégie de course
(53) [Proposer une stratégie avec l'IA]   (92) [Écrire moi-même]
```

Téléphone : la même page, les mêmes trois parts, le nom des onglets seul ; les cases sur deux colonnes (Distance et Dénivelé, puis Ma saison et Inscription) ; Objectif, Parcours, Météo et À propos prennent toute la largeur.

| N° | Élément | Contenu | Règle et style |
| --- | --- | --- | --- |
| 1 | Fermer | Croix ronde, tout à droite de la barre du haut (fixe) | Bouton rond ; ferme la modale |
| 2 | Ma saison | « Étape 3 sur 6 », dessous « Objectif, confirmée » | Case (112) du volet Course : la place dans la saison, puis le rôle (§ 3.1) et le statut ; hors de la saison : « Repérée » |
| 3 | Titre | Course · parcours | Seul titre de l'écran : Space Grotesk 700, Accent ; plus de flèche ↗ (4 remplacé par 30) |
| 5 | Tout modifier | « Tout modifier » | « Modifier la course » (121), entre deux filets : tous les champs, sous les trois onglets (§ 3.8) ; absent en lecture seule |
| 6 | Format | « Trail long » | Sous la distance, dans sa case (9) ; absent s'il la répète (« 10 km ») ; sans distance, une case « Format » à lui |
| 7 | Groupe d'options | Nom du groupe et liens vers les autres options | Option d'un groupe seulement |
| 30 | Site officiel | « Site officiel ↗ » | Lien écrit en toutes lettres, nouvel onglet, sous la description (18) ; seulement s'il est connu |
| 29 | Site d'inscription | « S'inscrire ↗ », « Site d'inscription ↗ » une fois inscrit | Dans la case Inscription (12), sous l'état ; seulement si le site est connu ; « S'inscrire » en Alerte quand l'inscription est ouverte |
| 8 | Actions | « Retenir cette course », « Marquer comme courue » | Boutons à contour (§ 3.7) |
| 33 | Lieu | « Mont-Clair » | Sous la date (34), en Texte discret, souligné ; lien vers OpenStreetMap, nouvel onglet, sur les coordonnées si elles sont connues, sinon sur une recherche du nom ; il passe à la ligne comme un texte ; absent si le lieu est vide |
| 34 | Date | « dim. 7 mars 2027 · 7 h 30 » | Juste sous le titre, en Texte ; heure vide (ou date au mois seul) : la date seule, sans tiret. Course à venir à la date exacte : **la toucher ajoute la course à l'agenda** ; un rendez-vous (`.ics`) à l'heure du départ et au lieu, sur la journée sans heure ; soulignée comme le lieu, un petit calendrier à droite, « Ajouter à l'agenda » en infobulle ; aussi en lecture seule. Au mois seul, ou course courue : du texte |
| 13 | Compte à rebours | « 137 j 22 h 30 min 00 s » (§ 5.1) | Dans la tête, sans libellé ni cadre, visible quel que soit l'onglet : chiffres en Accent, à la taille du titre, unités en Texte discret, sans les zéros du début ; départ passé : « Départ donné à 9 h » ; pas pour une option au mois seul |
| 31 | Résultats en direct | « Résultats en direct ↗ » | Lien sous le compte à rebours, le jour de la course seulement, si l'adresse est connue ; ensuite, rien : le résultat est dans le Palmarès et sur la page de la course courue (§ 3.8) |
| 9 | Distance, Dénivelé | « 45 km » ; « 2 100 m D+ », dessous « 2 100 m D− » | Deux cases (112), sur la même ligne au téléphone ; chacune seulement si elle est connue (sans trou) ; milliers séparés d'une espace fine. Elles se modifient par « Épreuve et date » (121) |
| 11 | Objectif | « 06:30:00 », dessous « Sous 6 h 45 dans tous les cas. » | Première case du volet Course, sur toute la largeur, une zone à elle : l'objectif à la taille du titre, en Accent, puis ses précisions, en Texte discret ; vide, « + Objectif » (122) |
| 75 | Météo | Ligne principale, « Au sommet », la tendance, « Heure par heure » | Case de deux colonnes (toute la largeur au téléphone), avant À propos ; voir § 5.4 |
| 12 | Inscription | Point et état (§ 3.5) ; dessous, une ligne chacun : « Dossard 58 € », le site (29), la licence ou le PPS (76), chacun s'il est connu | Case et zone. Le seul endroit de la page où l'inscription est écrite ; l'état sans lien (l'inscription passe par 29). Le détail en Texte discret |
| 76 | Licence ou PPS | « PPS P1234567 », « Licence 1234567 » | Dans l'Inscription (12), après le prix et le site, même style ; tiré de Mon profil ([Mon profil](module-profil-specification.md), § 3), en lecture seule. « PPS » pour un passe PPS ou rien de saisi, « Licence » pour un licencié FFA ; type choisi sans numéro : valeur « — » ; rien de choisi : « PPS à renseigner › » (Texte discret, souligné), lien vers `profil.html#licence` ; « Aucun » choisi : pas de ligne. **Course à venir et pas inscrite seulement** (toutes, sans tri par pays ni par type) : la ligne sert au moment de s'inscrire ; une fois inscrit, le numéro reste dans Mon profil. Absent d'une course courue et du site partagé en lecture seule. Avec une date de validité : « · jusqu'au 30 sept. 2027 », ou « · expire le 25 juin 2027, avant la course » en Alerte quand elle finit avant le jour de la course |
| 18 | À propos | La description : quelques infos sur la course ; dessous, le site officiel (30) | Case de deux colonnes (toute la largeur au téléphone) et zone ; le texte affiché en entier ; sans texte ni site, « + Description » (122) ; absente en lecture seule |
| 25 | Parcours | Carte (26), profil (32), téléchargement (27), points clés (83), ravitaillements (80), puis la stratégie (16) | Un volet (111), avec tout son contenu ; il reste ouvert après l'import d'un tracé, un ravitaillement ou une stratégie rangés ; sans GPX : « Importer un tracé » (28) au-dessus des ravitaillements, sauf en lecture seule ; sans GPX, ni ravitaillement, ni stratégie en lecture seule : pas d'onglet |
| 26 | Carte du tracé | Tracé du GPX sur fond topographique, départ et arrivée marqués | Leaflet (chargé à la première carte), fond OpenTopoMap, crédits en bas à droite ; tracé en Accent ; dessinée à la première ouverture du volet ; zoom par les boutons ou aux doigts (pas à la molette, qui fait défiler la page, sauf en plein écran) ; un repère (50) suit la position survolée sur le profil |
| 32 | Profil altimétrique | Altitude selon la distance, tirée du GPX | Courbe et aire en Accent ; altitudes mini et maxi à gauche, « 0 km » et la longueur du tracé dessous, en Space Mono discret ; un tracé coupé en segments ne compte pas le saut entre deux segments ; absent si le GPX n'a pas d'altitudes |
| 47 | Plein écran | Bouton rond ⛶ (✕ en plein écran) | Sur la carte, sous les boutons + et −. Plein écran du navigateur, sinon plein écran « posé » (iPhone) ; la carte prend la place, le profil reste dessous, et les points clés (83) suivent : à droite de la carte (ordinateur, téléphone tenu en largeur) ou sous le profil (téléphone) ; la molette zoome en plein écran ; Échap ou ✕ en sort (Échap ne ferme pas la page de la course) |
| 48 | Lignes d'altitude | Traits pointillés, étiquettes « 550 », « 600 » | Dans le profil, à l'horizontale, à un pas rond (10, 20, 50, 100, 200, 500 m…) qui donne cinq lignes au plus ; fines, couleur des filets ; étiquette à gauche (Space Mono discret) sauf si elle recouvre l'altitude mini ou maxi ; légende « 1 trait = 50 m » au centre de la ligne des distances |
| 49 | Lecture de la pente | « km 12,4 · 842 m · +8 % » | Au survol du profil (souris) ou au glissement du doigt : trait vertical et bulle qui suit le curseur ; pente en Accent en montée, en Texte discret en descente ; altitude lissée (moyenne sur 50 m), pente sur 100 m centrés (moins aux extrémités) ; au doigt, la lecture reste jusqu'au prochain toucher ailleurs |
| 50 | Repère sur la carte | Pastille | Sur le tracé, à la position lue en 49, en Accent à contour sombre comme départ et arrivée ; disparaît avec la lecture |
| 51 | Chiffres du tracé | Distance, D+ et D− | Dès qu'un tracé est importé, la distance (un chiffre après la virgule), le D+ et le D− de la course sont remis à jour d'après lui, et écrasent les valeurs saisies. Dans la fiche d'édition, les trois champs se remplissent aussitôt et restent corrigeables avant « Enregistrer » (une correction à la main est gardée) ; importé depuis la page (25), c'est rangé tout de suite. Une variation d'altitude ne compte qu'au-delà de 3 m depuis le dernier sommet ou creux (le GPS bouge de quelques mètres sans que le sol change). Sans altitudes dans le GPX, seule la distance est mise à jour. Retirer le tracé ne change rien aux chiffres |
| 27 | GPX | « ↓ GPX » | Bouton à contour, à droite, juste sous la ligne des distances du profil ; télécharge le fichier rangé, au nom de la course ; aussi en lecture seule |
| 28 | Import du GPX | « Importer un tracé », « Supprimer le tracé » | Formulaire, bloc Parcours, ligne « Tracé GPX » : deux boutons communs, sans ligne d'état ; « Importer un tracé » toujours présent, il remplace le tracé existant ; « Supprimer le tracé » (`mrt-btn is-danger`) quand il y en a un ; rangé (ou effacé) à « Enregistrer », avec la course ; dans 25 quand il n'y a pas de tracé : rangé aussitôt. **Après un import, la page s'ouvre sur le volet Parcours, avec la carte**, d'où qu'on l'ait lancé (volet Parcours, fiche, course ajoutée) ; fichier `.gpx` avec des points, 5 Mo au plus, sinon « Fichier .gpx attendu. », « Fichier trop lourd : 5 Mo au plus. » ou « Tracé illisible… » ; fichier à plusieurs tracés (toutes les distances d'une épreuve) : « Ce fichier contient N tracés : lequel garder ? », un bouton par tracé (nom · longueur), le plus proche de la distance de la course en premier, et « Annuler » ; seul le tracé choisi est rangé ; un fichier déjà rangé avec plusieurs tracés montre le plus proche de la distance ; pour corriger, « Importer un tracé » ; absent en lecture seule et pour une course courue |
| 56 | Ravitaillements sur le profil | Trait pointillé vertical à chaque km de F57, le km en haut (« 12 ») | Dans le profil (32), Texte discret, `--t-micro` ; un km au-delà du tracé n'est pas dessiné |
| 84 | Pente | Sous la courbe, trois forces du même Accent : moins de 8 %, 8 à 15 %, plus de 15 %, en montée comme en descente | Dans le profil (32) ; pente lue sur un centième du parcours (200 à 500 m) ; les zones plus courtes sont réunies, à leur moyenne ; légende « Pente · moins de 8 % · 8 à 15 % · plus de 15 % » en `--t-micro`, à gauche du GPX (27) ; ni couleur ni légende sur un parcours sans pente de 8 % |
| 78 | Ravitaillements sur la carte | Un point par km de F57, contour Accent, cœur sombre (l'inverse du départ et de l'arrivée) | Au survol ou au toucher : « Ravitaillement 1 · km 12 », ou le lieu (85) « La Ferme · km 12 » |
| 83 | Points clés | Rubrique « Points clés », jusqu'à quatre lignes : nom, « km 2,1 à 6,4 », valeur à droite. **Montée majeure** (le plus de D+ d'un trait, 100 m au moins), **Passage le plus raide** (les 500 m qui montent le plus, à partir de 10 %), **Plus longue portion sans ravitaillement** (en km-effort, départ et arrivée compris ; sa durée estimée), **Dernière montée** (100 m au moins ; la même que la majeure : une seule ligne, « Montée majeure, la dernière ») | Sous le GPX (27) ; calculés sur l'appareil d'après le tracé ; absents sans tracé, ou sans montée de 100 m ni passage de 10 % |
| 80 | Tableau des ravitaillements | Une ligne par ravitaillement, puis l'arrivée ; colonnes Lieu (« N° 1 », ou 85), Km (et la distance depuis le précédent), D+ / D− (depuis le précédent, avec un tracé), Passage (81). Chaque cellule : la valeur, son détail dessous en Texte discret | Sous 83, avant la stratégie (16) ; remplace la ligne « Ravitaillements : km… » (52) ; sans tracé : Lieu, Km et Passage ; course courue : sans Passage |
| 81 | Passage | Heure du jour, temps de course dessous (temps seul sans heure de départ ; « lun. 0 h 30 » le lendemain). Celui de la stratégie quand elle le donne ; sinon estimé, précédé de « ≈ » : l'objectif (temps visé, ou « Sub ») réparti selon le km-effort (distance + D+ ÷ 100), arrondi à la minute | Course à venir ; une note sous le tableau dit d'où viennent les heures ; colonne absente sans stratégie ni temps visé (« Finisher ») ; réparti selon la distance sur route quand le tracé manque ou ne correspond pas (plus de 5 % d'écart avec la distance saisie) ; en trail, pas d'estimation dans ce cas |
| 79 | Tronçon mis en valeur | Survoler (souris) une ligne de 80 ou de 83 : le tronçon s'épaissit sur la carte, le reste pâlit, le reste du profil est voilé ; quitter la ligne montre tout. Cliquer, toucher ou Entrée le garde, un second geste le rend | Ligne gardée : fond et trait à gauche en Accent ; si le profil n'est pas à l'écran (téléphone), la page remonte à la carte ; pas de mode d'emploi écrit |
| 82 | Ajouter un ravitaillement | Le titre « Ravitaillements », puis « + Ravitaillement » | À la place de 80 ; le même bouton, au même endroit que dans la saisie (88) ; le nom complet, « Ajouter un ravitaillement », en infobulle ; course à venir, avec ou sans tracé, hors site partagé ; ouvre la saisie sur place, une ligne vide prête |
| 85 | Lieu et services | « La Ferme », « Eau · Solide » (F58) | Colonne Lieu de 80, services dessous ; sur téléphone, lieu et services sur leur ligne, les chiffres dessous |
| 86 | Carte dans la fiche | La carte (26, 78) et le profil (32, 56, 84) du tracé, sans « GPX » | Formulaire, bloc Parcours, sous les boutons de 28, dès qu'un tracé existe ou vient d'être choisi ; les ravitaillements s'y placent au fil de la saisie (88) ; part avec « Supprimer le tracé » |
| 87 | Crayon des ravitaillements | Rond « Modifier les ravitaillements » | À droite du titre de 80, course à venir comme courue, hors site partagé ; la saisie (88 à 91) prend la place du tableau, la carte et le profil suivent la frappe |
| 88 | Ligne d'un ravitaillement | « 13,4 km », « Le Moulin », Eau, Solide | Sur la page (87) et dans la fiche (F57), la même ; toujours modifiable, sans carte à déplier ; un filet entre deux lignes ; les noms (Km, Lieu, Services, Arrêt (min), Barrière) en tête de colonne sur ordinateur, au-dessus de l'arrêt et de la barrière sous 900 px ; sur téléphone, Eau et Solide passent sous le lieu. Les lignes se rangent seules par km, une fois qu'on a quitté celle qu'on écrit |
| 89 | Ajouter un ravitaillement | « + Ravitaillement » | Sous les lignes : une ligne vide en dernier, le curseur sur son km ; absent à 50 lignes |
| 90 | Retirer | Croix, « Retirer ce ravitaillement » | À droite de la ligne, sans question : rien n'est rangé avant « Enregistrer » |
| 91 | Annuler · Enregistrer | « Annuler », « Enregistrer » | Sur la page seulement, sous la saisie (ravitaillements ou stratégie) : rangé aussitôt, sans redessiner la carte ni fermer l'autre saisie ; dans la fiche, tout part avec son « Enregistrer » (F25). Quitter la page avec une saisie modifiée (croix, Échap, retour, crayon, autre course) : « Tes modifications ne sont pas enregistrées. » |
| 92 | Écrire ou modifier la stratégie | Sans stratégie, bouton « Écrire moi-même » ; avec une stratégie, rond « Modifier la stratégie » | Bouton secondaire, à droite de « Proposer une stratégie avec l'IA » (53), le même (dessous si la place manque) : un crayon veut dire « modifier », il n'y a rien à modifier ([design](design.md), § 1). Le rond à droite du titre de 16, après « Refaire avec l'IA » (74). Hors site partagé ; course courue : seulement si elle a une stratégie. Le texte s'écrit à sa place, dans un champ qui suit sa hauteur ; « ## » fait un titre, « - » une puce. Masqué tant qu'une proposition (54) est affichée ; rangée, la stratégie s'affiche et les heures de 81 la suivent |
| 93 | Poser sur le profil | Souris : un clic au km voulu. Doigt : toucher ou glisser pour viser, puis « Ajouter » dans la bulle (49) | Quand la saisie (88) est ouverte, sur la page ou dans la fiche, avec un tracé qui a des altitudes ; sinon le profil se lit seulement. La ligne arrive à sa place, km rempli au dixième (une ligne vide sert d'abord), et s'allume un instant ; le curseur ne bouge pas ; la bulle dit « Ajouté au km 13,4 », ou « Déjà un ravitaillement au km 13,4 ». À côté de 89 : « ou directement sur le profil » |
| 94 | Ravitaillements dans le GPX | Un point d'intérêt par ravitaillement : lieu (ou « Ravitaillement 2 »), altitude, « km 12 · Eau · Solide » | Dans le fichier de 27, pour une montre ou une application qui lit ces points ; ajoutés au téléchargement, le fichier rangé ne change pas ; le tracé n'est pas touché ; un point du même nom déjà là (moins de 100 m) n'est pas doublé ; un km au-delà du tracé n'y est pas |
| 95 | Arrêt | « arrêt 5 min » (saisie : « Arrêt 5 min », F66) | Sous l'heure de passage (81), Texte discret ; sous 900 px, sa ligne. Les heures estimées (« ≈ ») en tiennent compte ; l'objectif et les passages de la stratégie ne changent pas ; des arrêts plus longs que le temps restant : pas d'estimation |
| 96 | Barrière | « 9 h 15 », « dim. 1 h 05 » le lendemain (F66) | Colonne Barrière de 80, Space Mono ; sous 900 px, une ligne sous les chiffres (absente si vide). Course à venir ; colonne absente si aucune n'est saisie |
| 97 | Marge | « 40 min d'avance », « 10 min de retard » | Sous 96, Texte discret ; en retard : Alerte. Comptée à la sortie du ravitaillement, arrêt compris ; absente sans heure de passage |
| 98 | Météo du passage | Ciel (icône), température, pluie en % | Sous le lieu (85), Texte discret. À partir de J-15, avec un tracé et une heure de départ ; à l'heure et à l'altitude du passage, arrivée comprise, en un seul appel (§ 5.4) ; un passage au-delà de la prévision n'en a pas ; pendant l'appel, les trois traits de l'attente à droite du titre du tableau ; service en panne : « Météo indisponible pour l'instant. » dans la note |
| 99 | À prévoir | « 75 g », « 750 ml » dessous (« 1,65 L » à partir d'un litre) | Dernière colonne de 80, Space Mono ; sous 900 px, une ligne. Glucides et eau depuis le ravitaillement précédent (ou le départ) : la durée du tronçon, sans les arrêts, par les repères (100), au plus proche 5 g et 50 ml. Repères saisis sans heure de passage : la note dit ce qui manque |
| 100 | À prévoir par heure | « Glucides (g) 50 », « Eau (ml) 600 » (F67) | Saisie (87, F57), dernière rubrique : deux champs, leur nom au-dessus ; dessous, en Texte discret, le repère du § 3.10 qui convient au format et au temps visé |
| 101 | Barrière de l'arrivée | Rubrique « Arrivée », champ « Barrière » 16:30 (F66) | Juste avant 100 ; dessous, comment donner le jour ; dans le tableau, comme 96 sur la ligne Arrivée |
| 16 | Stratégie de course | Plan de course, allures, liaison avec la course suivante | Dans 25, sous le tableau des ravitaillements (80) ; rubrique « Stratégie de course » ; le texte affiché directement, sans pli ni cadre (§ 3.11) ; vide, course à venir : 53 et 92 sous le titre, à gauche ; absente si vide pour une course courue et en lecture seule |
| 17 | Logistique | Total, logement, transport, matériel, notes ([Logistique](module-logistique-specification.md), § 3) | Un volet (111), avec tout son contenu, à venir comme courue ; absent en lecture seule |
| 20, 21 | Navigation | « Course précédente » et « Course suivante » (flèches dessinées) dans la saison | Libellé, puis le nom en Texte |
| 107 | Zone | Épreuve et date (la tête), Objectif, Inscription, À propos (course courue : Épreuve et date, Résultat, Montre, À propos) | Ce qui se lit ensemble se modifie ensemble. Sa ligne dans la liste (121), ou son bouton quand elle est vide (122), ouvre les champs de cette zone seulement, **à sa place** (§ 3.8), dans le volet Course |
| 109 | Ligne d'aide | « Celui du départ : il sert à la météo et à la carte. » | Sous le champ, 0,8 rem, Texte discret, toujours visible (même le champ rempli), lue avec lui par un lecteur d'écran ; seulement quand le nom du champ ne suffit pas ; textes au § 3.7 |
| 110 | Statut | Trois pastilles, Confirmée, Option, Repérée ; dessous, ce que veut dire celle qui est choisie | Remplace la liste ; l'explication (109) change avec le choix |
| 111 | Onglets | « Course », « Parcours », « Logistique » | Un volet chacun, un seul montré ; Course à l'arrivée, d'où qu'on vienne, le jour J aussi. Trois parts égales sur toute la largeur, le nom en 1 rem, 600, en Texte, jamais grisé. Ouvert : en Accent, sur un fond plus clair (Surface 2), souligné d'un trait de 4 px en Accent ; un filet dessous, sur toute la largeur. Pendant une saisie, ils restent collés sous la barre du haut (sauf sur un écran très bas, moins de 480 px). Au clavier : flèches, Début, Fin. Un seul volet (lecture seule sans Parcours) : pas d'onglets |
| 112 | Case | Libellé, valeur, détail | Sans cadre ni filet. Libellé en Petit, Texte discret, comme tous les libellés ([design](design.md), § 1) ; valeur en Texte ; détail en Petit, Texte discret, une ligne par information. Quatre colonnes sur ordinateur, deux sur téléphone |
| 113 | Modifier la course | « Modifier la course ▾ » | Bouton Menu dans la barre du haut, fixe, à gauche de la croix : à l'écran où qu'on soit dans la page, dans les trois volets ; ouvre la liste (121) ; masqué pendant une saisie, absent en lecture seule. Parcours et Logistique gardent aussi leurs boutons, sur la page |
| 121 | Liste de « Modifier la course » | Épreuve et date, Objectif, Inscription, Parcours et tracé, Logistique, À propos ; un filet ; Tout modifier (5) ; un filet ; Supprimer la course. Course courue : Épreuve et date, Résultat, Ton ressenti (C39), Montre, Parcours et tracé, Logistique, À propos | Menu commun, dans l'ordre de la page. Chaque ligne ouvre l'onglet de sa zone, et ses champs (107) y prennent la place de la lecture. « Supprimer la course », tout en bas, en rouge avec sa poubelle, après confirmation. Plus haute que l'écran, la liste défile ; un toucher ailleurs ou Échap la ferme, pas la page |
| 122 | Case vide | « + Objectif », « + Description » ; course courue : « + Résultat », « + Valeurs de la montre » | Bouton secondaire à la place de la valeur, course modifiable seulement ; ouvre la saisie de la zone (107) ; le nom complet, « Ajouter un objectif », en infobulle |
| 123 | Info d'un onglet | Course : « Objectif, inscription » (courue : « Résultat, montre ») ; Parcours : « Carte et profil » ou « Sans tracé » ; Logistique : « Total 58 € » ou, sans prix, ce qui est noté (« Transport, matériel ») ; rien de saisi : « À remplir » | Sous le nom de l'onglet (111), 0,85 rem, Texte discret ; ordinateur seulement |

**Pas de plan sur la page d'une course** (décidé le 23 déc. 2026) : la place de la course dans le plan, les phases et l'avis se lisent dans Mon plan seulement ([Préparation](module-preparation-specification.md), § 5.4) ; seul le rôle est écrit, dans la case Ma saison (2). L'ancienne rubrique Préparation (24) est retirée, à venir comme courue, et « Pourquoi cette course » (15) avec elle : il faisait doublon avec la description ; un ancien lien en `#preparation` ouvre la page, sans plus.

**Rubriques** ([design](design.md), § 3) : dans Parcours et Logistique, sur la page comme dans la fiche, chaque partie a un titre en gras et un filet avant elle ; les noms de champs et de colonnes restent en libellé.

**Cartes des modules à venir** : chacune a une place fixe, la même sur toutes les pages de course. Une carte sans données n'est pas affichée et ne laisse pas de trou.

| Carte | Place |
| --- | --- |
| Badges UTMB | Dans le titre, sous le nom de la course |
| Météo du jour J | Dans le volet Course, avant À propos (75) |
| Suivi en course | Dans le volet Course, sous l'objectif, toute la largeur |

### 3.5 Inscription

Sur la saison et sur la page de la course : un point, puis l'état. L'état se déduit des champs `inscrit`, `dossard` et `ouverture_inscriptions`, comparés à la date du jour :

| État | Condition | Rendu |
| --- | --- | --- |
| Inscrit | `inscrit` vrai | ● plein en Accent, « Inscrit · n° 412 » (« Inscrit » seul sans numéro) |
| Inscription ouverte | Pas inscrit, ouverture passée ou du jour (le jour même, avec une heure d'ouverture : une fois l'heure atteinte) | ● plein et texte en Alerte, souligné : « Inscription ouverte ↗ », lien vers le site d'inscription s'il est connu |
| Ouvre bientôt | Pas inscrit, date d'ouverture connue et pas encore atteinte | ○ vide en Accent : « Ouvre le 10 janv. 2027 », « à 12 h » si l'heure est connue (formats du site) ; mois seul : « Ouverture : janvier 2027 » ([Courses à surveiller](module-courses-a-surveiller-specification.md), § 5) |
| Ouverture à venir | Pas inscrit, date d'ouverture inconnue | ○ vide en Texte discret : « Ouverture à venir » |
| Ouverture à renseigner | Option ou Confirmée, pas inscrite, date d'ouverture inconnue | ○ vide en Accent, souligné comme « Inscription ouverte » : « Ouverture à renseigner » ; le clic ouvre la page de la course, sa zone Inscription en saisie (§ 3.8), curseur sur « Ouverture des inscriptions » ; les autres statuts gardent « Ouverture à venir » |

### 3.6 Groupe d'options (course à choisir)

**Affichage** (maquette `docs/maquettes/objectif.html`) :

- Une seule carte par groupe, placée dans la saison à la date de sa première option.
- En tête : le nom du groupe (« Printemps 2027 »), dans le style du nom d'une course, en couleur Texte ; dessous, « x options · Rôle » (« 2 options · Préparatoire »), x étant calculé : le nombre de courses du groupe au statut Option et à l'état À venir (« 1 option » au singulier).
- Puis un bloc par option, dans l'ordre chronologique, séparé par un filet : nom et date, lieu · format, distance, dossard, et le tracé en filigrane (14) dans le fond du bloc, sous sa date. Ni rôle, ni objectif, ni compteur.
- Toucher une option ouvre sa page.

- **Rôles différents** : si les options n'ont pas le même rôle, les deux sont dits (« 2 options · Objectif ou Préparatoire »).
- **Une seule option** : le groupe reste un groupe (« 1 option · Préparatoire ») tant qu'il n'est pas retenu.

**Gestion** (§ 3.7) : un groupe se crée dans le formulaire d'une course, champ Groupe d'options ; une option se retient depuis sa page.

### 3.7 Saisie et édition

Chacun ajoute, modifie et supprime ses courses à venir dans la page, sans autre outil. La saisie se fait dans la **fiche d'une course** (§ 3.8) : une seule fiche de champs pour les courses à venir et courues (Objectif et Palmarès), dans la même feuille que la page d'une course, avec les mêmes contrôles de saisie.

**Accès**

| Bouton | Place | Effet |
| --- | --- | --- |
| « + Course » (nom complet en infobulle) | Bouton principal, le même que celui du Palmarès, en haut à droite de la saison, au-dessus de la première carte | Ouvre un formulaire vide ; statut Confirmée proposé |
| « Modifier la course » (113) | Page d'une course, barre du haut | Liste ce qui se modifie (121) : une zone, à sa place (§ 3.8) ; Parcours et tracé, Logistique, dans la fiche |
| « + Objectif », « + Description »… (122) | Page d'une course, case vide | Ouvre les champs de la zone, à sa place (§ 3.8) |
| « Tout modifier » (5) | Page d'une course, « Modifier la course » | Tous les champs, remplis, sous les trois onglets de la page (§ 3.8) |
| « Supprimer la course » | Page d'une course, tout en bas de « Modifier la course », et bas de la fiche | Après confirmation |
| « Retenir cette course » | Page d'une option d'un groupe d'options | Après confirmation, l'option passe en Confirmée et quitte le groupe ; les autres options passent Repérée et quittent la saison, sans être supprimés |
| « Marquer comme courue » | Page d'une course Confirmée, à partir du jour de la course | Bascule la feuille en édition, fiche d'une course courue, pré-remplie de ce que la course connaît ; à l'enregistrement, la course passe à l'état Courue, quitte la saison et rejoint le Palmarès |

Site partagé en lecture seule : aucun de ces boutons.

**Champs d'une course à venir**, par bloc, dans l'ordre de la fiche (§ 3.8) ; dans la fiche seule (nouvelle course, crayon d'une ligne du Palmarès), Course est ouvert, les autres repliés (une course courue : Course et Résultat) ; sur la page d'une course, ils sont sous ses onglets, sans rien à déplier. Numéros du formulaire : ceux du § 3.8 (F).

| Bloc | Champs |
| --- | --- |
| Course | **Événement** (le nom de l'organisation) et **Épreuve** (la course choisie dans l'événement, facultative) ; date, ou mois seul (case « Seul le mois est connu » : à cocher quand le jour n'est pas encore fixé ; on ne saisit alors qu'un mois) ; heure de départ (vidée et grisée tant qu'il n'y a pas de date exacte : sans date, ou en mois seul) ; lieu ; type et format ; distance, seule sur sa ligne ; D+ et D− côte à côte ; **statut** (Confirmée, Option, Repérée) ; groupe d'options, seulement pour une Option : un groupe existant, ou « Nouveau groupe… » et son nom ; **ce que tu vises** (« Ce que tu visais » pour une course courue), choisi dans une liste (« Aucun », « Finisher », « Moins de… (Sub) », « Temps précis »), la durée, « Temps », n'apparaissant que pour les deux derniers ; **précisions sur l'objectif** (100 caractères au plus) ; description (1 000 caractères au plus), puis **site officiel** (sous ces textes, comme dans la consultation où il rejoint « À propos »), dont l'exemple dit que c'est un texte libre : « Texte libre pour donner des détails sur la course : ex. boucle par les crêtes, 3 ravitaillements, barrière horaire au km 30, descente technique » |
| Logistique | Logistique |
| Inscription | Date d'ouverture des inscriptions, heure d'ouverture et case « Seul le mois est connu » **sur une seule ligne** (sur téléphone : la date seule, puis l'heure et la case ensemble) ; case « Inscrit » ; site d'inscription ; numéro de dossard et **prix du dossard**. Le numéro ne se saisit qu'une fois « Inscrit » coché (grisé sinon ; non rangé sans inscription) |
| Résultat | Course courue seulement. Avant la course, « Page des résultats » (le direct le jour J, le classement ensuite) est dans le bloc Course. Voir § 3.8 |

- **Boutons** : les boutons communs du site (design, § 1) ; « + Course » est un bouton principal, « Modifier la course » un bouton Menu ; « Retenir cette course », « Marquer comme courue » et « Régler les phases » des boutons à contour, comme « Annuler » ; « Enregistrer » est le bouton principal (plein), le seul de la fiche.
- **Obligatoires** marqués d'une étoile en Accent, en exposant (en haut à droite du libellé), sans légende : événement ; type et format ; date (ou mois) et **distance**, pour une course Confirmée ou Option (une course Repérée peut rester sans date ni distance : l'étoile disparaît) ; pour une course courue, le **temps**, sauf si « DNF » est cochée. Décidé le 10 nov. 2026.
- **Noms** : un champ porte le mot du glossaire et dit à lui seul ce qu'on y met ([design](design.md), § 12). **Lignes d'aide (109)** pour les autres :

| Champ | Ligne d'aide |
| --- | --- |
| Événement | Le nom de l'organisation, celui de l'affiche. |
| Épreuve | La course choisie, quand l'événement en propose plusieurs. |
| Lieu | Celui du départ : il sert à la météo et à la carte. (course courue : à la carte) |
| Format (trail) | Proposé d'après la distance ; tu peux le changer. |
| Distance, D+, D− (zone et modification) | Un tracé GPX importé dans Parcours les remplit. Avec un tracé : Repris du tracé GPX ; tu peux les corriger. |
| Statut (110) | Confirmée : Tu y vas, inscrit ou pas encore. Option : Tu hésites encore : elle est dans ta saison, en pointillé. Repérée : Elle t'intéresse, sans plus : elle reste hors de ta saison. |
| Groupe d'options | Les courses entre lesquelles tu hésites. |
| Inscrit | À cocher quand l'organisation a validé ton inscription. |
| Ouverture des inscriptions | Affichée aussi dans Mon calendrier. |
| Numéro de dossard (à venir) | Souvent connu quelques jours avant la course. |
| Prix du dossard | Compté dans le total de Logistique. |
| Site d'inscription | La page où l'on s'inscrit, si ce n'est pas le site officiel. |
| Précisions sur l'objectif | Une phrase à garder en tête, affichée sous l'objectif. |
| Description | Ce que tu veux savoir de la course : terrain, règlement, ambiance. |
| Page des résultats | Le direct le jour J, le classement ensuite. (course courue : Le classement officiel.) |

- **Exemples** dans les champs vides : « ex. 07:30 », « ex. Mont-Clair », `00:00:00` en fond du champ de durée (Moins de… et Temps précis), « ex. Partir prudemment, sous 4 h dans tous les cas », « ex. https://… ».
- **Objectif normé** : une liste à choix unique (« Aucun », « Finisher », « Moins de… (Sub) », « Temps précis »), puis la durée si le choix en demande une ; « Proposer un objectif » à droite, pour une course à venir (§ 3.12) ; rangé : « Finisher », « Sub 03:00:00 » (ou « Sub 01:30:00 », « Sub 00:45:00 »), ou un temps `hh:mm:ss`. Tout le reste (intention, fourchette, contexte) va dans **Précisions sur l'objectif** (nom décidé le 10 nov. 2026).
- **Contrôles de saisie** :
  - date du jour ou à venir (une date passée déjà enregistrée reste modifiable) ; heure : `07:30`, `7h30`, `730` ;
  - objectif : avec « Temps précis », une durée tapée en chiffres seuls (`024500`, rangés par la droite) et affichée `hh:mm:ss` (« 02:45:00 ») ; ou « Finisher » ; ou « Sub » suivi d'une durée `hh:mm:ss` (« Sub 03:00:00 »). Majuscules remises à l'enregistrement (« finisher » devient « Finisher »). Durée vide : « Indique la durée. » ; durée illisible (minutes ou secondes au-dessus de 59) : « Durée illisible (ex. 03:00:00). » (Moins de…) ou « Durée illisible (ex. 02:45:00). » (Temps précis) ;
  - nombres positifs ; liens commençant par `http://` ou `https://`.
- Un champ en erreur est signalé sous le champ ; « Enregistrer » reste sans effet tant qu'une erreur demeure.
- **Enregistrer** range la course et met à jour la page, en-tête compris ; **la croix** (F24) et, dans une zone, « Annuler » reviennent sans rien changer (§ 3.8).
- **Supprimer** : tout en bas de la liste « Modifier la course » de la page d'une course et au bas de la fiche d'une course existante, après confirmation dans l'encadré du site (design, § 1 : « Supprimer cette course ? Cette action est définitive. »). Depuis la page de la course supprimée, retour à la saison.

### 3.8 Fiche d'une course : consultation et édition

**Principe** : une course se lit et se modifie dans **une seule feuille**. Au quotidien, on modifie **une zone à la fois, à sa place** (113, puis 107) ; « Tout modifier » ouvre tous les champs, **sous les mêmes onglets** : on ne quitte jamais la page de la course. La fiche seule, en blocs à déplier, sert à ajouter une course. Partout, **une seule fiche de champs** pour les courses à venir (Objectif) et courues (Palmarès) : pas de fenêtres empilées, un champ toujours à la même place.

**Numéros** : ceux de la page d'une course (§ 3.4) précédés de C, ceux de la fiche précédés de F ; un élément nouveau prend le numéro suivant de sa série.

#### Modifier une zone (107)

```
Ordinateur et téléphone · zone Objectif en saisie
┌──────────────────────────────────────────────┐
│                                         (1) ✕ │
│ Trail des Gorges …              (pâli, inerte)│
│ Course   Parcours   Logistique  (pâli, inerte)│
│ ──────────────────────────────────────────── │
│ Objectif                                      │
│ Ce que tu vises      Temps                    │
│ [Temps précis ▾]     [06:30:00]  [Proposer…]  │
│ Précisions sur l'objectif                     │
│ [Sous 6 h 45 dans tous les cas.            ]  │
│ Une phrase à garder en tête, affichée sous…   │
│                     [Annuler]  [Enregistrer]  │
│                                               │
│ Distance … Inscription …        (pâli, inerte)│
└──────────────────────────────────────────────┘
```

| Zone | Champs, dans l'ordre |
| --- | --- |
| Épreuve et date | Événement, épreuve, date (et « Seul le mois est connu », à venir), heure de départ, lieu, type, format ; distance, D+ et D− sur une ligne ; course courue : le numéro et le prix du dossard en plus |
| Objectif (à venir) | Ce que tu vises et son temps, « Proposer un objectif » (§ 3.12), précisions |
| Inscription (à venir) | Statut (110), groupe d'options (Option seulement), « Inscrit » ; inscrit : le numéro de dossard ; pas inscrit : l'ouverture des inscriptions, son heure et « Seul le mois est connu » ; prix du dossard, site d'inscription |
| À propos | Description, site officiel ; à venir : page des résultats |
| Résultat (courue) | Temps, « DNF », allure moyenne ; ce que tu visais, précisions ; classements ; page des résultats |
| Montre (courue) | Temps, distance, D+, D−, allure, FC moyenne |
| Parcours et tracé (tout l'onglet Parcours) | Tracé GPX, sa carte et son profil, ravitaillements, stratégie de course |
| Logistique (tout l'onglet Logistique) | Logement, transport, matériel, notes ([Logistique](module-logistique-specification.md), § 3) |

- Le formulaire remplace la zone, sur toute la largeur, titre en gras, curseur sur le premier champ ; le reste de la page pâlit et ne répond plus ; « Modifier la course » disparaît. Une zone à la fois. Zone hors de vue : la feuille défile juste ce qu'il faut.
- **« Enregistrer »** range les champs de la zone et eux seuls, avec les contrôles du § 3.7 ; la page se met à jour, « Modifier la course » reprend la main du clavier (le bouton de la case, si elle est toujours vide). **« Annuler »** rend la lecture, sans question. La croix, Échap, un toucher à côté et le retour du navigateur font de même, avec la question « Tes modifications ne sont pas enregistrées. » après une saisie ; la page reste ouverte.
- Une course Repérée sans date ou sans distance ne devient pas Option ou Confirmée depuis Inscription : « Donne d'abord sa date et sa distance (« Épreuve et date ») : sans elles, la course reste Repérée. »
- **Parcours et Logistique** : la ligne de la liste (121) ouvre l'onglet, tous ses champs à la place de la lecture ; « Annuler · Enregistrer » restent collés en bas de la feuille, car ces zones sont longues. Sur la page, leurs boutons (28, 82, 87, 92 ; [Logistique](module-logistique-specification.md), § 3) servent toujours à ne changer qu'une chose.

#### Tout modifier, sous les onglets

```
Ordinateur et téléphone · « Tout modifier », onglet Course
┌──────────────────────────────────────────────┐
│ (F1) Modifier la course               (F24) ✕ │  fixe
│ Trail des Gorges …              (pâli, inerte)│
│ [ Course ]     Parcours       Logistique      │  collés sous la barre
│ ══════════─────────────────────────────────── │
│ Épreuve et date                               │
│ [Trail des Gorges]     [Épreuve]              │
│ …                                             │
│ ──────────────────────────────────────────── │
│ Objectif · Inscription · À propos             │
│ …                                             │
│ (F23) [Supprimer la course]                   │
│ ──────────────────────────────────────────── │
│ (F25) [            Enregistrer             ]  │  fixe
└──────────────────────────────────────────────┘
```

- Les mêmes zones, dans l'ordre de la page, les unes sous les autres, un filet entre deux : **Course** : Épreuve et date, Objectif, Inscription, À propos (courue : Épreuve et date, Résultat, Montre, À propos) ; **Parcours** ; **Logistique**. Rien à déplier.
- On passe d'un onglet à l'autre **sans perdre sa saisie** ; un seul « Enregistrer » range les trois. Un volet se lit toujours depuis son début, sous les onglets.
- Ouverte sur l'onglet qu'on regardait, sans que la page bouge ; la tête pâlit et ne répond plus.
- Champ en erreur : son onglet s'ouvre (celui qu'on regarde d'abord), le champ à l'écran, « Corrige les champs signalés. » au-dessus d'« Enregistrer ».
- Réseau coupé juste après l'enregistrement (zone ou « Tout modifier ») : la lecture revient, avec « C'est enregistré, mais la page n'a pas pu se mettre à jour. Recharge-la quand tu auras du réseau. »

#### Deux modes, une feuille

« Tout modifier » et « Marquer comme courue » restent sur la page ; « + Course » et le crayon d'une ligne du Palmarès ouvrent la fiche seule.

| | Consultation | Édition |
| --- | --- | --- |
| Contenu | La page d'une course (§ 3.4) | Tous les champs : sous les onglets de la page, ou la fiche seule (ci-dessous) |
| Barre du haut, fixe | « Modifier la course » (113) puis croix (C1), à droite | La croix (F24), seule, à droite ; le mode (F1) en libellé, dans la barre sur la page d'une course, sous la barre dans la fiche seule |
| Fermer | La croix, Échap, un toucher à côté, le retour du téléphone | La croix (F24) revient à la consultation (ou ferme, pour un ajout), sans rien enregistrer ; s'il y a eu une saisie, « Tes modifications ne sont pas enregistrées. » (« Continuer la saisie » / « Fermer sans enregistrer ») d'abord. Échap, un toucher à côté et le retour du navigateur ou du téléphone font comme la croix, aussi pour la fiche ouverte seule (« Ajouter une course », crayon d'une ligne du Palmarès) : on ne quitte jamais la page |
| Forme | Ordinateur : fenêtre au gabarit des pages (896 px de contenu), posée en haut de l'écran : elle ne bouge pas quand on change d'onglet ; téléphone : plein écran, qui monte du bas (§ 3.4) | La même : on bascule dans la même feuille, sans nouvelle couche |

- **Enregistrer (F25)** : bouton principal en pleine largeur, **en bas de la fiche**, seul bouton qui range ; la croix ne range jamais rien (design, § 1).
- **« Tout modifier » (C5)** met les champs à la place de la lecture, sous l'onglet qu'on regardait ; en la quittant, on reste sur l'onglet où l'on est, sauf si un tracé vient d'être rangé : la page s'ouvre alors sur Parcours ; **Enregistrer (F25)** range la course et rebascule en consultation, mise à jour. Une course qui quitte la saison (courue, repérée, supprimée) ferme la feuille.
- **« + Course »** (Objectif et Palmarès) ouvre la feuille directement en édition (F1 « Ajouter une course ») ; après Enregistrer, la consultation de la nouvelle course si elle est sur la saison, sinon la feuille se ferme (course courue ajoutée au Palmarès).
- **Toucher une ligne du Palmarès** : la feuille en consultation d'une course courue (ci-dessous). **Crayon d'une ligne** : la feuille directement en édition (F1 « Modifier la course ») ; Enregistrer ou la croix la ferme.
- **« Marquer comme courue » (C8)** : comme « Tout modifier », état Courue, pré-remplie, onglet Course, le Résultat d'abord, curseur sur le temps ; « Supprimer » absent.
- **« Supprimer la course » (F23)** : bouton danger (contour rouge, poubelle et texte « Supprimer la course »), **seul en bas de la fiche**, loin d'« Enregistrer », comme « Supprimer la séance » ([design](design.md), § 11) ; après confirmation.
- Le formulaire n'ouvre plus de fenêtre par-dessus : « Régler les phases » est dans la page Mon plan, sur un Objectif seulement (décidé le 11 novembre 2026, précisé le 12).

```
Téléphone · consultation (plein écran)  Téléphone · édition (même écran)
┌─────────────────────────────────┐     ┌─────────────────────────────────┐
│    (113) [Modifier…]     (C1) × │     │ (F1) Modifier la course (F24) × │
│ (C3) Trail des 2 Baies          │     │ (C3) Trail des 2 Baies    (pâli)│
│ (C6) date, lieu                 │     │ (C6) date, lieu           (pâli)│
│ (C13) 25 j 23 h 00 min 00 s     │     │ (C13) 25 j 23 h …         (pâli)│
│ (111) Course Parcours Logistique│     │ (111) Course Parcours Logistique│
│ (C112) cases …                  │     │ Épreuve et date                 │
│ (C20) ← précédente suivante (C21)│    │   Événement * [              ]  │
│                                 │     │ (F22) message · (F25) Enregistrer│
└─────────────────────────────────┘     └─────────────────────────────────┘
```

Ordinateur : mêmes deux modes, même barre du haut ; la fiche garde ses deux colonnes de champs.

#### Consultation d'une course courue

Ouverte en touchant une ligne du Palmarès, et partout ailleurs où une course courue se touche (case du Calendrier, dernière course de l'accueil) ou par son adresse (la saison dessous). « Course précédente » et « suivante » : l'ordre du tableau depuis le Palmarès, ailleurs de la plus récente à la plus ancienne. Même feuille, même tête, mêmes onglets (111), mêmes cases sans cadre (112) que pour une course à venir ; le même « Modifier la course » (113) et sa liste (121), quatre zones (107) : Épreuve et date, Résultat, Montre, À propos. **Rien de ce qui a été saisi n'est caché** (décidé le 6 nov. 2026) : une case sans valeur n'est pas affichée, mais une zone vide reste, avec un bouton pour la remplir (122 ; absente en lecture seule).

```
┌──────────────────────────────────────────────────────────────────┐
│                           (113) [Modifier la course ▾] (C1) ×   │
│ (C3)  Clam Trail · Le 10 K                                       │
│ (C6)  dim. 18 oct. 2026                                          │
│       Clamart (92)                                               │
│                                                                  │
│ (111) Course     Parcours     Logistique                         │
│       ═══════─────────────────────────────────────────────────── │
│                                                                  │
│ (C25) Temps                                                      │
│       00:49:48                                                   │
│ (C32) Page des résultats ↗                                       │
│                                                                  │
│ (C36) Objectif     (C34) Place     (C27) Catégorie   (C27) Sexe  │
│       Sub 50 min         14e / 174       2e / 8            6e    │
│                                          Master 2 Homme          │
│ (C35) Vitesse      (C26) Allure                                  │
│       12,05 km/h         4:58 /km                                │
│                                                                  │
│ (C9)  Distance     (C9)  Dénivelé  (C33) Dossard                 │
│       10 km              128 m D+        1287                    │
│       Trail découverte                                           │
│                                                                  │
│ (C31) Montre                                                     │
│       Temps · Distance · Dénivelé · Allure · FC moyenne          │
│                                                                  │
│ (C18) À propos                                                   │
│       La description    (C4) Site officiel ↗                     │
│                                                                  │
│ (C20) ← Course précédente                 Course suivante → (C21)│
└──────────────────────────────────────────────────────────────────┘
```

| N° | Élément | Règle et style |
| --- | --- | --- |
| C6 | Date et lieu | Comme pour une course à venir (34, 33) : la date, l'heure de départ si elle est connue ; le lieu dessous, lien vers la carte ; pas de compte à rebours |
| C25 | Temps | Première case du Résultat, sur toute la largeur, à la taille du titre, en Accent ; « DNF » si non terminée |
| C32 | Page des résultats | Lien « Page des résultats » et sa flèche dessinée, sous le temps ; absent sans adresse |
| C36 | Objectif | L'objectif visé, tel que saisi (« 01:50:00 », « Finisher », « Sub 3h »), dessous ses précisions ; absent sans objectif |
| C34 | Place | Rang général, puis l'effectif (« / 174 ») en Texte discret |
| C27 | Catégorie, Sexe | Rang, puis effectif ; sous Catégorie, la catégorie d'âge en clair avec le sexe du profil (« Master 2 Homme », « Senior Femme ») |
| C35 | Vitesse | En km/h, celle de la base, sinon tirée de l'allure ; absente si DNF |
| C26 | Allure | Allure moyenne ; absente si DNF ou vide |
| C9 | Distance, Dénivelé | Deux cases, comme à venir (9) : le D− sous le D+ |
| C33 | Format et dossard | Le format sous la distance ; le dossard, une case à lui : son numéro, s'il est connu |
| C31 | Montre | Titre de rubrique, puis une case par valeur : Temps, Distance, Dénivelé, Allure, FC moyenne ; valeurs en Texte discret (le Résultat reste en avant) ; toujours visible ; sans aucune valeur, « + Valeurs de la montre » (122) |
| C18, C4 | À propos, site officiel | Comme à venir (18, 30) |
| C20, C21 | Navigation | Parcourt le Palmarès dans l'ordre du tableau (tri et filtres du moment) |

- Rang ordinal partout : « 1er », ou « 1re » pour une coureuse (comme le Palmarès), « 2e », « 14e ». Une case sans valeur n'est pas affichée.
- **Volets Parcours et Logistique** : comme pour une course à venir (25, 17) ; « Importer un tracé » sans tracé, sauf en lecture seule.
- **Non affiché** (modifiable en édition) : le prix du dossard, compté dans le total de Logistique.
- **Site partagé en lecture seule** : la feuille s'ouvre, sans « Modifier la course » ni menu ; une zone vide n'est pas affichée.
- **Téléphone** : deux colonnes, plein écran ; rien ne dépasse.

#### Ton ressenti et le bilan d'une course (28 décembre 2026, construit)

Après une course, le coureur note comment ça s'est passé, puis demande, s'il le veut, un bilan à l'IA : d'abord un avis franc, puis ce qui a marché, ce qui a coûté du temps, quoi en faire pour la suite. Comme pour une séance faite ([Préparation](module-preparation-specification.md), § 5.5), mais sur la course entière. **Le ressenti est facultatif, le bilan se propose.**

```
Après « Marquer comme courue »                     (×)
 (C37) Course enregistrée · 02:31:40
       Trail du Lac · Le Tour du Lac
 ─────────────────────────────────────────────────
       Ressenti       Effort perçu · Sensations · Douleur
       Commentaire    [ ex. parti trop vite…         ]
 [ Enregistrer ]
       Plus tard

Puis, dans la même feuille
 (C38) Ressenti enregistré.
       Veux-tu le bilan de ta course ? Tu peux aussi le
       demander plus tard, sur sa page.
 ( Faire le bilan avec l'IA )
 ( Fermer )

Sur la page de la course, onglet Course, entre le Résultat et Montre
 ─────────────────────────────────────────────────
 (C39) Ton ressenti                          (107) ✎
       Effort 8 · Difficile    Sensations Bonnes
       Douleur Légère, genou droit
       « Parti trop vite »
 ─────────────────────────────────────────────────
 (C42) L'avis du coach
       │ Belle course ! L'objectif était à portée,
       │ et ta place le dit bien.
 (C40) Bilan de MyRunTools
       Il t'a manqué 1 min 40 s…
 ─────────────────────────────────────────────────
 (C41) Tes questions              3 questions possibles
       ( Suis-je parti trop vite ? ) …
       [ Pose ta question…                          ]
       ( Demander avec l'IA )
```

| N° | Élément | Règle et style |
| --- | --- | --- |
| C37 | Feuille du ressenti | S'ouvre après « Marquer comme courue » ; les champs du retour d'une séance (effort perçu, sensations, douleur, commentaire), tous facultatifs, sans réalisé. « Plus tard » (lien) referme sans rien écrire. Depuis la page : « Course du 8 mars 2026 · 02:31:40 », sans « Plus tard » |
| C38 | Proposition | À la place du formulaire : bouton IA et « Fermer », secondaires ; rien de noté, la première ligne manque. Ressenti changé alors qu'un bilan existe : « Ton ressenti a changé : veux-tu refaire le bilan ? », « Refaire avec l'IA » ; inchangé : la feuille se referme |
| C39 | Ton ressenti | Ce qui est noté seulement, en cases ; le commentaire entre guillemets. Il se modifie par « Modifier la course », ligne « Ton ressenti » (121). Rien de noté : lien « Ajouter mon ressenti » à côté du bouton |
| C40 | Bilan | « Faire le bilan avec l'IA » (secondaire) tant qu'il n'existe pas, même pour une ancienne course ; puis son texte. Attente : « Bilan de ta course avec l'IA… » |
| C41 | Tes questions | Le bloc de l'analyse d'une séance (Préparation, § 5.5, 63 à 69) : trois questions au plus par course, pour de bon, même si le bilan est refait |
| C42 | L'avis du coach | Avant le bilan, dans la feuille comme sur la page : deux ou trois phrases, 300 caractères au plus ; cadre discret, filet d'Accent à gauche (l'exemple du ton, [Préférences](module-preferences-specification.md), § 3 bis), corps du texte. Un bilan écrit avant n'en a pas : « Ce bilan date d'avant « L'avis du coach » : refais-le pour l'avoir. » et « Refaire avec l'IA » dessous ; en panne, le bilan reste |

- **L'avis du coach juge, le bilan explique** : un vrai verdict, du très bon au raté, avec un chiffre fort au plus, au ton choisi dans les Réglages. **Sincère** : « incroyable » est réservé à ce que les données montrent (objectif largement battu, bien mieux que les courses comparables) ; une course moyenne est dite moyenne, sans reproche ni excuse inventée. Il juge la course, jamais la personne ; une douleur forte passe avant toute félicitation. Écrit dans le même appel que le bilan, relu avec lui pour répondre à une question.
- **Les allures et l'écart à l'objectif sont calculés par le site** (allure courue, allure visée, allure de la montre) : l'IA les reprend et n'en calcule pas. Une distance de montre un peu différente de l'annonce est dite, sans en faire une cause.

- **« Adapter mon plan avec l'IA »** : sous le bilan ou une réponse, seulement si la course le justifie (douleur, grosse fatigue, écart net) ; même effet qu'après une séance.
- **Ce que reçoit l'IA**, seulement ce qui est connu : la course (date, rôle, format, distance, D+), l'objectif et la stratégie prévue, le résultat et l'écart à l'objectif, la montre, les passages prévus et réels (§ 3.11), le ressenti, les 12 semaines d'avant (volumes, plus longue sortie, séances prévues pas faites), les courses comparables d'avant, la prochaine course, le profil utile. **Jamais le nom ni le lieu de la course.** Une donnée absente n'est pas inventée : le bilan le dit s'il en a besoin.
- **Le retour sur la course compte dans le plan** : ressenti et douleur partent aussi quand l'IA propose ou refait des séances.
- **Rangé à part de la course** (`bilans_course`) : la course se partage, son ressenti et son bilan jamais. Un site partagé ne montre pas le bloc.
- **Refus** : la raison sous le bouton, qui reste (« Bilan impossible pour l'instant, réessaie plus tard. », IA du mois épuisée) ; dans la feuille, la raison seule : le bilan se redemande sur la page. Un bilan et ses questions comptent dans la jauge avec les analyses ([Préférences](module-preferences-specification.md), § 6 bis).

#### Une seule fiche de champs

La fiche seule, ouverte par « + Course », le crayon d'une ligne du Palmarès ou une date à préciser depuis Mon plan : les mêmes blocs, **dans le même ordre**, pour une course à venir et une course courue ; chaque champ a toujours la même place. **Un champ n'est retiré que s'il n'a plus de sens pour une course passée** (décidé le 6 nov. 2026) : statut, groupe d'options, inscription à venir, date approximative. L'état de la course choisit seulement les blocs montrés et ceux qui sont ouverts : à venir, Course ; courue, Course et Résultat ; les autres sont repliés mais modifiables.

| Ordre | Bloc | À venir | Courue | Champs |
| --- | --- | --- | --- | --- |
| 1 | (F3) Course | ouvert | ouvert | Événement, épreuve ; date (+ « Seul le mois est connu » (F5), à venir seulement ; pour une course courue, sa place reste vide, pour que les champs suivants gardent la leur) ; heure, lieu ; type, format ; distance ; D+, D− ; à venir seulement : **statut** et groupe d'options ; **objectif et précisions** (comme dans la fiche de la consultation) ; description, site officiel. **Le numéro de dossard n'y est plus** (il passe dans Inscription) |
| 2 | (F19) Inscription | replié | replié si vide | Numéro, prix ; à venir seulement : ouverture des inscriptions, « Inscrit » (le numéro ne se saisit qu'inscrit), site d'inscription |
| 3 | (F46) Parcours | replié | replié | Tracé GPX (importer, remplacer, supprimer ; F28), sa carte (86), ravitaillements (F57), puis stratégie de course, à venir comme courue |
| 4 | (F38) Logistique | replié | replié | Logistique |
| 5 | (F43) Résultat | — | ouvert | Dans l'ordre actuel : d'abord le résultat (**temps, case « DNF » et allure moyenne sur la même ligne**), puis les classements (général, catégorie, sexe : places et effectifs), puis « Page des résultats », sur toute la largeur. Classements et Résultat ne font plus qu'un bloc (F44 n'est pas utilisé). **Avant la course, le bloc existe aussi, avec ce seul lien** (replié) ; la case ne porte que le libellé « DNF » (décidé le 10 nov. 2026) |
| 6 | (F45) Montre | — | replié si vide | Temps, distance, D+, D−, allure, FC moyenne |

**À l'ajout** (F1 « Ajouter une course », audit, lot 3, 19 déc. 2026) : le bloc Course, sans titre, ne montre que huit champs : Événement, Épreuve, Date (et « Seul le mois est connu »), Type, Format, Distance, D+ et Statut (les cinq obligatoires, l'épreuve et le D+, utiles à tous les trails, et le statut, Confirmée d'office) ; pour une Option, le groupe d'options sous le statut ; le reste du bloc est replié sous **« Plus de détails » (F57)** : heure, lieu, D−, ce que tu vises et précisions, description, site officiel, page des résultats. Un champ en erreur sous « Plus de détails » le déplie. En modification, tout reste visible.

**Ni rôle ni plan dans la fiche** (décidé le 23 déc. 2026) : le rôle se donne dans Mon plan seulement ([Préparation](module-preparation-specification.md), § 5.1) et la place de la course dans le plan, avec son avis, se lit dans Mon plan. Une nouvelle course est rangée sans rôle ; « Enregistrer » ne touche jamais au rôle d'une course existante. Date changée : les phases réglées à la main dans Mon plan suivent la course, au même numéro de semaine ; date approximative devenue précise : elles sont remises aux règles.

**Ouvrir un bloc** proche du bas : la fiche défile juste assez pour montrer son contenu au-dessus d'« Enregistrer », le titre du bloc restant sous la barre du haut.

**Course à venir : plus de bloc Résultat** : « Page des résultats », seul champ de Résultat avant la course, passe dans le bloc Course (sous « Plus de détails » à l'ajout).

**Harmonisation avec la consultation** (décidée le 1er nov. 2026) : l'ordre des blocs suit l'ordre de lecture de la page d'une course : identité (Course), dossard, parcours, logistique, résultat. Le GPX et la stratégie quittent Course et Préparation pour le bloc Parcours (F46), comme la rubrique Parcours (C25) de la consultation ; l'objectif et ses précisions passent dans Course, comme dans la fiche (C11). Construit le 1er nov. 2026 (0.56).

**Le bloc Liens n'existe plus** (décidé le 10 nov. 2026) : « Site officiel » est dans Course, sous la description ; « Page des résultats » est dans Résultat (à venir : dans Course).

Pour une course courue : son objectif, sa stratégie, sa logistique, son prix et ses liens, gardés en base, redeviennent visibles et modifiables ; le lien des résultats s'ajoute après coup.

Contrôles de saisie, obligatoires et exemples : ceux du § 3.7 et du Palmarès (§ 10), inchangés.

**Questions ouvertes**

- [x] Consultation d'une course courue : oui, en touchant une ligne du Palmarès ; crayon de la ligne gardé, ouverture aussi en lecture seule (décidé le 29 oct. 2026) ; sections Résultat et Montre en liste (décidé le 30 oct. 2026 ; construit) ; objectif dans le Résultat et textes repliés sous la Montre (décidé le 6 nov. 2026 ; construit).
- [x] Ordre des blocs : le même pour tous ; Résultat et Classements fusionnés (résultat d'abord).

### 3.9 Remplir depuis la page de la course

**Principe** : pour ajouter une course, on peut partir de sa page sur un autre site (Finishers, site de l'organisateur, un calendrier de courses). Le coureur copie tout le texte de la page et le colle dans la fiche. Une IA y repère les informations utiles et remplit les champs vides. **MyRunTools n'ouvre jamais la page lui-même** : c'est le coureur qui apporte le texte (pas de récupération automatique des pages d'un autre site, voir la [todo](todo.md), n° 9). Rien n'est enregistré avant « Enregistrer », et rien n'est inventé : une information absente du texte laisse le champ vide. Décidé le 20 nov. 2026.

**Où** : dans la fiche, **en ajout seulement** (F1 « Ajouter une course »), d'où qu'elle s'ouvre (Objectif, Courses, Palmarès, En un coup d'œil). Jamais pour une course existante, ni sur un site partagé.

```
Fiche « Ajouter une course » (édition)
┌──────────────────────────────────────────────┐
│                                     (F24) × │
│ (F1) Ajouter une course                      │
│ ┌ (F47) ─────────────────────────────────┐   │
│ │ (F48) Tu as la page de la course       │   │
│ │ (Finishers, site officiel…) ?          │   │
│ │ Chercher sur Finishers ↗               │   │
│ │ [ (F49) Remplir depuis la page de la course ]│
│ └────────────────────────────────────────┘   │
│ ⌄ (F3) Course                                │
└──────────────────────────────────────────────┘

Après (F49) : l'encart s'ouvre sur place
┌ (F47) ────────────────────────────────── (F52) × ┐
│ (F50) Copie tout le texte de la page …        │
│ ┌ (F51) ─────────────────────────────────┐   │
│ └────────────────────────────────────────┘   │
│                 [ (F53) Remplir avec l'IA ]  │
│ (F54) message                                 │
└──────────────────────────────────────────────┘

Plusieurs parcours dans le texte : l'encart demande lequel
┌ (F47) ────────────────────────────────── (F52) × ┐
│ (F55) Plusieurs épreuves trouvées : laquelle ?   │
│ [ (F56) Le 25 · 25 km · 900 m D+ ]            │
│ [ (F56) Le 50 · 50 km · 2 400 m D+ ]          │
└──────────────────────────────────────────────┘
```

Téléphone : le même ordre, l'encart sur toute la largeur.

| N° | Nom | Exemple | Place | Style |
| --- | --- | --- | --- | --- |
| F47 | Encart | — | En tête de la fiche, au-dessus du bloc Course | Carte secondaire commune (`en-tete.css`) |
| F48 | Phrase | « Tu as la page de la course (Finishers, site officiel…) ? » | Dans l'encart, fermé | Texte courant, couleur discrète ; dessous, le lien « Chercher sur Finishers ↗ » (`mrt-lien`, logo devant, nouvel onglet) |
| F49 | Ouvrir | « Remplir depuis la page de la course » | Sous la phrase | Bouton à contour |
| F50 | Consigne | « Copie tout le texte de la page (Ctrl+A puis Ctrl+C ; sur téléphone, « Tout sélectionner » puis « Copier ») et colle-le ici. » | Remplace F48 et F49 | Petite taille, discrète |
| F51 | Zone de collage | Exemple : « Colle ici le texte de la page » | Sous la consigne | Zone de texte commune, cinq lignes |
| F52 | Fermer | Petite croix | En haut à droite de l'encart | Petit bouton rond (croix) ; replie l'encart (F48, F49), zone vidée |
| F53 | Remplir avec l'IA | « Remplir avec l'IA » | En bas à droite | Bouton à contour (« Enregistrer » reste le seul bouton plein) ; grisé tant que F51 est vide |
| F54 | Message | « Lecture du texte avec l'IA… » et les trois traits de l'attente ([design](design.md), § 1) ; puis le résultat ou l'erreur (ci-dessous) | Sous les boutons | Message commun |
| F55 | Question | « Plusieurs épreuves trouvées : laquelle ? » | Remplace F50 à F53 | Texte courant |
| F56 | Un parcours | « Le 25 · 25 km · 900 m D+ » (nom, distance, D+ s'ils sont connus) | Un bouton par parcours, l'un sous l'autre | Boutons à contour |

**Fonctionnement**

1. F49 ouvre l'encart (F50 à F54) ; F53 envoie le texte (30 000 caractères au plus, la suite est ignorée) à la fonction Supabase `lire-page-course`.
2. La fonction rend les informations trouvées, **par parcours**. Un seul parcours : la fiche est remplie aussitôt. Plusieurs : F55 et un F56 par parcours ; toucher un parcours remplit la fiche avec les informations communes à l'épreuve (nom, lieu, site officiel, inscription) et celles de ce parcours (nom du parcours, date et heure, distance, D+, D−, format, prix).
3. Champs que l'IA peut remplir, s'ils sont dans la fiche ouverte : course, parcours, date (ou mois seul si le jour n'est pas connu), heure, lieu, type, format, distance, D+, D−, description (résumé de 1 000 caractères au plus), site officiel ; ouverture des inscriptions (date, heure, ou mois seul), site d'inscription, prix. **Jamais** : statut, rôle, groupe d'options, objectif, inscrit et numéro, GPX, stratégie, logistique, résultat.
4. **Seuls les champs vides sont remplis** : ce qui a déjà été saisi n'est jamais écrasé.
5. Chaque valeur passe les contrôles de saisie du § 3.7 ; type et format doivent être une valeur de leur liste. Comme à la main, une distance de trail propose son format : il est alors rempli sans liseré, et l'IA ne le remplace pas. Une valeur qui ne passe pas est laissée de côté (champ vide), sans message.
6. Les champs remplis portent un liseré Accent jusqu'à leur première modification, ou jusqu'à « Enregistrer ». Leurs blocs s'ouvrent.
7. Après le remplissage, l'encart se replie (F48, F49) et F54 reste dessous : « 9 champs remplis : vérifie-les avant d'enregistrer. ». On peut recommencer avec un autre texte (seuls les champs encore vides sont remplis).

**Messages (F54)**

| Cas | Message |
| --- | --- |
| Pendant l'attente | « Lecture du texte avec l'IA… », les trois traits à sa droite (F53 grisé) |
| Champs remplis | « N champs remplis : vérifie-les avant d'enregistrer. » (« 1 champ rempli… ») |
| Rien trouvé, ou tous les champs déjà remplis | « Aucune information à ajouter n'a été trouvée dans ce texte. » |
| Compte non pilote | « Réservé aux comptes pilotes pour l'instant. » |
| Panne (IA, réseau) | « La lecture n'a pas abouti. Réessaie dans un moment, ou remplis la fiche à la main. » |

**Fonction `lire-page-course`** (Supabase, comme `proposer-seances`) : vérifie l'utilisateur connecté et la liste des pilotes (secret `PILOTES`) ; envoie le texte, la date du jour et les listes de types et de formats à l'IA (secret `ANTHROPIC_API_KEY`, modèle rapide, réglable par le secret facultatif `MODELE_LECTURE`) avec la consigne de ne rendre que ce qui figure dans le texte ; rend `{ parcours: [ … ] }`. Le texte collé n'est pas gardé. Compte dans la jauge de l'IA du mois ([Préférences](module-preferences-specification.md), § 6 bis). Réponses : 401 (pas connecté), 403 `{ code: 'reserve' }`, 429 `{ code: 'plafond', prochaine }` (« Ton IA du mois est épuisée, elle revient le 1er nov. »), 502 `{ code: 'ia' }`.

### 3.10 Proposer une stratégie

**Principe** : sur la page d'une course à venir, un bouton demande à une IA une stratégie de course, en deux parties : d'abord **la stratégie à adopter** (la plus développée), puis **quoi boire et manger**. Elle s'appuie sur la course (tracé, distance, D+, heure, objectif, ravitaillements), sur sa météo, sur les temps estimés de Mes stats, sur Mon profil, le Palmarès, l'entraînement récent et les aliments favoris de Nutrition. Au toucher de « Remplacer », elle prend la place du texte de la stratégie (16), qui reste modifiable dans la fiche. Rien n'est inventé : sans une donnée, l'IA s'en passe et ne la suppose pas. Décidé le 21 nov. 2026.

**Où** : dans Parcours (25), sous la stratégie (16), pour une course **à venir** qui a une distance et un format. Jamais pour une course courue, ni sur un site partagé.

```
(25) ⌄ Parcours
     (26) carte · (32) profil · (27) ↓ GPX
     (83) points clés · (80) tableau des ravitaillements
     (16) STRATÉGIE DE COURSE              (53) [ Proposer une stratégie avec l'IA ]
          texte actuel (absent si vide)

Après (53) ou (74) : la proposition, à la place du texte
     (16) STRATÉGIE DE COURSE                  (59) [ ⏱ Mode course ]
     (114) [ Nouvelle ]  [ Actuelle ]          collées sous la barre du haut
     (54) Départ, tronçons (km, allure, temps visé),
          montées et descentes, fin de course
          Boire et manger
          Glucides et eau par heure, quoi et quand
          (aux ravitaillements et entre eux)
     ──────────────────── collé en bas de l'écran ────────────────────
                       (115) [ Garder l'actuelle ]  (55) [ Remplacer ]
```

| N° | Élément | Contenu | Style |
|---|---|---|---|
| 53 | Proposer une stratégie avec l'IA | Sans stratégie, sous le titre (16), à gauche, suivi du bouton « Écrire moi-même » (92) ; avec une stratégie, c'est « Refaire avec l'IA » (74, § 3.11). Envoie le contexte à l'IA ; pendant l'attente, les trois traits ([design](design.md), § 1) à droite du titre (16), bouton grisé ; masqué tant que la proposition (54) est affichée | Bouton commun |
| 54 | Proposition | La stratégie (1 800 caractères au plus) puis « Boire et manger » (900), en texte simple (paragraphes courts, tirets) ; rangée telle quelle, titres compris. Présentée **comme le texte en place (73), à sa place** : un seul des deux est affiché, jamais l'un sous l'autre | Comme 73, sans encadré |
| 114 | Nouvelle · Actuelle | Seulement quand une stratégie existe déjà ; « Nouvelle » choisie d'office. Passe d'un texte à l'autre sans bouger dans la page ; vers un texte plus court que l'endroit où l'on lit, le titre revient à l'écran | Pastilles de vue (`is-vue`) ; collées sous la barre du haut pendant la lecture |
| 115 | Garder l'actuelle | Abandonne la proposition : rien n'est écrit, 73 revient avec 74 et le crayon (92). Sans stratégie en place : « Annuler » | Bouton secondaire, juste à gauche de 55 |
| 55 | Remplacer | Range la proposition à la place de la stratégie (16), et avec elle son résumé pour le mode course (§ 3.11), aussitôt, sans confirmation ; 73 montre le nouveau texte, 74 et le crayon reviennent. Sans stratégie en place : « Enregistrer » | Bouton principal ; 115 et 55 côte à côte, à droite (toute la largeur au téléphone), dans un pied collé en bas de la feuille |

Rien n'est écrit avant « Remplacer » ; quitter la page abandonne la proposition, comme « Garder l'actuelle ». (53) ou (74) se retouche pour en avoir une autre.

**Ravitaillements (F57)** : dans le bloc Parcours (F46) de la fiche, sous le tracé, et sur la page au crayon (87) : une ligne par ravitaillement (88), avec son km (une décimale), son lieu (60 caractères au plus) et deux pastilles, Eau et Solide. Seul le km est obligatoire ; une ligne toute vide ne compte pas. Refusé, le km fautif signalé : « Km illisible (ex. 12,5). », « Un ravitaillement se place entre le départ et l'arrivée. », « Deux ravitaillements au même km. », « Indique le km de chaque ravitaillement. » (un lieu ou un service sans km). Facultatif ; vide, l'IA n'en parle pas comme d'une donnée connue.

**Arrêt et barrière (F66)** : sur la ligne d'un ravitaillement, facultatifs. **Arrêt** : des minutes, 600 au plus (« Arrêt illisible : des minutes (ex. 5). »). **Barrière** : une heure (« 14:30 », « 14 h 30 »), avec son jour s'il le faut (« dim. 16:30 ») ; sans jour, la première fois que cette heure passe après la barrière d'avant, ou après le départ (« Barrière illisible (ex. 14:30, ou dim. 14:30). »). L'arrivée a la sienne (101).

**Repères par heure (F67)** : glucides (1 à 200 g) et eau (1 à 3 000 ml), choisis par le coureur pour cette course ; vides, rien n'est calculé. Tant que la base n'a pas les colonnes (évolution 071), la barrière de l'arrivée et les repères ne sont pas proposés sur une course existante ; une nouvelle course est rangée sans eux, et un message le dit.

**Lieu et services (F58)** : sur la ligne de leur km, ils le suivent quand il est corrigé et partent avec lui. Le lieu n'est jamais envoyé à l'IA. Tant que la base n'a pas la colonne (évolution 070), une course existante n'a que les km ; une nouvelle course est rangée sans eux, et un message le dit.

**Contexte envoyé à l'IA**, jamais le nom de la course, son lieu, ses coordonnées, le nom d'un ravitaillement, ni le nom ou l'adresse du coureur :

| Source | Données |
|---|---|
| Course | Date, format, route ou trail, distance, D+, D−, heure de départ, objectif et ses précisions, rôle (Objectif, Préparatoire, Plaisir), ravitaillements (F57) ; avec un GPX, l'altitude de départ et la plus haute, chaque kilomètre (D+, D−, pente moyenne, altitude lissée sur 50 m), les montées et descentes de plus de 100 m (extrêmes successifs à 30 m près) |
| Mon profil | Sexe, âge, poids, niveau, ancienneté, volume par semaine, plus longue séance récente, VMA ou temps sur 10 km ou semi, zones cardiaques (Z1 à Z5 en bpm, calculées par le site ; absentes sans FC max ou sans FC de repos ; [Préparation](module-preparation-specification.md), § 5.7), terrain, points fragiles, blessure en cours |
| Palmarès | Les courses courues comparables (même format, ou même type et distance à ± 30 %), sans abandon, des 24 derniers mois, au plus 5 : date, format, distance, D+, temps, allure, FC moyenne |
| Entraînement | Les séances de course faites des 12 dernières semaines (réalisé, sinon prévu) : par mois, nombre, km, D+ et durée ; la plus longue sortie |
| Nutrition | Les aliments favoris : nom, portion, calories, glucides |
| Ravitaillements | Services (eau, solide), arrêt prévu, barrière horaire (heure et temps de course), barrière de l'arrivée ; glucides et eau par heure choisis par le coureur (F58, F66, F67) |
| Météo (§ 5.4) | De J-15 à la course : la prévision, heure par heure sur la durée prévue (ciel, température, ressenti, pluie, vent, rafales), et au sommet ; de J-15 à J-8, notée comme une tendance. Avant : « D'habitude », notée comme telle. En panne ou trop lente (8 s) : la stratégie se fait sans |
| Chaleur | Le ralentissement à prévoir, moyen sur la durée prévue, et l'heure la plus chaude : le calcul de [Mes outils](module-outils-specification.md), § 3.1. Rien sous 0,5 % |
| Mes stats | Les temps estimés ([Mes stats](module-stats-specification.md), § 3.2 : VMA, seuil, 5 km, 10 km, semi, marathon) et d'où ils viennent, sans nom de course ; pour cette course, les temps Assuré, Réaliste et Ambitieux (§ 3.12), et Réaliste ralenti par la chaleur |

**L'arrivée visée est calculée par le site**, comme l'allure moyenne (hors arrêts prévus) : l'IA les reprend, elle ne calcule ni l'une ni l'autre.

| L'objectif est un temps | Arrivée visée |
|---|---|
| Le temps Réaliste, chaleur comprise, est au moins 4 % plus rapide | 4 à 6 % sous l'objectif, à la minute |
| Il est proche de l'objectif | L'objectif |
| Il est plus lent | L'objectif ; la stratégie dit franchement qu'il est plus rapide que le temps réaliste, et à quel signe se rabattre sur ce temps |
| Pas de temps estimé | L'objectif, sans le juger |

« Finisher » : pas d'arrivée visée, les passages se calent sur le temps Réaliste.

**Consignes à l'IA** (tutoiement, vocabulaire du glossaire, chiffres tirés du contexte seulement, ton choisi dans les [Préférences](module-preferences-specification.md), § 3 bis) :

- **Stratégie** : l'allure ou l'effort par tronçon (allure en min:s par km sur route, effort et allure-effort en trail), les temps de passage aux ravitaillements quand ils sont connus, la gestion des montées (marche au-delà d'une pente, d'après le niveau) et des descentes, le départ, le moment de relancer ; l'objectif est jugé réaliste ou non d'après les temps estimés et le Palmarès, et dit simplement.
- **Météo** : un bloc « Météo », juste après le bilan, seulement si elle change quelque chose à la course (allure, boisson, tenue) ; une habitude n'est jamais écrite comme une prévision. Chaleur extrême : courir sans chercher de temps.
- **Ravitaillements** : un passage arrive avant la barrière, arrêt compris ; une marge faible se lit dans les points de vigilance.
- **Boire et manger** : glucides et eau par heure (ceux du coureur, s'il les a choisis), puis quoi et quand. Les aliments favoris qui conviennent en course passent d'abord (portion et glucides) ; sinon des familles d'aliments, jamais une marque. Ni avis médical.

**Repères de nutrition** donnés à l'IA (vérifiés le 21 nov. 2026 ; les mêmes serviront à Nutrition, todo n° 15) :

| Durée ou course | Glucides | Eau, sel | Source |
|---|---|---|---|
| Moins d'une heure | Pas nécessaires | — | Position commune 2016 (1) |
| 1 h à 2 h 30 | 30 à 60 g par heure | — | (1) |
| Plus de 2 h 30 | 60 à 70 g par heure, jusqu'à 90 g si l'estomac y est entraîné | — | (1) |
| Ultra-trail | 30 à 50 g de glucides et 5 à 10 g de protéines par heure (150 à 400 kcal) | 450 à 750 ml par heure (150 à 250 ml toutes les 20 min), plus par forte chaleur ; sodium au-delà de 575 mg par litre | ISSN 2019 (2) |

(1) *Position of the Academy of Nutrition and Dietetics, Dietitians of Canada, and the American College of Sports Medicine: Nutrition and Athletic Performance*, 2016 (chiffres lus dans une revue qui la cite ; le texte original n'a pas pu être ouvert). (2) Tiller et al., *International Society of Sports Nutrition Position Stand: nutritional considerations for single-stage ultra-marathon training and racing*, JISSN 16:50, 2019 (texte lu).

**Messages**

| Cas | Message |
|---|---|
| Distance ou format manquant | « Indique d'abord la distance et le format de la course. » (53 grisé) |
| Compte non pilote | « Réservé aux comptes pilotes pour l'instant. » |
| Panne (IA, réseau) | « La proposition n'a pas abouti. Réessaie dans un moment. » |

**Accès** : réservé aux pilotes au début (secret `PILOTES`), ouvert à tous avec le budget de l'IA ([Préférences](module-preferences-specification.md), § 6 bis). En cas d'échec de l'enregistrement après « Remplacer » : « Enregistrement impossible pour l'instant. », dans le pied, au-dessus des boutons ; la proposition reste affichée.

**Fonction `proposer-strategie`** (Supabase, comme `lire-page-course`) : vérifie l'utilisateur connecté et la liste des pilotes ; envoie le contexte à l'IA (secret `ANTHROPIC_API_KEY`) ; rend `{ strategie: '…', boire_manger: '…' }`, que le site assemble sous les deux titres, et, dans la même réponse, le résumé pour le mode course (tronçons, eau, glucides, consigne : § 3.11) ; rien n'est rangé par la fonction. Réponses : 401 (pas connecté), 403 `{ code: 'reserve' }`, 502 `{ code: 'ia' }`.

**Données** : colonne `ravitaillements_km` (liste de nombres, 50 au plus) sur `courses`, évolution `044-ravitaillements.sql` ; la stratégie reste le champ texte `strategie`. Construit le 21 nov. 2026 : `composants/strategie.js` (contexte, appel, bouton), `supabase/functions/proposer-strategie`.

### 3.11 Mode course

**Principe** (4 déc. 2026) : en course, on ouvre le téléphone et on lit la stratégie d'un coup d'œil, sur **un seul écran, sans défilement, en gros**. Le texte de la stratégie (16) est trop long pour ça : il est **résumé une fois**, avant la course, en tronçons, rythme de boire et manger et une consigne, sans rien y ajouter ; le résumé est rangé avec la course. En course, plus rien n'est demandé au réseau.

**Préparer** (27 décembre 2026) : l'écran s'ouvre toujours aussitôt, **sans appel à l'IA**. D'où vient son résumé (`strategie_course`, évolution 057, avec l'empreinte du texte) :

| La stratégie | L'écran |
|---|---|
| Écrite par l'IA | Son résumé vient dans la même réponse (§ 3.10) et se range avec elle au toucher de « Remplacer » ou « Enregistrer » : l'écran est prêt, rien à demander |
| Écrite à la main, sans tronçons | « Préparer avec l'IA » à la place de l'écran (116) |
| Écrite à la main, avec ses tronçons (deux blocs « ## … · km A à B » au moins, avec leur passage visé) | L'écran, avec les tronçons du texte ; une ligne propose de le compléter (117) : eau, glucides, consigne |
| Modifiée depuis le résumé (empreinte différente) | L'écran d'avant, ou les tronçons du nouveau texte s'il en a ; une ligne propose de le mettre à jour (117) |

```
(116)  L'Hivernale des Templiers · Sub 2h10   (×)
       ─────────────────────────────────────────
                Ta stratégie n'a pas de tronçons
          Pour l'écran du jour J, il faut des tronçons, des temps
          de passage, quoi boire et manger. L'IA les tire de ton
          texte, sans rien y ajouter.
                    [ Préparer avec l'IA ]
                    Modifier ma stratégie

(117)  L'Hivernale des Templiers · Sub 2h10   (×)
       ─────────────────────────────────────────
       Ta stratégie a changé depuis.
       [ ⟳ Mettre à jour avec l'IA ]
       ─────────────────────────────────────────
       (61) chrono, puis l'écran habituel
```

| N° | Élément | Règle |
|---|---|---|
| 116 | Préparer avec l'IA | Aucun tronçon : ce qui manque, le bouton IA, et le lien « Modifier ma stratégie » (il ferme l'écran et ouvre la stratégie à l'écriture, 92). Touché : l'attente à la même place, « Préparation du mode course avec l'IA… », puis l'écran se dessine, sans aperçu ni « OK ». Un refus (IA du mois épuisée, compte réservé, panne, « Pas de tronçon trouvé dans ta stratégie : refais-la ou complète-la. ») s'écrit dessous, en Alerte |
| 117 | Mise à jour | Une ligne sous la barre : « Ta stratégie a changé depuis. » et « Mettre à jour avec l'IA », ou « Cet écran peut être complété. » et « Compléter avec l'IA ». L'écran reste lisible pendant l'attente, qui prend la place de la ligne. **Elle disparaît au top départ** (67) ; jamais dans la carte du jour J |

Au toucher de 116 ou 117, la fonction `proposer-strategie`, mode `resume`, reçoit le texte de la stratégie (et distance, objectif, heure, ravitaillements) ; le résumé est rangé avec la course. Il compte dans l'utilisation de l'IA ([Préférences](module-preferences-specification.md), § 6 bis) ; venu avec la stratégie, il est compris dans son appel.

**Sur la page de la course** (course à venir qui a une stratégie), dans Parcours : un seul bloc, la stratégie, ses actions **à droite de son titre**, ou dessous et à gauche si la place manque ; pas d'aperçu du mode course sur la page (l'écran se suffit, et le résumé ne se lit qu'en course). Règle : une action connue par son icône est un rond ; une action qui fait travailler l'IA le dit en toutes lettres (74).

```
Ordinateur
Stratégie de course     (74) [ ⟳ Refaire avec l'IA ]  (92) (✎)  (59) [ ⏱ Mode course ]
(73) Le texte de la stratégie, affiché directement ; une proposition (54) prend sa place le temps de choisir (§ 3.10)

Téléphone, trop étroit : les actions passent sous le titre, à gauche
Stratégie de course
(74) [ ⟳ Refaire avec l'IA ]  (92) (✎)  (59) [ ⏱ Mode course ]
(73) Le texte de la stratégie

À l'approche du jour J
Stratégie de course     (74) [ ⟳ Refaire avec l'IA ]  (92) (✎)  (59) [ ⏱ Mode course ]
(118) Prévision du jour J : 24° au départ. Ta stratégie ne la connaît pas encore.
(73) Le texte de la stratégie

Onglet Course
Météo
Prévue   24°   10 %   12 km/h
(119) Adapter ma stratégie ›
```

| N° | Élément | Contenu | Style |
|---|---|---|---|
| 74 | Refaire avec l'IA | À droite du titre « Stratégie de course » (16) quand une stratégie existe : ouvre la proposition (§ 3.10, 54, 55, 114, 115), à la place du texte : là où l'on vient de toucher. Sans stratégie, c'est « Proposer une stratégie avec l'IA » (53), sous le titre | Bouton IA commun ([design](design.md), § 11) : deux flèches en cercle, « Refaire avec l'IA », « IA » en Accent ; grisé sans distance ou sans format |
| 59 | Mode course | Après 74 et le crayon (92) : ouvre l'écran (60 à 68, 75 à 77), ou ce qui lui manque (116, 117) | Bouton commun, icône de chrono à gauche |
| 118 | La prévision et la stratégie | Sous le titre et ses actions, de **J-7** à la course, pour une stratégie écrite par l'IA et pas retouchée. Sans prévision connue : « Prévision du jour J : 24° au départ. Ta stratégie ne la connaît pas encore. » (« au plus chaud » sans heure de départ). Nettement changée (5° au départ ou au plus chaud, 40 points de pluie, 20 km/h de vent) : « La prévision a changé : 14° au départ (4° avant). » À jour : « Écrite avec la prévision du 4 nov. 2026. » Effacée tant qu'une proposition attend. Rien ne part seul : 74 refait la stratégie | Texte secondaire ; à jour, en Texte discret |
| 119 | Adapter ma stratégie | Sous la météo de l'onglet Course, quand 118 signale une prévision inconnue ou changée. Touché : l'onglet Parcours, la stratégie à l'écran, « Refaire avec l'IA » (74) prêt à être touché | Lien d'action, chevron |
| 73 | Texte de la stratégie | Le texte entier, affiché dès que Parcours est ouvert | Texte, sans cadre ni titre repliable : il est déjà dans une zone repliable |

La prévision connue de la stratégie (température au départ et au plus chaud, pluie, vent, date) est rangée avec son résumé (`strategie_course.meteo`), au toucher de « Remplacer ». Une stratégie écrite ou retouchée à la main n'a ni 118 ni 119, même résumée ensuite pour le mode course : le site ne pousse pas à remplacer le texte du coureur.

Retirés le 12 déc. 2026 : la carte Mode course (60'), son aperçu du résumé (70 à 72) et le bouton « Ouvrir le mode course » ; leurs numéros ne servent plus.

Course courue : le texte de la stratégie comme avant, sans action. Site partagé : le texte, sans action.

**Selon l'appareil** : sur téléphone (moins de 600 px ou écran tactile) l'écran s'ouvre en **pleine page** ; sur ordinateur, en **fenêtre de 390 px de large** (au plus 844 px de haut), centrée sur un fond assombri, avec la croix ou Échap.

**Le jour de la course** : dans En un coup d'œil, la carte « Prochaine course » devient **« C'est aujourd'hui »** et contient le mode course (60 à 67), sans bouton pour l'ouvrir ; un bouton « Plein écran » dans sa barre ouvre l'écran ci-dessous. Elle est mise au-dessus de la carte de la course, qui garde chrono, météo et « Ta course approche ». Sans aucun tronçon (ni résumé, ni dans le texte), la carte reste « Prochaine course ». Jamais sur un site partagé. La bascule « Jour J » ([spécification générale](specification-generale.md), § 5 ter) n'ouvre plus d'office la page de la course quand l'écran a ses tronçons : la carte est visible d'emblée, la ligne « Jour J » reste.

**Résumé** (rendu par l'IA, vérifié par la fonction ; en tronçons depuis le 20 déc. 2026) : jusqu'à 15 tronçons `{ du_km, au_km, temps_s (passage cumulé visé à la fin du tronçon, en secondes, ou rien), allure (« 5:00 », « 5:30/4:50 », « marche », 10 caractères au plus, ou vide) }`, tels que le texte de la stratégie les découpe (ses blocs « ## Montée · km 2,9 à 7,5 ») ; `eau_ml_h` (ou rien), `glucides`, `consigne`. Rien d'inventé ni calculé : les chiffres du texte. **Le texte fait foi** : à l'affichage, chaque bloc « ## … · km A à B » du texte redonne son passage visé (« passage visé : 1:56:40 ») et son allure (« 6:50 par km », « 5:30 à 6:00 par km »), qui remplacent ceux du résumé ; une allure absente du texte (« garde l'effort ») se déduit des deux passages (durée ÷ distance) et s'affiche précédée de « ≈ » (« ≈6:50 »). Un ancien résumé (ravitaillements et arrivée seulement) s'affiche lu en tronçons d'un passage au suivant, sans allure ; 117 propose de le compléter.

**L'écran** (plein écran, toujours en **Blanc et orange**, lisible en plein soleil, quel que soit le thème ; l'écran du téléphone reste allumé tant qu'il est ouvert). **Sobre** (20 déc. 2026) : les éléments du site, le chrono seul en grands chiffres, la ligne en cours seule en Accent ; tous les tronçons visibles, sans défilement :

```
┌──────────────────────────────────────────┐
│ (60) L'Hivernale des Templiers · Sub 2h10 (×) │
│ (61) 1:12:17  En course          10 h 12 │
│ (75) Tronçon 3 · fin dans 10 min · 1 min de retard │
├──────────────────────────────────────────┤
│ (76) N°  Km              Passage  Allure │
│ (77) ✓   0 → 2,9           14:30   5:00  │  fini : estompé, ✓ à la place du numéro
│      ✓   2,9 → 7,5 💧      55:54   9:00  │  goutte : ravitaillement en fin de tronçon
│ ▌    3   7,5 → 12,1      1:21:58   5:40  │  en cours : liseré, chiffres en Accent
│      4   12,1 → 15,5 💧  1:38:25   4:50  │
│      5   15,5 → 16,9     1:45:27  5:30/4:50 │
│      6   16,9 → 17,9     1:54:27  marche │
├──────────────────────────────────────────┤
│ (65) 💧 500 ml/h · 30 g toutes les 30 min │
│ (66) « Marche dès que la pente dépasse 15 % » │
│ (67) [ Top départ ]                      │
└──────────────────────────────────────────┘
```

| N° | Élément | Règle |
|---|---|---|
| 60 | Barre | Nom de la course, objectif (Accent), croix (ou Échap) qui ramène à la page de la course |
| 61 | Chrono et heure | Sur une ligne : temps de course depuis le **top départ** (67), sinon depuis le départ prévu ; avant le départ, « −0:12:30 · Avant le départ » ; l'heure qu'il est, à droite. Le chrono seul en grands chiffres (Space Mono, 2 rem, hors échelle) ; « En course » en libellé, l'heure en Texte discret |
| 75 | Où j'en suis | « Tronçon 3 · fin dans 10 min » (ou « fin visée il y a 3 min »), puis l'écart au dernier tronçon fini : « 1 min d'avance » (Texte) ou « 3 min de retard » (Alerte) ; avant le départ « Départ à 9 h » ; tout fini : « Arrivée » |
| 76 | En-têtes | N°, Km, Passage, Allure | Libellé |
| 77 | Tronçons | Tous, une ligne chacun (48 px jusqu'à 8 tronçons, plus serrés au-delà, au moins 36 px) : numéro, « 7,5 → 12,1 » et une goutte quand un ravitaillement (F57) tombe en fin de tronçon (à 300 m près), le passage visé (« 14:30 » sous l'heure, « 1:21:58 » au-delà), l'allure. **Toucher** = « tronçon fini » (l'heure est retenue, retoucher l'annule) ; finis : estompés, ✓ à la place du numéro. **En cours** : celui qui suit le dernier tronçon fini ; sans toucher, d'après le temps de course (le premier dont le passage visé est à venir) ; liseré et chiffres en Accent, fond Accent très léger. Lignes séparées d'un filet (Bordure), chiffres en Space Mono |
| 65 | Boire et manger | Une ligne : goutte, eau par heure · glucides |
| 66 | Consigne | Une phrase, Texte discret, italique |
| 67 | Top départ | Bouton principal ; touché, le chrono part de maintenant et les tronçons finis sont remis à zéro ; ensuite « Parti à 9 h 02 » et le lien « Refaire le top départ » (avec confirmation) |
| 68 | Hors ligne | Tout est déjà sur l'appareil : chrono, tronçons finis et top départ marchent sans réseau (`mrt-top-<course>`, `mrt-troncons-<course>`) |

**Tes passages sont gardés avec la course** (28 décembre 2026) : le jour de la course, chaque tronçon touché range son temps de passage (kilomètre, temps depuis le départ, temps visé) dans `bilans_course`, deux secondes après le dernier toucher ou à la fermeture de l'écran ; retoucher l'annule là aussi. Hors réseau, ils attendent sur l'appareil et partent à l'ouverture de la page de la course. Seuls comptent ceux touchés le jour de la course : un essai la veille ne laisse rien. Un tronçon touché en retard (moins de 2 min au km jusqu'au suivant) est écarté, pas corrigé. Ils servent au bilan (§ 3.8) ; la page ne les affiche pas.

Retirés le 20 déc. 2026 : l'encadré du prochain passage (62), l'écart dans cet encadré (63) et la liste des passages (64), remplacés par 75 et 77.

### 3.12 Proposer un objectif

**Principe** : dans la fiche d'une course **à venir**, un bouton propose un temps à viser, en trois niveaux. C'est un calcul, pas une IA : le même coureur et la même course donnent toujours le même temps, d'où l'absence de bouton pour le refaire. Il est refait à chaque ouverture. Ouvert à tous les comptes ; rien n'est rangé en base.

```
OBJECTIF
[ Temps précis        ▾ ] [ 06:30:00 ]  (59) [ Proposer un objectif ]

┌ (60) Proposer un objectif ─────────── (✕) ┐
│ (61) (Assuré) (● Réaliste) (Ambitieux)     │
│ (62) 06:10:00                              │
│      8:13 /km · 5:36 /km-effort            │
│ (63) D'après ton 10 km du 15 oct. 2026     │
│      (00:50:00), prolongé sur 45 km et     │
│      2 100 m D+, soit 66 km-effort.        │
│      Réaliste reprend ce temps tel quel.   │
│ ────────────────────────────────────────── │
│ (64) Sans tracé, ce temps s'appuie sur la  │
│      distance et le D+ saisis : un tracé   │
│      donnerait ceux du parcours.           │
│      [ Importer un tracé ]                 │
├────────────────────────────────────────────┤
│ (65) [ Ajouter à l'objectif ]              │
└────────────────────────────────────────────┘
```

Téléphone : la liste, la durée, puis (59) l'un sous l'autre ; la fenêtre glisse du bas.

| N° | Élément | Règle | Style |
|---|---|---|---|
| F59 | Proposer un objectif | À droite de l'Objectif (de la durée quand elle est affichée) ; grisé sans type ni distance ; absent pour une course courue | Bouton Secondaire |
| F60 | Fenêtre | Croix, Échap, toucher à côté ou retour : elle se ferme seule, la fiche reste, rien n'est ajouté. Pendant la lecture : les trois traits et « Calcul en cours… » ([Design](design.md), § 1) | Petite feuille |
| F61 | Niveau | Assuré, **Réaliste** (choisi d'office), Ambitieux ; le temps change aussitôt | Pastille |
| F62 | Temps | `hh:mm:ss`, arrondi à la minute sur route, à 5 min en trail ; dessous l'allure au km et, en trail avec D+, au km-effort | Space Mono gras, Titre, Accent ; allures en Petit, Texte discret |
| F63 | Explication | Deux phrases : d'où vient le temps, ce que fait le niveau | Texte |
| F64 | Tracé manquant | Trail sans tracé seulement (sur route, le D+ n'entre pas dans le calcul) | Second, Texte discret ; bouton Secondaire |
| F65 | Ajouter à l'objectif | Met « Moins de… (Sub) » et le temps dans la fiche, sans toucher aux précisions ; « Enregistrer » de la fiche range la course | Bouton Principal |

**Calcul**

1. **Référence** : la même que les temps estimés de Mes stats ([Mes stats](module-stats-specification.md), § 3.2) : le meilleur effort des 6 derniers mois, sinon le repère de Mon profil, et l'exposant du coureur (1,06 par défaut).
2. **Distance** : celle de la course sur route ; en trail, le **km-effort** (distance + D+ ÷ 100). D+ vide : compté 0 et signalé, « (D+ non renseigné) ».
3. **Trails comparables** (trail seulement) : ceux du Palmarès au même format, ou à ± 30 % de la distance, des 24 derniers mois, 5 au plus. Pour chacun, temps réel ÷ temps que ce calcul donnait **à la date de la course** ; la moyenne corrige le temps, bornée entre 0,9 et 1,5. Ignorés : un trail sans D+, abandonné, ou sans effort retenu dans les 6 mois qui le précèdent.
4. **Niveau** :

| Niveau | Route | Trail |
|---|---|---|
| Assuré | + 5 % | + 10 % |
| Réaliste | temps calculé | temps calculé |
| Ambitieux | − 3 % | − 5 % |

Ces écarts sont un choix du projet, à ajuster à l'usage. Le temps vaut pour la forme d'aujourd'hui : aucun progrès n'est supposé d'ici la course. Il est moins sûr quand la course est bien plus longue que l'effort de référence.

**Importer un tracé** (F64) : choisir un fichier remplit distance, D+ et D− dans la fiche, comme dans Parcours ; le calcul se refait dans la fenêtre et la mention disparaît. Fichier refusé : la raison s'affiche sous le bouton. Plusieurs tracés dans le fichier : la fenêtre laisse choisir dans Parcours, puis revient.

**Explication (F63)**

- Première phrase : « D'après ton 10 km du 15 oct. 2026 (00:50:00) », « D'après Semi de San Sebastián, 01:56:05, le 4 oct. 2026 », « D'après ton repère de Mon profil : 10 km en 00:50:00 » ou « D'après ta VMA de Mon profil (15,0 km/h) » ; puis « , prolongé sur 45 km et 2 100 m D+, soit 66 km-effort » (absent quand la course a déjà la distance de l'effort) ; puis « , et corrigé d'après ton trail comparable » (ou « tes 3 trails comparables »).
- Seconde phrase : « Assuré ajoute 10 % de marge à ce temps. », « Réaliste reprend ce temps tel quel. » ou « Ambitieux retire 5 % à ce temps. »

**Messages**, sans le bouton (65)

- Ni effort ni repère : « Renseigne ta VMA dans Mon profil. » et le lien « Mon profil » (après une saisie, la question habituelle avant de quitter la fiche).
- Panne : « Calcul impossible pour l'instant. Réessaie dans un moment. »

## 4. Données d'une course

| Groupe | Champs | Sert à |
| --- | --- | --- |
| Identité | Course, parcours, lien officiel, lieu, coordonnées (latitude, longitude) | Affichage, météo, lien du lieu |
| Tracé | Fichier GPX | Carte, profil altimétrique, téléchargement |
| Date | Jour et heure de départ | Comptes à rebours, météo, ordre de la saison |
| Profil | Distance, D+, D−, route ou trail, label et index UTMB | Graphique de difficulté, badges |
| Place dans le plan | Statut, rôle, état, groupe d'options ([modèle de données](modele-donnees.md), § 4.1) | Rendu de l'étape |
| Inscription | Inscrit, numéro, prix, ouverture des inscriptions | Ligne Inscription de la fiche (12), dépliable |
| Préparation | Temps cible, rôle, enchaînement, stratégie, logistique | Cellules de l'étape |
| Ravitaillements | Kilomètres des ravitaillements ; lieu, services (Eau, Solide), arrêt et barrière de chacun ; barrière de l'arrivée, glucides et eau par heure | Page (56, 78 à 101) ; les kilomètres seuls : stratégie proposée (§ 3.10) |
| Stratégie de course | Points de passage (distance, temps visé), objectifs chiffrés, lien des résultats en direct | Suivi en course |
| Résultat | Temps réalisé | Comparaison à l'objectif ; plus tard, Palmarès |
| Après la course (`bilans_course`, à part, jamais partagé ; évolution 078) | Ressenti, passages du mode course, bilan, questions et réponses | Ton ressenti et le bilan (§ 3.8) |

Cette liste vit dans Supabase, une par utilisateur ; elle ne contient ni réservation ni donnée personnelle de tiers.

## 5. Briques dynamiques

### 5.1 Comptes à rebours

- Quatre cases (jours, heures, minutes, secondes : `25 j` `23 h` `00 min` `00 s`), sur chaque étape de la saison (sauf les options d'un groupe) et dans la tête de la page de la course (§ 3.4), sans cadre ni libellé ; chiffres en Accent, unités en Texte discret. **Jamais de zéro en tête** : le dernier jour, `2 h` `59 min` `57 s`, puis `30 min` `05 s` ; après la première case, deux chiffres. Sur une carte : les jours seuls, puis les heures et les minutes le dernier jour. Mise à jour chaque seconde, un seul minuteur pour toute la page.
- Le temps restant est le temps réel jusqu'au départ : un changement d'heure (été, hiver) d'ici là est compté.
- Date approximative (mois seul) : jusqu'au 1er du mois, à minuit, pour une course Confirmée ; pas de compte à rebours pour une option. Pendant ce mois, « Ce mois-ci » : la course est à venir jusqu'au dernier jour (`mrtDernierJour`, `donnees.js`), sur les cartes, sur sa page, dans l'en-tête et à l'accueil ; « Course courue » et « Saisir ton résultat » le mois d'après.
- L'heure de départ est saisie en heure locale de la course, sans fuseau ; elle est lue dans le fuseau du navigateur. Correct tant que la course et le coureur sont dans le même fuseau (France, Espagne, Italie). Une course dans un autre fuseau demandera de préciser le fuseau (à traiter le moment venu).
- Le jour de la course, une fois le départ passé, le coureur court encore : « Départ donné à 9 h » jusqu'au soir, sur les cartes et sur la page de la course ; « Aujourd'hui » si l'heure est inconnue ; rien à côté du titre de Mon plan, dont la phrase le dit déjà (« C'est aujourd'hui : départ à 9 h. »). « Course courue » à partir du lendemain.

### 5.2 Graphique de difficulté

Il montre la montée en difficulté jusqu'à l'objectif : chaque course est placée selon sa date et son **km-effort**, la mesure normée de la [spécification générale](specification-generale.md) (§ 12 bis : distance + D+/100, sans le D−). Un graphique fonctionnel : axes gradués, chiffres lisibles, aucune décoration.

- **Place** : en haut de la page Objectif, au-dessus de la saison, dans son cadre ; titre repliable « Évolution de l’effort » (déroulé commun), **toujours fermé à l'ouverture de la page** : l'ouvrir ne se retient pas, il est refermé à chaque chargement. Même dessin que le graphique de progression du Palmarès (§ 12 de sa spécification).
- **Courses montrées** : celles de la saison (étapes, options d'un groupe, objectif), de la date du jour à la dernière. Ni courues, ni abandonnées, ni repérée. Une course sans distance n'a pas de point ; elle reste dans le tableau des chiffres, avec « — ».
- **Période** : règle commune à tous les comptes : de la date du jour jusqu'à la dernière course du plan (une date au mois seul compte jusqu'à la fin du mois). Pas de trait « aujourd'hui » : il serait sur le bord gauche.
- **Signes** : trois, en Accent : un **point plein** pour une course de préparation, un **point à contour** (centre Surface) pour une course en option, un **losange** pour un objectif (principal ou intermédiaire, sans distinction). Une légende (17) les nomme. Pas de trait de période : une date au mois seul place le point au milieu du mois.
- **Pas d'étiquettes** sur le graphique (illisibles) : le nom est dans la bulle.
- **Affiché dès qu'il y a au moins une course** à placer (règle de l'affichage automatique) ; sinon, rien.

Plan de page (ordinateur) :

```
┌──────────────────────────────────────────────────────────────┐
│ (1) ▾ Évolution de l’effort                                     │
│                                                              │
│ (2) km-effort                                                │
│ 100 ┤ (15) ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄  │
│  80 ┤                    ┆                   ○ (5)  ◆ (6)    │
│  60 ┤                    ┆       ◇ (12)  ○        ╱ Trail des │
│  40 ┤                    ┆      ╱          ╌╌(7)╌╱  Crêtes·95 │
│  20 ┤        ● (3)       ┆ ●───●──────────────╱  (14)        │
│     ┤                    ┆(4)                                 │
│   0 ┼────┬────┬────┬────┬┆───┬────┬────┬────┬────┬────┬───   │
│ (8)   janv.     avr.     ┆oct.     janv. 27  avr.   juil.    │
│                     (9) aujourd'hui                          │
│                                                              │
│ (16) km-effort = distance (km) + D+ (m) ÷ 100 …              │
└──────────────────────────────────────────────────────────────┘
(11) bulle au survol ou au toucher :
     66,0 km-effort
     Trail des Gorges · 7 mars 2027 · 45 km · 2 100 m D+
```

Téléphone : même ordre, le graphique occupe toute la largeur du cadre ; les étiquettes (14) sont masquées, la bulle les remplace. N° 13 : retiré (galet des Running Stones abandonné).

| N° | Élément | Exemple | Place | Style |
| --- | --- | --- | --- | --- |
| 1 | Titre repliable | ▾ Évolution de l’effort | En haut du cadre | Titre repliable commun (design § 1) : chevron Texte discret, Space Grotesk 0,85 rem, 600, Texte ; le même que Progression (Palmarès) et les textes d'une course |
| 2 | Axe vertical | km-effort · 0 20 40… | À gauche | Libellé ; graduations en Space Mono 0,7 rem, Texte discret ; pas de 20, jusqu'au multiple de 20 au-dessus du plus grand km-effort |
| 3 | (retiré) | — | — | Les courses courues ne sont plus montrées (la période commence aujourd'hui) |
| 4 | Course de préparation | Trail du Lac | À sa date | Point plein, Accent, confirmée ou non ; les étapes confirmées sont reliées dans l'ordre par une ligne fine (1 px), Texte discret estompé, comme au Palmarès |
| 5 | Course en option | Trail des Cimes | À sa date | Point à contour Accent, non relié |
| 6 | Objectif | Trail des Crêtes | À sa date | Losange plein, Accent, un Objectif |
| 7 | Date au mois seul | Trail de la Forêt (juillet 2027) | Milieu du mois | Même point que les autres, sans trait |
| 8 | Axe du temps | janv. 26 · mars · mai | En bas | Une coche par mois ; la date écrite au pas le plus fin qui tient dans la largeur (chaque mois, tous les 2, 3, 6 ou 12 mois, calé sur janvier ; par exemple tous les 2 mois sur ordinateur, tous les 6 sur téléphone) ; l'année sur janvier et sur le premier repère (« janv. 27 ») ; Space Mono 0,7 rem, Texte discret |
| 9 | (retiré) | — | — | L'axe commence aujourd'hui |
| 10 | (retiré) | — | — | Le tableau des chiffres est remplacé par la définition (16) |
| 11 | Bulle | Trail des Gorges · 7 mars 2027… | Au-dessus du point, centrée ; près d'un bord, elle se décale pour rester entière dans le graphique | Survol (souris), toucher ou clavier ; cadre Surface, km-effort en Space Mono ; une seule à la fois ; toucher ailleurs la ferme |
| 12 | (retiré) | — | — | Un seul rôle Objectif, un seul losange (6) |
| 14 | (retiré) | — | — | Les étiquettes sont supprimées (illisibles) ; la bulle (11) donne le nom |
| 15 | Quadrillage | — | Derrière les points | Une ligne fine (Bordure) par graduation |
| 16 | Définition | L'effort d'une course se mesure ici en **km-effort**, la mesure normée de l'ITRA (association internationale du trail). Le principe : on ajoute au kilométrage l'effort de la montée, 100 m de dénivelé positif comptant pour 1 km de plus. Un trail de 40 km avec 2 000 m de D+ pèse donc comme une course de 60 km à plat. La descente n'est pas comptée. | Sous la légende, sans filet | Explication : 0,75 rem, italique, Texte discret ; la formule en Texte, 600 |
| 17 | Légende | ● Course de préparation · ○ Course en option · ◆ Objectif | Sous le graphique, avant la définition | 0,75 rem, Texte discret ; signes en Accent |

- **Ligne** : elle relie les étapes confirmées et l'objectif, dans l'ordre des dates (une confirmée au mois seul, par le milieu de son mois) ; options et options restent hors de la ligne.
- **Toucher un point** : la bulle s'ouvre ; le nom dans la bulle ouvre la page de la course.
- **Accessibilité** : chaque point est un bouton, nommé (« Trail des Gorges, 66,0 km-effort »), atteignable au clavier.
- **Fait main en SVG**, sans bibliothèque ; toutes les couleurs par leurs rôles (design § 2), donc juste dans tous les thèmes.

### 5.3 Suivi en course

S'active pour toute course qui a une stratégie de passage. Il sert à suivre une course en direct, à partir des temps lus sur la page officielle des résultats.

- **Une carte par point de passage** : distance, temps visé, champ de saisie du temps réel.
- **Saisie** : formats `mm:ss` ou `h:mm:ss`, ou chiffres seuls de 3 à 6 caractères lus par la droite (`2629` = 26:29, `14425` = 1:44:25), car le clavier numérique des téléphones n'a pas de « : ». Le temps est remis au format horloge à la validation.
- **Pour chaque point saisi** : écart au temps visé (en avance ou en retard) et allure moyenne du tronçon.
- **Projection d'arrivée** : temps visé à l'arrivée + écart constaté au dernier point saisi. Une fois l'arrivée saisie, le temps réel remplace la projection.
- **Jauge** : barre de progression entre deux bornes, avec les objectifs chiffrés marqués dessus (par exemple cible, objectif phare, record personnel).
- **Message** : situe la projection par rapport aux objectifs.
- **Mémoire** : les temps saisis sont gardés dans le navigateur, sur l'appareil utilisé ; rien n'est envoyé ailleurs.
- **Lien** vers la page officielle des résultats en direct.

Aucune lecture automatique des résultats officiels : les sites de chronométrage n'offrent pas d'accès public connu, d'où la saisie manuelle.

### 5.4 Météo du jour J

Un seul composant, à deux places : la carte **Prochaine course** d'En un coup d'œil ([spécification générale](specification-generale.md), § 5 bis, n° 21 à 25 et 36 ; **à partir de J-15 seulement**, la prévision : avant, « D'habitude » reste sur la page de la course, décidé le 12 déc. 2026) et la **page de la course**, dans le volet Course (75) ; un toucher l'y déplie en heure par heure sur la durée prévue (décidé le 28 nov. 2026). Le jour J, elle est ouverte d'office (§ 5 ter de la spécification générale). **Construite** (`composants/meteo.js`). **Place** (29 nov. 2026) : sans titre, aux deux places : dans la carte d'En un coup d'œil, une **tuile** (cadre fin) sous les chiffres de la course, sans le mot « Prévue » : le ciel en grande icône et la température en grand, puis ressenti, pluie et vent ; « Au sommet » et la tendance dessous ; toute la tuile ouvre meteoblue (flèche ↗), sans rond ; sur la page de la course, une case « Météo » du volet Course (§ 3.4, n° 75). Ordre : la ligne principale (« Prévue » ou « D'habitude »), « Au sommet », puis la tendance ; dans la fiche, « Heure par heure » (repliée, une ligne par heure de la durée prévue : heure, icône du ciel, température, pluie, vent) vient en dernier. Dans la fiche, toutes ces lignes sont séparées du même interligne (0,3 rem), « Heure par heure » compris (son toucher déborde sans grandir la ligne). Le rond des prévisions détaillées est à droite de la fiche, sans grandir la ligne.

- **Conditions** : une course à venir, datée au jour (pas « mois seulement »), avec un lieu. Sans heure de départ : la journée (« Météo du jour », températures mini et maxi). Sans lieu : rien, pas de trou.
- **Position** : celle du lieu saisi (Photon, première réponse), cherchée une seule fois, à la première page qui en a besoin (page de la course, tuile d'En un coup d'œil, Logistique), puis rangée avec la course. Ville saisie ou changée : la météo suit à l'enregistrement, sans recharger. Ville introuvable ou recherche en panne : rien, pas de trou ; en panne, redemandée à la visite suivante. Elle se vérifie en touchant le lieu (33), qui ouvre la carte. Sur un espace partagé, aucune recherche : la météo n'y est que si la position est déjà rangée.
- **Source** : Open-Meteo, gratuit, sans clé : prévision (modèle européen ECMWF quand il couvre l'échéance) et archives (réanalyse ERA5, depuis 1940).
- **D'habitude** (23) : **soit la prévision, soit « D'habitude »** (29 nov. 2026) : affiché tant qu'il n'y a pas de prévision (avant J-15, ou si la prévision manque). Les 10 dernières années complètes, à la même date à trois jours près (70 jours), à l'heure du départ : « 1° à 9° » (températures entre le 10e et le 90e centile), pluie « 3 jours sur 10 » (jours avec au moins 1 mm sur la durée prévue), vent moyen. Ces chiffres ne changent pas : calculés une fois, gardés sur l'appareil (`mrt-meteo-hab`, par course, date et coordonnées) ; recalculés si la date ou le lieu changent.
- **Prévue** (22) : à partir de **J-15** (horizon du service). Le ciel en icône (son nom au survol et pour les lecteurs d'écran), température et ressentie (si elle diffère) à l'heure du départ, plus forte probabilité de pluie sur la durée prévue, vent moyen, et les rafales quand elles dépassent le vent de plus de 10 km/h. Sans heure de départ : la journée (températures mini et maxi, vent moyen).
- **Durée prévue** : l'objectif quand c'est un temps (« 02:45:00 », « Sub 02:30:00 ») ; sinon l'heure du départ seule.
- **Au sommet** (25) : pour une course avec tracé GPX dont le point le plus haut dépasse le départ de 300 m ou plus : « Au sommet (2 100 m) », température et vent prévus (ou d'habitude avant J-15) à ce point et à cette altitude, à l'heure du départ. Le point le plus haut est lu une fois dans le tracé et gardé sur l'appareil.
- **À chaque passage** : dans le tableau des ravitaillements (n° 98), ciel, température et pluie à l'heure et à l'altitude du passage, de J-15 à la course ; le lieu vient du tracé.
- **Fiabilité** (24), en Texte discret : de J-15 à J-8 seulement, « Tendance à 12 jours, encore incertaine » ; ensuite, rien (plus d'heure de mise à jour).
- **Icônes** (29 nov. 2026) : dessinées, en Texte discret, à la place des mots : ciel (soleil, éclaircies, nuage, brouillard, pluie, neige, orage), goutte pour la pluie (probabilité, ou « 3 jours sur 10 »), vent ; « rafales 45 » et « (ressenti 0°) » en Texte discret.
- **Prévisions détaillées** : sur la page de la course, un rond (nuage dessiné) à droite de la ligne principale ; sur la carte d'En un coup d'œil, la tuile entière ; ouvre la semaine de meteoblue, dans un nouvel onglet, sur la page de la ville (« Le Touquet-Paris-Plage »). La ville est cherchée d'après son nom (Open-Meteo, sans le département entre parenthèses ni ce qui suit une virgule), une seule fois, puis gardée sur l'appareil (`mrt-meteo-ville`) ; elle convient à moins de 20 km du départ, pour écarter les homonymes. Pas trouvée : le point du départ, que meteoblue nomme par ses coordonnées.
- **Mise en cache** : prévision gardée 15 minutes ; d'habitude, voir plus haut.
- **Après la course** : plus de météo, ni sur En un coup d'œil ni sur la page de la course.
- **Attente** ([design](design.md), § 1) : à la première lecture, les trois traits à droite du libellé « Météo » (page de la course) ; dans le cadre de la tuile, « Chargement de la météo… » et les traits (En un coup d'œil). Rien si la météo est déjà gardée.
- **Erreur** : « Météo indisponible pour l'instant » (« D'habitude » reste s'il est déjà gardé).
- **La stratégie** en tient compte (§ 3.10), et la prévision du jour J propose de la refaire (118, 119).
- **Site partagé** : affichée (rien de personnel).

### 5.5 Badges UTMB

Pour les courses labellisées : catégorie et index UTMB, affichés dans le titre de la page de la course.

## 6. Téléphone

- Saison : ordre des éléments au § 3.1.
- Page d'une course : plan du § 3.4, en modale plein écran ; la tête, les onglets et l'objectif dans le premier écran ; les cases sur deux colonnes.
- Les cartes du suivi en course passent sur deux colonnes ; les libellés secondaires de la jauge sont masqués pour éviter les chevauchements.
- Les champs de saisie ouvrent le clavier numérique.

## 7. Hors périmètre du module

- **Courses à surveiller** : module séparé (jalon 2).
- **Résultats et historique** : module Palmarès.

## 8. Critères d'acceptation (proposés, à valider)

- [ ] La page affiche la saison et la page de chaque course des deux profils pilotes depuis leur liste de courses, sans contenu écrit en dur dans la page.
- [ ] Les cinq statuts sont rendus comme décrit au § 3.3.
- [ ] Le graphique de difficulté est calculé depuis la même liste de courses, pour les deux profils.
- [ ] Le suivi en course et la météo s'activent dès qu'une course a les données nécessaires.
- [ ] La page fonctionne sur ordinateur et sur iPhone, dans les deux thèmes.
- [ ] L'en-tête est conforme au chapitre 4 de la spécification générale.

## 9. Questions ouvertes

- [x] Ordre des cellules : identique pour tous, fixé par la page d'une course (§ 3.4) (décidé le 23 oct. 2026).
- [x] Course passée : elle quitte la saison et rejoint le Palmarès (décidé le 19 oct. 2026).
- [x] Course à choisir : une liste dans l'étape, une ligne par option ; chacune ouvre sa page. Le comparatif viendra du graphique de difficulté (décidé le 23 oct. 2026).
- [x] Détail d'une course : une page dédiée par course plutôt qu'une étape dépliée ou une fenêtre ; icône ↗ pour le site officiel (décidé le 23 oct. 2026).
- [x] Inscriptions fermées (ou complet) sans être inscrit : pas de cinquième état, pas de champ de plus (décidé le 28 oct. 2026).
- [x] Groupe d'options : créé dans le formulaire ; option retenue depuis sa page, les autres passent Repérée ; rôles différents listés ; une seule option reste un groupe (décidé le 24 oct. 2026).
- [x] Choix de la course de l'en-tête (cap) : dans les Préférences et depuis la page d'une course, pas depuis la saison (décidé le 28 oct. 2026 ; à construire).

## 10. Contrôles

Jeu d'essai, données fictives, à la date du 20 octobre 2026 à 10 h, heure de Paris. Thème Bleu et orange, aucun cap choisi. Ces courses :

| N° | Course · Parcours | Date, heure | Lieu · format | Distance, D+ | Statut, rôle, état | Groupe | Objectif | Inscription |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Trail du Lac · Le Tour du Lac | 15 nov. 2026, 9 h | Mont-Clair · Trail court | 24 km, 650 m | Confirmée, Préparatoire, À venir | — | 02:45:00 | Inscrit, n° 412, 32 € |
| 2 | Corrida de Noël | 13 déc. 2026, 18 h 30 | Ville-Haute · 10 km | 10 km, 40 m | Confirmée, Plaisir, À venir | — | Sub 45 min | Pas inscrit, ouverture le 1er nov. 2026 |
| 3 | Trail des Gorges | 7 mars 2027, 7 h 30 | Mont-Clair · Trail long | 45 km, 2 100 m, D− 2 100 m | Confirmée, Objectif (rangé en objectif intermédiaire, l'ancien rôle), À venir | — | 06:30:00 | Inscrit, n° 1287, 58 € |
| 4 | Trail des Cimes | 30 mai 2027 | Haut-Val · Trail long | 42 km, 2 500 m | Option, Préparatoire, À venir | Printemps 2027 | — | Pas inscrit, ouverture le 10 janv. 2027 |
| 5 | Ultra du Plateau · Le 55 | 26 juin 2027 | Plaine-Neuve · Trail long | 55 km, 2 800 m | Option, Préparatoire, À venir | Printemps 2027 | — | Pas inscrit, ouverture le 1er sept. 2026, site d'inscription connu |
| 6 | Trail de la Forêt | juillet 2027 (mois seul) | Bois-Joli · Trail court | 30 km, 1 200 m | Option, Préparatoire, À venir | — | — | Pas inscrit, ouverture inconnue |
| 7 | Trail des Crêtes | 28 août 2027, 5 h | Mont-Clair · Ultra-trail | 60 km, 3 500 m | Confirmée, Objectif, À venir | — | Finisher | Inscrit, n° 88 |
| 8 | Cross des Collines | 6 déc. 2026 | Ville-Haute · Trail découverte | 12 km, 300 m | Confirmée, Préparatoire, Abandonnée | — | — | — |
| 9 | Trail des Sommets | 10 sept. 2028 | Haut-Val · Ultra-trail | 80 km, 5 000 m | Repérée | — | — | — |
| 10 | Semi de San Sebastián | 4 oct. 2026 | Semi-marathon | 21,1 km | Confirmée, Préparatoire, Courue | — | — | — |

Trail des Gorges a aussi : rôle dans la préparation « Répétition générale du matériel et de la nutrition. », stratégie « Partir prudemment jusqu'au premier ravitaillement. », logistique « Navette depuis le stade à 6 h 30. », description « Boucle par les crêtes et les gorges. », site officiel, site d'inscription et résultats en direct. Corrida de Noël n'a que son site officiel.

Mode course (§ 3.11), Trail du Lac (15 nov. 2026, 9 h) avec une stratégie, ravitaillements km 7,5 et 15,5 ; fonction simulée qui rend 6 tronçons : 0 → 2,9 (14:30, 5:00), 2,9 → 7,5 (55:54, 9:00), 7,5 → 12,1 (1:21:58, 5:40), 12,1 → 15,5 (1:38:25, 4:50), 15,5 → 16,9 (1:45:27, 5:30/4:50), 16,9 → 17,9 (1:54:27, marche) ; 500 ml/h, « 30 g toutes les 30 min », « Marche dès que la pente dépasse 15 % » :

- Sans résumé ni tronçons dans le texte (390 px) : « Mode course » à droite du titre de la stratégie, ni carte ni aperçu, texte complet ; touché : « Ta stratégie n'a pas de tronçons » (116), aucun appel ; « Préparer avec l'IA » : l'attente (avec la croix), le texte part en mode `resume`, puis les six tronçons s'affichent ; le résumé est rangé avec son empreinte, sans « OK » ; un second toucher l'ouvre sans nouvel appel ni ligne (117). « Modifier ma stratégie » : l'écran se ferme, le texte s'ouvre à l'écriture, aucun appel.
- Trail des Gorges, stratégie proposée par l'IA avec deux tronçons, puis « Remplacer » : une seule écriture, la stratégie et son résumé ; « Mode course » s'ouvre complet, sans second appel.
- Tronçons dans le texte (le même que ci-dessous), sans résumé : les trois tronçons, « Cet écran peut être complété. », aucun appel ; résumé d'un autre texte : les mêmes, « Ta stratégie a changé depuis. ».
- Le texte fait foi (390 px) : trois blocs, résumé avec un passage faux (1:23:20 au lieu de 1:29:20) et une allure vide : « 1|0 → 3|21:00|7:00 », « 2|3 → 7|48:20|≈6:50 », « 3|7 → 13|1:29:20|6:50 ».
- Résumé à jour d'un seul tronçon : « Refaire avec l'IA » dit son nom, « IA » seul en Accent ; l'écran s'ouvre sans appel, un tronçon, eau et glucides entiers.
- Ordinateur (1280 px) : fenêtre de 390 px sur un fond assombri ; Échap la ferme avec son fond.
- Résumé fait d'après un autre texte, sans tronçons dans le nouveau : l'écran d'avant s'ouvre, aucun appel, « Ta stratégie a changé depuis. » (117), sans défilement ; « Top départ » : la ligne disparaît ; « Mettre à jour avec l'IA » : un appel, l'écran reste lisible, puis la ligne disparaît.
- IA du mois épuisée, sans résumé, « Préparer avec l'IA » touché : « Ton IA du mois est épuisée, elle revient le 1er déc. » sous la proposition, « Modifier ma stratégie » reste ; la croix ferme l'écran. Avec un ancien résumé (4 ravitaillements et arrivée) : il s'ouvre, lu en 4 tronçons (le 2e : « 6 → 12,5 », « 1:28:00 »), « Compléter avec l'IA ».
- Le 15 nov. (jour J, En un coup d'œil, 1200 px) : « C'est aujourd'hui » avec les 6 tronçons dans la carte, sans bouton ; « Plein écran » ouvre l'écran. La veille : « Prochaine course », sans mode course.
- Le 15 nov. à 10 h 27, sans top départ : fond blanc, sans défilement à 390 × 750, « 1:27:… EN COURSE », « Tronçon 4 · fin dans 11 min » (déduit du temps), en-têtes « N° Km Passage Allure », les 6 lignes (« 2 · 2,9 → 7,5 💧 · 55:54 · 9:00 », « 6 · 16,9 → 17,9 · 1:54:27 · marche »), une seule ligne en cours, « 500 ml/h · 30 g toutes les 30 min », la consigne.
- Les gouttes entières à 390 px. Toucher le tronçon 1 : fini (estompé, ✓ à la place du 1), le tronçon 2 en cours, « … · N min de retard ».
- « Top départ » : « 0:00:00 », plus aucun tronçon fini, « Parti à 10 h 27 ». La croix ferme l'écran, la page de la course reste.

Météo (§ 5.4), service simulé : Trail du Lac a des coordonnées et un tracé (point le plus haut à 1 450 m, départ à 900 m) ; Corrida de Noël n'a pas de coordonnées, et sa ville est introuvable.

- Le 20 oct. (26 j) : sur la page de la course, sans titre, « D'habitude 1° à 9° · 3 jours sur 10 · 15 km/h » puis « Au sommet (1 450 m) −5° à 3° » ; pas de « Prévue » ; un second affichage n'interroge pas les archives ; sur En un coup d'œil, pas de tuile (avant J-15).
- Le 31 oct. (15 j) : la tuile apparaît dans la carte d'En un coup d'œil, libellés en colonne ; « Prévue » remplace « D'habitude » (aucune archive lue), « Au sommet » prévu, « Tendance à 15 jours, encore incertaine » ; le rond mène à meteoblue (45.000N6.000E) ; le 9 nov. et le 14 nov. : la prévision seule, sans horodatage.
- Durée prévue de Trail du Lac : 2 h 45 (son objectif) ; la probabilité de pluie affichée est la plus forte entre 9 h et 11 h 45.
- Corrida de Noël : aucune ligne météo, ni sur sa page ni ailleurs. Service en erreur : « Météo indisponible pour l'instant », « D'habitude » gardé reste affiché.
- Course en « mois seulement » (Trail de la Forêt) : pas de météo.
- Trail du Lac sans coordonnées, le 9 nov. (une position par ville) : à la première ouverture de sa page, « Prévue », une seule recherche de « Mont-Clair » (la Logistique la partage), position rangée ; de même sur En un coup d'œil sans être passé par sa page. Lieu changé en « Ville-Haute » : la météo de Ville-Haute aussitôt ; lieu retiré : plus de case. Course sans lieu : pas de case, elle apparaît dès qu'une ville est enregistrée. Ville introuvable ou recherche en panne : ni case ni tuile, rien de rangé, pas d'erreur. Espace partagé : aucune recherche, aucune écriture.
- Trail du Lac à « Mont-Clair (62) » : le rond, puis la tuile d'En un coup d'œil, ouvrent la page meteoblue de la ville ; « Mont-Clair » est cherché une seule fois ; ni l'homonyme à 400 km, ni l'aéroport. Ville inconnue d'Open-Meteo : `45.000N6.000E`.
- Page du Trail du Lac, le 9 nov. : la case « Météo » juste avant « À propos », sans titre ; « Au sommet » juste sous la prévision, « Heure par heure » en dernier ; le même interligne entre toutes ces lignes ; « Heure par heure » repliée, trois lignes (9 h, 10 h, 11 h : la durée prévue de 2 h 45), chacune sur une ligne au téléphone ; un toucher la déplie ; le rond des prévisions détaillées à droite.

Résultats attendus, saison :

- Six étapes, dans cet ordre : Trail du Lac, Corrida de Noël, Trail des Gorges, Printemps 2027, Trail de la Forêt, Trail des Crêtes. Ni Cross des Collines (abandonnée), ni Trail des Sommets (repérée), ni Semi de San Sebastián (courue).
- En-tête : « Cap sur Trail des Crêtes » (et non Trail des Sommets, repérée) ; « 5 courses » D'ici là ; « prochaine course · Trail du Lac · J-26 ».
- Trail du Lac : rôle PRÉPARATOIRE ; compteur `26 j` (une heure de plus avec le passage à l'heure d'hiver, le 25 octobre) ; « Trail du Lac · Le Tour du Lac », sans lien vers le site officiel ; date 15 NOV. 2026 ; « Mont-Clair · Trail court » ; DISTANCE 24 km · 650 m D+ ; OBJECTIF 02:45:00 ; INSCRIPTION ● Inscrit · n° 412.
- Corrida de Noël : rôle PLAISIR ; compteur `54 j` ; DISTANCE 10 km · 40 m D+ ; OBJECTIF Sub 45 min ; INSCRIPTION ○ Ouvre le 1er nov. 2026.
- Trail des Gorges : rôle OBJECTIF INTERMÉDIAIRE en Accent, pastille pleine en Accent ; compteur `137 j` ; OBJECTIF 06:30:00.
- Printemps 2027 : une seule carte, en pointillé ; « Printemps 2027 », puis « 2 OPTIONS · PRÉPARATOIRE » ; Trail des Cimes (30 MAI 2027, INSCRIPTION ○ Ouvre le 10 janv. 2027), puis Ultra du Plateau · Le 55 (26 JUIN 2027, INSCRIPTION ● Inscription ouverte ↗, en Alerte) ; ni rôle, ni objectif, ni compteur pour les options.
- Trail des Cimes sorti du groupe (groupe vidé dans ses données) : la carte Printemps 2027 affiche « 1 option · Préparatoire », Trail des Cimes devient une option isolée, et l'en-tête affiche « 6 courses ».
- Trail de la Forêt : cadre en pointillé, pastille vide ; rôle PRÉPARATOIRE, sans le mot « Option » ; date JUILLET 2027 ; pas de compteur ; pas de ligne Objectif ; INSCRIPTION ○ Ouverture à renseigner.
- Trail des Crêtes : rôle OBJECTIF PRINCIPAL en Accent, cadre en Accent, pastille cerclée ; compteur `311 j` ; OBJECTIF Finisher ; INSCRIPTION ● Inscrit · n° 88.
- Une seconde plus tard, les secondes de chaque compteur sont passées à 59 (`25 j 23 h 59 min 59 s` pour Trail du Lac).
- Le 15 novembre 2026, Trail du Lac (départ à 9 h), sur sa carte puis sur sa page : à 6 h 00 min 03 s, `2 h 59 min` puis `2 h 59 min 57 s` ; à 8 h 29 min 55 s, `30 min` et `30 min 05 s` ; à 8 h 59 min 20 s, `40 s` ; à 9 h et à 14 h, « Départ donné à 9 h » ; sans heure de départ, « Aujourd'hui ».
- Toucher la carte du Trail du Lac ouvre sa page ; aucune carte ne porte de lien vers le site officiel ; toucher « Inscription ouverte ↗ » ouvre le site d'inscription de l'Ultra du Plateau.
- Toucher Trail des Cimes, dans la carte du groupe, ouvre la page de Trail des Cimes.
- « Courses courues · 7 », fermé, au-dessus du Trail du Lac ; un toucher l'ouvre : « Voir les 7 courses », puis 8 mars, 29 mars (🥇) et 4 oct. 2026, dans cet ordre ; toucher le Semi de San Sebastián ouvre sa page ; aller dans Toutes et revenir : toujours ouvert ; page rechargée : fermé ; « Voir les 7 courses » : Toutes, 7 courses, « Courses passées » ouvert.
- Trois courses courues : pas de lien ; aucune : pas de titre ; une repérée datée du 11 octobre 2026 n'y est pas. Des courues seulement : les trois lignes, puis « Aucune course à venir… ». À 360 et 390 px : noms entiers, rien ne dépasse, titre et lien touchables sur 44 px sans se recouvrir (contrôle « cheminCouru »).
- Trail du Lac au 1er octobre 2026, « seul le mois est connu » (on est le 20) : « Ce mois-ci » sur sa carte et sur sa page ; ni « Course courue », ni « Saisir ton résultat ».
- Téléphone : sur chaque carte, le statut et le rôle à gauche alignés sur le compteur à droite (sur deux lignes au besoin), la date dessous à droite, un interligne, puis le nom ; rien ne dépasse de l'écran.
- Trail de la Forêt (sans compteur) : la date JUILLET 2027 en haut à droite, face au rôle.
- Trail du Lac avec le parcours « Le Grand Tour du Lac de Mont-Clair », sur téléphone : « Trail du Lac » puis, à la ligne, le parcours, sans le point.
- Trail de la Forêt passé en Confirmée : compteur `253 j`, jusqu'au 1er juillet 2027 à minuit.
- Thème changé : seules les couleurs changent.

Résultats attendus, graphique de difficulté :

- Cadre « Évolution de l’effort » toujours fermé à l'ouverture de la page (même après l'avoir ouvert puis rechargé), au-dessus de la saison ; ouvert : axe de 0 à 100, graduations 0, 20, 40, 60, 80, 100 ; période du 20 oct. 2026 (jour du jeu d'essai) au 28 août 2027.
- 7 courses, aucune courue : Trail du Lac 30,5, Corrida de Noël 10,4, Trail des Cimes 67,0, Ultra du Plateau · Le 55 83,0 et Trail de la Forêt 42,0 (trait pointillé sur juillet 2027), Trail du Lac et Corrida de Noël en point plein ; Trail des Cimes, Ultra du Plateau et Trail de la Forêt en point à contour (options) ; Trail des Gorges 66,0 et Trail des Crêtes 95,0 en losange. Ni étiquettes, ni trait « aujourd'hui », ni trait de période.
- La ligne relie, dans l'ordre, Trail du Lac, Corrida de Noël, Trail des Gorges, Trail des Crêtes.
- Trail des Gorges : 66,0, et non 76,5 (le D− n'est pas compté).
- Téléphone (320, 390 et 393 px), chaque point touché : sa bulle est entière à l'écran et la page garde sa largeur.
- Survol de Trail des Gorges : bulle « 66,0 km-effort », « Trail des Gorges · 7 mars 2027 · 45 km · 2 100 m D+ » ; le nom ouvre sa page.
- Sous le graphique, la légende (« Course », « Course en option », « Objectif »), puis la définition (16), sans filet, en italique, qui cite l'ITRA et donne l'exemple 40 km + 2 000 m de D+ = 60 km-effort. Ligne entre les étapes fine et discrète.
- Cadre ouvert puis page rechargée : refermé. Téléphone : pas d'étiquettes, rien ne dépasse.

Résultats attendus, page d'une course :

- Trail des Gorges, la tête : « Trail des Gorges », « dim. 7 mars 2027 · 7 h 30 », « Mont-Clair » (lien vers OpenStreetMap, nouvel onglet), `137 j` `22 h` `30 min` `00 s` ; ni Résultats en direct (pas le jour J). La date touchée : un fichier `.ics`, le 7 mars 2027 à 7 h 30, à Mont-Clair, et la page reste ouverte ; au doigt, la date et le lieu font 44 px chacun, sans se recouvrir. Trail de la Forêt (mois seul) et une course courue : la date n'est qu'un texte.
- Trail des Gorges, trois onglets, Course ouvert ; ses cases, sans rien déplier : Objectif « 06:30:00 », « Sous 6 h 45 dans tous les cas. » ; Distance « 45 km », « Trail long » ; Dénivelé « 2 100 m D+ », « 2 100 m D− » ; Ma saison « Étape 3 sur 6 », « Objectif, confirmée » ; Inscription ● « Inscrit · n° 1287 », « Dossard 58 € », « Site d'inscription ↗ » ; À propos : la description, « Site officiel ↗ ». L'état du dossard n'est écrit qu'une fois sur la page ; ni rubrique Préparation, ni phases, ni avis, même ouverte par un ancien lien en `#preparation`.
- Onglets, 390 et 1 200 px : aucun crayon ; « Modifier la course », à l'écran à toute hauteur de page dans les trois volets, liste Épreuve et date, Objectif, Inscription, Parcours et tracé, Logistique, À propos, Tout modifier, Supprimer la course ; « Objectif » choisi depuis Parcours s'ouvre dans le volet Course ; « Parcours et tracé » et « Logistique » : leur onglet, ses champs à la place de la lecture, « Annuler » rend la lecture du même volet ; flèches du clavier : l'onglet suivant, un seul volet à la fois. Lecture seule : Course et Parcours seulement, ni « Modifier la course », ni bouton à remplir, ni « Non renseigné » ; sans Parcours : pas d'onglets.
- Page d'une course (contrôle « pageCourse » du banc, 390 px) :
  - aucun cadre ; lieu long : il passe à la ligne ; nom de logement long : pas de flèche seule sur sa ligne ;
  - Parcours vide : « + Ravitaillement », puis « Proposer une stratégie avec l'IA » et « Écrire moi-même », deux boutons secondaires, sous le titre, à gauche, sans crayon ; un ravitaillement ajouté : le volet reste, le tableau le montre ;
  - course courue : « Site officiel ↗ » en toutes lettres dans À propos, « Total 222 € » en Logistique.
- Trail des Cimes (groupe Printemps 2027) avec un GPX, 390 et 1 200 px : le tracé en filigrane dans son bloc, sous sa date, rien dans celui d'Ultra du Plateau ; le toucher ouvre toujours sa page.
- Trail des Gorges avec un GPX (boucle fictive de 5,4 km, de 500 à 620 m) : le tracé ne se dessine qu'à l'ouverture du volet Parcours : la carte (tracé, départ, arrivée), le profil (620 m et 500 m à gauche, 0 km et 5,4 km dessous), « ↓ GPX » sous les distances du profil, puis la stratégie ; le bouton télécharge « Trail des Gorges.gpx ».
- Lecture et saisie du parcours (78 à 101), course fictive de 20 km, tracé de 540 m D+ (300 m du km 2 au km 5, 240 m du km 12 au km 13,5), ravitaillements 5 et 12, départ 7 h 30, objectif 02:32:24 :
  - tableau : « N° 1 · 5 · +300 m · ≈ 8 h 18 (00:48:00) », « N° 2 · 12 · −100 m · ≈ 9 h (01:30:00) », « Arrivée · 20 · +240 m / −440 m · 10 h 02 (02:32:24) » ; note « ≈ : estimé d'après ton objectif, réparti selon le km-effort. » ;
  - stratégie avec « Passage visé : 0:50:00 » au km 5 : « 8 h 20 », sans « ≈ » ; Finisher sans stratégie : pas de colonne Passage ; départ à 23 h : « ≈ lun. 0 h 30 » au km 12 ;
  - ligne N° 2 survolée, même avant que la carte soit prête : km 5 à 12 en valeur sur la carte et le profil ; souris partie : tout le parcours ; cliquée ou touchée : le tronçon reste, le profil est à l'écran ; retouchée : tout le parcours ;
  - fiche : carte et profil du tracé rangé ; une ligne ajoutée à 16,5 : un troisième repère aussitôt ; un km illisible : les autres restent ; « Supprimer le tracé » : la carte part ; un GPX choisi : montré avant « Enregistrer » ;
  - points clés : montée majeure km 2,1 à 4,9 (+300 m), passage le plus raide km 12 à 12,5 (16 %), plus longue portion sans ravitaillement km 12 à 20 (≈ 01:02:24), dernière montée km 12 à 13,5 (+240 m) ; plein écran, 390 et 1 200 px : les mêmes, un toucher montre leur tronçon, le choix suit en entrant et en sortant ; parcours plat : pas de points clés ;
  - profil : trois zones de pente (8 à 15 %, plus de 15 %, 8 à 15 %) et leur légende ;
  - sans ravitaillement : « + Ravitaillement », sous le titre, ouvre la saisie, une ligne vide et le curseur sur le km ; sans tracé : lignes sans D+, qui ne se touchent pas ;
  - lieu et services : « Eau · Solide » sous le lieu ; fiche : km 12 corrigé en 13, ses services suivent ; ligne ajoutée à 9,5 : en dernier tant qu'on l'écrit, puis entre 5 et 13 ; « douze », 0, 20, un second 5, un service sans km : refusés, le km signalé, rien de rangé ; lignes retirées : rangé vide ; base sans la colonne : les km seuls, la course s'enregistre ;
  - page, crayon des ravitaillements : les lignes à la place du tableau ; km changé : la carte et le profil suivent ; « Annuler » : tout revient, rien de rangé ; « Enregistrer » ou Entrée : rangé dans l'ordre, tableau à jour, même carte ;
  - profil, saisie ouverte : clic au km 9 : une ligne 9 entre 5 et 12, son repère, « Ajouté au km 9 » ; second clic : pas de doublon ; au départ ou en glissant à la souris : rien ; au doigt : la lecture et « Ajouter », rien de posé avant ; en lecture, le clic n'ajoute rien ;
  - GPX téléchargé, ravitaillements 5 et 12 : deux points d'intérêt avant le tracé, le reste identique ; sans ravitaillement : le fichier tel quel ;
  - arrêt de 5 min au km 5, barrières 9 h 15 et 10 h à l'arrivée, 50 g et 600 ml par heure : passages ≈ 8 h 16 et ≈ 9 h 02, arrivée 10 h 02 ; « 54 min d'avance », « 2 min de retard » en Alerte ; à prévoir 40 g et 450 ml, 35 g et 400 ml, 50 g et 600 ml ; « Finisher » : les barrières sans marge, et la note dit qu'il manque un temps visé ; course courue : rien de tout cela ;
  - barrières de nuit, départ samedi 20 h : « 21 h 30 », « dim. 1 h 10 », « dim. 3 h » ; « lun. 16:30 » : 44 h 30 après le départ ; sans heure de départ : l'heure seule ;
  - saisie : « 25:00 », 5 000 ml, un arrêt « x » : refusés, rien de rangé ; « 9h15 » et « Dimanche 1 h 05 » rangés 09:15 et dim 01:05 ; base sans l'évolution 071 : l'arrêt et la barrière se rangent, pas les repères ;
  - météo, J-11 : un seul appel, trois passages à 800, 700 et 500 m ; J-16 : aucun appel ; J-15, course de nuit : seuls les passages avant minuit ; service en panne : c'est dit dans la note ;
  - rubriques : Points clés, Ravitaillements, Stratégie de course sur la page ; Ravitaillements, Arrivée, À prévoir par heure, Stratégie de course dans la fiche : même titre et mêmes filets que Logistique ;
  - page, crayon de la stratégie : son texte, sans les autres actions ; rangée, elle s'affiche, les heures suivent, la saisie des ravitaillements restée ouverte est intacte ; vidée : « Proposer une stratégie avec l'IA » et « Écrire moi-même » ; Échap ou le crayon du haut avec un texte modifié : question, « Continuer la saisie » le garde.
- Même tracé : lignes d'altitude à 550 et 600 m (légende « 1 trait = 50 m »). Survol à 500 m du départ : « km 0,5 · 536 m · +7 % » et un repère sur la carte ; la souris sort : tout disparaît. Bouton plein écran : la carte s'agrandit, le bouton devient « Quitter le plein écran » ; Échap : retour à la page, la page de la course reste ouverte.
- Importer la boucle fictive (5,4 km, 500 → 620 → 500 m) sur une course de 10 km : distance 5,4 km, D+ 120 m, D− 120 m, sur la page comme dans la fiche d'édition (où D+ corrigé à 125 puis « Enregistrer » garde 125). Altitudes 100, 102, 100, 101, 110, 108, 111, 105 : D+ 11 m, D− 6 m (le bruit de 3 m ou moins ne compte pas).
- Corrida de Noël, fichier à deux tracés (« Le petit » 5,4 km, « Le grand » 10,7 km) : « Le grand · 10,7 km », « Le petit · 5,4 km », la petite croix ; « Le grand » : seul ce tracé est rangé. Tracé en deux segments éloignés : 5,3 km, le saut non compté.
- Cases vides et import d'un tracé (contrôle « casesEtImport » du banc, 390 et 1 200 px), course sans tracé, sans objectif ni description : « + Objectif », « + Description », rien du parcours dans le volet Course ; « + Objectif » ouvre la saisie de l'objectif, annulée elle rend la main au bouton. Import depuis le volet Parcours : un fichier refusé dit pourquoi ; accepté, la carte s'affiche. Import dans la fiche ouverte depuis Course, ou à l'ajout d'une course : la page s'ouvre sur Parcours, avec la carte ; sans nouveau tracé, sur le volet quitté.
- Corrida de Noël, Parcours : « Importer un tracé » ; `notes.txt` : « Fichier .gpx attendu. » ; un GPX : rangé dans `traces/<utilisateur>/<course>.gpx`, chemin noté dans la course, le volet Parcours reste, avec la carte.
- Trail du Lac, « Tout modifier » : onglet Parcours, « Tracé GPX », « Importer un tracé » seul ; un GPX choisi : « Nouveau tracé : lac.gpx (rangé à l'enregistrement) », rien de rangé ; « Enregistrer » : le fichier et le chemin ; crayon, « Supprimer », « Enregistrer » : fichier et chemin effacés.
- Ultra du Plateau · Le 55 (pas inscrit, site d'inscription connu, pas d'heure) : dans Inscription, « Inscription ouverte » sans lien, dessous « S'inscrire ↗ » en Alerte ; sous le titre, « sam. 26 juin 2027 » ; Objectif vide : « + Objectif ».
- Licence ou PPS (76), Mon profil vide : Ultra du Plateau · Le 55 (pas inscrit, site connu), Inscription : « S'inscrire ↗ », puis « PPS à renseigner › », qui mène à `profil.html#licence` (section Licence ou PPS ouverte) ; Passe PPS « P1234567 » saisi : « PPS P1234567 » ; Licencié FFA « 1234567 » : « Licence 1234567 » ; Aucun : pas de ligne. Corrida de Noël (pas inscrite, ni prix ni site) : 76 seul sous l'état ; Trail des Gorges (inscrit) : prix et site, pas de 76 ; Semi de San Sebastián (courue) et site partagé : pas de ligne 76. Valable jusqu'au 26 juin 2027 (le jour de la course) : « P1234567 · jusqu'au 26 juin 2027 » ; jusqu'au 25 : « expire le 25 juin 2027, avant la course », en Alerte.
- Course du jour (Trail du Lac placé au 20 oct. 2026, lien des résultats connu) : « Résultats en direct ↗ » sous le compte à rebours ; placée au 21 octobre, rien.
- Trail des Gorges, navigation : « ← course précédente · Corrida de Noël », « course suivante · Trail des Cimes → ».
- Corrida de Noël : « dim. 13 déc. 2026 · 18 h 30 » ; Objectif « Sub 45 min » ; Distance « 10 km » (le format ne la répète pas) ; Dénivelé « 40 m D+ », sans D− ; Inscription ○ « Ouvre le 1er nov. 2026 » ; À propos : « Site officiel ↗ » seul. Ultra du Plateau (sans objectif) : « + Objectif », « 55 km », « 2 800 m D+ ».
- Ordinateur : modale dont le contenu a la largeur des autres pages (896 px), aucun cadre, rien à déplier. Téléphone (390 px) : rien ne dépasse ; le compte à rebours tient sur une ligne ; distance et dénivelé côte à côte ; les onglets dans le premier écran.
- Trail des Cimes : Ma saison « Étape 4 sur 6 », « Préparatoire, option » ; « Printemps 2027 » et un lien vers l'autre option, Ultra du Plateau · Le 55.
- Trail du Lac : pas de course précédente. Trail des Crêtes : pas de course suivante.
- Adresse d'une course inconnue, d'un autre utilisateur, ou absente de la saison : « Course introuvable. » et la croix seule dans la modale ; la croix la ferme, la saison dessous (téléphone compris).
- Modale : toucher une étape l'ouvre au-dessus de la saison, qui reste en place et ne défile plus ; « course suivante » puis « course précédente » changent la course sans fermer ni ajouter d'entrée à l'historique ; la croix, Échap, un clic à côté et le retour du navigateur la ferment, la saison dessous. Adresse `course.html?id=…` ouverte directement : la saison dessous, la modale dessus ; fermer laisse la saison.
- Modale, téléphone (390 px) : plein écran (aucune marge), la croix ferme ; rien ne dépasse.
- Modale depuis le Calendrier et depuis En un coup d'œil. Barre du haut : « Modifier la course » puis la croix, à droite, sans lien de retour.
- Site partagé en lecture seule : la saison et les pages de course du propriétaire s'affichent à l'identique.
- Chargement de la saison et d'une page de course (ordinateur, téléphone) : à l'instant où la page devient visible, le menu (et l'en-tête, sur la saison) est en place et le contenu n'a plus à bouger.
- Saison, thème Bleu et orange : nom de la course en Texte, date en Texte discret, chiffres du compteur et objectif en Accent (un seul accent, plus d'Accent 2) ; points du dossard « Inscrit » et « Ouvre bientôt » en Accent ; libellés à 0,7 rem ; indicateurs de l'en-tête en Texte.

Résultats attendus, saisie et édition (mêmes données, même date) :

- « + » ouvre un formulaire vide : huit champs visibles (Événement, Épreuve, Date et « Seul le mois est connu », Type, Format, Distance, D+, Statut sur Confirmée), puis « Plus de détails » replié (heure, lieu, D−, ce que tu vises, précisions, description, site officiel, page des résultats) ; blocs Inscription, Parcours, Logistique repliés ; ni rôle, ni plan, ni bloc Résultat.
- Ajouter « Trail des Brumes », 18 avril 2027, 8 h, objectif saisi `15000` (lu 1:50:00) : il s'affiche « 01:50:00 » ; la carte prend place entre Trail des Gorges et Printemps 2027 ; l'en-tête affiche « 6 courses ».
- Objectif : « Moins de… » avec « vite » : « Durée illisible (ex. 03:00:00). » sous le champ (`000099`) ; « Enregistrer » reste sans effet. « Finisher » est rangé « Finisher » (sans durée), « Moins de… » avec `030000` est rangé « Sub 03:00:00 », « Temps précis » avec `024500` est rangé « 02:45:00 ». Une course existante s'ouvre sur le bon choix (« 06:30:00 » : Temps précis).
- Date du 1er octobre 2026 : erreur sous la date. Site officiel « example.org » : erreur sous le champ.
- Case « Seul le mois est connu », juillet 2027 : la carte affiche JUILLET 2027.
- Statut Option : le champ Groupe d'options apparaît et propose « Printemps 2027 » ; le choisir : la carte du groupe affiche « • 3 options ». Statut Confirmée : le champ disparaît.
- « + » : Trail des Lacs, 12 juin 2027, Trail court, « Enregistrer » : une seule écriture, la course, sans rôle ni phases (le plan se règle ensuite dans Mon plan).
- Page Trail des Gorges, « Modifier » : formulaire rempli ; objectif changé en `6:15:00` : la page affiche « 06:15:00 ».
- Page Trail de la Forêt (juillet 2027, date approximative) : « Modifier », case décochée, date du 4 juillet, « Enregistrer » : la course, puis ses phases remises aux règles.
- Trail des Gorges avec sa semaine 5 (14 décembre) réglée en Allègement, date passée au 14 mars 2027, « Enregistrer » : la semaine réglée devient celle du 21 décembre, toujours la semaine 5.
- Page Trail des Gorges, « Modifier », date changée, sans phase réglée à la main, « Enregistrer » : une seule écriture ; le rôle, la durée et les phases du plan ne sont pas touchés.
- Supprimer Corrida de Noël, confirmation acceptée : elle disparaît ; l'en-tête affiche « 4 courses ».
- Page Trail des Cimes, « Retenir cette course », confirmation acceptée : Trail des Cimes devient une étape Confirmée au 30 mai 2027 ; Ultra du Plateau quitte la saison (Repérée) ; la carte Printemps 2027 disparaît ; l'en-tête affiche « 5 courses ».
- Page Trail du Lac le 20 octobre 2026 : pas de « Marquer comme courue ». Le 15 novembre 2026 à 14 h : le bouton est là ; il bascule la feuille en édition, fiche d'une course courue remplie (15 novembre 2026, Trail du Lac, Le Tour du Lac, Trail, Trail court, 24 km, 650 m, Préparatoire) ; temps `24110` : à l'enregistrement, Trail du Lac quitte la saison et rejoint le Palmarès, avec un temps de 2 h 41 min 10 s.
- Site partagé en lecture seule : ni « + », ni « Modifier », ni « Retenir cette course », ni « Marquer comme courue ».
- Téléphone : le formulaire occupe tout l'écran et défile, sans déborder sur les côtés.

Résultats attendus, formulaire en détail (écritures relues par le banc d'essai) :

- Sur la saison, un bouton « + Course » en haut à droite, au-dessus de la première carte ; il ouvre « Ajouter une course » : les champs essentiels, puis quatre blocs repliés (Plus de détails, Inscription, Parcours, Logistique) ; statut Confirmée, groupe d'options caché.
- Enregistrer sans rien saisir : « Champ obligatoire. » sous Date, Événement, Format et Distance, « Choisis un type. » sous Type ; rien n'est écrit. Les cinq libellés portent une étoile en Accent, en exposant ; statut « Repérée » : l'étoile de la date et de la distance disparaît. Course courue : « Champ obligatoire. » sous Temps, sauf « DNF » cochée (étoile retirée).
- Date au 1er janvier 2026 : « La date d'une course à venir ne peut pas être dans le passé. » ; heure `25h` : « Heure illisible (ex. 07:30). » ; objectif « Moins de… » avec `rapide` : « Durée illisible (ex. 3h, 1h30 ou 45 min). » ; lien `www.exemple.org` : « Lien attendu : il commence par http:// ou https://. » ; prix −3 : « Le nombre doit être positif. » ; le bloc d'un champ en erreur se déplie.
- Objectif : `024500` et `02:45:00` sont rangés `02:45:00` ; `finisher` devient `Finisher` ; `Sub 030000` et `Sub 013000` deviennent `Sub 03:00:00` et `Sub 01:30:00` ; `2h45`, `2:45` (ni forme `hh:mm:ss`) et `Sub 3h` sont refusés. Heure : `07:30`, `7h30`, `730` et `0730` donnent `07:30` ; `7h` donne `07:00`.
- Trail, distance 28,5 : format Trail court proposé. Description : compteur « 0 / 1 000 ».
- Saisie complète valide : une course est créée à l'état À venir, statut Confirmée, sans rôle, avec les valeurs saisies.
- Statut Option : le groupe d'options apparaît, avec « Printemps 2027 » et « Nouveau groupe… » ; un nouveau groupe sans nom : « Écris le nom du groupe. ».
- Case « Seul le mois est connu » cochée : la date devient un mois ; `2027-10` est rangé au 1er octobre 2027, sans heure, date approximative.
- Statut Repérée : une course s'enregistre sans date.
- Page de Trail des Gorges, « Modifier » : formulaire rempli (objectif 06:30:00, heure 07:30, D− 2 100…), tous les blocs ouverts ; objectif `Sub 6h30` et date du 8 mars 2027 mis à jour sur la ligne de la course, sans toucher à son état ; ni « Retenir » ni « Marquer comme courue ».
- « Supprimer » : « Supprimer cette course ? Cette action est définitive. » ; Annuler n'écrit rien ; confirmer efface la ligne et ramène à la saison.
- Page de Trail des Cimes (option d'un groupe), « Retenir cette course » : après confirmation, Ultra du Plateau passe Repérée et quitte le groupe, Trail des Cimes devient Confirmée, hors groupe.
- Panne d'enregistrement : « Enregistrement impossible pour l'instant. », la fiche reste ouverte.
- Téléphone : la fiche ne déborde pas.
- Site partagé en lecture seule : ni « + », ni « Modifier », ni « Retenir ».
- Trail du Lac passé (10 octobre 2026, Confirmée, À venir, jamais marquée courue) : première étape de la saison, compteur « Course courue », bouton « Marquer comme courue » sur sa page ; l'en-tête garde « Cap sur Trail des Crêtes » et « 5 courses ». Une Option passée n'apparaît pas.
- Même cas, sur l'accueil : « Prochaine course » montre la Corrida de Noël, « D'ici là » commence par la Corrida de Noël ; « À régler » porte une ligne « Saisir ton résultat », « Trail du Lac · 10 oct. 2026 » dessous ; cocher sa case ouvre la fiche « Marquer comme courue » et la case reste vide. Sur sa page, le bandeau « À faire » précède le bouton.

Résultats attendus, fiche d'une course (§ 3.8) :

- **Onglets (111 et 123)**, Trail des Gorges avec un tracé, 390 et 1 200 px : trois parts égales, toute la largeur, 44 px à toucher au moins ; 1 200 px : « Objectif, inscription », « Carte et profil », « Total 58 € » sous les noms ; sans tracé : « Sans tracé » ; course courue : « Résultat, montre » ; 390 px : les noms seuls.
- **« Tout modifier »**, mêmes tailles : rien ne bouge à l'écran, les onglets gardent leur place ; barre : « Modifier la course » et la croix seule ; la tête pâlie et inerte ; onglet Course : Épreuve et date, Objectif, Inscription (statut et n° 1287 dedans), À propos (« Page des résultats » dedans) ; rien à déplier, une seule fenêtre, un seul « Enregistrer ». Lieu changé, puis Parcours, puis retour sur Course : le lieu saisi est là ; en bas d'un onglet, toucher le suivant : il se lit depuis son début, les onglets collés sous la barre. « gorges.fr » en site officiel, « Enregistrer » touché depuis Logistique : l'onglet Course s'ouvre sur le champ en erreur, rien de rangé. Un champ de la logistique changé, puis la croix : la question. Depuis Parcours : ouverte sur Parcours, et le même volet au retour.
- **Zones (107)**, Trail des Gorges, 390 et 1 200 px : « Modifier la course », « Épreuve et date » : onze champs à la place de la zone, curseur sur Événement, le reste pâli et inerte, sans « Modifier la course » ; nom changé puis « Annuler » : la lecture, sans question, rien de rangé, « Modifier la course » a la main ; lieu changé puis Échap ou la croix : la question ; « Continuer la saisie » garde la zone, « Fermer sans enregistrer » rend la lecture, la page reste ouverte.
- Objectif : « Finisher » n'a pas de temps ; « Moins de… » et 61500 : « Sub 06:15:00 » s'affiche à sa place ; seuls l'objectif et ses précisions sont rangés.
- Inscription : la saisie prend toute la largeur, les autres cases pâlissent ; inscrit, le numéro de dossard ; « Inscrit » décoché, l'ouverture à sa place ; Option : le groupe et « Tu hésites encore : elle est dans ta saison, en pointillé. » ; ouverture au 1er octobre 2026, enregistrée : « Inscription ouverte », « S'inscrire ↗ » en Alerte, PPS.
- À propos : « gorges.fr » en site officiel : « Lien attendu : il commence par http:// ou https://. », « Corrige les champs signalés. », rien de rangé.
- « Ouverture à renseigner » : la page s'ouvre, zone Inscription en saisie, curseur sur l'ouverture. Course Repérée sans date, passée Confirmée : le message renvoie à « Épreuve et date », rien de rangé.
- Zones d'une course dont le tracé est déjà rangé, à venir puis courue : chacune des quatre s'ouvre, « Annuler » la referme et la page répond de nouveau ; zone Objectif : « Proposer un objectif » ouvre sa fenêtre, « Ajouter à l'objectif » puis « Enregistrer » rangent le temps, affiché « Sub … » dans la case Objectif.
- Liste de « Modifier la course » (121) : « Supprimer la course » en dernier, sous un filet, en rouge ; atteignable sur un écran de 320 px de haut (la liste défile) ; Échap ou un toucher ailleurs ferme la liste seule ; Supprimer : la question, puis la page se ferme. Lecture seule : la croix seule dans la barre du haut, l'agenda sur la date, aucun crayon.
- Course courue, « Modifier la course » : Épreuve et date (avec le dossard), Résultat, Ton ressenti, Montre, Parcours et tracé, Logistique, À propos, Tout modifier, Supprimer la course ; allure 5:00 enregistrée dans Résultat : la vitesse, 12 km/h, suit.
- La croix sans saisie : retour à la consultation, sans question ; après une saisie : « Tes modifications ne sont pas enregistrées. », « Continuer la saisie » garde la fiche, « Fermer sans enregistrer » revient sans rien ranger. « Enregistrer » : retour à la consultation, mise à jour.
- « + Course » (Objectif) : la feuille s'ouvre en édition, « Ajouter une course » ; Trail des Lacs enregistré (12 juin 2027, Confirmée) : la feuille montre sa consultation.
- Palmarès, Semi de San Sebastián, crayon de la ligne : la fiche seule, blocs Course (sans statut), Résultat (temps et allure moyenne sur une ligne, classements, « Page des résultats »), Montre, Inscription (numéro, prix), Parcours (tracé GPX, stratégie, comme une course à venir), Logistique ; Course et Résultat ouverts ; « Tout modifier » : les mêmes champs sous les onglets (Épreuve et date, Résultat, Montre, À propos dans Course) ; « Seul le mois est connu » absente, sa place gardée vide : l'heure reste sous la date, le lieu à sa droite.
- Trail du Lac au jour de la course, « Marquer comme courue » : bascule en édition, état Courue, pré-remplie, sans « Supprimer » ; enregistrée, la feuille se ferme et la course quitte la saison.
- Palmarès, toucher la ligne du Semi de San Sebastián (valeurs du jeu fictif) : la feuille s'ouvre en consultation ; sous le titre « dim. 4 oct. 2026 » ; Temps 01:56:05, Place 1 951e, Vitesse 10,9 km/h, Allure 5:30 /km ; Distance 21,1 km, « Semi-marathon » ; Montre « + Valeurs de la montre », Parcours « Importer un tracé », À propos « + Description » ; trois onglets ; ni lien des résultats, ni compte à rebours, ni boutons « Retenir » et « Marquer comme courue ».
- Même course renseignée (classements 112e / 640, 18e / 96 en M2, 95e / 510 ; dossard 1287 ; D+ 40, D− 38 ; montre 1:55:50, 21,3 km, D+ 40, FC 151 ; objectif, prix, liens) : Temps et dessous « Page des résultats ↗ » ; Objectif 01:50:00 et « Sous 1 h 55 dans tous les cas. », Place 112e / 640, Catégorie 18e / 96 « Master 2 Homme », Sexe 95e / 510, Vitesse, Allure ; Dénivelé 40 m D+, 38 m D− ; Dossard 1287 ; Montre, sous le Résultat, en Texte discret : 01:55:50, 21,3 km, 40 m D+, 151 bpm ; À propos « Semi. », « Site officiel ↗ » (flèche dessinée) ; pas de prix ; Parcours : « Partir prudemment. » ; Logistique : « Total 58 € », « Train. » ; sur téléphone, rien ne dépasse.
- Première place : « 1er » pour un coureur, « 1re » pour une coureuse ; chaque valeur sur une ligne.
- Course non terminée (DNF) : « DNF » à la place du temps, ni vitesse ni allure. Case « DNF » cochée : temps et allure vidés et grisés, étoile du temps retirée ; temps, DNF et allure moyenne sur la même ligne, dans cet ordre.
- « Tout modifier » : bascule en édition ; la croix sans saisie revient à la consultation. Crayon de la ligne du tableau : ouvre directement l'édition ; le retour du navigateur la ferme, le Palmarès reste. « Course suivante » et « précédente » suivent l'ordre du tableau, tri et filtres compris.
- Semi de San Sebastián ouvert par son adresse, ou touché dans la vue Année du Calendrier, ou depuis Mon palmarès : sa consultation (Temps en premier) ; par son adresse, une seule course voisine (la plus récente n'a pas de « précédente ») ; la croix laisse la saison.
- « + Course » puis le retour du navigateur : sans saisie, la fiche se ferme et la saison reste ; après une saisie, « Tes modifications ne sont pas enregistrées. » ; « Continuer la saisie » : la fiche reste ; « Fermer sans enregistrer » : elle se ferme. La croix retire aussi l'entrée d'historique de la fiche.
- Site partagé en lecture seule : toucher une ligne ouvre la consultation, sans « Modifier la course » ni « Importer un tracé ».
- Téléphone (390 px) : édition en plein écran ; la croix en haut à droite, visible sans défiler, « Enregistrer » en bas de la fiche, pleine largeur ; « Modifier la course » en libellé dessous ; « Supprimer la course » seul en bas de la fiche; rien ne dépasse.

Résultats attendus, remplir depuis la page de la course (§ 3.9) ; réponse de `lire-page-course` simulée par le banc (texte fictif « Trail des Hauts », type Trail, deux parcours : Le 25, 25 km, 900 m D+, 13 juin 2027 à 9 h ; Le 50, 50 km, 2 400 m D+, 12 juin 2027 à 6 h ; lieu Mont-Clair ; site officiel et site d'inscription en `https://` ; ouverture des inscriptions le 1er déc. 2026 ; 35 € et 60 €) :

- « + Course » (Objectif) : l'encart F47 en tête, « Remplir depuis la page de la course » ; absent avec « Tout modifier » et les zones d'une course existante, avec « Marquer comme courue » et sur un site partagé.
- F49 : la consigne et la zone de collage ; « Remplir avec l'IA » grisé tant que la zone est vide.
- Texte collé, « Remplir avec l'IA » : « Plusieurs épreuves trouvées : laquelle ? », deux boutons « Le 25 · 25 km · 900 m D+ » et « Le 50 · 50 km · 2 400 m D+ ».
- « Le 50 » : événement Trail des Hauts, épreuve Le 50, 12 juin 2027, 06:00, Mont-Clair, Trail, format Trail long (proposé par la distance, sans liseré), 50 km, 2 400 m D+, site officiel ; Inscription : ouverture 1er déc. 2026, site d'inscription, 60 € ; ces champs portent le liseré Accent, les blocs Course et Inscription sont ouverts ; statut, rôle, objectif, « Inscrit » inchangés ; encart replié, « 12 champs remplis : vérifie-les avant d'enregistrer. ».
- Distance changée à la main : son liseré disparaît. « Enregistrer » : la course est rangée avec les valeurs affichées, plus aucun liseré.
- Nom « Trail des Hautes Terres » saisi avant de coller, réponse d'un seul parcours : remplie aussitôt, sans question ; le nom reste tel quel, les autres champs vides sont remplis. Une date passée (pour une course à venir) est laissée de côté. Un second texte ne remplit que les champs encore vides : « Aucune information à ajouter… » s'il n'y en a plus.
- Réponse en mois seuls (juillet 2027, ouverture janvier 2027) : « Seul le mois est connu » coché pour la date et pour l'ouverture, heure vide.
- Réponse avec un format hors de la liste et un lien sans `https://` : ces deux champs restent vides, sans message.
- Réponse vide : « Aucune information à ajouter n'a été trouvée dans ce texte. », aucun champ changé.
- Réponse 403 `reserve` : « Réservé aux comptes pilotes pour l'instant. » ; réponse 502 : « La lecture n'a pas abouti. Réessaie dans un moment, ou remplis la fiche à la main. ».
- La petite croix (F52) : l'encart se replie, la zone est vidée, la fiche est inchangée.
- Téléphone (390 px) : l'encart sur toute la largeur, rien ne dépasse.

**Proposer une stratégie (§ 3.10)** : Trail des Gorges, ravitaillements « 12, 25, 38 » ; fonction simulée.

- Fiche d'édition, Parcours : trois lignes sous « Ravitaillements », 12, 25 et 38 ; 25 corrigé en « 20,5 » : rangé [12, 20.5, 38], la page montre 12, 20,5, 38, puis l'arrivée à 45.
- Page (1200 px) : le tableau des ravitaillements (12, 25, 38, puis l'arrivée à 45) au-dessus de la stratégie ; à droite du titre, sur sa ligne, « Refaire avec l'IA », le rond « Modifier la stratégie », puis « Mode course » ; dessous, le texte, affiché directement (« Partir prudemment jusqu'au premier ravitaillement. »).
- Contexte envoyé : un appel ; format Trail long, distance 45 km, D+ 2 100 m, objectif 06:30:00, départ 07:30, ravitaillements ; profil (cinq zones cardiaques, « Z2 Endurance fondamentale : 132 à 146 bpm », ni FC max ni FC de repos ; points fragiles « genou ») ; un seul aliment, le favori « Gel coco » (1 pièce, 90 kcal, 22 g de glucides) ; ni « Trail des Gorges », ni « Mont-Clair », ni le nom du coureur.
- Réponse simulée (74 touché) : les trois traits à droite du titre, sur la même ligne, sans phrase affichée, avec ou sans stratégie ; retirés à la réponse, puis « Nouvelle » (choisie) et « Actuelle », le texte proposé seul, « Garder l'actuelle » et « Remplacer » côte à côte, à l'écran ; 74 et le crayon masqués. « Actuelle » : le texte en place, seul. « Garder l'actuelle » : rien d'écrit, le texte en place, 74 et le crayon revenus.
- Proposition longue (1200 et 390 px), au milieu de la lecture : les pastilles sous la barre du haut, le pied au bas de la feuille ; « Actuelle », plus courte : son texte à l'écran.
- Première stratégie : pas de pastilles, « Annuler » et « Enregistrer » ; « Annuler » : rien d'écrit, « Proposer une stratégie avec l'IA » revenu.
- « Remplacer » : grisé avec « Garder l'actuelle », les trois traits de l'attente à sa gauche jusqu'à la page redessinée ; la stratégie affichée est la proposition, rangée en base ; pastilles et pied retirés, le bouton revenu.
- Réponse 403 `reserve` : « Réservé aux comptes pilotes pour l'instant. » ; 502 : « La proposition n'a pas abouti. Réessaie dans un moment. » ; stratégie inchangée.
- Contexte, course de 20 km le 7 mars à 7 h 30, « Sub 02:30:00 », prévision de 26° avec 16° de point de rosée, VMA 15 : trois heures de prévision (7, 8 et 9 h), ralentissement de 3,2 à 6,5 %, sommet à 940 m ; ravitaillements 5 (eau, 2 min) et 12 (eau et solide, 3 min, barrière 9 h 45, soit 02:15:00 de course), arrivée 10 h 45, 50 g et 500 ml par heure ; Ambitieux, Réaliste, Assuré, et Réaliste ralenti par la chaleur ; ni nom de ravitaillement, ni lieu, ni coordonnées. À J-12 : une tendance ; avant J-15 : « D'habitude » ; météo en panne : la stratégie se fait sans. Rien de saisi, aucun repère : les km seuls, l'objectif sans marge.
- Arrivée visée, 20 km, objectif 2 h : Réaliste 1 h 50 : 01:53:00 à 01:55:00, 5:39 à 5:45 /km ; 1 h 56 min 40 s, ou 1 h 50 avec 6 % de chaleur : 02:00:00 ; 2 h 06 min 40 s : 02:00:00, « plus rapide que le temps réaliste » ; « Finisher » : aucune.
- Prévision et stratégie, Trail du Lac (15 nov.) : à J-8, rien ; à J-7, la phrase (118) et le lien (119), une seule lecture de la prévision, aucun appel à l'IA ; le lien montre la stratégie, « Refaire avec l'IA » en main ; proposition en attente : la phrase s'efface, « Garder l'actuelle » la rend ; « Remplacer » : « Écrite avec la prévision du 8 nov. 2026. », plus de lien. Prévision du 4 nov. (4°, 40 %, 20 km/h) devenue 8°, 70 %, 35 km/h : à jour ; 14° : « La prévision a changé » ; −2°, 90 %, 45 km/h : les trois. Écrite ou retouchée à la main, résumée ensuite, ou absente : rien.
- Course courue : pas de bouton. Corrida de Noël, format effacé, sans stratégie : le titre « Stratégie de course » et, à sa droite, « Proposer une stratégie avec l'IA » grisé, « Indique d'abord la distance et le format de la course. », pas de ligne Ravitaillements.
- Tronçons d'un tracé qui monte de 500 à 700 m en 2 km puis redescend : 4 tronçons, pente du premier 9,9 % (altitude lissée), une montée de 0 à 2 km et une descente de 2 à 4 km, de 198 m chacune.
- Téléphone (390 px) : le texte et le pied sur toute la largeur, rien ne dépasse.
- Ma saison : les pastilles Saison et Toutes et « + Course » seuls en tête, la saison dessous ; « Toutes » : les cartes par mois, Filtres et la bascule Cartes / Tableau, la saison cachée ; `courses-a-surveiller.html?vue=courue` ouvre Ma saison, Toutes, préfiltrée sur Courue (7 courses).

**Proposer un objectif (§ 3.12)** : un 10 km en 00:50:00 le 15 oct. 2026 dans une séance importée, aucune course courue (exposant 1,06).

- Trail des Gorges (45 km, 2 100 m, sans tracé) : Réaliste choisi d'office, 06:10:00, « 8:13 /km · 5:36 /km-effort », « D'après ton 10 km du 15 oct. 2026 (00:50:00), prolongé sur 45 km et 2 100 m D+, soit 66 km-effort. Réaliste reprend ce temps tel quel. » ; Assuré 06:45:00 (9:00, 6:08) ; Ambitieux 05:50:00 (7:47, 5:18).
- Croix, Échap et retour : la fenêtre seule se ferme, la fiche et son objectif (06:30:00) restent.
- Assuré puis « Ajouter à l'objectif » : « Moins de… (Sub) » et 06:45:00 dans la fiche, précisions gardées, rien d'écrit en base ; « Enregistrer » range « Sub 06:45:00 ».
- « Importer un tracé », bouton secondaire : un fichier texte est refusé dans la fenêtre ; un tracé de 5,4 km et 120 m remplit la fiche, le calcul se refait, la mention disparaît ; un fichier à deux tracés : choix dans Parcours, puis la fenêtre revient.
- Semi de 21,1 km sur route : 01:56:00 (5:30), 01:50:00 (5:13), 01:47:00 (5:04), rien sur le tracé ; 10 km : « prolongé » absent.
- Un trail comparable (40 km, 2 000 m, 14 juin 2026) couru 10 % plus lentement que le calcul : 07:25:00, 06:45:00, 06:25:00, « et corrigé d'après ton trail comparable » ; trois fois plus lentement : correction bornée à 1,5 ; deux fois plus vite : 0,9 ; sans D+, abandonné ou sans effort avant lui : ignoré.
- D+ vide : 04:30:00, 04:05:00, 03:55:00, « (D+ non renseigné) ». VMA 15,0 km/h seule, semi : 01:44:00, 01:39:00, 01:36:00.
- Distance vide : bouton grisé. Ni effort ni repère : « Renseigne ta VMA dans Mon profil. », sans bouton. Panne de lecture : le message. Course courue : pas de bouton.
- Téléphone (390 px) : liste, durée, bouton l'un sous l'autre ; fenêtre entière à l'écran.

Résultats attendus, ressenti et bilan d'une course (§ 3.8 et 3.11) :

- « Marquer comme courue » en 2:31:40 : la feuille « Course enregistrée · 02:31:40 », « Plus tard » visible sans défiler à 390 px. Effort 8, bonnes sensations, douleur légère au genou droit, « Parti trop vite » : « Ressenti enregistré. », aucun appel. « Plus tard » : rien d'écrit. Rien de noté puis « Enregistrer » : la proposition, sans « Ressenti enregistré. ».
- « Faire le bilan avec l'IA » : un appel, avec l'écart de 100 s à « Sub 02:30:00 », les passages, le ressenti, sans nom ni lieu ; le bilan, trois questions possibles, « Adapter mon plan avec l'IA » si l'IA le juge utile. Une question : « Encore 2 ».
- Page d'une course de mars : « Faire le bilan avec l'IA » et « Ajouter mon ressenti » ; ressenti noté, il s'affiche et la page reste ouverte ; le bilan demandé s'écrit à sa place ; rouverte ou vue du Palmarès, tout est là, sans nouvel appel.
- Ressenti rouvert sans rien changer : la feuille se referme. Changé : « Refaire avec l'IA », aucun appel sans toucher.
- Panne, compte non pilote, IA du mois épuisée : la raison, le bouton reste. Site partagé, base sans l'évolution 078 : pas de bloc, et la course se marque courue comme avant.
- L'avis du coach (24 km, « Sub 02:30:00 », courus en 2:31:40) : l'IA reçoit 6:19 et 6:15 /km ; l'avis s'écrit avant le bilan, les deux rangés. Bilan d'avant, sans avis : « Refaire avec l'IA », aucun appel sans toucher ; panne : le bilan reste. Base sans l'évolution 080 : le bilan se range, l'avis se lit une fois, pas de « Refaire ». Temps visé « Sub 2h », « Sub 1h30 », « Sub 45 min » : lus.
- Mode course, le jour J à 9 h 35 : premier tronçon touché, 35 min rangées pour 36 visées ; retouché, effacées. La veille : rien. Troisième tronçon touché 10 s avant le quatrième : écarté.
