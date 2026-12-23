# Audit d'ergonomie n° 2 : inventaire, décisions, lots

22 décembre 2026 · [Retour au sommaire](../README.md) · [Consigne de l'audit](prompt-audit.md) · Rien n'est encore corrigé ; décisions au § 7, lots au § 8.

Trois questions pour chaque page : le coureur comprend-il **où il est**, **pourquoi on lui montre ça**, et **quoi faire ensuite** ?

## 1. En bref

| Question | Verdict |
| --- | --- |
| Où suis-je ? | **Non au téléphone** : aucune page ne dit son nom (C01). Oui à l'ordinateur, grâce aux onglets. |
| Pourquoi on me montre ça ? | **À moitié** : Mon plan explique ses chiffres, mais ses phrases deviennent fausses à certaines dates (C28, C29) et contredisent Mon calendrier (C23). |
| Quoi faire ensuite ? | **Oui les jours ordinaires.** Non le lendemain de la course (C30), ni quand les inscriptions passent devant la séance du jour (C13). |

Le dessin est devenu homogène. Ce qui reste tient surtout au **sens** : des textes calculés qui tombent faux et des pages qui répondent à côté de leur question.

**Gravité** : *bloquant* = le coureur se trompe ou ne sait plus quoi faire ; *gênant* = il y arrive, avec effort ; *détail* = écart visible sans conséquence.

| Bloquants | Gênants | Détails | Total |
| --- | --- | --- | --- |
| 4 | 26 | 16 | 46 |

## 2. Méthode

- **Pages** : les 15 vues du site à 390 et 1 200 px, une trentaine de fenêtres et de menus au téléphone, la connexion et la création d'un compte.
- **Données** : toutes fictives. Trois jeux : un compte neuf ; celui du banc ; un compte chargé (48 courses, 14 mois de séances, noms longs).
- **Dates** : 18 cas (avant, pendant et après une préparation de trail long, un 10 km en plan court, un marathon).
- **Thèmes** : Bleu et orange partout, Blanc et orange sur huit pages. Défilement vérifié sur quatre pages.
- **Banc d'essai** : 48 groupes sur 48 réussis au départ. Aucun de ces constats n'est donc vu par le banc.
- **Version** : inventaire fait avant deux mises à jour du même jour (Ma saison, barre claire ; En un coup d'œil, « À régler »). C04 et C13 à C21 ont été revérifiés après ; leur état figure au § 7.
- **Limite** : la police et le navigateur sont ceux du banc. Tes captures de téléphone restent la référence.
- **Écarté** : ce qui vient de la simulation (message rouge « Proposition impossible… » visible sur des captures, dates au format anglais, séances intenses placées en récupération dans le jeu d'essai).

Les numéros **C01 à C46** sont stables. Ils ne se confondent pas avec les précédents (B01 à B48, E01 à E11).

## 3. D'une page à l'autre

| N° | Élément | Gravité | Constat | Preuve | Recommandation |
| --- | --- | --- | --- | --- | --- |
| C01 | Nom de la page, téléphone | **Bloquant** | Aucune page ne dit son nom : le titre est invisible, les onglets deviennent « Menu ▾ », et la barre affiche « Cap sur … » partout. Sur un compte neuf, Ma saison se réduit à « Menu · Bienvenue · + Course ». | [30](captures/30-ou-suis-je-tel.png) ; `en-tete.js:360` | Le bouton du menu porte le nom de la page : « Mon plan ▾ ». Aucune ligne de plus. |
| C02 | Nom d'une course | Gênant | Quatre écritures : l'épreuve seule (« Cap sur Le Tour du Grand Plateau »), deux lignes, « course · épreuve », ou la course coupée sans l'épreuve. Dans la barre, on ne reconnaît pas sa course. | [30](captures/30-ou-suis-je-tel.png), [34](captures/34-ma-saison-vues.png) | Une règle : la course d'abord, l'épreuve en second et plus discrète. Dans la barre, la course seule. |
| C03 | Boutons d'ajout | Gênant | Deux dessins pour « + quelque chose » : « + Repas » et « + Séance » (16 px, 44 px de haut, picto) contre « + Course » et « + Préparatoire » (12,8 px, 35 px, sans picto). À l'ordinateur, Ma nutrition les étire à 424 px dans le cadre, l'accueil les met hors cadre à droite. | Mesures 390 et 1 200 px | Au téléphone, garder la barre du bas (ajout du jour) et le bouton de page. À l'ordinateur, un seul dessin : celui de « + Course », hors cadre à droite. |
| C04 | Barre d'outils de Ma saison, téléphone | Gênant | Dans Toutes et Tableau, le lien Finishers chasse « + Course » sur une 2ᵉ ligne, à gauche. Partout ailleurs il est à droite. | [34](captures/34-ma-saison-vues.png) | Finishers passe en bas de la liste ou dans la fenêtre d'ajout ; « + Course » reste à droite. |
| C05 | Durées | Gênant | « 02:16:00 » dans Mon calendrier et l'accueil, « 2 h 37 » dans Mon plan. Le format chrono devient illisible dans les choix : « Moins de 01:00:00 », « 01:00:00 à 01:30:00 ». | [31](captures/31-recuperation.png) ; `plan-saison.js:98` | Deux règles : un **résultat** s'écrit 02:16:00, une **durée prévue ou un choix** s'écrit 2 h 16. |
| C06 | Allure et D+ | Détail | « 6'28"/km » dans la fenêtre d'une séance, « 6:28 /km » ailleurs. « 1350 m D+ » sans espace dans Mon plan et Mon calendrier. | [36](captures/36-crayon-fenetres.png) ; `preparation.js:47`, `plan-saison.js:98`, `calendrier.js:49` | Passer partout par `mrtFormat`. |
| C07 | Cadres au téléphone | Gênant | Pas bord à bord : Tableau de Ma saison, page d'une course, parcours de Mon plan, carte vide de Ma nutrition, panneaux de filtres. Le Palmarès, lui, l'est. | [34](captures/34-ma-saison-vues.png), [37](captures/37-etats-vides.png) ; `courses.css:66`, `plan-saison.css:125`, `objectif.css:93` | Les mettre bord à bord et les ajouter au contrôle « harmonisation », qui ne les connaît pas. |
| C08 | Cadre dans un cadre | Gênant | Page d'une course : la carte d'un logement est dans le cadre des textes, lui-même dans la feuille (trois niveaux). | `course.html`, section Logistique dépliée | Dans la feuille, des filets au lieu des cadres ; seules les cartes d'une liste gardent le leur. |
| C09 | États vides | Gênant | Cinq pages, cinq formes : sans cadre, cadre titré, barre « 12 mois ▾ » au-dessus de rien, carte arrondie, parcours. | [37](captures/37-etats-vides.png) | Un seul modèle : une phrase, puis l'action en bouton, sans barre d'outils inutile. |
| C10 | Place du crayon | Gênant | À gauche pour une séance saisie, sous la croix pour une séance de l'IA, à côté de la croix pour une course. | [36](captures/36-crayon-fenetres.png) ; `preparation.js:1171` | Toujours à gauche de la croix, comme sur la page d'une course. |
| C11 | Zones à toucher sous 44 px | Gênant | Lien de course dans Aujourd'hui (17 px), barres de Mon plan (19 px de large), ligne Inscription et lieu d'une course (22), titres de sections de Mon profil (32), « ‹ › » du Mois (32), séances de la vue Mois (27), sommaire du Guide (35). | Relevé sur 18 vues, 390 px | Agrandir la zone sans changer le dessin, puis étendre le contrôle du banc à ces éléments. |
| C12 | Petits écarts | Détail | « Ajouter un logement » et « Ajouter un transport » sans « + » ; « Ajouter un équipement » en titre courant quand les autres fenêtres ont un libellé en capitales ; à l'ordinateur, « Cap sur » décalé de 32 px du contenu. | [36](captures/36-crayon-fenetres.png) ; mesures 1 200 px | « + Logement », « + Transport », même tête de fenêtre, même largeur (896 px). |

## 4. Page par page

### En un coup d'œil : « quoi faire aujourd'hui ? »

| N° | Gravité | Constat | Preuve | Recommandation |
| --- | --- | --- | --- | --- |
| C13 | Gênant | Jusqu'à trois « Inscription ouverte » passent **avant** la séance du jour, tous les jours jusqu'à la course, même à J-3 et le jour J. Le compteur « 0/4 » les compte. Cet ordre est écrit dans la spécification générale (§ 5 bis) : à changer là aussi. | [32](captures/32-coup-d-oeil-dates.png) ; `accueil.js:44-50` et `:125-128` | La séance d'abord. Une inscription : le jour de l'ouverture, puis une seule ligne « 3 inscriptions ouvertes › », hors compteur. |
| C14 | Gênant | Jour J : la course est annoncée deux fois, avec « 0 j 02 h ». | Jour J, 6 h | Une seule annonce, « Départ dans 2 h 29 ». |
| C15 | Gênant | Lendemain sans résultat saisi : la ligne « saisis ton résultat » est bonne, mais noyée parmi les inscriptions, et le Cap saute déjà sur une course en option. | [32](captures/32-coup-d-oeil-dates.png) | Tant que le résultat manque, la course reste en tête avec le bouton « Saisir mon résultat ». |
| C16 | Détail | « 7 jours › » ne dit pas qu'il déplie la semaine ; « Dernière course › » est isolé en bas. | `accueil.js:152` | « Voir les 7 prochains jours » ; ranger « Dernière course » avec « Prochaine course ». |

### Ma saison : « quelles sont mes courses ? »

| N° | Gravité | Constat | Preuve | Recommandation |
| --- | --- | --- | --- | --- |
| C17 | Gênant | Vue Toutes : près de 12 800 px de haut pour 48 courses, au téléphone **comme** à l'ordinateur, où le classement par mois laisse deux tiers de la largeur vides. Les courues suivent les courses à venir sans séparation. | [38](captures/38-toutes-ordi.png) | À venir en cartes, courues repliées (« 38 courses courues ») ; classement par année pour les courues. |
| C18 | Gênant | Tableau au téléphone : une seule colonne visible (nom et lieu), ni date ni distance. | [34](captures/34-ma-saison-vues.png) | La date en première colonne, le nom sur deux lignes avec la distance dessous. |
| C19 | Gênant | Deux modèles de carte : Saison montre l'épreuve et le compte à rebours ; Toutes coupe le nom et place « Site officiel » sous le titre. | [34](captures/34-ma-saison-vues.png) | Une seule carte, celle de Saison ; le site officiel reste sur la page de la course. |
| C20 | Détail | Le rôle (Préparatoire, Plaisir) disparaît au téléphone ; « · » et « • » se mélangent dans une même ligne. | Ma saison, 390 px | Garder le rôle à côté du statut ; un seul séparateur, « · ». |
| C21 | Détail | Tableau à l'ordinateur : date sur deux lignes ; la colonne « Ouverture des inscriptions » affiche « Inscrit ». | Tableau, 1 200 px | Colonne « Inscription », date sur une ligne. |

### Mon calendrier : « ma semaine »

| N° | Gravité | Constat | Preuve | Recommandation |
| --- | --- | --- | --- | --- |
| C22 | Gênant | « Récupération » est répété sous chaque jour, jusqu'à 26 jours de suite. | [35](captures/35-mois-annee-tel.png) | Une fois, dans le titre de la semaine, avec sa fin : « Récupération jusqu'au 8 janv. ». |
| C23 | **Bloquant** | Même semaine, deux consignes. Mon calendrier : « Récupération » chaque jour. Mon plan : « Développement : les séances dures arrivent », sortie longue prévue. Vu aussi avec les données du banc (semaine du 14 déc. : 6 jours de récupération, sortie longue de 3 h 07). La spécification interdit la sortie longue en récupération. L'IA, elle, suit la récupération (séances faciles seulement) : c'est Mon plan qui l'ignore. | [31](captures/31-recuperation.png) ; `preparation.js:207` (jours), `:239` et `:258` (Objectif seulement) ; Préparation § 3.3 | **À trancher avec toi** : une récupération après une Préparatoire doit-elle alléger le plan ? Ma reco : oui, mais plus courte que la règle actuelle (26 jours après un trail de 28 km occupent près d'un quart du plan). |
| C24 | Gênant | Semaine au téléphone : nom coupé (« Footing en endurance fonda… »), « 74 / m D+ » à cheval sur deux lignes, « Renforcement / Renforcement ». | [35](captures/35-mois-annee-tel.png) | Nom sur deux lignes, espaces insécables, pas de type quand il répète le nom. |
| C25 | Gênant | Mois au téléphone : « Footi… », « 3 × 10… », « Sorti… » sont illisibles. | [35](captures/35-mois-annee-tel.png) | Un nom court par type (EF, Seuil, VMA, SL, Renf.) avec la légende, ou la distance seule. |
| C26 | Gênant | Année au téléphone : en défilant, plus aucun nom de mois au-dessus des colonnes. | [35](captures/35-mois-annee-tel.png) | En-tête des mois collé sous la barre. |
| C27 | Détail | L'œil barré (Phases) et la flèche (export) ne se devinent pas ; la flèche ne dit pas ce qu'elle enregistre. | [35](captures/35-mois-annee-tel.png) | Les ranger dans un « ⋯ » avec leur nom : « Afficher les phases », « Exporter ». |

### Mon plan : « où j'en suis, et pourquoi »

| N° | Gravité | Constat | Preuve | Recommandation |
| --- | --- | --- | --- | --- |
| C28 | **Bloquant** | « Place à l'affûtage : 2 semaines plus légères » s'affiche trop tôt : en pleine phase de Développement pour un trail (semaine 14 sur 16), et à 38 jours d'un marathon (semaine 11 sur 16). Le coureur peut lever le pied jusqu'à trois semaines trop tôt. | [33](captures/33-mon-plan-textes.png) ; `plan-saison.js:75` | Trois phrases selon la semaine en cours : avant la sortie longue visée, entre elle et l'affûtage, pendant l'affûtage. Contrôle rejoué sur les 18 dates. |
| C29 | Gênant | Phrases fausses ou fautives : « févr.. Place » (double point) ; « Tu pars de 4 h 37 ; objectif 4 h » (cible sous le départ) ; « en côtes pour un trail » pour un marathon ; « est plus longue que » entre deux 10 km. | [33](captures/33-mon-plan-textes.png) ; `plan-saison.js:38`, `:75-76`, `preparation.js:628-630` | Corriger chaque phrase ; si le départ dépasse la cible, dire « Tu tiens déjà la distance ». |
| C30 | **Bloquant** | Lendemain de la course : la page redevient « Quel est ton objectif ? », comme pour un compte neuf. Rien sur la course, le résultat ou la récupération. Le jour J, après le départ, elle promet encore « pour arriver frais ». | [33](captures/33-mon-plan-textes.png) | Un état « Course courue » : résultat à saisir, récupération jusqu'à telle date, puis « Choisir la suite ». |
| C31 | Gênant | La sortie longue visée change en route sans explication : 4 h la semaine du 8 févr. au départ, 3 h 51 celle du 1er févr. en semaine 14, puis de nouveau 4 h le jour J. | [33](captures/33-mon-plan-textes.png) | Garder la cible de départ, ou dire pourquoi elle bouge. |
| C32 | Gênant | En milieu de semaine, « faite 22 min » désigne la plus longue séance déjà faite, pas la sortie longue. | `plan-saison.js:102` | Ne rien afficher tant que la sortie longue n'est pas faite. |
| C33 | Détail | Graphique : « 4 h 21 » sans libellé, triangles et couleurs des phases sans légende. | [31](captures/31-recuperation.png) ; `plan-saison.js:81-93` | « max. 4 h 21 » ; triangles et phases dans la légende. |
| C34 | Gênant | Première visite : « Quel est ton objectif ? » sans dire ce qu'est un plan ni ce qu'on obtient. Plus loin, « Continuer » est grisé sans dire quelle réponse manque, et l'écran dit « Mon volume » après « Ton niveau ». | [37](captures/37-etats-vides.png) ; `plan-parcours.js:64` et `:231` | Une phrase d'accroche (« Tes semaines jusqu'à ta course, séance par séance ») ; « Ton volume » ; dire ce qui manque. |

### Ma nutrition, Mon palmarès, Mes stats

| N° | Page | Gravité | Constat | Preuve | Recommandation |
| --- | --- | --- | --- | --- | --- |
| C35 | Ma nutrition | Détail | Le besoin apparaît deux fois (« 2 889 kcal », puis « Besoin 2 889 kcal »). « Dans la cible » a la même couleur que « Reste ». | Ma nutrition, 390 px | Le retirer sous la jauge ; « Dans la cible » en vert. |
| C36 | Mon palmarès | Gênant | Au téléphone, date et nom seulement : aucun **temps** sans défiler, alors que c'est la raison de la page. | [34](captures/34-ma-saison-vues.png) | Le temps en 2ᵉ colonne, ou sous le nom. |
| C37 | Mon palmarès | Détail | Le panneau de filtres fait 900 px et ne dit pas combien de courses il reste. | Filtres, 390 px | « Voir 12 courses » en bouton collé en bas. |
| C38 | Mes stats | Gênant | 11 cadres, 3 568 px au téléphone, et aucune réponse en tête à « est-ce que je progresse ? ». | Mes stats, 390 px | Une phrase de synthèse en premier, les cadres rangés en trois groupes repliables. |
| C39 | Mes stats | Détail | « Importer » reste en avant (et seul bouton d'un compte vide) alors que connecter Strava est plus simple ; la zone « Tempo » n'est pas au glossaire. | [37](captures/37-etats-vides.png) ; `stats.js:34` et `:191` | « Connecter Strava » en principal ; « Importer » en second ; un nom du glossaire. |

### Mon profil, page d'une course, séance, Guide, connexion

| N° | Page | Gravité | Constat | Preuve | Recommandation |
| --- | --- | --- | --- | --- | --- |
| C40 | Mon profil | Détail | « 7 sur 7 », « 1 sur 1 » n'apprennent rien une fois complets ; lignes de 65 px en haut, 45 px dans les Réglages. | `profil.js:156` | N'afficher le compte que s'il manque quelque chose ; une hauteur. |
| C41 | Page d'une course | Détail | « Trail long · » avec un point orphelin ; frise des phases coupée sans fondu ; « Importer un GPX » à gauche, « Proposer une stratégie » à droite. | Page dépliée, 390 px | Retirer le point, `mrtSuite` sur la frise, les deux boutons à la même place. |
| C42 | Page d'une course | Détail | Parcours, Préparation et Logistique repliés, sans aucun aperçu : il faut ouvrir pour savoir s'il y a quelque chose. | Page repliée, 390 px | Un résumé sur la ligne : « Logistique · 300 € · 4 sur 10 pris ». |
| C43 | Séance de l'IA, faite | Gênant | Elle s'ouvre en saisie (champs, « Enregistrer ») **et** porte un crayon, qui sert à autre chose. C'est écrit ainsi dans la spécification, mais contraire à la règle « une chose existante s'ouvre en lecture ». | [36](captures/36-crayon-fenetres.png) ; `preparation.js:1091` | Déjà notée : lecture, crayon pour modifier. À noter : saisie directe. « Déplacer » a son propre bouton. |
| C44 | Séance | Détail | « Charge : 1337 UA » : unité inconnue du coureur. | [36](captures/36-crayon-fenetres.png) ; `preparation.js:761` | La retirer de la fenêtre, ou la dire en mots : « grosse séance pour toi ». |
| C45 | Guide | Détail | 12 842 px au téléphone, un sommaire de trois liens, pas de retour en haut. | Guide, 390 px | Sections repliées, un lien par sujet. |
| C46 | Connexion | Détail | Pour qui découvre, seule la ligne « La boîte à outils du coureur » dit ce qu'est le site ; « Créer un compte » est un petit lien loin du bouton. | `connexion.html`, 390 px | Une phrase concrète sous le nom et « Créer un compte » en bouton secondaire. À faire avant la bêta. |

## 5. Ce qui est déjà bon, à ne pas toucher

- **Fenêtres** : croix en haut, action principale collée en bas, partout.
- **« + Course »** : même bouton dans Ma saison et Mon palmarès.
- **Premiers pas** (compte neuf) : trois étapes, une phrase, un bouton chacune. C'est le modèle pour les états vides (C09).
- **Ma nutrition** : du chiffre clé au détail ; le défilement et la barre du bas tiennent avec 15 lignes de repas.
- **Séance saisie en lecture** : le meilleur modèle pour C43.
- **Thème clair** : aucun défaut vu sur les huit pages regardées. **Robustesse** : aucune erreur sur les 15 vues, noms longs compris.

## 6. Pas couvert

- Mode course, stratégie proposée par l'IA et questions de Mon profil une à une.
- Parcours de Mon plan après l'écran du volume, et choix d'une course.
- Thèmes Vert et rose, Violet et turquoise, Noir et orange.
- Un vrai téléphone : clavier ouvert, barres du navigateur, vraies séances de l'IA.

## 7. Décisions

Prises point par point. Elles l'emportent sur la colonne « Recommandation ».

| N° | Date | Décision |
| --- | --- | --- |
| C01 | 22 déc. 2026 | Le bouton du menu porte le nom de la page (« ☰ Mon plan ▾ ») ; « Cap sur … » reste à côté, coupé si besoin. |
| C02 | 22 déc. 2026 | Gardé tel quel (revu au plan de page du lot 3) : les noms de course et d'épreuve ne changent nulle part. |
| C03 | 22 déc. 2026 | On ne change rien. |
| C04 | 22 déc. 2026 | **Réglé** par la barre claire de Ma saison (Objectif 1.14). |
| C05 | 22 déc. 2026 | Format chrono `hh:mm:ss` **partout** (la règle du design ne change pas) : Mon plan et les choix de Ma semaine s'y alignent. |
| C06 | 22 déc. 2026 | « 6:28 /km » et « 1 350 m » partout (`mrtFormat`). |
| C07 | 22 déc. 2026 | Bord à bord partout au téléphone ; les cartes d'une liste gardent leur marge. |
| C08 | 22 déc. 2026 | Page d'une course : des filets entre les sections ; seules les cartes (logement, transport) gardent leur cadre. |
| C09 | 22 déc. 2026 | Un seul modèle : une phrase et un bouton, sans barre d'outils inutile. |
| C10 | 22 déc. 2026 | Le crayon juste à gauche de la croix, partout. |
| C11 | 22 déc. 2026 | Zones à toucher agrandies à 44 px sans changer le dessin ; dans le graphique de Mon plan, glisser le doigt choisit la semaine. |
| C12 | 22 déc. 2026 | « + Logement », « + Transport », même tête de fenêtre pour un équipement, « Cap sur » aligné sur le contenu (896 px). |
| C13 | 22 déc. 2026 | La séance d'abord : **réglé** par « À régler » (spécification générale 0.67), qui garde une ligne par course. |
| C14 | 22 déc. 2026 | Une seule annonce le jour J ; « Départ dans » sans les zéros du début. |
| C15 | 22 déc. 2026 | « Saisir ton résultat » : réglé. Le Cap ne change pas : il passe tout de suite à la course suivante, même en option. |
| C16 | 22 déc. 2026 | « 7 jours » : réglé. Le lien « Dernière course › » est retiré (le résultat est dans Mon palmarès). |
| C17 | 22 déc. 2026 | Toutes : les courses à venir d'abord, puis une ligne « 38 courses courues » à déplier, rangées par année. |
| C18 | 22 déc. 2026 | Tableau au téléphone : la date en première colonne, le nom et dessous la distance et le D+ (le lieu glisse avec le reste). |
| C19 | 22 déc. 2026 | Une seule carte, celle de Saison ; le site officiel reste sur la page de la course. |
| C20 | 22 déc. 2026 | « Confirmée · Préparatoire » au téléphone aussi ; un seul séparateur, « · ». |
| C21 | 22 déc. 2026 | Colonne « Inscription », date sur une ligne. |
| C22 | 22 déc. 2026 | « Récupération jusqu'au … » une fois par semaine, dans son titre ; plus sous chaque jour. |
| C23 | 22 déc. 2026 | Récupération après une Préparatoire **moitié moins longue** que la règle actuelle, affichée dans les deux pages, sans sortie longue. Sources trouvées, règle retenue au lot 2 : un jour par 3 km de course, D+ non compté, plus court que la moitié (28 km : 9 jours au lieu de 26). |
| C24 | 22 déc. 2026 | Nom entier (deux lignes si besoin), type retiré quand il répète le nom, nombres insécables. |
| C25 | 22 déc. 2026 | Mois au téléphone : un nom court par type (EF, SL, Seuil, Renf.…), expliqué dans la légende. |
| C26 | 22 déc. 2026 | Année au téléphone : le nom des mois reste collé sous la barre en défilant. |
| C27 | 22 déc. 2026 | « Afficher les phases », « Exporter » et « Légende » dans un « ⋯ », avec leur nom. |
| C28 | 22 déc. 2026 | Trois phrases : avant la plus longue sortie, entre elle et l'affûtage, pendant l'affûtage. |
| C29 | 22 déc. 2026 | Chaque phrase s'adapte à la course et au niveau (« Tu tiens déjà la distance : on l'entretient. ») ; contrôle rejoué sur 18 dates. |
| C30 | 22 déc. 2026 | État « Course courue » : résultat à saisir, récupération avec sa date de fin, puis « Choisir mon prochain objectif ». |
| C31 | 22 déc. 2026 | On ne change rien. |
| C32 | 22 déc. 2026 | « faite » seulement quand la sortie longue est faite, ou la semaine finie. |
| C33 | 22 déc. 2026 | « max. 04:21:00 » ; triangles et couleurs des phases expliqués dans un rond « i ». |
| C34 | 22 déc. 2026 | Accroche au premier écran (« Tes semaines jusqu'à ta course, séance par séance. »), « Ton volume actuel », et ce qui manque à côté de « Continuer ». |
| C35 | 22 déc. 2026 | Le besoin une seule fois, en grand ; « Dans la cible » en vert. |
| C36 | 22 déc. 2026 | Le temps à droite, toujours visible ; le nom sur deux lignes si besoin ; le reste glisse. |
| C37 | 22 déc. 2026 | Bouton « Voir 12 courses » collé en bas du panneau ; le nombre suit les choix et un toucher ferme. |
| C38 | 23 déc. 2026 | La réponse en une phrase, puis quatre cadres au lieu de onze : temps estimés, « Mois par mois » (une ligne repliable par indicateur), « Repères d'entraînement » repliés. **Construit** (Mes stats 0.21). |
| C39 | 22 déc. 2026 | « Connecter Strava » en principal, « Importer un fichier » en second, plus d'« Importer » en tête une fois Strava connecté ; zone « Tempo » renommée « Endurance active ». **Construit** avec C38. |
| C40 | 22 déc. 2026 | Le compte (« 7 sur 7 ») reste toujours affiché. La hauteur des lignes, inégale, se verra dans le plan du lot. |
| C41 | 22 déc. 2026 | Les trois : point orphelin retiré, `mrtSuite` au bout de la frise, boutons tous à gauche. |
| C42 | 22 déc. 2026 | Un résumé sous chaque titre replié : tracé et ravitaillements, semaine et phase, budget et matériel. |
| C43 | 22 déc. 2026 | Séance déjà notée : lecture, puis crayon. Pas encore notée : saisie directe. |
| C44 | 22 déc. 2026 | La charge n'est plus affichée dans la fenêtre d'une séance ; le calcul continue. |
| C45 | 22 déc. 2026 | Sections repliées ; un lien venu d'une page ouvre la bonne section. |
| C46 | 22 déc. 2026 | Une phrase sur ce que fait le site et « Créer un compte » en bouton secondaire ; texte à valider dans le plan de page. |

## 8. Découpage en lots (validé le 22 décembre 2026)

D'abord ce qui induit en erreur, ensuite ce qui oriente, puis page par page. Chaque lot passe par un plan de page en texte, validé avant la construction.

| Lot | Thème | Constats | Pourquoi à cette place |
| --- | --- | --- | --- |
| 1 (en ligne, 22 déc.) | Mon plan dit vrai | C05, C06, C28, C29, C30, C32, C33 | Deux bloquants ; les phrases sont réécrites une seule fois, avec les bons formats |
| 2 (en ligne, 22 déc.) | Récupération : une seule consigne | C22, C23 | Bloquant ; change une règle du plan, sources à chercher d'abord |
| 3 (en ligne, 22 déc.) | Haut de page et accueil | C01, C14, C16 | Dernier bloquant ; se voit sur toutes les pages |
| 4 (en ligne, 22 déc.) | Mon calendrier | C24, C25, C26, C27 | Page la plus ouverte après l'accueil |
| 5 (en ligne, 22 déc.) | Ma saison et Mon palmarès | C17, C18, C19, C20, C21, C36, C37 | Mêmes tableaux, mêmes cartes |
| 6 (en ligne, 23 déc.) | Fenêtres et séance | C10, C43, C44 | Un seul modèle de fenêtre |
| 7 (en ligne, 23 déc.) | Page d'une course | C08, C12, C41, C42 | Après la fin des travaux en cours sur cette page |
| 8 (en ligne, 23 déc.) | Premiers pas | C09, C34, C45, C46 | Avant la bêta |
| 9 (en ligne, 23 déc.) | Finitions | C07, C11, C35 | Règles à étendre au contrôle « harmonisation » (et la hauteur des lignes de Mon profil, C40). Vus au lot 5 : tablette tenue en hauteur (601 à 900 px), le tableau du Palmarès ne montre que la date et le nom ; Mon plan dit « Course courue » dès le 2 du mois pour un Objectif dont on ne connaît que le mois |
| 10 (en ligne, 23 déc.) | Mes stats | C38, C39 | Page travaillée dans une autre discussion |

**Rien à construire** : C02, C03, C15, C31, C40 (gardés tels quels), C04 et C13 (déjà réglés).
