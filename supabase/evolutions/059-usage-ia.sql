-- Évolution 059 · 7 décembre 2026 · Usage de l'IA (ouverture à tous les comptes, avec plafonds)
-- Une ligne par appel à l'IA des fonctions qui n'avaient pas de compteur : « strategie » (stratégie de course),
-- « lecture » (lecture d'une page de course), « analyse » (analyse d'une séance et résumé du mode course).
-- Les séances proposées se comptent dans « propositions », l'analyse de Mes stats dans « analyses_stats ».
-- Le compte lit et ajoute ses lignes, jamais ne les modifie ni ne les supprime (sinon le plafond se contournerait).
create table if not exists usage_ia (
  id          uuid primary key default gen_random_uuid(),
  utilisateur uuid not null default auth.uid() references profils (id) on delete cascade,
  cree        timestamptz not null default now(),
  usage       text not null check (usage in ('strategie', 'lecture', 'analyse'))
);
create index if not exists usage_ia_utilisateur_cree on usage_ia (utilisateur, usage, cree);

alter table usage_ia enable row level security;
drop policy if exists "son usage lu" on usage_ia;
drop policy if exists "son usage ajouté" on usage_ia;
create policy "son usage lu" on usage_ia for select to authenticated
  using (utilisateur = (select auth.uid()));
create policy "son usage ajouté" on usage_ia for insert to authenticated
  with check (utilisateur = (select auth.uid()));
