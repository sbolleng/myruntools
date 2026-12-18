# Audit · étape 2 : propositions

18 décembre 2026 · [Inventaire](inventaire.md) · [Backlog](backlog.md) · **D1 à D10 validées le 18 déc. 2026** (recommandations retenues telles quelles) ; construction par lots. Les numéros B.. renvoient au backlog.

Étalon : Ma nutrition (deux cadres, un chiffre clé, une action principale à portée du pouce, l'explication renvoyée à un lien). Ambition : équilibrée, aucune fonction perdue. Chaque décision attendue porte un numéro **D1 à D10**, repris dans le récapitulatif final.

## 1. Mutualiser : les mêmes repères partout

### 1.1 Ajouter (B01, B02, B18) · D1

Un seul modèle pour toute action d'ajout : **« + » dessiné et un nom**, la même chose sur téléphone et sur ordinateur.

| Proposition | Rendu | Ce qu'on y gagne |
| --- | --- | --- |
| A. « + Course », « + Repas », « + Séance » partout (nom complet « Ajouter une course » pour les lecteurs d'écran et en infobulle) | Court, tient sur une ligne de téléphone | Le modèle de Ma nutrition ; un seul libellé par action ; les états vides citent « + Course » |
| B. « Ajouter une course », « Ajouter un repas »… partout | Long ; sur téléphone, la barre d'outils passe à deux lignes | Plus explicite, mais charge l'écran |

**Recommandation : A.** Ordre fixe quand deux ajouts se suivent : **secondaire à gauche, principal à droite** (comme « Annuler / l'action » des confirmations) : « + Séance » puis « + Repas », sur l'accueil comme dans Ma nutrition. Premiers pas : les trois étapes en bouton secondaire, seule la prochaine à faire en principal.

### 1.2 Une séance faite (B03, B29, B44) · D2

Un seul contrôle, partout (accueil, Ma nutrition, Calendrier, Mon plan, fenêtre d'une séance) :

```
(1) [✓]  (2) 8×400 m              (3)  ⊕
         (4) Course à pied
```

| N° | Élément | Règle |
| --- | --- | --- |
| 1 | Case « Faite » | Dessin de 1,1 rem, Accent quand cochée, gris sinon ; zone de toucher de 44 px ; jamais de libellé « FAITE » à côté (il est dans `aria-label`) |
| 2 | Nom de la séance | Ouvre la fenêtre |
| 3 | Petit rond + | Texte discret partout (B20) |
| 4 | Type | Texte discret |

Dans la fenêtre d'une séance, **une seule bascule en tête**, « Faite / À faire » (pastilles), à la création comme à la modification ; la case du bas disparaît. La bascule s'ouvre sur « Faite » pour un jour passé ou aujourd'hui, « À faire » pour un jour à venir, d'où qu'on vienne (B44, règle à confirmer avec toi).

### 1.3 Une seule fenêtre de saisie (B04) · D3

```
(1) ‹                              (2) ✕
(3) AJOUTER UNE COURSE
    … champs …
(4) Supprimer la course            (seulement en modification)
(5) [            Enregistrer            ]   collé en bas
```

| Proposition | Ce qu'on y gagne | Ce qu'on perd |
| --- | --- | --- |
| A. Le modèle de la fenêtre d'une séance pour toutes (fiche d'une course comprise) : croix en haut, « Enregistrer » collé en bas | Un seul geste à apprendre ; le pouce trouve toujours « Enregistrer » au même endroit ; la croix demande déjà « Abandonner les modifications ? » | Le bouton texte « Annuler » de la fiche |
| B. Le modèle de la fiche pour toutes : « Annuler / Enregistrer » en haut | Visible sans défiler | Loin du pouce ; contraire aux feuilles de Ma nutrition (l'étalon) |

**Recommandation : A.** Le lien texte « Fermer » de l'encart « Remplir depuis la page » devient la même croix (B40).

### 1.4 Une barre d'outils commune (B15, B16, B21, B24) · D4

En tête de toute page de liste (Ma saison, Mon palmarès, Calendrier, Mes stats) :

```
(1) [Vue ▾]  (2) (⚲)(⊞)…                       (3) [+ Course]
```

| N° | Élément | Règle |
| --- | --- | --- |
| 1 | Bouton Menu de la vue | Toujours à gauche : « Semaine ▾ », « Cartes ▾ », « 12 mois ▾ » (Mes stats quitte la liste native « PÉRIODE ») |
| 2 | Ronds | Filtres, Colonnes, Phases, Exporter… dans cet ordre |
| 3 | Ajout | Toujours à droite, sur la même ligne ; sur téléphone, il garde sa place (jamais seul sur une ligne) |

L'icône « i » ne sert plus qu'à une **légende** ; l'explication d'une page passe par un lien en bas, comme Ma nutrition (« Comment MyRunTools construit ton plan »).

### 1.5 Une seule écriture (B07, B08, B09, B10, B12, B35)

Pas de choix à faire : la règle Formats du design existe déjà, il s'agit de l'appliquer.

| Point | Aujourd'hui | Demain |
| --- | --- | --- |
| Compte à rebours | Mon plan : jours du calendrier (26 j) ; ailleurs : jours pleins (25 j) | Une seule fonction commune ; **jours du calendrier** recommandés (le jour J moins aujourd'hui), plus simples à vérifier |
| Temps | « 1:56:05 », « 25:00 » (Mes stats) | « 01:56:05 », « 00:25:00 » |
| Date d'un jour | « Mardi 20 octobre » (Ma nutrition) | « mar. 20 oct. » |
| Phase | « Phase · Entraînement » (Ma nutrition) | Le nom de la phase du plan : « Développement » |
| Libellé | « DATE / HEURE » | « DATE » |
| Flèches | « › », « ◆ » tapés | Icônes dessinées |

### 1.6 Titres et liens de bloc (B13, B14, B48)

- Un seul titre de cadre ou repliable : 0,85 rem, 600 (Mon profil et « À propos de la course » s'alignent).
- Lien de bloc = nom de la page d'arrivée : « Ma nutrition › » au lieu de « Détail › » ; titre du bloc « Ma nutrition ».
- « Progression » reste au Palmarès (temps sur une distance) ; la section de Mes stats devient « Volume » (à valider).

### 1.7 Choix (B17)

Préférences prend les **tuiles de choix** de Mon profil (Thème, Ton des textes) : plus de boutons radio du navigateur.

### 1.8 Zones de toucher (B28, B29) · D5

| Proposition | Rendu | Ce qu'on y gagne |
| --- | --- | --- |
| A. 44 px de zone invisible sur écran tactile, dessin inchangé (ronds de 2 rem, cases, pastilles) | Rien ne bouge à l'œil | Cible des guides Apple et WCAG 2.5.5 ; moins de touchers ratés |
| B. Garder 32 px (règle actuelle), corriger seulement les cas sous 32 (case « Inscrit » 18 px, case de Ma nutrition 25 px) | — | Moins de travail ; deux ronds voisins de 2 rem restent difficiles à départager |

**Recommandation : A**, en commençant par les cases « Faite » et « Inscrit ». Le banc d'essai vérifierait la règle.

## 2. Sobriété : ce qu'on enlève

| N° | Retrait | Page | Backlog |
| --- | --- | --- | --- |
| S1 | « Site officiel » quand il n'y a pas de lien (affiché estompé, illisible) | Les courses | B21 |
| S2 | La section repliable « Inscription » de la page d'une course, qui double la ligne « INSCRIPTION » (son contenu passe sous la ligne, ouvert d'un toucher) ; « Inscription · » devant « Inscription ouverte » sur l'accueil | Page d'une course, accueil | B12 |
| S3 | Bandeau « Tourne ton téléphone… » : une ligne discrète sous le tableau, seulement s'il y a des courses et des colonnes cachées | Mon palmarès | B25, B31 |
| S4 | Palmarès vide : ni tableau ni graphique, une phrase et « + Course » | Mon palmarès | B31 |
| S5 | Second « Importer » de Mes stats vide | Mes stats | B33 |
| S6 | Choix « Me maintenir en forme · Bientôt » (reste annoncé dans les Préférences, comme les autres modules « bientôt ») | Mon plan | B34 |
| S7 | Fiche « Ajouter une course » : les 5 champs obligatoires d'abord, le reste sous « Plus de détails » ; pas de section « Résultat » pour une course à venir ; titre de section « Course » supprimé (le champ suffit) | Fiche d'une course | B27 |
| S8 | Vides sous les sections des Préférences | Préférences | B36 |
| S9 | Formulaire de mesures dans Ma nutrition : remplacé par la feuille commune « Moi » de Mon profil (déjà construite) | Ma nutrition | B41 |

## 3. Regroupements de pages

### 3.1 Les courses dans Ma saison (B05) · D6

Aujourd'hui : Ma saison (à venir, en frise), Les courses (toutes, en cartes ou tableau), Mon palmarès (courues, résultats).

| Proposition | Pages | Ce qu'on y gagne | Ce qu'on perd |
| --- | --- | --- | --- |
| A. Ma saison absorbe Les courses : son menu « Vue ▾ » propose **Saison** (frise actuelle, d'office), **Toutes** (cartes, filtres Statut, Ouvertes, Année ; tableau) ; Mon palmarès reste à part | 3 → 2 | Un seul endroit pour choisir et suivre ses courses ; un seul « + Course » côté à venir | L'onglet « Les courses » (sa fonction reste, dans la vue Toutes) |
| B. Une seule page « Mes courses » : À venir / Repérées / Courues | 3 → 1 | Le plus simple à comprendre | Le Palmarès (tableau, records, graphique) y devient une vue : refonte lourde (L+) |
| C. Garder trois pages, mutualiser seulement la carte et la barre d'outils | 3 | Peu d'effort | Le nouveau venu ne sait toujours pas où ajouter sa course |

**Recommandation : A.** Plan de page :

```
(1) [Saison ▾]  (2) (⚲)                         (3) [+ Course]
(4) › Évolution de l'effort
(5) ● carte · ● carte · ◌ groupe d'options · ● Objectif     (vue Saison)
    ou
(6) NOVEMBRE 2026 · carte · carte…  /  tableau              (vue Toutes)
```

| N° | Élément | Exemple | Origine |
| --- | --- | --- | --- |
| 1 | Menu de la vue | Saison, Toutes, Tableau | « Cartes ▾ » de Les courses |
| 2 | Filtres (vue Toutes) | Statut, Ouvertes, Année | Les courses |
| 3 | Ajout | + Course | Commun |
| 4 | Graphique repliable (vue Saison) | Évolution de l'effort | Ma saison |
| 5 | Frise des cartes | Trail du Lac… | Ma saison |
| 6 | Cartes par mois, deux ou trois par ligne sur ordinateur (B24) | Novembre 2026 | Les courses |

« Finishers ↗ » devient un lien (B19) dans le menu Vue ou en bas de la vue Toutes.

### 3.2 La semaine de Mon plan (B06) · D7

| Proposition | Ce qu'on y gagne | Ce qu'on perd |
| --- | --- | --- |
| A. Mon plan garde l'Objectif, la frise et les réglages ; « Cette semaine » se réduit à une ligne : « Cette semaine : 1/4 séances · Calendrier › » | Mon plan devient la page du **plan**, le Calendrier celle des **séances** ; plus de double saisie à deux endroits | Cocher une séance depuis Mon plan (reste possible depuis l'accueil et le Calendrier) |
| B. Garder la semaine dans Mon plan | Rien à changer | Le doublon reste |

**Recommandation : A.**

### 3.3 Mon profil et Préférences (B37, B46) · D8

| Proposition | Ce qu'on y gagne | Ce qu'on perd |
| --- | --- | --- |
| A. Une page **Mon profil** à deux parties : « Le coureur » (Strava, Moi, Mon niveau, Ma semaine, Santé, Mon matériel) puis « Réglages » (Compte et Se déconnecter, Thème, Ton des textes, Objectif principal, Menu, En un coup d'œil, Partage, Mes données) ; l'engrenage ouvre la partie Réglages | Un seul endroit « à moi » ; un onglet de moins ; la déconnexion trouvable | Le nom « Préférences » (le glossaire change) |
| B. Deux pages, mais le menu téléphone gagne une ligne « Préférences » et une ligne « Se déconnecter » | Peu d'effort | Les réglages restent répartis |

**Recommandation : A**, si tu acceptes de renommer ; sinon B, qui règle déjà l'accès.

### 3.4 Gardés à part

- **Mes stats** et **Mon palmarès** : l'un parle des séances, l'autre des courses ; on ne mêle pas.
- **Ma nutrition** : l'étalon, inchangé (sauf B09, B10, B35, B39).
- **Guide** : sort du menu (voir § 4) ; on y arrive par les liens « Comment MyRunTools… » de chaque page et par le pied de page.

## 4. Menu · D9

Aujourd'hui (tous les modules) : 10 onglets. Avec les regroupements recommandés :

```
Ordinateur
(1) En un coup d'œil  (2) Ma saison  (3) Mon plan  (4) Calendrier  (5) Ma nutrition  (6) Mon palmarès  (7) Mes stats        (8) ⚙

Téléphone, menu ouvert
(1) En un coup d'œil
(2) Ma saison
(3) Mon plan
(4) Calendrier
(5) Ma nutrition
(6) Mon palmarès
(7) Mes stats
────────────
(8) Mon profil et réglages
(9) Guide
(10) + Ajouter des modules
(11) Se déconnecter
```

| N° | Élément | Changement |
| --- | --- | --- |
| 1-7 | Onglets | Ordre de l'usage : aujourd'hui, les courses, le plan, les séances, la nutrition, les résultats, l'analyse ; « Les courses » fondu dans Ma saison |
| 8 | Engrenage / Mon profil | Ordinateur : l'engrenage seul ; téléphone : une ligne de texte |
| 9 | Guide | Hors des onglets |
| 10 | Ajouter des modules | Inchangé |
| 11 | Se déconnecter | Nouveau, en dernier, discret |

| Proposition | Ce qu'on y gagne | Ce qu'on perd |
| --- | --- | --- |
| A. Menu du haut, 7 onglets au plus (ci-dessus) | Tient sur une ligne même à 900 px ; peu de travail | — |
| B. Barre du bas sur téléphone (5 icônes, comme Strava ou Garmin) | Le pouce atteint tout | Concurrence la barre d'ajout collée en bas ; icônes à dessiner ; refonte du menu (L) |

**Recommandation : A.** Menu d'un compte neuf : En un coup d'œil, Ma saison, Calendrier, Mon palmarès (4), le reste proposé par « Ajouter des modules » ; les onglets ajoutés pendant la visite (B47) restent à confirmer.

## 5. Contrastes (B22, B23) · D10

| Proposition | Ce qu'on y gagne |
| --- | --- |
| A. Case du samedi plus proche de la Case ordinaire (Bordure à 35 % au lieu de 55 %) dans les cinq thèmes ; Blanc et orange : Texte discret foncé un peu plus foncé que `#5a6a7e` (valeur à calculer) | Tous les textes à 4,5 au moins, sans changer d'allure |
| B. Garder les couleurs, épaissir ou grossir les textes concernés | Moins sûr : 0,65 rem reste petit |

**Recommandation : A** ; valeurs exactes à calculer au banc avant toute mise en ligne.

## 6. Lots proposés pour l'étape 3

| Lot | Contenu | Backlog | Effort |
| --- | --- | --- | --- |
| 1. Retouches sûres | Formats (§ 1.5), retraits S1, S2, S5, S6, S8, titres et liens (§ 1.6), flèches, icône de séance, contrastes (§ 5) | B07–B10, B12–B14, B21–B23, B33–B36, B39, B48 | S à M |
| 2. Composants communs | Ajout (§ 1.1), séance faite (§ 1.2), fenêtre de saisie (§ 1.3), barre d'outils (§ 1.4), tuiles (§ 1.7), zones de toucher (§ 1.8), retour du navigateur (B30) | B01–B04, B15–B20, B28–B30, B40, B44 | M |
| 3. Fiche d'une course et états vides | S3, S4, S7, S9 | B25–B27, B31, B41 | M |
| 4. Regroupements | Ma saison + Les courses (§ 3.1), semaine de Mon plan (§ 3.2), Mon profil + Préférences (§ 3.3), menu (§ 4) | B05, B06, B37, B46, B47 | L |

Chaque lot suit le cycle du projet : spécifications et glossaire mis à jour, contrôles du banc, puis construction. Le lot 1 peut partir sans attendre les arbitrages D6 à D9.

## 7. Décisions à prendre

| N° | Question | Recommandation |
| --- | --- | --- |
| D1 | Libellé d'ajout | « + Course », « + Repas », « + Séance » partout ; principal à droite |
| D2 | Séance faite | Une case commune, sans libellé ; bascule « Faite / À faire » en tête de fenêtre |
| D3 | Fenêtre de saisie | Croix en haut, « Enregistrer » collé en bas, pour toutes |
| D4 | Barre d'outils | Vue à gauche, ronds, ajout à droite ; « i » réservé aux légendes |
| D5 | Zones de toucher | 44 px invisibles sur écran tactile |
| D6 | Pages des courses | Ma saison absorbe Les courses ; Mon palmarès reste |
| D7 | Semaine de Mon plan | Une ligne vers le Calendrier |
| D8 | Mon profil et Préférences | Une page, deux parties (sinon : lignes Préférences et Se déconnecter au menu téléphone) |
| D9 | Menu | 7 onglets en haut ; Guide et Se déconnecter dans la liste téléphone |
| D10 | Contrastes | Ajuster la case du samedi et le Texte discret de Blanc et orange |
