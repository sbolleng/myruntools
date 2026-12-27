# Connexion Strava · spécification fonctionnelle

Version 0.21 · 27 décembre 2026 · [Retour au sommaire](README.md) · Mon plan et le Calendrier ouverts montrent aussitôt les séances reçues, et demandent si la course du jour est la séance prévue (§ 4).

## 1. Rôle

Le coureur relie une fois son compte Strava ; ses activités arrivent ensuite d'elles-mêmes dans le site, sans export à demander : **tous ses sports**, pas seulement la course à pied (§ 4 bis). Une activité reçue suit **les mêmes règles que l'import de l'export** ([Mes stats](module-stats-specification.md), § 6) : chaque activité devient une séance hors plan que le coureur **associe** d'un toucher à une séance prévue du même groupe (Mes stats, § 6.1), mêmes doublons (une activité a le même identifiant dans l'export et dans la connexion : l'une ne reprend jamais l'autre).

L'import de l'export reste facultatif : pour remonter à plus de 12 mois, et pour qui ne se connecte pas (ou ne le peut pas : l'application est limitée à 10 coureurs connectés, § 6).

## 2. Plan de page

Section **Strava**, la première de Mon profil (le plus visible : c'est le réglage qui nourrit le Calendrier, Mes stats et Mon plan) ; ancre `profil.html#connexions`.

```
(1) Strava
    connecté :
    │ (3) Connecté                                       │
    │     Synchronisé le 20 oct. à 8 h 42                │
    │ (4) [Synchroniser]                    (5) [Plus ▾] │
    │ (6) 2 séances hors plan ajoutées : associe-les…    │
    │ (7) POWERED BY STRAVA                              │

    non connecté :
    │ (3) Non connecté                                   │
    │     Connecte Strava : tes séances arrivent         │
    │     d'elles-mêmes dans le Calendrier et Mes stats. │
    │ (2) [Connect with Strava]             (5) [Plus ▾] │
```

| N° | Élément | Contenu |
|---|---|---|
| 1 | Section | Section commune de Mon profil, en tête de page, non repliable |
| 2 | Connecter | **Bouton officiel de Strava** « Connect with Strava » (§ 7) ; ouvre la page d'autorisation de Strava ; aussi quand la connexion a expiré |
| 3 | État | Deux lignes : « Connecté », puis « Synchronisé le 20 oct. à 8 h 42 » (formats communs : « 9 h », « 18 h 42 ») ou « Jamais synchronisé » ; « Non connecté », puis l'invitation ; « Connexion expirée », puis « Reconnecte Strava pour recevoir tes séances. » en Alerte |
| 4 | Synchroniser | Bouton secondaire, à gauche ; pendant l'appel (et au retour de la connexion), les trois traits de l'attente à sa droite ([design](design.md), § 1), bouton grisé |
| 5 | Plus | Bouton Menu (design, § 11), à droite : les actions rares, « Importer un export » (la feuille d'import de [Mes stats](module-stats-specification.md), § 6 ; dessous, en Texte discret, son usage : « Seulement pour remonter à plus de 12 mois », ou « Pour récupérer tes séances sans connecter Strava » si Strava n'est pas connecté ; puis « Dernier import le 28 nov. 2026 » ou « Jamais importé », relu après chaque import) et, si une connexion existe, « Déconnecter » (confirmation « Déconnecter Strava ? Les séances reçues de Strava perdent leur réalisé ; ce que tu as saisi reste. ») ; un choix, un toucher ailleurs ou Échap le referme |
| 6 | Bilan | Après une synchronisation ou un import : le même bilan que l'import (nouvelles, ignorées) ; « Rien de nouveau. » sinon |
| 7 | Mention | « Powered by Strava » (image officielle, 20 px de haut), une fois connecté, dans la section |

**Rappels ailleurs**, tant que Strava n'est pas connecté (ou que la connexion a expiré), vers cette section ; le bouton officiel reste ici seulement :
- Mes stats : en haut de page, « Reçois tes séances d'elles-mêmes : Connecter Strava › ou Importer un fichier » (« Reconnecter » si la connexion a expiré) ; page vide : « Connecter Strava » en bouton principal. Une fois connecté, plus rien en haut ; en bas de page, une ligne discrète : « Synchronisé avec Strava le 9 déc. à 18 h 42 ».
- En un coup d'œil, Premiers pas d'un compte neuf : troisième étape, facultative, « Strava » (« Facultatif : tes séances arrivent d'elles-mêmes. », lien « Connecter Strava › ») ; cochée « Fait » une fois connecté ; elle ne retient pas le bloc ([spécification générale](specification-generale.md), § 5 bis).

## 3. Connexion

1. « Connecter » mène à la page d'autorisation de Strava, avec la permission **lecture de toutes ses activités** (privées comprises) et un jeton de contrôle à usage unique (protection contre une connexion forcée).
2. Le coureur accepte ; Strava le ramène sur Mon profil avec un code.
3. La page passe le code à la fonction `strava-connexion`, qui l'échange contre les jetons de Strava et les range. Les jetons **ne sont jamais lisibles depuis le navigateur**.
4. Une première synchronisation part aussitôt (§ 4).

Refus ou annulation sur Strava : « Connexion à Strava annulée. » ; permission de lecture des activités décochée : « Sans l'accès à tes activités, rien ne peut être synchronisé. », rien n'est rangé.

## 4. Synchronisation

**Quand** : à l'ouverture d'une page du site, au plus une fois par heure, sans rien afficher (une panne reste silencieuse), en reprenant l'état de la connexion si la page l'a déjà lu (Mon profil, Mes stats, En un coup d'œil) ; et par « Synchroniser », qui affiche le bilan (6). Mes stats, Mon plan et le Calendrier, ouverts à ce moment-là, relisent leurs données et montrent les séances reçues sans recharger la page ; une course reçue le jour d'une séance prévue ouvre alors la question « Est-ce cette séance Strava ? » ([Mes stats](module-stats-specification.md), § 6.1).

**Fenêtre** : les activités commencées depuis la dernière synchronisation, moins deux jours (une activité envoyée en retard par la montre) ; la première fois, depuis la dernière séance de l'export importé (pas la date de l'import : l'archive s'arrête avant), sinon les **12 derniers mois** (ce que Mes stats affiche d'abord). Au plus 200 activités par synchronisation, 1 000 la première fois.

**Séances manquantes** : chaque synchronisation reprend aussi les activités des **30 derniers jours** absentes du site, d'où que vienne le manque (couru entre l'archive et la connexion, envoyé très tard, sport ajouté depuis au § 4 bis). Une activité déjà reçue ne revient jamais, même si le coureur a supprimé sa séance. Avant la fenêtre, seules les séances ajoutées comptent au bilan, ni les déjà importées, ni les ignorées. Un manque plus ancien se comble en important une archive récente (Mes stats, § 6) : elle n'ajoute que ce qui manque.

**Rattrapage des autres sports** (une seule fois par coureur déjà connecté, à la première synchronisation après la mise en ligne de la version 0.9) : la fenêtre repart de celle de sa première synchronisation (depuis la dernière séance de l'export, sinon 30 jours avant la connexion), pour reprendre les sports jusqu'ici ignorés ; les courses déjà reçues sont des doublons, ignorées. En une fois, 1 000 activités au plus (au-delà, le reste vient de l'export) ; enregistré, il est noté (date du rattrapage, que le navigateur écrit lui-même : seule colonne de `connexions_strava` qu'il peut modifier) et ne revient plus. Une toute première synchronisation vaut rattrapage. L'historique plus ancien vient de l'export : le réimporter ajoute les autres sports (Mes stats, § 6).

**Meilleurs temps manquants** : à chaque synchronisation, la fonction complète aussi ceux des courses et des trails **déjà dans le site** qui n'en ont pas (venus de l'export, ou reçus au-delà des 60 détails), sur les **7 derniers mois** : ce que regardent les temps estimés et leur évolution (Mes stats, § 3.2). Les plus récents d'abord, après les nouvelles activités ; elle les range elle-même. Une activité pour laquelle Strava n'en a pas, ou supprimée chez Strava, est notée et n'est plus relue. Quota de Strava atteint : ce qui est lu est gardé, la suite vient à la synchronisation suivante. Le bilan le dit : « Rien de nouveau. Meilleurs temps ajoutés à 23 séances. », avec « , la suite à la prochaine synchronisation » s'il en reste. Le réalisé de la séance n'est pas touché.

**Partage du travail** : la fonction `strava-synchro` renouvelle le jeton s'il a expiré, lit les activités chez Strava et rend une liste déjà mise au format d'une activité, avec les identifiants des activités des 30 derniers jours ; **le navigateur applique ensuite les règles de l'import** (même code que l'export : pratiques, doublons, cadence doublée, séance hors plan), enregistre et efface ce qui a été supprimé sur Strava. Une synchronisation à la fois : celle de l'ouverture et « Synchroniser » se rejoignent.

**Correspondances** : le sport Strava de l'activité (`sport_type`) donne son type de séance (§ 4 bis). La course à pied garde sa pratique, pour Mes stats : course (`Run`, tapis si l'activité est marquée « sur tapis »), trail (`TrailRun`), tapis (`VirtualRun`) ; marche (`Walk`), randonnée (`Hike`) ; tous les autres sports ont la pratique « autre ». Un sport absent du tableau du § 4 bis (code inconnu) est ignoré.

Valeurs reprises : identifiant, sport Strava (son code, tel quel), date et heure de départ (heure locale), nom, temps de déplacement, FC moyenne et maximale ; distance et D+ selon les mesures du type (§ 4 bis) ; pour la course à pied, la marche et la randonnée, la cadence moyenne (sous 120 : une seule jambe, doublée). **Meilleurs temps** (1 km, 5 km, 10 km, 15 km, 20 km, semi, 30 km, marathon) : lus dans le détail de chaque nouvelle course ou trail (un appel de plus par activité, les plus récentes d'abord, 60 au plus par synchronisation, manquants compris) : à la première connexion, les autres suivent aux synchronisations d'après. La description de l'activité (la liste d'exercices d'une application de musculation, par exemple) n'est pas lue.

**Activité supprimée sur Strava** : chaque synchronisation relit les 30 derniers jours ; une activité de provenance `connexion` qui n'y figure plus est effacée (§ 5 bis). **Activité modifiée** sur Strava : rien ne change dans le site (le coureur corrige la séance à la main).

**Erreurs** : Strava indisponible ou quota atteint : « Synchronisation impossible pour l'instant. », rien n'est enregistré ; accès retiré depuis Strava : état « Connexion expirée » (3).

## 4 bis. Les sports

Les types de séance du site **reprennent les sports de Strava**, leur nom et leur groupe, tels que l'application Strava les présente (« Ajouter une activité », liste relevée le 20 déc. 2026). Seule exception : « Entraînement aux poids » s'appelle **Renforcement**, et la « Séance de kinésithérapie » y est rangée (21 déc. 2026) : c'est le type que Mon plan, Nutrition et la légende utilisent déjà. La liste sert partout : choix de séance du Calendrier ([Calendrier](module-calendrier-specification.md), § 4.4), import de l'export, synchronisation, association.

**Mesures** : **D** = durée, distance et D+ ; **d** = durée et distance ; **t** = durée seule. La FC moyenne et maximale s'ajoute partout où la montre l'a mesurée.

| Groupe | Type de séance | Sport Strava (`sport_type`) | Mesures |
|---|---|---|---|
| Course à pied | Course à pied (séances Endurance, Seuil…) | `Run`, `TrailRun`, `VirtualRun` | comme aujourd'hui |
| Sports à pied | Marche | `Walk` | D |
| | Randonnée | `Hike` | D |
| | Course en fauteuil | `Wheelchair` | D |
| Sports sur roues | Vélo | `Ride`, `VirtualRide` | D |
| | Sortie VTT | `MountainBikeRide` | D |
| | Sortie gravel | `GravelRide` | D |
| | Vélo électrique | `EBikeRide` | D |
| | Sortie en VTT électrique | `EMountainBikeRide` | D |
| | Handbike | `Handcycle` | D |
| | Vélomobile | `Velomobile` | D |
| Renforcement | Renforcement (Entraînement aux poids, Séance de kinésithérapie) | `WeightTraining`, `PhysicalTherapy` | t |
| | Entraînement | `Workout` | t |
| | Hybrid Racing | à relever ¹ | t |
| | HIIT | `HighIntensityIntervalTraining` | t |
| | Crossfit | `Crossfit` | t |
| Sports de raquette | Tennis, Padel, Pickleball, Racquetball, Squash, Badminton, Tennis de table | `Tennis`, `Padel`, `Pickleball`, `Racquetball`, `Squash`, `Badminton`, `TableTennis` | t |
| Sports nautiques | Natation | `Swim` | t (comme aujourd'hui) |
| | Stand up paddle, Kayak, Aviron, Canoë | `StandUpPaddling`, `Kayaking`, `Rowing` et `VirtualRow`, `Canoeing` | d |
| | Surf, Windsurf, Kitesurf, Voile | `Surfing`, `Windsurf`, `Kitesurf`, `Sail` | t |
| Sports d'hiver | Ski nordique, Ski nordique libre, Ski nordique classique, Ski de randonnée, Raquettes | `NordicSki`, `SkateNordicSki`, `ClassicNordicSki`, `BackcountrySki`, `Snowshoe` | D |
| | Patin à glace, Ski alpin, Snowboard | `IceSkate`, `AlpineSki`, `Snowboard` | t |
| Sports d'équipe | Football, Basket-ball, Volley-ball, Cricket | `Soccer`, `Basketball`, `Volleyball`, `Cricket` | t |
| Autres sports | Roller, Ski à roulettes | `InlineSkate`, `RollerSki` | d |
| | Escalade, Vélo elliptique, Simulateur d'escalier, Yoga, Danse, Skateboard, Golf | `RockClimbing`, `Elliptical`, `StairStepper`, `Yoga`, `Dance`, `Skateboard`, `Golf` | t |

Les codes ont été vérifiés auprès de Strava le 24 déc. 2026, sauf ¹ : Hybrid Racing n'a pas encore de code connu ; une activité de ce sport est ignorée tant qu'il n'est pas relevé sur une activité réelle.

Les types qui existaient déjà (Course à pied, Renforcement, Vélo, Danse, Natation, Marche, Crossfit) gardent leurs mesures et leurs règles ; l'intensité ne se demande, une fois faite, que pour la Natation et le Vélo, comme aujourd'hui. Chaque nouveau type a un MET tiré du Compendium 2024 ([Nutrition](module-nutrition-specification.md), § 3.2) ; Vélomobile et Kitesurf, sans entrée, ne comptent pas dans la dépense.

**Libellé** d'une séance hors plan reçue (hors course à pied, qui garde le nom de l'activité) : le nom de l'activité, sauf s'il est **générique** ; il devient alors « Type · distance » pour un type à distance (« Vélo · 12,7 km », « Randonnée · 6,9 km »), « Type · durée » sinon (« Natation · 30 min », « HIIT · 1 h 05 ») ; pour le Renforcement, le nom du sport Strava : « Entraînement aux poids · 30 min », « Séance de kinésithérapie · 30 min ». Un nom est générique s'il ne contient, emojis ôtés, que le nom du sport (celui de Strava ou du site, ou « Sortie », « Course », « Entraînement ») et un moment ou un lieu : « le matin », « du matin », « le midi », « l'après-midi », « d'après-midi », « dans l'après-midi », « le soir », « du soir », « de nuit », « la nuit », « en extérieur », « en intérieur ». « Vélo en extérieur », « Natation le soir » et « Entraînement d'après-midi 💪 » sont génériques ; « Abdo » ou « Sortie avec le club » ne le sont pas. Le libellé se modifie ensuite dans la fenêtre de la séance, comme tout libellé.

**Groupe et association** : une séance hors plan reçue ne s'associe qu'à une séance prévue **du même groupe** (Vélo prévu ↔ Sortie gravel reçue ; Renforcement ↔ HIIT) ; jamais la course à pied avec un autre groupe. Mêmes gestes et mêmes règles que pour la course (en cochant, 3 jours au plus ; « Associer » après coup ; « Dissocier » : Mes stats, § 6.1). Associée, la séance prévue garde son type et son libellé, et reçoit le réalisé selon ses propres mesures.

**Ce qui compte où** :
- **Calendrier, Mon plan, En un coup d'œil** : chaque séance reçue s'affiche et compte comme une séance du site de son type ; elle ne change pas les kilomètres de course de Mon plan, qui ne comptent que la course à pied.
- **Mes stats** : les autres sports (pratique « autre ») restent **hors des chiffres** (volume, allures, meilleurs tronçons, analyse) ; la marche et la randonnée y comptent comme aujourd'hui.
- **Nutrition** : la dépense est celle du site (MET du type, intensité pour Vélo et Natation), jamais les calories de Strava.
- **IA** : les autres sports reçus de Strava **ne partent pas à l'IA** (§ 7).

## 5. Déconnexion

« Déconnecter » retire l'accès chez Strava, efface les jetons, puis **efface tout ce qui vient de la connexion** (§ 5 bis). Confirmation : « Déconnecter Strava ? Les séances reçues de Strava perdent leur réalisé ; ce que tu as saisi reste. » Supprimer son compte du site efface aussi la connexion.

Strava en panne ou injoignable n'empêche jamais de se déconnecter : les jetons sont effacés quand même. L'application peut alors rester dans la liste des applications autorisées du compte Strava, où le coureur la retire lui-même.

## 5 bis. Effacement de ce qui vient de Strava

Tout ce qui arrive par la connexion est **marqué** (provenance `connexion`), pour pouvoir l'effacer sans toucher au reste. Un réalisé corrigé à la main devient « saisi » : il n'est plus effacé. Effacer, c'est :

- supprimer les activités de provenance `connexion` ;
- supprimer les séances hors plan créées par la connexion (non associées), sauf si le coureur y a saisi un retour (effort, sensations, douleur, commentaire) : la séance reste alors, faite, sans réalisé ;
- vider le réalisé des séances du plan **rempli par une séance associée venue de la connexion** (la séance reste faite) ; un réalisé saisi par le coureur n'est jamais touché ;
- à la déconnexion et à l'accès retiré, oublier les meilleurs temps complétés par la connexion sur des activités de l'export (§ 4) ; ceux lus dans la trace de l'export restent.

**Quand** : à la déconnexion ; quand l'accès est retiré depuis Strava (constaté à la synchronisation suivante) ; pour une activité supprimée sur Strava (§ 4) ; et pour tous les coureurs si Strava coupe l'accès de l'application, **dans les 30 jours** (commande prévue pour l'administrateur). Le coureur reçoit la confirmation : « Les données reçues de Strava sont effacées. »

## 6. Données

Évolution `062-connexion-strava.sql` ([modèle de données](modele-donnees.md)) :

- Table **`connexions_strava`** (une ligne par utilisateur) : identifiant de l'athlète Strava, jeton d'accès, jeton de renouvellement, expiration, permissions accordées, date de la dernière synchronisation. Règles par ligne ; le navigateur ne lit que l'état (connecté, permissions, dernière synchronisation), jamais les jetons (droits par colonne) ; seules les fonctions écrivent.
- `activites` : nouvelle colonne **`provenance`** (`export` par défaut, ou `connexion`). Dans `meilleurs`, la marque `strava` (1) signale des meilleurs temps complétés par la connexion (§ 4) ; seule, que Strava n'en a pas.
- `seances` : nouvelle colonne **`realise_provenance`** (`saisie` par défaut, `export` ou `connexion`), pour savoir quel réalisé effacer (§ 5 bis) ; une séance hors plan créée par la connexion a l'origine `import` et cette provenance.
- Fonction SQL `effacer_donnees_strava(u, ids)`, réservée à la clé de service : le même effacement (§ 5 bis), pour l'administrateur (commandes pour tous les coureurs en fin d'évolution, dont celle des meilleurs temps complétés). Le site, lui, efface depuis le navigateur.
- Remise à zéro d'un compte pilote (Préparation, § 7.1) : efface aussi sa ligne de `connexions_strava`.

Évolutions `066-tous-les-sports.sql` (les nouveaux types, à coller seule) et `067-tous-les-sports-suite.sql` (le reste, à coller après) :

- `seances.type` : une valeur par nouveau type du § 4 bis (les sept valeurs existantes ne changent pas) ; le nom affiché, le groupe et les mesures viennent d'une seule table, `composants/sports.js` (`mrtSports`), lue par le Calendrier, l'import, la synchronisation, l'association, Nutrition et ce qui part à l'IA.
- `activites` : nouvelle colonne **`sport`** (code Strava, tel quel, 40 caractères au plus ; vide pour les activités déjà importées) ; `pratique` accepte la valeur **`autre`** (tous les sports hors course, trail, tapis, marche et randonnée).
- `connexions_strava` : date du **rattrapage** des autres sports (§ 4), vide tant qu'il n'est pas fait ; lue et écrite par le navigateur (droits sur cette colonne seule).
- **Marches et randonnées déjà importées** : leurs séances hors plan, rangées en Course à pied, passent en Marche ou en Randonnée (pratique de l'activité) ; une séance du plan déjà associée garde son type.

Évolution `068-kine-en-renforcement.sql` (après la 067) : les séances reçues sous le type Séance de kinésithérapie passent en Renforcement ; la valeur `kine` reste dans `seance_type`, inutilisée.

**Fonctions Supabase** : `strava-connexion` (échange du code, déconnexion) et `strava-synchro` ; secrets `STRAVA_CLIENT_ID` et `STRAVA_CLIENT_SECRET`, jamais dans le dépôt. L'identifiant de l'application (public) figure dans `composants/strava.js`.

**Images officielles** (kit de Strava, non modifiées) dans `composants/images/strava/` : `connecter.svg` (« Connect with Strava », orange), `powered-by-blanc.svg` (thèmes sombres) et `powered-by-noir.svg` (thème blanc). Sans elles, le nom s'affiche à leur place.

**À faire chez Strava** : créer l'application (site développeurs de Strava), domaine de retour = domaine du site ; capacité de départ : 1 athlète, portée à 10 sans examen depuis les réglages de l'API (niveau standard, abonnement Strava exigé du développeur ou de certains utilisateurs) ; au-delà de 10, demande à Strava, examinée à sa discrétion, sans délai garanti (Politique de l'API, § 3.3 et 3.6).

## 7. Règles de l'accord d'utilisation de Strava

Accord de l'API Strava (9 octobre 2025) et Politique de l'API (1er juin 2026), à relire avant la mise en ligne. **Risque accepté** (12 déc. 2026) : la Politique limite la conservation à 7 jours et interdit l'analyse ; comme d'autres applications d'entraînement branchées sur Strava, on garde les séances reçues ; si Strava s'y oppose ou coupe l'accès, on efface ce qui vient de la connexion (§ 5 bis), le reste du site n'est pas touché.


- **Montré à son seul propriétaire** : une donnée reçue de Strava ne s'affiche qu'au coureur lui-même. Sur le site partagé en lecture seule, une séance dont le réalisé vient de la connexion s'affiche **sans son réalisé** ; les activités ne sont jamais partagées (Mes stats ne l'est déjà pas).
- **IA** : l'accord interdit l'entraînement de modèles avec les données Strava, et demande d'obtenir l'accord écrit de Strava avant tout usage dans un outil d'IA. **Risque accepté** (18 déc. 2026) : sans attendre cet accord, ce qui vient de la connexion est **envoyé à l'IA comme le reste** (séances de Mon plan et leur analyse, séances hors plan, stratégie de course, analyse de Mes stats). Rien ne sert à entraîner un modèle. **Autres sports** (20 déc. 2026) : une séance d'un sport hors course à pied, marche et randonnée **ne part pas à l'IA** quand elle vient de Strava (connexion ou export) : séance hors plan retirée, séance prévue associée envoyée sans son réalisé, et pas d'analyse de la séance ; même règle dans `mrtPourIA`, et les activités de pratique « autre » sont retirées. Une telle séance saisie à la main part comme aujourd'hui. Si Strava s'y oppose : une seule règle à remettre, dans un composant partagé (`mrtPourIA`), pour retirer de nouveau ces données de ce qui part à l'IA. Le point figure dans les points de vigilance de la [todo](todo.md#points-de-vigilance).
- **Marque** : le bouton officiel « Connect with Strava » (image fournie par Strava, non modifiée, 48 px de haut, version claire ou sombre selon le thème) et la mention « Powered by Strava » (20 px de haut : la charte demande seulement qu'elle soit séparée du nom du site et pas plus en vue que lui) dans la section Strava de Mon profil et en pied de Mes stats quand Strava est connecté. Seule exception au panneau des boutons (design, § 11), classe `mrt-strava` ; le contrôle « boutons » du banc l'accepte, et seulement elle.
- **Quotas** : nombre d'appels limité par quart d'heure et par jour, largement suffisant pour quelques comptes ; à surveiller à l'ouverture à tous.

## 8. Contrôles

Jeu d'essai : banc d'essai au mardi 20 octobre 2026, réponses de Strava simulées (aucun appel réel), même utilisateur et même plan que le jeu d'essai de Mes stats (§ 8) : une séance du plan « Endurance », 10 km, le 15 octobre, pas faite.

Réponse fictive de `strava-synchro` : six activités, une course de 10,2 km le 15 octobre (cadence 85), une randonnée « Randonnée le matin » de 12 km le 17 octobre, un vélo « Vélo en extérieur » le 18 octobre (1:30:00, 31,5 km, 120 m D+, FC 130), un entraînement aux poids « Entraînement du soir 🏋️ » le 19 octobre (30 min), un entraînement « Abdo » le 16 octobre (20 min), une activité d'un code inconnu le 17 octobre. Séances saisies à la main, à faire : Vélo « Vélo 1 h » le 19 octobre, Renforcement « Gainage » le 20 octobre.

| Essai | Résultat attendu |
|---|---|
| Section Strava, non connecté | Première section de Mon profil, titre « Strava » ; « Non connecté » et le bouton officiel ; au menu « Plus », « Importer un export » seul ; pas de « Powered by Strava » |
| Menu « Plus », sous « Importer un export » | Connecté : « Seulement pour remonter à plus de 12 mois » ; non connecté : « Pour récupérer tes séances sans connecter Strava » |
| Menu « Plus » | Fermé ; ouvert d'un toucher, chevron tourné ; Échap et un toucher ailleurs le referment ; sous « Importer un export » : « Jamais importé », puis « Dernier import le 20 oct. 2026 » après un import |
| Mes stats et Premiers pas, non connecté | « Connecter Strava › » mène à `profil.html#connexions` |
| « Connecter » | Ouvre l'adresse d'autorisation de Strava avec la permission de lecture de toutes les activités et un jeton de contrôle |
| Retour avec un code | `strava-connexion` appelée une fois ; état « Connecté · Synchronisé le 20 oct. à 10 h » ; une synchronisation suit ; « Powered by Strava » (20 px) ; au menu « Plus » : « Importer un export », « Déconnecter » |
| Retour avec un jeton de contrôle différent | Rien n'est appelé ; « Connexion à Strava annulée. » |
| Retour sans la permission de lecture | « Sans l'accès à tes activités, rien ne peut être synchronisé. » |
| « Synchroniser » | Bilan « 6 activités : 5 nouvelles, 1 ignorée » ; cinq séances hors plan, provenance `connexion` : 15 octobre Course à pied (cadence enregistrée 170), 16 Entraînement « Abdo », 17 Randonnée « Randonnée · 12 km », 18 Vélo « Vélo · 31,5 km », 19 Renforcement « Entraînement aux poids · 30 min » ; activités du 18 et du 19 : pratique « autre », sport `Ride` et `WeightTraining` ; cocher la séance du plan du 15 octobre ne propose que la course du 15, déjà choisie |
| Effort noté, « Enregistrer » | La séance du 15 octobre est faite, 10,2 km, réalisé de provenance `connexion` ; la séance hors plan du 15 octobre a disparu ; l'analyse part avec le réalisé reçu (10,2 km) |
| « Synchroniser » une deuxième fois, même réponse | « Rien de nouveau. » ; aucune ligne ajoutée |
| Activité déjà importée par l'export (même identifiant) | Ignorée comme doublon |
| Ouverture d'une page, synchronisée il y a moins d'une heure | Aucun appel |
| Ouverture de Mon profil, première de l'heure | L'état de la connexion lu une seule fois |
| Ouverture d'une page, synchronisée il y a trois heures | Une synchronisation, sans rien afficher |
| « Synchroniser », aucune activité nouvelle, meilleurs temps complétés sur 60 séances et il en reste | « Rien de nouveau. Meilleurs temps ajoutés à 60 séances, la suite à la prochaine synchronisation. » ; pour une seule, sans reste : « … à 1 séance. » |
| Puis « Déconnecter » | Meilleurs temps complétés oubliés sur les activités de l'export ; ceux lus dans sa trace gardés |
| Fonction, sept activités (course à 60 jours ; trail à 40 jours, rien chez Strava ; tapis ; course qui a déjà ses temps ; course à 300 jours ; course d'un autre coureur ; course à 90 jours supprimée chez Strava) | Trois lues, de la plus récente à la plus ancienne (40, 60, 90 jours) ; une complétée ; les autres intactes ; la fois suivante, plus rien à lire |
| Fonction, 65 séances à compléter et une activité nouvelle | 60 détails : la nouvelle activité, puis 59 séances ; la fois suivante, les 6 dernières |
| Fonction, quota de Strava atteint au neuvième détail | La synchronisation réussit ; 8 séances complétées, les autres attendent |
| Calendrier ouvert pendant une synchronisation discrète qui reçoit la course du jour, une seule séance prévue | La course s'affiche sans recharger la page, « Est-ce cette séance Strava ? » s'ouvre, rien n'est associé |
| Mes stats ouverte pendant une synchronisation discrète qui complète un 10 km en 50:00 | Les temps estimés apparaissent sans recharger la page |
| « Synchroniser », dernière synchronisation la veille ; chez Strava : une course du 15 octobre jamais reçue, une course du 10 octobre reçue dont la séance a été supprimée, un sport inconnu le 5 octobre, une randonnée du 17 octobre déjà reçue | La demande remonte à 30 jours ; « 2 activités : 1 nouvelle, 1 déjà importée » : la course du 15 octobre arrive, celle du 10 ne revient pas ; une deuxième fois : « Rien de nouveau. » |
| Première synchronisation, archive importée le 5 septembre, dernière séance le 1er septembre | La demande part du 1er septembre, 1 000 activités au plus ; sans heure de départ dans l'export, du 5 septembre ; sans export, du 20 octobre 2025 (12 mois) |
| Fonction, première connexion, 70 courses sur un an | Les 70 rendues, le détail des 60 plus récentes, de la dernière à la plus ancienne |
| « Déconnecter » après un an de séances (250) | Tout est effacé, par lots de 100 |
| Réponse « accès retiré » | « Connexion expirée : reconnecte Strava. » |
| Réponse en panne | « Synchronisation impossible pour l'instant. » ; rien n'est enregistré |
| « Déconnecter » puis confirmer | État « Non connecté » ; la séance du 15 octobre reste faite, sans réalisé ; les séances hors plan reçues (sans retour saisi), randonnée et autres sports compris, sont supprimées ; « Les données reçues de Strava sont effacées. » |
| Fonction `strava-connexion`, déconnexion | Accès retiré chez Strava, jetons effacés, ceux des autres coureurs gardés ; jeton expiré : renouvelé d'abord ; Strava en panne ou injoignable : jetons effacés quand même |
| Séance du 15 octobre avec un réalisé saisi avant la synchronisation, puis « Déconnecter » | Son réalisé saisi reste intact |
| Synchronisation où l'activité du 17 octobre n'est plus chez Strava | La randonnée du 17 octobre est supprimée |
| Site partagé en lecture seule | La séance du 15 octobre s'affiche sans réalisé |
| Lecture de `connexions_strava` depuis le navigateur | Les colonnes des jetons sont refusées (vérifié à la main dans Supabase : hors du banc) |
| Envoi à `proposer-seances` après la synchronisation | La séance du 15 octobre part faite, sa charge comptée sur les 61 min reçues de Strava (244) ; la randonnée du 17 octobre est envoyée ; ni le vélo du 18, ni l'entraînement du 16, ni le renforcement du 19 |
| Envoi à `analyser-stats` (avec une séance saisie de 8 km le 18 octobre) | Octobre : 30,2 km (8 saisis, 10,2 et 12 reçus de Strava) ; le vélo du 18 n'est ni compté ni envoyé |
| Cocher le Vélo « Vélo 1 h » du 19 octobre | « Ta séance sur Strava » propose le seul vélo du 18, déjà choisi (ni la course, ni la randonnée) ; effort noté, « Enregistrer » : séance Vélo « Vélo 1 h » faite, 1:30:00, 31,5 km, 120 m D+, FC 130, réalisé de provenance `connexion` ; la séance hors plan du 18 a disparu |
| Cocher le Renforcement « Gainage » du 20 octobre | Propose la séance du 19 (même groupe, 1 jour), pas l'« Abdo » du 16 (4 jours : feuille « Associer une séance » seulement) |
| Libellés | « Vélo en extérieur », « Natation le soir », « Entraînement d'après-midi 💪 » : génériques ; « Abdo », « Sortie avec le club » : gardés |
| Mes stats après la synchronisation | Volume, allures et meilleurs tronçons inchangés par le vélo, l'entraînement et le renforcement |
| Nutrition, 18 octobre | Le vélo compte avec la règle du Vélo (21 km/h : 7 MET × poids × 1,5 h) ; l'« Abdo » du 16 (type Entraînement) compte à 5 MET ; un Vélomobile ne compte pas |
| Rattrapage (connexion du 12 octobre, rattrapage vide, aucun export) | La synchronisation relit depuis le 12 septembre ; la course du 15 octobre, déjà reçue, est ignorée comme doublon ; la date du rattrapage est notée ; la synchronisation suivante reprend la fenêtre ordinaire |
| Évolution de la base, une marche importée avant (séance hors plan Course à pied) | Elle devient une séance Marche ; une séance du plan Course à pied associée à une randonnée garde son type |
| Bouton « Connecter » | Image officielle de Strava, classe `mrt-strava` ; « Powered by Strava » affiché une fois connecté ; contrôle « boutons » au vert |

## 9. Décisions

1. **IA et données Strava** (10 déc. 2026, revu le 18 déc. 2026) : ce qui vient de Strava part à l'IA comme le reste, sans attendre l'accord écrit de Strava ; risque accepté (§ 7).
2. **Bouton de Strava** (10 déc. 2026) : le bouton officiel « Connect with Strava », seule exception au panneau des boutons.
3. **Conservation** (12 déc. 2026) : séances reçues gardées, risque accepté ; tout ce qui vient de Strava est marqué et effaçable (§ 5 bis).
4. **Association proposée** (12 déc. 2026) : rien n'est rempli tout seul ; chaque activité devient une séance hors plan, visible et comptée partout, associée d'un toucher à la séance du plan ; même règle pour l'import de l'export.
5. **Tous les sports** (20 déc. 2026) : les sports de Strava arrivent sous leur nom et leur groupe Strava, « Entraînement aux poids » restant « Renforcement » ; aucun seuil de durée ; association dans le même groupe seulement ; hors des chiffres de Mes stats et de l'IA ; dépense calculée par le site ; liste d'exercices non gardée ; rattrapage une fois, et marches déjà importées converties (§ 4 bis).
6. **Meilleurs temps manquants** (24 déc. 2026) : complétés par la synchronisation plutôt que par un nouvel import de l'export, sur 7 mois seulement (ce que lisent les temps estimés) ; effacés avec la connexion.
7. **Séances manquantes** (24 déc. 2026) : reprises sur 30 jours à chaque synchronisation, sans lecture de plus chez Strava (la liste des 30 jours était déjà lue) ; rien à recoller.
8. **Import de l'export gardé, facultatif** (24 déc. 2026) : la première connexion remonte à 12 mois, un nouveau coureur n'a donc plus besoin de l'archive ; elle reste le seul moyen sans connexion et pour un historique plus ancien.
