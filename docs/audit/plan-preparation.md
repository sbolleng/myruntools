# Audit du plan (Mon plan, séances de l'IA)

24 décembre 2026 · [Retour au sommaire](../README.md) · Corrigés : P01 (Préparation 3.60), P08 et en partie P11 (3.61, lot 6), P02 (3.62, lot 1), P05, P06 et P11 (3.63, lot 4), P12 (3.65, lot 7), P04 (3.66, lot 3), P03 (3.67, lot 2), P07 et P10 (3.70, lots 5 et 8) ; bilan réel des deux comptes pilotes au § 5 ; lots au § 6.

Le plan est instable depuis le lancement : séances qui changent sans raison visible, séances le jour d'une course ou un jour passé, séances déplacées qui reviennent. L'audit cherche les **causes**, pas les symptômes : qui écrit les séances, quand, et avec quelles règles.

**Gravité** : *bloquant* = séance fausse ou dangereuse (jour de course, charge) ; *gênant* = le plan change ou se contredit, le coureur perd confiance ; *détail* = écart sans conséquence.

## 1. En bref

| Cause | Ce qu'on voit | Constats |
| --- | --- | --- |
| Le plan entier est refait à chaque enregistrement de Mon profil | Le plan « change tout seul » ; séances déplacées ou annotées perdues | P02, P03 |
| Un changement de course hors de Mon plan ne refait rien | Séance le jour d'une course confirmée après coup, ou d'une course déplacée | P04 |
| Plusieurs chemins d'écriture, pas tous vérifiés | Course recopiée en séance (corrigé) ; plan à moitié refait | P01, P05, P06 |
| Des règles dites à l'IA mais jamais vérifiées | Sortie longue un autre jour, deux séances le même jour, jour allégé trop chargé | P07 |
| Le banc d'essai teste une IA qui ne se trompe pas | Les défauts réels n'y apparaissent jamais | P08 |
| L'IA calcule mal les sommes (volume, sortie longue) | Un appel sur trois refusé, essais refaits, blocs « pas encore à jour » | P12 |
| Deux calculs en même temps, une activité Strava non rattachée | Essai 1 resté en attente ; séance prévue « pas faite » alors qu'elle est courue | P10, P11 |

## 2. Carte des écritures

Qui écrit, remplace ou supprime des séances, et quand.

```
                       ┌───────────── propositions ─────────────┐
 Arrivée sur Mon plan  │  brute ──► acceptée                    │
 (automatique, 1 fois  │    │   └─► invalide (essai 1 corrigé)  │
  par état)            │    └────► échec / abandonnée           │
        │              └────────────────────────────────────────┘
        ├─ (a) proposition en attente ............ verifier() puis accepter()   [P01, corrigé 3.60]
        ├─ (b) profil ou saison changés ............ plan entier refait (6 blocs) [P02, P05]
        ├─ (c) proposition de 4 semaines ou plus .... revue : readapter(), 4 semaines
        └─ (d) blocs non couverts ................... proposerPlan(), bloc par bloc
 Fin du parcours (Ton plan) ..................... proposerPlan()
 « Adapter mon plan » (après l'analyse d'une séance) ... readapter(), 4 semaines

 accepter() : supprime les séances de l'IA non faites des semaines du bloc, puis écrit les nouvelles   [P03, P06]
 Fenêtre d'une séance, glisser-déposer : modifie, déplace (date_prevue), supprime, coche « faite »
 Strava (synchronisation, import, association) : écrit les séances hors plan, rattache une activité à une séance prévue
```

| Chemin | Vérifié (garde-fous) | Remarque |
| --- | --- | --- |
| Nouvelle proposition (essais 1 et 2) | Oui | Avec les données du moment |
| Proposition en attente (a, bloc après bloc) | Oui depuis 3.60 | Avant : écrite telle quelle (P01) |
| Séances déjà écrites, quand une course change | **Non** | Rien ne les revoit (P04) |
| Fenêtre d'une séance, déplacement | Non, et c'est voulu | Le coureur décide ; mais la prochaine écriture de l'IA efface son choix (P03) |

## 3. Tableau des règles

Chaque règle : dite à l'IA (consigne de `proposer-seances` ou contexte), vérifiée par les garde-fous (`gardeFous`, `seances-ia.js`), testée par le banc.

