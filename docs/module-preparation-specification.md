# Préparation · spécification fonctionnelle

Version 3.79 · 29 décembre 2026 · [Retour au sommaire](README.md) · La fréquence cardiaque dans une séance (§ 5.7) : construite, stratégie d'une course et FC max vue par Strava comprises.

## 1. Rôle

La Préparation construit **un seul plan pour toute l'année**, au lieu d'un plan par course. Le plan se cale sur les objectifs, et les autres courses s'y insèrent selon leur rôle. Le travail se fait en trois couches :

| Couche | Calculée par | Contenu |
|---|---|---|
| 1. Trame | Des règles fixes (§ 4) | Les phases de chaque semaine, préparation après préparation |
| 2. Insertion des courses | Des règles selon le rôle (§ 3) | Mini-affûtage, récupération, alertes |
| 3. Séances | L'IA, puis l'utilisateur, qui valide (§ 6) | Les séances du bloc, une recommandation, un réajustement |

- **Jamais d'IA pour les phases ni pour les règles** : elle propose seulement les séances, à l'intérieur de la trame, et les règles vérifient chaque proposition avant de l'afficher.
- **L'accord se donne une fois, à « Construire mon plan »** (19 novembre 2026) : les séances que l'IA rend, vérifiées par les règles, s'écrivent sans rien à accepter ; chacune se déplace ou se supprime (son prévu ne se modifie pas). Ensuite, quand la saison ou le profil change, Mon plan **propose** de se mettre à jour avec l'IA (§ 5.1 bis, n° 43) : elle ne part jamais d'office.
- **Le Calendrier lit cette trame** : la règle « la course confirmée la plus proche impose sa phase » ([Calendrier](module-calendrier-specification.md), § 2) a disparu.
- **Un seul plan, une seule page** (12 novembre 2026) : la page **Mon plan** (`preparation.html`) est le seul endroit où le plan se lit en entier et se règle. Une course n'a pas de plan à elle, et sa page n'en montre rien : sa place dans la saison se lit dans Mon plan (§ 5.4). Les phases réglées à la main ne valent que pour un Objectif, dont elles règlent la saison.
- **Hors périmètre** : l'import des séances depuis une montre ou une application ; le suivi de la charge (fatigue, forme) ; l'apparence détaillée ([design](design.md)).

## 2. Saisons

- **Une préparation par Objectif** : du premier jour de sa préparation (durée de prépa de son format, [Calendrier](module-calendrier-specification.md), § 5.4) au jour de la course. Il peut y avoir plusieurs Objectifs dans l'année : les saisons se suivent.
- **Entre deux préparations** : la récupération de l'Objectif qui vient de se courir (§ 3.3), puis des semaines d'**Entretien** jusqu'au début de la préparation suivante. Avant le premier Objectif, les semaines sont aussi en Entretien.
- **Deux Objectifs qui se chevauchent** (17 novembre 2026) : la préparation d'un Objectif (durée conseillée de son format, ou celle réglée) commence avant la fin de la récupération de l'autre. Le choix se fait dans le parcours (§ 5.0, écran 2 bis) : un seul des deux reste Objectif ; l'autre devient **Préparatoire** s'il tombe avant et que les règles fixes le permettent (§ 3.5, « Préparatoire pertinente »), sinon **Plaisir** ; s'il tombe après, **Plaisir** aussi (sans affûtage ; le rôle ne peut pas être vide en base). Plusieurs Objectifs espacés restent possibles : chacun sa saison.
- **Données d'avant le parcours** : deux Objectifs trop proches (moins de 12 semaines) gardent l'alerte et la règle d'avant (la seconde préparation commence au lendemain de la première course, raccourcie, § 4).
- **Courses en option** : elles apparaissent dans la frise, mais aucune règle ne s'applique tant qu'elles ne sont pas confirmées. À la confirmation, le plan se recalcule.

### 2.1 Me maintenir en forme (20 décembre 2026, construit)

Un plan **sans Objectif**, pour garder son niveau sur une distance : le second choix du parcours (§ 5.0, écran 1). Il reprend tout le reste du module : la trame par règles, la trajectoire, les séances de l'IA vérifiées par les garde-fous, les règles des courses.

- **Distance d'entretien** : **Courte** (5 à 10 km), **Moyenne** (11 à 21 km), **Longue** (22 à 42 km).
- **Trame** : des semaines d'**Entretien** (la phase existe déjà), par cycles de 4 : 3 semaines de charge, puis 1 semaine d'**Allègement** (comme en préparation). Pas de fin : le plan est proposé 8 semaines à l'avance ; la revue (§ 6) ajoute 4 semaines toutes les 4 semaines.
- **Principe** : garder l'intensité, quitte à réduire le volume. Les études sur le désentraînement montrent que le niveau se garde quand l'intensité est maintenue et la fréquence peu réduite, même avec un volume nettement plus bas ; l'arrêt complet fait perdre davantage ([Mujika et Padilla, 2000](https://pubmed.ncbi.nlm.nih.gov/2692122/), via les résumés ; [revue de 2023](https://www.frontiersin.org/articles/10.3389/fphys.2023.1334766/full) : peu de données sur les coureurs). Garder la VO2 max ne suffit pas : une seule séance dure par semaine l'a maintenue, mais l'endurance a baissé de 20 % : la sortie longue reste.
- **Trajectoire du maintien** (règles, sans IA ; mêmes arrondis qu'au § 4.1) :

| Règle | Courte | Moyenne | Longue | Origine |
|---|---|---|---|---|
| Sortie longue visée | 10 km | 16 km | 24 km | Choix du module : de quoi courir la distance à l'aise (Courte), 3/4 d'un semi (Moyenne), plus de la moitié d'un marathon (Longue) |
| Plafond de durée de la sortie longue | 1 h 15 | 1 h 45 | 2 h 30 | Choix du module |
| Montée | Depuis SL₀, jamais plus de 110 % de la plus longue des 30 jours d'avant (§ 3.2), jusqu'à la visée ; puis stable, une semaine sur deux à 80 % (alternance, § 4.1) | | | § 3.2, § 4.1 |
| Volume | Tiré de la sortie longue (part du § 4.1), jamais plus de 110 % de la semaine de charge d'avant, et **jamais sous 70 % de V₀** (on ne fait pas fondre le volume d'un coureur qui court déjà plus) | | | § 4.1 ; plancher : choix du module (réduire le volume garde le niveau, Mujika) |
| Allègement | 70 % de la semaine de charge d'avant | | | § 4.1 |
| D+ | Selon les terrains du profil, laissé à l'IA (aucune course ne donne de densité) ; plafonds de terrain du § 4.1 | | | Choix du module |

