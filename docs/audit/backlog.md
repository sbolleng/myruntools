# Audit · backlog de l'étape 1

18 décembre 2026 · [Inventaire](inventaire.md) · Une ligne par point ; le numéro (B..) est celui des repères roses des [captures annotées](captures/). Aucune solution détaillée : à arbitrer à l'étape 2.

Priorités, dans l'ordre demandé : **P1** mutualiser ce que l'utilisateur doit retrouver partout, ou incohérence visible ; **P2** sobriété, regroupements, contrastes ; **P3** finitions. Effort : S (une retouche), M (un composant ou plusieurs pages), L (regroupement de pages).

| N° | Point | Page | Priorité | Impact | Effort | Capture |
| --- | --- | --- | --- | --- | --- | --- |
| B01 | Ajouter une course : « + Course » sur téléphone, « Ajouter une course » sur ordinateur et dans Premiers pas ; les états vides citent « Ajouter une course » alors que le bouton du téléphone dit « Course » | Ma saison, Les courses, Mon palmarès | P1 | fort | S | [03](captures/03-ma-saison-tel.png), [06](captures/06-les-courses-tel.png), [07](captures/07-les-courses-ordi.png), [08](captures/08-palmares-tel.png), [16](captures/16-palmares-vide-tel.png) |
| B02 | Ajouter un repas, une séance : « Ajouter un repas / une séance » (accueil) contre « + Repas / + Séance » (Ma nutrition), et ordre inversé | En un coup d'œil, Ma nutrition | P1 | fort | S | [01](captures/01-accueil-tel.png), [02](captures/02-nutrition-tel.png) |
| B03 | Séance faite : quatre contrôles (case grise sans libellé, case Accent « FAITE », pastilles Faite / À faire, case en bas de fenêtre) ; case « Inscription » décalée | En un coup d'œil, Ma nutrition, Calendrier, Mon plan, fenêtre d'une séance | P1 | fort | M | [02](captures/02-nutrition-tel.png), [04](captures/04-mon-plan-tel.png), [05](captures/05-calendrier-tel.png), [14](captures/14-fenetre-seance-tel.png) |
| B04 | Deux schémas de fenêtre de saisie : « Annuler » + « Enregistrer » en haut (fiche d'une course) ; croix + « Enregistrer » collé en bas (séance, aliment) | Fiche d'une course, fenêtre d'une séance | P1 | fort | M | [13](captures/13-ajouter-course-tel.png), [14](captures/14-fenetre-seance-tel.png) |
| B05 | Les mêmes courses sur trois pages (Les courses, Ma saison, Mon palmarès), trois boutons d'ajout, cartes presque identiques : regroupement possible | Les courses, Ma saison, Mon palmarès | P1 | fort | L | [06](captures/06-les-courses-tel.png) |
| B06 | « Cette semaine » de Mon plan reprend la vue Semaine du Calendrier : regroupement possible | Mon plan, Calendrier | P2 | moyen | M | [04](captures/04-mon-plan-tel.png) |
| B07 | Compte à rebours : « 26 j » dans Mon plan, « 25 j » dans Ma saison, l'en-tête et la page de la course (Trail du Lac) : Mon plan compte les jours du calendrier (`plan-saison.js`), les autres pages les jours pleins jusqu'à l'heure du départ | Mon plan | P1 | fort | S | [03](captures/03-ma-saison-tel.png), [04](captures/04-mon-plan-tel.png) |
| B08 | Format des temps : « 1:56:05 », « 25:00 » (Mes stats) contre « 01:56:05 » (Palmarès, Mon profil) pour la même course | Mes stats | P2 | moyen | S | [09](captures/09-mes-stats-tel.png), [10](captures/10-mon-profil-tel.png) |
| B09 | Format des dates : « Mardi 20 octobre » (Ma nutrition) contre « mar. 20 oct. » (accueil) | Ma nutrition | P3 | faible | S | [01](captures/01-accueil-tel.png), [02](captures/02-nutrition-tel.png) |
| B10 | Phase du jour : « Phase · Entraînement » (Ma nutrition) contre « Développement » (Calendrier, Mon plan) le même jour. Correction après lecture du code : la phase de Ma nutrition est la phase **nutritionnelle** (Entraînement, Avant-course, Carbo-loading, Veille de course), pas celle du plan ; la renommer est un choix de vocabulaire, à trancher | Ma nutrition | P2 | moyen | S | [02](captures/02-nutrition-tel.png) |
| B11 | « Objectif » à quatre sens : rôle, temps visé (« OBJECTIF 02:45:00 »), Objectif principal, « Quel est ton objectif ? » | Ma saison, page d'une course, Préférences, Mon plan | P2 | moyen | M | [03](captures/03-ma-saison-tel.png) |
| B12 | Inscription en double (ligne « INSCRIPTION » et section « Inscription ») ; « DATE / HEURE » contre « DATE » ; « Inscription · Inscription ouverte » | Page d'une course, En un coup d'œil | P2 | moyen | S | [12](captures/12-page-course-tel.png), [01](captures/01-accueil-tel.png) |
| B13 | Liens de bloc : « Détail › » contre noms de page (« Calendrier › ») ; titre « Nutrition » contre « Ma nutrition » | En un coup d'œil | P2 | faible | S | [01](captures/01-accueil-tel.png) |
| B14 | Titres de cadre en deux tailles (1 rem : Mon profil, Préférences, Guide ; 0,85 rem ailleurs) ; « À PROPOS DE LA COURSE » en libellé capitales | Mon profil, page d'une course | P2 | moyen | S | [10](captures/10-mon-profil-tel.png), [12](captures/12-page-course-tel.png) |
| B15 | Barres d'outils : Menu « Cartes ▾ », « Semaine ▾ » contre liste native « PÉRIODE » ; « + Course » à droite ou seul à gauche | Les courses, Calendrier, Mes stats, Mon palmarès | P2 | moyen | M | [05](captures/05-calendrier-tel.png), [06](captures/06-les-courses-tel.png), [09](captures/09-mes-stats-tel.png) |
| B16 | Icône « i » à deux sens (Légende au Calendrier, guide dans Mon plan) ; Ma nutrition renvoie au guide par un lien texte | Calendrier, Mon plan | P2 | moyen | S | [04](captures/04-mon-plan-tel.png), [05](captures/05-calendrier-tel.png) |
| B17 | Choix unique : boutons radio du navigateur (Préférences) contre tuiles de choix (Mon profil) | Préférences | P2 | moyen | M | [11](captures/11-preferences-tel.png) |
| B18 | Premiers pas : trois formes (principal, secondaire, lien) pour trois étapes de même rang | En un coup d'œil (compte neuf) | P2 | moyen | S | [15](captures/15-premiers-pas-tel.png) |
| B19 | « Finishers ↗ » en bouton pour un site extérieur ; « + Préparatoire » en lien au lieu d'un bouton secondaire | Les courses, Mon plan | P3 | faible | S | [06](captures/06-les-courses-tel.png), [04](captures/04-mon-plan-tel.png) |
| B20 | Petit rond + en Accent (Calendrier, Mon plan) contre Texte discret (Ma nutrition) | Calendrier, Mon plan | P3 | faible | S | [02](captures/02-nutrition-tel.png), [04](captures/04-mon-plan-tel.png) |
| B21 | « Site officiel ↗ » affiché estompé quand il n'y a pas de lien : lien mort et contraste ≈ 2:1 dans les cinq thèmes | Les courses | P1 | moyen | S | [06](captures/06-les-courses-tel.png) |
| B22 | Contraste de la case du samedi : « SAM. », « ◆ Ouverture des inscriptions » à 3,6 (Bleu, Vert), 3,9 (Blanc), 4,3 (Violet) | Calendrier, Mon plan | P2 | moyen | S | [05](captures/05-calendrier-tel.png) |
| B23 | Contrastes de Blanc et orange sous 4,5 : cartes « Courue », noms de phase, « À renseigner », « Compléter mon profil », jour passé | Les courses, Mon plan, Mon profil, Calendrier | P2 | moyen | S | [19](captures/19-mon-plan-blanc-tel.png) |
| B24 | Les courses sur ordinateur : cartes de 290 px dans 896 px, deux tiers vides | Les courses | P2 | moyen | S | [07](captures/07-les-courses-ordi.png) |
| B25 | Bandeau « Tourne ton téléphone… » permanent, gras, encadré d'Accent | Mon palmarès | P2 | moyen | S | [08](captures/08-palmares-tel.png) |
| B26 | Tableaux coupés sur téléphone : « SÉANCE » (Meilleurs temps), « TYPE » (Résultats) | Mes stats, Mon palmarès | P2 | moyen | M | [08](captures/08-palmares-tel.png), [09](captures/09-mes-stats-tel.png) |
| B27 | Fiche « Ajouter une course » : 16 champs, 5 sections dont « Résultat » pour une course à venir ; « Course » (section) puis « COURSE » (champ) | Fiche d'une course | P2 | fort | M | [13](captures/13-ajouter-course-tel.png) |
| B28 | Zones de toucher sous 44 px : ronds 32, petit rond + 38, engrenage 36, pastilles 32, case « Faite » de Ma nutrition 25 × 33 ; le design vise 32 px : cible à arbitrer | Toutes | P1 | fort | M | [05](captures/05-calendrier-tel.png), [08](captures/08-palmares-tel.png), [12](captures/12-page-course-tel.png) |
| B29 | Case « Inscrit » d'« Aujourd'hui » : zone de toucher réelle 18 × 18 px | En un coup d'œil | P1 | fort | S | [01](captures/01-accueil-tel.png) |
| B30 | « Retour » du navigateur quitte le Calendrier quand la fenêtre d'une séance est ouverte (il ferme bien la fiche d'une course) | Calendrier, Mon plan | P2 | moyen | M | [14](captures/14-fenetre-seance-tel.png) |
| B31 | Palmarès vide : bandeau, tableau vide et graphique vide | Mon palmarès (compte neuf) | P2 | moyen | S | [16](captures/16-palmares-vide-tel.png) |
| B32 | « CADENCE 0 pas/min » alors que le graphique Cadence montre 170 pas/min (données fictives : à confirmer) | Mes stats | P2 | moyen | S | [09](captures/09-mes-stats-tel.png) |
| B33 | Mes stats vide : « Importer » deux fois | Mes stats (compte neuf) | P3 | faible | S | [18](captures/18-mes-stats-vide-tel.png) |
| B34 | Mon plan vide : choix « Me maintenir en forme · Bientôt » non choisissable | Mon plan (compte neuf) | P3 | faible | S | [17](captures/17-mon-plan-vide-tel.png) |
| B35 | Caractères tapés au lieu d'icônes : « › » (« Calculé pour … › »), « ◆ » (Calendrier) | Ma nutrition, Calendrier | P3 | faible | S | [02](captures/02-nutrition-tel.png) |
| B36 | Préférences : vides sous chaque section, 2 722 px de haut sur téléphone | Préférences | P3 | faible | S | [11](captures/11-preferences-tel.png) |
| B37 | Préférences et « Se déconnecter » seulement par l'engrenage, absents de la liste du menu téléphone ; « Se déconnecter » en lien discret | Menu, Préférences | P3 | moyen | S | [20](captures/20-menu-tel.png), [11](captures/11-preferences-tel.png) |
| B38 | Titres : page d'une course (`<title>` nom de la course, `<h1>` « Ma saison ») ; accueil (`<h1>` « Cap sur … ») ; Guide (titre visible en plus de l'onglet) | Page d'une course, En un coup d'œil, Guide | P3 | faible | S | — |
| B39 | Icône d'haltère sur « + Séance » alors que la séance par défaut est de la course à pied | Ma nutrition, En un coup d'œil (ordinateur) | P3 | faible | S | [02](captures/02-nutrition-tel.png) |
| B40 | Lien texte « Fermer » dans l'encart « Remplir depuis la page » (vu dans le code, à confirmer à l'écran) ; « Retour » texte des Mentions légales | Fiche d'une course, Mentions légales | P3 | faible | S | — |
| B41 | Mesures (sexe, naissance, poids, taille, activité) saisissables dans Ma nutrition et dans Mon profil > Moi | Ma nutrition, Mon profil | P3 | faible | M | — |
| B42 | Couleurs des phases hors rôles du thème (exception écrite ou non : à confirmer) | Mon plan, Guide | P3 | faible | S | [19](captures/19-mon-plan-blanc-tel.png) |
| B43 | Champs date au format du navigateur (« mm/dd/yyyy » dans le banc, en anglais) : à confirmer sur un téléphone en français | Fiche, fenêtre d'une séance | P3 | faible | S | [13](captures/13-ajouter-course-tel.png) |
| B44 | Ajouter une séance s'ouvre sur « Faite » depuis l'accueil, sur « À faire » ailleurs (selon la date ? à confirmer) | En un coup d'œil, Calendrier, Ma nutrition | P3 | faible | S | — |
| B45 | « 7 jours › » : bouton en forme de lien de navigation, effet non vérifié (à confirmer) | En un coup d'œil | P3 | faible | S | [01](captures/01-accueil-tel.png) |
| B46 | Réglages dispersés : Mon profil (menu), Préférences (engrenage), « Réglages du plan », « Objectif principal » (Préférences) : regroupement possible | Mon profil, Préférences, Mon plan | P2 | moyen | L | — |
| B47 | Menu : 10 onglets sur ordinateur, trois pages de courses, deux de réglages ; menu d'un compte neuf : Les courses avant Ma saison ; onglets ajoutés à la visite (à confirmer) | Menu | P2 | moyen | M | [20](captures/20-menu-tel.png) |
| B48 | « Progression » nomme deux choses : graphique du Palmarès et section de Mes stats | Mon palmarès, Mes stats | P3 | faible | S | [08](captures/08-palmares-tel.png) |

