# Design

Version 1.11 · 24 décembre 2026 · [Retour au sommaire](README.md) · Libellés en casse normale sur tout le site (§ 1 et 3) : Space Grotesk, Petit, Texte discret ; plus de capitales, sauf MyRunTools et BÊTA.

Ce document décrit l'apparence commune à toute l'application : couleurs, typographies, tailles et disposition de l'en-tête et du menu. Le contenu et les règles sont dans la [spécification générale](specification-generale.md).

## 1. Principes

- Une seule mise en page pour tous ; seules les couleurs changent d'un thème à l'autre.
- Fond sombre, ou blanc pour la lecture claire (thème Blanc et orange) ; chiffres en police à chasse fixe, libellés en casse normale, en Petit, Texte discret : la taille et le gris les distinguent de leur valeur.
- Une durée se saisit toujours en `hh:mm:ss` (« 00:28:57 ») : champ numérique, chiffres seuls rangés par la droite, « : » ajoutés, `00:00:00` en fond du champ (`mrtFormat.ATTR_DUREE`, `en-tete.js`) ; même forme à l'affichage. Les allures restent en `m:ss` par km.
- Toute couleur passe par un rôle (§ 2) : aucune couleur écrite en dur dans un module.
- Les effets de survol ne s'appliquent qu'aux appareils avec une souris : sur écran tactile, un toucher les laisserait « collés » (un bouton resterait en couleur d'accent).

**Règles communes**, les mêmes sur toutes les pages, pour un site sobre et homogène :

| Règle | En pratique |
| --- | --- |
| Peu de couleur | Un seul accent. L'Accent marque le titre de l'écran (le cap dans l'en-tête, le nom de la course sur sa page), les Objectifs, les repères de données (compte à rebours des courses, objectif, point du dossard, objectif intermédiaire, temps et place au général d'une course courue) et ce qui est actif (onglet ou engrenage de la page ouverte, tri, filtre actif, pastille choisie, bouton principal, champ en cours de saisie). Seule autre couleur, avec l'Alerte : le Vert de « Dans la cible » (§ 2), dans Ma nutrition, et nulle part ailleurs. |
| Le reste en blanc et gris | Valeurs et noms en Texte ; libellés et informations secondaires en Texte discret ; liens dans le texte soulignés, en Texte. |
| Aucun texte en capitales | Libellés de données (à gauche ou au-dessus d'une valeur, d'un champ, en-tête de colonne) : Space Grotesk, Petit (0,75 rem), normal, casse normale, Texte discret, en-tête compris ; seuls le nom du jour (Semaine), le type d'une séance (Mois) et les numéros de l'Année du Calendrier sont plus fins (§ 10). Un jour, un mois ou une unité garde sa minuscule (« lun. », « janv. 26 », « km-effort »). Exceptions : le nom MyRunTools (en-tête) et la languette BÊTA (§ 11). Contrôle « uniformite » |
| Tout dans un cadre | Chaque bloc de la page a son cadre (fond Surface, bordure fine, coins de 8 px) : tableau du Palmarès, carte d'une étape, Préférences (un cadre pour toute la page), panneaux. Dans un cadre, les sections sont séparées par un filet (Bordure). Jamais de cadre dans un cadre. **Une fenêtre est déjà un cadre** : dedans, des filets seulement (page d'une course) ; seules les cartes d'une liste (logement, transport) gardent le leur. |
| Beaucoup d'informations : des onglets, pas des plis | Une page dense se partage en **deux ou trois volets**, un onglet chacun (`pc-onglet`, § 11) ; dans un volet, tout est visible, en cases (libellé, valeur, détail) sans cadre ni filet, alignées sur une grille ; ce qui manque dit « Non renseigné ». L'essentiel reste au-dessus des onglets. Page d'une course ; contrôles « pageCourse » et « zonesCourse » du banc. |
| Une courbe qui monte dit un progrès | Tous les graphiques d'une page se lisent dans le même sens : quand « moins » vaut mieux (allure, battements), c'est l'axe qu'on retourne, et la phrase sous le graphique le dit. Une barre part toujours de zéro ; le mois en cours, incomplet, est plus pâle et le résumé dit « mois en cours ». Contrôle « stats » du banc. |
| Petite courbe | À droite d'une ligne repliée qui contient un graphique : sa forme en 5 × 1,6 rem, trait en Texte discret, dernier point en Accent, cible en pointillé, sans axe ni valeur (le résumé dit le chiffre) ; elle s'efface quand la ligne s'ouvre. Mes stats seulement. |
| La réponse d'abord | Une page de chiffres commence par une phrase qui répond à la question qu'on se pose (Mes stats : « Tu progresses : 10 km estimé en… »), calculée par le site, juste à toutes les dates ; le détail suit, replié. Un texte de l'IA ne montre que son premier paragraphe (« Lire la suite »), avec sa date. |
| Jamais un signe seul sur sa ligne | Un point médian ou une flèche ↗ restent avec le mot qu'ils accompagnent (`lg-insec`). Contrôle « pageCourse », à toutes les largeurs. |
| Un seul libellé d'ajout | « + » dessiné et le nom, le même sur téléphone et sur ordinateur : « + Course », « + Repas », « + Séance », « + Préparatoire », « + Logement », « + Transport », « + Ravitaillement » ; le nom complet (« Ajouter une course ») en infobulle et pour les lecteurs d'écran ; deux ajouts côte à côte : le secondaire à gauche, le principal à droite, sauf la barre « + Repas / + Séance », la même à l'accueil et dans Ma nutrition : Repas (principal) à gauche, Séance à droite, chacun avec son picto (assiette, chronomètre). Les titres de fenêtre gardent le nom complet. |
| Sept boutons, un sens chacun | Principal (un par écran), Secondaire, Menu (chevron ▾), Danger (« Supprimer … », seul en fin de contenu), Rond (icône), Petit rond + (ajouter une séance), Lien (› vers le site, ↗ vers l'extérieur) ; la pastille sert seulement à choisir. Détail, exemples et règle pour en ajouter un : § 11. |
| Tuiles de choix | Une question, une ligne par choix (Mon profil, parcours de Mon plan) : fond Case, filet entre deux ; choisie : texte Accent 600, coche, **contour Accent** (1,5 px, coins de 8 px) ; au survol (souris), contour Accent atténué ; jamais remplie d'Accent. |
| Pastilles | Un choix parmi d'autres (filtres, tri et colonnes du Palmarès, vue du Calendrier) : arrondies, contour Bordure, texte en Texte, 0,8 rem ; choisie : fond Accent, texte Fond. |
| Un seul champ | Fiche, fenêtres, filtres, Préférences (changement du mot de passe compris), connexion et nouveau mot de passe : fond Champ (§ 2), bordure fine (Bordure), coins de 6 px, 0,85 rem, exemple en Texte discret dans le champ vide, bordure en Accent pendant la saisie, en Alerte sur une erreur ; listes avec un chevron dessiné. Seul le tableau des phases de « Régler les phases » le prend en plus petit. |
| Fenêtres comme la fiche | Une fenêtre de saisie (séance, Régler les phases) se présente comme la fiche d'une course (§ 6) : le voile de la feuille, le titre en libellé, une action à part (Supprimer, Recalculer) seule en fin de contenu ; **toutes les fenêtres** (séance, fiche d'une course, Régler les phases, Ma semaine, import, petites feuilles de Logistique ; audit, lot 2c) : la croix ronde en haut, qui ferme **sans enregistrer**, seul le crayon à sa gauche ; le bouton principal collé en bas sur toute la largeur (`mc-pied`, `cal-pied`), au bas de l'écran sur téléphone, seul bouton qui range ; plus de « Annuler ». Fermer après une saisie, par la croix, Échap, un toucher à côté ou le retour du navigateur, pose d'abord la question « Tes modifications ne sont pas enregistrées. » (« Continuer la saisie » / « Fermer sans enregistrer »). Son message (champ à corriger, panne, attente) se lit **juste au-dessus du bouton**, dans le pied collé en bas : jamais en haut du contenu, où il serait hors de l'écran. Un encart dans une fenêtre (« Remplir depuis la page de la course », choix d'un tracé) : la petite croix en haut à droite. Une feuille de consultation ou de réglages (profil de coureur, et toute nouvelle) reprend la feuille d'une course elle-même (`mc-voile`, `mc-panneau`) : largeur de la page, plein écran sur téléphone, croix ronde (`mrt-rond is-fermer`) en haut à droite, retour en rond « ‹ » à gauche s'il y en a un, titre en libellé de la feuille (`fc-libelle`), sections communes (`mrt-section`), tailles de l'échelle. Une feuille à plusieurs écrans (`mc-ecrans`) garde sur ordinateur **la même taille d'un écran à l'autre** (40 rem de haut au plus, défilement interne) et son contenu glisse, 0,2 s : un écran qui s'ouvre entre par la droite, le retour ramène l'écran précédent par la gauche ; pas de glissement sur téléphone ni si l'appareil demande moins de mouvement. Une **feuille de saisie rapide** (Nutrition : ajouter un aliment, une activité, une séance) est une feuille à écrans étroite (`mc-ecrans mc-etroit`) : 30 rem de large et 40 rem de haut sur ordinateur, plein écran sur téléphone ; croix à droite, « ‹ » à gauche sur un deuxième écran ; tout se passe dans la même feuille (une séance y devient un écran, jamais une fenêtre par-dessus) ; le bouton qui valide est **collé en bas de la feuille** (`mc-pied`), sur toute la largeur, à portée du pouce. Une **petite feuille** (`mc-etroit mc-court`) sert à une seule question ou à une courte suite de questions (une question de Mon profil, le profil express) : 30 rem de large, **hauteur selon le contenu** sur ordinateur (pas de vide sous le bouton) ; sur téléphone, elle monte du bas à la hauteur de son contenu. Règle pour toute nouvelle fenêtre : petite feuille si elle tient en un écran court, feuille de saisie rapide (40 rem de haut) si elle a plusieurs écrans de hauteurs différentes, feuille d'une course (largeur de la page) pour une consultation ou des réglages longs. **Jamais de bouton texte « Fermer » ni de largeur, de police ou de taille propre à un module** : à vérifier avant chaque mise en ligne. |
| Un seul titre de cadre ou repliable | 0,85 rem, 600, Texte, casse normale, chevron commun (`mrt-chev`) en Texte discret à gauche : textes d'une course, blocs du formulaire, groupes du Palmarès (le nombre de courses en Texte discret), « Toutes les semaines », graphiques (Évolution de l'effort, Progression), blocs d'En un coup d'œil. « À propos » aussi (audit, lot 1) ; seuls les sous-titres dans un cadre restent en libellé (Résultat). Titres de section des pages à réglages (Mon profil, Préférences) compris (`mrt-section-titre`) ; les documents à lire (mentions légales, confidentialité) gardent 1 rem. |
| Confirmations | Une question se pose dans l'encadré du site (`mrtConfirmer`), jamais dans la fenêtre du navigateur : la question, « Annuler » à gauche (choisi d'office ; « Continuer la saisie » ou « Garder » quand « Annuler » prêterait à confusion, par exemple pour quitter une saisie), l'action à droite (en Alerte pour Supprimer, Fermer sans enregistrer, Recalculer) ; Échap ou un toucher à côté : « Annuler ». Un avertissement : un seul bouton, « Fermer ». |
| Zones de toucher | 2 rem au moins (32 px) pour tout ce qui se touche seul : liens d'action, crayon, pastilles, réglages discrets, petit rond, par une marge invisible ; le dessin ne change pas. **Sur écran tactile** (`pointer: coarse`), 44 px au moins (guides Apple, WCAG 2.5.5) : ronds, petit rond, cases (`mrt-coche`), pastilles, engrenage ; boutons (`mrt-btn`, 35 px dessinés), liens d'action et liens du pied de page (audit, lot 2c), titres repliables, en-têtes de tri, groupes d'un tableau, liens vers une course (audit n° 2, lot 9), toujours par une marge invisible : d'office pour un titre repliable, avec la classe `mrt-zone` ailleurs (`is-texte` pour un lien dans une phrase, `is-etroit` si la largeur manque aussi). Exemple : la ligne « Inscription » d'une course, 22 px dessinés, s'ouvre en touchant 16 px au-dessus. Exceptions : la languette BÊTA, les points et les barres d'un graphique (glisser le doigt choisit), les séances de la vue Mois (une case de 50 px), un lien dans une carte qui se touche tout entière, les liens au milieu d'un texte à lire. Contrôle « zonesTactiles ». |
| Barre d'outils | Une seule disposition en tête de page (audit, lot 2c) : la Vue ou les réglages à gauche, en bouton Menu (« Semaine ▾ », « Cartes ▾ », « 12 mois ▾ », « Réglages du plan ▾ »), puis les ronds (filtres, colonnes), « ⋯ » pour les actions rares, l'ajout à droite (« + Course », « + Préparatoire »). Le rond « i » est réservé aux légendes et aux échelles (effort perçu, sensations) ; « Comment MyRunTools… » est un lien vers le Guide en bas de page (Mon plan, Ma nutrition). Préférences : Thème et Ton en tuiles de choix, comme Mon profil (`ps-choix`). |
| Une phrase juste à toutes les dates | Un texte qui explique (Mon plan, En un coup d'œil) dépend du moment : on l'écrit pour chaque moment (avant, pendant, après, jour J, lendemain) et le banc le rejoue sur plusieurs dates (contrôle `planPhrases`, 18 dates). Exemple : « Place à l'affûtage » ne s'affiche que pendant l'affûtage. Quand un état finit (course courue), la page le dit et propose la suite |
| Une seule consigne | Ce que le plan demande un jour donné se calcule à un seul endroit (`preparation.js`) et se dit avec les mêmes mots dans toutes les pages ; une consigne de plusieurs jours s'écrit **une fois par semaine, avec sa date de fin**, jamais sous chaque jour : « Récupération jusqu'au mar. 22 déc. : séances faciles seulement. » (Mon plan et Mon calendrier ; contrôle « planRecuperation » du banc) |
| Ligne d'aide d'un champ | Sous le champ, 0,8 rem, Texte discret, toujours visible, reliée au champ (`aria-describedby`) ; une phrase courte, seulement quand le nom ne suffit pas : à quoi sert la donnée, ou où la trouver. L'exemple reste dans le champ vide ; l'erreur prend la ligne suivante, en Alerte. Un choix de trois au plus dont le sens s'explique : des pastilles, l'explication de la choisie dessous |
| Une séance faite | Partout la même case (`mrt-coche`, Accent quand cochée), **sans libellé « Faite » à côté** (il est dans `aria-label`) : En un coup d'œil, Ma nutrition, Calendrier, Mon plan. Dans la fenêtre d'une séance : en lecture, « ✓ Faite » en texte, sans case ; en saisie, une seule bascule « Faite / À faire » (pastilles) en tête, à l'ajout comme à la modification ; elle s'ouvre sur « Faite » pour aujourd'hui ou un jour passé, sur « À faire » pour un jour à venir, d'où qu'on vienne. |
| Rien de coupé | **Un nombre et son unité ne se séparent jamais** en fin de ligne (« 49 m D+ », espaces insécables) ; un nom de séance ou de course s'écrit **en entier** là où on le lit (cartes de la Semaine), sur plusieurs lignes au besoin ; là où la place manque (Mois au téléphone), un **nom court** choisi (« SL », « Renf. »), expliqué dans la légende, jamais un mot tronqué. Exemple : Mon calendrier ; contrôle « calendrierLisible » du banc |
| Une action rare porte son nom | Une icône seule est réservée à ce que tout le monde connaît (✕, ✎, ‹ ›, plein écran) ; le reste va dans un menu « ⋯ », avec son picto, son nom et ce qu'il fait : « Afficher les phases », « Exporter le mois (PDF ou papier) ». Une bascule dit l'action suivante (« Masquer la légende »). Exemples : Mon calendrier, Mon plan |
| Une chose existante s'ouvre en lecture | Sans champ ni « Enregistrer » ; le **crayon, juste à gauche de la croix**, passe à la saisie. **Page à plusieurs zones** (page d'une course) : elle se lit sans crayon ; un bouton secondaire en bas du contenu, « Modifier la course », montre un crayon par zone, à droite de sa première ligne, et devient « Terminé », qui les range ; la zone se modifie à sa place, « Annuler · Enregistrer » dessous, le reste de la page pâli et inerte ; les actions rares (Ajouter à l'agenda, Tout modifier, Supprimer) dans « ⋯ », à gauche de la croix.  Seule exception : une séance de l'IA faite dont l'effort reste à noter s'ouvre en saisie. Un crayon veut dire « modifier », rien d'autre : une autre action porte son mot (« Déplacer », « Noter l'effort »). Exemples : page d'une course, fenêtre d'une séance ; contrôle « fenetreSeance » du banc |
| Pas d'unité inconnue du coureur | Une valeur se lit sans explication, ou se dit en mots : l'effort perçu en six mots (Très facile, Facile, Soutenu, Difficile, Très difficile, Maximal), jamais « Charge : 1337 UA » ni un type de séance ; le calcul interne continue. Exemple : fenêtre d'une séance ; contrôle « fenetreSeance » du banc |
| Formats | Une seule écriture, partout (`mrtFormat`, `en-tete.js`) : « 15 nov. 2026 », « dim. 7 mars 2027 », le 1er du mois toujours « 1er » ; heure « 7 h 30 », « 12 h » ; semaine « du 26 oct. au 1er nov. » ; temps, durée prévue et choix d'une durée « 01:56:05 », jamais « 1 h 56 » (sauf dans une phrase du Guide) ; allure « 5:30 /km » ; dénivelé « 200 m D+ · 200 m D− », « 1 350 m » ; compte à rebours « 18 h 59 min 58 s », en jours pleins jusqu'à l'heure du départ, un seul calcul pour toutes les pages (`mrtCartes.compteurHtml`, Mon plan compris) ; date d'un jour en titre « mar. 20 oct. ». Espace insécable posée à l'affichage devant « ? ! : ; » et dans les guillemets. |
| Déroulé | Ouvrir ou fermer une zone (panneaux Filtres et Colonnes du Palmarès, textes repliables) : elle se déplie en hauteur avec un fondu, 0,25 s à l'ouverture, 0,2 s à la fermeture, ease-out, de la même famille que le passage de l'en-tête ; le contenu dessous glisse au lieu de sauter ; le chevron tourne en même temps ; aucun mouvement si l'appareil demande moins d'animations. Code commun : `mrtDeroule` et `details.mrt-deroule` (`en-tete.js`). |
| La page dit son nom | Sur téléphone, le bouton du menu porte le nom de la page ouverte, jamais « Menu » : « ☰ Mon plan », « ☰ Mon calendrier », « ☰ Guide ». Le nom ne se coupe pas ; « Cap sur … », à côté, cède la place. Contrôle « nomPage » du banc. |
| Une annonce, une fois | La même course ne s'annonce pas deux fois dans un bloc : « Demain · Trail du Lac › » la veille, « Jour J · Trail du Lac › » le jour même. Compte à rebours sans zéro en tête (« 2 h 59 min », pas « 0 j 02 h 59 min ») ; départ passé, « Départ donné à 8 h 30 » jusqu'au soir : « Course courue » seulement le lendemain. Contrôles « accueil » et « objectif » du banc. |
| Attente | Une seule animation de chargement, partout : **trois traits** de plus en plus hauts qui s'allument l'un après l'autre (Bordure, puis Accent ; 1,3 s), figés en Accent si l'appareil demande moins d'animations. Trois formes : **seuls** (1 rem de haut), à droite du titre, du libellé ou du bouton qui dit déjà ce qui se passe (« Stratégie de course », « Synchroniser », « Importer un GPX » ; à gauche d'un bouton calé à droite, comme « OK » ; au bout d'un champ qui cherche, comme l'adresse), la phrase pour les lecteurs d'écran seulement ; **en ligne**, dans une ligne de message, à droite de la phrase (« MyRunTools prépare tes séances… (bloc 1 sur 3) ») ; **en bloc**, à la place d'un contenu, plus grands (1,8 rem), centrés, la phrase en Texte discret dessous (« Chargement du tracé… »). Le bouton touché est grisé et garde son nom ; l'attente se voit sans défiler, près du doigt (au-dessus d'un bouton collé en bas). Seuls les enregistrements, très courts, gardent leur texte (« Enregistrement… »). Code commun : `mrtPatience` (`en-tete.js`), `mrt-patience`. Contrôle « attente » du banc. |
| Tableau plus large que l'écran | Il défile de côté ; un fondu et une flèche Accent au bord droit (`mrtSuite`) montrent qu'il y a une suite, et disparaissent au bout (Palmarès, Mes stats, tableau de Ma saison). |
| L'essentiel sans glisser | Au téléphone, une liste de courses montre d'emblée **la date, le nom entier et ce qu'on vient chercher** (le temps au Palmarès, l'inscription dans Ma saison) ; ce qui les complète passe dessous, en Petit, Texte discret (`mrt-sous`) : « 13 déc. » puis « 2026 », « Corrida de Noël » puis « 10 km · 40 m D+ », « 01:06:40 » puis « 5:12 /km ». Le reste glisse, le nom reste en place (`mrt-tab-tel`, `mrtColonneNom`). Contrôle « saisonPalmares » du banc. |
| Ce qui est passé se plie | Dans une longue liste de courses, ce qui est à venir d'abord ; le passé dans un titre repliable qui dit combien (« Courses passées · 40 »), une ligne par course ; un filtre l'ouvre tout seul. |
| Panneau de filtres | Il se termine par un pied qui reste en vue (`mrt-pied-panneau`) : « Réinitialiser » et « Voir 12 courses » ; le nombre suit les choix, un toucher ferme. Le même au Palmarès et dans Ma saison. |
| Cadres | **Un bouton se place à côté de ce qu'il modifie** : la barre de la page (Vue, période, filtres, ajout à la liste, choix du jour de Ma nutrition) hors cadre, sur le fond de la page, même collante (Calendrier) ; les actions d'un objet dans son cadre, près de son titre (✎, ⋯ et « + Préparatoire » de l'Objectif, dans Mon plan). **Un cadre par bloc, jamais un cadre dans un cadre** (Mon plan : l'Objectif et son fil, puis le graphique ; Mon profil : Strava, puis les rubriques). **Sur téléphone**, les cadres de bloc vont bord à bord : ni bord latéral ni arrondi, un filet en haut et en bas, le contenu aligné sur la marge de la page ; les cartes d'une liste (courses de Ma saison, séances) gardent leur cadre. Contrôle « harmonisation » du banc. |
| Page vide | **Une phrase et le bouton qui la remplit**, dans un cadre (`mrtVide`, `en-tete.js` ; bord à bord au téléphone), et rien d'autre : ni titre, ni barre d'outils, ni en-têtes de colonnes, ni graphique. La phrase dit ce qui manque, puis quoi faire. Exemple : « Aucune course courue pour l'instant. Ajoute ton premier résultat. », « + Course ». Si la barre de la page porte déjà le bouton (Ma saison, courses passées seulement), la phrase seule, sous « Courses courues » à déplier. Mon calendrier montre sa grille, qui sert déjà. Mes stats a deux boutons (« Connecter Strava » en principal, « Importer un fichier ») et garde dessous les temps estimés, tirés de Mon profil. Contrôle « pagesVides ». |

