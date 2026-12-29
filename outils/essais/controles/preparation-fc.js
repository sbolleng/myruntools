// Contrôles du banc d'essai (voir ../essais.js) : la fréquence cardiaque d'une séance (spécification Préparation, § 5.7 et § 10 ; Mon profil, § 3).
const { PARIS, jeuObjectif, ouvrir, rejouer, pause, egal } = require('../commun');

const TEL = Object.assign({ mobile: true }, PARIS), net = t => (t == null ? null : String(t).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim());
// Le jeu de Mes stats : FC max 186, FC de repos 52. Une séance par cas, le même jour.
const jeu = (db0, seances, o) => {
  const { db, id } = jeuObjectif(db0), d = JSON.parse(JSON.stringify(db)), moi = d.profils[0].id;
  o = Object.assign({ fc_max: 186, fc_repos: 52 }, o);
  d.ecritures = []; d.demandes = []; d.propositions = []; d.activites = [];
  d.profils[0].fc_repos = o.fc_repos;
  d.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', allure_type: 'vma', vma: 15, fc_max: o.fc_max, fragiles: 'genou', jours_course: [2, 4, 6], nb_sorties: 3, jour_long: 6, volume_tranche: '20-40', sortie_tranche: '1h30-2h', maj: '2026-09-01T08:00:00Z' }];
  d.seances = Object.entries(seances).map(([k, [libelle, x]]) => Object.assign({ id: k, utilisateur: moi, date: o.date || '2026-10-20', type: 'run', libelle, faite: false, duree_s: 3600, distance_km: 10, denivele_m: 0, intensite: 'facile', origine: 'ia', etat: 'acceptee', course: null },
    x && x.faite ? { ressenti: 4, sensations: 2 } : {}, x));
  d.relais = corps => { d.demandes.push(corps); return { status: 200, body: { analyse: 'Bien.', adapter: false, questions: [] } }; };
  return Object.assign(d, { cap: id });
};
const faite = (fc_moyenne, km, dplus, o) => Object.assign({ faite: true, duree_reelle_s: 3720, distance_reelle_km: km, denivele_reel_m: dplus, fc_moyenne }, o);
// La fenêtre d'une séance : sa case, la phrase sous les chiffres, le lien.
const lire = p => p.evaluate(() => { const t = e => (e ? e.textContent : null), c = document.querySelector('.cal-fc-case'), f = document.querySelector('.cal-fc');
  return { case: c ? t(c.querySelector('dt')) + ' ' + t(c.querySelector('dd')) : null, phrase: f ? t(f.querySelector('p')) : null, lien: f ? t(f.querySelector('button')) : null }; }).then(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, net(v)])));
const RIEN = { case: null, phrase: null, lien: null };
const ouvre = async (p, k) => { await p.evaluate(k => document.querySelector('[data-edit="' + k + '"]').click(), k); await p.waitForSelector('.cal-seance .cal-lire'); await pause(); };
// La même, sans passer par sa case du Calendrier.
const ouvreSeule = async p => { await p.evaluate(async () => { const { seances } = await window.mrtLirePlan((await window.mrtSession()).id); window.mrtPreparation.ouvrirSeance({ seances, courses: [], actualiser() {} }, { seance: seances[0] }); }); await p.waitForSelector('.cal-seance .cal-lire'); await pause(); };
const ferme = async p => { await p.click('.cal-barre [data-act="annuler"]'); await p.waitForSelector('.cal-seance', { state: 'detached' }); };
const INVITE = m => ({ case: null, phrase: 'Ta montre peut te dire si tu cours assez doucement. Il manque juste ' + m + '.', lien: 'Renseigner' });
const Z2 = '132 à 146 bpm';

