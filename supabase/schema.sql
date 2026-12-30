-- ============================================================================
-- MyRunTools · création de la base (modèle de données 0.3, docs/modele-donnees.md)
--
-- À coller une seule fois dans l'éditeur SQL de Supabase (SQL Editor), puis
-- « Run ». Aucun secret ni aucune donnée personnelle dans ce fichier : seules
-- les listes de référence y sont remplies.
-- ============================================================================

-- ----- Listes fermées : le fonctionnement en dépend, la base refuse le reste
create type statut_course as enum ('a_surveiller', 'option', 'confirmee');
create type role_course   as enum ('preparatoire', 'plaisir', 'objectif_intermediaire', 'objectif'); -- objectif_intermediaire : plus employé (évolution 023)
create type etat_course   as enum ('a_venir', 'abandonnee', 'courue');
create type theme         as enum ('bleu-orange', 'vert-rose', 'violet-turquoise', 'blanc-orange', 'noir-orange', 'auto');
create type sexe          as enum ('femme', 'homme', 'non_precise');
create type phase_plan    as enum ('base', 'developpement', 'affutage', 'deload');
create type seance_type   as enum ('run', 'renfo', 'velo', 'danse', 'natation', 'marche', 'crossfit', 'randonnee', 'fauteuil', 'vtt', 'gravel', 'velo_electrique', 'vtt_electrique', 'handbike', 'velomobile', 'entrainement', 'hybrid_racing', 'hiit', 'kine', 'tennis', 'padel', 'pickleball', 'racquetball', 'squash', 'badminton', 'tennis_de_table', 'surf', 'paddle', 'windsurf', 'kitesurf', 'kayak', 'aviron', 'canoe', 'voile', 'patin', 'ski_alpin', 'ski_nordique', 'ski_nordique_libre', 'ski_nordique_classique', 'ski_randonnee', 'snowboard', 'raquettes', 'football', 'basket', 'volley', 'cricket', 'roller', 'ski_roulettes', 'escalade', 'elliptique', 'escalier', 'yoga', 'skateboard', 'golf');  -- velo, danse : évolution 050 ; natation, marche, crossfit : 052 ; les sports de Strava : 066 (noms et groupes : composants/sports.js)
-- 'kine' : plus utilisée, la kinésithérapie est du Renforcement (évolution 068).
create type seance_intensite as enum ('facile', 'moderee', 'intense');
create type seance_origine   as enum ('saisie', 'ia', 'import');  -- import : évolution 045
create type seance_etat      as enum ('proposee', 'acceptee');
create type activite      as enum ('sedentaire', 'peu', 'actif', 'tres');
create type repas         as enum ('petit_dej', 'midi', 'encas', 'soir');

-- ----- Listes de référence : des données, modifiées par l'administrateur seul
create table types_course (
  id      text primary key,
  libelle text not null unique,
  ordre   int  not null
);

create table formats (
  id            text primary key,
  type          text not null references types_course (id),
  libelle       text not null,
  ordre         int  not null,
  distance_fixe boolean not null default false, -- les seules qui ont un record
  prepa_semaines int check (prepa_semaines between 1 and 52), -- durée de préparation par défaut
  unique (type, libelle)
);

create table types_equipement (
  id      text primary key,
  libelle text not null unique,
  ordre   int  not null
);

