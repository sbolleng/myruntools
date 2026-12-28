-- Évolution 078 · 28 décembre 2026 · Préparation 3.76 (« Adapter ma semaine », § 5.6) et Objectif 1.49 (bilan d'une course courue, § 3.8)
-- Deux tables, lues et écrites par leur propriétaire seulement (jamais sur un site partagé : contraintes personnelles, douleur, ressenti) :
--   semaines_adaptees  la demande du coureur pour une semaine (« Pas dispo jeudi ») et les jours ouverts pour elle : un plan refait plus tard
--                      en tient compte ;
--   bilans_course      après une course : le ressenti, les temps de passage touchés en mode course, le bilan écrit par l'IA et les questions
--                      posées dessus (écrites par la fonction « proposer-seances », mode « question »).
-- Dans la jauge de l'IA (évolution 076), une semaine adaptée compte avec le plan, un bilan avec les analyses.
-- À coller une fois dans l'éditeur SQL de Supabase, après la 077 et avant de recoller la fonction « proposer-seances ».

create table if not exists semaines_adaptees (
  utilisateur   uuid not null default auth.uid() references profils (id) on delete cascade,
  lundi         date not null check (extract(isodow from lundi) = 1),
  demande       text not null check (char_length(demande) between 1 and 200),
  jours_ouverts date[] not null default '{}' check (cardinality(jours_ouverts) <= 7),
  primary key (utilisateur, lundi)
);

create table if not exists bilans_course (
  course      uuid primary key,
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  ressenti    smallint check (ressenti between 1 and 10),
  sensations  smallint check (sensations between 1 and 5),
  douleur     text check (douleur in ('aucune', 'legere', 'forte')),
  douleur_ou  text check (char_length(douleur_ou) <= 100),
  commentaire text check (char_length(commentaire) <= 300),
  passages    jsonb check (passages is null or (jsonb_typeof(passages) = 'array' and octet_length(passages::text) <= 5000)),
  bilan       text check (char_length(bilan) <= 1500),
  questions_suggerees text[] check (cardinality(questions_suggerees) <= 3),
  questions_ia jsonb check (questions_ia is null or case when jsonb_typeof(questions_ia) = 'array' then jsonb_array_length(questions_ia) <= 3 else false end),
  foreign key (utilisateur, course) references courses (utilisateur, id) on delete cascade
);

alter table semaines_adaptees enable row level security;
alter table bilans_course     enable row level security;
drop policy if exists "ses semaines adaptées" on semaines_adaptees;
create policy "ses semaines adaptées" on semaines_adaptees for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
drop policy if exists "ses bilans" on bilans_course;
create policy "ses bilans" on bilans_course for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
