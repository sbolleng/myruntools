# Documentation du projet

Ce dossier rassemble les spécifications de l'application : ce qu'elle fait, comment elle est organisée, et les décisions prises en chemin. Il est mis à jour en même temps que le code.

> Le dépôt est public : aucune donnée personnelle dans ces fichiers.

## Mode d'emploi des discussions

Chaque discussion lit d'abord `CLAUDE.md` (règles du projet), puis ce fichier. Mot d'ordre : économiser les jetons sans baisser la qualité.

Règles du projet : `CLAUDE.md` (toujours chargé, inutile de les répéter ici).

**Outils**

| Outil | Où | Usage |
| --- | --- | --- |
| Todo | Ce fichier, « Prochaines étapes » (en bref) ; [todo.md](todo.md) (en détail, rangé par module, avec qui doit agir) | Prochaines étapes dans l'ordre ; détail, points de vigilance, questions ouvertes et idées dans `todo.md`, à lire seulement pour l'étape traitée |
| Journal | [journal.md](journal.md) | Une ligne par décision, la plus récente en haut ; à lire seulement au besoin |
| Spécifications | Sommaire ci-dessous | Une par module, avec plan de page, jeu d'essai et résultats attendus |
| Banc d'essai | `outils/essais/` (contrôles par module dans `controles/`, outils communs dans `commun.js`) | `node essais.js` (dépendances installées au démarrage de la discussion) : rejoue tous les jeux d'essai (données fictives, date figée au 20 oct. 2026) ; `node essais.js repasse calendrier` : seulement les groupes nommés ; le Chromium de la session est pris d'office |
| Captures | `outils/essais/captures.js` | Images des pages, téléphone et ordinateur, données fictives : la façon économique de faire une maquette (avant/après avec une copie du site en ligne ; `THEME=vert-rose` pour un autre thème) |

**Modèle conseillé**

| Travail | Modèle | Effort |
| --- | --- | --- |
| Conception, critique, repasse sur plusieurs pages, choix de design | Opus | élevé |
| Lot bien cadré : spécification, construction d'après un plan validé, banc d'essai | Sonnet | moyen |
| Petite retouche (un libellé, une couleur, une ligne de spécification) | Sonnet ou Haiku | faible |

Une discussion par lot ; en ouvrir une nouvelle plutôt que de compacter une longue : tout le contexte utile est dans le dépôt.

## Sommaire

