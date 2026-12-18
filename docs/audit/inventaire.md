# Audit · étape 1 : inventaire

18 décembre 2026 · [Backlog](backlog.md) · [Captures annotées](captures/) · Inventaire seul : aucune modification du site.

## 0. Méthode et périmètre

- **Pages parcourues** (téléphone 390 px et ordinateur 1 200 px, thème Bleu et orange) : En un coup d'œil, Ma saison, page d'une course, Les courses, Mon palmarès, Calendrier, Mon plan, Ma nutrition, Mes stats, Guide, Mon profil, Préférences, Connexion ; fenêtres : Ajouter une course, Modifier la course, fenêtre d'une séance, Ajouter une séance (depuis l'accueil, le Calendrier, Ma nutrition), Ajouter un aliment, menu téléphone ; états vides avec un compte neuf.
- **Outils** : `node captures.js` (lancé tel quel : il s'arrête sur la page « filtres », sélecteur `.pv2-btn` introuvable ; les pages suivantes, dont Préférences et Mon profil, ne sont pas photographiées) ; puis un script d'inventaire à part (hors dépôt) sur la base simulée du banc d'essai, enrichie de données fictives (profil complet, deux repas, six séances, Strava connecté), date figée au 20 oct. 2026. Il relève les textes affichés, `<title>`, `<h1>`, menu, boutons, zones de toucher réelles (point par point) et contrastes (opacité comprise).
- **Contrastes** : calculés sur les cinq thèmes, téléphone et ordinateur. Les ratios de 1,27 relevés dans Blanc et orange sont des erreurs de mesure (fond mal détecté), écartées après contrôle à l'écran.
- **Polices** : le script d'inventaire bloque les polices Google (comme le banc) : rendu en police de secours. Les tailles mesurées sont justes, l'aspect des captures annotées diffère légèrement du site.

### Références retenues

| Référence | Pourquoi | Principe retenu comme étalon |
| --- | --- | --- |
| **Ma nutrition** (le site) | Page jugée réussie | Voir ci-dessous |
| **Strava** | Application de référence des coureurs | Une seule action « + » d'ajout, toujours au même endroit ; une seule forme de carte d'activité partout |
| **Garmin Connect** | Tableau de bord « Ma journée » + calendrier | Cartes de résumé identiques, un toucher ouvre le détail ; calendrier unique pour le passé et le plan |
| **Runna** | Plans de course sur téléphone | La semaine du plan est la seule vue des séances ; cocher une séance faite d'un seul geste, même rendu partout |
| **TrainingPeaks** | Plan et réalisé | Un seul code « prévu / fait » sur toutes les vues |

Ces principes viennent de la connaissance générale de ces applications ; ils n'ont **pas été revérifiés en ligne** pendant cet audit (à confirmer si une comparaison écran par écran est voulue).

### Ma nutrition, l'étalon

| Domaine | Ce qu'elle fait bien |
| --- | --- |
| Structure | Deux cadres seulement : « Mardi 20 octobre » (besoin et jauges) puis « Journal du jour ». Du chiffre clé au détail : **2 117 kcal** en tête, en Accent, puis quatre jauges, puis le journal. |
| Boutons | Une action principale (« + Repas ») et une secondaire (« + Séance »), côte à côte ; collées en bas de l'écran sur téléphone, à portée du pouce ; dans le cadre sur ordinateur. Un petit rond + par repas pour ajouter au bon endroit. |
| Navigation | Jour précédent / suivant en ronds de part et d'autre de la date ; le jour suivant est estompé quand il est dans le futur. |
| Textes | Très courts, sans phrase d'explication sur la page : « Reste 1 767 kcal », « Besoin 2 117 kcal ». L'explication est renvoyée à **un seul lien** en bas : « Comment MyRunTools calcule ton besoin ». |
| Libellés | Petites capitales cohérentes (CALORIES, PROTÉINES, PETIT-DÉJ, MIDI, SÉANCES) ; valeurs en Texte, total du repas en libellé à droite. |
| Saisie | Une seule feuille de saisie rapide (Chercher, Récents, Favoris, « + Aliment libre »), croix en haut, bouton collé en bas. |
| Profil incomplet | Seuls les champs manquants, dans un encart « Pour calculer ton besoin », un seul bouton « Enregistrer ». |
| Espacements | Cadres pleine largeur, mêmes marges, un filet entre deux sections. |

Ses propres écarts (reportés dans les tableaux) : case « Faite » de 17 px sans libellé, chevron « › » tapé, date longue « Mardi 20 octobre », icône d'haltère sur « + Séance ».

## 1. Vocabulaire

| Notion | Mots utilisés | Où | Mot recommandé |
| --- | --- | --- | --- |
| Ajouter une course | « + Course » / « Ajouter une course » | « + Course » : Ma saison, Les courses, Mon palmarès sur téléphone ; « Ajouter une course » : les mêmes sur ordinateur, Premiers pas ; les états vides disent « « Ajouter une course » range ici… » alors que le bouton du téléphone affiche « Course » | « Ajouter une course » (ou « + Course » partout, mais pas les deux) — B01 |
| Ajouter un repas, une séance | « Ajouter un repas » / « + Repas » ; « Ajouter une séance » / « + Séance » | En un coup d'œil (séance à gauche, repas à droite) ; Ma nutrition (repas à gauche, séance à droite) | Mêmes mots et même ordre sur les deux pages — B02 |
| Séance faite | case « FAITE » ; case sans libellé ; pastilles « Faite » / « À faire » ; case « Faite » en bas | Calendrier et Mon plan ; En un coup d'œil et Ma nutrition ; Ajouter une séance ; fenêtre d'une séance | « Faite », un seul contrôle — B03 |
| Course / Objectif / Événement | « Objectif » (rôle) ; « OBJECTIF 02:45:00 » (temps visé) ; « Objectif principal » (Préférences) ; « Quel est ton objectif ? » (Mon plan, compte neuf) ; « Événement » (colonne du tableau des Courses, vu dans le code) | Ma saison, page d'une course, Préférences, Mon plan | « Objectif » pour le rôle seul ; « Temps visé » (à arbitrer) pour le chrono — B11 |
| Séance / Sortie / Entraînement | « Séance » partout ✔ ; « Sortie longue » (type) ✔ ; « Phase · Entraînement » (Ma nutrition) alors que le Calendrier dit « Développement » le même jour ; « Allures d'entraînement », « Terrains d'entraînement » | Ma nutrition, Mes stats, Mon profil | « Séance » ✔ ; à confirmer : la phase de Ma nutrition est la phase nutritionnelle, pas celle du plan (vu dans le code au lot 1) — B10 |
| Renforcement / Musculation | « Renforcement » partout ✔ ; aucune « Musculation » à l'écran ; mais icône d'haltère sur « + Séance » | Ma nutrition, En un coup d'œil (ordinateur) | « Renforcement » ✔ ; icône neutre pour une séance — B39 |
| Fiche / Page / Feuille de route | « Modifier la course », « Ajouter une course » (titre de la fiche) ; « Page d'une course » ; « Remplir depuis la page de la course » ; aucune « Feuille de route » à l'écran ✔ | Fiche, page d'une course | ✔ conforme au glossaire |
| Préférences / Réglages | « Préférences » (engrenage) ✔ ; « Réglages du plan » (Mon plan) | Mon plan | ✔ (deux notions distinctes) ; voir regroupement des réglages — B46 |
| Valider / Enregistrer | « Enregistrer » partout ✔ ; aucun « Valider » ni « Sauvegarder » | Toutes les fenêtres | ✔ |
| Supprimer / Retirer / Effacer | « Supprimer la course », « Supprimer la séance », « Supprimer » (aliment) ; « Retirer du plan », « Retirer de la course » (matos), « Retirer » (partage) ; aucun « Effacer » ✔ | Fiche, fenêtre d'une séance, feuille d'un aliment, Mon plan, Logistique, Préférences | ✔ conforme au glossaire |
| Fermer / Retour / Annuler | Croix « Fermer » (rond) ; « Annuler » en texte en haut de la fiche d'une course ; « Retour » (lien des Mentions légales) ; « Fermer » en lien texte dans l'encart « Remplir depuis la page » (vu dans le code, `fiche-course.js`, pas à l'écran : à confirmer) | Fiche, fenêtres, Mentions légales | Croix pour fermer, « Annuler » seulement dans une saisie — B04, B40 |
| Inscription | « INSCRIPTION » (ligne) et « Inscription » (section repliable) sur la même page ; « Inscription · Inscription ouverte » | Page d'une course ; En un coup d'œil | Un seul endroit — B12 |
| Date et heure | « DATE / HEURE » ; « DATE » | Page d'une course ; cartes | « DATE » — B12 |
| Liens de bloc | « Calendrier › », « 7 jours › », « Détail › », « Dernière course › » ; titre « Nutrition » | En un coup d'œil | Nom de la page d'arrivée (« Ma nutrition › ») — B13 |
| Progression | « Progression » = graphique du Palmarès ; « Progression » = section de Mes stats (volume, D+, cadence) | Mon palmarès, Mes stats | Deux noms distincts — B48 |
| Majuscules des dates | « Mardi 20 octobre » ; « mar. 20 oct. » | Ma nutrition ; En un coup d'œil | « mar. 20 oct. » (règle Formats) — B09 |
| Format des temps | « 1:56:05 », « 25:00 », « 5:00 » ; « 01:56:05 » | Mes stats ; Mon palmarès, Mon profil (même semi) | « 01:56:05 » (règle Formats) — B08 |
| Flèches tapées | « › » tapé ; « ◆ » tapé | Ma nutrition (« Calculé pour H · 70 kg · 175 cm · peu actif › ») ; Calendrier (« ◆ Ouverture des inscriptions ») | Icône dessinée (glossaire) — B35 |
| Capitales | « À PROPOS DE LA COURSE » en capitales, les autres titres repliables en casse normale | Page d'une course | Casse normale — B14 |
| Ponctuation des boutons | Pas de « … » ni de point dans les boutons ✔ ; « Choisis… » dans une liste (Ma nutrition) ✔ | — | ✔ |

## 2. Design

| Écart | Où | Constat | Règle commune |
| --- | --- | --- | --- |
| Deux schémas de fenêtre de saisie | Fiche d'une course / fenêtre d'une séance, feuilles de Ma nutrition | Fiche : « Annuler » à gauche et « Enregistrer » à droite, en haut. Séance et aliment : croix en haut, « Enregistrer » collé en bas sur toute la largeur | Design § 1 l'admet, mais l'utilisateur voit deux gestes pour la même action — B04 |
| Case « Faite » | En un coup d'œil, Ma nutrition, Calendrier, Mon plan, fenêtre d'une séance | Case grise de 17 px sans libellé (accueil, Nutrition) ; case remplie d'Accent avec libellé « FAITE » (Calendrier, Mon plan) ; case en bas de la fenêtre ; pastilles à la création. Sur l'accueil, la case de la ligne « Inscription » est décalée de 7 px à gauche de celle de la séance | `mrt-coche` unique — B03 |
| Titres de cadre en deux tailles | Mon profil, Préférences, Guide, noms des cartes de Ma saison : 1 rem ; En un coup d'œil, Mes stats, Mon palmarès, Ma nutrition, page d'une course : 0,85 rem | Les titres repliables de Mon profil (« Moi », « Mon niveau »…) sont à 1 rem | Titre repliable 0,85 rem (§ 3) — B14 |
| Repliable en libellé | Page d'une course | « À PROPOS DE LA COURSE » : 0,7 rem, capitales ; « Inscription », « Parcours »… : 0,85 rem, 600 | Exception écrite (§ 1), mais deux styles côte à côte — B14 |
| Barres d'outils | Les courses, Mon palmarès, Calendrier, Mes stats | Choix de vue : bouton Menu « Cartes ▾ », « Semaine ▾ » ; mais liste native « PÉRIODE [12 mois] » dans Mes stats. « + Course » à droite (Ma saison, Palmarès) ou seul sur sa ligne à gauche (Les courses, téléphone) | Bouton Menu (§ 11) ; une place fixe pour l'ajout — B15 |
| Icône « i » à deux sens | Calendrier, Mon plan | Calendrier : « Légende » ; Mon plan : « Comment MyRunTools construit ton plan » ; Ma nutrition fait la même chose avec un lien texte en bas | Une icône, un sens — B16 |
| Choix uniques | Préférences, Mon profil | Préférences : boutons radio du navigateur (Thème, Ton des textes) ; Mon profil : tuiles de choix | Tuiles de choix (§ 1) — B17 |
| Trois formes pour trois étapes | Premiers pas (compte neuf) | « Compléter » (principal), « Ajouter une course » (secondaire), « Connecter Strava › » (lien) | Même forme pour des actions de même rang — B18 |
| Lien en forme de bouton | Les courses | « Finishers ↗ » : bouton à contour avec logo, vers un site extérieur | Lien ↗ (§ 11) — B19 |
| Bouton en forme de lien | Mon plan | « + Préparatoire » : lien souligné | § 11 le classe en Secondaire — B19 |
| Petit rond + | Calendrier, Mon plan / Ma nutrition | Accent (jaune) / Texte discret (gris) | Texte discret (§ 11) — B20 |
| Contraste : lien estompé | Les courses, cinq thèmes | « Site officiel » affiché estompé quand la course n'a pas de lien : 2,05 (Bleu), 2,12 (Vert), 2,04 (Violet), 1,68 (Blanc), 1,98 (Noir) | 4,5 (AA) ; ou ne pas l'afficher — B21 |
| Contraste : week-end du Calendrier | Calendrier (et cases de Mon plan) | « SAM. » et « ◆ Ouverture des inscriptions · Corrida de Noël » sur la case du samedi : 3,58 (Bleu), 3,56 (Vert), 4,29 (Violet), 3,92 (Blanc) ; Noir et orange passe | 4,5 — B22 |
| Contraste : Blanc et orange | Les courses, Mon plan, Mon profil, Calendrier | Cartes « Courue » 3,74 ; noms de phase de la frise 3,7 à 4,3 ; « À renseigner » 3,71 ; « Compléter mon profil » 3,78 ; numéro d'un jour passé 3,78 | 4,5 — B23 |
| Couleurs hors thème | Frise de Mon plan, Guide | Phases en violet, vert, jaune, rose, propres à la frise | « Toute couleur par un rôle » (§ 1) ; peut-être une exception écrite dans la spécification du Calendrier : à confirmer — B42 |
| Largeur perdue | Les courses, ordinateur | Cartes d'environ 290 px dans une colonne de 896 px : deux tiers vides | — B24 |
| Bandeau permanent | Mon palmarès, téléphone | « Tourne ton téléphone pour voir toutes les colonnes. » : gras, cadre Accent, toujours affiché, même sans aucune course | Sobriété — B25 |
| Tableaux coupés | Mes stats, Mon palmarès (téléphone) | Colonne « SÉANCE » coupée (« Endu… ») ; colonne « TYPE » coupée (« Course s… ») | — B26 |
| Vides | Préférences | Environ 90 px vides sous chaque section ; page de 2 722 px de haut sur téléphone | — B36 |
| Champs date | Fiche, fenêtre d'une séance | « mm/dd/yyyy », « 10/20/2026 » : format du navigateur du banc (anglais) ; sur un téléphone en français, à confirmer | — B43 |
| Conforme | Toutes les pages | Échelle de tailles respectée (relevé : 0,65 / 0,7 / 0,75 / 0,8 / 0,85 / 1 / 1,4–2 rem) ; un seul bouton principal par écran ; « Supprimer … » seul en fin de fenêtre ; menu et en-tête identiques | ✔ |

## 3. Ergonomie

### Clics pour les tâches courantes (parcourus réellement)

| Tâche | Téléphone | Ordinateur | Chemin |
| --- | --- | --- | --- |
| Voir la prochaine course | 1 | 1 | En un coup d'œil → carte « Prochaine course » (s'ouvre par-dessus, croix pour revenir) |
| Voir une autre course, depuis une autre page | 3 | 2 | Menu ▾ → Ma saison → nom de la course |
| Ajouter une course (ouvrir la fiche) | 3 (1 pour un compte neuf) | 2 | Menu ▾ → Ma saison → « + Course » ; puis 5 champs obligatoires (Course, Date, Type, Format, Distance) et « Enregistrer » ; aucune entrée depuis En un coup d'œil une fois la première course saisie |
| Marquer une séance faite | 1 | 1 | Case de la séance dans « Aujourd'hui » ; enregistrée aussitôt, sans confirmation (réversible : juste) |
| Consulter le besoin du jour | 0 | 0 | Bloc « Nutrition » d'En un coup d'œil : « 350 / 2 117 kcal » ; détail et phase : 1 (« Détail › ») |
| Ajouter un repas | 1 + saisie | 1 + saisie | Barre d'ajout de l'accueil ou de Ma nutrition → feuille « Ajouter un aliment » |
| Se déconnecter | 2 | 2 | Engrenage → « Se déconnecter » |

### Constats

| Constat | Où | Détail | Backlog |
| --- | --- | --- | --- |
| Les mêmes courses sur trois pages | Les courses, Ma saison, Mon palmarès | Trois listes, trois boutons « + Course » ; les cartes de Les courses reprennent celles de Ma saison, plus « Site officiel » ; Les courses montre aussi les courues, comme Mon palmarès | B05 |
| La semaine en double | Mon plan, Calendrier | « Cette semaine » de Mon plan reprend la vue Semaine du Calendrier : mêmes cases, mêmes +, même case « Faite », même « 1/4 séances » | B06 |
| Compte à rebours incohérent | Mon plan / Ma saison, en-tête, page d'une course | Trail du Lac (15 nov.) : « 26 j » dans Mon plan, « 25 j » ailleurs : Mon plan compte les jours du calendrier, les autres pages les jours pleins jusqu'à l'heure du départ | B07 |
| Cadence contradictoire | Mes stats | Tuile « CADENCE 0 pas/min » ; graphique Cadence : « oct. 2026 : 170 pas/min » (données fictives : à confirmer) | B32 |
| Fiche d'ajout chargée | Ajouter une course | 16 champs visibles et 5 sections (Inscription, Parcours, Préparation, Logistique, **Résultat** pour une course à venir) ; le titre de section « Course » puis le champ « COURSE » | B27 |
| Zones de toucher sous 44 px | Toutes les pages, téléphone | Mesure point par point (marges invisibles comprises) : case « Inscrit » de l'accueil **18 × 18** ; case « Faite » de Ma nutrition 25 × 33 ; engrenage 36 × 36 ; ronds 32 × 32 (Filtres, Grouper, Colonnes, Exporter, Phases, Légende, Jour précédent / suivant, Modifier la course, Fermer, Ajouter à l'agenda) ; petit rond + 38 × 38 ; pastilles 32 de haut ; « Bouton Menu » 36 de haut ; « Se déconnecter » 36 de haut. Le design vise 32 px (§ 1), la cible demandée ici est 44 : arbitrage à faire | B28, B29 |
| Retour du navigateur | Calendrier / Ma saison | Fiche d'une course ouverte : « Retour » la ferme ✔. Fenêtre d'une séance ouverte : « Retour » quitte la page | B30 |
| Confirmations | Fiche, fenêtre d'une séance, aliment | « Abandonner les modifications ? » (Continuer / Abandonner) après saisie ✔ ; « Supprimer cette séance ? » (Annuler / Supprimer) ✔ ; aucune confirmation superflue relevée | ✔ |
| Messages d'erreur | Connexion, fiche | « Adresse ou mot de passe incorrect. » ✔ ; « Corrige les champs signalés. », « Champ obligatoire. », « Choisis un type. » ✔ | ✔ |
| État vide du Palmarès | Mon palmarès (compte neuf) | Bandeau « Tourne ton téléphone… », en-têtes d'un tableau vide, graphique vide « Pas assez de courses pour un graphique » : trois blocs pour rien | B31 |
| État vide de Mes stats | Mes stats (compte neuf) | « Importer » deux fois (en haut et dans le message) | B33 |
| État vide de Mon plan | Mon plan (compte neuf) | Choix « Me maintenir en forme · Bientôt », non choisissable | B34 |
| États vides réussis | Ma saison, Les courses, Calendrier, Ma nutrition | Une phrase et l'action ; Calendrier : « Touche « + » sur un jour pour ajouter une séance… » ✔ | ✔ |
| Mesures saisies à deux endroits | Ma nutrition (profil incomplet), Mon profil > Moi | Sexe, date de naissance, poids, taille, activité | B41 |
| Ajout de séance : état d'office | En un coup d'œil / Calendrier, Ma nutrition | Depuis l'accueil, la feuille s'ouvre sur « Faite » (Ressenti, Réalisé) ; depuis le Calendrier ou Ma nutrition sur « À faire » (Description, Intensité) : selon la date ? à confirmer | B44 |
| « 7 jours › » | En un coup d'œil | Bouton en forme de lien avec chevron de navigation ; son effet n'a pas été vérifié (à confirmer) | B45 |

