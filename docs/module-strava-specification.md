# Connexion Strava · spécification fonctionnelle

Version 0.2 · 10 décembre 2026 · [Retour au sommaire](README.md) · Décisions prises : données de la connexion exclues de l'IA en attendant l'accord écrit de Strava, bouton officiel de Strava.

## 1. Rôle

Le coureur relie une fois son compte Strava ; ses activités arrivent ensuite d'elles-mêmes dans le site, sans export à demander. Une activité reçue suit **les mêmes règles que l'import de l'export** ([Mes stats](module-stats-specification.md), § 6) : mêmes pratiques gardées, même rattachement à la séance du plan du même jour, sinon séance hors plan, mêmes doublons (une activité a le même identifiant dans l'export et dans la connexion : l'une ne reprend jamais l'autre).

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
    │ (6) 2 activités : 1 rattachée à une séance du plan, 1 hors plan │
```

| N° | Élément | Contenu |
|---|---|---|
| 1 | Section | Section commune de Mon profil, après Santé |
| 2 | Connecter | **Bouton officiel de Strava** « Connect with Strava » (§ 7) ; ouvre la page d'autorisation de Strava |
| 3 | État | « Connecté · synchronisé le … » ; « Connecté · jamais synchronisé » ; « Connexion expirée : reconnecte Strava. » (en Alerte, avec « Connecter ») |
| 4 | Synchroniser | Bouton secondaire ; « Synchronisation… » pendant l'appel |
| 5 | Déconnecter | Lien (action mineure) ; confirmation « Déconnecter Strava ? Les séances déjà reçues restent. » |
| 6 | Bilan | Après une synchronisation : le même bilan que l'import (nouvelles, rattachées, ignorées) ; « Rien de nouveau. » sinon |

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

**Partage du travail** : la fonction `strava-synchro` renouvelle le jeton s'il a expiré, lit les activités chez Strava et rend une liste déjà mise au format d'une activité ; **le navigateur applique ensuite les règles de l'import** (même code que l'export : pratiques, doublons, rattachement, séance hors plan) et enregistre.

**Correspondances** :

| Strava | Activité |
|---|---|
| Course (`Run`) | course ; tapis si l'activité est marquée « sur tapis » |
| Trail (`TrailRun`) | trail |
| Course virtuelle (`VirtualRun`) | tapis |
| Marche (`Walk`) | marche |
| Randonnée (`Hike`) | randonnée |
| Tout le reste (vélo, natation, renforcement…) | ignoré |

Valeurs reprises : identifiant, date et heure de départ (heure locale), nom, temps de déplacement, distance, D+, FC moyenne et maximale, cadence moyenne (sous 120 : une seule jambe, doublée). **Meilleurs temps** (1 km, 5 km, 10 km, semi, marathon) : lus dans le détail de chaque nouvelle activité gardée (un appel de plus par activité).

**Activité modifiée ou supprimée sur Strava** après son arrivée : rien ne change dans le site (le coureur corrige la séance à la main).

**Erreurs** : Strava indisponible ou quota atteint : « Synchronisation impossible pour l'instant. », rien n'est enregistré ; accès retiré depuis Strava : état « Connexion expirée » (3).

## 5. Déconnexion

« Déconnecter » retire l'accès chez Strava, puis efface les jetons. Les séances et activités déjà reçues restent. Supprimer son compte du site efface aussi la connexion.

## 6. Données

Évolution `060-connexion-strava.sql` ([modèle de données](modele-donnees.md)) :

- Table **`connexions_strava`** (une ligne par utilisateur) : identifiant de l'athlète Strava, jeton d'accès, jeton de renouvellement, expiration, permissions accordées, date de la dernière synchronisation. Règles par ligne ; le navigateur ne lit que l'état (connecté, permissions, dernière synchronisation), jamais les jetons (droits par colonne) ; seules les fonctions écrivent.
- `activites` : nouvelle colonne **`provenance`** (`export` par défaut, ou `connexion`).
- Remise à zéro d'un compte pilote (Préparation, § 7.1) : efface aussi sa ligne de `connexions_strava`.

**Fonctions Supabase** : `strava-connexion` (échange du code, déconnexion) et `strava-synchro` ; secrets `STRAVA_CLIENT_ID` et `STRAVA_CLIENT_SECRET`, jamais dans le dépôt.

**À faire chez Strava** : créer l'application (site développeurs de Strava), domaine de retour = domaine du site ; vérifier le nombre d'athlètes qu'elle peut relier (une nouvelle application peut être limitée à son seul propriétaire : demander la validation pour les deux pilotes, puis pour tous).

## 7. Règles de l'accord d'utilisation de Strava

Accord de l'API Strava (en vigueur au 1er juin 2026), à relire avant la mise en ligne :

- **Montré à son seul propriétaire** : une donnée reçue de Strava ne s'affiche qu'au coureur lui-même. Sur le site partagé en lecture seule, une séance dont le réalisé vient de la connexion s'affiche **sans son réalisé** ; les activités ne sont jamais partagées (Mes stats ne l'est déjà pas).
- **IA** : l'accord interdit l'entraînement de modèles avec les données Strava, et demande de **cesser tout usage dans un outil d'IA et d'obtenir l'accord écrit de Strava** avant de continuer. Décision : on écrit à Strava, et d'ici sa réponse **rien de ce qui vient de la connexion n'est envoyé à l'IA** :
  - séances de Mon plan (proposition, réadaptation, retour sur une séance) : une séance dont le réalisé vient de la connexion part **faite, sans son réalisé** ; le retour saisi par le coureur (effort, sensations, douleur, commentaire) part, il ne vient pas de Strava ;
  - une séance hors plan créée par la connexion n'est pas envoyée ;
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
| « Synchroniser » | Bilan « 3 activités : 1 rattachée à une séance du plan, 1 hors plan, 1 ignorée » ; la séance du 15 octobre est faite, 10,2 km ; cadence enregistrée 170 ; provenance `connexion` |
| « Synchroniser » une deuxième fois, même réponse | « Rien de nouveau. » ; aucune ligne ajoutée |
| Activité déjà importée par l'export (même identifiant) | Ignorée comme doublon |
| Ouverture d'une page, synchronisée il y a moins d'une heure | Aucun appel |
| Réponse « accès retiré » | « Connexion expirée : reconnecte Strava. » |
| Réponse en panne | « Synchronisation impossible pour l'instant. » ; rien n'est enregistré |
| « Déconnecter » puis confirmer | État « Non connecté » ; la séance du 15 octobre reste faite |
| Site partagé en lecture seule | La séance du 15 octobre s'affiche sans réalisé |
| Lecture de `connexions_strava` depuis le navigateur | Les colonnes des jetons sont refusées |
| Envoi à `proposer-seances` après la synchronisation | La séance du 15 octobre part faite, sans distance, durée, D+ ni FC ; la randonnée du 17 octobre n'est pas envoyée |
| Envoi à `analyser-stats` | Les valeurs mensuelles d'octobre ne comptent ni les 10,2 km ni les 12 km reçus de Strava |
| Bouton « Connecter » | Image officielle de Strava, classe `mrt-strava` ; « Powered by Strava » affiché une fois connecté ; contrôle « boutons » au vert |

## 9. Décisions

1. **IA et données Strava** (10 déc. 2026) : écrire à Strava (adresse développeurs) pour obtenir l'accord écrit ; construire en attendant, avec les exclusions du § 7.
2. **Bouton de Strava** (10 déc. 2026) : le bouton officiel « Connect with Strava », seule exception au panneau des boutons.