| Règle | Dite | Vérifiée | Banc | Écart |
| --- | --- | --- | --- | --- |
| Jours disponibles du profil | Oui | Oui | Oui | |
| Aucune séance le jour d'une course | Oui | Oui (courses Confirmées) | Oui (3.60) | Course « en option » : ni dite ni vérifiée, alors qu'elle compte dans le plan |
| Lendemain de course : rien ou un Décrassage | Oui | Oui | Oui | |
| Veille d'une Plaisir : repos | Oui | Oui | Oui | |
| Jour allégé : une séance courte et facile au plus | Oui | **Non** | Non | P07 |
| Récupération : facile, pas de sortie longue | Oui | Oui | Oui | |
| Jour passé, semaine entamée | Oui | Oui (3.59) | Oui | |
| Nombre de séances de course et de renforcement | Oui | Oui (au plus) | Oui | Le « au moins » de la semaine type n'est pas vérifié |
| Une seule séance de course par jour | **Non** | **Non** | Non | P07 |
| Sortie longue le jour prévu du profil | Oui (« de préférence ») | **Non** | Non | P07 |
| Volume à ± 10 %, sortie longue − 15 % / + 5 %, D+ 80 % | Oui | Oui | Oui | |
| Hausse de 110 % au plus (30 jours) | Oui | Oui | Oui | |
| Affûtage 40 à 59 % de la référence | Oui | Oui | Oui | « Intensité maintenue » : dite, pas vérifiée |
| Durée minimale, temps disponible | Oui | Oui | Oui | |
| Séances dures : nombre, jamais deux jours de suite | Oui | Oui | Oui | Comptées avec les séances faites |
| Distance de travail (seuil, fractionné, côtes) | Oui | Oui | Oui | |
| Test de 6 min | Oui | Oui | Oui | |
| 80 % du temps en endurance facile | Oui | **Non** | Non | Peu grave tant que les séances dures sont plafonnées |
| Ne jamais recopier une course en séance | Oui (3.60) | Par « jour de course » | Oui | |

## 4. Constats

