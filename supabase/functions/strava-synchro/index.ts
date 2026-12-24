// ===== Synchronisation Strava (Supabase Edge Function « strava-synchro ») =====
//
// docs/module-strava-specification.md, § 4. Renouvelle le jeton s'il a expiré, lit les activités chez Strava et les rend au
// format d'une activité du site ; le site applique ensuite les règles de l'import (pratiques, doublons, séance hors plan) et
// enregistre. Rien n'est envoyé à l'IA. Les meilleurs temps sont lus dans le détail de chaque nouvelle course ou trail ; ceux qui
// manquent aux courses et trails déjà dans le site sont complétés ici même (completer), 60 détails au plus en tout.
//   POST { apres: 'AAAA-MM-JJTHH:MM:SSZ', rattrapage }   début de la fenêtre (le site la calcule : dernière synchronisation moins deux jours…) ;
//     rattrapage : vrai à la première synchronisation (12 mois) et au rattrapage des autres sports (§ 4) : 1 000 activités au plus au lieu de 200
//   Chaque activité porte son sport (code Strava, `sport`) ; pratique : course, trail, tapis, marche, randonnee, ou autre pour tous
//   les autres sports (le site garde ceux de sa table, sports.js, et ignore un code inconnu).
//     → 200 { etat: 'connecte', activites: [...], presentes: ['id', …], depuis, complet, completees, reste }
//         presentes : identifiants des activités des 30 derniers jours (une activité reçue qui n'y est plus a été supprimée sur Strava) ;
//         complet : faux si la liste des 30 jours a été tronquée (on n'efface rien alors) ;
//         completees : nombre de séances déjà dans le site dont les meilleurs temps viennent d'être complétés ; reste : il en manque encore
//     → 200 { etat: 'non_connecte' } ; 200 { etat: 'expire' } (accès retiré depuis Strava : jetons effacés)
//     → 401 (pas connecté au site), 502 { code: 'strava' } (Strava indisponible, quota atteint)
// Réglages : STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET (secrets des fonctions ; jamais dans le dépôt).
// Écrit en JavaScript (valide en TypeScript).
import { createClient } from 'npm:@supabase/supabase-js@2';

const ENTETES = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};
// Nom de la fonction, joint à chaque réponse : le site signale une fonction collée sous le mauvais nom (session.js).
const NOM = 'strava-synchro';
const repondre = (status, corps) => new Response(JSON.stringify(Object.assign({ fonction: NOM }, corps)), { status, headers: ENTETES });
const API = 'https://www.strava.com/api/v3';
const MAX = 200, MAX_RATTRAPAGE = 1000, MAX_DETAILS = 60, JOUR = 864e5;
// Meilleurs temps manquants : 7 mois (les temps estimés regardent 6 mois, leur évolution part de la fin du mois précédent), 6 à la fois.
const JOURS_MANQUANTS = 214, LOT = 6;
const PRATIQUES = { Run: 'course', TrailRun: 'trail', VirtualRun: 'tapis', Walk: 'marche', Hike: 'randonnee' };
// Meilleurs temps : clé du site, distance en mètres (tolérance 1 %).
const DISTANCES = [[1000, '1000'], [5000, '5000'], [10000, '10000'], [15000, '15000'], [20000, '20000'], [21097.5, '21097'], [30000, '30000'], [42195, '42195']];

