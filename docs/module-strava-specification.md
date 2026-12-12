# Connexion Strava · spécification fonctionnelle

Version 0.5 · 12 décembre 2026 · [Retour au sommaire](README.md) · Construite : évolution 062, fonctions `strava-connexion` et `strava-synchro`, composant `strava` ; l'effacement est fait par le navigateur.

## 1. Rôle

Le coureur relie une fois son compte Strava ; ses activités arrivent ensuite d'elles-mêmes dans le site, sans export à demander. Une activité reçue suit **les mêmes règles que l'import de l'export** ([Mes stats](module-stats-specification.md), § 6) : mêmes pratiques gardées, chaque activité devient une séance hors plan que le coureur **associe** d'un toucher à la séance du plan (Mes stats, § 6.1), mêmes doublons (une activité a le même identifiant dans l'export et dans la connexion : l'une ne reprend jamais l'autre).

L'import de l'export reste, pour l'historique ancien et pour qui ne se connecte pas.

## 2. Plan de page

Section **Connexions** de Mon profil, qui devient :

```
(1) CONNEXIONS
    │ Strava                          Non connecté  (2) [Connecter]  │
    │ Export Strava       Dernier import le 20 oct. 2026  [Importer] │

    connecté :
    │ Strava        (3) Connecté · synchronisé le 9 déc. à 18:42     │
    │               (4) [Synchroniser]   (5) Déconnecter             │
    │ (6) 2 séances hors plan ajoutées : associe-les depuis le Calendrier │
```

| N° | Élément | Contenu |
|---|---|---|
| 1 | Section | Section commune de Mon profil, après Santé |
| 2 | Connecter | **Bouton officiel de Strava** « Connect with Strava » (§ 7) ; ouvre la page d'autorisation de Strava |
| 3 | État | « Connecté · synchronisé le … » ; « Connecté · jamais synchronisé » ; « Connexion expirée : reconnecte Strava. » (en Alerte, avec « Connecter ») |
| 4 | Synchroniser | Bouton secondaire ; « Synchronisation… » pendant l'appel |
| 5 | Déconnecter | Lien (action mineure) ; confirmation « Déconnecter Strava ? Les séances déjà reçues restent. » |
| 6 | Bilan | Après une synchronisation : le même bilan que l'import (nouvelles, ignorées) ; « Rien de nouveau. » sinon |

Mes stats garde son bouton « Importer » ; quand Strava est connecté, une ligne discrète sous le titre : « Synchronisé avec Strava le 9 déc. à 18:42 ».

## 3. Connexion

1. « Connecter » mène à la page d'autorisation de Strava, avec la permission **lecture de toutes ses activités** (privées comprises) et un jeton de contrôle à usage unique (protection contre une connexion forcée).
2. Le coureur accepte ; Strava le ramène sur Mon profil avec un code.
3. La page passe le code à la fonction `strava-connexion`, qui l'échange contre les jetons de Strava et les range. Les jetons **ne sont jamais lisibles depuis le navigateur**.
4. Une première synchronisation part aussitôt (§ 4).

Refus ou annulation sur Strava : « Connexion à Strava annulée. » ; permission de lecture des activités décochée : « Sans l'accès à tes activités, rien ne peut être synchronisé. », rien n'est rangé.

## 4. Synchronisation

**Quand** : à l'ouverture d'une page du site, au plus une fois par heure, sans rien afficher (une panne reste silencieuse) ; et par « Synchroniser », qui affiche le bilan (6).

**Fenêtre** : les activités commencées depuis la dernière synchronisation, moins deux jours (une activité envoyée en retard par la montre) ; la première fois, depuis le dernier import de l'export, sinon les 30 derniers jours. Au plus 200 activités par synchronisation ; au-delà, la suite vient à la synchronisation suivante.

**Partage du travail** : la fonction `strava-synchro` renouvelle le jeton s'il a expiré, lit les activités chez Strava et rend une liste déjà mise au format d'une activité, avec les identifiants des activités des 30 derniers jours ; **le navigateur applique ensuite les règles de l'import** (même code que l'export : pratiques, doublons, cadence doublée, séance hors plan), enregistre et efface ce qui a été supprimé sur Strava. Une synchronisation à la fois : celle de l'ouverture et « Synchroniser » se rejoignent.