Les boutons, liens d'action, pastilles, champs et sections sont des éléments communs de la feuille de style partagée (`mrt-btn`, avec `is-principal` et `is-danger` ; `mrt-rond`, avec `is-fermer` ; `mrt-lien`, `mrt-pastille`, `mrt-champ`, `mrt-section`) : un module les reprend, il ne les redessine pas. Une date connue par cœur (date de naissance) se saisit en **trois champs** (`mrtDateTrois`, `mrt-date3`) : Jour (tapé, 4,5 rem), Mois (liste, le reste de la largeur), Année (tapée, 6 rem), chacun son libellé au-dessus, comme ceux d'une fenêtre ; jamais le calendrier du navigateur, qui oblige à remonter mois par mois.

## 2. Thèmes

| Rôle | Bleu et orange | Vert et rose | Violet et turquoise | Blanc et orange | Noir et orange |
| --- | --- | --- | --- | --- | --- |
| Fond | `#060b14` | `#0E1D19` | `#14101F` | `#ffffff` | `#000000` |
| Surface | `#122a4a` | `#18332E` | `#221A35` | `#f3f5f8` | `#121212` |
| Surface 2 | `#163a66` | `#21453D` | `#2D2347` | `#e7ecf2` | `#1c1c1c` |
| Bordure | `#1f4c80` | `#2F5A4E` | `#40335F` | `#d2dae4` | `#333333` |
| Accent | `#ffb700` | `#D4848F` | `#2EC4B6` | `#b93d0b` | `#ffb700` |
| Texte | `#eef3fa` | `#EDF2E9` | `#F1EEF7` | `#132030` | `#f2f2f2` |
| Texte discret | `#8fa8c9` | `#A2B4A4` | `#A49BB8` | `#4f5d6e` | `#9b9b9b` |
| Alerte | `#ef6b6b` | `#f2766b` | `#E0607E` | `#c62828` | `#f0605d` |
| Vert (« Dans la cible » de Ma nutrition seulement) | `#5fd39a` | `#8fdc7e` | `#9bd86a` | `#1d7440` | `#5fd07f` |
| Champ (fond des champs) | Fond à 60 %, Surface à 40 % | idem | idem | idem | idem |
| Contour des champs | Texte discret à 50 % sur Bordure | idem | idem | Texte discret à 75 % | idem |
| Case (jours du Calendrier et de la préparation) | Bordure à 55 % sur Surface | idem | idem | Bordure à 45 % | idem |
| Case du week-end (samedi et dimanche du Calendrier, `--case-we`) | Bordure à 35 % sur Surface | idem | idem | idem | idem |

