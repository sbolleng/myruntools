# Guide · spécification fonctionnelle

Version 0.14 · 29 décembre 2026 · [Retour au sommaire](README.md) · « Les séances de qualité » : un paragraphe sur la fréquence cardiaque ([Préparation](module-preparation-specification.md), § 5.7).

## 1. Rôle

Un article de lecture qui explique comment MyRunTools construit un plan de préparation et calcule la nutrition : règles, valeurs, exemples chiffrés, sources et limites.

- Page `guide.html` (module « Guide » du catalogue, `composants/donnees.js`) : **module facultatif, en toute fin du menu**, comme Mon plan, Ma nutrition et Mes stats : à cocher dans les Préférences, ou « Ajouter au menu » dans « Pour aller plus loin » d'En un coup d'œil ; les comptes existants le reçoivent au bout de leur menu (évolution 048). On y arrive aussi par le rond « i » de la carte de Mon plan (« Comment MyRunTools construit ton plan », vers `#saison`) et par le lien d'action en bas de Nutrition (« Comment MyRunTools calcule ton besoin », vers `#nutrition`) ; connexion requise ; `noindex`.
- Ton impersonnel (ni « tu », ni « vous »), style article ; vocabulaire du glossaire ([design](design.md), § 12).
- **Rien d'inventé** : chaque règle, valeur ou source vient des spécifications [Préparation](module-preparation-specification.md) (§ 2 à 4, 3.5, 6), [Nutrition](module-nutrition-specification.md) (§ 2 et 3), [Objectif](module-objectif-specification.md) (§ 3.12), [Mes stats](module-stats-specification.md) (§ 3.2), [Mon profil](module-profil-specification.md) et [Calendrier](module-calendrier-specification.md) (§ 5.1, 5.4), ou du code (`preparation.js`, `besoin.js`, `proposer-objectif.js`). Une règle qui change là change ici.
- Design commun seulement : cadres, `mrt-section`, `details.mrt-deroule`, liens, tableaux, échelle, couleurs des phases (`preparation.css`) ; `composants/guide.css` ne fait que la mise en page.

## 2. Plan de page

```
(1) Guide                                           (h1 invisible)
(2) ┌ Du plan à l'assiette ─────────────────────────────────┐
    │ (3) chapeau                                           │
    └───────────────────────────────────────────────────────┘
(5) ┌ PARTIE 1 · Construire le plan ─────────────────────────┐
    │ (15) › Un plan pour toutes les courses                 │
    │ (6)   texte, une fois ouvert (trois couches ;          │
    │     (7) frise d'une préparation : Entretien, 16 sem., Récupération ; │
    │     (8) ▸ Durée de la préparation, format par format)  │
    │ Trois rôles · Les phases (frise de 16 semaines numérotées) │
    │ Le volume et la sortie longue (départ, 10 %, trois quarts, 30 min par sortie) │
    │ L'affûtage ((9) jauges 100 % / 40 à 59 %)              │
    │ La récupération ((10) exemples, un carré par jour)     │
    │ Quelle course avant l'Objectif ? (avis ; ▸ Préparatoire conseillée) │
    │ Les alertes                                            │
    │ Quel temps viser ? (quatre temps du calcul ; tableau des niveaux ; (10) exemple ; limites) │
    │ Les séances de qualité (tableau : séance, ce qu'elle travaille, dose ; battements à viser) │
    │ Me maintenir en forme (repère OMS en note) · Ce que fait l'IA │
    └───────────────────────────────────────────────────────┘
(11) ┌ PARTIE 2 · Bien manger pour courir ──────────────────┐
     │ Le besoin du jour (exemple : 2 117 kcal)             │
     │ Ce que coûte une séance (exemple ACSM : 737 kcal ;   │
     │   (12) barre empilée 1 628 · 489 · 737)              │
     │ Protéines, glucides, lipides ((13) jauges par phase ; exemple) │
     │ Mention : des repères, pas un avis médical           │
     └──────────────────────────────────────────────────────┘
(14) ┌ PARTIE 3 · Nos sources et leurs limites ─────────────┐
     │ Études et usages d'entraîneurs ; liens ; ▸ Durées de préparation │
     └──────────────────────────────────────────────────────┘
```