**Correspondances** :

| Strava | Activité |
|---|---|
| Course (`Run`) | course ; tapis si l'activité est marquée « sur tapis » |
| Trail (`TrailRun`) | trail |
| Course virtuelle (`VirtualRun`) | tapis |
| Marche (`Walk`) | marche |
| Randonnée (`Hike`) | randonnée |
| Tout le reste (vélo, natation, renforcement…) | ignoré |

Valeurs reprises : identifiant, date et heure de départ (heure locale), nom, temps de déplacement, distance, D+, FC moyenne et maximale, cadence moyenne (sous 120 : une seule jambe, doublée). **Meilleurs temps** (1 km, 5 km, 10 km, 15 km, 20 km, semi, 30 km, marathon) : lus dans le détail de chaque nouvelle course ou trail (un appel de plus par activité, 60 au plus par synchronisation).

**Activité supprimée sur Strava** : chaque synchronisation relit les 30 derniers jours ; une activité de provenance `connexion` qui n'y figure plus est effacée (§ 5 bis). **Activité modifiée** sur Strava : rien ne change dans le site (le coureur corrige la séance à la main).

**Erreurs** : Strava indisponible ou quota atteint : « Synchronisation impossible pour l'instant. », rien n'est enregistré ; accès retiré depuis Strava : état « Connexion expirée » (3).

## 5. Déconnexion

« Déconnecter » retire l'accès chez Strava, efface les jetons, puis **efface tout ce qui vient de la connexion** (§ 5 bis). Confirmation : « Déconnecter Strava ? Les séances reçues de Strava perdent leur réalisé ; ce que tu as saisi reste. » Supprimer son compte du site efface aussi la connexion.

## 5 bis. Effacement de ce qui vient de Strava

Tout ce qui arrive par la connexion est **marqué** (provenance `connexion`), pour pouvoir l'effacer sans toucher au reste. Un réalisé corrigé à la main devient « saisi » : il n'est plus effacé. Effacer, c'est :

- supprimer les activités de provenance `connexion` ;
- supprimer les séances hors plan créées par la connexion (non associées), sauf si le coureur y a saisi un retour (effort, sensations, douleur, commentaire) : la séance reste alors, faite, sans réalisé ;
- vider le réalisé des séances du plan **rempli par une séance associée venue de la connexion** (la séance reste faite) ; un réalisé saisi par le coureur n'est jamais touché.

**Quand** : à la déconnexion ; quand l'accès est retiré depuis Strava (constaté à la synchronisation suivante) ; pour une activité supprimée sur Strava (§ 4) ; et pour tous les coureurs si Strava coupe l'accès de l'application, **dans les 30 jours** (commande prévue pour l'administrateur). Le coureur reçoit la confirmation : « Les données reçues de Strava sont effacées. »

## 6. Données

Évolution `062-connexion-strava.sql` ([modèle de données](modele-donnees.md)) :

- Table **`connexions_strava`** (une ligne par utilisateur) : identifiant de l'athlète Strava, jeton d'accès, jeton de renouvellement, expiration, permissions accordées, date de la dernière synchronisation. Règles par ligne ; le navigateur ne lit que l'état (connecté, permissions, dernière synchronisation), jamais les jetons (droits par colonne) ; seules les fonctions écrivent.
- `activites` : nouvelle colonne **`provenance`** (`export` par défaut, ou `connexion`).
- `seances` : nouvelle colonne **`realise_provenance`** (`saisie` par défaut, `export` ou `connexion`), pour savoir quel réalisé effacer (§ 5 bis) ; une séance hors plan créée par la connexion a l'origine `import` et cette provenance.
- Fonction SQL `effacer_donnees_strava(u, ids)`, réservée à la clé de service : le même effacement (§ 5 bis), pour l'administrateur (commande pour tous les coureurs en fin d'évolution). Le site, lui, efface depuis le navigateur.
- Remise à zéro d'un compte pilote (Préparation, § 7.1) : efface aussi sa ligne de `connexions_strava`.

