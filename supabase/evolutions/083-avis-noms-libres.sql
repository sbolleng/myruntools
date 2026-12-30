-- Évolution 083 · 30 décembre 2026 · Spécification générale 0.94 (« Sondage : un nouveau nom », § 11 quinquies)
-- La table n'acceptait que les cinq premiers noms. Elle accepte maintenant tout nom de 1 à 40 caractères : la liste se change dans la page
-- seulement, sans nouvelle évolution. Rien d'autre ne bouge : on dépose, personne ne lit ; les réponses déjà reçues restent.
-- À coller une fois dans l'éditeur SQL de Supabase, après l'évolution 082.

alter table avis_noms drop constraint avis_noms_nom_check;
alter table avis_noms add constraint avis_noms_nom_check check (char_length(nom) between 1 and 40);
