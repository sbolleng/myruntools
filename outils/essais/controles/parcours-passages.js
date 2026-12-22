// Passages d'une course (module-objectif-specification.md, § 3.4, n° 95 à 101 ; F66, F67 ; § 10) : arrêts, barrières horaires, glucides et eau à prévoir,
// météo de chaque passage. Même course fictive que lecture-parcours.js (commun.js, jeuParcours) : 20 km, ravitaillements 5 et 12, 7 h 30, 02:32:24.
const { ouvrirDeplie, PARIS, egal, jeuParcours } = require('../commun');
const simple = t => String(t).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
// Samedi 31 octobre 2026 : 11 jours après la date du banc (prévision possible).
const PLAN = { date: '2026-10-31', format: 'trail_court', barriere_arrivee: '10:00', glucides_h: 50, eau_h: 600,
  ravitaillements_details: [{ km: 5, nom: 'La Ferme', eau: true, solide: true, arret_min: 5, barriere: '09:15' }, { km: 12, nom: 'Le Moulin', eau: true, solide: false }] };
const VIDE = { barriere_arrivee: null, glucides_h: null, eau_h: null, ravitaillements_details: null };
const lu = p => p.waitForSelector('.tr-carte .leaflet-overlay-pane path', { timeout: 8000, state: 'attached' });
// Ce qui se voit d'une ligne : ses cellules affichées, chacune avec ses étages affichés.
const vues = async p => (await p.evaluate(() => [...document.querySelectorAll('.lp-ravitos .lp-ligne')].map(l => [...l.children].filter(s => s.offsetParent).map(s => [...s.children].filter(x => x.offsetParent).map(x => (x.matches('.lp-meteo') ? '[m]' : x.textContent)).join(' / ')).join(' | ')))).map(simple);
const tetes = p => p.evaluate(() => [...document.querySelectorAll('.lp-ravitos .lp-tete > span')].filter(x => x.offsetParent).map(x => x.textContent));
const note = async p => simple(await p.evaluate(() => (document.querySelector('.lp-ravitos .lp-note') || { textContent: '' }).textContent));
const depasse = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.lp-ravitos .lp-ligne > *, .sp-ligne > *, .sp-grille > *')].some(x => x.offsetParent && (x.getBoundingClientRect().right > x.parentNode.getBoundingClientRect().right + 1 || (x.matches('.lp-n') && x.scrollWidth > x.clientWidth + 1))));
const deplierFiche = p => p.evaluate(() => { const g = document.getElementById('fc-ravitaillements_km').closest('.fc-grille'); if (g.hidden) g.previousElementSibling.click(); });

