// ===== Séances proposées par l'IA (Supabase Edge Function « proposer-seances ») =====
//
// docs/module-preparation-specification.md, § 6. Le site envoie le contexte d'un bloc de 4 semaines (trame, repères, courses
// sans leur nom, profil, séances passées) ; la fonction vérifie l'utilisateur connecté, la liste des pilotes et le plafond,
// demande les séances à Claude dans un format imposé, range l'appel dans la table « propositions » et rend la réponse.
// Les garde-fous (jours, durées, récupération, affûtage) sont vérifiés par le site, qui refait une fois la demande (essai 2).
//   POST { bloc: 'AAAA-MM-JJ', essai: 1 | 2, motif?: 'proposer' | 'refaire' | 'readaptation', contexte: {…}, corrections?: ['…'] }
//   Une réadaptation (relancée par l'utilisateur après l'analyse d'une séance) ne compte pas dans le plafond.
//   POST { mode: 'analyse', contexte: {…} } : l'analyse d'une séance faite (fiche complète, retour de l'utilisateur, 4 dernières semaines) ;
//     → 200 { analyse: 'texte de 1 000 caractères au plus', adapter: true | false } ; rien n'est rangé dans « propositions », rien ne compte dans le plafond.
//     → 200 { id, reponse: { recommandation, seances: [{ date, type, libelle, duree_min, distance_km, denivele_m, intensite }] } }
//     → 401 (pas connecté), 403 { code: 'reserve' } (pas pilote, IA fermée), 429 { code: 'plafond', prochaine }, 502 { code: 'ia' | 'refus' }
// Réglages (secrets de la fonction, dans le tableau de bord de Supabase ; jamais dans le dépôt) :
//   ANTHROPIC_API_KEY  la clé de l'API d'Anthropic
//   IA_OUVERTE         « oui » : l'IA est ouverte à tout compte connecté (plafonds mensuels pour les non-pilotes) ; absent : réservée aux pilotes
//   PILOTES            les identifiants des comptes autorisés, séparés par des virgules (Authentication → Users)
//   MODELE             facultatif, claude-sonnet-5-5 par défaut
//   PLAFOND            facultatif : propositions par mois et par compte ; absent ou 0, sans limite (essais des pilotes)
// Écrit en JavaScript (valide en TypeScript).
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const ENTETES = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};
const PLAFOND = Number(Deno.env.get('PLAFOND')) || 0; // propositions par mois civil (essai 1), 0 : sans limite ; les reprises (essai 2) ne comptent pas, dans la limite d'autant
// Analyse d'une séance faite (voir CONSIGNES_ANALYSE) : un texte et l'avis « adapter le plan ou non » ; l'adaptation se fait ensuite, à la demande de l'utilisateur.
const MAX_ANALYSE = 1000;
const SCHEMA_ANALYSE = {
  type: 'object', additionalProperties: false, required: ['analyse', 'adapter'],
  properties: {
    analyse: { type: 'string', description: 'L\'analyse de la séance en français, 1 000 caractères au plus, sans titre ni liste à puces' },
    adapter: { type: 'boolean', description: 'Vrai seulement si le retour justifie d\'adapter les séances à venir' }
  }
};
const CONSIGNES_ANALYSE = `Tu es un entraîneur de course à pied et de trail. Tu analyses une séance que le coureur vient de faire, en français, en le tutoyant.
Le contexte (JSON) donne : la fiche de la séance (nom, description du déroulé, durée, distance et dénivelé prévus, intensité prévue), son réalisé quand il est saisi (durée, distance, dénivelé, fréquence cardiaque moyenne et maximale, allure moyenne), le retour du coureur (effort perçu de 1 à 10 selon l'échelle de Borg modifiée, charge, sensations, douleur et où, commentaire, jour d'origine si la séance a été déplacée), la phase du plan, la prochaine course (rôle, format, distance, jours restants), le profil du coureur et ses séances des 4 dernières semaines avec leur retour.
Consignes :
- Écris un seul texte de ${MAX_ANALYSE} caractères au plus (espaces compris), factuel, sans titre ni liste à puces : ce que la séance dit de sa forme, l'écart entre le prévu et le réalisé (durée, distance, allure, fréquence cardiaque) et entre l'intensité prévue et l'effort ressenti, les sensations, la douleur éventuelle et le commentaire, puis la suite à donner.
- Appuie-toi seulement sur les données du contexte ; n'invente aucun chiffre ni aucun fait.
- En cas de douleur forte ou de blessure en cours : conseille de lever le pied et de consulter un professionnel de santé, sans poser de diagnostic ni donner d'avis médical.
- adapter : vrai seulement si le retour justifie de modifier les séances à venir (douleur, fatigue marquée, effort très au-dessus ou très en dessous du prévu, contrainte exprimée) ; faux si le plan tient. Quand adapter est vrai, termine le texte par la proposition d'adapter le plan ; l'utilisateur décide.`;
// Texte tenu dans la limite : coupé à la dernière phrase entière si possible.
const borner = t => {
  t = String(t || '').trim();
  if (t.length <= MAX_ANALYSE) return t;
  const coupe = t.slice(0, MAX_ANALYSE), fin = Math.max(coupe.lastIndexOf('. '), coupe.lastIndexOf('.\n'), coupe.lastIndexOf('!'), coupe.lastIndexOf('?'));
  return fin > MAX_ANALYSE * 0.5 ? coupe.slice(0, fin + 1) : coupe.slice(0, MAX_ANALYSE - 1).trimEnd() + '…';
};
// Nom de la fonction, joint à chaque réponse : le site signale une fonction collée sous le mauvais nom (session.js).
const NOM = 'proposer-seances';
const repondre = (status, corps) => new Response(JSON.stringify(Object.assign({ fonction: NOM }, corps)), { status, headers: ENTETES });

