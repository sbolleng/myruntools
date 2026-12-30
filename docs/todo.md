# À faire

Version 3.41 · 30 décembre 2026 · [Retour au sommaire](README.md) · Page d'une course, « Modifier la course » (n° 2) : à essayer.

Tout ce qui reste à faire. Une ligne finie disparaît : son histoire est dans le [journal](journal.md). Les numéros ne changent jamais (le sommaire, CLAUDE.md et le journal y renvoient) ; une nouvelle ligne prend le numéro suivant (prochain : 55). Le sommaire reprend « En ce moment » ([Prochaines étapes](README.md#prochaines-étapes)) : les tenir alignés.

**Un essai** se range dans « À essayer », jamais dans un chantier ; concluant, sa ligne disparaît.

**Qui agit** : **À toi** (un essai, un choix, une information à me donner) · **À moi** (à construire ou à écrire) · **En attente** (d'un fichier, d'un tiers, de l'usage).

## En ce moment

Dans l'ordre :

1. Les essais, réunis dans [À essayer](#à-essayer) (n° 22, 53, 54, 52, 51, 46, 14, 41, 39, 2 et 48 d'abord) · **À toi**
2. n° 33 · Vidéo de présentation · **À toi** (décider)
3. n° 12 · Logistique : la remplir pour une vraie course, avec les listes de matériel · **À toi**
4. n° 1 · Mon plan : ajouter le renforcement · **À moi**

## À essayer

Tout est construit et en ligne ; il manque l'usage réel. **À toi**, sauf mention contraire. Dis-moi ce qui cloche, ou « concluant ».

**Mon plan**

- [ ] **n° 22 · Mon plan et la fréquence cardiaque** · **À toi** : ouvrir une séance facile, un Seuil et une séance faite, et regarder si les battements et la phrase te parlent ; voir si Mon profil (Santé) propose une FC max vue par Strava ([Préparation](module-preparation-specification.md), § 5.7). Les battements déjà écrits par l'IA dans une description y restent jusqu'à la prochaine mise à jour du plan. Fonctions collées le 30 décembre.
- [ ] **n° 46 · Le plan se met-il à jour ?** Les huit lots de l'[audit du plan](audit/plan-preparation.md) sont faits ; le bilan du 27 décembre a montré toutes les mises à jour refusées depuis le 25, corrigé (Préparation 3.73). Après quelques jours d'usage, relancer le bilan (`supabase/bilan-plan.sql`) et me donner les résultats.
- [ ] **n° 50 · Mon plan propose l'IA** : l'encadré « Ton plan n'est plus à jour » après un changement de Mon profil ou d'une course, « Plus tard » puis le menu ⋯, « Réviser 4 semaines » (Préparation 3.74, § 5.1 bis, n° 43).
- [ ] **n° 46 · Une course reçue de Strava le jour d'une séance prévue** : « Est-ce cette séance Strava ? », puis l'effort noté et « Analyser avec l'IA » au toucher (Préparation 3.71 et 3.72).
- [ ] **n° 41 · Un plan construit avec le nouveau parcours** : engagement, plus gros volume, durées maximum, but en trail, test de 6 min, semaine 1 au récapitulatif.
- [ ] **n° 39 · Un « Me maintenir en forme » et un plan de course sur route** (Ton but).
- [ ] **n° 1 · Ma semaine** : « Annuler » et « Enregistrer » en haut ; avec 7 sorties et les 7 jours cochés, l'IA n'en propose que 4 : faut-il changer la consigne « au plus N » en « vise N, au plus N » ?

**Objectif (page d'une course)**

- [ ] **n° 2 · « Modifier la course »** : trouver du premier coup le parcours, la logistique et l'inscription ; importer un tracé : la page s'ouvre sur Parcours, et le volet Course le montre en petit (Objectif 1.53, § 3.4, n° 120 à 122).
- [ ] **n° 53 · L'avis du coach** · **À toi** : évolution 080 et fonction `proposer-seances` collées le 30 décembre ; « Refaire avec l'IA » sous un bilan déjà écrit, et « Analyser avec l'IA » sur une séance ; essayer un autre ton (Objectif 1.50, § 3.8, C42 ; Préparation 3.77, § 5.5, n° 71). S'il te plaît, le même avis pourra venir dans Mes stats.
- [ ] **n° 52 · Adapter ma semaine** : « Adapter ma semaine » (vue Semaine ou Mon plan), « Garder l'actuelle » et « Remplacer » (Préparation 3.76, § 5.6).
- [ ] **n° 54 · Une stratégie mieux informée** · **À toi** : sur une course à venir, « Refaire avec l'IA » : le bilan compare-t-il l'objectif au temps réaliste, les barrières et tes quantités par heure sont-elles reprises, le bloc « Météo » n'est-il là que s'il sert ? À une semaine d'une course : la phrase sous le titre de la stratégie et « Adapter ma stratégie » sous la météo (Objectif 1.51, § 3.10 et 3.11, n° 118 et 119). Fonction collée le 30 décembre.
- [ ] **n° 52 · Passages du mode course** : à la prochaine course, toucher chaque tronçon fini, puis vérifier que le bilan en parle (Objectif 1.49, § 3.11).
- [ ] **n° 51 · Une stratégie et son mode course** : une stratégie proposée et « Remplacer » : le mode course doit s'ouvrir complet, sans ligne de mise à jour (Objectif 1.48, § 3.11). Fonction `proposer-strategie` collée le 28 décembre.
- [ ] **n° 2 · Stratégie, de la génération au mode course** : la proposer avec l'IA, la garder ou la retoucher, ouvrir le mode course, puis s'en servir le jour J ([Objectif](module-objectif-specification.md), § 3.10 et 3.11).
- [ ] **n° 2 · Parcours** : D+, points clés, heures de passage, marges sur les barrières, glucides et eau à prévoir, comparés à une vraie course (§ 3.4, n° 78 à 101).
- [ ] **n° 2 · GPX sur la montre** : les ravitaillements s'y voient (n° 94).
- [ ] **n° 2 · Proposer un objectif** : comparer les trois temps à une vraie course ; j'ajuste ensuite les écarts (+ 10 % et − 5 % en trail, + 5 % et − 3 % sur route, § 3.12).
- [ ] **n° 2 · Météo dès la ville saisie** : créer une course avec une ville, sa météo est là aussitôt ; toucher le nuage : meteoblue s'ouvre sur la ville, plus sur des coordonnées (§ 5.4).
- [ ] **n° 2 · GPX à plusieurs tracés** (toutes les distances d'une épreuve) · **En attente** d'un fichier.

**Mes outils**

- [ ] **n° 14 · Mes outils** : l'ajouter (Mon profil et réglages, Modules), choisir ta ville, comparer l'allure proposée à une vraie sortie par temps chaud ; les zones et la VO2 max, face à ta montre ([spécification](module-outils-specification.md)).

**Calendrier et Logistique**

- [ ] **n° 4 · Calendrier** : ajout d'une séance, case « faite », « Régler les phases ».
- [ ] **n° 4 · Fonds de phase** (Mois, Semaine) : lisibles à l'usage, surtout sur fond blanc ?
- [ ] **n° 12 · Logistique** : la remplir pour une vraie course.
- [ ] **n° 26 · Listes de matériel** : en créer deux ou trois dans Mon profil (« Mon matériel »), ou depuis une course déjà remplie, puis les combiner sur une autre avec « Listes » ([Logistique](module-logistique-specification.md), § 3.5). Évolution 079 collée le 28 décembre.

**Strava**

- [ ] **n° 37 et 44 · Au prochain import d'un export** (Mes stats), sans urgence : les autres sports arrivent-ils ? Sinon, me donner l'intitulé de la colonne « type » d'une ligne qui manque. Les meilleurs temps aussi ? Sinon, l'extension des fichiers du dossier `activities/` et l'intitulé de la colonne du fichier dans `activities.csv`.
- [ ] **n° 37 · Hybrid Racing**, sans urgence : code Strava inconnu, une telle activité est ignorée ; me le dire le jour où tu en enregistres une.
- [ ] **n° 34 · « Déconnecter »** (Mon profil, menu « Plus » de Strava) · **En attente** qu'un coureur se déconnecte (pas de compte de test ; contrôlé au banc) : les séances reçues de Strava sont effacées, le réalisé des séances associées disparaît, les séances saisies à la main restent intactes ; puis se reconnecter.

**Comptes et e-mails**

- [ ] **n° 72 · Sondage du nom** · **À toi** : coller l'évolution 082, répondre une fois pour essayer, lire les résultats (`supabase/resultats-sondage-nom.sql`), puis partager `sondage-nom.html` ([Spécification générale](specification-generale.md), § 11 quinquies). Nom choisi : retirer la page et la table.
- [ ] **n° 48 · E-mails au logo** : recoller dans Supabase (Authentication → Emails) les deux modèles de `supabase/emails/` (Confirm signup, Reset password), puis s'envoyer un « Mot de passe oublié ? ».
- [ ] **n° 6 · Supprimer mon compte** · **À toi**, dans cet ordre : 1. coller l'évolution 081 (éditeur SQL) ; 2. créer la fonction `supprimer-compte` (Edge Functions, aucun nouveau secret) et y coller son code ; 3. créer un **compte jetable** (jamais le tien), y ajouter une course confirmée à venir avec un GPX et une carte de licence, puis Mon profil, Réglages, Compte, « Supprimer mon compte ». Attendu : « Ton compte est supprimé. », le compte absent d'Authentication → Users, la reconnexion refusée, aucun fichier resté ([Préférences](module-preferences-specification.md), § 6). Pour les fichiers, dans l'éditeur SQL (lecture seule) : `fichiers_sans_compte` doit être à 0 sur les deux lignes.

  ```sql
  select b as stockage, count(o.name) as fichiers, count(o.name) filter (where u.id is null) as fichiers_sans_compte
  from unnest(array['traces', 'licences']) as b
  left join storage.objects o on o.bucket_id = b
  left join auth.users u on u.id::text = split_part(o.name, '/', 1)
  group by b;
  ```

- [ ] **n° 6 · Compte non pilote** : le message « Réservé aux comptes pilotes pour l'instant. » (Mon plan).
- [ ] **n° 36 · Ergonomie** : les deux [audits](audit/inventaire-2.md) sont terminés, leurs lots en ligne ; me dire ce qui coince encore à l'usage.

## Chantiers, par module

### L'IA, partout

- [ ] **n° 50 · Où proposer l'IA** · **À toi** (choisir les lettres à construire, A à D et H sont faites) · règle du 27 déc. : toujours une proposition, tout compte dans la jauge ([Préférences](module-preferences-specification.md), § 6 bis)
  - **Nouveaux usages** : (E) matériel obligatoire lu dans le règlement, à cocher dans la Logistique (n° 12) ; (F) nutrition, « Décris ton repas » : les aliments et les quantités proposés, validés par le coureur ; (G) nutrition, idées de repas d'après ce qui reste du jour, la séance du lendemain et les favoris ; (I) questions sur la stratégie et sur l'analyse de Mes stats ; (J) bilan de la semaine dans En un coup d'œil.
  - **Sans IA, le calcul suffit** : besoin du jour, « Proposer un objectif », temps estimés, avis sur une course ; et pas de course « trouvée » par l'IA, elle pourrait en inventer.

### Mon plan (Préparation)

- [ ] **n° 1 · Renforcement dans Mon plan** · **À moi** · [Préparation](module-preparation-specification.md)
  - Section Renforcement de Ma semaine dans le parcours, séances de renforcement dans le plan (voir aussi n° 13).
  - À vérifier : les durées minimum par format sur les pages entières (seuls des extraits lus).
  - Règles de la préparatoire avant un ultra (trail de 60 à 129 km, et 130 km ou plus) · **À moi** (me les trouver) ; en attendant, Plaisir. Piste à vérifier : une course d'environ 50 km 6 à 8 semaines avant un 100 km, ou une sortie de 40 à 60 km avant un premier 100 km (Run-Motion).
  - Plus tard : abonnement pour l'ouverture à tous ; vidéo tutoriel.
  - Idées : **Construire mon plan pas à pas** (d'après Kiprun : l'Objectif, le chrono visé, le coureur, la semaine, puis une synthèse « Plan de 16 semaines · J-112 », « C'est parti ») ; **visite guidée** à la première ouverture (bulles « Précédent », « Suivant », « C'est parti ! ») ; recommandation dans une voix de coach qui accompagne son équipe.
- [ ] **n° 41 et 39 · Sources à relire** · **À toi** (me donner les pages, jamais versionnées) : Koop et Daniels d'abord, puis Mujika et l'essai de 2022 ; lus jusqu'ici par les résultats de recherche seulement. Construit : [Préparation](module-preparation-specification.md), § 2.1, § 4.2 à 4.4, § 5.0 bis.
  - Plus tard · **À moi** : le Calendrier ne colore pas les semaines d'Allègement du maintien (il ne lit pas Mon profil).
- [ ] **n° 13 · Renforcement musculaire** · **À toi** (décider) : un module dédié, ou intégré à Mon profil ou à Mon plan ?

### Objectif (page d'une course)

- [ ] **n° 2 · Objectif, à construire** · **À moi** · [Objectif](module-objectif-specification.md) · dans l'ordre :
  - **Retrait des dossards** : lieu, jours et horaires, pièces à présenter, en champs propres (aujourd'hui dans les Notes de la Logistique).
  - **« Cap sur… » depuis la page d'une course** : choisir là la course affichée en haut du site (aujourd'hui dans les Réglages seulement).
  - **Règlement de la course** (lecture par l'IA : n° 50, E) : ranger son fichier avec la course et le relire depuis la page.
  - Plus tard, chacun décidé à son tour : badges UTMB, suivi en course.
- [ ] **n° 2 · Outil de stratégie de RunMotion** · **À toi** : dire ce qu'il calcule, comment l'obtenir, où le placer (page de la course ou Mes outils, n° 14). Pas de recopie du code ni des données d'un tiers sans son accord.
- [ ] **n° 28 · Stratégie en fond d'écran** · **À toi** (préciser « + pages ») : un fond d'écran de téléphone qui porte la stratégie, pour le jour J ; lien avec le mode course ; plan de page d'abord, demander avant toute image.

### Mon palmarès

### Les courses (courses à surveiller, catalogue)

- [ ] **n° 3 · Courses à surveiller** · [spécification](module-courses-a-surveiller-specification.md)
  - **Dupliquer une course pour l'année suivante** · **À toi** (à rediscuter) : copie À surveiller un an plus tard, sans résultat, dossard ni ouverture ; recopier le tracé GPX ?
  - Plus tard : index UTMB.
- [ ] **n° 9 · Catalogue des courses**
  - Un catalogue partagé (une course saisie sert aux suivants, recherche, doublons) · **À moi** ; puis demander un partenariat d'accès aux données à Le Sportif, puis à Finishers · **À toi**. Pas de récupération automatique de leurs pages (conditions d'utilisation, droit des bases de données).
- [ ] **n° 27 · Agent qui surveille les ouvertures de dossards** · **À toi** (cadrer) : source de l'information, fréquence, forme de l'alerte ; lien avec la date d'ouverture déjà saisie et le catalogue (n° 9).

### Calendrier

- [ ] **n° 4 · Calendrier** · [Calendrier](module-calendrier-specification.md)
  - **Semaine de récupération après la course** (décidée, § 5.1) : case facultative par course dans « Paramétrer le plan » ; évolution de la base, frise, jeu d'essai · **À moi**.
  - **Durées de prépa par format** à me fournir pour Trail découverte, Course en heure, Marche, Fast hiking, Triathlon · **À toi**.
  - Idée : la frise de Mon plan comme vue du Calendrier (« Frise » dans le menu « Vue ») · **À toi** (décider).

### Nutrition

- [ ] **n° 15 · Nutrition** · [Nutrition](module-nutrition-specification.md)
  - **Vue Semaine** : le besoin et les apports sur sept jours, la dépense du sport répartie sur les jours ; plan de page à proposer · **À moi**.
  - **Ciqual** : aliments génériques, dont les plats simples (œuf au plat) ; le site de l'ANSES était en maintenance, à réessayer · **À moi**.
  - Dépense du sport venue de Strava ; repères glucides et eau par heure partagés avec la stratégie de course (n° 2) · **À moi**.
- [ ] **n° 16 · Partenariat nutrition** : contacter la nutritionniste · **À toi**.

### Logistique et matériel

- [ ] **n° 12 · Logistique** · **À toi** (à travailler) · [Logistique](module-logistique-specification.md)
  - Ensuite · **À moi** : message nutrition, liste du règlement lue par l'IA.
- [ ] **n° 11 · Matériel** : usure des chaussures (kilomètres) par le Palmarès et Strava · **À moi**.

### Connexion Strava

Au-delà de 10 coureurs connectés, faire valider l'application par Strava (n° 34, voir Points de vigilance).

- [ ] **n° 45 · Plus de 1 000 séances ou activités** · **À moi**, sans urgence : Supabase rend 1 000 lignes au plus par lecture ; Mes stats, « Proposer un objectif » et la recherche des doublons à l'import de l'export et l'effacement à la déconnexion lisent tout d'un coup. À lire par pages avant l'ouverture à des coureurs au long historique.

### Mon profil et Préférences

- [ ] **n° 7 · Changer son adresse e-mail** dans les Préférences (bloc Compte), avec confirmation envoyée à la nouvelle adresse · **À moi**.
- [ ] **n° 8 · Refonte des Préférences** : s'inspirer d'Oleno et de Babelio ; plan de page d'abord · **À moi**.

### Guide

- [ ] **n° 20 · Guide** · [Guide](module-guide-specification.md) : me trouver les liens des deux sources de nutrition, de la formule de Black et al. (métabolisme de base) et de l'équation de course de l'ACSM, et ceux du temps à viser (Riegel, 1981 ; règle du km-effort de l'ITRA) ; citées sans lien d'ici là · **À moi**.

## Chantiers transverses

- [ ] **n° 6 · Ouverture à tous, suites**
  - **Surveiller** les premiers comptes (Authentication → Users) et les limites d'envoi d'e-mails (Resend, Rate Limits) · **À toi**.
  - Plus tard : alerte par e-mail à l'administrateur quand l'IA est en panne ; abonnement ; un compte supprimé puis recréé repart avec un budget d'IA neuf. L'IA s'ouvre à tous avec un budget par compte (secrets `BUDGET_IA` et `IA_OUVERTE`, [Préférences](module-preferences-specification.md), § 6 bis).
- [ ] **n° 35 · Retirer la mention « version bêta »** · **À toi** (décider quand) · [spécification générale](specification-generale.md), § 11 quater ; proposé : une fois concluants les essais des n° 41, 39, 37 et 34, et la suppression du compte essayée (n° 6).
- [ ] **n° 33 · Vidéo de présentation, puis diffusion** · **À toi** (décider) : la publier sur LinkedIn, le site et Strava ; faire connaître le site (lien dans chaque publication, page d'accueil publique ?). Avant toute production : durée, écrans montrés, sous-titres, à confirmer ; compte d'essai et données fictives seulement.

## Idées de modules

Sans jalon, à décider le moment venu.

- [ ] **n° 14 · Mes outils, la suite** (ancienne « Calculatrice ») : les autres calculs (allure, temps de passage, VMA, km-effort, pente, ravitaillement) et la chaleur sur la page d'un marathon ; [spécification](module-outils-specification.md), § 6. Un à la fois, selon l'usage · **À toi** (choisir)
- [ ] **n° 18 · Un profil piste ?** · **À toi** (décider).

## Veille

- [ ] **n° 29 · RunIQ** (vu dans un magazine) : prédit le temps de course à partir du GPX, du dénivelé, de la météo et de l'entraînement (temps par segment, affiné après chaque sortie), avec stratégies de course et de nutrition ; à comparer avec la stratégie d'Objectif et Nutrition.
- [ ] **n° 30 · MomenGo** (vu dans un magazine) : météo des activités de plein air (score sur 10, meilleurs créneaux, pluie, vent, température, UV, humidité des sols, pollen) ; à comparer avec la météo de la page d'une course.

## Principes

- **n° 31 · Un outil simple, tout du bout des doigts** : ce que l'utilisateur veut faire se fait en quelques touchers, sans chercher ; Claude fait le reste. Critère de toute retouche d'ergonomie.

## Points de vigilance

Les risques connus et acceptés, en clair : ce qui pourrait mal tourner, et ce qu'on ferait alors.

- **Strava et l'IA** (18 déc. 2026) : les règles de Strava demandent son accord écrit avant d'envoyer ses données à une IA. On les envoie quand même, pour que l'analyse d'une séance tienne compte de ce que tu as vraiment couru (durée, distance, dénivelé, fréquence cardiaque). Elles ne servent qu'à rédiger tes analyses, jamais à entraîner une IA. Si Strava le découvre, il peut couper l'accès du site : la connexion ne marcherait plus, ce qui en vient serait effacé, le reste du site continuerait. Pour se remettre en règle : une seule règle à remettre dans le code (Connexion Strava, § 7), ou obtenir l'accord écrit de Strava.
- **Garder les séances reçues de Strava** (12 déc. 2026) : les règles de Strava limitent leur conservation à 7 jours ; on les garde, comme d'autres applications d'entraînement. Même conséquence possible : accès coupé, données reçues effacées (Connexion Strava, § 7).
- **Données de santé envoyées à l'IA** (18 déc. 2026) : douleurs, blessure, fréquence cardiaque et effort perçu partent chez Anthropic (aux États-Unis) pour rédiger les analyses et les séances. Pour la loi européenne sur les données personnelles (RGPD), ce sont des données sensibles. Avec les deux comptes pilotes, c'est gérable ; avant d'ouvrir le site à d'autres : leur accord explicite, une politique de confidentialité à jour, et les droits RGPD (export et suppression du compte depuis le site, construits ; n° 6).
- **Strava limité à 10 coureurs** (18 déc. 2026) : l'application créée chez Strava n'accepte que 10 coureurs connectés. Au-delà, Strava doit l'examiner, et il regardera justement l'usage de l'IA et la conservation des séances (les deux points ci-dessus) : à préparer avant d'ouvrir à plus de monde.
- **Adresse de l'API de Strava** (23 déc. 2026) : Strava la changera début 2027, à une date qu'il doit encore confirmer par e-mail : `https://v3.api.strava.com` au lieu de `https://www.strava.com/api/v3`. L'adresse annoncée en juin (`https://api-v3.strava.com`, au 4 janvier 2027) est abandonnée : ne pas l'utiliser. D'ici là, garder l'adresse actuelle. Le jour où l'ancienne sera coupée, sans ce changement, les séances n'arriveraient plus de Strava. À l'annonce : me transmettre l'e-mail ; changer la ligne `API` de `strava-synchro`, vérifier si les adresses de connexion (`https://www.strava.com/oauth/…`, dans `strava-synchro`, `strava-connexion` et `composants/strava.js`) changent aussi, puis recoller les fonctions.
- **Dépôt public** (18 déc. 2026) : tout le code est visible de tous. Le risque est humain : publier par mégarde une donnée personnelle ou un secret (dans une capture, un fichier d'import, un journal). Les règles sont dans CLAUDE.md : aucune donnée personnelle, aucun secret, scripts d'import jamais versionnés.
- **Mise en pause de la base** (18 déc. 2026) : avec l'offre gratuite de Supabase, une base peu utilisée pendant 7 jours est mise en pause (Supabase prévient par e-mail une semaine avant) ; le site ne marche plus jusqu'à ce qu'on la relance à la main dans le tableau de bord, et au-delà de 90 jours elle ne se relance plus. Aucune sauvegarde automatique non plus. Tant que les pilotes ouvrent le site chaque semaine, le risque est faible. Parade gratuite possible mais non officielle : une petite tâche planifiée qui interroge la base tous les 3 jours. Vraie solution : l'abonnement payant (Pro), jamais mis en pause et sauvegardé chaque jour. En attendant, « Exporter mes données » (Mon profil) sert de sauvegarde personnelle.
- **Modèles d'IA retirés** (18 déc. 2026) : le site demande à l'IA un modèle précis (Sonnet pour les séances, la stratégie et les analyses ; Haiku, plus rapide, pour lire une page de course). Anthropic retire régulièrement ses anciens modèles et prévient au moins 60 jours avant, par e-mail et sur sa page des retraits (platform.claude.com, « Model deprecations »). Le jour du retrait, toutes les fonctions IA tomberaient en panne d'un coup. À l'annonce : me demander de mettre le modèle à jour dans le code, puis recoller les fonctions (ou, en urgence, changer les secrets `MODELE` et `MODELE_LECTURE` dans Supabase, sans toucher au code).

## Questions ouvertes

Aucune question générale ouverte pour l'instant (les questions propres à un module sont dans sa spécification).
