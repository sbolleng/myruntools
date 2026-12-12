# Spécification générale

Version 0.50 · 29 novembre 2026 · [Retour au sommaire](README.md) · Carte Prochaine course en affiche : nom en grand, chrono qui défile en cases, trois chiffres, tuile météo cliquable ; inscription seulement s'il reste à faire.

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

L'en-tête et le menu forment un bloc commun, écrit une seule fois et repris par chaque page. Chaque module a sa propre page : changer d'onglet, c'est ouvrir la page du module. Ailleurs que sur la page de démarrage (Palmarès, Préférences, page d'une course…), une barre fine remplace l'en-tête : « Cap sur » et le nom du cap (vers En un coup d'œil), et l'engrenage ; l'en-tête complet n'y ferait que repousser le contenu, ou concurrencer le titre de la page.

**Exception : la page de connexion.** Seule page visible sans être connecté, elle n'a ni en-tête ni menu. Connexion par **adresse e-mail et mot de passe** (décidé le 30 oct. 2026 ; plus de lien magique, pas de second facteur). Lien « Créer un compte » (L7) sous le message, une fois l'inscription ouverte.

```
┌────────────────────────────┐
│ MyRunTools                 │
│ La boîte à outils du coureur│
│ (L1) Adresse e-mail        │
│ (L2) Mot de passe     (L3) 👁│
│ (L4) Mot de passe oublié ? │
│ (L5) [Se connecter]        │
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
| L7 | « Créer un compte » | Lien vers la page de création d'un compte ; absent tant que l'inscription n'est pas ouverte |

**Règles du mot de passe** : 14 caractères au moins, aucune règle de composition (une phrase de passe longue protège mieux) ; refusé s'il est identique à l'adresse e-mail. Il est haché par Supabase ; il ne figure jamais dans le dépôt et n'est jamais affiché en dehors de l'œil (L3).

**Nouveau mot de passe** : le lien reçu par e-mail ouvre une page du même gabarit que la connexion, avec « Nouveau mot de passe » (L10), « Confirmation » (L11) et « Enregistrer » (L12) ; les deux saisies doivent être identiques. Enregistré, l'utilisateur est connecté et arrive sur En un coup d'œil. Le lien ne sert qu'une fois et expire au bout d'une heure ; périmé ou déjà utilisé : « Lien expiré : demande-en un nouveau. » avec retour à la page de connexion.

**Premier accès** : les comptes existants n'ont pas encore de mot de passe ; on le choisit par « Mot de passe oublié ? ».

**Créer un compte** (décidé le 30 oct. 2026, page construite le 12 nov. 2026) : une page à part, du même gabarit que la connexion, sans en-tête ni menu. Elle s'ouvre par le lien L7, ou directement à son adresse.

```
┌──────────────────────────────────────┐
│            MyRunTools (C1)           │
│     La boîte à outils du coureur (C2)│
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
| C10 | Accords | Deux cases, obligatoires : « J'accepte la politique de confidentialité » (lien vers la page, § 11 ter) et « J'accepte que mes données de santé (poids, fréquences cardiaques, blessures, effort, repas) soient enregistrées pour calculer mon plan et ma nutrition » ; non cochées : « Accepte la politique de confidentialité. » ou « Accepte l'enregistrement de tes données de santé : le plan et la nutrition en dépendent. » ; la date des deux accords est gardée avec le compte |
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
- **Règles de style communes** : une seule apparence pour tout le site (couleurs, capitales, cadres, boutons, titres repliables), décrite dans le [document de design](design.md), § 1.
- **Rechargement automatique** : quand une nouvelle version du site est en ligne, la page se recharge d'elle-même, une seule fois par version (utile sur iPhone, qui garde les pages en cache).
- **Affichage automatique** : un bloc qui dépend de données (météo, suivi en course, graphique) apparaît de lui-même dès que ces données existent ; l'utilisateur n'a rien à activer. Chaque bloc est décrit dans la spécification de son module.
- **Aucune donnée inventée** : un champ sans valeur n'est pas affiché, ou affiche « — ».
- **Retour du navigateur ou du téléphone** : il ferme ce qui est ouvert par-dessus la page (page d'une course, fiche de saisie), comme la croix ou « Annuler » ; il ne quitte jamais la page en abandonnant une saisie sans le demander (« Abandonner les modifications ? »).

## 4. En-tête

L'en-tête présente le **cap** de l'utilisateur : une course choisie dans les Préférences ou depuis la page Objectif, par défaut la dernière de la page Objectif (la plus lointaine à venir) ; ses chiffres clés et le temps qui reste. Si cette course est courue ou abandonnée, l'en-tête revient au cap par défaut.

### Contenu

| Élément | Règle |
| --- | --- |
| Titre | « Cap sur » sur une ligne, puis le nom officiel de la course objectif, en couleur d'accent, sur la ligne suivante |
| Indicateurs | Une valeur, avec son libellé dessous. Dans l'ordre : Distance, Date, Objectif, D'ici là |
| Compte à rebours | Nombre de jours en grand, « jours » dessous, puis heures, minutes et secondes ; mis à jour chaque seconde. Sur ordinateur, en bas à droite de l'en-tête, son bas au niveau du bas des indicateurs ; sur téléphone, sur une ligne, juste sous le nom de la course, à gauche |
| Prochaine course | « prochaine course · nom de la course · J-n », sous le compte à rebours ; sur téléphone, à part, sous les indicateurs et un filet. Le nom est celui de la course, pas de son parcours (« L'Hivernale des Templiers », pas « Le Rock'Angel ») |
| Nom de l'application | « MyRunTools », en petites capitales, en haut à droite, à la hauteur du titre |
| Engrenage | Dessiné en trait fin, à droite du nom de l'application ; ouvre les Préférences (§ 8) ; en Accent sur la page des Préférences, comme l'onglet de la page ouverte |
| Filet | Barre fine aux couleurs du thème, sous l'en-tête |

**Barre fine**, sur les pages sans en-tête : « Cap sur » et le nom du cap à gauche, discrets, qui mènent à la page de démarrage ; l'engrenage à droite.

### Indicateurs

| Libellé | Valeur | Source |
| --- | --- | --- |
| Distance | Distance officielle de la course objectif, suivie de son dénivelé positif quand il est connu (« 60 km / 3 500 m D+ ») ; sinon la distance seule | Course objectif |
| Date | Date de la course objectif | Course objectif |
| Objectif | Temps visé ou intention (« Finisher », « Moins de 4 h »…) | Champ « objectif » de la course de l'en-tête, saisi sur la page Objectif |
| D'ici là | Nombre de courses prévues avant l'objectif | Calculé : nombre de blocs de course de la page Objectif |

### Formats

- **Distance** : kilomètres, virgule décimale, espace avant l'unité, autant de décimales que la distance officielle (« 60 km », « 42,195 km »). Dénivelé, s'il est connu : « / », puis les mètres avec une espace pour les milliers, puis « D+ » (« 60 km / 3 500 m D+ »).
- **Compte à rebours** : les jours en grand, puis « 18 h 59 min 58 s » (les unités des cartes).
- **Prochaine course** : absente quand la page de démarrage la montre déjà (En un coup d'œil avec son bloc Prochaine course, saison) : un seul compte à rebours pour une même course.
- **Date** : jour, mois en toutes lettres, année (« 30 août 2029 »). Date approximative (seul le mois est connu) : mois et année seulement (« août 2029 »).
- **D'ici là** : nombre suivi de « course » ou « courses » (« 1 course », « 12 courses »).
- **J-n** : nombre de jours calendaires jusqu'à la prochaine course.

### Règles

- **Compte à rebours** : jusqu'à l'heure de départ de la course objectif quand elle est connue (heure locale de la course, comme les comptes à rebours de la page Objectif) ; sinon jusqu'au jour de la course, à minuit. Si seul le mois est connu, jusqu'au premier jour du mois, à minuit.
- **Prochaine course** : la première course Confirmée à venir de la page Objectif, hors la course du cap. Une option non retenue ne compte pas.
- **En attendant les modules concernés** : course de l'en-tête, objectif et prochaine course sont écrits en dur dans la page de démonstration.

### Cas limites

- Aucune course à venir (compte neuf compris), sur son propre site : « Bienvenue, » et le prénom (en Accent ; « Bienvenue » seul sans prénom) à la place de « Cap sur », puis la phrase « Ajoute une course pour fixer ton cap. », sans indicateurs ni compte à rebours ; la barre fine dit « Bienvenue, prénom ». Site partagé : « Cap sur — », comme avant.
- Aucune course à venir : la ligne « prochaine course » est masquée.
- Aucune course avant l'objectif : D'ici là affiche « — ».
- Objectif passé : le compteur affiche « Course courue » jusqu'à la définition d'un nouvel objectif.
- Valeur absente (pas d'objectif renseigné, distance inconnue) : l'indicateur affiche « — ».

## 5. Menu

- **En un coup d'œil** (l'ancien « Accueil ») : un module comme les autres, le premier par défaut ; il se masque et se déplace. Son onglet s'écrit « En un coup d' » suivi d'un picto d'œil.

- Une barre d'onglets, sous l'en-tête quand il y en a un, sinon en haut de la page : un onglet par module choisi par l'utilisateur et déjà construit, dans l'ordre qu'il a choisi (§ 8). Un module « bientôt » n'a pas d'onglet : il reste dans les Préférences et entre dans le menu une fois construit. L'onglet de la page ouverte est mis en avant.
- **Page hors du menu** (Mon plan ou Nutrition non cochés, ouverts par un lien) : son onglet s'ajoute au bout de la barre, actif, le temps de la visite, pour qu'on sache toujours où l'on est (21 nov. 2026). Le Guide et les Préférences n'en ont pas (l'engrenage est actif sur les Préférences).
- Sur téléphone, la barre défile horizontalement ; l'onglet de la page ouverte y est ramené. Elle reste visible en haut de l'écran quand on fait défiler la page.

## 5 bis. En un coup d'œil et page de démarrage

- **Page de démarrage** : le premier module construit du menu, dans l'ordre choisi dans les Préférences ; rien d'autre à choisir. Par défaut En un coup d'œil. En arrivant sur le site (adresse tapée, nouvel onglet, retour du lien de connexion), on y arrive directement, avec le grand en-tête ; l'onglet En un coup d'œil, touché depuis le site, ouvre bien cette page.
- **Grand en-tête** sur la page de démarrage seulement ; partout ailleurs, la barre fine (« Cap sur … » et l'engrenage). La page d'une course a toujours la barre fine.
- **Passage** : en quittant la page de démarrage, le grand en-tête se réduit en barre fine (0,45 s) ; en y revenant, il se déplie. Rien au premier affichage, ni quand l'utilisateur a demandé à réduire les animations.
- **Aujourd'hui** : toujours affiché, en tête (décidé le 27 nov. 2026), même sans Nutrition au menu ; sur un site partagé en lecture seule, sans case ni saisie. Une seule liste à cocher, dans cet ordre : la ligne « Jour J » (§ 5 ter) ; les courses confirmées **passées sans résultat** (case vide, « Course », nom en lien, « en retard · date · saisis ton résultat » en Alerte, la plus ancienne en premier ; cocher ouvre la fiche « Marquer comme courue » ; la case reste vide, et la ligne affichée, tant que le résultat n'est pas enregistré) ; la course du jour ; les **inscriptions à faire** ; les séances du jour. Chaque ligne : la case, le nom sur une ligne (coupé au besoin), et dessous, en petit et en Texte discret, « type · état » (« Inscription · Inscription ouverte », « Course à pied · 50 min »). Titre : « Aujourd'hui · sam. 28 nov. », le compteur « fait/à faire » (« 0/3 ») juste après, et le lien « Calendrier › » (26) à droite. Une ligne faite descend en bas de la liste, estompée, barrée.
- **Inscriptions à faire** (28 nov. 2026) : une course à venir, pas inscrite (`inscrit` faux), **Option ou Confirmée** (une course Repérée reste en veille, dans Les courses), dont l'ouverture des inscriptions est connue au jour près. La ligne apparaît **la veille** de l'ouverture (« Inscription · Ultra Y · ouvre demain à 12 h ») ; le jour même avant l'heure : « ouvre aujourd'hui à 12 h » ; ouverte : « Inscription ouverte ↗ » (l'exception du design, lien vers le site d'inscription s'il est connu). Elle reste jusqu'à l'inscription ou la date de la course. **Cocher** suffit, sans fiche : `inscrit` devient vrai ; une course Option passe en Confirmée, comme « Retenir cette course » ([Objectif](module-objectif-specification.md), § 3.6 pour un groupe d'options).
- **Séance du jour** : cocher « faite » ouvre la feuille « Effort et sensations » ([Préparation](module-preparation-specification.md), § 5.5), comme partout.
- **Barre d'ajout** (28 nov. 2026) : collée en bas de l'écran sur téléphone, sous le pouce ; en haut de la page sur ordinateur. « Ajouter un repas » (principal) et « Ajouter une séance » (secondaire) ; sans Nutrition au menu, « Ajouter une séance » seul, en principal. La séance ouvre le formulaire d'ajout du Calendrier, bascule présélectionnée sur **Faite** (les séances à faire arrivent par la liste du jour) ; le repas ouvre la feuille d'ajout de Nutrition. Absente d'un site partagé et d'un compte sans course ; tant que les Premiers pas sont là, ses deux boutons passent en secondaire (le principal est celui des Premiers pas).
- **En un coup d'œil** : des blocs, deux colonnes sur ordinateur, une sur téléphone, choisis et rangés dans les Préférences. Sans aucune course (compte neuf), les Premiers pas et Découvrir MyRunTools sont seuls sur la page ; tous les autres blocs viennent avec la première course :

| Bloc | Contenu | Par défaut |
| --- | --- | --- |
| Demain et 7 jours | Une ligne « Demain · » et la première séance du lendemain (ou « rien de prévu »), puis le lien « 7 jours › », qui déplie la synthèse des sept prochains jours (ancien « Cette semaine ») | Affiché |
| Nutrition | Seulement quand le module Nutrition est au menu : calories (mangé / besoin) et leur jauge sur une ligne, puis protéines, glucides et lipides en petits anneaux, sur une ligne (27, [Nutrition](module-nutrition-specification.md), § 4.7) ; « Détail › » vers la page | Affiché |
| Prochaine course | Carte compacte de la prochaine course confirmée datée d'aujourd'hui ou plus tard (une course passée sans résultat attend dans Aujourd'hui), toute la carte ouvre la course (le nom est le lien) : nom, parcours et format, date · heure · lieu, chrono qui défile (jours, heures, minutes, secondes), distance, dénivelé et objectif en grand, tuile météo, puis l'inscription s'il reste à faire ; puis « Puis : » et la course confirmée suivante, en lien (28) ; **météo** ([Objectif](module-objectif-specification.md), § 5.4) ; logistique sur une ligne (logement, transport, matos x / n) ; de J-5 au jour de la course, « Ta course approche » ([Logistique](module-logistique-specification.md), § 3.3) | Affiché |
| Dernière course | Nom, date, temps (hh:mm:ss) et allure de la dernière course courue ; son nom ouvre son résultat ; lien vers le Palmarès. Non choisi : un lien « Dernière course › » en bas de page (son résultat) | Lien |
| Pense-bête | Notes perso · bientôt : jamais affiché avant d'être construit (les rappels d'inscription sont dans Aujourd'hui) | — |
| Premiers pas | Pour un compte neuf, en tête de page, sur toute la largeur, cadre en Accent. Deux étapes numérotées : « Mon profil » (« Compléter » : le profil express, [Mon profil](module-profil-specification.md), § 1) et « Ma première course » (« Ajouter » : la fiche d'ajout d'une course). Une étape faite est cochée ✓, « Fait », sans bouton ; le profil est fait quand le profil express est rempli, la course dès qu'il y a une course (à venir, repérée ou courue). Le bloc disparaît quand les deux étapes sont faites ; ni choisi ni rangé dans les Préférences ; absent d'un site partagé | Affiché tant qu'une étape manque |
| Découvrir MyRunTools | Pour un compte neuf, sous les Premiers pas, sur toute la largeur : chaque module dans l'ordre où il sert, son nom, une phrase et sa case « Au menu » (cochée : au menu ; la toucher ajoute le module à sa place du menu ou l'en retire, aussitôt). Courses (« Toutes les courses qui t'intéressent : repérées, en option, confirmées ou déjà courues. »), Saison (« Le chemin vers ta course principale, ton cap : les courses à venir, dans l'ordre. »), Mon profil (« Qui tu es, comment tu t'entraînes : il règle Mon plan et Nutrition. »), Mon plan (« Ta préparation en phases, et des séances proposées. »), Calendrier (« Tes séances et tes courses, jour par jour. ») ; puis, sous « Options », Palmarès (« Tes résultats et ta progression. ») et Nutrition (« Ton besoin du jour et ton journal des repas. »). « J'ai compris » le range pour de bon (retenu dans les préférences) ; « Revoir la découverte » (Préférences, En un coup d'œil) le ramène. Tant qu'il est là, il tient lieu de « Pour aller plus loin » ; absent d'un site partagé | Affiché pour un compte neuf, jusqu'à « J'ai compris » |
| Pour aller plus loin | Une ligne par module « à cocher » absent du menu (Préparation, Nutrition) : son nom, une phrase d'aide et le bouton « Ajouter au menu », qui l'ajoute à sa place du menu (liste enregistrée dans les Préférences) et redessine le menu ; la ligne disparaît, puis tout le bloc quand les deux sont au menu. Sur toute la largeur, toujours en dernier, ni choisi ni rangé dans les Préférences ; absent d'un site partagé | Affiché tant qu'un module manque |

**Ordre proposé** (28 nov. 2026) : Aujourd'hui, Demain et 7 jours, Nutrition, Prochaine course, puis le lien Dernière course. **D'ici là** est retiré (28 nov. 2026) : le nombre de courses jusqu'au cap est dans l'en-tête, la liste dans Ma saison, la suivante dans « Puis ». Les blocs restent à choisir et à ranger dans les Préférences ; « Revenir à l'ordre proposé » (lien) remet cet ordre.

**Plan de page, téléphone** (28 nov. 2026 ; numéros stables) :

```
┌──────────────────────────────────────────┐
│ (3) Aujourd'hui · (1) sam. 28 nov. (4) 1/4  (26) Calendrier › │
│ (20) Jour J · Trail du Lac ›             │  de la veille à 12 h au jour J
│ (5) ☐ Trail X                            │
│       Course · en retard · saisis ton résultat │
│ (6) ☐ Ultra Y · Le 55                    │
│       Inscription · ouvre demain à 12 h  │
│ (7) ☐ Endurance : footing facile 50 min  │
│       Course à pied · 50 min             │
│ (8) ☑ Renfo 20 min (estompé, barré)      │
├──────────────────────────────────────────┤
│ DEMAIN                       (10) 7 jours › │
│ (9) Fractionné 10×400 · 1 h              │
├──────────────────────────────────────────┤
│ (11) 1 450 / 2 300 kcal ▬▬▬░  Détail ›   │  Nutrition au menu seulement
│ (27) ◯ Protéines  ◯ Glucides  ◯ Lipides  │
├──────────────────────────────────────────┤
│ (13) Prochaine course    (31) Ma saison › │
│                                          │
│ (14) L'Hivernale des Templiers           │  1 rem, 600
│ (32) Le Rock'Angel · Trail découverte    │  Texte discret
│ (29) sam. 5 déc. · 15 h 45 · Roquefort   │  Texte discret
│ (34) [ 6 j ][ 03 h ][ 27 min ][ 13 s ]   │  chrono qui défile, cases en Accent
│ (35) 17,9 km    957 m      Sub 2h10      │  Space Mono, grand
│      DISTANCE   DÉNIVELÉ   OBJECTIF      │  libellés
│ (36) ┌ ☀ 10°  ressenti 8°  💧0 %  ≋2 km/h  ↗ ┐ │  tuile météo : lien meteoblue
│ (25)   Au sommet · (24) tendance (dans la tuile) │
│ (15) ● Inscription ouverte   (28) Puis : … › │  inscription seulement s'il reste à faire
│ (16) Logement ✓ · Transport — · Matériel 3/12 │  à J-5 (Ta course approche)
├──────────────────────────────────────────┤
│ (17) Dernière course ›                   │
└──────────────────────────────────────────┘
╔══════════════════════════════════════════╗
║ (18) [Ajouter une séance] (19) [Ajouter un repas] ║  collée en bas
╚══════════════════════════════════════════╝
```

| N° | Élément | Exemple | Place | Style |
| --- | --- | --- | --- | --- |
| 1 | Date du jour | « sam. 28 nov. » | Dans le titre d'Aujourd'hui | Titre de cadre (le J-x est dans la carte Prochaine course et l'en-tête) |
| 3, 4 | Titre Aujourd'hui, compteur fait / à faire | « AUJOURD'HUI », « 1 / 4 » | Haut du bloc | Titre de cadre ; compteur en Texte discret |
| 5–8, 20 | Lignes à cocher | Voir plus haut | Liste | Case `mrt-coche` ; nom en Texte sur une ligne ; dessous « type · état » en petit, Texte discret ; retard en Alerte ; faite : estompée, barrée, en bas |
| 9, 10 | Demain, lien 7 jours | « Fractionné 10×400 · 1 h », « 7 jours › » | Bloc Demain : la ligne sous le titre, le lien à droite du titre ; « 7 jours » déplie dessous un jour par ligne (jour en libellé, séances et courses) | Texte ; lien `mrt-lien` |
| 11 | Bilan nutrition | « 1 450 / 2 300 kcal » et sa jauge, sur une ligne | Bloc Nutrition | Chiffre mangé en Accent, jauge de Nutrition |
| 13–16, 29–36 | Carte Prochaine course (en affiche, 29 nov. 2026) | « L'Hivernale des Templiers », « 6 j 03 h 27 min 13 s » | Bloc ; titre (13) et lien (31) sur une ligne, 1 rem au-dessus de la carte | Nom (14) 1 rem 600 Texte ; parcours et format (32), date · heure · lieu (29) en Texte discret 0,8 rem ; chrono (34) : les cases de la page de la course, plus grandes (chiffres 1,3 rem, Accent), qui défilent à la seconde ; trois chiffres (35) en Space Mono 1 rem, libellés en dessous (l'objectif en Accent) ; tuile météo (36), cadre fin, toute entière lien vers meteoblue, ciel et température en grand ; en bas, l'inscription (15) seulement s'il reste quelque chose à faire, à gauche, et « Puis » (28) à droite |
| 21–25 | Météo | Voir [Objectif](module-objectif-specification.md), § 5.4 | Dans la carte, juste sous la date (14), sans titre | Libellé ; icônes et valeurs en Texte ; 24 en Texte discret |
| 17 | Lien | « Dernière course › » (sans son bloc) | Bas de page | `mrt-lien` |
| 26 | Calendrier | « Calendrier › » | Titre d'Aujourd'hui, à droite | `mrt-lien` |
| 27 | Protéines, glucides, lipides | Trois petits anneaux, « Reste 92 g » | Bloc Nutrition, sous les calories | Anneaux de la page Nutrition, 64 px |
| 28 | Puis | « Puis : Corrida de Noël › » | Dernière ligne de la carte, à droite comme le lien du titre (31) | Texte discret, nom en `mrt-lien` |
| 18, 19 | Barre d'ajout | « Ajouter une séance », « Ajouter un repas » | Collée en bas (téléphone) | Secondaire et principal ; fond de la page, filet Bordure en haut |

Sur ordinateur : deux colonnes, Aujourd'hui, Demain et Nutrition à gauche, Prochaine course à droite ; la barre d'ajout en haut de la page, à droite du titre.

## 5 ter. Jour J

- **Quand** : de **la veille à 12 h** jusqu'à la fin du jour de la course (prochaine course confirmée, datée au jour). Jamais sur un site partagé.
- **Bascule** : à la première arrivée sur le site dans cette période (page de démarrage), la page de la course s'ouvre d'office par-dessus En un coup d'œil, **une fois par jour** (sauf quand la course a un résumé de stratégie : le mode course est alors dans la carte « C'est aujourd'hui », et seule la ligne « Jour J » reste) (retenu sur l'appareil, `mrt-jourj` : identifiant de la course et date) ; la croix ramène à En un coup d'œil. En tête d'Aujourd'hui, la ligne **« Jour J · Trail du Lac › »** (20), sans case, la rouvre à tout moment.
- **Page de la course ce jour-là** : comme à chaque arrivée, **toutes les zones sont repliées** (décidé le 12 déc. 2026) ; se déplient d'un toucher Parcours (stratégie, mode course), Logistique (matos x / n et « Jour J », logement et transport), Préparation, À propos. Visibles d'emblée : Départ dans (13), date et heure (34), lieu avec l'itinéraire (33), Météo, Objectif (11), Résultats en direct (31). Après l'heure de départ, « Marquer comme courue » passe en premier des boutons de la page.

## 6. Thèmes

- Chaque utilisateur choisit un thème parmi ceux proposés ; un thème ne change que les couleurs, jamais la mise en page.
- Cinq thèmes, proposés à tous : trois sombres en couleurs, **Bleu et orange**, **Vert et rose** et **Violet et turquoise** ; deux pour la lecture, **Blanc et orange** (fond blanc, lecture claire) et **Noir et orange** (fond noir, lecture sombre). Valeurs dans le [document de design](design.md).
- **Automatique** : Blanc et orange quand l'appareil (téléphone, ordinateur) est réglé en mode clair, Noir et orange en mode sombre ; la page suit le réglage s'il change, sans recharger.
- Aucune couleur libre : l'utilisateur choisit un thème, pas des couleurs une à une.

## 7. Catalogue des modules

| Module | Rôle | Jalon |
| --- | --- | --- |
| Ma saison | Les courses choisies, rangées en saison jusqu'à la course objectif ([spécification](module-objectif-specification.md)) ; libellé du menu « Ma saison » (le nom rangé dans les préférences reste « Objectif ») | 1 |
| Calendrier | Ta saison en trois vues : semaine (par défaut), mois et année, au menu « Vue » ; bouton « Phases » ; la préparation d'une course est sur sa page ([spécification](module-calendrier-specification.md)) | 1 |
| Préparation | Plan de préparation : une saison par Objectif, les autres courses insérées selon leur rôle (Préparatoire, Plaisir), récupération et alertes ; séances proposées par une IA à venir ([spécification](module-preparation-specification.md)) ; à cocher dans les Préférences | 1 |
| Ma nutrition | Journal alimentaire, cibles du jour, calcul du besoin, conseils | 1 |
| Les courses | Toutes les courses en cartes (repérées, en option, confirmées, courues) : on y choisit celles qui comptent : dates, ouverture des inscriptions avec heure ([spécification](module-courses-a-surveiller-specification.md)) ; dans le menu par défaut, en deuxième ; le nom rangé dans les préférences reste « Courses à surveiller » ; index UTMB plus tard | 2 |
| Guide | Articles et fiches pratiques, publics ou privés | 2 |
| Mon profil | Données du coureur : état civil, poids, taille, pointure, zones d'entraînement, records | 2 |
| Mon palmarès | Historique des courses et des performances ([spécification](module-palmares-specification.md)) | 2 |
| En un coup d'œil | Page de démarrage par défaut ; reprend la synthèse des sept prochains jours (ancien module « Cette semaine », fondu ici le 23 nov. 2026) | 2 |
| Calculatrice | Allure, vitesse, temps de passage, VMA, km-effort, pente, ravitaillement | À positionner |
| Logistique | Transport, hébergement, retrait des dossards, horaires | À positionner |
| Matériel | Chaussures et leur usure, inventaire, matériel obligatoire, listes de sac | À positionner |

Pour que la synthèse de la semaine fonctionne, chaque module devra pouvoir dire ce qui compte dans les sept prochains jours.

## 8. Préférences

Page ouverte par l'engrenage de l'en-tête ou de la barre fine ; elle n'est pas un module du menu. Elle rassemble les réglages du site ; les données du coureur vont dans Profil, ses chaussures dans Matériel, pour qu'une donnée ne se saisisse qu'à un seul endroit. Détail : [spécification des Préférences](module-preferences-specification.md).

| Réglage | Effet |
| --- | --- |
| Thème | Couleurs du site (§ 6) |
| Modules | Modules affichés dans le menu, et leur ordre |
| Partage | Personnes avec qui je partage mon espace, en lecture seule ; sites partagés avec moi (§ 9) |
| Objectif principal | Course affichée dans le titre de l'en-tête, choisie parmi celles de la page Objectif (choix aussi possible depuis la page Objectif) ; par défaut la plus lointaine |
| Compte | Nom, adresse de connexion, déconnexion |

Changement de mot de passe : dans le bloc Compte (spécification des Préférences, § 6).

## 9. Partage en lecture seule

Un utilisateur peut montrer son site à un autre, par exemple pour avoir son avis : celui-ci le voit tel quel, sans rien pouvoir modifier. L'accord se retire à tout moment.

**Partager** (Préférences, bloc « Partage ») :

- « Partager mon espace avec » : l'e-mail d'un compte existant, puis « Partager ». Adresse sans compte : « Aucun compte avec cette adresse ».
- Dessous, les personnes avec qui je partage, chacune avec « Retirer ».

**Voir un site partagé** (même bloc) :

- « Espaces partagés avec moi » : les personnes qui me partagent leur site, chacune avec « Voir son espace ».
- Dans ce mode, sur toutes les pages, un bandeau sous le menu : « Lecture seule · espace de Prénom », avec « Revenir à mon espace ».
- On voit son en-tête (cap, D'ici là, prochaine course), son menu, son thème et ses modules ; rien ne s'y ajoute, ne s'y modifie ni ne s'y supprime. Son thème s'applique sur toutes les pages, à la place de celui du visiteur, y compris en passant d'une page à l'autre.
- Pas d'engrenage (Préférences) dans l'en-tête ni dans la barre fine : on en sort par « Revenir à mon espace ».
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
- **Rapidité d'un changement de page** : les données d'une page sont demandées toutes ensemble (profil, préférences, courses, et le plan pour le Calendrier), dès que l'identifiant de l'utilisateur est connu, en un seul aller-retour ; les listes de référence (types et formats), qui ne changent presque jamais, sont lues une fois par visite et gardées dans l'onglet jusqu'à la version suivante du site ; les polices sont chargées en même temps que la feuille de style.
- **Clés** : seule la clé publique de Supabase figure dans le code ; la clé de service et le secret Strava restent côté serveur (fonctions Supabase), jamais dans le dépôt.
- **Tiers** : aucun nom complet de tiers, aucune référence de réservation.
- **Ouverture à d'autres coureurs** : poids, repas et séances sont des données de santé au sens du RGPD ; l'ouverture suppose une politique de confidentialité, l'export et la suppression des données sur demande, et la validation de l'application par Strava.

## 11 bis. Mentions légales

Page publique `mentions-legales.html` : visible sans être connecté, non indexée comme les autres (décidé le 30 oct. 2026). **Thème** (aussi pour la confidentialité, § 11 ter) : sans session, celui de la page de connexion, même si un thème est retenu sur l'appareil ; connecté, celui des préférences de l'utilisateur (décidé le 20 nov. 2026).

```
┌────────────────────────────────────────────┐
│ (M1) Mentions légales                      │
│ (M2) ÉDITEUR        Particulier, non professionnel │
│ (M3) PUBLICATION    l'éditeur              │
│ (M4) CONTACT        adresse e-mail         │
│ (M5) HÉBERGEMENT DU SITE   GitHub Pages    │
│ (M6) HÉBERGEMENT DES DONNÉES  Supabase     │
│ (M7) PROPRIÉTÉ      textes, code, données  │
│ (M8) CRÉDITS        polices, bibliothèques │
│ (M9) DONNÉES PERSONNELLES → confidentialité│
│ (M10) Mise à jour : date                   │
│ (M11) ← Retour                             │
└────────────────────────────────────────────┘
(M12) pied de page de toutes les pages : Mentions légales · Confidentialité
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
| M8 | Crédits | Polices Space Grotesk et Space Mono (Google Fonts, licence SIL OFL) ; bibliothèque Supabase (licence MIT) ; Leaflet (licence BSD), fond OpenTopoMap (CC-BY-SA), données OpenStreetMap (ODbL), pour la carte des tracés ; anti-robot Cloudflare Turnstile une fois activé ; icônes dessinées pour le site |
| M9 | Données personnelles | Une phrase et le lien vers la politique de confidentialité (§ 11 ter) |
| M10 | Mise à jour | Date de la dernière modification |
| M11 | Retour | Vers En un coup d'œil si connecté, sinon vers la page de connexion |
| M12 | Pied de page | « Mentions légales · Confidentialité », petit, en Texte discret, en bas de **toutes** les pages, page de connexion comprise ; sur l'une de ces deux pages, son nom en texte simple |

## 11 ter. Confidentialité

Page publique `confidentialite.html` (lot RGPD, 20 nov. 2026), au gabarit des mentions légales : visible sans être connecté, non indexée, liée au pied de page, aux mentions (M9) et aux accords de l'inscription (C10). Tutoiement, phrases courtes ; une proposition de rédaction, pas un avis juridique.

| N° | Rubrique | Contenu |
| --- | --- | --- |
| P1 | Titre | « Confidentialité » |
| P2 | En bref | Les données ne servent qu'à faire fonctionner les outils ; ni vendues, ni louées, ni publicité ; consultables, corrigibles, supprimables à tout moment |
| P3 | Responsable | « MyRunTools », adresse de contact assemblée par le script (comme M4) |
| P4 | Données recueillies | Compte, profil, courses, séances (effort, sensations, douleur, commentaire), nutrition, préférences ; les données de santé nommées, enregistrées avec l'accord explicite donné à l'inscription |
| P5 | Pourquoi | Faire fonctionner le site ; base : l'inscription, et l'accord explicite (retirable) pour la santé |
| P6 | Qui y accède | L'utilisateur seul (règles par ligne) ; en lecture seule, ceux à qui il ouvre son espace : courses et calendrier (séances et retours compris), jamais le profil ni les repas ; les prestataires, pour leur service |
| P7 | Prestataires | Tableau prestataire, rôle, lieu : Supabase (UE, Suède), GitHub Pages, Cloudflare Turnstile, Resend, Anthropic (ce qui lui est envoyé, sans nom ni adresse), Google Fonts, jsDelivr et cdnjs (adresse IP), OpenTopoMap ; Open Food Facts interrogé depuis le serveur (seuls les mots cherchés) |
| P8 | Durée | Tant que le compte existe ; tout est effacé à sa suppression |
| P9 | Droits | Consulter, corriger, exporter, supprimer, retirer l'accord santé : dans Mon profil et la fenêtre d'une séance, ou par e-mail au contact (réponse sous un mois) ; réclamation à la CNIL |
| P10 | Sur l'appareil | Ni cookie publicitaire ni mesure d'audience ; session et réglages d'affichage seulement |
| P11 | Mise à jour | Date de la dernière modification |
| P12 | Retour | Vers En un coup d'œil si connecté, sinon vers la connexion |

Tout changement de prestataire ou de donnée recueillie met la page à jour (P7, P4, P11).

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

Mesures normées, les mêmes partout dans l'application (graphique de difficulté d'Objectif, progression du Palmarès, et plus tard Calculatrice). On s'en tient à la norme publiée, sans correction maison.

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
- Indicateurs, dans l'ordre : « 60 km / 3 500 m D+ » Distance, « août 2029 » Date, « Finisher » Objectif, « 12 courses » D'ici là.
- Le compte à rebours vise le 1er août 2029 à minuit.
- Même objectif, départ connu le 30 août 2029 à 5 h : le compte à rebours vise le 30 août 2029 à 5 h.
- Compte neuf (prénom « Essai », aucune course, profil vide) : en-tête « Bienvenue, Essai » et « Ajoute une course pour fixer ton cap. », sans indicateurs ni compteur ; les Premiers pas seuls ; étapes « Compléter » et « Ajouter » ; barre fine du Palmarès : « Bienvenue, Essai ».
- Profil express : « Sexe · 1 sur 4 », « Date de naissance · 2 sur 4 », « Poids · 3 sur 4 », « Taille · 4 sur 4 », sans retour à la liste, bouton « Continuer » en bas à droite ; Femme, 12 mai 1990, 62, 168 : quatre écritures dans `profils`, feuille fermée, étape cochée. Sexe et naissance déjà connus : reprise à « Poids · 3 sur 4 » ; la croix ferme, l'étape reste à faire. « Ajouter » ouvre la fiche d'ajout d'une course. Profil absent de la base : « Enregistrement impossible pour l'instant. », la question reste ouverte.
- Découvrir MyRunTools (compte neuf) : sous les Premiers pas ; Courses, Saison, Mon profil, Mon plan, Calendrier, puis « Options » : Palmarès, Nutrition ; cochées : celles du menu par défaut ; Nutrition cochée : son onglet arrive à sa place (après Calendrier) ; Palmarès décoché : son onglet disparaît ; « J'ai compris » : enregistré, le bloc disparaît ; « Revoir la découverte » dans les Préférences le ramène.
- Des courses, profil incomplet : seule l'étape du profil reste ; des courses et le profil express rempli : plus de Premiers pas, « Cap sur ».
- Ligne sous le compteur, la page En un coup d'œil sans son bloc Prochaine course : « prochaine course · Trail du Lac · J-26 » ; avec le bloc : pas de ligne.
- Disposition : « MyRunTools » en haut à droite, à la hauteur de « Cap sur » ; sur ordinateur, compte à rebours et prochaine course alignés à droite, leur bas au niveau du bas des indicateurs ; sur téléphone, sous les indicateurs, alignés à gauche, le nombre de jours et les heures sur une ligne.
- Même objectif sans D+ (42,195 km) : Distance affiche « 42,195 km » seul ; l'en-tête garde 4 indicateurs.
- Date connue au jour près (30 août 2029) : Date affiche « 30 août 2029 », le compteur vise le 30 août.
- Une seule course avant l'objectif : « 1 course ».
- Sans objectif renseigné : l'indicateur Objectif affiche « — ».
- Thème changé : seules les couleurs changent, les positions et tailles restent identiques.
- Blanc et orange : fond blanc, cadres `#f3f5f8`, contrôles du navigateur en clair ; le nom d'une course pleine en Encre ; Développement en `#946200`. Noir et orange : fond noir, cadres `#121212`.
- Automatique : appareil en mode sombre, Noir et orange ; passé en mode clair, Blanc et orange, sans recharger ; la page suivante s'affiche d'emblée dans le bon thème.
- L'engrenage (en-tête, ou barre fine) ouvre la page des Préférences ; le menu ne montre que les modules choisis, dans l'ordre choisi. Mon plan ouvert sans être au menu : un onglet « Mon plan », actif, au bout de la barre.
- Par défaut, l'en-tête figure sur En un coup d'œil seulement ; Ma saison, Mon palmarès, les Préférences et la page d'une course ont la barre fine « Cap sur Trail des Crêtes » et l'engrenage.
- Téléphone : le compte à rebours juste sous le nom de la course, au-dessus des indicateurs ; la prochaine course à part, sous les indicateurs.
- Sans connexion, ouvrir En un coup d'œil, le Palmarès ou les Préférences renvoie vers la page de connexion, sans afficher leur contenu.
- Page de connexion : ni en-tête ni menu ; adresse, mot de passe, œil, « Mot de passe oublié ? ».
- Bon mot de passe : connecté, direction En un coup d'œil. Mauvais mot de passe ou adresse inconnue : le même message « Adresse ou mot de passe incorrect. ».
- « Mot de passe oublié ? » : même réponse pour une adresse connue et pour une inconnue ; champ vide : « Saisis ton adresse e-mail ».
- Nouveau mot de passe : 13 caractères refusés, deux saisies différentes refusées, 14 caractères identiques acceptés ; enregistré, connecté sur En un coup d'œil ; lien périmé : « Lien expiré : demande-en un nouveau. ».
- L'œil affiche puis masque le mot de passe.
- Inscription fermée : pas de « Créer un compte » sur la connexion ; la page « Créer un compte » dit « Les inscriptions ne sont pas encore ouvertes. », sans formulaire.
- Inscription ouverte : le lien mène à la page ; cinq champs obligatoires, prénom et nom côte à côte à 390 px, deux yeux, pas de case de confidentialité sans politique.
- Créer un compte : un champ vide, 13 caractères, deux saisies différentes, un mot de passe égal à l'adresse sont refusés, sans rien envoyer ; accepté, le prénom et le nom partent avec la demande, le lien de retour mène à la connexion, le message est neutre et le formulaire disparaît.
- Politique renseignée : deux cases ; politique non cochée : « Accepte la politique de confidentialité. » ; santé non cochée : « Accepte l'enregistrement de tes données de santé… » ; les deux cochées : envoyé, avec la date des deux accords.
- Confidentialité : page publique, rubriques P2 à P10, contact assemblé par le script (jamais en clair), sept prestataires, retour vers la connexion sans session ; pied « Mentions légales · Confidentialité » sur chaque page ; M9 mène à la politique.
- Création de comptes désactivée dans Supabase : « Les inscriptions ne sont pas encore ouvertes. ».
- Lien de confirmation : la session ouverte est refermée, l'adresse préremplie, « Adresse confirmée, tu peux te connecter. » ; lien périmé : « Lien expiré : crée de nouveau ton compte… ».
- A partage son site avec B : B voit A dans « Espaces partagés avec moi » ; « Voir son espace » affiche l'en-tête, le menu, le thème et le Palmarès de A, avec le bandeau « Lecture seule · espace de A ».
- Dans ce mode, B ne peut rien ajouter, modifier ni supprimer, même en interrogeant directement la base ; il ne lit ni le poids ni la VMA de A.
- A retire le partage : à sa visite suivante, B revient sur son propre site et A disparaît de sa liste.
- Partager avec une adresse sans compte : « Aucun compte avec cette adresse ».
- Chargement d'une page (En un coup d'œil, Mon palmarès, Préférences, Ma saison, page d'une course ; ordinateur, tablette, téléphone) : à l'instant où elle devient visible, le menu (et l'en-tête) est en place et le contenu n'a plus à bouger.
- En un coup d'œil par défaut : grand en-tête, son onglet en premier, « œil » en picto ; blocs Demain, Prochaine course (Trail du Lac, 26 j), le lien Dernière course, puis Pour aller plus loin (Préparation et Nutrition, « Ajouter au menu » : l'onglet apparaît, la ligne disparaît) ; aucun bloc « bientôt » ; pas de ligne « prochaine course » dans l'en-tête.
- En un coup d'œil, ordre proposé (28 nov. 2026), téléphone 375 px, le 20 oct. 2026 : Aujourd'hui (compteur « fait / à faire »), Demain et « 7 jours › », Prochaine course (Trail du Lac, 26 j, « D'habitude » seul : pas de prévision avant J-15), lien « Dernière course › », plus de D'ici là ; carte en affiche « Trail du Lac », « Le Tour du Lac · Trail court », « dim. 15 nov. · 9 h · Mont-Clair », chrono en quatre cases (j, h, min, s), « 24 km Distance · 650 m Dénivelé · 02:45:00 Objectif », pas d'inscription (inscrit), « Puis : Corrida de Noël » ; « Calendrier › » dans le titre d'Aujourd'hui ; barre d'ajout collée en bas, « Ajouter une séance » seul en principal (Nutrition absent du menu) ; Nutrition au menu : bloc Nutrition sous Demain, « Ajouter un repas » principal et « Ajouter une séance » secondaire ; jamais deux principaux ; la barre ne masque pas la dernière ligne de la page.
- Inscriptions à faire : le 20 oct., « Inscription ouverte ↗ » pour l'Ultra du Plateau (Option, ouverte le 1er sept.) ; le 31 oct., « Inscription · Corrida de Noël · ouvre demain » ; le 1er nov., « Inscription ouverte ↗ » ; Trail des Cimes absent avant le 9 janv. 2027 ; Trail de la Forêt (ouverture inconnue) jamais. Cocher la Corrida : `inscrit` vrai, la ligne passe en faite, aucune fiche ; cocher l'Ultra du Plateau : `inscrit` vrai et la course passe en Confirmée.
- Séance du jour cochée : la feuille « Effort et sensations » s'ouvre ; fermée sans effort, la case se décoche. « Ajouter une séance » : formulaire du Calendrier, bascule sur Faite.
- Jour J (Trail du Lac, 15 nov. 9 h) : le 14 nov. à 11 h 59, rien ; à 12 h, la page de la course s'ouvre d'office sur En un coup d'œil, Départ dans, Météo, Objectif visibles et toutes les zones (Parcours, Préparation, Logistique…) repliées ; la croix ramène à la page, la ligne « Jour J · Trail du Lac › » en tête d'Aujourd'hui la rouvre ; un second passage le même jour ne la rouvre pas d'office ; le 15 nov. au premier passage, de nouveau ; le 16, plus de ligne Jour J. Site partagé : jamais.
- Blocs choisis « Dernière course, Prochaine course » : dans cet ordre ; la dernière course montre son temps en hh:mm:ss ; toucher son nom ouvre son résultat par-dessus la page.
- Menu, dans l'ordre du parcours (23 nov. 2026) : En un coup d'œil, Les courses (clé « Courses à surveiller »), Ma saison (clé « Objectif »), Mon plan (« Préparation », facultatif), Calendrier, Ma nutrition (facultatif), Mon palmarès, Mes stats (facultatif), Mon profil (pas d'onglet pour le Guide) ; par défaut : En un coup d'œil, Les courses, Ma saison, Calendrier, Mon palmarès, Mon profil ; les questions du profil se posent là où elles servent (inscription, Premiers pas, Ma nutrition, Mon plan), jamais d'un coup. Sur téléphone (375 et 390 px), le menu défile en largeur (les noms complets débordent de 48 px) et l'onglet de la page ouverte est ramené dans l'écran, sur toutes les pages (décision du 23 nov. 2026).
- L'engrenage est dessiné (pas d'emoji) ; en Accent sur les Préférences, en Texte discret ailleurs.
- Retour du navigateur sur une fiche ouverte seule (« Ajouter une course ») : la fiche se ferme, la page reste ; après une saisie, « Abandonner les modifications ? » d'abord.
- Objectif en tête du menu : ouvrir le site mène à Ma saison, avec le grand en-tête ; toucher Palmarès : barre fine, l'en-tête se réduit ; toucher En un coup d'œil : cette page, en barre fine ; revenir à Objectif : l'en-tête se déplie.
- En un coup d'œil masqué dans le menu : ouvrir le site mène au premier module du menu (ici Ma saison), avec le grand en-tête ; le nom de l'application y mène aussi.
- Mentions légales : la page s'ouvre sans être connecté ; aucun nom de personne ; contact, hébergeurs, crédits ; « Retour » mène à la connexion sans session, à l'accueil avec.
- Pied de page « Mentions légales » en bas de chaque page, connexion comprise ; il ouvre la page des mentions.
- Mentions légales : l'adresse de contact n'apparaît pas en clair dans le code de la page ; pas de défilement en largeur sur téléphone ; chaque page porte `noindex`.
