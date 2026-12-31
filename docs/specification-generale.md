# Spécification générale

Version 0.96 · 31 décembre 2026 · [Retour au sommaire](README.md) · Une fenêtre fermée avec le clavier du téléphone encore ouvert : la page revient à sa place (§ 3).

Ce document décrit ce qui est commun à toute l'application : sa structure, son en-tête, son menu, ses thèmes, le catalogue des modules, les préférences de l'utilisateur et la façon dont les données sont gérées. Chaque module a ensuite sa propre spécification ; l'apparence (couleurs, typographies, tailles) est décrite dans le [document de design](design.md).

## 1. Principe

L'application est une boîte à outils pour coureurs, organisée en **modules**. Un module correspond à un onglet du menu et à une page ; il est développé une seule fois et partagé par tous les utilisateurs, tandis que le contenu reste propre à chacun. Chaque utilisateur choisit les modules utiles à sa pratique, et seuls ceux-ci apparaissent dans son menu.

## 2. Utilisateurs

Deux profils pilotes au lancement :

| Profil | Pratique | Thème |
| --- | --- | --- |
| Pilote trail | Trail | Bleu et orange |
| Pilote route | Route | Vert et rose |

- **Création d'un compte** : chacun crée son compte (page « Créer un compte », § 3), une fois l'inscription ouverte ; d'ici là, l'administrateur le crée à la main. Dans les deux cas, la base crée le profil et les préférences, sans toucher au code des modules.
- Chaque utilisateur ne voit que ses propres données ; il peut montrer son site à un autre, en lecture seule (§ 9).
- La pratique ne fixe que le thème proposé au départ (§ 6) ; modules, cap et contenus sont propres à chacun.

## 3. Structure commune

Chaque page suit le même gabarit, de haut en bas :

1. **En-tête** (§ 4), sur la **page de démarrage** seulement : la page qui s'ouvre en arrivant sur le site : le premier module construit du menu (par défaut En un coup d'œil, § 5 bis).
2. **Menu** (§ 5), sur toutes les pages.
3. **Contenu du module**.

L'en-tête et le menu forment un bloc commun, écrit une seule fois et repris par chaque page. Chaque module a sa propre page : changer d'onglet, c'est ouvrir la page du module. Ailleurs que sur la page de démarrage (Palmarès, Préférences, page d'une course…), une barre fine remplace l'en-tête : « Cap sur » et le nom du cap (vers En un coup d'œil), et la pastille ; l'en-tête complet n'y ferait que repousser le contenu, ou concurrencer le titre de la page.

**Exception : la page de connexion.** Seule page visible sans être connecté, elle n'a ni en-tête ni menu. Connexion par **adresse e-mail et mot de passe** (décidé le 30 oct. 2026 ; plus de lien magique, pas de second facteur). Bouton « Créer un compte » (L7) sous « Se connecter », une fois l'inscription ouverte. Sous le nom du site, ce qu'il fait, en une phrase (L8, audit n° 2, lot 8) : le visiteur ne connaît pas MyRunTools.

```
┌────────────────────────────┐
│ (L9) logo MyRunTools       │
│ (L8) Ajoute ta course :    │
│ MyRunTools construit ton…  │
│ (L1) Adresse e-mail        │
│ (L2) Mot de passe     (L3) 👁│
│ (L4) Mot de passe oublié ? │
│ (L5) [Se connecter]        │
│ (L7) [Créer un compte]     │
│ (L6) message               │
└────────────────────────────┘
```

| N° | Élément | Règle |
| --- | --- | --- |
| L1, L2 | Adresse e-mail, mot de passe | Le navigateur peut les mémoriser ; le collage est permis |
| L3 | Œil | Affiche ou masque le mot de passe |
| L4 | « Mot de passe oublié ? » | Envoie le lien de réinitialisation à l'adresse saisie en L1 (message « Saisis ton adresse e-mail » si le champ est vide) ; la réponse est toujours « Si un compte existe pour cette adresse, un e-mail vient d'être envoyé. », que l'adresse existe ou non |
| L5 | « Se connecter » | Désactivé pendant l'envoi ; connecté, direction En un coup d'œil |
| L6 | Message | Une seule erreur pour tout échec : « Adresse ou mot de passe incorrect. » (on ne dit jamais lequel) ; « Trop de tentatives, réessaie dans quelques minutes. » en cas de limitation ; « Contrôle anti-robot non validé : réessaie. » quand le contrôle est refusé (connexion comme « Mot de passe oublié ? ») |
| L7 | « Créer un compte » | Bouton secondaire, sous « Se connecter », vers la page de création d'un compte ; absent tant que l'inscription n'est pas ouverte |
| L8 | Accroche | « Ajoute ta course : MyRunTools construit ton plan semaine par semaine et calcule tes besoins en nutrition. » La même sur « Créer un compte » (C2). Quand la page a quelque chose à dire en s'ouvrant, la phrase prend sa place, plus grande, pour être vue sans défiler sur téléphone : « Ton compte est supprimé. » après « Supprimer mon compte » ([Préférences](module-preferences-specification.md), § 6), « Adresse confirmée, tu peux te connecter. » ou « Lien expiré… » au retour d'un lien de confirmation |
| L9 | Logo | Le logo complet (coureur, nom, « Running & Training Tools »), à la place du nom écrit ; le même sur « Créer un compte » (C1) et « Nouveau mot de passe ». Un lecteur d'écran, ou une image qui ne se charge pas, donne « MyRunTools ». Sur téléphone, « Se connecter » reste visible sans défiler, contrôle anti-robot compris |

**Icône du site** : la silhouette seule, blanche sur fond bleu nuit, sur toutes les pages : onglet du navigateur et écran d'accueil du téléphone, où le nom proposé est « MyRunTools » (sur iPhone).

**Aperçu d'un lien partagé** (messageries) : le logo complet, « MyRunTools » et l'accroche (L8), les mêmes quelle que soit la page partagée : l'aperçu ne dit rien du contenu, qui demande une connexion. Le site interdit les robots (`robots.txt`) : une messagerie qui s'y tient n'affiche que l'adresse.

**Règles du mot de passe** : 14 caractères au moins, aucune règle de composition (une phrase de passe longue protège mieux) ; refusé s'il est identique à l'adresse e-mail. Il est haché par Supabase ; il ne figure jamais dans le dépôt et n'est jamais affiché en dehors de l'œil (L3).

**Nouveau mot de passe** : le lien reçu par e-mail ouvre une page du même gabarit que la connexion, avec « Nouveau mot de passe » (L10), « Confirmation » (L11) et « Enregistrer » (L12) ; les deux saisies doivent être identiques. Enregistré, l'utilisateur est connecté et arrive sur En un coup d'œil. Le lien ne sert qu'une fois et expire au bout d'une heure ; périmé ou déjà utilisé : « Lien expiré : demande-en un nouveau. » avec retour à la page de connexion.

**Premier accès** : les comptes existants n'ont pas encore de mot de passe ; on le choisit par « Mot de passe oublié ? ».

**Créer un compte** (décidé le 30 oct. 2026, page construite le 12 nov. 2026) : une page à part, du même gabarit que la connexion, sans en-tête ni menu. Elle s'ouvre par le lien L7, ou directement à son adresse.

```
┌──────────────────────────────────────┐
│         logo, comme L9 (C1)          │
│     Accroche, comme L8 (C2)          │
│        Créer un compte (C3)          │
│  Prénom * (C4)       Nom * (C5)      │
│  Adresse e-mail * (C6)               │
│  Mot de passe * (C7)            👁   │
│  Confirmation * (C9)            👁   │
│  [ ] J'accepte la politique de       │
│      confidentialité (C10)           │
│  [anti-robot] (C11)                  │
│  [      Créer mon compte      ] (C12)│
│                      * Obligatoire   │
│  Message (C13)                       │
│  Déjà un compte ? Se connecter (C14) │
└──────────────────────────────────────┘
```

| N° | Élément | Règle |
| --- | --- | --- |
| C4, C5 | Prénom, nom | Obligatoires, côte à côte (téléphone compris), 60 caractères au plus ; ils deviennent le profil |
| C6 | Adresse e-mail | Obligatoire ; elle sert à se connecter |
| C7 (C8) | Mot de passe | Règles du mot de passe ci-dessus ; « 14 caractères au moins » (C8) écrit dans le champ ; œil |
| C9 | Confirmation | Identique au mot de passe (« Les deux saisies sont différentes. ») ; œil |
| C10 | Accords | Deux cases de même taille (1 rem), obligatoires : « J'accepte la politique de confidentialité » (lien vers la page, § 11 ter) et « J'accepte que mes données de santé (poids, fréquences cardiaques, blessures, effort, repas) soient enregistrées pour calculer mon plan et ma nutrition, et envoyées à l'IA du site (Anthropic, États-Unis) quand je l'utilise » ; non cochées : « Accepte la politique de confidentialité. » ou « Accepte l'enregistrement de tes données de santé : le plan et la nutrition en dépendent. » ; la date des deux accords est gardée avec le compte |
| C11 | Anti-robot | Le même que sur la connexion ; invisible tant qu'il n'est pas actif |
| C12 | « Créer mon compte » | Désactivé pendant l'envoi ; un champ obligatoire vide : « Remplis les champs obligatoires. » ; rien n'est envoyé tant qu'une erreur demeure |
| C13 | Message | Toujours le même après l'envoi, que l'adresse ait déjà un compte ou non : « Si l'adresse est valide, un e-mail de confirmation vient d'être envoyé. Ouvre le lien pour accéder à ton espace. » ; le formulaire disparaît. Inscription pas encore ouverte : « Les inscriptions ne sont pas encore ouvertes. », sans formulaire |
| C14 | « Déjà un compte ? Se connecter » | Retour à la connexion |

