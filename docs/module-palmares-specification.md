# Palmarès · spécification fonctionnelle

Version 1.42 · 23 décembre 2026 · [Retour au sommaire](README.md) · Palmarès vide : une phrase et « + Course » ; tablette tenue en hauteur : le nom passe à la ligne, le temps et l'allure restent en vue (§ 11).

## 1. Objet

Le Palmarès liste les courses déjà courues par l'utilisateur, avec leurs résultats. Il sert à retrouver une course, à comparer ses résultats et à repérer ses records.

- **Deux temps** : d'abord la consultation (tri, filtres, regroupement par type, choix des colonnes) ; puis, quand la base de données sera en place, l'édition (§ 10).
- **Hors périmètre** : la présentation visuelle (document séparé) ; l'import automatique de données (montre, applications de sport).

## 2. Colonnes

Affichées par défaut, de gauche à droite :

| # | Colonne | Contenu | Saisie |
| --- | --- | --- | --- |
| 1 | Date | Jour de la course | Date |
| 2 | Course | Course et parcours (« Forez Trails · L'Olmetoise ») ; la course seule quand elle n'a pas de parcours (« Biscatrail ») | Texte |
| 3 | Type | Type de course (§ 3) | Choix |
| 4 | Format | Format de la course dans son type (§ 3) : 10 km, Trail court, Triathlon M… | Choix |
| 5 | Distance | Distance officielle, en km | Nombre |
| 6 | D+ | Dénivelé positif officiel, en m | Nombre |
| 7 | Temps | Temps réalisé | Durée |
| 8 | Allure moyenne | Allure moyenne, par km | Durée |

Facultatives, affichées à la demande depuis le bouton rond « Colonnes » (§ 9) :

| # | Colonne | Contenu | Saisie |
| --- | --- | --- | --- |
| 9 | Vitesse | Vitesse moyenne, en km/h, tirée de l'allure moyenne | Nombre, calculé |
| 10 | Classement | Place au classement général | Nombre |
| 11 | Classement catégorie | Place dans sa catégorie d'âge | Nombre |
| 12 | Classement sexe | Place parmi les coureurs du même sexe | Nombre |
| 13 | Distance montre | Distance mesurée par la montre | Nombre |
| 14 | D+ montre | Dénivelé mesuré par la montre | Nombre |
| 15 | Temps montre | Durée enregistrée par la montre | Durée |
| 16 | Allure moyenne montre | Allure moyenne affichée par la montre | Durée |
| 17 | Vitesse montre | Tirée de l'allure moyenne montre | Nombre, calculé |
| 18 | FC moyenne | Fréquence cardiaque moyenne, en bpm | Nombre |

Chaque classement peut porter un effectif, facultatif : le nombre de classés, quand il est connu.

## 3. Types et formats

Liste fermée, commune à toute l'application : on choisit une valeur, on ne la tape pas. Le format se choisit à la main, parmi ceux du type choisi.

| Type | Formats |
| --- | --- |
| Course sur route | 5 km · 10 km · 20 km · Semi-marathon · Marathon · Ultra-marathon · 100 km · Course en heure |
| Trail | Trail découverte · Trail court · Trail long · Ultra-trail |
| Marche | Marche découverte · Marche longue · Marche ultra |
| Fast hiking | Ultra-randonnée · Randonnée rapide |
| Triathlon | Triathlon XS · Triathlon S · Triathlon M · Triathlon L · Ironman 70.3 · Triathlon XL · Ironman |

**Trail, selon la distance officielle** (usage de la FFA) : découverte moins de 21 km ; court de 21 à 41 km ; long de 42 à 79 km ; ultra-trail 80 km et plus.

## 4. Données de la course et données montre

- **Données de la course** : distance et D+ annoncés par l'organisateur ; temps, allure et place saisis par l'utilisateur.
- **Course sans classement officiel** : la colonne Classement reste vide.
- **Course non terminée** : « DNF » dans la colonne Temps ; elle n'entre pas dans les records ; au tri par temps, elle se range avec les valeurs vides, en fin de liste.
- **Données montre** : facultatives, elles servent d'information.
- **Allure et vitesse** : deux façons d'écrire la même donnée (vitesse en km/h = 3 600 ÷ allure en secondes par km). Quand une seule des deux est renseignée, la page calcule l'autre, en italique, avec la mention « calculée » au survol ; quand les deux le sont, chacune est affichée telle que saisie. Même règle pour l'allure et la vitesse montre. Arrondis : allure à la seconde, vitesse au dixième. Tri et filtres utilisent aussi les valeurs calculées.
- **Valeur absente** : « — ». En dehors de l'allure et de la vitesse, aucune valeur n'est estimée ni recalculée.

## 5. Records 🥇

- Dans un format à distance fixe, la course au meilleur temps porte 🥇.
- Distances fixes : 5 km, 10 km, 20 km, semi-marathon, marathon, 100 km et tous les formats de triathlon. Les autres formats (ultra-marathon, course en heure, trail, marche, fast hiking) n'ont pas de record : les épreuves n'y sont pas comparables d'une course à l'autre.
- **Calcul automatique** par la page (JavaScript), jamais saisi à la main. Il est refait à chaque affichage et après chaque ajout, modification ou suppression :
  1. écarter les courses sans temps et celles des formats sans record ;
  2. regrouper les courses restantes par format ;
  3. dans chaque groupe, retenir le temps le plus court, comparé en secondes ;
  4. marquer 🥇 la course qui a ce temps ; en cas d'égalité, toutes celles qui l'ont.

## 6. Tri

Toutes les colonnes affichées se trient. L'ordre dépend du type de donnée :

| Type de donnée | Colonnes | Ordre par défaut | Ordre inverse |
| --- | --- | --- | --- |
| Date | Date | Plus récente d'abord | Plus ancienne d'abord |
| Texte et choix | Course, Type, Format | A → Z | Z → A |
| Nombre | Distances, D+, vitesses, classements, FC | Croissant | Décroissant |
| Durée | Temps, allures | Plus court d'abord | Plus long d'abord |

- **Classements** : triés sur la place, pas sur l'effectif (476e / 873 se range comme 476).

- **À l'ouverture** : tri par date, la plus récente en haut.
- Toucher l'en-tête d'une colonne la trie dans son ordre par défaut ; le toucher à nouveau inverse l'ordre.
- **Indicateur de tri** : chaque en-tête porte deux petites flèches, haut et bas, pour signaler que la colonne se trie. Sur la colonne triée, la flèche du sens choisi est mise en avant.
- **Texte** : ordre alphabétique, sans tenir compte des majuscules ni des accents (« Épicurienne » se range avec les E) ; les nombres y sont rangés par valeur (« 5 km » avant « 10 km »).
- **Durées** : triées sur leur valeur, pas sur le texte (00:49:18 passe avant 01:04:24).
- **Valeurs vides** : toujours en fin de liste, dans les deux ordres.
- **Égalité** : départagée par la date, la plus récente d'abord.

## 7. Filtres

Toutes les colonnes affichées se filtrent, selon leur type de donnée :

| Type de donnée | Filtre | Exemple |
| --- | --- | --- |
| Date | Une année (pastilles « Toutes », 2026, 2025…), ou une période du … au … | Les courses de 2025 |
| Texte | Le champ contient le texte tapé, sans tenir compte des majuscules ni des accents | « sete » trouve « Sète » |
| Choix | Une ou plusieurs pastilles choisies, parmi les valeurs présentes dans le tableau | Trail découverte et Trail court |
| Nombre et durée | Minimum, maximum, ou les deux ; un temps s'écrit `hh:mm:ss` (chiffres seuls, `000000` en fond), une allure `m:ss` | Temps sous 02:00:00 |

- **Panneau de filtres** : un bouton rond « Filtres » (trois traits), au-dessus du tableau, ouvre un panneau qui se déplie au-dessus du tableau : d'abord « Trier par » (une pastille par colonne affichée ; toucher celle du tri en cours inverse le sens, ↓ ou ↑), puis un réglage par colonne affichée. Les choix se font par pastilles (choisie : pleine) et s'appliquent aussitôt. Le bouton porte le nombre de filtres actifs en pastille. Le même bouton, ou le rond « Réduire » (chevron vers le haut) en haut à droite du panneau, le replie ; les filtres restent actifs.
- **Pied du panneau** (`mrt-pied-panneau`, le même que dans Ma saison) : « Réinitialiser » à gauche, seulement avec un filtre actif ; à droite, « Voir 12 courses » (« Voir 1 course » ; « Aucune course », inactif, si rien ne correspond) : le nombre suit les choix, un toucher ferme le panneau et ramène au début de la liste. Il reste collé en bas de l'écran tant que le panneau est plus haut que lui.
- À côté des boutons, seulement quand un filtre est actif : le nombre de courses affichées, par exemple « 4 courses sur 7 », et, panneau fermé, une action unique qui les efface tous (sur téléphone, tous deux sur une seconde ligne). Sans filtre, rien n'est affiché.
- Les filtres de plusieurs colonnes se cumulent : une course doit les passer tous.
- Plusieurs valeurs cochées dans une même colonne : une seule suffit.
- Une course sans valeur dans une colonne filtrée est écartée.
- Le tri s'applique aux courses filtrées.
- Masquer une colonne retire son filtre.
- Tri et filtres ne sont pas gardés en mémoire : chaque ouverture revient à la vue par défaut (seul le regroupement est retenu, § 8).

## 8. Regroupement par type

Pour ceux qui veulent un tableau par pratique, sans perdre la vue globale.

- Un bouton rond « Grouper par type » (icône de couches), juste à droite du bouton « Filtres » ; il passe en couleur d'accent quand le regroupement est actif. **Activé par défaut** à la première visite. Désactivé : la vue globale, un seul tableau.
- Activé : le tableau est découpé en groupes, un par type présent, dans l'ordre de la liste de référence (§ 3). Chaque groupe s'ouvre par un intertitre sur toute la largeur, « Trail · 4 courses » ; le toucher replie ou déplie le groupe.
- Un seul tableau : les colonnes restent alignées d'un groupe à l'autre.
- **Tri** : à l'intérieur de chaque groupe ; les groupes gardent l'ordre de référence.
- **Filtres** : appliqués à tous les groupes ; un groupe vide est masqué ; le compteur reste global (« 4 courses sur 7 »).
- **Colonne Type** : masquée tant que le regroupement est actif, redondante avec les intertitres ; elle revient quand on le désactive. Son filtre reste disponible.
- **Records 🥇** : inchangés.
- **Mémoire** : le dernier choix (groupé ou non) est retenu d'une visite à l'autre, sur l'appareil en attendant la base de données, puis dans le compte.

## 9. Plus d'infos : choix des colonnes

- Un bouton rond « Colonnes » (icône de colonnes, infobulle « Ajouter ou retirer des colonnes »), dans la barre après le regroupement, ouvre la liste de toutes les colonnes (§ 2), chacune en pastille, pleine quand elle est affichée ; il est en Accent tant que la liste est ouverte, et un rond « Réduire » (chevron vers le haut) en haut à droite de la liste la replie.
- Au départ, les colonnes affichées par défaut sont cochées, les facultatives décochées.
- Date et Course restent toujours affichées.
- Cocher une colonne l'affiche, la décocher la masque. Masquer une colonne retire son filtre et, si elle était triée, ramène le tri par date.
- Avec la base de données, le choix de chaque utilisateur est retenu d'une visite à l'autre.

## 10. Édition

Chacun ajoute, modifie et supprime ses courses courues dans la page, sans autre outil.

- **Ajouter** : un bouton principal « + Course » (nom complet en infobulle), tout à droite au-dessus du tableau, ouvre la fiche vide.
- **Consulter** : toucher une ligne (ou cliquer dessus) ouvre la consultation de la course courue, avec le résultat en tête ([spécification d'Objectif](module-objectif-specification.md), § 3.8) ; le crayon de la feuille passe en édition.
- **Modifier** : un crayon, au bout de la ligne, apparaît au survol de la ligne et ouvre directement la fiche, remplie. Sur un écran tactile, sans survol, le crayon reste visible au bout de la ligne.
- **Fiche** : la fiche d'une course, commune avec Objectif ([spécification d'Objectif](module-objectif-specification.md), § 3.8), dans la feuille d'une course (barre « Annuler · Enregistrer », le mode en libellé dessous ; plein écran sur téléphone). Mêmes blocs, dans le même ordre, pour une course courue et une course à venir : Course, Résultat, Montre, Inscription (numéro, prix), Parcours, Logistique. Course et Résultat sont ouverts, les autres repliés. Le curseur est dans le champ Course.

| Bloc (propre à une course courue) | Champs |
| --- | --- |
| Résultat | Sur une seule ligne : temps, case « DNF » et allure moyenne ; puis les classements : place et effectif au général, sur toute la largeur ; catégorie d'âge (liste de la Fédération française d'athlétisme : CA, JU, ES, SE, M0 à M10), place et effectif en catégorie, trois champs sur la ligne ; place et effectif par sexe, sur toute la largeur |
| Montre | Temps et distance ; D+ et D− ; allure moyenne et FC moyenne |