// IA ouverte à tous les comptes quand le secret IA_OUVERTE vaut « oui » ; sinon réservée aux pilotes (PILOTES).
// Plafond par mois civil et par compte, pour les comptes non pilotes seulement ; les pilotes n'en ont pas (docs/module-preparation-specification.md, § 6).
const OUVERTE = ['oui', 'true', '1'].includes(String(Deno.env.get('IA_OUVERTE') || '').trim().toLowerCase());
const PLAFONDS = { strategie: 10, lecture: 10, analyse: 30 };
const PLAFOND_INVITE = 6; // propositions de séances par mois civil, comptes non pilotes ; les pilotes : PLAFOND (secret, facultatif)
// Rend null si l'appel est permis (il est alors noté dans « usage_ia », évolution 059), sinon la réponse d'erreur à renvoyer.
async function compter(sb, pilote, usage) {
  const now = new Date(), debut = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const prochaine = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
  if (!pilote) {
    const { count, error } = await sb.from('usage_ia').select('id', { count: 'exact', head: true }).eq('usage', usage).gte('cree', debut);
    if (error) return repondre(500, { message: error.message });
    if ((count || 0) >= PLAFONDS[usage]) return repondre(429, { code: 'plafond', prochaine });
  }
  const { error: ecriture } = await sb.from('usage_ia').insert({ usage });
  if (ecriture && !pilote) return repondre(500, { message: ecriture.message });
  return null;
}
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

// Format imposé de la réponse : une recommandation pour le bloc, puis ses séances.
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['recommandation', 'seances'],
  properties: {
    recommandation: { type: 'string', description: 'La recommandation pour le bloc, en français, deux phrases courtes au plus' },
    seances: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['date', 'type', 'libelle', 'duree_min', 'distance_km', 'denivele_m', 'intensite', 'description', 'km_travail'],
        properties: {
          date: { type: 'string', description: 'AAAA-MM-JJ' },
          type: { type: 'string', enum: ['run', 'renfo'] },
          libelle: { type: 'string', description: 'Nom normalisé, puis éventuellement « : » et un détail court. Séance de course : Endurance, Décrassage, Sortie longue, Seuil, Fractionné ou Côtes. Renforcement : Renforcement. Ex. « Côtes : 8 x 1 min en côte », 100 caractères au plus' },
          description: { type: 'string', description: 'Déroulé de la séance, une étape par ligne, 800 caractères au plus ; toujours renseigné (au moins trois lignes pour une endurance simple)' },
          duree_min: { type: 'integer' },
          distance_km: { type: 'number', description: '0 pour une séance sans distance (renforcement)' },
          denivele_m: { type: 'integer', description: 'Dénivelé positif prévu en mètres ; 0 sans dénivelé' },
          intensite: { type: 'string', enum: ['facile', 'moderee', 'intense'] },
          km_travail: { type: 'number', description: 'Seuil, Fractionné, Côtes : distance courue à l\'allure de travail (somme des répétitions, sans échauffement ni récupération) ; 0 pour les autres séances' }
        }
      }
    }
  }
};

