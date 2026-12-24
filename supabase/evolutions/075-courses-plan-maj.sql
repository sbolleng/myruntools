-- Évolution 075 · 24 décembre 2026 · Préparation 3.66 (audit du plan, lot 3)
-- Toute course à venir qui change refait le plan : un déclencheur pose preferences.plan_maj (dernier changement de la saison)
-- quand une course confirmée, à venir et datée d'aujourd'hui ou plus tard, est ajoutée, retirée, ou change de date,
-- de statut (une option confirmée), de rôle, de format, de distance ou de D+ ; quelle que soit la page (Ma saison, page d'une course, calendrier, import).
-- Mon plan voit la date à l'ouverture et refait le plan (mise à jour, § 6). Une course qui passe « courue » ne compte pas (elle est
-- déjà dans le plan) ; une course abandonnée avant sa date compte comme retirée.
-- À coller une fois dans l'éditeur SQL de Supabase.

create or replace function public.course_change_plan() returns trigger language plpgsql set search_path = '' as $$
declare
  avant boolean := tg_op <> 'INSERT' and old.statut = 'confirmee' and old.etat = 'a_venir' and old.date >= current_date;
  apres boolean := tg_op <> 'DELETE' and new.statut = 'confirmee' and new.etat = 'a_venir' and new.date >= current_date;
begin
  if tg_op = 'UPDATE' and old.etat = 'a_venir' and new.etat = 'courue' then return null; end if;
  if tg_op = 'UPDATE' and avant = apres and (not apres or (old.date, old.statut, old.role, old.format, old.distance, old.dplus, old.date_approx)
      is not distinct from (new.date, new.statut, new.role, new.format, new.distance, new.dplus, new.date_approx)) then
    return null;
  end if;
  if avant or apres then
    -- Le profil doit exister : la suppression d'un compte efface ses courses en cascade, sans rien recréer.
    insert into public.preferences (utilisateur, plan_maj)
      select p.id, now() from public.profils p where p.id = coalesce(new.utilisateur, old.utilisateur)
      on conflict (utilisateur) do update set plan_maj = excluded.plan_maj;
  end if;
  return null;
end $$;

drop trigger if exists courses_plan_maj on public.courses;
create trigger courses_plan_maj after insert or update or delete on public.courses
  for each row execute function public.course_change_plan();
