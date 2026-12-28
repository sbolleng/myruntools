-- Évolution 080 · 28 décembre 2026 · Préparation 3.77 (analyse d'une séance, § 5.5, n° 71) et Objectif 1.50 (bilan d'une course courue, § 3.8, C42)
-- « L'avis du coach » : deux ou trois phrases, le jugement de l'IA sur une séance ou une course, lues avant l'analyse ou le bilan. Écrites dans le
-- même appel, au ton choisi dans les Réglages ; remplacées quand l'analyse ou le bilan est refait. Les textes d'avant n'en ont pas.
-- À coller une fois dans l'éditeur SQL de Supabase, après la 079 et avant de recoller la fonction « proposer-seances ».

alter table seances       add column if not exists avis_ia text check (char_length(avis_ia) <= 500);
alter table bilans_course add column if not exists avis    text check (char_length(avis) <= 500);
