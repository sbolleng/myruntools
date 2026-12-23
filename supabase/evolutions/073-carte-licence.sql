-- Évolution 073 · 23 décembre 2026 · carte de la licence ou du PPS, en image (Mon profil, § 1 et 3, n° 25 à 29)
-- À coller une fois dans l'éditeur SQL, APRÈS la 072. Peut être recollée sans risque.
-- L'image est rangée dans le stockage Supabase, espace privé « licences », dossier de son propriétaire :
-- licences/<utilisateur>/<horodatage>.jpg ; le profil d'entraînement garde le chemin (licence_carte).

alter table profil_entrainement add column if not exists licence_carte text;

-- Espace de stockage privé : des images JPEG (réduites par le navigateur), 2 Mo par fichier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('licences', 'licences', false, 2097152, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Chacun lit, écrit et efface les fichiers de son dossier. Aucune règle de partage : personne d'autre ne voit la carte.
drop policy if exists "licences : les miennes" on storage.objects;
create policy "licences : les miennes" on storage.objects for all to authenticated
  using (bucket_id = 'licences' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'licences' and (storage.foldername(name))[1] = (select auth.uid())::text);
