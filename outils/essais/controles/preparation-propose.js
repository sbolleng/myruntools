// Contrôles du banc d'essai (voir ../essais.js) : Mon plan propose l'IA, jamais d'office (spécification Préparation, § 5.1 bis, n° 43, et § 6).
// Chaque cas : ce que dit l'encadré de MyRunTools, aucun appel sans toucher, puis ce qui part au toucher.
const { path, CAPTURES, DOSSIER, ouvrir, reglage, jeuObjectif, PARIS, pause, egal, demanderPlan } = require('../commun');
const { relais } = require('../ia-simulee');
const LE = iso => Object.assign({}, PARIS, { maintenant: new Date(iso) });

module.exports = {
  async planPropose(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const PROFIL = { utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], jours_renfo: [4], nb_sorties: 3, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730, maj: '2026-10-01T08:00:00.000Z' };
    const BLOCS = ['2026-10-19', '2026-11-16', '2026-12-14', '2027-01-11', '2027-02-08'];
    // Plan couvert le 19 octobre par cinq propositions acceptées ; f : ce qui change ensuite. L'IA simulée note les appels.
    const jeu = (f, cree) => {
      const d = JSON.parse(JSON.stringify(db)); Object.assign(d, { ecritures: [], seances: [], profil_entrainement: [Object.assign({}, PROFIL)] });
      d.propositions = BLOCS.map((b, i) => ({ id: 'plan-' + i, utilisateur: moi, cree: (cree || '2026-10-19') + 'T10:00:0' + i + '.000Z', bloc: b, essai: 1, statut: 'acceptee', motif: 'readaptation', reponse: { recommandation: 'Garde une allure facile.', seances: [] } }));
      d.relais = relais(d, moi);
      if (f) f(d);
      return d;
    };
    const lire = p => p.evaluate(() => { const z = document.querySelector('.ps-propose'), t = x => (x ? x.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim() : null); if (!z) return null;
      const b = z.querySelector('[data-plan-ia]');
      return { titre: t(z.querySelector('.ps-propose-t')), alerte: !!z.querySelector('.is-alerte'), texte: t(z.querySelector('.ps-propose-t + p')), bouton: t(b), type: b && b.dataset.planIa, tard: !!z.querySelector('[data-plan-tard]'), premier: z === z.parentNode.querySelector('.ps-propose, .ps-reco, .ps-recup, .ps-fil, .ps-sg-ligne') }; });
    const voir = async (d, largeur, quand, stockage) => { const o = await ouvrir(nav, 'preparation.html', largeur || 1200, d, stockage || {}, quand || PARIS); await o.p.waitForSelector('.ps-saison'); await pause(); await pause(); return o; };

    // Plan à jour : rien à proposer, rien ne part.
    let d = jeu();
    let o = await voir(d);
    pb.push(egal([null, 0, []], [await lire(o.p), d.appels.length, o.erreurs], 'plan à jour : aucune proposition, aucun appel'));
    await o.ctx.close();

    // Chaque cas, sur ordinateur et téléphone : l'encadré, sans aucun appel.
    const RESTENT = ' Tes séances faites, saisies ou déplacées restent.';
    const seances = n => Array.from({ length: 12 }, (_, i) => ({ id: 's' + i, utilisateur: moi, date: '2026-1' + (i < 5 ? '0-2' + (i + 1) : '1-0' + (i - 4)), type: 'run', libelle: 'Endurance', duree_s: 2700, distance_km: 7, intensite: 'facile', faite: i < n, origine: 'ia', etat: 'acceptee' }));
    const CAS = [
      ['saison', x => { x.preferences.find(y => y.utilisateur === moi).plan_maj = '2026-10-19T12:00:00.000Z'; }, null,
        { titre: 'Ton plan n\'est plus à jour', alerte: false, texte: 'Ta saison a changé le 19 oct. À refaire : les 19 semaines à venir.' + RESTENT, bouton: 'Mettre à jour mon plan avec l\'IA', type: 'maj', tard: true, premier: true }],
      ['profil, jours changés aujourd\'hui', x => Object.assign(x.profil_entrainement[0], { maj: '2026-10-20T06:00:00.000Z', maj_semaine: '2026-10-20T06:00:00.000Z' }), null,
        { titre: 'Ton plan n\'est plus à jour', alerte: false, texte: 'Ton profil a changé aujourd\'hui. À refaire dès cette semaine.' + RESTENT, bouton: 'Mettre à jour mon plan avec l\'IA', type: 'maj', tard: true, premier: true }],
      ['blessure', x => Object.assign(x.profil_entrainement[0], { blessure: 'entorse', blessure_debut: '2026-10-20', maj: '2026-10-20T06:00:00.000Z', maj_semaine: '2026-10-20T06:00:00.000Z' }), null,
        { titre: 'Blessure notée : ton plan n\'est pas allégé', alerte: true, texte: 'À refaire dès cette semaine, en plus léger.' + RESTENT, bouton: 'Alléger mon plan avec l\'IA', type: 'blessure', tard: false, premier: true }],
      ['semaines sans séances', x => { x.propositions = x.propositions.slice(0, 3); }, null,
        { titre: 'Ton plan n\'est pas complet', alerte: false, texte: 'Pas encore de séances proposées du 11 janv. au 7 mars.', bouton: 'Compléter mon plan avec l\'IA', type: 'manque', tard: true, premier: true }],
      ['plan de 4 semaines', x => { x.seances = seances(9); }, '2026-11-18T10:00:00+01:00',
        { titre: 'Ton plan a 4 semaines', alerte: false, texte: 'Tu as fait 9 séances sur 12 : les 4 prochaines semaines peuvent en tenir compte.', bouton: 'Réviser 4 semaines avec l\'IA', type: 'revue', tard: true, premier: true }]];
    const vues = [].concat(...CAS.map(c => [[...c, 1200], [...c, 390]]));
    await Promise.all([0, 1, 2, 3].map(async () => { for (let c = vues.shift(); c; c = vues.shift()) {
      const [quoi, f, quand, attendu, largeur] = c, x = jeu(f), v = await voir(x, largeur, quand && LE(quand));
      pb.push(egal([attendu, 0, [], false], [await lire(v.p), x.appels.length, v.erreurs, await v.p.evaluate(() => document.documentElement.scrollWidth > innerWidth)], quoi + ' (' + largeur + ' px) : l\'encadré propose, aucun appel'));
      if (CAPTURES) await v.p.locator('.ps-bandeau').screenshot({ path: path.join(DOSSIER, 'captures', 'plan-propose-' + attendu.type + (attendu.type === 'maj' ? '-' + quoi.slice(0, 6) : '') + '-' + largeur + '.png') });
      await v.ctx.close();
    } }));

    // « Plus tard » : la proposition quitte l'encadré, reste dans « ⋯ », et ne revient pas à la visite suivante ; un nouveau changement la ramène.
    const saison = x => { x.preferences.find(y => y.utilisateur === moi).plan_maj = '2026-10-19T12:00:00.000Z'; };
    d = jeu(saison);
    o = await voir(d, 390);
    await o.p.click('[data-plan-tard]');
    const menu = p => p.evaluate(() => { const b = document.querySelector('.mrt-menu [data-plan-ia]'); return b ? b.textContent.trim() : null; });
    const cache = [await lire(o.p), await menu(o.p), d.appels.length], TARD = await o.p.evaluate(() => localStorage.getItem('mrt-plan-tard'));
    await o.ctx.close();
    o = await voir(d, 390, null, { 'mrt-plan-tard': TARD });
    pb.push(egal([[null, 'Mettre à jour mon plan avec l\'IA', 0], [null, 'Mettre à jour mon plan avec l\'IA', 0], []], [cache, [await lire(o.p), await menu(o.p), d.appels.length], o.erreurs], '« Plus tard » : l\'encadré se vide, « Mettre à jour mon plan avec l\'IA » reste dans « ⋯ » ; de même à la visite suivante, sans appel'));
    // Depuis « ⋯ » : la mise à jour part (cinq blocs, les deux premiers mois compris), l'attente en tête de l'encadré, puis plus rien à proposer.
    d.lent = 150;
    await reglage(o.p, '[data-plan-ia]'); await o.p.waitForSelector('.ps-propose .mrt-patience');
    const attente = (await o.p.textContent('.ps-propose')).trim();
    await o.p.waitForFunction(() => !document.querySelector('.ps-propose'), null, { timeout: 30000 });
    pb.push(egal([true, 5, BLOCS, null], [/^MyRunTools met à jour ton plan avec l'IA…( \(bloc 1 sur 5\))?$/.test(attente), d.appels.length, d.appels.map(x => x.bloc), await menu(o.p)], 'depuis « ⋯ » : le plan mis à jour (5 blocs), l\'attente dans l\'encadré ; ensuite, plus rien à proposer'));
    await o.ctx.close();
    d = jeu(x => { saison(x); x.profil_entrainement[0].maj = '2026-10-20T06:00:00.000Z'; });
    o = await voir(d, 1200, null, { 'mrt-plan-tard': TARD });
    pb.push(egal('Ta saison et ton profil ont changé aujourd\'hui. À refaire : les 19 semaines à venir.' + RESTENT, ((await lire(o.p)) || {}).texte, 'nouveau changement après « Plus tard » : la proposition revient'));
    await o.ctx.close();

    // Une proposition déjà faite, restée en attente (page quittée en route) : écrite à la visite suivante, sans appel ni question.
    d = jeu(x => { x.propositions = []; });
    o = await voir(d); await demanderPlan(o.p, true); await o.ctx.close();
    const derniere = d.propositions[4], n0 = d.appels.length;
    derniere.statut = 'brute'; d.seances = d.seances.filter(s => s.date < derniere.bloc);
    o = await voir(d, 1200, LE('2026-10-20T10:05:00+02:00'));
    for (let k = 0; k < 20 && derniere.statut === 'brute'; k++) await pause();
    await pause();
    pb.push(egal([5, 'acceptee', true, 0, null], [n0, derniere.statut, d.seances.some(s => s.date >= derniere.bloc), d.appels.length - n0, await lire(o.p)], 'proposition restée en attente : ses séances écrites sans appel ; rien à proposer'));
    await o.ctx.close();
    // Le même plan sans ses deux derniers blocs : « Compléter » ne demande qu'eux.
    d.propositions = d.propositions.slice(0, 3); d.seances = d.seances.filter(s => s.date < '2027-01-11');
    o = await voir(d, 1200, LE('2026-10-20T10:05:00+02:00'));
    pb.push(egal(['manque', ['2027-01-11', '2027-02-08'], null], [await demanderPlan(o.p, true), d.appels.slice(n0).map(x => x.bloc), await lire(o.p)], '« Compléter mon plan » : les deux blocs manquants, puis plus rien à proposer'));
    await o.ctx.close();

    // IA du mois épuisée : le bouton est grisé et dit pourquoi, « Plus tard » reste ; avec une blessure, le plan peut encore être allégé.
    const EPUISEE = plan => ({ budget: true, part: 1.02, detail: [{ usage: 'plan', part: 1.02 }], pilote: false, prochaine: '2026-11-01', epuise: true, plan });
    for (const [quoi, f, plan, attendu] of [['saison changée', saison, false, [true, true]], ['blessure', CAS[2][1], true, [false, false]]]) {
      d = jeu(x => { f(x); x.utilisationIA = EPUISEE(plan); });
      o = await voir(d, 390); await pause();
      pb.push(egal([attendu, 0], [await o.p.evaluate(() => [document.querySelector('.ps-propose [data-plan-ia]').getAttribute('aria-disabled') === 'true', /épuisée/.test(document.querySelector('.ps-propose').textContent)]), d.appels.length], 'IA du mois épuisée, ' + quoi + ' : ' + (plan ? 'le plan peut encore être allégé' : 'bouton grisé, la raison dessous')));
      await o.ctx.close();
    }

    // « Régler les phases » enregistrées : la mise à jour se propose ; ouvertes par « Construire mon plan » (Personnaliser), les séances suivent, l'accord est déjà donné.
    for (const construire of [false, true]) {
      d = jeu(x => { if (construire) x.propositions = []; });
      d.horloge = '2026-10-20T08:01:00.000Z'; // la réponse arrive après les phases enregistrées, comme en vrai
      o = await voir(d);
      await o.p.evaluate(([k, c]) => window.mrtPreparation.ouvrirPreparer(document.getElementById('saison').__ctx, k, c ? { construire: true } : undefined), [id(3), construire]);
      await o.p.waitForSelector('.cal-preparer'); await o.p.click('.cal-preparer [data-act="enregistrer"]'); await o.p.waitForSelector('.cal-preparer', { state: 'detached' });
      if (construire) { for (let k = 0; k < 40 && d.appels.length < 5; k++) await pause(); await o.p.waitForFunction(() => !document.querySelector('.ps-propose'), null, { timeout: 20000 }); }
      else await o.p.waitForSelector('.ps-propose [data-plan-ia]');
      pb.push(egal([construire ? 5 : 0, construire ? null : 'maj', []], [d.appels.length, ((await lire(o.p)) || {}).type || null, o.erreurs], construire ? '« Personnaliser » : les phases enregistrées, le plan se construit (5 blocs)' : 'phases réglées dans Mon plan : la mise à jour se propose, aucun appel'));
      await o.ctx.close();
    }

    // Course qui change pendant que la page est ouverte (« Ajouter » une préparatoire) : la proposition apparaît aussitôt, sans appel.
    d = jeu(x => x.courses.push(Object.assign({}, x.courses.find(k => k.id === id(1)), { id: id(40), course: 'Trail de l\'Hiver', parcours: null, date: '2027-01-31', statut: 'a_surveiller', inscrit: false, dossard: null, role: null })));
    o = await voir(d);
    await o.p.click('.ps-saison [data-prepa]'); await o.p.waitForSelector('.pp[data-ecran="prepa"]'); await o.p.click('[data-filtre="toutes"]'); await o.p.click('[data-prepa-c="' + id(40) + '"]'); await o.p.waitForSelector('.ps-propose [data-plan-ia]');
    pb.push(egal(['maj', 'Ton plan n\'est plus à jour', 0, []], [(await lire(o.p)).type, (await lire(o.p)).titre, d.appels.length, o.erreurs], 'préparatoire ajoutée : « Ton plan n\'est plus à jour » aussitôt, aucun appel'));
    await o.ctx.close();
    return pb;
  }
};