## Décompte

| Priorité | Points |
| --- | --- |
| P1 | 9 |
| P2 | 22 |
| P3 | 17 |
| Total | 48 |

## Suivi

- **Lot 1 (18 déc. 2026), fait** : B07, B08, B09, B12 (en partie : « Date », « Inscription · » de l'accueil), B13, B14, B21, B22, B23, B33, B34, B36, B39.
- **Trois noms tranchés (18 déc. 2026), faits** : B10 (« Jour d'entraînement », sans « Phase · »), B48 (« Bilan de la période »), titre du bloc d'accueil (« Calories du jour »).
- **Lot 2a (18 déc. 2026), fait** : B01, B02, B18, B19, B20.
- **Lot 2b (18 déc. 2026), fait** : B03, B28, B29, B44.
- **Vu par l'utilisateur (19 déc. 2026), fait** : barre d'ajout de l'accueil alignée sur celle de Ma nutrition (ordre, « + », picto).
- **Lot 2c (19 déc. 2026), fait** : B04, B15, B16, B17, B30, B40 ; écarts E01 à E10 (`ecarts.md`) ; E11 existait déjà. Reste : retour du navigateur pour la feuille d'une course de Mon plan et le mode course.
- **Lot 3 (19 déc. 2026), fait** : B12 (ligne Inscription dépliable), B25, B26 (fondu et flèche au bord du tableau, aussi dans Mes stats), B27 (ajout d'une course : sept champs, « Plus de détails » ; Parcours et D+ visibles, choix de l'utilisateur), B31 (Palmarès vide), B41 (Nutrition ouvre la feuille de Mon profil) ; Les courses vide sans outils.
- **Lot 4a (19 déc. 2026), fait** : B06 (Cette semaine en une ligne ; repères du plan au Calendrier).
- **Lot 4b (19 déc. 2026), fait** : B05 (Les courses fondue dans Ma saison, vues Saison, Toutes, Tableau).
- **Lot 4c (19 déc. 2026), fait** : B37, B46, B47 (Mon profil et Réglages sur une page, hors des onglets ; liste du menu téléphone complétée ; compte neuf à quatre onglets). « Mes données » reste en fin de Le coureur ; l'onglet ajouté le temps de la visite est gardé. **Lot 4 terminé.**
- **Nouveau, vu au lot 1** : « À renseigner » de Mon profil en Vert et rose, 3,6 (Accent sur une case).