## 4. Navigation

| Point | Constat | Backlog |
| --- | --- | --- |
| Menu entre pages | Même liste, même ordre sur toutes les pages (vérifié sur les 12 pages, ordinateur et téléphone) ✔ | ✔ |
| Page active | Onglet en Accent souligné ✔ ; page d'une course : « Ma saison » actif ✔ ; Préférences : engrenage en Accent ✔ | ✔ |
| Menu d'un compte neuf | En un coup d'œil, Les courses, Ma saison, Calendrier, Mon palmarès, Mon profil (6) ; Ma nutrition, Mon plan, Mes stats apparaissent dans le menu quand on y arrive par un lien (temporaire ou non : à confirmer) | B47 |
| Menu complet | 10 onglets sur ordinateur (En un coup d'œil … Guide) : une ligne pleine à 1 200 px ; trois pages de courses, deux pages de réglages (Mon profil, Préférences) | B47 |
| `<title>` et `<h1>` | Identiques aux noms du menu ✔, sauf : page d'une course (`<title>` « Trail des Gorges · MyRunTools », `<h1>` « Ma saison ») ; En un coup d'œil (`<h1>` « Cap sur Trail des Crêtes ») ; Guide : titre visible « Du plan à l'assiette » en plus de l'onglet | B38 |
| Retour depuis une fenêtre | Croix ✔ partout ; Échap ✔ ; « Retour » du navigateur ferme la fiche d'une course mais pas la fenêtre d'une séance | B30 |
| Retour depuis une page de course | Fiche par-dessus la page d'origine (Ma saison, En un coup d'œil) ; l'adresse reste celle de la page d'origine | ✔ (adresse propre non vérifiée : à confirmer) |
| Liens morts | « Site officiel ↗ » affiché, estompé, sans lien (Les courses) | B21 |
| Doublons de liens | « Calendrier › » (accueil, Mon plan) et « 7 jours › » (accueil) ; « Importer » (Mes stats) et « Importer un export » (Mon profil, menu Plus) | B13, B33 |
| Préférences et déconnexion | Préférences : seulement par l'engrenage (pas de ligne dans le menu téléphone) ; « Se déconnecter » : lien discret dans Préférences > Compte, absent du menu | B37 |
| Réglages dispersés | Mon profil (menu), Préférences (engrenage), « Réglages du plan » (Mon plan), « Objectif principal » (Préférences) | B46 |
| Pied de page | « Mentions légales · Confidentialité » sur toutes les pages ✔ | ✔ |

## 5. Non vérifié

- Tablette (768 px) et téléphone en paysage : non parcourus (hors Palmarès paysage de `captures.js`).
- Vrai téléphone : format des champs date en français, retour arrière par geste, clavier.
- Pages non parcourues en détail : Créer un compte, Nouveau mot de passe, Mentions légales, Confidentialité, Logistique (cartes : hôtes Photon et OpenTopoMap bloqués), mode course, Exporter, partage d'un espace, IA (proposer des séances, stratégie, analyse de Mes stats).
- Lecteurs d'écran : seuls `<title>` et `<h1>` relevés.
- Comparaison écran par écran avec Strava, Garmin Connect, Runna, TrainingPeaks.
