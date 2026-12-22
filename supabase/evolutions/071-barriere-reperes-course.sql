-- Évolution 071 · 22 décembre 2026 · Barrière horaire de l'arrivée, glucides et eau par heure d'une course
-- (docs/module-objectif-specification.md, § 3.4, n° 100 et 101 ; F59, F60). À coller APRÈS la 070. Peut être recollée sans risque.
-- L'arrêt (arret_min) et la barrière (barriere) d'un ravitaillement vont dans ravitaillements_details, sans changement de la base.

-- Heure limite à l'arrivée : « 16:30 », ou « dim 16:30 » le lendemain ou après ; vide : pas de barrière connue.
alter table courses add column if not exists barriere_arrivee text
  check (barriere_arrivee ~ '^((lun|mar|mer|jeu|ven|sam|dim) )?([01][0-9]|2[0-3]):[0-5][0-9]$');
-- Repères par heure de course, choisis par le coureur : glucides (g) et eau (ml) ; vide : rien n'est calculé.
alter table courses add column if not exists glucides_h smallint check (glucides_h between 1 and 200);
alter table courses add column if not exists eau_h smallint check (eau_h between 1 and 3000);
