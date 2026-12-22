# Composants partagés

Version 1.0 · 20 novembre 2026 · [Retour au sommaire](README.md)

Dossier `composants/` : chaque composant a son fichier `.js` et sa feuille de style. À lire au besoin seulement (la liste est sortie de `CLAUDE.md` pour l'alléger).

| Composant | Rôle |
| --- | --- |
| `accueil` | En un coup d'œil (page `index.html`) : Aujourd'hui (Demain, `ac-demain`, puis À régler, `ac-regler`), les blocs choisis (`mrtBlocsAccueil`, `donnees.js`) en une rangée de cartes sous Aujourd'hui (`ac-rangee`), carte Prochaine course `ac-course` ; la barre d'ajout `ac-barre` (boutons `nu-tuile` de Ma nutrition) en tête du contenu, avant Aujourd'hui (collée en bas sur téléphone) |
| `en-tete` | En-tête (profil de la saison `mrt-profil` : repères `mrt-pf-mk`, jours et noms `mrt-pf-lab`, avatar `mrt-pf-avatar`, drapeau `mrt-pf-drapeau` ; courses fournies par `donnees.js`, `cfg.saison`), menu (onglets `mrt-tab` sur ordinateur ; téléphone : barre `mrt-nav-tel`, bouton `mrt-nav-menu`, liste `mrt-nav-liste`, voile `mrt-voile`, « Ajouter des modules » `mrt-menu-plus`), thèmes et éléments communs : boutons `mrt-btn` (`is-principal`, `is-danger`), `mrt-rond` (`is-fermer`), lien `mrt-lien`, pastille `mrt-pastille`, champ `mrt-champ` (`mrt-mdp` et son œil pour un mot de passe ; date en trois champs `mrtDateTrois`), section `mrt-section`, déroulé `mrtDeroule` et `details.mrt-deroule` ; attente `mrtPatience(texte, forme)` : trois traits, seuls (à droite d'un titre ou d'un bouton), `'ligne'` (à droite de la phrase d'un message) ou `'bloc'` (à la place d'un contenu, la phrase dessous) ; fenêtres de saisie : `mrtAbandon` (la question « Tes modifications ne sont pas enregistrées. »), `mrtRetour(demander)` (le retour du navigateur ferme la fenêtre du dessus, `retirer()` à la fermeture) ; `mrtSuite(scroll)` : fondu et flèche au bord d'un tableau qui défile de côté |
| `session`, `donnees` | Session et site partagé ; `session.js` vérifie aussi le nom joint par chaque fonction Supabase à sa réponse (bandeau « recolle son code » si c'est le code d'une autre) ; `donnees.js` lit les données de l'utilisateur connecté (courses, en-tête, menu) |
| `palmares` | Palmarès |
| `fiche-course` | Fiche d'une course |
| `objectif`, `modale-course` | Page Saison et page d'une course en modale |
| `calendrier` | Vues Semaine (par défaut), Mois (une ligne par semaine), 3 mois, 6 mois et Année au menu « Vue » ; bouton « Légende » ; bouton « Phases » |
| `export-plan` | Export du plan en page à imprimer ou PDF (Calendrier et Mon plan) |
| `trace` | Tracé GPX d'une course : import, carte Leaflet, profil coloré selon la pente, téléchargement, aussi dans la fiche (`dessiner(el, c, pret, { texte, telecharger })`) ; `entre(t, a, b)` (D+ et D− entre deux km), `raide(t)`, `pentes(t)` |
| `besoin`, `nutrition` | Besoin du jour de Nutrition |
| `preparation` | Préparation d'une course : plan, phases, séances, plan de préparation `planSaison` (partagé par le Calendrier, la page d'une course et Nutrition) ; avis des courses et préparatoire conseillée |
| `plan-saison` | Page Mon plan (`preparation.html`) |
| `plan-parcours` | Parcours « Construire mon plan » |
| `seances-ia` | Séances proposées par l'IA |
| `sports` | Les sports (Connexion Strava, § 4 bis) : `mrtSports`, la table unique des types de séance (nom Strava, groupe, mesures, codes Strava), libellé d'une séance importée, nom générique ; chargé juste après `donnees.js`, sans feuille de style |
| `strava` | Connexion Strava (docs/module-strava-specification.md) : bloc de la section Strava (Mon profil : état, « Synchroniser », menu « Plus »), bouton officiel `mrt-strava`, « Powered by Strava », synchronisation (discrète à l'ouverture, au plus une fois par heure ; « Synchroniser »), déconnexion et effacement de ce qui vient de Strava ; chargé sur toutes les pages, charge `import-strava.js` à la demande |
| `association` | Associer une séance hors plan importée à une séance du plan (Mes stats, § 6.1) : proposition sous la carte, petite feuille « Associer une séance », « Dissocier » et « Voir sur Strava ↗ » dans la fenêtre d'une séance |
| `logistique` | Logistique d'une course : lecture sur la page de la course (`html`, `brancher`), saisie dans la fiche « Modifier la course » (`edition` : `valider`, `enregistrer`), « Ta course approche » d'En un coup d'œil (`approche`), « Mon matériel » de Mon profil (`materiel`) ; autocomplétion Photon, carte Leaflet |
| `meteo` | Météo d'une course (Objectif, § 5.4) : `possible`, `html`, `remplir` ; Open-Meteo (prévision à J-15, archives sur 10 ans, point le plus haut du tracé) ; gardée sur l'appareil (`mrt-meteo-hab`, `mrt-meteo-sommet`) ; style `meteo.css` |
| `lecture-parcours` | Lecture du parcours d'une course (Objectif, § 3.4, n° 78 à 87), dans Parcours : `html(c, edition)`, puis `remplir(el, c, { editer, trace, montrer, ravitos, poser, zone })`, sans tracé puis avec (points clés, tableau des ravitaillements, tronçon touché, crayon) ; `lignes(c, trace)`, `pointsCles(c, trace)`, `detail(c, km)` pour les données seules |
| `saisie-parcours` | Saisie du parcours d'une course (Objectif, § 3.4, n° 87 à 93) : `ravitaillements(zone, …)`, une ligne chacun, dans la fiche comme sur la page ; `ouvrir(hote, …)`, la saisie sur place avec « Annuler · Enregistrer » (ravitaillements, stratégie) ; `modifiee(el)`, pour demander avant de quitter |
| `mode-course` | Mode course (Objectif, § 3.11) : `ouvrir(c)`, ou `ouvrir(c, { preparer })` qui ouvre l'écran sur l'attente (« Préparation du mode course… ») le temps que `preparer()` range le résumé (sinon son message reste à l'écran), plein écran en Blanc et orange d'après `courses.strategie_course` (chronos, prochain passage, passages à toucher, boire et manger, consigne, top départ) ; écran gardé allumé ; style `mode-course.css` |
| `temps-estimes` | Temps estimés du coureur (Mes stats, § 3.2) : `estimer`, `efforts`, `tempsSur`, `vitesseSur`, `valeurs` ; un seul calcul, sans lecture ni affichage, pour Mes stats et « Proposer un objectif » |
| `proposer-objectif` | « Proposer un objectif » dans la fiche d'une course à venir (Objectif, § 3.12) : `calculer(e)`, `ouvrir(o)` ; style `po-*` dans `fiche-course.css`, fenêtre `mrtLogistique.feuille` |
| `strategie` | « Proposer une stratégie » sur la page d'une course (Objectif, § 3.10) : contexte envoyé à l'IA, tronçons du tracé, actions à droite du titre de la stratégie (`actions(c)` : « Proposer une stratégie », ou le rond « Refaire avec l'IA » et « Mode course », § 3.11), proposition et « OK » ; chargé partout où s'ouvre la page d'une course |
| `guide` | Guide (page `guide.html`, module facultatif en fin de menu : mise en page seulement) |
| `profil` | Mon profil (page `profil.html`, partie Le coureur) et feuille commune de Mon plan et Nutrition |
| `reglages` | Partie Réglages de Mon profil (`mrtReglages(cible, page)` ; l'ancienne page Préférences) : rubriques repliables `pref-rub` (ligne `pref-tete` : nom, valeur `pref-valeur`, chevron), groupes `pref-groupe` ; `mrtReglagesOuvrir(id)` déplie une rubrique ; pastille de l'en-tête : `mrt-moi` (en-tete.js) |
| `courses` | Cartes de toutes les courses avec filtres (Statut dont Repérée, Ouvertes, Année) |
| `graphique` | Graphiques dans le temps : difficulté d'Objectif, progression du Palmarès, graphiques de Mes stats ; abscisse donnée (`axeX`) et courbe continue (`courbe`) pour la vitesse selon la durée de Mes stats |
