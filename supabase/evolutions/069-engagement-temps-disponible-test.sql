-- Évolution 069 · 21 décembre 2026 · Mon plan, n° 41 : engagement, plus gros volume sur 12 mois, temps disponible, test de 6 min
-- (docs/module-preparation-specification.md, § 4.3, § 4.4, § 5.0 bis). À coller APRÈS la 068. Peut être recollée sans risque.
-- Le but (Finir, Viser un temps) reste dans courses.temps_vise_s, désormais pour tous les formats.

-- Engagement : En douceur, Équilibré, Engagé ; vide : Équilibré.
alter table profil_entrainement add column if not exists engagement text check (engagement in ('douceur', 'equilibre', 'engage'));
-- Plus gros volume par semaine sur 12 mois : les tranches de volume_tranche, ou « Comme aujourd'hui » (idem).
alter table profil_entrainement add column if not exists volume_max_tranche text check (volume_max_tranche in ('idem', '0-20', '20-40', '40-60', '60-80', '80+'));
-- Temps disponible (minutes) : durée max d'une séance en semaine, de la sortie longue ; vide : « Selon le plan ».
alter table profil_entrainement add column if not exists duree_max_semaine_min smallint check (duree_max_semaine_min between 20 and 300);
alter table profil_entrainement add column if not exists duree_max_longue_min smallint check (duree_max_longue_min between 30 and 600);

-- Test de 6 min : la distance courue (m) ; la VMA (distance ÷ 100) va dans Mon profil.
alter table seances add column if not exists test_m smallint check (test_m between 600 and 3000);
