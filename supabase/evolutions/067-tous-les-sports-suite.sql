-- Évolution 067 · 20 décembre 2026 · Tous les sports de Strava : sport d'une activité, pratique « autre », rattrapage, marches converties
-- (docs/module-strava-specification.md, § 4 bis et § 6). À coller APRÈS la 066 (dans une requête séparée). Peut être recollée sans risque.

-- Sport d'une activité : le code Strava, tel quel (Ride, WeightTraining…) ; vide pour les activités importées avant.
alter table activites add column if not exists sport text check (char_length(sport) <= 40);
-- Pratique « autre » : tous les sports hors course, trail, tapis, marche et randonnée (hors des chiffres de Mes stats).
alter table activites drop constraint if exists activites_pratique_check;
alter table activites add constraint activites_pratique_check check (pratique in ('course', 'trail', 'tapis', 'marche', 'randonnee', 'autre'));

-- Rattrapage des autres sports (§ 4) : date, vide tant qu'il n'est pas fait. Le navigateur le lit et le note (cette colonne seule).
alter table connexions_strava add column if not exists rattrapage timestamptz;
grant select (rattrapage) on connexions_strava to authenticated;
grant update (rattrapage) on connexions_strava to authenticated;
drop policy if exists "son rattrapage Strava noté" on connexions_strava;
create policy "son rattrapage Strava noté" on connexions_strava for update to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));

-- Marches et randonnées déjà importées : leur séance hors plan, rangée en Course à pied, passe en Marche ou en Randonnée.
-- Une séance du plan déjà associée (origine autre que « import ») garde son type.
update seances s set type = (case a.pratique when 'marche' then 'marche' else 'randonnee' end)::seance_type
  from activites a
  where a.seance = s.id and s.origine = 'import' and s.type = 'run' and a.pratique in ('marche', 'randonnee');
