# Préférences · spécification fonctionnelle

Version 1.32 · 29 décembre 2026 · [Retour au sommaire](README.md) · Compte : « Supprimer mon compte », confirmé par le mot de passe (§ 6).

## 1. Objet

La partie **Réglages** de Mon profil (`profil.html#reglages`, audit, lot 4c ; l'ancienne page `preferences.html` y renvoie, avec l'adresse d'une rubrique : `#bloc-modules`…) rassemble les réglages du site de l'utilisateur connecté : thème, ton des textes, modules du menu, objectif principal de l'en-tête, partage, compte. On y arrive par la pastille aux initiales de l'en-tête (ou de la barre fine), bordée d'Accent sur Mon profil, ou sur téléphone par « Mon profil et réglages » de la liste du menu ; elle suit Le coureur sur la même page ([Mon profil](module-profil-specification.md)). Dans ce document, « les Préférences » désigne cette partie.

- **Ce qu'elle ne contient pas** : les données du coureur (Profil) et son équipement (Matériel), pour qu'une donnée ne se saisisse qu'à un seul endroit.
- **Hors périmètre** : la présentation visuelle (document de design).

## 2. Organisation

Trois groupes, titrés en libellé (audit, lot 5b) : **Apparence** (Thème, Ton des textes), **Mon espace** (Objectif principal, Modules), **Compte et partage** (Compte : le compte connecté, « Se déconnecter », « Changer le mot de passe », « Supprimer mon compte » ; Partage ; Utilisation de l'IA, § 6 bis). Chaque rubrique tient sur une ligne : son nom, sa valeur actuelle (« Bleu et orange », « Avec personne »…) et le chevron des titres repliables ; un toucher la déplie sur place et replie celle qui était ouverte. Tout est replié en arrivant ; l'adresse d'une rubrique (`#bloc-theme`, `#bloc-modules`, `#partage`, `#bloc-ia`… ; `#bloc-menu` des anciens liens mène à Modules) l'ouvre. La déconnexion se trouve aussi dans le menu du téléphone.

- **Enregistrement immédiat** : chaque changement est enregistré dès qu'il est fait, sans bouton « Enregistrer ». Un court message « Enregistré » apparaît sous le bloc ; en cas d'échec, « Enregistrement impossible pour l'instant », et le réglage revient à sa valeur précédente.
- **Effet immédiat** : le thème et le menu de la page se mettent à jour sans recharger ; le cap se voit dans l'en-tête de la page de démarrage et dans la barre fine.
- Réglages mémorisés dans la base : ils suivent l'utilisateur d'un appareil à l'autre.

## 3. Thème

- Six choix, un seul actif : **Bleu et orange**, **Vert et rose**, **Violet et turquoise**, **Blanc et orange** (fond blanc), **Noir et orange** (fond noir) et **Automatique** (« blanc ou noir selon le réglage de l'appareil » : Blanc et orange en mode clair, Noir et orange en mode sombre).
- Chaque choix est une tuile, comme les choix de Mon profil (contour Accent et ✓ pour le choix actif) ; il montre un petit aperçu de ses couleurs (fond et accent) ; Automatique, ses deux fonds (blanc et noir).
- Choisir un thème recolore aussitôt la page.
- Le thème ne se choisit qu'ici : une adresse ne l'impose pas. La page de connexion, avant que l'utilisateur soit connu, est dans le premier thème.

## 3 bis. Ton des textes

Le ton des textes que MyRunTools rédige pour le coureur : analyses, conseils, séances et stratégie proposées par l'IA. **Seul le ton change** : mêmes constats, mêmes chiffres, même vocabulaire (glossaire, design § 12). Tutoiement partout : le réglage ne propose pas le vouvoiement.

Plan de page :

```
Ton des textes (1)
(•) Coach neutre, factuel (2)   ( ) Coach proche, encourageant   ( ) Coach exigeant, direct
┌───────────────────────────────────────────┐
│ 12 km à 5:10/km, contre 8 km d'habitude.  │ (3)
│ La charge dépasse ta moyenne … ensuite.   │
└───────────────────────────────────────────┘
```

| N° | Élément | Exemple | Place | Style |
| --- | --- | --- | --- | --- |
| 1 | Titre de section | « Ton des textes » | Haut du bloc | Comme les autres sections |
| 2 | Choix du ton | Coach proche, encourageant · Coach neutre, factuel · Coach exigeant, direct | Sous le texte d'aide, une tuile par choix | Mêmes tuiles que le Thème |
| 3 | Exemple du ton choisi | Deux phrases : le constat, puis ce que MyRunTools en tire (analyse, conseil) | Sous le choix | Cadre discret, filet d'Accent à gauche, `--t-second` |

- **Par défaut : neutre** (rien d'enregistré). Enregistrement immédiat, comme les autres réglages (§ 2) ; l'exemple change au clic, textes écrits en dur (rien n'est généré).
- **Ce que le ton touche** : les consignes des fonctions IA (séances proposées, analyse d'une séance, bilan d'une course, stratégie de course, analyse de Mes stats) ; les fonctions lisent le réglage dans la base, pour l'utilisateur connecté. Un ton inconnu vaut neutre. Les textes fixes de l'application ne changent pas.
- Les trois tons : **proche** (commence par ce qui va bien, points faibles en pistes de progrès, sans flatterie) ; **neutre** (constats chiffrés, sobres, chaque chiffre suivi de sa signification) ; **exigeant** (droit au constat, écarts nommés sans détour, conseils à l'impératif, sans dureté ni imprudence).
- **« L'avis du coach »** (en tête de l'analyse d'une séance et du bilan d'une course) est l'endroit où le ton s'entend le plus : proche, chaleureux et complice ; neutre, un verdict net, sans effusion ; exigeant, franc et qui pousse. Le jugement, lui, ne change pas avec le ton. Pour une même course, objectif manqué de peu, belle place :

| Ton | Exemple |
| --- | --- |
| Proche | « Franchement, belle course ! L'objectif t'échappe de peu, mais ta place montre que tu étais dans le coup. » |
| Neutre | « Une course solide, objectif manqué de peu. Ta place en dit plus long que ton chrono. » |
| Exigeant | « Bien placé, mais l'objectif n'y est pas. Tu avais le niveau, il a manqué la fin. » |

- Site partagé en lecture seule : comme le Thème (§ 7).

## 4. Modules

- Les options à activer, chacune avec la case commune, son nom et sa phrase : **Mon plan**, **Ma nutrition**, **Mes stats**, **Mes outils**. Une option cochée entre au menu, à sa place dans l'ordre du catalogue (spécification générale, § 7) ; décochée, elle en sort.
- Sous la liste : « Toujours au menu : En un coup d'œil, Ma saison, Mon calendrier, Mon palmarès. » Le socle ne se décoche pas et l'ordre du menu ne se choisit pas (audit, lot 5b) : En un coup d'œil est toujours la page de démarrage. Un menu enregistré avant (ordre, modules du socle retirés) ne compte plus.
- **En un coup d'œil** n'a plus de réglage : ses blocs suivent l'ordre proposé (Aujourd'hui, Prochaine course, Nutrition si Ma nutrition est activée).
- « Refaire les Premiers pas » (bouton à contour, sous la liste) : la visite guidée d'un compte neuf ([spécification générale](specification-generale.md), § 5 bis), avec les modules et les réponses du moment ; rien n'est remis à zéro.
- Valeur de la ligne : les options activées (« Mon plan · Ma nutrition »), ou « Aucun ». « Ajouter des modules » (menu du téléphone, bas d'En un coup d'œil) ouvre cette rubrique, dépliée.

## 5. Objectif principal

- L'objectif principal est la course affichée dans le titre de l'en-tête (« Cap sur … »).
- Une liste déroulante propose :
  - en tête, **« Par défaut : la plus lointaine »**, suivie du nom de cette course entre parenthèses ;
  - puis les courses à venir de la page Objectif (statut Option ou Confirmée, date à partir d'aujourd'hui), de la plus proche à la plus lointaine, sous la forme « Nom · date ».
- Choisir une course l'enregistre comme cap ; choisir « Par défaut » efface le choix.
- Si la course choisie devient courue ou abandonnée, ou si sa date est passée, l'en-tête revient au cap par défaut, et la liste affiche « Par défaut ».
- Aucune course à venir : la liste est remplacée par « Aucune course à venir. »
- Le choix pourra aussi se faire depuis la page d'une course (pas depuis la saison) : c'est le même réglage.

## 6. Partage et Compte

- **Partage** : décrit dans la spécification générale (§ 9).
- **Compte** : prénom et nom, adresse de connexion, lien « Se déconnecter », « Changer le mot de passe », « Supprimer mon compte ».
- **Changer le mot de passe** : un bouton à contour déplie trois champs, « Mot de passe actuel », « Nouveau mot de passe » et « Confirmation », avec l'œil de la page de connexion et les mêmes règles (14 caractères au moins, deux saisies identiques). L'ancien mot de passe est vérifié avant tout changement ; un échec affiche « Mot de passe actuel incorrect. » sans rien modifier. Enregistré : « Mot de passe modifié. », les champs se referment, les autres appareils sont déconnectés et un e-mail d'alerte est envoyé. Utilisable aussi quand on regarde l'espace d'un autre : c'est toujours le compte de l'utilisateur connecté.
- **Supprimer mon compte** : en fin de rubrique, le bouton laisse la place à ce qui suit.

```
 (1) [🗑 Supprimer mon compte]        touché, il devient :

 (2) Tout est effacé, tout de suite et pour de bon : courses, plan,
     séances, repas, tracés, carte de licence. Strava est déconnecté.
 (3) Exporter mes données d'abord ›
 (4) Mot de passe  [______________ 👁]
 (5) [Annuler]   (6) [🗑 Supprimer mon compte]
 (7) message
```

| N° | Élément | Règle |
| --- | --- | --- |
| 1 | Ouvrir | Bouton Danger, seul en fin de rubrique ; caché tant que la suite est ouverte, pour qu'un seul « Supprimer » soit à l'écran |
| 2 | Ce qui part | Une phrase, lue en premier (le clavier ne s'ouvre pas dessus) |
| 3 | Exporter d'abord | Ouvre « Mes données » ([Mon profil](module-profil-specification.md), n° 15) ; absent sur un espace partagé |
| 4 | Mot de passe | Seule confirmation demandée, avec l'œil et le contrôle anti-robot ; jamais rempli d'avance |
| 5 | Annuler | Referme et oublie la saisie |
| 6 | Supprimer | Grisé sans mot de passe, puis pendant la suppression |
| 7 | Message | « Suppression en cours… », « Mot de passe incorrect. », « Trop de tentatives, réessaie dans quelques minutes. », « Suppression impossible pour l'instant, réessaie plus tard. » |

  Supprimé : l'appareil oublie tout du compte et la page de connexion dit « Ton compte est supprimé. ». Pas de délai pour changer d'avis, pas d'e-mail. Les personnes avec qui l'espace était partagé ne le voient plus.

  **La fonction `supprimer-compte`** efface le compte connecté, jamais un autre : elle refuse si le mot de passe a été saisi il y a plus de cinq minutes, puis efface les fichiers (stockages `traces` et `licences`, que la base n'efface pas d'elle-même), le compte et toutes ses lignes en une fois, et retire enfin l'accès chez Strava. Un échec en route laisse le compte en place, on recommence ; Strava injoignable n'empêche rien.

## 6 bis. Utilisation de l'IA

Une seule jauge pour tout ce que fait l'IA : chacun s'en sert autant qu'il veut, où il veut, dans la limite d'un budget par mois. Aucune limite par fonction.

**L'IA se propose** (27 décembre 2026) : elle ne travaille qu'au toucher d'un bouton « … avec l'IA », et tout ce qu'elle fait compte dans la jauge. Seule suite sans nouveau toucher : les blocs d'un plan que l'on vient de demander.

```
 (1) Utilisation de l'IA                      (2) 42 %  ⌄
 ┌──────────────────────────────────────────────────┐
 │ (6) ███████▓▓▒▒░░░░░░░░░░░░░  une couleur chacun │
 │ (4) ● Mon plan (5) 28 %  ● Stratégies de course  │
 │     8 %  ● Analyses et bilans 5 %  ● Mes stats   │
 │     1 %  ● Fiches remplies < 1 %                 │
 │ (3) 42 % en octobre · remise à zéro le 1er nov.  │
 └──────────────────────────────────────────────────┘
En un coup d'œil (élément 52), sous les cartes
 ┌──────────────────────────────────────────────────┐
 │ Utilisation de l'IA   ██████████░░░░░░░    42 % ›│
 └──────────────────────────────────────────────────┘
Sous un bouton de l'IA
 (8)  à partir de 80 % : « 84 % de ton IA du mois utilisés »
 (10) à 100 %, bouton grisé : « Ton IA du mois est épuisée, elle revient le 1er nov. »
```

| N° | Nom | Exemple | Place | Style |
| --- | --- | --- | --- | --- |
| 1 | Titre | « Utilisation de l'IA » | Dernière rubrique de Compte et partage | Comme les autres rubriques, « IA » en Accent, 700 |
| 2 | Part du mois | « 42 % » | Valeur de la rubrique | Texte discret, Alerte dès 80 % |
| 3 | Phrase du mois | « 42 % en octobre · remise à zéro le 1er nov. » ; épuisée : (10) | Sous la légende | 0,8 rem, Texte discret |
| 4, 5 | Légende | « ● Mon plan 28 % » | Sous la barre, à la suite, du plus gros au plus petit ; téléphone : à la ligne quand la place manque | 0,8 rem, Texte ; pastille à la couleur du segment ; part en 600 |
| 6 | Barre | | Toute la largeur, une seule | `mrt-jauge` sur Bordure, un segment par usage à sa couleur ([design](design.md), § 2), 2 px entre deux, dans l'ordre de la légende ; un usage garde toujours sa couleur, et 4 px au moins |
| 8, 10 | Rappel | Voir le schéma | Sous le bouton | `mrt-ia-rappel` : 0,8 rem, Texte discret |

**Ce qui compte** : chaque réponse de l'IA, pour son coût réel (jetons lus et écrits, au prix du modèle qui a répondu), les mises à jour du plan comprises. Une proposition refusée ensuite par les garde-fous compte ; sa reprise automatique (essai 2), non ; une panne ou un refus de l'IA, non plus. Le résumé du mode course compte avec les stratégies (compris dans leur appel quand l'IA écrit la stratégie), « Adapter ma semaine » avec Mon plan ; le bilan d'une course et une question sur une analyse ou un bilan avec « Analyses et bilans ». Le site n'affiche que des parts, jamais un montant.

**Le mois** est civil, en temps universel : la jauge repart de zéro le 1er.

**À 100 %**, l'IA s'arrête jusqu'au 1er. Le plan reste tel quel (« Ton IA du mois est épuisée : ton plan reste tel quel jusqu'au 1er nov. »), les saisies à la main restent possibles. Deux exceptions, pour Mon plan seulement :

- un plan commencé se termine (ses blocs suivants), jusqu'à 125 % ;
- une blessure en cours l'allège encore, jusqu'à 200 % (« Adapter ma semaine » compris).

**Les pilotes** ont la même jauge et ne sont jamais arrêtés : elle dépasse 100 % (« 187 % »), la barre reste pleine.

**Réglages** (secrets des fonctions) : `BUDGET_IA`, le budget par compte et par mois, en dollars (2) ; `IA_OUVERTE` à « oui » ouvre l'IA à tous. Tant que `BUDGET_IA` est vide, il n'y a ni jauge ni arrêt, et l'IA reste réservée aux pilotes (`PILOTES`), même « ouverte ».

**Technique** : les quatre fonctions de l'IA portent le même bloc (budget, prix des modèles, autorisation, journal) ; chaque réponse est une ligne de `usage_ia` ([Modèle de données](modele-donnees.md), évolution 076). La jauge vient de `proposer-seances`, mode `utilisation`, sans appel à l'IA ; `composants/utilisation-ia.js` l'affiche. Prix à revoir dans le bloc commun quand un modèle change. Contrôles « jaugeIA » et « utilisationIA ».

## 7. Site partagé en lecture seule

Quand l'utilisateur regarde l'espace d'un autre (bandeau « Lecture seule ») :

- la pastille n'est plus affichée ; la page reste accessible par son adresse ;

- les rubriques Thème, Ton des textes, Objectif principal et Modules ne sont pas modifiables ; à leur place : « Reviens à ton espace pour modifier tes réglages. » ;
- les blocs Partage, Compte et Utilisation de l'IA restent les siens et fonctionnent normalement ; la carte d'En un coup d'œil ne s'affiche pas.

## 8. Contrôles

Jeu d'essai, à la date du 20 octobre 2026 : thème Bleu et orange, aucune option activée ni cap enregistré, et ces courses :

| Course | Date | Statut | État |
| --- | --- | --- | --- |
| Trail du Lac | 15 nov. 2026 | Confirmée | À venir |
| Course A | 10 janv. 2027 | Option | À venir |
| Trail des Crêtes | 1er août 2029 | Confirmée | À venir |
| Course B | 10 mars 2027 | Repérée | À venir |
| Course C | 4 oct. 2026 | Confirmée | Courue |

Résultats attendus :

- La pastille ouvre Mon profil ; la page a la barre fine (« Cap sur … » et la pastille), pas l'en-tête ; elle ne figure pas dans le menu.
- Sans connexion, la page renvoie vers la connexion sans rien afficher.
- Trois groupes : APPARENCE (Thème · Bleu et orange ; Ton des textes · Coach neutre, factuel), MON ESPACE (Objectif principal · Trail des Crêtes ; Modules · Aucun), COMPTE ET PARTAGE (Compte · l'adresse ; Partage · Avec personne ; Utilisation de l'IA · sa part, seulement quand un budget est réglé), tout replié ; déplier Thème puis Modules : seul Modules reste ouvert ; toucher sa ligne la replie.
- Thème : Bleu et orange est coché. Choisir Vert et rose : la page change de couleurs aussitôt, « Enregistré » apparaît ; recharger : Vert et rose est toujours coché, et l'accueil s'ouvre en vert et rose.
- Page ouverte avec `?t=violet-turquoise` : sans effet, la page reste en vert et rose.
- Ton des textes : Coach neutre est coché à l'ouverture, avec l'exemple « 12 km à 5:10/km, contre 8 km d'habitude. … » ; choisir Coach proche : l'exemple devient « Belle séance ! … », « Enregistré. » apparaît, la base garde `proche` ; recharger : Coach proche est toujours coché ; Coach exigeant : l'exemple finit par « pas d'exception. » ; aucun exemple ne vouvoie.
- Modules : Mon plan, Ma nutrition, Mes stats, Mes outils, décochés ; « Toujours au menu : En un coup d'œil, Ma saison, Mon calendrier, Mon palmarès. » ; le menu de la page : En un coup d'œil, Ma saison, Mon calendrier, Mon palmarès. Cocher Mes stats : elle entre au bout du menu, « Enregistré » ; recharger : toujours cochée ; la décocher : elle sort du menu. Cocher Mon plan : il entre après Mon calendrier.
- Plus de rubriques Menu ni En un coup d'œil, plus de « Réorganiser ».
- La pastille a sa bordure en Accent sur Mon profil, discrète ailleurs.
- Objectif principal : la liste propose « Par défaut : la plus lointaine (Trail des Crêtes) », puis Trail du Lac, Course A, Trail des Crêtes, dans cet ordre ; ni Course B (à surveiller) ni Course C (courue).
- Choisir Trail du Lac : l'en-tête d'En un coup d'œil affiche « Cap sur Trail du Lac » ; revenir aux Préférences : Trail du Lac est toujours choisi.
- Marquer Trail du Lac comme abandonnée : l'en-tête revient à Trail des Crêtes, la liste affiche « Par défaut ».
- Choisir « Par défaut » : l'en-tête affiche Trail des Crêtes.
- Échec d'enregistrement (base injoignable) : « Enregistrement impossible pour l'instant », le réglage revient à sa valeur précédente.
- Changer le mot de passe : actuel erroné → « Mot de passe actuel incorrect. » ; nouveau de 13 caractères refusé ; confirmation différente refusée ; 14 caractères identiques acceptés → « Mot de passe modifié. ».
- Supprimer mon compte : « Supprimer » grisé sans mot de passe ; « Annuler » referme et oublie la saisie ; « Exporter mes données d'abord » ouvre « Mes données » ; mot de passe faux → « Mot de passe incorrect. », rien d'effacé ; le bon → page de connexion, « Ton compte est supprimé. », plus rien sur l'appareil ; fonction en panne ou absente → « Suppression impossible pour l'instant, réessaie plus tard. », toujours connecté.
- Fonction `supprimer-compte` : mot de passe saisi il y a plus de cinq minutes, ou session ouverte par un lien : refusé, rien d'effacé ; 250 tracés : tous effacés, ceux d'un autre compte gardés ; stockage ou base en panne : le compte et Strava restent ; Strava injoignable : le compte est supprimé ; chaque table qui porte un compte s'efface avec lui, chaque espace de stockage est vidé.
- Site partagé en lecture seule : Thème, Ton des textes, Objectif principal et Modules affichent « Reviens à ton espace pour modifier tes réglages. » ; Partage et Compte restent utilisables.
- Utilisation de l'IA, 0,84 $ sur 2 $ (plan 0,556, stratégies 0,16, analyses 0,092, Mes stats 0,024, fiches 0,008) : « 42 % », « 42 % en octobre · remise à zéro le 1er nov. », Mon plan 28 %, Stratégies de course 8 %, Analyses et bilans 5 %, Mes stats 1 %, Fiches remplies < 1 % ; pilote à 3,74 $ : « 187 % » en Alerte, barre pleine, jamais arrêté ; autre compte à 2,10 $ : « 100 % », « Ton IA du mois est épuisée, elle revient le 1er nov. » ; `profil.html#bloc-ia` ouvre la rubrique ; sans budget : ni rubrique, ni carte, ni rappel.
- Rappels : rien à 79 % ; à 80 %, « 80 % de ton IA du mois utilisés » sous le bouton, qui marche ; épuisée : bouton grisé, sans appel, la saisie à la main reste ; avec une blessure en cours, « Construire mon plan », « Adapter mon plan » et la proposition de Mon plan restent ouverts.
- Fonctions, un autre compte : à 100 %, 429 sans appel à l'IA ; bloc suivant d'un plan commencé permis jusqu'à 125 %, plan d'un blessé jusqu'à 200 % ; second essai noté sans compter ; panne ou refus : rien de noté ; sans budget : 403, sauf pour un pilote.
- Téléphone : la page tient dans la largeur de l'écran, sans défilement horizontal.
