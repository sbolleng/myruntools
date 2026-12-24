-- Bilan de santé du plan d'un compte (audit du plan, docs/audit/plan-preparation.md) : lecture seule, rien n'est modifié.
-- Remplacer ADRESSE par l'adresse du compte (jamais écrite dans le dépôt), coller dans l'éditeur SQL de Supabase,
-- lancer les trois requêtes l'une après l'autre (l'éditeur ne montre que le résultat de la dernière).

-- 1. Anomalies des séances : une ligne par anomalie (type, date, détail), dans l'ordre des dates.
with u as (select id from auth.users where email = 'ADRESSE'),
c as (select c.* from courses c join u on c.utilisateur = u.id where c.date is not null and c.etat = 'a_venir' and c.statut in ('confirmee', 'option')),
s as (select s.* from seances s join u on s.utilisateur = u.id),
dures as (select date, string_agg(libelle, ' + ') lib from s where type = 'run' and intensite in ('moderee', 'intense') group by date)
select * from (
  -- A. Séance de l'IA le jour d'une course de la saison.
  select 'A jour de course' anomalie, s.date, s.libelle || ' · ' || c.course || ' (' || c.statut || ')' detail
    from s join c on c.date = s.date where s.origine = 'ia'
  union all
  -- B. Lendemain d'une course confirmée : autre chose qu'un Décrassage.
  select 'B lendemain de course', s.date, s.libelle || ' · après ' || c.course
    from s join c on s.date = c.date + 1 where c.statut = 'confirmee' and s.origine = 'ia' and s.libelle not like 'Décrassage%'
  union all
  -- C. Deux séances de course à pied le même jour.
  select 'C deux séances le même jour', date, string_agg(libelle || ' (' || origine || ')', ' + ')
    from s where type = 'run' group by date having count(*) > 1 and count(*) filter (where origine <> 'import') > 0  -- deux activités Strava le même jour : rien à voir avec le plan
  union all
  -- D. Deux séances modérées ou intenses deux jours de suite.
  select 'D dures de suite', d2.date, d1.lib || ' puis ' || d2.lib from dures d1 join dures d2 on d2.date = d1.date + 1
  union all
  -- E. Séance de l'IA déplacée, pas encore faite : la prochaine mise à jour du plan la remplace.
  select 'E déplacée, sera remplacée', s.date, s.libelle || ' · prévue le ' || s.date_prevue
    from s where s.origine = 'ia' and not s.faite and s.date_prevue is not null and s.date >= current_date
  union all
  -- F. Séance de l'IA passée, pas faite (les 8 dernières semaines).
  select 'F passée, pas faite', s.date, s.libelle from s where s.origine = 'ia' and not s.faite and s.date < current_date and s.date >= current_date - 56
  union all
  -- G. Semaine à venir de la préparation sans séance de l'IA (jusqu'à la prochaine course confirmée de rôle Objectif).
  select 'G semaine sans séance', l::date, 'aucune séance de l''IA'
    from generate_series(date_trunc('week', current_date), (select max(date) from c where statut = 'confirmee' and role = 'objectif'), interval '7 days') l
    where not exists (select 1 from s where s.origine = 'ia' and s.date between l::date and l::date + 6)
) x order by date, anomalie;

-- 2. Les semaines à venir (volume prévu par l'IA, sortie longue, D+) et les propositions des 60 derniers jours.
with u as (select id from auth.users where email = 'ADRESSE')
select 'semaine' quoi, date_trunc('week', s.date)::date quand, count(*) filter (where s.type = 'run') || ' séances · ' ||
       round(sum(coalesce(s.distance_km, 0) + coalesce(s.denivele_m, 0) / 100.0) filter (where s.type = 'run')) || ' km-effort · ' ||
       coalesce(max(round(s.duree_s / 60.0)) filter (where s.libelle like 'Sortie longue%'), 0) || ' min de sortie longue · ' ||
       count(*) filter (where s.intensite in ('moderee', 'intense')) || ' dures' detail
  from seances s join u on s.utilisateur = u.id
  where s.date >= date_trunc('week', current_date) and s.date < current_date + 120
  group by 2
union all
select 'proposition', p.cree::date, p.motif || ' · bloc du ' || p.bloc || ' · essai ' || p.essai || ' · ' || p.statut ||
       coalesce(' · ' || array_to_string(p.corrections[1:4], ' | '), '')
  from propositions p join u on p.utilisateur = u.id
  where p.cree >= now() - interval '60 days'
order by 1 desc, 2;

-- 3. Les règles que l'IA casse le plus souvent (60 derniers jours : dates et nombres remplacés par N), puis les appels par jour.
with u as (select id from auth.users where email = 'ADRESSE')
select 'regle' quoi, count(*) n, regexp_replace(regexp_replace(c, '^.*?\d{4}( \(affûtage\))? : ', ''), '\d+([,.]\d+)?', 'N', 'g') detail
  from propositions p join u on p.utilisateur = u.id, unnest(p.corrections) c
  where p.cree >= now() - interval '60 days' group by 3
union all
select 'jour ' || p.cree::date, count(*), count(*) filter (where p.statut = 'echec') || ' échecs · ' || count(*) filter (where p.statut = 'brute') || ' en attente · ' ||
       count(*) filter (where p.statut = 'acceptee') || ' acceptées · ' || string_agg(distinct p.motif, ', ')
  from propositions p join u on p.utilisateur = u.id where p.cree >= now() - interval '60 days' group by p.cree::date
order by 1, 2 desc;
