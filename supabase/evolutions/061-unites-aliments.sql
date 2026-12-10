-- Évolution 061 · 10 décembre 2026 · Unités d'un aliment (Nutrition, § 4.8)
-- Un aliment donné pour 100 g peut avoir des unités (nom + poids en grammes : « pièce · 75 g », « c. à café · 5 g »).
-- Une ligne de repas garde ce que l'utilisateur a saisi (nombre et unité) ; les calculs restent en portions (1 portion = 100 g).
alter table aliments
  add column if not exists unites jsonb not null default '[]'::jsonb
  check (jsonb_typeof(unites) = 'array' and jsonb_array_length(unites) <= 6);
alter table repas_lignes
  add column if not exists saisie_quantite numeric(6,2) check (saisie_quantite is null or saisie_quantite > 0),
  add column if not exists saisie_unite    text         check (saisie_unite is null or char_length(saisie_unite) between 1 and 30);
