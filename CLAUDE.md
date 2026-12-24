# MyRunTools · consignes pour Claude

Application web modulaire pour coureurs, construite à partir de spécifications. Ce fichier est lu au début de chaque discussion : il fixe les règles du projet.

## Le projet

- Lire d'abord `docs/README.md` : mode d'emploi, sommaire des spécifications, feuille de route, prochaines étapes en bref. Le détail de la todo (`docs/todo.md`) et le journal des décisions (`docs/journal.md`) : ne les lire qu'au besoin, par recherche (`grep`) plutôt qu'en entier.
- Deux profils pilotes au lancement (trail et route), deux comptes créés à la main. Les anciens sites (dépôt `plan-entrainement_Seb`) servent d'inspiration et de source de données ; on n'y développe plus rien de neuf.

## Règles

- Ne jamais inventer de données : demander.
- Français, tutoiement, réponses courtes et factuelles.
- Maquettes et images : chacune coûte cher en consommation. Proposer d'abord un plan de page (en texte, voir plus bas), bien plus économique. Avant de produire une maquette ou une image, ou de lancer un travail long ou groupé (plusieurs fichiers, plusieurs essais), dire ce que ce sera et demander confirmation ; ne faire sans demander que les petites tâches.
- Le pilote route est désigné « le compte test Rome », jamais par son nom ni son adresse, nulle part.
- Le dépôt est public : aucune donnée personnelle, aucun nom complet de tiers, aucune référence de réservation. Jamais de secret (clé de service Supabase) ; seule la clé publique figure dans le code. Les scripts d'import de données personnelles ne sont jamais versionnés.
- Vocabulaire : un mot par notion, celui du glossaire (`docs/design.md` § 12) ; tout nouveau texte le reprend (contrôle « vocabulaire » du banc d'essai).
- Apparence : les règles communes du design (`docs/design.md`, § 1) et l'échelle de sept tailles (§ 3) ; un module reprend les éléments et les variables de `en-tete.css`, il n'en invente pas. Boutons : un des sept du panneau (§ 11), jamais un nouveau sans en parler (contrôle « boutons » du banc).
- Économie de jetons : un fichier de plus de 30 Ko (spécifications Objectif, Préparation, Calendrier, Nutrition, design, gros composants `.js`) ne se lit pas en entier : lister d'abord ses titres (`grep -n '^#'`) ou chercher le mot utile, puis ne lire que les paragraphes ou les lignes concernés. Lancer `node essais.js repasse <groupe>` pendant la mise au point, le banc entier une seule fois avant la mise en ligne.
- Quand l'utilisateur écrit « reset » : donner les deux requêtes SQL de remise à zéro d'un compte pilote, la légère (parcours et plan seulement) d'abord, puis la complète (`docs/module-preparation-specification.md`, § 7.1), avec l'adresse qu'il indique dans la discussion ; l'adresse n'est jamais écrite dans le dépôt.
- Pas d'indexation : chaque page porte `<meta name="robots" content="noindex">` ; `robots.txt` interdit tout.

## Spécifications

- Une par module : `docs/module-<nom>-specification.md`, en tête « Version x.y · date · [Retour au sommaire](README.md) · dernier changement, en une phrase » ; pas d'historique des versions (« Avant… ») : il est dans le journal.
- Synthétiques, didactiques, compréhensibles par quelqu'un qui n'a jamais vu les anciens sites : aucune référence à l'existant ni aux personnes, pas de design (document séparé).
- Chaque spécification finit par un jeu d'essai et des résultats attendus, rejoués avant chaque mise en ligne.
- Chaque décision : une ligne dans `docs/journal.md`, la plus récente en haut ; chaque mois écoulé passe dans `docs/journal-archive.md`.

## Plan de page

Pour discuter d'une page ou d'un élément (une carte, un formulaire), on travaille d'abord en texte, avant toute maquette en image : c'est bien moins coûteux, et souvent suffisant.

- **Schéma** : un bloc de code qui dessine l'élément en caractères, chaque partie repérée par un numéro entre parenthèses, à sa vraie place ; un second schéma pour le téléphone si l'ordre change.
- **Tableau des éléments** : N°, nom, exemple, place, style actuel (police, taille, couleur).
- **Numéros stables** : un élément garde son numéro d'une version à l'autre ; un nouvel élément prend le numéro suivant. On s'en sert pour demander une modification (« le 5 dans la couleur du 3 »).
- **Options** : quand il faut choisir, un tableau des propositions (proposition, rendu, ce qu'on y gagne), avec une recommandation.
- Le plan retenu va dans la spécification du module (exemple : `docs/module-objectif-specification.md`, § 3.1).

## Cycle d'un module

Spécification → validation → modèle de données si besoin → construction → contrôles (jeu d'essai, rejoué par le banc d'essai) → mise en ligne. Maquette seulement à la demande, ou proposée quand elle aide à trancher.

## Technique

- HTML, CSS et JavaScript natifs, sans framework ni compilation.
- Données : Supabase (offre gratuite), règles par ligne, connexion par adresse e-mail et mot de passe (réglages Supabase : `docs/reglages-supabase-connexion.md`).
- `composants/` : composants partagés, avec leur feuille de style ; la liste (rôle de chaque fichier, éléments communs `mrt-*`) est dans `docs/composants.md`, à lire au besoin.
- `composants/donnees.js` : lecture des données de l'utilisateur connecté (courses, en-tête, menu) ; `donnees/supabase.js` : adresse du projet et clé publique.
- `composants/sports.js` : la table unique des types de séance (sports de Strava : nom, groupe, mesures, codes) ; un nouveau type = une ligne ici et une valeur de `seance_type`.
- Base : `supabase/schema.sql` (création) et `supabase/evolutions/` (changements, numérotés, à coller dans l'éditeur SQL) ; `supabase/functions/` : fonctions Supabase (Edge Functions), à coller dans le tableau de bord (relais de recherche d'aliments `recherche-aliments` ; séances proposées par l'IA `proposer-seances`, stratégie de course `proposer-strategie`, analyse de Mes stats `analyser-stats` et lecture d'une page de course `lire-page-course`, secrets `ANTHROPIC_API_KEY` et `PILOTES` ; connexion Strava `strava-connexion` et `strava-synchro`, secrets `STRAVA_CLIENT_ID` et `STRAVA_CLIENT_SECRET`). Chaque fonction joint son nom (`NOM`) à ses réponses : le site affiche un bandeau si une fonction contient le code d'une autre.
- Thèmes de couleur : `bleu-orange`, `vert-rose`, `violet-turquoise` (sombres), `blanc-orange` (fond blanc) et `noir-orange` (fond noir) pour la lecture, et `auto` (blanc ou noir selon l'appareil) ; proposés à tous, choisis dans les Réglages de Mon profil seulement (plus de `?t=…` sur le site), retenus sur l'appareil (`mrt-theme`) et posés dès le chargement ; un seul accent (plus d'Accent 2).
- `docs/maquettes/` : maquettes (en-tête, calendrier) ; le calendrier s'ouvre avec `?t=trail` ou `?t=route` (profils d'exemple).
- Banc d'essai : `outils/essais/` (contrôles par module dans `controles/<module>.js`, les gros modules en plusieurs fichiers (`objectif-saisie.js`, `preparation-ia.js`…), outils communs dans `commun.js` : n'ouvrir que le fichier du module ; dépendances installées au démarrage de chaque discussion par le hook de `.claude/settings.json` ; `node essais.js`, `node essais.js repasse` pour quelques groupes seulement, `--captures` pour des images ; `node captures.js` photographie les pages pour une maquette, avant/après possible, `THEME=vert-rose` pour un autre thème). Chromium, base simulée par `donnees-fictives.json`, date figée au 20 octobre 2026. Chaque module construit y ajoute ses contrôles, tirés de son jeu d'essai, dans son fichier (nouveau module : nouveau fichier, ajouté à `FICHIERS` dans `essais.js`). Données fictives seulement.
- Publication : `.github/workflows/publication.yml` publie GitHub Pages à chaque mise à jour de `main` et remplace `__VERSION__` par le numéro du commit dans les liens CSS/JS et la balise `site-version` : rien à incrémenter à la main.
- Circuit git : travailler sur la branche de la session, fusionner dans `main` (`--no-ff`), pousser les deux. Vérifier une fois, en fin de lot, que la publication a réussi, avant d'annoncer que c'est en ligne.

## État en cours

À tenir à jour à la fin de chaque lot : trois lignes au plus, remplacées à chaque fois (l'historique est dans le journal).

- Dernier lot : libellés en casse normale sur tout le site, plus de capitales sauf MyRunTools et BÊTA (design 1.11, § 1 et 3 ; contrôle « uniformite »). Avant : se déconnecter de Strava réussit même si Strava est injoignable (Connexion Strava 0.19, § 5 ; contrôle « stravaDeconnexion », qui rejoue la fonction avec `rejouer` ; `strava-connexion` collée, n° 34). Avant : page d'une course, la zone Objectif répond aussi quand un tracé est déjà rangé (Objectif 1.39 ; contrôle « zonesCourse », sur une course complète). Avant : audit du plan, lot 6 : banc « IA fautive » et fil de six semaines (contrôles « preparationFautes » et « preparationFil », `controles/preparation-fil.js`) ; deux pages ouvertes ensemble n'écrivent plus le plan en double (Préparation 3.61, § 6). Avant : page d'une course, toucher la date ajoute la course à l'agenda (Objectif 1.38, § 3.4, n° 34 ; contrôle « pageCourse »). Avant : page d'une course plus sobre, trois onglets (Course, Parcours, Logistique), des cases sans cadre, « Modifier la course » montre les crayons, libellés en casse normale sur cette page seulement, à l'essai (Objectif 1.37, § 3.4, n° 111 à 113, design 1.10 ; contrôles « pageCourse », « zonesCourse », « fiche » ; dans les contrôles, `volet(p, 'parcours')` montre un onglet, `ouvrirZone(p, z)` ouvre une zone, `casesCourse(p)` lit les cases). Avant : une proposition de l'IA restée en attente repasse les garde-fous avant d'être écrite, aucune course recopiée en séance (Préparation 3.60, § 6 ; contrôle « preparationIA » ; `proposer-seances` collée). Avant : première connexion Strava sur 12 mois, import de l'export facultatif et son usage au menu « Plus » (Connexion Strava 0.18, § 2 et 4 ; contrôles « strava » et « stravaMeilleurs » ; `strava-synchro` collée, n° 44). Avant : la synchronisation Strava reprend les séances des 30 derniers jours absentes du site, et part de la dernière séance de l'archive (Connexion Strava 0.17, § 4 ; contrôle « strava »). Avant : page d'une course, un crayon par zone qui se modifie à sa place, menu « ⋯ », noms de champs et lignes d'aide (Objectif 1.36, § 3.4, n° 107 à 110, § 3.7 et 3.8 ; contrôle « zonesCourse » ; dans les contrôles, `toutModifier(p)` ouvre la fiche entière). Avant : « Importer un tracé » (Proposer un objectif) et « Écrire moi-même » (page d'une course) en boutons secondaires (Objectif 1.35, F64 et n° 92 ; contrôles « proposer-objectif » et « pageCourse »). Avant : aucune séance de l'IA un jour passé, semaine entamée sans cible de volume, graphique de Mon plan en briques en km-effort (Préparation 3.59, § 5.1 bis et 6 ; contrôle « preparationJours » ; `proposer-seances` collée). Avant : la synchronisation Strava complète les meilleurs temps manquants des 7 derniers mois (Connexion Strava 0.16, § 4 ; contrôles « strava » et « stravaMeilleurs » ; `strava-synchro` collée, essai réel concluant, n° 44). Avant : temps estimés, un effort rapide confirmé par une autre distance de sa séance n'est plus écarté (Mes stats 0.22, § 3.2.1 ; contrôle « stats »). Avant : « Courses courues » à déplier en tête du chemin de Ma saison (Objectif 1.33, § 3.1, n° 103 à 106 ; contrôle « cheminCouru »). Avant : « Mon PPS » en carte dans En un coup d'œil, anneau du temps qui reste et QR code (Spécification générale 0.79, § 5 bis, n° 50 et 51 ; contrôles « licence » et « carteLicence »). Avant : pied de page au téléphone, ses deux lignes rapprochées (contrôle « zonesTactiles »). Avant : politique de confidentialité, tous les services appelés et ce que chacun reçoit (Spécification générale 0.77, § 11 ter ; contrôle « outilsServices » : un nouveau service appelé s'y ajoute). Avant : état de Strava lu une seule fois à l'ouverture (Connexion Strava 0.14 ; contrôles « ouverture » et « strava ») ; Mes stats refaite en quatre cadres (Mes stats 0.21, design 1.5 ; audit n° 2, lot 10) : phrase calculée sans IA, analyse dépliable et « Mettre à jour », « Mois par mois », « Repères d'entraînement » (contrôle « stats ») ; page d'une course sans « Pourquoi cette course » (Objectif 1.32) ; Licence ou PPS, lot 2, la carte en image (Mon profil 0.24, § 2.1 ; contrôle « carteLicence ») ; audit n° 2, lots 8 et 9 : page vide commune (`mrtVide`), 44 px à toucher (`mrt-zone`) (contrôles « pagesVides », « guideReplie », « zonesTactiles », « retouches »).
- En suspens : code Strava d'Hybrid Racing, inconnu ; droits RGPD (`docs/todo.md`, n° 6).
- Prochaine étape : audit du plan (n° 46, `docs/audit/plan-preparation.md`) : bilan réel fait (§ 5), lot 6 fait, puis lots 1, 4, 7, 3, 2, 8, 5 ; audit n° 2 (`docs/audit/inventaire-2.md`) : essais réels des n° 41, 2, 39 et 37 ; FC et plan (n° 22).
