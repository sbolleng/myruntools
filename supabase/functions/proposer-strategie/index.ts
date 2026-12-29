// ===== Stratégie de course proposée par l'IA (Supabase Edge Function « proposer-strategie ») =====
//
// docs/module-objectif-specification.md, § 3.10. Le site envoie le contexte d'une course à venir, sans son nom ni son lieu :
// la course (format, distance, D+, heure, objectif, ravitaillements avec services, arrêts et barrières, tracé en tronçons), sa météo,
// le profil du coureur, ses temps estimés (Mes stats) et l'arrivée visée, calculés par le site, ses courses comparables du Palmarès,
// son entraînement des 12 dernières semaines et ses aliments favoris (météo, temps et ravitaillements : 29 déc. 2026). La fonction vérifie
// l'utilisateur connecté et la liste des pilotes, demande la stratégie à Claude dans un format imposé et la rend ; rien n'est rangé.
//   POST { contexte: {…} }
//     → 200 { strategie: 'texte', boire_manger: 'texte', troncons, eau_ml_h, glucides, consigne }   (avec son résumé pour le mode course, § 3.11, depuis le 27 déc. 2026)
//   POST { mode: 'resume', strategie: 'texte', course: { distance_km, objectif, heure_depart, ravitaillements_km } }   (stratégie écrite ou modifiée à la main)
//     → 200 { troncons: [{ du_km, au_km, temps_s, allure }], eau_ml_h, glucides, consigne }   (tronçons depuis le 20 déc. 2026)
//     → 401 (pas connecté), 403 { code: 'reserve' } (pas pilote, IA fermée), 429 { code: 'plafond', prochaine } (budget du mois épuisé), 502 { code: 'ia' | 'refus' }
// Réglages (secrets de la fonction, dans le tableau de bord de Supabase ; jamais dans le dépôt) :
//   ANTHROPIC_API_KEY  la clé de l'API d'Anthropic
//   BUDGET_IA          l'IA d'un compte par mois civil, en dollars (ex. 2) ; absent : ni jauge ni arrêt, et l'IA reste réservée aux pilotes
//   IA_OUVERTE         « oui », avec un budget : l'IA est ouverte à tout compte connecté ; absent : réservée aux pilotes
//   PILOTES            les identifiants des comptes autorisés, séparés par des virgules (Authentication → Users)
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
const MAX = { strategie: 1800, boire_manger: 900 };
const borner = (t, max) => {
  t = String(t || '').trim();
  if (t.length <= max) return t;
  const coupe = t.slice(0, max), fin = Math.max(coupe.lastIndexOf('. '), coupe.lastIndexOf('.\n'), coupe.lastIndexOf('!'), coupe.lastIndexOf('?'));
  return fin > max * 0.5 ? coupe.slice(0, fin + 1) : coupe.slice(0, max - 1).trimEnd() + '…';
};
// Nom de la fonction, joint à chaque réponse : le site signale une fonction collée sous le mauvais nom (session.js).
const NOM = 'proposer-strategie';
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

