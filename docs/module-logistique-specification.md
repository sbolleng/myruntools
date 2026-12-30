# Logistique d'une course · spécification fonctionnelle

Version 0.25 · 30 décembre 2026 · [Retour au sommaire](README.md) · La Logistique se modifie dans son onglet, sans quitter la page ; le total s'affiche sous le nom de l'onglet.

## 1. Rôle

Le bloc **Logistique** rassemble ce qu'il faut organiser autour du jour de course : où dormir, comment s'y rendre, quoi emporter, et ce que cela coûte.

- On **saisit** sur la page de la course comme dans la fiche « Modifier la course » : le même bloc aux deux endroits. On y garde toutes les pistes (logements et transports en option, confirmés, non retenus).
- Sur la page, on coche aussi le matos (« Pris ») et on ouvre le mode « Jour J » ; les non retenus ne se voient que dans la fiche.
- **Cinq jours avant**, En un coup d'œil le rappelle (« Ta course approche »).

Hors périmètre (décidé le 27 nov. 2026) : message de recommandation nutrition, kilométrage des chaussures calculé depuis le Palmarès et Strava, liste du règlement proposée par l'IA, correspondances d'un trajet.

## 2. Notions

| Notion | Définition |
| --- | --- |
| Logement | Un lieu où dormir : nom, adresse (et ses coordonnées), lien, prix, arrivée, départ, état. Plusieurs par course. |
| Transport | Un déplacement : mode (Train, Avion, Voiture, Bus, Autre), aller simple ou aller-retour, lieux, jours et heures, prix, lien de réservation, état. Plusieurs par course. |
| État | **Option** (une piste), **Confirmé** (réservé), **Non retenu** (écarté, gardé pour mémoire). |
| Article | Un élément du **catalogue du matos** de l'utilisateur (« Frontale »), avec son **groupe** : En course, Avant-après course ou Autres (par défaut). Mémorisé une fois, proposé ensuite. |
| Matériel d'une course | Les articles retenus pour une course, chacun avec **Imposé** (exigé par le règlement), **Pris** (case cochée) et, s'il y a lieu, l'équipement choisi. |
| Total de la course | Prix du dossard + logements confirmés + transports confirmés. Les options sont rappelées à part. |
| Liste de matériel | Un nom et des articles du catalogue, à ajouter à une course ; plusieurs se combinent (§ 3.5). |
| Mon matériel | Les équipements durables, dans Mon profil : chaussures, bâtons, sac, frontale, montre (kilomètres pour les chaussures seulement). |

## 3. Plan de page