| Document | Contenu | État |
| --- | --- | --- |
| [Spécification générale](specification-generale.md) | Structure commune, en-tête, menu, page de connexion, thèmes, modules, préférences utilisateur, partage en lecture seule, données, e-mail de connexion, mesures communes (km-effort, allure-effort) | Version 0.80 |
| [Design](design.md) | Règles communes (un seul accent, capitales, cadres, boutons, pastilles, champ, fenêtres, titres repliables, confirmations, zones de toucher, attente, formats), échelle de sept tailles, couleurs des thèmes, typographies, tailles et disposition de l'en-tête, de la page de connexion et du menu, formulaires, bandeau, barre du Palmarès, panneau des boutons | Version 1.10 |
| [Modèle de données](modele-donnees.md) | Tables Supabase, champs, liens, règles d'accès, partage, ce qui est calculé | Version 0.34 |
| [Module Objectif](module-objectif-specification.md) | Premier module : la saison (feuille de route des courses), page d'une course, comptes à rebours, difficulté, lecture du parcours, suivi en course, météo | Version 1.38 |
| [Préférences](module-preferences-specification.md) | Thème, ton des textes, modules du menu et leur ordre, cap de l'en-tête, partage, compte | Version 1.23 |
| [Module Palmarès](module-palmares-specification.md) | Courses courues : colonnes, types et formats, records, tri, filtres, regroupement par type, édition, téléphone, graphique de progression | Version 1.43 |
| [Réglages Supabase de la connexion](reglages-supabase-connexion.md) | Liste des réglages à faire dans le tableau de bord pour la connexion par mot de passe | Version 1.1 |
| [Vocabulaire](vocabulaire.md) | Lexique de référence pour les prompts : parties du site, pages, zones d'une page, feuilles, boutons, mots du métier | Version 0.2 |
| [Outils et services](outils-et-services.md) | Tous les outils et services (GitHub, OVH, Supabase, Resend, Cloudflare Turnstile, API Anthropic, Open Food Facts, cartes…) : adresse, rôle, état | Version 0.3 |
| [Module Courses à surveiller](module-courses-a-surveiller-specification.md) | Ma saison, vue Toutes : ce qui est à venir en cartes, les courses passées à déplier, une ligne chacune ; tableau à colonnes au choix ; filtres Statut (Confirmée, Option, Repérée, Courue), Ouvertes et Année ; ouverture des inscriptions avec heure et mois seul | Version 0.21, construit |
| [Module Nutrition](module-nutrition-specification.md) | Besoin du jour (calculatrice), jauges calories et macros, saisie rapide sur téléphone : favoris, récents, quantité | Version 1.70, construit (reste Ciqual ; MET des sports de Strava) ; unités d'un aliment (unité d'office, poids de référence, choix et ajout sur l'étape 2) construites |
| [Module Calendrier](module-calendrier-specification.md) | Trois vues : semaine (par défaut ; un jour par ligne, liste continue), mois (grille du mois) et année (grille de 3, 6 ou 12 mois), au menu « Vue » ; menu « ⋯ » (phases, légende, exporter) | Version 0.55, construit |
| [Mon profil](module-profil-specification.md) | Tout ce qui décrit le coureur, en une page et une feuille commune : Strava en tête, puis Moi, Mon niveau, Ma semaine, Santé, Licence ou PPS et Mon matériel, repliables ; repère d'allure tiré du Palmarès | Version 0.24, construit (export de ses données) ; licence ou PPS, sa validité et sa carte, engagement et temps disponible construits |
| [Guide](module-guide-specification.md) | Article de lecture, module facultatif en fin de menu : comment MyRunTools construit un plan de préparation et calcule la nutrition ; sources et limites | Version 0.11, construit |
| [Module Préparation](module-preparation-specification.md) | Un plan de préparation qui combine toutes les courses selon leur rôle (Objectif, Préparatoire, Plaisir), ou un plan pour se maintenir en forme ; construction des séances sourcée (intensités, doses, progression) ; règles d'affûtage et de récupération sourcées ; séances proposées par une IA, validées par l'utilisateur | Version 3.59, construit jusqu'au § 5.0 bis (construction des séances, Me maintenir en forme, semaine bâtie à partir des séances, but, engagement, temps disponible, test de 6 min, sortie longue en durée en trail) |
| [Mes stats](module-stats-specification.md) | « Est-ce que je progresse ? » en une phrase ; analyse de l'IA, mise à jour au toucher ; temps estimés (courbe vitesse-durée, VMA et seuil estimés, évolution) ; mois par mois (volume, D+, allure-effort, efficience cardiaque, cadence, D+ par km face à l'Objectif) ; allures et zones cardiaques ; import de l'export Strava | Version 0.22, construit (page refaite en quatre cadres) |
| [Connexion Strava](module-strava-specification.md) | Compte Strava relié une fois, 12 mois repris à la première connexion, puis activités de tous les sports reçues d'elles-mêmes (types et groupes de Strava) (à l'ouverture, au plus une fois par heure, ou « Synchroniser ») avec les règles de l'import de l'export ; jetons jamais lisibles dans le navigateur ; séances et meilleurs temps manquants complétés ; règles de l'accord de l'API Strava | Version 0.18, construit (tous les sports, comptés dans Nutrition ; ses données partent à l'IA, sauf les autres sports : risque accepté) |
| [Logistique d'une course](module-logistique-specification.md) | Saisie dans la fiche « Modifier la course » : logements et transports en Option, Confirmé ou Non retenu, autocomplétion des adresses (Photon) et du matos, carte des logements ; page de la course en lecture (total des confirmés, matos à cocher, « Jour J ») ; « Ta course approche » à J-5 ; Mon matériel dans Mon profil | Version 0.21, construit (évolution 054 passée) |

Une spécification est rédigée pour chaque module au moment de le construire, pas avant.

Décisions : [journal](journal.md), la plus récente en haut.

Maquettes : [maquettes/](maquettes/) (en-tête, connexion, calendrier, fenêtre d'une séance). Pas de nouvelle maquette ni de mise à jour d'une maquette sans demande : la proposer d'abord, pour économiser du temps et des jetons. Site : en-tête, menu et Palmarès lus dans la base pour l'utilisateur connecté.

## Le projet en bref

Une application web modulaire pour les coureurs sur piste, sur route et en trail : un point d'entrée unique pour planifier ses courses, suivre sa préparation, sa nutrition, son matériel et sa logistique. Chaque coureur active les modules utiles à sa pratique. Deux profils pilotes au lancement : un profil trail et un profil route.

## Feuille de route

| Étape | Contenu |
| --- | --- |
| 1 | Spécification générale réécrite, sans référence aux anciens sites |
| 2 | Modèle de données |
| 3 | Supabase : deux comptes créés à la main, import des données des anciens sites |
| 4 | Socle : connexion, profils, thèmes, en-tête, navigation |
| 5 | Palmarès branché sur la base, en lecture puis en édition |
| 6 | Calendrier |
| 7 | Objectif |
| Ensuite | Nutrition, Guide, Profil, Cette semaine ; import Strava, bilan hebdomadaire |
| À positionner | Calculatrice, Logistique, Matériel |

Chaque module suit le même cycle : spécification, validation, modèle de données si besoin, construction, contrôles, mise en ligne. Maquette seulement à la demande.

## Prochaines étapes

En bref, dans l'ordre (« En ce moment » de la [todo](todo.md), même numéro ; le reste y est rangé par module, avec qui doit agir) :

45. **Audit du plan** ([audit](audit/plan-preparation.md)) : carte des écritures, tableau des règles, 9 constats, 6 lots ; P01 corrigé (Préparation 3.60). À toi : lancer le bilan de santé (`supabase/bilan-plan.sql`) sur les deux comptes pilotes ; puis lots dans l'ordre 6, 3, 1, 2, 4, 5.
41. **Mon plan : semaine bâtie à partir des séances, but, engagement, temps disponible, test** : construit (Préparation 3.48) ; évolution 069 et fonction `proposer-seances` collées ; à toi : essayer en réel.
2. **Parcours d'une course** : points clés, tableau des ravitaillements, profil selon la pente, saisie sur la page, arrêts, barrières, météo du passage, glucides et eau à prévoir, construits (Objectif 1.23), évolution 071 collée ; « Proposer un objectif » construit (Objectif 1.21) ; à toi : essayer sur une vraie course.
39. **Mon plan : construction des séances et Me maintenir en forme** : construit ; évolution 064 et fonction collées ; à toi : essayer en réel.
37. **Strava, tous les sports** : construit (Strava 0.15), MET des nouveaux types en place (Nutrition 1.67) ; synchronisation essayée en réel ; codes vérifiés, sauf Hybrid Racing.
34. **Connexion Strava** : essai réel de « Déconnecter » (à toi).
22. **Priorité : Mon plan et la fréquence cardiaque** : lier l'intensité du plan aux zones cardiaques (FC max, FC de repos).
33. **Vidéo de présentation** : à décider (à toi) ; la version bêta (n° 35) est en ligne.
36. **Audit d'ergonomie** ([propositions](audit/propositions.md), [prompt pour le refaire](audit/prompt-audit.md), D1 à D10 validées) : lot 1 (retouches sûres) et trois noms tranchés, en ligne le 18 déc. ; lot 2 (composants communs, fenêtres, retour du navigateur, barres d'outils), en ligne le 19 déc. ; lot 3 (fiche d'une course, Inscription, tableaux qui défilent, états vides), en ligne le 19 déc. ; lot 4 (Mon plan allégé, Ma saison absorbe Les courses, Mon profil et Réglages réunis, menu), en ligne le 19 déc ; lots 5 et 6 (navigation, Réglages, fenêtre d'une séance, Ma saison, Mon plan) et cadres harmonisés, en ligne le 20 déc. Relancé le 22 déc. : [inventaire n° 2](audit/inventaire-2.md), 46 constats tranchés, les dix lots en ligne le 23 déc.
12. **Logistique** : à travailler et à tester (à toi).
1. **Mon plan** : ajouter le renforcement.
