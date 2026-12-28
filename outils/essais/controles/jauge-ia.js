// Contrôles du banc d'essai (voir ../essais.js) : utilisation de l'IA, la jauge du mois (module-preferences-specification.md, § 6 bis) ; réponses de l'IA simulées.
const { fs, path, DOSSIER, ouvrir, ouvrirParcours, jeuObjectif, PARIS, egal } = require('../commun');
const FONCTIONS = ['proposer-seances', 'proposer-strategie', 'lire-page-course', 'analyser-stats'];
const source = f => fs.readFileSync(path.resolve(DOSSIER, '../../supabase/functions/' + f + '/index.ts'), 'utf8');

// Une fonction de l'IA rejouée dans Node, au 20 octobre 2026. o : { env (secrets), usage (lignes de « usage_ia » du mois), blessure, sansBase (évolution 076
// pas passée), reponse(params) (ce que rend l'IA) } ; rend appel(corps) → [statut, réponse] ; o.demandes : les appels à l'IA ; o.usage : le journal.
function rejouerIA(nom, o) {
  const code = source(nom).replace(/^import .*$/gm, '');
  o.usage = o.usage || []; o.demandes = [];
  const ecrire = (table, l) => { if (table === 'usage_ia') { if (o.sansBase) return { data: null, error: { message: 'colonne absente' } }; o.usage.push(l); } return { data: { id: 'x', cree: '2026-10-20T08:00:00Z' }, error: null }; };
  const sb = {
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    rpc: async f => { if (f !== 'utilisation_ia' || o.sansBase) return { data: null, error: { message: 'fonction absente' } };
      const parUsage = {}; o.usage.forEach(l => { const x = parUsage[l.usage] = parUsage[l.usage] || { usage: l.usage, cout: 0, appels: 0, reprises: 0 }; if (l.compte === false) x.reprises++; else { x.appels++; x.cout += l.cout; } });
      return { data: Object.values(parUsage).map(x => Object.assign(x, { cout: x.cout.toFixed(6) })), error: null }; },
    from: table => { let r = { data: null, error: null }; const q = { select: () => q, eq: () => q, single: () => q, insert: l => { r = ecrire(table, l); return q; },
      maybeSingle: () => { r = { data: table === 'profil_entrainement' ? { blessure: o.blessure || null } : null, error: null }; return q; }, then: (ok, ko) => Promise.resolve(r).then(ok, ko) }; return q; }
  };
  class Anthropic { constructor() { this.beta = { messages: { create: async p => { o.demandes.push(p); return o.reponse(p); } } }; } }
  let traiter = null;
  const Jour = class extends Date { constructor(...a) { super(...(a.length ? a : ['2026-10-20T08:00:00Z'])); } };
  new Function('createClient', 'Anthropic', 'Deno', 'Date', 'console', code)(() => sb, Anthropic, { env: { get: k => (o.env || {})[k] }, serve: f => { traiter = f; } }, Jour, { error: () => {}, warn: () => {}, log: () => {} });
  return async corps => { const r = await traiter(new Request('https://x/', { method: 'POST', headers: { Authorization: 'Bearer x' }, body: JSON.stringify(corps) })); return [r.status, await r.json()]; };
}
const dit = (o, modele, entree, sortie) => () => ({ model: modele, stop_reason: 'end_turn', usage: { input_tokens: entree, output_tokens: sortie }, content: [{ type: 'text', text: JSON.stringify(o) }] });
const PLAN = dit({ recommandation: 'Entretien.', seances: [] }, 'claude-sonnet-5-5', 10000, 3000), CORPS = { bloc: '2026-10-19', essai: 1, contexte: {} };
const OUVERT = { BUDGET_IA: '2', IA_OUVERTE: 'oui', PILOTES: 'u9' }, PILOTE = { BUDGET_IA: '2', PILOTES: 'u9, u1' };
const cout = (usage, c, compte = true) => ({ usage, cout: c, compte });

