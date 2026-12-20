-- Évolution 065 · 20 décembre 2026 · Tous les sports de Strava : les nouveaux types de séance (docs/module-strava-specification.md, § 4 bis)
-- À coller dans l'éditeur SQL de Supabase, SEULE (les nouvelles valeurs ne servent qu'une fois cette requête terminée), puis coller la 066.
-- Peut être recollée sans risque. Les noms affichés et les groupes sont dans composants/sports.js.

alter type seance_type add value if not exists 'randonnee';  -- Randonnée
alter type seance_type add value if not exists 'fauteuil';  -- Course en fauteuil
alter type seance_type add value if not exists 'vtt';  -- Sortie VTT
alter type seance_type add value if not exists 'gravel';  -- Sortie gravel
alter type seance_type add value if not exists 'velo_electrique';  -- Vélo électrique
alter type seance_type add value if not exists 'vtt_electrique';  -- Sortie en VTT électrique
alter type seance_type add value if not exists 'handbike';  -- Handbike
alter type seance_type add value if not exists 'velomobile';  -- Vélomobile
alter type seance_type add value if not exists 'entrainement';  -- Entraînement
alter type seance_type add value if not exists 'hybrid_racing';  -- Hybrid Racing
alter type seance_type add value if not exists 'hiit';  -- HIIT
alter type seance_type add value if not exists 'kine';  -- Séance de kinésithérapie
alter type seance_type add value if not exists 'tennis';  -- Tennis
alter type seance_type add value if not exists 'padel';  -- Padel
alter type seance_type add value if not exists 'pickleball';  -- Pickleball
alter type seance_type add value if not exists 'racquetball';  -- Racquetball
alter type seance_type add value if not exists 'squash';  -- Squash
alter type seance_type add value if not exists 'badminton';  -- Badminton
alter type seance_type add value if not exists 'tennis_de_table';  -- Tennis de table
alter type seance_type add value if not exists 'surf';  -- Surf
alter type seance_type add value if not exists 'paddle';  -- Stand up paddle
alter type seance_type add value if not exists 'windsurf';  -- Windsurf
alter type seance_type add value if not exists 'kitesurf';  -- Kitesurf
alter type seance_type add value if not exists 'kayak';  -- Kayak
alter type seance_type add value if not exists 'aviron';  -- Aviron
alter type seance_type add value if not exists 'canoe';  -- Canoë
alter type seance_type add value if not exists 'voile';  -- Voile
alter type seance_type add value if not exists 'patin';  -- Patin à glace
alter type seance_type add value if not exists 'ski_alpin';  -- Ski alpin
alter type seance_type add value if not exists 'ski_nordique';  -- Ski nordique
alter type seance_type add value if not exists 'ski_nordique_libre';  -- Ski nordique libre
alter type seance_type add value if not exists 'ski_nordique_classique';  -- Ski nordique classique
alter type seance_type add value if not exists 'ski_randonnee';  -- Ski de randonnée
alter type seance_type add value if not exists 'snowboard';  -- Snowboard
alter type seance_type add value if not exists 'raquettes';  -- Raquettes
alter type seance_type add value if not exists 'football';  -- Football
alter type seance_type add value if not exists 'basket';  -- Basket-ball
alter type seance_type add value if not exists 'volley';  -- Volley-ball
alter type seance_type add value if not exists 'cricket';  -- Cricket
alter type seance_type add value if not exists 'roller';  -- Roller
alter type seance_type add value if not exists 'ski_roulettes';  -- Ski à roulettes
alter type seance_type add value if not exists 'escalade';  -- Escalade
alter type seance_type add value if not exists 'elliptique';  -- Vélo elliptique
alter type seance_type add value if not exists 'escalier';  -- Simulateur d'escalier
alter type seance_type add value if not exists 'yoga';  -- Yoga
alter type seance_type add value if not exists 'skateboard';  -- Skateboard
alter type seance_type add value if not exists 'golf';  -- Golf
