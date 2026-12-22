// Contrôles du banc d'essai (voir ../essais.js) : la récupération après une course, la même consigne partout (audit n° 2, lot 2 ;
// spécification Préparation, § 3.3 ; Calendrier, § 4.3).
const { ouvrir, jeuObjectif, egal } = require('../commun');

const PARIS = auj => ({ fuseau: 'Europe/Paris', maintenant: new Date(auj + 'T10:00:00+01:00') });
const LIGNE = 'Récupération jusqu\'au lun. 23 nov. : séances faciles seulement.';

module.exports = {
  // Le Trail du Lac (24 km, dimanche 15 novembre, Préparatoire) ouvre la préparation du Trail des Gorges par 8 jours de récupération.
  async planRecuperation(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const jeu = (profil, f) => { const d = JSON.parse(JSON.stringify(db)); d.profil_entrainement = profil ? [Object.assign({ utilisateur: moi, niveau: 'intermediaire', nb_sorties: 3, jours_course: [2, 4, 7] }, profil)] : []; if (f) f(d); return d; };

    // Durées : un jour par 3 km sans le D+ (Préparatoire, Plaisir) ; après un Objectif, un par mile de km-effort, arrêté par la préparation suivante.
    let { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, jeu({}), {}, PARIS('2026-11-17'));
    await p.waitForSelector('.ps-saison');
    const calc = await p.evaluate(() => {
      const P = window.mrtPreparation, c0 = document.getElementById('saison').__ctx, base = { statut: 'confirmee', etat: 'a_venir', format: 'trail_long', prepaSemaines: 16 };
      const j = (distance, role, dplus) => P.joursRecup(Object.assign({}, base, { distance, dplus: dplus || 0, role }));
      const fin = (d1, d2) => { const c = Object.assign({}, c0, { courses: [Object.assign({}, base, { id: 'a', course: 'A', role: 'objectif', distance: 45, dplus: 2100, date: d1 })].concat(d2 ? [Object.assign({}, base, { id: 'b', course: 'B', role: 'objectif', distance: 52, dplus: 2600, date: d2 })] : []) });
        return P.planSaison(c).reperes.find(r => r.course.id === 'a').recupFin; };
      const s = P.trajectoire(c0, P.planSaison(c0).saisons[0], '2026-11-17'), w = [...s.semaines.values()];
      const seance = (date, libelle) => window.mrtSeancesIA.gardeFous({ recommandation: '', seances: [{ date, type: 'run', libelle, duree_min: 40, distance_km: 6, intensite: 'facile' }] }, c0, '2026-11-16').some(x => /pas de sortie longue/.test(x));
      return { courtes: [10, 21.1, 28, 42.195, 45, 80].map(d => j(d, 'preparatoire', 2000)), plaisir: j(28, 'plaisir', 1200), objectif: j(45, 'objectif', 2100),
        fins: [fin('2026-12-06'), fin('2026-12-06', '2027-04-18'), fin('2026-12-06', '2027-03-07')],
        s1: [w[0].phase, w[0].sortieLongue, w[0].qualite, w[0].seances.qualites, w[0].volume <= 0.7 * s.v0 + 1e-9 || w[0].seances.endurances === 1], s2: [w[1].phase, w[1].sortieLongue > 0],
        ia: [seance('2026-11-22', 'Sortie longue'), seance('2026-11-22', 'Endurance'), seance('2026-11-24', 'Sortie longue')],
        note: window.mrtSeancesIA.contexte(c0, '2026-11-16').semaines.map(x => [x.phase, !!(x.trajectoire && x.trajectoire.sortie_longue === 'aucune')]).slice(0, 2) };
    });
    pb.push(egal([[3, 7, 9, 14, 15, 27], 9, 41], [calc.courtes, calc.plaisir, calc.objectif],
      'durées : 10 km 3 jours, semi 7, 28 km 9, marathon 14, 45 km 15, 80 km 27 (D+ non compté) ; Objectif de 45 km et 2 100 m D+ : 41 jours'));
    pb.push(egal(['2027-01-16', '2026-12-27', '2026-12-21'], calc.fins,
      'Objectif du 6 décembre : 41 jours sans suite ; préparation suivante dès le 28 décembre : jusqu\'à la veille ; dès le lendemain : la règle courte, 15 jours'));
    pb.push(egal([['recuperation', 0, 0, 0, true], ['base', true]], [calc.s1, calc.s2], 'trajectoire : semaine de récupération sans sortie longue ni qualité, 70 % au plus ; la sortie longue revient la semaine d\'après'));
    pb.push(egal([[true, false, false], [['Récupération', true], ['Base', false]]], [calc.ia, calc.note],
      'IA : « Sortie longue » refusée le 22 novembre (récupération), Endurance acceptée, « Sortie longue » acceptée le 24 ; contexte : la semaine en Récupération, sans sortie longue'));
    pb.push(egal([], erreurs, 'erreurs JavaScript'));
    await ctx.close();

    // La même consigne dans Mon plan et dans Mon calendrier, pour trois jours de sortie longue : dimanche, lundi (la semaine d'après est
    // prise aussi), et sans profil (dimanche).
    for (const [nom, profil, phases] of [['dimanche', { jour_long: 7 }, ['recuperation', 'base', 'base']], ['lundi', { jour_long: 1, jours_course: [1, 3, 5] }, ['recuperation', 'recuperation', 'base']], ['sans profil', null, ['recuperation', 'base', 'base']]]) {
      const lus = [];
      for (const page of ['preparation.html', 'calendrier.html']) {
        const o = await ouvrir(nav, page, 390, jeu(profil), page === 'calendrier.html' ? { 'mrt-calendrier-phases': '1' } : {}, PARIS('2026-11-17'));
        await o.p.waitForSelector(page === 'calendrier.html' ? '.cal-s-semaine' : profil ? '.ps-graphe' : '.ps-saison, .pp');
        if (page === 'calendrier.html') {
          const r = await o.p.evaluate(() => ({ titres: [...document.querySelectorAll('.cal-s-semaine')].slice(0, 3).map(e => (e.querySelector('.cal-s-titre').textContent.match(/Récupération|Base/) || [''])[0]),
            lignes: [...document.querySelectorAll('.cal-s-semaine')].slice(0, 3).map(e => [...e.querySelectorAll('.cal-s-recup')].map(x => x.textContent.replace(/\s/g, ' '))),
            jours: [...document.querySelectorAll('.cal-v-rep')].filter(x => /Récup/.test(x.textContent)).length,
            fonds: ['2026-11-16', '2026-11-23', '2026-11-24'].map(j => (document.querySelector('.cal-s-ligne[data-jour-ligne="' + j + '"]').className.match(/ph-\w+/) || [null])[0]),
            large: document.documentElement.scrollWidth > innerWidth }));
          pb.push(egal([phases.map(x => (x === 'base' ? 'Base' : 'Récupération')), [[LIGNE], [LIGNE], []], 0, ['ph-recuperation', 'ph-recuperation', 'ph-base'], false], [r.titres, r.lignes, r.jours, r.fonds, r.large],
            nom + ', Mon calendrier : la phase au titre, la consigne une fois par semaine (n° 35), rien sous les jours, en rose les seuls jours de récupération'));
          lus.push(r.titres.map(x => (x === 'Base' ? 'base' : 'recuperation')));
        } else if (profil) {
          const r = await o.p.evaluate(() => ({ bandeau: document.querySelector('.ps-bandeau .ps-recup').textContent.replace(/\s/g, ' '), detail: document.querySelector('.ps-detail').textContent.replace(/\s+/g, ' ').trim(),
            phases: [...document.querySelectorAll('.ps-g-col')].slice(0, 3).map(e => e.className.match(/ph-(\w+)/)[1]) }));
          pb.push(egal(['Trail du Lac : récupération jusqu\'au lun. 23 nov., séances faciles seulement.', true, true], [r.bandeau, r.detail.includes('Récupération') && r.detail.includes(LIGNE), r.detail.includes('Pas de sortie longue')],
            nom + ', Mon plan : la récupération dans le bandeau (n° 41) et dans le détail de la semaine (n° 34)'));
          lus.push(r.phases);
        }
        pb.push(egal([], o.erreurs, nom + ', ' + page + ', erreurs JavaScript'));
        await o.ctx.close();
      }
      pb.push(egal(lus.map(() => phases), lus, nom + ' : les mêmes phases dans Mon plan et Mon calendrier'));
    }

    // Vue Mois : la couleur jour par jour.
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html#mois=2026-11', 1200, jeu({ jour_long: 7 }), { 'mrt-calendrier-phases': '1' }, PARIS('2026-11-17')));
    await p.waitForSelector('.cal-m2-case');
    pb.push(egal([8, 1, 2], await p.evaluate(() => { const n = c => document.querySelectorAll('.cal-m2-case.ph-' + c).length; const f = j => getComputedStyle(j).backgroundColor;
      const l = [...document.querySelectorAll('.cal-m2-case.ph-recuperation:not(.we)')], b = [...document.querySelectorAll('.cal-m2-case.ph-base:not(.we)')];
      return [[...document.querySelectorAll('.cal-m2-case.ph-recuperation')].filter(x => !x.classList.contains('hors')).length, new Set(l.map(f)).size, new Set([f(l[0]), f(b[0])]).size]; }),
      'vue Mois : 8 cases en Récupération en novembre, d\'un autre fond que les cases en Base'));
    await ctx.close();
    return pb;
  }
};
