// ===== Analyse de la page Mes stats (Supabase Edge Function « analyser-stats ») =====
//
// docs/module-stats-specification.md, § 5. Le site envoie les chiffres de la page (valeurs mensuelles, meilleurs temps, temps
// estimés, allures, zones, Objectifs sans leur nom, niveau) ; la fonction vérifie l'utilisateur connecté, la liste des pilotes
// et le budget du mois ; demande l'analyse à Claude, la range dans « analyses_stats » et la rend.
//   POST { motif: 'import' | 'actualiser' | 'premiere', periode: '12mois' | 'annee' | 'tout', contexte: {…} }
//     → 200 { texte: '1 500 caractères au plus', cree }
//     → 401 (pas connecté), 403 { code: 'reserve' } (pas pilote, IA fermée), 429 { code: 'plafond', prochaine } (budget du mois épuisé), 502 { code: 'ia' | 'refus' }
// Réglages (secrets de la fonction, dans le tableau de bord de Supabase ; jamais dans le dépôt) :
//   ANTHROPIC_API_KEY  la clé de l'API d'Anthropic
//   BUDGET_IA          l'IA d'un compte par mois civil, en dollars (ex. 2) ; absent : ni jauge ni arrêt, et l'IA reste réservée aux pilotes
//   IA_OUVERTE         « oui », avec un budget : l'IA est ouverte à tout compte connecté ; absent : réservée aux pilotes
//   PILOTES            les identifiants des comptes autorisés, séparés par des virgules
//   MODELE             facultatif, claude-sonnet-5-5 par défaut
// Écrit en JavaScript (valide en TypeScript).
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const ENTETES = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};
const MAX = 1500;
// Nom de la fonction, joint à chaque réponse : le site signale une fonction collée sous le mauvais nom (session.js).
const NOM = 'analyser-stats';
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
// Ton des textes (Préférences, évolution 055) : lu dans la base pour l'utilisateur connecté, ajouté à la consigne ; vide ou inconnu : neutre.
const TONS = {
  proche: `Ton : coach proche et encourageant. Commence par ce qui va bien, présente les points faibles comme des pistes de progrès, reste chaleureux sans flatter : pas de « superbe » ni de « parfait » que les chiffres ne justifient pas. Mêmes constats et mêmes chiffres que dans n'importe quel autre ton ; seul le ton change.`,
  neutre: `Ton : coach neutre et factuel. Constats chiffrés, formulations sobres, ni encouragements ni reproches ; chaque chiffre est suivi de ce qu'il signifie pour le coureur. Mêmes constats et mêmes chiffres que dans n'importe quel autre ton ; seul le ton change.`,
  exigeant: `Ton : coach exigeant et direct. Va droit au constat, nomme les écarts à l'objectif sans détour, conseils à l'impératif ; jamais de dureté envers la personne, et la prudence reste la règle (aucun avis médical, aucune charge risquée). Mêmes constats et mêmes chiffres que dans n'importe quel autre ton ; seul le ton change.`
};
const consigneTon = async (sb, id) => {
  const { data } = await sb.from('preferences').select('ton_textes').eq('utilisateur', id).maybeSingle();
  return TONS[data && data.ton_textes] || TONS.neutre;
};
// Texte tenu dans la limite : coupé à la dernière phrase entière.
const borner = t => {
  t = String(t || '').trim();
  if (t.length <= MAX) return t;
  const coupe = t.slice(0, MAX), fin = Math.max(coupe.lastIndexOf('. '), coupe.lastIndexOf('.\n'), coupe.lastIndexOf('!'), coupe.lastIndexOf('?'), coupe.endsWith('.') ? MAX - 1 : -1);
  return fin > MAX * 0.5 ? coupe.slice(0, fin + 1) : coupe.slice(0, MAX - 1).trimEnd() + '…';
};
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['analyse'],
  properties: { analyse: { type: 'string', description: 'L\'analyse en français, 1 500 caractères au plus, le premier paragraphe résume l\'essentiel en deux phrases ; paragraphes séparés par une ligne vide, sans titre ni liste à puces' } }
};
const CONSIGNES = `Tu es un entraîneur de course à pied et de trail. Tu commentes la progression d'un coureur à partir des chiffres de sa page de statistiques, en français, en le tutoyant.
Le contexte (JSON) donne, mois par mois : le volume (km), le D+ (m), l'allure-effort (secondes par km-effort ; 100 m de D+ comptent comme 1 km à plat ; plus bas = plus rapide), la cadence (pas par minute), l'efficience cardiaque (battements par km-effort ; plus bas = mieux), le D+ par km ; puis la tendance de l'allure-effort, les meilleurs temps, les temps estimés, les allures d'entraînement, les zones cardiaques, la progression sur la période, les Objectifs à venir (date, D+ par km) avec la cible de D+ par km, et le niveau du coureur.
Consignes :
- Un seul texte de ${MAX} caractères au plus (espaces compris). Premier paragraphe : l'essentiel en deux phrases et 220 caractères au plus, le progrès le plus net puis le point à travailler ; la page n'affiche que lui tant que le coureur ne demande pas la suite, il doit donc se suffire. Ensuite, un court paragraphe par indicateur qui a quelque chose à dire (volume, D+, allure-effort, efficience cardiaque, cadence, D+ par km face à la cible, temps), dans cet ordre, en sautant ceux qui n'apprennent rien et sans répéter le premier paragraphe ; puis deux ou trois pistes d'amélioration concrètes. Paragraphes séparés par une ligne vide, sans titre ni liste à puces.
- Appuie-toi seulement sur les chiffres du contexte ; n'invente aucun chiffre ni aucun fait. Un mois en cours est incomplet : dis-le s'il en tire une conclusion.
- Ne cite jamais d'appareil, de montre, d'application ni de site, ni d'où viennent les chiffres. Ne parle pas de renforcement musculaire.
- Mots à employer : « séance » (jamais « sortie », sauf « sortie longue »), « allure-effort », « km-effort », « Objectif ».
- Aucun avis médical.`;

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (req.method !== 'POST') return repondre(405, { message: 'POST seulement' });
  const auth = req.headers.get('Authorization') || '';
  const sb = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser(auth.replace(/^Bearer /, ''));
  if (!user) return repondre(401, { message: 'connexion requise' });

  let corps;
  try { corps = await req.json(); } catch (e) { return repondre(400, { message: 'corps illisible' }); }
  if (!corps.contexte) return repondre(400, { message: 'contexte manquant' });
  const motif = ['import', 'actualiser', 'premiere'].includes(corps.motif) ? corps.motif : 'actualiser';
  const periode = ['12mois', 'annee', 'tout'].includes(corps.periode) ? corps.periode : null;

  const arret = await autoriser(sb, user.id, 'stats');
  if (arret) return arret;

  const modele = Deno.env.get('MODELE') || 'claude-sonnet-5-5';
  const client = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
  let rep;
  try {
    rep = await client.beta.messages.create({
      model: modele, max_tokens: 4000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: CONSIGNES + '\n' + await consigneTon(sb, user.id), messages: [{ role: 'user', content: 'Contexte :\n' + JSON.stringify(corps.contexte) }]
    });
  } catch (e) { console.error(e); return repondre(502, { code: 'ia', message: e && e.message }); }
  if (rep.stop_reason === 'refusal') return repondre(502, { code: 'refus' });
  let texte;
  try { texte = borner(JSON.parse((rep.content || []).filter(b => b.type === 'text').map(b => b.text).join('')).analyse); }
  catch (e) { return repondre(502, { code: 'ia', message: 'réponse illisible' }); }
  if (!texte) return repondre(502, { code: 'ia', message: 'réponse vide' });

  await noter(sb, 'stats', rep, modele);
  const { data: ligne, error: e2 } = await sb.from('analyses_stats').insert({
    motif, periode, texte, modele: String(rep.model || modele).slice(0, 60),
    jetons_entree: (rep.usage && rep.usage.input_tokens) || 0, jetons_sortie: (rep.usage && rep.usage.output_tokens) || 0
  }).select('cree').single();
  if (e2) return repondre(500, { message: e2.message });
  return repondre(200, { texte, cree: ligne.cree });
});
