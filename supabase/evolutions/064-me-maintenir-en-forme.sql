-- Évolution 064 · 20 décembre 2026 · Me maintenir en forme, temps visé, repère sur 5 km (Préparation 3.41, § 2.1, § 5.0)
-- À coller dans l'éditeur SQL de Supabase.

-- Mode du plan : « course » (par défaut) ou « forme » (Me maintenir en forme) ; distance d'entretien ; premier lundi du maintien.
alter table profil_entrainement add column if not exists plan_mode text not null default 'course' check (plan_mode in ('course', 'forme'));
alter table profil_entrainement add column if not exists forme_distance text check (forme_distance in ('courte', 'moyenne', 'longue'));
alter table profil_entrainement add column if not exists forme_debut date;

-- Repère d'allure : un temps sur 5 km.
alter table profil_entrainement add column if not exists temps_5km_s integer check (temps_5km_s between 600 and 3600);
alter table profil_entrainement drop constraint if exists profil_entrainement_allure_type_check;
alter table profil_entrainement add constraint profil_entrainement_allure_type_check
  check (allure_type in ('vma', '5km', '10km', 'semi', 'marathon', 'inconnu'));

-- Temps visé d'un Objectif sur route (écran « Ton but ») ; vide pour « Finir ».
alter table courses add column if not exists temps_vise_s integer check (temps_vise_s between 600 and 86400);
