-- Évolution 056 · 29 novembre 2026 · Raisons d'un refus des garde-fous (Mon plan, § 6)
-- Quand une proposition de l'IA ne passe pas les garde-fous, le site range la liste des règles non respectées sur la
-- proposition (statut invalide ou echec), pour la relire sans console. 30 lignes au plus, 300 caractères chacune.
alter table propositions
  add column if not exists corrections text[] check (corrections is null or cardinality(corrections) <= 30);