- **Données de préparation** (rôle, objectif, précisions, stratégie, logistique, liens) : visibles et modifiables, repliées ; une course marquée courue les garde.
- **DNF** (course non terminée ; la case ne porte que ce libellé, décidé le 10 nov. 2026) : cochée, elle vide et grise le temps et l'allure moyenne ; la course est rangée sans temps ni allure.
- **Vitesse** : plus saisie ; à l'enregistrement, elle est calculée depuis l'allure moyenne (3 600 ÷ allure, en km/h, deux décimales) et rangée. Même règle pour la vitesse montre. Une course qui n'avait qu'une vitesse reçoit son allure moyenne à l'ouverture du formulaire, pour ne rien perdre.

- **Obligatoires** : date, course, type et format. Les autres champs, parcours compris, peuvent rester vides.
- **Exemples** : chaque champ à saisir montre, en discret, un exemple du format attendu (« ex. Forez Trails », « ex. 24,4 », « ex. 49:18 ou 4918 ») ; il disparaît dès qu'on écrit.
- **Contrôles de saisie** :
  - seuls les formats du type choisi sont proposés ; pour un trail, celui qui correspond à la distance (§ 3) est choisi d'office, et reste modifiable ;
  - nombres positifs ; date du jour ou passée ;
  - durées : `49:18`, `1:56:05`, `01:56:05`, ou chiffres seuls lus par la droite (`4918` = 49:18, `15605` = 1:56:05), le clavier numérique des téléphones n'ayant pas de « : » ;
  - allure moyenne : la vitesse s'en déduit (§ 4).