**Fonctions Supabase** : `strava-connexion` (échange du code, déconnexion) et `strava-synchro` ; secrets `STRAVA_CLIENT_ID` et `STRAVA_CLIENT_SECRET`, jamais dans le dépôt. L'identifiant de l'application (public) figure dans `composants/strava.js`.

**Images officielles** (kit de Strava, non modifiées) dans `composants/images/strava/` : `connecter.svg` (« Connect with Strava », orange), `powered-by-blanc.svg` (thèmes sombres) et `powered-by-noir.svg` (thème blanc). Sans elles, le nom s'affiche à leur place.

**À faire chez Strava** : créer l'application (site développeurs de Strava), domaine de retour = domaine du site ; capacité de départ : 1 athlète, portée à 10 sans examen depuis les réglages de l'API (niveau standard, abonnement Strava exigé du développeur ou de certains utilisateurs) ; au-delà de 10, demande à Strava, examinée à sa discrétion, sans délai garanti (Politique de l'API, § 3.3 et 3.6).

## 7. Règles de l'accord d'utilisation de Strava

Accord de l'API Strava (9 octobre 2025) et Politique de l'API (1er juin 2026), à relire avant la mise en ligne. **Risque accepté** (12 déc. 2026) : la Politique limite la conservation à 7 jours et interdit l'analyse ; comme d'autres applications d'entraînement branchées sur Strava, on garde les séances reçues ; si Strava s'y oppose ou coupe l'accès, on efface ce qui vient de la connexion (§ 5 bis), le reste du site n'est pas touché.


- **Montré à son seul propriétaire** : une donnée reçue de Strava ne s'affiche qu'au coureur lui-même. Sur le site partagé en lecture seule, une séance dont le réalisé vient de la connexion s'affiche **sans son réalisé** ; les activités ne sont jamais partagées (Mes stats ne l'est déjà pas).
- **IA** : l'accord interdit l'entraînement de modèles avec les données Strava, et demande de **cesser tout usage dans un outil d'IA et d'obtenir l'accord écrit de Strava** avant de continuer. Décision : on écrit à Strava, et d'ici sa réponse **rien de ce qui vient de la connexion n'est envoyé à l'IA** :
  - séances de Mon plan (proposition, réadaptation, retour sur une séance) : une séance dont le réalisé vient de la connexion part **faite, sans son réalisé** ; le retour saisi par le coureur (effort, sensations, douleur, commentaire) part, il ne vient pas de Strava ;
  - une séance hors plan créée par la connexion n'est pas envoyée ; son analyse est refusée : « Les séances reçues de Strava ne sont pas envoyées à l'IA. » ;
  - stratégie de course : l'entraînement des 12 dernières semaines est compté sans ce qui vient de la connexion ;
  - analyse de Mes stats : les valeurs envoyées sont calculées **sans** les activités de provenance `connexion` (la page, elle, les affiche toutes).
  Avec l'accord écrit de Strava, ces exclusions sont levées (une seule règle à retirer, dans un composant partagé).
- **Marque** : le bouton officiel « Connect with Strava » (image fournie par Strava, non modifiée, 48 px de haut, version claire ou sombre selon le thème) et la mention « Powered by Strava » sous la section Connexions et en pied de Mes stats quand Strava est connecté. Seule exception au panneau des boutons (design, § 11), classe `mrt-strava` ; le contrôle « boutons » du banc l'accepte, et seulement elle.
- **Quotas** : nombre d'appels limité par quart d'heure et par jour, largement suffisant pour quelques comptes ; à surveiller à l'ouverture à tous.

## 8. Contrôles

Jeu d'essai : banc d'essai au mardi 20 octobre 2026, réponses de Strava simulées (aucun appel réel), même utilisateur et même plan que le jeu d'essai de Mes stats (§ 8) : une séance du plan « Endurance », 10 km, le 15 octobre, pas faite.