Identifiants : `bleu-orange`, `vert-rose`, `violet-turquoise`, `blanc-orange`, `noir-orange`, et `auto` (« Automatique ») : Blanc et orange quand l'appareil est en mode clair, Noir et orange en mode sombre, et il suit ce réglage s'il change pendant la visite. Dans les maquettes seulement, `?t=bleu-orange`, `?t=vert-rose` ou `?t=violet-turquoise` choisit le thème.

**Lecture claire et sombre** : Blanc et orange et Noir et orange sont faits pour lire, sur fond blanc ou noir. Sur fond blanc, l'orange du site (`#ffb700`) serait illisible (contraste 1,8) : l'Accent y est un orange foncé, `#b93d0b` (5,6 sur blanc, 4,6 sur les cases ; texte blanc sur le bouton principal compris ; foncé le 21 nov. 2026 pour passer 4,5 partout). Les contrôles du navigateur (dates, listes, barres de défilement) prennent la version claire ou sombre du thème. Le thème choisi est retenu sur l'appareil et posé dès le chargement de chaque page : jamais d'éclair d'un autre fond.

Contrastes vérifiés au calcul dans chaque thème (banc d'essai) : Alerte et Texte discret à 4,5 au moins sur la Surface, sur une Case et sur la Case du week-end ; Vert à 4,5 au moins sur la Surface ; noms de phase de la frise de Mon plan en Fond (clair) dans Blanc et orange ; Alerte de Vert et rose tirée vers le corail pour rester distincte du rose de l'Accent.

Le Champ n'a pas de valeur propre : il mêle le Fond et la Surface du thème, pour qu'un champ soit plus sombre que le cadre qui l'entoure et plus clair que la page, dans tous les thèmes.

Pas de second accent : l'Accent 2, presque identique à l'Accent, a été retiré le 30 octobre 2026. Une nuance, quand il en faut une, mêle l'Accent à une autre couleur du thème (bouton principal au survol, filet de l'en-tête).

## 3. Typographies

| Usage | Police |
| --- | --- |
| Textes, titres, onglets, boutons, libellés, valeurs | Space Grotesk |
| Comptes à rebours, chiffres mis en avant, indicateurs de l'en-tête, graduations des graphiques | Space Mono |

Les deux polices sont **hébergées sur le site** (`composants/polices/`, licence SIL OFL jointe), jamais demandées à un autre serveur. Elles sont déclarées en tête de `en-tete.css` ; chaque page précharge les trois fichiers courants (Space Grotesk, Space Mono normal et gras) avant ses feuilles de style. Les fichiers `…-etendu` (Ł, ő, ș…) ne sont lus que si un texte en a besoin.

Taille de base du texte : 19 px sur ordinateur, 17 px sur téléphone.