- Un champ en erreur est signalé sous le champ ; « Enregistrer » reste sans effet tant qu'une erreur demeure.
- **Enregistrer** range la course et met à jour le tableau (tri, filtres, records) ; **la croix** (barre du haut, toujours visible) ferme sans rien changer, après « Tes modifications ne sont pas enregistrées. » s'il y a eu une saisie ; « Enregistrer » est en bas de la fiche. Le retour du navigateur ou du téléphone fait comme la croix : la fiche se ferme, le Palmarès reste.
- **Supprimer la course** : seulement dans la fiche d'une course existante, bouton à contour rouge avec une poubelle, en bas, après une confirmation (« Supprimer cette course ? Cette action est définitive. »).
- **Course ajoutée ici** : statut Confirmée, état Courue, sans rôle.
- **Site partagé en lecture seule** : ni bouton d'ajout, ni crayon ; toucher une ligne ouvre la consultation, sans crayon.
- **Depuis la page Objectif** (avec ce module) : cocher une course comme faite ouvre la même fiche, pré-remplie de ce que la page Objectif connaît ; à l'enregistrement, la course passe à l'état Courue et rejoint le Palmarès.

## 11. Affichage des valeurs

| Donnée | Format | Exemple |
| --- | --- | --- |
| Valeur absente | Tiret | — |
| Course non terminée | Dans la colonne Temps | DNF |
| Date | Jour, mois abrégé, année | 4 oct. 2026 |
| Distance | Kilomètres, une décimale | 21,1 km |
| D+ | Mètres | 932 m |
| Temps | Toujours heures:minutes:secondes, sur deux chiffres chacune | 00:49:18 · 01:56:05 |
| Allure moyenne | Minutes:secondes par kilomètre | 5:24 /km |
| Vitesse | Kilomètres par heure, une décimale | 11,1 km/h |
| Classement | Place, suivie de l'effectif quand il est connu ; première place « 1re » pour une coureuse (sexe renseigné dans le Profil), « 1er » sinon | 1 951e · 476e / 873 · 1re |
| FC | Battements par minute | 150 bpm |

