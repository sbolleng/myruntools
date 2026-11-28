-- Évolution 047 · 28 novembre 2026 · Ton des textes
-- Réglage « Ton des textes » (Préférences) : coach proche, neutre ou exigeant ; vide : neutre.
-- Lu par les fonctions IA et par les textes de l'application. À coller dans l'éditeur SQL de Supabase.
alter table preferences
  add column if not exists ton_textes text check (ton_textes in ('proche', 'neutre', 'exigeant'));
