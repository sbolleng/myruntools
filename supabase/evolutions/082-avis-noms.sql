-- Évolution 082 · 30 décembre 2026 · Spécification générale 0.93 (« Sondage : un nouveau nom », § 11 quinquies)
-- Les réponses anonymes de la page sondage-nom.html. Une ligne par nom noté, sans compte, sans date et sans rien qui relie les lignes entre elles.
-- Depuis le site, on peut seulement ajouter : personne, connecté ou non, ne peut lire, compter, changer ni supprimer une ligne.
-- Les résultats se lisent avec supabase/resultats-sondage-nom.sql. À coller une fois dans l'éditeur SQL de Supabase.

create table avis_noms (
  id uuid primary key default gen_random_uuid(),  -- au hasard : ne dit ni l'ordre ni le nombre
  nom text not null check (nom in ('RunningCockpit', 'RunnerCopilot', 'TempoCockpit', 'MyRunSuite', 'Mon Lièvre', 'Autre idée')),
  note smallint check (note between 1 and 5),
  coup_de_coeur boolean not null default false,
  commentaire text check (char_length(commentaire) between 1 and 500),
  check (note is not null or coup_de_coeur or commentaire is not null)
);
alter table avis_noms enable row level security;
revoke all on avis_noms from public, anon, authenticated;
grant insert (nom, note, coup_de_coeur, commentaire) on avis_noms to anon, authenticated;
create policy "avis déposé" on avis_noms for insert to anon, authenticated with check (true);