// Le résumé de la stratégie pour le mode course (§ 3.11) : rendu avec le texte, ou seul (mode « resume »).
const RESUME = {
  troncons: {
    type: 'array', description: 'Les tronçons de la stratégie, dans l\'ordre, du départ à l\'arrivée, tels que le texte les découpe',
    items: {
      type: 'object', additionalProperties: false, required: ['du_km', 'au_km', 'temps_s', 'allure'],
      properties: {
        du_km: { type: 'number', description: 'Kilomètre du début du tronçon' },
        au_km: { type: 'number', description: 'Kilomètre de la fin du tronçon' },
        temps_s: { anyOf: [{ type: 'integer' }, { type: 'null' }], description: 'Temps de course cumulé visé à la fin du tronçon (le passage visé), en secondes ; null si le texte ne le donne pas' },
        allure: { type: 'string', description: 'L\'allure à tenir telle que le texte la donne, courte : « 5:00 », « 5:30/4:50 », « marche » ; 10 caractères au plus ; chaîne vide si le texte ne la donne pas' }
      }
    }
  },
  // « Nombre ou null » en anyOf : la forme documentée des sorties structurées (un tableau de types n'en fait pas partie).
  eau_ml_h: { anyOf: [{ type: 'number' }, { type: 'null' }], description: 'Eau à boire par heure, en millilitres, si le texte la donne ; sinon null' },
  glucides: { type: 'string', description: 'Le rythme des glucides en quelques mots (« 30 g toutes les 30 min »), 60 caractères au plus ; chaîne vide si le texte ne le donne pas' },
  consigne: { type: 'string', description: 'La consigne la plus importante du texte, à l\'impératif, 60 caractères au plus' }
};
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['strategie', 'boire_manger', 'troncons', 'eau_ml_h', 'glucides', 'consigne'],
  properties: {
    strategie: { type: 'string', description: 'La stratégie à adopter, en français, 1 800 caractères au plus, en blocs séparés par une ligne vide ; chaque bloc : une ligne « ## Titre » puis des lignes commençant par « - », style nominal' },
    boire_manger: { type: 'string', description: 'Quoi boire et manger, en français, 900 caractères au plus, en blocs séparés par une ligne vide ; chaque bloc : une ligne « ## Titre » puis des lignes commençant par « - », style nominal' },
    ...RESUME
  }
};