-- ----- Profil : un par compte Supabase (l'e-mail reste dans le compte)
create table profils (
  id        uuid primary key references auth.users (id) on delete cascade,
  prenom    text not null,
  nom       text not null,
  sexe      sexe,
  naissance date,
  poids     numeric(5,1) check (poids > 0),     -- kg
  taille    int          check (taille > 0),    -- cm
  pointure  numeric(3,1) check (pointure > 0),
  fc_repos  int          check (fc_repos > 0),  -- bpm
  vo2max    numeric(4,1) check (vo2max > 0),    -- ml/kg/min
  activite  activite,                           -- niveau d'activité hors sport (Nutrition)
  cree_le   timestamptz not null default now()
);

-- ----- Équipement : chaussures, montre, bâtons…
create table equipements (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  type        text not null references types_equipement (id),
  marque      text,
  modele      text,
  surnom      text,
  achat       date,
  prix        numeric(7,2) check (prix >= 0),
  km_depart   numeric(7,1) not null default 0 check (km_depart >= 0),
  km_limite   numeric(7,1) check (km_limite > 0),
  actif       boolean not null default true,
  note        text,
  unique (utilisateur, id) -- pour qu'une course ne pointe que vers l'équipement de son propriétaire
);

-- ----- Courses : à surveiller, prévues ou courues, une seule liste
create table courses (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,

  -- Identité et liens
  course         text not null, -- ex. Forez Trails
  parcours       text,          -- ex. L'Olmetoise (facultatif)
  lieu           text,
  latitude       numeric(8,5),
  longitude      numeric(8,5),
  lien           text,
  inscription    text,
  lien_resultats text,
  description    text check (char_length(description) <= 1000),
  gpx            text,          -- chemin du tracé dans le stockage : traces/<utilisateur>/<course>.gpx (évolution 016)

  -- Classement (le type se déduit du format)
  format         text references formats (id),

  -- Date, heure locale de la course, sans fuseau
  date        date,
  heure       time,
  date_approx boolean not null default false, -- vrai si seul le mois est connu

  -- Profil officiel
  distance numeric(6,3) check (distance > 0), -- km
  dplus    int check (dplus >= 0),            -- m
  dmoins   int check (dmoins >= 0),           -- m

  -- Place dans le plan
  statut         statut_course not null default 'confirmee',
  role           role_course,   -- vide : hors plan (évolution 040) ; se donne dans Mon plan
  etat           etat_course   not null default 'a_venir',
  groupe_options text,

  -- Dossard
  inscrit                boolean not null default false,
  dossard                text,
  prix                   numeric(7,2) check (prix >= 0),
  ouverture_inscriptions date,
  ouverture_heure        time,                       -- heure locale d'ouverture, facultative (évolution 017)
  ouverture_approx       boolean not null default false, -- vrai si seul le mois d'ouverture est connu (date rangée au 1er du mois)

  -- Préparation
  objectif   text, -- normé : temps visé (« 02:45:00 »), « Finisher » ou « Sub 03:00:00 »
  objectif_precisions text check (char_length(objectif_precisions) <= 100), -- texte libre qui accompagne l'objectif
  pourquoi   text, -- plus lu ni saisi depuis le 23 déc. 2026 (faisait doublon avec description)
  strategie  text,
  ravitaillements_km numeric[] check (ravitaillements_km is null or cardinality(ravitaillements_km) <= 50), -- évolution 046
  ravitaillements_details jsonb check (ravitaillements_details is null or (jsonb_typeof(ravitaillements_details) = 'array' and octet_length(ravitaillements_details::text) <= 10000)), -- évolution 070 : [{ km, nom, eau, solide, arret_min, barriere }]
  barriere_arrivee text check (barriere_arrivee ~ '^((lun|mar|mer|jeu|ven|sam|dim) )?([01][0-9]|2[0-3]):[0-5][0-9]$'), -- évolution 071 : « 16:30 », « dim 16:30 »
  glucides_h smallint check (glucides_h between 1 and 200), -- évolution 071 : g par heure de course
  eau_h      smallint check (eau_h between 1 and 3000),     -- évolution 071 : ml par heure de course
  logistique text,

  -- Préparation du Calendrier : durée en semaines, vide = celle du format
  prepa_semaines int check (prepa_semaines between 1 and 52),

  -- Suivi en course : listes rangées dans la course
  passages          jsonb, -- [{ "distance": 5, "temps": 1560 }, …] (km, secondes)
  chronos_reference jsonb, -- [{ "libelle": "Cible", "temps": 6600 }, …] (secondes)

  -- Résultat officiel (durées en secondes, vitesses en km/h)
  temps              int check (temps > 0),
  dnf                boolean not null default false,
  allure             int check (allure > 0),
  vitesse            numeric(5,2) check (vitesse > 0),
  place              int check (place > 0),
  effectif           int check (effectif > 0),
  categorie          text check (categorie in ('CA', 'JU', 'ES', 'SE', 'M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'S-M0', 'M1-M2', 'M3-M4', 'M5-M6', 'M7-M8', 'M9-M10')), -- catégorie d'âge FFA (évolutions 012, 058)
  place_categorie    int check (place_categorie > 0),
  effectif_categorie int check (effectif_categorie > 0),
  place_sexe         int check (place_sexe > 0),
  effectif_sexe      int check (effectif_sexe > 0),

  -- Données montre
  montre_distance numeric(6,2) check (montre_distance > 0),
  montre_dplus    int check (montre_dplus >= 0),
  montre_dmoins   int check (montre_dmoins >= 0), -- évolution 013
  montre_temps    int check (montre_temps > 0),
  montre_allure   int check (montre_allure > 0),
  montre_vitesse  numeric(5,2) check (montre_vitesse > 0),
  fc_moyenne      int check (fc_moyenne > 0),

  -- Équipement porté
  chaussures uuid,

  cree_le    timestamptz not null default now(),
  modifie_le timestamptz not null default now(),

  unique (utilisateur, id),
  foreign key (utilisateur, chaussures) references equipements (utilisateur, id) on delete set null (chaussures),
  -- Seule une course confirmée peut être courue ; une course courue a une date et un format
  check (etat <> 'courue' or statut = 'confirmee'),
  check (etat <> 'courue' or (date is not null and format is not null)),
  check (passages is null or jsonb_typeof(passages) = 'array'),
  check (chronos_reference is null or jsonb_typeof(chronos_reference) = 'array')
);

create index courses_utilisateur_date on courses (utilisateur, date);

-- ----- Calendrier : phases modifiées à la main, séances (évolution 009)
create table plan_semaines (
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  course      uuid not null,
  lundi       date not null check (extract(isodow from lundi) = 1),
  phase       phase_plan not null,
  primary key (course, lundi),
  foreign key (utilisateur, course) references courses (utilisateur, id) on delete cascade
);

create table seances (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  date        date not null,
  type        seance_type not null,
  libelle     text not null check (char_length(libelle) between 1 and 100),
  faite       boolean not null default false,
  course      uuid,
  duree_s     integer check (duree_s between 1 and 86400),          -- durée prévue, en secondes (évolution 060)
  distance_km numeric(5,1) check (distance_km > 0 and distance_km < 1000),
  denivele_m  integer check (denivele_m >= 1 and denivele_m < 10000),  -- dénivelé positif en mètres (évolution 039)
  intensite   seance_intensite,
  origine     seance_origine not null default 'saisie',
  etat        seance_etat not null default 'acceptee',
  ressenti    smallint check (ressenti between 1 and 10),          -- effort perçu, une fois faite
  douleur     text check (douleur in ('aucune', 'legere', 'forte')),
  douleur_ou  text check (char_length(douleur_ou) <= 100),
  fatigue     smallint check (fatigue between 1 and 5),
  sensations  smallint check (sensations between 1 and 5),         -- 1 très bien … 5 très mal (évolution 036)
  commentaire text check (char_length(commentaire) <= 300),
  description text check (char_length(description) <= 800),   -- déroulé de la séance, une étape par ligne (évolution 043)
  duree_reelle_s      integer  check (duree_reelle_s between 1 and 86400),       -- réalisé d'une séance faite, en secondes (évolutions 042 et 060)
  distance_reelle_km  numeric(5,1) check (distance_reelle_km > 0 and distance_reelle_km < 1000),
  denivele_reel_m     integer  check (denivele_reel_m >= 1 and denivele_reel_m < 10000),
  fc_moyenne          smallint check (fc_moyenne between 30 and 250),
  fc_max              smallint check (fc_max between 30 and 250),
  analyse_ia  text check (char_length(analyse_ia) <= 1500),                        -- analyse de la séance faite par l'IA (évolution 041)
  avis_ia     text check (char_length(avis_ia) <= 500),                            -- « L'avis du coach », écrit avec l'analyse (évolution 080)
  questions_suggerees text[] check (cardinality(questions_suggerees) <= 3),        -- questions proposées avec l'analyse (évolution 077)
  questions_ia jsonb check (questions_ia is null or case when jsonb_typeof(questions_ia) = 'array' then jsonb_array_length(questions_ia) <= 3 else false end),  -- questions posées et réponses : [{ question, reponse, le }] (évolution 077)
  date_prevue date,                                                -- jour d'origine d'une séance déplacée
  realise_provenance text not null default 'saisie' check (realise_provenance in ('saisie', 'export', 'connexion')),  -- évolution 062
  hors_plan_garde boolean not null default false,                -- séance hors plan importée gardée hors plan : plus de question d'association (évolution 063)
  foreign key (utilisateur, course) references courses (utilisateur, id) on delete set null (course)
);
create index seances_utilisateur_date on seances (utilisateur, date);

-- ----- Préparation : propositions de séances par l'IA, une ligne par appel (évolution 025)
create table propositions (
  id            uuid primary key default gen_random_uuid(),
  utilisateur   uuid not null default auth.uid() references profils (id) on delete cascade,
  cree          timestamptz not null default now(),
  bloc          date not null,
  essai         smallint not null check (essai in (1, 2)),
  modele        text not null check (char_length(modele) <= 60),
  jetons_entree integer not null default 0,
  jetons_sortie integer not null default 0,
  statut        text not null default 'brute' check (statut in ('brute', 'invalide', 'echec', 'acceptee', 'abandonnee')),
  motif         text not null default 'proposer' check (motif in ('proposer', 'refaire', 'readaptation')), -- évolution 035
  reponse       jsonb,
  corrections   text[] check (corrections is null or cardinality(corrections) <= 30) -- règles non respectées (évolution 056)
);
create index propositions_utilisateur_cree on propositions (utilisateur, cree);

-- ----- « Adapter ma semaine » : la demande du coureur pour une semaine et les jours ouverts pour elle (évolution 078) ; à lui seul, jamais partagée
create table semaines_adaptees (
  utilisateur   uuid not null default auth.uid() references profils (id) on delete cascade,
  lundi         date not null check (extract(isodow from lundi) = 1),
  demande       text not null check (char_length(demande) between 1 and 200),
  jours_ouverts date[] not null default '{}' check (cardinality(jours_ouverts) <= 7),
  primary key (utilisateur, lundi)
);

-- ----- Bilan d'une course courue : ressenti, temps de passage du mode course, bilan de l'IA et questions (évolution 078) ; à lui seul, jamais partagé
create table bilans_course (
  course      uuid primary key,
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  ressenti    smallint check (ressenti between 1 and 10),
  sensations  smallint check (sensations between 1 and 5),
  douleur     text check (douleur in ('aucune', 'legere', 'forte')),
  douleur_ou  text check (char_length(douleur_ou) <= 100),
  commentaire text check (char_length(commentaire) <= 300),
  passages    jsonb check (passages is null or (jsonb_typeof(passages) = 'array' and octet_length(passages::text) <= 5000)),
  bilan       text check (char_length(bilan) <= 1500),
  avis        text check (char_length(avis) <= 500),                               -- « L'avis du coach », écrit avec le bilan (évolution 080)
  questions_suggerees text[] check (cardinality(questions_suggerees) <= 3),
  questions_ia jsonb check (questions_ia is null or case when jsonb_typeof(questions_ia) = 'array' then jsonb_array_length(questions_ia) <= 3 else false end),
  foreign key (utilisateur, course) references courses (utilisateur, id) on delete cascade
);

-- ----- Mes stats : activités importées et analyses de l'IA (évolution 045)
create table activites (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  strava_id   text not null check (char_length(strava_id) <= 40),       -- identifiant de l'activité dans l'export
  nom         text check (char_length(nom) <= 100),                     -- nom de l'activité (évolution 060)
  debut       timestamptz,
  date        date not null,
  pratique    text not null check (pratique in ('course', 'trail', 'tapis', 'marche', 'randonnee', 'autre')),  -- autre : évolution 067
  sport       text check (char_length(sport) <= 40),                    -- code Strava (Ride, WeightTraining…), évolution 067
  duree_s     integer check (duree_s between 1 and 400000),             -- temps de déplacement
  distance_m  integer check (distance_m between 0 and 2000000),
  denivele_m  integer check (denivele_m between 0 and 50000),
  fc_moyenne  smallint check (fc_moyenne between 30 and 250),
  fc_max      smallint check (fc_max between 30 and 250),
  cadence     smallint check (cadence between 60 and 260),              -- pas par minute (deux jambes)
  meilleurs   jsonb,                                                    -- { "1000": secondes, "5000": …, "21097": … }
  seance      uuid references seances (id) on delete set null,
  provenance  text not null default 'export' check (provenance in ('export', 'connexion')),  -- évolution 062
  importe_le  timestamptz not null default now(),
  unique (utilisateur, strava_id)
);
create index activites_utilisateur_date on activites (utilisateur, date);

-- Connexion Strava (évolution 062) : jetons lisibles par les fonctions seulement ; fonction effacer_donnees_strava dans l'évolution.
create table connexions_strava (
  utilisateur      uuid primary key default auth.uid() references profils (id) on delete cascade,
  athlete_id       bigint not null,
  access_token     text,
  refresh_token    text,
  expire_le        timestamptz,
  permissions      text check (char_length(permissions) <= 200),
  etat             text not null default 'connecte' check (etat in ('connecte', 'expire')),
  derniere_synchro timestamptz,
  cree             timestamptz not null default now(),
  rattrapage       timestamptz                                   -- rattrapage des autres sports fait (évolution 067)
);

create table analyses_stats (
  id            uuid primary key default gen_random_uuid(),
  utilisateur   uuid not null default auth.uid() references profils (id) on delete cascade,
  cree          timestamptz not null default now(),
  motif         text not null default 'import' check (motif in ('import', 'actualiser', 'premiere')),
  periode       text check (periode in ('12mois', 'annee', 'tout')),
  texte         text not null check (char_length(texte) <= 1500),
  modele        text check (char_length(modele) <= 60),
  jetons_entree integer not null default 0,
  jetons_sortie integer not null default 0
);
create index analyses_stats_utilisateur_cree on analyses_stats (utilisateur, cree);

-- Utilisation de l'IA (évolutions 059 et 076) : journal unique des quatre fonctions, une ligne par réponse reçue, avec son coût en dollars ;
-- lu et ajouté par le compte, jamais modifié ni supprimé. « compte » à faux : une reprise automatique, notée mais pas comptée.
create table usage_ia (
  id            uuid primary key default gen_random_uuid(),
  utilisateur   uuid not null default auth.uid() references profils (id) on delete cascade,
  cree          timestamptz not null default now(),
  usage         text not null check (usage in ('plan', 'strategie', 'lecture', 'analyse', 'stats')),
  modele        text check (char_length(modele) <= 60),
  jetons_entree integer not null default 0 check (jetons_entree >= 0),
  jetons_sortie integer not null default 0 check (jetons_sortie >= 0),
  cout          numeric(10, 6) not null default 0 check (cout >= 0 and cout < 1000), -- ni négatif ni « NaN »
  compte        boolean not null default true
);
create index usage_ia_utilisateur_cree on usage_ia (utilisateur, usage, cree);


-- ----- Préparation : profil d'entraînement, une ligne par utilisateur (évolution 024)
create table profil_entrainement (
  utilisateur        uuid primary key default auth.uid() references profils (id) on delete cascade,
  annees             smallint check (annees between 0 and 80),
  volume             numeric(5,1) check (volume > 0 and volume <= 500),
  volume_unite       text check (volume_unite in ('km', 'h')),
  sortie_longue      numeric(5,1) check (sortie_longue > 0 and sortie_longue <= 300),
  sortie_longue_unite text check (sortie_longue_unite in ('km', 'h')),
  jours              smallint[] check (jours <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  jour_long          smallint check (jour_long between 1 and 7),
  semaine_max_h      numeric(4,1) check (semaine_max_h > 0 and semaine_max_h <= 60),
  vma                numeric(4,1) check (vma between 8 and 30),
  temps_10km_s       integer check (temps_10km_s between 1200 and 7200),
  temps_semi_s       integer check (temps_semi_s between 3000 and 14400),
  fc_max             smallint check (fc_max between 100 and 230),
  renfo              smallint check (renfo between 0 and 3),
  moyens             text[] check (moyens <@ array['tapis', 'velo', 'piscine']),
  fragiles           text check (char_length(fragiles) <= 300),
  blessure           text check (char_length(blessure) <= 300),   -- blessure en cours (Mon profil, Santé)
  blessure_debut     date,
  maj                timestamptz not null default now(),
  -- Évolution 026 : tranches et semaine type (les colonnes annees … moyens au-dessus ne sont plus employées par le site).
  anciennete     text check (anciennete in ('debut', '1-3', '3-6', '6-10', '10+')),
  volume_tranche text check (volume_tranche in ('inconnu', '0-20', '20-40', '40-60', '60-80', '80+')),
  sortie_tranche text check (sortie_tranche in ('-1h', '1h-1h30', '1h30-2h', '2-3h', '3h+')),
  semaine_type   text[] check (cardinality(semaine_type) = 7 and semaine_type <@ array['repos', 'course', 'longue', 'renfo']),
  allure_type    text check (allure_type in ('vma', '10km', 'semi', 'marathon', 'inconnu')),
  terrain        text check (terrain in ('plat', 'cotes', 'vallonne', 'montagne')),
  renfo_niveau   text check (renfo_niveau in ('debutant', 'intermediaire', 'confirme', 'expert')),
  -- Évolution 027 : jours possibles et nombre de séances (semaine_type n'est plus employée ; jour_long : la sortie longue, vide : peu importe).
  jours_course smallint[] check (jours_course <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  jours_renfo  smallint[] check (jours_renfo <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  nb_sorties   smallint check (nb_sorties between 0 and 7),
  nb_renfo     smallint check (nb_renfo between 0 and 7),
  -- Évolution 038 : niveau (remplace anciennete), repère sur marathon (les antécédents et la durée maximale d'une séance : supprimés, évolution 046).
  niveau           text check (niveau in ('debutant', 'intermediaire', 'confirme', 'expert')),
  temps_marathon_s integer check (temps_marathon_s between 6600 and 28800),
  -- Évolutions 065 et 072 : licence FFA ou PPS (type, numéro, dernier jour de validité recopié de la carte).
  licence_type   text check (licence_type in ('ffa', 'pps', 'aucun')),
  licence_numero text check (char_length(licence_numero) <= 30),
  licence_fin    date,
  licence_carte  text,
  -- Évolution 074 : dernier changement des jours possibles, du nombre de séances ou de la blessure (la semaine en cours est refaite aussi).
  maj_semaine    timestamptz
);

-- ----- Nutrition : aliments de l'utilisateur et lignes de repas
create table aliments (
  id            uuid primary key default gen_random_uuid(),
  utilisateur   uuid not null default auth.uid() references profils (id) on delete cascade,
  nom           text not null check (char_length(nom) between 1 and 100),
  portion       text not null check (char_length(portion) between 1 and 50),  -- « 1 pièce », « 100 g »
  kcal          numeric(6,1) not null check (kcal >= 0),                      -- pour une portion
  proteines     numeric(5,1) not null default 0 check (proteines >= 0),       -- g, pour une portion
  glucides      numeric(5,1) not null default 0 check (glucides >= 0),
  lipides       numeric(5,1) not null default 0 check (lipides >= 0),
  favori        boolean not null default false,
  dernier_usage timestamptz,
  unites        jsonb not null default '[]'::jsonb check (jsonb_typeof(unites) = 'array' and jsonb_array_length(unites) <= 6)  -- [{nom, g}], évolution 061
);
create index aliments_utilisateur on aliments (utilisateur);

create table repas_lignes (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  date        date not null,
  repas       repas not null,
  aliment     uuid references aliments (id) on delete set null,
  nom         text not null check (char_length(nom) between 1 and 100),       -- figé à la saisie
  quantite    numeric(6,2) not null check (quantite > 0),                     -- en portions
  kcal        numeric(7,1) not null check (kcal >= 0),                        -- totaux de la ligne, figés
  proteines   numeric(6,1) not null default 0 check (proteines >= 0),
  glucides    numeric(6,1) not null default 0 check (glucides >= 0),
  lipides     numeric(6,1) not null default 0 check (lipides >= 0),
  saisie_quantite numeric(6,2) check (saisie_quantite is null or saisie_quantite > 0),   -- ce qui a été saisi, évolution 061
  saisie_unite    text check (saisie_unite is null or char_length(saisie_unite) between 1 and 30)
);
create index repas_lignes_utilisateur_date on repas_lignes (utilisateur, date);

-- Sport du jour (évolution 022) : une ligne par sport et par jour
create table sport_jour (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  date        date not null,
  type        text not null check (char_length(type) between 1 and 20),
  heures      numeric(4,2) not null check (heures > 0 and heures <= 24)
);
create index sport_jour_utilisateur_date on sport_jour (utilisateur, date);

-- ----- Circuits : une course peut appartenir à plusieurs circuits
create table circuits (
  id      text primary key,
  libelle text not null unique,
  lien    text,
  note    text,
  ordre   int  not null
);

create table courses_circuits (
  utilisateur uuid not null default auth.uid(),
  course      uuid not null,
  circuit     text not null references circuits (id),
  categorie   text,                       -- UTMB : catégorie d'index (20K, 50K…)
  stones      int check (stones >= 0),    -- Running Stones rapportées
  primary key (course, circuit),
  foreign key (utilisateur, course) references courses (utilisateur, id) on delete cascade
);

-- Date de dernière modification tenue à jour par la base
create function marquer_modification() returns trigger language plpgsql set search_path = '' as $$
begin
  new.modifie_le := now();
  return new;
end $$;
create trigger courses_modifie_le before update on courses
  for each row execute function marquer_modification();

-- ----- Logistique : logements, trajets, catalogue du matos et matos d'une course (évolution 049)
create table logements (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  course      uuid not null,
  nom         text not null check (char_length(nom) <= 100),
  adresse     text check (char_length(adresse) <= 200),
  url         text check (char_length(url) <= 500),
  prix        numeric(8,2) check (prix >= 0),
  arrivee     timestamp,
  depart      timestamp,
  statut      text not null default 'confirme' check (statut in ('option', 'confirme', 'non_retenu')), -- évolution 054
  latitude    double precision check (latitude between -90 and 90),
  longitude   double precision check (longitude between -180 and 180),
  cree_le     timestamptz not null default now(),
  foreign key (utilisateur, course) references courses (utilisateur, id) on delete cascade
);
create index logements_course on logements (course);

create table trajets (
  id            uuid primary key default gen_random_uuid(),
  utilisateur   uuid not null default auth.uid() references profils (id) on delete cascade,
  course        uuid not null,
  sens          text not null default 'aller' check (sens in ('aller', 'retour', 'autre')),
  type          text not null default 'train' check (type in ('avion', 'train', 'voiture', 'bus', 'autre')),
  lieu_depart   text check (char_length(lieu_depart) <= 100),
  depart        timestamp,
  lieu_arrivee  text check (char_length(lieu_arrivee) <= 100),
  arrivee       timestamp,
  url           text check (char_length(url) <= 500),
  prix          numeric(8,2) check (prix >= 0),
  prix_aller_retour boolean not null default false, -- aller-retour : le prix le couvre, le retour est dans les colonnes retour_* (évolutions 051, 054)
  retour_lieu_depart  text check (char_length(retour_lieu_depart) <= 100),
  retour_depart       timestamp,
  retour_lieu_arrivee text check (char_length(retour_lieu_arrivee) <= 100),
  retour_arrivee      timestamp,
  statut        text not null default 'confirme' check (statut in ('option', 'confirme', 'non_retenu')),
  cree_le       timestamptz not null default now(),
  foreign key (utilisateur, course) references courses (utilisateur, id) on delete cascade
);
create index trajets_course on trajets (course);

create table materiel_catalogue (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  nom         text not null check (char_length(nom) <= 80),
  categorie   text not null default 'Autre'
              check (categorie in ('Papiers', 'Sécurité', 'Vêtements', 'Porté', 'Nutrition', 'Électronique', 'Après-course', 'Autre')),
  ordre       integer not null default 0,
  groupe      text not null default 'autres' check (groupe in ('en_course', 'avant_apres', 'autres')), -- évolution 054
  unique (utilisateur, id),
  unique (utilisateur, nom)
);

create table course_materiel (
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  course      uuid not null,
  article     uuid not null,
  impose      boolean not null default false,  -- exigé par le règlement
  pris        boolean not null default false,  -- case cochée
  equipement  uuid,                            -- l'équipement de Mon matériel choisi pour cette course (facultatif)
  primary key (course, article),
  foreign key (utilisateur, course)  references courses (utilisateur, id) on delete cascade,
  foreign key (utilisateur, article) references materiel_catalogue (utilisateur, id) on delete cascade,
  foreign key (utilisateur, equipement) references equipements (utilisateur, id) on delete set null (equipement)
);

-- Listes de matériel (évolution 079) : un nom et des articles du catalogue ; ajoutée à une course, une liste est copiée dans course_materiel
create table materiel_listes (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  nom         text not null check (char_length(nom) between 1 and 40),
  cree_le     timestamptz not null default now(),
  unique (utilisateur, id),
  unique (utilisateur, nom)
);

create table materiel_liste_articles (
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  liste       uuid not null,
  article     uuid not null,
  primary key (liste, article),
  foreign key (utilisateur, liste)   references materiel_listes (utilisateur, id) on delete cascade,
  foreign key (utilisateur, article) references materiel_catalogue (utilisateur, id) on delete cascade
);

-- ----- Préférences : une ligne par utilisateur
create table preferences (
  utilisateur       uuid primary key default auth.uid() references profils (id) on delete cascade,
  theme             theme,
  modules           text[],
  plan_maj          timestamptz, -- Mon plan : dernier changement de la saison (évolution 040)
  course_cap        uuid, -- vide : cap par défaut (la course la plus lointaine)
  palmares_colonnes text[],
  palmares_groupe   boolean not null default true,
  page_demarrage    text check (page_demarrage ~ '^[a-z-]+\.html$'), -- vide : l'Accueil (index.html)
  accueil_blocs     text[], -- blocs de l'Accueil, dans l'ordre ; vide : les blocs par défaut
  decouverte_vue    boolean not null default false, -- Premiers pas finis (évolution 037)
  ton_textes        text check (ton_textes in ('proche', 'neutre', 'exigeant')), -- ton des textes (évolution 055) ; vide : neutre
  foreign key (utilisateur, course_cap) references courses (utilisateur, id) on delete set null (course_cap)
);

-- Toute course à venir qui change pose preferences.plan_maj : Mon plan se refait à l'ouverture (évolution 075)
-- « security definer » (évolution 081) : supprimer un compte efface ses courses avec le rôle du service de comptes, qui n'a aucun droit ici.
create or replace function public.course_change_plan() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  avant boolean := tg_op <> 'INSERT' and old.statut = 'confirmee' and old.etat = 'a_venir' and old.date >= current_date;
  apres boolean := tg_op <> 'DELETE' and new.statut = 'confirmee' and new.etat = 'a_venir' and new.date >= current_date;
begin
  if tg_op = 'UPDATE' and old.etat = 'a_venir' and new.etat = 'courue' then return null; end if;
  if tg_op = 'UPDATE' and avant = apres and (not apres or (old.date, old.statut, old.role, old.format, old.distance, old.dplus, old.date_approx)
      is not distinct from (new.date, new.statut, new.role, new.format, new.distance, new.dplus, new.date_approx)) then
    return null;
  end if;
  if avant or apres then
    -- Le profil doit exister : la suppression d'un compte efface ses courses en cascade, sans rien recréer.
    insert into public.preferences (utilisateur, plan_maj)
      select p.id, now() from public.profils p where p.id = coalesce(new.utilisateur, old.utilisateur)
      on conflict (utilisateur) do update set plan_maj = excluded.plan_maj;
  end if;
  return null;
end $$;

revoke execute on function public.course_change_plan() from public, anon, authenticated;
create trigger courses_plan_maj after insert or update or delete on public.courses
  for each row execute function public.course_change_plan();


-- ============================================================================
-- Règles par ligne : chacun ne lit et n'écrit que ses propres données
-- ============================================================================
alter table profils          enable row level security;
alter table preferences      enable row level security;
alter table courses          enable row level security;
alter table equipements      enable row level security;
alter table logements          enable row level security;
alter table trajets            enable row level security;
alter table materiel_catalogue enable row level security;
alter table course_materiel    enable row level security;
alter table materiel_listes    enable row level security;
alter table materiel_liste_articles enable row level security;
alter table types_course     enable row level security;
alter table formats          enable row level security;
alter table types_equipement enable row level security;
alter table circuits         enable row level security;
alter table courses_circuits enable row level security;
alter table plan_semaines    enable row level security;
alter table seances          enable row level security;
alter table profil_entrainement enable row level security;
alter table propositions enable row level security;
alter table semaines_adaptees enable row level security;
alter table bilans_course    enable row level security;
alter table aliments         enable row level security;
alter table repas_lignes     enable row level security;
alter table sport_jour       enable row level security;
alter table activites        enable row level security;
alter table connexions_strava enable row level security;
alter table analyses_stats   enable row level security;
alter table usage_ia         enable row level security;

create policy "son profil" on profils for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "ses préférences" on preferences for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses courses" on courses for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses circuits" on courses_circuits for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "son plan" on plan_semaines for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses séances" on seances for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "son profil d'entraînement" on profil_entrainement for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses propositions" on propositions for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses semaines adaptées" on semaines_adaptees for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses bilans" on bilans_course for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses aliments" on aliments for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses repas" on repas_lignes for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses activités" on activites for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "sa connexion Strava lue" on connexions_strava for select to authenticated
  using (utilisateur = (select auth.uid()));
revoke all on connexions_strava from anon, authenticated;
grant select (utilisateur, athlete_id, permissions, etat, derniere_synchro, cree, rattrapage) on connexions_strava to authenticated;
grant update (rattrapage) on connexions_strava to authenticated;
create policy "son rattrapage Strava noté" on connexions_strava for update to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses analyses" on analyses_stats for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "son usage lu" on usage_ia for select to authenticated
  using (utilisateur = (select auth.uid()));
create policy "son usage ajouté" on usage_ia for insert to authenticated
  with check (utilisateur = (select auth.uid()));
create policy "son sport" on sport_jour for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "son équipement" on equipements for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses logements" on logements for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses trajets" on trajets for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "son catalogue" on materiel_catalogue for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "son matos" on course_materiel for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "ses listes de matériel" on materiel_listes for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
create policy "les articles de ses listes" on materiel_liste_articles for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));

-- Listes de référence : lecture pour tout utilisateur connecté, aucune écriture
-- (l'administrateur les modifie depuis le tableau de bord de Supabase)
create policy "lecture" on types_course     for select to authenticated using (true);
create policy "lecture" on formats          for select to authenticated using (true);
create policy "lecture" on types_equipement for select to authenticated using (true);
create policy "lecture" on circuits         for select to authenticated using (true);

-- ============================================================================
-- Listes de référence (spécification du Palmarès, § 3)
-- ============================================================================
insert into types_course (id, libelle, ordre) values
  ('route', 'Course sur route', 1),
  ('trail', 'Trail', 2),
  ('marche', 'Marche', 3),
  ('fast_hiking', 'Fast hiking', 4),
  ('triathlon', 'Triathlon', 5);

insert into formats (id, type, libelle, ordre, distance_fixe, prepa_semaines) values
  ('route_5km', 'route', '5 km', 1, true, 8),
  ('route_10km', 'route', '10 km', 2, true, 8),
  ('route_20km', 'route', '20 km', 3, true, 10),
  ('route_semi', 'route', 'Semi-marathon', 4, true, 10),
  ('route_marathon', 'route', 'Marathon', 5, true, 16),
  ('route_ultra', 'route', 'Ultra-marathon', 6, false, 16),
  ('route_100km', 'route', '100 km', 7, true, 16),
  ('route_heure', 'route', 'Course en heure', 8, false, null),
  ('trail_decouverte', 'trail', 'Trail découverte', 1, false, null),
  ('trail_court', 'trail', 'Trail court', 2, false, 12),
  ('trail_long', 'trail', 'Trail long', 3, false, 16),
  ('trail_ultra', 'trail', 'Ultra-trail', 4, false, 16),
  ('marche_decouverte', 'marche', 'Marche découverte', 1, false, null),
  ('marche_longue', 'marche', 'Marche longue', 2, false, null),
  ('marche_ultra', 'marche', 'Marche ultra', 3, false, null),
  ('fh_ultra_rando', 'fast_hiking', 'Ultra-randonnée', 1, false, null),
  ('fh_rando_rapide', 'fast_hiking', 'Randonnée rapide', 2, false, null),
  ('tri_xs', 'triathlon', 'Triathlon XS', 1, true, null),
  ('tri_s', 'triathlon', 'Triathlon S', 2, true, null),
  ('tri_m', 'triathlon', 'Triathlon M', 3, true, null),
  ('tri_l', 'triathlon', 'Triathlon L', 4, true, null),
  ('tri_703', 'triathlon', 'Ironman 70.3', 5, true, null),
  ('tri_xl', 'triathlon', 'Triathlon XL', 6, true, null),
  ('tri_ironman', 'triathlon', 'Ironman', 7, true, null);

insert into types_equipement (id, libelle, ordre) values
  ('chaussures', 'Chaussures', 1),
  ('montre', 'Montre', 2),
  ('batons', 'Bâtons', 3),
  ('sac', 'Sac', 4),
  ('frontale', 'Frontale', 5),
  ('vetement', 'Vêtement', 6),
  ('autre', 'Autre', 7);

insert into circuits (id, libelle, lien, note, ordre) values
  ('utmb', 'UTMB', 'https://utmb.world', 'Catégorie d''index (20K, 50K, 100K…) ; Running Stones sur les courses UTMB World Series', 1),
  ('levy', 'Challenge Levy', 'https://chrono-start.com/challenge-levy/', 'Autour de Toulouse, 12 à 15 courses par an ; classé à partir de 5 courses', 2);

-- ============================================================================
-- Partage en lecture seule (évolution 005)
-- ============================================================================
create table partages (
  proprietaire uuid not null default auth.uid() references profils (id) on delete cascade,
  invite       uuid not null references profils (id) on delete cascade,
  cree_le      timestamptz not null default now(),
  primary key (proprietaire, invite),
  check (proprietaire <> invite)
);
alter table partages enable row level security;
-- Le propriétaire crée et retire ; l'invité voit seulement qu'on partage avec lui.
create policy "mes partages" on partages for all to authenticated
  using (proprietaire = (select auth.uid())) with check (proprietaire = (select auth.uid()));
create policy "partagés avec moi" on partages for select to authenticated
  using (invite = (select auth.uid()));

-- Lecture seule des données partagées (aucune écriture : les règles d'écriture restent celles du propriétaire)
create policy "lecture partagée" on courses for select to authenticated
  using (exists (select 1 from partages p where p.proprietaire = courses.utilisateur and p.invite = (select auth.uid())));
create policy "lecture partagée" on courses_circuits for select to authenticated
  using (exists (select 1 from partages p where p.proprietaire = courses_circuits.utilisateur and p.invite = (select auth.uid())));
create policy "lecture partagée" on preferences for select to authenticated
  using (exists (select 1 from partages p where p.proprietaire = preferences.utilisateur and p.invite = (select auth.uid())));
create policy "lecture partagée" on plan_semaines for select to authenticated
  using (exists (select 1 from partages p where p.proprietaire = plan_semaines.utilisateur and p.invite = (select auth.uid())));
create policy "lecture partagée" on seances for select to authenticated
  using (exists (select 1 from partages p where p.proprietaire = seances.utilisateur and p.invite = (select auth.uid())));

-- Partager par l'e-mail d'un compte existant, sans dévoiler la liste des comptes
create function partager(adresse text) returns void
language plpgsql security definer set search_path = '' as $$
declare cible uuid;
begin
  if (select auth.uid()) is null then raise exception 'Connexion requise'; end if;
  select u.id into cible from auth.users u join public.profils p on p.id = u.id
    where lower(u.email) = lower(trim(adresse));
  if cible is null then raise exception 'Aucun compte avec cette adresse'; end if;
  if cible = (select auth.uid()) then raise exception 'C''est ton propre compte'; end if;
  insert into public.partages (proprietaire, invite) values ((select auth.uid()), cible)
    on conflict do nothing;
end $$;

-- Les personnes avec qui je partage, et celles qui partagent avec moi :
-- prénom, nom et sexe seulement
create function mes_partages() returns table (id uuid, prenom text, nom text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.prenom, p.nom from public.partages s join public.profils p on p.id = s.invite
  where s.proprietaire = (select auth.uid()) order by p.prenom
$$;
create function partages_avec_moi() returns table (id uuid, prenom text, nom text, sexe public.sexe)
language sql stable security definer set search_path = '' as $$
  select p.id, p.prenom, p.nom, p.sexe from public.partages s join public.profils p on p.id = s.proprietaire
  where s.invite = (select auth.uid()) order by p.prenom
$$;

-- ----- Utilisation de l'IA du mois civil (temps universel), par usage, pour le compte connecté (évolution 076) : la jauge.
create function public.utilisation_ia()
returns table (usage text, cout numeric, appels integer, reprises integer)
language sql stable set search_path = '' as $$
  select u.usage, coalesce(sum(u.cout) filter (where u.compte), 0), (count(*) filter (where u.compte))::integer, (count(*) filter (where not u.compte))::integer
  from public.usage_ia u
  where u.utilisateur = (select auth.uid()) and u.cree >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'
  group by u.usage
$$;
revoke execute on function public.utilisation_ia() from public, anon;
grant execute on function public.utilisation_ia() to authenticated;

revoke execute on function partager(text), mes_partages(), partages_avec_moi() from public, anon;
grant execute on function partager(text), mes_partages(), partages_avec_moi() to authenticated;

-- ===== Sondage « Un nouveau nom » (évolution 082) : anonyme, on dépose sans pouvoir lire ni compter =====
create table avis_noms (
  id uuid primary key default gen_random_uuid(),  -- au hasard : ne dit ni l'ordre ni le nombre
  nom text not null check (nom in ('RunningCockpit', 'RunnerCopilot', 'TempoCockpit', 'MyRunSuite', 'Mon Lièvre', 'Autre idée')),
  note smallint check (note between 1 and 5),
  coup_de_coeur boolean not null default false,
  commentaire text check (char_length(commentaire) between 1 and 500),
  check (note is not null or coup_de_coeur or commentaire is not null)
);
alter table avis_noms enable row level security;
revoke all on avis_noms from public, anon, authenticated;
grant insert (nom, note, coup_de_coeur, commentaire) on avis_noms to anon, authenticated;
create policy "avis déposé" on avis_noms for insert to anon, authenticated with check (true);

-- ===== Stockage : tracés GPX (évolution 016) =====
insert into storage.buckets (id, name, public, file_size_limit)
values ('traces', 'traces', false, 5242880)
on conflict (id) do nothing;
create policy "traces : les miennes" on storage.objects for all to authenticated
  using (bucket_id = 'traces' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'traces' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "traces : partagées avec moi" on storage.objects for select to authenticated
  using (bucket_id = 'traces' and exists (select 1 from public.partages p
    where p.proprietaire::text = (storage.foldername(name))[1] and p.invite = (select auth.uid())));

-- Carte de la licence ou du PPS en image : licences/<utilisateur>/<horodatage>.jpg, privée, jamais partagée.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('licences', 'licences', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;
create policy "licences : les miennes" on storage.objects for all to authenticated
  using (bucket_id = 'licences' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'licences' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ===== Nouveau compte : profil et préférences créés par la base (évolution 015) =====
create function public.creer_profil_nouveau_compte() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profils (id, prenom, nom)
  values (
    new.id,
    left(coalesce(trim(new.raw_user_meta_data ->> 'prenom'), ''), 60),
    left(coalesce(trim(new.raw_user_meta_data ->> 'nom'), ''), 60)
  )
  on conflict (id) do nothing;
  insert into public.preferences (utilisateur) values (new.id)
  on conflict (utilisateur) do nothing;
  return new;
end $$;
revoke execute on function public.creer_profil_nouveau_compte() from public, anon, authenticated;
create trigger nouveau_compte after insert on auth.users
  for each row execute function public.creer_profil_nouveau_compte();
