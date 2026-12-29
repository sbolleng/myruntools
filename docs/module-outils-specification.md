# Mes outils · spécification fonctionnelle

Version 0.2 · 29 décembre 2026 · [Retour au sommaire](README.md) · Construit ; précisions de la construction : saisie des champs (§ 2), ville et moments (§ 5).

## 1. Rôle

Des calculs de coureur, prêts en un toucher : la page s'ouvre avec la réponse, faite de ce que le site sait déjà (Mon profil, séances, Palmarès), et chaque champ se change pour essayer autre chose.

- Page `mes-outils.html`, module **« Mes outils »** : facultatif, dernier du menu après Mes stats, à cocher dans la rubrique Modules des Réglages ([Préférences](module-preferences-specification.md), § 4). Pas de question dans les Premiers pas. Clé rangée dans les préférences : « Outils ». Sa phrase : « Allure selon la chaleur, zones cardiaques et VO2 max. »
- Trois outils au départ : **Allure selon la chaleur**, **Zones cardiaques**, **VO2 max**. Un outil de plus = une ligne de plus, sans refaire la page.
- Tout est calculé par le site : **pas d'IA**, rien dans la jauge du mois.
- **Un essai ne change jamais Mon profil** : les champs en partent, rien n'y retourne.

La page porte le nom `mes-outils`, et non `outils` : ce dossier existe déjà dans le dépôt (banc d'essai).

## 2. Plan de page

Un seul cadre, une ligne repliable par outil, comme « Mois par mois » de [Mes stats](module-stats-specification.md) (§ 2). Une seule colonne, même ordre sur téléphone et sur ordinateur.

```
┌───────────────────────────────────────────────────────────┐
│ ▾ (1) Allure selon la chaleur                             │
│   (3) 6:21 à 6:33 /km                                     │
│   (4) +12 à +24 s par km · aujourd'hui à 12 h             │
│   (5) Mon allure [ 6:09 ]  (6) Ville [ Mont-Clair     ]   │
│   (7) (Endurance) (Seuil) (VMA)                           │
│   (8) Moment        Temp.   Rosée   Allure                │
│     ● 12 h          26 °C   16 °C   6:21 à 6:33           │
│       18 h          28 °C   17 °C   6:23 à 6:36           │
│       21 h          23 °C   16 °C   6:19 à 6:29           │
│       demain 7 h    10 °C    6 °C   6:09                  │
│   (9) Saisir la température                               │
│   (10) Aide                                               │
├───────────────────────────────────────────────────────────┤
│ ▸ (1) Zones cardiaques                                    │
│   (2) Z2 132 à 146 bpm                                    │
├───────────────────────────────────────────────────────────┤
│ ▸ (1) VO2 max                                             │
│   (2) 40, d'après ton 10 km du 15 oct. 2026               │
└───────────────────────────────────────────────────────────┘
```

Les deux autres, dépliées :

```
┌─────────────────────────────────┐  ┌─────────────────────────────────┐
│ ▾ (1) Zones cardiaques          │  │ ▾ (1) VO2 max                   │
│ (11) (Karvonen) (% de FC max)   │  │ (15) 40 ml/kg/min               │
│ (12) Z1 Récupération   119–132  │  │ (16) (Meilleur effort)          │
│      Z2 Endurance fond. 132–146 │  │      (Une séance)               │
│      Z3 Endurance active 146–159│  │ (17) 10 km en 00:50:00, 15 oct. │
│      Z4 Seuil          159–173  │  │  ou  Séance [15 oct. · 12 km ▾] │
│      Z5 VMA            173–186  │  │      Allure [5:00] FC moy. [152]│
│ (13) FC max [186] FC repos [52] │  │      FC max [186] FC repos [52] │
│ (10) Aide                       │  │ (10) Aide                       │
│ (14) Revenir à mon profil       │  │ (14) Revenir à mon profil       │
└─────────────────────────────────┘  └─────────────────────────────────┘
```

| N° | Élément | Contenu | Style |
|---|---|---|---|
| 1 | Titre de l'outil | « Allure selon la chaleur », « Zones cardiaques », « VO2 max » | Titre repliable commun (0,85 rem, 600, Texte, chevron à gauche) |
| 2 | Résumé | La réponse, quand la ligne est repliée ; rien à calculer : ce qui manque (§ 4) | 0,8 rem, Texte discret |
| 3 | Allure corrigée | Toujours une **plage**, « 6:21 à 6:33 /km » ; sans correction : l'allure seule, « 6:09 /km » | Grand chiffre, 1,5 rem, Texte, comme les tuiles de Mes stats |
| 4 | Écart | « +12 à +24 s par km · aujourd'hui à 12 h » ; à la main : « +21 à +41 s par km · 34 °C » ; sans correction : « Assez frais : garde ton allure. » | 0,8 rem, Texte discret |
| 5 | Mon allure | En `m:ss` par km, ou les chiffres seuls (530 : 5:30) ; préremplie par le raccourci Endurance | Champ commun |
| 6 | Ville | Cinq propositions au plus pendant la frappe, dès deux lettres, « Lyon, Rhône, France » ; une fois choisie, son nom seul ; retenue sur l'appareil. Texte sans choix : la ville d'avant revient ; champ vidé : elle est oubliée | Champ commun |
| 7 | Raccourcis | Endurance, Seuil, VMA : remplissent 5 d'après Mon profil (§ 3.1) ; une allure tapée n'en laisse aucun choisi ; absents sans VMA ni repère d'allure | Pastilles |
| 8 | Moments | Les quatre prochains moments parmi 7 h, 12 h, 18 h et 21 h ; ceux du lendemain disent « demain » ; le premier est choisi d'office ; toucher une ligne la choisit | Tableau du site ; ligne choisie en Accent |
| 9 | Saisir la température | Remplace 6 et 8 par deux champs, Température et Humidité (%), préremplis par le moment choisi ; le lien devient « Revenir à la météo » | Lien |
| 10 | Aide | Une ou deux phrases par outil (§ 3) | 0,8 rem, Texte discret |
| 11 | Méthode | Karvonen (d'office), % de FC max ; retenue sur l'appareil | Pastilles |
| 12 | Zones | Z1 à Z5 : nom et plage en bpm | Tableau, la valeur à droite |
| 13 | FC max, FC de repos | Préremplies par Mon profil ; FC de repos absente avec « % de FC max » | Champs communs |
| 14 | Revenir à mon profil | Remet les valeurs de Mon profil (et de la séance choisie) ; visible seulement quand un champ a changé | Lien |
| 15 | VO2 max | Arrondie à l'unité | Comme 3 |
| 16 | D'après | Meilleur effort (d'office), Une séance | Pastilles |
| 17 | Source du calcul | Meilleur effort : sa distance, son temps, sa date. Une séance : bouton Menu, puis allure, FC moyenne, FC max et FC de repos, préremplies | Texte ; bouton Menu et champs communs |
| 18 | Chaleur extrême | « Chaleur extrême : mieux vaut courir à un autre moment. » (§ 3.1), sous 4 | Texte `--t-texte`, Alerte |

- **Le résultat est au-dessus des champs** : au téléphone, le clavier ne le cache pas. Il se recalcule à chaque frappe ; pas de bouton « Calculer ». Un champ vidé ou hors bornes : le dernier résultat juste reste affiché ; en quittant le champ, bordure et message en Alerte (« Entre 100 et 230. »). Toucher un champ sélectionne sa valeur : on tape par-dessus.
- **Ligne ouverte à l'arrivée** : la dernière ouverte sur cet appareil ; la première fois, Allure selon la chaleur. Plusieurs lignes peuvent rester ouvertes.
- **Lien direct** : `#chaleur`, `#zones`, `#vo2max` ouvrent l'outil et l'amènent en haut.

## 3. Calculs

### 3.1 Allure selon la chaleur

**Question** : à quelle allure courir pour le même effort, vu la chaleur et l'humidité ?

1. **Chaleur ressentie par le corps**, en WBGT, l'indice utilisé par les études, qui combine température et humidité. Version simplifiée, calculée d'après la météo : `WBGT = 0,567 × T + 0,393 × e + 3,94`, T en °C, `e` la pression de vapeur en hPa.
   - Avec le point de rosée R (météo) : `e = 6,105 × exp(17,27 × R ÷ (237,7 + R))`.
   - Avec l'humidité H en % (à la main) : `e = H ÷ 100 × 6,105 × exp(17,27 × T ÷ (237,7 + T))`.
2. **Degrés de trop** : WBGT − 15 ; jusqu'à 15, aucune correction.
3. **Plage** : l'allure ralentit de **0,3 %** (borne rapide) à **0,6 %** (borne lente) par degré de trop, à la seconde. L'écart (4) se compte sur les allures arrondies.
4. **Chaleur extrême** (18) : WBGT au-dessus de 28.

Le même calcul sert à la stratégie d'une course ([Objectif](module-objectif-specification.md), § 3.10).

Le mot « WBGT » ne s'affiche jamais : inconnu du coureur (design, § 1).

| Valeur | Source |
|---|---|
| Rien à corriger entre 7,5 et 15 de WBGT (10 à 17,5 °C) | [Mantzios et al., 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC8677617/), 1 258 courses, 7 867 athlètes |
| 0,3 % par degré : la plus forte perte mesurée en course à pied chez des élites (5 000 m ; 0,2 % sur marathon, 0,04 % sur 10 000 m) | La même étude. Sa moyenne générale (0,4 %) compte la marche athlétique, bien plus sensible : elle n'est pas reprise |
| 0,6 % par degré : marathoniens bien entraînés, qui ne sont pas des élites | Ely et al., 2007 (*Med Sci Sports Exerc*, 39(3), p. 487-493), cité par la précédente |
| WBGT simplifié | Collège américain de médecine du sport, 1984 ; utilisé aussi par Mantzios et al. |
| Chaleur extrême au-dessus de 28 | Classement médical de World Athletics, repris par la même étude |

**Limites, à connaître**

- Le WBGT simplifié suppose du soleil et peu de vent : par temps couvert, venteux, tôt le matin ou le soir, il surestime la chaleur.
- Les études portent sur des courses, pas sur des séances ; aucune ne donne de valeur pour un footing.
- **Sur marathon, l'effet est plus fort** : à 20 °C, l'allure du coureur médian ralentit de 7,7 % (hommes) et de 5,1 % (femmes) par rapport à une température idéale de 6 à 7 °C ([El Helou et al., 2012](https://doi.org/10.1371/journal.pone.0037407), 1,8 million d'arrivants, tableau S3). La page ne sert donc pas à choisir une allure de marathon.
- Le froid n'est pas compté.

**Raccourcis (7)**, d'après la VMA de Mon profil (ou celle tirée du repère d'allure, Mes stats, § 3.3) : Endurance 65 % ([Préparation](module-preparation-specification.md), vitesse d'endurance), Seuil 85 % (borne basse, Mes stats, § 3.3), VMA 100 %.

**Aide (10)** : « Une estimation, tirée d'études sur des courses. Plus tu es entraîné, plus tu restes près de la première allure. Sur marathon, compte plus. »

### 3.2 Zones cardiaques

- **Karvonen** : exactement les zones de Mes stats (§ 3.5) : borne = FC de repos + pourcentage × (FC max − FC de repos), arrondie à l'unité ; 50, 60, 70, 80, 90 et 100 %. Un seul calcul, partagé par les deux pages.
- **% de FC max** : mêmes pourcentages, appliqués à la FC max seule : l'usage des montres ([Polar](https://support.polar.com/e_manuals/M460/Polar_M460_user_manual_English/Content/Heart_rate_Zones.htm)). Sert à celui qui ne connaît pas sa FC de repos. Les plages sont plus basses : on ne mélange pas les deux.
- Noms des zones : ceux du glossaire (design, § 12).
- **Aide (10)** : Karvonen, « D'après ta FC max et ta FC de repos : les zones de Mes stats. » ; % de FC max, « Plus simple, mais plus bas : ne mélange pas les deux méthodes. »

La FC max ne se devine pas (pas de « 220 − âge ») : elle se renseigne dans Mon profil ou dans le champ.

### 3.3 VO2 max

**Question** : quel est mon niveau d'endurance, en un chiffre ? Deux calculs, au choix (16).

**Coût d'une allure**, v en m/min (Daniels et Gilbert, *Oxygen Power*, 1979) : `VO2 = −4,60 + 0,182258 × v + 0,000104 × v²`.

| D'après | Calcul |
|---|---|
| **Meilleur effort** (d'office) | L'effort de référence des Temps estimés (Mes stats, § 3.2), ramené au 10 km ; à défaut, le repère de Mon profil. VO2 max = coût de son allure ÷ part tenue pendant t minutes : `0,8 + 0,1894393 × exp(−0,012778 × t) + 0,2989558 × exp(−0,1932605 × t)` (mêmes auteurs) |
| **Une séance** | r = (FC moyenne − FC de repos) ÷ (FC max − FC de repos) ; VO2 max = (coût de l'allure − 3,5) ÷ r + 3,5. La part de la réserve cardiaque suit celle de la réserve de VO2, non celle de la VO2 max ([Swain et Leutholtz, 1997](https://www.qxmd.com/r/9139182)) |

- **Séances proposées** : course sur route faite, des 3 derniers mois, avec FC moyenne, 20 min au moins et 10 m de D+ par km au plus ; dix au plus, la plus récente d'abord, choisie d'office. Ni trail, ni tapis : leur allure ne dit pas l'effort. Ces bornes sont un choix du site.
- **Séance trop facile** : r sous 55 %, « Séance trop facile pour une estimation juste : choisis-en une plus soutenue. », à la place du résultat. Borne : choix du site.
- **Pas de niveau** (« débutant », « avancé ») : il dépend de l'âge et du sexe, et aucune table n'est retenue.
- La valeur n'est pas enregistrée.
- **Aide (10)** : Meilleur effort, « D'après ton temps, sans ta fréquence cardiaque : l'estimation la plus sûre. » ; Une séance, « Une estimation : 5 bpm de plus ou de moins la changent d'environ 2 points. Choisis une sortie régulière, pas du fractionné. »

## 4. Quand il manque quelque chose

| Outil | Il manque | Résumé (2) et message |
|---|---|---|
| Chaleur | La ville | « Choisis ta ville pour avoir la météo du jour. » ; les champs et 9 restent là |
| Chaleur | La météo (service en panne) | « Météo indisponible pour l'instant. », et 9 |
| Chaleur | L'allure (ni VMA ni repère) | Champ 5 vide, exemple en fond ; « Écris ton allure pour voir la correction. » |
| Zones | FC max ou FC de repos | « Renseigne ta FC max et ta FC de repos dans Mon profil. », lien vers la feuille ; les champs 13, vides, permettent un essai |
| VO2 max | Ni effort ni repère | « Renseigne ta VMA dans Mon profil. », lien vers la feuille |
| VO2 max | Aucune séance qui convient | « Aucune séance de course avec fréquence cardiaque ces 3 derniers mois. » ; les champs, vides, permettent un essai |

**Attente** de la météo : les trois traits du site, à la place du tableau (8).

**Bornes des champs** : allure de 2:30 à 15:00 ; température de −20 à 50 °C ; humidité de 0 à 100 % ; FC max et FC de repos, celles de Mon profil ; FC moyenne au-dessus de la FC de repos, jusqu'à la FC max.

**Partage en lecture seule** : « Les outils ne sont pas partagés. », rien d'autre : la page montre des données de santé.

## 5. Données

- **Aucune table, aucune évolution** de la base. Lus : Mon profil (VMA ou repère d'allure, FC max, FC de repos), séances et activités de course, Palmarès.
- **Météo** : Open-Meteo, déjà utilisé pour les courses ([Objectif](module-objectif-specification.md), § 5.4) : température et point de rosée, heure par heure, pour aujourd'hui et demain, dans le fuseau de la ville (ses heures à elle, pas celles de l'appareil) ; gardée 15 minutes. Ville : recherche par nom du même service.
- **Position** : la ville est écrite par le coureur. Ni GPS, ni adresse IP. Rien ne part avant qu'il ait écrit une ville.
- **Sur l'appareil** : la ville (nom et position), l'outil ouvert, la méthode des zones, pour ce compte seulement. Les allures et les fréquences cardiaques essayées ne sont pas gardées.
- **Politique de confidentialité** : la ligne Open-Meteo dit « la ville écrite dans Mes outils » (`confidentialite.html`, [outils et services](outils-et-services.md)).

## 6. Plus tard

Chacun se décide à part ; aucun n'est prévu dans la première version.

- **Chaleur sur la page d'une course** : pour un marathon, d'après le tableau d'El Helou et al. (§ 3.1), dans la zone Météo et pour la stratégie.
- **Les calculs prévus pour la « Calculatrice »** : allure et vitesse, temps de passage, VMA, km-effort, pente, ravitaillement.
- **Zones d'après la FC au seuil** : demande une donnée que Mon profil n'a pas.
- **Mes stats** : un lien « Essayer d'autres valeurs › » sous Repères d'entraînement.

## 7. Choix validés

Validés le 29 décembre 2026, avant la construction :

- **Plage de chaleur** : 0,3 à 0,6 % par degré (§ 3.1).
- **Quatre moments** (7 h, 12 h, 18 h, 21 h), plutôt que toutes les heures.
- **Humidité à la main** (9), plutôt que le point de rosée : c'est ce qu'affichent les applications de météo.
- **Message de chaleur extrême** (18).
- **Bornes des séances** proposées pour la VO2 max (§ 3.3).

## 8. Contrôles

Jeu d'essai : banc d'essai au mardi 20 octobre 2026, 10 h, utilisateur et données de Mes stats (§ 8), ses six activités déjà importées, sans sa séance saisie du 18 octobre : VMA 15 km/h, FC max 186, FC de repos 52, meilleur effort 10 km en 00:50:00 le 15 octobre. Météo simulée de la ville fictive « Mont-Clair » (température, point de rosée) : 12 h 26 et 16 °C ; 18 h 28 et 17 °C ; 21 h 23 et 16 °C ; demain 7 h 10 et 6 °C.

Résultats attendus :

- **Menu** : page absente par défaut ; « Mes outils » cochée dans les Réglages : dernière du menu, après Mes stats.
- **Arrivée sans ville** : Allure selon la chaleur ouverte, « Choisis ta ville pour avoir la météo du jour. » ; aucun appel à la météo.
- **Moments** : ville choisie : 12 h, 18 h, 21 h, demain 7 h, dans cet ordre, 12 h choisi ; à 22 h : demain 7 h, 12 h, 18 h, 21 h.
- **Chaleur**, raccourci Endurance (6:09) :

| Moment | WBGT (calcul) | Allure | Écart |
|---|---|---|---|
| 12 h | 25,8 | 6:21 à 6:33 | +12 à +24 s |
| 18 h | 27,4 | 6:23 à 6:36 | +14 à +27 s |
| 21 h | 24,1 | 6:19 à 6:29 | +10 à +20 s |
| demain 7 h | 13,3 | 6:09 | « Assez frais : garde ton allure. » |

- **Raccourcis**, à 18 h : Seuil 4:42, corrigée 4:53 à 5:03 ; VMA 4:00, corrigée 4:09 à 4:18. Allure tapée 5:30 : 5:42 à 5:55, aucune pastille choisie.
- **À la main** : 34 °C et 50 % d'humidité, allure 6:09 : 6:30 à 6:50, « Chaleur extrême : mieux vaut courir à un autre moment. » ; à 28 °C et 51 %, pas ce message ; « Revenir à la météo » rend le tableau et la ville.
- **Zones**, Karvonen : 119–132, 132–146, 146–159, 159–173, 173–186, identiques à Mes stats ; % de FC max : 93–112, 112–130, 130–149, 149–167, 167–186, sans champ FC de repos. FC max essayée 190 : Z2 135–149, « Revenir à mon profil » apparaît ; touché : 132–146 ; Mon profil inchangé, aucune écriture en base.
- **VO2 max**, Meilleur effort : 40 ; sans effort, d'après la VMA (10 km estimé en 00:44:49) : 45.
- **VO2 max**, Une séance : deux séances proposées, 15 octobre puis 15 août (ni le trail, ni le tapis, ni la randonnée, ni le vélo) ; 15 octobre (5:00 /km, 152 bpm) : 47 ; 15 août (5:30 /km, 150 bpm) : 42 ; 15 octobre à 157 bpm : 45, à 147 bpm : 49 ; allure 6:00 à 120 bpm : « Séance trop facile… », pas de résultat.
- **Manques** (§ 4) : chaque ligne du tableau, avec son message ; météo en panne : « Météo indisponible pour l'instant. », la saisie à la main fonctionne.
- **Rien ne part** : aucun appel à l'IA ; ni allure ni fréquence cardiaque dans un appel au dehors ; la position n'est jamais demandée au navigateur.
- **Mémoire** : ville, outil ouvert et méthode retrouvés après rechargement ; allure et FC essayées, non ; mémoire d'un autre compte, ignorée.
- **Divers** : site partagé, « Les outils ne sont pas partagés. » ; un seul h1, « Mes outils », invisible ; `noindex` ; le mot « WBGT » absent de la page ; aucun débordement à 320, 360 et 390 px, tout déplié ; contrôles « outilsChaleur », « outilsCoeur » et « outilsManques » (`controles/outils.js`) ; « vocabulaire », « boutons », « uniformite », « zonesTactiles » et « outilsServices » sans écart.