Maquette : [`docs/maquettes/logistique.html`](maquettes/logistique.html) (A édition, B consultation, C En un coup d'œil).

### 3.1 Le bloc Logistique, le même sur la page et dans la fiche

Le bloc a **exactement la même présentation** sur la page de la course et dans la fiche « Modifier la course » : mêmes cartes, mêmes titres, mêmes filets. Il est modifiable aux deux endroits :

- **Page de la course** : chaque carte se déplie par son crayon, avec son « Annuler · Enregistrer » (une seule carte dépliée à la fois, donc un seul bouton principal) ; le matos s'enregistre aussitôt. Le bloc a son onglet, « Logistique », avec tout son contenu, rien à déplier ([Objectif](module-objectif-specification.md), § 3.4, n° 17 et 111).
- **Fiche** : tout part avec « Enregistrer » de la fiche ; une carte dépliée a « Replier » à la place de « Annuler · Enregistrer ». Les non retenus n'apparaissent que dans la fiche, regroupés (« Non retenus (n) »).

```
Total 251 € ▾                                   (1, 2)
(50) ┌ carte : 🏁 départ (Accent) · ⌂ confirmé (plein) · ⌂ option (tirets) ┐
Logement                                         (57) titre
(27) ┌ L'écrin du Moustier ↗      [CONFIRMÉ]  73 €   (✎) ┐   résumé ; survol ou toucher
     │ 12 rue … → menu (26) · à 1 km du départ          │   du nom : repère allumé
     │ Arrivée : ven. 4 déc. · 15 h                      │
     │ Départ : dim. 6 déc. · 11 h                       │
     └───────────────────────────────────────────────────┘
(27) ┆ Gîte du Lac                [OPTION]    95 €   (✎) ┆   option : tirets
(35) [+ Logement]
──────────────────────────────────────────── (58) filet
Transport
(27) ┌ Train · aller-retour ↗     [CONFIRMÉ]  92 €   (✎) ┐
     │ Aller : Paris 6 h 28 › Montauban 12 h 53, ven. 4 déc. │
     └───────────────────────────────────────────────────┘
(41) [+ Transport]
────────────────────────────────────────────
Matériel  1 sur 2 pris                          [Jour J] (19, page)
(42) [Ajouter un article          ] (64) [Listes]
Ranger dans (En course)(Avant-après)(Autres)  [ ] Imposé    (61)   au toucher du champ
EN COURSE
 [x] Frontale  IMPOSÉ  Petzl Actik                     ›   (59) toucher le nom : la petite feuille (62)

(62) Petite feuille « Modifier l'article »                        (×)
     (60) Nom [ Frontale ] · Ranger dans (En course)(Avant-après)(Autres)
          [x] Imposé · Équipement [ Petzl Actik ▾ ]
     (63) [🗑 Retirer de la course]   seul en bas
────────────────────────────────────────────
Notes complémentaires                            (25)
```

Carte dépliée (crayon) :

```
┌ (53) Mode [Train ▾]  (54) [x] Aller-retour      (55) État [Confirmé ▾] ┐
│ Aller   De [ ] Départ [jour][heure]   À [ ] Arrivée [jour][heure]       │
│ Retour  De [présaisi] …               À [présaisi] …                    │
│ Prix de l'aller-retour [ ] €          Lien de réservation [ ]           │
│ page :  Supprimer ce transport                 [Annuler] [Enregistrer]  │
│ fiche : Replier                                 Supprimer ce transport  │
└─────────────────────────────────────────────────────────────────────────┘
```

| N° | Élément | Rôle |
| --- | --- | --- |
| 1, 2 | Total et détail | Dossard + confirmés ; un clic sur « Total » donne le détail, une ligne par poste, les options à part (« En option : … »). |
| 25 | Notes complémentaires | Texte libre (le champ de la fiche) ; dernière rubrique, sur la page comme dans la fiche. |
| 26 | Menu d'itinéraires | Un toucher sur l'adresse : Google Maps, Waze et l'application de l'appareil (Plans sur iPhone et iPad, au choix sur Android, OpenStreetMap sur ordinateur). |
| 27 | Carte (logement, transport) | Résumé : nom ou mode, lien ↗, état, prix, crayon ; logement : adresse, distance au départ, arrivée, départ ; transport : aller (et retour). Option : contour en tirets. |
| 29–34, 38–40 | Champs | Logement : nom, lien, adresse (autocomplétion Photon, les plus proches du départ d'abord, avec la distance ; les trois traits de l'attente au bout du champ quand la réponse tarde ; une adresse saisie à la main reçoit ses coordonnées à l'enregistrement), arrivée, départ, prix. Transport : aller, retour (aller-retour), prix, lien. Voiture : De, À et prix seulement. |
| 35, 41 | « + Logement », « + Transport » | Bouton secondaire, le nom complet (« Ajouter un logement ») en infobulle ; la nouvelle carte, dépliée, est en Option. |
| 42 | Ajouter un article | Autocomplétion sur le catalogue ; « Ajouter « … » comme nouvel article » s'il n'existe pas. |
| 61 | Ranger dans, Imposé | N'apparaissent qu'au premier toucher du champ d'ajout, au-dessus de lui, sans qu'il bouge sous le doigt ; ils restent ensuite : pastilles En course, Avant-après, Autres (Autres par défaut) et case Imposé. Le choix vaut pour les articles ajoutés ensuite, tant qu'on ne le change pas ; un article du catalogue ajouté dans un autre groupe y est rangé (pour les autres courses aussi). |
| 48 | Non retenus | Fiche seulement : « Non retenus (n) », un toucher les montre. |
| 50 | Carte des logements | **Bandeau** de 110 px (pleine largeur), d'office en tête du bloc, plus pâle que la carte du tracé (tuiles estompées), inerte (ni glisser, ni zoom, ni boutons) et légendé « Départ et logements · Agrandir » : on ne le confond pas avec la carte du tracé. Centré sur le départ : drapeau à damier (Accent) pour le départ, maison pour un logement (pleine : confirmé ; en tirets : option) ; les non retenus n'y sont pas. **Un toucher** n'importe où l'agrandit en **plein écran** (navigateur, sinon la page entière sur iPhone) : carte déplaçable et zoomable, croix en haut à droite, liste des logements en bas (nom, distance au départ, prix) ; toucher un nom centre la carte sur son repère et l'allume. Croix ou Échap : retour au bandeau (Échap ne ferme pas la page de la course). Survol d'une carte de logement, ou toucher de son nom : son repère grossit et passe en Accent. | Départ sans coordonnées : cherchées d'après le lieu de la course (Photon), puis rangées avec la course ; un lieu modifié dans la fiche les fait rechercher. Le bandeau reste sous la barre fixe de la feuille (crayon, croix).
| 53, 54, 55 | Mode, Aller-retour, État | Listes et case à cocher, sur une ligne. |
| 56 | Supprimer ce logement, ce transport | Lien en Alerte, après confirmation. Page : effectif aussitôt ; fiche : à « Enregistrer ». |
| 57, 58 | Titres et filets | Titres de rubrique (gras) ; un filet entre deux rubriques ([design](design.md), § 3) ; les mêmes dans Parcours. |
| 59 | Ligne d'un article | Case « Pris » (seule cible pour cocher), puis le nom, « Imposé » s'il l'est, l'équipement choisi et un chevron › ; toucher le nom (ou Entrée) ouvre la petite feuille de l'article (29 nov. 2026 : plus de crayon ni de poubelle par ligne). |
| 60 | Réglages d'un article | Dans la petite feuille : nom (renommer l'article au catalogue), Ranger dans (En course, Avant-après, Autres), Imposé, équipement (s'il en existe un du type évoqué par le nom). |
| 62 | Petite feuille d'un article | Glisse du bas sur téléphone, centrée sur ordinateur, par-dessus la liste, qui garde sa place. Titre « Modifier l'article » et la croix en haut, « Enregistrer » (principal) en bas. Page : enregistré aussitôt en base ; fiche : avec la fiche. Se ferme par la croix, Échap, un toucher à côté ou le retour du navigateur ou du téléphone, sans rien enregistrer ni fermer la page de la course ; après un changement, « Tes modifications ne sont pas enregistrées. » d'abord. Même feuille pour un équipement (Mon matériel). |
| 63 | Retirer de la course | Bouton Danger, seul en bas de la feuille ; confirmation « Retirer « Frontale » de cette course ? Il reste dans ton catalogue. ». |

**Confirmer** (État → Confirmé) quand d'autres cartes de la rubrique sont en Option : « Passer les autres logements en option en Non retenu ? ». « Passer en Non retenu » : elles disparaissent de la page (visibles dans la fiche, récupérables) ; « Les garder » (choisi d'office, Échap) : elles restent, en tirets. Plusieurs cartes confirmées sont possibles.

**Depuis la page** : « Modifier la course », ligne « Logistique », ouvre l'onglet, tous ses champs à la place de la lecture, « Annuler · Enregistrer » collés en bas ; « Tout modifier » (C5) garde les trois onglets, ouvert sur celui qu'on regardait. Sous le nom de l'onglet, sur ordinateur : le total, sinon ce qui est noté, sinon « À remplir » ([Objectif](module-objectif-specification.md), § 3.4, n° 123).

### 3.3 En un coup d'œil : « Ta course approche »

De J-5 à la veille, le bloc « Prochaine course » s'intitule **Ta course approche** (« C'est aujourd'hui » le jour même) et, jusqu'au jour de la course compris, ajoute sous la carte de la course : le logement confirmé (nom, arrivée), le premier transport confirmé (mode, jour et heure, lieu de départ), la jauge du matos (« Matériel : x sur n pris ») et « Jour J ». Rien de saisi : rien n'est ajouté. Jamais sur un espace partagé.

### 3.4 Mon matériel (dans Mon profil)

La dernière section de la page Mon profil, repliable, repliée d'office, « 2 équipements » à droite du titre (« 1 équipement », « Aucun équipement ») ; `profil.html#materiel` l'ouvre ([Mon profil](module-profil-specification.md), § 2) : chaussures, bâtons, sac, frontale, montre ; une ligne par équipement (marque, modèle, surnom, en service ou retiré). Toucher une ligne (chevron ›) ouvre la même petite feuille que le matos, « Modifier l'équipement » : type, marque, modèle, surnom, kilomètres, en service, « Supprimer » seul en fin de contenu (avec confirmation), « Enregistrer » en bas ; sous la liste, hors de son fond, à gauche, « + Équipement » (bouton secondaire, « + » dessiné, infobulle « Ajouter un équipement ») ouvre la feuille « Ajouter un équipement ». Kilomètres seulement pour les chaussures (`km_depart`, `km_limite`) ; le cumul depuis le Palmarès et Strava viendra plus tard.

### 3.5 Listes de matériel

Maquettes : [sur une course](maquettes/logistique-listes-course.png), [dans Mon profil](maquettes/logistique-listes-profil.png).

Une **liste de matériel** est un nom et des articles du catalogue (« Montagne » : bâtons, couverture de survie…). On garde plusieurs petites listes et on les **combine** sur une course. Matériel seulement : logements et transports changent à chaque course.

**Sur une course**, page et fiche :

```
Matériel  1 sur 4 pris          [Jour J]
[Ajouter un article      ] (64)[Listes]
(73) 10 articles ajoutés · Annuler

(65) Ajouter des listes              (×)
(66) (●Base)(●Montagne)(Froid)(Nuit)
     En course
(67) [x] Sac de trail
     [ ] Bâtons
     Déjà sur la course : Flasques…
(72) Enregistrer ce matériel comme liste
(74) Gérer mes listes ›
(68) [       Ajouter 10 articles       ]
```

**Dans Mon profil**, section « Mon matériel », sous les équipements :

```
Équipements …
[+ Équipement]
(69) Listes
     Base          9 articles          ›
     Montagne      6 articles          ›
     [+ Liste]

(70) Modifier la liste               (×)
     Nom [ Montagne ]
     [Chercher ou créer un article]
(71) Dans la liste · 6
     [x] Bâtons                        ›
     Autres articles du catalogue
     [ ] Flasques                      ›
(75) Dupliquer la liste
(76) [Supprimer la liste]
     [          Enregistrer          ]
```

| N° | Élément | Rôle |
| --- | --- | --- |
| 64 | « Listes » | Bouton secondaire, à droite du champ d'ajout (42) ; ouvre la feuille 65. |
| 65 | Feuille « Ajouter des listes » | Petite feuille commune. Aucune liste choisie à l'ouverture, sauf s'il n'y en a qu'une. Rien de choisi : « Choisis une ou plusieurs listes. », bouton 68 inactif. |
| 66 | Listes | Une pastille par liste, dans l'ordre de création ; plusieurs à la fois. |
| 67 | Articles réunis | Les articles des listes choisies, rangés par groupe (En course, Avant-après course, Autres), **une seule fois chacun**, tous cochés. Un article décoché le reste si l'on choisit une autre liste. Ceux que la course a déjà ne sont pas à cocher : « Déjà sur la course : … ». |
| 68 | « Ajouter 10 articles » | Bouton principal, collé en bas ; compte les cases cochées. Les articles arrivent non pris, **non imposés**, sans équipement : « Imposé » dépend du règlement de chaque course. Rien n'est retiré ni décoché sur la course. Tous déjà là : « Tout est déjà sur la course. », bouton inactif. |
| 69 | Listes | Une ligne par liste (nom, nombre d'articles, chevron), puis « + Liste ». Le titre de la section compte les deux : « 2 équipements · 4 listes ». |
| 70 | Feuille « Modifier la liste » | Nom, recherche, articles ; la même pour « + Liste », titrée « Nouvelle liste », sans 75 ni 76. Rien n'est écrit avant « Enregistrer ». |
| 71 | Articles de la liste | Tout le catalogue à cocher : ceux de la liste d'abord, puis les autres. La recherche filtre ; un nom inconnu propose « Ajouter « … » comme nouvel article » ; Entrée coche le premier article trouvé, ou crée celui qui manque. Le chevron ouvre la petite feuille de l'article (nom, Ranger dans, 77). |
| 72 | Enregistrer ce matériel comme liste | Feuille « Enregistrer comme liste » : un nom et les articles de la course, tous cochés. Absent si la course n'a aucun matériel. Un nom déjà pris propose de remplacer la liste : « Remplacer la liste « Montagne » ? ». |
| 73 | « 10 articles ajoutés · Annuler » | Sous le champ d'ajout, après 68 ; « Annuler » retire ces articles seulement. Disparaît au changement suivant du matériel, ou en quittant l'onglet. |
| 74 | Gérer mes listes | Lien vers `profil.html#materiel`. Absent de la fiche : il ferait perdre la saisie. |
| 75 | Dupliquer la liste | Ouvre « Nouvelle liste » avec les mêmes articles et le nom « Montagne (copie) ». |
| 76 | Supprimer la liste | Bouton Danger, seul en fin de contenu, avec confirmation : « Supprimer la liste « Montagne » ? Tes courses gardent leur matériel. ». |
| 77 | Supprimer du catalogue | Dans la feuille d'un article ouverte depuis une liste, bouton Danger, avec confirmation : « Supprimer « Couverture de survie » du catalogue ? L'article disparaît aussi de tes listes et de tes courses, passées comprises. ». |

Règles :

- **Une copie, pas un lien** : changer ou supprimer une liste ne change aucune course.
- **Un article, un nom** : le renommer ou le ranger dans un autre groupe vaut partout, comme aujourd'hui (60).
- **Nom** : obligatoire, 40 caractères au plus, unique, sans tenir compte des majuscules ni des accents ; au moins un article coché (« Coche au moins un article. »).
- **Aucune liste** : la feuille 65 dit « Aucune liste pour l'instant. », avec 72 en bouton principal si la course a du matériel, et 74.
- **Fiche** : les articles ajoutés partent avec « Enregistrer » de la fiche ; 72 enregistre la liste aussitôt.

## 4. Catalogue de départ

À la mise en service, le catalogue du compte a été chargé avec la première liste de l'utilisateur (19 articles), par une requête donnée dans la discussion, jamais enregistrée dans le dépôt. Les articles sont dans le groupe Autres : chacun les range comme il veut.

## 5. Données

Évolutions 049 (tables), 051 (prix d'un aller-retour), 054 (états, coordonnées, retour sur la même ligne, groupes) et 079 (listes de matériel) ; détail dans le [modèle de données](modele-donnees.md), § 4 ter.

| Table | Contenu |
| --- | --- |
| `logements` | course, nom, adresse, latitude, longitude, url, prix, arrivée, départ, état |
| `trajets` | course, type (mode), sens, aller-retour (`prix_aller_retour`), lieux, jours et heures de l'aller et du retour (`retour_*`), url, prix, état |
| `materiel_catalogue` | utilisateur, nom (unique), groupe, ordre (la colonne `categorie` n'est plus utilisée) |
| `course_materiel` | course, article, imposé, pris, équipement choisi |
| `materiel_listes` (évolution 079) | utilisateur, nom (unique), date de création |
| `materiel_liste_articles` (évolution 079) | liste, article ; suivent la suppression de l'une ou de l'autre |

Règles d'accès : chaque ligne appartient à l'utilisateur. **Le partage en lecture seule ne montre jamais la Logistique.** Les lignes enregistrées avant l'évolution 054 sont confirmées ; un ancien aller-retour en deux lignes s'affiche en deux transports.

## 6. Jeu d'essai et résultats attendus

Banc d'essai, groupe `logistique` : course « Trail des Gorges » (dossard 58 €, départ connu, Notes remplies), catalogue de cinq articles, deux équipements ; Photon et le plan OpenStreetMap simulés.

1. Page de la course, onglet Logistique : titres Logement, Transport, Matériel, Notes complémentaires ; « + Logement » et « + Transport » sous leur rubrique.
2. Page, « + Logement » : une carte dépliée, en Option, un seul bouton principal ; « rue des Crê » : deux propositions, la plus proche d'abord, « à 1 km du départ » ; Entrée choisit ; « Enregistrer » range le logement.
3. Logement sans nom : « Indique le nom du logement. » ; second logement (adresse à la main) : coordonnées cherchées ; les deux options en cartes en tirets, plus de ligne « en option ».
4. Carte : un drapeau, deux maisons ; survol d'un logement : son repère s'allume.
5. Confirmer le premier : « Passer les autres logements en option en Non retenu ? » ; « Les garder » : confirmé + option ; « Total 238 € ».
6. « Annuler » une carte modifiée : rien n'est enregistré.
7. Matériel : « Ranger dans » et « Imposé » absents, puis affichés au toucher du champ, qui ne bouge pas ; En course et « Imposé » cochés avant la saisie : Frontale ajoutée en En course, imposée ; autocomplétion ; « Frontale » et « Gants » ajoutés aussitôt ; plus de crayon ni de poubelle par ligne ; toucher le nom ouvre la petite feuille : groupe, Imposé, équipement, nom (« Gants chauds ») enregistrés par « Enregistrer » ; Échap ferme la feuille seule ; « Retirer de la course », après confirmation : sorti de la course, gardé au catalogue ; case Pris enregistrée ; « Jour J ».
8. « Tout modifier », onglet Logistique ouvert : la saisie s'ouvre sur Logistique ; mêmes titres ; « Notes complémentaires » ; un seul bouton principal.
9. Fiche : avion aller-retour (retour présaisi, un seul prix) et voiture (sans heures) en option ; confirmer l'avion, « Passer en Non retenu » ; « Enregistrer » : avion confirmé, voiture non retenue.
10. Page : « Total 338 € », détail avec « En option : 95 € » ; la voiture n'apparaît pas ; aller et retour avec flèches dessinées ; adresse, distance, arrivée et départ ; menu d'itinéraires, refermé au toucher ailleurs.
11. Fiche : « Non retenus (1) ».
11 bis. Course sans coordonnées (lieu Mont-Clair) : cherchées d'après le lieu, drapeau sur la carte.
12. En un coup d'œil le 10 nov. (Trail du Lac le 15) : « Ta course approche », logement, « Matériel : 0 sur 1 pris », « Jour J » ; le 20 oct. : rien de la logistique.
13. Téléphone : page (carte dépliée) et fiche sans débordement.
14. Mon profil, Mon matériel : en dernier, repliée d'office, « 2 équipements » au titre ; ouverte par `#materiel` : kilomètres sur les chaussures seulement ; ajout de bâtons, « 3 équipements ».
15. Espace partagé : la page de la course s'affiche sans Logistique.
16. Un autre compte ne voit rien de ces tables (règles par ligne : à vérifier dans Supabase).

### 6 bis. Listes de matériel

Catalogue fictif de vingt articles ; course « Trail des Gorges » avec Flasques (pris), Téléphone chargé, Couverture de survie (imposé) et Frontale (imposé, Petzl Actik) ; listes Base (9 articles), Montagne (6), Froid (4), Nuit (2). « Gobelet pliable » est dans Base et dans Montagne.

17. « Listes » : quatre pastilles, aucune choisie, bouton inactif. Base : sept articles cochés, « Déjà sur la course : Flasques, Téléphone chargé », « Ajouter 7 articles ».
18. Montagne en plus : onze articles, un seul « Gobelet pliable » ; Bâtons décoché : « Ajouter 10 articles » ; Froid choisi puis retiré : Bâtons reste décoché.
19. « Ajouter 10 articles » : « 1 sur 14 pris » ; Flasques reste pris, Couverture de survie et Frontale restent imposés, Petzl Actik reste choisi ; aucun des dix n'est imposé ni pris. « Annuler » : retour à « 1 sur 4 pris ».
20. Base et Montagne ajoutées de nouveau, Bâtons compris : « Tout est déjà sur la course. », bouton inactif.
21. « Enregistrer ce matériel comme liste », « Montagne » : « Remplacer la liste « Montagne » ? » ; un autre nom : une cinquième liste de quatre articles, sans « Imposé » ni « Pris ».
22. Mon profil : « 2 équipements · 4 listes » ; Montagne : six articles cochés d'abord, quatorze ensuite ; Bâtons décoché, « Enregistrer » : cinq articles, le matériel du Trail des Gorges est inchangé.
23. Nom vide, déjà pris (« montagne »), aucun article coché : un message, rien d'écrit. Croix après un changement : « Tes modifications ne sont pas enregistrées. ».
24. Dupliquer : « Montagne (copie) », rien d'écrit avant « Enregistrer ». Supprimer la liste, après confirmation : trois listes, les courses gardent leur matériel.
25. « Supprimer du catalogue » sur Couverture de survie, après confirmation : absente du catalogue, de Montagne et de la course.
26. Compte sans liste : « Aucune liste pour l'instant. » ; course sans matériel : pas de lien 72. Fiche : les articles ajoutés sont écrits par « Enregistrer » de la fiche seulement.
27. Téléphone : feuilles 65 et 70 sans débordement, bouton principal visible sans défiler. Espace partagé : aucune liste. Export « Mes données » : les deux tables y sont.

## 7. Questions ouvertes

- Message de recommandation nutrition, kilomètres des chaussures (Palmarès, Strava), liste du règlement par l'IA : plus tard.
- Retrait des dossards en champs propres : aujourd'hui dans les Notes ; todo n° 2.