module.exports = {
  // Les quatre fonctions : un budget commun, chaque réponse notée à son coût, l'arrêt à 100 %, les pilotes jamais arrêtés.
  async jaugeIA() {
    const pb = [];
    const bloc = f => { const t = source(f), a = t.indexOf('// ----- Utilisation de l\'IA : bloc identique'), b = t.indexOf('// ----- fin du bloc commun -----'); return a >= 0 && b > a ? t.slice(a, b) : f; };
    pb.push(egal(1, new Set(FONCTIONS.map(bloc)).size, 'le bloc commun (budget, prix, arrêt, journal) est identique dans les quatre fonctions'));
    pb.push(egal([], FONCTIONS.filter(f => /PLAFOND|MAX_ACTUALISER|INVITE/.test(source(f))), 'plus aucune limite par fonction'));

    // Coût noté : jetons × prix du modèle qui a répondu ; le résumé du mode course compte avec les stratégies.
    const cas = [['proposer-seances', CORPS, PLAN, 'plan', 0.05], ['proposer-seances', { mode: 'analyse', contexte: {} }, dit({ analyse: 'Bien.', adapter: false }, 'claude-sonnet-5-5', 4000, 600), 'analyse', 0.014],
      ['proposer-strategie', { contexte: {} }, dit({ strategie: 'S', boire_manger: 'B' }, 'claude-opus-5-5', 5000, 1000), 'strategie', 0.04],
      ['proposer-strategie', { mode: 'resume', strategie: 'S' }, dit({ troncons: [], eau_ml_h: null, glucides: '', consigne: '' }, 'claude-sonnet-5-5', 1000, 500), 'strategie', 0.007],
      ['lire-page-course', { texte: 'page' }, dit({ parcours: [] }, 'claude-haiku-5-5', 10000, 1000), 'lecture', 0.0015], ['analyser-stats', { contexte: {} }, dit({ analyse: 'Bien.' }, 'modele-inconnu', 1000, 100), 'stats', 0.015]];
    for (const [f, corps, reponse, usage, c] of cas) {
      const o = { env: OUVERT, reponse }, r = await rejouerIA(f, o)(corps);
      pb.push(egal([200, [[usage, c, true]]], [r[0], o.usage.map(l => [l.usage, l.cout, l.compte])], f + ' (' + usage + ') : la réponse notée à son coût'));
      // Une panne ou un refus ne compte pas.
      for (const [nom, rep] of [['panne', () => { throw new Error('panne'); }], ['refus', () => ({ stop_reason: 'refusal', content: [] })], ['illisible', () => ({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: '{' }] })]]) {
        const x = { env: OUVERT, reponse: rep }, y = await rejouerIA(f, x)(corps);
        pb.push(egal([502, 0], [y[0], x.usage.length], f + ' (' + usage + '), ' + nom + ' : rien de compté'));
      }
      // Épuisée : 429 sans appel à l'IA ; un pilote passe toujours.
      const e = { env: OUVERT, reponse, usage: [cout('plan', 1.2), cout('stats', 0.8)] }, z = await rejouerIA(f, e)(corps);
      pb.push(egal([429, 'plafond', '2026-11-01', 0], [z[0], z[1].code, z[1].prochaine, e.demandes.length], f + ' (' + usage + ') : à 100 %, arrêtée, sans appel à l\'IA'));
      const pi = { env: PILOTE, reponse, usage: [cout('plan', 3.74)] }, w = await rejouerIA(f, pi)(corps);
      pb.push(egal([200, 2], [w[0], pi.usage.length], f + ' (' + usage + ') : un pilote dépasse, et sa réponse compte'));
    }

    // Stratégie : le résumé du mode course vient dans la même réponse, avec les mêmes règles et les mêmes bornes que demandé seul (une seule fois compté).
    {
      const T = { du_km: 0, au_km: 2.94, temps_s: 870.4, allure: '5:30/4:50 au plus' }, R = { troncons: Array(17).fill(T), eau_ml_h: 499.6, glucides: 'g'.repeat(80), consigne: 'c'.repeat(80) };
      const rendu = [{ du_km: 0, au_km: 2.9, temps_s: 870, allure: '5:30/4:50 ' }, 15, 500, 60, 60], lu = r => [r.troncons && r.troncons[0], (r.troncons || []).length, r.eau_ml_h, String(r.glucides).length, String(r.consigne).length];
      const a = { env: OUVERT, reponse: dit(Object.assign({ strategie: 'S', boire_manger: 'B' }, R), 'claude-opus-5-5', 5000, 1000) }, b = { env: OUVERT, reponse: dit(R, 'claude-sonnet-5-5', 1000, 500) };
      const [, ra] = await rejouerIA('proposer-strategie', a)({ contexte: {} }), [, rb] = await rejouerIA('proposer-strategie', b)({ mode: 'resume', strategie: 'S' });
      const schema = o => o.demandes[0].output_config.format.schema.properties, regle = o => /Ne calcule rien : reprends les chiffres du texte/.test(JSON.stringify(o.demandes[0].system));
      pb.push(egal([['S', 'B'], rendu, rendu, 1, true, [true, true]], [[ra.strategie, ra.boire_manger], lu(ra), lu(rb), a.usage.length, JSON.stringify(schema(a).troncons) === JSON.stringify(schema(b).troncons), [regle(a), regle(b)]],
        'stratégie : le texte et le résumé du mode course dans une seule réponse, bornés comme le résumé seul, comptés une fois'));
    }

    // Sans budget : réservée aux pilotes, même « ouverte » ; base pas à jour : un pilote continue, un autre compte non.
    const appel = async (o, corps) => { o.reponse = o.reponse || PLAN; const r = await rejouerIA('proposer-seances', o)(corps || CORPS); return [r[0], r[1].code || null]; };
    pb.push(egal([[403, 'reserve'], [200, null], [403, 'reserve']], [await appel({ env: { IA_OUVERTE: 'oui' } }), await appel({ env: { PILOTES: 'u1' } }), await appel({ env: { BUDGET_IA: '2' } })],
      'sans budget réglé, l\'IA reste réservée aux pilotes ; avec un budget mais pas ouverte aussi'));
    pb.push(egal([[200, null], [500, null]], [await appel({ env: PILOTE, sansBase: true }), await appel({ env: OUVERT, sansBase: true })], 'évolution 076 pas passée : un pilote continue, un autre compte est arrêté'));

    // Reprise (essai 2) : notée, pas comptée ; jamais plus de reprises que de premiers essais.
    let o = { env: OUVERT, usage: [cout('plan', 0.05)] };
    const e2 = Object.assign({}, CORPS, { essai: 2 });
    pb.push(egal([[200, null], [['plan', true], ['plan', false]], [429, 'plafond']], [await appel(o, e2), o.usage.map(l => [l.usage, l.compte !== false]), await appel(o, e2)], 'reprise automatique : notée sans compter, une par premier essai'));
    // Au-delà : un plan commencé se termine (125 %), une blessure allège encore le plan (200 %), et lui seul.
    const suite = Object.assign({}, CORPS, { suite: true }), a = c => [cout('plan', c)];
    pb.push(egal([200, 200, 429], [(await appel({ env: OUVERT, usage: a(2.1) }, suite))[0], (await appel({ env: OUVERT, usage: a(2.1) }, e2))[0], (await appel({ env: OUVERT, usage: a(2.5) }, suite))[0]], 'un plan commencé se termine, jusqu\'à 125 %'));
    pb.push(egal([200, 429, 429], [(await appel({ env: OUVERT, blessure: 'tendinite', usage: a(2.6) }))[0], (await appel({ env: OUVERT, blessure: 'tendinite', usage: a(4) }))[0],
      (await appel({ env: OUVERT, blessure: 'tendinite', usage: a(2.6), reponse: dit({ analyse: 'x', adapter: false }, 'm', 1, 1) }, { mode: 'analyse', contexte: {} }))[0]], 'blessure en cours : le plan seul reste possible, jusqu\'à 200 %'));

    // La jauge : des parts, jamais un montant ; aucun appel à l'IA.
    const jauge = async x => { x.reponse = () => { throw new Error('IA appelée'); }; const r = (await rejouerIA('proposer-seances', x)({ mode: 'utilisation' })); return Object.assign({ statut: r[0] }, r[1], r[1].part == null ? {} : { part: Math.round(r[1].part * 1e6) / 1e6 }); };
    const usage = [cout('plan', 0.56), cout('stats', 0.02), cout('strategie', 0.16), cout('plan', 0.3, false)];
    pb.push(egal({ statut: 200, fonction: 'proposer-seances', budget: true, part: 0.37, detail: [{ usage: 'plan', part: 0.28 }, { usage: 'stats', part: 0.01 }, { usage: 'strategie', part: 0.08 }], pilote: false, prochaine: '2026-11-01', epuise: false, plan: true },
      await jauge({ env: OUVERT, usage }), 'jauge : la part du budget, en tout et par usage, sans les reprises'));
    const etat = async x => (r => [r.budget, r.pilote, r.epuise, r.plan])(await jauge(x));
    pb.push(egal([[true, false, true, false], [true, false, true, true], [true, true, false, true], [false, undefined, undefined, undefined], [false, undefined, undefined, undefined]],
      [await etat({ env: OUVERT, usage: a(2) }), await etat({ env: OUVERT, blessure: 'tendinite', usage: a(2) }), await etat({ env: PILOTE, usage: a(3.74) }), await etat({ env: { PILOTES: 'u1' }, usage: a(1) }), await etat({ env: PILOTE, sansBase: true })],
      'jauge épuisée ; épuisée et blessé ; pilote à 187 % ; sans budget ; base pas à jour'));
    return pb;
  },

  // Ce qu'on voit : la rubrique des Réglages, la carte d'En un coup d'œil, les rappels sous les boutons.
  async utilisationIA(nav, db0) {
    const pb = [], { db, id } = jeuObjectif(db0);
    const J = (part, o) => Object.assign({ budget: true, part, pilote: false, prochaine: '2026-11-01', epuise: false, plan: true, detail: [['lecture', 0.004], ['stats', 0.012], ['plan', part - 0.142], ['strategie', 0.08], ['analyse', 0.046]].map(([usage, p]) => ({ usage, part: p })) }, o);
    const copie = (j, f) => { const d = JSON.parse(JSON.stringify(db)); d.persister = true; d.utilisationIA = j; d.lecturesJauge = 0; d.appels = []; d.relais = c => { d.appels.push(c); return { status: 502, body: { code: 'ia' } }; }; if (f) f(d); return d; };
    const net = t => t.replace(/\s+/g, ' ').trim(), texte = async (p, s) => (await p.locator(s).count()) ? net(await p.locator(s).first().innerText()) : null;
    const JAUGES = [['42 %', J(0.42), ['42 %', '42 % en octobre · remise à zéro le 1er nov.', ['Mon plan 28 %', 'Stratégies de course 8 %', 'Analyses et bilans 5 %', 'Mes stats 1 %', 'Fiches remplies < 1 %'], '42%', false], null],
      ['pilote à 187 %', J(1.87, { pilote: true }), ['187 %', '187 % en octobre · remise à zéro le 1er nov.', ['Mon plan 173 %', 'Stratégies de course 8 %', 'Analyses et bilans 5 %', 'Mes stats 1 %', 'Fiches remplies < 1 %'], '100%', true], null],
      ['épuisée', J(1.05, { epuise: true, plan: false }), ['100 %', 'Ton IA du mois est épuisée, elle revient le 1er nov.', ['Mon plan 87 %', 'Stratégies de course 8 %', 'Analyses et bilans 4 %', 'Mes stats 1 %', 'Fiches remplies < 1 %'], '100%', true], 'Ton IA du mois est épuisée, elle revient le 1er nov.'],
      ['début du mois', J(0, { detail: [] }), ['0 %', '0 % en octobre · remise à zéro le 1er nov.', [], '0%', false], null]];
    await Promise.all(JAUGES.map(async ([nom, j, attendu, fin], i) => {
      const l = i % 2 ? 390 : 1200;
      // Réglages, arrivé par l'adresse de la rubrique : elle s'ouvre, la page y descend.
      let o = await ouvrir(nav, 'profil.html#bloc-ia', l, copie(j), {}, PARIS);
      await o.p.waitForSelector('#bloc-ia:not([hidden]) .mrt-jauge');
      const vu = await o.p.evaluate(() => { const r = document.getElementById('bloc-ia'), s = [...r.querySelectorAll('.mrt-jauge > span')], f = e => getComputedStyle(e).backgroundColor, pas = [...r.querySelectorAll('.pref-ia i')];
        return { ouverte: r.querySelector('.pref-tete').getAttribute('aria-expanded'), larg: Math.round(s.reduce((t, x) => t + parseFloat(x.style.width), 0)) + '%', alerte: r.querySelector('.pref-valeur').classList.contains('is-alerte'),
        barres: r.querySelectorAll('.mrt-jauge').length, memes: s.map(f).join() === pas.map(f).join(), distinctes: new Set(s.map(f)).size === s.length, visibles: s.every(x => x.getBoundingClientRect().width >= 3), dedans: !s.length || s[s.length - 1].getBoundingClientRect().right <= r.querySelector('.mrt-jauge').getBoundingClientRect().right + 0.5,
        lignes: [...r.querySelectorAll('.pref-ia li')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), haut: r.getBoundingClientRect().top < innerHeight, dernier: r === r.parentNode.lastElementChild, deborde: document.documentElement.scrollWidth > innerWidth }; });
      pb.push(egal(attendu, [await texte(o.p, '#bloc-ia .pref-valeur'), await texte(o.p, '.pref-ia-phrase'), vu.lignes, vu.larg, vu.alerte], 'Réglages, ' + nom + ' : part, phrase, légende du plus gros au plus petit, barre'));
      pb.push(egal([1, true, true, true, true], [vu.barres, vu.memes, vu.distinctes, vu.visibles, vu.dedans], 'Réglages, ' + nom + ' : une seule barre, un segment par usage, la couleur de sa légende'));
      pb.push(egal(['true', true, true, false], [vu.ouverte, vu.haut, vu.dernier, vu.deborde], 'Réglages, ' + nom + ' : ouverte par son adresse, dernière rubrique, sans débordement'));
      pb.push(egal([], o.erreurs, 'Réglages, ' + nom + ' : erreurs JavaScript')); await o.ctx.close();
      // En un coup d'œil : une ligne sous les cartes, qui mène à la rubrique.
      o = await ouvrir(nav, 'index.html', l, copie(j), {}, PARIS);
      await o.p.waitForSelector('.ac-ia .mrt-jauge');
      pb.push(egal([1, 'Utilisation de l\'IA', attendu[0], fin, 'profil.html#bloc-ia', true], [await o.p.locator('.ac-ia').count(), await texte(o.p, '.ac-ia .ac-titre'), await texte(o.p, '.ac-ia-v'), await texte(o.p, '.ac-ia-fin'), await o.p.getAttribute('.ac-ia-l', 'href'),
        await o.p.evaluate(() => document.querySelector('.ac-ia').getBoundingClientRect().top >= document.querySelector('.ac-rangee').getBoundingClientRect().bottom && document.documentElement.scrollWidth <= innerWidth)], 'En un coup d\'œil, ' + nom + ' : la carte, sous la rangée'));
      pb.push(egal([], o.erreurs, 'En un coup d\'œil, ' + nom + ' : erreurs JavaScript')); await o.ctx.close();
    }));

    // Sans budget réglé : ni rubrique, ni carte, ni rappel ; sur l'espace d'un autre, pas de carte.
    let d = copie({ budget: false }), o = await ouvrir(nav, 'profil.html', 1200, d, {}, PARIS); await o.p.waitForTimeout(300);
    pb.push(egal([1, false], [d.lecturesJauge, await o.p.locator('#bloc-ia').isVisible()], 'sans budget : pas de rubrique')); await o.ctx.close();
    d = copie({ budget: false }); o = await ouvrir(nav, 'index.html', 1200, d, {}, PARIS); await o.p.waitForTimeout(300);
    pb.push(egal([1, 0], [d.lecturesJauge, await o.p.locator('.ac-ia').count()], 'sans budget : pas de carte, une seule lecture')); await o.ctx.close();
    const autre = '00000000-0000-0000-0000-0000000000aa';
    d = copie(J(0.42), x => { x.courses.forEach(c => { c.utilisateur = autre; }); x.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
      x.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false }); });
    o = await ouvrir(nav, 'index.html', 1200, d, { 'mrt-vue': autre }, PARIS); await o.p.waitForSelector('.ac-aujourdhui'); await o.p.waitForTimeout(300);
    pb.push(egal([0, 1], [await o.p.locator('.ac-ia').count(), await o.p.locator('.ac-course').count()], 'espace d\'un autre : pas de carte')); await o.ctx.close();

    // Rappels : rien à 79 % ; dès 80 %, la part ; épuisée, le bouton grisé ne fait rien et dit quand l'IA revient ; un pilote n'est jamais arrêté.
    for (const [part, plus, rappel, arret] of [[0.79, {}, null, false], [0.8, {}, '80 % de ton IA du mois utilisés', false], [1.01, { epuise: true, plan: false }, 'Ton IA du mois est épuisée, elle revient le 1er nov.', true], [1.87, { pilote: true }, '187 % de ton IA du mois utilisés', false]]) {
      d = copie(J(part, plus));
      o = await ouvrirParcours(nav, 'course.html?id=' + id(3), arret ? 390 : 1200, d, {}, PARIS);
      await o.p.waitForSelector('[data-st="proposer"][data-rappel]');
      const grise = await o.p.getAttribute('[data-st="proposer"]', 'aria-disabled'), dit1 = await texte(o.p, '.st-act .mrt-ia-rappel');
      await o.p.locator('[data-st="proposer"]').click({ force: true }); await o.p.waitForTimeout(150);
      pb.push(egal([rappel, arret ? 'true' : null, arret ? 0 : 1], [dit1, grise, d.appels.length], Math.floor(part * 100) + ' % sous « Refaire avec l\'IA » : rappel, bouton, appel'));
      if (arret) pb.push(egal([1, false], [await o.p.locator('[data-st="modifier"], [data-st="ecrire"]').count() ? 1 : 0, await o.p.evaluate(() => document.documentElement.scrollWidth > innerWidth)], 'épuisée : la stratégie s\'écrit toujours à la main'));
      pb.push(egal([], o.erreurs, 'rappel à ' + part + ' : erreurs JavaScript')); await o.ctx.close();
    }
    // Un bouton posé après coup (fiche d'ajout) a son rappel ; épuisée mais blessé : les boutons du plan restent ouverts, eux seuls.
    o = await ouvrir(nav, 'objectif.html', 390, copie(J(0.84)), {}, PARIS);
    await o.p.click('[data-cs="ajouter"]'); await o.p.waitForSelector('.fc-fiche'); await o.p.click('[data-fc="rp-ouvrir"]'); await o.p.waitForSelector('.fc-rp-actions .mrt-ia-rappel');
    pb.push(egal([1, '84 % de ton IA du mois utilisés'], [await o.p.locator('.mrt-ia-rappel').count(), await texte(o.p, '.fc-rp-actions .mrt-ia-rappel')], 'fiche d\'ajout : le rappel sous « Remplir avec l\'IA »')); await o.ctx.close();
    o = await ouvrir(nav, 'nutrition.html', 1200, copie(J(1.02, { epuise: true, plan: true })), {}, PARIS);
    pb.push(egal([null, null, 'true'], await o.p.evaluate(async () => { const z = document.createElement('div'); z.innerHTML = '<p>' + mrtBoutonIA('A', 'data-pp="construire"') + '</p><p>' + mrtBoutonIA('B', 'data-adapter') + '</p><p>' + mrtBoutonIA('C', 'data-maj') + '</p>'; document.body.append(z);
      await new Promise(f => setTimeout(f, 300)); return [...z.querySelectorAll('.mrt-ia')].map(b => b.getAttribute('aria-disabled')); }), 'épuisée avec une blessure : « Construire » et « Adapter mon plan » restent ouverts')); await o.ctx.close();
    return pb;
  }
};