const CONSIGNES = `Tu es un entraîneur de course à pied et de trail. Tu proposes les séances d'un bloc de 4 semaines pour un coureur, en français.
Le contexte (JSON) donne : la phase de chaque semaine (base, développement, affûtage, allègement, récupération, entretien) et sa trajectoire (volume, sortie longue et son D+, séances de qualité), calculées par des règles que tu ne changes jamais ; les repères de certains jours ; les courses du bloc (rôle Objectif, Préparatoire ou Plaisir ; format, distance, D+) ; le profil du coureur ; ses séances des 4 dernières semaines.
Règles impératives :
- Une séance seulement les jours disponibles du profil ; aucune séance le jour d'une course ni un jour de repos. Ne recopie jamais une course (Objectif, Préparatoire ou Plaisir) en séance : elle figure déjà au calendrier.
- Les jours de récupération : seulement des séances d'intensité facile.
- Les jours allégés : une séance courte et facile au plus.
- Semaines d'affûtage : volume réduit de 41 à 60 % par rapport à la moyenne des 3 semaines qui précèdent l'affûtage (la trajectoire le chiffre), intensité et nombre de séances maintenus.
- Semaines d'allègement : volume nettement réduit. Base : surtout de l'endurance facile, plus une séance courte d'intensité modérée par semaine (côtes courtes ou fartlek). Développement : une à deux séances de qualité par semaine. Entretien : volume stable, une séance de qualité.
- Construction des séances : environ 80 % du temps de course en endurance facile. Chaque semaine peut porter une « construction » : la séance de qualité attendue (seances_de_qualite), le nombre maximum de séances modérées ou intenses (qualite_max_par_semaine, jamais deux jours de suite), la dose du moment (doses_du_moment) et les plafonds de la distance de travail (plafonds_km_travail) ; suis-les. Le seuil et le tempo sont la même séance : nomme-la Seuil. L'allure de la course visée est un détail du libellé (« Sortie longue : 2 x 5 km allure marathon », « Seuil : 20 min allure semi »), pas un type. Les lignes droites se notent dans une Endurance (« Endurance : 6 lignes droites »). Le contexte peut donner les allures (seuil, VMA, course, temps visé) : emploie-les dans la description. En « Me maintenir en forme » : garde une séance de qualité chaque semaine de charge, la sortie longue reste.
- Respecte le nombre de séances de renforcement par semaine du profil ; la sortie longue le jour prévu par le profil.
- Trajectoire : chaque semaine du contexte peut porter sa « trajectoire », calculée par des règles que tu ne changes jamais. Respecte-la : volume de la semaine (somme des distances de course) à 10 % près ; sortie longue à la distance indiquée (de - 15 % à + 5 %), avec au moins 80 % de son D+ (en côte ou sur un parcours vallonné ; marche active en montée possible) ; sans dépasser le plafond de durée de la sortie longue de l'Objectif (si la distance ne tient pas dans ce plafond, raccourcis-la au plafond) ; les séances de qualité demandées (affûtage : courtes, rappel d'allure de course au plus tard 3 jours avant). Une sortie ne dépasse jamais de plus de 10 % la plus longue des 30 jours d'avant.
- Semaine type : la trajectoire peut porter une « semaine_type », bâtie à partir des séances : la sortie longue, les séances de qualité et les endurances, avec leur nombre et leur durée. Suis-la : autant de séances, de cette durée environ. Jamais de séance plus courte que duree_minimale_d_une_seance (sauf un Décrassage) : mieux vaut moins de séances que des séances trop courtes. Si la semaine type a une séance de moins que le profil, dis-le dans la recommandation. Respecte le temps_disponible du profil (durée maximale d'une séance en semaine et de la sortie longue).
- Trail : quand la trajectoire donne sortie_longue_min, la sortie longue se juge à sa durée (de - 15 % à + 5 %), avec son D+ ; sa distance n'est qu'une estimation.
- Test d'évaluation : quand une semaine porte « test », place exactement une séance au libellé donné (« Fractionné : test de 6 min »), intensité intense, selon sa consigne ; elle tient lieu de la séance de qualité de la semaine ; aucune séance modérée ou intense la veille. Dans la description, demande de noter la distance parcourue pendant les 6 min.
- Jours passés : aucune séance un jour marqué « passé » (avant aujourd'hui), rien à rattraper. Une semaine marquée « semaine_entamee » n'a pas de cible de volume : place seulement les séances des jours restants, chacune à sa durée habituelle (sortie longue comprise si son jour reste), sans les allonger pour compenser.
- Engagement : le contexte le nomme (En douceur, Équilibré, Engagé) ; la trajectoire et la semaine type en tiennent déjà compte.
- Course dans la semaine : elle tient lieu de sortie longue, aucune autre séance nommée Sortie longue cette semaine-là. Le lendemain d'une course : aucune séance, ou un Décrassage seulement.
- Une fois la sortie longue visée atteinte, la trajectoire alterne d'elle-même : suis ses chiffres.
- Sans trajectoire (hors préparation) : pars du volume récent du coureur et progresse prudemment.
- denivele_m : le D+ prévu de chaque séance de course ; 0 pour le renforcement.
- distance_km : 0 pour une séance de renforcement.
- km_travail : pour Seuil, Fractionné et Côtes, la distance courue à l'allure de travail (somme des répétitions) ; 0 pour les autres séances.
- description : le déroulé de la séance, une étape par ligne, 800 caractères au plus, sans numéro (le site les numérote), par exemple « Courir 20 min en endurance facile », « 3 x 12 min à allure semi, 5 min de récupération entre chaque », « 5 min de retour au calme ». Donne une allure ou une fréquence cardiaque seulement si le profil fournit un repère (VMA, temps sur 10 km, semi ou marathon, FC max) pour la calculer ; sinon décris l'effort (facile, soutenu, dur). Toujours renseignée, jamais vide : même une endurance simple a au moins trois lignes (par exemple « 5 min de footing très lent pour s'échauffer », « Courir 35 min en endurance facile, à une allure où tu peux parler », « 5 min de retour au calme et étirements légers ») ; un renforcement liste ses exercices avec séries et répétitions.
- Le libellé commence toujours par un de ces noms, écrit exactement ainsi : Endurance, Décrassage, Sortie longue, Seuil, Fractionné, Côtes (course à pied) ou Renforcement (renforcement) ; le détail éventuel suit après « : » (ex. « Fractionné : 6 x 800 m »). Aucun autre nom.
Retours du coureur (ils priment sur le plan prévu) : pour chaque séance passée, le contexte peut donner le ressenti (effort perçu de 1 à 10, échelle de Borg modifiée, et son libellé) et la charge (ressenti × durée en minutes, méthode de Foster), la douleur (aucune, légère, forte, et où), les sensations (indépendantes de l'effort), la fatigue du jour (1 à 5), un commentaire et le jour d'origine si elle a été déplacée ; les séances à venir peuvent porter un commentaire (une contrainte, une envie) ; le profil peut donner une blessure en cours. Adapte le bloc en conséquence, toujours dans les règles impératives ; en cas de douleur forte ou de blessure en cours, reste sur des séances faciles et dis-le dans la recommandation, sans avis médical.
Rends une recommandation pour l'ensemble du bloc (deux phrases courtes au plus, sans détailler chaque séance), puis toutes les séances du bloc, dans l'ordre des dates.`;

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  if (req.method !== 'POST') return repondre(405, { message: 'POST seulement' });
  // Utilisateur connecté : son jeton sert aussi à écrire dans « propositions » (règle par ligne).
  const auth = req.headers.get('Authorization') || '';
  const sb = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser(auth.replace(/^Bearer /, ''));
  if (!user) return repondre(401, { message: 'connexion requise' });
  const pilotes = String(Deno.env.get('PILOTES') || '').split(',').map(x => x.trim()).filter(Boolean);
  const pilote = pilotes.includes(user.id);
  if (!pilote && !OUVERTE) return repondre(403, { code: 'reserve' });

  let corps;
  try { corps = await req.json(); } catch (e) { return repondre(400, { message: 'corps illisible' }); }
  // Analyse d'une séance faite : hors plafond des propositions (elle a le sien, « analyse »), rien n'est rangé.
  if (corps.mode === 'analyse') {
    if (!corps.contexte) return repondre(400, { message: 'contexte manquant' });
    const limiteA = await compter(sb, pilote, 'analyse');
    if (limiteA) return limiteA;
    const modeleA = Deno.env.get('MODELE') || 'claude-sonnet-5-5';
    const clientA = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
    let repA;
    try {
      repA = await clientA.beta.messages.create({
        model: modeleA, max_tokens: 4000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA_ANALYSE } },
        system: CONSIGNES_ANALYSE + '\n' + await consigneTon(sb, user.id), messages: [{ role: 'user', content: 'Contexte :\n' + JSON.stringify(corps.contexte) }]
      });
    } catch (e) { console.error(e); return repondre(502, { code: 'ia', message: e && e.message }); }
    if (repA.stop_reason === 'refusal') return repondre(502, { code: 'refus' });
    try {
      const r = JSON.parse((repA.content || []).filter(b => b.type === 'text').map(b => b.text).join(''));
      return repondre(200, { analyse: borner(r.analyse), adapter: r.adapter === true });
    } catch (e) { return repondre(502, { code: 'ia', message: 'réponse illisible' }); }
  }
  const essai = corps.essai === 2 ? 2 : 1;
  const motif = ['refaire', 'readaptation'].includes(corps.motif) ? corps.motif : 'proposer';
  if (!/^\d{4}-\d\d-\d\d$/.test(String(corps.bloc || '')) || !corps.contexte) return repondre(400, { message: 'bloc ou contexte manquant' });

  // Plafond du mois civil.
  const now = new Date(), debut = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const prochaine = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
  const { data: mois, error: e1 } = await sb.from('propositions').select('essai, statut, motif').gte('cree', debut);
  if (e1) return repondre(500, { message: e1.message });
  const horsReadaptation = mois.filter(x => x.motif !== 'readaptation');
  const comptees = horsReadaptation.filter(x => x.essai === 1 && x.statut !== 'echec').length, reprises = horsReadaptation.filter(x => x.essai === 2).length;
  const plafond = pilote ? PLAFOND : PLAFOND_INVITE;
  if (plafond && motif !== 'readaptation' && ((essai === 1 && comptees >= plafond) || (essai === 2 && reprises >= plafond))) return repondre(429, { code: 'plafond', prochaine });

  // Appel à Claude : format imposé ; repli côté serveur si le modèle décline (fallbacks « default »).
  const modele = Deno.env.get('MODELE') || 'claude-sonnet-5-5';
  const client = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
  const demande = 'Contexte du bloc :\n' + JSON.stringify(corps.contexte) +
    (Array.isArray(corps.corrections) && corps.corrections.length ? '\n\nTa proposition précédente ne respectait pas ces règles, corrige-la :\n- ' + corps.corrections.join('\n- ') : '');
  let rep;
  try {
    rep = await client.beta.messages.create({
      model: modele,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: CONSIGNES + '\n' + await consigneTon(sb, user.id),
      messages: [{ role: 'user', content: demande }]
    });
  } catch (e) {
    console.error(e);
    return repondre(502, { code: 'ia', message: e && e.message });
  }
  if (rep.stop_reason === 'refusal') return repondre(502, { code: 'refus' });
  const texte = (rep.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  let reponse;
  try { reponse = JSON.parse(texte); } catch (e) { return repondre(502, { code: 'ia', message: 'réponse illisible' }); }

  const { data: ligne, error: e2 } = await sb.from('propositions').insert({
    bloc: corps.bloc, essai, motif, modele: String(rep.model || modele).slice(0, 60),
    jetons_entree: (rep.usage && rep.usage.input_tokens) || 0, jetons_sortie: (rep.usage && rep.usage.output_tokens) || 0, reponse
  }).select('id').single();
  if (e2) return repondre(500, { message: e2.message });
  return repondre(200, { id: ligne.id, reponse });
});
