-- Évolution 060 · 12 décembre 2026 · Association d'une séance hors plan importée (Mes stats, § 6.1)
-- Une activité importée devient une séance hors plan ; le coureur l'associe à la séance du plan (la séance hors plan est
-- alors supprimée). Le nom de l'activité est gardé pour recréer la séance hors plan si on la dissocie.
alter table activites add column if not exists nom text check (char_length(nom) <= 100);
-- Les activités déjà importées reprennent le libellé de leur séance hors plan.
update activites a set nom = left(s.libelle, 100) from seances s where a.seance = s.id and s.origine = 'import' and a.nom is null;