Réponse fictive de `strava-synchro` : trois activités, une course de 10,2 km le 15 octobre (cadence 85), une randonnée de 12 km le 17 octobre, un vélo le 18 octobre.

| Essai | Résultat attendu |
|---|---|
| Section Connexions, non connecté | « Non connecté » et « Connecter » ; la ligne Export Strava inchangée |
| « Connecter » | Ouvre l'adresse d'autorisation de Strava avec la permission de lecture de toutes les activités et un jeton de contrôle |
| Retour avec un code | `strava-connexion` appelée une fois ; état « Connecté » ; une synchronisation suit |
| Retour avec un jeton de contrôle différent | Rien n'est appelé ; « Connexion à Strava annulée. » |
| Retour sans la permission de lecture | « Sans l'accès à tes activités, rien ne peut être synchronisé. » |
| « Synchroniser » | Bilan « 3 activités : 2 nouvelles, 1 ignorée » ; deux séances hors plan (15 et 17 octobre), cadence enregistrée 170, provenance `connexion` ; cocher la séance du plan du 15 octobre propose les deux séances reçues, celle du 15 choisie |
| Effort noté, « Enregistrer » | La séance du 15 octobre est faite, 10,2 km, réalisé de provenance `connexion` ; la séance hors plan du 15 octobre a disparu ; l'analyse part sans le réalisé reçu |
| « Synchroniser » une deuxième fois, même réponse | « Rien de nouveau. » ; aucune ligne ajoutée |
| Activité déjà importée par l'export (même identifiant) | Ignorée comme doublon |
| Ouverture d'une page, synchronisée il y a moins d'une heure | Aucun appel |
| Ouverture d'une page, synchronisée il y a trois heures | Une synchronisation, sans rien afficher |
| Réponse « accès retiré » | « Connexion expirée : reconnecte Strava. » |
| Réponse en panne | « Synchronisation impossible pour l'instant. » ; rien n'est enregistré |
| « Déconnecter » puis confirmer | État « Non connecté » ; la séance du 15 octobre reste faite, sans réalisé ; la randonnée du 17 octobre (hors plan, sans retour saisi) est supprimée ; « Les données reçues de Strava sont effacées. » |
| Séance du 15 octobre avec un réalisé saisi avant la synchronisation, puis « Déconnecter » | Son réalisé saisi reste intact |
| Synchronisation où l'activité du 17 octobre n'est plus chez Strava | La randonnée du 17 octobre est supprimée |
| Site partagé en lecture seule | La séance du 15 octobre s'affiche sans réalisé |
| Lecture de `connexions_strava` depuis le navigateur | Les colonnes des jetons sont refusées (vérifié à la main dans Supabase : hors du banc) |
| Envoi à `proposer-seances` après la synchronisation | La séance du 15 octobre part faite, sans son réalisé (distance, durée, D+ et FC réalisés) ; la randonnée du 17 octobre n'est pas envoyée |
| Envoi à `analyser-stats` (avec une séance saisie de 8 km le 18 octobre) | Octobre : 18 km (8 saisis et les 10 prévus de la séance du 15), ni les 10,2 km ni les 12 km reçus de Strava |
| Bouton « Connecter » | Image officielle de Strava, classe `mrt-strava` ; « Powered by Strava » affiché une fois connecté ; contrôle « boutons » au vert |

## 9. Décisions

1. **IA et données Strava** (10 déc. 2026) : écrire à Strava (adresse développeurs) pour obtenir l'accord écrit ; construire en attendant, avec les exclusions du § 7.
2. **Bouton de Strava** (10 déc. 2026) : le bouton officiel « Connect with Strava », seule exception au panneau des boutons.
3. **Conservation** (12 déc. 2026) : séances reçues gardées, risque accepté ; tout ce qui vient de Strava est marqué et effaçable (§ 5 bis).
4. **Association proposée** (12 déc. 2026) : rien n'est rempli tout seul ; chaque activité devient une séance hors plan, visible et comptée partout, associée d'un toucher à la séance du plan ; même règle pour l'import de l'export.
