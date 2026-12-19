# Préférences · spécification fonctionnelle

Version 1.21 · 19 décembre 2026 · [Retour au sommaire](README.md) · Audit, lot 4c : les Préférences deviennent la partie Réglages de Mon profil ; l'ancienne adresse y renvoie.

## 1. Objet

La partie **Réglages** de Mon profil (`profil.html#reglages`, audit, lot 4c ; l'ancienne page `preferences.html` y renvoie, avec l'adresse d'une section : `#bloc-menu`…) rassemble les réglages du site de l'utilisateur connecté : thème, ton des textes, modules du menu, objectif principal de l'en-tête, partage, compte. On y arrive par l'engrenage (en-tête, ou barre fine), en Accent sur Mon profil, ou sur téléphone par « Mon profil et réglages » de la liste du menu ; elle suit Le coureur sur la même page ([Mon profil](module-profil-specification.md)). Dans ce document, « les Préférences » désigne cette partie.

- **Ce qu'elle ne contient pas** : les données du coureur (Profil) et son équipement (Matériel), pour qu'une donnée ne se saisisse qu'à un seul endroit.
- **Hors périmètre** : la présentation visuelle (document de design).

## 2. Organisation

**Compte** d'abord (le compte connecté, « Se déconnecter » et « Changer le mot de passe » : la déconnexion se trouve sans chercher, 21 nov. 2026), puis une section par réglage, de la plus utilisée à la moins utilisée : **Thème**, **Ton des textes**, **Objectif principal**, **Menu**, **En un coup d'œil**, **Partage** ; un cadre pour toute la page, un filet entre deux sections (design, § 1).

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
- **Ce que le ton touche** : les consignes des fonctions IA (séances proposées et analyse d'une séance, stratégie de course, analyse de Mes stats) ; les fonctions lisent le réglage dans la base, pour l'utilisateur connecté. Un ton inconnu vaut neutre. Les textes fixes de l'application ne changent pas.
- Les trois tons : **proche** (commence par ce qui va bien, points faibles en pistes de progrès, sans flatterie) ; **neutre** (constats chiffrés, sobres, chaque chiffre suivi de sa signification) ; **exigeant** (droit au constat, écarts nommés sans détour, conseils à l'impératif, sans dureté ni imprudence).
- Site partagé en lecture seule : comme le Thème (§ 7).

## 4 bis. En un coup d'œil

- Texte d'aide : « Coche les blocs à afficher (« Réorganiser » change leur ordre). »
- Les blocs construits, chacun avec une case « affiché » ; les deux flèches dessinées n'apparaissent qu'après « Réorganiser » (qui devient « Terminé »), comme le Menu ; les blocs pas encore construits sur une ligne, « Bientôt : Pense-bête. », sans case ni flèches (gardés à la fin de la liste enregistrée : ils apparaîtront une fois construits ; jamais de bloc vide sur la page).
- Les blocs : Prochaine course, Nutrition (affiché quand le module est au menu), Dernière course (sinon un lien en bas de page) ; Demain fait partie d'Aujourd'hui, toujours en tête, qui ne se range pas. Par défaut : Prochaine course, Nutrition, puis le lien Dernière course. « Réinitialiser l'ordre » y revient.
- « Revoir la découverte » (bouton à contour, sous la liste), une fois le bloc Découvrir MyRunTools rangé par « J'ai compris » : il revient sur En un coup d'œil.

## 4. Menu

- Texte d'aide : « Coche les modules à afficher (« Réorganiser » change leur ordre) ; le premier s'ouvre en arrivant sur le site. »
- **Page de démarrage** : le premier module construit et affiché s'ouvre en arrivant sur le site, avec le grand en-tête (spécification générale, § 5 bis). Rien à choisir : la ligne de ce module porte la mention « à l'ouverture », et le texte d'aide le rappelle.
- **En un coup d'œil** est un module comme les autres : premier par défaut, il se décoche et se déplace.

- La liste reprend tous les modules du menu (catalogue, spécification générale § 7), dans l'ordre actuel du menu de l'utilisateur, puis ceux qu'il n'affiche pas.
- Chaque module construit a une case « affiché » (la case commune du site). Réglage rare, l'ordre se change après « Réorganiser » (lien sous la liste, qui devient « Terminé ») : chaque ligne reçoit alors deux flèches dessinées pour la monter ou la descendre d'un rang, et « Réinitialiser l'ordre » apparaît. Sans cela, la liste reste de simples cases à cocher.
- Les modules pas encore construits sont sur une ligne, « Bientôt dans le menu : … » (aucun depuis le 23 nov. 2026 : « Cette semaine » est fondu dans En un coup d'œil, la ligne n'apparaît plus) (le Guide, construit, est un module facultatif depuis le 27 nov. 2026 ; Profil construit le 12 nov. 2026 : Mon profil, au menu par défaut), sans case ni flèches : ils restent à la fin de la liste enregistrée et entrent dans le menu, à la fin, une fois construits (depuis le 6 nov. 2026 ; avant, ils se cochaient et se rangaient, grisés). (Avant le 30 octobre 2026, ils s'affichaient grisés dans le menu : sur téléphone, ils repoussaient les vrais onglets hors de l'écran.)
- **Au moins un module construit** reste affiché : sa case ne peut pas être décochée.
- Par défaut (rien d'enregistré) : tous les modules construits, dans l'ordre du catalogue, sauf ceux marqués « à cocher » (Nutrition : le menu par défaut garde cinq onglets, qui tiennent à 375 px) ; ils s'ajoutent en les cochant.
- **Réinitialiser l'ordre** : un lien remet tous les modules, dans l'ordre du catalogue.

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
- **Compte** : prénom et nom, adresse de connexion, « Changer le mot de passe », lien « Se déconnecter ».
- **Changer le mot de passe** : un bouton à contour déplie trois champs, « Mot de passe actuel », « Nouveau mot de passe » et « Confirmation », avec l'œil de la page de connexion et les mêmes règles (14 caractères au moins, deux saisies identiques). L'ancien mot de passe est vérifié avant tout changement ; un échec affiche « Mot de passe actuel incorrect. » sans rien modifier. Enregistré : « Mot de passe modifié. », les champs se referment, les autres appareils sont déconnectés et un e-mail d'alerte est envoyé. Utilisable aussi quand on regarde l'espace d'un autre : c'est toujours le compte de l'utilisateur connecté.

## 7. Site partagé en lecture seule

Quand l'utilisateur regarde l'espace d'un autre (bandeau « Lecture seule ») :

- l'engrenage n'est plus affiché ; la page reste accessible par son adresse ;

- les blocs Thème, Ton des textes, Menu et Objectif principal ne sont pas modifiables ; à leur place : « Reviens à ton espace pour modifier tes réglages. » ;
- les blocs Partage et Compte restent les siens et fonctionnent normalement.

## 8. Contrôles

Jeu d'essai, à la date du 20 octobre 2026 : thème Bleu et orange, aucun choix de menu ni de cap enregistré, et ces courses :

| Course | Date | Statut | État |
| --- | --- | --- | --- |
| Trail du Lac | 15 nov. 2026 | Confirmée | À venir |
| Course A | 10 janv. 2027 | Option | À venir |
| Trail des Crêtes | 1er août 2029 | Confirmée | À venir |
| Course B | 10 mars 2027 | Repérée | À venir |
| Course C | 4 oct. 2026 | Confirmée | Courue |

Résultats attendus :

- L'engrenage ouvre la page ; elle a la barre fine (« Cap sur … » et l'engrenage), pas l'en-tête ; elle ne figure pas dans le menu.
- Sans connexion, la page renvoie vers la connexion sans rien afficher.
- Les blocs se suivent dans cet ordre : Compte, Thème, Ton des textes, Objectif principal, Menu, En un coup d'œil, Partage ; aucun thème ne porte de mention.
- Thème : Bleu et orange est coché. Choisir Vert et rose : la page change de couleurs aussitôt, « Enregistré » apparaît ; recharger : Vert et rose est toujours coché, et l'accueil s'ouvre en vert et rose.
- Page ouverte avec `?t=violet-turquoise` : sans effet, la page reste en vert et rose.
- Ton des textes : Coach neutre est coché à l'ouverture, avec l'exemple « 12 km à 5:10/km, contre 8 km d'habitude. … » ; choisir Coach proche : l'exemple devient « Belle séance ! … », « Enregistré. » apparaît, la base garde `proche` ; recharger : Coach proche est toujours coché ; Coach exigeant : l'exemple finit par « pas d'exception. » ; aucun exemple ne vouvoie.
- Menu : tous les modules sont cochés, dans l'ordre du catalogue ; les modules non construits sont grisés, « · bientôt » ; le menu de la page n'a que les modules construits : En un coup d'œil, Les courses, Ma saison, Calendrier, Mon palmarès, Mon profil (ordre du parcours, 23 nov. 2026).
- Monter Calendrier d'un rang : le menu de la page change aussitôt (Calendrier avant Objectif) ; recharger : l'ordre est conservé.
- Décocher Calendrier : il disparaît du menu ; « Réinitialiser l'ordre » le fait revenir à sa place.
- Décocher tous les modules sauf un : la dernière case ne peut pas être décochée ; la case d'En un coup d'œil reste non décochable.
- L'engrenage est en Accent sur cette page, en Texte discret ailleurs.
- Objectif principal : la liste propose « Par défaut : la plus lointaine (Trail des Crêtes) », puis Trail du Lac, Course A, Trail des Crêtes, dans cet ordre ; ni Course B (à surveiller) ni Course C (courue).
- Choisir Trail du Lac : l'en-tête d'En un coup d'œil affiche « Cap sur Trail du Lac » ; revenir aux Préférences : Trail du Lac est toujours choisi.
- Marquer Trail du Lac comme abandonnée : l'en-tête revient à Trail des Crêtes, la liste affiche « Par défaut ».
- Choisir « Par défaut » : l'en-tête affiche Trail des Crêtes.
- Échec d'enregistrement (base injoignable) : « Enregistrement impossible pour l'instant », le réglage revient à sa valeur précédente.
- Changer le mot de passe : actuel erroné → « Mot de passe actuel incorrect. » ; nouveau de 13 caractères refusé ; confirmation différente refusée ; 14 caractères identiques acceptés → « Mot de passe modifié. ».
- Site partagé en lecture seule : Thème, Ton des textes, Menu et Objectif principal affichent « Reviens à ton espace pour modifier tes réglages. » ; Partage et Compte restent utilisables.
- Téléphone : la page tient dans la largeur de l'écran, sans défilement horizontal.
- Menu : pas de choix de page de démarrage ; « à l'ouverture » sur la ligne En un coup d'œil ; le décocher : la mention passe sur Objectif.
- En un coup d'œil, sous le Menu : texte d'aide « Coche les blocs à afficher sur la page En un coup d'œil (« Réorganiser » change leur ordre). » ; quatre blocs (Prochaine course, Nutrition, Dernière course, Pense-bête « · bientôt ») ; plus de Demain (il est dans Aujourd'hui) ; Nutrition construit (affiché quand le module est au menu) ; cocher Dernière course : « Enregistré », elle s'ajoute en fin de page.
