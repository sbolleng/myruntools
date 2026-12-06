-- Évolution 058 · 6 décembre 2026 · Catégories groupées d'une course courue
-- Ajoute les regroupements utilisés par certaines courses : S-M0, M1-M2, M3-M4, M5-M6, M7-M8, M9-M10.
alter table courses drop constraint if exists courses_categorie_check;
alter table courses add constraint courses_categorie_check
  check (categorie in ('CA', 'JU', 'ES', 'SE', 'M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'S-M0', 'M1-M2', 'M3-M4', 'M5-M6', 'M7-M8', 'M9-M10'));
