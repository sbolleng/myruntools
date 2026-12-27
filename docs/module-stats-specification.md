# Mes stats · spécification fonctionnelle

Version 0.30 · 27 décembre 2026 · [Retour au sommaire](README.md) · L'analyse se propose, elle ne part plus d'office : « Analyser avec l'IA » à la première visite, « Mettre à jour » après un import (§ 5, n° 70).

## 1. Rôle

Une page répond d'abord à « est-ce que je progresse ? », en une phrase, puis donne le détail : une analyse écrite, les temps estimés, chaque indicateur mois par mois, les repères d'entraînement. Elle se calcule à partir de trois sources :

- les **séances faites** (Calendrier, Mon plan), avec leur réalisé, ou leur prévu à défaut ;
- les **activités importées** de l'export Strava (§ 6), qui deviennent des séances ;
- **Mon profil** (VMA ou repère d'allure, FC max, FC de repos) et la **Saison** (courses au rôle Objectif).

Le renforcement n'entre pas dans les stats (pour l'instant). Aucun texte de la page ne cite un appareil, une application de montre ni la provenance d'un chiffre.

- Page **Mes stats** (`stats.html`, clé des préférences « Stats »), à cocher dans les Préférences, absente du menu par défaut.
- Site partagé en lecture seule : « Les stats ne sont pas partagées. »

## 2. Plan de page

Quatre cadres, une seule colonne, le même ordre sur téléphone et sur ordinateur ; au téléphone, deux écrans environ à l'arrivée.

```
┌───────────────────────────────────────────────────────────┐
│ (59) Tu progresses : 10 km estimé en 00:50:00, 5 min de    │
│      mieux qu'au 30 sept.                                  │
│ ───────────────────────────────────────────────────────── │
│ (3) Analyse  au 16 oct. 2026                               │
│     Premier paragraphe : l'essentiel en deux phrases.      │
│ (60) Lire la suite  (61) [⟳ Mettre à jour avec l'IA] 2 s…  │
├───────────────────────────────────────────────────────────┤
│ (19) Temps estimés                                         │
│  VMA              Seuil            5 km                    │
│  13,5 km/h        11,9 km/h        00:23:59        (20)    │
│  4:26 /km         5:03 /km         4:48 /km                │
│  +1,2 km/h        +1,0 km/h        −2:24           (21)    │
│  10 km            Semi             Marathon                │
│ (22) D'après ton 10 km du 15 oct. 2026 (00:50:00), le      │
│      meilleur de tes 6 derniers mois. Évolution depuis le  │
│      30 sept.                                              │
│ (23) Voir le calcul ›                                      │
├───────────────────────────────────────────────────────────┤
│ (62) Mois par mois                          (1) [12 mois ▾]│
│ ▾ (8)  Volume                                              │
│        [graphique]                                         │
│        (18) 70 km sur 12 mois, toutes pratiques. …         │
│ ▸ (9)  D+                                      (64) ▁▃▅▇▃  │
│        900 m en octobre, mois en cours                     │
│ ▸ (10) Allure-effort                           (64) ╱╲╱•   │
│        5:00 /km-effort · −4,5 s par mois                   │
│ ▸ (12) Efficience cardiaque                                │
│ ▸ (11) Cadence                                             │
│ ▸ (13) Vers ton Objectif                                   │
├───────────────────────────────────────────────────────────┤
│ ▸ (63) Repères d'entraînement                              │
│        VMA 15,0 km/h, de Mon profil · Z2 132 à 146 bpm     │
└───────────────────────────────────────────────────────────┘
 (65) Synchronisé avec Strava le 20 oct. à 8 h 42
```

Strava pas connecté : (66) une ligne au-dessus du premier cadre, et pas de (65).

**Feuille « Calcul des temps estimés »** (ouverte par (23) ; feuille commune, plein écran sur téléphone)

```
┌───────────────────────────────────────────────────────────┐
│ Calcul des temps estimés                              (✕) │
├───────────────────────────────────────────────────────────┤
│ (24) Vitesse selon la durée                                │
│  km/h                                                      │
│  14 ┤ ■VMA                                                 │
│     │  ●■5 km                                              │
│  12 ┤     ●  ■10 km ○                                      │
│     │  ○       ●            ■Semi                          │
│  10 ┤                                      ■Marathon       │
│     └────┬────────┬────────┬────────┬────────┬──           │
│        0:30     1:00     1:30     2:00     3:00   durée    │
├───────────────────────────────────────────────────────────┤
│ (25) Texte du calcul (§ 3.2.3)                             │
├───────────────────────────────────────────────────────────┤
│ (4) Efforts retenus · 6 derniers mois                      │
│     Distance · Temps · Allure · Date · Origine             │
└───────────────────────────────────────────────────────────┘
```

