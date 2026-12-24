-- Évolution 076 · 24 décembre 2026 · Préparation 3.67 (questions sur l'analyse d'une séance, § 5.5, n° 63 à 69)
-- Sous l'analyse d'une séance faite, le coureur peut poser trois questions à l'IA :
--   questions_suggerees  trois questions proposées par l'IA avec son analyse (écrites par le site, remplacées à chaque nouvelle analyse) ;
--   questions_ia         les questions posées et leurs réponses, dans l'ordre : [{ question, reponse, le }], trois au plus, écrites par la
--                        fonction « proposer-seances » (mode « question »).
-- L'usage « question » se compte à part des analyses (usage_ia).
-- À coller une fois dans l'éditeur SQL de Supabase, avant de recoller la fonction « proposer-seances ».

alter table seances
  add column if not exists questions_suggerees text[] check (cardinality(questions_suggerees) <= 3),
  add column if not exists questions_ia jsonb check (case when jsonb_typeof(questions_ia) = 'array' then jsonb_array_length(questions_ia) <= 3 else false end);

alter table usage_ia drop constraint if exists usage_ia_usage_check;
alter table usage_ia add constraint usage_ia_usage_check check (usage in ('strategie', 'lecture', 'analyse', 'question'));
