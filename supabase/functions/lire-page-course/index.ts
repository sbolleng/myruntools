// ===== Remplir depuis la page de la course (Supabase Edge Function « lire-page-course ») =====
//
// docs/module-objectif-specification.md, § 3.9. Le coureur colle le texte d'une page de course (Finishers, site officiel…) ;
// le site l'envoie avec la date du jour et les listes de types et de formats. La fonction vérifie l'utilisateur connecté
// et la liste des pilotes, demande à Claude les informations présentes dans le texte, une entrée par parcours, et les rend.
// MyRunTools n'ouvre jamais la page lui-même ; le texte n'est pas gardé.
//   POST { texte: '…', aujourdhui: 'AAAA-MM-JJ', types: [{ id, libelle }], formats: [{ id, libelle, type }] }
//     → 200 { parcours: [{ course, parcours, date, heure, lieu, type, format, distance, dplus, dmoins, description,
//                          lien, ouverture_inscriptions, ouverture_heure, inscription, prix }] } (chaîne vide : absent)
//     → 400 (corps illisible), 401 (pas connecté), 403 { code: 'reserve' } (pas pilote, IA fermée), 429 { code: 'plafond', prochaine } (budget du mois épuisé), 502 { code: 'ia' | 'refus' }
// Réglages (secrets de la fonction, dans le tableau de bord de Supabase ; jamais dans le dépôt) :
//   ANTHROPIC_API_KEY  la clé de l'API d'Anthropic
//   BUDGET_IA          l'IA d'un compte par mois civil, en dollars (ex. 2) ; absent : ni jauge ni arrêt, et l'IA reste réservée aux pilotes
//   IA_OUVERTE         « oui », avec un budget : l'IA est ouverte à tout compte connecté ; absent : réservée aux pilotes
//   PILOTES            les identifiants des comptes autorisés, séparés par des virgules (Authentication → Users)
//   MODELE_LECTURE     facultatif, claude-haiku-5-5 par défaut (un modèle rapide suffit)
// Écrit en JavaScript (valide en TypeScript).
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const ENTETES = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};
// Nom de la fonction, joint à chaque réponse : le site signale une fonction collée sous le mauvais nom (session.js).
const NOM = 'lire-page-course';
const repondre = (status, corps) => new Response(JSON.stringify(Object.assign({ fonction: NOM }, corps)), { status, headers: ENTETES });

