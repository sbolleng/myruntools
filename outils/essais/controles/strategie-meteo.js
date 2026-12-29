// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { ouvrir, volet, jeuObjectif, jeuParcours, egal, pause, CAPTURES, DOSSIER, path, rejouer } = require('../commun');

// La stratégie mieux informée (module-objectif-specification.md, § 3.10, « Contexte », et § 3.11, n° 118 et 119) : météo, temps estimés, ravitaillements.
const quand = iso => ({ fuseau: 'Europe/Paris', maintenant: new Date(iso) });
const emp = t => { let h = 5381; for (const ch of String(t || '')) h = ((h << 5) + h + ch.charCodeAt(0)) | 0; return String(h >>> 0); };
const simple = t => (t == null ? null : t.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim());
const TEXTE = 'Stratégie\n## Départ · km 0 à 5\n- Pars facile.', RESUME = { troncons: [{ du_km: 0, au_km: 24, temps_s: 9300, allure: '6:30' }], eau_ml_h: 500, glucides: '', consigne: 'Pars facile' };
const REPONSE = Object.assign({ strategie: '## Bilan\n- Objectif réaliste.\n\n## Météo\n- 26° à 11 h : bois à chaque ravitaillement.', boire_manger: '- 40 g de glucides par heure.' }, RESUME);

