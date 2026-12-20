# Prompt pour un audit d'ergonomie global

[Retour au sommaire](../README.md) · À coller au début d'une nouvelle discussion. Il reprend ce que les audits de décembre 2026 ont appris (lots 1 à 6, puis l'harmonisation des cadres).

```text
Audit d'ergonomie global de MyRunTools.

Objectif : le site doit être simple, sobre, efficace et utile, pour un coureur qui le découvre sans aide. On juge chaque page sur trois questions : est-ce qu'il comprend où il est, pourquoi on lui montre ça, et quoi faire ensuite ?

DÉROULÉ (une étape à la fois, ma validation entre chaque)
1. Inventaire seulement, sans rien corriger : un rapport dans docs/audit/, constats numérotés (n° stables, réutilisés dans les échanges), chacun avec page, gravité (bloquant, gênant, détail), preuve (capture ou ligne de code) et recommandation.
2. Découpage en petits lots (une page ou un thème par lot), avec un ordre proposé.
3. Pour chaque lot : un plan de page en texte (schéma numéroté, tableau des éléments, options avec une recommandation). Une maquette seulement si elle aide à trancher, après avoir dit ce qu'elle coûte. Pour comparer, des captures avant/après faites avec node captures.js sur une copie du site, sans toucher au dépôt.
4. Construction, puis contrôles, puis mise en ligne (circuit habituel de CLAUDE.md).

DEUX PASSES OBLIGATOIRES
- Page par page : chaque page seule, au téléphone (390 px) et à l'ordinateur.
- D'une page à l'autre : le même élément comparé sur toutes les pages, côte à côte (boutons d'ajout, barres d'outils, cadres, fenêtres, titres, liens, dates, états vides). C'est cette passe qui attrape les écarts que la première laisse passer.

GRILLE DE CONTRÔLE (apprise au fil des audits précédents)
- Placement : un bouton se place à côté de ce qu'il modifie. La barre de la page (vue, période, filtres, ajout à la liste) va hors cadre ; les actions d'un objet vont dans son cadre, près de son titre. Un bouton sans contexte (« ✎… de quoi ? ») est un défaut.
- Cadres : un cadre par bloc, jamais un cadre dans un cadre ; bord à bord sur téléphone, les cartes d'une liste gardent leur cadre.
- Barre d'outils : une seule disposition (la vue à gauche, les ronds, l'ajout à droite). Uniquement les sept boutons du panneau (design § 11) : le même bouton se dessine de la même façon partout, et en cas d'écart on garde la meilleure version existante.
- Liens : pas de doublons vers la même destination sur une page. Un lien vers le Guide en bas de page, pas un « i » (réservé aux légendes).
- Rôle de chaque page : une page répond à une question. Exemple : Mon plan = où j'en suis sur l'ensemble et pourquoi ; Mon calendrier = ma semaine. Rien de l'une ne se répète dans l'autre.
- Le « pourquoi » : chaque chiffre proposé par MyRunTools s'explique en une phrase lisible (fil du plan, raison de la phase). Vérifier que la phrase reste juste à toutes les dates : début, milieu et fin de préparation, course préparatoire, plan court.
- Fenêtres : la croix en haut et l'action principale collée en bas ; fermer et enregistrer ne se confondent jamais. Une chose existante s'ouvre en lecture, et le crayon la passe en saisie.
- Saisie : une aide sous chaque réglage difficile (effort perçu). Aucun champ obligatoire caché ; le parcours et le D+ restent visibles pour un trail.
- Tactile : 44 px touchables. Tableau plus large que l'écran : il défile, avec un fondu et une flèche (mrtSuite).
- États vides : une phrase et l'action pour commencer, jamais de cadre ou de graphique vide.
- Vocabulaire du glossaire (design § 12), formats communs (dates, temps, allures).

PIÈGES CONNUS (à tester exprès)
- Chaque correction se vérifie aussi en défilant (barres collantes), dans un thème clair (blanc-orange), avec des noms longs et avec de vraies quantités de données, pas seulement avec les données fictives.
- Une classe CSS nouvelle peut déjà exister ailleurs : chercher avant de nommer.
- Les marges de page varient selon les pages (pages légales) : passer par des variables.
- Un texte calculé peut tomber faux selon la date (double point, « affûtage » en semaine 3) : rejouer plusieurs dates.

À CHAQUE RÈGLE ADOPTÉE
- Elle s'écrit dans design.md § 1, en une ligne, avec un exemple.
- Elle reçoit un contrôle dans le banc (groupe « harmonisation » ou celui du module), pour qu'elle ne se dérègle plus.
- Une ligne dans le journal, et la mise à jour de l'« État en cours ».

POSTURE
- Me challenger : donner un avis franc, une recommandation, et changer d'avis quand une capture montre le contraire. Le dire et expliquer pourquoi.
- Réponses courtes, tableaux plutôt que paragraphes, et confirmation avant tout travail long ou coûteux.
- Mes captures de téléphone, sur mon vrai compte, sont la référence : un écart entre elles et le banc est un bug à traiter en priorité.
```