module.exports = {
  // La case et sa précision (72, 73), le bilan (75) ; l'espace partagé et une panne n'affichent rien.
  async fcSeance(nav, db0) {
    const pb = [];
    const CAS = {
      montee: ['Endurance', { denivele_m: 150 }, { case: 'FC à viser ' + Z2, phrase: 'En montée, jusqu\'à 159 bpm ; au-delà, marche.', lien: null }],
      plat: ['Endurance', { denivele_m: 100 }, { case: 'FC à viser ' + Z2, phrase: null, lien: null }],
      saisie: ['Endurance : 6 lignes droites', { origine: 'saisie' }, { case: 'FC à viser ' + Z2, phrase: null, lien: null }],
      decr: ['Décrassage', { denivele_m: 200 }, { case: 'FC à viser 132 bpm au plus', phrase: null, lien: null }],
      longue: ['Sortie longue', { denivele_m: 300 }, { case: 'FC à viser ' + Z2, phrase: 'En montée, jusqu\'à 159 bpm ; au-delà, marche.', lien: null }],
      blocs: ['Sortie longue : 2 x 5 km allure marathon', { intensite: 'moderee' }, { case: 'FC hors blocs ' + Z2, phrase: null, lien: null }],
      seuil: ['Seuil : 3 x 10 min', { intensite: 'moderee' }, { case: 'FC au seuil 159 à 173 bpm', phrase: 'Elle monte en trois minutes environ : ne force pas au début d\'un bloc.', lien: null }],
      frac: ['Fractionné : test de 6 min', { intensite: 'intense' }, RIEN], cotes: ['Côtes : 5 x 4 min', { intensite: 'intense' }, RIEN], velo: ['Vélo', { type: 'ride' }, RIEN], libre: ['Footing avec le club', { origine: 'saisie' }, RIEN],
      haute: ['Endurance', faite(163, 10.1, 155), { case: null, phrase: 'Au-dessus de ta zone (132 à 146 bpm, 159 en montée) : la prochaine fois, ralentis un peu.', lien: null }],
      dedans: ['Endurance', faite(162, 10.1, 155), { case: null, phrase: 'Dans ta zone, montées comprises (132 à 146 bpm, 159 en montée).', lien: null }],
      p150: ['Endurance', faite(150, 10, 40), { case: null, phrase: 'Au-dessus de ta zone (132 à 146 bpm) : la prochaine fois, ralentis un peu.', lien: null }],
      p149: ['Endurance', faite(149, 10, 40), { case: null, phrase: 'Dans ta zone (132 à 146 bpm).', lien: null }], p129: ['Endurance', faite(129, 10, 40), { case: null, phrase: 'Dans ta zone (132 à 146 bpm).', lien: null }],
      p128: ['Sortie longue', faite(128, 10, 40), { case: null, phrase: 'En dessous de ta zone (132 à 146 bpm) : une séance très tranquille.', lien: null }],
      d135: ['Décrassage', faite(135, 6, 200), { case: null, phrase: 'Dans ta zone (132 bpm au plus).', lien: null }], d136: ['Décrassage', faite(136, 6, 200), { case: null, phrase: 'Au-dessus de ta zone (132 bpm au plus) : la prochaine fois, ralentis un peu.', lien: null }],
      d110: ['Décrassage', faite(110, 6, 0), { case: null, phrase: 'Dans ta zone (132 bpm au plus).', lien: null }],
      seuilf: ['Seuil', faite(165, 10, 0, { intensite: 'moderee' }), RIEN], blocsf: ['Sortie longue : 2 x 5 km', faite(155, 16, 0, { intensite: 'moderee' }), RIEN], sansfc: ['Endurance', faite(null, 10, 0), RIEN],
      import: ['Course à pied le matin', faite(150, 10, 0, { origine: 'import', intensite: null }), RIEN]
    };
    const d = jeu(db0, Object.fromEntries(Object.entries(CAS).map(([k, [l, o]]) => [k, [l, o]])));
    let { p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html#mois', 1200, d, {}, PARIS);
    for (const [k, [libelle, , attendu]] of Object.entries(CAS)) { await ouvre(p, k); pb.push(egal(attendu, await lire(p), k + ' (' + libelle + ')')); await ferme(p); }
    // Les bornes sont celles de Mes stats et de Mes outils : un seul calcul.
    pb.push(egal(['119-132', '132-146', '146-159', '159-173', '173-186'], await p.evaluate(() => window.mrtTempsEstimes.zones(52, 186).map(z => z.de + '-' + z.a)), 'zones : Karvonen, comme Mes stats'));
    pb.push(egal([], erreurs, 'séances : erreurs JavaScript')); await ctx.close();
    // Au téléphone : la case dans les deux colonnes, sur une ligne, sans débordement ; la phrase au-dessus du filet.
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html#mois', 390, d, {}, TEL)); await ouvre(p, 'montee');
    pb.push(egal([true, true, true], await p.evaluate(() => { const pan = document.querySelector('.cal-panneau'), dd = document.querySelector('.cal-fc-case dd').getBoundingClientRect(), dl = getComputedStyle(document.querySelector('.cal-lire-chiffres')), f = getComputedStyle(document.querySelector('.cal-fc'));
      return [pan.scrollWidth <= pan.clientWidth, dd.height < 30 && dd.right <= pan.getBoundingClientRect().right, dl.borderBottomWidth === '0px' && f.borderBottomWidth !== '0px']; }), 'téléphone : rien ne dépasse, un seul filet'));
    await ctx.close();
    // FC max passée à 190 : les battements suivent, aucun appel à l'IA. Sans mesure prévue, la case a quand même sa place.
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html#mois', 390, jeu(db0, { a: ['Endurance', { duree_s: null, distance_km: null, denivele_m: null, intensite: null }] }, { fc_max: 190 }), {}, TEL)); await ouvre(p, 'a');
    pb.push(egal({ case: 'FC à viser 135 à 149 bpm', phrase: null, lien: null }, await lire(p), 'FC max 190 : 135 à 149 bpm, même sans autre chiffre')); await ctx.close();
    // Profil illisible : la séance s'ouvre, sans rien. Ma nutrition : la même séance, la même case.
    const muet = jeu(db0, { a: ['Endurance', {}] });
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html#mois', 390, muet, {}, TEL));
    await p.route('**/rest/v1/profil_entrainement*', r => r.fulfill({ status: 500, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{}' })); await ouvre(p, 'a');
    pb.push(egal([RIEN, 1], [await lire(p), await p.locator('[data-act="marquer"]').count()], 'panne de lecture : la séance s\'ouvre, ni case ni invitation')); await ctx.close();
    ({ p, ctx, erreurs } = await ouvrir(nav, 'nutrition.html', 390, jeu(db0, { a: ['Endurance', faite(163, 10.1, 155)] }), {}, TEL));
    await p.evaluate(() => { const s = { id: 'a', date: '2026-10-20', type: 'run', libelle: 'Endurance', duree_s: 3600, distance_km: 10, intensite: 'facile', origine: 'ia', faite: false }; window.mrtPreparation.ouvrirSeance({ seances: [s], courses: [], actualiser() {} }, { seance: s }); }); await pause();
    pb.push(egal([{ case: 'FC à viser ' + Z2, phrase: null, lien: null }, []], [await lire(p), erreurs], 'Ma nutrition : la même case')); await ctx.close();
    // Espace partagé : la séance s'ouvre sans rien de tout cela.
    const autre = '00000000-0000-0000-0000-00000000000b', s = jeu(db0, { a: ['Endurance', {}], b: ['Endurance', faite(163, 10, 0)] });
    s.seances.forEach(x => { x.utilisateur = autre; }); s.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
    s.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html#mois', 1200, s, { 'mrt-vue': autre }, PARIS));
    for (const k of [0, 1]) {
      await p.evaluate(async k => { const { seances } = await window.mrtLirePlan('00000000-0000-0000-0000-00000000000b'); window.mrtPreparation.ouvrirSeance({ seances, courses: [], lectureSeule: true, actualiser() {} }, { seance: seances[k] }); }, k); await pause();
      pb.push(egal(RIEN, await lire(p), 'espace partagé, séance ' + (k ? 'faite' : 'à faire') + ' : aucun battement')); await ferme(p);
    }
    await ctx.close();
    return pb;
  },

  // L'invitation (74) : quand elle se montre, « Renseigner » par-dessus la séance, et la séance qui se complète.
  async fcInvitation(nav, db0) {
    const pb = [], REPOS = INVITE('ta FC de repos'), le = j => Object.assign({}, TEL, { maintenant: new Date(j + 'T08:00:00+02:00') });
    let d = jeu(db0, { a: ['Endurance', { denivele_m: 150 }], b: ['Décrassage', {}], c: ['Seuil', { intensite: 'moderee' }], f: ['Endurance', faite(163, 10, 0)] }, { fc_repos: null });
    const moi = d.profils[0].id, vus = p => p.evaluate(() => JSON.parse(localStorage.getItem('mrt-fc-invite') || '{}'));
    let { p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html#mois', 390, d, {}, TEL);
    for (const [k, attendu] of [['c', RIEN], ['f', RIEN]]) { await ouvre(p, k); pb.push(egal(attendu, await lire(p), 'sans FC de repos, séance ' + k + ' : rien')); await ferme(p); }
    pb.push(egal({}, await vus(p), 'pas montrée : aucun jour compté'));
    for (const k of ['a', 'b', 'a']) { await ouvre(p, k); pb.push(egal(REPOS, await lire(p), 'sans FC de repos, séance facile ' + k + ' : l\'invitation, sans battement')); await ferme(p); }
    pb.push(egal({ [moi]: ['2026-10-20'] }, await vus(p), 'trois séances le même jour : un jour compté'));
    // « Renseigner » : une seule question, par-dessus la séance ; Échap et le retour du téléphone ne ferment qu'elle.
    await ouvre(p, 'a'); await p.click('.cal-fc button'); await p.waitForSelector('.ps-profil .ps-valeur');
    pb.push(egal(['FC de repos', 'Au réveil, encore allongé : compte tes battements pendant une minute, ou regarde ta montre.', 'Enregistrer', true], [net(await p.textContent('#ps-titre')), net(await p.textContent('.ps-profil .ps-aide')), net(await p.textContent('.ps-profil [type="submit"]')),
      await p.evaluate(() => { const r = document.querySelector('.ps-profil .mrt-champ').getBoundingClientRect(); return !!document.elementFromPoint(r.left + 5, r.top + 5).closest('.ps-profil'); })], '« Renseigner » : la seule question qui manque, au-dessus de la séance, avec sa phrase d\'aide'));
    await p.keyboard.press('Escape'); await p.waitForSelector('.ps-profil', { state: 'detached' }); await pause();
    pb.push(egal([1, REPOS], [await p.locator('.cal-seance').count(), await lire(p)], 'Échap : la question seule se ferme, la séance reste'));
    await p.click('.cal-fc button'); await p.waitForSelector('.ps-profil .ps-valeur'); await p.goBack(); await p.waitForSelector('.ps-profil', { state: 'detached' }); await pause();
    pb.push(egal([1, REPOS], [await p.locator('.cal-seance').count(), await lire(p)], 'retour du téléphone : la question seule se ferme'));
    await p.click('.cal-fc button'); await p.waitForSelector('.ps-profil .ps-valeur'); await p.fill('.ps-profil [name="valeur"]', '52'); await p.click('.ps-profil [type="submit"]'); await p.waitForSelector('.ps-profil', { state: 'detached' }); await pause();
    pb.push(egal([{ case: 'FC à viser ' + Z2, phrase: 'En montée, jusqu\'à 159 bpm ; au-delà, marche.', lien: null }, 52, 0], [await lire(p), d.profils[0].fc_repos, d.demandes.length], '52 enregistré : la séance affiche ses battements, sans IA'));
    await ferme(p); await ouvre(p, 'c'); pb.push(egal('FC au seuil 159 à 173 bpm', (await lire(p)).case, 'les autres séances suivent aussitôt'));
    pb.push(egal([], erreurs, 'invitation : erreurs JavaScript')); await ctx.close();
    // Rien ne manque comme « FC max seule » : les deux questions, l'une après l'autre ; les autres réponses du profil ne bougent pas.
    d = jeu(db0, { a: ['Endurance', {}] }, { fc_repos: null, fc_max: null });
    ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html#mois', 390, d, {}, TEL)); await ouvre(p, 'a');
    pb.push(egal(INVITE('ta FC max et ta FC de repos'), await lire(p), 'ni FC max ni FC de repos : les deux sont nommées'));
    await p.click('.cal-fc button'); await p.waitForSelector('.ps-profil .ps-valeur');
    pb.push(egal('FC max · 1 sur 2', net(await p.textContent('#ps-titre')), 'deux questions à la suite')); await p.fill('.ps-profil [name="valeur"]', '186'); await p.click('.ps-profil [type="submit"]');
    await p.waitForFunction(() => /2 sur 2/.test((document.querySelector('#ps-titre') || {}).textContent || '')); await p.fill('.ps-profil [name="valeur"]', '52'); await p.click('.ps-profil [type="submit"]'); await p.waitForSelector('.ps-profil', { state: 'detached' }); await pause();
    const e = d.profil_entrainement[0];
    pb.push(egal(['FC à viser ' + Z2, 186, 'genou', 15, '2026-09-01T08:00:00Z', []], [(await lire(p)).case, e.fc_max, e.fragiles, e.vma, e.maj, erreurs], 'les deux enregistrées : battements affichés, le reste du profil intact, le plan pas périmé')); await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html#mois', 390, jeu(db0, { a: ['Endurance', {}] }, { fc_max: null }), {}, TEL)); await ouvre(p, 'a');
    pb.push(egal(INVITE('ta FC max'), await lire(p), 'FC max seule manquante')); await ctx.close();
    // Un jour par mois au plus, trois en tout.
    for (const [jour, deja, montree] of [['2026-10-21', ['2026-10-20'], false], ['2026-11-18', ['2026-10-20'], false], ['2026-11-19', ['2026-10-20'], true], ['2026-12-19', ['2026-10-20', '2026-11-19'], true], ['2026-12-19', ['2026-10-20', '2026-11-19', '2026-12-19'], true], ['2027-03-01', ['2026-10-20', '2026-11-19', '2026-12-19'], false]]) {
      ({ p, ctx } = await ouvrir(nav, 'calendrier.html#mois', 390, jeu(db0, { a: ['Endurance', {}] }, { fc_repos: null, date: jour }), { 'mrt-fc-invite': JSON.stringify({ [moi]: deja }) }, le(jour))); await ouvreSeule(p);
      pb.push(egal(montree ? REPOS : RIEN, await lire(p), 'le ' + jour + ', vue ' + deja.length + ' jour(s) : ' + (montree ? 'elle revient' : 'rien'))); await ctx.close();
    }
    return pb;
  },

  // Ce que l'IA reçoit : jamais la FC max ni la FC de repos ; pour une séance faite, ce que le site affiche ; ses consignes.
  async fcIA(nav, db0) {
    const pb = [];
    let d = jeu(db0, { h: ['Endurance', faite(163, 10.1, 155, { origine: 'saisie' })], s: ['Seuil', faite(165, 9, 0, { intensite: 'moderee', origine: 'saisie' })], f: ['Fractionné', faite(160, 9, 0, { intensite: 'intense', origine: 'saisie' })] });
    const demande = async (p, k) => { d.demandes.length = 0; await ouvre(p, k); await p.click('[data-act="analyser"]'); for (let i = 0; i < 40 && !d.demandes.length; i++) await pause(); const c = d.demandes[0].contexte; await p.click('.cal-feuille-retour [data-fermer]'); await p.waitForSelector('.cal-feuille-retour', { state: 'detached' }); return c; };
    let { p, ctx } = await ouvrir(nav, 'calendrier.html#mois', 1200, d, {}, PARIS), c = await demande(p, 'h');
    pb.push(egal([{ zone_visee: '132 à 146 bpm, 159 en montée', resultat: 'au-dessus' }, ['niveau', 'points_fragiles'], false], [c.frequence_cardiaque, Object.keys(c.profil), /186|"fc_repos"/.test(JSON.stringify(c))], 'analyse : la zone et le résultat affichés, ni FC max ni FC de repos'));
    pb.push(egal([{ zone_visee: '159 à 173 bpm, pendant les blocs' }, undefined], [(await demande(p, 's')).frequence_cardiaque, (await demande(p, 'f')).frequence_cardiaque], 'analyse d\'un Seuil : la zone des blocs, sans résultat ; d\'un Fractionné : rien')); await ctx.close();
    d = jeu(db0, { h: ['Endurance', faite(163, 10.1, 155, { origine: 'saisie' })] }, { fc_repos: null });
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html#mois', 1200, d, {}, PARIS)); c = await demande(p, 'h');
    pb.push(egal([undefined, 163], [c.frequence_cardiaque, c.seance.realise.fc_moyenne], 'sans FC de repos : aucune zone, la FC moyenne seule'));
    // Séances proposées, semaine adaptée : plus de FC max.
    pb.push(egal([false, false], await p.evaluate(async () => { const plan = await window.mrtLirePlan((await window.mrtSession()).id), IA = window.mrtSeancesIA, x = IA.contexte(Object.assign({ courses: [], adaptees: [], bilans: [] }, plan), '2026-10-19'); return ['fc_max' in x.profil, /fc_max":18/.test(JSON.stringify(x))]; }), 'séances proposées : la FC max ne part plus')); await ctx.close();
    // Les fonctions : la règle dans l'analyse, la question et le bilan ; aucun battement dans une description.
    const vus = [], sys = async (corps, rep, tables = {}) => { const appel = rejouer('proposer-seances', Object.assign({ preferences: [], usage_ia: [], propositions: [], seances: [], bilans_course: [], profil_entrainement: [{ utilisateur: 'u1' }] }, tables), null, async q => { vus.push(q); return { model: 'claude-sonnet-5-5', stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: JSON.stringify(rep) }] }; }, { PILOTES: 'u1' }); await appel(corps).catch(() => {}); /* la demande est partie : son rangement n'est pas l'objet ici */ const q = vus.pop() || {}; return JSON.stringify(q.system || q.messages || ''); };
    const S = await sys({ mode: 'analyse', contexte: {} }, { analyse: 'x', avis: 'y', adapter: false, questions: [] }), B = await sys({ mode: 'bilan', contexte: {} }, { bilan: 'x', avis: 'y', adapter: false, questions: [] });
    const Q = await sys({ mode: 'question', seance: 's1', question: 'Et ?', contexte: {} }, { reponse: 'x', adapter: false }, { seances: [{ id: 's1', utilisateur: 'u1', analyse_ia: 'x', questions_ia: null }] });
    const W = await sys({ mode: 'semaine', essai: 1, contexte: { demande: 'x', seances_a_adapter: [{ numero: 1 }] } }, { explication: '', jours_ouverts: [], seances: [] }), PL = await sys({ bloc: '2026-10-19', essai: 1, contexte: {} }, { recommandation: 'x', seances: [] });
    pb.push(egal([true, true, true, true, true, false], [S, B, Q].map(x => /ne calcule ni zone, ni FC max, ni pourcentage/.test(x)).concat([W, PL].map(x => /Aucune fréquence cardiaque/.test(x)), /marathon, FC max/.test(PL)), 'consignes : zones reprises telles quelles ; aucun battement dans une séance proposée ou adaptée'));
    return pb;
  },

  // Mon profil : les deux phrases d'aide ; la FC max plus haute vue par Strava, proposée ; changer la FC max ne périme plus le plan.
  async fcProfil(nav, db0) {
    const pb = [], A = (nom, date, fc_max, o) => Object.assign({ id: 'a' + date + fc_max, strava_id: date + fc_max, nom, date, pratique: 'course', fc_moyenne: 150, fc_max, provenance: 'connexion' }, o);
    const avec = (activites, o) => { const d = jeu(db0, {}, o); d.activites = activites.map(x => Object.assign({ utilisateur: d.profils[0].id }, x)); return d; };
    const proposee = p => p.evaluate(() => { const z = document.querySelector('[data-reprendre="fc"]'); return z ? z.parentElement.textContent : null; }).then(net);
    const VRAIES = [A('Fractionné du soir', '2026-10-10', 190), A('Endurance', '2026-10-12', 171), A('Vélo', '2026-10-13', 199, { pratique: 'autre' }), A('Semi', '2025-10-19', 195), A('Capteur fou', '2026-10-14', 240)];
    let d = avec(VRAIES), { p, ctx, erreurs } = await ouvrir(nav, 'profil.html#sante', 390, d, {}, TEL);
    await p.waitForSelector('[data-reprendre="fc"]');
    pb.push(egal('Vue par Strava : 190 bpm · Fractionné du soir, sam. 10 oct. 2026Un pic isolé peut être une erreur de la montre.Reprendre', await proposee(p), 'FC max plus haute vue en course à pied depuis 12 mois : proposée, ni vélo, ni plus ancienne, ni hors bornes'));
    pb.push(egal([0, true], [d.ecritures.length, await p.evaluate(() => document.documentElement.scrollWidth <= 390)], 'rien d\'enregistré d\'office, rien ne dépasse'));
    await p.click('[data-q="fc_max"]'); await p.waitForSelector('.ps-profil .ps-aide');
    pb.push(egal('Le plus haut chiffre vu sur ta montre lors d\'un effort à fond, une course par exemple.', net(await p.textContent('.ps-profil .ps-aide')), 'FC max : sa phrase d\'aide')); await p.click('.ps-profil [data-fermer]'); await pause(); await pause(); await pause();
    await p.click('[data-reprendre="fc"]'); await p.waitForSelector('[data-reprendre="fc"]', { state: 'detached' });
    const e = () => d.profil_entrainement[0];
    pb.push(egal([190, '2026-09-01T08:00:00Z', 'genou', [{ fc_max: 190 }]], [e().fc_max, e().maj, e().fragiles, d.ecritures.filter(x => x.table === 'profil_entrainement').map(x => x.corps)], '« Reprendre » : la FC max seule, le plan reste à jour'));
    // Points fragiles : le plan est à revoir, comme avant ; la FC max reprise n'est pas écrasée.
    await p.click('[data-q="fragiles"]'); await p.waitForSelector('.ps-profil .ps-valeur'); await p.fill('.ps-profil [name="valeur"]', 'cheville'); await p.click('.ps-profil [type="submit"]'); await p.waitForSelector('.ps-profil', { state: 'detached' });
    pb.push(egal([190, 'cheville', true, []], [e().fc_max, e().fragiles, e().maj !== '2026-09-01T08:00:00Z', erreurs], 'points fragiles changés : le plan est à revoir')); await ctx.close();
    // La feuille « Mon profil » (Mon plan, Ma nutrition) la propose aussi, et la page repliée ne la lit pas.
    d = avec(VRAIES); ({ p, ctx } = await ouvrir(nav, 'profil.html', 390, d, {}, TEL)); await p.waitForSelector('#sante');
    const replie = await proposee(p);
    await p.evaluate(async () => window.mrtProfil.feuille({ etat: { id: (await window.mrtSession()).id, mesures: {} } })); await p.waitForSelector('.ps-profil [data-reprendre="fc"]'); await p.click('.ps-profil [data-reprendre="fc"]'); await p.waitForSelector('.ps-profil [data-reprendre="fc"]', { state: 'detached' });
    pb.push(egal([null, 190], [replie, d.profil_entrainement[0].fc_max], 'Santé repliée : rien de lu ; dans la feuille : proposée et reprise')); await ctx.close();
    for (const [o, l, dit] of [[{ fc_max: 190 }, VRAIES, 'FC max du profil aussi haute'], [{ fc_max: null }, VRAIES, 'FC max vide'], [{}, [], 'aucune activité']]) {
      ({ p, ctx } = await ouvrir(nav, 'profil.html#sante', 390, avec(l, o), {}, TEL)); await p.waitForSelector('[data-q="fc_max"]'); await pause();
      pb.push(egal(null, await proposee(p), dit + ' : rien de proposé')); await ctx.close();
    }
    return pb;
  }
};
