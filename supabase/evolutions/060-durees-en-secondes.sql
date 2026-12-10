-- Évolution 060 · 10 décembre 2026 · Durées des séances en secondes (saisie unique en hh:mm:ss)
-- À coller dans l'éditeur SQL AVANT la mise en ligne du code correspondant (bascule sèche).
-- Les durées prévue et réalisée d'une séance passent de minutes (duree_min, duree_reelle_min) à secondes (duree_s, duree_reelle_s) ;
-- les valeurs existantes sont multipliées par 60. Les objectifs « Sub 3h », « Sub 1h30 », « Sub 45 min » sont rangés « Sub 03:00:00 »…
begin;

alter table seances drop constraint if exists seances_duree_min_check;
alter table seances drop constraint if exists seances_duree_reelle_min_check;
alter table seances rename column duree_min to duree_s;
alter table seances rename column duree_reelle_min to duree_reelle_s;
update seances set duree_s = duree_s * 60, duree_reelle_s = duree_reelle_s * 60 where duree_s is not null or duree_reelle_s is not null;
alter table seances add constraint seances_duree_s_check check (duree_s between 1 and 86400);
alter table seances add constraint seances_duree_reelle_s_check check (duree_reelle_s between 1 and 86400);

-- Objectifs « Sub » : heures et minutes (« 3h », « 1h30 ») ou minutes (« 45 min ») → hh:mm:ss.
update courses set objectif = 'Sub ' || to_char((((regexp_match(objectif, '^Sub\s+(\d+)\s*h', 'i'))[1])::int * 60
    + coalesce(nullif((regexp_match(objectif, 'h\s*(\d{1,2})\s*$', 'i'))[1], '')::int, 0) || ' minutes')::interval, 'HH24:MI:SS')
  where objectif ~* '^Sub\s+\d+\s*h\s*\d{0,2}\s*$';
update courses set objectif = 'Sub ' || to_char((((regexp_match(objectif, '^Sub\s+(\d+)', 'i'))[1])::int || ' minutes')::interval, 'HH24:MI:SS')
  where objectif ~* '^Sub\s+\d+\s*(min|mn|'')?\s*$';

commit;
