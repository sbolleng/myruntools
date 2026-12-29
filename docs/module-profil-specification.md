# Mon profil · spécification fonctionnelle

Version 0.29 · 29 décembre 2026 · [Retour au sommaire](README.md) · FC max et FC de repos (§ 3) : une phrase d'aide sous chaque champ ; une FC max plus haute vue par Strava, proposée.

## 1. Rôle

Une seule page rassemble tout ce qui décrit le coureur : ses mesures, son niveau, sa semaine type, sa santé. Chaque donnée se saisit **à un seul endroit** et sert à tous les modules : le besoin du jour (Nutrition), les séances proposées par l'IA (Mon plan), les vitesses des séances.

- La page **Mon profil** (`profil.html`) n'a plus d'onglet (audit, lot 4c) : la pastille aux initiales de l'en-tête y mène (lot 5b), et sur téléphone la ligne « Mon profil et réglages » de la liste du menu. Elle a deux parties, titrées en libellé : **Le coureur** (ce qui suit) puis **Réglages** (`#reglages`, l'ancienne page Préférences : [spécification des Préférences](module-preferences-specification.md)) ; la pastille ouvre la page en haut, où deux liens, « Le coureur » et « Réglages », mènent à chaque partie ; les Réglages sont en rubriques repliables, comme les sections de Le coureur. L'ancienne adresse `preferences.html` y renvoie ; ses questions se posent d'abord là où elles servent (inscription, Premiers pas, Ma nutrition, parcours de Mon plan), la page les réunit ensuite.
- La **feuille Mon profil** reprend la même liste, au-dessus d'une autre page : le bouton « Mon profil » de Mon plan et le lien « Calculé pour … » de Nutrition l'ouvrent, pour compléter sans changer de page.
- Dans les **Premiers pas** ([spécification générale](specification-generale.md), § 5 bis) : les questions des pages choisies, une par écran, sans feuille ni voile : pour Ma nutrition, sexe, date de naissance, poids, taille, activité hors sport, celles qui manquent seulement. Même écran de question, mêmes messages ; ce qui est enregistré reste.
- La **petite fenêtre « Mon PPS »** (« Ma licence » pour un licencié), ouverte d'En un coup d'œil ([spécification générale](specification-generale.md), § 5 bis, n° 50) : en lecture d'abord, le numéro en grand, la validité (« Valable jusqu'au 30 sept. 2027 » ; en Alerte dès 30 jours avant, « Expire le … », puis « Expiré depuis le … ») et « Copier le numéro » (« Numéro copié » ; refusé par l'appareil : « Copie impossible : sélectionne le numéro. »). Le crayon, à gauche de la croix, ouvre la question « Licence ou PPS » ; « ‹ » et « Enregistrer » y ramènent, « Aucun » la ferme. Rien de saisi : « Numéro non renseigné », « Date de validité non renseignée ». Dessous, la **carte en image**, facultative (§ 2.1).
- Au premier usage de Nutrition, la carte « Pour calculer ton besoin » ouvre cette feuille sur les seules questions qui manquent au calcul (audit, lot 3).
- Ressenti, douleur et fatigue se notent sur chaque séance ([Préparation](module-preparation-specification.md), § 5.5).
- La page seule ajoute deux sections : **Strava**, en tête (la connexion et l'import de l'export : [Connexion Strava](module-strava-specification.md), § 2), et **Mon matériel**, en dernier ([Logistique](module-logistique-specification.md), § 3.4).

## 2. Plan de page

Jeu d'essai, au 20 octobre 2026 (§ 5). La même disposition sur téléphone et sur ordinateur, dans un seul cadre ; les sections sont séparées par un filet.

```
(1) Mon profil                                     (titre invisible)
(10) Strava
    │ (11) Connecté                                   │
    │      Synchronisé le 20 oct. à 8 h 42            │
    │ (12) [Synchroniser]                (13) [Plus ▾] │
    │ (14) POWERED BY STRAVA                          │
(3) › Moi                                         (4) 3 sur 7
(5) ⌄ Mon niveau                                      0 sur 4
    │ Niveau · Distance moyenne par semaine · Plus longue séance récente │
    │ Repère d'allure                 À renseigner › │
    │ (6) ┆ Dans ton Palmarès : Semi en 01:56:05 · Semi de San Sebastián, dim. 4 oct. 2026  [Reprendre] ┆
    │ Terrains d'entraînement · Niveau en renforcement │
(7) ⌄ Ma semaine                                      0 sur 1
    │ Course          mar., jeu., sam. · 3 séances, longue le samedi › │
    │ Renforcement                         mar., jeu. · 1 séance     › │
(8) › Santé                              Aucune blessure en cours
(17) ⌄ Licence ou PPS                             PPS n° P1234567
    │ (16) Type et numéro   (18) PPS n° P1234567 · jusqu'au 30 sept. 2027 › │
(9) › Mon matériel                      2 équipements · 4 listes
(15) › Mes données
    │ Toutes tes données dans un fichier, à garder ou à emporter ailleurs. │
    │ [Exporter]                                                          │
```

| N° | Élément | Contenu |
|---|---|---|
| 1 | Titre | « Mon profil », invisible (lecteurs d'écran) |
| 3, 5, 7, 8, 17 | Sections | Moi, Mon niveau, Ma semaine, Santé, Licence ou PPS : une ligne par question (question à gauche, réponse à droite, « À renseigner » pour une obligatoire vide, « — » pour une facultative, chevron commun ›) |
| 4 | Compte | Les obligatoires remplies de la section, « 1 sur 5 », en Accent tant qu'il en manque, en Texte discret ensuite ; Santé n'en a pas : « Aucune blessure en cours » ou « Blessure en cours », en Texte discret ; Licence ou PPS non plus : son résumé (17) |
| 6 | Repère du Palmarès | La dernière course **courue** sur 10 km, semi-marathon ou marathon (route), de moins de 12 mois, avec un temps (pas d'abandon) ; affiché tant qu'il diffère du repère d'allure saisi ; « Reprendre » en fait le repère d'allure |
| 9 | Mon matériel | Une ligne par équipement (nom, puis type en Texte discret, chevron commun), « + Équipement » sous la liste (infobulle « Ajouter un équipement ») ; dessous, une ligne par liste de matériel et « + Liste » ; à droite du titre, « 2 équipements · 4 listes » (« 1 équipement », « Aucun équipement » ; rien pour les listes s'il n'y en a pas) ; [Logistique](module-logistique-specification.md), § 3.4 et 3.5 |
| 15 | Mes données | Dernière section, repliée d'office : une phrase en Texte discret et le bouton secondaire « Exporter » (bouton commun, audit, lot 4c) ; dessous, « Préparation du fichier… » et les trois traits de l'attente ([design](design.md), § 1), puis le résultat ; il télécharge `myruntools-mes-donnees-AAAA-MM-JJ.json` : une liste par table, les seules lignes du coureur (y compris séances, repas, courses, logistique, activités, analyses, partages), la connexion Strava sans ses jetons ; puis « Fichier téléchargé : N lignes. » ou « Export impossible pour l'instant, réessaie plus tard. ». Droit à la portabilité du RGPD (spécification générale, P9) ; sert aussi de sauvegarde personnelle |
| 17 | Licence ou PPS | Section à part, entre Santé et Mon matériel (décidé le 20 déc. 2026 après essai : la question se perdait dans Santé) ; à droite, le résumé de 16 en Texte discret (« — » sans rien) ; sans obligatoire, repliée d'office ; `profil.html#licence` l'ouvre |
| 16 | Type et numéro | Seule ligne de la section 17 ; à droite « PPS n° P1234567 », « Licence n° 1234567 » ou « — » (« Aucun » ou rien de saisi) ; question facultative. Le numéro est relu dans l'Inscription de la page d'une course pas encore inscrite ([Objectif](module-objectif-specification.md), § 3.4, n° 76) : on l'a sous la main au moment de s'inscrire |
| 18 | Validité | Après le numéro : « · jusqu'au 30 sept. 2027 », rien sans date ; sur téléphone, à la ligne dessous, jamais coupée. Dès 30 jours avant la fin, « À régler » d'En un coup d'œil propose de renouveler ([spécification générale](specification-generale.md), § 5 bis, n° 49) |
| 10 à 14 | Strava | Première section : état, « Synchroniser » ou le bouton officiel, menu « Plus », « Powered by Strava » ; [Connexion Strava](module-strava-specification.md), § 2 |

**Sections repliables** (page seulement) : le titre de section, le chevron commun à gauche (design, § 1), le compte ou le résumé à droite, sur une ligne de la même hauteur que celles des Réglages (45 px, filet compris) ; un toucher ouvre ou ferme la liste (déroulé commun). Au premier affichage, une section est **ouverte s'il y manque une réponse obligatoire**, repliée sinon ; Santé et Mon matériel, sans obligatoire, sont repliées ; l'adresse `profil.html#materiel` (ou `#sante`…) ouvre la sienne. Ensuite chaque section garde l'état choisi, même après un enregistrement. Strava ne se replie pas. La feuille Mon profil (Mon plan, Nutrition) garde toutes ses sections dépliées : on l'ouvre pour compléter.

Une ligne touchée ouvre sa question dans la feuille commune : sur la page, la question seule (croix, sans « ‹ »), fermée à l'enregistrement ; dans la feuille Mon profil, la liste puis la question (« ‹ » revient à la liste). Un choix s'enregistre au toucher ; un champ, par « Enregistrer » ; Ma semaine, par « Enregistrer » en bas ; la croix, « ‹ », Échap ou le retour du navigateur après un changement : « Tes modifications ne sont pas enregistrées. » (« Continuer la saisie » / « Fermer sans enregistrer »).

Site partagé en lecture seule : « Le profil n'est pas partagé. »

### 2.1 Fenêtre « Mon PPS » et carte en image

Même disposition sur téléphone (la carte sur toute la largeur) et sur ordinateur (19 rem de large, pour tenir dans la fenêtre sans défiler).

```
En lecture, avec une carte              Sans carte
┌──────────────────────────────────┐    ┌──────────────────────────────────┐
│                        (19) (20) │    │                        (19) (20) │
│ (21) Mon PPS                     │    │ (21) Mon PPS                     │
│ (22) P1234567                    │    │ (22) P1234567                    │
│ (23) Valable jusqu'au 30 sept. … │    │ (23) Valable jusqu'au 30 sept. … │
│ (24) [Copier le numéro]     (30) │    │ (24) [Copier le numéro]          │
│ ┌──────────────────────────────┐ │    │ (26) [Ajouter ma carte]          │
│ │ (25) image de la carte       │ │    └──────────────────────────────────┘
│ └──────────────────────────────┘ │
└──────────────────────────────────┘

Après le crayon : la question « Licence ou PPS », sous la date
│ (27) ▭ vignette   [Remplacer]    │
│ (28)              Télécharger    │
│ [Enregistrer]                    │
│ (29) [Supprimer la carte]        │
```

| N° | Élément | Contenu |
|---|---|---|
| 19, 20 | Modifier, Fermer | Le crayon juste à gauche de la croix |
| 21 à 24 | Titre, numéro, validité, copie | « Mon PPS » ou « Ma licence » ; § 1 |
| 25 | Carte | L'image entière ; un toucher l'ouvre en plein écran : fond blanc quel que soit le thème, écran gardé allumé, fermé par la croix, Échap ou le retour du navigateur, qui ne ferment que lui. Illisible : « Carte illisible pour l'instant. » |
| 26 | Ajouter ma carte | Ouvre les photos de l'appareil ; l'image est rangée et montrée aussitôt. Dans la question, sans carte, le même bouton à la place de 27 |
| 27 | Remplacer | La vignette de la nouvelle image s'affiche ; elle n'est rangée qu'à « Enregistrer », et l'ancienne est alors effacée |
| 28 | Télécharger | Récupère l'image (`mon-pps.jpg` ou `ma-licence.jpg`) ; absent d'une image pas encore enregistrée |
| 29 | Supprimer la carte | En dernier, confirmé : « Supprimer la carte ? Le numéro et la date restent. » |
| 30 | Plein écran | Rond à droite de 24, hors de l'image pour ne rien en cacher |

## 3. Questions

| Section | Question | Réponse | Obligatoire pour | Rangée dans |
|---|---|---|---|---|
| Moi | Prénom | Texte, 60 caractères au plus, obligatoire (vide refusé : « Le prénom ne peut pas être vide. ») | En-tête (« Bienvenue, prénom ») | `profils.prenom` |
| Moi | Nom | Texte, 60 caractères au plus, obligatoire | — | `profils.nom` |
| Moi | Sexe | Femme, Homme | Nutrition | `profils.sexe` |
| Moi | Date de naissance | Date (de 10 à 110 ans), en trois champs : Jour (tapé), Mois (liste), Année (tapée) ; pas de calendrier à faire défiler | Nutrition | `profils.naissance` |
| Moi | Poids | 20 à 300 kg, au dixième | Nutrition | `profils.poids` |
| Moi | Taille | 100 à 250 cm | Nutrition | `profils.taille` |
| Moi | Activité hors sport | Sédentaire, Peu actif, Actif, Très actif | Nutrition | `profils.activite` |
| Moi | Pointure | 30 à 55, demi-pointures | — | `profils.pointure` |
| Mon niveau | Niveau (Débutant, Intermédiaire, Confirmé, Expert, chacun décrit ; remplace « Je cours depuis » le 17 nov. 2026), Distance moyenne par semaine, Plus longue séance récente | Tranches ([Préparation](module-preparation-specification.md), § 5.2) | Mon plan (IA) | `profil_entrainement` |
| Mon niveau | Engagement | En douceur, Équilibré (par défaut, montré quand rien n'est choisi), Engagé, chacun décrit ([Préparation](module-preparation-specification.md), § 4.3) | — | `profil_entrainement.engagement` (évolution 069) |
| Mon niveau | Plus gros volume sur 12 mois | Comme aujourd'hui, ou une tranche de la distance moyenne | — | `profil_entrainement.volume_max_tranche` (évolution 069) |
| Mon niveau | Repère d'allure | VMA (8 à 30 km/h), temps sur 10 km ou sur semi, ou « Je ne sais pas » | Mon plan (IA) | `profil_entrainement` |
| Mon niveau | Terrains d'entraînement, Niveau en renforcement | Listes | — | `profil_entrainement` |
| Ma semaine | Course | Jours possibles, nombre de séances (0 à 7), jour de la sortie longue ; Durée max d'une séance en semaine (00:45:00, 01:00:00, 01:30:00, Selon le plan) et Durée max de la sortie longue (01:30:00, 02:00:00, 03:00:00, 04:00:00, Selon le plan ; vide = Selon le plan, évolution 069) | Mon plan (IA) | `profil_entrainement` |
| Ma semaine | Renforcement | Jours possibles, nombre de séances (0 à 7) | — | `profil_entrainement` |
| Santé | FC max | 100 à 230 bpm | — | `profil_entrainement.fc_max` |
| Santé | FC de repos | 30 à 120 bpm | — | `profils.fc_repos` |
| Santé | Points fragiles et blessures passées | Texte libre, 300 caractères au plus (« tendinite d'Achille en 2024, genou droit sensible ») | — | `profil_entrainement.fragiles` |
| Santé | Blessure en cours | Texte (300 caractères) et date de début (pas dans le futur) ; « Plus de blessure » l'efface | — | `profil_entrainement.blessure`, `blessure_debut` (évolution 034) |
| Licence ou PPS | Type et numéro | Un choix : Licencié FFA, Passe PPS, Aucun ; avec les deux premiers, le numéro (texte, 30 caractères au plus : « Le numéro tient en 30 caractères au plus. » ; espaces de début et de fin retirées ; vide accepté ; le numéro d'un autre type n'est pas repris). « Aucun » efface le numéro et la date. Le site ne vérifie rien auprès de la fédération | — | `profil_entrainement.licence_type` (ffa, pps, aucun), `licence_numero` (évolution 065) |
| Licence ou PPS | Valable jusqu'au | Sous le numéro, dans la même question, facultatif : le dernier jour, recopié de la carte, en trois champs (Jour, Mois, Année). Le site ne le calcule pas : seule la date imprimée sur la carte fait foi. Pour un licencié, la fin de saison (31 août à venir) est proposée ; la date d'un autre type n'est pas reprise. Refus : « Cette date de validité n'est pas possible. », « Cette date est dans plus de deux ans : vérifie l'année. » ; une date passée est acceptée (« expiré ») | — | `profil_entrainement.licence_fin` (évolution 072) ; base pas à jour : le numéro est rangé, et la fenêtre dit que la date ne l'est pas |
| Licence ou PPS | Carte | Une image, facultative (une photo, une capture d'écran ; un PDF, par une capture d'écran), réduite par le navigateur (1 600 px au plus, JPEG, jamais agrandie). Une autre sorte de fichier : « Ce fichier ne s'ouvre pas comme une image : fais une capture d'écran de ta carte, puis choisis-la. » Numéro, date ou type changés sans nouvelle image : « Ta carte date d'avant ce changement. Retirer l'ancienne carte ? », Garder ou Retirer. « Aucun » avec une carte : « Supprimer aussi la carte ? Le numéro et la date sont effacés avec elle. » L'envoi raté ne perd ni le numéro ni la date. Jamais partagée ; l'export (15) n'a que son chemin : l'image se récupère par 28. Le site s'ouvrant avec le réseau, la carte aussi | — | Espace de stockage privé `licences`, dossier du coureur ; chemin dans `profil_entrainement.licence_carte` (évolution 073) ; base pas à jour : « Carte non enregistrée : la base n'est pas à jour… » |

**FC max et FC de repos** ([Préparation](module-preparation-specification.md), § 5.7) : elles servent aux battements à viser d'une séance, aux zones de Mes stats et à Mes outils. Une phrase d'aide sous le champ, en Texte discret :

- FC max : « Le plus haut chiffre vu sur ta montre lors d'un effort à fond, une course par exemple. » Jamais « 220 − âge », ni un test à faire.
- FC de repos : « Au réveil, encore allongé : compte tes battements pendant une minute, ou regarde ta montre. »
- Changer l'une ou l'autre ne périme pas le plan : seuls les battements affichés changent.
- **FC max plus haute vue par Strava** : la plus haute FC max d'une activité de course, trail ou tapis des 12 derniers mois, entre 100 et 230 bpm, quand elle dépasse celle du profil. Sous la ligne FC max, dans le cadre du repère du Palmarès (Santé, sur la page ; et dans la feuille) : « Vue par Strava : **190 bpm** · Fractionné du soir, sam. 10 oct. 2026 », puis « Un pic isolé peut être une erreur de la montre. » en Texte discret, et « Reprendre ». Jamais reprise d'office. « Reprendre » ne range que la FC max.
  - FC max vide : rien n'est proposé. Un pic d'entraînement n'est souvent pas la FC max, et des zones trop basses en sortiraient.
  - Autres sports écartés : à vélo, le cœur monte en général moins haut qu'en courant.
  - Lue quand Santé s'ouvre, pas à l'arrivée sur la page.

Évolution `046-profil-simplifie.sql` : supprime `antecedents` et `seance_max_min`.

**Une seule VMA, une seule FC max** : celles de `profil_entrainement` ; les colonnes en double de `profils` sont supprimées (évolution 033, qui reprend leurs valeurs quand elles manquent). Nutrition lit la VMA de Mon profil.

## 4. Données

Aucune table nouvelle. Évolution `073-carte-licence.sql` (à coller dans l'éditeur SQL) : `licence_carte` dans `profil_entrainement` et espace de stockage privé `licences` (images JPEG, 2 Mo). Évolution `072-licence-validite.sql` (à coller dans l'éditeur SQL) : `licence_fin` dans `profil_entrainement`. Évolution `065-licence-pps.sql` (à coller dans l'éditeur SQL) : `licence_type` et `licence_numero` dans `profil_entrainement` ; comme Santé, jamais lisibles par le site partagé. Évolution `033-mon-profil.sql` (à coller dans l'éditeur SQL) : VMA et FC max de `profils` reprises dans `profil_entrainement` puis supprimées ; « Profil » ajouté au menu enregistré de chacun.

## 5. Contrôles

Jeu d'essai : données fictives du banc d'essai au mardi 20 octobre 2026 ; profil : sexe Homme seulement ; Palmarès : 10 km de Montauban (29 mars 2026, 49:18) et Semi de San Sebastián (4 oct. 2026, 1:56:05).

- Mon plan : « Profil à compléter : niveau, distance moyenne par semaine, plus longue séance récente, ma semaine, repère d'allure. », bouton « Mon profil » ; la feuille : cinq sections, « Moi 3 sur 7 », « Mon niveau 0 sur 4 », « Ma semaine 0 sur 1 », Santé et Licence ou PPS sans compte ; 21 lignes, 9 « À renseigner » ; Pointure, FC de repos et Type et numéro en « — ».
- Repère du Palmarès : « Semi en 1:56:05 · Semi de San Sebastián, dim. 4 oct. 2026 » ; 10 km en 00:45:30 saisi, puis « Reprendre » : semi en 6 965 secondes, la suggestion disparaît.
- Même taille pour la liste et chaque question sur ordinateur, glissement à l'ouverture et au retour.
- Ma semaine : mardi, jeudi, samedi ; 3 séances, longue le samedi ; renforcement mardi et jeudi, 1 : « mar., jeu., sam. · 3 séances, longue le samedi », « mar., jeu. · 1 séance » ; 8 refusé.
- Refus : VMA 35, FC max 250, naissance en 2031, 31 février 1985, pointure 42,3 ; acceptés : FC max 186, FC de repos 52, pointure 42,5, poids 72,4 (virgule), taille 178, activité Peu actif ; mesures écrites dans `profils`, FC max et points fragiles avec le niveau ; « Moi 7 sur 7 » ; Mon plan : « Profil complet. ».
- Page Mon profil : pas de ligne d'état ; sections « Strava », « Moi 3 sur 7 », « Mon niveau 0 sur 4 », « Ma semaine 0 sur 1 », « Santé », « Licence ou PPS », « Mon matériel », « Mes données » ; Moi, Mon niveau et Ma semaine ouvertes, Santé (« Aucune blessure en cours »), Licence ou PPS (« — ») et Mon matériel repliées ; chevron commun sur les lignes ; onglet et titre « Mon profil » ; Santé ouverte d'un toucher ; Taille touchée : la question seule, sans « ‹ » ; 181 enregistré : feuille fermée, « Taille | 181 cm », « Moi 4 sur 7 », Santé toujours ouverte ; prénom vide refusé, « Camille » enregistré.
- Nutrition : « Calculé pour … » ouvre la feuille Mon profil, les mesures en tête ; poids 72,5 et activité Actif : deux écritures, besoin recalculé (2 401 kcal) ; panne : « Enregistrement impossible pour l'instant. », la question reste ouverte.
- Licence ou PPS : Passe PPS et « P1234567 », sans date : « Type et numéro | PPS n° P1234567 », rangés `pps` et `P1234567` ; 30 septembre 2027 : « PPS n° P1234567 · jusqu'au 30 sept. 2027 » ; 31 février et 2072 refusés ; Licencié FFA : numéro vide, 31 août 2027 proposé ; « 1234567 » : « Licence n° 1234567 · jusqu'au 31 août 2027 » ; Aucun : « — », numéro et date effacés ; 31 caractères refusés ; Santé garde « Aucune blessure en cours ».
- Mon PPS : numéro et « Valable jusqu'au 19 oct. 2027 » en lecture, copié dans le presse-papiers ; crayon puis « ‹ » : retour à la lecture ; 25 octobre 2026 : « Expire le 25 oct. 2026 » en Alerte ; Aucun : fermée ; base sans l'évolution 072 : le numéro seul, « Numéro enregistré, mais pas la date de validité… ».
- Carte en image (contrôle « carteLicence ») : capture de 1179 × 2556 ajoutée : rangée en 738 × 1600 dans `licences/<utilisateur>/`, montrée sur toute la largeur ; `notes.txt` refusé ; plein écran sur fond blanc, Échap ou retour ne ferment que lui ; Remplacer et « Enregistrer » : une seule image rangée ; numéro changé : « Garder » la laisse, « Retirer » l'efface ; rien de changé : pas de question ; suppression refusée par le stockage : dite, la carte reste ; « Aucun » : tout effacé après confirmation ; base sans l'évolution 073 : le numéro rangé, pas la carte. À refaire à la main sur une vraie carte : le QR code se lit en plein écran.
- Questions des Premiers pas : voir le jeu d'essai de la [spécification générale](specification-generale.md), § 13.
- Mes données : le fichier `myruntools-mes-donnees-2026-10-20.json` contient les séances du coureur, pas celles d'un autre coureur, et sa connexion Strava ; toute table de la base qui porte un compte y est (contrôlé d'après `supabase/schema.sql`).
- Menu par défaut : six onglets, Mon profil en dernier ; téléphone sans débordement ; site partagé : « Le profil n'est pas partagé. ».
- FC max et FC de repos : chaque question montre sa phrase d'aide ; FC max passée de 186 à 190 : `profil_entrainement.maj` inchangé, Mon plan ne propose pas de mise à jour ; points fragiles changés : `maj` posé, la FC max intacte.
- FC max vue par Strava, profil à 186 : activités à 190 (course, 10 octobre), 199 (vélo), 195 (il y a plus de 12 mois) et 240 (hors bornes) : « Vue par Strava : 190 bpm · Fractionné du soir, sam. 10 oct. 2026 » ; rien d'écrit avant « Reprendre », puis 190 seul. Profil à 190, vide, ou sans activité : rien.