// ----- Utilisation de l'IA : bloc identique dans les quatre fonctions (contrôle « jaugeIA ») · docs/module-preferences-specification.md, § 6 bis -----
// Un budget par compte et par mois civil (temps universel), en dollars (secret BUDGET_IA), commun à tout ce que fait l'IA ; chaque réponse y compte
// pour son coût réel, noté dans « usage_ia » (évolution 076). Les pilotes (PILOTES) ne sont jamais arrêtés. Sans budget, l'IA reste réservée aux pilotes.
const BUDGET = Math.max(0, Number(String(Deno.env.get('BUDGET_IA') || '').replace(',', '.')) || 0);
const OUVERTE = BUDGET > 0 && ['oui', 'true', '1'].includes(String(Deno.env.get('IA_OUVERTE') || '').trim().toLowerCase());
const estPilote = id => String(Deno.env.get('PILOTES') || '').split(',').map(x => x.trim()).filter(Boolean).includes(id);
// Prix d'un million de jetons (entrée, sortie), en dollars, du modèle qui a répondu ; modèle inconnu : le prix le plus haut.
const PRIX = [[/haiku-4/, 1, 5], [/haiku/, 0.1, 0.5], [/sonnet-4/, 3, 15], [/sonnet/, 2, 10], [/opus-5-[5-9]/, 4, 20], [/opus/, 5, 25]];
const coutDe = (modele, entree, sortie) => { const [, e, s] = PRIX.find(([m]) => m.test(modele)) || [null, 10, 50]; return Math.round(entree * e + sortie * s) / 1e6; };
const prochainMois = () => { const n = new Date(); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1)).toISOString().slice(0, 10); };
// Au-delà du budget, pour le plan seulement : un plan commencé se termine (jusqu'à 125 %), une blessure en cours l'allège encore (jusqu'à 200 %).
const MARGE_SUITE = 1.25, MARGE_BLESSURE = 2;
const blesse = async (sb, id) => { const { data } = await sb.from('profil_entrainement').select('blessure').eq('utilisateur', id).maybeSingle(); return !!(data && String(data.blessure || '').trim()); };
// Rend null si l'appel est permis, sinon la réponse à renvoyer. suite : bloc suivant d'un plan commencé ; reprise : second essai d'un bloc, qui ne
// compte pas (jamais plus de reprises que de premiers essais dans le mois).
async function autoriser(sb, id, usage, { suite = false, reprise = false } = {}) {
  if (estPilote(id)) return null;
  if (!OUVERTE) return repondre(403, { code: 'reserve' });
  const { data, error } = await sb.rpc('utilisation_ia');
  if (error) return repondre(500, { message: error.message });
  const total = data.reduce((t, x) => t + Number(x.cout), 0), plan = data.find(x => x.usage === 'plan') || { appels: 0, reprises: 0 };
  if (reprise && plan.reprises >= plan.appels) return repondre(429, { code: 'plafond', prochaine: prochainMois() });
  if (total < BUDGET || (usage === 'plan' && ((suite || reprise) && total < BUDGET * MARGE_SUITE || total < BUDGET * MARGE_BLESSURE && await blesse(sb, id)))) return null;
  return repondre(429, { code: 'plafond', prochaine: prochainMois() });
}
// Note une réponse utilisable (jamais une panne ni un refus) ; une erreur d'écriture ne retire pas la réponse, déjà payée.
async function noter(sb, usage, rep, modele, compte = true) {
  const servi = String(rep.model || modele).slice(0, 60), u = rep.usage || {}, entree = u.input_tokens || 0, sortie = u.output_tokens || 0;
  const { error } = await sb.from('usage_ia').insert({ usage, modele: servi, jetons_entree: entree, jetons_sortie: sortie, cout: coutDe(servi, entree, sortie), compte });
  if (error) console.error('usage_ia', error);
}
// ----- fin du bloc commun -----
const MAX_TEXTE = 30000;

const CHAMPS = {
  course: 'Nom de l\'épreuve (ex. « Trail des Hauts »), sans l\'année ni le numéro d\'édition',
  parcours: 'Nom du parcours (ex. « Le 25 », « Marathon »), vide s\'il n\'y en a qu\'un sans nom propre',
  date: 'Date du départ de ce parcours, AAAA-MM-JJ ; AAAA-MM si seul le mois est donné ; vide si l\'année n\'est pas dans le texte',
  heure: 'Heure de départ de ce parcours, HH:MM',
  lieu: 'Ville ou lieu de départ, court (ex. « Mont-Clair »)',
  type: 'Identifiant du type, pris dans la liste « types » du contexte, sinon vide',
  format: 'Identifiant du format, pris dans la liste « formats » du contexte (de ce type), sinon vide',
  distance: 'Distance en km, nombre seul (ex. « 25 » ou « 42,2 »)',
  dplus: 'Dénivelé positif en mètres, nombre entier seul',
  dmoins: 'Dénivelé négatif en mètres, nombre entier seul',
  description: 'Résumé factuel du parcours en français, 600 caractères au plus (terrain, ravitaillements, barrières horaires…), seulement d\'après le texte',
  lien: 'Adresse du site officiel de l\'épreuve, commençant par https:// ou http://, seulement si elle figure en toutes lettres dans le texte',
  ouverture_inscriptions: 'Date d\'ouverture des inscriptions, AAAA-MM-JJ, ou AAAA-MM si seul le mois est donné',
  ouverture_heure: 'Heure d\'ouverture des inscriptions, HH:MM',
  inscription: 'Adresse du site d\'inscription, commençant par https:// ou http://, seulement si elle figure en toutes lettres dans le texte',
  prix: 'Prix de l\'inscription à ce parcours en euros, nombre seul (ex. « 35 » ou « 42,5 »)'
};
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['parcours'],
  properties: {
    parcours: {
      type: 'array', description: 'Une entrée par parcours de l\'épreuve (une seule s\'il n\'y en a qu\'un) ; tableau vide si le texte ne décrit pas une course',
      items: {
        type: 'object', additionalProperties: false, required: Object.keys(CHAMPS),
        properties: Object.fromEntries(Object.entries(CHAMPS).map(([k, d]) => [k, { type: 'string', description: d + ' ; chaîne vide si l\'information n\'est pas dans le texte' }]))
      }
    }
  }
};