| N° | Élément | Style |
|---|---|---|
| 1 | Titre de page « Guide » | `h1.mrt-sr` |
| 2 | Titre de l'article | Titre de page (`--t-titre`, 700, Accent) |
| 3 | Chapeau | `--t-texte`, Texte discret |
| 5, 11, 14 | Parties | Un cadre (`card`) chacune ; « PARTIE n » en libellé, titre en 1 rem, 600 ; sections `mrt-section` (filet), intertitres 0,85 rem, 600 |
| 6 | Texte | 0,85 rem, interligne 1,6, 42 rem de large au plus ; tableaux du site |
| 7 | Frise | Une case par semaine, couleur de sa phase, Entretien en couleur des jours ; case de l'Objectif cerclée ; légende du Calendrier |
| 8 | Déroulés | `details.mrt-deroule`, chevron commun, fermés au départ (trois) |
| 9, 13 | Jauges | Barre arrondie : le minimum en Accent, la marge jusqu'au maximum en Accent léger |
| 10 | Exemple chiffré | Filet Accent à gauche, libellé, calcul en Space Mono 0,8 rem, résultat en Accent |
| 12 | Besoin empilé | Trois parts côte à côte, valeurs écrites dedans, légende |
| 15 | Section repliée | Titre repliable commun (0,85 rem, 600, chevron à gauche) ; dix-huit, toutes fermées au départ : la page tient en deux écrans de téléphone, et ses titres servent de sommaire (le 4, retiré) |

**Arrivée par un lien** : l'ancre ouvre sa section et l'amène en haut, sous la barre du menu ; celle d'une partie ouvre sa première section (`#saison` : « Un plan pour toutes les courses » ; `#nutrition` : « Le besoin du jour »). Les autres restent repliées.

Téléphone : même ordre ; frises et jauges en largeur de l'écran, tableaux qui défilent dans leur zone si besoin.

## 3. Questions ouvertes

- [ ] Liens des sources de nutrition (Black et al., équation de course de l'ACSM) et du temps à viser (Riegel, ITRA) : **à fournir par l'utilisateur** (rappel dans la todo du sommaire) ; cités par leur nom en attendant.
- [x] Place du Guide dans les Préférences : plus annoncé « bientôt » (13 nov. 2026).

## 4. Contrôles

Banc d'essai, groupe `guide` (et `uniformite`, `vocabulaire`, `affichage`) :

- À 1 200 et 375 px : page affichée, sans erreur ; titre « Guide · MyRunTools » ; `noindex` ; un seul h1, « Guide », invisible ; titre visible « Du plan à l'assiette » ; trois parties dans l'ordre ; frises de 27 et 16 semaines ; 9 et 41 jours de récupération ; dix-huit sections et trois déroulés fermés ; ni « tu » ni « vous » ; liens des sources dans un nouvel onglet ; aucun débordement, déroulé ouvert compris (375 px).
- « Quel temps viser ? » : entre « Les alertes » et « Les séances de qualité » ; les écarts du tableau et les trois temps de l'exemple (06:45:00, 06:10:00, 05:50:00) sont ceux du calcul (`proposer-objectif.js`).
- Guide coché : le dernier onglet du menu, actif sur sa page. Menu par défaut : pas d'onglet Guide (facultatif) ; « Pour aller plus loin » propose Mon plan, Ma nutrition, Mes stats et Guide.
- Groupe `guideReplie`, à 390 px : sans ancre, tout replié, moins de 2 000 px de haut, sans sommaire ; `#saison`, `#nutrition` et `#temps` ouvrent chacune leur section seule, son titre en vue sous la barre.
- Sans session : renvoi vers la connexion.
- Mon plan et Nutrition : un lien d'action vers la partie du Guide qui les explique, en bas de page.
- Tailles de l'échelle seulement (titre de l'article hors échelle permis) ; aucun ancien mot du glossaire ; page affichée sans saut.