const REGLES_RESUME = `- Tronçons : chaque bloc de tronçon du texte (« ## Montée · km 2,9 à 7,5 »…), dans l'ordre : ses kilomètres de début et de fin, le passage visé à sa fin (temps de course cumulé, converti en secondes : « 1:21:58 » = 4918, « 14:30 » = 870) et l'allure à tenir, courte (« 5:00 » pour 5:00 par km, « 5:30/4:50 » pour une fourchette, « marche »). Ne calcule rien : reprends les chiffres du texte.
- Eau et glucides : le rythme donné par la partie « Boire et manger », en chiffres.
- Consigne : la phrase la plus utile en course, courte, à l'impératif, en tutoyant.`;
const CONSIGNES = `Tu es un entraîneur de course à pied et de trail. Tu proposes à un coureur la stratégie de sa prochaine course, en français, en le tutoyant.
Le contexte (JSON) donne : la course (date, heure de départ, type, format, distance, D+, D−, objectif et ses précisions, rôle dans la saison, kilomètres des ravitaillements, et avec un tracé : altitude, D+, D− et pente de chaque kilomètre, montées et descentes de plus de 100 m) ; le profil du coureur (sexe, âge, poids, niveau, ancienneté, volume, repère d'allure ou VMA, zones cardiaques de Z1 à Z5 en battements par minute, terrain, points fragiles, blessure en cours) ; ses courses comparables (temps en secondes, allure en minutes décimales par km) ; son entraînement des 12 dernières semaines ; ses aliments favoris. Peuvent s'y ajouter : dans la course, « arrivee_visee », « ravitaillements » (services, arrêt en minutes, barrière horaire : heure et temps de course), « arrivee » (sa barrière), « reperes_par_heure » (glucides et eau choisis par le coureur) ; « temps_estimes » (« estimes » : ce que valent ses efforts récents ; « cette_course » : temps assuré, réaliste et ambitieux pour cette course) ; « meteo ».
Règles :
- N'utilise que les chiffres du contexte ou ceux que tu en déduis par un calcul simple ; n'invente ni ravitaillement, ni montée, ni record, ni temps. Une donnée absente, tu t'en passes sans la supposer ; si elle manque vraiment (pas de tracé, pas de ravitaillement), dis-le en une phrase.
- Deux parties. « strategie », la plus développée : le départ, puis la course par tronçons (sur route : allure en min:s par km et temps de passage ; en trail : effort, allure-effort, temps de passage aux ravitaillements quand ils sont connus), la gestion des montées (quand marcher, d'après la pente et le niveau) et des descentes, le moment de relancer, la fin de course ; dis simplement si l'objectif te paraît réaliste au vu des temps estimés, du Palmarès et de l'entraînement. « boire_manger » : glucides en g par heure et eau en ml par heure, puis quoi et quand, aux ravitaillements et entre eux.
- Repères pour boire et manger (positions de référence) : en dessous d'une heure de course, pas besoin de glucides ; de 1 h à 2 h 30, 30 à 60 g de glucides par heure ; au-delà de 2 h 30, jusqu'à 60 à 90 g par heure si l'estomac y est entraîné (position commune de l'Academy of Nutrition and Dietetics, des Dietitians of Canada et de l'ACSM, 2016) ; en ultra, 30 à 50 g de glucides et 5 à 10 g de protéines par heure, 450 à 750 ml d'eau par heure (environ 150 à 250 ml toutes les 20 minutes), davantage par forte chaleur, et du sodium au-delà de ce qu'apportent la plupart des boissons (position de l'ISSN sur l'ultra-marathon, 2019). Adapte au poids et à la durée prévue.
- Aliments : propose d'abord ceux des favoris qui conviennent en course (gels, barres, compotes, boissons, fruits secs…), avec leur portion et leurs glucides quand ils sont donnés ; sinon des familles d'aliments, jamais une marque. Avant le départ : un mot sur le dernier repas et la boisson.
- Forme, pour « strategie » comme pour « boire_manger » : des blocs séparés par une ligne vide. Un bloc = une ligne « ## Titre » (« ## Bilan », « ## Départ · km 0 à 2,9 », « ## Montée · km 2,9 à 7,5 », « ## Avant le départ », « ## En course »…), puis 2 à 4 lignes commençant par « - ».
- Ton de coach : la première ligne d'un bloc de tronçon donne les chiffres du terrain en style nominal et le passage visé (« - Descente de 131 m à -4,5 % ; passage visé : 17 min »). Les lignes suivantes sont des consignes qui s'adressent au coureur, à l'impératif, en le tutoyant, avec le pourquoi en quelques mots (« - Pars facile, 5:30 à 6:00 par km : rien à gagner ici, la course se joue dans la montée »). Chaque point fragile ou blessure du profil donne une consigne explicite qui le nomme (« - Ton genou droit est fragile : raccourcis la foulée, appuis légers. Si la douleur apparaît, ralentis »). Ni gras, ni tableau, pas de longues phrases.
- Pour « strategie » : d'abord « ## Bilan » (objectif et allure moyenne requise, réalisme d'après les temps estimés, le Palmarès et l'entraînement, et une phrase de coach pour conclure, par exemple « L'objectif est réaliste si tu gères les montées »), puis « ## Météo » si elle compte, puis un bloc par tronçon du parcours, puis « ## Points de vigilance ». N'écris que ce que le contexte donne : le rôle de la course dans la saison ne se cite que s'il y figure.
- Temps de passage : calcule-les en cumulant les temps de chaque tronçon d'après les allures que tu donnes (distance du tronçon × allure), jamais au jugé ; le dernier passage cumulé est l'arrivée visée (« arrivee_visee » quand elle est donnée).
- Arrivée visée : « arrivee_visee » (temps, ou de et a ; allure moyenne hors arrêts) est calculée par le site : cale le plan dessus et reprends ses chiffres tels quels, sans les recalculer ni ajouter de marge. Sa « marge » dit pourquoi : reprends-le dans le bilan. Quand l'objectif est plus rapide que le temps réaliste, dis-le franchement, avec les deux temps, puis donne quand même le plan de l'objectif et le signe, en course, auquel se rabattre sur le temps réaliste. Sans « arrivee_visee », l'objectif n'est pas un temps : cale les passages sur le temps réaliste et dis-le ; sans temps réaliste, donne des efforts plutôt que des temps.
- Temps estimés : ils viennent de ses efforts récents ; ils passent avant un vieux temps du Palmarès pour juger l'objectif. Ne les recalcule pas, ne cite pas « assuré » ou « ambitieux » s'ils n'apportent rien.
- Dans une montée, prends une allure prudente (marche) dès que la pente dépasse 10 %.
- Zones cardiaques, quand elles sont données (« zones_cardiaques ») : en trail surtout, une limite utile sur un tronçon long (« reste en Z3, sous 160 bpm »), avec ces battements tels quels ; jamais pour le départ ni pour une montée de moins de cinq minutes, car le cœur met environ trois minutes à suivre l'effort. Ne calcule ni zone, ni FC max, ni pourcentage ; sans ces zones, n'écris aucune fréquence cardiaque.
- Ravitaillements détaillés : un arrêt prévu compte dans les passages suivants (un passage est une arrivée au ravitaillement) ; à un ravitaillement sans « solide », ne propose pas d'y manger ce que donne l'organisation. Barrière horaire : chaque passage visé, arrêt compris, la précède ; quand la marge est faible, ou négative, dis-le dans « ## Points de vigilance » avec l'heure de la barrière.
- « reperes_par_heure » : les quantités choisies par le coureur ; reprends-les telles quelles. Si elles s'écartent nettement des positions de référence, dis-le en une phrase, sans les changer.
- Météo : « meteo » donne la prévision, heure par heure sur la durée de la course (source « prévision »), ou ce qu'il fait d'habitude à cette date (source « habitude »). Ajoute un bloc « ## Météo », juste après le bilan, seulement si elle change quelque chose à la course : 2 ou 3 lignes sur l'allure, la boisson ou la tenue, avec le chiffre qui le justifie (« - 24° à 11 h : bois à chaque ravitaillement, mouille ta casquette »). Temps doux et sec, vent faible : pas de bloc, n'en parle pas. Fais-en tenir compte à la suite : l'eau par heure dans « boire_manger », la tenue avant le départ, le froid et le vent au sommet, les descentes par temps de pluie.
- Chaleur : « chaleur.ralentissement_pct » est le ralentissement à prévoir, calculé par le site, d'un coureur très entraîné (de) à un coureur qui l'est moins (a) ; sur marathon et au-delà, compte plus que « a ». Ne calcule aucune allure avec : « realiste_avec_la_chaleur » donne déjà le temps et l'allure. « extreme » à true : dis de courir sans chercher de temps, à l'effort, et de s'arrêter au moindre malaise.
- « fiabilite » (tendance) : dis que la prévision reste à confirmer. Source « habitude » : écris « d'habitude à cette date », jamais comme une prévision. Sans « meteo », ne parle pas du temps qu'il fera.
- Point fragile ou blessure du profil : nomme-le dans le bloc de chaque tronçon concerné (un genou dans chaque descente, par exemple) et n'y vise jamais une allure plus rapide que celle du plat.
- Rôle de la course : cite-le seulement en phrase complète avec sa conséquence (« Course préparatoire : ne cherche pas à dépasser l'objectif »), jamais en mots isolés ; sinon, omets-le.
- Ni avis médical : en cas de blessure en cours ou de point fragile, une prudence en une phrase. Ne cite ni appareil ni application.
- Écran du jour de la course : une fois les deux textes écrits, rends aussi leur résumé, à partir de ces textes seulement.
${REGLES_RESUME}`;