const CONSIGNES = `Tu lis le texte d'une page web qui présente une course à pied ou un trail (calendrier de courses, site de l'organisateur), copié par un coureur, et tu en tires les informations pour remplir une fiche.
Règles :
- N'utilise que ce qui est écrit dans le texte. N'invente rien, ne devine rien : une information absente donne une chaîne vide. Pas d'année déduite, pas d'adresse web reconstituée.
- Une entrée par parcours de l'épreuve (le 10 km, le 25 km, le marathon…) ; les informations communes (nom, lieu, site, ouverture des inscriptions) sont répétées dans chaque entrée.
- Ignore les autres courses que la page cite (suggestions, courses voisines, publicités) et les éditions passées.
- Type et format : seulement un identifiant des listes données, celui qui correspond le mieux à la distance et au terrain ; sinon vide.
- Nombres : chiffres seuls, virgule ou point pour les décimales, sans unité.`;

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (req.method !== 'POST') return repondre(405, { message: 'POST seulement' });
  const auth = req.headers.get('Authorization') || '';
  const sb = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser(auth.replace(/^Bearer /, ''));
  if (!user) return repondre(401, { message: 'connexion requise' });

  let corps;
  try { corps = await req.json(); } catch (e) { return repondre(400, { message: 'corps illisible' }); }
  const texte = String((corps && corps.texte) || '').slice(0, MAX_TEXTE).trim();
  if (!texte) return repondre(400, { message: 'texte manquant' });
  const arret = await autoriser(sb, user.id, 'lecture');
  if (arret) return arret;
  const contexte = { aujourdhui: corps.aujourdhui || '', types: corps.types || [], formats: corps.formats || [] };

  const modele = Deno.env.get('MODELE_LECTURE') || 'claude-haiku-5-5';
  const client = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
  let rep;
  try {
    rep = await client.beta.messages.create({
      model: modele, max_tokens: 6000,
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      output_config: { format: { type: 'json_schema', schema: SCHEMA } },
      system: CONSIGNES,
      messages: [{ role: 'user', content: 'Contexte :\n' + JSON.stringify(contexte) + '\n\nTexte de la page :\n<page>\n' + texte + '\n</page>' }]
    });
  } catch (e) { console.error(e); return repondre(502, { code: 'ia', message: e && e.message }); }
  if (rep.stop_reason === 'refusal') return repondre(502, { code: 'refus' });
  try {
    const r = JSON.parse((rep.content || []).filter(b => b.type === 'text').map(b => b.text).join(''));
    const parcours = (Array.isArray(r.parcours) ? r.parcours : []).slice(0, 12)
      .map(p => Object.fromEntries(Object.keys(CHAMPS).map(k => [k, String((p && p[k]) || '').trim()])));
    await noter(sb, 'lecture', rep, modele);
    return repondre(200, { parcours });
  } catch (e) { return repondre(502, { code: 'ia', message: 'réponse illisible' }); }
});
