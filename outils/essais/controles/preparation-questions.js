// Contrôles du banc d'essai (voir ../essais.js) : questions sur l'analyse d'une séance (spécification Préparation, § 5.5, 63 à 69, et § 10).
const { PARIS, jeuObjectif, ouvrir, rejouer, pause, egal } = require('../commun');

const ANALYSE = 'Durée et distance conformes au prévu. L\'effort est plus haut que prévu.', SUGG = ['Ai-je couru trop vite ?', 'Comment bien récupérer ?', 'Que changer la prochaine fois ?'];
const echange = (question, reponse) => ({ question, reponse, le: '2026-10-20T08:00:00Z' });

module.exports = {
  // La fenêtre d'une séance et la feuille de l'analyse : trois questions, une réponse à la fois, au téléphone.
  async questionsSeance(nav, db0) {
    const pb = [], { db } = jeuObjectif(db0), moi = db.profils[0].id;
    // o : colonnes de la séance ; d.repondre(corps) : la réponse de la fonction ; à défaut, elle range l'échange comme la vraie.
    const jeu = (o = {}) => {
      const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.demandes = []; d.propositions = [];
      d.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', jours_course: [2, 4, 6], nb_sorties: 3, jour_long: 6 }];
      d.seances = [Object.assign({ id: 'se-q', utilisateur: moi, date: '2026-10-20', type: 'run', libelle: 'Endurance', faite: true, ressenti: 7, sensations: 3, douleur: 'aucune', commentaire: 'Dur sur la fin', origine: 'saisie', etat: 'acceptee', course: null,
        duree_s: 3000, distance_km: 8, duree_reelle_s: 3000, distance_reelle_km: 8, analyse_ia: ANALYSE, questions_suggerees: SUGG, questions_ia: null }, o)];
      Object.keys(d.seances[0]).forEach(k => { if (d.seances[0][k] === undefined) delete d.seances[0][k]; });
      d.relais = corps => {
        d.demandes.push(corps);
        if (d.repondre) return d.repondre(corps);
        if (corps.mode === 'analyse') return { status: 200, body: { analyse: 'Séance bien menée.', adapter: true, questions: SUGG } };
        const s = d.seances.find(x => x.id === corps.seance);
        s.questions_ia = (s.questions_ia || []).concat([echange(corps.question, 'Réponse à : ' + corps.question)]);
        return { status: 200, attente: 250, body: { questions: s.questions_ia, adapter: false } };
      };
      return d;
    };
    const etat = p => p.evaluate(() => { const z = document.querySelector('.cal-questions'); if (!z) return null; const t = z.querySelector('textarea'), b = z.querySelector('[data-demander]'), r = z.querySelector('.cal-questions-reste');
      return { reste: r ? r.textContent : null, questions: [...z.querySelectorAll('.cal-question')].map(x => [x.querySelector('summary').textContent, x.open]), suggestions: [...z.querySelectorAll('[data-suggestion]')].map(x => [x.textContent, x.getAttribute('aria-pressed') === 'true']),
        champ: t ? t.value : null, compteur: t ? z.querySelector('.cal-compteur').textContent : null, demander: b ? !b.disabled : null, message: (z.querySelector('.cal-msg') || {}).textContent || '' }; });
    const lire = async p => JSON.parse(JSON.stringify(await etat(p)).replace(/\\u00a0|\u00a0|\u202f/g, ' '));
    const ouvre = async p => { await p.click('[data-edit="se-q"]'); await p.waitForSelector('.cal-seance .cal-lire'); };
    const fini = (p, n) => p.waitForFunction(k => document.querySelectorAll('.cal-question').length === k && !document.querySelector('.cal-questions .mrt-patience-bloc'), n);
    const TEL = Object.assign({ mobile: true }, PARIS);

    // 1. Trois questions de suite : une suggestion, une question libre, une autre suggestion.
    let d = jeu(), { p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 390, d, {}, TEL);
    await ouvre(p);
    pb.push(egal({ reste: '3 questions possibles', questions: [], suggestions: SUGG.map(q => [q, false]), champ: '', compteur: '0/200', demander: false, message: '' }, await lire(p), 'séance analysée : trois questions possibles, trois suggestions, champ vide, « Demander » inactif'));
    await p.click('[data-suggestion]');
    let e = await lire(p);
    pb.push(egal([SUGG[0], '23/200', true, true], [e.champ, e.compteur, e.demander, e.suggestions[0][1]], 'suggestion touchée : elle remplit le champ, rien ne part'));
    await p.click('[data-suggestion]'); e = await lire(p);
    pb.push(egal(['', false, false, 0], [e.champ, e.demander, e.suggestions[0][1], d.demandes.length], 'suggestion touchée deux fois : le champ se vide'));
    await p.click('[data-suggestion]'); await p.click('[data-demander]');
    await p.waitForSelector('.cal-questions .mrt-patience-bloc');
    pb.push(egal([SUGG[0], 'Réponse avec l\'IA…', 0, 'Encore 2'], await p.evaluate(() => { const z = document.querySelector('.cal-questions'); return [z.querySelector('.cal-question-posee').textContent, z.querySelector('.mrt-patience-bloc p').textContent, z.querySelectorAll('textarea').length, z.querySelector('.cal-questions-reste').textContent]; }), 'pendant la réponse : la question, l\'attente commune, plus de champ'));
    await fini(p, 1); e = await lire(p);
    pb.push(egal({ reste: 'Encore 2', questions: [[SUGG[0], true]], suggestions: SUGG.slice(1).map(q => [q, false]), champ: '', compteur: '0/200', demander: false, message: '' }, e, 'première réponse : ouverte, « Encore 2 », sa suggestion retirée'));
    const c = d.demandes[0];
    pb.push(egal(['question', 'se-q', SUGG[0], 7, 'Dur sur la fin', undefined], [c.mode, c.seance, c.question, c.contexte.seance.ressenti_sur_10, c.contexte.seance.commentaire, c.analyse], 'envoi : la séance, la question et le contexte ; l\'analyse et les échanges sont lus par la fonction'));
    await p.fill('.cal-questions textarea', '  Pourquoi j\'ai ralenti ?  '); await p.click('[data-demander]'); await fini(p, 2); e = await lire(p);
    pb.push(egal(['Encore 1', [[SUGG[0], false], ['Pourquoi j\'ai ralenti ?', true]]], [e.reste, e.questions], 'deuxième réponse : la première se replie, la dernière est ouverte'));
    await p.click('.cal-question:first-of-type > summary'); await pause(); await pause();
    pb.push(egal([true, true], (await lire(p)).questions.map(x => x[1]), 'toucher une question repliée ouvre sa réponse'));
    await p.click('[data-suggestion]'); await p.click('[data-demander]'); await fini(p, 3); e = await lire(p);
    pb.push(egal([null, 3, null, []], [e.reste, e.questions.length, e.champ, e.suggestions], 'troisième réponse : plus de compteur, ni suggestion, ni champ'));
    pb.push(egal(true, await p.evaluate(() => document.documentElement.scrollWidth <= 390 && document.querySelector('.cal-panneau').scrollWidth <= document.querySelector('.cal-panneau').clientWidth), 'téléphone : rien ne dépasse'));
    // Fermer ne demande rien (une question n'est pas une modification) ; rouverte, la séance garde ses trois échanges.
    await p.click('.cal-barre [data-act="annuler"]'); await p.waitForSelector('.cal-seance', { state: 'detached' });
    await ouvre(p); e = await lire(p);
    pb.push(egal([0, [false, false, true]], [await p.locator('.mrt-dialogue').count(), e.questions.map(x => x[1])], 'séance fermée sans question d\'abandon ; rouverte : les trois échanges, le dernier ouvert'));
    await p.click('[data-act="modifier"]');
    pb.push(egal(false, await p.isVisible('.cal-questions'), 'en saisie : les questions ne s\'affichent pas'));
    pb.push(egal([], erreurs, 'questions : erreurs JavaScript')); await ctx.close();

    // 2. Une panne ne prend aucune question ; l'IA du mois épuisée se dit ; une réponse peut proposer d'adapter le plan.
    d = jeu(); d.repondre = () => ({ status: 502, body: { code: 'ia' } });
    ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 390, d, {}, TEL)); await ouvre(p);
    await p.fill('.cal-questions textarea', 'Et demain ?'); await p.click('[data-demander]'); await p.waitForFunction(() => (document.querySelector('.cal-questions .cal-msg') || {}).textContent); e = await lire(p);
    pb.push(egal(['3 questions possibles', 'Et demain ?', true, 'Réponse impossible pour l\'instant, réessaie plus tard.'], [e.reste, e.champ, e.demander, e.message], 'panne : la question reste dans le champ, aucune n\'est décomptée'));
    d.repondre = () => ({ status: 429, body: { code: 'plafond', prochaine: '2026-11-01' } });
    await p.click('[data-demander]'); await p.waitForFunction(() => /épuisée/.test((document.querySelector('.cal-questions .cal-msg') || {}).textContent || '')); e = await lire(p);
    pb.push(egal(['Ton IA du mois est épuisée, elle revient le 1er nov.', 'Et demain ?', '3 questions possibles'], [e.message, e.champ, e.reste], 'IA du mois épuisée entre-temps : la date de son retour, la question gardée'));
    d.repondre = x => ({ status: 200, body: { questions: [echange(x.question, 'Lève le pied.')], adapter: true } });
    await p.click('[data-demander]'); await fini(p, 1);
    pb.push(egal([1, 'Adapter mon plan avec l\'IA'], [await p.locator('.cal-questions-adapter .is-principal').count(), await p.textContent('.cal-questions-adapter')], 'réponse qui le justifie : « Adapter mon plan avec l\'IA »'));
    // Trois questions déjà posées depuis une autre page : elles s'affichent, sans message.
    d.repondre = () => ({ status: 429, body: { code: 'questions', questions: [echange('A ?', 'a'), echange('B ?', 'b'), echange('C ?', 'c')] } });
    await p.fill('.cal-questions textarea', 'Une de trop ?'); await p.click('[data-demander]'); await fini(p, 3); e = await lire(p);
    pb.push(egal([['A ?', 'B ?', 'C ?'], null, ''], [e.questions.map(x => x[0]), e.champ, e.message], 'trois questions déjà posées ailleurs : elles s\'affichent, plus de champ'));
    pb.push(egal([], erreurs, 'panne et IA épuisée : erreurs JavaScript')); await ctx.close();
    // Jauge déjà à 100 % à l'ouverture : « Demander » grisé, sans effet, le rappel dessous ; les réponses se relisent.
    d = jeu({ questions_ia: [echange('A ?', 'a')] }); d.utilisationIA = { budget: true, part: 1.02, detail: [{ usage: 'analyse', part: 1.02 }], pilote: false, prochaine: '2026-11-01', epuise: true, plan: false };
    ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 390, d, {}, TEL)); await ouvre(p); await p.waitForSelector('.cal-questions .mrt-ia-rappel');
    await p.fill('.cal-questions textarea', 'Et demain ?'); await p.click('[data-demander]', { force: true }); await pause(); e = await lire(p);
    pb.push(egal([0, 'true', 'Ton IA du mois est épuisée, elle revient le 1er nov.', [['A ?', true]]], [d.demandes.length, await p.getAttribute('[data-demander]', 'aria-disabled'), (await p.textContent('.cal-questions .mrt-ia-rappel')).replace(/[\u00a0\u202f]/g, ' '), e.questions], 'jauge à 100 % : « Demander » grisé et sans effet, le rappel dessous'));
    pb.push(egal([], erreurs, 'jauge à 100 % : erreurs JavaScript')); await ctx.close();

    // 3. L'analyse qui vient d'être écrite : le bloc est entre l'analyse et « Adapter mon plan », ses suggestions rangées sur la séance.
    d = jeu({ faite: false, ressenti: null, sensations: null, douleur: null, commentaire: null, analyse_ia: null, questions_suggerees: null, duree_reelle_s: null, distance_reelle_km: null });
    ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 390, d, {}, TEL)); await ouvre(p);
    pb.push(egal(null, await etat(p), 'séance à faire : pas de question'));
    await p.click('[data-act="marquer"]'); await p.waitForSelector('.cal-feuille-retour form');
    await p.evaluate(() => { const r = document.querySelector('.cal-feuille-retour [name="ressenti"]'); r.value = '7'; r.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.click('.cal-feuille-retour button[type="submit"]'); await p.click('[data-analyser]'); await p.waitForSelector('.cal-analyse .cal-questions');
    for (let k = 0; k < 20 && !d.seances[0].questions_suggerees; k++) await pause();
    pb.push(egal([['H3', 'P', 'SECTION', 'DIV'], 'Séance bien menée.', SUGG, 1], [await p.evaluate(() => [...document.querySelector('.cal-analyse').children].map(x => x.tagName)), d.seances[0].analyse_ia, d.seances[0].questions_suggerees, await p.locator('.is-principal').filter({ visible: true }).count()], 'analyse écrite : le bloc juste dessous, les suggestions rangées, « Adapter mon plan » seul bouton principal'));
    await p.click('[data-suggestion]'); await p.click('[data-demander]'); await fini(p, 1);
    await p.click('[data-fermer]'); await p.waitForSelector('.cal-feuille-retour', { state: 'detached' }); await ouvre(p); e = await lire(p);
    pb.push(egal(['Encore 2', [[SUGG[0], true]]], [e.reste, e.questions], 'séance rouverte après la feuille : la question et sa réponse y sont'));
    pb.push(egal([], erreurs, 'feuille : erreurs JavaScript')); await ctx.close();

    // 4. Base sans la colonne (évolution 077 pas passée) : rien. Vélo venu de Strava : les réponses se relisent, sans champ.
    for (const [o, attendu, dit] of [[{ questions_ia: undefined, questions_suggerees: undefined }, null, 'base sans la colonne : pas de bloc'], [{ analyse_ia: null }, null, 'séance faite sans analyse : pas de bloc'],
      [{ type: 'ride', libelle: 'Vélo', realise_provenance: 'connexion', questions_ia: [echange('A ?', 'a')] }, [[['A ?', true]], null, null], 'autre sport de Strava : la réponse se relit, sans champ']]) {
      ({ p, ctx } = await ouvrir(nav, 'calendrier.html', 390, jeu(o), {}, TEL)); await ouvre(p); e = await etat(p);
      pb.push(egal(attendu, e && [e.questions, e.champ, e.reste], dit)); await ctx.close();
    }
    return pb;
  },

  // La fonction « proposer-seances », mode « question », rejouée dans Node.
  async questionsFonction() {
    const pb = [], CX = { seance: { nom: 'Endurance' } }, PILOTE = { PILOTES: 'u1' }, INVITE = { IA_OUVERTE: 'oui', BUDGET_IA: '2' };
    const essai = async ({ seance = {}, env = PILOTE, usage = [], rendre = { reponse: 'Oui, un peu.', adapter: false }, corps = {} } = {}) => {
      const tables = { seances: [Object.assign({ id: 'se-q', analyse_ia: ANALYSE, questions_ia: null }, seance)], usage_ia: usage, preferences: [] }, demandes = [];
      const appel = rejouer('proposer-seances', tables, null, d => { demandes.push(d); if (rendre === 'panne') throw new Error('panne'); return { model: 'claude-sonnet-5-5', usage: { input_tokens: 5000, output_tokens: 400 }, stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(rendre) }] }; }, env);
      const [statut, r] = await appel(Object.assign({ mode: 'question', seance: 'se-q', question: 'Trop vite ?', contexte: CX }, corps));
      return { statut, r, tables, demandes };
    };
    const erreurs = console.error; console.error = () => {}; // panne de l'IA écrite dans les Logs : attendue ici
    try {
      let x = await essai({ seance: { questions_ia: [echange('Avant ?', 'Déjà dit.')] } });
      const envoi = x.demandes[0].messages[0].content;
      pb.push(egal([200, ['Avant ?', 'Trop vite ?'], ['Avant ?', 'Trop vite ?'], false, [['analyse', 0.014]]], [x.statut, x.r.questions.map(q => q.question), x.tables.seances[0].questions_ia.map(q => q.question), x.r.adapter, x.tables.usage_ia.map(u => [u.usage, u.cout])], 'question : réponse rendue et rangée après la précédente, notée à son coût avec les analyses'));
      pb.push(egal([true, true, true], [envoi.includes(ANALYSE), envoi.includes('Déjà dit.'), envoi.endsWith('"Trop vite ?"')], 'envoi à l\'IA : l\'analyse, les échanges d\'avant, puis la question'));
      x = await essai({ seance: { questions_ia: ['a', 'b', 'c'].map(q => echange(q, q)) } });
      pb.push(egal([429, 'questions', 3, 0], [x.statut, x.r.code, x.r.questions.length, x.demandes.length], 'quatrième question : refusée, aucun appel à l\'IA'));
      x = await essai({ seance: { analyse_ia: null } }); pb.push(egal([404, 0], [x.statut, x.demandes.length], 'séance sans analyse : refusée'));
      x = await essai({ corps: { seance: 'autre' } }); pb.push(egal([404, 0], [x.statut, x.demandes.length], 'séance inconnue (ou d\'un autre compte) : refusée'));
      x = await essai({ corps: { question: '   ' } }); pb.push(egal([400, 0], [x.statut, x.demandes.length], 'question vide : refusée'));
      x = await essai({ rendre: 'panne' }); pb.push(egal([502, null, 0], [x.statut, x.tables.seances[0].questions_ia, x.tables.usage_ia.length], 'panne de l\'IA : aucune question décomptée, rien dans la jauge'));
      x = await essai({ rendre: { reponse: 'Une phrase de quarante caractères tout net. '.repeat(20), adapter: true } });
      pb.push(egal([true, true, true], [x.r.questions[0].reponse.length <= 600, x.r.questions[0].reponse.endsWith('net.'), x.r.adapter], 'réponse trop longue : coupée à la dernière phrase, 600 caractères au plus'));
      const note = c => [{ usage: 'plan', cout: c }];
      x = await essai({ env: INVITE, usage: note(2) }); pb.push(egal([429, 'plafond', 0], [x.statut, x.r.code, x.demandes.length], 'jauge du mois à 100 % : refusée, aucun appel à l\'IA'));
      x = await essai({ env: INVITE, usage: note(1.99) }); pb.push(egal([200, 2], [x.statut, x.tables.usage_ia.length], 'jauge sous 100 % : permise, et elle y compte'));
      x = await essai({ env: Object.assign({ BUDGET_IA: '2' }, PILOTE), usage: note(3) }); pb.push(egal(200, x.statut, 'pilote : jamais arrêté'));
      x = await essai({ env: {} }); pb.push(egal([403, 'reserve'], [x.statut, x.r.code], 'IA fermée, compte non pilote : réservé'));
      x = await essai({ corps: { mode: 'analyse' }, rendre: { analyse: 'Bien.', adapter: false, questions: ['Un ?', 'Deux ?', 'x'.repeat(90), 'Trois ?', 'Quatre ?'] } });
      pb.push(egal([200, 'Bien.', ['Un ?', 'Deux ?', 'Trois ?']], [x.statut, x.r.analyse, x.r.questions], 'analyse : trois questions suggérées au plus, les trop longues écartées'));
    } finally { console.error = erreurs; }
    return pb;
  }
};
