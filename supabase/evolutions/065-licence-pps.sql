-- Évolution 065 · 20 décembre 2026 · Licence ou passe PPS (Mon profil 0.18, § 3 ; Objectif 1.9, n° 76)
-- À coller dans l'éditeur SQL de Supabase.

-- Licence ou PPS : licencié FFA, passe PPS ou aucun, et le numéro (sans date ni validité : le site ne vérifie rien).
-- Données de la ligne du coureur, comme le reste de Santé : jamais lisibles par le site partagé.
alter table profil_entrainement add column if not exists licence_type text check (licence_type in ('ffa', 'pps', 'aucun'));
alter table profil_entrainement add column if not exists licence_numero text check (char_length(licence_numero) <= 30);
