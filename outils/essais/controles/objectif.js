// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { chromium, fs, path, RACINE, PROJET, AUJOURDHUI, LIB, CAPTURES, TUILE, GPX, boucle, GPX_DEUX, GPX_SEGMENTS, SEULS, LARGEURS, reglagesSite, SANS_CAPTCHA, simulerBase, ouvrir, reglage, sansSaut, PARIS, dateTrois, jeuObjectif, ouvrirBloc, repondre, surDialogue, toucher, navigateur, pause, sansInsecable, egal, DOSSIER, toutModifier } = require('../commun');

module.exports = {
  // Objectif : feuille de route et page d'une course (module-objectif-specification.md, § 10).
  async objectif(nav, db0) {
    const { db, id } = jeuObjectif(db0);
    const pb = [];
    // Changement de page : profil, préférences, courses et listes de référence demandés ensemble (une seule vague),
    // les listes de référence une seule fois par visite.
    {
      const lent = JSON.parse(JSON.stringify(db));
      lent.latence = 300; lent.depart = [];
      const o = await ouvrir(nav, 'objectif.html', 1200, lent, {}, PARIS);
      await o.p.waitForSelector('.ob-carte');
      const t = n => (lent.depart.find(x => x[0] === n) || [])[1];
      const ecart = Math.max(...['profils', 'preferences', 'courses', 'courses_circuits', 'formats', 'types_course'].map(t)) - Math.min(...['profils', 'preferences', 'courses'].map(t));
      pb.push(egal(true, ecart < 250, 'changement de page : profil, préférences, courses et formats demandés ensemble (écart ' + ecart + ' ms, une réponse = 300 ms)'));
      lent.depart = [];
      await o.p.goto(o.p.url().replace('objectif.html', 'palmares.html'));
      await o.p.waitForSelector('.mrt-nav');
      await o.p.waitForTimeout(1000);
      pb.push(egal([0, 0], [lent.depart.filter(x => x[0] === 'formats').length, lent.depart.filter(x => x[0] === 'types_course').length], 'page suivante : formats et types gardés pour la visite, pas relus'));
      await o.ctx.close();
    }
    // Une carte : ses éléments, tels qu'affichés (espaces insécables ramenés à des espaces).
    const cartes = p => p.evaluate(() => [...document.querySelectorAll('.ob-et')].map(et => {
      const t = x => (x ? x.textContent.replace(/[  ]/g, ' ').trim() : null);
      const c = et.querySelector('.ob-carte');
      return {
        classes: et.className, nom: t(c.querySelector(':scope > .ob-nom a') || c.querySelector(':scope > .ob-nom')), role: t(c.querySelector(':scope > .ob-role')),
        compteur: c.querySelector(':scope > .ob-cpt') ? [...c.querySelectorAll(':scope > .ob-cpt .ob-cpt-case')].map(t).join(' ') || t(c.querySelector(':scope > .ob-cpt')) : null,
        date: t(c.querySelector(':scope > .ob-date')), info: t(c.querySelector(':scope > .ob-info')),
        lignes: [...c.querySelectorAll(':scope > .ob-lignes .ob-ligne')].map(l => t(l.children[0]) + ' | ' + t(l.children[1])),
        cands: [...c.querySelectorAll('.ob-cand')].map(x => ({ nom: t(x.querySelector('.ob-nom a')), date: t(x.querySelector('.ob-date')),
          lignes: [...x.querySelectorAll('.ob-ligne')].map(l => t(l.children[0]) + ' | ' + t(l.children[1])), compteur: !!x.querySelector('.ob-cpt'), role: !!x.querySelector('.ob-role') }))
      };
    }));
    // Heure figée au 20 octobre 2026 à 10 h pile, le temps de lire les compteurs.
    const figer = async (p, ms = 0) => { await p.clock.setFixedTime(new Date(PARIS.maintenant.getTime() + ms)); await p.clock.runFor(1000); };
    let { p, ctx, erreurs } = await ouvrir(nav, 'objectif.html', 1200, db, {}, PARIS);
    await figer(p);
    let k = await cartes(p);
    pb.push(egal(['Trail du Lac · Le Tour du Lac', 'Corrida de Noël', 'Trail des Gorges', 'Printemps 2027', 'Trail de la Forêt', 'Trail des Crêtes'], k.map(x => x.nom), 'étapes, dans l\'ordre'));
    pb.push(egal([false, false], await p.evaluate(() => [/Collines|Sommets/.test(document.querySelector('#feuille-de-route').textContent), /San Sebasti/.test(document.querySelector('.ob-route').textContent)]), 'ni abandonnée, ni repérée ; une courue n\'est pas une étape (elle est dans « Courses courues »)'));
    pb.push(egal(['Trail des Crêtes', 0, 0], await p.evaluate(() => [document.querySelector('.mrt-barre-cap b').textContent,
      document.querySelectorAll('.mrt-header').length, document.querySelectorAll('.mrt-next, .mrt-days').length]),
      'Ma saison : la barre fine « Cap sur … » (le grand en-tête est réservé à En un coup d\'œil, audit, lot 5b)'));
    const [lac, corrida, gorges, groupe, foret, cretes] = k;
    pb.push(egal({ role: 'Confirmée · Préparatoire', compteur: '26j', date: '15 nov. 2026', info: 'Mont-Clair · Trail court',
      lignes: ['Distance | 24 km · 650 m D+', 'Objectif | 02:45:00', 'Inscription | Inscrit · n° 412'] },
      { role: lac.role, compteur: lac.compteur, date: lac.date, info: lac.info, lignes: lac.lignes }, 'Trail du Lac'));
    pb.push(egal({ role: 'Confirmée · Plaisir', compteur: '54j', lignes: ['Distance | 10 km · 40 m D+', 'Objectif | Sub 45 min', 'Inscription | Ouvre le 1er nov. 2026'] },
      { role: corrida.role, compteur: corrida.compteur, lignes: corrida.lignes }, 'Corrida de Noël'));
    pb.push(egal({ role: 'Confirmée · Objectif', cle: false, compteur: '137j', objectif: 'Objectif | 06:30:00' },
      { role: gorges.role, cle: /is-obj/.test(gorges.classes), compteur: gorges.compteur, objectif: gorges.lignes[1] }, 'Trail des Gorges'));
    pb.push(egal({ opt: true, role: '2 options · Préparatoire', cands: [
      { nom: 'Trail des Cimes', date: '30 mai 2027', lignes: ['Distance | 42 km · 2 500 m D+', 'Inscription | Ouvre le 10 janv. 2027'], compteur: false, role: false },
      { nom: 'Ultra du Plateau · Le 55', date: '26 juin 2027', lignes: ['Distance | 55 km · 2 800 m D+', 'Inscription | Inscription ouverte'], compteur: false, role: false }] },
      { opt: /is-opt/.test(groupe.classes), role: groupe.role, cands: groupe.cands }, 'Printemps 2027'));
    pb.push(egal(true, await p.evaluate(() => { const a = document.querySelectorAll('.ob-cand .ob-ins')[1]; return a.tagName === 'A' && a.classList.contains('is-ouvert') && a.target === '_blank' && a.getAttribute('href') === 'https://example.org/plateau/inscription'; }), 'inscription ouverte : lien, en Alerte'));
    pb.push(egal({ opt: true, role: 'Option · Préparatoire', date: 'juillet 2027', compteur: null, lignes: ['Distance | 30 km · 1 200 m D+', 'Inscription | Ouverture à renseigner'] },
      { opt: /is-opt/.test(foret.classes), role: foret.role, date: foret.date, compteur: foret.compteur, lignes: foret.lignes }, 'Trail de la Forêt'));
    pb.push(egal({ obj: true, role: 'Confirmée · Objectif', compteur: '311j', objectif: 'Objectif | Finisher', dossard: 'Inscription | Inscrit · n° 88' },
      { obj: /is-obj/.test(cretes.classes), role: cretes.role, compteur: cretes.compteur, objectif: cretes.lignes[1], dossard: cretes.lignes[2] }, 'Trail des Crêtes'));
    // Profil de la saison : comme les cartes, des jours entiers jusqu'à l'heure de départ (Crêtes : 311 j ; Trail du Lac, voir plus bas).
    // (le grand en-tête n'est plus que sur En un coup d'œil, audit, lot 5b : on l'y lit)
    {
      const e = await ouvrir(nav, 'index.html', 1200, db, {}, PARIS); await figer(e.p);
      pb.push(egal(['311 j', 0, ['Distance', 'Date', 'Objectif'], 'rgb(238, 243, 250)'], await e.p.evaluate(() => [document.querySelectorAll('.mrt-pf-lab b')[1].textContent.replace(/[\u00a0\u202f]/g, ' '), document.querySelectorAll('.mrt-hms').length,
        [...document.querySelectorAll('.mrt-stat')].filter(s => s.offsetParent).map(s => s.querySelector('.mrt-stat-label').textContent), getComputedStyle(document.querySelector('.mrt-stat-val')).color]),
        'en-tête : les jours du profil, comptés comme sur les cartes, plus de compte à la seconde ; indicateurs en Texte'));
      await e.ctx.close();
    }
    // Couleurs (thème bleu et orange) : nom en Texte, date en Texte discret, chiffres du compteur et objectif en Accent (un seul accent) ; libellés à 0,7 rem.
    pb.push(egal({ nom: 'rgb(238, 243, 250)', date: 'rgb(143, 168, 201)', compteur: 'rgb(255, 183, 0)', objectif: 'rgb(255, 183, 0)', libelle: '11.2px' },
      await p.evaluate(() => { const c = document.querySelector('.ob-carte'), st = s => getComputedStyle(c.querySelector(s));
        return { nom: st('.ob-nom').color, date: st('.ob-date').color, compteur: st('.ob-cpt-case b').color, objectif: st('.ob-cible').color, libelle: st('.ob-lib').fontSize }; }), 'couleurs et libellés'));
    await figer(p, 1000);
    pb.push(egal('25j', (await cartes(p))[0].compteur, 'une seconde plus tard : la carte compte jusqu\'au départ'));
    // Le Trail du Lac part à 9 h, 26 jours pile après le 20 oct. à 10 h (heure d'été) : page ouverte une minute avant, « 26 j » ; une seconde après, « 25 j ».
    {
      const vu = [];
      for (const ms of [-60000, 1000]) {
        const o2 = await ouvrir(nav, 'index.html', 1200, db, {}, { fuseau: PARIS.fuseau, maintenant: new Date(PARIS.maintenant.getTime() + ms) });
        vu.push((await o2.p.textContent('.mrt-pf-lab b')).replace(/[\u00a0\u202f]/g, ' '));
        await o2.ctx.close();
      }
      pb.push(egal(['26 j', '25 j'], vu, 'profil : « 26 j » à 9 h 59, « 25 j » une seconde après 10 h, comme la carte'));
    }
    // Liens : inscription au-dessus du lien de la carte ; pas de site officiel sur la carte ; la carte ouvre la page de la course.
    pb.push(egal([true], await p.evaluate(() => ['.ob-ins.is-ouvert'].map(sel => {
      const a = document.querySelector(sel);
      a.scrollIntoView({ block: 'center' });
      const b = a.getBoundingClientRect();
      return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2).closest('a') === a;
    })), 'inscription cliquable à part'));
    pb.push(egal(0, await p.locator('.ob-carte .ob-ext').count(), 'pas de site officiel sur la feuille de route'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'objectif.png'), fullPage: true });
    await toucher(p, '.ob-et:first-child .ob-info');
    await p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal(id(1), await p.evaluate(() => history.state && history.state.mrtCourse), 'toucher la carte ouvre la course en modale'));
    await p.goBack(); await p.waitForSelector('.mc-voile', { state: 'detached' });
    pb.push(egal(['objectif.html', true], [p.url().split('/').pop(), await p.evaluate(() => !!document.querySelector('.ob-carte'))], 'retour du navigateur : la modale se ferme, feuille de route dessous'));
    await toucher(p, '.ob-cand .ob-info');
    await p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal(id(4), await p.evaluate(() => history.state && history.state.mrtCourse), 'toucher un candidat ouvre sa course en modale'));
    pb.push(egal([], erreurs, 'feuille de route, erreurs JavaScript'));
    await ctx.close();

    // Page d'une course
    const pageCourse = async (n, opts = PARIS, base = db, stockage = {}) => {
      const o = await ouvrir(nav, 'course.html?id=' + n, 1200, base, stockage, opts);
      await figer(o.p);
      if (CAPTURES && n === id(3)) await o.p.screenshot({ path: path.join(DOSSIER, 'captures', 'objectif-course.png'), fullPage: true });
      const r = await o.p.evaluate(() => {
        const t = x => (x ? x.textContent.replace(/[  ]/g, ' ').trim() : null), q = s => document.querySelector(s);
        return {
          barre: [...document.querySelectorAll('.pc-barre [data-ob]')].map(b => b.dataset.ob), sur: t(q('.pc-sur')), titre: q('.pc-titre') ? t(q('.pc-titre').firstChild) : null, info: q('.pc-info') && t(q('.pc-info')).replace(/ +/g, ' '), groupe: t(q('.pc-groupe')),
          fiche: [...document.querySelectorAll('.pc-fiche .ob-ligne')].filter(l => !l.querySelector('.ob-cpt')).map(l => t(l.children[0]) + ' | ' + t(l.children[1])),
          chiffres: [...document.querySelectorAll('.pc-fiche > .pc-chiffres:first-child > .pc-ch')].map(ch => [ch.querySelector('.pc-ch-v'), ch.querySelector('.ob-lib')].filter(Boolean).map(t).join(' | ')),
          compteur: [...document.querySelectorAll('.pc-fiche .ob-cpt-case')].map(t).join(' '), dossards: document.querySelectorAll('.mc-panneau .ob-ins').length,
          cellules: [...document.querySelectorAll('.pc-cellule > summary > .pc-cel-t')].map(t), resumes: [...document.querySelectorAll('.pc-cellule > summary > .pc-resume')].map(t), zones: [...document.querySelectorAll('.pc-zone')].map(z => z.dataset.zone + (z.querySelector('.pc-crayon') ? ' ✎' : '')), objectif: q('[data-zone="objectif"]') && [...q('[data-zone="objectif"] .ob-ligne > div').children].map(t).join(' | '), etat: t(q('[data-zone="inscription"] .ob-ins')), inscription: [...document.querySelectorAll('[data-zone="inscription"] .pc-sous > span')].map(t), modale: !!q('.mc-panneau .pc'),
          liens: [...document.querySelectorAll('.pc-liens-haut a, .pc-officiel')].map(t), officiel: !!q('.pc-fiche-bas > .pc-cellule + .pc-officiel'), nav: [...document.querySelectorAll('.pc-nav a')].map(a => a.classList[0] + ' | ' + t(a.querySelector('b'))),
          vide: t(q('.ob-vide')), titreDoc: document.title,
          fleches: [document.querySelectorAll('.pc-liens-haut a .ob-fleche, .pc-officiel .ob-fleche').length, /↗/.test((q('.pc') || document.body).textContent)],
          lieu: q('.pc-info .pc-lieu') ? [t(q('.pc-lieu')), q('.pc-lieu').getAttribute('href'), q('.pc-lieu').target] : null, titreLien: document.querySelectorAll('.pc-titre a').length,
          descFiche: !!q('[data-zone="a-propos"] > .pc-fiche-bas > .pc-cellule'), apropos: t(q('.pc-fiche-bas .pc-corps')), prepa: document.querySelectorAll('#preparation').length,
          insLien: document.querySelectorAll('[data-zone="inscription"] a.ob-ins').length, licTard: document.querySelectorAll('.pc-sous .pc-licence-tard').length, licLien: q('.pc-sous .pc-a-renseigner') ? q('.pc-sous .pc-a-renseigner').getAttribute('href') : null
        };
      });
      await o.ctx.close();
      return [r, o.erreurs];
    };
    let [r, err] = await pageCourse(id(3));
    pb.push(egal({ modale: true, barre: ['plus', 'agenda', 'modifier', 'supprimer', 'fermer'], sur: 'Confirmée · Objectif · Étape 3 sur 6', titre: 'Trail des Gorges', info: 'Trail long · Mont-Clair',
      chiffres: ['45 km | Distance', '2 100 m | D+', '2 100 m | D−'], objectif: '06:30:00 | Sous 6 h 45 dans tous les cas.', zones: ['epreuve ✎', 'objectif ✎', 'inscription ✎', 'a-propos ✎'],
      compteur: '137j 22h 30min 00s', fiche: ['Date | dim. 7 mars 2027 · 7 h 30'], etat: 'Inscrit · n° 1287', dossards: 1 },
      { modale: r.modale, barre: r.barre, sur: r.sur, titre: r.titre, info: r.info, chiffres: r.chiffres, objectif: r.objectif, zones: r.zones, compteur: r.compteur, fiche: r.fiche, etat: r.etat, dossards: r.dossards },
      'page Trail des Gorges : quatre zones, un crayon chacune ; le lieu sous le titre, les chiffres (distance, D+, D−), la date et le compteur ; puis l\'objectif et ses précisions, l\'inscription'));
    pb.push(egal(['À propos', 'Parcours', 'Logistique'], r.cellules, 'page Trail des Gorges, textes : À propos, Parcours, Logistique en dernier (plus de bloc Inscription)'));
    pb.push(egal(['Dossard 58 €', 'Site d\'inscription'], r.inscription, 'page Trail des Gorges : sous l\'état de l\'inscription, le prix du dossard et le site, visibles d\'emblée'));
    pb.push(egal(true, r.descFiche, 'page Trail des Gorges, « À propos » dans sa zone'));
    pb.push(egal(['Boucle par les crêtes et les gorges.', 0], [r.apropos, r.prepa], 'page Trail des Gorges, À propos : la description seule ; plus de « Pourquoi cette course » ni de rubrique Préparation'));
    pb.push(egal([['Site officiel'], true], [r.liens, r.officiel], 'page Trail des Gorges : site officiel à droite, sur la ligne d\'« À propos », pas de « S\'inscrire » (inscrit)'));
    pb.push(egal([1, false, 0], [...r.fleches, r.titreLien], 'liens : flèche dessinée, plus de caractère ↗ (emoji sur iPhone), plus de flèche dans le titre'));
    pb.push(egal(['Mont-Clair', 'https://www.openstreetmap.org/search?query=Mont-Clair', '_blank'], r.lieu, 'lieu : lien vers OpenStreetMap, nouvel onglet'));
    pb.push(egal(['is-precedente | Corrida de Noël', 'is-suivante | Trail des Cimes'], r.nav, 'page Trail des Gorges, navigation'));
    pb.push(egal('Trail des Gorges · MyRunTools', r.titreDoc, 'page Trail des Gorges, titre de l\'onglet'));
    pb.push(egal([], err, 'page d\'une course, erreurs JavaScript'));
    [r] = await pageCourse(id(2));
    pb.push(egal({ cellules: ['À propos', 'Parcours', 'Logistique'], info: '10 km · Ville-Haute', chiffres: ['10 km | Distance', '40 m | D+'], objectif: 'Sub 45 min',
      fiche: ['Date | dim. 13 déc. 2026 · 18 h 30'], etat: 'Ouvre le 1er nov. 2026', liens: ['Site officiel'] },
      { cellules: r.cellules, info: r.info, chiffres: r.chiffres, objectif: r.objectif, fiche: r.fiche, etat: r.etat, liens: r.liens }, 'page Corrida de Noël : ni D− (pas de case vide), ni prix ; Parcours pour importer un GPX'));
    pb.push(egal(['PPS à renseigner ›'], r.inscription, 'page Corrida de Noël (pas inscrite, ni prix ni site) : sous l\'état, le PPS (76) seul, à renseigner'));
    [r] = await pageCourse(id(5));
    pb.push(egal({ liens: ['Site officiel'], insLien: 0, chiffres: ['55 km | Distance', '2 800 m | D+'], objectif: 'Non renseigné', fiche: ['Date | sam. 26 juin 2027'], etat: 'Inscription ouverte' },
      { liens: r.liens, insLien: r.insLien, chiffres: r.chiffres, objectif: r.objectif, fiche: r.fiche, etat: r.etat }, 'page Ultra du Plateau : l\'état de l\'inscription sans lien ; sans objectif, « Non renseigné » et son crayon'));
    pb.push(egal([['S\'inscrire', 'PPS à renseigner ›'], 'profil.html#licence'], [r.inscription, r.licLien], 'page Ultra du Plateau (pas inscrit), Mon profil vide : « S\'inscrire » puis « PPS à renseigner › », lien vers la section Licence ou PPS de Mon profil'));
    // Licence ou PPS (76) lus dans Mon profil : PPS, licence, « Aucun » ; jamais sur une course inscrite (Trail des Gorges, plus haut).
    for (const [type, numero, attendu, quoi] of [['pps', 'P1234567', ['S\'inscrire', 'PPS P1234567'], 'passe PPS'], ['ffa', '1234567', ['S\'inscrire', 'Licence 1234567'], 'licencié FFA'],
      ['pps', null, ['S\'inscrire', 'PPS —'], 'passe PPS sans numéro'], ['aucun', null, ['S\'inscrire'], '« Aucun »']]) {
      const base = JSON.parse(JSON.stringify(db));
      base.profil_entrainement = [{ utilisateur: base.profils[0].id, licence_type: type, licence_numero: numero }];
      [r] = await pageCourse(id(5), PARIS, base);
      pb.push(egal(attendu, r.inscription, 'page Ultra du Plateau, ' + quoi + ' : ' + (attendu.slice(1).join(', ') || 'pas de ligne 76')));
    }
    // La validité à côté du numéro ; en Alerte quand elle finit avant la course (26 juin 2027), pas le jour même.
    for (const [fin, attendu, tard] of [['2027-06-26', 'PPS P1234567 · jusqu\'au 26 juin 2027', 0], ['2027-06-25', 'PPS P1234567 · expire le 25 juin 2027, avant la course', 1]]) {
      const base = JSON.parse(JSON.stringify(db));
      base.profil_entrainement = [{ utilisateur: base.profils[0].id, licence_type: 'pps', licence_numero: 'P1234567', licence_fin: fin }];
      [r] = await pageCourse(id(5), PARIS, base);
      pb.push(egal([attendu, tard], [r.inscription[1], r.licTard], 'page Ultra du Plateau, PPS valable jusqu\'au ' + fin));
    }
    // Jour J : la ligne Résultats en direct ; la veille, rien.
    const jourJ = JSON.parse(JSON.stringify(db));
    Object.assign(jourJ.courses.find(c => c.id === id(1)), { date: '2026-10-20', heure: '18:00:00', lien_resultats: 'https://example.org/lac/resultats' });
    [r] = await pageCourse(id(1), PARIS, jourJ);
    pb.push(egal('Résultats | En direct', r.fiche[1], 'jour J : « Résultats · En direct » dans la fiche, sous le compteur'));
    jourJ.courses.find(c => c.id === id(1)).date = '2026-10-21';
    [r] = await pageCourse(id(1), PARIS, jourJ);
    pb.push(egal(false, r.fiche.some(l => /^Résultats/.test(l)), 'veille du jour J : pas de ligne Résultats'));
    [r] = await pageCourse(id(4));
    pb.push(egal({ sur: 'Option · Préparatoire · Étape 4 sur 6', groupe: 'Printemps 2027 · autre option : Ultra du Plateau · Le 55' }, { sur: r.sur, groupe: r.groupe }, 'page Trail des Cimes'));
    [r] = await pageCourse(id(1));
    pb.push(egal(['is-suivante | Corrida de Noël'], r.nav, 'page Trail du Lac, pas de course précédente'));
    [r] = await pageCourse(id(7));
    pb.push(egal(['is-precedente | Trail de la Forêt'], r.nav, 'page Trail des Crêtes, pas de course suivante'));
    // Ordinateur : la modale (marges de 2 rem et cadre de 1 px : 896 px de texte, comme les pages), la fiche encadrée, tous les textes ouverts, sans pouvoir les replier.
    ({ p, ctx } = await ouvrir(nav, 'course.html?id=' + id(3), 1200, db, {}, PARIS));
    pb.push(egal({ largeur: 896, cadres: [], textes: 3, ouverts: [], repliable: 'auto' },
      await p.evaluate(() => {
        return { largeur: Math.round(document.querySelector('.pc').getBoundingClientRect().width),
          cadres: [...document.querySelectorAll('.pc > *:not(.pc-barre), .pc-cellule')].filter(e => { const s = getComputedStyle(e); return parseFloat(s.borderLeftWidth) > 0 || s.backgroundColor !== 'rgba(0, 0, 0, 0)'; }).map(e => e.className), textes: document.querySelectorAll('.pc-cellule').length,
          ouverts: [...document.querySelectorAll('.pc-cellule[open] > summary')].map(x => x.textContent.trim()), repliable: getComputedStyle(document.querySelector('.pc-cellule > summary')).pointerEvents
        }; }), 'ordinateur : une colonne, aucun cadre (des filets), tout replié à l\'arrivée, même les zones renseignées'));
    await p.locator('#a-propos > summary').click();
    await p.waitForTimeout(400);
    pb.push(egal(true, await p.evaluate(() => document.querySelector('#a-propos').open), 'ordinateur : toucher « À propos » l\'ouvre'));
    await ctx.close();
    // Téléphone : rien ne dépasse, compteur sur une ligne, fiche dans le premier écran, textes repliés sauf le premier.
    ({ p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + id(3), 390, db, {}, PARIS));
    await figer(p);
    const tc = await p.evaluate(() => {
      const cases = [...document.querySelectorAll('.pc-fiche .ob-cpt-case')].map(c => c.getBoundingClientRect());
      const ch = [...document.querySelectorAll('.pc-ch')].map(c => c.getBoundingClientRect());
      return { debordement: document.documentElement.scrollWidth > innerWidth, compteurUneLigne: cases.every(c => Math.abs(c.top - cases[0].top) < 3),
        chiffres: [ch.length, ch.every(c => Math.abs(c.top - ch[0].top) < 2)],
        ouvertes: [...document.querySelectorAll('.pc-cellule')].map(d => d.open), haut: Math.round(document.querySelector('.pc-fiche').getBoundingClientRect().top) };
    });
    pb.push(egal({ debordement: false, compteurUneLigne: true, chiffres: [3, true], ouvertes: [false, false, false] },
      { debordement: tc.debordement, compteurUneLigne: tc.compteurUneLigne, chiffres: tc.chiffres, ouvertes: tc.ouvertes }, 'téléphone : page d\'une course (distance, D+ et D− sur une ligne)'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'objectif-course-telephone.png'), fullPage: false });
    pb.push(egal(true, tc.haut < 330, 'téléphone : la fiche commence dans le premier écran (' + tc.haut + ' px)'));
    await p.locator('.pc-cellule > summary').nth(2).click();
    await p.waitForTimeout(400);
    pb.push(egal([false, true], await p.evaluate(() => [...document.querySelectorAll('.pc-cellule')].slice(1, 3).map(d => d.open)), 'téléphone : toucher le titre ouvre la cellule'));
    await p.locator('.pc-cellule > summary').nth(2).click();
    await p.waitForTimeout(400);
    pb.push(egal([false, false], await p.evaluate(() => [...document.querySelectorAll('.pc-cellule')].slice(1, 3).map(d => d.open)), 'téléphone : toucher le titre ferme la cellule ouverte'));
    pb.push(egal([], erreurs, 'téléphone, page d\'une course, erreurs JavaScript'));
    await ctx.close();
    // ----- Tracé GPX (§ 3.4, n° 25 à 28 et 32) -----
    {
      const moi = db.profils[0].id, chemin = n => 'traces/' + moi + '/' + n + '.gpx';
      const avecTrace = JSON.parse(JSON.stringify(db));
      avecTrace.courses.find(c => c.id === id(3)).gpx = moi + '/' + id(3) + '.gpx';
      avecTrace.courses.find(c => c.id === id(3)).ravitaillements_km = [2, 4.5, 8];
      avecTrace.fichiers = { [chemin(id(3))]: GPX };
      let o = await ouvrir(nav, 'course.html?id=' + id(3), 1200, avecTrace, {}, PARIS);
      pb.push(egal(false, await o.p.evaluate(() => document.querySelector('#parcours').open), 'Parcours renseigné (tracé GPX) : replié à l\'arrivée, le tracé se dessine à son ouverture'));
      await o.p.evaluate(() => { const d = document.querySelector('#parcours'); if (!d.open) d.querySelector('summary').click(); });
      await o.p.waitForSelector('.tr-carte .leaflet-overlay-pane path', { timeout: 8000 });
      // Ravitaillements sur le profil (§ 3.10, n° 56) : un trait par km du tracé (5,37 km) ; le km 8, au-delà, n'est pas dessiné.
      pb.push(egal([['2', '4,5'], ['37.25%', '83.82%']], await o.p.evaluate(() => { const r = [...document.querySelectorAll('.tr-trace .tr-ravito')]; return [r.map(x => x.textContent), r.map(x => x.style.left)]; }),
        'profil : les ravitaillements en traits pointillés, km en haut'));
      pb.push(egal({ alt: ['620 m', '500 m'], km: ['0 km', '5,4 km'], bornes: 5, ordre: ['mrt-rubrique', 'lp mrt-rubrique', 'pc-strategie mrt-rubrique'], strategie: 'Stratégie de course', bouton: 'GPX', boutonClasse: true }, await o.p.evaluate(() => ({
        alt: [...document.querySelectorAll('.tr-alt span')].map(x => x.textContent), km: [...document.querySelectorAll('.tr-km span')].map(x => x.textContent.replace(/[  ]/g, ' ')),
        bornes: document.querySelectorAll('.tr-carte .leaflet-overlay-pane path').length,
        ordre: [...document.querySelector('#parcours .pc-corps').children].map(x => x.className || x.tagName), strategie: document.querySelector('.pc-strategie .mrt-rub-titre').textContent,
        bouton: document.querySelector('.tr-profil .tr-bas .tr-telecharger').textContent.trim(), boutonClasse: document.querySelector('.tr-telecharger').classList.contains('mrt-btn') })), 'GPX : carte (tracé, départ, arrivée, deux ravitaillements), profil, bouton à contour « ↓ GPX » sous les distances, puis la stratégie (actions et proposition comprises)'));
      // Lignes d'altitude (n° 48), pente au survol (n° 49), repère sur la carte (n° 50), plein écran (n° 47).
      pb.push(egal({ lignes: 2, etiquettes: ['550', '600'], pas: '1 trait = 50 m' }, await o.p.evaluate(() => ({
        lignes: document.querySelectorAll('.tr-profil .tr-ligne').length, etiquettes: [...document.querySelectorAll('.tr-alt i')].map(x => x.textContent),
        pas: document.querySelector('.tr-pas').textContent })), 'profil : lignes horizontales tous les 50 m (écart de 120 m), étiquettes, légende du pas'));
      pb.push(egal([7, 536], await o.p.evaluate(g => { const m = window.mrtTrace.pente(window.mrtTrace.lire(g), 0.5); return [Math.round(m.pente), Math.round(m.alt)]; }, GPX), 'pente : +7 % à 500 m du départ (80 m de montée sur 1,1 km), altitude 536 m'));
      await o.p.locator('.tr-trace').scrollIntoViewIfNeeded();
      const zr = await o.p.locator('.tr-trace').boundingBox();
      await o.p.mouse.move(zr.x + zr.width * (0.5 / 5.4), zr.y + zr.height / 2);
      pb.push(egal({ bulle: 'km 0,5 · 536 m · +7 %', repere: 6 }, await o.p.evaluate(() => ({ bulle: document.querySelector('.tr-bulle').textContent.replace(/[  ]/g, ' '),
        repere: document.querySelectorAll('.tr-carte .leaflet-overlay-pane path').length })), 'profil : le survol montre le km, l\'altitude et la pente, et pose un repère sur la carte'));
      await o.p.mouse.move(5, 5);
      pb.push(egal({ cache: true, repere: 5 }, await o.p.evaluate(() => ({ cache: document.querySelector('.tr-reperes').hidden, repere: document.querySelectorAll('.tr-carte .leaflet-overlay-pane path').length })), 'profil : la lecture et le repère disparaissent quand la souris sort'));
      const hautNormal = (await o.p.locator('.tr-carte').boundingBox()).height;
      await o.p.click('.tr-plein');
      await o.p.waitForTimeout(400);
      const pleine = await o.p.evaluate(() => ({ classe: document.querySelector('.tr-zone').classList.contains('tr-pleine'), titre: document.querySelector('.tr-plein').title }));
      const hautPlein = (await o.p.locator('.tr-carte').boundingBox()).height;
      pb.push(egal({ classe: true, titre: 'Quitter le plein écran', plusHaute: true }, { ...pleine, plusHaute: hautPlein > hautNormal }, 'carte : le bouton plein écran agrandit la carte'));
      await o.p.keyboard.press('Escape');
      await o.p.waitForTimeout(400);
      pb.push(egal({ classe: false, titre: 'Plein écran' }, await o.p.evaluate(() => ({ classe: document.querySelector('.tr-zone').classList.contains('tr-pleine'), titre: document.querySelector('.tr-plein').title })), 'carte : Échap quitte le plein écran'));
      const [dl] = await Promise.all([o.p.waitForEvent('download'), o.p.click('.tr-telecharger')]);
      pb.push(egal('Trail des Gorges.gpx', dl.suggestedFilename(), 'GPX : le bouton « ↓ GPX » télécharge le fichier, au nom de la course'));
      pb.push(egal([], o.erreurs, 'GPX, erreurs JavaScript'));
      await o.ctx.close();
      // Tracé en filigrane (§ 3.1, n° 14) : seulement avec un tracé, dans le fond de la carte d'étape, en bas à droite, derrière le texte ; téléphone et ordinateur
      const mini = () => { const m = document.querySelector('.ob-mini'), c = m && m.closest('.ob-carte'), r = m && m.getBoundingClientRect(), cr = c && c.getBoundingClientRect(), st = m && getComputedStyle(m);
        return { cartes: document.querySelectorAll('.ob-carte .ob-mini').length, svg: document.querySelectorAll('.ob-mini svg .tr-mini-trace').length,
          decor: document.querySelectorAll('.ob-mini .tr-mini-relief, .ob-mini .tr-mini-depart, .ob-mini .tr-mini-arrivee').length,
          visible: !!m && st.display !== 'none' && r.width > 0, pale: !!m && Number(st.opacity) <= 0.2, derriere: !!m && st.pointerEvents === 'none' && Number(st.zIndex) < 0 && !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('.ob-nom a'),
          dansCarte: !!m && r.bottom <= cr.bottom && r.right <= cr.right && r.left >= cr.left, droite: !!m && r.right > cr.right - 40, sansDebord: document.documentElement.scrollWidth <= innerWidth }; };
      for (const l of [1200, 390]) {
        o = await ouvrir(nav, 'objectif.html', l, avecTrace, {}, PARIS);
        await o.p.waitForSelector('.ob-carte .ob-mini svg', { timeout: 8000 });
        pb.push(egal({ cartes: 1, svg: 1, decor: 0, visible: true, pale: true, derriere: true, dansCarte: true, droite: true, sansDebord: true }, await o.p.evaluate(mini),
          'filigrane (' + l + ' px) : une seule étape a un tracé, le trait seul, pâle, derrière le texte, en bas à droite de la carte'),
          egal([], o.erreurs, 'filigrane (' + l + ' px), erreurs JavaScript'));
        await o.ctx.close();
      }
      // Import depuis la page : Corrida de Noël, sans tracé.
      const imp = JSON.parse(JSON.stringify(db));
      imp.persister = true; imp.ecritures = [];
      o = await ouvrir(nav, 'course.html?id=' + id(2), 1200, imp, {}, PARIS);
      await o.p.evaluate(() => { const d = document.querySelector('#parcours'); if (!d.open) d.querySelector('summary').click(); });
      await o.p.setInputFiles('.tr-fichier', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('rien') });
      await o.p.waitForFunction(() => document.querySelector('.tr-erreur').textContent);
      pb.push(egal('Fichier .gpx attendu.', (await o.p.textContent('.tr-erreur')).trim(), 'import : un fichier qui n\'est pas un GPX est refusé'));
      await o.p.setInputFiles('.tr-fichier', { name: 'corrida.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(GPX) });
      await o.p.waitForSelector('.tr-carte .leaflet-overlay-pane path', { timeout: 8000 });
      pb.push(egal([true, moi + '/' + id(2) + '.gpx', true], [!!imp.fichiers[chemin(id(2))], imp.courses.find(c => c.id === id(2)).gpx, await o.p.evaluate(() => document.querySelector('#parcours').open)],
        'import depuis la page : fichier rangé dans le dossier de l\'utilisateur, chemin noté dans la course, Parcours rouvert avec la carte'));
      // Distance, D+ et D− remis à jour d'après le tracé (§ 3.4, n° 51) : boucle de 5,4 km, 500 → 620 → 500 m.
      const apres = imp.courses.find(c => c.id === id(2));
      pb.push(egal([5.4, 120, 120], [apres.distance, apres.dplus, apres.dmoins], 'import depuis la page : distance, D+ et D− mis à jour d\'après le tracé'));
      const GPX_BRUIT = '<?xml version="1.0"?><gpx version="1.1"><trk><trkseg>' + [100, 102, 100, 101, 110, 108, 111, 105].map((a, i) => '<trkpt lat="' + (45 + i * 0.001) + '" lon="4"><ele>' + a + '</ele></trkpt>').join('') + '</trkseg></trk></gpx>';
      pb.push(egal([11, 6], await o.p.evaluate(g => { const c = window.mrtTrace.chiffres(window.mrtTrace.lire(g)); return [c.dplus, c.dmoins]; }, GPX_BRUIT), 'D+ et D− : les variations de 3 m ou moins (bruit du GPS) ne comptent pas'));
      // Fichier à deux tracés : le choix, le plus proche des 10 km de la course en premier ; seul le tracé gardé est rangé.
      const deux = JSON.parse(JSON.stringify(db));
      deux.persister = true; deux.ecritures = [];
      const o2 = await ouvrir(nav, 'course.html?id=' + id(2), 1200, deux, {}, PARIS);
      await o2.p.evaluate(() => { const d = document.querySelector('#parcours'); if (!d.open) d.querySelector('summary').click(); });
      await o2.p.setInputFiles('.tr-fichier', { name: 'epreuve.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(GPX_DEUX) });
      await o2.p.waitForSelector('.tr-choix [data-piste]');
      pb.push(egal(['Le grand · 10,7 km', 'Le petit · 5,4 km'], (await o2.p.$$eval('.tr-choix [data-piste]', bs => bs.map(b => b.textContent.replace(/[  ]/g, ' ')))),
        'deux tracés : un bouton par tracé, le plus proche de la distance de la course en premier'));
      await o2.p.click('.tr-choix [data-piste="0"]');
      await o2.p.waitForSelector('.tr-carte .leaflet-overlay-pane path', { timeout: 8000 });
      const range = deux.fichiers[chemin(id(2))] || '';
      pb.push(egal([1, true, false], [(range.match(/<trk>/g) || []).length, /Le grand/.test(range), /Le petit/.test(range)], 'deux tracés : seul le tracé choisi est rangé'));
      // Tracé en deux segments éloignés : le saut ne compte pas dans la distance.
      pb.push(egal('5,3', await o2.p.evaluate(g => window.mrtTrace.lire(g).km.toFixed(1).replace('.', ','), GPX_SEGMENTS), 'segments : le saut d\'un segment au suivant ne compte pas'));
      pb.push(egal([], o2.erreurs, 'deux tracés, erreurs JavaScript'));
      await o2.ctx.close();
      pb.push(egal([], o.erreurs, 'import GPX, erreurs JavaScript'));
      await o.ctx.close();
      // Import depuis le formulaire : rangé à l'enregistrement ; puis suppression.
      const form = JSON.parse(JSON.stringify(db));
      form.persister = true; form.ecritures = [];
      o = await ouvrir(nav, 'course.html?id=' + id(1), 1200, form, {}, PARIS);
      await toutModifier(o.p); await o.p.waitForSelector('.fc-fiche');
      pb.push(egal([['Importer un tracé'], 0], [await o.p.locator('.fc-gpx button').allTextContents(), await o.p.locator('.fc-gpx-etat').count()], 'formulaire : « Tracé GPX », sans tracé : « Importer un tracé » seul, sans ligne d\'état'));
      await o.p.setInputFiles('.fc-gpx-fichier', { name: 'lac.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(GPX) });
      await o.p.waitForFunction(() => document.querySelector('[data-k="distance"]').value === '5,4');
      pb.push(egal(0, Object.keys(form.fichiers || {}).length, 'formulaire : rien n\'est rangé avant « Enregistrer »'));
      pb.push(egal(['5,4', '120', '120'], await o.p.evaluate(() => ['distance', 'dplus', 'dmoins'].map(k => document.querySelector('[data-k="' + k + '"]').value)), 'formulaire : distance, D+ et D− remplis d\'après le tracé'));
      await o.p.fill('[data-k="dplus"]', '125');

      await o.p.click('.fc-plein');
      await o.p.waitForSelector('.mc-panneau .pc-titre');
      pb.push(egal([true, moi + '/' + id(1) + '.gpx'], [!!form.fichiers[chemin(id(1))], form.courses.find(c => c.id === id(1)).gpx], 'formulaire : « Enregistrer » range le GPX avec la course'));
      pb.push(egal([5.4, 125, 120], (({ distance, dplus, dmoins }) => [distance, dplus, dmoins])(form.courses.find(c => c.id === id(1))), 'formulaire : « Enregistrer » garde les chiffres du tracé, y compris une correction à la main (D+ 125)'));
      await toutModifier(o.p); await o.p.waitForSelector('.fc-fiche');
      await ouvrirBloc(o.p, 'parcours');
      await o.p.click('[data-fc="gpx-supprimer"]');
      await o.p.click('.fc-plein');
      await o.p.waitForSelector('.mc-panneau .pc-titre');
      pb.push(egal([false, null], [!!form.fichiers[chemin(id(1))], form.courses.find(c => c.id === id(1)).gpx], 'formulaire : « Supprimer », puis « Enregistrer », efface le tracé'));
      pb.push(egal([], o.erreurs, 'formulaire GPX, erreurs JavaScript'));
      await o.ctx.close();
    }
    for (const n of ['inconnue', id(99)]) {
      [r] = await pageCourse(n);
      pb.push(egal(['Course introuvable.', ['fermer']], [r.vide, r.barre], 'course introuvable (' + n + '), la croix seule'));
    }

    // Trail des Cimes sorti du groupe : « 1 option · Préparatoire » (plus d'indicateur D'ici là : les courses jusqu'au cap sont sur le profil de la saison).
    const seul = JSON.parse(JSON.stringify(db));
    seul.courses.find(c => c.id === id(4)).groupe_options = null;
    ({ p, ctx } = await ouvrir(nav, 'objectif.html', 1200, seul, {}, PARIS));
    k = await cartes(p);
    pb.push(egal('1 option · Préparatoire', k.find(x => x.nom === 'Printemps 2027').role, 'groupe d\'un seul candidat'));
    await ctx.close();

    // Course et parcours trop longs pour une ligne : le parcours passe à la ligne, sans le point.
    const long = JSON.parse(JSON.stringify(db));
    long.courses.find(c => c.id === id(1)).parcours = 'Le Grand Tour du Lac de Mont-Clair';
    ({ p, ctx } = await ouvrir(nav, 'objectif.html', 390, long, {}, PARIS));
    pb.push(egal([true, 'none', false], await p.evaluate(() => { const n = document.querySelector('.ob-carte .ob-nom');
      return [n.classList.contains('is-coupe'), getComputedStyle(n.querySelector('.ob-sep')).display, document.querySelectorAll('.ob-carte .ob-nom.is-coupe').length > 1]; }), 'parcours trop long : à la ligne, sans le point'));
    await ctx.close();

    // Course confirmée dont seul le mois est connu : compteur jusqu'au 1er du mois, à minuit.
    const moisSeul = JSON.parse(JSON.stringify(db));
    moisSeul.courses.find(c => c.id === id(6)).statut = 'confirmee';
    ({ p, ctx } = await ouvrir(nav, 'objectif.html', 1200, moisSeul, {}, PARIS));
    await figer(p);
    pb.push(egal('253j', (await cartes(p)).find(x => x.nom === 'Trail de la Forêt').compteur, 'confirmée au mois seul : compteur jusqu\'au 1er du mois'));
    await ctx.close();

    // Au départ du Trail du Lac
    ({ p, ctx } = await ouvrir(nav, 'objectif.html', 1200, db, {}, { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-15T09:00:00+01:00') }));
    pb.push(egal('Départ donné à 9 h', (await cartes(p))[0].compteur, 'au départ : « Départ donné à 9 h », jusqu\'au soir (audit n° 2, C14)'));
    await ctx.close();
    // Le jour de la course : jamais de zéro en tête (carte, puis page de la course) ; départ passé, on court encore ; heure inconnue : « Aujourd'hui ».
    const sansHeure = JSON.parse(JSON.stringify(db)); sansHeure.courses.find(c => c.id === id(1)).heure = null;
    for (const [t, base, carte, fiche] of [['06:00:03', db, '2h 59min', 'Départ dans | 2h 59min 57s'], ['08:29:55', db, '30min', 'Départ dans | 30min 05s'], ['08:59:20', db, '40s', 'Départ dans | 40s'],
      ['14:00:00', db, 'Départ donné à 9 h', 'Départ | Donné à 9 h'], ['14:00:00', sansHeure, 'Aujourd\'hui', 'Départ | Aujourd\'hui']]) {
      const quand = { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-15T' + t + '+01:00') };
      ({ p, ctx } = await ouvrir(nav, 'objectif.html', 390, base, {}, quand)); await p.clock.setFixedTime(quand.maintenant); await p.clock.runFor(1000);
      const surCarte = (await cartes(p))[0].compteur; await ctx.close();
      ({ p, ctx } = await ouvrir(nav, 'course.html?id=' + id(1), 390, base, {}, quand)); await p.clock.setFixedTime(quand.maintenant); await p.clock.runFor(1000);
      const surFiche = await p.evaluate(() => { const l = document.querySelector('.pc-fiche .ob-cpt').closest('.ob-ligne'), c = [...l.querySelectorAll('.ob-cpt-case')], n = x => x.textContent.replace(/[\u00a0\u202f]/g, ' ');
        return n(l.querySelector('.ob-lib')) + ' | ' + (c.length ? c.map(n).join(' ') : n(l.querySelector('.ob-cpt'))); });
      pb.push(egal([carte, fiche], [surCarte, surFiche], 'le 15 nov. à ' + t + (base === db ? '' : ', heure de départ inconnue')));
      await ctx.close();
    }

    // Téléphone : rôle à gauche, aligné sur le compteur ; date juste dessous, à droite, même si le rôle passe sur deux lignes ;
    // un interligne avant le nom ; rien ne dépasse ; ni titre ni légende.
    ({ p, ctx, erreurs } = await ouvrir(nav, 'objectif.html', 390, db, {}, PARIS));
    const tel = await p.evaluate(() => [...document.querySelectorAll('.ob-carte:not(.ob-groupe)')].filter(c => c.querySelector(':scope > .ob-cpt')).map(c => {
      const b = s => c.querySelector(':scope > ' + s).getBoundingClientRect(), carte = c.getBoundingClientRect();
      return { aligne: Math.abs(b('.ob-role').top - b('.ob-cpt').top) <= 2, dateDessous: b('.ob-date').top >= b('.ob-cpt').bottom && b('.ob-date').top - b('.ob-cpt').bottom <= 6,
        aDroite: Math.round(b('.ob-cpt').right) === Math.round(b('.ob-date').right),
        interligne: Math.round(b('.ob-nom').top - Math.max(b('.ob-date').bottom, b('.ob-role').bottom)) >= 15,
        dedans: b('.ob-role').right <= b('.ob-cpt').left && b('.ob-cpt').right <= carte.right };
    }).concat([{ debordement: document.documentElement.scrollWidth > innerWidth, roleEntier: [...document.querySelectorAll('.ob-carte > .ob-role')].filter(r => / · (Objectif|Préparatoire|Plaisir)$/.test(r.textContent.replace(/\u00a0/g, ' '))).every(r => (r.querySelector('.ob-role-plan') || r).offsetParent && r.scrollWidth <= r.clientWidth + 1),
      titreOuLegende: !!document.querySelector('#feuille-de-route h2, .ob-legende') }]));
    const t0 = { aligne: true, dateDessous: true, aDroite: true, interligne: true, dedans: true };
    pb.push(egal([t0, t0, t0, t0, { debordement: false, roleEntier: true, titreOuLegende: false }], tel, 'téléphone (compteur réduit aux jours ; le rôle affiché, sur deux lignes au besoin)'));
    // Sans compteur (Trail de la Forêt) : la date remonte, son haut aligné sur celui du rôle.
    const sansCpt = () => p.evaluate(() => { const c = [...document.querySelectorAll('.ob-carte')].find(x => /Forêt/.test(x.textContent)), b = s => c.querySelector(':scope > ' + s).getBoundingClientRect();
      return Math.abs(b('.ob-date').top - b('.ob-role').top) <= 1 && b('.ob-date').bottom <= b('.ob-nom').top; });
    pb.push(egal(true, await sansCpt(), 'téléphone, sans compteur : date en haut, face au rôle'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'objectif-telephone.png'), fullPage: true });
    pb.push(egal([], erreurs, 'téléphone, erreurs JavaScript'));
    await ctx.close();

    // Thème changé : seules les couleurs changent.
    const boites = async base => {
      const o = await ouvrir(nav, 'objectif.html', 1200, base, {}, PARIS);
      const r = await o.p.evaluate(() => [...document.querySelectorAll('.ob-carte > *')].map(e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(','); }));
      const couleur = await o.p.evaluate(() => getComputedStyle(document.querySelector('.ob-nom')).color);
      await o.ctx.close();
      return [r, couleur];
    };
    const vert = JSON.parse(JSON.stringify(db)); vert.preferences[0].theme = 'vert-rose';
    const [b1, c1] = await boites(db), [b2, c2] = await boites(vert);
    pb.push(egal([true, true], [JSON.stringify(b1) === JSON.stringify(b2), c1 !== c2], 'thème : mêmes places, autres couleurs'));

    // Site partagé en lecture seule : la feuille de route et les pages du propriétaire, à l'identique.
    const autre = '00000000-0000-0000-0000-00000000000b';
    const partage = JSON.parse(JSON.stringify(db));
    partage.courses = partage.courses.filter(c => c.utilisateur !== autre).map(c => Object.assign({}, c, { utilisateur: autre }));
    partage.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
    partage.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
    ({ p, ctx } = await ouvrir(nav, 'objectif.html', 1200, partage, { 'mrt-vue': autre }, PARIS));
    k = await cartes(p);
    pb.push(egal([true, 6], [await p.evaluate(() => !!document.querySelector('.mrt-bandeau')), k.length], 'lecture seule, feuille de route'));
    await ctx.close();
    [r] = await pageCourse(id(3), PARIS, partage, { 'mrt-vue': autre });
    pb.push(egal(['Trail des Gorges', 'Confirmée · Objectif · Étape 3 sur 6'], [r.titre, r.sur], 'lecture seule, page d\'une course'));
    [r] = await pageCourse(id(5), PARIS, partage, { 'mrt-vue': autre });
    pb.push(egal(['S\'inscrire'], r.inscription, 'lecture seule, Ultra du Plateau (pas inscrit) : pas de ligne Licence ou PPS (76)'));
    return pb;
  },

  // Le chemin déjà parcouru (§ 3.1, n° 103 à 106) : les courses courues à déplier, en tête de la saison.
  async cheminCouru(nav, db0) {
    const { db, id } = jeuObjectif(db0), pb = [], copie = x => JSON.parse(JSON.stringify(x)), TEL = { fuseau: 'Europe/Paris', mobile: true, hauteur: 844 };
    const lire = p => p.evaluate(() => { const t = x => (x ? x.textContent.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim() : null), d = document.querySelector('.ob-courues');
      if (!d) return null;
      const vues = [...d.querySelectorAll('.cs-passee')].filter(x => x.getClientRects().length && x.checkVisibility());
      return { titre: t(d.querySelector('.mg-titre')), ouvert: d.open, lien: d.open ? t(d.querySelector('.mrt-lien')) : null, points: d.open ? d.querySelectorAll('.ob-pt').length : 0,
        courses: vues.map(x => [t(x.children[0].firstChild), t(x.children[0].querySelector('.mrt-sous')), t(x.querySelector('.cs-passee-lib')), !!x.querySelector('[role="img"]')]),
        avant: !!(d.compareDocumentPosition(document.querySelector('.ob-route, .mrt-vide')) & Node.DOCUMENT_POSITION_FOLLOWING), etapes: document.querySelectorAll('.ob-et').length, deborde: document.documentElement.scrollWidth > innerWidth }; });
    const ferme = { titre: 'Courses courues · 7', ouvert: false, lien: null, points: 0, courses: [], avant: true, etapes: 6, deborde: false };
    const TROIS = [['8 mars', '2026', 'Forez Trail · L\'Olmetoise', false], ['29 mars', '2026', '10 km de Montauban', true], ['4 oct.', '2026', 'Semi de San Sebastián', false]];
    const ouverte = Object.assign({}, ferme, { ouvert: true, lien: 'Voir les 7 courses', points: 3, courses: TROIS });
    const deplier = async p => { await p.click('.ob-courues > summary'); await p.waitForTimeout(400); };
    for (const l of [360, 390, 1200]) {
      const { p, ctx, erreurs } = await ouvrir(nav, 'objectif.html', l, db, {}, l < 600 ? TEL : PARIS); await p.waitForSelector('.ob-carte');
      pb.push(egal(ferme, await lire(p), l + ' px : « Courses courues · 7 », fermé, au-dessus de la première étape'));
      const haut = await p.evaluate(() => document.querySelector('.ob-carte').getBoundingClientRect().top - document.querySelector('.ob-courues').getBoundingClientRect().top);
      pb.push(egal(true, haut > 20 && haut < 48, l + ' px : fermé, une seule ligne de plus (' + Math.round(haut) + ' px)'));
      await deplier(p);
      pb.push(egal(ouverte, await lire(p), l + ' px : ouvert, les trois dernières, la plus récente en bas, et le lien vers toutes'));
      pb.push(egal([true, true, true], await p.evaluate(() => { const r = e => e.getBoundingClientRect(), L = [...document.querySelectorAll('.ob-courues .cs-passee')], x = e => { const b = r(e); return Math.round(b.left + b.width / 2); };
        return [L.every(k => k.scrollWidth <= k.clientWidth + 1 && r(k.querySelector('.cs-passee-lib')).right <= r(k.querySelector('.cs-passee-temps')).left), // noms entiers
          new Set([...document.querySelectorAll('.ob-courues .ob-pt, .ob-route .ob-pt')].map(x)).size === 1, // points et pastilles sur le même trait
          getComputedStyle(document.querySelector('.ob-route .ob-et .ob-rail'), '::before').display !== 'none']; }), l + ' px : noms entiers, tous les points sur le même trait, qui va jusqu\'à la prochaine course'));
      if (l < 600) pb.push(egal([true, true, true], await p.evaluate(() => { const zone = e => { const r = e.getBoundingClientRect(), z = getComputedStyle(e, '::after'); return [r.top + parseFloat(z.top), r.bottom - parseFloat(z.bottom)]; };
        const s = zone(document.querySelector('.ob-courues > summary')), a = zone(document.querySelector('.ob-courues .mrt-lien')); return [s[1] - s[0] >= 43.5, a[1] - a[0] >= 43.5, s[1] <= a[0] + 0.5]; }), l + ' px : le titre et le lien, 44 px chacun sans se recouvrir'));
      if (l === 390) {
        // Passer par Toutes et revenir garde le pli ouvert ; recharger la page le referme.
        await p.click('[data-vue="toutes"]'); await p.click('[data-vue="saison"]');
        pb.push(egal(ouverte, await lire(p), 'retour de Toutes : toujours ouvert'));
        await p.locator('.ob-courues .cs-passee').nth(2).click(); await p.waitForSelector('.mc-panneau .pc-titre');
        pb.push(egal(['Semi de San Sebastián', true], await p.evaluate(() => [document.querySelector('.pc-titre').textContent.trim(), /01:56:05|1:56:05/.test(document.querySelector('.mc-panneau').textContent)]), 'toucher une ligne : la page de la course, avec son résultat'));
        await p.goto(p.url().replace(/course\.html.*$/, 'objectif.html')); await p.waitForSelector('.ob-carte');
        pb.push(egal(ferme, await lire(p), 'page rechargée : refermé'));
        await deplier(p); await p.click('.ob-courues .mrt-lien'); await p.waitForURL(/objectif\.html\?vue=courue/); await p.waitForSelector('.cs-passees');
        pb.push(egal(['Toutes', true, 7], await p.evaluate(() => [document.querySelector('[data-vue][aria-pressed="true"]').textContent.trim(), document.querySelector('.cs-passees').open, document.querySelectorAll('.cs-passee').length]), '« Voir les 7 courses » : Toutes, filtrée sur Courue, ouverte'));
      }
      pb.push(egal([], erreurs, l + ' px : erreurs JavaScript')); await ctx.close();
    }
    // Trois courues au plus : pas de lien ; aucune : rien. Une repérée dont la date est passée n'y est pas (elle est dans Toutes).
    const cas = async (garder, plus) => { const d = copie(db); let n = 0; d.courses = d.courses.filter(c => c.etat !== 'courue' || n++ < garder);
      if (plus) d.courses.push(Object.assign({}, d.courses.find(c => c.id === id(9)), { id: id(12), course: 'Trail Manqué', statut: 'a_surveiller', etat: 'a_venir', date: '2026-10-11', date_approx: false }));
      const { p, ctx } = await ouvrir(nav, 'objectif.html', 390, d, {}, TEL); await p.waitForSelector('.ob-carte'); if (garder) await deplier(p); const r = await lire(p); await ctx.close(); return r && [r.titre, r.lien, r.courses.length]; };
    pb.push(egal([['Courses courues · 3', null, 3], ['Courses courues · 1', null, 1], null], [await cas(3, true), await cas(1), await cas(0, true)], 'trois courues au plus : pas de lien ; aucune : pas de titre ; une repérée passée n\'y est pas'));
    // Rien à venir : les courses courues, puis la phrase ; le trait s'arrête au dernier point.
    const seules = copie(db); seules.courses = seules.courses.filter(c => c.etat === 'courue');
    const o = await ouvrir(nav, 'objectif.html', 390, seules, {}, TEL); await o.p.waitForSelector('#feuille-de-route .mrt-vide'); await deplier(o.p);
    pb.push(egal([Object.assign({}, ouverte, { etapes: 0 }), 'none'], [await lire(o.p), await o.p.evaluate(() => getComputedStyle(document.querySelector('.ob-courues .ob-jalon:last-child .ob-rail'), '::after').display)], 'rien à venir : les courses courues restent là, au-dessus de la phrase'));
    await o.ctx.close();
    return pb;
  },
};
