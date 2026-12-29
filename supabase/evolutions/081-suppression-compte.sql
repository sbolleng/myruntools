-- Évolution 081 · 29 décembre 2026 · Préférences 1.32 (« Supprimer mon compte », § 6)
-- Un compte qui a une course confirmée à venir ne pouvait pas être supprimé, ni par une fonction, ni depuis le tableau de bord : ses courses
-- partent en cascade, le déclencheur de l'évolution 075 s'exécutait alors avec le rôle du service de comptes de Supabase, qui n'a aucun droit
-- sur nos tables, et tout était annulé. Il s'exécute maintenant avec les droits de son propriétaire, comme celui qui crée le profil (015).
-- Rien ne change pour un coureur qui modifie ses courses : le déclencheur n'écrit que dans les préférences de la course touchée.
-- À coller une fois dans l'éditeur SQL de Supabase, avant de créer la fonction « supprimer-compte ».

alter function public.course_change_plan() security definer;
revoke execute on function public.course_change_plan() from public, anon, authenticated;