**Page et téléphone**

- La page n'a pas d'en-tête : elle commence par la barre fine et le menu, puis la barre (Filtres, regroupement, « + Course »), le tableau, qui garde son cadre (un bloc de données garde le sien, design § 1), puis le graphique de progression (§ 12).
- **Titre du tableau** : « Résultats », en haut de son cadre, au style du titre « Progression » (Space Grotesk 0,85 rem, 600, Texte) ; le cadre a les mêmes marges que celui du graphique (0,9 rem en haut ; sur téléphone, 0,8 rem : « Résultats » est aligné sur « Progression »). Les en-têtes de colonne sont calés en haut : un titre sur deux lignes (« ALLURE MOYENNE ») ne fait pas descendre les autres.
- Tableau plus large que l'écran : il défile sur le côté ; au bord droit, un dégradé et une flèche en Accent montrent qu'il continue (retirés une fois au bout). Jusqu'à 600 px de large, trois colonnes tiennent sans glisser, dans l'ordre : (43) **Date**, le jour puis l'année dessous ; (44) **Course**, le nom entier sur plusieurs lignes au besoin, et dessous la distance et le D+ ; (45) **Temps**, 🥇 compris, et l'allure moyenne dessous. Les autres (Format, et les facultatives) sont à droite ; le nom reste au bord gauche quand elles glissent. Une colonne masquée (§ 9) l'est aussi sous le nom ou le temps. Trier par distance, D+ ou allure passe par « Trier par » (§ 7). Téléphone tenu en hauteur : une ligne discrète **sous le tableau** : « Fais glisser le tableau ou tourne ton téléphone pour voir les autres colonnes. » (un site ne peut pas tourner l'écran lui-même sur iPhone).
- **Palmarès vide** (aucune course courue) : la page vide commune ([design](design.md), § 1), « Aucune course courue pour l'instant. Ajoute ton premier résultat. » et « + Course » ; ni en-têtes, ni outils (filtres, groupes, colonnes), ni invitation, ni graphique.
- **Tablette tenue en hauteur** (601 à 900 px) : colonnes resserrées, et le nom d'une course passe à la ligne ; toutes les colonnes d'office tiennent, sans défiler, de 744 à 900 px, rangées par type.
- Téléphone tenu en largeur : une ligne par course, sans retour à la ligne dans les cellules ; le tableau défile sur le côté s'il le faut. Ni invitation, ni sur ordinateur.

