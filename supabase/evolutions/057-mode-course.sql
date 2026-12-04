-- Évolution 057 · 4 décembre 2026 · Mode course (Objectif, § 3.11)
-- Le résumé de la stratégie pour le mode course, fait une fois par l'IA d'après le texte de la stratégie, validé par « OK » :
-- { passages: [{ km, nom, temps }], eau_ml_h, glucides, consigne, source } ; « source » est une empreinte du texte résumé,
-- pour signaler un résumé à refaire après une nouvelle stratégie. Vide : pas de mode course.
alter table courses
  add column if not exists strategie_course jsonb;
