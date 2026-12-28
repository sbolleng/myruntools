-- Évolution 079 · 28 décembre 2026 · Logistique 0.23, listes de matériel réutilisables (§ 3.5)
-- Deux tables, lues et écrites par leur propriétaire seulement (jamais sur un site partagé) :
--   materiel_listes          un nom (« Montagne »), unique par compte ;
--   materiel_liste_articles  les articles du catalogue de chaque liste ; ils suivent la suppression de la liste ou de l'article.
-- Une liste ajoutée à une course est une copie (table course_materiel) : aucun lien n'est gardé.
-- À coller une fois dans l'éditeur SQL de Supabase, après la 078.

create table if not exists materiel_listes (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  nom         text not null check (char_length(nom) between 1 and 40),
  cree_le     timestamptz not null default now(),
  unique (utilisateur, id),
  unique (utilisateur, nom)
);

create table if not exists materiel_liste_articles (
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  liste       uuid not null,
  article     uuid not null,
  primary key (liste, article),
  foreign key (utilisateur, liste)   references materiel_listes (utilisateur, id) on delete cascade,
  foreign key (utilisateur, article) references materiel_catalogue (utilisateur, id) on delete cascade
);

alter table materiel_listes         enable row level security;
alter table materiel_liste_articles enable row level security;
drop policy if exists "ses listes de matériel" on materiel_listes;
create policy "ses listes de matériel" on materiel_listes for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
drop policy if exists "les articles de ses listes" on materiel_liste_articles;
create policy "les articles de ses listes" on materiel_liste_articles for all to authenticated
  using (utilisateur = (select auth.uid())) with check (utilisateur = (select auth.uid()));