module.exports = {
  // Arrêts (95), barrières (96, 101), marge (97), à prévoir (99) : le tableau, puis les cas de calcul.
  async planPassages(nav, db0) {
    const pb = [];
    const voir = async (w, champs) => {
      const { db, page } = jeuParcours(db0, champs);
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, w, db, {}, PARIS);
      await lu(p); await p.waitForFunction(() => !document.querySelector('.lp-meteo:empty'));
      const r = { lignes: await vues(p), tetes: await tetes(p), note: await note(p), depasse: await depasse(p), retards: await p.locator('.is-retard').count() };
      pb.push(egal([], erreurs, 'passages, erreurs JavaScript'));
      if (w === 1200 && champs === PLAN) {
        // Cas de calcul, sans mise en page (heures en secondes depuis le départ).
        const calc = await p.evaluate(() => {
          const L = c => window.mrtLectureParcours.lignes(Object.assign({ etat: 'a_venir', type: 'route', distance: 60, date: '2026-10-31', heure: '20:00:00', objectif: '06:00:00', ravitaillements_km: [10, 50] }, c), null);
          const bar = c => L(c).map(x => [x.barriere, x.marge]);
          const d = (a, b) => [{ km: 10, barriere: a }, { km: 50, barriere: b }];
          const temps = c => L(c).map(x => x.passage && x.passage.s / 60);
          return {
            nuit: bar({ ravitaillements_details: d('21:30', '01:10'), barriere_arrivee: '03:00' }),
            jour: bar({ ravitaillements_details: null, barriere_arrivee: 'lun 16:30' }),
            sansHeure: bar({ heure: null, ravitaillements_details: d('21:30', null), barriere_arrivee: 'dim 03:00' }),
            courue: L({ etat: 'courue', ravitaillements_details: [{ km: 10, barriere: '21:30', arret_min: 5 }], barriere_arrivee: '03:00', glucides_h: 50 }).map(x => [x.barriere, x.arret, x.prevoir]),
            arrets: temps({ ravitaillements_details: [{ km: 10, arret_min: 30 }, { km: 50, arret_min: 30 }] }), sans: temps({}),
            trop: temps({ ravitaillements_details: [{ km: 10, arret_min: 200 }, { km: 50, arret_min: 200 }] }),
            // Stratégie : passage visé au km 10 (1 h) et au km 60 (6 h) ; l'arrêt du km 10 ne décale que ce qui suit.
            strategie: temps({ ravitaillements_km: [10, 35], ravitaillements_details: [{ km: 10, arret_min: 30 }], strategie_course: null, strategie: 'Stratégie\n## Départ · km 0 à 10\n- Passage visé : 1:00:00\n\n## Suite · km 10 à 60\n- Passage visé : 6:00:00' }),
            eau: L({ eau_h: 700 }).map(x => x.prevoir), deux: L({ glucides_h: 60, eau_h: 450, ravitaillements_details: [{ km: 10, arret_min: 30 }] }).map(x => x.prevoir)
          };
        });
        pb.push(egal([['21 h 30', 30 * 60], ['dim. 1 h 10', 10 * 60], ['dim. 3 h', 3600]], calc.nuit, 'barrières de nuit : la première fois que l\'heure passe, le lendemain nommé ; marge'));
        pb.push(egal([[null, null], [null, null], ['lun. 16 h 30', (44.5 - 6) * 3600]], calc.jour, 'barrière avec son jour : le lundi, 44 h 30 après le départ'));
        pb.push(egal([['21 h 30', null], [null, null], ['dim. 3 h', null]], calc.sansHeure, 'sans heure de départ : la barrière seule, sans marge'));
        pb.push(egal([[null, 0, null], [null, 0, null], [null, 0, null]], calc.courue, 'course courue : ni barrière, ni arrêt, ni à prévoir'));
        pb.push(egal([[60, 300, 360], [50, 280, 360]], [calc.sans, calc.arrets], 'arrêts : 30 min aux km 10 et 50, l\'arrivée ne bouge pas'));
        pb.push(egal([null, null, 360], calc.trop, 'arrêts plus longs que la course : pas d\'estimation'));
        pb.push(egal([60, 210, 360], calc.sans && calc.strategie && [calc.strategie[0], calc.strategie[1] - 15, calc.strategie[2]], 'stratégie : son passage tel quel, l\'arrêt ne compte qu\'après'));
        pb.push(egal([[700, 2800, 700], [[55, 400], [220, 1650], [55, 400]]], [calc.eau.map(x => x.eau), calc.deux.map(x => [x.glucides, x.eau])], 'à prévoir : au plus proche 5 g et 50 ml, arrêts non comptés'));
      }
      await ctx.close();
      return r;
    };
    const [grand, tel, nu, finisher] = await Promise.all([voir(1200, PLAN), voir(390, PLAN), voir(1200, Object.assign({}, PLAN, VIDE)), voir(1200, Object.assign({}, PLAN, { objectif: 'Finisher' }))]);
    const NOTE = '≈ : estimé d\'après ton objectif, réparti selon le km-effort, arrêts compris. Marge : à la sortie du ravitaillement. À prévoir depuis le ravitaillement précédent : 50 g de glucides et 600 ml d\'eau par heure. Météo à l\'heure et à l\'altitude du passage.';
    pb.push(egal({ lignes: ['La Ferme / Eau · Solide / [m] | 5 / +5 km | +300 m / 0 m | ≈ 8 h 16 / 00:46:00 / arrêt 5 min | 9 h 15 / 54 min d\'avance | 40 g / 450 ml', 'Le Moulin / Eau / [m] | 12 / +7 km | 0 m / −100 m | ≈ 9 h 02 / 01:32:00 | — | 35 g / 400 ml',
      'Arrivée / [m] | 20 / +8 km | +240 m / −440 m | 10 h 02 / 02:32:24 | 10 h / 2 min de retard | 50 g / 600 ml'], tetes: ['Lieu', 'Km', 'D+ / D−', 'Passage', 'Barrière', 'À prévoir'], note: NOTE, depasse: false, retards: 1 },
      grand, 'ordinateur : arrêt sous le passage, barrière et marge, à prévoir ; le retard en Alerte'));
    pb.push(egal({ lignes: ['La Ferme / Eau · Solide / [m] | 5 / +5 km | +300 m / 0 m | ≈ 8 h 16 / 00:46:00 | Arrêt / 5 min | Barrière / 9 h 15 / 54 min d\'avance | À prévoir / 40 g / 450 ml', 'Le Moulin / Eau / [m] | 12 / +7 km | 0 m / −100 m | ≈ 9 h 02 / 01:32:00 | À prévoir / 35 g / 400 ml',
      'Arrivée / [m] | 20 / +8 km | +240 m / −440 m | 10 h 02 / 02:32:24 | Barrière / 10 h / 2 min de retard | À prévoir / 50 g / 600 ml'], tetes: ['Lieu', 'Km', 'D+ / D−', 'Passage'], note: NOTE, depasse: false, retards: 1 },
      tel, 'téléphone : une ligne chacun sous les chiffres, rien pour une barrière absente'));
    pb.push(egal([['Lieu', 'Km', 'D+ / D−', 'Passage'], '≈ : estimé d\'après ton objectif, réparti selon le km-effort. Météo à l\'heure et à l\'altitude du passage.'], [nu.tetes, nu.note], 'rien de saisi : le tableau d\'avant'));
    pb.push(egal([['Lieu', 'Km', 'D+ / D−', 'Barrière'], 'À prévoir (50 g de glucides et 600 ml d\'eau par heure) : il manque un temps visé dans l\'objectif de la course.', 'La Ferme / Eau · Solide | 5 / +5 km | +300 m / 0 m | 9 h 15'], [finisher.tetes, finisher.note, finisher.lignes[0]], 'Finisher : la barrière sans marge, et ce qui manque est dit'));
    return pb;
  },

  // Saisie (88, 95, 96, 100, 101), sur la page et dans la fiche ; base sans l'évolution 071.
  async saisiePlan(nav, db0) {
    const pb = [];
    const rv = (p, k, i) => p.locator('.sp-ligne [data-rv="' + k + '"]').nth(i), rc = (p, k) => p.locator('[data-rc="' + k + '"]');
    const msg = async p => simple(await p.textContent('.sp-msg'));
    const page = async w => {
      const { db, page: url, c } = jeuParcours(db0, Object.assign({}, PLAN, VIDE));
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, url, w, db, {}, w === 390 ? Object.assign({}, PARIS, { mobile: true }) : PARIS);
      const range = () => db.courses.find(x => x.id === c.id);
      await lu(p); await p.click('[data-lp="modifier"]');
      pb.push(egal([false, 'Barrière le lendemain ou après : ajoute le jour (« dim. 16:30 »). | Repère au-delà de 2 h 30 : 60 à 70 g de glucides par heure, jusqu\'à 90 g si ton estomac y est entraîné.'], [await depasse(p), simple((await p.locator('.sp-aide').allTextContents()).join(' | '))], 'saisie (' + w + ' px) : rien ne dépasse, le repère de cette course'));
      await rv(p, 'arret', 0).fill('5 min'); await rv(p, 'barriere', 0).fill('9h15'); await rv(p, 'barriere', 1).fill('25:00'); await rc(p, 'barriere_arrivee').fill('Dimanche 1 h 05'); await rc(p, 'glucides_h').fill('50'); await rc(p, 'eau_h').fill('5000');
      await p.click('.lp-saisie [type="submit"]');
      pb.push(egal(['Barrière illisible (ex. 14:30, ou dim. 14:30).', 2, null], [await msg(p), await p.locator('.lp-saisie [aria-invalid="true"]').count(), range().glucides_h], 'saisie : la barrière et l\'eau illisibles signalées, rien de rangé'));
      await rv(p, 'barriere', 1).fill('');
      await p.click('.lp-saisie [type="submit"]');
      pb.push(egal('Eau par heure : un nombre de 1 à 3 000.', await msg(p), 'saisie : puis l\'eau'));
      await rc(p, 'eau_h').fill('600'); await rv(p, 'arret', 1).fill('x'); await p.click('.lp-saisie [type="submit"]');
      pb.push(egal('Arrêt illisible : des minutes (ex. 5).', await msg(p), 'saisie : un arrêt illisible'));
      await rv(p, 'arret', 1).fill('0'); await p.click('.lp-saisie [type="submit"]'); await p.waitForSelector('.lp-saisie', { state: 'detached' });
      const r = range();
      pb.push(egal([[5, 12], [{ km: 5, nom: null, eau: false, solide: false, arret_min: 5, barriere: '09:15' }], 'dim 01:05', 50, 600], [r.ravitaillements_km, (r.ravitaillements_details || []).filter(x => x.km === 5), r.barriere_arrivee, r.glucides_h, r.eau_h], 'rangé : arrêt, barrières et repères'));
      pb.push(egal(true, (await vues(p))[2].includes('dim. 1 h 05'), 'le tableau suit : la barrière du lendemain'));
      // Rouvert : les valeurs relues ; Annuler ne range rien.
      await p.click('[data-lp="modifier"]');
      pb.push(egal(['5', '9:15', 'dim. 1:05', '50', '600'], [await rv(p, 'arret', 0).inputValue(), await rv(p, 'barriere', 0).inputValue(), await rc(p, 'barriere_arrivee').inputValue(), await rc(p, 'glucides_h').inputValue(), await rc(p, 'eau_h').inputValue()], 'saisie rouverte : les valeurs rangées'));
      await rc(p, 'glucides_h').fill('80');
      pb.push(egal(true, await p.evaluate(() => window.mrtSaisieParcours.modifiee(document.body)), 'un repère changé compte comme une modification'));
      await p.click('[data-sp="annuler"]');
      pb.push(egal(50, range().glucides_h, 'Annuler : rien de rangé'));
      // Dans la fiche, les mêmes champs.
      if (w === 1200) {
        await p.click('[data-ob="modifier"]'); await p.waitForSelector('.fc-fiche'); await deplierFiche(p);
        await rc(p, 'eau_h').fill(''); await rv(p, 'arret', 1).fill('10');
        await p.click('.fc-plein'); await p.waitForSelector('.fc-fiche', { state: 'detached' });
        pb.push(egal([null, 50, 'dim 01:05', 10], [range().eau_h, range().glucides_h, range().barriere_arrivee, range().ravitaillements_details.find(x => x.km === 12).arret_min], 'fiche : les mêmes champs, un repère vidé est effacé'));
      }
      pb.push(egal([], erreurs, 'saisie (' + w + ' px), erreurs JavaScript'));
      await ctx.close();
    };
    // Base sans l'évolution 071 : une course existante n'a pas ces champs ; une nouvelle est rangée sans eux, et c'est dit.
    const sansBase = async () => {
      const { db, page: url, c } = jeuParcours(db0, { ravitaillements_details: null });
      ['barriere_arrivee', 'glucides_h', 'eau_h'].forEach(k => db.courses.forEach(x => { delete x[k]; }));
      db.colonnesAbsentes = ['barriere_arrivee', 'glucides_h', 'eau_h'];
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, url, 1200, db, {}, PARIS);
      await lu(p); await p.click('[data-lp="modifier"]');
      pb.push(egal([0, 2], [await p.locator('[data-rc]').count(), await p.locator('[data-rv="arret"]').count()], 'sans l\'évolution 071 : pas de repères, l\'arrêt et la barrière restent'));
      await rv(p, 'arret', 0).fill('5'); await p.click('.lp-saisie [type="submit"]'); await p.waitForSelector('.lp-saisie', { state: 'detached' });
      pb.push(egal(5, db.courses.find(x => x.id === c.id).ravitaillements_details[0].arret_min, 'sans l\'évolution 071 : l\'arrêt se range'));
      await p.goto(p.url().replace(/course\.html.*/, 'objectif.html')); await p.click('[data-cs="ajouter"]'); await p.waitForSelector('.fc-fiche');
      await p.fill('#fc-course', 'Trail des Lacs'); await p.fill('#fc-date', '2027-06-12'); await p.dispatchEvent('#fc-date', 'change');
      await p.selectOption('#fc-type', 'trail'); await p.selectOption('#fc-format', { index: 1 }); await p.fill('#fc-distance', '30');
      await deplierFiche(p); await p.click('[data-rv-act="ajouter"]'); await rv(p, 'km', 0).fill('10'); await rv(p, 'arret', 0).fill('3'); await rc(p, 'glucides_h').fill('60'); await p.click('.fc-plein');
      await p.waitForFunction(() => /mais pas la barrière de l.arrivée ni les repères par heure/.test(document.body.innerText));
      const neuve = db.courses.find(x => x.course === 'Trail des Lacs');
      pb.push(egal([[10], 3, false], [neuve && neuve.ravitaillements_km, neuve && neuve.ravitaillements_details[0].arret_min, !!neuve && 'glucides_h' in neuve], 'nouvelle course sans l\'évolution 071 : rangée sans les repères, et c\'est dit'));
      pb.push(egal([], erreurs.filter(e => !/400/.test(e)), 'sans l\'évolution 071, erreurs JavaScript'));
      await ctx.close();
    };
    await Promise.all([page(1200), page(390), sansBase()]);
    return pb;
  },

  // Rubriques (Objectif, § 3.4 ; design, § 3) : Parcours comme Logistique, sur la page et dans la fiche ; le bouton d'ajout à la même place en lecture et en saisie.
  async rubriquesCourse(nav, db0) {
    const pb = [];
    // Titres d'un bloc, leur style (un seul attendu) et ceux qui portent un filet.
    const lire = (p, sel) => p.evaluate(x => { const v = [...document.querySelectorAll(x + ' .mrt-rub-titre')].filter(t => t.offsetParent), s = t => { const c = getComputedStyle(t); return [c.fontFamily, c.fontSize, c.fontWeight, c.color, c.textTransform].join(); };
      return { titres: v.map(t => t.textContent.trim()), styles: [...new Set(v.map(s))], filets: v.map(t => { const r = t.closest('.mrt-rubrique'); return !!r && parseFloat(getComputedStyle(r).borderTopWidth) > 0 || (!!r && r === r.parentNode.firstElementChild && !!r.parentNode.closest('.mrt-rubrique') && parseFloat(getComputedStyle(r.parentNode.closest('.mrt-rubrique')).borderTopWidth) > 0); }) }; }, sel);
    const place = (p, sel) => p.evaluate(x => { const b = document.querySelector(x), t = b.closest('.mrt-rubrique').querySelector('.mrt-rub-titre').getBoundingClientRect(), r = b.getBoundingClientRect(); return [b.textContent.trim(), b.className, Math.round(r.left - t.left), Math.round(r.top - t.bottom), Math.round(r.height)]; }, sel);
    await Promise.all([1200, 390].map(async w => {
      const { db, page } = jeuParcours(db0, Object.assign({}, PLAN, VIDE, { ravitaillements_km: null, strategie: 'Stratégie\nPartir doucement.\n\nBoire et manger\nBoire tôt.' }));
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, w, db, {}, PARIS);
      await lu(p); await p.evaluate(() => { document.querySelector('#logistique').open = true; }); await p.waitForSelector('#logistique .lg-ajouter');
      const parcours = await lire(p, '#parcours'), logis = await lire(p, '#logistique'), lecture = await place(p, '#parcours .lp-vide .mrt-btn');
      pb.push(egal([['Points clés', 'Ravitaillements', 'Stratégie de course'], [true, true, true], logis.styles], [parcours.titres, parcours.filets, parcours.styles], 'page (' + w + ' px) : les rubriques de Parcours, un filet avant chacune, le style de Logistique'));
      pb.push(egal([1, 'Stratégie complète'], [logis.styles.length, simple(await p.textContent('.pc-st-complet > summary'))], 'un seul style ; « Stratégie complète », sans nombre de parties'));
      pb.push(egal(['Ajouter un ravitaillement', 'mrt-btn'], lecture.slice(0, 2), 'page sans ravitaillement : le bouton de la saisie'));
      await p.click('#parcours .lp-vide .mrt-btn'); await p.waitForSelector('.lp-saisie .sp-ligne');
      pb.push(egal([['Points clés', 'Ravitaillements', 'Arrivée', 'À prévoir par heure', 'Stratégie de course'], logis.styles], await lire(p, '#parcours').then(r => [r.titres, r.styles]), 'saisie sur la page : les mêmes titres'));
      await p.click('[data-sp="annuler"]'); await p.click('[data-ob="modifier"]'); await p.waitForSelector('.fc-fiche'); await deplierFiche(p);
      await p.evaluate(() => { const b = document.querySelector('.fc-bloc-titre[data-bloc="logistique"]'); if (b.getAttribute('aria-expanded') === 'false') b.click(); }); await p.waitForSelector('.fc-logistique .lg-ajouter');
      const fiche = await lire(p, '.fc-fiche');
      pb.push(egal([['Ravitaillements', 'Arrivée', 'À prévoir par heure', 'Stratégie de course', 'Logement', 'Transport', 'Matériel', 'Notes complémentaires'], logis.styles], [fiche.titres, fiche.styles], 'fiche (' + w + ' px) : les mêmes rubriques, Notes complémentaires comprises'));
      pb.push(egal(lecture, await place(p, '.fc-fiche [data-rv-act="ajouter"]'), 'fiche (' + w + ' px) : le même bouton, à la même place sous le titre'));
      pb.push(egal([], erreurs, 'rubriques (' + w + ' px), erreurs JavaScript'));
      await ctx.close();
    }));
    return pb;
  },

  // Météo de chaque passage (98) : à partir de J-15, un seul appel, à l'heure et à l'altitude du passage.
  async meteoPassages(nav, db0) {
    const pb = [];
    const voir = async (champs, meteo) => {
      const { db, page } = jeuParcours(db0, Object.assign({}, PLAN, champs)); db.meteo = Object.assign({ appels: [] }, meteo);
      const { p, ctx, erreurs } = await ouvrirDeplie(nav, page, 1200, db, {}, PARIS);
      await lu(p); await p.waitForFunction(() => !document.querySelector('.lp-meteo:empty'));
      const r = { lignes: await p.evaluate(() => [...document.querySelectorAll('.lp-ravitos .lp-ligne')].map(l => { const m = l.querySelector('.lp-meteo'); return m && [...m.querySelectorAll('svg')].map(x => x.getAttribute('aria-label')).join(' ') + ' ' + [...m.querySelectorAll('.mt-v')].map(x => { const c = x.cloneNode(true); c.querySelector('svg').remove(); return c.textContent; }).join(' '); })), note: /Météo[^.]*\./.exec(await note(p) || '') };
      r.lignes = r.lignes.map(x => x && simple(x)); r.note = r.note && r.note[0];
      r.appels = db.meteo.appels.map(u => new URL(u).searchParams).filter(u => u.get('latitude').includes(','));
      pb.push(egal([], erreurs, 'météo des passages, erreurs JavaScript'));
      await ctx.close();
      return r;
    };
    const [prevue, loin, panne, nuit] = await Promise.all([voir({}), voir({ date: '2026-11-05' }), voir({}, { erreur: true }), voir({ date: '2026-11-04', heure: '22:30:00' })]);
    // Simulée (commun.js) : température = heure + 20 − altitude ÷ 100, pluie = 5 % × heure ; 8 h à 800 m, 9 h à 700 m, 10 h à 500 m.
    pb.push(egal(['Couvert Pluie 20° 40 %', 'Couvert Pluie 22° 45 %', 'Couvert Pluie 25° 50 %'], prevue.lignes, 'J-11 : le ciel, la température et la pluie à l\'heure et à l\'altitude de chaque passage'));
    pb.push(egal([1, '800,700,500', '2026-10-31', 'Météo à l\'heure et à l\'altitude du passage.'], [prevue.appels.length, prevue.appels[0].get('elevation'), prevue.appels[0].get('end_date'), prevue.note], 'un seul appel pour tous les passages'));
    pb.push(egal([[null, null, null], null, 0], [loin.lignes, loin.note, loin.appels.length], 'J-16 : pas de météo, aucun appel'));
    pb.push(egal([[null, null, null], 'Météo indisponible pour l\'instant.'], [panne.lignes, panne.note], 'service en panne : rien dans les lignes, et c\'est dit'));
    // J-15, départ 22 h 30 : le premier passage (23 h 16) est prévu, les suivants, le lendemain, sont au-delà de la prévision.
    pb.push(egal([['Couvert Pluie 35° 115 %', null, null], '2026-11-04'], [nuit.lignes, nuit.appels[0].get('end_date')], 'J-15, course de nuit : seuls les passages dans l\'horizon'));
    return pb;
  }
};
