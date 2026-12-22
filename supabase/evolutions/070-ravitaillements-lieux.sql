-- Évolution 070 · 22 décembre 2026 · Lieu et services des ravitaillements d'une course
-- (docs/module-objectif-specification.md, § 3.4, n° 85, F58). À coller APRÈS la 069. Peut être recollée sans risque.
-- Une liste [{ km, nom, eau, solide }], une ligne par ravitaillement renseigné ; les km eux-mêmes restent dans ravitaillements_km.
-- Vide : ni lieu ni service saisi.
alter table courses
  add column if not exists ravitaillements_details jsonb
    check (ravitaillements_details is null or (jsonb_typeof(ravitaillements_details) = 'array' and octet_length(ravitaillements_details::text) <= 10000));