**Confirmation de l'adresse** : le compte ne sert qu'une fois l'adresse confirmée. Le lien de l'e-mail ramène sur la page de connexion, adresse préremplie, avec « Adresse confirmée, tu peux te connecter. » ; on se connecte alors avec son mot de passe (l'adresse est prouvée avant le premier accès). Lien périmé ou déjà utilisé : « Lien expiré : crée de nouveau ton compte avec la même adresse pour en recevoir un autre. ». À la création du compte, la base crée le profil (prénom, nom) et des préférences vides, qui prennent les valeurs par défaut (thème, menu, page de démarrage).

**Ouverture de l'inscription** : un réglage du site (`inscription`) affiche le lien L7 et le formulaire ; il s'active en même temps que la création de comptes dans Supabase, une fois en place la politique de confidentialité, l'anti-robot et un service d'envoi d'e-mails.

**E-mail de confirmation**, en français, au vouvoiement, au gabarit commun des e-mails ([design](design.md), § 13 ; modèle `supabase/emails/confirmer-inscription.html`). Objet : « Confirmez votre adresse MyRunTools ». Texte : « Bonjour, pour activer votre compte MyRunTools, confirmez votre adresse : », bouton « Confirmer mon adresse », mention « Ce lien ne sert qu'une fois. Si vous n'avez rien demandé, ignorez cet e-mail : aucun compte ne sera activé. »

**Protection contre les essais** : limitation des demandes et des tentatives par Supabase, et contrôle anti-robot (Cloudflare Turnstile ou hCaptcha) sur la page de connexion. Après un changement de mot de passe, les autres appareils sont déconnectés.

**E-mail de réinitialisation**, en français, au vouvoiement, au même gabarit (modèle `supabase/emails/reinitialiser-mot-de-passe.html`, bouton « Choisir un mot de passe »). Objet : « Réinitialisation de votre mot de passe MyRunTools ». Texte : « Bonjour, cliquez sur le lien ci-dessous pour choisir un nouveau mot de passe : Choisir un mot de passe. Ce lien ne sert qu'une fois et expire dans une heure. Si vous n'avez rien demandé, ignorez cet e-mail : votre mot de passe reste inchangé. » **E-mail d'alerte** après chaque changement : « Le mot de passe de votre compte MyRunTools vient d'être modifié. Si ce n'est pas vous, répondez à ce message. » Expéditeur : une adresse du domaine de l'application, envoyée par un service d'envoi d'e-mails branché sur la base.

**Affichage d'une page.** Une page privée reste invisible tant que la session n'est pas vérifiée, que le menu (et l'en-tête, s'il y en a un) n'est pas dessiné et que son contenu n'est pas prêt, puis elle apparaît d'un seul coup : l'en-tête et le menu ne s'ajoutent jamais après coup en poussant le contenu vers le bas, sur ordinateur comme sur téléphone. Si un chargement échoue, la page apparaît quand même au bout de quelques secondes.

Règles transverses :

- **Priorité au téléphone** : la mise en page est conçue d'abord pour un écran de 390 px de large, puis élargie. Seuil de bascule téléphone / ordinateur : 600 px. Un téléphone tenu en largeur garde la taille de texte et les marges du téléphone.
- **Règles de style communes** : une seule apparence pour tout le site (couleurs, libellés, cadres, boutons, titres repliables), décrite dans le [document de design](design.md), § 1.
- **Rechargement automatique** : quand une nouvelle version du site est en ligne, la page se recharge d'elle-même, une seule fois par version (utile sur iPhone, qui garde les pages en cache).
- **Affichage automatique** : un bloc qui dépend de données (météo, suivi en course, graphique) apparaît de lui-même dès que ces données existent ; l'utilisateur n'a rien à activer. Chaque bloc est décrit dans la spécification de son module.
- **Aucune donnée inventée** : un champ sans valeur n'est pas affiché, ou affiche « — ».
- **Retour du navigateur ou du téléphone** : il ferme ce qui est ouvert par-dessus la page (page d'une course, fenêtre de saisie, feuille), comme la croix ; il ne quitte jamais la page en abandonnant une saisie sans le demander (« Tes modifications ne sont pas enregistrées. »). Un seul mécanisme pour tout le site (`mrtRetour`, `en-tete.js`) ; pas encore pour la feuille d'une course de Mon plan ni pour le mode course.
- **Clavier du téléphone** : une fenêtre fermée pendant que le clavier est encore ouvert laisse la page exactement où elle était, ses barres fixes à leur place. Safari sur iPhone la laisse remontée de la hauteur du clavier ; un seul mécanisme la remet en place pour toutes les fenêtres du site (`en-tete.js`), sur écran tactile seulement, et sans rien reprendre au coureur qui a déjà touché l'écran.

## 4. En-tête

L'en-tête présente le **cap** de l'utilisateur : une course choisie dans les Préférences ou depuis la page Objectif, par défaut la dernière de la page Objectif (la plus lointaine à venir) ; ses chiffres clés, et le chemin jusqu'à lui : le profil de la saison (plus bas). Si cette course est courue ou abandonnée, l'en-tête revient au cap par défaut.

### Contenu

| Élément | Règle |
| --- | --- |
| Titre | « Cap sur » sur une ligne, puis le nom officiel de la course objectif, en couleur d'accent, sur la ligne suivante |
| Indicateurs | Une valeur, avec son libellé dessous. Dans l'ordre : Distance, Date, Objectif ; sur téléphone, le D+ devient un indicateur à part, juste après Distance |
| Profil de la saison (37) | Le bas de l'en-tête, d'un bord à l'autre de l'écran, à la place du filet : la saison à l'échelle du temps, un sommet par course confirmée, l'avatar à aujourd'hui, le drapeau au sommet du cap, les jours qui restent sur le sommet de la prochaine course et près du drapeau. C'est le seul compte à rebours de l'en-tête (règles : Profil de la saison, plus bas) |
| Nom de l'application | Le coureur du logo puis « MyRunTools », en petites capitales, en haut à droite, à la hauteur du titre ; il mène à la page de démarrage ; pas sur téléphone |
| Pastille | Un rond aux initiales du coureur (prénom, nom ; sans nom, un pictogramme), à droite du nom de l'application ; ouvre Mon profil, en haut (§ 8) ; bordure en Accent sur Mon profil, comme l'onglet de la page ouverte ; infobulle « Mon profil et réglages » ; sur téléphone, à droite de la barre du menu (§ 5) (audit, lot 5b ; l'engrenage avant) |
| Filet | Barre aux couleurs du thème, seulement quand il n'y a pas de profil (aucune course à venir) : elle ferme alors l'en-tête |

**Barre fine**, sur les pages sans en-tête : le coureur du logo (pas sur téléphone), « Cap sur » et le nom du cap à gauche, discrets, qui mènent à la page de démarrage ; la pastille à droite.

### Indicateurs

| Libellé | Valeur | Source |
| --- | --- | --- |
| Distance | Distance officielle de la course objectif, suivie de son dénivelé positif quand il est connu (« 60 km / 3 500 m D+ ») ; sinon la distance seule. Sur téléphone, la distance seule | Course objectif |
| D+ (téléphone) | Dénivelé positif de la course objectif (« 3 500 m ») ; absent quand il n'est pas connu | Course objectif |
| Date | Date de la course objectif | Course objectif |
| Objectif | Temps visé ou intention (« Finisher », « Moins de 4 h »…) | Champ « objectif » de la course de l'en-tête, saisi sur la page Objectif |

### Formats

- **Distance** : kilomètres, virgule décimale, espace avant l'unité, autant de décimales que la distance officielle (« 60 km », « 42,195 km »). Dénivelé, s'il est connu : « / », puis les mètres avec une espace pour les milliers, puis « D+ » (« 60 km / 3 500 m D+ »).
- **Date** : jour, mois en toutes lettres, année (« 30 août 2029 »). Date approximative (seul le mois est connu) : mois et année seulement (« août 2029 »).
- **Jours restants** (profil) : le nombre suivi de « j » (« 26 j », « 1 015 j », glossaire du design) : comme sur les cartes de Ma saison, des jours entiers jusqu'à l'heure de départ (minuit si elle est inconnue ; le 1er du mois pour une course datée au mois). Dans les dernières 24 heures : « Demain » la veille, « Aujourd'hui » tout le jour même, départ donné ou non : le coureur court encore.

### Règles

- **Jours restants** : jusqu'au jour de la course ; si seul le mois est connu, jusqu'au premier jour du mois. Le compte à rebours à la seconde (heure de départ comprise) reste sur la page de la course.
- **Prochaine course** : la première course Confirmée à venir de la page Objectif ; son sommet porte ses jours. Une option non retenue ne compte pas.
- **En attendant les modules concernés** : course de l'en-tête, objectif et prochaine course sont écrits en dur dans la page de démonstration.

### Cas limites

- Aucune course à venir (compte neuf compris), sur son propre site : « Bienvenue, » et le prénom (en Accent ; « Bienvenue » seul sans prénom) à la place de « Cap sur », puis la phrase « Ajoute une course pour fixer ton cap. », sans indicateurs ni profil (le filet ferme l'en-tête) ; la barre fine dit « Bienvenue, prénom ». Site partagé : « Cap sur — », comme avant.
- Aucune course avant l'objectif : le profil n'a que le sommet du cap.
- Objectif passé : le lendemain de la course, l'en-tête revient au cap par défaut (la dernière course à venir).
- Valeur absente (pas d'objectif renseigné, distance inconnue) : l'indicateur affiche « — ».

### Profil de la saison

Le chemin jusqu'au cap, dessiné comme le profil d'une course (décidé le 12 déc. 2026) : on voit d'un coup d'œil où l'on en est, ce qu'on prépare ensuite et ce qui reste. Il remplace le compte à rebours de l'en-tête, sa ligne « prochaine course » et l'indicateur D'ici là.

| Règle | En pratique |
| --- | --- |
| Échelle | Le temps : chaque jour a la même largeur. Bord gauche : 30 jours avant aujourd'hui ; le sommet du cap à 93 % de la largeur, pour qu'il se voie en entier. L'avatar avance ainsi vers la droite à mesure que le cap approche. |
| Courses | Les courses **Confirmées** seulement (ni Option, ni Repérée), datées entre le bord gauche et le cap ; une course datée au mois seulement : au 1er du mois. Une course courue dans les 30 derniers jours garde son sommet, sans repère. |
| Sommets | Un sommet arrondi par course, plus haut et plus large selon son km-effort (§ 12 bis) : le plus grand km-effort du profil prend 80 % de la hauteur ; sans distance, un petit sommet. Entre deux sommets, un terrain légèrement vallonné, toujours le même : un décor, pas une donnée. |
| Chemin parcouru | Du bord gauche à aujourd'hui, le trait du profil en Accent ; au-delà, dans la couleur des bordures. |
| Avatar | Un coureur dessiné, debout sur le profil, à la date du jour. |
| Repères | Le cap : un drapeau à son sommet. La prochaine course : un anneau marqué. Une course Objectif : un anneau en Accent ; les autres : un anneau discret. |
| Jours | « 26 j » au-dessus du sommet de la prochaine course, « 311 j » à gauche du drapeau : les seuls comptes à rebours de la page, comptés comme sur les cartes (jours restants, ci-dessus). Quand la prochaine course est le cap : un seul nombre, près du drapeau. La veille : « Demain » ; le jour de la course : « Aujourd'hui ». |
| Noms | Sur ordinateur, sous les jours, le nom et la date courte (« Trail du Lac · 15 nov. ») ; sur les autres sommets, le nom et la date en discret. Deux noms qui se chevauchent : ceux de la prochaine course et du cap restent, les autres se masquent. Sur téléphone : les jours seuls. |
| Toucher | Tout le profil ouvre Ma saison (une carte : tout le bloc s'ouvre). Pour les lecteurs d'écran, une phrase : « Ma saison : Trail du Lac dans 26 jours, Corrida de Noël dans 54 jours, Trail des Gorges dans 137 jours, Trail des Crêtes dans 311 jours. » |
| Passage | En quittant la page de démarrage, le profil se replie avec l'en-tête dans la barre fine (§ 5 bis). |
| Cap très lointain | Tout se serre à gauche : c'est voulu, la route est longue ; les noms qui se chevauchent se masquent. |

## 5. Menu

- **En un coup d'œil** (l'ancien « Accueil ») : un module comme les autres, le premier par défaut ; il se masque et se déplace. Son onglet s'écrit « En un coup d' » suivi d'un picto d'œil.

- Une barre d'onglets, sous l'en-tête quand il y en a un, sinon en haut de la page : un onglet par module, dans l'ordre du catalogue (§ 7), qui ne se change pas (audit, lot 5b) : le socle (En un coup d'œil, Ma saison, Mon calendrier, Mon palmarès), toujours là, et les options activées dans Réglages, Modules (Mon plan, Ma nutrition, Mes stats, Mes outils), à leur place. L'onglet de la page ouverte est mis en avant.
- **Page hors du menu** (Mon plan ou Nutrition non cochés, ouverts par un lien) : son onglet s'ajoute au bout de la barre, actif, le temps de la visite, pour qu'on sache toujours où l'on est (21 nov. 2026). Mon profil et le Guide n'ont jamais d'onglet (audit, lot 4c) : la pastille est bordée d'Accent sur Mon profil ; le Guide s'ouvre par la liste du menu (téléphone) ou ses liens. **Menu d'un compte neuf** : Accueil, Ma saison, Mon calendrier, Mon palmarès.
- **Sur ordinateur**, la barre d'onglets, sous l'en-tête (sous le profil de la saison sur la page de démarrage) ; elle reste visible en haut de l'écran quand on fait défiler la page.
- **Sur téléphone** (600 px et moins, décidé le 12 déc. 2026) : pas de rangée d'onglets, mais une barre collée en haut de l'écran (40) : à gauche, le bouton du menu, qui **porte le nom de la page ouverte** (« ☰ Mon plan » ; « Mon profil » et « Guide » aussi, « Ma saison » pour la page d'une course), pour qu'on sache toujours où l'on est ; à droite, la pastille ; sur les pages sans en-tête, elle ne fait qu'une avec la barre fine : « ☰ Mon plan », « Cap sur … », la pastille. Le nom de la page ne se coupe jamais, « Cap sur … » cède la place. Le bouton ouvre la liste des modules du menu, dans l'ordre choisi, la page ouverte en Accent (une page hors du menu s'y ajoute au bout, en Accent, le temps de la visite) ; un toucher ailleurs la ferme. Sous un trait, en Texte discret : « Mon profil et réglages » (absent d'un site partagé), « Guide », « Ajouter des modules » (ci-dessous), puis « Se déconnecter » (audit, lot 4c).
- **Ajouter des modules** (43) : tant qu'une option manque au menu (Mon plan, Ma nutrition, Mes stats, Mes outils), la dernière ligne de la liste du menu (téléphone), ou le lien « Ajouter des modules › » en bas d'En un coup d'œil (ordinateur), ouvre la rubrique Modules des Réglages, dépliée. Il remplace le bloc « Pour aller plus loin ». Absent d'un site partagé.

## 5 bis. En un coup d'œil et page de démarrage

- **Page de démarrage** : En un coup d'œil, toujours (audit, lot 5b ; rien à choisir). En arrivant sur le site (adresse tapée, nouvel onglet, retour du lien de connexion), on y arrive directement, avec le grand en-tête ; l'onglet En un coup d'œil, touché depuis le site, ouvre bien cette page.
- **Grand en-tête**, avec le profil de la saison, sur la page de démarrage seulement ; partout ailleurs, la barre fine (« Cap sur … » et la pastille). La page d'une course a toujours la barre fine.
- **Passage** : en quittant la page de démarrage, le grand en-tête se réduit en barre fine (0,4 s, sans saut : [design](design.md), § 9) ; en y revenant, il se déplie. Rien au premier affichage, ni quand l'utilisateur a demandé à réduire les animations.
- **Vite d'une page à l'autre** (23 déc. 2026) : le temps d'ouverture d'une page est surtout celui de la base. Quatre règles, dans `session.js` et `donnees.js` :
  - **Déjà lu, déjà là** : ce que l'onglet a lu depuis moins de 30 minutes sert tout de suite, et la base est relue derrière. Si elle a changé (depuis un autre appareil), la page se recharge une fois avec les nouvelles données ; pas si on a déjà touché l'écran ou le clavier : elles sont alors à la page suivante. Recharger la page soi-même relit toujours la base.
  - **Rien de périmé après une saisie** : une écriture efface la copie de ce qu'elle change ; une suppression, une course ou une fonction de l'IA ou de Strava, toutes les copies.
  - **Ensemble** : les lectures qu'une page fait d'habitude partent toutes en même temps, au lieu de s'attendre les unes les autres ; la même lecture ne part qu'une fois.
  - **D'avance** : deux secondes après l'ouverture, les fichiers des autres pages du menu sont chargés, une fois par visite ; pas si le navigateur demande d'économiser les données.
  - Les copies restent dans l'onglet : effacées à sa fermeture et à la déconnexion (dit dans la politique de confidentialité, P10).
- **Aujourd'hui** : toujours affiché, en tête, même sans Nutrition au menu ; sur un site partagé en lecture seule, sans case, ni saisie, ni « À régler ». Titre : « Aujourd'hui · sam. 28 nov. » et, à droite, « Mon calendrier › » (26), seul lien vers le calendrier. Deux parties, séparées par un filet :
  - **Ce qui est prévu** : la ligne « Jour J » (§ 5 ter), la course du jour, les séances du jour. Chaque séance : la case, le nom sur une ligne (coupé au besoin) et, dessous, en petit et en Texte discret, « type · durée ». Puis **Demain** (9) : les courses confirmées et les séances du lendemain, sur une ligne. Rien aujourd'hui : « Rien de prévu » (47) ; rien aujourd'hui ni demain : une seule ligne, « Rien de prévu aujourd'hui ni demain ».
  - **À régler** (48) : ce qui attend sans être daté d'aujourd'hui ; absent s'il n'y a rien. L'action d'abord, la course dessous (son nom ouvre sa page). **Saisir ton résultat** (5) : les courses confirmées passées sans résultat, la plus ancienne en premier, date en Alerte ; toucher l'action ou cocher ouvre la fiche « Marquer comme courue », et la ligne reste, case vide, tant que le résultat n'est pas enregistré. **Renouveler ton PPS** (49), ou « ta licence » : ci-dessous. **S'inscrire** (6) : les inscriptions à faire, ci-dessous.
  - Une ligne faite descend en bas de sa partie, estompée.
- **Inscriptions à faire** : une course à venir, pas inscrite (`inscrit` faux), **Option ou Confirmée** (une course Repérée reste en veille, dans Ma saison), dont l'ouverture des inscriptions est connue au jour près. La ligne « S'inscrire » apparaît **la veille** de l'ouverture (« Ultra Y · ouvre demain à 12 h » dessous) ; le jour même avant l'heure : « ouvre aujourd'hui à 12 h » ; ouverte : le nom de la course seul, et « S'inscrire ↗ » mène au site d'inscription s'il est connu. Elle reste jusqu'à l'inscription ou la date de la course. **Cocher** suffit, sans fiche : `inscrit` devient vrai ; une course Option passe en Confirmée, comme « Retenir cette course » ([Objectif](module-objectif-specification.md), § 3.6 pour un groupe d'options).
- **Licence ou PPS à renouveler** (49, 23 déc. 2026) : dès 30 jours avant le dernier jour de validité saisi dans [Mon profil](module-profil-specification.md) (n° 18), et tant qu'une nouvelle date n'est pas saisie. « Renouveler ton PPS ↗ » mène à `pps.athle.fr` (une licence se renouvelle au club : « Renouveler ta licence », sans lien) ; dessous, « expire le 30 oct. 2026 · avant Trail du Lac », la première course confirmée après l'échéance (son nom ouvre sa page) ; date passée : « expiré depuis le 30 sept. 2026 » en Alerte, « · à refaire avant Trail du Lac ». Cocher ouvre la saisie ; la case reste vide tant que la date n'est pas changée. Sans date saisie : rien.
- **Mon PPS** (50, 23 déc. 2026) : la dernière carte de la rangée, sur téléphone aussi ; « Ma licence » pour un licencié ; absente si rien n'est saisi (ou « Aucun ») et sur un espace partagé. Un **anneau** montre le temps qui reste (plein : un an) : en mois entiers, puis en jours dans les 30 derniers, en Alerte, comme « Renouveler ton PPS » (49) ; vide une fois la date passée, « — » sans date. À côté, le numéro et la validité. Toute la carte ouvre, sans quitter la page, une petite fenêtre avec le numéro à copier, la validité et la carte en image si elle a été ajoutée ([Mon profil](module-profil-specification.md), § 1 et 2.1). Le **QR code** (51), présent seulement avec une image, ouvre celle-ci directement en plein écran ; image introuvable : « Carte illisible pour l'instant. »
- **Barre d'ajout** (28 nov. 2026) : collée en bas de l'écran sur téléphone, sous le pouce ; sur ordinateur (18 déc. 2026), dans le contenu et non dans l'en-tête : en tête, sous le menu, juste avant Aujourd'hui, alignée à droite, qu'En un coup d'œil soit la page de démarrage ou non. « Ajouter un repas » (principal) et « Ajouter une séance » (secondaire) ; sans Nutrition au menu, « Ajouter une séance » seul, en principal. La séance ouvre le formulaire d'ajout du Calendrier, bascule présélectionnée sur **Faite** (les séances à faire arrivent par la liste du jour) ; le repas ouvre la feuille d'ajout de Nutrition. Absente d'un site partagé.
- **En un coup d'œil** : des blocs, Aujourd'hui sur toute la largeur puis une rangée de cartes sur ordinateur, une colonne sur téléphone, dans l'ordre proposé (audit, lot 5b : plus de choix des blocs ; Nutrition avec Ma nutrition activée). Sans aucune course, la page est la même, et la carte Prochaine course invite à ajouter la première. Un compte neuf arrive d'abord sur les **Premiers pas**, la visite guidée (plus bas) :

| Bloc | Contenu | Par défaut |
| --- | --- | --- |
| Calories du jour | Seulement quand le module Nutrition est au menu : calories (mangé / besoin) et leur jauge sur une ligne, puis protéines, glucides et lipides en petits anneaux, sur une ligne (27, [Nutrition](module-nutrition-specification.md), § 4.7) ; « Ma nutrition › » vers la page (le lien porte le nom de la page d'arrivée) | Affiché |
| Prochaine course | Carte de la prochaine course confirmée datée d'aujourd'hui ou plus tard (une course passée sans résultat attend dans Aujourd'hui) ; toute la carte ouvre la course. Présentée comme les cartes de Ma saison (18 déc. 2026). Titre « Prochaine course » (« Ta course approche » de J-5 à la veille, [Logistique](module-logistique-specification.md), § 3.3 ; « C'est aujourd'hui » le jour même, avec ou sans stratégie), un chevron à droite ; le nom (course · épreuve) ; lieu · format ; puis des lignes à libellé : Date (jour et heure), Distance (km · D+), Objectif, et Inscription seulement s'il reste quelque chose à faire. Puis, seulement s'il y a lieu : la **tuile météo, à partir de J-15** (la prévision, [Objectif](module-objectif-specification.md), § 5.4 ; avant, « D'habitude » reste sur la page de la course) ; de J-5 au jour de la course, la logistique sur une ligne (logement, transport, matos x / n). Ni chrono (les jours sont sur le profil de la saison), ni rôle, ni miniature du parcours, ni « Puis » (le profil montre la suite) Aucune course dans le compte : « Ajoute ta prochaine course : son compte à rebours s'affichera ici. » et « + Course » (bouton secondaire), qui ouvre la fiche d'ajout. | Affiché |
| Pense-bête | Notes perso · bientôt : jamais affiché avant d'être construit (les rappels d'inscription sont dans À régler) | — |

**Ordre proposé** (12 déc. 2026) : Aujourd'hui (toujours en tête, Demain et À régler compris), Prochaine course, Nutrition. D'ici là reste retiré : les courses jusqu'au cap sont sur le profil de la saison ; la dernière course aussi : son résultat est dans Mon palmarès. Les blocs restent à choisir et à ranger dans les Préférences ; « Revenir à l'ordre proposé » (lien) remet cet ordre.

**Plan de page, téléphone** (12 déc. 2026 ; numéros stables ; exemple tiré des données fictives du banc, le 20 oct. 2026 ; maquette : `docs/maquettes/coup-d-oeil/b-profil.html`) :

```
┌──────────────────────────────────────────┐
│ (39) Cap sur Trail des Crêtes            │  grand en-tête
│ 60 km     3 500 m   28 août 2027 Finisher│  quatre indicateurs
│ Distance  D+        Date        Objectif │
│                              311 j ⚑     │
│        26 j       ╱╲                ╱╲   │  (37) profil de la saison,
│ ─🏃──╱╲─○─╱╲─────╱  ╲──────────────╱  ╲─ │  d'un bord à l'autre
├──────────────────────────────────────────┤
│ (40) [☰ En un coup d'œil]            (Md)│  collée en haut au défilement
├──────────────────────────────────────────┤
│ (3) Aujourd'hui · (1) mar. 20 oct.  (26) Mon calendrier › │
│ (20) Jour J · Trail du Lac ›             │  de la veille à 12 h au jour J
│ (7) ☐ 8×400 m                            │
│       Course à pied                      │
│ (8) ☑ Renforcement 20 min (estompé, barré) │
│ (9) Demain  Footing 45 min               │
│ ──────────────────────────────────────── │
│ (48) À régler                            │
│ (5) ☐ Saisir ton résultat                │
│       Trail X · 10 oct. 2026             │
│ (49) ☐ Renouveler ton PPS ↗              │
│       expire le 30 oct. 2026 · avant Trail du Lac │
│ (6) ☐ S'inscrire ↗                       │
│       Ultra du Plateau · Le 55           │
├──────────────────────────────────────────┤
│ (13) Prochaine course                  › │  toute la carte ouvre la course
│ (14) Trail du Lac · Le Tour du Lac       │
│ (29) Mont-Clair · Trail court            │
│ (44) Date         dim. 15 nov. · 9 h     │
│ (45) Distance     24 km · 650 m D+       │
│ (46) Objectif     02:45:00               │
│ (15) Inscription  Inscription ouverte    │  s'il reste à faire
│ (36) ┌ ciel, température, pluie, vent ┐  │  à partir de J-15
│ (16) Logement ✓ · Transport — · Matériel 3/12 │  de J-5 au jour J
├──────────────────────────────────────────┤
│ (11) 350 / 2 117 kcal ▬ Ma nutrition ›   │  Nutrition au menu seulement
│ (27) ◯ Protéines  ◯ Glucides  ◯ Lipides  │
├──────────────────────────────────────────┤
│ (50) ◯ 11    Mon PPS                (51) │  licence ou PPS saisi seulement
│      mois    P1234567                 ▦  │
│              Valable jusqu'au 30 sept. 2027 │
├──────────────────────────────────────────┤
│ (52) Utilisation de l'IA          42 % › │  si un budget est réglé
│ ███████████████░░░░░░░░░░░░░░░░░░░░░░    │
└──────────────────────────────────────────┘
╔══════════════════════════════════════════╗
║ (19) [+ Repas]  (18) [+ Séance]                   ║  collée en bas
╚══════════════════════════════════════════╝
```

**Plan de page, ordinateur** :

```
 (39) Cap sur                                              MYRUNTOOLS ⚙
      Trail des Crêtes
      60 km / 3 500 m D+    28 août 2027    Finisher
      DISTANCE              DATE            OBJECTIF
                                                                         311 j ⚑
       26 j                         Trail des Gorges · 7 mars       Trail des Crêtes · 28 août
 (37) ─🏃─╱╲─○─╱╲───────────────╱    ╲──────────────────────────────╱    ╲─   d'un bord à l'autre
 (40)       En un coup d'œil · Ma saison · Calendrier · Mon palmarès · Mon profil
                                      (19) [+ Repas] (18) [+ Séance]
      ┌ (3) Aujourd'hui · (1) mar. 20 oct.              (26) Mon calendrier › ┐
      │ (7), (8) lignes à cocher                                              │
      │ (9) Demain  Footing 45 min                                            │
      │ ───────────────────────────────────────────────────────────────────── │
      │ (48) À régler : (5), (49), (6) lignes à cocher                        │
      └───────────────────────────────────────────────────────────────────────┘
      ┌ (13) Prochaine course › ┐ ┌ (11) Calories du jour › ┐ ┌ (50)  ◯ 11 mois   ┐
      │ (14) (29) (44)          │ │ (27) ◯ ◯ ◯              │ │ Mon PPS, P1234567 │
      │ (45) (46)               │ │                         │ │ Valable…  (51) ▦  │
      └─────────────────────────┘ └─────────────────────────┘ └───────────────────┘
      ┌ (52) Utilisation de l'IA  ██████████████░░░░░░░░░░░░░░░░░░░░░░ 42 % › ┐
      └───────────────────────────────────────────────────────────────────────┘
      (43) Ajouter des modules ›
```

| N° | Élément | Exemple | Place | Style |
| --- | --- | --- | --- | --- |
| 39 | Cap | « Cap sur Trail des Crêtes » ; Distance, D+ (téléphone), Date, Objectif | Grand en-tête (§ 4) | Design, § 4 |
| 37 | Profil de la saison | Sommets, avatar, « 26 j », « 311 j », drapeau | Bas du grand en-tête, d'un bord à l'autre (§ 4, Profil de la saison) | Design, § 4 |
| 40 | Menu | « ☰ En un coup d'œil » (le nom de la page) et la pastille | Téléphone : barre collée en haut, sous le profil ; ordinateur : les onglets (§ 5) | Bouton Menu (design, § 8 et 11), trois traits à gauche, sans chevron |
| 1 | Date du jour | « mar. 20 oct. » | Dans le titre d'Aujourd'hui | Titre de cadre |
| 3 | Titre | « Aujourd'hui » | Haut du bloc | Titre de cadre |
| 7, 8, 20 | Lignes du jour | « 8×400 m », « Course à pied · 50 min » | Première partie | Case `mrt-coche` ; nom en Texte sur une ligne ; dessous « type · durée » en petit, Texte discret ; faite : estompée, en bas |
| 47 | Rien de prévu | « Rien de prévu », « Rien de prévu aujourd'hui ni demain » | À la place des lignes du jour | Texte discret |
| 9 | Demain | « Demain · Footing 45 min » | Sous les lignes du jour, sans filet | « Demain » en libellé, la séance en Texte |
| 48 | À régler | « À régler » | Seconde partie, sous un filet | Libellé |
| 5, 6 | Résultat, inscription | « Saisir ton résultat », « Trail X · 10 oct. 2026 » ; « S'inscrire ↗ », « Ultra du Plateau · Le 55 » | Sous À régler | Case `mrt-coche` ; action en Texte, soulignée ; course en petit, Texte discret ; date du résultat en Alerte |
| 49 | Licence ou PPS à renouveler | « Renouveler ton PPS ↗ », « expire le 30 oct. 2026 · avant Trail du Lac » | Sous À régler, entre les résultats et les inscriptions | Comme 5 et 6 ; « expiré depuis le … » en Alerte |
| 50 | Mon PPS | Anneau « 11 mois » ; « Mon PPS » ou « Ma licence », « P1234567 », « Valable jusqu'au 30 sept. 2027 » | Dernière carte de la rangée | Anneau de Nutrition, 4,6 rem (5,75 rem en colonne étroite) ; titre de cadre ; numéro 1 rem, 600 ; validité 0,8 rem, Texte discret ; 30 jours avant la fin : reste et validité en Alerte |
| 51 | QR code | Carré de points | Dans la carte 50, à droite (dessous en colonne étroite), si une image a été ajoutée | `mrt-rond`, « Carte en plein écran » |
| 52 | Utilisation de l'IA | « Utilisation de l'IA », barre, « 42 % › » ; épuisée : « Ton IA du mois est épuisée, elle revient le 1er nov. » | Une ligne pleine largeur sous la rangée de cartes ; téléphone : la barre dessous. Absente sans budget réglé, sur l'espace d'un autre et sur un compte neuf | Titre de cadre, « IA » en Accent ; `mrt-jauge` ; part en 600, Alerte dès 80 % ; toute la ligne ouvre la rubrique des Réglages ([Préférences](module-preferences-specification.md), § 6 bis) |
| 26 | Mon calendrier | « Mon calendrier › » | Titre d'Aujourd'hui, à droite | `mrt-lien` |
| 13–16, 29, 44–46 | Carte Prochaine course | « Trail du Lac · Le Tour du Lac », « Mont-Clair · Trail court », Date « dim. 15 nov. · 9 h », Distance « 24 km · 650 m D+ », Objectif « 02:45:00 » | Bloc | Comme les cartes de Ma saison : titre de cadre (13) et chevron à droite ; nom (14) 1 rem 600 ; lieu · format (29) en Texte discret 0,8 rem ; lignes à libellé (44 à 46, et 15) : libellé en Texte discret, valeur en Texte, l'objectif en Accent ; inscription (15), météo (36) et logistique (16) seulement s'il y a lieu |
| 36, 21–25 | Tuile météo | Ciel, température, pluie, vent ; « Au sommet » | Dans la carte, sous les chiffres, à partir de J-15 | Libellés en colonne (design, § 9) ; toute la tuile ouvre meteoblue |
| 11, 27 | Bilan nutrition, anneaux | « 350 / 2 117 kcal », « Reste 92 g » | Bloc Nutrition | Chiffre mangé en Accent, jauge de Nutrition ; anneaux de la page Nutrition, 64 px |
| 43 | Ajouter des modules | « Ajouter des modules › » | Ordinateur : bas de page ; téléphone : dernière ligne de la liste du menu | `mrt-lien` ; ligne de menu `mrt-menu-l` |
| 18, 19 | Barre d'ajout | « + Repas » et une assiette, « + Séance » et un chronomètre (nom complet en infobulle) | Repas à gauche, Séance à droite ; téléphone : collée en bas ; ordinateur : en tête du contenu, avant Aujourd'hui, alignée à droite | Les boutons de Ma nutrition (`nu-tuile`) : Repas en principal, Séance en secondaire (en principal sans Nutrition) ; sur téléphone, fond de la page, filet Bordure en haut |

Numéros retirés : 4 (compteur), 10 (lien 7 jours), 17 (dernière course), 28 (« Puis »), 31 (lien du titre de la carte), 32 (parcours et format), 34 (chrono de la carte), 35 (ligne des chiffres, remplacée par 44 à 46).

Sur ordinateur (18 déc. 2026) : Aujourd'hui sur toute la largeur, puis les blocs choisis côte à côte, dans l'ordre choisi (le même que sur téléphone), en une rangée de cartes de même hauteur : trois au plus ; deux par ligne jusqu'à 900 px (une troisième prend toute la largeur) ; avec deux cartes, la largeur à parts égales, avec une seule, toute la largeur. La barre d'ajout en tête du contenu, avant Aujourd'hui.

### Premiers pas (la visite d'un compte neuf)

Une visite en plein écran, par-dessus En un coup d'œil. Elle dit ce que fait MyRunTools, laisse choisir ses pages, fait ajouter la première course, puis pose les seules questions utiles à ces choix. Le menu ne montre que ce qui a été choisi. Un extrait du site (avec des courses et des chiffres fictifs, datés d'après aujourd'hui) illustre chaque écran.

- **Qui la voit** : tout compte qui ne l'a pas finie (`preferences.decouverte_vue` faux : un compte neuf, ou un compte à qui on veut la montrer), avec ou sans courses. Quittée en route, elle reprend au même écran sur le même appareil. Passée ou finie, elle ne revient pas, et ne change ni les courses ni les réponses déjà là. Jamais sur un site partagé. **« Refaire les Premiers pas »** ([Préférences](module-preferences-specification.md), § 4) la rouvre à tout moment, avec les pages et les réponses du moment : rien n'est remis à zéro.
- **Les pages au choix** (Mes stats, Mon plan, Ma nutrition) : « Ajouter … » met la page au menu aussitôt, « Pas besoin » passe. Page déjà au menu : « Garder … » ou « Retirer ». Refus de la base : « Enregistrement impossible pour l'instant. », la page n'est pas ajoutée.
- **Ta première course** : « + Course » ouvre la fiche d'ajout du site ; enregistrée, la visite montre sa carte et le compte à rebours (les mêmes jours dans la phrase, sur la carte et au drapeau). Course Repérée : « … est dans ta liste » ; course déjà courue : « … est dans ton palmarès », et la prochaine reste à ajouter. Compte qui a déjà des courses : « Ta prochaine course », la prochaine Confirmée ; aucune : l'invitation à l'ajouter.
- **Toi** : les questions des pages choisies, et seulement celles qui n'ont pas de réponse, avec les écrans du site ([Mon plan](module-preparation-specification.md), § 5.0 ; [Mon profil](module-profil-specification.md), § 1) ; chaque réponse est rangée aussitôt au même endroit que d'habitude. Aucune question : l'écran « Toi » n'apparaît pas.

| Page choisie | Questions |
| --- | --- |
| Mes stats | Connecter Strava (bouton officiel), si ce n'est pas fait ; au retour de Strava, la visite reprend ici |
| Mon plan | Niveau, blessures, volume, repère d'allure, semaine ; puis « Ton but » et « Début » si une course confirmée est à venir, au jour près, et qu'aucun Objectif ni maintien n'est en cours. L'engagement n'est pas demandé (Équilibré ; il se change au récapitulatif) |
| Ma nutrition | Sexe, date de naissance, poids, taille, activité hors sport |

- **C'est prêt** : le menu choisi, et où le changer. Si Mon plan a sa course et toutes ses réponses, le bouton principal est « Ouvrir Mon plan » : la page s'ouvre sur son récapitulatif, avec « Construire mon plan avec l'IA ». La visite ne lance jamais l'IA.
- **« Passer »** (six premiers écrans) mène à la course ; « Plus tard » à la fin. Le bouton Retour, et le retour du téléphone, reviennent d'un écran. La croix n'existe pas : « Passer » puis « Plus tard » suffisent.

**Plan de page, téléphone** (numéros stables, à la suite de ceux d'En un coup d'œil ; maquette : `docs/maquettes/premiers-pas.html`) :

```
┌──────────────────────────────────────────┐
│ (53) ‹                       (54) Passer │
│ (55) Mon plan · au choix                 │
│ (56) Ajoute ta course,                   │
│      ton plan se construit               │
│ (57) Un seul plan pour toutes tes        │
│      courses, semaine après semaine…     │
│ ┌──────────────────────────────────────┐ │
│ │ (58) un extrait du site,             │ │
│ │      un dessin ou une question       │ │
│ └──────────────────────────────────────┘ │
│ ──────────────────────────────────────── │
│ (59) Il part de toi                      │
│      Ton niveau, tes jours, le temps…    │
│           ╱╲ (61)                    ⚑   │  (60) le relief : un écran, un pas
│ ───╱╲────╱  ╲──🏃───────────────────╱ ╲  │  une page ajoutée, un sommet
│ (62) [Pas besoin]  (63) [ Ajouter Mon plan ] │
└──────────────────────────────────────────┘
```

| N° | Nom | Exemple | Place | Style |
| --- | --- | --- | --- | --- |
| 53 | Retour | « ‹ » | En haut à gauche ; absent du premier écran | `mrt-rond` |
| 54 | Passer | « Passer », « Plus tard » | En haut à droite ; absent de la course et de la fin | `mrt-lien` |
| 55 | Étiquette | « Mon plan · au choix », « Mon plan · 2 sur 7 » | Au-dessus du titre | 1 rem, 600, Accent ; la suite en Texte discret |
| 56 | Titre | « Vois toute ta saison d'un coup d'œil » | — | Design, § 9 (Premiers pas) |
| 57 | Phrase | « L'IA prend des précautions. » | Sous le titre | 1 rem, Texte discret |
| 58 | Extrait, dessin ou question | Deux courses, un parcours, des temps estimés, un plan, un besoin du jour | Au milieu ; trop long, il se fond vers le bas | Les éléments du site, tels quels ; rien à y toucher sauf dans une question |
| 59 | Lignes | « Il part de toi », « Ton niveau, tes jours, le temps que tu as. » | Sous l'extrait ; absentes d'un petit téléphone quand il y a un extrait | 1 rem, 600, puis 0,9 rem Texte discret, sous un filet |
| 60 | Relief | Le profil de la saison (§ 4) | En bas, sur toute la largeur | Le trait en Accent jusqu'au coureur ; drapeau à « C'est prêt », avec les jours de la course ajoutée |
| 61 | Sommet | Un anneau | Un par page ajoutée | `mrt-pf-mk` |
| 62, 63 | Boutons | « Pas besoin » et « Ajouter Mon plan » ; « Continuer » ; « Plus tard » et « + Course » | En bas de l'écran, au-dessus du clavier | Secondaire, puis principal ; une question à une seule touche n'en a pas |

Les écrans, dans l'ordre : Bienvenue (« Toutes tes courses. Un seul endroit. »), Ma saison, Le jour J, Mes stats, Mon plan, Ma nutrition, Ta première course, Toi et ses questions, C'est prêt. Sur ordinateur : le texte à gauche, l'extrait ou le dessin à droite ; une question, seule, au centre.

**Écrans figés** : Mes stats et Mon plan. Texte, extrait, lignes, boutons et disposition ne changent plus sans demande ; seules les dates suivent le jour, et les couleurs le thème. Références : [Mes stats](maquettes/premiers-pas/mes-stats-ordi.png), [Mon plan](maquettes/premiers-pas/mon-plan-ordi.png).

## 5 ter. Jour J

- **Quand** : de **la veille à 12 h** jusqu'à la fin du jour de la course (prochaine course confirmée, datée au jour). Jamais sur un site partagé.
- **Une seule annonce** dans Aujourd'hui, en Accent, avec un chevron, qui ouvre la page de la course : la veille, la ligne **« Demain · Trail du Lac › »** (9), les séances du lendemain dessous ; le jour même, la ligne **« Jour J · Trail du Lac › »** (20), en tête, sans case. La carte Prochaine course, elle, porte l'heure, la météo et la logistique, sous le titre « C'est aujourd'hui ».
- **Bascule** : à la première arrivée sur le site dans cette période (page de démarrage), la page de la course s'ouvre d'office par-dessus En un coup d'œil, **une fois par jour** (sauf quand la course a un résumé de stratégie : le mode course est alors dans la carte « C'est aujourd'hui », et seule la ligne de la course reste) (retenu sur l'appareil, `mrt-jourj` : identifiant de la course et date) ; la croix ramène à En un coup d'œil. La ligne de la course la rouvre à tout moment.
- **Page de la course ce jour-là** : comme à chaque arrivée, sur l'onglet **Course** ([Objectif](module-objectif-specification.md), § 3.4) ; à un toucher, Parcours (stratégie, mode course) et Logistique (matos x / n et « Jour J », logement et transport). Visibles d'emblée : le compte à rebours (13 ; « Départ donné à 9 h » une fois le départ passé, jusqu'au soir), date et heure (34), lieu (33), Résultats en direct (31), Objectif (11), Météo (75). Après l'heure de départ, « Marquer comme courue » passe en premier des boutons de la page.

## 6. Thèmes

- Chaque utilisateur choisit un thème parmi ceux proposés ; un thème ne change que les couleurs, jamais la mise en page.
- Cinq thèmes, proposés à tous : trois sombres en couleurs, **Bleu et orange**, **Vert et rose** et **Violet et turquoise** ; deux pour la lecture, **Blanc et orange** (fond blanc, lecture claire) et **Noir et orange** (fond noir, lecture sombre). Valeurs dans le [document de design](design.md).
- **Automatique** : Blanc et orange quand l'appareil (téléphone, ordinateur) est réglé en mode clair, Noir et orange en mode sombre ; la page suit le réglage s'il change, sans recharger.
- Aucune couleur libre : l'utilisateur choisit un thème, pas des couleurs une à une.

## 7. Catalogue des modules

| Module | Rôle | Jalon |
| --- | --- | --- |
| Ma saison | Les courses à venir, rangées en saison jusqu'à la course objectif ; vue Toutes, en cartes ou en tableau : toutes les courses (repérées, en option, confirmées, courues), l'ancien module Les courses (audit, lot 4b) ([spécification](module-objectif-specification.md)) ; libellé du menu « Ma saison » (le nom rangé dans les préférences reste « Objectif ») | 1 |
| Calendrier | Ta saison en trois vues : semaine (par défaut), mois et année, au menu « Vue » ; phases, légende et export au menu « ⋯ » ; la préparation d'une course est sur sa page ([spécification](module-calendrier-specification.md)) | 1 |
| Préparation | Plan de préparation : une saison par Objectif, les autres courses insérées selon leur rôle (Préparatoire, Plaisir), récupération et alertes ; séances proposées par une IA à venir ([spécification](module-preparation-specification.md)) ; à cocher dans les Préférences | 1 |
| Ma nutrition | Journal alimentaire, cibles du jour, calcul du besoin, conseils | 1 |
| Guide | Articles et fiches pratiques, publics ou privés | 2 |
| Mon profil | Données du coureur : état civil, poids, taille, pointure, zones d'entraînement, records | 2 |
| Mon palmarès | Historique des courses et des performances ([spécification](module-palmares-specification.md)) | 2 |
| En un coup d'œil | Page de démarrage par défaut ; reprend la synthèse des sept prochains jours (ancien module « Cette semaine », fondu ici le 23 nov. 2026) | 2 |
| Mes outils | Allure selon la chaleur, zones cardiaques, VO2 max ([spécification](module-outils-specification.md)) ; plus tard, les calculs prévus pour l'ancienne « Calculatrice » : allure, vitesse, temps de passage, VMA, km-effort, pente, ravitaillement | Construit |
| Logistique | Transport, hébergement, retrait des dossards, horaires | À positionner |
| Matériel | Chaussures et leur usure, inventaire, matériel obligatoire, listes de sac | À positionner |

Pour que la synthèse de la semaine fonctionne, chaque module devra pouvoir dire ce qui compte dans les sept prochains jours.

## 8. Préférences

Partie **Réglages** de Mon profil (audit, lot 4c), ouverte par la pastille de l'en-tête ou de la barre fine ; l'ancienne page `preferences.html` y renvoie. Elle rassemble les réglages du site ; les données du coureur vont dans Profil, ses chaussures dans Matériel, pour qu'une donnée ne se saisisse qu'à un seul endroit. Détail : [spécification des Préférences](module-preferences-specification.md).

| Réglage | Effet |
| --- | --- |
| Thème | Couleurs du site (§ 6) |
| Modules | Modules affichés dans le menu, et leur ordre |
| Partage | Personnes avec qui je partage mon espace, en lecture seule ; sites partagés avec moi (§ 9) |
| Objectif principal | Course affichée dans le titre de l'en-tête, choisie parmi celles de la page Objectif (choix aussi possible depuis la page Objectif) ; par défaut la plus lointaine |
| Compte | Nom, adresse de connexion, déconnexion |

Changement de mot de passe et suppression du compte : dans le bloc Compte (spécification des Préférences, § 6).

## 9. Partage en lecture seule

Un utilisateur peut montrer son site à un autre, par exemple pour avoir son avis : celui-ci le voit tel quel, sans rien pouvoir modifier. L'accord se retire à tout moment.

**Partager** (Préférences, bloc « Partage ») :

- « Partager mon espace avec » : l'e-mail d'un compte existant, puis « Partager ». Adresse sans compte : « Aucun compte avec cette adresse ».
- Dessous, les personnes avec qui je partage, chacune avec « Retirer ».

**Voir un site partagé** (même bloc) :

- « Espaces partagés avec moi » : les personnes qui me partagent leur site, chacune avec « Voir son espace ».
- Dans ce mode, sur toutes les pages, un bandeau sous le menu : « Lecture seule · espace de Prénom », avec « Revenir à mon espace ».
- On voit son en-tête (cap et profil de la saison), son menu, son thème et ses modules ; rien ne s'y ajoute, ne s'y modifie ni ne s'y supprime. Son thème s'applique sur toutes les pages, à la place de celui du visiteur, y compris en passant d'une page à l'autre.
- Pas de pastille (Préférences) dans l'en-tête ni dans la barre fine : on en sort par « Revenir à mon espace ».
- Le mode est retenu sur l'appareil jusqu'à « Revenir à mon espace ». Si l'accord est retiré, le site partagé disparaît de la liste et l'on revient à son propre site.

**Ce qui est partagé** : les courses et leurs circuits, les préférences (thème, menu, cap) et, du profil, seulement le prénom, le nom et le sexe. Jamais les données de santé (poids, taille, pointure, fréquences cardiaques, VMA, VO2 max, date de naissance) ni l'équipement.

Le propriétaire du projet Supabase garde, lui, l'accès à toute la base depuis le tableau de bord : le partage ne concerne que le site.

## 10. Administration : deux temps

| Fonction | V1 · fichiers de données | V2 · Supabase |
| --- | --- | --- |
| Choisir ses modules et son thème | Configuration de l'utilisateur, modifiée dans le dépôt | Préférences |
| Saisir ou modifier le contenu (courses, repas…) | Fichiers de données modifiés via Claude | Formulaires dans l'application, ou dictée à Claude |
| Importer ses séances | Saisie via Claude | Import automatique depuis Strava, après autorisation unique |
| Voir ses données | Visibles de tous | Visibles du seul utilisateur connecté |

## 11. Données et confidentialité

- **Trois couches** : les modules (affichage), le contenu et les préférences de chaque utilisateur, et entre les deux une couche d'accès aux données. Les modules ne savent pas d'où viennent les données : passer des fichiers à Supabase ne réécrit aucun module.
- **Protection du site** : par la connexion Supabase. Sans connexion, toute page renvoie vers la page de connexion, sans rien montrer de son contenu ; des règles par ligne garantissent que chacun n'accède qu'à ses propres données. Tant qu'un contenu est écrit dans le code plutôt que rangé dans Supabase, il reste lisible par qui consulte le dépôt public.
- **Rapidité d'un changement de page** : les données d'une page sont demandées toutes ensemble (profil, préférences, courses, et le plan pour le Calendrier), dès que l'identifiant de l'utilisateur est connu, en un seul aller-retour ; les listes de référence (types et formats), qui ne changent presque jamais, sont lues une fois par visite et gardées dans l'onglet jusqu'à la version suivante du site ; les polices sont hébergées sur le site et arrivent en même temps que les feuilles de style.
- **Clés** : seule la clé publique de Supabase figure dans le code ; la clé de service et le secret Strava restent côté serveur (fonctions Supabase), jamais dans le dépôt.
- **Tiers** : aucun nom complet de tiers, aucune référence de réservation.
- **Ouverture à d'autres coureurs** : poids, repas et séances sont des données de santé au sens du RGPD ; l'ouverture suppose une politique de confidentialité, l'export et la suppression de ses données par le coureur lui-même (faits), et la validation de l'application par Strava.

## 11 bis. Mentions légales

Page publique `mentions-legales.html` : visible sans être connecté, non indexée comme les autres (décidé le 30 oct. 2026). **Thème** (aussi pour la confidentialité, § 11 ter) : sans session, celui de la page de connexion, même si un thème est retenu sur l'appareil ; connecté, celui des préférences de l'utilisateur (décidé le 20 nov. 2026).

```
┌────────────────────────────────────────────┐
│ (M1) Mentions légales                      │
│ (M13) Version bêta  ce que ça veut dire, avis │
│ (M2) Éditeur        Particulier, non professionnel │
│ (M3) Publication    l'éditeur              │
│ (M4) Contact        adresse e-mail         │
│ (M5) Hébergement du site   GitHub Pages    │
│ (M6) Hébergement des données  Supabase     │
│ (M7) Propriété      textes, code, données  │
│ (M8) Crédits        polices, bibliothèques │
│ (M9) Données personnelles → confidentialité│
│ (M10) Mise à jour : date                   │
│ (M11) ← Retour                             │
└────────────────────────────────────────────┘
(M12) pied de page de toutes les pages : Version bêta · Donner mon avis · Mentions légales · Confidentialité
```

| N° | Élément | Contenu |
| --- | --- | --- |
| M1 | Titre | « Mentions légales » |
| M2 | Éditeur | « Site édité par un particulier, à titre non professionnel. » Aucun nom : la loi le permet à un particulier dont l'hébergeur connaît l'identité (LCEN, art. 6-III) |
| M3 | Directeur de la publication | L'éditeur |
| M4 | Contact | `contact@myruntools.fr` (redirection OVH), en lien `mailto:` ; l'adresse est assemblée par le script, jamais écrite en clair dans la page |
| M5 | Hébergement du site | GitHub Inc. (GitHub Pages), adresse recopiée de sa page légale |
| M6 | Hébergement des données | Supabase, Inc., adresse recopiée de sa page légale ; données en Suède (région North EU, Stockholm) |
| M7 | Propriété intellectuelle | Textes et code de l'éditeur ; les données saisies appartiennent à chaque utilisateur |
| M8 | Crédits | Polices Space Grotesk et Space Mono (hébergées sur le site, licence SIL OFL, un lien vers chaque licence) ; bibliothèque Supabase (licence MIT) ; Leaflet (licence BSD), fond OpenTopoMap (CC-BY-SA), données OpenStreetMap (ODbL), pour les cartes ; recherche d'adresses Photon, par komoot ; météo Open-Meteo.com (licence CC BY 4.0, lien exigé) ; anti-robot Cloudflare Turnstile une fois activé ; icônes dessinées pour le site |
| M9 | Données personnelles | Une phrase et le lien vers la politique de confidentialité (§ 11 ter) |
| M10 | Mise à jour | Date de la dernière modification |
| M11 | Retour | Vers En un coup d'œil si connecté, sinon vers la page de connexion |
| M12 | Pied de page | « Version bêta · Donner mon avis · Mentions légales · Confidentialité » (sur téléphone, deux lignes rapprochées, 6 px entre elles : un seul bloc ; leurs marges à toucher s'étendent vers le haut et vers le bas), petit, en Texte discret, en bas de **toutes** les pages, page de connexion comprise ; sur l'une de ces deux pages, son nom en texte simple (« Version bêta » aussi, sur les mentions) |
| M13 | Version bêta | Première rubrique (`#beta`) : le site est en cours de mise au point, les données restent dans le compte et s'exportent depuis Mon profil, « Donne ton avis » (§ 11 quater) |

## 11 ter. Confidentialité

Page publique `confidentialite.html` (lot RGPD, 20 nov. 2026), au gabarit des mentions légales : visible sans être connecté, non indexée, liée au pied de page, aux mentions (M9) et aux accords de l'inscription (C10). Tutoiement, phrases courtes ; une proposition de rédaction, pas un avis juridique.

| N° | Rubrique | Contenu |
| --- | --- | --- |
| P1 | Titre | « Confidentialité » |
| P2 | En bref | Les données ne servent qu'à faire fonctionner les outils ; ni vendues, ni louées, ni publicité ; consultables, corrigibles, supprimables à tout moment |
| P3 | Responsable | « MyRunTools », adresse de contact assemblée par le script (comme M4) |
| P4 | Données recueillies | Ce que l'utilisateur saisit : compte, profil, courses (logements et transports compris), séances (effort, sensations, douleur, commentaire), nutrition, préférences ; les données de santé nommées, enregistrées avec l'accord explicite donné à l'inscription ; l'image de la carte de licence ou de PPS (nom, date de naissance, QR code), facultative et jamais partagée ; les activités reçues de Strava, si le compte est relié ou un export importé : lesquelles, jamais partagées, effacées à la déconnexion |
| P5 | Pourquoi | Faire fonctionner le site ; base : l'inscription, et l'accord explicite (retirable) pour la santé |
| P6 | Qui y accède | L'utilisateur seul (règles par ligne) ; en lecture seule, ceux à qui il ouvre son espace : courses et calendrier (séances et retours compris), jamais le profil ni les repas ; les prestataires, pour leur service |
| P7 | Prestataires | Tableau prestataire, rôle et **ce qu'il reçoit**, lieu ; douze lignes : Supabase (UE, Suède), GitHub Pages, Cloudflare Turnstile, Resend, Anthropic (l'IA), Strava (lecture seule, si le compte est relié), Photon (texte de l'adresse, lieu et départ de la course), Open-Meteo (date, ville et positions), OpenTopoMap et OpenStreetMap (zone affichée), Open Food Facts (mots cherchés), jsDelivr et cdnjs. Dessous : ce que reçoit l'IA, en liste (profil sportif et données de santé utiles, séances et retours, questions sur leur analyse, Strava compris, courses, leurs ravitaillements et leur météo, texte collé ; jamais nom, prénom ni e-mail) ; les services appelés par le navigateur reçoivent aussi l'adresse IP ; un lien vers un autre site ne transmet rien avant d'être touché. Tout service appelé par le code y figure (contrôle « outilsServices ») |
| P8 | Durée | Tant que le compte existe ; à sa suppression, tout est effacé aussitôt, fichiers compris, et l'accès à Strava retiré |
| P9 | Droits | Consulter, corriger, exporter (« Mes données »), supprimer son compte (Réglages, Compte) : depuis le site ; retirer l'accord santé en gardant son compte, ou toute question : par e-mail au contact (réponse sous un mois) ; réclamation à la CNIL |
| P10 | Sur l'appareil | Ni cookie publicitaire ni mesure d'audience ; session, réglages d'affichage et, le temps de l'onglet, une copie des données déjà vues (§ 5 bis) |
| P11 | Mise à jour | Date de la dernière modification |
| P12 | Retour | Vers En un coup d'œil si connecté, sinon vers la connexion |

Tout changement de prestataire ou de donnée recueillie met la page à jour (P7, P4, P11).

## 11 quater. Version bêta

Le site se dit en version bêta, sans bandeau ni fenêtre à fermer :

- **Connexion** et **Créer un compte** : « Version bêta » dans le pied de page seulement, vers la rubrique M13.
- **Pied de page** (M12) : « Version bêta » mène à M13 ; « Donner mon avis » ouvre un e-mail à l'adresse de contact, objet « Mon avis sur MyRunTools », avec la page (sans ses paramètres) et la version du site déjà notées. L'adresse n'est assemblée qu'au toucher.
- **Languette BÊTA** : au bord droit de l'écran, à mi-hauteur, sur toutes les pages, toujours visible au défilement. Un toucher ouvre un menu : « Donner mon avis » (l'e-mail du pied de page) ; « Signaler un bug » (objet « Bug sur MyRunTools », trois questions : ce que je faisais, ce qui s'est passé, ce que j'attendais ; page, version, taille de l'écran et navigateur déjà notés, lisibles avant l'envoi) ; « En savoir plus › » (M13). Il se ferme au choix, en touchant ailleurs ou par Échap. Elle apparaît en fondu une seule fois par visite (jamais si l'appareil demande moins d'animations). Absente quand une fenêtre ou une fiche est ouverte, en mode course et à l'impression.
- **Rien** dans l'en-tête. Quand la bêta prend fin : retirer la languette, la ligne de connexion, le lien du pied de page et la rubrique.

```
│  carte                  ┌┤      │   ┌──────────────────┐ ┌┤
│                         │B│      │   │ Version bêta     │ │B│
│                         │Ê│  →   │   │ Donner mon avis  │ │Ê│
│                         │T│      │   │ Signaler un bug  │ │T│
│                         │A│      │   │ En savoir plus › │ │A│
│  carte                  └┤      │   └──────────────────┘ └┤
```

## 11 quinquies. Sondage : un nouveau nom

Page publique `sondage-nom.html`, le temps de choisir : visible sans compte, non indexée, **aucune page du site n'y mène**, on partage son adresse. Au gabarit des mentions légales, dans les bleus de la présentation du projet, les mêmes pour tous : le thème retenu sur l'appareil ne s'y applique pas. À retirer, table comprise, une fois le nom choisi.

```
Quel nouveau nom pour MyRunTools ?          (1)
Ce qu'est le site, quoi faire, anonyme      (2)
▁▂▁▃▅⚑▃▁▂▁▃▁▂▁  un relief, un drapeau        (12)
┌─────────────────────────────────────────┐
│ 🏃 Nom (3)                              │  × 12, dans un ordre
│ L'image, en une phrase (4)              │  au hasard
│ Les plus (5)        Les moins (6)       │
│ ─────────────────────────────────────── │
│ (1)(2)(3)(4)(5) (7)     ♡ Coup de cœur (8)
│ Un commentaire, une variante ? (9)      │
└─────────────────────────────────────────┘
┌ Une autre idée ? (10) ──────────────────┐
└─────────────────────────────────────────┘
[ Envoyer ] (11)
```

| Règle | En pratique |
| --- | --- |
| Les noms | WEPLANYOURUN, WEPLYORUN, WETHINKYOURUN, WETHYORUN, WEGOTITRUN, GOTURUN, GOTCHURUN, ONITRUN, TYBOARD, TOBORUN, OFFNRUN, NOFUSSRUN : en anglais, sur l'idée « on s'occupe du reste, toi, cours ». La liste ne vit que dans la page ; la base accepte tout nom de 1 à 40 caractères |
| Rien n'est obligatoire | Une note, un coup de cœur ou un commentaire suffit pour envoyer. Un seul coup de cœur ; retoucher une note ou le coup de cœur l'enlève. 500 caractères par commentaire ; son champ fait une ligne et grandit avec le texte |
| Anonyme | La base reçoit une ligne par nom rempli : nom, note, coup de cœur, commentaire. Ni compte, ni adresse, ni date, ni lien entre les lignes. L'envoi porte la clé publique seulement, même si un compte est connecté sur l'appareil. Le pied n'a ni « Donner mon avis » ni languette BÊTA, qui ouvrent un e-mail |
| Personne ne sait que d'autres ont répondu | La page n'affiche ni résultat, ni nombre, ni « déjà répondu » ; rien n'est retenu sur l'appareil. La table `avis_noms` accepte un dépôt et refuse toute lecture, à tous. Contrepartie : rien n'empêche de répondre deux fois |
| Résultats | Pour l'administrateur seul : `supabase/resultats-sondage-nom.sql`, dans l'éditeur SQL de Supabase. Moyenne sur 5, part des coups de cœur et commentaires mélangés, sans le nombre de réponses |

## 12. Technique

| Sujet | Choix |
| --- | --- |
| Code | HTML, CSS et JavaScript natifs, sans framework ni étape de compilation |
| Pages | Une page HTML par module ; en-tête et menu fournis par un composant partagé |
| Hébergement | GitHub Pages, publication automatique à chaque mise à jour de `main` |
| Base de données | Supabase (PostgreSQL), offre gratuite |
| Outils et services | Liste complète, avec adresses et rôles : [Outils et services](outils-et-services.md) |
| Météo | Open-Meteo : gratuit, sans clé, modèle européen ECMWF inclus |
| Bilan hebdomadaire | Routine Claude |
| Cache navigateur | Numéro de version posé automatiquement dans les liens CSS et JS à chaque publication |

## 12 bis. Mesures communes

Mesures normées, les mêmes partout dans l'application (graphique de difficulté d'Objectif, progression du Palmarès, et plus tard Mes outils). On s'en tient à la norme publiée, sans correction maison.

| Mesure | Définition | Unité, affichage | Sert à |
| --- | --- | --- | --- |
| km-effort | Distance (km) + D+ (m) ÷ 100 : 100 m de montée comptent comme 1 km à plat. C'est la règle de l'ITRA (association internationale du trail), reprise par l'UTMB ; la descente n'y entre pas. | km-effort, une décimale (66,0 ; 30,5) ; arrondi à l'unité dans une étiquette | Comparer la difficulté de deux courses |
| Allure-effort | Temps ÷ km-effort : le temps mis pour un km-effort. Sur une course plate, elle est égale à l'allure moyenne. | min:s par km-effort (5:24 /km-effort), à la seconde | Comparer des performances d'une course à l'autre, route et trail sur une même échelle |

- **D+ non renseigné** : compté 0 (course sur route le plus souvent), et signalé dans le détail (« D+ non renseigné »).
- **Distance non renseignée** : pas de km-effort, donc pas de point sur un graphique.
- **Limites, à connaître** : ni le terrain (sable, technique), ni l'altitude, ni la chaleur ne sont comptés ; l'allure-effort ralentit naturellement avec la distance : pour suivre une vraie progression, comparer des courses de même format.

## 13. Contrôles

Jeu d'essai : un objectif de trail, « Trail des Crêtes », 60 km, 3 500 m D+, en août 2029, jour inconnu ; 12 courses avant lui ; objectif « Finisher » ; prochaine course « Trail du Lac » le 15 novembre 2026 ; date du jour : 20 octobre 2026.

Résultats attendus :

- Titre : « Cap sur » puis « Trail des Crêtes » en couleur d'accent.
- Indicateurs, dans l'ordre : « 60 km / 3 500 m D+ » Distance, « août 2029 » Date, « Finisher » Objectif ; plus de D'ici là. Téléphone, sur une rangée : « 60 km » Distance, « 3 500 m » D+, « août 2029 » Date, « Finisher » Objectif.
- Profil de la saison : bord gauche au 20 sept. 2026, l'avatar au 20 oct. ; « 25 j » au-dessus du sommet du Trail du Lac (heure inconnue : jusqu'à minuit le 15 nov.) ; près du drapeau, « 1 015 j » (jusqu'au 1er août 2029, minuit), le sommet du cap à 93 % de la largeur ; aucun compte à rebours en heures, minutes et secondes dans l'en-tête. Ordinateur : « Trail du Lac · 15 nov. » sous « 25 j », « Trail des Crêtes · août 2029 » près du drapeau ; téléphone : les jours seuls. Toucher le profil : Ma saison. Lecteur d'écran : « Ma saison : Trail du Lac dans 25 jours, … Trail des Crêtes dans 1 015 jours. » Le 15 nov. : « Aujourd'hui » au-dessus du sommet du Trail du Lac. Départ du Trail du Lac fixé à 9 h : « Demain » le 14 nov. à 20 h, « Aujourd'hui » le 15 à 8 h et encore à 9 h 30. Jeu de Ma saison (Trail du Lac à 9 h, 26 jours pile après le 20 oct. à 10 h) : « 26 j » à 9 h 59, « 25 j » une seconde après 10 h, comme la carte ; « 311 j » près du drapeau (Trail des Crêtes, 28 août 2027 à 5 h).
- Courses en Option (Trail des Cimes, Ultra du Plateau, Trail de la Forêt) : jamais de sommet ; une course Objectif avant le cap : anneau en Accent ; une course Plaisir (Corrida de Noël) : anneau discret.
- Compte neuf (prénom « Essai », aucune course, profil vide), Premiers pas finis : en-tête « Bienvenue, Essai » et « Ajoute une course pour fixer ton cap. », sans indicateurs ni profil (le filet ferme l'en-tête) ; Aujourd'hui, puis Prochaine course avec « Ajoute ta prochaine course : son compte à rebours s'affichera ici. » et « + Course » en secondaire (il ouvre la fiche d'ajout) ; « + Séance » seul bouton principal ; barre fine du Palmarès : « Bienvenue, Essai ».
- Premiers pas, parcours complet (390 px, 20 oct. 2026) : Bienvenue, Ma saison, Le jour J, puis « Ajouter » Mes stats, Mon plan, Ma nutrition : trois sommets sur le relief, trois onglets de plus à leur place. « + Course », Trail des Crêtes, 21 févr. 2027 : « Trail des Crêtes est dans ta saison », « Plus que 123 jours », 123 j sur la carte et au drapeau, la page de la course ne s'ouvre pas. Toi : Strava (« Pas maintenant »), sept questions de Mon plan (« Ton but » : « Pour Trail des Crêtes, le 21 févr. 2027. »), cinq de Ma nutrition ; volume : « Continuer » grisé jusqu'aux trois réponses ; Entrée vaut « Continuer ». C'est prêt : « Ouvrir Mon plan » mène au récapitulatif rempli, « Construire mon plan avec l'IA » ; aucun appel à l'IA ; chaque réponse à sa place dans `profils` et `profil_entrainement`.
- Premiers pas, écrans figés (Mes stats, Mon plan) : le texte entier, les 20 semaines et les 44 briques du graphique, tels quels.
- Premiers pas, chemins courts : « Passer » puis « Plus tard » : la fin, sans question, menu de base ; « Ouvrir MyRunTools » : la page, et la visite ne revient pas. Sexe et naissance connus, Ma nutrition choisie : « Poids · 1 sur 3 » d'abord ; page rouverte : la même question ; répondue : « Taille · 1 sur 2 ». Taille 900 : un message, la question reste ; base qui refuse : « Enregistrement impossible pour l'instant. », la réponse ou la page n'est pas prise. Retour du téléphone : l'écran précédent.
- Premiers pas, Strava : le bouton mène à Strava, le retour (`index.html`) rouvre la question : « Strava est connecté. », « Continuer » ; annulé : « Connexion à Strava annulée. », le bouton et « Pas maintenant ».
- Des courses, visite pas finie : elle s'ouvre, « Ta prochaine course » ; passée, ni le menu ni les courses ne changent. Finie : « Cap sur », la carte de la prochaine, même profil incomplet (chaque page demande ce qui lui manque). « Refaire les Premiers pas » (Mon profil) : la visite, « Garder » ou « Retirer » pour une page déjà au menu, « Ta prochaine course », Trail du Lac.
- Premiers pas, tailles (360 × 640, 375 × 667, 430 × 932, 1280 × 720) : rien ne déborde, boutons à l'écran, 44 px à toucher.
- Plus de ligne « prochaine course » dans l'en-tête, avec ou sans le bloc Prochaine course : ses jours sont sur le profil.
- Disposition, ordinateur : « MyRunTools » et la pastille en haut à droite, à la hauteur de « Cap sur » ; aucune barre d'ajout dans l'en-tête (elle est en tête du contenu, avant Aujourd'hui, alignée à droite) ; le profil d'un bord à l'autre de l'écran, il touche les onglets. Téléphone : ni nom de l'application ni engrenage dans l'en-tête ; sous le profil, la barre « Menu ▾ » et la pastille ; aucune rangée d'onglets.
- Même objectif sans D+ (42,195 km) : Distance affiche « 42,195 km » seul ; ordinateur : 3 indicateurs ; téléphone : pas d'indicateur D+.
- Date connue au jour près (30 août 2029) : Date affiche « 30 août 2029 », « 1 045 j » près du drapeau ; départ connu à 5 h : toujours « 1 045 j » (l'heure ne compte que sur la page de la course).
- Aucune course avant l'objectif : le profil n'a que le sommet du cap.
- Sans objectif renseigné : l'indicateur Objectif affiche « — ».
- Thème changé : seules les couleurs changent, les positions et tailles restent identiques.
- Blanc et orange : fond blanc, cadres `#f3f5f8`, contrôles du navigateur en clair ; le nom d'une course pleine en Encre ; Développement en `#946200`. Noir et orange : fond noir, cadres `#121212`.
- Automatique : appareil en mode sombre, Noir et orange ; passé en mode clair, Blanc et orange, sans recharger ; la page suivante s'affiche d'emblée dans le bon thème.
- La pastille (en-tête, ou barre fine) ouvre Mon profil sur ses Réglages ; le menu ne montre que les modules choisis, dans l'ordre choisi. Mon plan ouvert sans être au menu : un onglet « Mon plan », actif, au bout de la barre ; sur téléphone, « Mon plan » au bout de la liste du menu, en Accent.
- Par défaut, l'en-tête figure sur En un coup d'œil seulement ; Ma saison, Mon palmarès, les Préférences et la page d'une course ont la barre fine « Cap sur Trail des Crêtes » et la pastille ; sur téléphone, sur la même ligne que le bouton du menu.
- Téléphone : « Cap sur Trail des Crêtes » sur une ligne, les quatre indicateurs sur une rangée, le profil, puis la barre du menu ; « ☰ En un coup d'œil » ouvre la liste (En un coup d'œil en Accent), un toucher à côté la ferme ; dernière ligne « Ajouter des modules » quand Mon plan ou Ma nutrition manquent au menu : elle ouvre la section Menu des Préférences.
- Sans connexion, ouvrir En un coup d'œil, le Palmarès ou les Préférences renvoie vers la page de connexion, sans afficher leur contenu.
- Page de connexion : ni en-tête ni menu ; adresse, mot de passe, œil, « Mot de passe oublié ? ».
- Bon mot de passe : connecté, direction En un coup d'œil. Mauvais mot de passe ou adresse inconnue : le même message « Adresse ou mot de passe incorrect. ».
- « Mot de passe oublié ? » : même réponse pour une adresse connue et pour une inconnue ; champ vide : « Saisis ton adresse e-mail ».
- Nouveau mot de passe : 13 caractères refusés, deux saisies différentes refusées, 14 caractères identiques acceptés ; enregistré, connecté sur En un coup d'œil ; lien périmé : « Lien expiré : demande-en un nouveau. ».
- L'œil affiche puis masque le mot de passe.
- Inscription fermée : pas de « Créer un compte » sur la connexion ; la page « Créer un compte » dit « Les inscriptions ne sont pas encore ouvertes. », sans formulaire.
- Inscription ouverte : le lien mène à la page ; cinq champs obligatoires, prénom et nom côte à côte à 390 px, deux yeux, pas de case de confidentialité sans politique.
- Créer un compte : un champ vide, 13 caractères, deux saisies différentes, un mot de passe égal à l'adresse sont refusés, sans rien envoyer ; accepté, le prénom et le nom partent avec la demande, le lien de retour mène à la connexion, le message est neutre et le formulaire disparaît.
- Politique renseignée : deux cases de 16 px, sans rétrécir à côté du texte long (Safari) ; celle de la santé dit l'enregistrement et l'envoi à l'IA ; politique non cochée : « Accepte la politique de confidentialité. » ; santé non cochée : « Accepte l'enregistrement de tes données de santé… » ; les deux cochées : envoyé, avec la date des deux accords.
- Confidentialité : page publique, rubriques P2 à P10, contact assemblé par le script (jamais en clair), douze prestataires, retour vers la connexion sans session ; pied « Version bêta · Donner mon avis · Mentions légales · Confidentialité » sur chaque page ; M9 mène à la politique.
- Création de comptes désactivée dans Supabase : « Les inscriptions ne sont pas encore ouvertes. ».
- Lien de confirmation : la session ouverte est refermée, l'adresse préremplie, « Adresse confirmée, tu peux te connecter. » ; lien périmé : « Lien expiré : crée de nouveau ton compte… ».
- A partage son site avec B : B voit A dans « Espaces partagés avec moi » ; « Voir son espace » affiche l'en-tête, le menu, le thème et le Palmarès de A, avec le bandeau « Lecture seule · espace de A ».
- Dans ce mode, B ne peut rien ajouter, modifier ni supprimer, même en interrogeant directement la base ; il ne lit ni le poids ni la VMA de A.
- A retire le partage : à sa visite suivante, B revient sur son propre site et A disparaît de sa liste.
- Partager avec une adresse sans compte : « Aucun compte avec cette adresse ».
- Chargement d'une page (En un coup d'œil, Mon palmarès, Préférences, Ma saison, page d'une course ; ordinateur, tablette, téléphone) : à l'instant où elle devient visible, le menu (et l'en-tête) est en place et le contenu n'a plus à bouger.
- En un coup d'œil par défaut : grand en-tête avec le profil, son onglet en premier, « œil » en picto ; Aujourd'hui, Prochaine course (Trail du Lac) ; pas de bloc « Pour aller plus loin » : sur ordinateur, le lien « Ajouter des modules › », seul en bas de page, ouvre la section Menu des Préférences ; aucun bloc « bientôt ».
- En un coup d'œil, ordre proposé (12 déc. 2026), téléphone 375 px, le 20 oct. 2026 : Aujourd'hui (« Rien de prévu aujourd'hui ni demain », puis « À régler » ; ni compteur ni « 7 jours » ; avec une séance le 20 et une le 21 : la séance à cocher, « Demain · Footing 45 min », puis « À régler »), Prochaine course ; plus de bloc Demain ni de D'ici là ; carte « Prochaine course » avec un chevron, « Trail du Lac », « dim. 15 nov. · 9 h · Mont-Clair », « 24 km · 650 m D+ · 02:45:00 » ; ni chrono, ni « Puis », ni « Le Tour du Lac · Trail court » ; pas d'inscription (inscrit) ; pas de tuile météo (26 j : avant J-15) ; « Mon calendrier › » dans le titre d'Aujourd'hui, seul lien vers le calendrier ; barre d'ajout collée en bas, « Ajouter une séance » seul en principal (Nutrition absent du menu) ; Nutrition au menu : bloc Nutrition après Prochaine course, « Ajouter un repas » principal et « Ajouter une séance » secondaire ; jamais deux principaux ; la barre ne masque pas la dernière ligne de la page.
- Météo dans la carte Prochaine course : le 30 oct. (16 j), pas de tuile ; le 31 oct. (15 j), la tuile sous les chiffres, libellés en colonne, toute la tuile ouvre meteoblue.
- Utilisation de l'IA (52) : « 42 % › », barre à 42 %, vers `profil.html#bloc-ia` ; pilote : « 187 % », barre pleine ; épuisée : la phrase dessous ; sans budget réglé ou sur l'espace d'un autre : rien (contrôle « utilisationIA »).
- À régler, inscriptions : le 20 oct., « S'inscrire ↗ », « Ultra du Plateau · Le 55 » dessous (Option, ouverte le 1er sept.) ; le 31 oct., « S'inscrire », « Corrida de Noël · ouvre demain » ; le 1er nov., « S'inscrire », « Corrida de Noël » ; Trail des Cimes absent avant le 9 janv. 2027 ; Trail de la Forêt (ouverture inconnue) jamais. Cocher la Corrida : `inscrit` vrai, la ligne passe en faite, aucune fiche ; cocher l'Ultra du Plateau : `inscrit` vrai et la course passe en Confirmée.
- À régler, licence ou PPS, le 20 oct. 2026 : fin le 20 nov. (31 j) : rien ; le 19 nov. (30 j) : « Renouveler ton PPS ↗ », « expire le 19 nov. 2026 · avant Corrida de Noël » ; le 30 oct. : « avant Trail du Lac » ; le 20 oct. : encore « expire » ; le 30 sept. : « expiré depuis le 30 sept. 2026 · à refaire avant Trail du Lac » ; licence au 31 août : « Renouveler ta licence », « expirée depuis le 31 août 2026 ». Cocher ouvre la saisie, case vide ; 19 oct. 2027 enregistré : la ligne disparaît. Carte Mon PPS : fin le 30 sept. 2027, « 11 mois », anneau presque plein ; 10 janv. 2028 : « 14 mois », plein ; 20 nov. 2026 : « 1 mois » ; 30 oct. 2026 : « 10 jours », en Alerte ; 30 sept. 2026 : « 0 jour », anneau vide ; sans date : « — » ; dernière carte de la rangée, en ligne sur téléphone, en colonne à 1 200 px ; QR code seulement avec une image, il l'ouvre en plein écran sans la fenêtre ; carte absente sans licence, avec « Aucun » et sur un espace partagé.
- Séance du jour cochée : la feuille « Effort et sensations » s'ouvre ; fermée sans effort, la case se décoche. « + Séance » : formulaire du Calendrier, bascule sur Faite.
- Jour J (Trail du Lac, 15 nov. 9 h) : le 14 nov. à 11 h 59, « Demain · Trail du Lac › » seulement ; à 12 h, la page de la course s'ouvre d'office sur En un coup d'œil, onglet Course : compte à rebours, Objectif, Météo visibles ; la croix ramène à la page, la ligne « Demain » la rouvre ; toujours pas de ligne « Jour J » ; un second passage le même jour ne la rouvre pas d'office ; le 15 nov. au premier passage, de nouveau ; la course une seule fois dans Aujourd'hui (« Jour J · Trail du Lac › », libellé sur une ligne même avec un nom long à 360 px), carte « C'est aujourd'hui » même sans stratégie ; le 16, plus de ligne Jour J. Site partagé : jamais.
- Nom de la page, téléphone (390 et 360 px), avec un cap au nom long : le bouton du menu dit « En un coup d'œil », « Ma saison » (page d'une course comprise), « Mon calendrier », « Mon plan », « Ma nutrition », « Mon palmarès », « Mes stats », « Mes outils », « Mon profil », « Guide », en entier, sur une ligne ; « Cap sur … » coupé, jamais sous le bouton ni sous la pastille. Compte neuf, Ma saison : « Ma saison », puis « Bienvenue ».
- Menu, dans l'ordre du parcours (audit, lot 5a) : le socle, En un coup d'œil, Ma saison (clé « Objectif » ; Les courses y est fondue, audit, lot 4b), Mon calendrier (clé « Calendrier ») ; puis les options, Mon plan (« Préparation »), Ma nutrition ; puis le regard en arrière, Mon palmarès, Mes stats (facultatif) ; puis Mes outils (facultatif) ; Mon profil et le Guide sans onglet (lot 4c) ; par défaut : En un coup d'œil, Ma saison, Mon calendrier, Mon palmarès ; les questions du profil se posent là où elles servent (inscription, Premiers pas, Ma nutrition, Mon plan), jamais d'un coup. Sur téléphone (375 et 390 px), « Menu ▾ » à la place des onglets, sur toutes les pages (12 déc. 2026).
- La pastille porte les initiales du coureur ; sa bordure est en Accent sur Mon profil, discrète ailleurs.
- Retour du navigateur sur une fiche ouverte seule (« Ajouter une course ») : la fiche se ferme, la page reste ; après une saisie, « Tes modifications ne sont pas enregistrées. » d'abord ; même chose pour la fenêtre d'une séance (Calendrier, Mon plan, Ma nutrition), « Régler les phases », Ma semaine et la petite feuille d'un article.
- Objectif en tête du menu : ouvrir le site mène à Ma saison, avec le grand en-tête ; toucher Palmarès : barre fine, l'en-tête se réduit ; toucher En un coup d'œil : cette page, en barre fine ; revenir à Objectif : l'en-tête se déplie.
- En un coup d'œil masqué dans le menu : ouvrir le site mène au premier module du menu (ici Ma saison), avec le grand en-tête ; le nom de l'application y mène aussi.
- D'une page à l'autre, base lente (390 et 1200 px) : une page déjà lue s'affiche avant la réponse de la base, sans « Chargement… » ; une page jamais ouverte montre l'en-tête et le menu seuls. Course renommée sur un autre appareil : la page se recharge une fois, avec le nouveau nom ; clavier touché entre-temps : pas de rechargement, le nom à la page suivante. Séance ajoutée : la copie des séances est effacée ; déconnexion : toutes. Deuxième ouverture de Mon profil : toutes ses lectures partent ensemble.
- Clavier du téléphone (téléphone, page Ma nutrition en haut puis défilée de 90 px) : « Enregistrer » touché depuis un champ, la page décalée comme le fait Safari ; elle revient à 0, puis à 90 px ; rien n'a bougé : la page n'est pas touchée (contrôle « clavierFenetres »).
- Polices (390 px) : aucune page ni feuille de style ne cite un serveur de polices ; à l'ouverture, chacun des trois fichiers courants est demandé une seule fois, au site ; un nom en « Łódź » fait lire les fichiers étendus.
- Passage de l'en-tête (390 et 1200 px) : la barre, le menu et le contenu partent de la place du menu de la page quittée et se posent en 0,4 s ; au retour, l'inverse ; rien ne glisse entre deux pages à barre fine, ni si la page est quittée plus bas, ni avec « moins d'animations ».
- Mentions légales : la page s'ouvre sans être connecté ; aucun nom de personne ; contact, hébergeurs, crédits ; « Retour » mène à la connexion sans session, à l'accueil avec.
- Sondage (320, 390 et 1200 px) : douze noms dans un ordre qui change ; un commentaire long agrandit son champ ; rien de rempli, aucun envoi ; un seul coup de cœur ; base en panne, les réponses restent ; l'envoi ne porte ni session ni page d'origine, rien n'est relu ni retenu sur l'appareil ; la table refuse la lecture ; aucune page n'y mène ; toujours en bleu, même avec le thème blanc retenu sur l'appareil.
- Languette BÊTA (390 et 1200 px) : collée au bord droit, sans défilement en largeur ; menu de trois lignes, fermé par Échap ou un toucher ailleurs ; e-mail de bug avec la page, la version, l'écran et le navigateur ; cachée sous une fiche ; un seul fondu par visite.
- Logo : présent, centré, sans déborder, sur les trois pages publiques (320, 390 et 1200 px) ; « Se connecter » visible sans défiler sur un téléphone de 390 × 664 px, anti-robot compris ; icône du site et aperçu d'un lien déclarés sur chaque page.
- Coureur du logo, ordinateur : devant « MyRunTools » dans le grand en-tête, devant « Cap sur » dans la barre fine, qui garde sa hauteur ; lisible sur le thème blanc ; absent sur téléphone.
- E-mails : le coureur et le nom en tête ; images bloquées, le nom reste écrit.
- Connexion et « Créer un compte » : l'accroche, « Créer un compte » en bouton secondaire sur la connexion.
- Version bêta : une seule mention sur ces deux pages, dans le pied, qui mène à la rubrique ; « Donner mon avis » prépare un e-mail avec la page et la version ; pied sur deux lignes sur téléphone.
- Pied de page « Mentions légales » en bas de chaque page, connexion comprise ; il ouvre la page des mentions.
- Mentions légales : l'adresse de contact n'apparaît pas en clair dans le code de la page ; pas de défilement en largeur sur téléphone ; chaque page porte `noindex`.