class Refus extends Error { constructor(statut) { super('strava ' + statut); this.statut = statut; } }
async function lire(url, acces) {
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + acces } });
  if (!r.ok) throw new Refus(r.status);
  return r.json();
}
// Les activités commencées après « apres » (secondes), dans l'ordre, au plus « max ».
async function liste(acces, apres, max) {
  const toutes = [];
  for (let page = 1; toutes.length < max; page++) {
    const lot = await lire(API + '/athlete/activities?after=' + Math.floor(apres) + '&per_page=100&page=' + page, acces);
    if (!Array.isArray(lot) || !lot.length) return { toutes, complet: true };
    toutes.push(...lot);
    if (lot.length < 100) return { toutes, complet: true };
  }
  return { toutes: toutes.slice(0, max), complet: false };
}
const entier = (v, min, max) => (v == null || !isFinite(v) ? null : (Math.round(v) >= min && Math.round(v) <= max ? Math.round(v) : null));
// Une activité de Strava au format du site (Mes stats, § 6 ; Connexion Strava, § 4 bis).
function activite(a) {
  const sport = String(a.sport_type || a.type || '').slice(0, 40) || null;
  let pratique = PRATIQUES[sport] || 'autre';
  if (pratique === 'course' && a.trainer) pratique = 'tapis';
  return {
    strava_id: String(a.id), debut: a.start_date || null, date: String(a.start_date_local || a.start_date || '').slice(0, 10), nom: String(a.name || '').slice(0, 100),
    sport, pratique, duree_s: entier(a.moving_time || a.elapsed_time, 1, 400000), distance_m: entier(a.distance, 0, 2000000), denivele_m: entier(a.total_elevation_gain, 0, 50000),
    fc_moyenne: entier(a.average_heartrate, 30, 250), fc_max: entier(a.max_heartrate, 30, 250),
    cadence: pratique !== 'autre' && a.average_cadence > 0 ? Math.round(a.average_cadence * 10) / 10 : null, meilleurs: null // une jambe sous 120 : le site la double (règles de l'import)
  };
}
function meilleurs(detail) {
  const res = {};
  for (const e of (detail && detail.best_efforts) || []) {
    const d = DISTANCES.find(([m]) => Math.abs(e.distance - m) <= m * 0.01);
    const t = e.elapsed_time || e.moving_time;
    if (d && t > 0 && (res[d[1]] == null || t < res[d[1]])) res[d[1]] = Math.round(t);
  }
  return Object.keys(res).length ? res : null;
}
// Meilleurs temps manquants (§ 4) : courses et trails déjà dans le site (venus de l'export, ou au-delà des 60 détails d'une
// synchronisation), les plus récents d'abord, « places » au plus. La marque « strava » dit qu'ils viennent de la connexion (effacés
// avec elle, § 5 bis) ; seule, elle dit que Strava n'en a pas : l'activité n'est plus relue. Un refus de Strava (quota) arrête là,
// sans faire échouer la synchronisation : la suite vient à la prochaine.
async function completer(sb, acces, utilisateur, places) {
  const debut = new Date(Date.now() - JOURS_MANQUANTS * JOUR).toISOString().slice(0, 10);
  const { data, error } = await sb.from('activites').select('id, strava_id').eq('utilisateur', utilisateur).in('pratique', ['course', 'trail'])
    .is('meilleurs', null).gte('date', debut).order('date', { ascending: false }).limit(places + 1);
  if (error || !data) return { completees: 0, reste: false };
  const aLire = data.slice(0, places);
  let completees = 0, arret = false;
  for (let i = 0; i < aLire.length && !arret; i += LOT) {
    await Promise.all(aLire.slice(i, i + LOT).map(async x => {
      let m = null;
      if (/^\d+$/.test(x.strava_id)) {
        try { m = meilleurs(await lire(API + '/activities/' + x.strava_id, acces)); } catch (e) { if (e.statut !== 404) { arret = true; return; } /* 404 : supprimée sur Strava */ }
      }
      const { error: ko } = await sb.from('activites').update({ meilleurs: Object.assign({}, m, { strava: 1 }) }).eq('id', x.id).eq('utilisateur', utilisateur);
      if (ko) arret = true; else if (m) completees++;
    }));
  }
  return { completees, reste: arret || data.length > places };
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (req.method !== 'POST') return repondre(405, { message: 'POST seulement' });
  const auth = req.headers.get('Authorization') || '';
  const anon = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await anon.auth.getUser(auth.replace(/^Bearer /, ''));
  if (!user) return repondre(401, { message: 'connexion requise' });
  const sb = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
  let corps = {};
  try { corps = await req.json(); } catch (e) { /* fenêtre par défaut */ }

  const { data: c } = await sb.from('connexions_strava').select('*').eq('utilisateur', user.id).maybeSingle();
  if (!c) return repondre(200, { etat: 'non_connecte' });
  if (c.etat === 'expire' || !c.refresh_token) return repondre(200, { etat: 'expire' });
  const expirer = async () => {
    await sb.from('connexions_strava').update({ etat: 'expire', access_token: null, refresh_token: null, expire_le: null }).eq('utilisateur', user.id);
    return repondre(200, { etat: 'expire' });
  };

  // Jeton renouvelé s'il expire dans la minute.
  let acces = c.access_token;
  if (!c.expire_le || new Date(c.expire_le).getTime() < Date.now() + 60000) {
    let r;
    try {
      r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: Deno.env.get('STRAVA_CLIENT_ID'), client_secret: Deno.env.get('STRAVA_CLIENT_SECRET'), grant_type: 'refresh_token', refresh_token: c.refresh_token }) });
    } catch (e) { return repondre(502, { code: 'strava' }); }
    if (r.status === 400 || r.status === 401) return expirer();
    if (!r.ok) return repondre(502, { code: 'strava' });
    const t = await r.json();
    acces = t.access_token;
    await sb.from('connexions_strava').update({ access_token: t.access_token, refresh_token: t.refresh_token, expire_le: new Date(t.expires_at * 1000).toISOString() }).eq('utilisateur', user.id);
  }

  const maintenant = Date.now(), depuis = maintenant - 30 * JOUR;
  let apres = Date.parse(corps.apres || '');
  if (!isFinite(apres)) apres = depuis;
  apres = Math.min(apres, maintenant);
  try {
    // Les 30 derniers jours (activités supprimées sur Strava) ; la fenêtre, si elle commence avant.
    const trente = await liste(acces, depuis / 1000, 300);
    const max = corps.rattrapage ? MAX_RATTRAPAGE : MAX;
    const fenetre = apres >= depuis ? trente.toutes.filter(a => Date.parse(a.start_date) >= apres).slice(0, max) : (await liste(acces, apres / 1000, max)).toutes;
    const activites = fenetre.map(activite);
    // Meilleurs temps : détail des nouvelles courses et trails (pas encore dans le site).
    const ids = activites.filter(a => a.pratique === 'course' || a.pratique === 'trail').map(a => a.strava_id);
    const deja = new Set();
    if (ids.length) {
      const { data } = await sb.from('activites').select('strava_id').eq('utilisateur', user.id).in('strava_id', ids);
      (data || []).forEach(x => deja.add(String(x.strava_id)));
    }
    // Les plus récentes d'abord, 6 à la fois : à la première connexion (12 mois), les temps estimés ont tout de suite leurs derniers
    // mois ; le reste est complété aux synchronisations suivantes (completer). Quota de Strava atteint : on s'arrête là.
    const aLire = activites.filter(a => (a.pratique === 'course' || a.pratique === 'trail') && !deja.has(a.strava_id)).reverse().slice(0, MAX_DETAILS);
    let arret = false;
    for (let i = 0; i < aLire.length && !arret; i += LOT) {
      await Promise.all(aLire.slice(i, i + LOT).map(async a => {
        try { a.meilleurs = meilleurs(await lire(API + '/activities/' + a.strava_id, acces)); } catch (e) { if (e.statut === 401) throw e; if (e.statut === 429) arret = true; /* sans meilleurs temps */ }
      }));
    }
    const { completees, reste } = await completer(sb, acces, user.id, arret ? 0 : MAX_DETAILS - aLire.length);
    await sb.from('connexions_strava').update({ derniere_synchro: new Date(maintenant).toISOString() }).eq('utilisateur', user.id);
    return repondre(200, { etat: 'connecte', activites, presentes: trente.toutes.map(a => String(a.id)), depuis: new Date(depuis).toISOString(), complet: trente.complet, completees, reste });
  } catch (e) {
    if (e.statut === 401) return expirer();
    console.error(e);
    return repondre(502, { code: 'strava' });
  }
});
