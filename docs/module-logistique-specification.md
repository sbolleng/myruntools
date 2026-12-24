# Logistique d'une course · spécification fonctionnelle

Version 0.20 · 24 décembre 2026 · [Retour au sommaire](README.md) · Résumé replié : ce que le total compte, dossard compris (§ 3).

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
| Mon matériel | Les équipements durables, dans Mon profil : chaussures, bâtons, sac, frontale, montre (kilomètres pour les chaussures seulement). |

## 3. Plan de page

Maquette : [`docs/maquettes/logistique.html`](maquettes/logistique.html) (A édition, B consultation, C En un coup d'œil).

### 3.1 Le bloc Logistique, le même sur la page et dans la fiche

Le bloc a **exactement la même présentation** sur la page de la course et dans la fiche « Modifier la course » : mêmes cartes, mêmes titres, mêmes filets. Il est modifiable aux deux endroits :

- **Page de la course** : chaque carte se déplie par son crayon, avec son « Annuler · Enregistrer » (une seule carte dépliée à la fois, donc un seul bouton principal) ; le matos s'enregistre aussitôt. Le bloc est replié à l'arrivée sur la page, comme les autres zones ; sous son titre, ce qu'il contient : « 300 €, dossard compris · 1 logement · 1 transport · matériel : 4 sur 10 pris » (seuls les confirmés comptent ; le dossard seul payé : « Dossard 58 € » ; « Non renseigné » s'il ne contient rien ; [Objectif](module-objectif-specification.md), § 3.4, n° 102).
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
(42) [Ajouter un article : frontale, veste…   ]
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
│ ALLER   De [ ] Départ [jour][heure]   À [ ] Arrivée [jour][heure]       │
│ RETOUR  De [présaisi] …               À [présaisi] …                    │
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

**Crayon de la page (C5)** : la fiche s'ouvre sur la zone qu'on regardait (le texte déplié le plus visible : Inscription, À propos, Parcours, Logistique), bloc ouvert et placé à l'écran.

### 3.3 En un coup d'œil : « Ta course approche »

De J-5 à la veille, le bloc « Prochaine course » s'intitule **Ta course approche** (« C'est aujourd'hui » le jour même) et, jusqu'au jour de la course compris, ajoute sous la carte de la course : le logement confirmé (nom, arrivée), le premier transport confirmé (mode, jour et heure, lieu de départ), la jauge du matos (« Matériel : x sur n pris ») et « Jour J ». Rien de saisi : rien n'est ajouté. Jamais sur un espace partagé.

### 3.4 Mon matériel (dans Mon profil)

La dernière section de la page Mon profil, repliable, repliée d'office, « 2 équipements » à droite du titre (« 1 équipement », « Aucun équipement ») ; `profil.html#materiel` l'ouvre ([Mon profil](module-profil-specification.md), § 2) : chaussures, bâtons, sac, frontale, montre ; une ligne par équipement (marque, modèle, surnom, en service ou retiré). Toucher une ligne (chevron ›) ouvre la même petite feuille que le matos, « Modifier l'équipement » : type, marque, modèle, surnom, kilomètres, en service, « Supprimer » seul en fin de contenu (avec confirmation), « Enregistrer » en bas ; sous la liste, hors de son fond, à gauche, « + Équipement » (bouton secondaire, « + » dessiné, infobulle « Ajouter un équipement ») ouvre la feuille « Ajouter un équipement ». Kilomètres seulement pour les chaussures (`km_depart`, `km_limite`) ; le cumul depuis le Palmarès et Strava viendra plus tard.

## 4. Catalogue de départ

À la mise en service, le catalogue du compte a été chargé avec la première liste de l'utilisateur (19 articles), par une requête donnée dans la discussion, jamais enregistrée dans le dépôt. Les articles sont dans le groupe Autres : chacun les range comme il veut.

## 5. Données