## 12. Graphique de progression

Il montre si l'on court plus vite d'une course à l'autre. Chaque course courue est placée selon sa date et la mesure choisie au sélecteur (13) : **allure moyenne** (par défaut), **temps**, ou **allure-effort** (temps ÷ km-effort, la mesure normée de la [spécification générale](specification-generale.md), § 12 bis, qui met route et trail sur une même échelle). Un graphique fonctionnel : axes gradués, chiffres lisibles, aucune décoration.

- **Place** : sous le tableau, un bloc de la page à part entière, dans son propre cadre : titre fixe « Progression » (le texte du titre repliable commun, design § 1, sans chevron), rien à replier.
- **Il suit les filtres** (§ 7) : il montre exactement les courses du tableau, et se redessine à chaque changement de filtre, d'ajout, de modification ou de suppression. Le tri et le regroupement n'y changent rien.
- **Courses placées** : celles qui ont la mesure choisie (temps ; pour une allure, aussi la distance, ou l'allure saisie) ; les DNF et les courses sans ces valeurs n'ont pas de point (le tableau les montre).
- **Moins de 2 points** : le cadre reste, avec « Pas assez de courses pour un graphique » à la place du tracé.
- **Pour une vraie progression**, filtrer un format (10 km, semi-marathon…) : le temps et l'allure dépendent de la distance (§ 12 bis). C'est pourquoi la tendance (5, 8) n'apparaît que sur un seul format : le filtre Format la fait apparaître.

Plan de page (ordinateur) :

```
┌──────────────────────────────────────────────────────────────┐
│ (1) Progression                        (8) ↗ 24 s /km        │
│                                         plus rapide par an   │
│ (13) [Allure moyenne] [Temps] [Allure-effort]                │
│ (2) MIN / KM                                                 │
│ 4:30 ┤ (9) ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄  │
│ 5:00 ┤ ●🥇(4)─00:51:46 (11)───● 01:04:24 ────●🥇 00:49:18     │
│      ┤                 ●🥇      ╌╌╌╌(5)╌╌╌╌╌╌╌╌╌╌╌╌╌         │
│ 5:30 ┤ ╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌    ●            ●            │
│ 6:00 ┤                       ●                               │
│      ┼────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬──   │
│ (6)   avr. 25  juil.  oct.  janv. 26  avr.  juil.  oct.      │
└──────────────────────────────────────────────────────────────┘
(10) bulle au survol ou au toucher :
     5:24 /km
     Semi-marathon de Sète · 5 oct. 2025 · 01:53:12 · 20,8 km · 56 m D+
```

Ligne (12) : elle relie les points dans l'ordre des dates. Téléphone : même ordre, toute la largeur du cadre ; la tendance (8) passe sous le titre ; pas d'étiquettes (11).

| N° | Élément | Exemple | Place | Style |
| --- | --- | --- | --- | --- |
| 1 | Titre | Progression | En haut du cadre, à 0,9 rem | Fixe, sans chevron : Space Grotesk 0,85 rem, 600, Texte, comme les titres repliables (design § 1) et « Résultats » (§ 11) |
| 2 | Axe vertical | MIN / KM · 4:30 5:00 … 7:30 | À gauche | Libellé selon la mesure : « MIN / KM », « TEMPS » (graduations en h:mm), « MIN / KM-EFFORT » ; allures : graduations toutes les 30 s ; temps : le plus petit pas (5, 10, 15, 30 min, 1 h, 2 h) qui donne 6 intervalles au plus ; bornes arrondies au pas autour des points ; le plus rapide en haut ; Space Mono 0,7 rem, Texte discret |
| 3 | Course | Point d'une course | À sa date | Point plein, Accent |
| 4 | Record | 🥇 à côté du point | À côté du point | La course porte 🥇 dans le tableau (§ 5) : même marque sur le graphique |
| 5 | Tendance | Droite en pointillé | À travers les points | Droite de régression (moindres carrés) sur les points affichés, seulement quand ils sont tous du même format (sinon l'écart de distance fausserait la pente) et au moins 3 ; pointillé, Texte discret |
| 6 | Axe du temps | mai 25 · juil. · sept. | En bas | De la première à la dernière course placée ; une coche par mois ; la date écrite au pas le plus fin qui tient dans la largeur (chaque mois, tous les 2, 3, 6 ou 12 mois, calé sur janvier ; par exemple tous les 2 mois sur ordinateur, tous les 6 sur téléphone) ; l'année sur janvier et sur le premier repère ; Space Mono 0,7 rem, Texte discret |
| 7 | (retiré) | — | — | Le bilan sous le graphique est supprimé |
| 8 | Pente de la tendance | ↗ 24 s /km plus rapide par an · ↗ 4 min 13 s plus rapide par an | Au bout du titre | Chiffre en Space Mono ; Accent quand on va plus vite, Texte discret sinon ; mêmes conditions que la tendance (5) ; « stable » sous 1 s par an |
| 9 | Quadrillage | — | Derrière les points | Une ligne fine (Bordure) par graduation |
| 10 | Bulle | 5:24 /km · Semi-marathon de Sète… | Au-dessus du point | Survol (souris), toucher ou clavier ; cadre Surface ; une seule à la fois ; « D+ non renseigné » quand c'est le cas |
| 11 | Étiquette | 4:55 | Sous le point, centrée (alignée sur le point aux deux bords) | La mesure choisie (13) : l'allure ou l'allure-effort en m:ss, le temps comme dans la colonne Temps ; Space Mono 0,7 rem, Texte discret, liseré de la couleur du cadre (lisible sur la ligne) ; masquées sur téléphone et au-delà de 20 points (la bulle prend le relais) |
| 12 | Ligne | — | D'un point à l'autre | Relie les points dans l'ordre des dates ; fine (1 px), Texte discret estompé, derrière les points |
| 13 | Sélecteur de mesure | Allure moyenne · Temps · Allure-effort | Sous le titre, 1 rem d'air avant l'axe | Pastilles communes, comme le choix de la vue du Calendrier ; la pastille choisie pleine, en Accent ; « Allure moyenne » par défaut ; le choix est retenu sur l'appareil |

- **Toucher le nom dans la bulle** : ouvre la consultation de la course (§ 10), comme une ligne du tableau.
- **Accessibilité** : chaque point est un bouton, nommé (« Semi-marathon de Sète, 5:24 par km »), atteignable au clavier.
- **Fait main en SVG**, sans bibliothèque, toutes les couleurs par leurs rôles (design § 2) ; même code de dessin que le graphique de difficulté d'Objectif (axes, quadrillage, bulle).

## 13. Contrôles

Jeu d'essai de sept courses :

| Date | Course | Type | Format | Distance | D+ | Temps | Allure moyenne |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 30 mars 2025 | 10 km de Montauban | Course sur route | 10 km | 10,1 km | 24 m | 00:51:46 | 5:08 /km |
| 13 sept. 2025 | Épicurienne Trail | Trail | Trail découverte | 10,7 km | 199 m | 01:04:24 | 6:00 /km |
| 5 oct. 2025 | Semi-marathon de Sète | Course sur route | Semi-marathon | 20,8 km | 56 m | 01:53:12 | 5:24 /km |
| 30 nov. 2025 | Biscatrail | Trail | Trail découverte | 18,3 km | 340 m | 02:02:30 | 6:35 /km |
| 8 mars 2026 | Forez Trail · L'Olmetoise | Trail | Trail court | 24,1 km | 932 m | 03:00:23 | 7:18 /km |
| 29 mars 2026 | 10 km de Montauban | Course sur route | 10 km | 10,0 km | 24 m | 00:49:18 | 4:55 /km |
| 4 oct. 2026 | Semi de San Sebastián | Course sur route | Semi-marathon | 21,1 km | — | 01:56:05 | 5:30 /km |

Classement (colonne facultative) : 1 951e pour le semi de San Sebastián, vide pour les six autres.

Résultats attendus (sauf mention contraire, regroupement désactivé) :

- À l'ouverture : le semi de San Sebastián en premier, le 10 km de Montauban du 30 mars 2025 en dernier.
- Tri par course, de A à Z : 10 km de Montauban (2026, puis 2025), Biscatrail, Épicurienne Trail, Forez Trail · L'Olmetoise, Semi de San Sebastián, Semi-marathon de Sète.
- Tri par temps : 10 km de Montauban 2026 (00:49:18) en premier, Forez Trail · L'Olmetoise (03:00:23) en dernier.
- Tri par D+, dans un sens comme dans l'autre : le semi de San Sebastián, sans D+, reste en dernier.
- Tri par classement, une fois la colonne affichée : le semi de San Sebastián en premier, puis les six courses sans classement.
- Filtre sur l'année 2025 : « 4 courses sur 7 ».
- Recherche « montauban » dans Course : « 2 courses sur 7 ». Recherche « sete » : « 1 course sur 7 », le semi-marathon de Sète.
- Records 🥇 : le 10 km de Montauban du 29 mars 2026 (00:49:18) et le semi-marathon de Sète (01:53:12). Aucun pour les trails.
- Si l'on supprime le 10 km de Montauban du 29 mars 2026, le 🥇 du 10 km passe à celui du 30 mars 2025 (00:51:46).
- À l'ouverture, aucune colonne facultative n'est affichée.
- Décocher D+ dans la liste des colonnes : la colonne disparaît ; la recocher : elle revient. Date et Course n'ont pas de case à décocher.
- Colonne Vitesse affichée : 11,1 km/h en italique pour le semi-marathon de Sète, calculée depuis 5:24 /km ; 12,2 km/h pour le 10 km de Montauban 2026, calculée depuis 4:55 /km.
- Un classement saisi 476 sur 873 s'affiche « 476e / 873 » et se trie comme 476.
- Première visite : le tableau s'ouvre groupé par type.
- « Grouper par type » activé : intertitre « Course sur route · 4 courses », puis « Trail · 3 courses » ; la colonne Type disparaît.
- Groupé, tri par temps : groupe route 00:49:18, 00:51:46, 01:53:12, 01:56:05 ; groupe trail 01:04:24, 02:02:30, 03:00:23.
- Groupé, filtre sur l'année 2025 : 2 courses dans chaque groupe, compteur « 4 courses sur 7 ».
- Toucher l'intertitre Trail : ses lignes disparaissent, l'intertitre reste ; le toucher à nouveau les fait revenir.
- Recharger la page : le regroupement est toujours actif. Le désactiver : retour à la vue globale, colonne Type comprise.
- Une course marquée non terminée affiche « DNF » dans Temps, sans 🥇, et se range en fin de liste au tri par temps.
- Ajouter une course « Test », 1er octobre 2026, Course sur route · 10 km, temps saisi `4500` : elle apparaît avec 00:45:00, et prend le 🥇 du 10 km.
- Formulaire sans parcours, ou avec une distance négative : « Enregistrer » reste sans effet, l'erreur est signalée sous le champ.
- Type Trail, distance 24 : le format proposé est Trail court.
- Modifier la course « Test » (temps `5200`) : 00:52:00, le 🥇 revient au 00:49:18.
- Supprimer la course « Test » : une confirmation est demandée ; après accord, elle disparaît.
- Site partagé en lecture seule : ni bouton « + Course » ni crayon ; toucher une ligne ouvre la consultation, sans crayon.
- Ordinateur : le crayon n'apparaît qu'au survol de sa ligne ; toucher la ligne ouvre la consultation. Écran tactile : le crayon est toujours visible.
- Crayon d'une ligne, puis le retour du navigateur : la fiche se ferme, on reste sur le Palmarès.
- Panneaux des filtres et des colonnes : pastilles et champs communs du site (design, § 1) ; leur rond « Réduire » porte un chevron vers le haut (plus de « × »).
- Sans filtre : aucun compteur. Ouvrir les filtres : « Trier par » montre « Date↓ » ; la pastille Trail donne « 3 courses sur 7 » et un « 1 » sur le bouton Filtres ; la pastille 2025 filtre l'année, « Toutes » rétablit les 7 et le compteur disparaît ; le rond « Réduire » (chevron) en haut à droite replie le panneau ; le bouton rond « Colonnes » ouvre la liste, son rond « Réduire » la replie, et l'en-tête du tableau n'a plus de bouton ; la pastille Temps trie du plus court au plus long (« Temps↑ »).
- Téléphone, un filtre actif, panneau fermé : « X courses sur Y » et « Réinitialiser les filtres » passent sous les boutons Filtres, regroupement, colonnes et « + Course ».
- Téléphone, 360 et 390 px : Date, Course, Temps et le début du reste ; pour chaque course, le nom entier (même « Trail de la Vallée des Merveilles et des Lacs d'Altitude · Le Petit Tour (boucle nord, départ différé) »), sa distance, son temps et son allure en vue sans glisser ; en glissant, le nom reste au bord gauche.
- Panneau des filtres, pastille Trail : « Voir 3 courses » ; « zzz » dans Course : « Aucune course », inactif ; « Réinitialiser » rétablit les 7. Téléphone : le pied du panneau est toujours en vue ; « Voir 7 courses » le ferme, la liste en vue.
- Téléphone tenu en hauteur : « Fais glisser le tableau ou tourne ton téléphone pour voir les autres colonnes. » sous le tableau, dégradé et flèche au bord droit. Palmarès vide : la phrase et « + Course » seuls. Tenu en largeur (844 × 390) : pas d'invitation, une ligne par course. Ordinateur : pas d'invitation.
- Ajouter une course « Biscatrail » sans parcours : elle s'affiche « Biscatrail » ; avec le parcours « Le 18 km » : « Biscatrail · Le 18 km ».
- Téléphone : la fiche tient dans la largeur de l'écran ; la croix reste visible quand on fait défiler ; « Enregistrer » en bas de la fiche, pleine largeur.
- Tableau : titre « Résultats » en haut du cadre ; « DATE » à la même hauteur que « ALLURE », première ligne du titre « ALLURE MOYENNE ».
- **Progression**, données ci-dessus, sans filtre : bloc fixe « Progression », sans chevron ; pastille « Allure moyenne » pleine ; 7 points, allures 5:08 (Montauban 2025), 6:00 (Épicurienne), 5:24 (Sète), 6:35 (Biscatrail), 7:18 (Forez), 4:55 (Montauban 2026), 5:30 (San Sebastián) ; axe « MIN / KM » de 4:30 à 7:30 ; 🥇 sur Montauban 2026 et Sète ; étiquettes 5:08, 6:00, 5:24, 6:35, 7:18, 4:55, 5:30 ; une ligne relie les 7 points ; pas de tendance (plusieurs formats) ; le graphique est sous le tableau.
- Pastille « Temps » : axe « TEMPS », graduations 0:30 à 3:30 toutes les 30 min ; bulle de Sète « 01:53:12 » ; étiquettes 00:51:46, 01:04:24, 01:53:12, 02:02:30, 03:00:23, 00:49:18, 01:56:05. Pastille « Allure-effort » : axe « MIN / KM-EFFORT » de 4:30 à 6:00 ; allures-effort 5:00, 5:04, 5:18, 5:39, 5:24, 4:49, 5:30, reprises en étiquettes (San Sebastián, « D+ non renseigné » dans la bulle). Page rechargée : la dernière pastille choisie l'est toujours.
- Progression, filtre Trail : 3 points (Épicurienne, Biscatrail, Forez) ; pas de tendance (Trail découverte et Trail court).
- Progression, la course « Test » ajoutée (1er oct. 2026, 10 km, 10,0 km, 00:45:00, 4:30 /km, D+ vide), filtre format 10 km : 3 points (5:08, 4:55, 4:30) ; droite de tendance ; « ↗ 24 s /km plus rapide par an », en Accent ; pastille Temps : « ↗ 4 min 13 s plus rapide par an » ; pastille Allure-effort : « ↗ 19 s /km-effort plus rapide par an ».
- Progression, filtre format 10 km : 2 points, pas de tendance.
- Progression, filtre Course « sete » : « Pas assez de courses pour un graphique ».
- Progression, une course marquée DNF : pas de point.
- Progression : la ligne qui relie les points est fine (1 px) et en Texte discret ; la tendance, quand elle apparaît, est en pointillé.
- Progression, survol du point de Sète : bulle « 5:24 /km », « Semi-marathon de Sète · 5 oct. 2025 · 01:53:12 · 20,8 km · 56 m D+ » ; le nom ouvre sa consultation.