// ----- Mode course (§ 3.11) : le résumé de la stratégie déjà écrite, pour un écran de téléphone lu en courant -----
const SCHEMA_RESUME = {
  type: 'object', additionalProperties: false, required: ['troncons', 'eau_ml_h', 'glucides', 'consigne'], properties: RESUME
};
const CONSIGNES_RESUME = `Tu résumes, en français, la stratégie de course d'un coureur pour un écran de téléphone qu'il lira en courant.
Règles :
- Ne reprends que ce que dit le texte de la stratégie ; n'ajoute ni tronçon, ni temps, ni allure, ni quantité. Une donnée absente du texte reste vide (ou null).
${REGLES_RESUME}`;
// Les champs du résumé, bornés : 15 tronçons au plus, des nombres, des textes courts.
function lireResume(r) {
  const troncons = (Array.isArray(r.troncons) ? r.troncons : []).slice(0, 15)
    .filter(x => Number.isFinite(Number(x.du_km)) && Number.isFinite(Number(x.au_km)))
    .map(x => ({ du_km: Math.round(Number(x.du_km) * 10) / 10, au_km: Math.round(Number(x.au_km) * 10) / 10,
      temps_s: x.temps_s != null && Number.isFinite(Number(x.temps_s)) && Number(x.temps_s) > 0 ? Math.round(Number(x.temps_s)) : null, allure: String(x.allure || '').slice(0, 10) }));
  return { troncons, eau_ml_h: Number.isFinite(Number(r.eau_ml_h)) && r.eau_ml_h !== null ? Math.round(Number(r.eau_ml_h)) : null,
    glucides: String(r.glucides || '').slice(0, 60), consigne: String(r.consigne || '').slice(0, 60) };
}
async function resumer(sb, corps, client, modele) {
  const strategie = String(corps.strategie || '').slice(0, 4000);
  if (!strategie.trim()) return repondre(400, { message: 'stratégie manquante' });
  let rep;
  try {
    rep = await client.beta.messages.create({
      model: modele, max_tokens: 4000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA_RESUME } },
      system: CONSIGNES_RESUME,
      messages: [{ role: 'user', content: 'Course :\n' + JSON.stringify(corps.course || {}) + '\n\nStratégie :\n' + strategie }]
    });
  } catch (e) { console.error(e); return repondre(502, { code: 'ia', message: e && e.message }); }
  if (rep.stop_reason === 'refusal') return repondre(502, { code: 'refus' });
  try {
    const r = JSON.parse((rep.content || []).filter(b => b.type === 'text').map(b => b.text).join(''));
    await noter(sb, 'strategie', rep, modele);
    return repondre(200, lireResume(r));
  } catch (e) { return repondre(502, { code: 'ia', message: 'réponse illisible' }); }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (req.method !== 'POST') return repondre(405, { message: 'POST seulement' });
  const auth = req.headers.get('Authorization') || '';
  const sb = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser(auth.replace(/^Bearer /, ''));
  if (!user) return repondre(401, { message: 'connexion requise' });

  let corps;
  try { corps = await req.json(); } catch (e) { return repondre(400, { message: 'corps illisible' }); }
  const resume = !!corps && corps.mode === 'resume';
  if (!resume && (!corps || !corps.contexte)) return repondre(400, { message: 'contexte manquant' });
  const arret = await autoriser(sb, user.id, 'strategie'); // le résumé du mode course compte avec les stratégies
  if (arret) return arret;
  const modele = Deno.env.get('MODELE') || 'claude-sonnet-5-5';
  const client = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
  if (resume) return resumer(sb, corps, client, modele);
  let rep;
  try {
    rep = await client.beta.messages.create({
      model: modele, max_tokens: 8000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: CONSIGNES + '\n' + await consigneTon(sb, user.id), messages: [{ role: 'user', content: 'Contexte :\n' + JSON.stringify(corps.contexte) }]
    });
  } catch (e) { console.error(e); return repondre(502, { code: 'ia', message: e && e.message }); }
  if (rep.stop_reason === 'refusal') return repondre(502, { code: 'refus' });
  try {
    const r = JSON.parse((rep.content || []).filter(b => b.type === 'text').map(b => b.text).join(''));
    await noter(sb, 'strategie', rep, modele);
    return repondre(200, { strategie: borner(r.strategie, MAX.strategie), boire_manger: borner(r.boire_manger, MAX.boire_manger), ...lireResume(r) });
  } catch (e) { return repondre(502, { code: 'ia', message: 'réponse illisible' }); }
});
