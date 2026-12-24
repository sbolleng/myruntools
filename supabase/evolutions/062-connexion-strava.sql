-- Évolution 062 · 12 décembre 2026 · Connexion Strava (docs/module-strava-specification.md, § 6)
-- Une ligne par coureur relié à Strava ; les jetons ne sont lisibles que par les fonctions Supabase (clé de service),
-- jamais depuis le navigateur (droits par colonne). Tout ce qui arrive par la connexion est marqué, pour pouvoir l'effacer (§ 5 bis).

create table if not exists connexions_strava (
  utilisateur      uuid primary key default auth.uid() references profils (id) on delete cascade,
  athlete_id       bigint not null,
  access_token     text,
  refresh_token    text,
  expire_le        timestamptz,
  permissions      text check (char_length(permissions) <= 200),
  etat             text not null default 'connecte' check (etat in ('connecte', 'expire')),
  derniere_synchro timestamptz,
  cree             timestamptz not null default now()
);
alter table connexions_strava enable row level security;
-- Le navigateur lit son état (jamais les jetons) et n'écrit rien : seules les fonctions écrivent (la clé de service passe outre ces règles).
create policy "sa connexion Strava lue" on connexions_strava for select to authenticated
  using (utilisateur = (select auth.uid()));
revoke all on connexions_strava from anon, authenticated;
grant select (utilisateur, athlete_id, permissions, etat, derniere_synchro, cree) on connexions_strava to authenticated;

-- Provenance d'une activité (export ou connexion) et du réalisé d'une séance (saisi, export ou connexion).
alter table activites add column if not exists provenance text not null default 'export' check (provenance in ('export', 'connexion'));
alter table seances add column if not exists realise_provenance text not null default 'saisie' check (realise_provenance in ('saisie', 'export', 'connexion'));
-- Séances hors plan déjà importées et séances du plan déjà associées : leur réalisé vient de l'export.
update seances s set realise_provenance = 'export' from activites a where a.seance = s.id and s.realise_provenance = 'saisie';

-- Effacement de ce qui vient de Strava (§ 5 bis), pour un coureur ; ids : seulement ces activités (null : toutes).
-- Le site fait le même effacement depuis le navigateur ; cette fonction sert à l'administrateur (Strava coupe l'accès : 30 jours).
create or replace function effacer_donnees_strava(u uuid, ids text[] default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  vide_retour boolean;
  r record;
begin
  for r in select a.id, a.seance from activites a where a.utilisateur = u and a.provenance = 'connexion' and (ids is null or a.strava_id = any (ids)) loop
    if r.seance is not null then
      -- Séance hors plan créée par la connexion : supprimée, sauf si le coureur y a saisi un retour (elle reste, faite, sans réalisé).
      select (ressenti is null and sensations is null and douleur is null and commentaire is null) into vide_retour
        from seances where id = r.seance and origine = 'import';
      if vide_retour then
        delete from activites where id = r.id;
        delete from seances where id = r.seance;
        continue;
      end if;
      -- Séance du plan (ou hors plan avec un retour) : réalisé vidé s'il vient de la connexion ; un réalisé saisi n'est jamais touché.
      update seances set duree_reelle_s = null, distance_reelle_km = null, denivele_reel_m = null, fc_moyenne = null, fc_max = null,
          realise_provenance = 'saisie',
          duree_s = case when origine = 'import' then null else duree_s end,
          distance_km = case when origine = 'import' then null else distance_km end,
          denivele_m = case when origine = 'import' then null else denivele_m end
        where id = r.seance and realise_provenance = 'connexion';
    end if;
    delete from activites where id = r.id;
  end loop;
end $$;
revoke all on function effacer_donnees_strava(uuid, text[]) from public, anon, authenticated;
grant execute on function effacer_donnees_strava(uuid, text[]) to service_role;

-- Si Strava coupe l'accès de l'application, pour tous les coureurs (dans les 30 jours) :
--   select effacer_donnees_strava(utilisateur) from (select distinct utilisateur from activites where provenance = 'connexion') x;
--   update activites set meilleurs = null where provenance = 'export' and meilleurs ? 'strava';   -- meilleurs temps complétés par la connexion (§ 4)
--   delete from connexions_strava;
