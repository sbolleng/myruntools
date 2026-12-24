// Contrôles du banc d'essai (voir ../essais.js) : Mon plan dit vrai à toutes les dates (audit n° 2, lot 1 ; spécification Préparation, § 5.1 bis).
const { ouvrir, jeuObjectif, egal } = require('../commun');

const PARIS = auj => ({ fuseau: 'Europe/Paris', maintenant: new Date(auj + 'T10:00:00+01:00') });
const texte = (p, s) => p.$$eval(s, l => l.map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' / '));

module.exports = {
  // Le fil du plan rejoué sur 18 dates : un trail, un marathon et un 10 km ; jamais « Place à l'affûtage » avant l'affûtage.
  async planPhrases(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const jeu = f => { const d = JSON.parse(JSON.stringify(db)); f(d, d.courses.find(c => c.id === id(3))); return d; };
    const route = (format, distance, dplus) => jeu((d, c) => Object.assign(c, { format, distance, dplus, dmoins: dplus }));
    // Des sorties notées : 3 h le 10 janvier, 1 h 15 les autres dimanches ; ce qui reste au plan est plus court que ce qui a été fait.
    const suivi = jeu(d => { d.seances = d.seances || []; for (let i = 0; i < 12; i++) d.seances.push({ id: '00000000-0000-0000-0009-0000000000' + String(10 + i), utilisateur: d.profils[0].id, type: 'run', libelle: 'Sortie longue', faite: true,
      date: new Date(Date.UTC(2026, 10, 22 + 7 * i)).toISOString().slice(0, 10), duree_s: i === 7 ? 10800 : 4500, distance_km: i === 7 ? 22 : 9 }); });
    const JEUX = { suivi,  trail: jeu(() => {}), marathon: route('route_marathon', 42.2, 100), dix: route('route_10km', 10, 20) };
    const AFF = 'Place à l\'affûtage : 2 semaines plus légères pour arriver frais.', TIENS = 'Tu tiens déjà la distance : on l\'entretient.';
    const pic = (v, depart, parti) => 'Ta plus grosse sortie longue : ' + v + ', la semaine du 15 févr. ' + (parti ? 'Tu es parti de ' : 'Tu pars de ') + depart + '.', semaine = v => 'C\'est la semaine de ta plus grosse sortie longue : ' + v + '.';
    const CAS = [
      ['trail', '2026-10-20', 'Début le lun. 16 nov. 2026', pic('04:00:00', '02:38:00')],
      ['trail', '2026-11-16', 'Semaine 1 sur 16', pic('02:29:00', '01:00:00')],
      ['trail', '2026-11-30', 'Semaine 3 sur 16', pic('02:16:00', '01:00:00', true)],
      ['trail', '2027-01-11', 'Semaine 9 sur 16', pic('01:34:00', '01:00:00', true)],
      ['trail', '2027-02-15', 'Semaine 14 sur 16', semaine('01:06:00')],
      ['suivi', '2027-02-15', 'Semaine 14 sur 16', 'Ta plus grosse sortie longue est passée. Encore du travail : l\'affûtage commence le 22 févr.'],
      ['trail', '2027-02-22', 'Semaine 15 sur 16', AFF],
      ['trail', '2027-03-03', 'Semaine 16 sur 16', AFF],
      ['trail', '2027-03-06', 'Semaine 16 sur 16', AFF],
      ['trail', '2027-03-07', 'Semaine 16 sur 16', 'C\'est aujourd\'hui : départ à 7 h 30.'],
      ['marathon', '2026-11-20', 'Semaine 1 sur 16', pic('16,5 km', '8 km')],
      ['marathon', '2027-01-20', 'Semaine 10 sur 16', pic('10 km', '8 km', true)],
      ['marathon', '2027-02-17', 'Semaine 14 sur 16', semaine('8,5 km')],
      ['marathon', '2027-02-24', 'Semaine 15 sur 16', AFF],
      ['dix', '2027-01-15', 'Semaine 1 sur 8', TIENS],
      ['dix', '2027-02-02', 'Semaine 4 sur 8', TIENS],
      ['dix', '2027-02-18', 'Semaine 6 sur 8', semaine('8 km')],
      ['dix', '2027-02-24', 'Semaine 7 sur 8', AFF]
    ];
    const jouer = async ([nom, auj, place, fil]) => {
      const { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 390, JEUX[nom], {}, PARIS(auj));
      await p.waitForSelector('.ps-fil');
      const tout = await texte(p, '.ps-vue'), phase = await p.evaluate(() => { const e = document.querySelector('.ps-g-col.is-courante'); return e ? [...e.classList].find(c => c.startsWith('ph-')) : null; });
      const cas = nom + ', ' + auj + ' : ', r = [
        egal([place, fil], [await texte(p, '.ps-place'), await texte(p, '.ps-fil')], cas + 'place dans la préparation et fil du plan'),
        // Quelle que soit la phrase : l'affûtage n'est annoncé que pendant l'affûtage, « en côtes » que pour un trail, une durée en hh:mm:ss, pas de double point.
        egal([/^(Place à|C'est aujourd'hui)/.test(fil), false, false], [phase === 'ph-affutage', nom !== 'trail' && nom !== 'suivi' && /côtes/.test(tout), /\.\.|\bundefined\b|\bNaN\b|\d h \d\d (en|la|\()|\d min\b/.test(tout)], cas + 'affûtage annoncé à temps, côtes, formats'),
        // Le jour de la course, départ passé : la phrase dit déjà l'heure, pas de compteur à côté du titre.
        egal(auj !== '2027-03-07', await p.isVisible('.ps-objectif .ob-cpt'), cas + 'compteur à côté du titre'),
        egal([], erreurs, cas + 'erreurs JavaScript')];
      await ctx.close();
      return r;
    };
    for (let i = 0; i < CAS.length; i += 6) pb.push(...(await Promise.all(CAS.slice(i, i + 6).map(jouer))).flat());
    // Alerte « plus dure que » : à partir de 10 % de km-effort en plus (Trail des Gorges : 66 km-effort), pas pour deux courses proches.
    for (const [distance, attendu] of [[50, []], [55, ['Trail du Lac est plus dure que Trail des Gorges']]]) {
      const { p, ctx } = await ouvrir(nav, 'preparation.html', 390, jeu(d => Object.assign(d.courses.find(c => c.id === id(1)), { date: '2026-12-06', distance, dplus: 2100 })), {}, PARIS('2026-11-20'));
      await p.waitForSelector('.ps-fil');
      pb.push(egal(attendu, await p.$$eval('[data-alerte="plus-longue"]', l => l.map(e => e.textContent)), 'Préparatoire de ' + distance + ' km et 2 100 m : ' + (attendu.length ? 'plus dure de 15 %, signalée' : 'plus dure de 8 %, rien')));
      await ctx.close();
    }
    return pb;
  },

  // Après l'Objectif (n° 38 à 40) : résultat à saisir puis affiché, récupération, prochain Objectif ; avec une suite déjà choisie, une ligne du bandeau.
  async planApresCourse(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const course = (d, n) => d.courses.find(c => c.id === id(n));
    const jeu = f => { const d = JSON.parse(JSON.stringify(db)); course(d, 7).statut = 'option'; if (f) f(d); return d; };
    const vue = async (d, auj, w) => { const o = await ouvrir(nav, 'preparation.html', w || 390, d, {}, PARIS(auj)); await o.p.waitForSelector('.ps-vue, .pp'); await o.p.waitForTimeout(150); return o; };
    const lire = async p => [await texte(p, '.ps-titre'), await texte(p, '.ps-sous'), await texte(p, '.ps-courue [data-resultat], .ps-resultat'), await texte(p, '.ps-bandeau > *'), await p.locator('.ps-graphe, [data-prepa], .pp').count()];
    const RECUP = 'Récupération jusqu\'au sam. 17 avr. : séances faciles seulement. / Choisir ton prochain Objectif';
    let { p, ctx, erreurs } = await vue(jeu(), '2027-03-08');
    pb.push(egal([['Trail des Gorges', 'Course courue · dim. 7 mars 2027', 'Saisir ton résultat', RECUP, 0], [], false], [await lire(p), erreurs, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)],
      'lendemain de l\'Objectif : la course, « Saisir ton résultat », la récupération et le prochain Objectif ; plus le parcours d\'un compte neuf'));
    await p.click('[data-resultat]');
    await p.waitForSelector('.fc-form, .mc-voile input[data-duree]');
    pb.push(egal(1, await p.locator('.mc-voile').count(), '« Saisir ton résultat » : la fiche du résultat s\'ouvre'));
    await ctx.close();
    ({ p, ctx } = await vue(jeu(d => Object.assign(course(d, 3), { etat: 'courue', temps: 25960 })), '2027-03-07'));
    pb.push(egal(['Trail des Gorges', 'Course courue · dim. 7 mars 2027', '07:12:40', RECUP, 0], await lire(p), 'résultat saisi le jour même : le temps à la place du bouton'));
    await p.click('[data-parcours]');
    await p.waitForSelector('.pp');
    await p.click('[data-pp="fermer"]');
    pb.push(egal('07:12:40', await texte(p, '.ps-resultat'), '« Choisir ton prochain Objectif » : le parcours ; fermé sans choisir, retour à la course'));
    await ctx.close();
    ({ p, ctx } = await vue(jeu(d => Object.assign(course(d, 3), { etat: 'courue', dnf: true, temps: null })), '2027-04-17'));
    pb.push(egal('DNF', (await lire(p))[2], 'dernier jour de la récupération, abandon : « DNF »'));
    await ctx.close();
    ({ p, ctx } = await vue(jeu(), '2027-04-18'));
    pb.push(egal([1, 0], [await p.locator('.pp').count(), await p.locator('.ps-courue').count()], 'récupération finie : le parcours « Construire mon plan »'));
    await ctx.close();
    // Un autre Objectif confirmé (Trail des Crêtes, 28 août) : la page passe à lui, la récupération et le résultat dans le bandeau.
    ({ p, ctx } = await vue(jeu(d => { course(d, 7).statut = 'confirmee'; }), '2027-03-08'));
    pb.push(egal(['Trail des Crêtes', 'Trail des Gorges : récupération jusqu\'au sam. 17 avr. · Saisir ton résultat', 0], [await texte(p, '.ps-titre'), await texte(p, '.ps-recup'), await p.locator('.ps-courue').count()],
      'un autre Objectif confirmé : la page passe à lui, une ligne rappelle la récupération et le résultat à saisir'));
    await ctx.close();
    // Site partagé : ni bouton ni prochain Objectif.
    const autre = '00000000-0000-0000-0000-00000000000b';
    ({ p, ctx } = await (async () => { const d = jeu(); d.courses = d.courses.filter(c => c.utilisateur !== autre).map(c => Object.assign({}, c, { utilisateur: autre }));
      d.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] }; d.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
      const o = await ouvrir(nav, 'preparation.html', 390, d, { 'mrt-vue': autre }, PARIS('2027-03-08')); await o.p.waitForSelector('.ps-courue'); return o; })());
    pb.push(egal([0, 'Récupération jusqu\'au sam. 17 avr. : séances faciles seulement.'], [await p.locator('[data-resultat], [data-parcours]').count(), await texte(p, '.ps-bandeau > *')], 'site partagé : la course et la récupération, sans bouton'));
    await ctx.close();
    return pb;
  },

  // Le graphique (n° 33, 34, 37 ; briques, Préparation 3.59) : une brique pleine par séance faite ; la sortie longue « faite » au détail
  // quand elle l'est (85 %) ou la semaine finie ; « max. » en km-effort ; la légende du « i ».
  async planGraphique(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const seance = (date, min) => ({ id: '00000000-0000-0000-0009-0000000000' + date.slice(8), utilisateur: db.profils[0].id, type: 'run', libelle: 'Endurance', faite: true, date, duree_s: min * 60, distance_km: min / 7.5 });
    // Mercredi 18 novembre 2026, semaine 1 : sortie longue prévue de 02:10:00 (depuis les 02:00:00 du 8 novembre) ; 85 % : 01:50:30.
    for (const [min, faite, nom] of [[50, false, 'un footing de 50 min : pas « faite »'], [110, false, '1 h 50, juste sous 85 % : pas « faite »'], [111, true, '1 h 51, 85 % atteints : « faite »']]) {
      const d = JSON.parse(JSON.stringify(db)); d.courses.find(c => c.id === id(1)).statut = 'a_surveiller'; d.seances = [seance('2026-11-08', 120), seance('2026-11-17', min)];
      const { p, ctx } = await ouvrir(nav, 'preparation.html', 390, d, {}, PARIS('2026-11-18'));
      await p.waitForSelector('.ps-graphe');
      pb.push(egal([faite, 1], [/· faite 0/.test(await texte(p, '.ps-detail-sl')), await p.locator('.ps-g-col.is-courante .ps-g-b.is-faite').count()], 'semaine en cours, ' + nom + ' (' + await texte(p, '.ps-detail-sl') + ')'));
      if (min === 50) {
        const boite = () => p.evaluate(() => { const b = document.querySelector('[data-legende]'), a = getComputedStyle(b, '::after'); return [parseFloat(a.width) >= 44, parseFloat(a.height) >= 44, b.getAttribute('aria-expanded'), document.querySelector('#ps-g-legende').hidden]; });
        pb.push(egal([true, true, 'false', true], await boite(), 'le « i » du graphique : 44 px à toucher, légende repliée'));
        await p.click('[data-legende]');
        pb.push(egal([[true, true, 'true', false], 'Sortie longue / Endurance et autres / Base / Allègement / Développement / Affûtage / Course / km-effort : distance + D+ ÷ 100 · max. : la semaine la plus chargée'], [await boite(), await texte(p, '#ps-g-legende > span')], 'le « i » ouvre la légende : types, phases, course, « max. »'));
        pb.push(egal([true, 'Volume'], [/^max\. \d+ km-effort$/.test(await texte(p, '.ps-g-max')), (await texte(p, '.ps-graphe .ps-libelle')).trim()], '« Volume », « max. » en km-effort'));
      }
      await ctx.close();
    }
    // Le D+ au millier près d'une espace, au Calendrier et dans la fenêtre d'une séance ; l'allure en « 6:40 /km ».
    const d = JSON.parse(JSON.stringify(db)); d.seances = [Object.assign(seance('2026-11-18', 120), { denivele_m: 1350, distance_km: 18, faite: true, ressenti: 4 })];
    const { p, ctx } = await ouvrir(nav, 'calendrier.html', 1200, d, {}, PARIS('2026-11-18'));
    await p.waitForSelector('.cal-s-ligne');
    const semaine = await texte(p, '.cal-s-ligne[data-jour-ligne="2026-11-18"]');
    await p.click('.cal-s-ligne[data-jour-ligne="2026-11-18"] [data-edit]');
    await p.waitForSelector('.cal-lire-chiffres');
    const fen = await texte(p, '.cal-lire-chiffres');
    pb.push(egal([true, true, true], [/1 350 m D\+/.test(semaine), /1 350 m/.test(fen), /6:40 \/km/.test(fen)], 'Calendrier et fenêtre d\'une séance : « 1 350 m », « 6:40 /km » (' + semaine + ' | ' + fen + ')'));
    await ctx.close();
    return pb;
  }
};