**Échelle** : sept tailles, en variables de la feuille commune, aucune autre dans les pages (contrôle « uniformite » du banc d'essai) : `--t-micro` 0,65 rem (axes, numéros de l'Année, noms des jours de la Semaine, frise), `--t-libelle` 0,7 rem, `--t-petit` 0,75 rem, `--t-second` 0,8 rem, `--t-texte` 0,85 rem, `--t-nom` 1 rem, `--t-titre` 1,4 à 2 rem (titre d'une page, compte à rebours et objectif sur la page d'une course). Hors échelle : l'en-tête (§ 4), les grands chiffres d'un résultat (1,5 rem), ceux du mode course (`mco-grand`, calés sur la hauteur de l'écran) et le nom de l'application sur la page de connexion (2 rem). Marges intérieures : `--pad-cadre` 1 × 1,1 rem (0,8 rem sur téléphone) pour un cadre de page, `--pad-carte` 0,85 × 1 rem pour une carte ou un encadré.

**Tailles dans les pages** (sous l'en-tête et le menu) : fixées une fois pour toutes, à reprendre telles quelles dans chaque nouvelle page ou module.

| Élément | Taille | Style |
| --- | --- | --- |
| Titre de la page (nom de la course sur sa page) | 1,4 à 2 rem | Space Grotesk 700, Accent |
| Titre d'une section (Préférences) | 1 rem | Space Grotesk 600, Texte |
| Titre repliable (textes, blocs du formulaire, groupes) | 0,85 rem | Space Grotesk 600, Texte, chevron à gauche |
| Titre d'une rubrique, dans un volet ou un bloc repliable (Logement, Ravitaillements, Stratégie de course) | 0,85 rem | Space Grotesk 600, Texte (`mrt-rub-titre`) ; un filet (Bordure) avant chaque rubrique suivante (`mrt-rubrique`), 1 rem de part et d'autre |
| Texte courant, tableaux, champs, listes | 0,85 rem | Space Grotesk, normal ; jamais en gras, sauf un nom mis en avant (600) |
| Texte secondaire (aide, explication) | 0,8 rem | Texte discret |
| Boutons | 0,8 rem | Space Grotesk 600, casse normale |
| Messages (« Enregistré », erreurs) | 0,75 rem | Texte discret, ou Alerte |
| Libellé (donnée, champ, colonne, sous-titre dans une rubrique, mode d'une fiche, titre d'une fenêtre, en-tête compris) | 0,75 rem | Space Grotesk, normal, casse normale, Texte discret |

**Titre de page** : chaque page a un seul `<h1>`, du nom de son onglet, invisible à l'œil mais lu par les lecteurs d'écran (classe commune `mrt-sr`, taille de l'échelle) ; En un coup d'œil a le sien dans le grand en-tête, Préparation le nom de l'Objectif visé en `<h2>` visible. Aucun titre visible en plus : l'onglet actif suffit.

Le contenu des pages (`main`) est à 0,85 rem par défaut, dans la feuille de style commune : un texte sans taille précisée n'est jamais à la taille de base.

## 4. En-tête

Sur la page de démarrage seulement (spécification générale, § 5 bis) ; les autres pages commencent par la barre fine et le menu.

### Tailles

| Élément | Police | Taille | Graisse | Couleur |
| --- | --- | --- | --- | --- |
| Nom de l'application | Space Mono, capitales, espacement 0,15 em | 0,7 rem | Normale | Texte discret |
| Titre, ligne « Cap sur » | Space Grotesk, interligne 1, espacement −0,02 em | 1,9 à 3,1 rem selon la largeur d'écran | 700 | Texte |
| Titre, nom de la course | Idem | Idem | 700 | Accent |
| Valeur d'indicateur (15 rem de large au plus, va à la ligne au-delà) | Space Mono | 1,1 rem ; 0,95 rem sur téléphone | 700 | Texte |
| Dénivelé dans Distance (« / 3 500 m D+ ») | Space Mono | 0,8 rem | Normale | Texte discret |
| Libellé d'indicateur | Space Grotesk, casse normale | 0,75 rem ; 0,65 rem sur téléphone | Normale | Texte discret |
| Jours sur un sommet du profil (« 26 j ») | Space Mono | 1,15 rem ; 0,95 rem sur téléphone | 700 | Accent |
| Nom et date sous les jours (ordinateur seulement) | Space Grotesk | 0,75 rem | Normale | Texte discret |

### Disposition

- **Marges** : 1,5 rem en haut, 2 rem sur les côtés, 1,25 rem en bas ; indicateurs à 1,2 rem sous le titre, profil à 3,2 rem sous les indicateurs (2,6 rem sur téléphone : la place des jours et des noms) ; 1 rem en haut et 0,8 rem sur les côtés sur téléphone. Contenu centré, 896 px de large au plus, aligné sur celui des pages (960 px, marges de 2 rem comprises) ; de même la barre fine (§ 8) ; le profil va d'un bord à l'autre de l'écran.
- **Nom de l'application et pastille** : en haut à droite, leur haut aligné sur le haut de « Cap sur » (ordinateur ; sur téléphone, la pastille est à droite de la barre du menu, § 8). La pastille (audit, lot 5b ; l'engrenage avant) : un rond de 2 rem, fond Surface, bordure fine (Bordure ; Texte discret au survol ; Accent sur Mon profil), les initiales du coureur en Texte, 0,75 rem, 600 ; sans nom, un pictogramme dessiné ; sa zone de toucher déborde sans changer la mise en page.
- **Ordinateur** : deux colonnes, 2 rem entre elles. À gauche le titre, puis les indicateurs, espacés de 2 rem, 1,5 rem sous le titre, qui passent à la ligne faute de place ; à droite, en haut le nom de l'application et la pastille. Aucun bouton dans l'en-tête : la barre d'ajout d'En un coup d'œil est dans le contenu (§ 9).
- **Téléphone** (600 px et moins) : « Cap sur » (Texte discret, 500) et le nom de la course (Accent) sur une ligne, 1,25 rem ; ni nom de l'application ni engrenage (il est dans la barre du menu, § 8) ; les quatre indicateurs (Distance, D+, Date, Objectif) sur une seule rangée, répartis sur la largeur, valeurs en 0,75 rem, libellés en 0,65 rem ; puis le profil.
- **« Cap sur »** ne se coupe jamais : il tient sur une ligne, le nom de la course dessous.
- **Filet**, seulement sans profil (aucune course à venir) : barre de 5 px, 1,6 rem sous le contenu (1,1 rem sur téléphone), d'un bord à l'autre de l'écran ; dégradé en bandes qui alterne Accent, Accent atténué (mêlé de Surface 2) et Surface 2, comme un profil de course.
- **Profil de la saison** (spécification générale, § 4) : d'un bord à l'autre de l'écran, 150 px de haut (92 px sur téléphone). Sous le trait, Surface (Surface 2 pour le chemin parcouru) ; trait de 2 px en Bordure, de 2,5 px en Accent pour le chemin parcouru. Avatar : un coureur dessiné en trait, comme les icônes, en Accent, 2,3 rem (1,8 rem sur téléphone), les pieds sur le trait. Repères, sur le fond de la page : anneau de 14 px, 3 px d'Accent pour la prochaine course ; 9 px pour les autres, contour Accent pour une course Objectif, Texte discret sinon. Drapeau plein en Accent, 1,5 × 1,95 rem, son mât au sommet du cap. Jours à 0,55 rem au-dessus de leur sommet ; ceux du cap à gauche du drapeau, leur bas à 0,9 rem au-dessus du sommet (au-dessus du drapeau, ils toucheraient la barre d'ajout). Noms qui se chevauchent : masqués de gauche à droite, ceux de la prochaine course et du cap restent.
- Le profil (ou le filet) ferme l'en-tête : il touche le menu, sans vide ni ligne fine entre les deux.

## 5. Page de connexion

Sobre, sans en-tête ni menu, centrée dans la page, 22 rem de large au plus.

| Élément | Police | Taille | Couleur |
| --- | --- | --- | --- |
| « MyRunTools » | Space Grotesk, graisse 700, espacement −0,02 em | 2 rem | Texte |
| Accroche | Space Grotesk | 0,85 rem | Texte discret |
| « Créer un compte » | Bouton secondaire, sur toute la largeur, sous « Se connecter » | 0,85 rem | Texte |
| Libellés « Adresse e-mail », « Mot de passe » | Space Grotesk, casse normale | 0,75 rem | Texte discret |
| Champs e-mail et mot de passe (œil en Texte discret à droite du mot de passe, Accent quand le mot de passe est visible) | Le champ commun (§ 1) : Space Grotesk | 0,85 rem | Texte ; fond Champ, bordure fine (Bordure), Accent au focus |
| Bouton « Se connecter » | Bouton principal (§ 1) : Space Grotesk 600, casse normale | 0,8 rem | Accent plein, coins arrondis, toute la largeur |
| Lien « Mot de passe oublié ? » | Space Grotesk, lien (§ 1) | 0,78 rem | Texte discret, sous le champ mot de passe, aligné à gauche |
| Ligne d'aide et messages | Space Grotesk | 0,75 rem | Texte discret ; Alerte pour une erreur |

## 6. Formulaires et bandeau

Ils reprennent le style du site : rien de nouveau, des éléments déjà présents.

- **Feuille d'une course** (consultation et fiche de saisie) : surface (Surface), bordure fine (Bordure), coins arrondis de 8 px, comme les cartes, à la largeur des pages sur ordinateur ; sur téléphone, elle occupe tout l'écran, monte du bas et défile, sans jamais déborder sur les côtés.
- **Champs sur écran tactile** : texte à 16 px au moins (tous les formulaires du site), sinon Safari sur iPhone zoome sur le champ touché et la page déborde. Sur iPhone et iPad, le site ajoute en plus `maximum-scale=1` à la balise viewport : plus de zoom automatique, le zoom à deux doigts reste possible.
- **Barre du haut de la fiche** : la croix ronde à droite (fermer sans enregistrer), toujours visible quand la fiche défile ; « Enregistrer » (principal) collé en bas, sur toute la largeur (audit, lot 2c) ; dessous de la croix, le mode (« Modifier la course », « Ajouter une course », « Marquer comme courue ») en libellé. En consultation : « ⋯ » et « × », boutons ronds, à droite.
- **Case « DNF »** : entre le champ Temps et l'Allure moyenne, sur la même ligne, en texte discret, pour montrer qu'elle se rapporte au temps.
- **Nombres** : virgule décimale (« 24,4 »).
- **Blocs** : titre repliable (§ 1 et § 3) : chevron à gauche, Space Grotesk 600, 0,85 rem, Texte, casse normale ; Accent au survol.
- **Champs** : le champ commun (§ 1), libellé au-dessus, exemple en Texte discret dans le champ vide ; deux colonnes sur ordinateur, une sur téléphone ; la date seule sur sa ligne.
- **Boutons** (§ 1) : « Enregistrer » bouton principal (Accent plein), le seul de la fiche, collé en bas ; « Supprimer la course » bouton à contour en Alerte, avec une poubelle, dans la barre du haut à gauche d'« Enregistrer », la poubelle seule, partout (plein Alerte au survol).
- **Fenêtres** (séance, Régler les phases) : présentées comme la fiche (§ 1), au-dessus de la page ; « Régler les phases » s'ouvre depuis Mon plan seulement (rond « Régler les phases »).
- **Retour du navigateur ou du téléphone** : comme la croix, pour toute fiche et toute fenêtre (audit, lot 2c, B30 : la fenêtre du dessus se ferme, la page reste), ouverte dans la feuille d'une course ou seule (« Ajouter une course », crayon du Palmarès).
- **Message d'erreur** : 0,75 rem, couleur Alerte, sous le champ concerné ; celui de la fiche entière, au-dessus d'« Enregistrer » (§ 1).
- **Bandeau de lecture seule** : sous le menu, sur toute la largeur, fond Surface 2, texte 0,75 rem ; « Revenir à mon espace » en lien souligné.

## 7. Barre et lignes du Palmarès

- **Barre** : boutons ronds espacés de 0,5 rem, le compteur à 0,85 rem. « Filtres », bouton rond (§ 1) à trois traits de plus en plus courts, en Accent quand un filtre est actif ou le panneau ouvert, le nombre de filtres actifs en petite pastille Accent en haut à droite ; puis le bouton rond « Grouper par type » (icône de couches), en Accent quand le regroupement est actif ; puis le bouton rond « Colonnes » (icône de colonnes), en Accent quand sa liste est ouverte ; tout à droite, « + Ajouter une course » (« + Course » sur téléphone), bouton principal.
- **Tableau** : dans son cadre (§ 1). Groupes : titre repliable (§ 1), filet en Bordure dessous (`mrt-groupe`, le même dans le tableau de Ma saison).
- **Téléphone tenu en hauteur** : sous la barre, « ↻ Tourne ton téléphone pour voir toutes les colonnes. », 0,8 rem, Texte discret. **Tenu en largeur** : une ligne par course (pas de retour à la ligne dans les cellules), cadre resserré.
- **Compteur** « X courses sur Y » à droite des boutons, 0,8 rem, Texte discret, **seulement quand un filtre est actif** ; sur téléphone, il passe sous les boutons, avec « Réinitialiser les filtres » à droite.
- **Replier un panneau** (filtres, colonnes) : rond « Réduire » en haut à droite du panneau, un chevron vers le haut : le panneau se replie, il ne se ferme pas comme une feuille.
- **Pastilles** (panneau des filtres, tri, colonnes) : les pastilles communes (§ 1). Champs des filtres : le champ commun. Libellés de rubrique comme les autres libellés.
- **Intertitres du regroupement par type** : le titre repliable commun (0,85 rem, 600, Texte, chevron discret), le nombre de courses en Texte discret ; zone de toucher de 2 rem.
- **Largeur** : toutes les pages ont la même largeur de contenu sur ordinateur (960 px, marges de 2 rem), page d'une course (modale) comprise ; seule la connexion garde sa colonne étroite.
- **Crayon** : trait fin, Texte discret comme les flèches de tri, visible seulement au survol de la ligne (Accent sous le pointeur) ; la ligne survolée s'éclaire légèrement (Surface 2). Sur écran tactile, sans survol : le crayon reste visible au bout de la ligne ; toucher la ligne ouvre la consultation.

## 8. Menu

- Seuls les modules construits ont un onglet ; un module « bientôt » reste dans les Préférences.
- Onglets (ordinateur) en Space Grotesk, casse normale, 0,8 rem, graisse 500 ; marges de 0,85 rem en haut et en bas, 1,1 rem sur les côtés.
- Onglet En un coup d'œil : « En un coup d' » suivi d'un picto d'œil (contour et pupille, couleur de l'onglet, 1,15 em de large) ; le nom complet en infobulle et pour les lecteurs d'écran.
- Onglet ordinaire en Texte discret, Texte au survol ; onglet de la page ouverte en Accent, souligné de 2 px en Accent.
- **Barre fine**, au-dessus du menu, sur les pages sans en-tête : « Cap sur » en Texte discret et le nom du cap en Accent, 600, comme le grand titre dont il prend le relais (0,8 rem, coupé par « … » s'il est trop long ; il mène à En un coup d'œil) à gauche ; la pastille à droite (§ 4 : dessiné, en Accent sur les Préférences). Marges de 0,55 rem en haut et en bas, filet (Bordure) dessous.
- Barre sur le Fond, ligne fine (Bordure) dessous ; elle reste collée en haut de l'écran au défilement.
- **Téléphone** (600 px et moins) : à la place des onglets, une barre sur le Fond, marges de 0,45 rem en haut et en bas, 0,8 rem sur les côtés, ligne fine (Bordure) dessous, collée en haut au défilement : à gauche le bouton du menu, trois traits (`mrtIcone.menu`) puis le nom de la page ouverte (« ☰ Mon plan »), sans chevron (il ressemblerait à un choix de vue, comme « Semaine ▾ »), jamais coupé ; la pastille à droite ; sur les pages sans en-tête, « Cap sur … » entre les deux, comme la barre fine. La liste (`mrt-menu`) s'ouvre sous le bouton : une ligne par module (`mrt-menu-l`, le nom complet : « En un coup d'œil »), la page ouverte en Accent, 600 ; puis un filet (Bordure) et « Ajouter des modules » (icône + en Texte discret) ; un voile léger sur la page tant qu'elle est ouverte.

## 9. En un coup d'œil

- Blocs dans un cadre (Surface, Bordure, coins de 8 px, marges 1 rem × 1,15 rem), écart de 1 rem. Ordinateur : Aujourd'hui sur toute la largeur, puis les autres blocs en une rangée de cartes de même hauteur et de même largeur (trois au plus ; deux par ligne jusqu'à 900 px, une troisième sur toute la largeur) ; téléphone (600 px et moins) : une colonne.
- Titre de bloc : le titre de cadre commun (0,85 rem, 600, Texte) ; à droite, un lien « … → » en 0,75 rem, Texte discret.
- Un bloc « bientôt » n'est jamais affiché sur la page (annoncé sur une ligne dans les Préférences).
- **Barre d'ajout** (ordinateur) : en tête du contenu, sous le menu, avant Aujourd'hui (après les Premiers pas), alignée à droite, 1 rem au-dessus d'Aujourd'hui ; « + Séance » (secondaire) puis « + Repas » (principal), écart 0,5 rem. Téléphone : collée en bas de l'écran.
- **Ajouter des modules** (ordinateur) : un lien commun (`mrt-lien`) seul en bas de page ; sur téléphone, la dernière ligne du menu (§ 8).
- **Prochaine course** : comme les cartes de Ma saison. Titre de cadre commun, chevron (`mrtIcone.droite`) en Texte discret à droite ; le nom (course · épreuve) en 1 rem, 600 ; lieu · format en 0,8 rem, Texte discret ; puis les lignes à libellé des cartes (`ob-lignes` : Date, Distance, Objectif, Inscription s'il reste à faire ; l'objectif en Accent), 0,55 rem au-dessus. Toute la carte ouvre la course (§ 11).
- **Mon PPS** : l'anneau de Ma nutrition (`nu-anneau`), en Accent, 4,6 rem ; dedans, le nombre en Space Mono, 1 rem, 700, et son unité en 0,7 rem, Texte discret ; à côté, le titre de cadre, le numéro en 1 rem, 600, la validité en 0,8 rem, Texte discret ; à droite, le rond du QR code (`mrtIcone.qr`). Dans une colonne étroite (ordinateur, tablette) : tout en colonne, centré, l'anneau à 5,75 rem. Anneau, nombre et validité en Alerte dès 30 jours avant la fin. Toute la carte ouvre la petite fenêtre (§ 11).
- **Aujourd'hui** : « Jour J » en libellé (Accent, jamais coupé), la course en Accent, 600, et un chevron ; « Demain » en libellé, la séance en Texte 0,8 rem, 0,75 rem au-dessus, sans filet, une course comme celle du « Jour J » ; **À régler** sous un filet (Bordure), 0,75 rem au-dessus et au-dessous : un libellé, puis des lignes à cocher, l'action en Texte et la course dessous en Texte discret ; pas d'Alerte pour une inscription ouverte (seule la date d'un résultat en retard).
- **Météo** (tuile de la carte Prochaine course) : un libellé à gauche (« D'habitude », « Au sommet ») dans une colonne commune, en libellé ; les valeurs à droite, alignées sur un même bord ; un seul écart de 0,3 rem entre deux lignes, qu'une ligne passe à la ligne ou non (interligne 1,5) ; l'altitude du sommet sous son libellé, en 0,65 rem. La prévision n'a pas de libellé : sa ligne commence dans la colonne des valeurs. Le même écart que la météo de la fiche d'une course (Objectif, § 5.4).
- **Passage** grand en-tête ↔ barre fine : 0,4 s, vite puis doucement. Rien ne saute : la nouvelle page part de l'endroit exact où était le menu et **glisse** jusqu'à sa place, menu et contenu ensemble ; l'en-tête quitté, posé juste au-dessus du menu, s'efface pendant ce temps et découvre le nouveau. De la barre au grand en-tête, l'inverse. Au téléphone, pareil. Aucun passage quand le grand en-tête était déjà hors de vue (page quittée plus bas), ni si l'appareil demande moins d'animations. Code commun : `passer` (`en-tete.js`), `is-quitte` ; contrôle « ouverture » du banc.
- **Sans page blanche** : pendant la visite, l'en-tête et le menu de la page précédente sont gardés ; la page suivante les dessine aussitôt, et son contenu arrive en fondu (0,2 s), le plus souvent tout de suite ([spécification générale](specification-generale.md), § 5 bis, « Vite d'une page à l'autre »). **D'une page à l'autre, jamais d'attente** (« Chargement… ») : si la base tarde, l'en-tête et le menu restent seuls. L'attente commune en bloc ne se montre qu'à l'**arrivée sur le site**, au milieu de l'écran, au-delà de **0,4 s**. Rien ne bouge à l'affichage.

## 10. Calendrier

Les couleurs des courses ne changent pas d'un thème à l'autre : la même famille doit se reconnaître partout.

| Rôle | Valeur | Emploi |
| --- | --- | --- |
| Route | `#2c8fd6` | Course sur route (tout ce qui n'est pas trail) |
| Trail | `#d9582a` | Course de trail |
| Encre | `#0b1220` | Texte écrit sur la couleur pleine d'une course |

Mêmes couleurs dans tous les thèmes (tons moyens, contraste ≥ 3:1 sur blanc comme sur noir) : Route `#2c8fd6`, Trail `#d9582a` ; séances : Sortie longue `#4a78e8`, Seuil `#aa7f00`, Fractionné `#e0453f`, Côtes `#9060e0`, Renforcement `#2f9e55`. Course non confirmée : fond à 50 % de la couleur.

**Liseré d'une séance** (toutes les vues du Calendrier, export, « Cette semaine » de Mon plan ; pas de légende ; variables dans `preparation.css`) : Sortie longue `#6b8cff`, Seuil `#e8c547`, Fractionné Rouge, Côtes `#b48ef0`, Renforcement `#5fbf7a` ; sur fond blanc `#2f5fc4`, `#a57a00`, Rouge, `#7a4fc4`, `#2e8a4a` ; Endurance, Récupération et nom libre : Bordure. L'intensité : les trois traits.

**Phases** : Base `#5fb49c`, Développement `#e6b84d`, Affûtage `#b48ef0`, Allègement `#8fa8c9`, dans les thèmes sombres ; sur fond blanc (Blanc et orange), plus foncées pour rester lisibles : Base `#2f7d69`, Développement `#946200`, Affûtage `#7a4fc4`, Deload `#52698a`. Après une course ou hors saison ([Préparation](module-preparation-specification.md), § 3.3 et 4) : **Récupération** `#d98bb0` (`#a14d78` sur fond blanc), traitée comme les autres phases (liseré, légende), mais son fond ne prend que les jours de récupération ; **Entretien** sans couleur : pas de fond au Calendrier, la couleur des jours (Case) dans la frise.

**Commun aux trois vues** (spécification § 2)

- **Cadre** : toute la page dans un cadre (Surface), comme les autres pages ; page sans en-tête (barre fine « Cap sur … »).
- **Barre du haut**, sur une ligne : à gauche, le menu « Vue » : un bouton à contour (§ 1) qui porte la vue ouverte et un chevron (0,75 rem, retourné quand la liste est ouverte) ; la liste comme l'infobulle des graphiques (Surface 2, Bordure, coins de 8 px, ombre légère, 12 rem de large au moins), le libellé « Vue » en tête, les choix en 0,85 rem, Texte (fond des jours au survol), le choix en cours en Accent, 600, avec un trait de 3 px à gauche. À droite, le plein écran (ordinateur), « ⋯ » (rond ; la liste commune `mrt-menu` s'ouvre sous la barre, à son bord droit) et « Aujourd'hui » (à contour), 0,6 rem entre deux. Téléphone : la même ligne, boutons resserrés (0,45 × 0,75 rem).
- **Période** (Année, Mois) : entre deux filets (Bordure), le titre au centre (1,05 rem, 600, Texte ; 0,95 rem sur téléphone), de chaque côté un rond (‹, ›) et la période voisine (0,8 rem, Texte discret, Accent au survol ; masquée sur téléphone). 
- **Légende** : 0,8 rem, Texte, pastilles de 1,1 × 0,75 rem ; groupes précédés d'un libellé : « Route », « Trail » (confirmée, option), « Phases » (Plan enfoncé). Sous la période ; Mois et Semaine : seulement la légende des phases, Plan enfoncé.
- **Jours** : un même fond pour tous les jours (Bordure à 70 % sur Surface), passé et mois voisins compris : seul le numéro d'un jour passé passe en Texte discret, et le contenu d'un jour voisin (Mois) à 50 %. Aujourd'hui : son numéro dans un rond Accent, texte Fond (les trois vues).
- **Course** : pastille pleine de la couleur de sa famille, nom en Encre, 600 (confirmée) ; couleur à 35 % sur Bordure, cadre de 1 px de la couleur pleine, nom en Texte (option) ; Texte discret, nom en Fond (courue). **Rendez-vous clé** : « ◆ » et texte en Texte discret. **Séance** : case à cocher en Accent, type en Texte discret, libellé en Texte (Texte discret quand elle est faite : la case cochée le dit, jamais de texte barré). **Carte d'une séance** (vue Semaine, Mon plan) : nom entier en 0,85 rem, 600, sur plusieurs lignes au besoin, les traits de l'intensité sur la première ; mesures en 0,75 rem, Texte discret ; faite, le réalisé d'abord, « prévu … » sur la ligne suivante ; séance hors plan importée, bord gauche de 4 px en pointillés Texte discret, ni traits d'intensité, « Strava · hors plan » en seconde ligne ; aucune question dessous (l'association se fait en cochant la séance du plan : tuiles « Ta séance sur Strava » en tête de la feuille « Effort et sensations »). **« + »** : rond de 1,5 rem, contour de 1 px et « + » (1 rem, 600) en Accent ; plein au survol (fond Accent, « + » en Fond).
- **Phases** (Plan enfoncé), Mois et Semaine : fond de la couleur de la phase à 38 % sur Surface, le même pour tous les jours de la semaine (passés et voisins compris), filet de la couleur pleine : 3 px en haut de la case (Mois), 4 px à gauche de la ligne (Semaine).

**Vue Année** (spécification § 3)

- **Grille** (3 et 6 mois) : une seule colonne de numéros (1 à 31) à gauche du bloc, de 2 rem (téléphone : 1,3 rem), numéro en gras, Texte discret, aligné à droite ; dans chaque case, l'initiale du jour à droite (Space Mono 0,65 rem, Texte discret à 40 %) ; 1 px entre deux jours ; 0,4 rem entre deux mois (téléphone : 0,25 rem) ; lignes de 1,5 rem (téléphone : 1,25 rem), cases jointives ; onglet du mois au-dessus de ses cases : 0,75 rem (téléphone : 0,65 rem), Texte, sur Bordure, coins hauts de 4 px ; le mois en cours en Accent, texte Fond ; collé sous la barre du haut en défilant ; jours en Bordure à 70 %, passés compris ; samedi et dimanche en Bordure (plus foncés sur fond blanc, plus clairs sur fond sombre : un cran plus marqués) ; filet de 2 px en Texte discret (90 %) sous chaque dimanche ; aujourd'hui : case cerclée de 2 px de Texte, numéro dans un rond Accent, texte Fond.
- **Course** : la case remplie comme une pastille (ci-dessus), le nom en 0,75 rem (téléphone 0,62).
- **Fond de phase** (Plan enfoncé) : la couleur de la phase à 38 % sur Surface, 52 % pour samedi et dimanche ; une case de course garde sa couleur.
- **Séances** (Année) : type en toutes lettres dans la case, 0,65 rem, Texte (Texte discret et précédé de « ✓ » quand faites). Mois : type en 0,65 rem, Texte discret, sur sa ligne, libellé dessous, chacun coupé s'il ne tient pas.
- **Liseré de phase** (Plan enfoncé) : 3 px à gauche de la case, couleur pleine de la phase (sur une case de course aussi) ; plus de barres de prépa.

**Vue Mois** (spécification § 4.5) : une ligne par semaine, son libellé à gauche, une colonne par jour ; séances en cartes (fond Surface, bord de 1 px, liseré de 4 px). L'ancienne grille d'une case par jour est retirée (27 nov. 2026).

**Vue Semaine** (spécification § 4.3)

- Titre de la semaine en libellé (la semaine en cours en Texte) ; lien d'action « ↑ Afficher les semaines passées » en tête.
- Lignes de 3,2 rem de haut au moins, 3 px entre deux ; colonne du jour de 3,2 rem (téléphone 2,6) : numéro en 1 rem, 600, nom du jour en 0,65 rem, Texte discret, centrés l'un sur l'autre ; aujourd'hui : ligne cerclée de 2 px de Texte. Courses et rendez-vous en 0,8 rem, séances en 0,85 rem (case de 1 rem) ; « + » de 1,5 rem au bout de la ligne.

**Phases, séances et avis (Mon plan, Calendrier)**

- **Semaine** : trait vertical de 4 px à gauche dans la couleur de sa phase (pointillé en Bordure pour « Sans objectif clair »), nom de la phase en 0,85 rem, 600, dans cette couleur ; titre en libellé ; une ligne par jour, à toute largeur ; aujourd'hui cerclé de 1 px de Texte.
- **Séance** : case à cocher en Accent, type en 0,65 rem, Texte discret, sur sa ligne, jamais coupé au milieu d'un mot (« … » s'il ne tient pas), libellé en 0,72 rem ; en Texte discret quand elle est faite (case cochée, pas de texte barré). Bouton « + » rond au bout de la ligne. Course du jour : pastille aux quatre couleurs ; rendez-vous clé : « ◆ » et texte en 0,68 rem.
- **Frise** des phases : cases de la couleur de la phase, côte à côte, largeur proportionnelle à leur nombre de semaines ; poignées de 8 px en Texte, curseur de redimensionnement.
- **Avis sur une course** (`pr-avis`, Mon plan seulement) : picto commun (`mrtIcone.valide`, `attention`, `interdit`) et niveau en 0,8 rem, 600 : Conseillée en Accent, Possible en Texte discret, Déconseillée en Alerte ; la raison en 0,8 rem, Texte ; « Sources : … » en 0,75 rem, Texte discret, liens `mrt-lien`.
- **Bouton « Personnaliser »** : bouton à contour (`mrt-btn`), icône de curseurs, sur la carte de l'Objectif de Mon plan, seul lieu de réglage ; il ouvre « Régler les phases ».
- **Fenêtres** (séance, Régler les phases) : comme la fiche (§ 1 et 6) : voile de la feuille d'une course (Fond à 75 %), panneau Surface avec cadre, 30 rem (44 rem pour Régler les phases) ; barre du haut fixe : la croix, précédée du crayon en lecture ; le bouton principal collé en bas (`cal-pied`) ; séance : zones titrées séparées d'un filet (Ressenti, Réalisé, Commentaire, Analyse), le gris (Surface 2) réservé au prévu d'une séance faite, « Ta séance sur Strava » à contour Accent ([Préparation](module-preparation-specification.md), § 5.5) ; titre en libellé ; libellés et champs communs (à 16 px sur écran tactile) ; « Supprimer la séance » (à contour Alerte, poubelle) ou « Revenir aux règles générales » (lien) seul en fin de contenu.


**Page Mon plan** (spécification Préparation, § 5)

- Dans un cadre (Surface), comme les autres pages. Titre de la préparation en 1 rem, 600, Texte, le nom de l'Objectif souligné d'un filet (lien vers sa page) ; « dim. 7 mars 2027 · J-138 » en 0,8 rem, Texte discret ; dessous, la place de la semaine (« Semaine 3 · Développement », ou « Début le lun. 16 nov. 2026 ») en 0,8 rem, 600, Texte. **Page de pilotage** : la frise fine (segments de 1,4 rem, repliée sous « Saison » sur téléphone), le bandeau de MyRunTools, « Cette semaine » ; le détail des semaines est dans le Calendrier.
- **Frise** : une colonne par semaine (0,9 rem au moins, 2 px d'écart), barre de 1,4 rem à la couleur de sa phase ; nom du mois (Space Mono 0,65 rem, Texte discret) sur la semaine où il commence, l'année sur le premier et en janvier ; dessous, un ▲ par course : Accent (Objectif), Texte (Préparatoire), Texte discret (Plaisir), contour seul (option) ; défile de gauche à droite quand elle ne tient pas. Légende dessous, 0,7 rem : les quatre signes, puis les six phases.
- **Mon profil** (bouton ; la feuille et la page : [Mon profil](module-profil-specification.md), mêmes lignes et même liste ; repère du Palmarès en cadre pointillé Accent sous le repère d'allure, « Reprendre » à contour) : bouton à contour en haut à droite, l'état du profil à sa gauche (0,8 rem, Texte discret ; Texte quand il est complet). La fenêtre est la feuille d'une course (§ 1, Fenêtres comme la fiche) : croix ronde à droite, rond « ‹ » à gauche sur une question, titre en libellé de la feuille ; titres de section communs, le compte « 4 sur 5 » à droite (Accent, Texte discret une fois complet) ; lignes groupées sur la couleur des jours, coins de 8 px, filet du fond entre deux, 2,9 rem de haut au moins : question en 0,85 rem Texte, réponse à droite en Texte discret (« À renseigner » en Accent), chevron ; choix d'une question : même liste, le choix en cours en Accent, 600, coché ; ma semaine : jours en pastilles (libellé de champ au-dessus), nombres de sorties et de renforcements en champs communs côte à côte ; message d'erreur en 0,75 rem, Alerte, sous le titre ; aucune phrase d'aide.
- **Mon plan, graphique « Volume »** (audit, lot 6b ; briques le 24 décembre 2026) : titre en libellé suivi du petit « i » de la légende (44 px à toucher ; types de séance, phases, ▲ Course, km-effort et « max. »), « max. 66 km-effort » à droite (0,75 rem, Texte discret) ; une barre par semaine, toutes dans la largeur (3 px d'écart, 7 rem de haut), faite de briques empilées (1 px d'écart, coins de 2 px), une par séance, à la couleur du type de séance (celle des liserés du Calendrier, neutre en Texte discret), la sortie longue en bas : prévue en contour de 1,5 px, faite en plein ; sous la barre, un trait de 3 px à la couleur de la phase ; la semaine en cours repérée d'un filet pointillé en Accent, la semaine touchée sur une Case ; les courses en ▲ dessous (Objectif en Accent) ; les bornes (début, Jour J) en libellé ; une légende faite / prévue. Le détail de la semaine sous un filet : titre en 1 rem, 600, la phase à sa couleur ; la raison en 0,8 rem, Texte discret ; le volume et la sortie longue en 0,8 rem. Le fil du plan ouvre le bandeau, en 0,8 rem, 600.
- **Fenêtre d'une séance** : en lecture d'abord, la même pour toute séance (audit n° 2, lot 6) : nom en 1 rem, 600 ; type et jour en 0,8 rem, Texte discret, suivis de « ✓ Faite » (Accent, 600, sans case) ou, à droite, du lien « Déplacer » (`mrt-lien`) ; chiffres (libellés communs, valeurs en 1 rem, Texte) entre deux filets ; blocs séparés d'un filet, titres en 1 rem, 600 ; jauge de l'effort en Accent sur Bordure, l'explication du niveau en 0,8 rem, Texte discret, dessous ; le visage choisi en Accent. En saisie : durée, distance et intensité côte à côte ; curseur de l'effort rempli en Accent sur Bordure, pouce Accent ; visages sans rond, le choisi en Accent ; zones sans cadre, un filet au-dessus.
- **Séances proposées par l'IA** : sous le titre du bloc, « Proposer les séances » (bouton principal), « 4 restantes ce mois-ci » (0,8 rem, Texte discret), un message d'erreur en Alerte ; aucune mention. La proposition en attente dans un cadre fin en Accent : titre en libellé, la recommandation de l'IA en 0,85 rem, Texte (un seul bloc), les semaines en pastilles quand on choisit, puis les boutons (un seul principal : « Tout accepter » ou « Accepter la sélection »). Sur téléphone, la liste des séances proposées sous la recommandation (une ligne par séance, le type en 0,65 rem, Texte discret).
- **Courses du plan** : titre en libellé ; une ligne par course, un filet (Bordure) entre deux : nom en 1 rem, 600 (lien souligné d'un filet), date et rôle en 0,8 rem, Texte discret, le rond « Régler les phases » d'un Objectif à droite ; l'avis dessous ; « Passer en Plaisir » à contour. **Préparatoire conseillée** : cadre en pointillé Accent, coins de 8 px (comme une séance proposée), texte en 0,85 rem, le début en gras ; courses repérées en liste, « Confirmer » à contour ; « + Ajouter une course » : le bouton principal de la page Saison (« + Course » sur téléphone).
- **Alertes** : une alerte : 0,8 rem, Texte, sur la couleur des jours, filet de 3 px en Accent à gauche, en haut du bloc. **Bandeau de MyRunTools** : la proposition repliée sur une ligne (« **Nouvelle proposition de MyRunTools** : » puis le texte coupé, 0,8 rem, Texte ; « Voir » en `mrt-lien` à droite) ; ouverte, le texte entier, la liste des séances et les boutons. **Cette semaine** : titre en libellé suivi du picto du Calendrier (petit rond, `mrt-rond is-petit`), le total à droite (0,8 rem, Texte discret) ; les lignes de la vue Semaine du Calendrier, séances en cartes (Surface, contour Bordure, coins de 8 px ; nom en 0,85 rem, 600 ; détail en 0,75 rem, Texte discret ; case « faite » à droite), « Repos » en 0,8 rem, Texte discret ; dans une ligne, le repère du jour (Allégé, Récupération) en 0,65 rem, Texte discret, et chaque séance proposée en 0,7 rem, Texte, contour Accent en pointillé .

## 11. Panneau des boutons

**Sept boutons, un sens chacun** (21 nov. 2026) : une forme dit ce qui va se passer avant qu'on touche. Tous dans la feuille de style partagée (`composants/en-tete.css`), en Space Grotesk, casse normale ; Accent au survol (souris seulement) ; contour Accent de 2 px au focus clavier ; estompés quand ils sont inactifs.

| Bouton | Classe | Apparence | Sens, et lui seul | Exemples |
| --- | --- | --- | --- | --- |
| Principal | `mrt-btn is-principal` | Pilule Accent pleine, texte Fond, 0,8 rem, 600 | L'action qui conclut l'écran ; **un seul par écran** | Enregistrer, + Course, + Repas, Se connecter, Partager, Compléter |
| Secondaire | `mrt-btn` | Pilule à contour fin (Bordure), texte en Texte ; icône facultative à gauche | Toute autre action | Personnaliser, Changer d'Objectif, Proposer une stratégie, Écrire moi-même, Proposer un objectif, Importer un tracé, Aujourd'hui, + Préparatoire, + Séance, les étapes des Premiers pas (sauf la prochaine à faire, en principal), Connecter Strava (Premiers pas) |
| Menu | `mrt-btn` + chevron (`mrtIcone.chevronBas`) à droite ; la liste : `mrt-menu`, une ligne par choix `mrt-menu-l` | Le secondaire, chevron vers le bas (il tourne à l'ouverture). Une exception, le menu du site sur téléphone : trois traits à gauche, pas de chevron (§ 8) | Ouvre une liste de choix ou d'actions rarement utiles, pour ne pas charger l'écran | Vue (Calendrier), Réglages du plan (Mon plan), Plus (Strava, Mon profil : Importer un export, Déconnecter) |
| Danger | `mrt-btn is-danger` | Pilule à contour Alerte, poubelle **et texte** « Supprimer … » ; plein Alerte au survol | Supprimer ; **toujours seul, en fin de contenu** de la fenêtre, loin d'« Enregistrer » (seul le bouton principal collé en bas vient après) | Supprimer la course, Supprimer la séance |
| Rond | `mrt-rond` (`is-fermer` pour la croix ; `aria-pressed` pour une bascule) | Cercle de 2 rem, icône dessinée (`mrtIcone`) en Texte discret ; Accent quand il est actif ou enfoncé | Une action connue par son icône ; nom dans `aria-label` et `title` | Fermer, Modifier la course (crayon, Palmarès compris), Filtres, Colonnes, Grouper, Réduire, Plein écran, Ajouter à l'agenda, ‹ ›, ⋯ (autres actions : Mon plan, Mon calendrier, page d'une course) |
| Petit rond + | `mrt-rond is-petit` | Cercle de 1,5 rem, « + » dessiné en Texte discret (Accent au survol), zone de toucher de 2 rem | Ajouter une séance dans la case d'un jour, **rien d'autre** | Calendrier, Cette semaine de Mon plan |
| Lien | `mrt-lien` (`is-danger` en Alerte) | Souligné, Texte discret, 0,8 rem, sans cadre ; chevron › (`mrtIcone.droite`) pour aller à une page du site, flèche ↗ pour un site extérieur | Aller ailleurs, ou une action mineure | Calendrier ›, Voir dans Mon plan ›, Site officiel ↗, Chercher sur Finishers ↗, Se déconnecter, Réorganiser, la date d'une course (petit calendrier, « Ajouter à l'agenda »), Compléter mon profil, Revenir aux règles générales, une course de « D'ici là » ou de « Courses de la préparation » |

**Pas des boutons**, à garder distincts :

| Élément | Classe | Sens, et lui seul |
| --- | --- | --- |
| Pastille | `mrt-pastille` | **Choisir** parmi d'autres (filtres, tri et colonnes, sexe) ; choisie : fond Accent, texte Fond ; jamais pour agir ni pour aller ailleurs. **Pastille de vue** (`is-vue` : Saison, Toutes de Ma saison) : la choisie en contour et texte Accent, jamais pleine, pour laisser le bouton principal seul en plein |
| Onglet | `pc-onglet` (dans `pc-onglets`) | Changer de volet dans une même page (page d'une course : Course, Parcours, Logistique) ; ouvert : Accent et trait de 2 px en Accent dessous ; les autres en Texte discret ; jamais pour agir |
| Réglage discret | `mrt-choix` | Un choix en texte (durée de l'Année : 3, 6, 12 mois) |
| En-tête triable | `mrt-tri` | Trier une colonne (Palmarès, tableau des Courses) |
| Tuile de choix | `ps-choix`, `ps-ligne-q` | Une question, une ligne par réponse (Mon profil, parcours de Mon plan) |
| Carte, case, point | `ob-carte`, `cal-carte`, `ps-sem`, `mg-pt`, `ac-course` et `ac-licence` (cartes Prochaine course et Mon PPS d'En un coup d'œil), `mrt-profil` (profil de la saison de l'en-tête, vers Ma saison), `mt-tuile` (tuile météo de cette carte, lien vers meteoblue), `lp-ligne` (point clé ou ravitaillement d'un parcours : montre son tronçon sur la carte et le profil, au survol comme au toucher), `lg-art-ouvrir` et `lg-eq-l` (ligne d'un article du matos, d'un équipement : ouvre sa petite feuille), `ps-carte` (carte de licence ou de PPS en image, et sa vignette : l'ouvre en plein écran, sur fond blanc) | Tout le bloc s'ouvre d'un toucher |
| Case à cocher | `mrt-coche` | « Faite » d'une séance, « Au menu » |
| Confirmation | `mrtConfirmer` | Encadré sur le voile : question, « Annuler » (ou « Continuer la saisie »), l'action (en Alerte pour Supprimer, Fermer sans enregistrer) |

**Exceptions** : la **languette BÊTA** (`mrt-beta`, le temps de la bêta) : texte vertical Space Mono 700, micro, Accent, fond Surface, contour Accent, jamais pleine ; collée au bord droit, dans la marge de la page ; zone de toucher de 24 px de large seulement, pour ne pas capter les boutons du bord des cartes ; son menu est la liste commune (`mrt-menu`) ; « Inscription ouverte » reste un lien souligné en Alerte, parce qu'elle signale un état (on peut s'inscrire) ; le bouton officiel « Connect with Strava » (`mrt-strava`, image fournie par Strava, imposée par sa charte), dans Mon profil seulement ([Connexion Strava](module-strava-specification.md), § 7).

**Avant tout nouveau bouton** : chercher dans les sept celui qui a le même sens et le reprendre tel quel. Si aucun ne convient, on en discute avant d'en créer un huitième. Le banc d'essai (groupe « boutons ») vérifie qu'aucun bouton n'est hors de ces classes, qu'il n'y a jamais deux boutons principaux sur un écran, et que « Supprimer » est seul en fin de contenu (seul le bouton collé en bas vient après).

## 12. Glossaire

Une notion, un mot : ces noms valent pour tout texte affiché (libellés, boutons, infobulles, champs), les spécifications et le banc d'essai (groupe « vocabulaire »). Les noms internes (fichiers, clés rangées en base, classes) ne changent pas.

| Notion | Mot retenu | À ne plus écrire |
| --- | --- | --- |
| Effort perçu d'une séance (1 à 10) | **Très facile** (1-2), **Facile** (3-4), **Soutenu** (5-6), **Difficile** (7-8), **Très difficile** (9), **Maximal** (10) | un type de séance (Endurance fondamentale, Seuil, VMA) pour dire l'effort, charge, UA |
| Changer le jour d'une séance à faire | **Déplacer** | un crayon seul, Déplacer la séance (gardé pour les lecteurs d'écran) |
| Page des courses à venir (menu, titre, lien d'En un coup d'œil) | **Ma saison** (fichier `objectif.html`, clé « Objectif ») : les courses choisies, rangées en saison | Saison seul, Objectif & plan, Plan & objectifs, Feuille de route |
| Course choisie pour l'en-tête et mise en avant dans Ma saison | **Objectif principal** (Préférences : toute course à venir ; par défaut le dernier Objectif de Mon plan, sinon la plus lointaine) ; l'en-tête garde la formule « Cap sur … » ; à ne pas confondre avec le **rôle** Objectif (Mon plan) | « Cap » seul, comme étiquette ; course principale |
| Rôle d'une course | **Objectif**, Préparatoire, Plaisir | |
| Module qui construit le plan | Page **Mon plan** (menu, titre, lien d'En un coup d'œil ; clé « Préparation ») ; les phases se règlent **dans Mon plan seulement** (bouton **Personnaliser** de la carte de l'Objectif, qui ouvre la fenêtre **Régler les phases**) ; « plan » dans « Paramétrer le plan », « Courses du plan » ; la frise montre tout le plan | plan de saison, prépa, Saison (pour la frise), Plans des courses, page Préparation, Paramétrer le plan, rond « Régler les phases » |
| Parcours de Mon plan | **Construire mon plan** (bouton final) ; **Changer d'Objectif** (le relancer, carte de l'Objectif) ; **Niveau** (Débutant, Intermédiaire, Confirmé, Expert) | Je cours depuis, Générer mon plan, programme |
| Jugement d'une course dans le plan | **avis** : **Conseillée**, **Possible**, **Déconseillée** ; **Préparatoire conseillée** (type de course et fenêtre) | recommandée, à éviter |
| Temps à viser proposé pour une course | **Proposer un objectif** ; niveaux **Assuré**, **Réaliste**, **Ambitieux** ; **Ajouter à l'objectif** | Prudent, Sûr, Optimiste |
| Phases affichées au Calendrier | **Afficher les phases** (menu « ⋯ ») | Plan (bouton), Phases de prépa |
| Période qui mène à un Objectif (de la première semaine de phase au jour de la course) | **préparation** (« Courses de la préparation », « préparation de 16 semaines », « hors préparation ») ; **Ma saison** reste seulement le nom de la page des courses à venir | saison (pour cette période), inter-saison |
| Phase d'allègement (semaine plus légère dans le développement) | **Allègement** (valeur stockée `deload`) | Deload |
| Texte libre d'une course | **Description** | Pourquoi cette course, Rôle dans la préparation |
| Légende des points du graphique de Ma saison | **Course** (point plein), **Option** (point vide), **Objectif** (losange) | Course de préparation, Course en option |
| Parcours de Mon plan, ce que vise le coureur | **But** : **Finir**, **Viser un temps** ; le temps choisi : **Temps visé** | Objectif chrono, Performer |
| Quantité d'entraînement choisie | **Engagement** : **En douceur**, **Équilibré**, **Engagé** | Niveau d'engagement, Normal |
| Durée max laissée au plan | **Selon le plan** | Illimité, Sans limite |
| Test sans repère d'allure | **test de 6 min** (libellé « Fractionné : test de 6 min ») | demi-Cooper (seulement en source) |
| Section du ressenti d'une séance faite | **Ressenti** | Retour sur la séance, « à noter » |
| Séance soutenue au seuil, en continu ou en blocs | **Seuil** ; l'allure de la course visée est un détail du libellé (« allure semi », « allure marathon »), pas un type | Tempo, allure spécifique (comme type) |
| Plan sans Objectif | **Me maintenir en forme** (choix du parcours) ; ses semaines sont en phase **Entretien** ; **distance d'entretien** : Courte, Moyenne, Longue | Mode forme, maintien (à l'écran) |
| Type de séance très facile entre deux séances dures | **Décrassage** (nom court « Décr. ») ; la phase garde le nom **Récupération** | Récupération (pour une séance) |
| Lecture d'un parcours | **Ravitaillement** (ce qu'on y trouve : **Eau**, **Solide**), **Points clés**, **tronçon** (entre deux ravitaillements, ou d'une stratégie), **Passage** (l'heure à un point), **Arrêt** (minutes prévues à un ravitaillement), **Barrière** (heure limite) et sa **marge** (d'avance, de retard), **À prévoir** (glucides et eau d'un tronçon) | Ravito, segment, cut-off |
| Compte à rebours | « 138 j » (pages et profil de la saison) | J-138, « 311 jours » |
| Dessin de la saison au bas de l'en-tête | **profil de la saison** | frise (réservée à Mon plan), ligne de temps |
| Modules absents du menu | **Ajouter des modules** (lien d'En un coup d'œil, ligne du menu) | Pour aller plus loin |
| Préférences | **Réglages** (partie de Mon profil, où mène la pastille aux initiales ; infobulle « Mon profil et réglages ») ; groupes Apparence, Mon espace, Compte et partage ; rubrique **Modules** (les options à activer) | Préférences utilisateur, Paramètres |
| Exporter | bouton **Exporter** (infobulle « Exporter : imprimer ou PDF ») | Exporter (imprimer ou PDF) comme libellé |
| Flèches | icônes dessinées (`mrtIcone`), jamais un caractère tapé (→, ←, ↑, ▲) | |
| Choix du Calendrier (Semaine, Mois, Année…) | menu **Vue** | Périodicité |
| Toutes les courses | vue **Toutes** de **Ma saison** (pastilles Saison et Toutes), en cartes ou en tableau : toutes les courses, resserrées par le bouton **Filtres** ; l'ancien module Les courses (clé « Courses à surveiller ») | Mes courses, Courses à surveiller, vues À surveiller / À venir |
| État du site avant sa version stable | **Version bêta** | Test, essai, préversion |
| Statut d'une course pas encore décidée | **Repérée** (valeur stockée `a_surveiller`) | À surveiller, candidate |
| Courses courues, et repérées dont la date est passée | **Courses passées** (Ma saison, vue Toutes) | Anciennes courses, historique |
| Courses déjà courues | **Courses courues** (Ma saison, vue Saison, à déplier) ; vue et pastille **Courues** ; module **Mon palmarès** (menu et titre ; clé « Palmarès ») | Déjà couru |
| Page d'accueil du site | **En un coup d'œil** | Accueil |
| Ce qui attend sans être daté d'aujourd'hui (inscription, résultat) | **À régler** (groupe du bloc Aujourd'hui) ; « À faire » reste l'état d'une séance | Todo, À faire (pour ce groupe) |
| Une course d'un groupe d'options | **option** | candidat, candidate |
| Séance de course | **Séance** ; type **Course à pied** ; « sortie » seulement dans « sortie longue » ; **Séance** aussi dans Nutrition (« Ajouter une séance ») | Sortie, Entraînement (séance), activité (séance), Plus longue sortie |
| Séance de renforcement | **Renforcement** (nom court « Renf. ») | Musculation, Renfo |
| Type d'une séance d'un autre sport | **Le nom du sport dans Strava**, tel quel, et ses groupes (Sports sur roues, Sports de raquette…) : « Sortie VTT », « Entraînement », « HIIT » ([Connexion Strava](module-strava-specification.md), § 4 bis) ; seule exception, « Entraînement aux poids » s'appelle Renforcement. « Sortie » et « Entraînement » ne valent ici que dans ces noms | Musculation, noms traduits ou inventés |
| Inscription à une course | **Inscription** (bloc, ligne des cartes) ; **Ouverture des inscriptions** (Calendrier, toutes vues) ; **Dossard** pour le numéro seul | Dossard comme libellé d'un bloc |
| Ce qui décrit le coureur (mesures, niveau, semaine, santé) | **Mon profil** (page, onglet, feuille commune ; sections **Moi**, **Mon niveau**, **Ma semaine**, **Santé** ; la page ajoute **Strava** en tête et **Mon matériel** en dernier) | Mes mesures, Mon profil de coureur, profil d'entraînement |
| Ce qui permet de prendre un dossard | **Licence ou PPS** (section, question) ; **Mon PPS**, **Ma licence** (carte et fenêtre d'En un coup d'œil) ; **Valable jusqu'au** ; **Renouveler** ; **Carte** (l'image : **Ajouter ma carte**, **Remplacer**, **Supprimer la carte**) | Pass, certificat, date d'expiration |
| Menu des actions rares de la section Strava (Importer un export, Déconnecter) | bouton Menu **Plus** | Options, Autres actions, Connexions (ancien nom de la section) |
| Ma nutrition (menu et titre ; clé « Nutrition ») | **Ma nutrition** | Nutrition seul dans le menu |
| Zone cardiaque 3 (70 à 80 %) | **Endurance active** | Tempo |
| D+ par km couru, comparé à celui des Objectifs | **Vers ton Objectif** (Mes stats) | Écart de spécificité |
| Indicateurs de Mes stats, un par ligne | **Mois par mois** ; **Progression** reste le graphique de Mon palmarès | Bilan de la période, Progression (pour Mes stats) |
| Allures et zones cardiaques, dans Mes stats | **Repères d'entraînement** | |
| Page des statistiques | **Mes stats** (menu, titre ; clé « Stats ») ; **activité** seulement pour ce qu'on importe (feuille « Importer mes activités ») : une fois importée, c'est une séance | Mes statistiques, Stats seul |
| Compte d'un autre utilisateur | **espace** (« Voir son espace », « Revenir à mon espace », « Espaces partagés avec moi ») | site de, mon site, son site, Sites partagés |
| Enregistrer une saisie en base | **Enregistrer** ; **Valider** seulement pour un brouillon pas encore rangé (aujourd'hui aucun écran : le formulaire d'une course neuve n'ouvre plus la fenêtre du plan) | Sauvegarder, Valider pour une saisie rangée |
| Supprimer | **Supprimer** une donnée (course, séance, aliment) ; **Retirer** une personne ou un élément d'une liste | Effacer |
| Remettre à zéro | **Réinitialiser** (filtres, ordre) ; **Revenir aux règles générales** (plan) | Effacer les filtres, Rétablir, Recalculer |
| Ajouter | **Ajouter** (course, séance, aliment) | Créer |
| Modifier une course | **Modifier la course** (crayon d'une ligne, fiche entière ; bouton de sa page, qui montre les crayons, puis **Terminé**) ; **Tout modifier** (menu « ⋯ » de sa page) ; crayon d'une zone : **Modifier : Objectif** (infobulle) | « Modifier » seul |
| L'organisation, et la course choisie chez elle | **Événement** (Trail du Lac), **Épreuve** (Le Tour du Lac) : fiche, tableau des courses ; **course** reste le mot pour l'ensemble | Course et Parcours comme noms de ces deux champs ; Parcours est la rubrique du tracé |
| Objectif d'une course, dans la saisie | **Ce que tu vises** (**Ce que tu visais** une fois courue) et son **Temps** ; à la lecture, **Objectif** | Objectif comme nom du champ |
| Lien vers les résultats | **Page des résultats** ; le jour J, « Résultats · **En direct** » | Classement complet, Résultats en direct comme nom du champ |
| Présentation d'une course | **À propos** | À propos de la course |
| Quitter une saisie | **la croix** (Fermer) ; après une saisie, la confirmation propose **Continuer la saisie** et **Fermer sans enregistrer** ; **Enregistrer** est le seul bouton qui range | Annuler pour quitter une fenêtre, Abandonner |

## 13. E-mails

Un seul gabarit pour tous les e-mails envoyés par la base (confirmation de l'adresse, réinitialisation du mot de passe, et tout nouvel e-mail) ; modèles prêts à coller : `supabase/emails/`.

| Élément | Règle |
| --- | --- |
| Fond | Gris très clair `#f3f5f9`, marge de 32 px autour du cadre (16 px sur les côtés) |
| Cadre | Blanc, 480 px de large au plus (toute la largeur sur téléphone), bordure fine `#dde3ee`, coins de 8 px, marges intérieures de 32 px |
| Titre | « MyRunTools », 22 px, gras, Fond `#060b14` |
| Filet | Sous le titre : 40 × 3 px, Accent `#ffb700` |
| Texte | « Bonjour, » puis la phrase de l'e-mail : 15 px, interligne 22 px, `#1c2433` |
| Bouton | Le seul lien de l'e-mail : fond `#060b14`, texte Accent `#ffb700` en gras 15 px, coins de 6 px, 12 × 24 px de marge ; un verbe à la première personne (« Confirmer mon adresse », « Choisir un mot de passe ») |
| Mention | Sous le bouton : durée du lien et « Si vous n'avez rien demandé, ignorez cet e-mail… », 13 px, `#5b6678` |
| Technique | Tableaux (`role="presentation"`), styles en ligne, police Arial : lisible dans toutes les messageries ; `noindex` ; vouvoiement |