| N° | Gravité | Constat | Cause dans le code |
| --- | --- | --- | --- |
| P01 | bloquant | **Corrigé (3.60).** Une proposition restée en attente était écrite sans repasser les garde-fous : courses du 17 janvier et du 7 mars recopiées en séances. | `plan-saison.js`, `automatique` et `proposerPlan` |
| P02 | gênant | **Corrigé (3.62, lot 1) :** seule une réponse qui change et touche les séances refait le plan, à partir de la semaine suivante (la semaine en cours aussi si jours, nombre de séances ou blessure changent). Avant : **chaque enregistrement de Mon profil refait tout le plan** (jusqu'à 6 blocs, 12 appels), même pour un détail sans effet sur les séances (une note de blessure guérie, un jour de renforcement). Le test de 6 min aussi (la VMA rangée change `maj`). D'où l'impression d'un plan qui change sans cesse, et un coût élevé. | `profil.js` (l. 198) et `preparation.js` (l. 869) posent `maj` ; `aMettreAJour` compare `maj` à la dernière proposition |
| P03 | gênant | **Corrigé (3.67, lot 2) :** une séance déplacée est gardée et vue par l'IA ; une séance commentée est refaite, son commentaire sert de consigne (choix du 24 décembre). Avant : **une séance de l'IA déplacée, modifiée ou annotée, pas encore faite, est effacée** à la prochaine écriture du plan (mise à jour, revue, « Adapter mon plan »). Le coureur perd ses choix. | `aRemplacer` : `origine === 'ia' && !faite`, sans regarder `date_prevue` ni le commentaire |
| P04 | bloquant | **Corrigé (3.66, lot 3) :** un déclencheur de la base pose `plan_maj`, Mon plan retire les séances tombées sur un jour de course. Avant : **une course confirmée, déplacée, ajoutée ou supprimée depuis Ma saison ou la page d'une course ne refait pas le plan.** Seules les actions faites dans Mon plan posent `plan_maj`. Les séances déjà écrites restent : une séance peut tomber le jour d'une course confirmée après coup. | `objectif.js` (l. 741), `fiche-course.js` (l. 792, 828, 959) : pas de `saisonChangee` |
| P05 | gênant | **Corrigé (3.63, lot 4) :** une mise à jour n'écrit que si tous ses blocs passent. Avant : **plan à moitié refait** : lors d'une mise à jour, un bloc refusé deux fois par les garde-fous garde les séances de l'ancien plan, faites pour l'ancien profil ou l'ancienne saison. Le message « séances pas encore à jour » le dit, mais le calendrier mélange les deux. | `proposerPlan`, `manques` |
| P06 | gênant | **Corrigé (3.63, lot 4) :** les nouvelles séances d'abord, les anciennes ensuite. Avant : **écriture en deux temps** : les anciennes séances sont supprimées, puis les nouvelles écrites. Si la seconde étape échoue (réseau), les semaines restent vides. Deux appareils ouverts en même temps peuvent aussi écrire deux fois (doublons). | `accepter` : `delete` puis `insert`, sans transaction |
| P07 | gênant | **Corrigé (3.70, lot 5) :** les trois règles sont vérifiées. Avant : **règles dites à l'IA mais pas vérifiées** : jour allégé, une séance par jour, jour de la sortie longue (§ 3). L'IA les respecte la plupart du temps, pas toujours. | `gardeFous` |
| P08 | gênant | **Corrigé (3.61, lot 6) :** groupes « preparationFautes » et « preparationFil » (`controles/preparation-fil.js`). Avant : **le banc d'essai ne simule qu'une IA sage** : une réponse correcte, ou une faute prévue par le contrôle. Les fautes réelles (course recopiée, date passée, page quittée en route, deux appareils) n'y sont pas, ni le fil de plusieurs semaines. | `outils/essais/controles/preparation-ia.js` |
| P10 | gênant | **Corrigé (3.70, lot 8, revu en 3.72 ; Mes stats 0.29) :** le cas évident est demandé (« Est-ce cette séance Strava ? ») ; sans réponse, la séance prévue ne compte pas comme manquée et la course compte une fois. Avant : **activité Strava non rattachée à la séance prévue du même jour** (bilan réel : 29 novembre, 2 décembre). La séance de l'IA reste « pas faite », l'activité compte à part : le plan croit à une séance manquée, l'IA réadapte sur des données fausses, le graphique compte deux briques. | Rattachement laissé à une question (`association.js`) ; pas de rattachement d'office quand il n'y a qu'un candidat évident |
| P11 | bloquant | **Corrigé (3.61 et 3.63) :** une seule page appelle l'IA à la fois (3.63). En 3.61 : le fil du banc l'a reproduit (deux pages ouvertes ensemble : tout le plan en double) ; les séances à remplacer sont relues dans la base avant l'écriture, et une seule version reste après. L'essai 1 resté « en attente » vient d'une page quittée après l'essai 2 : l'essai 2, plus récent, est repris, sans danger. Reste : deux pages appellent chacune l'IA (coût double), lot 4. Avant : **deux calculs en même temps** : un essai 1 reste « en attente » à côté de l'essai 2 accepté du même bloc (bilan réel : 1 fois sur le compte pilote trail, 3 fois sur le compte test Rome). Avant 3.60, la visite suivante l'écrivait (P01). | Rien n'empêche deux calculs du même bloc (deux pages, une visite pendant un calcul) ; `statut(r1, 'invalide')` n'est pas garanti |
| P12 | gênant | **Corrigé (3.65, lot 7) :** le site ajuste lui-même durées, sortie longue et volume avant les garde-fous. Avant : **l'IA calcule mal les sommes** : sur 66 appels en 5 jours (compte pilote trail), 24 échecs ; les règles cassées sont d'abord le volume de la semaine à ± 10 % (18 fois) et la distance de la sortie longue (12), loin devant l'affûtage (3), le D+ de la sortie longue (2) et l'année des dates (2). Chaque refus coûte un appel et peut laisser un bloc à l'ancien plan (P05). | Le site demande à l'IA de tomber juste sur des totaux qu'il sait calculer lui-même |
| P09 | détail | **Pas un défaut (vu au lot 3) :** une option ne compte pas dans les phases (seulement les courses confirmées) et n'applique aucune règle tant qu'elle n'est pas confirmée (§ 2) ; sa confirmation refait le plan (lot 3). Constat d'origine : une course « en option » compte dans les phases du plan, mais l'IA ne la voit pas et peut placer une séance ce jour-là. | `coursesDuJour` (Confirmées seulement) |

## 5. Bilan de santé réel

`supabase/bilan-plan.sql` : deux requêtes en lecture seule, à lancer dans l'éditeur SQL de Supabase avec l'adresse du compte (jamais écrite dans le dépôt).

1. **Anomalies** : A séance de l'IA un jour de course ; B lendemain de course autre qu'un Décrassage ; C deux séances le même jour ; D séances dures de suite ; E séance déplacée qui sera remplacée ; F séance passée pas faite ; G semaine de la préparation sans séance.
2. **Semaines et propositions** : volume prévu (km-effort), sortie longue, séances dures de chaque semaine à venir ; propositions des 60 derniers jours, avec leurs corrections (les règles que l'IA casse le plus souvent).

3. **Règles cassées et appels par jour** : les corrections regroupées par règle (dates et nombres remplacés par N), le nombre d'appels, d'échecs et de propositions en attente par jour.

**Résultats du 24 décembre 2026** :

| | Compte pilote trail | Compte test Rome |
| --- | --- | --- |
| Anomalies (requête 1) | Aucune séance un jour de course (les deux recopiées venaient d'être supprimées), aucun lendemain fautif, aucune séance dure de suite, aucune semaine vide ; activité Strava non rattachée les 29 novembre et 2 décembre (P10) ; 4 séances passées pas faites | Rien de lié au plan ; 2 séances passées pas faites (1er et 15 décembre) |
| Plan réécrit | 5 jours en un mois (28 et 29 novembre, 20, 21 et 23 décembre), plusieurs blocs chaque fois : 66 appels (P02) | 5 jours (24, 25 et 27 novembre, 9 et 21 décembre) : 17 appels |
| Échecs | 24 sur 66 ; volume (18), sortie longue (12), affûtage (3), D+ (2), année des dates (2) (P12) | 4 sur 17 |
| En attente | 1 essai 1 en attente à côté de l'essai 2 accepté (23 décembre, bloc du 21) (P11) | 3 (27 novembre, 9 décembre) (P11) |

Ce que le bilan ne voit pas : les séances déplacées ou annotées déjà effacées (P03), puisqu'il ne lit que l'état final.

## 6. Lots proposés

| Lot | Contenu | Constats | Effort |
| --- | --- | --- | --- |
| 1 | **Fait (3.62).** **Mise à jour seulement quand elle change quelque chose** : seuls les champs de Mon profil qui changent les séances (jours, nombre de séances, niveau, engagement, temps disponible, repère d'allure, blessure en cours) posent `maj` ; les autres, non. Une mise à jour ne refait que les semaines à partir de la suivante, la semaine en cours reste (sauf jours, nombre de séances ou blessure changés : choix du 24 décembre). | P02 | Moyen |
| 2 | **Fait (3.67 ; déplacée seulement, une séance commentée reste refaite).** **Les choix du coureur restent** : une séance de l'IA déplacée, modifiée ou annotée n'est plus remplacée ; l'IA la reçoit comme fixe et bâtit autour. | P03 | Moyen |
| 3 | **Fait (3.66).** **Toute course qui change refait le plan** : confirmer, déplacer, ajouter, supprimer une course, où que ce soit, pose `plan_maj` ; à l'arrivée sur Mon plan, les séances déjà écrites repassent les garde-fous de jour (course, lendemain, repos), et une séance fautive est retirée. (Courses en option : rien à faire, voir P09.) | P04, P09 | Moyen |
| 4 | **Fait (3.63).** **Écriture sûre** : écrire les nouvelles séances, puis retirer les anciennes (pas l'inverse) ; un verrou pour qu'une seule page appelle l'IA à la fois (P11 : les doublons sont déjà évités depuis 3.61) ; une mise à jour dont un bloc échoue garde l'ancien plan entier plutôt qu'un mélange, et le dit. | P05, P06 | Moyen |
| 5 | **Fait (3.70).** **Règles vérifiées** : jour allégé, une séance de course par jour, jour de la sortie longue (avec une tolérance d'un jour). | P07 | Petit |
| 6 | **Fait (3.61).** **Banc « IA fautive »** : une IA simulée qui fait les fautes réelles (course recopiée, date passée, deux séances le même jour, réponse coupée), la page quittée en route, deux visites qui se chevauchent ; un scénario de 6 semaines, jour après jour (séances faites, déplacées, profil modifié, course confirmée), qui vérifie à chaque étape les invariants du bilan de santé (§ 5). | P08 | Gros |
| 7 | **Fait (3.65).** **Le site ajuste les sommes lui-même** : après la réponse de l'IA, la distance des endurances est ajustée (avec leur durée) pour tomber sur le volume de la semaine, et la sortie longue ramenée dans sa fourchette ; les garde-fous ne vérifient plus que ce que le site ne peut pas corriger. Moins d'échecs, moins d'appels, plus de blocs laissés à l'ancien plan. | P12, P05 | Moyen |
| 8 | **Fait (3.70), revu le 27 décembre (3.72) : demandé, plus d'office.** **Rattachement Strava d'office** : une activité de course à pied le jour d'une seule séance de course prévue non faite y est rattachée d'office (comme une association), avec une annulation possible ; sinon la question reste. | P10 | Petit à moyen |

Ordre conseillé après le bilan réel : tous faits (6, 1, 4, 7, 3, 2, 8 et 5 ; les réécritures, les calculs en même temps et les refus pour les sommes, la plus grosse part de l'instabilité mesurée). Chaque lot : spécification, construction, contrôles, mise en ligne, comme d'habitude.
