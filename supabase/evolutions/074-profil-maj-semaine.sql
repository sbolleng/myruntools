-- Évolution 074 · 24 décembre 2026 · mise à jour du plan : la semaine en cours gardée, sauf jours ou blessure (Préparation, § 6 ; audit du plan, lot 1)
-- À coller une fois dans l'éditeur SQL, APRÈS la 073. Peut être recollée sans risque.
-- maj : dernier changement de Mon profil qui touche les séances (plus un changement de licence, ni une réponse inchangée).
-- maj_semaine : dernier changement des jours possibles, du nombre de séances ou de la blessure : la semaine en cours est refaite aussi.

alter table profil_entrainement add column if not exists maj_semaine timestamptz;
