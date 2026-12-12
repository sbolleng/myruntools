-- Évolution 063 · 12 décembre 2026 · « Non » à une association proposée (Mes stats, § 6.1)
-- Une séance hors plan importée que le coureur garde hors plan : la question d'association ne revient plus.
alter table seances add column if not exists hors_plan_garde boolean not null default false;
