-- Résultats du sondage « Un nouveau nom » (page sondage-nom.html) : lecture seule, rien n'est modifié.
-- À coller dans l'éditeur SQL de Supabase. Une ligne par nom, le mieux noté en haut ; les commentaires sont mélangés.
-- Le nombre de réponses n'est volontairement pas affiché : le sondage est anonyme.
select nom,
  round(avg(note), 1) as note_sur_5,
  coalesce(round(100.0 * count(*) filter (where coup_de_coeur) / nullif(sum(count(*) filter (where coup_de_coeur)) over (), 0)), 0) || ' %' as coups_de_coeur,
  string_agg('« ' || commentaire || ' »', E'\n' order by random()) as commentaires
from avis_noms
group by nom
order by note_sur_5 desc nulls last, nom;