- **Séances de qualité** : une par semaine de charge (deux à partir de 4 sorties, sauf Débutant), en alternant les familles du § 4.2 selon la distance ; l'Allègement en garde une, plus courte.
- **Repère santé** (Guide seulement, pas de règle) : au moins 150 à 300 min d'activité modérée ou 75 à 150 min d'activité intense par semaine, et du renforcement 2 jours par semaine ([OMS, 2020](https://www.who.int/europe/news-room/fact-sheets/item/physical-activity)).
- **Courses** : les courses confirmées gardent leurs règles (§ 3 : repos la veille, récupération, la course tient lieu de sortie longue) ; sans Objectif, une Préparatoire se traite comme une Plaisir.
- **Passer à une course** : « + Objectif » relance le parcours ; la préparation remplace l'Entretien à partir de son premier lundi (avant, rien ne change : c'est déjà la règle hors préparation). Après la récupération du dernier Objectif, le maintien reprend (au lieu de « plus de phase »), à la même distance.
- **Changer de distance** : le crayon de la carte (§ 5.1, n° 1, qui devient « Me maintenir en forme · Courte, 5 à 10 km ») rouvre l'écran Ta distance ; Mon plan propose de se mettre à jour (§ 6).

## 3. Rôles et règles de combinaison

### 3.1 Trois rôles

Les entraîneurs classent les courses en trois niveaux, appelés A, B et C, selon l'affûtage qu'elles reçoivent. Les rôles reprennent ces niveaux :

| Rôle | Niveau | Dans le plan |
|---|---|---|
| **Objectif** | A | Façonne la trame : préparation, phases, affûtage complet |
| **Préparatoire** | B | Mini-affûtage, puis récupération ; compte comme la séance de qualité de sa semaine |
| **Plaisir** | C | Pas d'affûtage ; repos la veille, récupération après la course, alertes |

Le rôle Objectif intermédiaire disparaît : les courses qui l'avaient passent en Objectif (évolution de la base, § 7).

### 3.2 Valeurs retenues et sources

| Règle | Valeur | Source |
|---|---|---|
| Affûtage d'un Objectif | Les 2 dernières semaines ; volume réduit progressivement de 41 à 60 % ; intensité et fréquence des séances maintenues | [Méta-analyse de Bosquet, 2007](https://pubmed.ncbi.nlm.nih.gov/17762369/) ; [méta-analyse de 2023 sur l'endurance](https://pubmed.ncbi.nlm.nih.gov/37163550/) (21 jours au plus) |
| Mini-affûtage d'une Préparatoire | Les 3 jours qui précèdent la course, allégés | [Roadman Cycling](https://roadmancycling.com/answers/planning-a-b-c-races), [Active.com](https://www.active.com/triathlon/articles/how-triathletes-taper-for-an-a-race?page=3) (2 à 3 jours ; 3 retenus) |
| Place d'une Préparatoire | 3 à 6 semaines avant l'Objectif pour un marathon ou plus, 2 semaines au moins jusqu'au semi-marathon ; plus près, alerte (plus loin, c'est une course d'entraînement comme une autre) | [Marathon Handbook](https://marathonhandbook.com/tune-up-race/), [Laura Norris](https://lauranorrisrunning.com/tune-up-races/) |
| Plaisir | Repos la veille | Choix du module (une course C se court sans affûtage) |
| Récupération après une Préparatoire ou une Plaisir | Un jour facile par 3 km de course, arrondi au jour le plus proche ; le D+ n'est pas compté | [Daniels](https://us.humankinetics.com/blogs/excerpt/sample-running-program-from-daniels-running-formula) (un jour facile par 3 km, après toute course) ; proche de [Laura Norris](https://lauranorrisrunning.com/tune-up-races/) (4 à 7 jours après un semi) et de [U-Trail](https://www2.u-trail.com/infos-entrainement-combien-de-jours-faut-il-couper-apres-un-trail/) (reprise normale 7 à 10 jours après un trail de 20 à 30 km). Lus par extraits de recherche |
| Récupération après un Objectif | Un jour sans séance intense par mile de km-effort (1,609 km), arrondi au jour le plus proche | [Trainingplan.dev](https://www.trainingplan.dev/blog/posts/post-race-recovery), [Marathon Handbook](https://marathonhandbook.com/how-many-days-to-take-off-after-a-half-marathon/) |
| Distance d'un trail | En **km-effort** : distance + D+ / 100 (récupération après un Objectif, comparaison de deux courses) | Proposition du module, validée le 8 novembre 2026 (aucune règle publiée trouvée) |
| Espacement de deux Objectifs | 12 semaines au moins ; une à deux grandes courses par an (un à trois ultras) | [Coach Parry](https://blog.coachparry.com/how-many-marathons-should-you-run-in-a-year-the-truth/), [CTS Trainright](https://trainright.com/how-many-ultramarathons-should-your-race/) |
| Hausse d'une séance (trajectoire, § 4.1) | Une séance ne dépasse pas de plus de 10 % la plus longue des 30 jours d'avant | [Frandsen, Nielsen et al., BJSM 2025](https://blogs.bmj.com/bjsm/?p=11751) (5 205 coureurs : risque de blessure accru au-delà ; la hausse d'une semaine à l'autre et le rapport charge aiguë / chronique prédisent mal) ; étude d'observation |
| Plus longue sortie d'une préparation | 80 % de la distance de l'Objectif ; plafond de durée selon le format (§ 4.1) | Plans publiés de 30 km : 70 à 90 % de la distance, ou 2 h 30 à 3 h ([Runnea](https://www.runnea.co.uk/articles/running-training/trail-running-training-plan-kilometers-16098/), [TrainingPeaks](https://www.trainingpeaks.com/training-plans/running/trail/tp-576795/30k-trail-running-training-plan-competitive-28w-en), [U-Trail](https://www2.u-trail.com/entrainement-30km/)) ; 80 % retenu au milieu de la fourchette (validé le 28 nov. 2026) |
| D+ de la sortie longue | Tendre vers la densité de D+ de la course (m par km) à l'approche de la course | [Higher Running](https://higherrunning.substack.com/p/training-considerations-for-mountain), [UltraRunning](https://ultrarunning.com/featured/planning-for-race-season/) (aucun pourcentage publié) |

Seuls l'affûtage et la hausse d'une séance reposent sur des études scientifiques ; les autres valeurs viennent de sites d'entraîneurs ou de choix du module (§ 4.1). Ce sont des points de départ, à ajuster à l'usage.

### 3.3 Récupération

- **Après une Préparatoire ou une Plaisir** : arrondi(distance ÷ 3) jours, D+ non compté. Un 10 km : 3 jours ; un semi : 7 ; un trail de 28 km : 9 ; un marathon : 14 ; un trail de 45 km : 15 ; un ultra de 80 km : 27.
- **Après un Objectif** : arrondi(km-effort ÷ 1,609) jours. Un trail de 45 km et 2 100 m de D+ (66 km-effort) : 41 jours. Si la préparation suivante commence avant, la récupération s'arrête la veille, sans descendre sous la règle des 3 km.
- **Pendant la récupération** : séances faciles seulement (ni fractionné, ni allure course, ni sortie longue), quelle que soit la phase de la semaine.
- **Semaine de récupération** : quand la récupération couvre le **jour de la sortie longue** (Mon profil ; « Peu importe » : le dernier jour où l'on court ; sans profil : dimanche), la semaine passe en **Récupération** : pas de sortie longue ni de séance de qualité, volume de 70 % au plus de la dernière semaine de charge (celui d'un Allègement ; choix du module). Sinon elle garde sa phase, et les seuls jours concernés restent faciles. Exceptions : la semaine d'une course (la course tient lieu de sortie longue) et l'affûtage de fin de préparation, qui garde son nom.
- **La même consigne partout** : Mon plan (bandeau, graphique, détail de la semaine), Mon calendrier (titre de la semaine, ligne de récupération, fond des jours) et l'IA lisent la même règle. Les séances déjà au calendrier ne bougent pas.

### 3.4 Alertes

Le plan signale ces conflits, sans rien bloquer ; chacun mène à la course concernée.

| Alerte | Condition |
|---|---|
| Objectifs trop proches | Moins de 12 semaines entre deux Objectifs ; suggestion : passer l'un en Préparatoire |
| Récupération dans un affûtage | La récupération d'une Préparatoire ou d'une Plaisir finit pendant l'affûtage d'un Objectif |
| Préparatoire trop proche | Moins de 3 semaines avant un Objectif de la distance du marathon ou plus, moins de 2 semaines avant un Objectif plus court (§ 3.2) |
| Course plus dure que l'Objectif | Une Préparatoire ou une Plaisir dont le km-effort dépasse de 10 % ou plus celui de l'Objectif de sa préparation (choix du module ; le D+ compte autant que la distance) |

### 3.5 Avis sur une course et préparatoire conseillée

Chaque course à venir qui n'est pas un Objectif reçoit un **avis**, par rapport à l'Objectif de sa préparation (ou au suivant). Une option est jugée comme si elle était confirmée : c'est ce qui aide à décider.

| Avis | Condition | Raison affichée |
|---|---|---|
| **Conseillée** | Préparatoire, dans la fenêtre conseillée (tableau ci-dessous), sans alerte | « 5 semaines avant Gorges : dans la fenêtre conseillée (4 à 6 semaines) » |
| **Possible** | Plaisir sans alerte, ou Préparatoire hors fenêtre sans alerte | « Sans affûtage ; récupération finie avant l'affûtage de Gorges » ; « 16 semaines avant Gorges (conseillé : 4 à 6 semaines) » |
| **Déconseillée** | Une alerte du § 3.4 la touche | Le texte de l'alerte |

- Chaque avis cite ses **sources** (liens), celles du § 3.2 ou du tableau ci-dessous.
- Sous la raison, un **pourquoi** de 200 caractères au plus, bâti par les règles (jamais par l'IA) : la place par rapport à l'Objectif et à sa fenêtre, le mini-affûtage de 3 jours pour une Préparatoire, les jours de récupération, ce qui bloque pour une Déconseillée (« Trop proche de Gorges : 14 jours seulement, pour 3 semaines conseillées. Récupération de 6 jours : elle mordrait sur la préparation finale. »). Affiché dans la liste d'ajout d'une préparatoire, l'écran Déconseillée, la feuille d'une course et la page d'une course.
- **Passer en Plaisir** : proposé pour une Préparatoire Déconseillée **seulement si le rôle Plaisir fait tomber ses alertes** (une Préparatoire trop proche) ; une récupération dans un affûtage reste la même en Plaisir : pas de bouton.
- Une course sans Objectif après elle n'a pas d'avis.

**Préparatoire conseillée** : environ la moitié de l'Objectif, ou un peu plus, sans en être trop proche (usages d'entraîneurs, pas des études ; sources vérifiées sur les pages entières le 12 novembre 2026) :

| Objectif | Préparatoire conseillée | Fenêtre | Sources |
|---|---|---|---|
| Route, du semi au marathon exclu (21 à 42 km) | Un 10 km ou un 15 km | 3 à 6 semaines avant (Marathon Handbook : 4 à 5) | [Laura Norris](https://lauranorrisrunning.com/tune-up-races/), [Marathon Handbook](https://marathonhandbook.com/tune-up-race/) |
| Route, marathon et plus (42 km ou plus) | Un semi-marathon (ou un 30 km) | 4 à 6 semaines avant (Laura Norris : 4 à 8) | [Marathon Handbook](https://marathonhandbook.com/tune-up-race/), [Laura Norris](https://lauranorrisrunning.com/tune-up-races/) |
| Trail de 42 à 59 km | Un trail de 21 à 30 km (la moitié, ou un peu plus), sur un terrain proche | 4 à 6 semaines avant (règle du marathon) | [Marathon Handbook](https://marathonhandbook.com/tune-up-race/), [Laura Norris](https://lauranorrisrunning.com/tune-up-races/) |
| Trail de 60 à 129 km (ultra) | Un trail d'environ 50 km, sur un terrain proche (exemple : un 50 km avant un 100 km) | 4 à 8 semaines avant (3 au moins) | [Laura Norris](https://lauranorrisrunning.com/tune-up-races/), [Marathon Handbook](https://marathonhandbook.com/tune-up-race/) |
| Trail de 130 km ou plus (ultra) | Un trail d'environ 80 km (la moitié), sur un terrain proche | 4 à 8 semaines avant | [Marathon Handbook](https://marathonhandbook.com/tune-up-race/), [Laura Norris](https://lauranorrisrunning.com/tune-up-races/) |
| Plus court (route sous 21 km, trail sous 42 km) | Pas de conseil (pour un 10 km, Laura Norris cite un 5 km, 2 à 5 semaines avant : à reprendre plus tard) | | |

**Préparatoire pertinente** (17 novembre 2026, règles fixes, sans jugement) : une course qui perd le rôle Objectif (§ 2) devient Préparatoire seulement si les quatre conditions sont réunies, sinon Plaisir :

1. elle tombe **avant** l'Objectif retenu ;
2. elle est **dans la fenêtre** du tableau ci-dessus (en semaines entières) ;
3. sa **distance** est dans la fourchette du tableau, et de la même famille (route ou trail) : 10 à 15 km avant une route du semi au marathon exclu ; 21 à 30 km avant un marathon ou plus ; 21 à 30 km (trail) avant un trail de 42 à 59 km ; **ultras** : pas encore de fourchette (« environ 50 km », « environ 80 km » ne sont pas des bornes) : Plaisir en attendant (todo) ;
4. elle ne déclenche **aucune alerte** du § 3.4 en Préparatoire.

Un Objectif plus court (route sous 21 km, trail sous 42 km) n'a pas de fenêtre : l'autre course passe toujours en Plaisir.

Écarts tranchés : la fenêtre se compte en **semaines entières**, comme elle s'affiche (« 8 semaines avant » est dans « 4 à 8 ») ; iRunFar (choisir une course qui a du sens pour soi, aussi grande que l'Objectif, qui pousse sans épuiser) ne donne ni distance ni délai : retiré des sources ; la page RunnersConnect reçue est un calculateur d'allure : retirée ; UltraRunning, non vérifiée : retirée. Le mini-affûtage de 3 jours rejoint Laura Norris (3 à 4 jours, volume et intensité réduits de 15 à 20 %).

La distance est celle de la course (les sources parlent en kilomètres réels, pas en km-effort). Sur la page Mon plan, la préparatoire conseillée de l'Objectif visé s'affiche tant que sa fenêtre n'est pas passée et qu'aucune Préparatoire Conseillée n'y est déjà ; elle reprend les courses **Repérées** qui tombent dans la fenêtre, à confirmer d'un toucher. MyRunTools n'invente jamais une course : il propose un type de course et une fenêtre.

## 4. Trame

- **Phases d'une préparation** : les règles du [Calendrier](module-calendrier-specification.md), § 5.1, appliquées à la préparation de l'Objectif : affûtage sur les 2 dernières semaines, allègement toutes les 4 semaines, le reste réparti entre base et développement. Les phases modifiées à la main restent possibles (« Régler les phases », sur l'Objectif).
- **Saison raccourcie** (Objectifs trop proches) : elle garde son affûtage, puis le allègement, puis le développement ; la base est réduite en premier.
- **Récupération** (§ 3.3, dans une préparation ou après) et **Entretien** (hors préparation) : deux phases à côté de Base, Développement, Affûtage et Allègement. Récupération a sa couleur (fond, liseré, légende du Calendrier) ; Entretien n'en a pas : pas de fond au Calendrier, nommée seulement dans la frise et les semaines de la page. Après le dernier Objectif et sa récupération, plus de phase.
- **Insertion des courses** : un mini-affûtage ou un repos la veille ne changent pas la phase de la semaine, une récupération seulement quand elle couvre le jour de la sortie longue (§ 3.3) ; ils s'appliquent aux jours concernés, et l'IA en tient compte (§ 6).

### 4.1 Trajectoire du plan (28 novembre 2026)

**Pourquoi.** L'IA écrit le plan par blocs de 4 semaines ; chaque bloc ne voit que les 4 semaines d'avant. Sans fil conducteur, un plan peut atteindre son plus gros volume dès la semaine 3, puis redémarrer plus bas, garder des sorties longues trop courtes à l'approche de la course et ne jamais travailler le dénivelé. La **trajectoire** fixe, pour toute la préparation, les chiffres de chaque semaine ; l'IA remplit ensuite chaque bloc en les suivant (§ 6). Elle se calcule par des règles, sans IA, et n'est jamais rangée.

**Entrées** : la distance R (km) et le D+ de l'Objectif ; les phases de sa préparation (§ 4) ; du profil (§ 5.2), le nombre de sorties par semaine et les terrains d'entraînement ; des séances faites et des courses courues, la plus longue des 30 derniers jours (SL₀, km) et la distance moyenne des 4 dernières semaines (V₀). SL₀ et V₀ de départ : **le plus haut de la déclaration du profil et du mesuré** (les séances faites ne peuvent que relever la déclaration). Déclaration : le milieu de la tranche (« 0 à 20 km » et « Aucune idée » : 10 km ; « 20 à 40 km » : 30 km ; « 40 à 60 km » : 50 km ; « 60 à 80 km » : 70 km ; « Plus de 80 km » : 80 km ; « Moins de 1 h » : 45 min, « 1 h à 1 h 30 » : 1 h 15, « 1 h 30 à 2 h » : 1 h 45, « 2 h à 3 h » : 2 h 30, « Plus de 3 h » : 3 h, à la vitesse d'endurance). Sans déclaration ni séance faite : 10 km et 1 h. Vitesse d'endurance : 65 % de la VMA ; VMA tirée d'un temps de course (10 km couru à 90 % de la VMA, semi à 85 %, marathon à 80 %) ; sans repère, 8 km/h. Le calcul part de la semaine en cours.

**Pour chaque semaine** : volume (km), sortie longue (km) et son D+ (m). Arrondis : distances à 0,5 km inférieur, D+ à 10 m.

| Règle | Valeur | Origine |
|---|---|---|
| Sortie longue visée (SLpic) | 80 % de R, arrondi à 0,5 km | § 3.2 |
| Plafond de durée de la sortie longue | Trail court, 10 km, semi : 3 h ; Trail long, marathon : 4 h ; Ultra-trail : 5 h | Choix du module (3 h publié pour un 30 km ; au-delà, aucune source) |
| Semaine de charge (Base, Développement) | Sortie longue : la plus petite de trois valeurs : SLpic ; 110 % de la plus longue des 4 semaines d'avant (faite ou visée) ; la progression linéaire de SL₀ à SLpic, atteint la dernière semaine de charge avant l'affûtage | § 3.2 (10 % sur 30 jours) |
| D+ de la sortie longue | Sortie longue × densité de D+ de la course (D+ / R) × un facteur qui monte de 50 % (première semaine de charge) à 100 % (dernière) ; plafonné par le terrain du profil : Pas de dénivelé 0, Petites côtes 50 m, Vallonné 500 m, Montagne sans plafond | § 3.2 ; facteur : choix du module |
| Volume d'une semaine de charge | Sortie longue / part de la sortie longue : 50 % pour 3 sorties ou moins, 40 % pour 4, 33 % pour 5 ou plus ; jamais plus de 110 % de la semaine de charge d'avant (de V₀ pour la première) | Choix du module (repère : plans publiés de 33 km à 3 sorties, sortie longue de la moitié du volume) ; remplacée par le § 4.3 une fois construit |
| Allègement | Volume et sortie longue : 70 % de la semaine de charge d'avant ; même facteur de D+ | Choix du module |
| Trois quarts (charge et allègement, maintien compris) | Le volume ne descend jamais sous la sortie longue ÷ 0,75 (arrondi au 0,5 km supérieur) : la sortie longue fait au plus 75 % de sa semaine. Sans cette règle, un coureur à faible volume récent et longue sortie récente (V₀ 14 km, SL₀ 21 km) recevait une semaine impossible (22,5 km de sortie longue, 16,5 km au total), refusée par les garde-fous. Ne s'applique ni à l'affûtage ni à une semaine de course | Choix du module (20 décembre 2026) |
| 30 min au moins par sortie, 20 min pour un débutant (mêmes semaines) | Le volume ne descend jamais sous la sortie longue + ce minimum à la vitesse d'endurance pour chacune des autres sorties du profil (3 sorties : 2 × 30 min). L'IA le reçoit (« 30 min pour chaque sortie de course à pied, sauf un Décrassage ») ; garde-fou : une sortie sous ce minimum est refusée, sauf un Décrassage | Choix du module (21 décembre 2026) : plus de footing de 2 ou 3 km ; remplacée par le § 4.3 une fois construit |
| Affûtage | Référence fixe : moyenne des volumes des 3 semaines **qui précèdent la première semaine d'affûtage** (plus de moyenne glissante, qui faisait s'additionner les baisses). 1re semaine : 58 % de la référence, sortie longue de 50 % de SLpic ; semaine du jour J : 40 % de la référence, arrondi au 0,5 km supérieur, course non comptée, pas de sortie longue | § 3.2 (Bosquet : réduction de 41 à 60 %, intensité et fréquence maintenues) |
| Affûtage hors fin de préparation | Une semaine réglée à la main en Affûtage qui n'appartient pas à la suite des dernières semaines se calcule comme un Allègement ; « Régler les phases » le signale (« Affûtage seulement en fin de préparation : cette semaine sera allégée. ») | Choix du module |
| Séances de qualité | Base : une séance courte d'intensité modérée (côtes courtes ou fartlek), validé le 29 nov. 2026. Développement : une à deux par semaine ; trail : au moins une sur deux en côtes. Une semaine avec des jours repères (récupération, allégés, repos) n'en réclame pas. Affûtage : **une** séance de qualité courte par semaine, la semaine du jour J comprise (rappel d'allure, au plus 3 jours avant) | § 3.2 (intensité maintenue) |
| Course dans le plan | Toute course confirmée de la semaine, autre que l'Objectif, tient lieu de sortie longue (sa distance, son D+) : aucune autre séance « Sortie longue » cette semaine-là. Le lendemain d'une course : aucune séance, ou un Décrassage seulement | Choix du module, validé le 29 nov. 2026 |
| Alternance | Quand la sortie longue de la semaine de charge d'avant a atteint SLpic, celle-ci descend à 80 % de SLpic (une semaine sur deux) | Choix du module, validé le 29 nov. 2026 |

**Revue et mise à jour** : à chaque revue (§ 6), la trajectoire se recalcule depuis la semaine en cours avec les séances faites (SL₀ et V₀ réels) ; une semaine manquée ne se rattrape pas, la progression repart de ce qui a été fait. Les semaines passées ne changent pas.

**Exemple** (illustration, pas une donnée d'essai) : trail de 33 km et 1 100 m de D+, 15 semaines (Développement, allègement en S3, S7, S11, affûtage S14 et S15), 3 sorties, terrain Montagne, SL₀ 18 km, V₀ 30 km. SLpic 26,5 km ; sorties longues 18,5 · 19,5 · 13,5 · 20,5 · 21 · 22 · 15 · 23 · 23,5 · 24,5 · 17 · 25,5 · **26,5** (S13, 880 m D+) · 13 · course ; volume de 33 km (S1) à 53 km (S13), puis 26,5 et 18,5 km.

### 4.2 Construction des séances (20 décembre 2026, construit)

**Pourquoi.** La trajectoire (§ 4.1) chiffre le volume, la sortie longue et le D+ ; le **contenu** des séances de qualité était laissé à l'IA (« une à deux séances de qualité par semaine »). Ce paragraphe fixe, par des règles : la répartition des intensités, les familles de séances, leur dose et leur progression, selon la phase et le format. L'IA les reçoit en consignes ; les garde-fous vérifient ce qui est vérifiable.

**Sources** (recherche du 20 décembre 2026 ; lues par les résultats de recherche, les sites n'étant pas accessibles depuis la session : **pages entières à relire**, comme pour les durées minimum du § 5.0) :

| Règle | Valeur retenue | Source |
|---|---|---|
| Répartition des intensités | Environ **80 % du temps de course en facile**, le reste au seuil et au-dessus | [Muñoz et al., 2014](https://pubmed.ncbi.nlm.nih.gov/23752040/) (30 coureurs amateurs, 10 semaines, 77 / 3 / 20 contre 46 / 35 / 19 : 10 km amélioré de 5,0 % contre 3,6 %, écart non significatif) ; [revue de 2018](https://pubmed.ncbi.nlm.nih.gov/29182410/) (pyramidal et polarisé plus efficaces que le « tout seuil ») ; [Rosenblat, 2019](https://pubmed.ncbi.nlm.nih.gov/29863593/) (méta-analyse, polarisé meilleur que seuil, 3 essais) |
| Glissement au fil de la préparation | **Pyramidal** d'abord (plus de seuil que de VMA), **polarisé** à l'approche de la course (moins de seuil, plus de VMA et d'allure de course) | [Essai de 16 semaines, 2022](https://pubmed.ncbi.nlm.nih.gov/34792817/) (coureurs entraînés : passer du pyramidal au polarisé maximise le gain) ; [revue de 2022 sur les coureurs de haut niveau](https://pubmed.ncbi.nlm.nih.gov/35418513/) (pyramidal, polarisé avant les compétitions ; marathon plus pyramidal) ; [Oliveira et al., 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11329428/) (17 études : polarisé meilleur pour la VO2 pic, pas démontré pour la performance) |
| Seuil (tempo compris) | Une seule notion : effort « soutenu mais tenable », environ l'allure semi, 7 sur 10 ; en continu (20 à 40 min) ou en blocs | [RunnersConnect](https://runnersconnect.net/tempo-intervals/), [Active](https://www.active.com/running/Articles/What-Are-Threshold-and-Tempo-Runs), [Nike](https://www.nike.com/a/tempo-running-workout-benefits) (les entraîneurs emploient les deux mots pour la même séance) |
| Dose de seuil par séance | Au plus **10 % du volume de la semaine**, 60 min au plus | Daniels, *Daniels' Running Formula* (via des notes de lecture ; livre à vérifier) |
| Dose de VMA par séance | Au plus **8 % du volume de la semaine** et 10 km ; répétitions de 5 min au plus, récupération égale | Site VDOT de Daniels (via la recherche) ; [fiche d'entraînement reprenant Daniels](https://www.logan.org/wp-content/uploads/2023/10/CEPLIndividualizedRunningRecommendations3.27.17.pdf) |
| Vitesse (répétitions courtes) | Au plus 5 % du volume et 8 km | Daniels (via des notes de lecture) |
| Lignes droites | 4 de 20 à 30 s au début, une de plus par semaine jusqu'à 6 à 8 ; 60 à 90 s de récupération ; en fin d'endurance | [Coros](https://coros.com/stories/coros-coaches/the-benefits-of-strides), [RunnersConnect](https://runnersconnect.net/how-to-do-strides/) |
| Côtes | Courtes : 30 à 90 s sur 6 à 15 %, effort de 5 km (VMA) ; longues : effort de seuil ; 1 à 2 séances par semaine en trail ; jamais deux jours durs de suite | [iRunFar](https://www.irunfar.com/sprint-based-hill-and-predictor-workouts-for-ultramarathon-training), [TrainingPeaks](https://trainingpeaks.com/blog/how-to-get-better-at-running-uphill) |
| Marathon | Endurance et seuil d'abord, puis VMA et courses de préparation, puis affûtage | Pfitzinger, *Advanced Marathoning* ([revue de la 4e édition](https://www.roadtrailrun.com/2025/12/roadtrailread-book-review-advanced.html)) |
| Allure de course dans la sortie longue | Blocs de 95 à 105 % de l'allure visée, en fin de préparation | Canova (résumés secondaires, peu sûrs : [RunnersConnect](https://runnersconnect.net/special-block-training/)) |

Seules la répartition et le glissement reposent sur des études ; doses et progression viennent d'entraîneurs (Daniels surtout) ou sont des choix du module.

**Familles de séances** : les noms existants, **aucun nouveau type** (ni nouvelle couleur) :

| Type | Ce qu'il couvre | Exemples de libellé |
|---|---|---|
| Endurance | Facile ; avec ou sans lignes droites | « Endurance : 6 lignes droites » |
| Sortie longue | Facile ; en fin de préparation route, avec des blocs d'allure de course (elle compte alors comme séance de qualité) | « Sortie longue : 2 x 5 km allure marathon » |
| Seuil | Seuil et tempo, en continu ou en blocs ; l'allure semi | « Seuil : 3 x 10 min », « Seuil : 25 min allure semi » |
| Fractionné | VMA, fartlek, allure 5 et 10 km, vitesse | « Fractionné : 6 x 3 min », « Fractionné : fartlek 8 x 1 min » |
| Côtes | Courtes (VMA) ou longues (seuil) | « Côtes : 10 x 45 s », « Côtes : 4 x 4 min » |

L'**allure de course** (« allure spécifique ») est un détail du libellé (Seuil, Fractionné ou Sortie longue), pas un type. Le mot « tempo » n'est pas employé : c'est **Seuil** (glossaire).

**Par phase et par format** (la séance de qualité de chaque semaine ; avec 3 sorties ou moins, **une seule**, la sortie longue restant facile, sauf ses blocs d'allure, qui comptent alors comme la qualité de la semaine) :

| Phase | Route 5 et 10 km | Semi, 20 km | Marathon | Trail court | Trail long, ultra |
|---|---|---|---|---|---|
| Base | Endurance avec lignes droites ; une qualité courte : fartlek ou côtes courtes (§ 4.1) | idem | idem | Côtes courtes | Côtes courtes, sortie longue en terrain varié |
| Développement, 1re moitié | Seuil ; Fractionné VMA | Seuil ; Fractionné | Seuil ; sortie longue facile | Côtes longues ; Seuil | Côtes longues ; sortie longue avec D+ |
| Développement, 2e moitié | Fractionné à allure 5 ou 10 km ; un Seuil court | Seuil à allure semi ; Fractionné | Sortie longue avec blocs d'allure marathon ; Seuil | Côtes courtes ; Seuil en côte | Sortie longue spécifique (D+, descentes, marche active en montée) ; Côtes longues |
| Allègement | Une qualité, aux deux tiers de la dose de la semaine d'avant | idem | idem | idem | idem |
| Affûtage | Une qualité courte : rappel d'allure de course (3 à 5 x 1 km), au plus tard 3 jours avant (§ 4.1) | idem | idem | Côtes courtes, peu nombreuses | idem |
| Entretien, maintien (§ 2.1) | Alterner Fractionné, Seuil, Côtes | Alterner Seuil, Fractionné | Alterner Seuil, sortie longue avec fin soutenue | Côtes une semaine sur deux | idem |

- **Deux qualités** (4 sorties ou plus, Développement) : jamais deux jours de suite ; la seconde est l'autre famille de la case.
- **Débutant** : pas de Fractionné VMA en première moitié de développement (fartlek, côtes courtes, Seuil en blocs courts) ; une seule qualité par semaine. **Expert** : deux qualités dès 4 sorties, Base comprise.

**Dose et progression** (choix du module, sous les plafonds ci-dessus) :

| Famille | Première séance | Progression par semaine de charge | Plafond |
|---|---|---|---|
| Seuil | 2 x 8 min (Débutant : 3 x 5 min) | + 5 min de temps au seuil | 10 % du volume, 60 min ; jusqu'à 40 min en route, 30 min en trail |
| Fractionné VMA | 5 x 2 min (Débutant : 8 x 1 min) | + 1 répétition, ou des répétitions plus longues (jusqu'à 5 min) | 8 % du volume, 10 km |
| Lignes droites | 4 x 20 s | + 1 | 8 |
| Côtes courtes | 6 x 30 s | + 1 à 2 répétitions | 12 x 60 s |
| Côtes longues | 3 x 3 min | + 1 répétition ou + 1 min | 5 x 5 min, 10 % du volume |
| Blocs d'allure marathon | 2 x 3 km | + 2 km au total | 16 km au total, la moitié de la sortie longue |

- **Plancher** : 15 min de seuil et 8 min de VMA sont toujours possibles, même quand 10 % ou 8 % d'un petit volume donneraient moins (sinon la séance perd son sens). Choix du module.
- **Après un Allègement** : on reprend au niveau de la dernière semaine de charge, pas en dessous.
- **Allures** : tirées du repère d'allure (VMA, ou temps converti par Riegel comme dans [Mes stats](module-stats-specification.md), § 3.2) : Seuil vers l'allure semi, VMA vers l'allure 5 km, allure de course = temps visé (écran 6 bis) ou estimé. Sans repère : l'effort (échelle du § 5.5 : 7 sur 10 au seuil, 9 sur 10 en VMA). Les zones cardiaques : § 5.7.

**Garde-fous ajoutés** (§ 6) :

- au plus **une** séance modérée ou intense par semaine avec 3 sorties ou moins, deux sinon (Débutant : une) ; Base : une (Expert : deux) ;
- jamais deux séances modérées ou intenses **deux jours de suite** ; la règle ne vise qu'une paire dont l'un des jours au moins porte une séance dure **proposée** : deux séances qui restent (faites, passées, gardées) collées l'une à l'autre ne refusent rien, l'IA n'y peut rien (bilan du 27 décembre 2026 : deux Côtes passées, les 23 et 24 décembre, refusaient chaque mise à jour) ;
- la réponse de l'IA donne, pour chaque Seuil, Fractionné ou Côtes, la **distance de travail** (`km_travail` : la somme des répétitions, sans échauffement ni récupération) : Seuil et côtes longues au plus 10 % du volume visé de la semaine, Fractionné et côtes courtes au plus 8 % (et 10 km), avec le plancher (3 km de seuil, 2 km de VMA).

### 4.3 Une semaine bâtie à partir des séances (21 décembre 2026, construit)

**Pourquoi.** La trajectoire (§ 4.1) part des kilomètres : un volume, une sortie longue, puis l'IA répartit le reste. Un coureur au volume récent bas reçoit des séances trop courtes (2 ou 3 km) ; les minimums de 30 et 20 min du § 4.1 n'y répondent qu'en partie. Les plans publiés partent des séances : chacune a une durée qui a un sens, et le volume de la semaine en est la somme. Une fois construit, ce paragraphe remplace deux règles du § 4.1 : « Volume d'une semaine de charge » (la part de la sortie longue) et « 30 min au moins par séance ». La sortie longue, l'allègement, l'affûtage, les trois quarts et les garde-fous restent.

**Durée d'une séance**, selon le niveau. Choix du module ; repères : 40 à 60 min d'endurance dans les plans de deux applications de course comparés le 21 décembre 2026 ; à confronter à Koop et Daniels.

| Niveau | Endurance : minimum · départ · maximum | Séance de qualité, échauffement et retour au calme compris : minimum |
|---|---|---|
| Débutant | 20 · 30 · 45 min | 30 min |
| Intermédiaire | 30 · 40 · 60 min | 40 min |
| Confirmé | 40 · 45 · 75 min | 45 min |
| Expert | 45 · 50 · 90 min | 50 min |

Le Décrassage (20 à 30 min) n'entre pas dans ces règles.

**Une semaine de charge** (Base, Développement, Entretien) se construit dans l'ordre :

1. **La sortie longue** : celle de la trajectoire (§ 4.1) ; en trail, une durée (plus bas).
2. **Les séances de qualité** : leur nombre et leur dose (§ 4.2) ; chacune dure son travail plus 25 min (15 min d'échauffement, 10 de retour au calme), et au moins le minimum du niveau.
3. **Les endurances** : les autres séances du profil. Chacune prend sa durée de départ la première semaine (selon l'engagement, plus bas), puis 5 min de plus par semaine de charge, jusqu'au maximum du niveau. Elle ne dépasse jamais le temps disponible en semaine (§ 5.0 bis).
4. **Le volume** : la somme des séances. Les durées se convertissent à la vitesse d'endurance, la qualité comprise ; en trail, la sortie longue compte pour sa distance estimée.
5. **La hausse bornée** : ce volume ne dépasse pas la borne de l'engagement (plus bas) : 110 % de la semaine de charge d'avant pour Équilibré (de V₀ pour la première semaine), 120 % tant qu'il reste sous le plus gros volume tenu sur 12 mois (§ 5.0 bis). Au-delà de la borne, les endurances raccourcissent, de leur durée vers leur minimum. Si c'est encore trop, **une endurance est retirée** : mieux vaut moins de séances que des séances trop courtes. Puis une autre, s'il le faut, jusqu'à ne garder que la sortie longue et une qualité. Le jour retiré reste libre, et la recommandation du bloc le dit (« Deux séances cette semaine : ton volume récent est bas. »).
6. **Les planchers** : la sortie longue, une qualité et les trois quarts (§ 4.1) passent avant la hausse bornée. Quand les trois quarts manquent, une endurance retirée revient, à son minimum.

**L'engagement** (Mon profil, § 5.0 bis, n° Q10) règle la **quantité** : nombre de séances, durées, vitesse de hausse. Le but règle le **contenu** (§ 5.0 bis). Choix du module, à confronter plus tard à Koop et Daniels.

| | En douceur | Équilibré (par défaut) | Engagé |
|---|---|---|---|
| Hausse bornée d'une semaine de charge à l'autre | 110 % | 110 % ; 120 % sous le plus gros volume des 12 mois | 115 % ; 120 % sous le plus gros volume des 12 mois |
| Durée des endurances au départ | Le minimum du niveau | Le départ du niveau | Le départ du niveau + 10 min, sans dépasser le maximum |
| Volume récent bas | Moins de séances (point 5) | Moins de séances (point 5) | Toutes les séances déclarées, à leur minimum : elles entrent dans les planchers (point 6) |
| Séances de qualité | Une par semaine | Les règles du § 4.2 | Deux dès 4 séances, en Base aussi |
| **Sortie longue** | **110 % de la plus longue séance des 30 jours d'avant, pour tous** (§ 3.2 : la seule règle appuyée par une étude ; hors du curseur) | idem | idem |

- **Débutant** : Engagé reste possible, avec la hausse et les qualités d'Équilibré ; seule la durée de départ change.
- **Blessure en cours** : le plan passe En douceur d'office, et la recommandation du bloc le dit (« Blessure en cours : plan En douceur jusqu'à ta guérison. ») ; le choix de Mon profil revient quand la blessure est guérie.
- **Changement de cran** : c'est un changement de Mon profil ; Mon plan propose de se mettre à jour (§ 6, « Mise à jour »).
- **Le temps disponible** plafonne tous les crans, Engagé compris.

**Les autres semaines** :

- **Allègement** : chaque séance de la semaine de charge d'avant passe à 70 % de sa durée, sans descendre sous son minimum. Une endurance n'est retirée que si la semaine dépasse encore 110 % de sa cible (70 % de la semaine de charge d'avant).
- **Affûtage** : le nombre de séances est gardé (fréquence maintenue, § 3.2), chacune au moins à son minimum. La sortie longue y vaut 50 % du plus petit de la visée et de la dernière sortie longue de charge : elle ne dépasse jamais celle-ci.

**Le temps disponible** (§ 5.0 bis) :

- Une séance en semaine ne dure jamais plus que la durée déclarée. Le jour de la sortie longue n'est pas concerné.
- La sortie longue ne dure jamais plus que sa durée déclarée. C'est un plafond de durée de plus, à côté de celui du format (§ 4.1) : le plus petit des deux s'applique.
- Quand ce plafond empêche d'atteindre la sortie longue visée, le récapitulatif le dit (§ 5.0 bis, n° Q9).

**En trail, la sortie longue est une durée.** Cela vaut pour le Trail court, le Trail long et l'Ultra-trail. La sortie longue y est prévue et vérifiée en durée, avec son D+ ; sa distance n'est qu'une estimation (« environ 18 km »), car en trail l'allure dépend de la pente et du sol. Sur route, rien ne change : la sortie longue reste en km.

- **SL₀** : la plus longue séance des 30 derniers jours, **en durée**. La déclaration (§ 4.1, milieu de la tranche) est déjà une durée.
- **Sortie longue visée** : 80 % de la course en km-effort (distance + D+ ÷ 100), à la vitesse d'endurance du coureur. Elle reste sous le plafond du format et sous le temps disponible. Choix du module ; Koop raisonne en durée, à confronter. Exemple : un trail de 33 km et 1 189 m de D+ fait 44,9 km-effort ; 80 % font 35,9 km, soit 3 h 35 à 10 km/h : un Trail long les garde (plafond de 4 h), un Trail court s'arrête à 3 h.
- **Progression** : les règles du § 4.1 (110 %, progression linéaire, alternance, allègement à 70 %) s'appliquent aux durées. Les durées s'arrondissent à la minute inférieure.
- **Distance estimée** : le km-effort de la durée (durée × vitesse d'endurance), ramené au terrain : km-effort ÷ (1 + densité de D+ de la course × facteur du § 4.1 ÷ 100).
- **D+** : la règle du § 4.1, sur la distance estimée.
- **Garde-fous** : en trail, la sortie longue se compare en durée (− 15 % / + 5 % de la visée). Les 110 % de la plus longue séance des 30 jours d'avant se comptent aussi en durée.
- **Envoi à l'IA** : « sortie longue : 2 h 15, 600 m D+ (environ 18 km) ».

**L'IA reçoit** la semaine toute faite : pour chaque séance, son rôle (sortie longue, qualité, endurance) et sa durée. Les garde-fous vérifient les durées, en plus du volume. Une endurance plus courte que le minimum de son niveau est refusée ; le Décrassage fait exception.

### 4.4 Test d'évaluation (21 décembre 2026, construit)

**Pourquoi.** Sans repère d'allure (« Je ne sais pas »), les allures se donnent à l'effort (§ 4.2). Le plan ne peut alors ni chiffrer le seuil ou la VMA, ni estimer un temps. Un test la première semaine donne ce repère.

- **Quand** : le repère d'allure est « Je ne sais pas », au premier bloc du plan (course ou maintien). Le test se place la première semaine de charge sans récupération ni blessure en cours. Jamais en affûtage, ni la semaine d'une course.
- **Quoi** : un **test de 6 min** (demi-Cooper), sur un terrain plat (piste ou route) :
  - 15 à 20 min d'endurance et quelques lignes droites ;
  - 6 min à l'allure la plus rapide que tu peux tenir d'un bout à l'autre ;
  - 10 min de retour au calme.

  Son type est **Fractionné**, son libellé « Fractionné : test de 6 min ». Il tient lieu de la séance de qualité de la semaine. VMA (km/h) = la distance des 6 min (m) ÷ 100 : méthode courante, à sourcer.
- **Résultat** :
  - La fenêtre de la séance faite (§ 5.5) a une ligne de plus : « Distance en 6 min » (m, de 600 à 3 000).
  - Enregistrer range la VMA dans Mon profil : repère d'allure « VMA », avec la valeur calculée. La fenêtre le dit : « VMA de 14,2 km/h enregistrée dans Mon profil. »
  - Le profil a changé : le plan se met à jour (§ 6, « Mise à jour »), et les allures suivent.
- **Test pas fait** : la revue suivante le propose encore une fois. Ensuite, plus rien : les allures restent à l'effort.
- **Garde-fou** : au premier bloc, la semaine du test porte un seul « test de 6 min », de type Fractionné, sans séance modérée ou intense la veille.
- **Envoi à l'IA** : la semaine du test porte « test » (le libellé et la consigne), qu'elle ait une trajectoire ou non (une semaine d'Entretien avant la préparation n'en a pas).

## 5. Page Mon plan

Une page à part, `preparation.html`, titrée et nommée au menu **Mon plan** (clé des préférences : « Préparation »). Son onglet se coche dans les Préférences, comme Nutrition : le menu par défaut garde cinq onglets, qui tiennent sur un téléphone. Tant qu'elle n'est pas au menu, la page En un coup d'œil la propose dans le bloc « Pour aller plus loin » (bouton « Ajouter au menu », [spécification générale](specification-generale.md), § 6).

### 5.0 Construire mon plan (parcours, 17 novembre 2026)

Sans Objectif à venir, la page Mon plan **est** le parcours ; avec un Objectif, le bouton **« + Objectif »** le relance (la croix ramène au plan). Il occupe la page elle-même, sur toute sa largeur, dans le cadre du plan (pas de feuille par-dessus), et reprend les écrans de question de Mon profil (§ 5.2 : libellé, une ligne par choix, coche Accent) : aucun style nouveau. Absent du site partagé.

```
(P1) (‹)  ━━━━━━━━━━━━──────────  (×)        progression fine
(P2) TA COURSE                                  question en libellé
(P3) …contenu de l'écran…
(P4)                              [Continuer]   seulement sur les écrans à plusieurs saisies
```

| N° | Élément | Contenu |
|---|---|---|
| P1 | Barre | « ‹ » (écran précédent ; absent sur le premier), la progression (filet Accent sur fond discret, part des écrans du parcours), la croix (absente sans Objectif à venir : la page n'a rien d'autre) |
| P2 | Question | Libellé de la feuille (comme M5) ; aucune phrase d'aide (sauf l'écran 1), aucun « ? » |
| P3 | Choix | Les lignes du profil (M6) ; une seconde ligne en Texte discret quand le choix se décrit ; la tuile choisie cerclée d'Accent (design § 1) |
| P4 | Continuer | `mrt-btn is-principal`, en bas à droite ; seulement sur les écrans à plusieurs saisies |

Un choix unique enregistre la réponse (dans Mon profil pour les questions du coureur) et passe aussitôt à l'écran suivant. Les questions du profil **déjà répondues sont sautées** ; le récapitulatif (9) ramène à chacune. La croix garde ce qui est enregistré ; le rôle et la durée ne s'écrivent qu'à « Construire mon plan ». Entrée dans un champ vaut « Continuer ».

**Depuis les Premiers pas** ([spécification générale](specification-generale.md), § 5 bis) : les mêmes écrans, un par un (niveau, blessures, volume, repère d'allure, semaine, but, début), sans la barre P1. La course, le but et le début choisis attendent dans l'onglet : Mon plan s'ouvre sur le récapitulatif, ou sur le premier écran sans réponse. L'engagement reste Équilibré ; rien n'est construit avant « Construire mon plan avec l'IA ».

| Écran | Question | Contenu |
|---|---|---|
| 1 | Ton plan | Sous le titre, en Texte discret, ce qu'on obtient : « Tes semaines jusqu'à ta course, séance par séance. » ; puis « Quel est ton objectif ? » (seules phrases d'aide du parcours) ; deux lignes : « **Une course ou un trail** » (dessous : « Préparer une course de ta saison. ») et « **Me maintenir en forme** » (dessous : « Garder ton niveau, sans course visée. ») ; Me maintenir en forme mène à l'écran 1 bis, puis aux écrans 3 à 7 et au récapitulatif (ni 2, ni 6 bis, ni 8) |
| 1 bis | Ta distance | Maintien seulement (§ 2.1). Trois lignes : « **Courte · 5 à 10 km** » (« Recommandée » en Accent ; dessous : « Pour reprendre, ou courir 10 km à l'aise. »), « **Moyenne · 11 à 21 km** » (« Pour tenir un semi. »), « **Longue · 22 à 42 km** » (« Pour garder tes longues distances. ») |
| 2 | Ta course | « + Course » en tête (la fiche du site, Confirmée ; enregistrée, elle est choisie et le parcours continue) ; pastilles **Confirmées** (par défaut : confirmées à venir) et **Toutes** (plus les options et les Repérées), choisi d'office s'il n'y a aucune confirmée ; aucune course à venir : « Aucune course à venir. Ajoute celle que tu veux préparer. » et « + Course », sans pastilles ; une ligne par course à venir : nom (600), dessous « dim. 7 mars 2027 · 45 km · 2 100 m D+ » ; une course dont seul le mois est connu : « date à préciser » ; la toucher ouvre sa fiche pour préciser la date, puis le parcours continue avec elle ; le rôle actuel « Objectif » à droite s'il l'est. Choisir une Repérée ou une option la passera Confirmée |
| 2 bis | Deux Objectifs se chevauchent | Seulement en cas de chevauchement (§ 2). Sans libellé : « ⚠ Attention : deux Objectifs se chevauchent » (Alerte, 600). Deux colonnes (une seule sur téléphone) : à gauche la carte de l'Objectif en cours (cadre Accent, « Objectif en cours »), à droite celle de la course choisie (« Nouvel Objectif ») ; chaque carte reprend celle de la page Courses : rôle et date complète, nom complet (et parcours), lieu et format, Distance avec le D+ ; sans lien ni inscription. Sous chacune, un bouton à contour Accent (`mrt-btn is-actif` : un seul bouton plein par écran, design § 1) : « Garder l'Objectif en cours », « Remplacer l'Objectif en cours » ; dessous, en Texte discret, ce que devient l'autre (« Trail des Crêtes devient Plaisir »). « Garder » range aussitôt le rôle de la course choisie et ramène au plan |
| 3 | Ton niveau | Débutant (« Tu cours depuis peu, jusqu'à 10 km. ») · Intermédiaire (« Tu cours chaque semaine, jusqu'au semi ou à un trail court. ») · Confirmé (« Marathon ou trails de plus de 40 km, entraînement suivi. ») · Expert (« Entraînement structuré depuis des années, tu vises la performance. ») |
| 4 | Tes blessures | **Points fragiles et blessures passées** (texte libre, 300 caractères au plus, facultatif : « tendinite d'Achille en 2024, genou droit sensible » ; l'IA prend des précautions) et **« Blessé en ce moment ? »** (pastilles Non, choisi d'office, et Oui) ; Oui ouvre « Quoi et où ? » (la blessure en cours : séances faciles seulement), obligatoire alors (« Décris la blessure, ou réponds « Non ». ») ; pas de date à saisir : celle du jour (gardée si la blessure ne change pas, modifiable dans Mon profil) ; « Continuer » |
| 5 | Ton volume actuel | Distance moyenne par semaine, Plus longue séance récente et Plus gros volume sur 12 mois, en pastilles (tranches du § 5.2) ; trois questions sur l'écran : pas de passage automatique, « Continuer » en bas à droite, grisé tant qu'il manque une réponse ; à sa gauche, ce qui manque : « À choisir : distance moyenne, plus gros volume », jusqu'à la dernière réponse (depuis le récapitulatif, il range et y ramène) |
| 6 | Repère d'allure | VMA · 5 km · 10 km · Semi · Marathon · Je ne sais pas ; le champ (« h:mm:ss ») ; un résultat du Palmarès de moins de 12 mois sur ces distances, prérempli ; dessous : « Ton niveau d'aujourd'hui, pas un ancien record. » ; « Continuer » |
| 6 bis | Ton but | Proposé pour tous les formats, route et trail (§ 5.0 bis). « **Finir** » (dessous : « Arriver au bout, à ton rythme. ») et « **Viser un temps** » (dessous : « Tes allures suivent le temps que tu vises. ») : le champ (« h:mm:ss »), prérempli par le temps estimé (Riegel, d'après le repère d'allure ; en trail, sur le km-effort), dessous en Texte discret « Estimé d'après 10 km en 00:45:30 : 01:40:12. » ; plus de 5 % plus rapide que l'estimé : « Temps ambitieux : les allures suivront ce temps. » (Texte discret, rien de bloqué) ; « Continuer ». Le temps visé sert à l'allure de course des séances (§ 4.2) |
| 7 | Ta semaine | L'écran de Mon profil, section Course seulement (« Séances maximum par semaine » : l'IA en propose au plus autant) (le renforcement viendra à l'étape « ajouter le renforcement ») ; « Continuer » à la place d'Annuler et Enregistrer ; moins de jours possibles que de séances : « Choisis au moins N jours. » ; au moins une séance |
| 8 | Début | Une tuile par départ : « **Plan de 16 semaines** » (« Recommandée » en Accent pour la durée conseillée), dessous la date seule, « à partir du lun. 16 nov. 2026 », rien de plus ; un départ dès le lundi qui vient quand il allonge le plan (« Plan de 19 semaines », à partir du lun. 26 oct. 2026) ; course trop proche : ce seul départ, plus court ; un Objectif juste avant : le départ au lundi qui suit sa récupération ; « **Personnaliser** » (« Régler les phases semaine par semaine » : la fenêtre « Régler les phases », une fois le plan construit). Sous la durée minimum du format, à la suite de la date : « plan court, 12 semaines au minimum ». Toujours un lundi, jamais en cours de semaine |
| 9 | Récapitulatif | Le nom de la course en titre, dessous « dim. 7 mars 2027 · 16 semaines · 45 km » ; une ligne par réponse (Niveau, Blessures, Volume, Repère d'allure, Ta semaine, Début), chacune ramène à son écran ; **« Construire mon plan avec l'IA »** (grisé pendant l'attente, la phrase au-dessus au téléphone) ; Me maintenir en forme : « Me maintenir en forme » en titre, dessous « Courte · 5 à 10 km · à partir du lun. 21 déc. 2026 » (le lundi qui vient, ou celui de la semaine en cours si c'est aujourd'hui), la ligne Distance en tête ; Viser un temps : une ligne But (« 01:40:00 ») |

**Durée minimum d'un plan** (19 novembre 2026, à vérifier sur les pages entières : seuls les extraits des recherches ont été lus) : le bas des fourchettes publiées pour un coureur qui court déjà régulièrement. Sous le minimum, le plan se construit quand même (la course a lieu), signalé à l'écran Début et dans la carte de l'Objectif (§ 5.1, n° 1).

| Format | Minimum | Sources (extraits) |
|---|---|---|
| 5 km | 4 semaines | [Trainingplan.dev](https://www.trainingplan.dev/tools/training-plan-length-calculator) (coureur expérimenté, objectif de finir ; valeur peu établie) |
| 10 km | 6 | [Campus Coach](https://www.campus.coach/blog/combien-de-temps-dure-un-programme-d-entrainement-pour-un-semi-marathon), Trainingplan.dev |
| 20 km | 8 | [Salomon](https://www.salomon.com/fr-fr/sg/a/20k-training-plan), [plan des 20 km de Paris](https://harmonie-mutuelle.20kmparis.com/wp-content/uploads/2023/08/plan-entrainement-20km.pdf) |
| Semi-marathon | 8 | [Marathon Handbook](https://marathonhandbook.com/how-long-does-it-take-to-train-for-a-half-marathon/) (après des 10 km), [Campus Coach](https://www.campus.coach/blog/plan-entrainement-8-semaines-preparer-semi-marathon) |
| Marathon | 12 | [Campus Coach](https://www.campus.coach/blog/preparation-marathon-en-12-semaines-les-pour-et-les-contre) (coureur régulier depuis six mois) |
| Ultra-marathon, 100 km | 12 | [Raidlight](https://raidlight.com/en/blogs/conseils-guides-plans-entrainement/plan-dentrainement-de-12-semaines-pour-un-ultra-trail), [Campus Coach](https://www.campus.coach/blog/bases-plan-entrainement-trail-100-km) |
| Trail court | 8 | [Salomon](https://www.salomon.com/fr-fr/sg/a/20k-training-plan) (trail de 20 km), [Campus Coach](https://www.campus.coach/blog/comment-preparer-un-10-km-trail) |
| Trail long | 12 | [Campus Coach](https://www.campus.coach/blog/trail-de-80-km-plan-d-entrainement) (12 à 20 semaines) |
| Ultra-trail | 12 | [Raidlight](https://raidlight.com/en/blogs/conseils-guides-plans-entrainement/plan-dentrainement-de-12-semaines-pour-un-ultra-trail) |

Les autres formats n'ont pas de minimum publié trouvé : pas de signal.

**Construire mon plan** : la course prend le rôle Objectif (Confirmée si elle ne l'était pas) ; l'autre course d'un chevauchement prend son rôle ; la durée choisie s'écrit sur l'Objectif (`prepa_semaines`, vide pour la durée conseillée) ; l'IA propose aussitôt le premier bloc, écrit d'office (compte pour une proposition du mois ; profil incomplet ou plus de proposition : le plan s'affiche sans, avec le message habituel) ; pendant ce temps le récapitulatif reste à l'écran, à gauche du bouton grisé, les trois traits de l'attente ([design](design.md), § 1), puis « MyRunTools prépare tes séances avec l'IA… » et les traits ; puis la vue d'ensemble (§ 5.1), séances comprises. « Personnaliser » ouvre « Régler les phases » ; une fois enregistrées, l'IA propose les séances.

**Mon profil changé, le plan construit** : les phases ne bougent pas (elles ne dépendent que des courses et de la durée) ; les séances déjà acceptées non plus ; seules la prochaine proposition et les conseils de déplacement tiennent compte du profil. Le profil reste modifiable partout (une seule source). Deux signaux, rien de bloqué :

- **Mon plan** : quand Mon profil (niveau, volume, repère d'allure, ma semaine, santé…) a changé après la dernière proposition, Mon plan **propose de se mettre à jour** (§ 5.1 bis, n° 43), à l'arrivée ou à la fermeture de la feuille Mon profil si elle s'ouvre depuis Mon plan.
- **Mon profil** (page et feuille) : après un tel changement, tant qu'un Objectif est à venir, en tête de la liste : « Mon plan : refais la proposition pour en tenir compte. »

**Objectif principal** (« Cap sur » de l'en-tête, course mise en avant dans Saison) : par défaut le **dernier Objectif à venir** (le plus lointain) ; sans Objectif, la course à venir la plus lointaine. Les Préférences proposent le défaut puis **toute course à venir** (20 novembre 2026 : Saison s'utilise sans Mon plan ; le rôle reste une notion de Mon plan).

**Rôle Objectif** : il ne se donne plus que dans Mon plan (parcours) ; la fiche d'une course ne le propose plus (un Objectif y est affiché, sans choix), Préparatoire et Plaisir y restent en attendant l'étape « ajouter une course préparatoire ».

### 5.0 bis Questions ajoutées au parcours (21 décembre 2026, construit)

Un écran s'ajoute, 3 bis (l'engagement), et trois changent : 5 (une question de plus), 6 bis (pour tous les formats) et 7 (le temps disponible). Ce sont les écrans du parcours (P1 à P4, § 5.0) ; aucun style nouveau. Dans Mon profil, l'engagement et le plus gros volume s'ajoutent à Mon niveau, le temps disponible à Ma semaine ([Mon profil](module-profil-specification.md), à mettre à jour à la construction).

**Écran 3 bis, Ton engagement** (après Ton niveau ; enregistré dans Mon profil, comme le niveau) :

```
(P2) TON ENGAGEMENT
(Q10) En douceur
      Moins de séances, une hausse lente.
      Équilibré                         Recommandée
      Le plan qui suit ton niveau.
      Engagé
      Plus de temps de course, une hausse plus rapide.
```

**Écran 5, Ton volume actuel** :

```
(P2) MON VOLUME ACTUEL
     Distance moyenne par semaine         (pastilles, § 5.2)
     Plus longue séance récente           (pastilles, § 5.2)
(Q7) Plus gros volume par semaine, sur 12 mois
     [Comme aujourd'hui] [40 à 60 km] [60 à 80 km] [Plus de 80 km]
(P4)                                       [Continuer]
```

**Écran 6 bis, Ton but** :

```
(P2) TON BUT
(Q1) Finir                                       ✓
     Arriver au bout, à ton rythme.
     Viser un temps
     Tes allures suivent le temps que tu vises.
(Q2) TON TEMPS VISÉ                   (Viser un temps seulement)
     [ 03:45:00 ]
(Q3) Estimé d'après 10 km en 00:45:30 : 03:43:36.
(P4)                                       [Continuer]
```

**Écran 7, Ta semaine** (section Course, après « Séances maximum par semaine ») :

```
(Q4) Durée max d'une séance en semaine
     [00:45:00] [01:00:00] [01:30:00] [Selon le plan]
(Q5) Durée max de la sortie longue
     [01:30:00] [02:00:00] [03:00:00] [04:00:00] [Selon le plan]
```

**Écran 9, Récapitulatif** :

```
     Niveau                 Intermédiaire · Engagé           ›
(Q6) But                    Viser un temps · 03:45:00        ›
     Ta semaine             3 séances · 01:00:00 · sortie longue 03:00:00   ›
(Q9) Sortie longue limitée à 03:00:00 par ton temps disponible (03:35:00 conseillées).
(Q11) Semaine 1 : 04:10:00 de course, environ 03:00:00 aujourd'hui.
```

| N° | Élément | Exemple | Place | Style |
|---|---|---|---|---|
| Q1 | Deux buts | Finir · Viser un temps, chacun avec sa ligne (ceux d'aujourd'hui) | Écran 6 bis, désormais posé pour tous les formats (route et trail) | Lignes du profil (M6), seconde ligne en Texte discret |
| Q2 | Temps visé | « 03:45:00 » (h:mm:ss) | Sous Viser un temps, seulement s'il est choisi ; « Continuer » apparaît alors | Champ du site |
| Q3 | Temps estimé | « Estimé d'après 10 km en 00:45:30 : 03:43:36. » | Sous le champ | Texte discret ; en trail, Riegel sur le km-effort (estimation grossière) ; sans repère d'allure, absent |
| Q4 | Durée max d'une séance en semaine | 00:45:00 · 01:00:00 · 01:30:00 · Selon le plan | Ma semaine, section Course | Pastilles ; Selon le plan par défaut : le plan décide (maximum du niveau) |
| Q5 | Durée max de la sortie longue | 01:30:00 · 02:00:00 · 03:00:00 · 04:00:00 · Selon le plan | Ma semaine, section Course | Pastilles ; Selon le plan par défaut : le plan décide (plafond du format, § 4.1) |
| Q6 | Ligne But | « Viser un temps · 03:45:00 », « Finir » | Récapitulatif ; ramène à l'écran 6 bis | Ligne du récapitulatif |
| Q7 | Plus gros volume sur 12 mois | Comme aujourd'hui · les tranches au-dessus de la distance moyenne | Écran 5, troisième question ; « Continuer » attend les trois réponses | Pastilles (tranches du § 5.2) |
| Q10 | Engagement | En douceur · Équilibré (« Recommandée » en Accent) · Engagé, chacun avec sa ligne | Écran 3 bis ; Mon profil, section Mon niveau ; au récapitulatif, sur la ligne Niveau (« Intermédiaire · Engagé ») | Lignes du profil (M6), seconde ligne en Texte discret |
| Q11 | Saut de départ | « Semaine 1 : 4 h 10 de course, environ 3 h aujourd'hui. » | Récapitulatif, sous la ligne Ma semaine, quand la première semaine dépasse de plus de 20 % la durée déclarée (moyenne et vitesse d'endurance) | Texte discret, rien de bloqué |
| Q9 | Temps disponible trop court | « Sortie longue limitée à 03:00:00 par ton temps disponible (03:35:00 conseillées). » | Récapitulatif, sous la ligne Ma semaine, seulement dans ce cas | Texte discret, rien de bloqué |

**Ce que change le but** (choix du module) :

| But | Effet sur le plan |
|---|---|
| Finir | Les familles du § 4.2 ; allure de course : le temps estimé ; pas de blocs d'allure de course dans la sortie longue. En trail, de la marche active en montée dans la sortie longue |
| Viser un temps | Allures : le temps visé. En seconde moitié du développement, des blocs dans la sortie longue : à l'allure de course sur route, à l'effort de course en côte en trail |

Le nombre de séances et leur durée ne dépendent pas du but, mais de l'engagement (§ 4.3). Un Objectif construit avant ce lot garde son but (temps visé ou non) : rien ne change.

**Le plus gros volume sur 12 mois** : la moyenne d'au moins 4 semaines, en tranche ; on retient le milieu de la tranche (§ 4.1). Il permet de revenir plus vite à un volume déjà tenu (hausse bornée à 120 %, § 4.3). La sortie longue n'en profite pas : elle reste à 110 % de la plus longue séance des 30 jours d'avant (§ 3.2).

**Autres sports** : pas de question. Aucune séance d'un autre sport (vélo compris) n'est proposée tant que le coureur ne l'a pas demandée.

### 5.1 Plan de page : la vue d'ensemble (19 novembre 2026)

Jeu d'essai, au 20 octobre 2026 (§ 10). Les numéros sont stables ; les éléments retirés gardent leur numéro (plus bas).

```
(1) ┌───────────────────────────────────────────────────────────────────┐
    │ Trail des Gorges · Le grand                               137 j   │
    │ dim. 7 mars 2027 · 45 km · 2 100 m D+                             │
    │ (26) Avant : Trail du Lac › Corrida de Noël ›                     │
    │ (25) [Réglages du plan ▾]                        (27) + Préparatoire │
    └───────────────────────────────────────────────────────────────────┘
(3) ┌══════╤──────┬──────┬──────┬──────┬──────┬──────┬──────┐(›)
    │19 oct│26 oct│2 nov │9 nov │16 nov│23 nov│30 nov│7 déc │
    │      │      │      │ ▲    │      │      │      │ ▲    │
    │      │      │      │ Lac  │      │      │      │ Cor. │   noms de course à la verticale
    │Entr. │Entr. │Entr. │Entr. │ Base │ Base │ Base │Allègement│ nom de phase dans une nuance foncée de sa couleur
    └══════╧──────┴──────┴──────┴──────┴──────┴──────┴──────┘
(9) ┃ ⚠ Lac : récupération jusqu'au ven. 4 déc., sur l'affûtage de Gorges          (s'il y en a)
    ┃ Ton profil a changé depuis la dernière proposition.                          (s'il y a lieu)
    ┃ MyRunTools : Entretien sur deux semaines…
(19) CETTE SEMAINE  (20) 2/4 séances · 18/32 km · 1 h 45/3 h 10              (22) Calendrier ›
```

Téléphone : même ordre ; la frise montre 4 semaines à la fois.

| N° | Élément | Contenu |
|---|---|---|
| 1 | Carte de l'Objectif | L'Objectif visé (le prochain), sans libellé « Objectif » : le nom de la course et du parcours (lien vers sa page), le compte à rebours commun à Ma saison (« 137 j », jours pleins jusqu'au départ) à droite sur la même ligne ; la date complète, la distance et le D+. Sous le minimum du format (§ 5.0, écran 8) : « Plan court : 8 semaines (12 au minimum) » |
| 26 | Courses de la préparation | Dans la carte, sous la date : « Avant : », puis un lien commun par Préparatoire et par Plaisir confirmées entre aujourd'hui et l'Objectif (« Nom › », date et rôle en infobulle ; un toucher ouvre sa feuille, 28) ; l'Objectif n'y est plus (c'est le titre) ; « + Préparatoire » en bouton secondaire, à droite de la barre d'outils sous la carte (25) (un ajout, comme « + Séance ») ; liens rapprochés (le « › » près du nom suivant) ; sans Préparatoire ni Plaisir, « + Préparatoire » seul |
| 25 | Réglages du plan | **Un seul bouton Menu « Réglages du plan ▾ »**, sur une barre d'outils sous les courses (26) : à gauche, « + Préparatoire » (27) à droite (design, § 1, « Barre d'outils ») ; il ouvre la liste, chaque réglage avec son picto : **Mon profil** (la feuille Mon profil : les réponses du parcours ; absent quand le bandeau invite déjà à « Compléter mon profil », un seul accès à la fois), **Changer d'Objectif** (le parcours, § 5.0), **Personnaliser** (la fenêtre « Régler les phases » : durée et phases semaine par semaine) ; absents du site partagé |
| 29 | Exporter | Dernière ligne du menu des réglages (25) ; sur le site partagé, le menu ne contient qu'elle : le plan, de la semaine en cours à celle de l'Objectif, en page à imprimer ou en PDF ([Calendrier](module-calendrier-specification.md), § 4.6) ; seul bouton sur le site partagé |
| 3 | Frise | Tout le plan, par semaine, de la semaine en cours (ou du début de la préparation, s'il est passé) à la fin de la dernière récupération : le lundi en **JJ/MM**, la course de la semaine (▲, par rôle ; une option en italique), la phase (fond de la phase) ; les semaines consécutives d'une même phase forment un seul bloc (un fond, le nom de la phase une fois), chaque semaine y gardant son lundi, sa course et son lien ; la semaine en cours cerclée d'Accent ; une case mène au Calendrier, sur sa semaine. La frise s'ouvre sur la semaine en cours ; « ‹ » et « › » font défiler de 4 semaines, seulement quand tout ne tient pas ; le nom de chaque course à la verticale, lu de bas en haut, entier (8 rem au plus), la case s'allongeant d'autant ; le nom de la phase dans une nuance foncée de sa couleur |
| 9 | Bandeau de MyRunTools | Toujours ouvert, sous la frise : les alertes (§ 3.4), la **préparatoire conseillée** (16 : « Préparatoire conseillée : un trail de 21 à 30 km, sur un terrain proche, du … au …. Ajouter », tant que sa fenêtre n'est pas passée et qu'aucune Préparatoire conseillée n'y est ; « Ajouter » ouvre l'ajout, la fenêtre d'abord), la recommandation de l'IA (deux phrases au plus) ; pendant un travail de l'IA, la phrase et les trois traits de l'attente à sa droite : « MyRunTools prépare tes séances avec l'IA… », « …met à jour ton plan avec l'IA… (bloc 2 sur 5) » ou « …révise tes prochaines semaines avec l'IA… » ; un profil incomplet : « Pour que MyRunTools propose tes séances : Compléter mon profil ». Ni « Refaire », ni compteur, ni message « a changé » : le plan se met à jour seul (§ 6) |
| 19, 20, 22 | Cette semaine | **Une seule ligne** (audit, lot 4a) : le libellé, le total fait sur prévu (« Aucune séance prévue » sinon), le lien « Calendrier › » à droite, vers la semaine en cours au Calendrier (`calendrier.html#semaines=…`). Mon plan est la page du plan, le Calendrier celle des séances : on y coche, ajoute et ouvre les séances ; les repères (Allégé, Repos) y sont sur la ligne du jour, la récupération sous le titre de la semaine |
| 30 | Guide | Lien commun en bas de la page, « Comment MyRunTools construit ton plan », vers le Guide (`guide.html#saison`) ; absent du site partagé (le Guide demande une connexion). Il remplace le rond « i » (19 déc. 2026) |

### 5.1 bis Plan de page : comprendre son plan (audit, lot 6b, 19 décembre 2026, construit)

**Le rôle de la page** : dire où l'on en est dans sa préparation, et pourquoi elle est construite ainsi. Ce que l'on fait cette semaine est le rôle de Mon calendrier ; Mon plan n'y renvoie que par un lien. Principes : simple, sobre, efficace, utile ; une seule voix (le bandeau), une seule mesure (la sortie longue), le détail au toucher. Il remplace le plan du § 5.1 (construit le 19 décembre 2026) ; les numéros du § 5.1 restent, les nouveaux éléments prennent la suite (31 à 36).

```
(1) Forez Trails L'Augerolloise                                    77 j
    dim. 7 mars 2027 · 32,8 km · 1 189 m D+
    (31) SEMAINE 6 SUR 15
    (26) Avant : Trail des 2 Baies ›
    (35) ✎  (36) ⋯                                     (27) + Préparatoire
(9) ┃ (43) Ton plan n'est plus à jour
    ┃      Ta saison a changé le 15 déc. À refaire : les 11 semaines à venir. Tes séances faites, …
    ┃      [ Mettre à jour mon plan avec l'IA ]   Plus tard
    ┃ ─────────────────────────────────────────────
    ┃ (41) Trail de la Vallée : récupération jusqu'au mar. 22 déc., séances faciles seulement.
    ┃ (32) Ta plus grosse sortie longue : 04:00:00, la semaine du 15 févr.
    ┃      Tu es parti de 02:38:00.
    ┃      (les alertes et la préparatoire conseillée, s'il y en a)
(3)  VOLUME (37) i                            max. 66 km-effort
     ▢ ▢ ▢ ┆▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▲
     ▓ █ ▓ ┆▓ ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢
     ━ ━ ━ ┆━ ━ ━ ━ ━ ━ ━ ━ ━   (trait de la phase)
           ┆ aujourd'hui      jour J
    (33) une barre par semaine, une brique par séance de course à pied, hauteur = ses km-effort ;
         couleur = type de séance (celle du Calendrier), sortie longue en bas ; faite en plein, prévue en contour
(34) Semaine touchée (sous le graphique) : sa phase et à quoi elle sert, sa sortie longue
     (prévue, faite), son D+, ses séances de qualité ; lien vers cette semaine dans Mon calendrier
(30) Comment MyRunTools construit ton plan
```

Téléphone : même ordre ; toutes les semaines de la préparation tiennent dans la largeur (pas de défilement de côté). ✎ et ⋯ prennent, dans la barre d'outils, la place de l'ancien menu « Réglages du plan ».

| N° | Élément | Contenu |
|---|---|---|
| 1 | Carte de l'Objectif | Le nom (lien vers sa page) et le compte à rebours à droite ; dessous, la date, la distance et le D+ |
| 31 | Place dans la préparation | « Semaine 6 sur 15 » (semaine en cours / semaines de la préparation) ; avant le début : « Début le lun. 4 janv. » |
| 26, 27 | Courses de la préparation, + Préparatoire | Les courses inchangées (§ 5.1) ; « + Préparatoire » en bouton principal, comme « + Course » de Ma saison (seul bouton principal de la page) |
| 9, 32 | Bandeau de MyRunTools | **La seule voix de la page.** En tête, ce que l'IA peut refaire (43), puis la récupération en cours (41) et le fil du plan en une phrase (32, tableau ci-dessous). Dessous, les alertes et la préparatoire conseillée |
| 41 | Récupération en cours | Du lendemain d'une course à la fin de sa récupération, quel que soit son rôle : « Trail de la Vallée : récupération jusqu'au mar. 22 déc., séances faciles seulement. » (le nom mène à la course) ; après un Objectif sans résultat : « … · Saisir ton résultat » |
| 3, 33 | Graphique « Volume » (24 décembre 2026, remplace celui de la sortie longue) | Du début de la préparation à l'Objectif, une barre par semaine, faite de **briques** : une par séance de course à pied de la semaine (du plan ou hors plan), sa hauteur en **km-effort** (distance + D+ ÷ 100, la même mesure sur route et en trail). Couleur : celle du type de séance au Calendrier (Sortie longue bleu, Seuil jaune, Fractionné rouge, Côtes violet, les autres neutres) ; la sortie longue en bas, les autres dans l'ordre des jours. **Faite** en plein, **prévue** en contour (une séance passée pas faite reste en contour). Une semaine à venir sans séance écrite : la trajectoire (§ 4.1), en contour, une brique pour la sortie longue et son D+, une pour le reste du volume. Les courses ne font pas de brique (▲ sous la barre). La phase : un trait de sa couleur sous la barre. Repères : « aujourd'hui » (filet pointillé) et le jour J (▲, avec les courses de la saison) |
| 34 | Détail d'une semaine | Au toucher d'une barre, ou en glissant le doigt sur le graphique (la semaine en cours d'office) : la phase et sa raison en une ligne (ci-dessous), le volume de la semaine (« Volume : 29 km-effort, dont 6 faits », « … prévus » à venir), la sortie longue prévue et faite, son D+ ; la semaine de l'Objectif : « Pas de sortie longue : c'est la semaine de ta course » ; une semaine touchée par une récupération : « Récupération jusqu'au mar. 22 déc. : séances faciles seulement. », et « Pas de sortie longue » si elle la prend toute (§ 3.3) ; lien « Voir la semaine › » vers Mon calendrier. **Sortie longue « faite »** (dans ce détail) : semaine en cours, seulement quand une séance atteint 85 % de la sortie longue prévue ou qu'une course est courue ; semaine finie, la plus longue séance, ou « pas faite » |
| 37 | Légende | Petit « i » à côté du titre du graphique : il ouvre et referme une ligne avec la couleur de chaque type de séance présent, le trait de chaque phase, ▲ Course et « km-effort : distance + D+ ÷ 100 · max. : la semaine la plus chargée » ; à droite, « max. 66 km-effort » |
| 35 | Régler les phases | Rond ✎ : la fenêtre « Régler les phases » (§ 5.3), ex-« Personnaliser » du menu 25 |
| 36 | Autres actions | Rond ⋯ : un petit menu, la proposition remise à plus tard (43) s'il y en a une, « Changer d'Objectif » et « Exporter » (29) ; sur le site partagé, Exporter seul |
| 30 | Guide | Le lien du Guide, inchangé. Le lien vers Mon calendrier (22) est retiré : « Voir la semaine » du détail (34, la semaine en cours d'office) en tient lieu |

**Ce que l'IA peut refaire (43)** (27 décembre 2026) : une proposition à la fois, en tête du bandeau, séparée de la suite par un filet. Un titre, une phrase qui dit ce qui a changé et ce qui sera refait, un bouton IA ([design](design.md), § 11). **Rien ne part sans le toucher**, et ce qu'il lance compte dans l'utilisation du mois ([Préférences](module-preferences-specification.md), § 6 bis). Dans l'ordre, le premier qui s'applique :

| Cas | Titre et phrase | Bouton |
|---|---|---|
| Blessure notée depuis la dernière proposition | « Blessure notée : ton plan n'est pas allégé » (en Alerte) : « À refaire dès cette semaine, en plus léger. » | Alléger mon plan |
| Blessure en cours, jours ou nombre de séances changés | « Blessure en cours : ton plan n'est pas à jour » (en Alerte) : « À refaire dès cette semaine, en tenant compte de ta blessure. » | Mettre à jour mon plan |
| Saison ou profil changé | « Ton plan n'est plus à jour » : « Ta saison a changé le 15 déc. À refaire : les 11 semaines à venir. » (« Ton profil a… », « Ta saison et ton profil ont… » ; « aujourd'hui » ; « À refaire dès cette semaine. » quand la semaine en cours est refaite aussi, § 6) | Mettre à jour mon plan |
| La proposition de cette semaine a 4 semaines ou plus | « Ton plan a 4 semaines » : « Tu as fait 9 séances sur 12 : les 4 prochaines semaines peuvent en tenir compte. » | Réviser 4 semaines ; s'il manque aussi des semaines : Réviser et compléter |
| Des semaines sans séances proposées | « Ton plan n'est pas complet » : « Pas encore de séances proposées du 11 janv. au 7 mars. » | Compléter mon plan |

- **Ce qui ne bouge pas** : une mise à jour le dit, « Tes séances faites, saisies ou déplacées restent. »
- **« Plus tard »** (lien, à droite du bouton ; pas avec une blessure) : la proposition quitte le bandeau et reste au menu ⋯ (36), sous le même nom, d'une visite à l'autre (retenu sur l'appareil, `mrt-plan-tard`). Elle revient dans le bandeau au prochain changement.
- **Touché** : l'attente prend la place de la proposition (« MyRunTools met à jour ton plan avec l'IA… (bloc 2 sur 5) », « … révise tes prochaines semaines avec l'IA… », « … prépare tes séances avec l'IA… ») ; un refus ou une panne s'écrit dessous, la proposition reste.
- **IA du mois épuisée** : bouton grisé, « Ton IA du mois est épuisée, elle revient le 1er nov. » ; avec une blessure en cours, il reste ouvert.
- Profil incomplet : rien ici, « Compléter mon profil » en tient lieu. Site partagé : rien.

**Le fil du plan (32), juste à toutes les dates** (22 décembre 2026) :

| Moment | Texte |
|---|---|
| Avant la plus grosse sortie longue | Ta plus grosse sortie longue : 04:00:00, la semaine du 15 févr. Tu es parti de 02:38:00. (« Tu pars de » avant la première semaine et pendant celle-ci ; pas de départ s'il dépasse la visée) |
| Le départ atteint déjà la visée (§ 4.1) | Tu tiens déjà la distance : on l'entretient. |
| La semaine même | C'est la semaine de ta plus grosse sortie longue : 04:00:00. |
| Entre elle et l'affûtage | Ta plus grosse sortie longue est passée. Encore du travail : l'affûtage commence le 22 févr. |
| Affûtage | Place à l'affûtage : 2 semaines plus légères pour arriver frais. |
| Jour J | C'est aujourd'hui : départ à 7 h 30. (« C'est aujourd'hui. » sans heure) |

- **La plus grosse sortie longue** : la plus haute des semaines de charge à venir, hors semaines d'une course, la dernière fois qu'elle est atteinte.
- **Passée** : ce qui reste est sous 95 % de la plus longue déjà faite, ou à la fois sous 95 % de la visée et de la plus longue course courue. Une semaine sans rien de noté ne compte pas, comme dans la trajectoire.

**Après la course** (22 décembre 2026) : du lendemain de l'Objectif (ou du jour même, résultat saisi) à la fin de sa récupération, tant que rien d'autre n'est choisi :

```
(1)  Trail des Gorges
     Course courue · dim. 7 mars 2027
(38) (Saisir ton résultat)                puis : 07:12:40
(39) ┃ Récupération jusqu'au sam. 17 avr. : séances faciles seulement.
(40) ┃ Choisir ton prochain Objectif ›
```

- (38) Bouton principal, qui ouvre la fiche du résultat ; le résultat saisi, le temps (ou « DNF ») prend sa place.
- (40) Le parcours (§ 5.0) ; fermé sans choisir, il ramène à la course. Récupération finie : la page est le parcours.
- **La suite est déjà choisie** (autre Objectif confirmé, ou Me maintenir en forme) : la page est celle de la suite, et la ligne 41 du bandeau rappelle « Trail des Gorges : récupération jusqu'au sam. 17 avr. · Saisir ton résultat ».
- Site partagé : ni bouton ni lien.

**Le mois de la course, sans date précise** (23 décembre 2026) : un Objectif dont seul le mois est connu n'est pas couru tant que ce mois n'est pas fini (sauf s'il est noté couru). Le plan visait le 1er ; pendant ce mois, la page demande la date :

```
     Trail des Gorges
     Ce mois-ci · novembre 2026
     Donne sa date précise : ton plan se cale dessus.
(42) (Préciser la date)
```

- (42) Bouton principal : la fiche de la course s'ouvre, le curseur sur la date. Le mois fini, c'est « Course courue », comme ci-dessus.
- Site partagé : « La date précise n'est pas encore connue. », sans bouton.

**Raison de chaque phase** :

| Phase | Une ligne |
|---|---|
| Base | L'endurance d'abord : du volume facile et une séance courte d'intensité modérée |
| Développement | Les séances dures arrivent : une à deux fois par semaine, en côtes. (« en côtes » pour un trail seulement) |
| Allègement | On souffle pour assimiler : environ 30 % de moins que la semaine d'avant |
| Affûtage | Moins de kilomètres, le même rythme : on arrive frais le jour J |
| Récupération | Récupération jusqu'au mar. 22 déc. : séances faciles seulement |

**Retirés** : 25 (menu « Réglages du plan » ; « Mon profil » y faisait doublon avec la pastille), 19 et 20 (la ligne « Cette semaine » : c'est le rôle de Mon calendrier ; seul le lien 22 reste), la frise par colonnes de même hauteur (3, devenue le graphique).

**Tranché le 19 décembre 2026** : le graphique s'arrête au jour J (pas de semaines de récupération après l'Objectif) ; une préparation très longue garde toutes ses semaines, en barres plus fines. Textes des phases validés.

**Ajout d'une préparatoire (27)**, dans la page, comme le parcours (barre, progression, croix) :

1. **Ta course préparatoire** : pastilles Confirmées (par défaut) et Toutes, « + Course » (la fiche ; enregistrée, elle est choisie) ; la fenêtre conseillée en une ligne ; une ligne par course à venir avant l'Objectif (pas un Objectif), la fenêtre conseillée d'abord quand l'ajout vient de 16, chacune avec son rôle actuel et son **avis en Préparatoire** (§ 3.5 : Conseillée en Accent, Possible en Texte discret, Déconseillée en Alerte). Une course dont seul le mois est connu ouvre sa fiche. Conseillée ou Possible : un toucher la met en Préparatoire (Confirmée ; une option quitte son groupe), retour au plan.
2. **Déconseillée** : l'alerte en Alerte (« Corrida de Noël : à 20 jours de Trail des Gorges (3 semaines conseillées) »), la carte de la course, « Ajouter quand même en Préparatoire » (contour) et **« Ajouter en Plaisir »** (principal, conseillé).

**Feuille d'une course de la saison (28)** : la petite feuille du site ; le rôle en libellé, le nom, la date et la distance, l'avis (§ 3.5, pas pour un Objectif) ; « Passer en Plaisir » (une Préparatoire) ou « Passer en Préparatoire » (une Plaisir), « Voir la course », **« Retirer du plan »** (danger ; confirmé : le rôle se vide, la course reste dans Saison et n'agit plus sur le plan ; vaut aussi pour un Objectif) : trois boutons de même forme.

**Le rôle se donne dans Mon plan seulement** (20 novembre 2026) : la fiche d'une course ne le montre pas et ne le change jamais ; il se lit en haut de la page de la course ; une course ajoutée depuis Saison n'a pas de rôle ; la page Saison montre alors son statut (« Confirmée »). Une course sans rôle n'agit pas sur le plan (ni repères, ni récupération, ni avis).

Retirés le 19 novembre 2026 : 2 et 12 (bouton Mon profil et état du profil : dans 25), 13 (plein écran), 17 (rond « Régler les phases » : « Personnaliser » de 25), 18 (place de la semaine), 23 (+ Objectif : « Changer d'Objectif »), les pastilles « En cours » et « Tout » de la frise (tout le plan d'office), 6 (Proposer les séances : voir 43), 8 (proposition en attente : plus rien à accepter), 10 (historique des propositions), 15 (courses du plan) et 16 (préparatoire conseillée : à l'étape « ajouter une course préparatoire »). Avant (1.6) : 4, 5, 7, 11 et 14 déjà retirés.

### 5.2 Profil d'entraînement

Depuis le 12 novembre 2026, ces questions font partie de [Mon profil](module-profil-specification.md) (sections Mon niveau, Ma semaine, Santé) : le bouton « Mon profil » ouvre la feuille commune, avec aussi les mesures. Ce qui suit reste la règle de chaque question.

Dans la feuille d'une course (§ 5.3). Une liste de questions courtes, une par ligne ; chaque ligne ouvre un écran avec une seule question. Un choix s'enregistre aussitôt et ramène à la liste : pas de bouton « Enregistrer ». Des tranches plutôt que des nombres, sauf pour le repère d'allure, qui doit rester précis. Aucune phrase d'aide, sauf sous la FC max et la FC de repos (§ 5.7).

```
(M1) MON PROFIL D'ENTRAÎNEMENT                                       (×)
(M2) INDISPENSABLE POUR PROPOSER TES SÉANCES                      4 sur 5
     (M3) Je cours depuis                    3 à 6 ans        ›
          Distance par semaine               Aucune idée      ›
          Plus longue séance récente         À renseigner     ›   (Accent)
          Ma semaine                         3 sorties, 1 renforcement ›
          Repère d'allure                    10 km en 00:45:30   ›
(M4) POUR AFFINER (FACULTATIF)
          Terrains d'entraînement            Vallonné         ›
          Niveau en renforcement             —                ›
          FC max et points fragiles          FC max 186       ›

(M5) (‹)                                                             (×)
     JE COURS DEPUIS
(M6) Je débute · 1 à 3 ans · 3 à 6 ans ✓ · 6 à 10 ans · Plus de 10 ans     (une ligne par choix)
```

| N° | Élément | Contenu |
|---|---|---|
| M1 | Barre de la liste | Le titre en libellé de la feuille ; la croix ronde en haut à droite |
| M2 | Section indispensable | Titre ; à droite « 4 sur 5 » (Accent tant qu'elle n'est pas complète) |
| M3 | Ligne | La question ; à droite la réponse résumée, ou « À renseigner » (Accent) pour une question indispensable sans réponse, « — » pour une facultative |
| M4 | Section facultative | Toujours visible |
| M5 | Barre d'une question | Le rond « ‹ » (retour à la liste) à gauche, la croix à droite ; la question en libellé |
| M6 | Choix | Une ligne par choix ; le choix en cours en Accent, coché |

| Question | Choix | Indispensable |
|---|---|---|
| Niveau (17 nov. 2026, remplace « Je cours depuis ») | Débutant · Intermédiaire · Confirmé · Expert, chacun avec sa ligne (§ 5.0, écran 3) | Oui |
| Distance moyenne par semaine | Aucune idée · 0 à 20 km · 20 à 40 km · 40 à 60 km · 60 à 80 km · Plus de 80 km | Oui |
| Plus longue séance récente | Moins de 01:00:00 · 01:00:00 à 01:30:00 · 01:30:00 à 02:00:00 · 02:00:00 à 03:00:00 · Plus de 03:00:00 | Oui |
| Ma semaine | Sur un écran, cinq questions, rangées par « Enregistrer » en bas (la croix ou « ‹ » après un changement : « Tes modifications ne sont pas enregistrées. ») : jours possibles pour courir (plusieurs) ; nombre de sorties par semaine (champ texte, un chiffre de 0 à 7, sinon « Un chiffre de 0 à 7. ») ; jour à privilégier pour la sortie longue (un des jours de course, ou Peu importe) ; jours possibles pour le renforcement (plusieurs, un même jour que la course possible : le volume est adapté) ; nombre de renforcements par semaine (même champ, 0 à 7). Retirer un jour ramène la sortie longue à « Peu importe » si besoin. Complète avec au moins un jour pour courir et un nombre de sorties | Oui |
| Repère d'allure | VMA · Temps sur 10 km · Temps sur semi-marathon · Temps sur marathon · Je ne sais pas ; puis la valeur (VMA de 8 à 30 km/h ; 10 km de 20:00 à 2:00:00 ; semi de 50:00 à 4:00:00 ; marathon de 1:50:00 à 8:00:00), « Valider » | Oui |
| Terrains d'entraînement | Pas de dénivelé · Petites côtes (moins de 50 m de D+) · Vallonné (50 à 500 m) · Montagne (plus de 500 m) | Non |
| Niveau en renforcement | Débutant · Intermédiaire · Confirmé · Expert | Non |
| FC max et points fragiles | FC max (100 à 230), points fragiles (300 caractères), « Valider » | Non |

Plan de « Ma semaine » : deux sections à titre commun, chacune dans un cadre (fond des lignes du profil, coins de 8 px, filet entre deux questions, 0,9 rem de marge intérieure) ; **Course** : jours possibles (pastilles), sorties par semaine (libellé à gauche, champ étroit à droite), sortie longue (pastilles des jours possibles et « Peu importe ») ; **Renforcement** : jours possibles (pastilles), séances par semaine (même ligne que les sorties) ; en haut, comme les autres fenêtres de saisie, « Annuler » à gauche (abandonne les changements) et « Enregistrer » à droite (range tout et revient à la liste).

Ma semaine dit aussi ce que l'IA respecte : au plus le nombre de sorties et de renforcements prévus, chacun seulement ses jours possibles. Hors du profil : les autres sports (tant que les séances ne sont que course et renforcement) et l'accès à une piste.

La FC max et les points fragiles sont des données de santé : le lot RGPD (sommaire, à faire) doit les couvrir avant l'ouverture de l'IA à tous.

### 5.3 Fenêtres et feuilles : celles du site

Toute fenêtre ou feuille du module (profil, et les suivantes) reprend la feuille d'une course ([design](design.md), § Fenêtres) ; elle n'invente aucun style :

- largeur de la page, plein écran sur téléphone, même voile ;
- en haut à droite, la croix ronde (`mrt-rond is-fermer`) ; jamais de bouton texte « Fermer » ; un retour éventuel en rond « ‹ » à gauche ;
- titre en libellé de la feuille, sections et titres de section communs, champs, pastilles et boutons communs, tailles de l'échelle du site ;
- Échap ou un clic sur le voile ferme ;
- sur ordinateur, la feuille à plusieurs écrans (le profil) garde la même taille d'un écran à l'autre (40 rem de haut au plus) ; le contenu glisse en 0,2 s, par la droite quand une question s'ouvre, par la gauche au retour ; pas de glissement sur téléphone ni si l'appareil demande moins de mouvement.

### 5.4 Une course dans le plan

La place d'une course dans le plan se lit **dans Mon plan seulement** (décidé le 23 décembre 2026) :

- sur le graphique de la saison : sa semaine, et la phase où elle tombe ;
- sur sa feuille (un toucher sur la course, § 5.1) : son rôle, son avis et le pourquoi (§ 3.5).

La page d'une course ([Objectif](module-objectif-specification.md), § 3.4) n'a plus de rubrique Préparation ; elle écrit seulement le rôle, en haut (« Confirmée · Préparatoire · Étape 2 sur 6 »). Le formulaire (« Modifier la course ») n'en montre rien non plus.

### 5.5 Une séance : la déplacer, la commenter, son retour (lot 6a)

**Fenêtre d'une séance** ([Calendrier](module-calendrier-specification.md), § 4.4 ; plan du 23 décembre 2026) : la même pour toute séance, proposée par l'IA, saisie à la main ou importée, ouverte depuis Mon calendrier, Mon plan ou Ma nutrition. Mêmes règles sur ordinateur et sur téléphone (fenêtre plein écran, le bouton au bas de l'écran même quand le contenu est court).

| Séance ouverte | Comment | Crayon (57) | Bouton du bas (27) |
| --- | --- | --- | --- |
| À faire | en lecture | oui, sauf séance de l'IA : son prévu ne se modifie pas, sa date se déplace (22) | Marquer comme faite |
| Faite, effort noté | en lecture | oui | aucun |
| Faite, effort pas noté, de l'IA | en saisie, tout de suite | non | Enregistrer |
| Faite, effort pas noté, saisie à la main ou importée | en lecture, avec « Noter l'effort » (62) | oui | aucun |
| Ajout (« + ») | en saisie | non | Enregistrer |

```
SÉANCE À FAIRE                                 (57) ✎  (20) ✕
(58) Footing en endurance fondamentale
(59) Course à pied · mar. 20 oct.               (22) Déplacer
─────────────────────────────────────────────────────────────
(60) DURÉE      DISTANCE     D+       INTENSITÉ                 deux colonnes sur téléphone
     01:02:00   10,5 km      74 m     ▂▄▆ Facile
─────────────────────────────────────────────────────────────
Description        (le texte, ou ses étapes numérotées)
┏ (25) TA SÉANCE SUR STRAVA ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓   contour Accent
┃ sam. 13 déc. · Sortie du matin                              ┃
┃ 25,8 km · 02:51:10 · 560 m D+                               ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
(26) [🗑 Supprimer la séance]
─────────────────────────────────────────────────────────────
(27) [                 Marquer comme faite                  ]   collé en bas

« DÉPLACER » (à la place de la ligne 59)
(22) [ 20/10/2026 ]  (✓) (✕)                                    le reste estompé et inactif

SÉANCE FAITE, EN LECTURE                       (57) ✎  (20) ✕
(58) Sortie longue vallonnée
(59) Course à pied · dim. 18 oct. · (7) ✓ Faite
─────────────────────────────────────────────────────────────
(60) DURÉE      DISTANCE     D+       ALLURE       FC MOYENNE   le réalisé
     01:49:35   17 km        520 m    6:27 /km     155 bpm
(29) PRÉVU  01:48:00 · 16,7 km · 509 m · Facile             ⌄
─────────────────────────────────────────────────────────────
(28) Ressenti
EFFORT PERÇU   ━━━━━━━━━━━━━──  9/10 · Très difficile
(61)           Proche du maximum ; impossible de parler.
SENSATIONS     😐 Moyennes
DOULEUR        Aucune
─────────────────────────────────────────────────────────────
Commentaire · (71) L'avis du coach · (31) Analyse de MyRunTools · pas encore d'analyse : (70) [Analyser avec l'IA]
─────────────────────────────────────────────────────────────
(63) Tes questions                                 (64) Encore 1
(65) Ai-je couru trop vite ?                                    ⌄
(65) Comment bien récupérer ?                                   ⌃
(66) Repos ou footing très facile pendant 48 heures…
(67) (Que changer la prochaine fois ?)
(68) [ Pose ta question…                                      ]
                                                          0/200
(69) [Demander avec l'IA]
(26) [🗑 Supprimer la séance]

SAISIE D'UNE SÉANCE DE L'IA FAITE                       (20) ✕
(58) Sortie longue vallonnée
(7)  (Faite) (À faire)
(59) DATE [18/10/2026]
(29) PRÉVU  01:48:00 · 16,7 km · 509 m · Facile             ⌄
─────────────────────────────────────────────────────────────
(28) Ressenti
(8)  EFFORT PERÇU (14) ⓘ
     ●━━━━━━━━━━━━━━━━━━━━━━━━━  curseur de 1 à 10, rempli en Accent jusqu'au pouce ; vide : une aide (1 très facile … 10 maximal)
(15) 3 · Facile : allure confortable, conversation complète sans essoufflement.
(16) SENSATIONS (17) ⓘ   (😊)(🙂)(😐)(😕)(😣)        1 très bien … 5 très mal
(11) DOULEUR  (Aucune)(Légère)(Forte)   (12) Où [genou droit]     « Où » pour Légère ou Forte
─────────────────────────────────────────────────────────────
(56) Réalisé   Durée · Distance · D+ · (30) Allure moyenne · FC moyenne · FC max
─────────────────────────────────────────────────────────────
(9)  Commentaire [Dur sur la fin]   14/300
(26) [🗑 Supprimer la séance]
─────────────────────────────────────────────────────────────
(27) [                     Enregistrer                      ]   collé en bas
```

Chaque bloc n'apparaît que s'il a un contenu ; un filet au-dessus de chacun, le titre au corps du texte. Le jour s'écrit sans l'année, sauf si ce n'est pas l'année en cours.

| N° | Élément | Règle |
| --- | --- | --- |
| 20 | Fermer | Rond « ✕ » en haut à droite, partout (plus de « Annuler » ni d'« Enregistrer » en haut) ; il ferme sans rien enregistrer ; avec des modifications, la question « Tes modifications ne sont pas enregistrées. » (« Continuer la saisie » / « Fermer sans enregistrer »), aussi pour Échap, un toucher à côté et le retour du navigateur (qui ne quitte pas la page) |
| 57 | Modifier la séance | Rond ✎ **juste à gauche de la croix**, comme sur la page d'une course ; il passe à la saisie, avec « Enregistrer » collé en bas, et disparaît |
| 58 | Nom | Le nom, puis ses précisions (« Seuil · 3 x 8 min ») ; il fait le titre de la fenêtre, sans « Modifier la séance » au-dessus |
| 59 | Type et jour | En lecture sous le nom ; en saisie, un champ Date, enregistré avec le reste |
| 7 | Faite | En lecture : « ✓ Faite » en texte Accent après le jour, sans case (elle semblerait à cocher). En saisie : la bascule « Faite / À faire » (pastilles) en tête ; « À faire » efface le retour |
| 22 | Déplacer | Séance à faire, quelle que soit son origine : un lien à droite du jour (sur téléphone, le seul moyen direct de la déplacer : un mot plutôt qu'une icône). Il remplace la ligne par le champ de date, ✓ (Accent) et ✕ ; le reste de la fenêtre et le bouton du bas sont estompés et inactifs. ✓ (ou Entrée) déplace aussitôt : jour prévu gardé, conseil d'un déplacement, la fenêtre se ferme. ✕ : la date d'avant, rien d'enregistré |
| 60 | Chiffres | À faire : durée, distance, D+, intensité. Faite : le réalisé (le prévu à défaut), l'allure en course à pied, la FC moyenne ; l'intensité y reste quand il n'y a pas de ligne « Prévu » (29) |
| 29 | Prévu | Séance faite : une ligne grise repliée, son résumé (durée · distance · D+ · intensité) et un chevron ; dépliée, ses chiffres et ses étapes. Toujours pour une séance de l'IA ; pour une séance saisie à la main, si elle a une description ou un réalisé différent ; jamais pour une séance importée |
| 28 | Ressenti | L'effort perçu en mots (8, 14, 15), avec son repère (61), sensations (16, 17), douleur et où (11, 12) |
| 62 | Noter l'effort | Lien, à la place de l'effort, d'une séance faite dont l'effort n'est pas noté : passe à la saisie, la zone Ressenti en vue |
| 56, 30 | Réalisé, allure moyenne | Durée, distance, D+ (le prévu en repère), FC moyenne et max ; l'allure est calculée du réalisé |
| 31 | Analyse de MyRunTools | En lecture, quand l'IA l'a écrite ; sinon le bouton 70 à sa place |
| 70 | Analyser | Bouton IA, secondaire, sous le titre « Analyse de MyRunTools » : séance faite, effort noté, pas encore d'analyse. Touché, la fenêtre se ferme et l'analyse s'écrit aussitôt, dans sa feuille (E17). Jamais pour un sport reçu de Strava autre que la course, la marche et la randonnée |
| 71 | L'avis du coach | Avant l'analyse (31), partout où elle se lit : deux ou trois phrases, 300 caractères au plus, le jugement de l'IA sur la séance, au ton choisi ; cadre discret, filet d'Accent à gauche. Mêmes règles que pour une course ([Objectif](module-objectif-specification.md), § 3.8, C42) : sincère et bienveillant, une séance moyenne est dite moyenne. Écrit dans le même appel que l'analyse, remplacé avec elle ; une analyse d'avant n'en a pas |
| 63 | Tes questions | Sous l'analyse (31) d'une séance faite, après un filet : en lecture dans cette fenêtre, et dans la feuille où l'analyse vient de s'écrire (au-dessus d'« Adapter mon plan avec l'IA », collé en bas) ; jamais en saisie. Titre de bloc, corps du texte, 600 |
| 64 | Questions restantes | À droite du titre, Petit, Texte discret : « 3 questions possibles », « Encore 2 », « Encore 1 », puis plus rien |
| 65 | Question posée | Dans l'ordre, corps du texte, 600, chevron à droite ; la toucher déplie ou replie sa réponse ; seule la dernière est ouverte |
| 66 | Réponse | 600 caractères au plus, corps du texte |
| 67 | Questions suggérées | Trois au plus, écrites par l'IA avec son analyse : des pastilles ; toucher l'une remplit le champ, un second toucher le vide, rien ne part. Celles déjà posées disparaissent ; une analyse d'avant n'en a pas |
| 68 | Ta question | Champ commun, deux lignes, 200 caractères au plus, son compteur dessous |
| 69 | Demander | Bouton IA, secondaire, inactif tant que le champ est vide. Pendant la réponse, la question et l'attente commune (« Réponse avec l'IA… ») remplacent les suggestions et le champ ; ils ne reviennent pas après la troisième |
| 25 | Ta séance sur Strava | Séance à faire : la séance Strava que la feuille « Effort et sensations » choisira (hors plan, non gardée, **3 jours au plus**, la plus proche d'abord ; [Mes stats](module-stats-specification.md), § 6.1, 52) ; date, libellé, distance, durée, D+ ; le bouton 27 devient « Associer et noter » ; l'encart disparaît en saisie. Aucune à 3 jours mais une à 7 jours au plus : pas d'encart, le lien « Associer une séance » (petite feuille 41) |
| 26 | Supprimer la séance | Bouton Danger seul en fin de contenu, de l'espace dessous |
| 27 | Bouton principal | Collé en bas, pleine largeur, toujours à la même place. Séance à faire : « Marquer comme faite » (« Associer et noter » avec l'encart 25) : la séance devient faite, la fenêtre se ferme et la feuille « Effort et sensations » s'ouvre (la séance Strava déjà choisie ; à « Enregistrer », « Association en cours… » et les trois traits de l'attente au-dessus du bouton) ; la fermer sans effort noté la rend à faire. En saisie : « Enregistrer ». Un refus ou une panne se lit juste au-dessus du bouton (« Note ton effort perçu pour enregistrer la séance faite. ») ; en lecture, sans bouton, au même endroit |

La saisie d'une séance saisie à la main ou importée garde son formulaire : bascule (7), date, séance, précisions, description, durée, distance, D+, intensité, puis les zones 28, 56 et 9 une fois « Faite ». La feuille « Effort et sensations » reprend ces trois zones, « Ta séance sur Strava » à contour Accent. La maquette `docs/maquettes/seance.html` date du 13 décembre 2026 : ce plan la remplace.

- **Effort perçu** (8) : un curseur de 1 à 10 ; sans note tant qu'il n'a pas bougé (poignée estompée) ; « Ne pas noter » retire la note. **Sensations** (16) : cinq visages, indépendantes de l'effort (`sensations`, 1 très bien à 5 très mal, évolution 036) ; la fatigue du jour reste à part. Ronds « i » (14, 17) : une phrase d'explication dans la confirmation du site.
- Une pastille ou un visage par groupe ; un second toucher le retire ; passer sur « À faire » efface effort, sensations, douleur et fatigue.
- **Feuille « Effort et sensations »** (allégée le 14 nov. 2026) : cocher « faite » dans une vue (Mois, Semaine, grille de Mon plan), dans le bloc « Aujourd'hui » d'En un coup d'œil ou dans Nutrition ouvre la petite feuille du site (hauteur du contenu, sans barre de défilement ; feuille du bas sur téléphone). En tête : le type et le jour en libellé (« Course à pied · ven. 13 nov. »), puis le nom de la séance (son libellé avant « : ») et, dessous, son détail (après « : »). Ce bloc (type et jour, nom, détail) est serré ; un espace le sépare de la notation. Puis l'effort (sa description seulement une fois noté), les sensations, la douleur (trois pastilles, « Aucune » choisie d'office ; « Où » pour Légère ou Forte), le commentaire ; « Enregistrer » collé en bas. **L'effort est obligatoire** (27 nov. 2026) : pas de séance faite sans effort noté. « Enregistrer » sans effort affiche « Note ton effort perçu pour enregistrer la séance faite. » ; fermer la feuille sans enregistrer (croix, Échap, toucher à côté) décoche la séance, sauf si son effort était déjà noté. Dans la fenêtre d'une séance, cocher « Faite » sans effort est refusé de même (« Note ton effort perçu pour marquer la séance faite. ») ; une séance déjà faite (ancien import) se modifie sans cette exigence. Plus de repère « À noter » sur les cartes : les anciennes séances faites sans effort le restent. Le « i » est un petit picto sans cadre, collé au titre. **Plus de fatigue du jour** à saisir (la colonne reste en base) ; plus de « Ne pas noter » ni de « Plus tard ». La fenêtre d'une séance reprend les mêmes champs.
- **Plan de la feuille** (27 nov. 2026) :

```
                                              (E1) ✕
(E2) COURSE À PIED · SAM. 28 NOV.
(E3) Endurance
(E4) Footing facile 50 min
(E5) FAITE  (Aujourd'hui) (Sam. 28 nov.)        seulement si la séance est à venir
──────────────────────────────────────
(E6) EFFORT PERÇU ⓘ   ●━━━━━━━━━━━━━━━━
(E7) le mot de l'effort et son repère
(E8) SENSATIONS ⓘ  (😊)(🙂)(😐)(😕)(😣)
(E9) DOULEUR  (Aucune)(Légère)(Forte)
──────────────────────────────────────
(E10) RÉALISÉ
(E11) Durée (hh:mm:ss) [00:00:00]   Distance (km) [  ]
      D+ (m) [  ]
(E12) Allure moyenne : 6'15"/km
(E13) + Fréquence cardiaque                     replié, sauf si déjà remplie
──────────────────────────────────────
(E14) COMMENTAIRE [            ] 0/300
(E15) [ Enregistrer ]

UNE FOIS ENREGISTRÉE, DANS LA MÊME FEUILLE       (E1) ✕
(E2) (E3)
(E16) Séance enregistrée.
      Veux-tu l'analyse de ta séance ? Tu peux aussi la demander
      plus tard, en rouvrant la séance.
(E17) [ Analyser avec l'IA ]
(E18) [ Fermer ]
```

| N° | Élément | Règle |
| --- | --- | --- |
| E1 à E4 | Fermer, type et jour, nom, détail | inchangés |
| E5 | Jour de la séance faite | seulement pour une séance à venir (prise d'avance) : pastilles « Aujourd'hui » (choisie d'office) et son jour ; enregistrée aujourd'hui, elle se déplace en gardant son jour prévu (comme un glissement) |
| E6 à E9 | Ressenti | en premier, puisque l'effort est obligatoire |
| E10 à E12 | Réalisé | deux champs par ligne ; l'allure calculée |
| E13 | Fréquence cardiaque | lien d'action, « + » dessiné, qui déplie FC moyenne et FC max |
| E14, E15 | Commentaire, Enregistrer | inchangés |
| E16 | Proposition | à la place du formulaire, une fois la séance enregistrée ; retour changé sur une séance déjà analysée : « Ton retour a changé : veux-tu refaire l'analyse ? ». Partout où l'effort se note, En un coup d'œil compris (28 déc. 2026) |
| E17 | Analyser | bouton IA habituel, secondaire, « IA » en Accent (« Refaire avec l'IA » pour une séance déjà analysée) : l'attente, puis l'analyse dans la feuille ; avec le bouton 70, le seul geste qui la lance |
| E18 | Fermer | bouton secondaire ; comme la croix, Échap ou un toucher à côté : la séance reste enregistrée, l'IA n'est pas appelée, l'analyse d'avant reste |
| E19 | Associée à ta séance Strava | entre E4 et E6, l'encart de « Ta séance sur Strava » sans choix, quand la séance vient d'être associée par « Associer une séance » : le réalisé reçu, en lecture ; fermer sans noter l'effort laisse la séance faite. Course reçue de Strava le jour de la séance prévue, pas encore associée : la question « Est-ce cette séance Strava ? » à la même place ([Mes stats](module-stats-specification.md), § 6.1) |

Trois zones titrées (Ressenti, Réalisé, Commentaire), en cartes, comme la fenêtre d'une séance (13 déc. 2026) ; au-dessus, « Ta séance sur Strava » à contour Accent ([Mes stats](module-stats-specification.md), § 6.1).
- **Ressenti** : effort perçu, échelle de Borg modifiée de 1 à 10 ([Runmotion](https://run-motion.com/rpe-mesure-perception-effort-ressenti-running/)) ; sous les pastilles, le libellé du niveau choisi, et avant tout choix « À noter 15 à 30 minutes après la séance. » :

  | Niveau | Mot affiché | Repère | Séance qui va avec (envoyée à l'IA) |
  |---|---|---|---|
  | 1 à 2 | Très facile | Marche active ou footing de récupération très lent ; respiration par le nez, sans effort | Très facile |
  | 3 à 4 | Facile | Allure confortable, conversation complète sans essoufflement | Endurance fondamentale |
  | 5 à 6 | Soutenu | Respiration plus rapide ; des phrases courtes, la discussion devient hachée | Endurance active, tempo |
  | 7 à 8 | Difficile | Effort inconfortable ; quelques mots isolés | Seuil, allure semi-marathon ou 10 km |
  | 9 | Très difficile | Proche du maximum ; impossible de parler | VMA, fractionné court |
  | 10 | Maximal | Effort absolu, intenable plus de quelques secondes | Sprint maximal |

  Le mot dit l'effort, jamais un type de séance : une sortie longue peut être « Très difficile », elle n'est pas une « VMA ».

- **Charge** (méthode de Foster) : effort perçu × durée en minutes, en unités arbitraires ; calculée et envoyée à l'IA (`charge_ua`, avec le type de séance du niveau, `ressenti`), **jamais affichée** : l'unité ne dit rien au coureur.
- **Déplacer** : librement, par « Déplacer » dans la fenêtre d'une séance à faire (22), par la date de la saisie d'une séance faite, ou en glissant la séance d'une case à l'autre (ordinateur : Mois, Semaine, grille de Mon plan). Une séance à venir (non faite) se glisse aussi d'une semaine à l'autre, vers aujourd'hui ou plus tard ; une séance faite ne se déplace que dans sa semaine. Le glisser demande une confirmation (« Déplacer « Seuil » du mer. 21 oct. au ven. 23 oct. ? ») avant d'écrire ; « Annuler » laisse la séance en place. Le jour d'origine est gardé (`date_prevue`), effacé si la séance y revient. Une séance de l'IA déplacée est un choix du coureur : elle n'est plus remplacée quand le plan est refait (§ 6, « Les choix du coureur restent »).
- **Conseil** (10) : après un déplacement qui enfreint une règle des garde-fous (§ 6 : jour de course ; veille d'une Plaisir ; jour de récupération, séance facile seulement ; jour non prévu dans Mon profil ; plus de séances dans la semaine que prévu), la confirmation du site : « Conseil : c'est la veille d'une course Plaisir : repos conseillé. », « Garder ce jour » ou « Revenir au jour d'avant ». Le déplacement est fait d'abord : rien n'est bloqué.
- **Vues** : sous le libellé, durée et distance (« 1 h · 11 km ») ; devant le type, un point à la couleur de l'intensité (facile, modérée, intense) ; un picto quand la séance a un commentaire. Le retour sur une séance n'est jamais montré sur le site partagé.
- **Données de santé** : ressenti, douleur, fatigue, commentaire et blessure en cours ([Mon profil](module-profil-specification.md)) ; la page des mentions dit ce qui est recueilli, pourquoi, qui y accède et ce qui est envoyé à l'IA.

### 5.6 Adapter ma semaine (28 décembre 2026, construit)

Un imprévu (un jour pris, un déplacement, une grosse fatigue) : le coureur l'écrit en une phrase, l'IA réorganise les séances de cette semaine, le site vérifie. **Rien ne s'écrit avant « Remplacer »**.

```
Mon calendrier, vue Semaine ; Mon plan, semaine choisie
 Semaine du 19 au 25 oct.       2/5 séances · 14/38 km
                                (44) Adapter ma semaine

La fenêtre                                          (×)
 Adapter ma semaine
 (44) (Cette semaine)  ( Semaine prochaine )
      Semaine du 19 au 25 oct.
 Qu'est-ce qui change ?
 (45) ┌───────────────────────────────────────────┐
      │ Pas dispo jeudi, je peux courir samedi    │
      └───────────────────────────────────────────┘
                                              38/200
 (46) ( Un jour pris ) ( Fatigue ) ( En déplacement )
      ( Moins de temps )
 Tes séances faites, saisies ou déplacées restent.
 Tu verras le résultat avant de choisir.
 (47) [ Adapter ma semaine avec l'IA ]

L'aperçu                                            (×)
 (48) Ta semaine adaptée
      « Pas dispo jeudi… »                 Modifier
      Je déplace ton Seuil à samedi…
   20 mar. │ Endurance · 00:45:00 · 7 km     Inchangée
   24 sam. │ Seuil · 00:50:00 · 9 km         Déplacée
           │ prévue jeu. 22 oct. · jour ouvert
           │ pour cette semaine
   25 dim. │ Endurance · (01:30:00) → 01:00:00 Allégée
      34 km au lieu de 38
 (49) ( Garder l'actuelle )        [ Remplacer ]
```

| N° | Nom | Exemple | Place | Style |
|---|---|---|---|---|
| 44 | Le lien, puis la semaine | « Adapter ma semaine » ; dans la fenêtre « Cette semaine », « Semaine prochaine » | Sous le total de la semaine (vue Semaine du Calendrier), dans le détail de la semaine choisie (Mon plan) | `mrt-lien` ; pastilles, seulement si les deux semaines peuvent s'adapter |
| 45 | Ce qui change | « Pas dispo jeudi, je peux courir samedi » | Champ, 200 caractères, compteur | Champ commun |
| 46 | Pour commencer | Un jour pris, Fatigue, En déplacement, Moins de temps | Sous le champ | Pastilles : le début de phrase s'ajoute au champ, le curseur au bout |
| 47 | Adapter | « Adapter ma semaine avec l'IA » | Bas de la fenêtre | Bouton IA, en principal ; inactif sans phrase, ou avec un début seul (« Pas dispo ») |
| 48 | L'aperçu | Les séances de la semaine, avant et après | À la place de la saisie | Cartes de la vue Semaine ; à droite Inchangée, Faite, Déplacée, Allégée, Raccourcie, Modifiée ou Retirée (nom barré) ; dessous « prévue jeu. 22 oct. », « au lieu de Seuil », « jour ouvert pour cette semaine » ; puis les kilomètres de course, avant et après |
| 49 | Choisir | « Garder l'actuelle » · « Remplacer » | Collé en bas | Secondaire et principal ; rien à changer : « Fermer » seul |

- **Où** : la semaine en cours et la suivante, quand il y reste une séance de l'IA à venir ; sinon pas de lien. Jamais sur un site partagé.
- **Ce qui peut changer** : les séances de l'IA à venir. Une séance faite, saisie ou déplacée par le coureur reste, l'IA fait avec.
- **Une décision par séance** : garder, changer (jour, durée, distance, contenu) ou retirer ; jamais une séance ajoutée. Une séance changée n'est ni plus longue, ni plus intense que celle qu'elle remplace ; 15 min au moins ; une autre séance ne devient pas une sortie longue. Le site ramène lui-même durée, distance et D+ à ceux d'avant.
- **Un jour non coché dans Mon profil** s'ouvre si la phrase le dit, pour cette semaine seulement ; Mon profil ne change pas.
- **Garde-fous** (§ 6) : ceux du jour (course, veille, repos, récupération, jour allégé), une séance de course par jour, deux séances dures jamais de suite. Une séance restée à son jour n'est pas refusée pour une règle qu'elle ne tenait déjà pas avant. Le volume de la semaine n'est pas visé. Un refus : une reprise, sans rien décompter ; un second : « Adaptation impossible à vérifier : ta semaine reste telle quelle. Réessaie en précisant ce qui change. »
- **« Modifier »** revient à la phrase. Fenêtre fermée sans choisir : la proposition, déjà payée, se retrouve en rouvrant, tant que la page reste ouverte et que la semaine n'a pas changé.
- **« Remplacer »** : les nouvelles séances s'écrivent, puis les anciennes partent ; un commentaire du coureur suit sa séance. Si une séance a été faite, déplacée ou refaite entre-temps, rien ne s'écrit : « Ta semaine a changé entre-temps : recommence depuis la page à jour. »
- **La demande reste** avec la semaine (`semaines_adaptees`) : rappelée dans la fenêtre (« déjà adaptée : « Pas dispo jeudi » ») et envoyée à l'IA si le plan est refait, sans objectif de volume pour cette semaine.
- **Dans la jauge**, avec Mon plan ; possible jusqu'à 200 % avec une blessure en cours ([Préférences](module-preferences-specification.md), § 6 bis).
- **Envoyé à l'IA** : la phrase, les séances à venir de la semaine, celles déjà passées, les 14 derniers jours, les règles de chaque jour, le profil utile ; jamais le nom d'une course.

### 5.7 La fréquence cardiaque dans une séance (29 décembre 2026)

**Pourquoi.** « Facile » ne dit pas à quel rythme courir ; en côte, l'allure ne le dit pas non plus. Le cœur le dit. **Le site calcule les battements et les montre à côté de la séance ; l'IA n'en écrit plus aucun.** La FC du profil change : les séances affichent les nouveaux chiffres, sans refaire le plan ni toucher à la jauge.

Les zones sont celles de [Mes stats](module-stats-specification.md) (§ 3.5) et de [Mes outils](module-outils-specification.md), par le même calcul : d'après la FC max **et** la FC de repos. L'une des deux manque : aucun battement affiché, jamais un calcul sur la FC max seule, qui donnerait des chiffres plus bas (112 à 130 au lieu de 132 à 146 pour 186 de FC max et 52 de FC de repos).

```
SÉANCE FACILE, À FAIRE
Endurance
Course à pied · mar. 20 oct.                             Déplacer
─────────────────────────────────────────────────────────────────
DURÉE      DISTANCE   D+      INTENSITÉ    (72) FC À VISER          deux colonnes sur téléphone
01:00:00   10 km      150 m   ▂▄▆ Facile   132 à 146 bpm
(73) En montée, jusqu'à 159 bpm ; au-delà, marche.
─────────────────────────────────────────────────────────────────

SEUIL, À FAIRE
DURÉE      DISTANCE   INTENSITÉ     (72) FC AU SEUIL
00:55:00   9 km       ▂▄▆ Modérée   159 à 173 bpm
(73) Elle monte en trois minutes environ : ne force pas au début d'un bloc.

SÉANCE FACILE, SANS FC DANS MON PROFIL (de temps en temps)
DURÉE      DISTANCE   D+      INTENSITÉ
01:00:00   10 km      150 m   ▂▄▆ Facile
(74) Ta montre peut te dire si tu cours assez doucement.
     Il manque juste ta FC de repos.                    Renseigner

SÉANCE FACILE, FAITE
DURÉE      DISTANCE   D+      ALLURE      FC MOYENNE
01:02:00   10,1 km    155 m   6:08 /km    163 bpm
(75) Au-dessus de ta zone (132 à 146 bpm, 159 en montée) :
     la prochaine fois, ralentis un peu.
```

| N° | Élément | Exemple | Place | Style |
|---|---|---|---|---|
| 72 | FC à viser | « 132 à 146 bpm » | Séance à faire, dernière case des chiffres (60) | Case des chiffres, comme Durée |
| 73 | Précision | « En montée, jusqu'à 159 bpm ; au-delà, marche. » | Sous les chiffres | Texte secondaire, Texte discret |
| 74 | Invitation | « … Il manque juste ta FC de repos. Renseigner » | À la place de 73 | Texte secondaire, Texte discret ; lien commun |
| 75 | Bilan | « Dans ta zone (132 à 146 bpm). » | Séance faite, sous les chiffres | Texte secondaire, Texte discret ; jamais en Alerte |

**Ce qui s'affiche** (72, 73), d'après le nom de la séance, qu'elle vienne de l'IA ou du coureur :

| Séance | Case (72) | Précision (73) |
|---|---|---|
| Endurance, Sortie longue | « FC à viser » : Z2, « 132 à 146 bpm » | Plus de 10 m de D+ par km : « En montée, jusqu'à 159 bpm ; au-delà, marche. » (le haut de Z3) |
| Sortie longue avec des blocs d'allure (intensité autre que Facile) | « FC hors blocs » : Z2 | La même |
| Décrassage | « FC à viser » : le haut de Z1, « 132 bpm au plus » | — |
| Seuil | « FC au seuil » : Z4, « 159 à 173 bpm » | « Elle monte en trois minutes environ : ne force pas au début d'un bloc. » |
| Fractionné (test de 6 min compris), Côtes | Rien : l'allure ou l'effort | — |
| Autre nom, autre sport | Rien | — |

- **Fractionné et Côtes sans battements** : le cœur suit l'effort avec retard. Une [étude sur tapis de 2021](https://link.springer.com/article/10.1186/s12938-021-00875-7) (11 coureurs) mesure une constante de temps d'environ 70 s : les deux tiers de la hausse après un peu plus d'une minute, presque tout après trois minutes et demie. Une répétition courte est finie avant. Même une côte de 4 min n'y arrive qu'à la fin.
- **Z3 acceptée en montée** : choix du module, sans source. Rester en Z2 ferait marcher presque toutes les côtes.
- **Bilan** (75) : Endurance, Sortie longue sans bloc et Décrassage, avec une FC moyenne. À 3 bpm près, l'erreur moyenne d'une montre au poignet ([étude de 2018](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5984393/)). Avec plus de 10 m de D+ par km courus, le haut de Z3 sert de limite, sauf pour un Décrassage.
  - Dedans : « Dans ta zone (132 à 146 bpm). » ; avec du D+, « Dans ta zone, montées comprises (132 à 146 bpm, 159 en montée). »
  - Au-dessus : « Au-dessus de ta zone (132 à 146 bpm) : la prochaine fois, ralentis un peu. »
  - En dessous : « En dessous de ta zone (132 à 146 bpm) : une séance très tranquille. » (jamais pour un Décrassage)
- **Limite** : le site ne connaît que la FC moyenne et la FC max d'une séance. Il ne dit donc jamais le temps passé dans une zone.

**L'invitation** (74) : de temps en temps, sans insister.

- **Où** : une séance facile à faire (Endurance, Sortie longue, Décrassage), là où les battements s'afficheraient ; nulle part ailleurs, ni fenêtre, ni ligne dans « À régler ».
- **Quand** : un jour, puis plus rien pendant 30 jours ; trois jours en tout, puis plus jamais. Seul un jour où elle a été vue compte. Retenu sur l'appareil, par compte (`mrt-fc-invite`) : un autre appareil recommence à zéro.
- **Le texte** nomme ce qui manque : « ta FC max », « ta FC de repos », ou « ta FC max et ta FC de repos ».
- **« Renseigner »** : la petite feuille de Mon profil, par-dessus la séance, avec la ou les seules questions qui manquent ; puis la séance, avec ses battements.
- Aucune question en plus dans « Construire mon plan » (§ 5.0) ni dans les Premiers pas : beaucoup ne connaissent pas ces nombres, et le plan marche sans.

**L'IA** ne reçoit plus jamais ni la FC max ni la FC de repos :

- **Séances proposées, semaine adaptée** : la FC max ne part plus. Consigne : aucune fréquence cardiaque dans une description, le site l'affiche.
- **Analyse d'une séance et ses questions** : elle reçoit la zone visée et le résultat du bilan (75), tels que le site les affiche. Elle les reprend et ne calcule ni zone ni pourcentage ; sans eux, elle peut citer la FC moyenne, sans dire si elle est haute ou basse.
- **Stratégie et bilan d'une course** : elle reçoit les cinq zones, avec leurs battements (« Z2 Endurance fondamentale : 132 à 146 bpm »), et les reprend telles quelles. Dans une stratégie, jamais pour le départ ni pour une montée de moins de cinq minutes. L'une des deux FC manque : aucune zone, donc aucun battement dans le texte.
- **Séances déjà écrites** : les battements que l'IA y a mis restent dans leur description jusqu'à la prochaine mise à jour du plan.

**Mon profil** : changer la FC max ne périme plus le plan (`maj` inchangé, § 6), comme la FC de repos aujourd'hui. Une phrase d'aide sous chacun des deux champs ; une FC max plus haute vue par Strava y est proposée, jamais reprise d'office ([Mon profil](module-profil-specification.md), § 3).

**Espace partagé** : ni 72, ni 73, ni 74, ni 75. Les battements visés révéleraient la FC max et la FC de repos, qui ne sont pas partagées.

**Guide** : un paragraphe dans « Les séances de qualité » : les zones, d'où viennent les deux nombres, et ce qui les fausse. La chaleur et une sortie longue font monter le cœur à allure égale ([Wingo et al., 2012](https://pubmed.ncbi.nlm.nih.gov/22410803/)) ; une montre au poignet se trompe de quelques battements.

**Technique** : `composants/fc-seance.js`, un seul endroit pour le calcul, l'affichage et ce que l'IA reçoit ; aucune évolution de la base ; `proposer-seances` et `proposer-strategie` à recoller. La FC max et la FC de repos se lisent à l'ouverture de la première séance, sans ralentir l'arrivée sur une page. Une réponse de Mon profil n'écrit plus que son champ : une page ouverte avant ne réécrit pas les autres.

## 6. Séances proposées par l'IA

- **Unité** : un bloc de 4 semaines par appel. Le plan est proposé **en entier**, bloc après bloc, de la semaine en cours à la semaine de l'Objectif (6 blocs au plus, la revue ajoute la suite) : chaque bloc s'écrit aussitôt et sert d'historique au suivant (ses séances à venir sont signalées « prévue, pas encore passée »). Les blocs après le premier sont de motif « readaptation ». L'attente se passe sur le récapitulatif de « Construire mon plan » (« MyRunTools prépare tes séances avec l'IA… (bloc 2 sur 5) »). Un bloc refusé deux fois par les garde-fous n'arrête plus le plan : les blocs suivants s'écrivent, et le message nomme les semaines manquantes (« Semaines du 4 au 31 janv. : séances refusées par les vérifications, réessaie plus tard. ») ; si aucun bloc ne passe, le message habituel. Toute autre erreur (IA du mois épuisée, fonction) arrête le plan. Les blocs manquants se demandent ensuite dans Mon plan (« Compléter mon plan avec l'IA », § 5.1 bis, n° 43) : un bloc est couvert par une proposition acceptée depuis le dernier changement de saison ou de profil. Quitter la page en route laisse le bloc en cours « en attente » : à l'arrivée suivante il est écrit sans nouvel appel, s'il passe encore les garde-fous.
- **Revue** (20 novembre 2026 ; proposée depuis le 27 décembre) : quand la proposition qui couvre la semaine en cours date de 4 semaines ou plus, Mon plan propose de réviser les 4 prochaines semaines (43) ; touché, elles sont refaites avec ce qui a été fait (réadaptation ; « MyRunTools révise tes prochaines semaines avec l'IA… ») ; les séances saisies et les faites ne bougent pas.
- **Mise à jour** (20 novembre 2026 ; proposée depuis le 27 décembre) : quand la **saison** (un rôle donné, une course ajoutée ou retirée, des phases enregistrées dans « Régler les phases » : date `plan_maj` des préférences ; depuis le 24 décembre 2026, toute course confirmée à venir ajoutée, retirée, abandonnée, confirmée, ou dont la date, le rôle, le format, la distance ou le D+ change, depuis n'importe quelle page : déclencheur de la base, évolution 075) ou le **profil d'entraînement** (date `maj`) a changé après la dernière proposition, Mon plan propose de se mettre à jour (43), à l'arrivée, aussitôt après un ajout de course depuis Mon plan, ou à la fermeture de la feuille Mon profil. Touché, le plan est refait **en entier**, de la semaine en cours à l'Objectif, bloc après bloc (« MyRunTools met à jour ton plan avec l'IA… (bloc 2 sur 5) »). Motif « readaptation » ; les séances saisies et les faites ne bougent jamais. Un échec dit pourquoi et laisse la proposition ; rien ne se rejoue seul.

  **Sans l'IA, d'office** : les séances de l'IA tombées sur un jour de course, un lendemain ou un jour de repos (course changée après coup) sont retirées à l'arrivée sur Mon plan, sans attendre la mise à jour.

  **Seulement quand elle change quelque chose** (24 décembre 2026 ; audit du plan, lot 1) : une réponse de Mon profil ne pose `maj` que si elle change vraiment (même réponse enregistrée de nouveau : rien) et touche les séances (la licence ne compte pas) ; le test de 6 min, seulement si la VMA change. **La semaine en cours reste telle quelle** : seules les semaines suivantes sont refaites (l'IA reçoit la semaine en cours sans jour possible, « semaine en cours gardée »), sauf si les jours possibles, le nombre de séances, le jour de la sortie longue ou la blessure ont changé (date `maj_semaine`, évolution 074) : elle est alors refaite aussi, pour ses jours restants. De même pour un changement de saison. Une proposition sans aucune séance dans la semaine en cours n'y efface rien.

  **Tout ou rien** (24 décembre 2026 ; audit du plan, lot 4) : une mise à jour propose ses blocs l'un après l'autre sur le plan à venir (chacun sert d'historique au suivant), sans rien écrire ; elle n'écrit que si tous passent. Un bloc refusé deux fois, ou une erreur, arrête tout : les propositions déjà retenues sont abandonnées, l'ancien plan reste entier et le message le dit (« Mise à jour pas encore possible (semaines du … au … refusées par les vérifications) : ton plan reste tel quel, réessaie plus tard. »). La proposition en attente d'une mise à jour interrompue n'est jamais écrite seule : la mise à jour est à redemander.

  **Écriture sûre** (même lot) : les nouvelles séances s'écrivent d'abord, les anciennes partent ensuite ; une écriture qui échoue laisse l'ancien plan en place, jamais des semaines vides. **Une seule page à la fois** : si une proposition de moins de 90 secondes vient d'une autre page (autre onglet, autre appareil ; une heure de plus de 5 minutes dans le futur ne compte pas), le bouton n'appelle pas l'IA ; la page dit « Ton plan est déjà en cours de mise à jour (autre onglet ou autre appareil) : reviens dans une minute. » et se relit une minute plus tard.

  **Le site ajuste les sommes** (24 décembre 2026 ; audit du plan, lot 7) : après chaque réponse de l'IA (et pour une proposition en attente), avant les garde-fous, le site corrige lui-même ce qu'il sait calculer : une séance plus courte que la durée minimale du niveau (sauf un Décrassage) est allongée, une plus longue que le temps disponible raccourcie ; dans les semaines comparées (ni course hors l'Objectif, ni jours repères, ni blessure, ni semaine entamée ou gardée), la sortie longue est ramenée à sa cible (en km, ou en durée en trail, sous les 110 % de la plus longue des 30 jours d'avant et le plafond de durée), son D+ relevé au minimum demandé, puis la distance des séances faciles (hors sortie longue, Décrassage et test) recalée au prorata, à leur allure, pour tomber sur le volume de la semaine (la moitié de la référence en affûtage). La distance suit toujours la durée à la même allure. Ce qui ne peut pas être ajusté (une séance sans distance, une séance facile bloquée à sa durée minimale) reste aux garde-fous, qui le renvoient à l'IA comme avant.

  **Toute course qui change refait le plan** (24 décembre 2026 ; audit du plan, lot 3) : la base pose elle-même `plan_maj` quand une course confirmée, à venir, change (ajout, retrait, abandon, confirmation d'une option, date, rôle, format, distance, D+), quelle que soit la page ; une course qui passe « courue », une option ou une course « à surveiller » ne comptent pas (§ 2). À l'ouverture de Mon plan, avant tout appel à l'IA, les séances de l'IA à venir et pas faites qui tombent un jour de course, un lendemain de course (sauf un Décrassage) ou un jour de repos avant une course sont retirées ; la mise à jour refait ensuite ces semaines (si elle échoue, le reste du plan est gardé, ces jours restent vides).

  **Les choix du coureur restent** (24 décembre 2026 ; audit du plan, lot 2) : une séance de l'IA déplacée par le coureur (jour d'origine gardé, § 5.1) n'est plus remplacée, ni par une mise à jour, ni par une revue, ni par « Adapter mon plan », ni retirée par le nettoyage des jours de course ; revenue à son jour d'origine, elle redevient remplaçable. Chaque jour du contexte porte les séances qui restent (saisies ou déplacées par le coureur), avec la consigne de les compter dans la semaine et de ne proposer aucune autre séance du même type ce jour-là ; un garde-fou refuse une séance proposée un jour déjà pris par une séance gardée du même type. Une séance seulement commentée est refaite : son commentaire est une consigne pour l'IA (« commentaires à venir »). De même pour une séance prévue dont la course reçue de Strava attend une réponse ([Mes stats](module-stats-specification.md), § 6.1) : ni remplacée, ni dite manquée à l'IA.

  **Règles vérifiées** (24 décembre 2026 ; audit du plan, lot 5) : trois règles dites à l'IA sont aussi vérifiées par les garde-fous : un **jour allégé** porte une séance courte et facile au plus (durée minimale du niveau ; le site y ramène lui-même une séance facile plus longue) ; **une séance de course par jour** ; la **sortie longue** tombe sur son jour (Mon profil) à un jour près, sauf si ce jour-là ne se prête pas à courir (passé, semaine gardée, jour non prévu, course ou lendemain de course, jour repère, séance gardée). **Activités Strava** : une activité de course à pied, seule ce jour-là, le jour d'une seule séance de course prévue pas faite, ouvre la question « Est-ce cette séance Strava ? » (Mes stats, § 6.1) ; sans réponse, le plan et l'IA voient la course, et la séance prévue ni faite ni manquée.
- **Ce qui est envoyé** : la trame du bloc (phases, jours de mini-affûtage, de repos et de récupération), la **trajectoire** de ses semaines (§ 4.1 : volume, sortie longue et son D+, séances de qualité attendues) et la sortie longue visée de l'Objectif, les courses du bloc avec leur rôle, le profil, les séances des 4 semaines passées (faites ou non). Ni nom, ni adresse, ni nom de course ; les courses sont désignées par leur format, leur distance, leur D+ et leur rôle.
- **Construction des séances** (§ 4.2, 20 décembre 2026) : la consigne reçoit la famille de qualité attendue pour chaque semaine (phase, moitié du développement, format, niveau), la dose de départ et sa progression, les allures (repère, temps visé ou estimé) ; en maintien, la distance d'entretien et l'alternance des familles.
- **Ce qui revient** : dans un format imposé, une recommandation pour le bloc (deux phrases courtes au plus ; le site n'en montre jamais plus de deux) et la liste des séances (date, type, libellé, durée, distance, D+, intensité).
- **Garde-fous** (des règles, vérifiées par le site avant d'afficher) :
  - **aucune séance un jour passé** (24 décembre 2026) : le bloc commence au lundi de la semaine en cours, mais ses jours déjà passés sont envoyés « passés, aucune séance », sans jour possible, et une séance placée avant aujourd'hui est refusée ;
  - **semaine entamée** (24 décembre 2026 : la semaine en cours, un jour au moins passé) : ni cible de volume, ni minimum de sortie longue, de D+ ou de qualité ; l'IA place seulement les séances des jours restants, chacune à sa durée habituelle, sans rattraper ; les plafonds (sortie longue, hausse de 110 %, séances dures) restent ;
  - dates dans le bloc (une date hors du bloc dont le jour et le mois ne tombent que sur un seul jour du bloc y est d'abord ramenée : faute d'année de l'IA, « 2012-12-31 » pour « 2026-12-31 »), type connu, libellé de 1 à 100 caractères, durée de 1 à 1 440 minutes ;
  - une course seulement un jour possible pour courir, un renforcement seulement un jour possible pour le renforcement ; pas plus de sorties ni de renforcements par semaine que prévu ; aucune séance un jour de course ni la veille d'une Plaisir (repos) ;
  - durées maximales respectées (séance, semaine) ;
  - séances faciles seulement pendant une récupération, et aucune « Sortie longue » ;
  - volume des semaines d'affûtage entre 40 et 59 % de la référence fixe de la trajectoire (§ 4.1 : moyenne des 3 semaines qui précèdent l'affûtage), et non plus des 3 semaines d'avant chacune ;
  - trajectoire (§ 4.1, 28 novembre 2026), comparée en distance : volume de la semaine à ± 10 % du visé ; sortie longue à − 15 % / + 5 % de la visée, sauf si son plafond de durée est atteint ; jamais plus de 110 % de la plus longue séance des 30 jours d'avant (séances qui restent, proposition, courses, et SL₀ de la trajectoire ; pas les séances de l'IA du bloc, qui vont être remplacées) ; D+ de la sortie longue au moins 80 % du visé ;
  - au moins une séance d'intensité modérée ou intense par semaine de base, de développement, d'affûtage et d'entretien en maintien ;
  - nombre de séances modérées ou intenses, jamais deux jours de suite, distance de travail (§ 4.2, garde-fous ajoutés).

  Les règles non respectées sont renvoyées à l'IA, en phrases courtes, pour qu'elle corrige ; elles sont aussi rangées sur la proposition refusée (`propositions.corrections`, évolution 056), pour les relire sans console.

  **Proposition en attente** (24 décembre 2026) : une proposition restée « en attente » (page quittée pendant le calcul, quand l'essai 1 refusé attendait sa correction) repasse les garde-fous avant d'être écrite, avec les données du jour ; refusée, elle passe en « échec » avec ses corrections et le bloc est à demander (43). La consigne de l'IA le dit aussi : ne jamais recopier une course en séance.

  **Deux pages en même temps** (24 décembre 2026 ; audit du plan, P11) : deux pages ouvertes ensemble (onglets rouverts, téléphone et ordinateur) calculent chacune le plan. Avant d'écrire un bloc, les séances de l'IA à remplacer sont relues dans la base (pas celles connues à l'ouverture de la page) ; après l'écriture, si l'autre page a écrit les mêmes semaines, une seule version reste, la même choisie par les deux pages (celle dont le plus petit identifiant est le plus petit).

  Une proposition qui ne passe pas est refaite une fois automatiquement ; si elle échoue encore, le message « Proposition impossible à vérifier, réessaie plus tard. » s'affiche, sans rien décompter.
- **Écrites sans rien à accepter** (19 novembre 2026) : une proposition qui passe les garde-fous s'écrit aussitôt (origine IA) ; elle remplace les séances de l'IA non faites du bloc (celles des jours passés de la semaine en cours comprises : la semaine reprise les oublie), jamais celles saisies ni les faites ; les séances pas faites des semaines d'avant restent, en historique. L'IA ne travaille que sur demande : à « Construire mon plan » (tout le plan), aux propositions de Mon plan (43) et à « Adapter mon plan » (ci-dessous). Une proposition restée en attente s'écrit à l'arrivée, sans appel.
- **Réajustement** : quand des séances passées n'ont pas été faites, la revue (ci-dessus) refait les 4 prochaines semaines en en tenant compte.
- **Analyse d'une séance faite** (20 novembre 2026) : l'IA n'intervient que sur une séance faite. **Elle se propose, elle ne part jamais d'office** (27 décembre 2026) : quand l'effort perçu est noté (feuille « Effort et sensations », fenêtre de la séance, ou séance faite ajoutée à la main), la feuille dit la séance enregistrée et propose « Analyser avec l'IA » ou « Fermer » (§ 5.5, E16 à E18) ; laissée, l'analyse se demande plus tard en rouvrant la séance (§ 5.5, 70). Demandée : l'attente commune, trois traits qui s'allument l'un après l'autre (« Analyse de ta séance avec l'IA… »), puis un texte de 1 000 caractères au plus, factuel, tiré de la fiche complète (nom, durée, distance, D+, intensité prévue, effort, sensations, douleur et où, commentaire), de la phase du plan, de la prochaine course (sans son nom), du profil utile et des 4 semaines d'avant. Le texte se range sur la séance (colonne `analyse_ia`, évolution 041) et se relit à l'ouverture de la séance. La refaire n'est proposé que si l'effort, les sensations, la douleur ou le commentaire ont changé. Le texte finit, quand le retour le justifie, par la proposition d'adapter le plan : le bouton « Adapter mon plan avec l'IA » lance alors la réadaptation ; sans clic, rien ne change. Ni cases cochées sans effort noté, ni séance à venir, ni commentaire seul ne la font proposer. Fonction `proposer-seances`, mode `analyse` (rien dans `propositions`). Réservé aux pilotes : un autre compte lit « Réservé aux comptes pilotes pour l'instant. ».
- **Questions sur l'analyse** (24 décembre 2026, § 5.5, 63 à 69) : trois questions au plus par séance, pour de bon, même si l'analyse est refaite. La réponse (600 caractères au plus) s'appuie sur le même contexte que l'analyse, sur l'analyse et sur les questions déjà posées ; une donnée absente (détail au kilomètre, météo) est dite absente, jamais inventée ; pas d'avis médical ; hors de l'entraînement, elle le dit en une phrase. Elle ne change jamais le plan : si la séance le justifie, « Adapter mon plan avec l'IA » s'affiche sous la réponse ; une contrainte donnée dans la question seule (un jour pris) est à noter dans le commentaire. Fonction `proposer-seances`, mode `question` : elle lit l'analyse et les échanges dans la base, compte les trois, et range elle-même la réponse (`questions_ia`, évolution 077), même si la page est fermée entre-temps. Une panne ne prend aucune des trois questions (« Réponse impossible pour l'instant, réessaie plus tard. », la question reste dans le champ). Dans la jauge de l'IA, une question compte avec les analyses de séance ; épuisée, « Demander » est grisé. Autre sport venu de Strava : les réponses se relisent, sans champ. Les questions suggérées arrivent avec l'analyse (`questions_suggerees`).
- **Séance de l'IA et réalisé** (20 novembre 2026, revu le même jour) : la saisie d'une séance saisie à la main est un formulaire : séance, précisions, **description**, durée, distance, D+, intensité. Le prévu d'une séance de l'IA se lit (nom, précisions, durée, distance, D+, intensité en trois traits, description en étapes numérotées en Accent), jamais en champs, **sans mention « Proposée par MyRunTools »** ; il ne se modifie pas : seule la **date** se change (§ 5.5, 22 et 59) ; l'écart avec le prévu se dit dans le réalisé et le commentaire, analysés par l'IA. La **description** (800 caractères au plus, une étape par ligne, évolution 043) donne le déroulé ; l'IA l'écrit **toujours** pour ses séances (au moins trois lignes pour une endurance simple), avec une allure ou une FC seulement si le profil fournit un repère. Le commentaire se saisit une fois la séance faite. Une séance faite montre la zone « Réalisé » : durée, distance, D+ (le prévu en repère), FC moyenne et FC max (30 à 250, moyenne au plus égale au max) ; l'allure moyenne se calcule. **La feuille « Effort et sensations »** (case « Faite » cochée depuis le Calendrier, Mon plan, En un coup d'œil ou Nutrition) porte la même zone « Réalisé », aux mêmes bornes. Le réalisé, quand il est saisi, remplace le prévu dans la charge (UA), les totaux « fait sur prévu » et Nutrition ; l'analyse de l'IA le compare au prévu (évolution 042). Le prévu n'est jamais écrasé.
- **Réadaptation** (lot 6b, revue le 20 nov. 2026) : lancée seulement par « Adapter mon plan avec l'IA » après l'analyse d'une séance faite (plus par un commentaire). Elle propose le bloc de la semaine en cours, motif « Réadaptation » ; la proposition en attente de ce bloc est abandonnée et les séances de l'IA non faites sont remplacées. Les commentaires des séances à venir non faites sont envoyés à l'IA comme contraintes.
- **Ce que reçoit l'IA en plus** (lot 6b) : pour chaque séance des 4 semaines passées, ce qui est renseigné de son retour (ressenti sur 10, douleur et où, fatigue sur 5, commentaire, jour d'origine si déplacée) ; les commentaires des séances du bloc ; la blessure en cours (description, depuis). Consigne : ces retours priment ; douleur forte ou blessure : séances faciles, dit dans la recommandation, sans avis médical.
- *(Historique, élément 10 : retiré le 19 nov. 2026.)* Avant : « Historique des propositions (n) », replié, sous la grille : une ligne par proposition (la reprise d'une proposition refusée par les garde-fous n'en fait qu'une) : date, bloc, motif (Proposer, Refaire, Réadaptation), statut (En attente, Acceptée, Abandonnée, Impossible à vérifier).
- **Budget de l'IA** (24 décembre 2026) : plus aucun nombre de propositions, d'analyses ou de mises à jour ; chaque réponse compte pour son coût dans la jauge du mois, commune à tout ce que fait l'IA ([Préférences](module-preferences-specification.md), § 6 bis). La reprise automatique après un garde-fou (essai 2) est notée sans compter. Épuisée : un plan commencé se termine (le site annonce ses blocs suivants, `suite`), une blessure en cours permet encore de l'alléger ; sinon le plan reste tel quel : « Ton IA du mois est épuisée : ton plan reste tel quel jusqu'au 1er nov. ». Les pilotes ne sont jamais arrêtés.
- **Ouverture de l'IA à tous les comptes** : tant que les secrets `BUDGET_IA` et `IA_OUVERTE` (« oui ») ne sont pas posés tous les deux, l'IA reste réservée aux pilotes (liste `PILOTES`) ; un autre compte reçoit « Réservé aux comptes pilotes pour l'instant. ».
- **Modèle** : Claude Sonnet 5.5 (effort moyen, format de réponse imposé ; repli automatique d'Anthropic si le modèle décline), réglable sans toucher au site (secret `MODELE`). Coût estimé : quelques centimes par proposition ; chaque appel range ses jetons dans la table des propositions, pour le mesurer.
- **Sécurité** : la clé de l'API ne figure jamais sur le site ni dans le dépôt. La fonction `proposer-seances` (Supabase Edge Function, `supabase/functions/proposer-seances/index.ts`) la garde en secret, vérifie l'utilisateur connecté, la liste des pilotes et le budget du mois, appelle l'API et range l'appel (table `propositions`, avec le jeton de l'utilisateur).
- **Réservé aux pilotes** (lot 3) : tant que la mention de l'envoi à l'IA n'est pas dans la politique de confidentialité (lot RGPD), seuls les comptes de la liste `PILOTES` (secret de la fonction) peuvent proposer ; les autres lisent « Réservé aux comptes pilotes pour l'instant. ».
- **Statuts d'une proposition** : brute (en attente), invalide (refaite par la reprise), échec (deux essais refusés, non comptée), acceptée, abandonnée. Une proposition en attente reste affichée tant qu'elle n'est ni acceptée ni abandonnée, même après avoir quitté la page.
- **Site partagé en lecture seule** : le plan et les séances s'affichent ; ni profil, ni proposition.

## 7. Données

| Donnée | Source | État |
|---|---|---|
| Rôle d'une course : objectif, préparatoire, plaisir | `courses.role` ; les `objectif_intermediaire` passent en `objectif` | Évolution à écrire |
| Durée de prépa, phases modifiées à la main | `formats.prepa_semaines`, `courses.prepa_semaines`, `plan_semaines` | Existe (évolution 009) |
| Profil d'entraînement (§ 5.2) | Table `profil_entrainement`, une ligne par utilisateur : tranches (`anciennete`, `volume_tranche`, `sortie_tranche`), `jours_course`, `jours_renfo`, `nb_sorties`, `nb_renfo`, `jour_long` (évolution 027 ; la semaine type de l'évolution 026 n'est plus employée), repère d'allure (`allure_type`, `vma` ou temps en secondes), `terrain`, `renfo_niveau`, `fc_max`, `fragiles` (antécédents et durée maximale supprimés, évolution 046) | Créée (évolution 024), en tranches (évolution 026, avec conversion du profil déjà saisi) |
| Séance enrichie : durée (min), distance (km), intensité (facile, modérée, intense) ; origine (saisie, IA) ; état (proposée, acceptée) | Table `seances`, nouvelles colonnes (les séances existantes : saisies, acceptées) | Créée (évolution 024) |
| Propositions : date, bloc, essai, modèle, jetons, statut, réponse, raisons d'un refus | Table `propositions`, écrite par la fonction, lue par le site ; `corrections` écrite par le site | Créée (évolution 025) ; `corrections` (évolution 056, passée) |
| Mode du plan (course ou maintien), distance d'entretien, temps visé | `profil_entrainement.plan_mode` (`course`, `forme` ; `course` par défaut), `forme_distance` (`courte`, `moyenne`, `longue`) ; `courses.temps_vise_s` (secondes, vide pour Finir) ; `allure_type` accepte `5km` | Évolution 064, passée |
| Engagement, temps disponible, plus gros volume, test (§ 4.3, § 4.4, § 5.0 bis ; le but reste `courses.temps_vise_s`) | `profil_entrainement.engagement` (`douceur`, `equilibre`, `engage` ; vide : Équilibré), `volume_max_tranche` (tranches de `volume_tranche`, ou `idem`), `duree_max_semaine_min`, `duree_max_longue_min` (vides : Selon le plan) ; `seances.test_m` (distance des 6 min, m) | Évolution 069, à écrire |
| Usage de l'IA : compte, date, usage (stratégie, lecture, analyse) | Table `usage_ia`, une ligne par appel accepté ; le compte la lit et y ajoute, sans modifier ni supprimer | Créée (évolution 059) |
| L'avis du coach | `seances.avis_ia` (500 caractères au plus, évolution 080) |
| Questions sur l'analyse d'une séance | `seances.questions_suggerees` (trois textes au plus, écrits par le site), `seances.questions_ia` (`[{ question, reponse, le }]`, trois au plus, écrites par la fonction) ; sans ces colonnes, le bloc ne s'affiche pas | Créées (évolution 077) |
| Semaine adaptée à la demande du coureur (§ 5.6) | `semaines_adaptees`, une ligne par semaine : `lundi`, `demande` (200 caractères), `jours_ouverts` | Créée (évolution 078) |

Ce qui se calcule n'est jamais rangé : préparations, phases non modifiées, jours de récupération, alertes, trajectoire (§ 4.1).

### 7.1 Remise à zéro d'un compte pilote

Deux versions, à coller dans l'éditeur SQL de Supabase, en remplaçant `ADRESSE` par l'adresse du compte (jamais écrite dans le dépôt). À la demande « reset », Claude donne les deux, la légère d'abord.

**Remise à zéro légère** : pour retester le parcours de Mon plan comme un premier plan. Elle efface les réponses du parcours, le plan (propositions de l'IA, phases réglées à la main, séances de l'IA pas encore faites), le rôle, la durée de préparation et le temps visé des courses. Elle garde les mesures, la santé (FC max, points fragiles, blessure en cours), la licence ou le PPS, le renforcement, le terrain, la VMA et les temps de référence (le repère d'allure est redemandé, prérempli), Strava et les séances saisies ou faites. Les séances faites des 4 dernières semaines comptent dans le point de départ (§ 4.1), comme pour un nouvel inscrit relié à Strava. Une blessure en cours fait passer le plan En douceur (§ 4.3) : l'effacer avant dans Mon profil si elle est guérie.

```sql
do $$
declare u uuid := (select id from auth.users where email = 'ADRESSE');
begin
  if u is null then raise exception 'compte introuvable'; end if;
  -- Réponses du parcours (le reste de Mon profil est gardé)
  update profil_entrainement set niveau = null, engagement = null, volume_tranche = null, sortie_tranche = null,
    volume_max_tranche = null, allure_type = null, jours_course = null, nb_sorties = null, jour_long = null,
    duree_max_semaine_min = null, duree_max_longue_min = null, plan_mode = 'course', forme_distance = null, forme_debut = null
  where utilisateur = u;
  -- Le plan : propositions de l'IA, phases réglées à la main, séances de l'IA pas encore faites
  delete from propositions where utilisateur = u;
  delete from semaines_adaptees where utilisateur = u;
  delete from plan_semaines where utilisateur = u;
  delete from seances where utilisateur = u and origine = 'ia' and not faite;
  -- Courses sans rôle, ni durée de préparation, ni temps visé
  update courses set role = null, prepa_semaines = null, temps_vise_s = null where utilisateur = u;
  update preferences set plan_maj = null, course_cap = null where utilisateur = u;
end $$;
```

**Remise à zéro complète** : un compte comme neuf pour Mon plan. Le prénom, le nom, les courses, le Palmarès, Nutrition et les préférences d'affichage ne sont pas touchés.

```sql
do $$
declare u uuid := (select id from auth.users where email = 'ADRESSE');
begin
  if u is null then raise exception 'compte introuvable'; end if;
  -- Profil : mesures de Mon profil (les Premiers pas les redemandent)
  update profils set sexe = null, naissance = null, poids = null, taille = null,
    pointure = null, fc_repos = null, vo2max = null, activite = null where id = u;
  -- Réponses du parcours et blessure en cours
  delete from profil_entrainement where utilisateur = u;
  -- Plan : propositions de l'IA, phases réglées à la main, toutes les séances (saisies, de l'IA, faites)
  delete from propositions where utilisateur = u;
  delete from semaines_adaptees where utilisateur = u;
  delete from plan_semaines where utilisateur = u;
  delete from seances where utilisateur = u;
  -- Activités importées de Strava (sans cela, un nouvel import les voit « déjà importées »)
  delete from activites where utilisateur = u;
  -- Ressentis, passages et bilans des courses courues
  delete from bilans_course where utilisateur = u;
  -- Connexion Strava (l'accès reste accordé chez Strava : « Connecter » le retrouve)
  delete from connexions_strava where utilisateur = u;
  -- Courses sans rôle, ni durée de préparation, ni temps visé (le but) ; date du dernier changement de saison et cap par défaut
  update courses set role = null, prepa_semaines = null, temps_vise_s = null where utilisateur = u;
  update preferences set plan_maj = null, course_cap = null where utilisateur = u;
end $$;
```

Irréversible : l'effort, les sensations, le réalisé et les analyses de l'IA partent avec les séances, le ressenti et le bilan des courses courues aussi ; les activités importées de Strava aussi (un nouvel import les recrée).

## 8. Lots de construction

1. **Trame de saison et règles de combinaison, sans IA**. **Construit** (8 novembre 2026) : calcul dans `composants/preparation.js` (`planSaison`, `phaseDe`, `reperesDuJour`), page `preparation.html` et composant `composants/plan-saison.js` ; rôles fusionnés (évolution `023-roles-objectif.sql`, à coller dans l'éditeur SQL) ; le Calendrier et Nutrition lisent la phase du plan de préparation.
2. **Profil d'entraînement et séances enrichies**. **Construit** (8 novembre 2026) : évolution `024-profil-entrainement.sql` (à coller dans l'éditeur SQL), fenêtre « Mon profil » et état du profil sur la page Préparation ; durée, distance et intensité facultatives dans la fenêtre d'une séance ([Calendrier](module-calendrier-specification.md), § 4.4). Leur affichage dans les vues viendra avec les séances proposées (lot 3).
3. **Fonction côté serveur et proposition d'un bloc**. **Construit** (9 novembre 2026), réservé aux pilotes : fonction `supabase/functions/proposer-seances/index.ts` (à créer dans le tableau de bord de Supabase, avec ses secrets `ANTHROPIC_API_KEY` et `PILOTES`), évolution `025-propositions.sql`, composant `composants/seances-ia.js` (contexte, garde-fous, essais) et affichage dans `plan-saison.js`. Ouverture à tous : après la mention de l'envoi à l'IA dans la politique de confidentialité (lot RGPD).
4. **Un seul plan** (12 novembre 2026, construit) : page « Mon plan », courses du plan et leur avis, préparatoire conseillée (§ 3.5, 5.1, 5.4) ; sans évolution de la base.
5. **Profil du coureur** (page « Mon profil », un onglet de plus : mesures, niveau, ma semaine, santé, connexions ; temps de référence saisi ou tiré du Palmarès).
6. **Adaptation**. 6a **construit** (12 novembre 2026) : retour sur une séance, déplacer avec un conseil, détail dans les vues (§ 5.5), blessure en cours dans Mon profil, mention des données de santé ; évolution `034-retour-seance.sql`. 6b **construit** (12 novembre 2026) : réadaptation et historique (§ 6) ; évolution `035-motif-proposition.sql` ; fonction `proposer-seances` à recoller (motif, plafond hors réadaptation, consigne des retours).
7. **Refonte de Mon plan, étape 1 : construire mon plan** (17 novembre 2026, construit) : parcours `composants/plan-parcours.js` (§ 5.0), niveau dans Mon profil, repère sur marathon, rôle Objectif donné dans Mon plan seulement, « Cap sur » le dernier Objectif ; évolution `038-construire-mon-plan.sql`. Étapes suivantes : la vue d'ensemble du plan, ajouter une course préparatoire, ajouter le renforcement.
8. **Trajectoire du plan** (§ 4.1) **construit** (28 novembre 2026) : `trajectoire` dans `composants/preparation.js` (sans IA), envoyée avec chaque bloc et vérifiée par les garde-fous de `composants/seances-ia.js` ; l'IA rend aussi le D+ prévu de chaque séance (`denivele_m`, colonne existante) ; consigne de `proposer-seances` revue (**fonction à recoller** dans Supabase) ; message de « Régler les phases » ; sans évolution de la base. Contrôles : groupe `preparationTrajectoire`.
9. **Semaine bâtie à partir des séances** (§ 4.3, § 4.4, § 5.0 bis ; n° 41, construit le 21 décembre 2026) : but pour tous les formats, engagement, temps disponible, plus gros volume sur 12 mois, test de 6 min, sortie longue en durée en trail ; évolution 069 ; fonction `proposer-seances` à recoller.

## 9. Questions ouvertes

- [x] **Construction des séances et maintien** (§ 2.1, § 4.2, validé le 20 décembre 2026) : les sorties longues visées du maintien (10, 16, 24 km) et leurs plafonds ; le plancher de volume à 70 % de V₀ ; les doses de départ et la progression ; le plancher de 15 min de seuil et 8 min de VMA ; aucun nouveau type de séance (allure de course en détail du libellé, « tempo » = Seuil) ; l'écran Ton but en route seulement. Sources à relire sur les pages entières.
- [x] **Calendrier et maintien** (22 décembre 2026) : le Calendrier lit Mon profil (jour de la sortie longue, maintien) ; les semaines d'Allègement et de récupération du maintien y ont leur fond, l'Entretien n'en a pas.
- [x] **Rôles** : trois rôles, Objectif, Préparatoire et Plaisir ; l'intermédiaire passe en Objectif ; Plaisir compte pour la récupération et les alertes (retenu le 8 novembre 2026).
- [x] **Plusieurs Objectifs** : une préparation par Objectif ; alerte sous 12 semaines d'écart (retenu le 8 novembre 2026).
- [x] **Valeurs des règles** : sources publiées (§ 3.2) ; km-effort pour le trail (retenu le 8 novembre 2026).
- [x] **Profil** : champs du § 5.2 (retenu le 8 novembre 2026).
- [x] **Plafond** : 4 propositions par mois (retenu le 8 novembre 2026 ; remplacé le 24 décembre 2026 : une limite par mois, commune à tout ce que fait l'IA, § 6).
- [x] **Phases Récupération et Entretien** : Récupération en rose, Entretien sans fond (retenu le 8 novembre 2026, [design](design.md), § 10).
- [x] **Place dans le menu** : à cocher dans les Préférences, comme Nutrition (retenu le 8 novembre 2026).
- [x] **Progression** : plus de règle sur le volume d'une semaine à l'autre (la règle des 10 % n'est pas établie) ; la hausse se borne par séance, à 110 % de la plus longue des 30 jours d'avant (Frandsen, Nielsen et al., 2025), et suit la trajectoire (§ 4.1, retenu le 28 novembre 2026).
- [x] **Chiffres de la trajectoire** (§ 4.1), validés le 28 novembre 2026 : sortie longue à 80 % de la distance ; plafonds de durée par format ; facteur de D+ de 50 à 100 % ; part de la sortie longue dans le volume selon le nombre de sorties ; allègement à 70 % ; SL₀ et V₀ à la borne basse des tranches (remplacé le 21 décembre 2026 : milieu de la tranche, le plus haut de la déclaration et du mesuré ; 30 min au moins par sortie).
- [x] **Un seul plan** : page « Mon plan », phases réglées sur l'Objectif, avis des courses, préparatoire conseillée, « Passer en Plaisir » (retenu le 12 novembre 2026).
- [x] **Sources de la préparatoire conseillée** : vérifiées sur les pages entières (12 novembre 2026).
- [ ] **Préparatoire avant un ultra** : bornes de distance à fournir (« environ 50 km », « environ 80 km ») ; en attendant, Plaisir.
- [ ] **Saison raccourcie** : faut-il une durée minimale sous laquelle la seconde saison n'a pas de base du tout ?

- [x] **Semaine bâtie à partir des séances, but, engagement, temps disponible, test** (§ 4.3, § 4.4, § 5.0 bis ; validé le 21 décembre 2026, chiffres en choix du module) :
  - les durées par niveau (tableau du § 4.3) ; moins de séances plutôt que des séances trop courtes, jamais de séance sans durée minimale ;
  - deux questions sans recouvrement : le **but** (Finir, Viser un temps) règle le contenu ; l'**engagement** (En douceur, Équilibré, Engagé ; dans Mon profil) règle la quantité ; « Finir bien » et « Performer » abandonnés ;
  - hausse bornée selon l'engagement (110, 115, 120 %) ; la sortie longue reste à 110 % de la plus longue séance des 30 jours d'avant pour tous ;
  - Engagé possible pour un Débutant, avec la hausse et les qualités d'Équilibré ; blessure en cours : En douceur d'office ; le saut de départ montré au récapitulatif (n° Q11) ;
  - en trail, la sortie longue visée à 80 % du km-effort, à la vitesse d'endurance ; le temps visé prérempli par Riegel sur le km-effort ;
  - le test de 6 min pour tous les niveaux ;
  - le temps disponible revient (la « Durée maximale d'une séance » avait été retirée le 21 novembre 2026), en deux durées ; par défaut « Selon le plan » : c'est le plan qui décide ;
  - au glossaire, à la construction : **But** (Finir, Viser un temps), **Engagement** (En douceur, Équilibré, Engagé), **Temps visé**, **test de 6 min**, **Selon le plan**.
- [x] **Autres sports** : pas de question dans le parcours ; aucune séance d'un autre sport (vélo compris) tant que le coureur ne l'a pas demandée (retenu le 21 décembre 2026).
- [ ] **Sources de la construction** : Koop, *Training Essentials for Ultrarunning*, et Daniels, *Daniels' Running Formula*, en priorité ; puis Pfitzinger (*Faster Road Racing*, *Advanced Marathoning*) et *Training for the Uphill Athlete*. Seules des règles d'une ligne, avec leur référence, entrent dans la spécification ; aucune page de livre dans le dépôt. Sans source, une règle reste marquée « choix du module ».
- [x] **Fréquence cardiaque dans une séance** (§ 5.7) : construite le 29 décembre 2026 ; sans FC de repos, aucun battement ; pas de question dans le parcours ; Z3 acceptée en montée ; invitation un jour par mois au plus, trois fois ; stratégie d'une course et FC max vue par Strava dans le même lot.

## 10. Contrôles

Jeu d'essai, données fictives, au mardi 20 octobre 2026, thème Bleu et orange : les courses du [jeu d'essai d'Objectif](module-objectif-specification.md) (§ 10), avec ces rôles et ces formats.

| Course | Date | Format, distance, D+ | Rôle | Statut |
|---|---|---|---|---|
| Trail du Lac | dim. 15 nov. 2026 | Trail court, 24 km, 650 m | Préparatoire | Confirmée |
| Corrida de Noël | dim. 13 déc. 2026 | 10 km route, 10 km, 40 m | Plaisir | Confirmée |
| Trail des Gorges | dim. 7 mars 2027 | Trail long, 45 km, 2 100 m | Objectif (ex-intermédiaire) | Confirmée |
| Trail des Cimes | dim. 30 mai 2027 | Trail long, 42 km, 2 500 m | Préparatoire | Option |
| Ultra du Plateau | sam. 26 juin 2027 | Trail long, 55 km, 2 800 m | Préparatoire | Option |
| Trail des Crêtes | sam. 28 août 2027 | Ultra-trail, 60 km, 3 500 m | Objectif | Confirmée |

Résultats attendus, trame :

- Deux préparations : vers le Trail des Gorges (16 semaines, du lun. 16 nov. 2026 au dim. 7 mars 2027 ; phases du [Calendrier](module-calendrier-specification.md), § 10, plan du Trail des Gorges), puis vers le Trail des Crêtes (16 semaines, du lun. 10 mai au sam. 28 août 2027 ; affûtage les semaines du 16 et du 23 août).
- Avant la première préparation : Entretien (semaines du 19 octobre au 9 novembre). Après le Trail des Gorges : Récupération jusqu'au sam. 17 avril 2027 (66 km-effort, 41 jours), puis Entretien jusqu'au dim. 9 mai.
- Trail du Lac (Préparatoire) : jours allégés du jeu. 12 au sam. 14 novembre ; récupération de 8 jours (24 km), jusqu'au lun. 23 novembre : la semaine du 16 novembre, première de la préparation, est en Récupération (sans sortie longue) ; celle du 23, en Base, a la sortie longue.
- Corrida de Noël (Plaisir) : repos le sam. 12 décembre ; récupération de 3 jours, jusqu'au mer. 16 décembre ; la phase de ses semaines ne change pas.
- 25 semaines entre les deux Objectifs : pas d'alerte. Options (Cimes, Plateau) en pointillé, sans règle.
- Ultra du Plateau confirmé et reculé au sam. 31 juillet 2027 : 55 km, récupération de 18 jours, jusqu'au mer. 18 août ; alerte « Récupération dans un affûtage » (affûtage du Trail des Crêtes dès le lun. 16 août) ; pas d'alerte « Préparatoire trop proche » (4 semaines avant). À sa date (26 juin), aucune alerte.
- Trail des Cimes confirmé et avancé au sam. 14 août 2027 : alertes « Préparatoire trop proche » (14 jours avant un ultra-trail) et « Récupération dans un affûtage ».
- Trail des Crêtes avancé au dim. 2 mai 2027 : alerte « Objectifs trop proches » (8 semaines) avec la suggestion de passer l'un en Préparatoire ; la seconde saison commence le lun. 8 mars, raccourcie.
- Calendrier : le mardi 20 octobre sans fond (Entretien) ; le lun. 30 novembre en Base (préparation du Trail des Gorges), plus en affûtage de la Corrida de Noël.

Résultats attendus, trajectoire (§ 4.1, § 4.3), préparation du Trail des Gorges passé sur route (format Marathon, pour une sortie longue en km ; 45 km, 2 100 m ; Base S1-S3, S5-S6 ; Allègement S4, S8, S12 ; Développement S7, S9-S11, S13-S14 ; Affûtage S15-S16), profil : 3 sorties, terrain Montagne ; séances faites : 15 km au plus, V₀ 30 km ; SL₀ 21,1 km (le semi couru le 4 octobre) :

| Semaine | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Sortie longue (km) | 22 | 23,5 | 25 | 10 | 26,5 | 27,5 | 29 | 20 | 30,5 | 31,5 | 33 | 23 | 34,5 | 36 | 18 | — |
| D+ (m) | 560 | 650 | 740 | 40 | 840 | 930 | 1 050 | 720 | 1 160 | 1 270 | 1 400 | 980 | 1 540 | 1 680 | 840 | — |
| Volume (km) | 32,5 | 35 | 37 | 27,5 | 39 | 41 | 45 | 31 | 46,5 | 47,5 | 49 | 34 | 50,5 | 52 | 26 | 18,5 |

- Volume : la somme des séances (§ 4.3). SLpic 36 km ; référence d'affûtage 45,5 km. Avec une course courue de 24 km le 11 octobre et aucune séance faite : SL₀ 24 km, sortie longue de 25 km en S1. S4 : la Corrida de Noël (10 km, 40 m) tient lieu de sortie longue.
- Durées minimales (§ 4.3) : Intermédiaire, une Endurance de 20 min refusée (« Endurance de 20 min, 30 min au moins »), un Décrassage de 20 min accepté ; Débutant, une Endurance de 20 min acceptée, de 15 min refusée.
- Trois quarts : même course courue de 24 km, aucune séance faite (V₀ 10 km) : volume de 35,5 km en S1 (la sortie longue de 25 km et deux séances à leur minimum) ; hors affûtage, aucune sortie longue au-delà de 75 % de sa semaine. Garde-fous : à distance égale, la sortie longue retenue est celle qui porte le plus de D+.
- SL₀ de 40 km (visée atteinte d'emblée) : sorties longues 36 · 28,5 · 36 · 10 · 28,5 · 36 · 28,5 · 19,5 · 36 · 28,5 · 36 · 25 · 28,5 · 36 · 18.
- Trail du Lac (dim. 15 novembre) : une Endurance le lundi 16 refusée, un Décrassage accepté ; une « Sortie longue » le samedi 14 refusée.
- Calendrier, vue Mois et export : la carte d'une séance avec D+ porte « 620 m D+ » devant son détail.
- Terrain Vallonné : D+ plafonné à 500 m dès la semaine 2. Terrain Pas de dénivelé : D+ à 0 (sauf une course de la semaine, son propre D+), au moins une séance de côtes par semaine de développement reste demandée.
- S4 réglée à la main en Affûtage : calculée en Allègement (sortie longue : la Corrida), message dans « Régler les phases ».
- Garde-fous, semaine S6 (41 km, sortie longue de 27,5 km et 930 m ; 26 km saisis le 6 décembre) : conforme, acceptée ; D+ de 300 m, un volume sous les 41 km (« il faut 41 km »), ou une sortie longue au-delà de 110 % refusés ; sans séance modérée, refusée ; les 26 km en séance de l'IA du bloc (remplacée) ne comptent pas, une course courue de 26 km le 5 décembre compte. La semaine 16 à 25 km passe (la course Objectif ne dispense pas du contrôle), au-delà de 59 % de la référence d'affûtage elle est refusée.
- Sortie longue de 36 km au-delà de 4 h à l'allure du coureur : acceptée plus courte, à 4 h.
- En trail (format d'origine, 3 séances, 8 km/h) : visée de 240 min (plafond du Trail long ; 80 % du km-effort feraient 396 min) ; SL₀ 158 min (le semi couru, à sa durée estimée) ; sorties longues 165 · 172 · 180 · course · 187 · 195 · 202 · 141 · 210 · 217 · 225 · 157 · 232 · 240 · 120 min ; S6 : 195 min, environ 19 km et 660 m, semaine de 32,5 km. Garde-fou : une sortie plus longue que l'estimation en km acceptée ; 156 min refusés (« il faut 195 min (- 15 % à + 5 %) »).

Résultats attendus, vue d'ensemble (§ 5.1, depuis le 19 nov. 2026 ; ils remplacent ceux de la page d'avant ci-dessous, gardés pour les règles) :

- Carte : « Trail des Gorges », « dim. 7 mars 2027 · 45 km · 2 100 m D+ », « 137 j », les boutons Mon profil, Changer d'Objectif, Personnaliser ; sur le site partagé, sans boutons ni « + ».
- Frise : du lun. 19 oct. 2026 au lun. 25 oct. 2027, la semaine du 19 octobre cerclée ; Entretien jusqu'au 9 novembre, Récupération la semaine du 16 novembre, Base dès le 23, Récupération du 8 mars au 12 avril, saison du Trail des Crêtes dès le 10 mai ; ▲ Trail du Lac dans la semaine du 9 novembre ; un bloc par suite de semaines de même phase (Entretien du 19 octobre au 9 novembre : un bloc, « Entretien » écrit une fois) ; « 1er févr. », « 1er mars » ; seule la flèche « › » au départ, puis les deux ; une case mène à `calendrier.html#semaines=` sa semaine. Au 30 novembre : la frise part du 16 novembre.
- Ni état du profil, ni « En cours »/« Tout », ni plein écran, ni historique, ni courses du plan, ni « Proposer les séances ».
- Trail des Gorges en 8 semaines : « Plan court : 8 semaines (12 au minimum) ».
- IA : à l'arrivée sans proposition, « Compléter mon plan avec l'IA », aucun appel ; touché, 12 séances écrites, propositions acceptées (5 blocs jusqu'à l'Objectif) ; recommandation de trois phrases : deux montrées ; au retour, rien à proposer ; saison changée, « Mettre à jour mon plan » touché : le plan est refait (5 appels, les quatre derniers annoncés `suite`), la séance de l'IA non faite est remplacée, la saisie et la faite restent ; une proposition en attente d'avant s'écrit sans appel ; IA du mois épuisée : un appel, le plan reste tel quel, c'est dit ; profil incomplet : « Compléter mon profil », aucun appel ; une séance faite et commentée : l'analyse puis « Adapter mon plan », seulement au toucher.
- Propositions de Mon plan (43, groupe `planPropose`), au 20 octobre 2026, plan couvert par cinq propositions du 19, 1200 et 390 px, aucun appel avant le toucher : plan à jour, rien ; saison changée le 19 : « Ta saison a changé le 19 oct. À refaire : les 19 semaines à venir. » ; jours changés le 20 : « Ton profil a changé aujourd'hui. À refaire dès cette semaine. » ; blessure du 20 : titre en Alerte, « Alléger mon plan », sans « Plus tard » ; trois blocs sur cinq : « … du 11 janv. au 7 mars. », deux appels au toucher ; le 18 novembre, 9 séances faites sur 12 : « Réviser 4 semaines ». « Plus tard » : le bandeau se vide, le menu ⋯ garde « Mettre à jour mon plan avec l'IA », de même à la visite suivante ; touché, 5 blocs ; nouveau changement : la proposition revient. Proposition restée en attente : écrite sans appel. IA épuisée : bouton grisé, sauf avec une blessure. Phases réglées, ou préparatoire ajoutée depuis Mon plan : « Ton plan n'est plus à jour » aussitôt, aucun appel ; phases de « Personnaliser » : les 5 blocs suivent.
- IA fautive (audit du plan, lot 6) : une IA simulée bâtit chaque bloc à partir du contexte envoyé ; sage, les 5 blocs s'écrivent du premier coup. Chaque faute de l'essai 1 (course recopiée, jour passé, deux séances le même jour, volume faux au bloc 2) est refusée et l'essai 2 écrit ; l'année fausse (2012) est ramenée dans le bloc et écrite du premier coup ; deux essais fautifs : le bloc reste sans séance, « refusées par les vérifications », les autres s'écrivent ; réponse coupée : rien d'écrit ; page quittée pendant l'essai 1 fautif : à la visite suivante, refusé (« échec »), puis « Compléter mon plan » écrit le bloc. Aucune anomalie du bilan de santé (`supabase/bilan-plan.sql`) dans la base.
- Fil de six semaines (20 octobre au 1er décembre 2026, 12 visites ; une faute de l'IA un appel sur deux) : séances faites (une sur sept oubliée), une déplacée, profil modifié, saison changée avec deux pages ouvertes en même temps, semaine de course, récupération, revue des 4 semaines : après chaque visite, ni séance un jour de course ou le lendemain, ni deux séances de course le même jour, ni deux séances dures de suite, ni séance écrite un jour passé, ni course recopiée, ni date fausse ; aucune erreur JavaScript.
- Mise à jour (lot 1) : Mon profil, « Points fragiles » enregistré sans changement : `maj` inchangé ; changé : `maj` seul ; une blessure : `maj` et `maj_semaine`. Plan écrit le 20 octobre, repère d'allure changé le 21 : 5 blocs refaits, les séances du 22 et du 24 octobre gardées (mêmes séances), toutes les suivantes remplacées ; l'IA reçoit le jeudi 22 sans jour possible, « semaine en cours gardée : aucune séance ». Avec `maj_semaine` : la semaine en cours refaite aussi. Aucune anomalie du bilan de santé.
- Écriture sûre (lot 4) : plan écrit le 20 octobre, profil changé le 21 : 3e bloc refusé deux fois : 4 appels, aucune séance changée, blocs 1 et 2 « abandonnée », message « Mise à jour pas encore possible (semaines du 14 déc. au 10 janv. refusées par les vérifications) : ton plan reste tel quel, réessaie plus tard. » ; le 22, la mise à jour encore proposée, touchée : 5 blocs écrits. Panne de la base à l'écriture : l'ancien plan entier, « Enregistrement impossible pour l'instant. ». Proposition d'une autre page rangée 30 s avant : au toucher, aucun appel, « Ton plan est déjà en cours de mise à jour… », sans bouton ; une minute plus tard, il revient, la mise à jour se fait (5 blocs). Proposition en attente d'une mise à jour interrompue : abandonnée quand la mise à jour est demandée.
- Sommes ajustées (lot 7) : essai 1 du bloc 2 avec les endurances à 150 % ou à 60 % de leur distance, ou la sortie longue à 140 % ou à 60 % : 5 appels (aucun essai 2), proposition « acceptée », chaque semaine comparée écrite avec son volume à 10 % près et sa sortie longue de - 15 % à + 5 % (en durée en trail) ; endurances de 27 min (30 min au moins) : allongées à 30 min ; même chose sur route (sortie longue en km).
- Course changée après coup (lot 3) : plan écrit le 20 octobre ; le 21, une course confirmée le sam. 5 décembre (jour d'une sortie longue écrite) : à l'ouverture, la séance du 5 décembre est retirée ; IA en échec : les autres séances gardées, « Mise à jour pas encore possible… » ; IA sage : mise à jour (5 blocs), la course dans le contexte, aucune séance ce jour-là ni le lendemain. Une option confirmée : la même chose. Déclencheur (essayé sur un Postgres) : option ajoutée ou déplacée, lieu changé, course courue : rien ; option confirmée, distance changée, repassée en option, abandonnée avant, retirée : `plan_maj` posé ; suppression d'un compte : rien de recréé.
- Choix du coureur (lot 2) : plan écrit le 20 octobre ; le 21, l'endurance du jeu. 5 novembre déplacée au ven. 6, celle du jeu. 12 commentée (« genou sensible, plutôt du plat »), puis Mon profil change : mise à jour (5 blocs), la séance déplacée gardée le 6 novembre et vue par l'IA (« déplacée ici par le coureur ») ; la séance commentée refaite, son commentaire dans le contexte ; aucune anomalie. IA fautive qui place une endurance le 6 novembre : refusée (« jour déjà pris par une séance gardée »), essai 2 écrit, la séance gardée seule ce jour-là.
- Règles vérifiées (lot 5) : une séance « Seuil » de 55 min un jour allégé (12 au 14 novembre) : refusée (« jour allégé, une séance courte et facile au plus »), essai 2 écrit ; la sortie longue échangée avec la séance du mardi : refusée (« sortie longue loin de son jour »), essai 2 écrit. Course reçue de Strava le jour d'une séance prévue : voir Mes stats, § 8.

Résultats attendus, page et profil :

- Titre « Trail des Gorges », dessous « dim. 7 mars 2027 · 137 j », puis « Entretien » (place de la semaine) ; ni état de la semaine ni titre « Bloc en cours » ; frise « Saison » par défaut, de la semaine du 19 octobre 2026 à celle du 1er mars 2027, nom de la phase écrit sur la barre ; « Tout » : de la semaine du 19 octobre 2026 à celle du 25 octobre 2027 (fin de la récupération du Trail des Crêtes, 59 jours) ; courses de la frise : Trail du Lac (Préparatoire), Corrida de Noël (Plaisir), Trail des Gorges (Objectif), Trail des Cimes, Ultra du Plateau et Trail de la Forêt (options), Trail des Crêtes (Objectif) ; aucune alerte : rien d'affiché. Plein écran : un rond sur ordinateur, aucun sur téléphone.
- Cette semaine : une ligne, « Cette semaine · Aucune séance prévue · Calendrier › », le lien vers `calendrier.html#semaines=2026-10-19` ; ni lignes de jours ni « + ». Au 9 novembre, au Calendrier : « Allégé » sur les lignes du 12 au 14 novembre.
- Fil du plan rejoué sur 18 dates (un trail, un marathon, un 10 km), sans autre séance notée : trail, 20 oct. « Ta plus grosse sortie longue : 04:00:00, la semaine du 15 févr. Tu pars de 02:38:00. » ; 22 févr. et 6 mars « Place à l'affûtage… » ; 7 mars « C'est aujourd'hui : départ à 7 h 30. » ; avec 3 h le 10 janvier et 01:15:00 les autres dimanches, 15 févr. : « Ta plus grosse sortie longue est passée… ». Jamais « Place à l'affûtage » hors de l'affûtage ni « en côtes » sur route.
- Après le Trail des Gorges (Trail des Crêtes en option) : 8 mars, « Course courue », « Saisir ton résultat », récupération jusqu'au sam. 17 avr. ; résultat de 07:12:40, affiché ; 18 avril, le parcours. Trail des Crêtes confirmé : la page passe à lui, la récupération dans le bandeau.
- Mercredi de la semaine 1, sortie longue prévue de 02:10:00 : un footing de 50 min ou de 1 h 50 n'est pas « faite », 1 h 51 l'est.
- Préparatoire de 55 km et 2 100 m avant le Trail des Gorges : « est plus dure que » ; de 50 km (8 % de plus) : pas d'alerte.
- Récupération, une seule consigne (§ 3.3), au 17 novembre : bandeau « Trail du Lac : récupération jusqu'au lun. 23 nov., séances faciles seulement. » ; semaine 1 en Récupération, « Pas de sortie longue », dans Mon plan comme dans Mon calendrier ; jour de sortie longue lundi : la semaine 2 aussi. Deux Objectifs, le premier (45 km, 2 100 m D+) le 6 décembre : récupération jusqu'au 16 janvier sans suite ; jusqu'au 27 décembre si la préparation suivante commence le 28 ; jusqu'au 21 (15 jours) si elle commence le 7. « Sortie longue » de l'IA refusée le 22 novembre, acceptée le 24.
- Au 30 novembre, au Calendrier : plus aucune récupération ; place de la semaine « Semaine 3 sur 16 · Base ».
- Calendrier, mars 2027 : affûtage le 2 mars, Récupération le 9, d'une autre couleur.
- Sans Objectif à venir : le message, pas de frise. Site partagé en lecture seule : la saison s'affiche, sans « + ».
Résultats attendus, un seul plan (§ 3.5 et 5.4) :

- Courses du plan, dans l'ordre : Trail du Lac (Possible : 16 semaines avant Trail des Gorges, conseillé 4 à 6), Corrida de Noël (Possible), Trail des Gorges (Objectif, rond « Régler les phases »), Trail des Cimes (Possible, 12 semaines avant Trail des Crêtes, conseillé 4 à 8), Ultra du Plateau (Possible ; reculé au 31 juillet, Déconseillée : récupération jusqu'au mer. 18 août 2027, sur l'affûtage de Trail des Crêtes ; sources Daniels et Bosquet ; pas de « Passer en Plaisir »), Trail de la Forêt (Conseillée : 8 semaines avant Trail des Crêtes), Trail des Crêtes (Objectif) ; ordre de la page : le bloc, les courses du plan, la préparatoire conseillée.
- Préparatoire conseillée : « avant Trail des Gorges : un trail de 21 à 30 km, sur un terrain proche, du dim. 24 janv. 2027 au dim. 7 févr. 2027. », sources Marathon Handbook et Laura Norris, aucune course repérée, « + Course » (fiche : Confirmée, Préparatoire ; « + Course » sur téléphone).
- Une course repérée le dim. 31 janvier 2027 : proposée avec « Confirmer » ; confirmée, elle passe Préparatoire et Conseillée (« 5 semaines avant Trail des Gorges : dans la fenêtre conseillée (4 à 6 semaines) ») ; la préparatoire conseillée disparaît.
- La Corrida de Noël en Préparatoire le lun. 15 février 2027 : Déconseillée (« à 20 jours de Trail des Gorges (3 semaines conseillées) »), « Passer en Plaisir » ; après confirmation : rôle Plaisir écrit, Possible.
- Rond « Régler les phases » sur la frise (Trail des Gorges) et sur chaque Objectif des courses du plan, jamais sur une autre course ; 20 semaines et une semaine en Base : durée écrite sur l'Objectif, seule la semaine modifiée rangée ; « Revenir aux règles générales » : plus rien de rangé.
- Page du Trail des Gorges, même par un ancien lien en `#preparation` : ni rubrique Préparation, ni phases, ni avis, ni lien vers Mon plan ; la page s'ouvre en haut, sans erreur.
- « Régler les phases » du Trail des Gorges : Base 3, Allègement 1, Base 2, Développement 1, Allègement 1, Développement 3, Allègement 1, Développement 2, Affûtage 2 semaines ; sur téléphone, la frise défile de gauche à droite dans la fenêtre. Format sans durée : pas de saison, la carte montre l'Objectif suivant.
- Onglet, titre de page et lien d'En un coup d'œil : « Mon plan ».

Résultats attendus, profil :

- Profil vide : « Profil à compléter : je cours depuis, distance par semaine, plus longue séance récente, ma semaine, repère d'allure. » ; la liste : « Indispensable pour proposer tes séances » (« 0 sur 5 », cinq « À renseigner ») et « Pour affiner (facultatif) », 9 lignes ; ni astérisque ni phrase sur le site partagé.
- « Je cours depuis » : cinq tranches ; « 3 à 6 ans » s'enregistre aussitôt, retour à la liste, « 1 sur 5 ».
- La fenêtre est la feuille d'une course : croix ronde, aucun bouton « Fermer ». Sur ordinateur : même taille pour la liste et les neuf questions, glissement vers la droite à l'ouverture d'une question, vers la gauche au retour.
- Ma semaine : jours pour courir mardi, jeudi, samedi, dimanche ; « 8 » sorties refusé (« Un chiffre de 0 à 7. ») ; 3 sorties, sortie longue le dimanche, puis le dimanche retiré : sortie longue « peu importe » ; sortie longue le samedi, renforcement mardi et jeudi ; 7 renforcements, puis 1 ; rien n'est enregistré avant le bouton « Enregistrer » (en haut à droite, « Annuler » à gauche), qui range tout et revient à la liste ; « 8 » refusé, rien d'enregistré.
- Repère d'allure : VMA à 35 refusée (« La VMA doit être comprise entre 8 et 30 km/h. ») ; 10 km en 00:45:30 : 2 730 secondes. Puis « 5 sur 5 », résumés « 10 km en 00:45:30 », « 3 sorties, 1 renforcement », « Aucune idée ».
- Facultatif : 1 h 30, Vallonné ; FC max à 250 refusée, 186 acceptée. Sur la page : « Profil complet. ».
- Séance : distance à 0 refusée ; 45 min, 8,5 km, Facile enregistrés.
- Site partagé : ni bouton ni état du profil. Téléphone : liste et semaine type sans débordement.

Résultats attendus, IA (le banc d'essai remplace l'appel par une réponse fixe, sans coût ; profil : course le mardi et le samedi (2 sorties, la longue le samedi), renforcement le jeudi (1) ; séance de 2 h au plus) :

- Au départ : « Proposer les séances », aucune mention.
- Proposition du bloc du 19 octobre : en attente, à part des séances enregistrées : une recommandation, aucun commentaire par semaine ; 12 séances dans la grille (mar. 20 : « Footing · 45 min ») ; boutons Tout accepter, Choisir semaine par semaine, Refaire, Abandonner.
- Ce qui est envoyé : le bloc du 19 octobre au 15 novembre, en Entretien, les jours disponibles (mardi, jeudi, samedi), le repère « allégé » du jeudi 12 novembre ; ni nom de course, ni prénom.
- « Tout accepter » : 12 séances écrites (origine IA, état acceptée ; distance vide pour le renforcement), proposition acceptée.
- Garde-fou : une course le mercredi 21 (jour non prévu pour courir) : la demande est refaite (essai 2, avec « mer. 21 oct. … : jour non prévu pour courir »), la première marquée invalide. « Choisir semaine par semaine » sans la semaine du 26 octobre : 9 séances écrites.
- Réponses toujours fautives : chaque bloc tenté (5 blocs, 2 essais chacun, 10 appels en échec, raisons rangées), « Proposition impossible à vérifier, réessaie plus tard. », rien d'écrit.
- Premier bloc refusé deux fois, les suivants bons : les 4 blocs suivants écrits (6 appels), « Semaines du 19 oct. au 15 nov. : séances refusées par les vérifications, réessaie plus tard. » ; visite suivante, « Compléter mon plan » : le bloc du 19 octobre demandé (7e appel) et écrit.
- « Abandonner » (confirmé) : rien d'écrit.
- IA du mois épuisée (§ 6) : un plan à mettre à jour reste tel quel après un seul appel, « Ton IA du mois est épuisée : ton plan reste tel quel jusqu'au 1er nov. » ; sans séance déjà écrite, « Ton IA du mois est épuisée, elle revient le 1er nov. ». Compte non pilote, IA fermée : « Réservé aux comptes pilotes pour l'instant. ».
- Profil incomplet : pas de bouton, « Compléter mon profil ».
- Seconde acceptation : « 1 séance déjà proposée par MyRunTools sur ces semaines sera remplacée (pas celles que tu as saisies, ni les faites). » ; après confirmation, la séance de l'IA non faite est remplacée, la séance saisie et la séance faite restent, 12 nouvelles séances.
- Garde-fous au 17 novembre : fractionné le 19 novembre (récupération du Trail du Lac) refusé, le 8 décembre accepté ; une séance le 12 décembre (veille de la Corrida de Noël) refusée.
- Site partagé en lecture seule : trame et séances visibles ; ni profil, ni proposition.
- Téléphone : rien ne déborde, la frise défile.

Première visite (groupe `pagesVides`) : écran 1, « Tes semaines jusqu'à ta course, séance par séance. » au-dessus de la question ; Ta course sans course à venir, la phrase et « + Course » ; que des options, « Toutes » d'office ; Ton volume actuel, « À choisir : distance moyenne, plus longue séance, plus gros volume », puis une de moins à chaque réponse, puis rien.

Graphique et mois seul (groupe `retouches`) : le doigt glissé de gauche à droite passe par chaque semaine, le détail suit, le doigt levé ne choisit plus. Trail des Gorges au mois seul (novembre 2026) : du 3 au 30 novembre, « Ce mois-ci · novembre 2026 » et « Préciser la date » ; le 1er décembre, « Course courue » et « Saisir ton résultat ».

Résultats attendus, construire mon plan (§ 5.0 ; jeu d'essai sans Objectif, profil vide, le semi du Palmarès du 4 oct. 2026 en 1:56:05) :

- Écran 1 : « Une course ou un trail », seul choix ; ni retour ni croix.
- Écran 2 : Confirmées (par défaut) : Trail du Lac, Corrida de Noël, Trail des Gorges, Trail des Crêtes, chacune avec date, distance et D+ ; Toutes : plus Trail des Cimes, Ultra du Plateau, Trail de la Forêt (« date à préciser » : sa fiche s'ouvre) et Trail des Sommets ; « Ajouter une course » en tête.
- Trail des Gorges choisi : écran 3, quatre niveaux décrits, la progression à 20 % ; puis l'écran 3 bis (engagement). Écran 4 : « Points fragiles et blessures passées » et « Blessé en ce moment ? » (Non d'office), tout de suite affichés, sans choix d'antécédents, sans date ; Oui sans texte : « Décris la blessure, ou réponds « Non ». » (le texte tapé reste) ; entorse de la cheville droite : blessure datée du 20 oct. 2026
- Écran 5 : la suite dès que la distance et la plus longue sortie sont choisies. Écran 6 : Semi et 1:56:05 préremplis, « Palmarès · 4 oct. 2026 » ; marathon en 1:40:00 refusé (« Le temps sur marathon s'écrit 3:45:00 (entre 1:50:00 et 8:00:00). »), 3:45:00 accepté.
- Écran 7 : section Course seulement ; mardi et jeudi pour 3 séances : « Choisis au moins 3 jours. »
- Écran 8 : « Plan de 16 semaines » (Recommandée, à partir du lun. 16 nov. 2026), « Plan de 19 semaines » (à partir du lun. 26 oct. 2026), « Personnaliser ».
- Écran 9 : « Trail des Gorges », « dim. 7 mars 2027 · 16 semaines · 45 km », sept lignes (But compris) ; une ligne ramène à sa question puis au récapitulatif (volume : sans « Continuer », 40 à 60 km rangé d'un toucher). « Construire mon plan » : Trail des Gorges Objectif et Confirmée, durée conseillée (vide) ; la page du plan ; l'IA appelée pour le premier bloc ; les réponses rangées dans Mon profil.
- Trail des Crêtes avancé au 2 mai 2027, profil complet, « + Objectif » : la croix ; Crêtes choisi : « Attention : deux Objectifs se chevauchent », sans libellé ; carte « Objectif en cours · dim. 7 mars 2027 · Trail des Gorges · Mont-Clair · Trail long · 45 km · 2 100 m D+ », bouton « Garder l'Objectif en cours », « Trail des Crêtes devient Plaisir » ; carte « Nouvel Objectif · dim. 2 mai 2027 · Trail des Crêtes · Mont-Clair · Ultra-trail · 60 km · 3 500 m D+ », bouton « Remplacer l'Objectif en cours », « Trail des Gorges devient Plaisir » ; « Remplacer » mène au début (questions du profil sautées) ; « Garder » range le rôle Plaisir du Trail des Crêtes et ramène au plan.
- Préparatoire pertinente avant le Trail des Gorges : un trail de 25 km le 31 janv. 2027 : Préparatoire ; 11 semaines avant, 35 km, sur route ou après l'Objectif : Plaisir.
- Profil changé le 19 oct. 2026 à 12 h, après la proposition acceptée du 19 oct. à 10 h : « Mettre à jour mon plan avec l'IA » ; touché, réadaptation de la semaine en cours ; changé avant : rien à proposer. Dans Mon profil, aucune ligne d'information.

Résultats attendus, ajouter une course préparatoire (§ 5.1, n° 16, 26 à 28) :

- Carte : « Trail du Lac 15 nov. · Préparatoire », « Corrida de Noël 13 déc. · Plaisir », « Trail des Gorges 7 mars · Objectif », « + Préparatoire » ; bandeau : « Préparatoire conseillée : un trail de 21 à 30 km, sur un terrain proche, du dim. 24 janv. 2027 au dim. 7 févr. 2027. Ajouter ».
- Un Trail de l'Hiver repéré le dim. 31 janv. 2027 (25 km) : « Ajouter », Toutes : en tête, Conseillée ; un toucher : Préparatoire et Confirmée, la saison a changé, sa puce dans la carte.
- La Corrida de Noël hors plan au lun. 15 févr. 2027 : Déconseillée ; l'écran de l'avis « Corrida de Noël : à 20 jours de Trail des Gorges (3 semaines conseillées) », « Ajouter en Plaisir » principal ; choisi : Plaisir et Confirmée.
- Feuille du Trail du Lac : « Préparatoire », son avis, « Passer en Plaisir », « Retirer du plan », « Voir la course → » ; « Retirer du plan » confirmé : rôle vide, la saison a changé, la puce disparaît.
- Saison changée le 19 oct. à 12 h, après la proposition du 19 oct. à 10 h : « Ta saison a changé depuis la dernière proposition. ».
- Fiche d'une course neuve : ni rôle ni plan affichés ; la course est rangée sans rôle ; page Saison : une course sans rôle montre « Confirmée ».

Résultats attendus, fenêtre d'une séance (§ 5.5 ; groupes `calendrierMois` et `fenetreSeance` ; séance de l'IA « Seuil : 3 x 8 min » du mer. 21 oct. 2026, 55 min, 10 km, 120 m, modérée) :

- À faire : « Seuil · 3 x 8 min », « Course à pied · mer. 21 oct. » et « Déplacer » ; Durée 00:55:00, Distance 10 km, D+ 120 m, Intensité Modérée (deux traits) ; Description en trois étapes ; aucun champ ni crayon ; en bas « Marquer comme faite », pas d'« Enregistrer » ; sans séance Strava à 3 jours, pas d'encart.
- « Déplacer » : le champ de date (✓ ✕), le reste estompé, le bouton du bas inactif ; ✕ : la ligne revient, rien d'écrit ; 23 oct., ✓ : écrit `date` 2026-10-23 et `date_prevue` 2026-10-21, fenêtre fermée ; rouverte : « Course à pied · ven. 23 oct. ».
- « Marquer comme faite » : écrit `faite`, la fenêtre se ferme, la feuille « Effort et sensations » s'ouvre ; fermée sans effort, la séance redevient à faire.
- Séance de l'IA faite et notée 4 (Footing, 45 min, 8 km), rouverte : en lecture, « Course à pied · dim. 18 oct. · ✓ Faite », « Prévu » replié « 00:45:00 · 8 km · Facile », « 4/10 · Facile », le crayon juste à gauche de la croix, aucun bouton en bas ; ✎ : bascule « Faite », Date, « Prévu », zones Ressenti, Réalisé, Commentaire ; « Supprimer la séance » au-dessus de « Enregistrer » ; réalisé 50 min, 8,2 km : « Allure moyenne : 6:06 /km » ; date au 17 oct., « Enregistrer » : le réalisé et `date` 2026-10-17 écrits.
- Six séances (de l'IA et saisie à la main, à faire puis faites et notées ; de l'IA et importée, sans effort noté), à 390 et 1 200 px, puis depuis Ma nutrition : le tableau du § 5.5 ; ni « UA » ni « Charge » nulle part ; dans Ma nutrition, pas de titre « Modifier la séance », les traits de l'intensité dessinés.
- « Noter l'effort » d'une séance importée : la saisie, le curseur en vue. Commentaire « Bonnes jambes » : 13/300, et 0/800 sous la description.
- Séance Strava du jeu. 15 oct. (Endurance du soir, 12 km, 1 h, 60 m) : séances du 16 oct. (de l'IA) et du 17 oct. (saisie à la main) : le même encart « Ta séance sur Strava », « jeu. 15 oct. · Endurance du soir », « 12 km · 01:00:00 · 60 m D+ », bouton du bas « Associer et noter » ; ✎ : « Enregistrer », plus d'encart ; séance du 20 oct. (5 jours) : pas d'encart, le lien « Associer une séance ».

Résultats attendus, construction des séances et maintien (§ 2.1, § 4.2 ; groupe `preparationMaintien`) :

- Parcours : écran 1, deux lignes, « Une course ou un trail » et « Me maintenir en forme » ; Me maintenir en forme : écran Ta distance (Courte « Recommandée »), puis Niveau, Blessures, Volume, Repère d'allure (5 km proposé), Ta semaine, récapitulatif « Me maintenir en forme », « Courte · 5 à 10 km · à partir du lun. 26 oct. 2026 » ; ni écran Ta course, ni Ton but, ni Début. « Construire mon plan » : `plan_mode` forme, `forme_distance` courte, `forme_debut` 2026-10-26, l'IA propose ; la carte « Me maintenir en forme », « Courte · 5 à 10 km », « Début le lun. 26 oct. 2026 », ✎, 7 semaines au graphique (jusqu'au 7 décembre). ✎ : l'écran Ta distance seul, avec la croix ; Moyenne s'enregistre, la carte suit. Une course sur route (Corrida de Noël, 10 km), repère 10 km en 00:45:30 : écran Ton but avant Début ; « Viser un temps » prérempli à 00:45:30, « Estimé d'après 10 km en 00:45:30 : 00:45:30. » ; 00:42:00 : « Temps ambitieux : les allures suivront ce temps. » ; un trail : pas d'écran Ton but.
- Trajectoire du maintien, Courte, 3 sorties, repère 10 km en 00:45:30 (endurance 9,5 km/h), déclaration basse (0 à 20 km, moins de 1 h), SL₀ 8 km, V₀ 20 km mesurés : sorties longues 8,5 · 9 · 9,5 · 6,5 (Allègement) · 10 · 8 (alternance) ; volumes 18,5 · 19 · 19,5 · 16,5 · 20 · 18 km (30 min au moins pour les 2 autres sorties). Déclaration 20 à 40 km et 1 h 30 à 2 h : SL₀ 16,5 km et V₀ 30 km (la déclaration l'emporte). Même compte, V₀ 40 km : volumes des semaines de charge à 28 km (70 % de V₀). Contexte de l'IA : « alterner d'une semaine à l'autre : Fractionné, Seuil, Côtes », une séance dure au plus, « Courte (5 à 10 km) ».
- Phases : sans Objectif, en maintien, des semaines Entretien et une semaine d'Allègement sur quatre ; après la récupération du dernier Objectif, l'Entretien reprend au lieu de « plus de phase ».
- Garde-fous, semaine du 19 octobre (21 km visés, 3 sorties) : Seuil de 3 km de travail, une endurance, la sortie longue : acceptée ; un Fractionné en plus : « 2 séances modérées ou intenses, 1 au plus » ; Seuil de 3,5 km : « 3 km au plus (10 % de 21 km) » ; à 4 sorties, Seuil le mardi et Fractionné le mercredi : « deux séances modérées ou intenses de suite ». Plafonds : seuil 4 km pour 40 km, 3 km pour 20 km (plancher) ; fractionné 2,4 km pour 30 km, 10 km au plus.

**Semaine bâtie à partir des séances, but, temps disponible, test** (§ 4.3, § 4.4, § 5.0 bis ; n° 41, construit) : Trail des Gorges passé sur route, Intermédiaire, 4 séances, 20 à 40 km, sortie longue de 1 h 30 à 2 h, 10 km en 00:45:30 ; chaque semaine : volume, sortie longue, qualités × durée, endurances × durée (les 4 premières) :

| Engagement | S1 | S2 | S3 | S4 (allègement) |
|---|---|---|---|---|
| En douceur | 33 km · 22 · 1 × 40 min · 1 × 30 min | 35,5 · 23,5 · 1 × 40 · 1 × 35 | 37,5 · 25 · 1 × 40 · 1 × 40 | 28,5 · 10 · 1 × 40 · 1 × 30 |
| Équilibré | 34,5 · 22 · 1 × 40 · 1 × 40 | 37 · 23,5 · 1 × 40 · 1 × 45 | 39,5 · 25 · 1 × 40 · 1 × 50 | 29,5 · 10 · 1 × 40 · 1 × 35 |
| Engagé | 39,5 · 22 · 2 × 40 · 1 × 30 | 45 · 23,5 · 2 × 40 · 1 × 55 | 47 · 25 · 2 × 40 · 1 × 60 | 30,5 · 10 · 1 × 40 · 1 × 42 |

- La sortie longue est la même dans les trois crans. Blessure en cours : Engagé donne exactement En douceur. Débutant Engagé : les qualités d'Équilibré. Volume récent bas (0 à 20 km, moins d'1 h) : Engagé garde toutes ses séances.
- Temps disponible 1 h et 2 h : aucune séance de semaine au-delà de 60 min, sortie longue de 19 km au plus (2 h à la vitesse d'endurance). Trail court de 33 km et 1 189 m, 2 h déclarées, 10 km/h : « Sortie longue limitée à 02:00:00 par ton temps disponible (03:00:00 conseillées). » ; « Selon le plan » : rien.
- Parcours (Trail des Gorges, trail) : écran 3 bis, « En douceur · Moins de séances, une hausse lente. », « Équilibré · Recommandée · Le plan qui suit ton niveau. », « Engagé · Plus de temps de course, une hausse plus rapide. » ; écran 5 : « Continuer » grisé tant qu'une des trois réponses manque, plus gros volume pour 20 à 40 km : Comme aujourd'hui, 40 à 60 km, 60 à 80 km, Plus de 80 km ; écran 7 : les deux durées max, « Selon le plan » compris ; écran 6 bis en trail : Finir, Viser un temps, prérempli à 06:01:31 d'après un marathon en 03:45:00 (66 km-effort). Récapitulatif : « Intermédiaire · Engagé », « … · 1 h · sortie longue 3 h », « Viser un temps · 06:01:31 », « Sortie longue limitée à 3 h par ton temps disponible (4 h conseillées). » ; le temps visé rangé sur la course, les réponses dans Mon profil.
- Saut de départ (0 à 20 km, moins d'1 h, Engagé) : « Semaine 1 : 02:30:00 de course, environ 01:00:00 aujourd'hui. »
- Mon profil, Mon niveau : « Engagement · Équilibré » (par défaut), « Plus gros volume sur 12 mois · — ».
- Repère « Je ne sais pas » : la note « Un test de 6 min te sera proposé la première semaine. » ; au 20 octobre, le test la semaine du 19 octobre, envoyé à l'IA ; aucun test si blessure en cours, repère connu ou test déjà fait. Garde-fous : aucun test, ou deux, refusés ; une séance intense la veille refusée.
- Fenêtre du test fait : « Distance en 6 min (m) » (absente d'une autre séance) ; 450 m refusés (« La distance en 6 min doit être comprise entre 600 et 3 000 m. ») ; 1 420 m : « VMA de 14,2 km/h enregistrée dans Mon profil. », repère d'allure VMA à 14,2.
- Aucune séance d'un autre sport proposée.

**Jours passés et briques** (groupe `preparationJours`, mercredi 18 novembre 2026 ; Côtes faites mardi, 5 km et 130 m D+ ; Endurance de lundi pas faite, 8 km ; sortie longue prévue dimanche, 15 km) :

- Contexte de l'IA : lundi et mardi « jour passé : aucune séance », sans jour possible ; jeudi possible ; la semaine entamée sans `volume_km`, la suivante avec.
- Garde-fous : une Endurance lundi refusée (« lun. 16 nov. 2026 : jour passé, aucune séance ») ; aucune erreur de volume ni de qualité sur la semaine entamée.
- Proposition en attente (groupe `preparationIA`) : une séance le jour du Trail du Lac (Confirmée, 15 novembre) ; à l'arrivée, la proposition passe en « échec » (correction « jour de course ») ; « Compléter mon plan » écrit le bloc, aucune séance le 15 novembre.
- Graphique, semaine en cours : trois briques, sortie longue (contour, bleu) en bas, Endurance (contour, neutre), Côtes (plein, violet) ; détail « Volume : 29 km-effort, dont 6 faits ».
- Titre « Volume », « max. … km-effort » ; légende : les types présents, les phases, Course, « km-effort : distance + D+ ÷ 100 · max. : la semaine la plus chargée ».

**Analyse proposée** (groupe `propositionAnalyse`) : une Sortie longue de 26,5 km prévue le 20 octobre, Strava connecté, une course de 25,9 km reçue ce jour-là.

- Calendrier ouvert quand la synchronisation finit : la course reçue s'affiche et la feuille s'ouvre, « Est-ce cette séance Strava ? », réalisé 02:37:37, 25,9 km, 351 m, 148 bpm en lecture, rien d'associé. Fermée sans répondre : rien ne change ; à la visite suivante, la question ne revient pas, « Associer et noter » est dans la fenêtre de la séance.
- Effort 6, Enregistrer : « Séance enregistrée. », « Analyser avec l'IA » (« IA » en Accent) et « Fermer », deux boutons secondaires, aucun appel à l'IA. « Fermer », puis séance rouverte : « Analyser avec l'IA » sous « Analyse de MyRunTools » ; touché, un seul appel, l'analyse s'écrit et se range ; rouverte, plus de bouton.
- Séance analysée dont le commentaire change : « Refaire avec l'IA » proposé ; « Fermer » garde l'ancienne analyse, sans appel. Rouverte et enregistrée sans rien changer : rien n'est proposé.
- Fenêtre d'une séance ouverte pendant la synchronisation : elle reste, la course reçue s'affiche dessous, sans question. Séance reçue un autre jour : affichée hors plan, sans question.
- Séance faite ajoutée à la main : même proposition, l'analyse se range sur elle ; ajoutée « À faire » : rien. Vélo venu de Strava : la feuille se ferme, sans proposition.
- IA du mois épuisée : « Analyser avec l'IA » grisé, le rappel dessous ; l'effort est enregistré quand même. Compte non pilote : « Réservé aux comptes pilotes pour l'instant. ».

**L'avis du coach** (groupe `avisSeance`) : une Endurance de l'IA, 8 km prévus en 50 min, courus en 48.

- « Analyser avec l'IA » : l'IA reçoit 6'15"/km prévus et 6'00"/km courus ; « L'avis du coach » s'écrit avant « Analyse de MyRunTools », les deux rangés ; séance rouverte ou en saisie, les deux dans cet ordre.
- Analyse d'avant : rien de plus. Analyse refaite sans avis : l'ancien avis s'efface. Base sans l'évolution 080 : l'analyse se range, l'avis se lit une fois.
- La fonction (`semaineFonction`) : un seul appel, l'avis coupé à 300 caractères en fin de phrase, joint au bilan pour une question.

**Questions sur l'analyse** (groupes `questionsSeance` et `questionsFonction`) : une Endurance de 8 km faite le 20 octobre, effort 7/10, analysée, trois questions suggérées.

- Fenêtre ouverte (390 px) : « 3 questions possibles », trois pastilles, champ vide « 0/200 », « Demander avec l'IA » inactif ; toucher « Ai-je couru trop vite ? » : le champ se remplit (« 23/200 »), aucun appel ; un second toucher le vide.
- Demander : la question et « Réponse avec l'IA… », plus de champ ; puis la réponse ouverte, « Encore 2 », sa pastille retirée. Deuxième question, libre : la première se replie. Troisième : ni compteur, ni pastille, ni champ. Fermer ne demande rien ; rouverte, la séance montre les trois échanges, le dernier ouvert ; en saisie, le bloc est caché.
- Panne : la question reste dans le champ, « 3 questions possibles ». IA du mois épuisée : « Demander avec l'IA » grisé, « Ton IA du mois est épuisée, elle revient le 1er nov. » ; même message si elle s'épuise entre-temps. Réponse qui justifie d'adapter : « Adapter mon plan avec l'IA » dessous.
- Analyse qui vient d'être écrite : le bloc est entre le texte et « Adapter mon plan avec l'IA », seul bouton principal. Séance à faire, séance sans analyse, base sans l'évolution 077 : pas de bloc. Vélo venu de Strava : la réponse se relit, sans champ.
- Fonction : quatrième question refusée sans appel à l'IA ; séance sans analyse ou d'un autre compte refusée ; panne de l'IA, rien de rangé ; réponse trop longue coupée à la dernière phrase ; une question compte dans la jauge à son coût réel, avec les analyses de séance ; à 100 %, refusée sans appel à l'IA, sauf pour un pilote.

Résultats attendus, adapter ma semaine (§ 5.6) :

- Mon calendrier, vue Semaine, 20 octobre : « Adapter ma semaine » sous le total de la semaine en cours et de la suivante, pas au-delà, ni sur une semaine sans séance de l'IA à venir ; Mon plan : le même lien dans le détail de ces semaines. Site partagé : rien.
- La fenêtre : « Pas dispo jeudi, je peux courir samedi », « 38/200 », bouton actif ; « Un jour pris » seul : « Pas dispo », bouton inactif. Aucun appel avant le bouton.
- L'aperçu : la séance de jeudi « Déplacée », « prévue jeu. 22 oct. », « jour ouvert pour cette semaine » (samedi n'est pas coché dans Mon profil) ; les autres « Inchangée » ; les kilomètres avant et après. Rien d'écrit. « Garder l'actuelle » : rien ne change ; « Modifier » : la phrase revient.
- « Remplacer » : la séance est à samedi, son commentaire avec elle ; rouverte, la fenêtre dit « déjà adaptée ». Plan refait ensuite : l'IA reçoit la demande, et samedi reste ouvert.
- Refus : séance plus longue ramenée à sa durée ; plus intense, deux séances dures de suite, deux courses le même jour, jour passé : une reprise, puis « Adaptation impossible à vérifier : ta semaine reste telle quelle. »
- Séance faite pendant que l'aperçu est ouvert : « Ta semaine a changé entre-temps », rien d'écrit. Suppression en panne : les nouvelles séances repartent, la semaine reste.
- IA du mois épuisée : la raison, la phrase gardée. Base sans l'évolution 078 : la semaine s'adapte, la demande n'est pas gardée.

Résultats attendus, fréquence cardiaque (§ 5.7), au mardi 20 octobre 2026, FC max 186 et FC de repos 52 :

- À faire : Endurance, 1 h, 10 km, 150 m de D+ : « FC à viser 132 à 146 bpm », « En montée, jusqu'à 159 bpm ; au-delà, marche. » ; la même avec 100 m : sans la précision. Décrassage : « 132 bpm au plus ». « Sortie longue : 2 x 5 km allure marathon », Modérée : « FC hors blocs 132 à 146 bpm ». « Seuil : 3 x 10 min » : « FC au seuil 159 à 173 bpm » et sa précision. Fractionné, test de 6 min, Côtes, Vélo : ni case, ni phrase.
- Mêmes bornes que Mes stats et Mes outils (Karvonen).
- Faite, 10,1 km et 155 m de D+ : 163 bpm, « Au-dessus de ta zone (132 à 146 bpm, 159 en montée)… » ; 162 bpm, « Dans ta zone, montées comprises… ». 10 km et 40 m : 150 bpm au-dessus, 149 et 129 dans la zone, 128 en dessous. Décrassage : 135 bpm dans la zone, 136 au-dessus. Seuil fait, séance sans FC moyenne, course importée hors plan : pas de bilan.
- FC max passée à 190 dans Mon profil : la séance affiche 135 à 149 bpm ; Mon plan ne dit pas « Ton plan n'est plus à jour » ; aucun appel à l'IA.
- Sans FC de repos : aucune case ; l'invitation « … Il manque juste ta FC de repos. », sur chaque séance facile ouverte le 20 octobre ; rien le 21 ; de nouveau le 19 novembre ; trois jours vus, puis plus jamais. Jamais sur un Seuil ni une séance faite. Sans FC max non plus : « … ta FC max et ta FC de repos. », deux questions à la suite.
- « Renseigner », 52, « Enregistrer » : la séance réapparaît avec « 132 à 146 bpm ». Fermée sans répondre : la séance, sans changement.
- IA : aucune FC max envoyée pour proposer des séances ou adapter une semaine ; l'analyse de la séance à 163 bpm reçoit « 132 à 146 bpm, 159 en montée » et « au-dessus » ; sans FC de repos, elle ne reçoit aucune zone. Stratégie et bilan d'une course : les cinq zones, « Z2 Endurance fondamentale : 132 à 146 bpm », ni FC max ni FC de repos.
- Espace partagé : une séance s'ouvre sans case, sans précision, sans invitation, sans bilan. Panne de lecture du profil : la séance s'ouvre, sans case ni invitation.
- 390 px : la case passe à la ligne dans les deux colonnes, sans débordement.
