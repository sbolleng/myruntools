-- Évolution 068 · la kinésithérapie rangée en Renforcement (Connexion Strava, § 4 bis ; 21 déc. 2026)
-- Une activité Strava « Séance de kinésithérapie » (PhysicalTherapy) devient une séance de type Renforcement : les séances
-- déjà reçues sous le type 'kine' y passent. La valeur 'kine' reste dans seance_type (Postgres ne retire pas une valeur), inutilisée.
-- À coller dans l'éditeur SQL de Supabase, après la 067.

update seances set type = 'renfo' where type = 'kine';