module.exports = {
  // De J-7 à la course : la prévision que la stratégie ne connaît pas (118), le lien sous la météo (119) ; l'IA ne part qu'au toucher de « Refaire ».
  async strategieMeteo(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0), adresse = 'course.html?id=' + id(1);
    Object.assign(db.courses.find(c => c.id === id(1)), { latitude: 45, longitude: 6, strategie: TEXTE });
    // strategie_course du jeu : écrite par l'IA (l'empreinte est celle du texte) ; o : ce qui change.
    const jeu = (o, prevu, course) => { const d = JSON.parse(JSON.stringify(db)); Object.assign(d.courses.find(c => c.id === id(1)), { strategie_course: Object.assign({ source: emp(TEXTE) }, RESUME, o) }, course);
      d.persister = true; d.ecritures = []; d.appels = []; d.meteo = { appels: [], prevu }; d.relais = corps => { d.appels.push(corps); return { status: 200, body: REPONSE }; }; return d; };
    const etat = p => p.evaluate(() => { const z = document.querySelector('.st-meteo'), l = document.querySelector('.st-adapter'), vu = x => !!x && !x.hidden && getComputedStyle(x).display !== 'none';
      return [vu(z) ? z.textContent : null, !!z && z.classList.contains('is-discret'), l ? l.textContent : null]; }).then(([t, d, l]) => [simple(t), d, simple(l)]);
    const montrer = async (d, jour, largeur) => { const o = await ouvrir(nav, adresse, largeur || 1200, d, {}, quand(jour)); await o.p.waitForSelector('.pc .mt-meteo .mt-l'); return o; };
    const phrase = p => p.waitForFunction(() => { const z = document.querySelector('.st-meteo'); return z && !z.hidden; });

    // 1. J-8 : la prévision n'est encore qu'une tendance, rien. J-7 : la phrase et le lien ; aucun appel à l'IA, aucune prévision de plus que celle de la page.
    let d = jeu();
    let { p, ctx, erreurs } = await montrer(d, '2026-11-07T10:00:00+01:00');
    await pause(400);
    pb.push(egal([[null, false, null], 1, 0], [await etat(p), d.meteo.appels.length, d.appels.length], 'J-8 : ni phrase, ni lien'));
    await ctx.close();
    d = jeu();
    ({ p, ctx, erreurs } = await montrer(d, '2026-11-08T10:00:00+01:00'));
    await p.waitForSelector('.st-adapter');
    pb.push(egal([1, 0, true], [d.meteo.appels.length, d.appels.length, await p.evaluate(() => document.querySelector('.pc-case .mt-meteo').nextElementSibling.matches('.st-adapter'))], 'J-7 : la prévision lue une seule fois pour la page et la stratégie, rien n\'est demandé à l\'IA ; le lien sous la météo'));
    // Le lien mène à la stratégie, sans rien lancer.
    await p.click('.st-adapter');
    pb.push(egal([['Prévision du jour J : 4° au départ. Ta stratégie ne la connaît pas encore.', false, 'Adapter ma stratégie'], 'parcours', 'proposer', true, 0], [await etat(p), await p.evaluate(() => document.querySelector('.pc').dataset.pcVolet),
      await p.evaluate(() => document.activeElement.dataset.st), await p.evaluate(() => { const r = document.querySelector('.pc-st-tete').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), d.appels.length],
      'J-7 : la phrase sous le titre ; « Adapter ma stratégie » montre la stratégie, « Refaire avec l\'IA » en main, sans lancer l\'IA'));
    // Refaire : la phrase s'efface le temps du choix ; « Garder l'actuelle » la rend ; « Remplacer » range la prévision avec le résumé, le lien part.
    await p.click('[data-st="proposer"]'); await p.waitForSelector('.st-proposition:not([hidden])');
    pb.push(egal([null, 'prévision'], [(await etat(p))[0], d.appels[0].contexte.meteo.source], 'proposition en attente : pas de phrase ; la prévision est partie à l\'IA'));
    await p.click('[data-st="garder"]');
    pb.push(egal('Prévision du jour J : 4° au départ. Ta stratégie ne la connaît pas encore.', (await etat(p))[0], '« Garder l\'actuelle » : la phrase revient'));
    await p.click('[data-st="proposer"]'); await p.waitForSelector('.st-proposition:not([hidden])'); await p.click('[data-st="ok"]');
    await p.waitForFunction(() => /Écrite avec/.test((document.querySelector('.st-meteo') || {}).textContent || ''));
    pb.push(egal([['Écrite avec la prévision du 8 nov. 2026.', true, null], { le: '2026-11-08', depart: 4, max: 4, pluie: 40, vent: 20 }], [await etat(p), d.courses.find(c => c.id === id(1)).strategie_course.meteo], '« Remplacer » : la prévision rangée avec la stratégie, la phrase discrète le dit, plus de lien'));
    pb.push(egal([], erreurs, 'prévision et stratégie, erreurs JavaScript'));
    await ctx.close();

    // 2. Stratégie qui connaît une prévision : à jour, ou nettement changée (5°, 40 points de pluie, 20 km/h de vent).
    const AVANT = { le: '2026-11-04', depart: 4, max: 4, pluie: 40, vent: 20 };
    for (const [prevu, attendu, quoi] of [
      [{ temp: 8, pluie: 70, vent: 35 }, ['Écrite avec la prévision du 4 nov. 2026.', true, null], 'peu changée'],
      [{ temp: 14 }, ['La prévision a changé : 14° au départ (4° avant).', false, 'Adapter ma stratégie'], 'plus chaude de 10°'],
      [{ temp: -2, pluie: 90, vent: 45 }, ['La prévision a changé : −2° au départ (4° avant), pluie 90 % (40 % avant), vent 45 km/h (20 km/h avant).', false, 'Adapter ma stratégie'], 'température, pluie et vent']]) {
      d = jeu({ meteo: AVANT }, prevu);
      ({ p, ctx, erreurs } = await montrer(d, '2026-11-12T10:00:00+01:00', 390));
      await volet(p); await phrase(p);
      pb.push(egal([attendu, false, []], [await etat(p), await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), erreurs], 'prévision ' + quoi + ' ; téléphone, rien ne dépasse'));
      if (CAPTURES) { await p.locator('.pc-strategie').screenshot({ path: path.join(DOSSIER, 'captures', 'strategie-meteo-' + attendu[1] + '.png') }); await volet(p, 'course'); await p.locator('.pc-case:has(.mt-meteo)').screenshot({ path: path.join(DOSSIER, 'captures', 'strategie-meteo-lien.png') }); }
      await ctx.close();
    }

    // 3. Ni phrase ni lien pour une stratégie écrite ou retouchée à la main, même résumée ensuite pour le mode course, ni sans stratégie.
    for (const [o, course, quoi] of [[{ source: 'autre' }, null, 'retouchée à la main'], [{ main: true }, null, 'retouchée, puis résumée'], [{ source: emp('Pars doucement.') }, { strategie: 'Pars doucement.' }, 'écrite à la main'], [{}, { strategie: null }, 'sans stratégie']]) {
      d = jeu(o, null, course);
      ({ p, ctx } = await montrer(d, '2026-11-12T10:00:00+01:00'));
      await pause(300);
      pb.push(egal([null, false, null], await etat(p), quoi + ' : rien'));
      await ctx.close();
    }
    // « Mettre à jour avec l'IA » (117) sur un texte retouché : le résumé est marqué, la prévision ne se signale toujours pas.
    d = jeu({ source: 'autre' }); d.relais = () => ({ status: 200, body: RESUME });
    ({ p, ctx } = await montrer(d, '2026-11-12T10:00:00+01:00'));
    await volet(p); await p.click('[data-st="mode-course"]'); await p.click('.mco-maj button');
    await p.waitForFunction(() => !document.querySelector('.mco-maj'));
    pb.push(egal(true, d.courses.find(c => c.id === id(1)).strategie_course.main, 'mode course préparé d\'après un texte retouché : résumé marqué'));
    await ctx.close();
    return pb;
  },

  // Ce qui part à l'IA en plus (§ 3.10) : météo et chaleur, temps estimés, arrivée visée, ravitaillements ; calculé par le site, sans aucun nom de lieu.
  async strategieContexte(nav, db0) {
    const pb = [];
    const { db, page, c } = jeuParcours(db0, { latitude: 45, longitude: 4, objectif: 'Sub 02:30:00', ravitaillements_details: [{ km: 5, nom: 'Col Fictif', eau: true, solide: false, arret_min: 2 }, { km: 12, nom: 'Hameau Fictif', eau: true, solide: true, arret_min: 3, barriere: '09:45' }],
      barriere_arrivee: '10:45', glucides_h: 50, eau_h: 500 });
    db.profil_entrainement = [{ utilisateur: db.profils[0].id, allure_type: 'vma', vma: 15, fc_max: 190 }];
    db.profils[0].fc_repos = 50;
    db.activites = []; db.courses = db.courses.filter(x => x.etat !== 'courue'); // ni effort récent, ni course courue : la VMA de Mon profil (15 km/h) donne tout
    db.meteo = { appels: [], prevu: { temp: 26, ressenti: 27, rosee: 16, pluie: 10, vent: 12 } };
    const lire = p => p.evaluate(async ([idc]) => {
      const sb = window.mrtSupabase, l = async t => (await sb.from(t).select('*')).data;
      const courses = (await l('courses')).map(x => Object.assign(x, { type: /^trail/.test(x.format || '') ? 'trail' : 'route' })), seances = await l('seances');
      return window.mrtStrategie.contexte(courses.find(x => x.id === idc), { courses, seances });
    }, [c.id]);

    // 1. À J-3, départ 7 h 30, « Sub 02:30:00 » : la prévision de 7 h à 9 h (toute la durée prévue), la chaleur, les ravitaillements, l'arrivée visée.
    let { p, ctx, erreurs } = await ouvrir(nav, page, 1200, db, {}, quand('2027-03-04T10:00:00+01:00'));
    await p.waitForSelector('.pc-titre');
    let r = await lire(p), x = r.contexte;
    pb.push(egal(['prévision', 3, null, ['7 h', '8 h', '9 h'], { heure: '7 h', ciel: 'Couvert', temperature_c: 26, ressenti_c: 27, pluie_pct: 10, vent_km_h: 12, rafales_km_h: 45 }],
      [x.meteo.source, x.meteo.jours_avant, x.meteo.fiabilite || null, x.meteo.heures.map(h => h.heure), x.meteo.heures[0]], 'météo : la prévision de chaque heure, sur la durée prévue d\'un objectif « Sub »'));
    pb.push(egal([{ ralentissement_pct: { de: 3.2, a: 6.5 }, heure_la_plus_chaude: '7 h', extreme: false }, { altitude_m: 940, temperature_c: '19 à 19', ressenti_min_c: 27, vent_max_km_h: 12 }, { le: '2027-03-04', depart: 26, max: 26, pluie: 10, vent: 12 }],
      [x.meteo.chaleur, x.meteo.au_sommet, r.meteo], 'chaleur : 26° et 16° de point de rosée ralentissent de 3,2 à 6,5 % (Mes outils) ; le sommet ; la prévision en bref'));
    pb.push(egal([[{ km: 5, services: ['eau'], arret_min: 2 }, { km: 12, services: ['eau', 'solide'], arret_min: 3, barriere: '9 h 45', barriere_temps_de_course: '02:15:00' }], { barriere: '10 h 45', barriere_temps_de_course: '03:15:00' }, { glucides_g: 50, eau_ml: 500 }],
      [x.course.ravitaillements.map(l => Object.assign({}, l, l.barriere ? { barriere: simple(l.barriere) } : {})), Object.assign({}, x.course.arrivee, { barriere: simple(x.course.arrivee.barriere) }), x.course.reperes_par_heure], 'ravitaillements : services, arrêts, barrières en heure et en temps de course ; repères par heure'));
    const t = x.temps_estimes;
    pb.push(egal([true, 15, true, true, true], [/VMA/.test(t.estimes.d_apres), t.estimes.vma_km_h, t.cette_course.ambitieux.temps < t.cette_course.realiste.temps && t.cette_course.realiste.temps < t.cette_course.assure.temps, t.cette_course.realiste.temps < t.cette_course.realiste_avec_la_chaleur.temps, /^\d+:\d\d \/km$/.test(t.cette_course.realiste.allure)],
      'temps estimés : d\'après la VMA de Mon profil ; Ambitieux, Réaliste, Assuré ; Réaliste ralenti par la chaleur'));
    pb.push(egal([5, 'Z2', '134 à 148 bpm'], [x.course.arrivee_visee.arrets_prevus_min, Object.keys(x.profil.zones_cardiaques)[1], x.profil.zones_cardiaques.Z2], 'arrêts prévus additionnés ; zones cardiaques'));
    pb.push(egal([false, false, false], [/Fictif/.test(JSON.stringify(x)), /Mont-Clair|Gorges/.test(JSON.stringify(x)), /"(lat|lon|latitude|longitude)"/.test(JSON.stringify(x))], 'ni nom de ravitaillement, ni course, ni lieu, ni coordonnées'));

    // 2. Arrivée visée (20 km, objectif 2 h) : la marge seulement si le temps réaliste la permet.
    const A = await p.evaluate(() => { const f = (objectif, r, chaud) => { const a = window.mrtStrategie.arrivee({ objectif, distance: 20 }, r, chaud); return a && [a.de ? a.de + '-' + a.a : a.temps, a.allure_moyenne, a.marge.replace(/ :.*/, '')].concat(a.marge.split(' : ')[1] || []); };
      return [f('02:00:00', 6600), f('Sub 2h', 7000), f('02:00:00', 6600, 6), f('02:00:00', 7600), f('02:00:00', 7000, 5), f('02:00:00', null), f('Finisher', 7000)]; });
    pb.push(egal([['01:53:00-01:55:00', '5:39 /km à 5:45 /km', '4 à 6 % sous l\'objectif', 'le temps réaliste la permet'], ['02:00:00', '6:00 /km', 'aucune', 'l\'objectif est proche du temps réaliste'], ['02:00:00', '6:00 /km', 'aucune', 'l\'objectif est proche du temps réaliste'],
      ['02:00:00', '6:00 /km', 'aucune', 'l\'objectif est plus rapide que le temps réaliste'], ['02:00:00', '6:00 /km', 'aucune', 'avec la chaleur prévue, l\'objectif est plus rapide que le temps réaliste'], ['02:00:00', '6:00 /km', 'aucune', 'pas de temps estimé pour en juger'], null], A,
      'arrivée visée : marge de 4 à 6 % seulement si le temps réaliste, chaleur comprise, la permet'));
    pb.push(egal([], erreurs, 'contexte, erreurs JavaScript'));
    await ctx.close();

    // 3. À J-12 : une tendance. Avant J-15 : « D'habitude », jamais présentée comme une prévision, rien à ranger. Panne : pas de météo, la stratégie se fait quand même.
    for (const [jour, attendu, quoi] of [['2027-02-23T10:00:00+01:00', ['prévision', 'tendance, encore incertaine', true], 'J-12'], ['2027-01-10T10:00:00+01:00', ['habitude', null, false], 'avant J-15'], [null, [null, null, false], 'panne']]) {
      const d = JSON.parse(JSON.stringify(db)); if (!jour) d.meteo = { erreur: true };
      ({ p, ctx } = await ouvrir(nav, page, 1200, d, {}, quand(jour || '2027-03-04T10:00:00+01:00')));
      await p.waitForSelector('.pc-titre');
      r = await lire(p); const m = r.contexte.meteo;
      pb.push(egal([attendu, true], [[m ? m.source : null, (m && m.fiabilite) || null, !!r.meteo], !!r.contexte.course.arrivee_visee], quoi + ' : météo envoyée'));
      if (quoi === 'avant J-15') pb.push(egal(['1 à 9', 4], [m.temperature_c, m.jours_de_pluie_sur_10], 'avant J-15 : les températures et la pluie d\'habitude'));
      await ctx.close();
    }
    // 4. Rien de saisi, compte sans repère : ni ravitaillements détaillés, ni temps ; l'objectif, sans marge.
    const nu = jeuParcours(db0, { ravitaillements_details: null }); nu.db.profil_entrainement = []; nu.db.courses = nu.db.courses.filter(y => y.etat !== 'courue'); nu.db.seances = []; nu.db.activites = [];
    ({ p, ctx } = await ouvrir(nav, nu.page, 1200, nu.db, {}, quand('2027-01-10T10:00:00+01:00')));
    await p.waitForSelector('.pc-titre');
    x = await p.evaluate(async idc => { const l = (await window.mrtSupabase.from('courses').select('*')).data; return (await window.mrtStrategie.contexte(l.find(y => y.id === idc), { courses: l, seances: [] })).contexte; }, nu.c.id);
    pb.push(egal([false, false, [5, 12], '02:32:24', 'aucune : pas de temps estimé pour en juger'], ['ravitaillements' in x.course, 'temps_estimes' in x, x.course.ravitaillements_km, x.course.arrivee_visee.temps, x.course.arrivee_visee.marge], 'rien de saisi : les km seuls, pas de temps estimé, l\'objectif sans marge'));
    await ctx.close();

    // 5. La fonction : les consignes disent quoi faire de ces données, et plus « 4 à 6 % » d'office.
    let demande = null;
    const appel = rejouer('proposer-strategie', { preferences: [], usage_ia: [] }, null, m => { demande = m; return { stop_reason: 'end_turn', model: 'm', usage: {}, content: [{ type: 'text', text: JSON.stringify(REPONSE) }] }; }, { ANTHROPIC_API_KEY: 'x', PILOTES: 'u1' });
    const [statut, rendu] = await appel({ contexte: { meteo: { source: 'prévision' } } });
    pb.push(egal([200, true, true, true, true, false], [statut, /## Météo/.test(rendu.strategie), /arrivee_visee/.test(demande.system), /ralentissement_pct/.test(demande.system), /reperes_par_heure/.test(demande.system), /vise une arrivée 4 à 6 %/.test(demande.system)], 'fonction : consignes sur la météo, l\'arrivée visée et les repères ; plus de marge d\'office'));
    return pb;
  }
};