Évolutions 049 (tables), 051 (prix d'un aller-retour) et 054 (états, coordonnées, retour sur la même ligne, groupes) ; détail dans le [modèle de données](modele-donnees.md), § 4 ter.

| Table | Contenu |
| --- | --- |
| `logements` | course, nom, adresse, latitude, longitude, url, prix, arrivée, départ, état |
| `trajets` | course, type (mode), sens, aller-retour (`prix_aller_retour`), lieux, jours et heures de l'aller et du retour (`retour_*`), url, prix, état |
| `materiel_catalogue` | utilisateur, nom (unique), groupe, ordre (la colonne `categorie` n'est plus utilisée) |
| `course_materiel` | course, article, imposé, pris, équipement choisi |

Règles d'accès : chaque ligne appartient à l'utilisateur. **Le partage en lecture seule ne montre jamais la Logistique.** Les lignes enregistrées avant l'évolution 054 sont confirmées ; un ancien aller-retour en deux lignes s'affiche en deux transports.

## 6. Jeu d'essai et résultats attendus

Banc d'essai, groupe `logistique` : course « Trail des Gorges » (dossard 58 €, départ connu, Notes remplies), catalogue de cinq articles, deux équipements ; Photon et le plan OpenStreetMap simulés.

1. Page de la course : Logistique repliée ; dépliée d'un toucher : titres Logement, Transport, Matériel, Notes complémentaires ; « + Logement » et « + Transport » sous leur rubrique.
2. Page, « + Logement » : une carte dépliée, en Option, un seul bouton principal ; « rue des Crê » : deux propositions, la plus proche d'abord, « à 1 km du départ » ; Entrée choisit ; « Enregistrer » range le logement.
3. Logement sans nom : « Indique le nom du logement. » ; second logement (adresse à la main) : coordonnées cherchées ; les deux options en cartes en tirets, plus de ligne « en option ».
4. Carte : un drapeau, deux maisons ; survol d'un logement : son repère s'allume.
5. Confirmer le premier : « Passer les autres logements en option en Non retenu ? » ; « Les garder » : confirmé + option ; résumé « 238 €, dossard compris ».
6. « Annuler » une carte modifiée : rien n'est enregistré.
7. Matériel : « Ranger dans » et « Imposé » absents, puis affichés au toucher du champ, qui ne bouge pas ; En course et « Imposé » cochés avant la saisie : Frontale ajoutée en En course, imposée ; autocomplétion ; « Frontale » et « Gants » ajoutés aussitôt ; plus de crayon ni de poubelle par ligne ; toucher le nom ouvre la petite feuille : groupe, Imposé, équipement, nom (« Gants chauds ») enregistrés par « Enregistrer » ; Échap ferme la feuille seule ; « Retirer de la course », après confirmation : sorti de la course, gardé au catalogue ; case Pris enregistrée ; « Jour J ».
8. Crayon de la page, Logistique à l'écran : la fiche s'ouvre sur Logistique ; mêmes titres ; « Notes complémentaires » ; un seul bouton principal.
9. Fiche : avion aller-retour (retour présaisi, un seul prix) et voiture (sans heures) en option ; confirmer l'avion, « Passer en Non retenu » ; « Enregistrer » : avion confirmé, voiture non retenue.
10. Page : résumé « 338 €, dossard compris », détail avec « En option : 95 € » ; la voiture n'apparaît pas ; aller et retour avec flèches dessinées ; adresse, distance, arrivée et départ ; menu d'itinéraires, refermé au toucher ailleurs.
11. Fiche : « Non retenus (1) ».
11 bis. Course sans coordonnées (lieu Mont-Clair) : cherchées d'après le lieu, drapeau sur la carte.
12. En un coup d'œil le 10 nov. (Trail du Lac le 15) : « Ta course approche », logement, « Matériel : 0 sur 1 pris », « Jour J » ; le 20 oct. : rien de la logistique.
13. Téléphone : page (carte dépliée) et fiche sans débordement.
14. Mon profil, Mon matériel : en dernier, repliée d'office, « 2 équipements » au titre ; ouverte par `#materiel` : kilomètres sur les chaussures seulement ; ajout de bâtons, « 3 équipements ».
15. Espace partagé : la page de la course s'affiche sans Logistique.
16. Un autre compte ne voit rien de ces tables (règles par ligne : à vérifier dans Supabase).

## 7. Questions ouvertes

- Message de recommandation nutrition, kilomètres des chaussures (Palmarès, Strava), liste du règlement par l'IA : plus tard.
- Retrait des dossards en champs propres : aujourd'hui dans les Notes ; todo n° 2.
