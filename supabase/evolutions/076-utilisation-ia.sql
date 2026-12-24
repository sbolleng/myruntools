-- Évolution 076 · 24 décembre 2026 · Utilisation de l'IA (jauge globale, Mon profil › Réglages et En un coup d'œil)
-- « usage_ia » devient le journal unique des quatre fonctions de l'IA : une ligne par réponse reçue, avec ses jetons et son coût.
-- La jauge est la somme des coûts du mois civil (temps universel) ; « compte » à faux : la reprise automatique d'une proposition
-- (essai 2), notée mais jamais comptée. Un coût ne peut être ni négatif ni « NaN » (sinon un compte se rendrait de l'IA).
-- À coller une fois dans l'éditeur SQL de Supabase, avant de coller les quatre fonctions.
alter table usage_ia
  add column if not exists modele        text check (char_length(modele) <= 60),
  add column if not exists jetons_entree integer not null default 0 check (jetons_entree >= 0),
  add column if not exists jetons_sortie integer not null default 0 check (jetons_sortie >= 0),
  add column if not exists cout          numeric(10, 6) not null default 0 check (cout >= 0 and cout < 1000),
  add column if not exists compte        boolean not null default true;
alter table usage_ia drop constraint if exists usage_ia_usage_check;
alter table usage_ia add constraint usage_ia_usage_check check (usage in ('plan', 'strategie', 'lecture', 'analyse', 'stats'));

-- Utilisation du mois du compte connecté, par usage : le coût compté, les réponses comptées et les reprises.
create or replace function public.utilisation_ia()
returns table (usage text, cout numeric, appels integer, reprises integer)
language sql stable set search_path = '' as $$
  select u.usage, coalesce(sum(u.cout) filter (where u.compte), 0), (count(*) filter (where u.compte))::integer, (count(*) filter (where not u.compte))::integer
  from public.usage_ia u
  where u.utilisateur = (select auth.uid()) and u.cree >= date_trunc('month', now() at time zone 'utc') at time zone 'utc'
  group by u.usage
$$;
revoke execute on function public.utilisation_ia() from public, anon;
grant execute on function public.utilisation_ia() to authenticated;
