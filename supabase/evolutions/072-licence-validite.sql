-- Évolution 072 · 23 décembre 2026 · Date de validité de la licence ou du PPS (Mon profil 0.22, § 3, n° 18)
-- À coller dans l'éditeur SQL de Supabase, APRÈS la 065. Peut être recollée sans risque.

-- Dernier jour de validité, recopié de la carte par le coureur ; vide : pas d'alerte dans « À régler » (En un coup d'œil).
-- Comme le reste de la ligne : jamais lisible par le site partagé.
alter table profil_entrainement add column if not exists licence_fin date;
