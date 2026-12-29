// Contrôles du banc d'essai (voir ../essais.js) : le ressenti et le bilan d'une course courue (spécification Objectif, § 3.8, C37 à C42), et ses
// passages gardés depuis le mode course (§ 3.11).
const { path, CAPTURES, DOSSIER, PARIS, jeuObjectif, ouvrir, pause, egal } = require('../commun');
const { relais } = require('../ia-simulee');

const TEL = Object.assign({ mobile: true }, PARIS), net = t => String(t || '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const SUGG = ['Suis-je parti trop vite ?', 'Combien de jours de repos ?', 'Où ai-je perdu du temps ?'];
const BILAN = 'Il t\'a manqué 1 min 40 s.\n\nLe début était trop rapide.';
// Six tronçons, passages visés en secondes ; départ à 9 h.
const T = [[0, 6, 2160], [6, 12, 4500], [12, 18, 6900], [18, 24, 9000]];
const STRATEGIE = 'Stratégie\n' + T.map(([a, b, s], k) => '## ' + (k + 1) + '. Partie · km ' + a + ' à ' + b + '\n- passage visé : ' + Math.floor(s / 3600) + ':' + String(s % 3600 / 60).padStart(2, '0') + ':00').join('\n');
const TOP = Date.parse('2026-10-20T09:00:00+02:00'), touches = (...s) => Object.fromEntries(s.map((x, k) => [k, x]).filter(x => x[1] != null).map(([k, x]) => [k, TOP + x * 1000]));

// « Trail du Lac » le 20 octobre 2026 (aujourd'hui), deux courses courues d'avant ; le relais note les bilans et les questions, et construit le plan.
function jeu(db0, f) {
  const { db, id } = jeuObjectif(db0), d = JSON.parse(JSON.stringify(db)), moi = d.profils[0].id, c = d.courses.find(x => x.id === id(1));
  Object.assign(d, { persister: true, ecritures: [], demandes: [], propositions: [], seances: [] });
  Object.assign(c, { date: '2026-10-20', objectif: 'Sub 02:30:00', strategie: STRATEGIE });
  d.profils[0].fc_repos = 52;
  d.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', fc_max: 186, volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], jours_renfo: [4], nb_sorties: 3, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730, fragiles: 'genou droit' }];
  d.seances = [['2026-09-12', true, 16], ['2026-10-10', true, 12], ['2026-10-15', false, 8], ['2026-06-01', true, 30]].map(([date, faite, km], k) => ({ id: 'se-' + k, utilisateur: moi, date, type: 'run', libelle: 'Endurance', duree_s: km * 360, distance_km: km, denivele_m: 100, intensite: 'facile', faite, origine: 'saisie', etat: 'acceptee' }));
  const plan = relais(d, moi);
  d.relais = corps => {
    if (corps.mode) d.demandes.push(corps);
    if (d.repondre && corps.mode) return d.repondre(corps);
    if (corps.mode === 'bilan') return { status: 200, attente: 200, body: { bilan: BILAN, adapter: d.adapter !== false, questions: SUGG } };
    if (corps.mode === 'question') {
      const l = d.bilans_course.find(x => x.course === corps.course);
      l.questions_ia = (l.questions_ia || []).concat([{ question: corps.question, reponse: 'Oui, au début.', le: '2026-10-20T08:00:00Z' }]);
      return { status: 200, body: { questions: l.questions_ia, adapter: false } };
    }
    return plan(corps);
  };
  if (f) f(d, c);
  return { d, c, id, moi };
}
const courir = (d, c, o) => Object.assign(c, { etat: 'courue', temps: 9100, place: 42, effectif: 310 }, o);
const bloc = p => p.evaluate(() => { const z = document.querySelector('.bc-page'), t = x => (x ? x.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim() : null); if (!z) return null;
  return { ressenti: [...z.querySelectorAll('.bc-ressenti > div')].map(t), commentaire: t(z.querySelector('.bc-commentaire')), bilan: t(z.querySelector('.bc-texte')), questions: [...z.querySelectorAll('.cal-question summary')].map(t), reste: t(z.querySelector('.cal-questions-reste')),
    boutons: [...z.querySelectorAll('button:not(.mrt-pastille):not(.pc-crayon)')].map(t), message: t(z.querySelector('.cal-msg')) || '' }; });
const feuille = p => p.evaluate(() => { const f = document.querySelector('.cal-feuille-retour'), t = x => (x ? x.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim() : null); if (!f) return null;
  return { lib: t(f.querySelector('.fc-libelle')), nom: t(f.querySelector('h2')), zones: [...f.querySelectorAll('.cal-zone-t')].map(t), ok: t(f.querySelector('.cal-analyse-ok')), invite: t(f.querySelector('.cal-analyse-invite')), bilan: t(f.querySelector('.bc-texte')), pied: [...f.querySelectorAll('.mc-pied button')].map(t), message: t(f.querySelector('.cal-msg')) || '' }; });
const effort = (p, n) => p.evaluate(v => { const c = document.querySelector('.cal-feuille-retour .cal-curseur'); c.value = v; c.dispatchEvent(new Event('input', { bubbles: true })); }, n);
const marquer = async (p, c) => { await p.waitForSelector('[data-ob="marquer"]'); await p.click('[data-ob="marquer"]'); await p.fill('#fc-temps', '2:31:40'); await p.click('.fc-plein'); };
const bilans = d => (d.bilans_course || []).map(({ utilisateur, course, ...x }) => x);

module.exports = {
  // « Marquer comme courue » : le ressenti, la proposition, le bilan, une question, « Adapter mon plan » ; « Plus tard ».
  async bilanMarquer(nav, db0) {
    const pb = [];
    let { d, c } = jeu(db0), { p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + c.id, 390, d, { ['mrt-top-' + c.id]: String(TOP), ['mrt-troncons-' + c.id]: JSON.stringify(touches(1980, 4620, 6990, 7000)) }, TEL);
    await marquer(p, c); await p.waitForSelector('.cal-feuille-retour form');
    pb.push(egal({ lib: 'Course enregistrée · 02:31:40', nom: 'Trail du Lac · Le Tour du Lac', zones: ['Ressenti', 'Commentaire'], ok: null, invite: null, bilan: null, pied: ['Enregistrer', 'Plus tard'], message: '' }, await feuille(p), 'marquée courue : la feuille du ressenti, sans réalisé, « Plus tard »'));
    pb.push(egal([1, 0], [await p.locator('.mc-voile').count(), d.demandes.length], 'la page de la course est fermée ; rien n\'est parti à l\'IA'));
    await p.waitForFunction(() => !document.getAnimations().length);
    pb.push(egal(true, await p.evaluate(() => { const r = document.querySelector('.bc-tard').getBoundingClientRect(); return r.bottom <= innerHeight && r.height > 0; }), 'téléphone : « Plus tard » se voit sans défiler'));
    pb.push(egal(true, await p.evaluate(() => { const [a, b] = [...document.querySelectorAll('[data-groupe="douleur"] button')].map(x => x.getBoundingClientRect()); return b.left - a.right > 4; }), 'les pastilles de la douleur ne se touchent pas'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'bilan-1.png') });
    await effort(p, 8); await p.click('[data-groupe="sensations"] [data-val="2"]'); await p.click('[data-groupe="douleur"] [data-val="legere"]'); await p.fill('[name="douleur_ou"]', 'genou droit'); await p.fill('[name="commentaire"]', 'Parti trop vite');
    await p.click('.cal-feuille-retour [type="submit"]'); await p.waitForSelector('.cal-analyse-invite');
    pb.push(egal([{ lib: 'Course enregistrée · 02:31:40', nom: 'Trail du Lac · Le Tour du Lac', zones: [], ok: 'Ressenti enregistré.', invite: 'Veux-tu le bilan de ta course ? Tu peux aussi le demander plus tard, sur sa page.', bilan: null, pied: ['Faire le bilan avec l\'IA', 'Fermer'], message: '' }, 0], [await feuille(p), d.demandes.length], 'le bilan se propose, aucun appel'));
    // Les passages touchés pendant la course (le 4e tronçon touché 10 s après le 3e : le 3e, touché en retard, est écarté).
    pb.push(egal([{ passages: [{ km: 6, s: 1980, vise: 2160 }, { km: 12, s: 4620, vise: 4500 }], ressenti: 8, sensations: 2, douleur: 'legere', douleur_ou: 'genou droit', commentaire: 'Parti trop vite' }], bilans(d).map(x => Object.assign({}, x, { passages: x.passages.slice(0, 2) })), 'rangé à part de la course : ressenti et passages'));
    pb.push(egal(false, d.courses.some(x => 'ressenti' in x || 'passages' in x), 'rien sur la course elle-même (elle se partage)'));
    await p.click('[data-bc="bilan"]'); await p.waitForSelector('.cal-feuille-retour .mrt-patience-bloc');
    pb.push(egal('Bilan de ta course avec l\'IA…', net(await p.textContent('.cal-feuille-retour .mrt-patience-bloc p')), 'l\'attente nomme l\'IA'));
    await p.waitForSelector('.cal-feuille-retour .bc-texte');
    const x = d.demandes[0].contexte, brut = JSON.stringify(d.demandes[0]);
    pb.push(egal(['bilan', false, 0, '02:31:40', 100, 'Sub 02:30:00', true], [d.demandes[0].mode, /Trail du Lac|Tour du Lac|Mont-Clair/.test(brut), x.jours_depuis_la_course, x.resultat.temps, x.resultat.ecart_a_l_objectif_s, x.objectif, /passage visé/.test(x.strategie_prevue)], 'envoi : résultat, écart, objectif, stratégie ; jamais le nom ni le lieu'));
    pb.push(egal([{ km: 6, temps_vise: '00:36:00', temps_reel: '00:33:00', ecart_s: -180 }, 'légère (genou droit)', 8, 'bonnes', 'Parti trop vite', { distance_km: 16, date: '2026-09-12' }, 1, 'genou droit'],
      [x.passages[0], x.ressenti.douleur, x.ressenti.ressenti_sur_10, x.ressenti.sensations, x.ressenti.commentaire, (({ distance_km, date }) => ({ distance_km, date }))(x.entrainement_12_semaines_avant.plus_longue_sortie), x.entrainement_12_semaines_avant.seances_prevues_pas_faites, x.profil.points_fragiles], 'envoi : passages, ressenti, les 12 semaines d\'avant seulement, profil'));
    pb.push(egal([5, 'Z4 Seuil : 159 à 173 bpm', false], [(x.zones_cardiaques || []).length, (x.zones_cardiaques || [])[3], /"fc_max":186|fc_repos/.test(brut)], 'envoi : les zones cardiaques du site, ni FC max ni FC de repos'));
    pb.push(egal([true, true], [x.courses_comparables_avant.every(y => y.date < '2026-10-20') && x.courses_comparables_avant.length > 0, !!x.prochaine_course], 'envoi : courses comparables d\'avant, prochaine course'));
    pb.push(egal(['Il t\'a manqué 1 min 40 s. Le début était trop rapide.', ['Adapter mon plan avec l\'IA'], SUGG, BILAN], [(await feuille(p)).bilan, (await feuille(p)).pied, await p.locator('[data-suggestion]').allTextContents(), bilans(d)[0].bilan], 'le bilan, ses questions, « Adapter mon plan » ; tout est rangé'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'bilan-2.png') });
    await p.click('[data-suggestion]'); await p.click('[data-demander]'); await p.waitForSelector('.cal-question');
    pb.push(egal([['question', c.id, SUGG[0], undefined], 'Encore 2'], [[d.demandes[1].mode, d.demandes[1].course, d.demandes[1].question, d.demandes[1].seance], await p.textContent('.cal-questions-reste')], 'une question sur le bilan : posée sur la course, encore deux'));
    await p.click('[data-adapter]'); await p.waitForSelector('.cal-feuille-retour .mc-pied .cal-analyse-ok', { timeout: 15000 });
    pb.push(egal(['Plan adapté : les séances à venir sont à jour dans Mon plan.', 1, 'légère (genou droit)', true], [net(await p.textContent('.cal-feuille-retour .mc-pied')), d.appels.length, (d.appels[0].contexte.courses_courues || []).slice(-1)[0].douleur, d.seances.length > 4], 'plan adapté : le retour sur la course part avec, les séances s\'écrivent'));
    await p.click('.cal-feuille-retour [data-fermer]');
    pb.push(egal([0, false, []], [await p.locator('.mc-voile').count(), await p.evaluate(() => document.documentElement.classList.contains('mc-ouvert')), erreurs], 'fermée : la page se rend')); await ctx.close();

    // « Plus tard » : rien d'écrit, rien de demandé. Enregistrer sans rien noter : rien d'écrit non plus, le bilan se propose.
    ({ d, c } = jeu(db0)); ({ p, ctx, erreurs } = await ouvrir(nav, 'objectif.html', 1200, d, {}, PARIS));
    await p.click('a[href^="course.html?id=' + c.id + '"]'); await marquer(p, c); await p.waitForSelector('.cal-feuille-retour form'); await p.click('.bc-tard');
    pb.push(egal([0, 0, 0, []], [await p.locator('.mc-voile').count(), bilans(d).length, d.demandes.length, erreurs], '« Plus tard » : la feuille se ferme, rien d\'écrit')); await ctx.close();
    ({ d, c } = jeu(db0)); ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + c.id, 390, d, {}, TEL)); await marquer(p, c); await p.waitForSelector('.cal-feuille-retour form');
    await p.click('.cal-feuille-retour [type="submit"]'); await p.waitForSelector('.cal-analyse-invite');
    pb.push(egal([null, ['Faire le bilan avec l\'IA', 'Fermer'], 1, true], [(await feuille(p)).ok, (await feuille(p)).pied, bilans(d).length + 1, bilans(d).every(y => !y.douleur)], 'rien de noté : pas de « Ressenti enregistré », le bilan se propose')); await ctx.close();
    // Évolution 078 pas passée : la course est marquée, sans feuille.
    ({ d, c } = jeu(db0, y => { y.panne078 = true; })); ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + c.id, 390, d, {}, TEL)); await marquer(p, c); await p.waitForSelector('.mc-voile', { state: 'detached' }); await pause();
    pb.push(egal(['courue', 0], [d.courses.find(y => y.id === c.id).etat, await p.locator('.mc-voile').count()], 'sans l\'évolution 078 : la course est marquée, rien d\'autre')); await ctx.close();
    return pb;
  },

  // La page d'une course courue : le bloc, même pour une ancienne course ; le ressenti au crayon ; les refus ; jamais sur un site partagé.
  async bilanPage(nav, db0) {
    const pb = [], page = async (d, c, largeur, url) => { const o = await ouvrir(nav, url || 'course.html?id=' + c.id, largeur || 390, d, {}, largeur ? PARIS : TEL); await o.p.waitForSelector('.bc-page > *'); return o; };
    let { d, c } = jeu(db0, (x, y) => courir(x, y, { date: '2026-03-08' })); d.adapter = false;
    let { p, ctx, erreurs } = await page(d, c);
    pb.push(egal([{ ressenti: [], commentaire: null, bilan: null, questions: [], reste: null, boutons: ['Faire le bilan avec l\'IA', 'Ajouter mon ressenti'], message: '' }, 0], [await bloc(p), d.demandes.length], 'ancienne course : « Faire le bilan », « Ajouter mon ressenti », aucun appel'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'bilan-3.png') });
    await p.click('[data-bc="ressenti"]'); await p.waitForSelector('.cal-feuille-retour form');
    pb.push(egal(['Course du 8 mars 2026 · 02:31:40', ['Enregistrer']], [(await feuille(p)).lib, (await feuille(p)).pied], 'depuis la page : la même feuille, sans « Plus tard »'));
    await effort(p, 9); await p.fill('[name="commentaire"]', 'Dur <b>après</b> le km 15'); await p.click('.cal-feuille-retour [type="submit"]'); await p.waitForSelector('.cal-feuille-retour', { state: 'detached' });
    pb.push(egal([['Effort9 · Très difficile', 'DouleurAucune'], '« Dur <b>après</b> le km 15 »', ['Faire le bilan avec l\'IA'], true], [(await bloc(p)).ressenti, (await bloc(p)).commentaire, (await bloc(p)).boutons, await p.locator('.pc-titre').count() === 1], 'enregistré : le ressenti sur la page, qui reste ouverte'));
    await p.click('.bc-page [data-bc="bilan"]'); await p.waitForSelector('.bc-page .bc-texte');
    pb.push(egal([{ ressenti: ['Effort9 · Très difficile', 'DouleurAucune'], commentaire: '« Dur <b>après</b> le km 15 »', bilan: 'Il t\'a manqué 1 min 40 s. Le début était trop rapide.', questions: [], reste: '3 questions possibles', boutons: ['Demander avec l\'IA'], message: '' }, 226, undefined], [await bloc(p), d.demandes[0].contexte.jours_depuis_la_course, d.demandes[0].contexte.passages], 'le bilan sur la page, trois questions possibles ; pas de passages : rien n\'en est dit'));
    pb.push(egal(true, await p.evaluate(() => document.documentElement.scrollWidth <= 390 && document.querySelector('.mc-panneau').scrollWidth <= document.querySelector('.mc-panneau').clientWidth), 'téléphone : rien ne dépasse'));
    if (CAPTURES) { await p.locator('.bc-page').screenshot({ path: path.join(DOSSIER, 'captures', 'bilan-4.png') }); }
    // Le crayon du ressenti (« Modifier la course ») ; changé, refaire le bilan se propose ; pareil, rien.
    pb.push(egal(false, await p.isVisible('.bc-page .pc-crayon'), 'le crayon du ressenti ne se montre qu\'avec « Modifier la course »'));
    await p.click('[data-ob="ajuster"]'); await p.click('.bc-page .pc-crayon'); await p.click('.cal-feuille-retour [type="submit"]'); await p.waitForSelector('.cal-feuille-retour', { state: 'detached' });
    await p.click('.bc-page .pc-crayon'); await effort(p, 7); await p.click('.cal-feuille-retour [type="submit"]'); await p.waitForSelector('.cal-analyse-invite');
    pb.push(egal(['Ton ressenti a changé : veux-tu refaire le bilan ?', ['Refaire avec l\'IA', 'Fermer'], 1], [(await feuille(p)).invite, (await feuille(p)).pied, d.demandes.length], 'ressenti changé : « Refaire avec l\'IA », aucun appel sans toucher'));
    await p.keyboard.press('Escape');
    pb.push(egal([0, 1, 'Effort7 · Difficile'], [await p.locator('.cal-feuille-retour').count(), await p.locator('.pc-titre').count(), (await bloc(p)).ressenti[0]], 'Échap ferme la feuille, pas la page de la course'));
    pb.push(egal([], erreurs, 'page : erreurs JavaScript')); await ctx.close();
    // Rouverte : tout est là, sans appel. Le Palmarès montre la même page.
    ({ p, ctx, erreurs } = await ouvrir(nav, 'palmares.html', 1200, d, {}, PARIS)); await p.waitForSelector('.pv2-table, .pv2-btn'); await p.evaluate(i => window.mrtOuvrirCourse(i), c.id); await p.waitForSelector('.bc-page .bc-texte');
    pb.push(egal([true, ['Demander avec l\'IA'], 1, []], [/manqué/.test((await bloc(p)).bilan), (await bloc(p)).boutons, d.demandes.length, erreurs], 'Palmarès : le ressenti et le bilan, sans nouvel appel')); await ctx.close();

    // Refus : panne, réservé, IA du mois épuisée ; la raison sous le bouton, qui reste.
    for (const [quoi, r, attendu] of [['panne', { status: 502, body: { code: 'ia' } }, 'Bilan impossible pour l\'instant, réessaie plus tard.'], ['compte non pilote', { status: 403, body: { code: 'reserve' } }, 'Réservé aux comptes pilotes pour l\'instant.'],
      ['IA épuisée', { status: 429, body: { code: 'plafond', prochaine: '2026-11-01' } }, 'Ton IA du mois est épuisée, elle revient le 1er nov.']]) {
      ({ d, c } = jeu(db0, courir)); d.repondre = () => r; ({ p, ctx, erreurs } = await page(d, c)); await p.click('.bc-page [data-bc="bilan"]'); await p.waitForFunction(() => (document.querySelector('.bc-page .cal-msg') || {}).textContent);
      const b = await bloc(p); pb.push(egal([attendu, 'Faire le bilan avec l\'IA', []], [b.message, b.boutons[0], erreurs], quoi + ' : la raison, le bouton reste')); await ctx.close();
    }
    // Site partagé, ou évolution 078 pas passée : pas de bloc.
    const autre = '00000000-0000-0000-0000-00000000000b'; ({ d, c } = jeu(db0, courir)); d.courses.forEach(x => { x.utilisateur = autre; }); d.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] }; d.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
    ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + c.id, 390, d, { 'mrt-vue': autre }, TEL)); await p.waitForSelector('.pc-titre'); await pause();
    pb.push(egal([0, []], [await p.locator('.bc-page').count(), erreurs], 'site partagé : ni ressenti ni bilan')); await ctx.close();
    ({ d, c } = jeu(db0, courir)); d.panne078 = true; ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + c.id, 390, d, {}, TEL)); await p.waitForSelector('.pc-titre'); await pause();
    pb.push(egal([0, []], [await p.locator('.bc-page > *').count(), erreurs], 'sans l\'évolution 078 : pas de bloc')); await ctx.close();
    return pb;
  },

  // « L'avis du coach » (C42) : avant le bilan ; un bilan d'avant propose de se refaire pour l'avoir ; l'allure visée envoyée par le site.
  async bilanAvis(nav, db0) {
    const pb = [], AVIS = 'Belle course ! L\'objectif était à portée, et ta place le dit bien.', page = async (d, c) => { const o = await ouvrir(nav, 'course.html?id=' + c.id, 390, d, {}, TEL); await o.p.waitForSelector('.bc-page > *'); return o; };
    const avec = d => { d.repondre = corps => (corps.mode === 'bilan' ? { status: 200, body: { bilan: BILAN, avis: AVIS, adapter: false, questions: SUGG } } : null) || { status: 404, body: {} }; };
    const lu = p => p.evaluate(() => [...document.querySelectorAll('.bc-bilan .mrt-rub-titre, .bc-bilan .cal-avis, .bc-bilan .bc-texte, .bc-bilan .bc-sans-avis, .bc-bilan [data-bc="bilan"]')].map(x => x.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim()));
    const TITRES = ['L\'avis du coach', AVIS, 'Bilan de MyRunTools', net(BILAN)], REFAIRE = ['Bilan de MyRunTools', 'Vieux bilan.', 'Ce bilan date d\'avant « L\'avis du coach » : refais-le pour l\'avoir.', 'Refaire avec l\'IA'];
    // Un bilan d'avant : « Refaire avec l'IA » ; aucun appel sans toucher ; une panne garde le bilan ; refait, l'avis vient en tête.
    let { d, c } = jeu(db0, (x, y) => { courir(x, y, { distance: 24 }); x.bilans_course = [{ course: y.id, utilisateur: x.profils[0].id, bilan: 'Vieux bilan.', avis: null, questions_suggerees: null, questions_ia: null }]; });
    let { p, ctx, erreurs } = await page(d, c);
    pb.push(egal([REFAIRE, 0], [await lu(p), d.demandes.length], 'bilan sans avis : « Refaire avec l\'IA » dessous, aucun appel'));
    if (CAPTURES) await p.locator('.bc-page').screenshot({ path: path.join(DOSSIER, 'captures', 'avis-refaire.png') });
    d.repondre = () => ({ status: 502, body: { code: 'ia' } }); await p.click('.bc-bilan [data-bc="bilan"]'); await p.waitForFunction(() => (document.querySelector('.bc-page .cal-msg') || {}).textContent);
    pb.push(egal([REFAIRE, 'Bilan impossible pour l\'instant, réessaie plus tard.'], [await lu(p), net(await p.textContent('.bc-page .cal-msg'))], 'panne : le bilan reste, la raison dessous'));
    avec(d); await p.click('.bc-bilan [data-bc="bilan"]'); await p.waitForSelector('.bc-page .cal-avis');
    pb.push(egal([TITRES, AVIS, BILAN], [await lu(p), bilans(d)[0].avis, bilans(d)[0].bilan], 'refait : l\'avis avant le bilan, les deux rangés, plus de bouton'));
    const x = d.demandes[1].contexte.resultat;
    pb.push(egal(['6:19', '6:15', 100], [String(x.allure_au_km).slice(0, 4), String(x.allure_visee_au_km).slice(0, 4), x.ecart_a_l_objectif_s], 'envoi : l\'allure courue et l\'allure visée, calculées par le site'));
    pb.push(egal([true, []], [await p.evaluate(() => document.querySelector('.mc-panneau').scrollWidth <= document.querySelector('.mc-panneau').clientWidth), erreurs], 'téléphone : rien ne dépasse'));
    if (CAPTURES) await p.locator('.bc-page').screenshot({ path: path.join(DOSSIER, 'captures', 'avis-bilan.png') });
    pb.push(egal([7200, 5400, 2700, 9000, 9000, null, null, null], await p.evaluate(() => ['Sub 2h', 'Sub 1h30', 'Sub 45 min', 'Sub 02:30:00', '02:30:00', 'Finisher', '', null].map(window.mrtLectureParcours.tempsVise)), 'temps visé : les anciennes écritures aussi'));
    await ctx.close();
    // Évolution 080 pas passée : pas de « Refaire », le bilan se range, l'avis se lit une fois.
    ({ d, c } = jeu(db0, (y, z) => { courir(y, z); y.panne080 = true; y.bilans_course = [{ course: z.id, utilisateur: y.profils[0].id, bilan: null }]; })); avec(d); ({ p, ctx, erreurs } = await page(d, c));
    await p.click('.bc-bilan [data-bc="bilan"]'); await p.waitForSelector('.bc-page .cal-avis'); pb.push(egal([TITRES, BILAN, undefined], [await lu(p), bilans(d)[0].bilan, bilans(d)[0].avis], 'sans l\'évolution 080 : le bilan rangé, l\'avis lu')); await ctx.close();
    d.bilans_course[0].questions_ia = null; ({ p, ctx } = await page(d, c)); pb.push(egal([TITRES.slice(2), []], [await lu(p), erreurs], 'rouverte sans la colonne : le bilan seul, sans « Refaire »')); await ctx.close();
    return pb;
  },

  // Les passages du mode course : rangés avec la course en touchant, le jour de la course seulement ; hors réseau, gardés sur l'appareil.
  async bilanPassages(nav, db0) {
    const pb = [], LE = iso => Object.assign({}, TEL, { maintenant: new Date(iso), hauteur: 800 });
    const mode = async (d, c, quand) => { const o = await ouvrir(nav, 'course.html?id=' + c.id + '#parcours', 390, d, {}, LE(quand)); await o.p.waitForSelector('.pc-onglet'); await o.p.click('.pc-onglet[data-volet="parcours"]'); await o.p.click('[data-st="mode-course"]'); await o.p.waitForSelector('.mco-troncon'); return o; };
    // Aujourd'hui, 9 h 35 : le premier tronçon touché, puis repris.
    let { d, c } = jeu(db0), { p, ctx, erreurs } = await mode(d, c, '2026-10-20T09:35:00+02:00');
    await p.click('[data-mco-troncon="0"]'); await p.waitForTimeout(300);
    const aussitot = bilans(d).length; await p.waitForTimeout(2200);
    const l = bilans(d)[0] || { passages: [{}] };
    pb.push(egal([0, 6, 2160, true], [aussitot, l.passages[0].km, l.passages[0].vise, Math.abs(l.passages[0].s - 2100) < 30], 'tronçon touché : son temps depuis le départ (9 h), rangé deux secondes après'));
    // Top départ, premier tronçon, puis « Refaire le top départ » : les passages rangés repartent avec le chrono.
    await p.click('[data-mco="top"]'); await p.waitForSelector('.mco-top span'); await p.clock.setFixedTime(new Date('2026-10-20T10:05:00+02:00')); await p.click('[data-mco-troncon="0"]'); await p.waitForTimeout(2300);
    const depuisTop = (bilans(d)[0].passages || [{}])[0].s;
    await p.click('[data-mco="top"]'); await p.click('.mrt-dialogue .is-principal, .mrt-dialogue .is-danger'); await p.waitForTimeout(2300);
    pb.push(egal([true, null], [Math.abs(depuisTop - 1800) < 60, bilans(d)[0].passages], '« Refaire le top départ » : passages comptés depuis le top, puis effacés'));
    await p.click('[data-mco-troncon="0"]'); await p.waitForTimeout(2300);
    await p.click('[data-mco-troncon="0"]'); await p.click('[data-mco="fermer"]'); await pause();
    pb.push(egal([null, 1, []], [bilans(d)[0].passages, bilans(d).length, erreurs], 'touché par erreur puis repris : plus de passage ; rangé à la fermeture de l\'écran')); await ctx.close();
    // La veille, pour essayer l'écran : rien n'est gardé.
    ({ d, c } = jeu(db0, (x, y) => { y.date = '2026-10-21'; })); ({ p, ctx, erreurs } = await mode(d, c, '2026-10-20T09:35:00+02:00')); await p.click('[data-mco="top"]'); await p.click('[data-mco-troncon="0"]'); await p.click('[data-mco="fermer"]'); await pause();
    pb.push(egal([[], []], [bilans(d).map(x => x.passages).filter(Boolean), erreurs], 'essai la veille : aucun passage gardé')); await ctx.close();
    return pb;
  }
};
