-- Évolution 077 · 24 décembre 2026 · Préparation 3.69 (questions sur l'analyse d'une séance, § 5.5, n° 63 à 69)
-- Sous l'analyse d'une séance faite, le coureur peut poser trois questions à l'IA :
--   questions_suggerees  trois questions proposées par l'IA avec son analyse (écrites par le site, remplacées à chaque nouvelle analyse) ;
--   questions_ia         les questions posées et leurs réponses, dans l'ordre : [{ question, reponse, le }], trois au plus, écrites par la
--                        fonction « proposer-seances » (mode « question »).
-- Dans la jauge de l'IA (évolution 076), une question compte avec les analyses de séance.
-- À coller une fois dans l'éditeur SQL de Supabase, après la 076 et avant de recoller la fonction « proposer-seances ».

alter table seances
  add column if not exists questions_suggerees text[] check (cardinality(questions_suggerees) <= 3),
  add column if not exists questions_ia jsonb check (questions_ia is null or case when jsonb_typeof(questions_ia) = 'array' then jsonb_array_length(questions_ia) <= 3 else false end);
