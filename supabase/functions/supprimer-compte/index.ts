// ===== Supprimer mon compte (Supabase Edge Function « supprimer-compte ») =====
//
// docs/module-preferences-specification.md, § 6. Efface pour de bon le compte de l'appelant, et lui seul : l'identifiant vient de sa session,
// jamais du corps de l'appel. Le mot de passe est vérifié juste avant par Supabase (le site refait une connexion) ; cette fonction ne le reçoit
// pas : elle lit dans la session la date de la dernière saisie, et refuse au-delà de cinq minutes.
// Dans l'ordre : les fichiers (Supabase refuse de supprimer un compte qui en a encore), le compte (toutes ses lignes partent avec lui, en une
// fois), puis l'accès chez Strava. Un échec avant la fin laisse le compte et ses données en place : il suffit de recommencer.
//   POST {}  → 200 { etat: 'supprime' }
//   → 401 (pas connecté), 403 { code: 'mot_de_passe' } (à saisir de nouveau), 500 { code: 'fichiers' | 'compte' }
// Réglages (secrets des fonctions, dans le tableau de bord de Supabase ; jamais dans le dépôt) :
//   STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET   les mêmes que « strava-connexion »
//   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY   fournis par Supabase
// À coller après l'évolution 081. Écrit en JavaScript (valide en TypeScript).
import { createClient } from 'npm:@supabase/supabase-js@2';

const ENTETES = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};
// Nom de la fonction, joint à chaque réponse : le site signale une fonction collée sous le mauvais nom (session.js).
const NOM = 'supprimer-compte';
const repondre = (status, corps) => new Response(JSON.stringify(Object.assign({ fonction: NOM }, corps)), { status, headers: ENTETES });
// Espaces de stockage du site : chacun range ses fichiers dans un dossier au nom du compte. Un nouvel espace s'ajoute ici.
const ESPACES = ['traces', 'licences'];
const DELAI = 5 * 60; // secondes depuis la saisie du mot de passe

// Date (secondes) de la dernière saisie du mot de passe, écrite par Supabase dans la session ; elle ne bouge pas quand la session se renouvelle.
function saisieMotDePasse(jeton) {
  try {
    const b = jeton.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const amr = JSON.parse(atob(b + '='.repeat((4 - b.length % 4) % 4))).amr || [];
    return Math.max(0, ...amr.filter(a => a && a.method === 'password').map(a => Number(a.timestamp) || 0));
  } catch (e) { return 0; }
}

// Vide le dossier du compte dans un espace, par paquets de 100 ; lève une erreur si un fichier résiste.
async function vider(sb, espace, dossier) {
  for (let tour = 0; tour < 100; tour++) {
    const { data, error } = await sb.storage.from(espace).list(dossier, { limit: 100 });
    if (error) throw error;
    if (!data || !data.length) return;
    const r = await sb.storage.from(espace).remove(data.map(f => dossier + '/' + f.name));
    if (r.error) throw r.error;
  }
  throw new Error('fichiers toujours là : ' + espace);
}

// Accès retiré chez Strava, comme « Déconnecter » ; une panne ne compte pas : les jetons sont déjà effacés avec le compte.
async function retirerStrava(c) {
  try {
    let acces = c.access_token;
    if (!c.expire_le || new Date(c.expire_le).getTime() < Date.now() + 60000) {
      const r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: Deno.env.get('STRAVA_CLIENT_ID'), client_secret: Deno.env.get('STRAVA_CLIENT_SECRET'), refresh_token: c.refresh_token, grant_type: 'refresh_token' }) });
      acces = r.ok ? (await r.json()).access_token : null;
    }
    if (acces) await fetch('https://www.strava.com/oauth/deauthorize', { method: 'POST', headers: { Authorization: 'Bearer ' + acces } });
  } catch (e) { console.error('Strava injoignable, accès non retiré'); }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (req.method !== 'POST') return repondre(405, { message: 'POST seulement' });
  const jeton = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const anon = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: 'Bearer ' + jeton } } });
  const { data: { user } } = await anon.auth.getUser(jeton); // vérifie la session : ce qu'elle contient est sûr ensuite
  if (!user) return repondre(401, { message: 'connexion requise' });
  if (Date.now() / 1000 - saisieMotDePasse(jeton) > DELAI) {
    console.error('Mot de passe : saisie trop ancienne, ou absente de la session');
    return repondre(403, { code: 'mot_de_passe', message: 'mot de passe à saisir de nouveau' });
  }
  const sb = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));

  // Lue maintenant : la ligne part avec le compte.
  const { data: strava } = await sb.from('connexions_strava').select('access_token, refresh_token, expire_le').eq('utilisateur', user.id).maybeSingle();
  try { for (const espace of ESPACES) await vider(sb, espace, user.id); }
  catch (e) { console.error('Fichiers : ' + (e && e.message)); return repondre(500, { code: 'fichiers' }); }
  const { error } = await sb.auth.admin.deleteUser(user.id);
  if (error) { console.error('Compte : ' + error.message); return repondre(500, { code: 'compte' }); }
  if (strava && strava.refresh_token) await retirerStrava(strava);
  return repondre(200, { etat: 'supprime' });
});
