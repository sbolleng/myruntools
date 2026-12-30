# Modèle de données

Version 0.43 · 30 décembre 2026 · `avis_noms` accepte tout nom de 1 à 40 caractères (§ 5) : évolution 083, à coller · [Retour au sommaire](README.md)

Ce document décrit les données que l'application range dans Supabase : les tables, leurs champs, leurs liens, et les règles qui protègent les données de chacun. Il couvre les modules déjà spécifiés (socle, Objectif, Palmarès) et l'équipement ; les autres modules (nutrition, séances Strava…) ajouteront leurs tables quand ils seront spécifiés.

## 1. Principes

- **Une seule liste de courses par utilisateur.** Une course passe d'un module à l'autre (Courses, Objectif, Palmarès) en changeant de statut ou d'état : c'est la même ligne, sans double saisie.
- **Chaque ligne appartient à un utilisateur.** Une règle par ligne garantit que chacun ne lit et n'écrit que ses propres données (§ 8).
- **On range ce qui est saisi, on calcule le reste à l'affichage** : records 🥇, allure ou vitesse manquante, km-effort, comptes à rebours, « D'ici là ».
- **Unités fixes** : distances en kilomètres, dénivelés en mètres, durées en secondes, vitesses en km/h, dates sans fuseau (heure locale de la course).
- **Deux sortes de listes** (§ 6) : les listes de référence, qui sont des données (types de course, types d'équipement), et les listes fermées dont dépend le fonctionnement (statut, rôle, état, thème), gravées dans la base.

## 2. Vue d'ensemble

| Table | Une ligne = | Liée à |
| --- | --- | --- |
| `profils` | Un utilisateur | Compte Supabase |
| `preferences` | Les réglages d'un utilisateur | `profils`, `courses` (cap) |
| `courses` | Une course, à surveiller, prévue ou courue | `profils`, `formats`, `equipements` (chaussures) |
| `partages` | Un accord de partage en lecture seule, d'un utilisateur vers un autre | `profils` (deux fois) |
| `courses_circuits` | L'appartenance d'une course à un circuit (UTMB, Challenge Levy…) | `courses`, `circuits` |
| `plan_semaines` | Une semaine dont la phase de préparation a été modifiée à la main | `courses` |
| `seances` | Une séance du Calendrier (run ou renfo) | `profils`, `courses` (facultatif) |
| `profil_entrainement` | Le profil de coureur de la Préparation, une ligne par utilisateur | `profils` |
| `propositions` | Un appel à l'IA pour proposer les séances d'un bloc (Préparation) | `profils` |
| `aliments` | Un aliment de l'utilisateur (favori, récent) | `profils` |
| `repas_lignes` | Un aliment mangé, un jour, à un repas | `profils`, `aliments` (facultatif) |
| `sport_jour` | Un sport pratiqué un jour (Nutrition) | `profils` |
| `equipements` | Un équipement : chaussures, montre, bâtons… | `profils`, `types_equipement` |
| `types_course`, `formats`, `types_equipement`, `circuits` | Une valeur d'une liste de référence | — |

## 3. Profil et préférences

### `profils`

| Champ | Contenu | Obligatoire |
| --- | --- | --- |
| `id` | Identifiant du compte Supabase | Oui |
| `prenom`, `nom` | Prénom et nom | Oui |
| `sexe` | Femme, homme, ou non précisé (sert au « 1re ») | Non |
| `naissance` | Date de naissance | Non |
| `poids`, `taille`, `pointure` | kg, cm, pointure | Non |
| `fc_repos` | Fréquence cardiaque de repos, en bpm (Mon profil, Santé) | Non |
| `vo2max` | VO2 max, en ml/kg/min | Non |
| `activite` | Niveau d'activité hors sport : sédentaire, peu actif, actif, très actif (Nutrition ; évolution 019) | Non |

- **E-mail** : l'adresse de connexion, rangée par Supabase avec le compte ; le profil l'affiche, sans la recopier.
- Chaque valeur est la dernière connue : une nouvelle mesure remplace l'ancienne, sans historique.
- Ce sont des données d'identité et de santé : elles ne sortent jamais de la base, ni dans le dépôt, ni dans un fichier.

### `preferences`

| Champ | Contenu | Défaut |
| --- | --- | --- |
| `utilisateur` | Profil concerné | — |
| `theme` | Bleu et orange, vert et rose, violet et turquoise, blanc et orange, noir et orange, automatique (`auto` : blanc ou noir selon l'appareil ; évolution 014) | Selon la pratique |
| `modules` | Modules du menu, dans l'ordre choisi, En un coup d'œil compris (évolution 010) | Tous les modules, En un coup d'œil en tête |
| `course_cap` | La course du cap, affichée dans l'en-tête ; son champ `objectif` alimente l'indicateur « Objectif » | La dernière course de la page Objectif (la plus lointaine à venir) |
| `palmares_colonnes` | Colonnes affichées dans le Palmarès | Colonnes par défaut |
| `palmares_groupe` | Regroupement par type activé ou non | Oui |
| `page_demarrage` | Plus utilisé : la page de démarrage est le premier module construit du menu | — |
| `accueil_blocs` | Blocs affichés sur la page En un coup d'œil, dans l'ordre choisi | Prochaine course, Pense-bête, Bilan nutrition, D'ici là |
| `ton_textes` | Ton des textes de l'IA : `proche`, `neutre` ou `exigeant` (évolution 055) | vide (neutre) |
| `decouverte_vue` | Premiers pas finis ; faux (compte neuf) : la visite s'ouvre sur En un coup d'œil | vrai |

Si la course du cap devient courue ou abandonnée, l'en-tête revient au cap par défaut.

### `partages`

| Champ | Contenu |
| --- | --- |
| `proprietaire` | Celui qui partage son site |
| `invite` | Celui qui peut le voir |
| `cree_le` | Date du partage |

- Créé et supprimé par le propriétaire seul ; l'invité le voit, sans pouvoir le modifier.
- Partager se fait par l'e-mail d'un compte existant : une fonction de la base retrouve le compte sans dévoiler la liste des utilisateurs.
- Un partage donne à l'invité la **lecture** des courses, des circuits et des préférences du propriétaire, et, de son profil, du seul prénom, nom et sexe (par une fonction dédiée : les autres champs du profil restent illisibles).

## 4. Courses

### `courses`

| Groupe | Champs | Sert à |
| --- | --- | --- |
| Appartenance | `utilisateur` | Règles par ligne |
| Identité | `course` (obligatoire : « Forez Trails », « Biscatrail »), `parcours` (facultatif : « L'Olmetoise »), `lieu`, `latitude`, `longitude` | Affichage (« Course · Parcours »), météo |
| Liens | `lien` (site officiel), `inscription` (site d'inscription), `lien_resultats` (page des résultats, en direct le jour J) | Liens de l'étape, suivi en course |
| Description | `description` : texte libre, 1 000 caractères au plus | Quelques infos sur la course |
| Tracé | `gpx` : chemin du fichier GPX dans le stockage Supabase (dossier `traces/<utilisateur>/`), 5 Mo au plus ; vide : pas de tracé (évolution 016) | Carte, profil altimétrique, téléchargement (Objectif, § 3.4) |
| Classement | `format` (le type s'en déduit) ; circuits dans `courses_circuits` (§ 4.3) | Palmarès, records, badges |
| Date | `date`, `heure` (heure locale), `date_approx` (vrai si seul le mois est connu) | Comptes à rebours, ordre, en-tête |
| Profil officiel | `distance`, `dplus`, `dmoins` | En-tête, Palmarès, km-effort |
| Place dans le plan | `statut`, `role` (vide : hors plan, évolution 040 ; se donne dans Mon plan), `etat` (§ 4.1), `groupe_options` | Module d'affichage, en-tête |
| Inscription | `inscrit`, `dossard`, `prix`, `ouverture_inscriptions`, `ouverture_heure` (heure locale, facultative), `ouverture_approx` (vrai si seul le mois est connu : date rangée au 1er du mois ; évolution 017) | Cellule Inscription |
| Durée de prépa | `prepa_semaines` : durée de la préparation en semaines, de 1 à 52 ; vide : celle du format (§ 4.4) | Calendrier |
| Temps visé | `temps_vise_s` : temps visé d'un Objectif sur route, en secondes (écran « Ton but » de Mon plan) ; vide : Finir (évolution 064) | Mon plan |
| Préparation | `objectif` (normé : temps `hh:mm:ss`, « Finisher », « Sub 03:00:00 »), `objectif_precisions` (texte libre, 100 caractères au plus), `pourquoi` (plus lu ni saisi depuis le 23 déc. 2026 ; les textes restent en base), `strategie`, `strategie_course` (le résumé pour le mode course, `{ troncons, eau_ml_h, glucides, consigne, source }` ; `meteo`, la prévision connue de la stratégie, `{ le, depart, max, pluie, vent }` ; `main`, un texte écrit ou retouché à la main ; évolution 057), `ravitaillements_km` (kilomètres des ravitaillements, dans l'ordre ; évolution 044), `ravitaillements_details` (liste `{ km, nom, eau, solide, arret_min, barriere }`, seulement les ravitaillements renseignés ; évolution 070), `barriere_arrivee` (« 16:30 », « dim 16:30 »), `glucides_h` et `eau_h` (g et ml par heure ; évolution 071), `logistique` | Cellules de l'étape, indicateur Objectif de l'en-tête |
| Suivi en course | `passages` : liste de points (distance depuis le départ, temps visé) ; `chronos_reference` : liste de chronos (libellé, temps) | Suivi en course (§ 4.2) |
| Résultat officiel | `categorie` (catégorie d'âge FFA : CA, JU, ES, SE, M0 à M10 ; évolution 012), `temps`, `dnf`, `allure`, `vitesse`, `place`, `effectif`, `place_categorie`, `effectif_categorie`, `place_sexe`, `effectif_sexe` | Palmarès |
| Données montre | `montre_distance`, `montre_dplus`, `montre_dmoins` (évolution 013), `montre_temps`, `montre_allure`, `montre_vitesse`, `fc_moyenne` | Palmarès |
| Équipement | `chaussures` (équipement porté) | Usure des chaussures |

`dnf` : vrai pour une course commencée mais pas terminée ; le Palmarès affiche « DNF » à la place du temps.

### 4.1 Statut, rôle, état

Trois réglages indépendants décrivent la place d'une course dans le plan.

| Réglage | Valeurs | Effet |
| --- | --- | --- |
| **Statut** | Repérée · Option · Confirmée | Repérée : module Courses (qui montre aussi toutes les autres) ; libellé « Repérée », valeur stockée `a_surveiller`. Option et Confirmée : page Objectif. |
| **Rôle** | Objectif · Préparatoire · Plaisir | Rendu de l'étape et place dans le plan de préparation ([Préparation](module-preparation-specification.md), § 3) ; une ou plusieurs courses peuvent avoir le rôle Objectif. La valeur `objectif_intermediaire` reste dans le type, mais n'est plus employée (évolution 023 : ses courses passent en Objectif). |
| **État** | À venir · Abandonnée · Courue | Courue : Palmarès. Abandonnée : affichée nulle part, gardée pour mémoire. |

- **Options** : plusieurs courses au statut Option qui partagent le même `groupe_options` (« Automne 2027 ») sont des options pour un même créneau ; la page Objectif les montre ensemble. Une Option sans groupe est une option isolée. Choisir une option la passe en Confirmée.
- Une course ne passe à Courue que si elle est Confirmée.
- Une course lointaine dont seul le mois est connu reste Confirmée, avec `date_approx` (date rangée au 1er du mois).
- Une course sans date (souvent Repérée) s'affiche « À définir ».

### 4.2 Suivi en course

- **`passages`** : le plan de course point par point (km 5 en 26:00, km 10 en 52:00…). Le jour J, le coureur saisit son temps réel à chaque point ; la page calcule l'avance ou le retard et projette l'arrivée.
- **`chronos_reference`** : les chronos dessinés sur la jauge de progression (« Cible 1h50 », « Record 1h53 ») ; la page situe la projection d'arrivée par rapport à eux.
- Ces listes vivent dans la course : elles sont supprimées avec elle.
- Les temps saisis pendant la course restent sur l'appareil (spécification Objectif, § 5.3) : ils ne sont pas rangés dans la base.

### 4.3 Circuits

Une course peut appartenir à zéro, un ou plusieurs circuits, chacun avec ses propres informations : d'où une table à part.

| Champ | Contenu |
| --- | --- |
| `course` | La course |
| `circuit` | Le circuit (liste de référence `circuits`) |
| `categorie` | Catégorie dans le circuit : pour l'UTMB, la catégorie d'index (20K, 50K, 100K…) ; vide si inconnue |
| `stones` | Running Stones rapportées (courses UTMB World Series), sinon vide |

Supprimer une course supprime ses lignes de circuit.

### 4.4 Préparation du Calendrier

Le plan d'une course est calculé à l'affichage ([spécification du Calendrier](module-calendrier-specification.md), § 5) ; seuls les écarts à ce calcul et les séances sont rangés.

| Donnée | Où | Contenu |
| --- | --- | --- |
| Durée par défaut | `formats.prepa_semaines` | Nombre de semaines de préparation d'un format ; vide : pas de préparation affichée (Trail découverte, Course en heure, Marche, Fast hiking, Triathlon pour l'instant) |
| Durée d'une course | `courses.prepa_semaines` | Remplace celle du format |
| Phase modifiée | `plan_semaines` : `course`, `lundi` (le lundi de la semaine), `phase` | Une ligne par semaine dont la phase a été changée à la main ; les autres semaines se calculent. Phases : base, développement, affûtage, allègement (valeur stockée `deload`). Supprimée avec la course. |
| Séance | `seances` : `date`, `type` (run ou renfo), `libelle` (1 à 100 caractères), `faite`, `course` (facultative) ; `duree_s` (secondes, 1 à 86 400 ; saisie hh:mm:ss), `distance_km` (0,1 à 999,9), `intensite` (facile, modérée, intense), facultatives ; `origine` (saisie, ia, import) et `etat` (proposée, acceptée), saisie et acceptée par défaut ; `realise_provenance` (saisie par défaut, export ou connexion : d'où vient le réalisé, évolution 062) ; `hors_plan_garde` (séance hors plan importée gardée hors plan, évolution 063) ; `analyse_ia` (texte de l'IA, évolution 041), `avis_ia` (« L'avis du coach », 500 caractères au plus, évolution 080), `questions_suggerees` (trois textes au plus) et `questions_ia` (`[{ question, reponse, le }]`, trois au plus, écrites par la fonction `proposer-seances`), évolution 077 | Une séance saisie à la main, ou proposée par l'IA (Préparation, lot 3). Si la course est supprimée, la séance reste, sans course. |
| Proposition | `propositions` : `cree`, `bloc` (lundi), `essai` (1 ou 2), `modele`, `jetons_entree`, `jetons_sortie`, `statut` (brute, invalide, echec, acceptee, abandonnee), `reponse` (les séances proposées, JSON) | Écrite par la fonction `proposer-seances` avec le jeton de l'utilisateur ; le site en change le statut. Le coût se compte dans `usage_ia`. |
| Profil d'entraînement | `profil_entrainement` : `anciennete` (debut, 1-3, 3-6, 6-10, 10+), `volume_tranche` (inconnu, 0-20 … 80+), `sortie_tranche` (-1h … 3h+), `jours_course` et `jours_renfo` (jours 1 lundi à 7 dimanche, un même jour possible dans les deux), `nb_sorties` (0 à 7, évolution 028), `nb_renfo` (0 à 7), `jour_long` (la sortie longue ; vide : peu importe), `allure_type` (vma, 5km, 10km, semi, marathon, inconnu) et sa valeur (`vma`, `temps_5km_s`, `temps_10km_s`, `temps_semi_s`, `temps_marathon_s`), `plan_mode` (course par défaut, forme : Me maintenir en forme), `forme_distance` (courte, moyenne, longue), `forme_debut` (premier lundi du maintien ; évolution 064), `terrain` (plat, cotes, vallonne, montagne), `renfo_niveau`, `fc_max`, `fragiles` (points fragiles et blessures passées, texte libre), `licence_type` (ffa, pps, aucun) et `licence_numero` (30 caractères au plus ; évolution 065), `licence_fin` (dernier jour de validité ; évolution 072), `licence_carte` (chemin de l'image de la carte dans le stockage `licences` ; évolution 073), `maj` ; les colonnes de l'évolution 024 qui ne servent plus (`annees`, `volume`, `sortie_longue`, `jours`, `jour_long`, `semaine_max_h`, `renfo`, `moyens` et leurs unités) restent, inemployées, comme `semaine_type` (évolution 026, remplacée par l'évolution 027) | Tout est facultatif dans la base ; le site dit ce qui manque pour proposer des séances ([Préparation](module-preparation-specification.md), § 5.2). Données de santé : jamais lisibles par le site partagé. |

## 5. Équipement

### `equipements`

| Champ | Contenu |
| --- | --- |
| `utilisateur` | Propriétaire |
| `type` | Type d'équipement (liste de référence) |
| `marque`, `modele`, `surnom` | Pour s'y retrouver (« les rouges ») |
| `achat`, `prix` | Date et prix d'achat |
| `km_depart`, `km_limite` | Kilomètres déjà faits à l'entrée dans l'outil ; seuil d'usure (chaussures) |
| `actif` | En service ou retiré |
| `note` | Texte libre |

Le module Matériel détaillera l'usage ; plus tard, les séances calculeront l'usure des chaussures.

## 4 ter. Logistique (évolutions 049, 051, 054, 079)

Voir la [spécification Logistique](module-logistique-specification.md), § 5. Tables `logements` (avec état `option`, `confirme`, `non_retenu`, latitude et longitude), `trajets` (état, aller-retour sur une ligne : `prix_aller_retour` et colonnes `retour_*`), `materiel_catalogue` (groupe `en_course`, `avant_apres`, `autres`) et `course_materiel` : chaque ligne appartient à l'utilisateur, jamais lisible par le partage en lecture seule. `equipements` : types Chaussures, Bâtons, Sac, Frontale, Montre ; kilomètres seulement pour les chaussures. Listes de matériel : `materiel_listes` (nom unique par compte, 40 caractères au plus) et `materiel_liste_articles` (liste, article ; suivent la suppression de l'une ou de l'autre) ; ajoutée à une course, une liste est copiée dans `course_materiel`, sans lien.

## 5 bis. Nutrition

Évolution 019. Données de santé : jamais lisibles par le site partagé.

### `aliments`

| Champ | Contenu | Obligatoire |
| --- | --- | --- |
| `nom` | Nom (100 caractères au plus) | Oui |
| `portion` | La portion de référence : « 1 pièce », « 100 g » | Oui |
| `kcal` | Calories pour une portion | Oui |
| `proteines`, `glucides`, `lipides` | Grammes pour une portion | Non (0) |
| `favori` | Épinglé par l'utilisateur | Non (non) |
| `dernier_usage` | Date du dernier ajout à un repas (sert aux « Récents ») | Non |
| `unites` | Unités de l'aliment donné pour 100 g : liste de `{nom, g}` (six au plus), ex. pièce · 75 g (évolution 061) | Non (vide) |

### `repas_lignes`

| Champ | Contenu | Obligatoire |
| --- | --- | --- |
| `date`, `repas` | Jour et repas : petit-déjeuner, midi, encas, soir | Oui |
| `aliment` | Lien vers l'aliment ; vidé si l'aliment est supprimé | Non |
| `nom` | Nom de l'aliment, figé à la saisie | Oui |
| `quantite` | Nombre de portions | Oui |
| `saisie_quantite`, `saisie_unite` | Ce qui a été saisi (« 2 », « pièce »), pour l'affichage ; vides si saisi en grammes ou en portions (évolution 061) | Non |
| `kcal`, `proteines`, `glucides`, `lipides` | Totaux de la ligne (quantité × portion), figés à la saisie | `kcal` oui |

### `sport_jour`

Évolution 022. Les **autres sports** du jour de la page Nutrition (vélo, natation, marche, crossfit), rangés pour être retrouvés sur tous les appareils et pour les jours passés. La course à pied et le renforcement viennent des `seances` du Calendrier (évolution 030 : l'ancien sport du jour de ces types est devenu des séances).

| Champ | Contenu | Obligatoire |
| --- | --- | --- |
| `date` | Jour | Oui |
| `type` | Clé du sport dans la calculatrice (`j95`, `muscu`, `v2`…) | Oui |
| `heures` | Durée, de plus de 0 à 24 h | Oui |

Le besoin du jour et les cibles se calculent (§ 7), ils ne sont pas rangés.

## 5 ter. Mes stats

Évolution 045 ([Mes stats](module-stats-specification.md)). Données de santé : jamais lisibles par le site partagé.

### `activites`

Une ligne par activité importée de l'export Strava ; la trace elle-même n'est jamais rangée. Chaque activité est rattachée à une séance : sa séance hors plan, ou la séance du plan à laquelle le coureur l'a associée ([Mes stats](module-stats-specification.md), § 6.1) créée à l'import (origine `import`).

| Champ | Contenu | Obligatoire |
| --- | --- | --- |
| `strava_id` | Identifiant de l'activité dans l'export ; unique par utilisateur (un second import ne la reprend pas) | Oui |
| `nom` | Nom de l'activité, pour recréer la séance hors plan à la dissociation (évolution 060) | Non |
| `debut`, `date` | Heure de départ ; jour (heure locale) | `date` oui |
| `pratique` | `course`, `trail`, `tapis`, `marche`, `randonnee` | Oui |
| `duree_s`, `distance_m`, `denivele_m` | Temps de déplacement, distance, D+ | Non |
| `fc_moyenne`, `fc_max`, `cadence` | Fréquence cardiaque ; cadence en pas par minute (deux jambes) | Non |
| `meilleurs` | Meilleurs temps de la trace, en secondes par distance (`{"1000": 300, "21097": 6965}`) ; `"strava": 1` : complétés par la connexion Strava (seul : Strava n'en a pas) | Non |
| `seance` | Séance rattachée ; vidé si la séance est supprimée | Non |
| `provenance` | `export` (par défaut) ou `connexion` (reçue par la connexion Strava, effaçable : évolution 062) | Oui (d'office) |
| `importe_le` | Date de l'import | Oui (d'office) |

### `connexions_strava`

Évolution 062 ([Connexion Strava](module-strava-specification.md), § 6). Une ligne par coureur relié à Strava : `athlete_id`, `access_token`, `refresh_token`, `expire_le`, `permissions`, `etat` (`connecte` ou `expire`), `derniere_synchro`, `cree`. Le navigateur ne lit que l'état (droits par colonne : jamais les jetons) et n'écrit rien ; seules les fonctions `strava-connexion` et `strava-synchro` écrivent. La fonction SQL `effacer_donnees_strava(u, ids)` (clé de service seulement) efface ce qui vient de la connexion (§ 5 bis), pour l'administrateur si Strava coupe l'accès.

### `usage_ia`

Une ligne par réponse de l'IA, écrite par les quatre fonctions : `utilisateur`, `cree`, `usage` (`plan`, `strategie`, `lecture`, `analyse`, `stats` ; le résumé du mode course compte comme `strategie`, « Adapter ma semaine » comme `plan`, le bilan d'une course et une question comme `analyse`), `modele`, `jetons_entree`, `jetons_sortie`, `cout` (dollars, jamais négatif), `compte` (faux : reprise automatique d'une proposition, notée sans compter). Le compte la lit et y ajoute ; il ne peut ni la modifier ni la supprimer (sinon la jauge se contournerait). La fonction SQL `utilisation_ia()` rend, pour le compte connecté et le mois civil en cours (temps universel), le coût, les réponses et les reprises par usage : la jauge de l'IA ([Préférences](module-preferences-specification.md), § 6 bis). Évolutions 059 et 076.

### `semaines_adaptees`

Évolution 078 ([Préparation](module-preparation-specification.md), § 5.6). Une ligne par semaine adaptée à la demande du coureur : `utilisateur`, `lundi`, `demande` (200 caractères au plus), `jours_ouverts` (les jours non cochés dans Mon profil, ouverts pour cette semaine). Lue seulement par son propriétaire.

### `bilans_course`

Évolution 078 ([Objectif](module-objectif-specification.md), § 3.8 et 3.11). Une ligne au plus par course, à part de `courses` parce qu'une course se partage et pas son ressenti : `course`, `utilisateur`, `ressenti` (1 à 10), `sensations` (1 à 5), `douleur`, `douleur_ou`, `commentaire` (300 caractères), `passages` (`[{ km, s, vise }]`, du mode course), `bilan` (texte de l'IA), `avis` (« L'avis du coach », 500 caractères au plus, évolution 080), `questions_suggerees`, `questions_ia` (`[{ question, reponse, le }]`, trois au plus, écrites par la fonction). Lue seulement par son propriétaire ; supprimée avec la course.

### `analyses_stats`

Une ligne par analyse de l'IA de la page Mes stats : `cree`, `motif` (`import`, `actualiser`, `premiere`), `periode`, `texte` (1 500 caractères au plus), `modele`, jetons. La plus récente s'affiche.

### `avis_noms`

Évolutions 082 et 083 ([Spécification générale](specification-generale.md), § 11 quinquies), le temps du sondage. Une ligne par nom rempli : `nom` (1 à 40 caractères : un nom proposé par la page, ou « Autre idée »), `note` (1 à 5), `coup_de_coeur`, `commentaire` (500 caractères). Ni compte, ni date. Tout visiteur peut ajouter ; personne ne peut lire, compter, changer ni supprimer depuis le site.

## 6. Listes

### Listes de référence (tables)

| Table | Contenu | Qui modifie |
| --- | --- | --- |
| `types_course` | Course sur route, Trail, Marche, Fast hiking, Triathlon, avec leur ordre | Administrateur du site |
| `formats` | Les formats de chaque type (spécification du Palmarès, § 3), avec leur ordre, l'indication « distance fixe » (records) et leur durée de préparation par défaut | Administrateur du site |
| `types_equipement` | Chaussures, montre, bâtons, sac, frontale, vêtement… | Administrateur du site |
| `circuits` | UTMB (index et World Series), Challenge Levy…, avec lien et note (« classé à partir de 5 courses ») | Administrateur du site |

### Listes fermées (gravées dans la base)

Statut, rôle, état, thème, phase d'un plan (base, développement, affûtage, allègement — valeur stockée `deload`) et type de séance (run, renfo) : le fonctionnement en dépend (Courue envoie au Palmarès, Repérée dans son module). La base refuse toute autre valeur ; leurs libellés affichés restent dans le code.

## 7. Ce qui est calculé, jamais rangé

| Donnée | Calcul |
| --- | --- |
| Type d'une course | Celui de son format |
| Vitesse (et vitesse montre) | 3 600 ÷ allure moyenne, calculée et rangée à l'enregistrement (évolution 011) ; à l'affichage, une course ancienne qui n'a qu'une des deux voit l'autre calculée |
| Record 🥇 | Meilleur temps par format à distance fixe, hors DNF |
| km-effort | Distance + D+/100 + D−/200 (D− = D+ si inconnu) |
| Cap par défaut | Course à venir de la page Objectif la plus lointaine |
| D'ici là | Blocs de la page Objectif à venir avant le cap : une course confirmée, une option isolée ou un groupe d'options comptent chacun pour un |
| Prochaine course | Première course confirmée à venir |
| Début d'un plan | Lundi de la semaine du jour J, moins (durée − 1) semaines |
| Phase d'une semaine | Règles du Calendrier (§ 5.1) : affûtage les 2 dernières semaines, allègement toutes les 4 semaines, le reste réparti entre base et développement ; sauf semaine modifiée dans `plan_semaines` |
| Besoin du jour, cibles, jauges | Calculatrice de Nutrition ([spécification](module-nutrition-specification.md), § 3) : profil + sport du jour + phase ; total du jour = somme des `repas_lignes` |
| Semaine sans objectif clair | Semaine hors du plan de toute course confirmée |

## 8. Accès et confidentialité

- Connexion par adresse e-mail et mot de passe (gérés par Supabase Auth, rien dans nos tables) ; un compte = un profil.
- Règle par ligne sur toutes les tables d'utilisateur : lecture et écriture seulement si la ligne appartient à l'utilisateur connecté.
- `aliments`, `repas_lignes` et `sport_jour` : règle par ligne, **sans** exception de partage.
- Exception, en lecture seulement : courses, circuits, phases modifiées, séances et préférences d'un propriétaire qui a partagé son site avec l'utilisateur connecté (`partages`).
- Fichiers GPX (stockage `traces`, privé) : mêmes règles que les courses, par dossier d'utilisateur ; lecture aussi pour ceux avec qui le site est partagé.
- Cartes de licence ou de PPS (stockage `licences`, privé ; évolution 073) : images JPEG de 2 Mo au plus, une par coureur, dossier `licences/<utilisateur>/` ; lues et écrites par lui seul, **sans** exception de partage.
- **Suppression d'un compte** (fonction `supprimer-compte`, [Préférences](module-preferences-specification.md), § 6) : toutes ses lignes partent avec lui, en une fois. Toute table qui porte un compte renvoie donc à `profils` avec `on delete cascade` ; les fichiers ne suivent pas, la fonction vide chaque espace de stockage (un nouvel espace s'ajoute à sa liste). Les courses partent avec les droits du service de comptes : un déclencheur sur une table du coureur s'exécute avec ceux de son propriétaire (`security definer`, évolution 081), sinon la suppression entière est refusée.
- Listes de référence : lecture pour tout utilisateur connecté, écriture pour l'administrateur seulement.
- Seule la clé publique de Supabase figure dans le code ; les scripts d'import des données des anciens sites ne sont jamais versionnés.

## 9. Contrôles

Jeu d'essai : deux utilisateurs, A et B. A a cinq courses : une courue, une confirmée préparatoire, deux options du groupe « Automne », une confirmée de rôle Objectif ; une paire de chaussures. B a une course.

Résultats attendus :

- A connecté ne voit que ses cinq courses et ses chaussures ; B ne voit que sa course, même en interrogeant directement la base.
- A ne peut ni modifier ni supprimer la course de B.
- Sans cap choisi, l'en-tête de A affiche sa course la plus lointaine ; « D'ici là » vaut 2 (la course préparatoire et le groupe « Automne »).
- A choisit une option comme cap : l'en-tête l'affiche ; la passer à Abandonnée ramène le cap par défaut.
- Passer la course préparatoire à Courue : elle quitte la page Objectif et apparaît dans le Palmarès, sans nouvelle saisie.
- Une option ne peut pas passer à Courue sans être d'abord confirmée.
- Une course marquée DNF affiche « DNF » dans le Palmarès et n'entre pas dans les records.
- Une valeur de statut, de rôle ou d'état inconnue est refusée ; une description de plus de 1 000 caractères aussi.
- Un format inconnu est refusé ; une course sans nom de course aussi ; un utilisateur ne peut pas modifier les listes de référence.
- A rattache une course au circuit UTMB, catégorie 20K, 1 stone : B ne voit pas ce rattachement ; supprimer la course le supprime.
- Une course sans date (Repérée) est acceptée ; elle s'affiche « À définir ».
- A partage avec B : B lit les courses, circuits et préférences de A, et son prénom, nom et sexe, mais ni son poids ni sa VMA ; B ne peut rien modifier chez A ; A retire le partage, B ne lit plus rien.
- Calendrier : A a une course de format Trail long (16 semaines par défaut). Sa durée propre à 20 semaines remplace celle du format ; vidée, le format reprend. Un format sans durée : pas de plan.
- A modifie la phase d'une semaine : une ligne dans `plan_semaines` ; B ne la voit pas. Un jour qui n'est pas un lundi est refusé, une phase inconnue aussi. Supprimer la course supprime ces lignes.
- A saisit une séance « Course à pied · 8×400 m » et une séance « Renforcement · Gainage » sans course : B ne les voit pas ; un type inconnu est refusé, un libellé vide ou de plus de 100 caractères aussi.
- Supprimer la course liée à une séance garde la séance, sans course.
- Une durée de préparation de 0 ou de plus de 52 semaines est refusée.
- A partage avec B : B lit les phases modifiées et les séances de A, sans rien modifier.
