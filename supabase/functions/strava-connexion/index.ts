// ===== Connexion Strava (Supabase Edge Function « strava-connexion ») =====
//
// docs/module-strava-specification.md, § 3 et 5. Échange le code rendu par Strava contre les jetons et les range dans
// « connexions_strava » (jamais lisibles depuis le navigateur) ; déconnecte (accès retiré chez Strava, ligne effacée).
// L'effacement des séances et activités reçues est fait ensuite par le site (composants/strava.js, § 5 bis).
//   POST { action: 'echanger', code, permissions }  → 200 { etat: 'connecte' } ; 400 { code: 'permission' } (lecture des activités refusée)
//   POST { action: 'deconnecter' }                  → 200 { etat: 'non_connecte' }
//   → 401 (pas connecté au site), 502 { code: 'strava' } (Strava indisponible ou code refusé)
// Réglages (secrets des fonctions, dans le tableau de bord de Supabase ; jamais dans le dépôt) :
//   STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET   l'application créée chez Strava
//   SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY   fournis par Supabase
// Écrit en JavaScript (valide en TypeScript).
import { createClient } from 'npm:@supabase/supabase-js@2';

const ENTETES = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};
// Nom de la fonction, joint à chaque réponse : le site signale une fonction collée sous le mauvais nom (session.js).
const NOM = 'strava-connexion';
const repondre = (status, corps) => new Response(JSON.stringify(Object.assign({ fonction: NOM }, corps)), { status, headers: ENTETES });
const JETON = 'https://www.strava.com/oauth/token';
const RETRAIT = 'https://www.strava.com/oauth/deauthorize';
const lecture = p => /(^|,)activity:read_all(,|$)/.test(String(p || '')) || /(^|,)activity:read(,|$)/.test(String(p || ''));

// Rend les jetons, le refus de Strava ({ refus, erreurs }), ou null si Strava est injoignable.
async function jetons(corps) {
  let r;
  try {
    r = await fetch(JETON, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ client_id: Deno.env.get('STRAVA_CLIENT_ID'), client_secret: Deno.env.get('STRAVA_CLIENT_SECRET') }, corps)) });
  } catch (e) { return null; }
  if (!r.ok) {
    // Réponse de Strava, sans secret (ex. { resource: 'Application', field: 'client_secret', code: 'invalid' }), lisible dans les Logs.
    let detail = null;
    try { detail = await r.json(); } catch (e) { /* corps illisible */ }
    console.error('Strava refuse : ' + r.status + ' ' + JSON.stringify(detail));
    return { refus: r.status, erreurs: (detail && detail.errors) || null };
  }
  return r.json();
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (req.method !== 'POST') return repondre(405, { message: 'POST seulement' });
  const auth = req.headers.get('Authorization') || '';
  const anon = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await anon.auth.getUser(auth.replace(/^Bearer /, ''));
  if (!user) return repondre(401, { message: 'connexion requise' });
  const sb = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
  let corps;
  try { corps = await req.json(); } catch (e) { return repondre(400, { message: 'corps illisible' }); }

  if (corps.action === 'echanger') {
    const code = String(corps.code || '').slice(0, 200);
    if (!code) return repondre(400, { message: 'code manquant' });
    if (!lecture(corps.permissions)) return repondre(400, { code: 'permission' });
    const t = await jetons({ code, grant_type: 'authorization_code' });
    if (!t || !t.access_token || !t.athlete) return repondre(502, { code: 'strava', refus: t && t.refus, erreurs: t && t.erreurs });
    const { error } = await sb.from('connexions_strava').upsert({
      utilisateur: user.id, athlete_id: t.athlete.id, access_token: t.access_token, refresh_token: t.refresh_token,
      expire_le: new Date(t.expires_at * 1000).toISOString(), permissions: String(corps.permissions).slice(0, 200), etat: 'connecte'
    });
    if (error) return repondre(500, { message: error.message });
    return repondre(200, { etat: 'connecte' });
  }

  if (corps.action === 'deconnecter') {
    const { data: c } = await sb.from('connexions_strava').select('access_token, refresh_token, expire_le').eq('utilisateur', user.id).maybeSingle();
    if (c && c.refresh_token) {
      let acces = c.access_token;
      if (!c.expire_le || new Date(c.expire_le).getTime() < Date.now() + 60000) {
        const t = await jetons({ refresh_token: c.refresh_token, grant_type: 'refresh_token' });
        acces = t && t.access_token;
      }
      // Accès retiré chez Strava ; une panne n'empêche pas d'effacer la ligne (l'accès expire alors de lui-même).
      if (acces) try { await fetch(RETRAIT, { method: 'POST', headers: { Authorization: 'Bearer ' + acces } }); } catch (e) { /* Strava indisponible */ }
    }
    const { error } = await sb.from('connexions_strava').delete().eq('utilisateur', user.id);
    if (error) return repondre(500, { message: error.message });
    return repondre(200, { etat: 'non_connecte' });
  }
  return repondre(400, { message: 'action inconnue' });
});