| N° | Élément | Contenu | Style |
|---|---|---|---|
| 1 | Période | 12 mois (le mois en cours et les 11 précédents, par défaut), Année (civile en cours), Depuis le début ; retenue sur l'appareil. À droite du titre (62), à côté de ce qu'elle règle : les lignes 8 à 13 seulement, ni la phrase, ni l'analyse, ni les temps estimés | Bouton Menu (design, § 11) : le nom de la période et ▾ ; il ouvre le menu commun « Période », la période en cours marquée ; nom lu « Période : 12 mois » |
| 2 | Importer un fichier | Ouvre la feuille d'import (§ 6) ; seulement quand Strava n'est pas connecté (66 et page vide). Une fois connecté, l'import reste dans Mon profil, menu « Plus » de Strava | Lien, ou bouton secondaire (page vide) |
| 3 | Analyse | Dans le premier cadre, sous un filet : titre « Analyse » et sa date ; le premier paragraphe du texte de l'IA (§ 5) ; pas encore d'analyse : une phrase et le bouton 70 ; aucune séance de course faite : ni filet ni analyse | Titre de cadre commun, date en Texte discret ; texte `--t-texte` |
| 4 | Efforts retenus | Dans la feuille du calcul (il n'est plus sur la page) : les courses du Palmarès et les meilleurs tronçons des 6 derniers mois (§ 3.2.1) : par distance, le meilleur tronçon de course de chaque mois et le meilleur tronçon de trail ; rangés par distance, les efforts comptés avant le trail, du plus récent au plus ancien ; distance, temps, allure, date, origine (nom de la course, ou libellé de la séance avec km et D+) ; l'effort de référence en Accent ; un effort écarté reste dans la liste, en Texte discret, avec « écarté » ; un tronçon de trail, en Texte discret, avec « trail, non compté » | Tableau ; une ligne par cellule : plus large que l'écran, il défile, avec un dégradé et une flèche au bord droit (indice commun, design § 1) |
| 6 | Allures d'entraînement | Dans (63) : cinq types et leur plage (§ 3.3) ; dessous, « D'après Mon profil : VMA 15,0 km/h. » et, si la VMA estimée est différente, « Tes efforts récents donnent 13,5 km/h. » | Tableau, la valeur à droite |
| 8 | Volume | Barres, km par mois ; résumé « 32 km en octobre, mois en cours » ; seule ligne dépliée à l'arrivée | Ligne repliable ; barre du mois en cours plus pâle |
| 9 | D+ | Barres, m par mois ; résumé « 900 m en octobre, mois en cours » | Comme (8) |
| 10 | Allure-effort | Courbe, min:s par km-effort, axe retourné (plus haut = plus rapide) ; droite de tendance ; résumé : le dernier mois et la tendance, « 4:41 /km-effort · −4,5 s par mois » | Ligne repliable |
| 11 | Cadence | Courbe, pas/min ; repère horizontal à 170 ; résumé « 170 pas/min · +2 depuis août » | Ligne repliable |
| 12 | Efficience cardiaque | Courbe, battements par km-effort, axe retourné (plus haut = moins de battements) ; résumé « 734 battements · −16 depuis août » | Ligne repliable |
| 13 | Vers ton Objectif | Courbe D+ par km, réel (Accent) et cible (trait discret, pointillé), une étiquette par Objectif (« Nom · 50 m/km ») ; résumé « 28 m de D+ par km · il en faut 50 » (le premier Objectif à 10 m/km au moins) ; masqué si aucun Objectif n'atteint 10 m/km | Ligne repliable |
| 14 | Zones cardiaques | Dans (63) : Z1 à Z5, nom et plage en bpm (§ 3.5) ; à côté des allures sur ordinateur, dessous sur téléphone | Tableau, la valeur à droite |
| 18 | Aide | Une phrase par graphique (§ 3.6) | Texte secondaire |
| 19 | Temps estimés | Titre ; six tuiles (20) ; aide (22) ; lien (23) (§ 3.2) | Cadre, titre commun |
| 20 | Tuile | Libellé (VMA, Seuil, 5 km, 10 km, Semi, Marathon) ; grand chiffre : vitesse en km/h, une décimale (VMA, Seuil) ou temps h:mm:ss (distances) ; dessous l'allure en min:s par km ; trois colonnes, téléphone compris | Grand chiffre 1,5 rem (1 rem sur téléphone), libellé `--t-libelle` ; allure en Texte discret |
| 21 | Évolution | Dans la tuile : l'écart avec le calcul fait à la fin du mois précédent (§ 3.2.4) : « −2:24 », « +0:02 », « +1,2 km/h » ou « Stable » ; absent sans calcul au mois précédent | Texte discret, 0,8 rem ; pas de pastille (la pastille sert à choisir), pas de couleur |
| 22 | Aide des temps estimés | L'effort de référence et la date de comparaison (§ 3.2.4) | Texte secondaire |
| 23 | Voir le calcul | Ouvre la feuille « Calcul des temps estimés » ; absent quand les temps viennent de Mon profil (§ 3.2.2) | Lien (›) |
| 24 | Vitesse selon la durée | Graphique : durée en abscisse (h:mm, de 0 au marathon estimé, repères toutes les 15 min, 30 min ou 1 h), vitesse en km/h en ordonnée ; la courbe des temps estimés (Accent) ; les courses du Palmarès (rond plein, Texte), les meilleurs tronçons (rond creux, Texte discret), les efforts écartés (croix, Texte discret) ; les six repères estimés sur la courbe (petit carré Accent, nom à côté ; celui du Seuil dessous, près du 10 km) ; le trail n'y est pas ; un point touché montre « 10 km · 00:50:00 · 15 oct. 2026 » | Même dessin que les graphiques de la page |
| 25 | Texte du calcul | Trois phrases (§ 3.2.3) | Texte `--t-texte` |
| 59 | Phrase | « Est-ce que je progresse ? » en une phrase, calculée par le site, donc juste à chaque visite et pour tous les comptes (§ 3.8) | 1 rem, 600, Texte |
| 60 | Lire la suite | Déplie le reste de l'analyse, « Réduire » la referme ; absent quand elle tient en un paragraphe | Lien ; déroulé commun |
| 61 | Mettre à jour | « Mettre à jour avec l'IA », puis « 2 séances depuis » : les séances de course faites après l'analyse, ou reçues de Strava après elle ; absent s'il n'y en a pas | Bouton IA commun ([design](design.md), § 11), juste après 60 (dessous si la place manque), et texte secondaire |
| 70 | Analyser | Pas encore d'analyse : « Ton progrès le plus net et ce que tu peux travailler, en quelques lignes. », puis « Analyser avec l'IA » | Texte `--t-texte` ; bouton IA commun, secondaire, à la place de 60 et 61 |
| 62 | Mois par mois | Un cadre, une ligne repliable par indicateur (8 à 13) : titre, résumé dessous, petite courbe (64) à droite ; au toucher, le graphique remplace le résumé et la petite courbe. L'ordre va de ce qu'on fait (volume, D+) à ce qu'on y gagne (allure-effort, efficience, cadence), puis à l'Objectif. L'état des lignes tient quand la période change, pas d'une visite à l'autre | Titre de cadre ; lignes séparées par un filet, comme la page d'une course |
| 63 | Repères d'entraînement | Allures (6) et zones (14), repliées : on les consulte, on ne les suit pas ; résumé : la VMA, d'où elle vient, et la Z2 ; rien de renseigné : « À renseigner dans Mon profil » | Cadre, une ligne repliable |
| 64 | Petite courbe | La forme des 12 derniers mois au plus de la période ; mêmes barres ou courbe, même sens de lecture que le graphique ; à partir de trois mois pour une courbe | 5 × 1,6 rem ; trait en Texte discret, dernier mois en Accent, cible en pointillé ; invisible aux lecteurs d'écran (le résumé dit la valeur) |
| 65 | Synchronisation | « Synchronisé avec Strava le … », puis « Powered by Strava » | Texte secondaire, en bas de page |
| 66 | Rappel | « Reçois tes séances d'elles-mêmes : Connecter Strava › ou Importer un fichier » ; « Reconnecter » si la connexion a expiré | Texte secondaire et deux liens, en haut de page |

Graphiques : même dessin que le graphique de progression du Palmarès ([Palmarès](module-palmares-specification.md), § 12), SVG natif, axes à `--t-libelle` (comme les autres graphiques du site), un seul accent ; un point touché montre sa valeur. Un mois sans donnée n'a ni barre ni point. **Un seul sens de lecture** : quand un indicateur dit un progrès, sa courbe monte ; une barre part toujours de zéro.

Les n° 5 (tableau des temps estimés) et 7 (bilan de la période) n'existent plus : les totaux de la période sont dans l'aide du Volume et du D+.

Page vide (aucune séance faite), forme commune (design, § 1) : « Aucune séance faite pour l'instant. Connecte Strava pour recevoir tes séances, ou note-les dans Mon calendrier. », « Connecter Strava » en bouton principal (vers la section Strava de Mon profil), « Importer un fichier » en second. Strava déjà connecté : « Les prochaines arriveront d'elles-mêmes ; importe un fichier pour ton historique. » et « Importer un fichier » seul. Le bloc 19 reste, d'après Mon profil (§ 3.2.2).

## 3. Calculs

**Séances comptées** : les séances de course faites de la période (type Course à pied), avec leur réalisé (durée, distance, D+, FC moyenne) ou, à défaut, leur prévu. Une séance importée porte en plus sa **pratique** (course, trail, tapis, marche, randonnée), sa cadence et ses meilleurs temps ; une séance saisie compte comme « course ».

- **Volume, D+, D+ par km** : toutes les pratiques.
- **Allure-effort, efficience cardiaque, cadence, meilleurs temps** : course, trail et tapis seulement (la marche fausserait l'allure).
- **km-effort, allure-effort** : définitions de la [spécification générale](specification-generale.md), § mesures communes. Une séance sans distance ou sans durée ne compte pas dans l'allure.

| Graphique | Valeur d'un mois |
|---|---|
| Volume | Somme des distances, km, une décimale |
| D+ | Somme des D+, m |
| Allure-effort | Somme des durées ÷ somme des km-effort, min:s par km-effort |
| Cadence | Moyenne des cadences pondérée par la durée, pas/min, arrondie à l'unité ; séances sans cadence ignorées |
| Efficience cardiaque | Somme des battements (FC moyenne × durée en min) ÷ somme des km-effort des mêmes séances, arrondie à l'unité ; séances sans FC ignorées ; plus bas = meilleur |
| Vers ton Objectif | D+ du mois ÷ volume du mois, m/km, une décimale |

Tendance de l'allure-effort : droite des moindres carrés sur les mois de la période qui ont une valeur (trois au moins), en secondes par km-effort et par mois.

### 3.1 Meilleurs tronçons

Distances : 1 km, 5 km, 10 km, 15 km, 20 km, semi-marathon, 30 km, marathon. Pour chacune et pour chaque séance importée de course ou de trail (pas le tapis, dont la distance n'est pas mesurée par le GPS), le temps le plus court sur un tronçon continu de cette distance. Ils sont calculés à l'import (§ 6) ou lus à la synchronisation, qui complète aussi ceux qui manquent aux 7 derniers mois ([Connexion Strava](module-strava-specification.md), § 4) ; les traces elles-mêmes ne sont pas gardées. Ils servent aux temps estimés (§ 3.2) et sont listés dans la feuille du calcul (4), sur les 6 derniers mois.

### 3.2 Temps estimés

Une courbe vitesse-durée, tirée des meilleurs efforts du coureur, donne le temps qu'il peut tenir sur chaque distance et la vitesse qu'il peut tenir sur chaque durée. Calcul refait à chaque affichage, dans le navigateur ; pas d'IA, rien d'enregistré.

#### 3.2.1 Efforts

**Fenêtre** : les 6 derniers mois, jusqu'à aujourd'hui (pas la période (1)).

- **Courses** : les courses **courues** du Palmarès sur route, à distance fixe, avec un temps (pas d'abandon).
- **Meilleurs tronçons** (§ 3.1) des séances de **course** (pas le trail, que le D+ ralentit ; pas le tapis) : pour chaque distance, le meilleur de chaque mois.
- **Équivalent 10 km** d'un effort de distance D en temps T : T × (10 000 ÷ D)^e, où e est l'exposant du coureur (§ 3.2.3).
- **Effort écarté** : un tronçon dont l'équivalent 10 km est plus de 10 % plus rapide que celui de tous les autres efforts, ceux de la même séance compris (erreur de GPS probable). Une séance rapide confirmée par une autre de ses distances compte donc, même si le reste de la fenêtre n'est fait que de footings. Une course n'est jamais écartée. Limite : une sortie à vélo enregistrée en course à pied n'est pas écartée.
- **Référence** : le meilleur équivalent 10 km des efforts retenus. Un footing tranquille ne le baisse pas : seul le meilleur effort compte.

#### 3.2.2 Valeurs

- **Distances** (5 km, 10 km, semi, marathon) : temps = référence × (D ÷ 10 000)^e, à la seconde ; allure en min:s par km.
- **VMA** : la vitesse tenue **6 minutes** sur la courbe ; **Seuil** : la vitesse tenue **1 heure**. Distance tenue en t secondes : 10 000 × (t ÷ référence)^(1 ÷ e) ; vitesse en km/h, une décimale.
- **Sans effort dans la fenêtre** : le repère de Mon profil devient le seul effort. Une VMA compte comme 6 minutes à cette vitesse ; un temps sur 10 km ou sur semi, comme une course. Aide : « D'après ta VMA de Mon profil (15,0 km/h). » ou « D'après ton repère de Mon profil : 10 km en 00:45:30. » ; pas d'évolution, pas de lien (23).
- **Ni effort ni repère** : à la place des tuiles, « Renseigne ta VMA dans Mon profil. », lien vers la feuille Mon profil.

#### 3.2.3 Exposant du coureur

- Il dit combien le coureur ralentit quand la distance augmente. Par défaut **1,06** (formule de Riegel, 1981).
- **Tiré de ses courses** quand le Palmarès a, sur **24 mois**, au moins deux courses sur route courues dont la plus longue fait au moins le double de la plus courte : le meilleur temps de chaque distance, puis la droite des moindres carrés de ln(temps) selon ln(distance) ; sa pente est l'exposant, ramenée entre **1,03 et 1,12**.
- **Texte du calcul (25)** :
  - « Chaque point est un effort : une distance courue en un temps donné, en course ou à l'entraînement. Ton meilleur effort des 6 derniers mois fixe la courbe, qui le prolonge sur toutes les durées. »
  - « Quand la distance double, tu perds 4,2 % de vitesse » + « (d'après tes courses). » ou « (valeur moyenne : il faut deux courses sur route de distances bien différentes pour calculer la tienne). » ; perte = 2^(e − 1) − 1, une décimale.
  - « Sur marathon, l'estimation suppose l'entraînement qui va avec : sans sorties longues, compte plus. »

#### 3.2.4 Évolution (21) et aide (22)

- **Évolution** : le même calcul fait au dernier jour du mois précédent (fenêtre des 6 mois qui finissent ce jour-là, sans le repli sur Mon profil) ; écart du temps (« −2:24 », en m:ss, « +0:02 » sous la minute) ou de la vitesse (« +1,2 km/h ») ; « Stable » sous 0,5 % ; absente si ce calcul n'a aucun effort.
- **Aide** : « D'après ton 10 km du 15 oct. 2026 (00:50:00), le meilleur de tes 6 derniers mois. » (une course : « D'après Semi de San Sebastián, 01:56:05, le 4 oct. 2026, le meilleur de tes 6 derniers mois. ») ; puis « Évolution depuis le 30 sept. » quand elle s'affiche.

### 3.3 Allures d'entraînement

D'après la VMA de Mon profil (ou, à défaut, celle qu'on tire du repère d'allure : vitesse du 10 km ÷ 0,90, du semi ÷ 0,85), comme Mon plan : Mon profil reste la seule source des allures, la VMA estimée (19) ne la remplace pas.

| N° | Type | Plage |
|---|---|---|
| 1 | Endurance | moins de 75 % de la VMA |
| 2 | Marathon | 75 à 85 % |
| 3 | Seuil | 85 à 92 % |
| 4 | VMA | 95 à 105 % |
| 5 | Sprint | plus de 105 % |

Allures en min:s par km, à la seconde ; « plus lente que » pour la 1, « plus rapide que » pour la 5. Sans VMA ni repère : le même message qu'en § 3.2.2.

### 3.4 Résumés des lignes

- **Volume, D+** : le mois en cours, « 32 km en octobre, mois en cours » ; les totaux de la période sont dans l'aide (§ 3.6).
- **Allure-effort** : le dernier mois qui a une valeur, puis la tendance (« −4,5 s par mois », « stable » quand elle s'arrondit à zéro, rien sous trois mois).
- **Efficience, cadence** : le dernier mois qui a une valeur, moins le premier de la période : « −16 depuis août » (avec l'année si ce premier mois a plus d'un an), « stable depuis août » s'il n'a pas bougé.
- **Vers ton Objectif** : le D+ par km du dernier mois, et celui de l'Objectif.
- Aucune valeur sur la période : « Pas encore de donnée sur la période ».

### 3.5 Zones cardiaques

Méthode de Karvonen, sur la réserve cardiaque (FC max − FC de repos de Mon profil) : Z1 Récupération 50 à 60 %, Z2 Endurance fondamentale 60 à 70 %, Z3 Endurance active 70 à 80 %, Z4 Seuil 80 à 90 %, Z5 VMA 90 à 100 % ; borne = FC de repos + pourcentage × réserve, arrondie à l'unité. Sans FC max ou sans FC de repos : « Renseigne ta FC max et ta FC de repos dans Mon profil. », lien vers la feuille. La FC max et la FC de repos ne sont pas affichées sur la page.

### 3.6 Lignes d'aide (18)

| Graphique | Aide |
|---|---|
| Volume | « 70 km sur 12 mois, toutes pratiques. » (« en 2026 », « depuis le début » selon la période), puis « Octobre, plus pâle, est en cours. » |
| D+ | « 1 600 m sur 12 mois, toutes pratiques. », puis la même fin |
| Allure-effort | « La courbe monte = tu progresses. 100 m de D+ comptent comme 1 km à plat. » + tendance (« Tendance : −1,6 s par km-effort et par mois. ») |
| Efficience cardiaque | « La courbe monte = tu progresses : moins de battements de cœur pour 1 km-effort. » |
| Cadence | « Pas par minute, moyenne du mois. La zone efficiente se situe autour de 170 à 180. » |
| Vers ton Objectif | « Mètres de D+ par km courus, comparés à ceux de tes Objectifs. » |

### 3.7 Cible de « Vers ton Objectif »

Pour chaque course au rôle Objectif à venir, la cible au mois de la course est son D+ par km (D+ ÷ distance). La cible monte en ligne droite, mois par mois, depuis la valeur réelle du premier mois de la période jusqu'au premier Objectif, puis d'un Objectif au suivant. Pas de cible après le dernier Objectif. Graphique masqué si aucun Objectif n'atteint 10 m/km (profil route).

### 3.8 Phrase du haut de page (59)

Elle ne dépend pas de la période choisie. Le premier cas qui convient :

| Cas | Phrase |
|---|---|
| 10 km estimé (§ 3.2), meilleur qu'à la fin du mois précédent | « Tu progresses : 10 km estimé en 00:50:00, 1 min 30 s de mieux qu'au 30 sept. » |
| … le même, à 0,5 % près | « Tu tiens ton niveau : 10 km estimé en 00:50:00, comme au 30 sept. » |
| … moins bon | « Ton 10 km estimé recule : 00:51:30, 1 min 30 s de plus qu'au 30 sept. » |
| Sans comparaison possible : tendance de l'allure-effort sur 12 mois (trois mois au moins) | « Tu progresses : ton allure-effort gagne 4,5 s par mois. », « Tu tiens ton niveau : ton allure-effort est stable. » (moins de 0,5 s), « Ton allure-effort recule de 2,0 s par mois. » |
| Ni l'un ni l'autre | « Encore trop peu de séances pour dire si tu progresses. » |

## 4. Ce qui ne s'affiche pas

Ni FC de repos ni FC max (elles servent aux zones et restent dans Mon profil) ; ni renforcement ; ni nom d'appareil ni provenance des chiffres.

## 5. Analyse de l'IA

- Un seul bloc (3), dans le premier cadre, **1 500 caractères au plus**. Le **premier paragraphe** dit l'essentiel en deux phrases (220 caractères au plus : le progrès le plus net, puis le point à travailler) ; il est seul affiché tant que le coureur ne touche pas « Lire la suite ». Puis un court paragraphe par indicateur qui a quelque chose à dire, et deux ou trois pistes d'amélioration. Tutoiement, phrases factuelles, chiffres tirés des données seulement ; ni appareil, ni provenance, ni renforcement ; vocabulaire du glossaire.
- Données envoyées : les valeurs mensuelles de la période, les meilleurs tronçons, les temps estimés (VMA, seuil, distances, évolution), les allures, les zones, les Objectifs à venir (nom, date, distance, D+) et le niveau de Mon profil ; jamais le nom ni l'adresse.
- **Elle se propose, elle ne part jamais d'office** : la première au toucher de **« Analyser avec l'IA »** (70), dès qu'une séance de course est faite ; les suivantes au toucher de **« Mettre à jour »** (61), affiché seulement s'il y a des séances depuis. Ni la visite, ni un import, ni une synchronisation Strava ne la lancent : le coureur voit qu'elle est dépassée et décide. Elle compte dans la jauge de l'IA du mois ([Préférences](module-preferences-specification.md), § 6 bis) ; épuisée : « Ton IA du mois est épuisée, elle revient le 1er nov. », l'analyse reste. L'analyse est enregistrée et s'affiche telle quelle à la visite suivante, avec sa date.
- Réservée aux pilotes au début, comme les séances de l'IA (secret `PILOTES`) ; un autre compte lit « Réservé aux comptes pilotes pour l'instant. » au toucher, comme pour les autres boutons de l'IA.
- Par sécurité, une phrase qui citerait un appareil, une provenance ou le renforcement est retirée du texte affiché.
- Fonction Supabase `analyser-stats` (secret `ANTHROPIC_API_KEY`) ; panne : « Analyse impossible pour l'instant. », l'analyse précédente reste.
- Pendant le calcul : l'attente commune (trois traits, « Analyse avec l'IA… » ; [design](design.md), § 1) à la place du texte.

## 6. Import de l'export Strava

**Où** : « Importer un fichier » de Mes stats tant que Strava n'est pas connecté (2), et « Importer un export » au menu « Plus » de la section **Strava** de Mon profil, son usage et la date du dernier import dessous ([Connexion Strava](module-strava-specification.md), § 2) ; le bilan s'affiche sous ses boutons. Les deux ouvrent la même feuille. Strava non connecté : en haut de Mes stats, le rappel (66), vers cette section.

```
┌ (15) IMPORTER MES ACTIVITÉS ─────────────────────┐
│ Aide : sur strava.com, Paramètres › Mon compte ›   │
│ Télécharger ou supprimer votre compte › Demander   │
│ une archive ; Strava envoie un fichier ZIP.        │
│ [Choisir le fichier ZIP]                           │
│ (16) 6 activités : 6 nouvelles                      │
│                         [Annuler] (17) [Importer]  │
└───────────────────────────────────────────────────┘
```

| N° | Élément | Contenu |
|---|---|---|
| 15 | Feuille | Feuille commune, titre « Importer mes activités » ; aide en texte secondaire |
| 16 | Bilan | Après lecture du fichier, avant tout enregistrement : nombre d'activités, nouvelles, déjà importées, ignorées ; barre d'avancement pendant la lecture |
| 17 | Importer | Enregistre (« Import en cours… » et les trois traits de l'attente, [design](design.md), § 1) ; puis « 6 séances hors plan ajoutées : associe-les à ton plan depuis le Calendrier. », la feuille se ferme, la page se recalcule ; l'analyse ne part pas, « Mettre à jour » la propose |

**Lecture**, dans le navigateur : le fichier ZIP n'est jamais envoyé ; seules les valeurs ci-dessous sont enregistrées.

- `activities.csv` : une ligne par activité (identifiant, date et heure, nom, pratique, temps de déplacement, distance, D+, FC moyenne et maximale, cadence moyenne, nom du fichier de trace). Les en-têtes sont lus en anglais ou en français.
- Les traces (`activities/`, FIT, GPX ou TCX, compressées ou non) : meilleurs temps (§ 3.1), et cadence quand la ligne n'en a pas.
- Une cadence lue sous 120 est celle d'une seule jambe : elle est doublée.
- **Tous les sports** sont gardés (20 déc. 2026), avec le type de séance de leur sport ([Connexion Strava](module-strava-specification.md), § 4 bis) : le type de l'activité se lit en anglais ou en français (nom de l'application Strava ou code, casse, accents et espaces ignorés) ; un type inconnu est **ignoré**. Pratiques : course, trail, tapis (course virtuelle), marche, randonnée ; **autre** pour tous les autres sports, qui restent **hors des chiffres de la page** (§ 3 à 5 : volume, allures, meilleurs tronçons, zones, analyse) et hors de l'IA.

**Doublons et rattachement**

- Une activité déjà importée (même identifiant) n'est pas reprise ; réimporter le même fichier ne change rien.
- Chaque activité gardée devient une **séance hors plan**, faite, du type de son sport (Course à pied pour la course, le trail et le tapis), au libellé du nom de l'activité (100 caractères au plus ; nom générique d'un autre sport : « Vélo · 12,7 km », Connexion Strava, § 4 bis), avec son réalisé selon les mesures du type. Elle s'affiche dans le Calendrier comme toute séance, et compte partout (Nutrition, Mes stats, En un coup d'œil) ; sa ligne discrète finit par « Strava ».
- Rien n'est rempli tout seul : le coureur **associe** la séance hors plan à la séance du plan (§ 6.1).

### 6.1 Associer une séance hors plan à une séance du plan

L'association se fait **en cochant la séance du plan** : la feuille « Effort et sensations » propose d'abord les séances reçues de Strava, puis la saisie à la main.

**« Est-ce cette séance Strava ? »** (27 décembre 2026) : rien n'est associé d'office. **Cas évident** : une activité de course à pied importée, pas gardée hors plan, seule activité de course de son jour, le jour d'une **seule** séance de course du plan pas faite. À l'ouverture de Mon plan ou du Calendrier, ou quand une synchronisation finit pendant que l'une de ces pages est ouverte, la feuille « Effort et sensations » de la séance prévue s'ouvre avec la question :

```
(67) Est-ce cette séance Strava ?
(68) (•) mar. 20 oct. · Course en extérieur
         25,9 km · 02:37:37
(69) ( ) Non, la garder hors plan
─────────────────────────────────────────
     Ressenti, Réalisé, Commentaire
     [ Enregistrer ]
```

| N° | Élément | Règle |
| --- | --- | --- |
| 67 | Question | À la place de « Ta séance sur Strava » (52), même encart à contour Accent |
| 68 | La séance reçue | Choisie ; son réalisé en lecture dans la feuille ; un retour déjà noté sur elle s'y retrouve. « Enregistrer » l'associe et note l'effort en une fois, puis l'analyse est proposée |
| 69 | Non, la garder hors plan | L'effort, le réalisé et le commentaire disparaissent ; « Enregistrer » la garde hors plan, la séance prévue reste à faire, la question ne revient plus |

- **Fermée sans répondre** : rien ne change, et la question ne se repose pas d'elle-même (retenu sur l'appareil) ; la fenêtre de la séance prévue propose toujours « Associer et noter ».
- **Quand** : la plus récente des 7 derniers jours, une question par visite ; jamais par-dessus une fenêtre ouverte (ce sera à la visite suivante). Deux séances prévues ou deux activités ce jour-là, une activité un autre jour : pas de question d'elle-même, on associe en cochant.
- **Tant qu'il n'y a pas de réponse**, le plan ne compte la course qu'une fois : dans le graphique et dans ce qui part à l'IA, la course reçue est là et la séance prévue n'y est ni faite ni manquée ; un plan refait ne remplace pas cette séance prévue.

```
VUE SEMAINE (Calendrier) ET « CETTE SEMAINE » (Mon plan)
 15 │▌     ▂▄ Endurance                                  (46)  ☑  (+)
jeu.│▌(47) 00:48:08 · 8,9 km · 25 m D+
    │▌     prévu 00:32:00 · 5 km
 16 │┆(48) Course en extérieur                                  ☑  (+)
ven.│┆     00:38:36 · 6,4 km · 44 m D+
    │┆(49) Strava · hors plan

FEUILLE « EFFORT ET SENSATIONS », en cochant une séance du plan
┌ (50) COURSE À PIED · MER. 9 DÉC.                      ✕ ┐
│ (51) Endurance · 32 min · 5 km                          │
│ (52) Ta séance sur Strava                               │
│ (53) ◉ ven. 11 déc. · Course en extérieur               │
│        6,4 km · 38:36                                   │
│      ○ mer. 9 déc. · Footing                            │
│ (54) ○ Saisir à la main                                 │
│ (55) Effort perçu, sensations, douleur                  │
│ (56) Réalisé (en lecture si une séance Strava est choisie)│
│ (57) Commentaire                                        │
│ (58)                 [Enregistrer]                      │
└─────────────────────────────────────────────────────────┘

PETITE FEUILLE « ASSOCIER UNE SÉANCE »
┌ (41) ASSOCIER UNE SÉANCE                             ✕ ┐
│ (42) Allure semi : 1 500 m · mar. 1 déc.               │
│ (43) ○ mar. 1 déc. 07:23 · Course en extérieur         │
│        6,4 km · 39 min                                 │
│      ○ jeu. 3 déc. 18:36 · Course en extérieur         │
│        4,2 km · 24 min                                 │
│ (44)                 [Associer]                        │
└────────────────────────────────────────────────────────┘
```

| N° | Élément | Contenu |
|---|---|---|
| 46 | État « faite » | La case cochée, sans libellé à côté, nom lisible : **plus de texte barré**, nulle part (vues compactes : case cochée, ou « ✓ » devant quand il n'y a pas de case) |
| 47 | Réalisé | Séance faite avec un réalisé : le réalisé d'abord, puis « prévu … » sur la ligne suivante s'il diffère |
| 48 | Carte d'une séance hors plan importée | Bord gauche en pointillés, ni traits d'intensité, son nom ; ligne discrète « durée · distance · D+ » ; aucune question dessous |
| 49 | Mention | « Strava · hors plan », en seconde ligne |
| 50–51 | En-tête de la feuille | Type, jour, nom et détail de la séance du plan (inchangés) |
| 52–53 | Ta séance sur Strava | Tuiles de choix : les séances hors plan importées, non associées, **du même groupe** que la séance du plan (Course à pied avec Course à pied ; Vélo avec les sports sur roues… : Connexion Strava, § 4 bis), à **3 jours au plus** de la séance du plan ; la plus proche en date d'abord (puis la distance la plus proche du prévu), **déjà choisie** ; date, libellé, distance, durée. Aucune : la partie n'apparaît pas |
| 54 | Saisir à la main | Dernière tuile ; rend les champs du réalisé vides et modifiables |
| 55–57 | Retour | Inchangé ; le réalisé (56) est celui de la séance Strava choisie, en lecture |
| 58 | Enregistrer | Séance Strava choisie : elle est **associée** (règle ci-dessous), puis le retour s'enregistre et l'analyse de la séance est proposée, **avec le réalisé reçu de Strava** ([Connexion Strava](module-strava-specification.md), § 7) |

| 41 | Feuille « Associer une séance » | Petite feuille, pour associer après coup, depuis la fenêtre d'une séance du plan pas faite ([Préparation](module-preparation-specification.md), § 5.5, 25) : lien « Associer une séance » (séance Strava à 4 à 7 jours). À 3 jours au plus : l'encart « Ta séance sur Strava », et le bouton du bas devient « Associer et noter » (feuille « Effort et sensations », 52) |
| 42 | Rappel | La séance du plan et sa date |
| 43 | Liste | Tuiles de choix : les séances hors plan importées non associées, du même groupe, des 7 jours avant et après la séance, la plus proche en date d'abord ; date et heure, libellé, distance, durée |
| 44 | Associer | Bouton principal, collé en bas, inactif tant que rien n'est choisi ; touché : grisé, « Association en cours… » et les trois traits de l'attente sous la liste |

**Associer** (même règle pour tous les sports, dans un même groupe) : la séance du plan devient faite, garde son type et son libellé, et reçoit le réalisé (durée, distance, D+, FC, selon les mesures de son type), sauf si elle a déjà un réalisé saisi (la saisie l'emporte) ; l'activité lui est rattachée (cadence, meilleurs temps) ; un retour saisi sur la séance hors plan (effort, sensations, douleur, commentaire) passe sur elle ; la séance hors plan est **supprimée** (elle ne compte pas deux fois). « Associé. » Depuis la petite feuille (41), la feuille « Effort et sensations » s'ouvre ensuite, si l'effort n'est pas noté.

**Voir sur Strava ↗** : lien de la fenêtre d'une séance hors plan importée, vers l'activité sur strava.com.

**Dissocier** : lien de la fenêtre d'une séance associée ; confirmation « Dissocier cette séance ? » ; les trois traits de l'attente à droite du lien ; la séance hors plan revient (valeurs de l'activité, retour compris), gardée hors plan (la question ne se repose pas), la séance du plan perd le réalisé venu de l'activité et n'est plus faite.

**Erreurs** : fichier qui n'est pas un ZIP, ou ZIP sans `activities.csv` : « Ce fichier n'est pas un export Strava. » ; panne d'enregistrement : « Import impossible pour l'instant. », rien n'est enregistré.

**À vérifier avant la construction** : sur une archive réelle d'un pilote (sans la verser au dépôt), les intitulés des colonnes et l'unité de la cadence.

## 7. Données

Évolutions `045-mes-stats.sql`, `060-association.sql` et `063-hors-plan-garde.sql` ([modèle de données](modele-donnees.md), § 5 ter) : tables **`activites`** et **`analyses_stats`**, valeur `import` pour l'origine d'une séance ; règles par ligne (chacun ne lit et n'écrit que ses lignes). Préférences : clé de menu « Stats ». L'évolution 060 ajoute le nom de l'activité (`activites.nom`), pour recréer la séance hors plan à la dissociation ; l'évolution 063, `seances.hors_plan_garde` (« Non » de la version 0.6, plus proposé : une séance ainsi marquée n'est pas proposée en cochant).

**À faire dans Supabase** : coller l'évolution 045 ; créer la fonction `analyser-stats` (`supabase/functions/analyser-stats/index.ts`), avec les secrets `ANTHROPIC_API_KEY` et `PILOTES` déjà en place.

## 8. Contrôles

Jeu d'essai : banc d'essai au mardi 20 octobre 2026, utilisateur fictif dédié, sans autre séance faite que celles-ci ; Mon profil : VMA 15 km/h, FC max 186, FC de repos 52 ; Palmarès : Semi de San Sebastián (4 oct. 2026, 1:56:05) ; un Objectif fictif à venir de 40 km et 2 000 m de D+ en avril 2027 (50 m/km) ; une séance du plan « Endurance », 10 km, le 15 octobre, pas faite ; une séance saisie faite le 18 octobre : 8,0 km, 45 min, 40 m de D+, FC 140.

Export fictif (`export-fictif.zip`, données fictives, traces à allure régulière) :

| Activité | Date | Pratique | Distance | Temps | D+ | FC moy. | Cadence lue |
|---|---|---|---|---|---|---|---|
| A1 | 15 août | Course | 10,0 km | 55:00 | 100 | 150 | 84 |
| A2 | 12 sept. | Trail | 20,0 km | 2:10:00 | 600 | 145 | 82 |
| A3 | 20 sept. | Tapis | 8,0 km | 40:00 | 0 | 148 | 86 |
| A4 | 3 oct. | Vélo | 40,0 km | 1:20:00 | 200 | 130 | — |
| A5 | 10 oct. | Randonnée | 12,0 km | 2:30:00 | 800 | 120 | — |
| A6 | 15 oct. | Course | 12,0 km | 1:00:00 | 60 | 152 | 85 |

Résultats attendus :

- **Import** : bilan « 6 activités : 6 nouvelles » ; après « Importer » : « 6 séances hors plan ajoutées : associe-les à ton plan depuis le Calendrier. » ; la séance du plan du 15 octobre n'est pas faite et n'est pas faite ; la séance hors plan porte « Strava » en tête et « Hors plan » ; cadences enregistrées 168, 164, 172, 170 ; A4 devient une séance hors plan Vélo (pratique « autre »), A5 une séance Randonnée ; volume, allures et meilleurs tronçons sont ceux d'avant cette version (A4 n'y compte pas).
- **Associer** (en cochant) : la séance du 15 octobre est faite, réalisé 12,0 km, 1:00:00, 60 m, FC 152 ; la séance hors plan du 15 octobre a disparu ; « Associer une séance » de la fenêtre d'une autre séance du plan (saisie à la main, 20 octobre) liste les séances hors plan des 7 jours autour, du même groupe seulement (ni la randonnée du 10 octobre, ni le vélo du 3). **Dissocier** : la séance hors plan revient, la séance du 15 octobre n'est plus faite. Second import du même fichier : « 6 activités : 0 nouvelle, 6 déjà importées », « Importer » grisé, rien d'écrit. Un fichier texte : « Ce fichier n'est pas un export Strava. »
- **« Est-ce cette séance Strava ? »** (groupes `preparationRattachement` et `propositionAnalyse`) : plan écrit le 20 octobre, activité de 8 km importée le mar. 20 (jour d'une séance prévue), Mon plan ouvert le 22 : la question, la séance reçue choisie, rien d'associé ; ce qui part à l'IA contient la course, pas la séance prévue ; le graphique n'a qu'une brique ce jour-là. Fermée : rien ne change ; visite suivante : pas de question, « Associer et noter » dans la fenêtre ; Mon profil change de jours, le plan est refait : la séance prévue est toujours là. Calendrier : même question ; « Enregistrer » sans effort est refusé ; effort 4 : séance faite (8 km), séance hors plan retirée, analyse proposée. « Dissocier » : elle revient gardée hors plan, sans question ensuite. « Non » : l'effort disparaît, la course reste hors plan, la question ne revient pas. Deux activités le 20, ou une activité de plus de 7 jours : pas de question.
- **Cocher** : séance du plan « Endurance » le 15 octobre et séance hors plan importée de 12 km la veille (pas un cas évident, pas de question d'elle-même) : aucune question sous les cartes ; cocher la séance du plan ouvre la feuille avec « Ta séance sur Strava » (la séance du 15 choisie, « Saisir à la main » en dernier), distance réalisée 12 en lecture ; effort 4, Enregistrer : associée. Avec « Saisir à la main » : champs vides et modifiables, la séance Strava reste hors plan.
- **Carte faite** : après Associer, la case cochée, « 01:01:00 · 10,2 km · 60 m D+ », puis « prévu 01:00:00 · 10 km » sur sa ligne ; aucun texte barré.
- **Association sans écraser** : avec un réalisé saisi (11,0 km) sur la séance du 15 octobre avant l'import, puis Associer : il reste à 11,0 km, modifiable dans la feuille de l'effort qui s'ouvre ; la cadence 170 lui est rattachée.
- **Volume** : août 10,0 ; sept. 28,0 ; oct. 32,0 km. **D+** : 100 ; 600 ; 900 m (le vélo n'y est pas).
- **Allure-effort** : août 5:00 ; sept. 5:00 ; oct. 5:00 /km-effort (la randonnée n'y entre pas).
- **Cadence** : août 168 ; sept. 166 ; oct. 170. **Efficience cardiaque** : août 750 ; sept. 729 ; oct. 734.
- **Vers ton Objectif** : réel août 10,0 ; sept. 21,4 ; oct. 28,1 m/km ; cible sept. 15,0 ; oct. 20,0 ; nov. 25,0 … avril 2027 50,0 ; étiquette « · 50 m/km » ; sans cet Objectif, graphique masqué.
- **Page** : quatre cadres dans l'ordre (59, 19, 62, 63) ; Volume seul déplié ; résumés « 900 m en octobre, mois en cours », « 5:00 /km-effort · stable », « 734 battements · −16 depuis août », « 170 pas/min · +2 depuis août », « 28 m de D+ par km · il en faut 50 », « VMA 15,0 km/h, de Mon profil · Z2 132 à 146 bpm » ; totaux dans l'aide : 70 km et 1 600 m sur 12 mois ; barre d'octobre plus pâle ; axes de l'allure-effort et de l'efficience retournés ; une ligne dépliée montre son graphique et cache son résumé ; un seul mois de données : pas de petite courbe.
- **Phrase du haut** : « Tu progresses : 10 km estimé en 00:50:00, 5 min de mieux qu'au 30 sept. » ; chaque cas du § 3.8 ; une seule séance : « Encore trop peu de séances… ».
- **Efforts retenus** (feuille du calcul, 4) : 1 km 00:05:00 (15 oct.), 00:05:30 (15 août), 00:06:30 (12 sept., « trail, non compté ») ; 5 km 00:25:00, 00:27:30, 00:32:30 (trail) ; 10 km 00:50:00 (en Accent), 00:55:00, 01:05:00 (trail) ; 15 km 01:37:30 et 20 km 02:10:00 (trail) ; Semi-marathon 01:56:05, Semi de San Sebastián ; le tapis n'y est pas. Graphique : 7 efforts (sans le trail), 6 repères, la courbe ; « Meilleurs tronçons » n'est plus sur la page.
- **Temps estimés** (19), exposant 1,06 (une seule course au Palmarès) ; référence : le 10 km du 15 oct. (00:50:00), le Semi valant 00:52:37 et le 10 km du 15 août 00:55:00 : VMA 13,5 km/h (4:26 /km), Seuil 11,9 km/h (5:03 /km), 5 km 00:23:59 (4:48 /km), 10 km 00:50:00 (5:00 /km), semi 01:50:19 (5:14 /km), marathon 03:50:01 (5:27 /km). Aide : « D'après ton 10 km du 15 oct. 2026 (00:50:00), le meilleur de tes 6 derniers mois. Évolution depuis le 30 sept. »
- **Évolution** (calcul au 30 sept., référence : le 10 km du 15 août) : VMA +1,2 km/h, Seuil +1,0 km/h, 5 km −2:24, 10 km −5:00, semi −11:02, marathon −23:00.
- **Texte du calcul** : « Quand la distance double, tu perds 4,2 % de vitesse (valeur moyenne : … ». Avec en plus un 10 km fictif au Palmarès en 00:50:00 le 20 sept. 2026 : exposant tiré des courses 1,13, ramené à 1,12 ; « tu perds 8,7 % de vitesse (d'après tes courses). » ; 5 km 00:23:00, semi 01:55:22, marathon 04:10:46, VMA 15,1 km/h, Seuil 11,8 km/h.
- **Effort écarté** : un tronçon fictif de 1 km en 2:30 ajouté à la séance du 15 oct. (équivalent 00:28:42, bien plus rapide que le Semi et que les 5 et 10 km de la même séance) : écarté, croix sur le graphique, « écarté » dans la liste ; les temps estimés ne changent pas.
- **Séance rapide confirmée** : sans le Semi, un footing seul en août (1 km 6:30, 5 km 35:50, 10 km 01:15:00), une autre séance en octobre moins rapide que celle du 15 (1 km 5:20, 5 km 27:30, 10 km 00:58:20) : rien n'est écarté, les temps estimés restent ceux du 10 km du 15 oct. (00:50:00).
- **Repli sur Mon profil** : sans A1, A6 ni le Semi, d'après la VMA de 15 km/h : VMA 15,0 km/h, Seuil 13,2 km/h, 5 km 00:21:30, 10 km 00:44:49, semi 01:38:54, marathon 03:26:12 ; aide « D'après ta VMA de Mon profil (15,0 km/h). » ; ni évolution ni « Voir le calcul ». Sans VMA non plus : « Renseigne ta VMA dans Mon profil. ».
- **Période** : passer de 12 mois à « Depuis le début » ne change ni la phrase ni le bloc 19, et garde les lignes dépliées.
- **Allures** : Endurance plus lente que 5:20 ; Marathon de 5:20 à 4:42 ; Seuil de 4:42 à 4:21 ; VMA de 4:13 à 3:49 ; Sprint plus rapide que 3:49 ; dessous, « D'après Mon profil : VMA 15,0 km/h. Tes efforts récents donnent 13,5 km/h. »
- **Zones** : Z1 119–132, Z2 132–146, Z3 146–159, Z4 159–173, Z5 173–186 bpm ; sans FC de repos : le message et le lien vers Mon profil.
- **Analyse** (réponse simulée) : au plus 1 500 caractères ; un texte de 1 600 est coupé à la dernière phrase entière ; aucun des mots « Huawei », « Garmin », « Strava », « montre », « renforcement » dans le texte affiché ; analyse du 16 octobre en trois paragraphes : le premier seul, « Lire la suite », « Mettre à jour avec l'IA 2 séances depuis », groupés à gauche (une courue après, une reçue de Strava après) ; IA du mois épuisée : dit, l'analyse reste ; nouvelle analyse : repliée, plus de « Mettre à jour » ; panne : « Analyse impossible pour l'instant. », l'analyse précédente reste. **Rien ne part sans un toucher** : première visite, ou premier import, avec des séances : la phrase et « Analyser avec l'IA », aucun appel ; après un nouvel import : aucun appel, « Mettre à jour avec l'IA » ; compte non pilote : « Réservé aux comptes pilotes pour l'instant. » au toucher, le bouton reste.
- **Période** : « Année » donne les mêmes mois (tous en 2026) ; « Depuis le début » commence en août.
- **Divers** : page absente du menu par défaut, présente une fois cochée ; site partagé : « Les stats ne sont pas partagées. » ; page vide : le message, « Connecter Strava » en principal, « Importer un fichier » en second ; Strava connecté : plus d'« Importer » ; téléphone sans débordement à 320, 360 et 390 px, tout déplié, tuiles (20) sur trois colonnes ; contrôle « vocabulaire » sans écart.
