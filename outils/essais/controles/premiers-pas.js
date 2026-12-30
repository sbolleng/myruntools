// Contrôles du banc d'essai (voir ../essais.js) : les règles communes de l'audit n° 2, lots 8 et 9 (design.md, § 1) :
// la page vide (une phrase, un bouton), 44 px à toucher partout, et les retouches de Mon plan, Ma nutrition, Mon profil et Mon palmarès.
const { ouvrir, jeuObjectif, PARIS, pause, egal } = require('../commun');

const TEL = Object.assign({ mobile: true }, PARIS);
const copie = x => JSON.parse(JSON.stringify(x));
const simple = t => String(t || '').replace(/[\s  ]+/g, ' ').trim();
const txt = async (p, sel) => simple(await p.locator(sel).first().textContent());
// Compte neuf : un prénom, aucune course, aucun profil.
function neuf(db0) {
  const d = copie(db0), moi = d.profils[0].id;
  d.profils = [{ id: moi, prenom: 'Essai', nom: 'Fictif', sexe: null, naissance: null, poids: null, taille: null, activite: null }];
  d.preferences = [{ utilisateur: moi, theme: null, modules: ['En un coup d\'œil', 'Objectif', 'Préparation', 'Calendrier', 'Nutrition', 'Palmarès', 'Profil'], course_cap: null, palmares_colonnes: null, palmares_groupe: true, page_demarrage: null, accueil_blocs: null }];
  d.courses = []; d.courses_circuits = []; d.seances = []; d.profil_entrainement = []; d.persister = true; d.ecritures = [];
  return d;
}

module.exports = {
  // La page vide : une phrase et le bouton qui la remplit, dans un cadre (bord à bord au téléphone), et rien d'autre.
  async pagesVides(nav, db0) {
    const pb = [];
    const PAGES = [
      ...['objectif.html', 'objectif.html?vue=toutes', 'objectif.html?vue=tableau'].map(u => [u, 'Aucune course pour l\'instant. Ajoute la prochaine, ou une course déjà courue.', 'Course', '.fc-fiche']),
      ['palmares.html', 'Aucune course courue pour l\'instant. Ajoute ton premier résultat.', 'Course', '.fc-fiche'],
      ['nutrition.html', 'Pour calculer ton besoin, il manque ton sexe, ta date de naissance, ton poids, ta taille et ton activité hors sport.', 'Compléter mon profil', '.ps-profil']
    ];
    for (const [u, phrase, bouton, ouvre] of PAGES) for (const l of [390, 1200]) {
      const { p, ctx, erreurs } = await ouvrir(nav, u, l, neuf(db0), {}, l === 390 ? TEL : PARIS);
      await p.waitForSelector('.mrt-vide', { state: 'visible' });
      const r = await p.evaluate(l => {
        const vu = e => e.getClientRects().length > 0, v = [...document.querySelectorAll('.mrt-vide')].filter(vu), b = v[0].getBoundingClientRect();
        const autres = [...document.querySelectorAll('main button, main h2, main h3, main table, main .mrt-cadre, main .card')].filter(e => vu(e) && !e.closest('.mrt-vide')).map(e => e.className || e.tagName);
        return { n: v.length, phrase: v[0].querySelector('p').textContent, boutons: [...v[0].querySelectorAll('button')].map(x => x.textContent.trim() + (x.classList.contains('is-principal') ? '' : ' (pas principal)')), autres,
          bord: l > 600 || (Math.abs(b.width - innerWidth) < 1 && getComputedStyle(v[0]).borderTopLeftRadius === '0px'), depasse: document.documentElement.scrollWidth > innerWidth };
      }, l);
      r.phrase = simple(r.phrase);
      pb.push(egal({ n: 1, phrase, boutons: [bouton], autres: [], bord: true, depasse: false }, r, 'page vide, ' + u + ' à ' + l + ' px : la phrase et son bouton, rien d\'autre'));
      if (l === 390) { await p.click('.mrt-vide button >> visible=true'); await p.waitForSelector(ouvre); }
      pb.push(egal([], erreurs, 'page vide, ' + u + ' à ' + l + ' px : aucune erreur'));
      await ctx.close();
    }
    // Des courses passées seulement : la barre reste, avec « + Course » ; dans la vue Saison, la phrase sans second bouton. Le palmarès, lui, n'est plus vide.
    const passees = neuf(db0); passees.courses = copie(db0).courses.filter(c => c.etat === 'courue');
    let o = await ouvrir(nav, 'objectif.html', 390, passees, {}, TEL);
    await o.p.waitForSelector('#feuille-de-route .mrt-vide');
    pb.push(egal(['Aucune course à venir. Ajoute la prochaine : son compte à rebours s\'affichera ici.', 0, 1, 2], [await txt(o.p, '.mrt-vide p'), await o.p.locator('.mrt-vide button').count(), await o.p.locator('[data-cs="ajouter"]').count(), await o.p.locator('.cs-vues button').count()],
      'Ma saison, courses passées seulement : la phrase, « + Course » une seule fois, dans la barre'));
    await o.ctx.close();
    o = await ouvrir(nav, 'palmares.html', 390, passees, {}, TEL);
    pb.push(egal([false, true], [await o.p.locator('.mrt-vide').isVisible(), await o.p.locator('.pv2-card').isVisible()], 'Mon palmarès, un résultat : plus de page vide'));
    await o.ctx.close();

    // Mon plan, première visite : l'accroche ; sans course à venir, la page vide, sans filtres ; des options seulement : « Toutes » d'office.
    o = await ouvrir(nav, 'preparation.html', 390, neuf(db0), {}, TEL);
    await o.p.waitForSelector('.pp[data-ecran="plan"]');
    pb.push(egal('Tes semaines jusqu\'à ta course, séance par séance.', await txt(o.p, '.pp-accroche'), 'Mon plan, premier écran : ce qu\'on obtient, avant la question'));
    await o.p.click('[data-plan="course"]'); await o.p.waitForSelector('.pp[data-ecran="course"]');
    pb.push(egal(['Aucune course à venir. Ajoute celle que tu veux préparer.', 0, 1], [await txt(o.p, '.pp .mrt-vide p'), await o.p.locator('.pp .ps-coches').count(), await o.p.locator('.pp [data-pp="ajouter"]').count()],
      'Mon plan, Ta course, aucune course à venir : la phrase et « + Course », sans filtres'));
    await o.ctx.close();
    const { db: jeu } = jeuObjectif(db0), options = copie(jeu);
    options.courses = options.courses.filter(c => c.etat !== 'a_venir' || c.statut === 'option'); options.profil_entrainement = [];
    o = await ouvrir(nav, 'preparation.html', 390, options, {}, TEL);
    await o.p.waitForSelector('.pp[data-ecran="plan"]'); await o.p.click('[data-plan="course"]'); await o.p.waitForSelector('.pp[data-ecran="course"]');
    pb.push(egal([true, true], [await o.p.locator('[data-filtre="toutes"][aria-pressed="true"]').count() === 1, await o.p.locator('.pp [data-course]').count() > 0], 'Mon plan, Ta course, aucune confirmée : « Toutes » d\'office, les courses en vue'));
    await o.p.click('[data-filtre="confirmees"]');
    pb.push(egal(1, await o.p.locator('[data-filtre="confirmees"][aria-pressed="true"]').count(), 'Mon plan, Ta course : « Confirmées » reste au choix'));
    await o.ctx.close();

    // Ton volume actuel : ce qui manque à côté de « Continuer » grisé ; la phrase raccourcit, puis disparaît quand le bouton s'active.
    o = await ouvrir(nav, 'preparation.html', 390, neuf(db0), {}, TEL);
    await o.p.waitForSelector('.pp[data-ecran="plan"]'); await o.p.click('[data-plan="forme"]'); await o.p.click('[data-dist="courte"]');
    await o.p.waitForSelector('.pp[data-ecran="niveau"]'); await o.p.click('.pp [data-val="debutant"]');
    await o.p.waitForSelector('.pp[data-ecran="engagement"]'); await o.p.click('.pp [data-val="equilibre"]');
    await o.p.waitForSelector('.pp[data-ecran="blessures"]'); await o.p.click('[data-pp="continuer"], .pp [type="submit"]');
    await o.p.waitForSelector('.pp[data-ecran="volume"]');
    const etat = async () => [(await o.p.locator('.pp-manque').count()) ? await txt(o.p, '.pp-manque') : null, await o.p.locator('[data-pp="continuer"]').isDisabled()], vus = [await txt(o.p, '.pp .fc-libelle'), await etat()];
    for (const cle of ['volume_tranche', 'sortie_tranche', 'volume_max_tranche']) {
      await o.p.locator('[data-vol^="' + cle + '|"]').nth(1).click(); await o.p.waitForSelector('[data-vol^="' + cle + '|"][aria-pressed="true"]'); vus.push(await etat());
    }
    pb.push(egal(['Ton volume actuel', ['À choisir : distance moyenne, plus longue séance, plus gros volume', true], ['À choisir : plus longue séance, plus gros volume', true], ['À choisir : plus gros volume', true], [null, false]], vus,
      'Mon plan, Ton volume actuel : ce qui manque est dit à côté de « Continuer », puis disparaît'));
    pb.push(egal([], o.erreurs, 'Mon plan, première visite : aucune erreur'));
    await o.ctx.close();
    return pb;
  },

  // Le Guide replié : dix-huit titres ; l'ancre d'une page ouvre la bonne section, sous la barre du menu.
  async guideReplie(nav, db0) {
    const pb = [];
    for (const [ancre, ouvertes, haut] of [['', [], null], ['#saison', ['Un plan pour toutes les courses'], '#saison'], ['#nutrition', ['Le besoin du jour'], '#nutrition'], ['#temps', ['Quel temps viser ?'], '.gd-pli[open]']]) {
      const o = await ouvrir(nav, 'guide.html' + ancre, 390, db0, {}, TEL);
      await pause();
      const r = await o.p.evaluate(sel => {
        const barre = document.querySelector('.mrt-nav-tel, .mrt-nav'), c = sel && document.querySelector(sel).getBoundingClientRect().top;
        return { sections: document.querySelectorAll('.gd-pli').length, titres: [...document.querySelectorAll('.gd-pli')].every(d => d.querySelector('summary > .gd-inter')), sommaire: document.querySelectorAll('.gd-sommaire').length,
          ouvertes: [...document.querySelectorAll('.gd-pli[open] > summary')].map(e => e.textContent.trim().replace(/\s/g, ' ')), enVue: !sel || (c >= barre.getBoundingClientRect().bottom - 1 && c < 200), courte: sel ? true : document.documentElement.scrollHeight < 2000 };
      }, haut);
      pb.push(egal({ sections: 18, titres: true, sommaire: 0, ouvertes, enVue: true, courte: true }, r, 'guide.html' + ancre + ' au téléphone : ' + (ancre ? 'sa section seule ouverte, son titre en vue sous la barre' : 'tout replié, moins de 2 000 px')));
      pb.push(egal([], o.erreurs, 'guide.html' + ancre + ' : aucune erreur'));
      await o.ctx.close();
    }
    return pb;
  },

  // Écran tactile : tout ce qui se touche fait 44 px au moins (dessin et marge invisible).
  async zonesTactiles(nav, db0) {
    const pb = [], { db: jeu, id } = jeuObjectif(db0), db = copie(jeu);
    db.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Préparation', 'Calendrier', 'Nutrition', 'Palmarès', 'Stats', 'Outils', 'Profil', 'Guide'];
    Object.assign(db.profils[0], { sexe: 'homme', naissance: '1986-03-15', poids: 70, taille: 175, activite: 'peu' });
    db.profil_entrainement = [Object.assign({ utilisateur: db.profils[0].id }, (db.profil_entrainement || [])[0], { licence_type: 'pps', licence_numero: 'P1234567', licence_fin: '2027-09-30', licence_carte: db.profils[0].id + '/1.jpg' })]; // la carte Mon PPS et son QR code
    // Exceptions (design.md, § 1) : la languette BÊTA ; les points et les barres des graphiques (le doigt qui glisse choisit) ; les séances de la vue Mois
    // (une case de 50 px) ; un lien dans une carte ou une ligne qui se touche tout entière ; les liens au milieu d'un texte du Guide ; la case d'une ligne (mrt-coche).
    const SAUF = '.mrt-beta *, .mg-pt, .ps-g-col, .cal-m2-txt, .cal-m2-course, .ob-carte a, .cs-ligne a, .gd-pli-corps a, .mrt-coche input, label input, .mrt-entete *, header *';
    const PAGES = ['index.html', 'objectif.html', 'objectif.html?vue=toutes', 'objectif.html?vue=tableau', 'calendrier.html', 'calendrier.html#mois', 'calendrier.html#annee', 'preparation.html', 'nutrition.html', 'palmares.html', 'profil.html', 'guide.html', 'stats.html', 'mes-outils.html', 'course.html?id=' + id(3)];
    // Mes stats : trois mois de séances et une analyse dépassée, pour que tout ce qui se touche soit là.
    const stats = copie(db);
    stats.seances = ['2026-08-10', '2026-09-10', '2026-10-10'].map((date, i) => ({ id: 's-st' + i, utilisateur: db.profils[0].id, date, type: 'run', libelle: 'Endurance', faite: true, distance_km: 10, duree_s: 3300 - 60 * i, distance_reelle_km: 10, duree_reelle_s: 3300 - 60 * i, origine: 'saisie' }));
    stats.analyses_stats = [{ id: 'a1', utilisateur: db.profils[0].id, cree: '2026-10-01T07:00:00Z', motif: 'premiere', texte: 'L\'essentiel.\n\nLa suite.' }];
    const OUTILS = u => (/outils/.test(u) ? { 'mrt-outils': JSON.stringify({ compte: db.profils[0].id, ville: { nom: 'Mont-Clair, Rhône, France', lat: 45.7, lon: 4.8 } }) } : {}); // Mes outils : une ville, pour le tableau des moments
    for (const u of PAGES) {
      const o = await ouvrir(nav, u, 390, copie(/stats/.test(u) ? stats : db), OUTILS(u), TEL); await pause();
      if (/course/.test(u)) await o.p.waitForSelector('.pc-titre');
      if (/stats/.test(u)) {
        await o.p.waitForSelector('[data-maj]'); await o.p.evaluate(() => document.querySelectorAll('.st-ligne').forEach(d => { d.open = true; })); await pause();
        pb.push(egal([7, 1, 2], await o.p.evaluate(() => ['.st-ligne[open]', '[data-suite]', '.st-rappel .mrt-lien'].map(s => document.querySelectorAll(s).length)), 'Mes stats : tout est là pour la mesure'));
      }
      if (/outils/.test(u)) { await o.p.waitForSelector('.ou-moments'); await o.p.evaluate(() => document.querySelectorAll('.st-ligne').forEach(d => { d.open = true; })); await o.p.click('[data-source="seance"]'); await pause(); }
      const PETITS = SAUF => {
        const px = v => (v === 'auto' ? 0 : -parseFloat(v) || 0);
        const taille = e => { const r = e.getBoundingClientRect(); let l = r.width, h = r.height;
          if (getComputedStyle(e).overflow === 'visible') for (const q of ['::after', '::before']) { const a = getComputedStyle(e, q); if (a.content === 'none' || a.position !== 'absolute') continue; l = Math.max(l, r.width + px(a.left) + px(a.right)); h = Math.max(h, r.height + px(a.top) + px(a.bottom)); } return [Math.round(l), Math.round(h)]; };
        const zone = document.querySelector('.mc-panneau') || document;
        return [...zone.querySelectorAll('a[href], button, [role="button"], select, input, summary')].filter(e => e.getClientRects().length && e.getBoundingClientRect().width > 0 && !e.matches(SAUF))
          .map(e => [e, taille(e)]).filter(([, [l, h]]) => l < 44 || h < 44).map(([e, z]) => e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0] + ' ' + z.join('×') + ' « ' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24) + ' »').slice(0, 6);
      };
      pb.push(egal([], await o.p.evaluate(PETITS, SAUF), u + ', écran tactile : tout fait 44 px à toucher'));
      // Pied de page : deux lignes rapprochées, un seul bloc ; leurs marges à toucher ne se recouvrent pas.
      pb.push(egal([true, true], await o.p.evaluate(() => { const l = [...document.querySelectorAll('.mrt-pied-l')], px = v => parseFloat(v) || 0;
        const bord = (i, cote) => [...l[i].querySelectorAll('a')].map(a => { const r = a.getBoundingClientRect(), z = getComputedStyle(a, '::after'); return cote === 'bas' ? r.bottom - px(z.bottom) : r.top + px(z.top); });
        const ecart = l[1].getBoundingClientRect().top - l[0].getBoundingClientRect().bottom;
        return [ecart > 0 && ecart <= 8, Math.max(...bord(0, 'bas')) <= Math.min(...bord(1, 'haut')) + 0.5]; }), u + ' : pied de page, deux lignes rapprochées sans que leurs zones à toucher se recouvrent'));
      // Page d'une course : ses deux menus et la saisie d'une zone aussi ; la marge invisible répond vraiment : toucher juste au-dessus de « Modifier la course » l'ouvre.
      if (/course/.test(u)) {
        await o.p.click('[data-ob="plus"]');
        pb.push(egal([], await o.p.evaluate(PETITS, SAUF), 'menu « ⋯ » d\'une course : tout fait 44 px à toucher'));
        await o.p.click('[data-ob="plus"]');
        const b = await o.p.locator('[data-ob="ajuster"]').boundingBox();
        await o.p.touchscreen.tap(b.x + b.width / 2, b.y - 3); await o.p.waitForSelector('#pc-modifier', { timeout: 3000 }).catch(() => {});
        pb.push(egal([true, true], [b.height < 40, await o.p.isVisible('#pc-modifier')], '« Modifier la course » : dessin inchangé, il répond au toucher juste au-dessus'),
          egal([], await o.p.evaluate(PETITS, SAUF), 'menu « Modifier la course » : tout fait 44 px à toucher'));
        await o.p.click('#pc-modifier [data-z="inscription"]'); await o.p.waitForSelector('.fc-zone');
        pb.push(egal('Inscription', await o.p.evaluate(() => (document.querySelector('.fc-zone h3') || {}).textContent), 'menu « Modifier la course » : la zone s\'ouvre'),
          egal([], await o.p.evaluate(PETITS, SAUF), 'zone Inscription en saisie : tout fait 44 px à toucher'));
      }
      await o.ctx.close();
    }
    return pb;
  },

  // Retouches du lot 9, page par page.
  async retouches(nav, db0) {
    const pb = [], { db: jeu, id } = jeuObjectif(db0);
    // Mon plan : glisser le doigt sur le graphique choisit la semaine, jusqu'au bout ; ensuite, le doigt levé ne choisit plus rien.
    let o = await ouvrir(nav, 'preparation.html', 390, copie(jeu), {}, TEL);
    await o.p.waitForSelector('.ps-g-cols');
    const g = await o.p.evaluate(() => {
      const c = [...document.querySelectorAll('.ps-g-col')], z = document.querySelector('.ps-g-cols').getBoundingClientRect(), vues = [], choisie = () => document.querySelector('.ps-g-col.is-choisie').dataset.semaine;
      const ev = (t, x) => c[0].dispatchEvent(new PointerEvent(t, { bubbles: true, pointerType: 'touch', clientX: x, clientY: z.top + 40 }));
      ev('pointerdown', z.left + 2); for (let x = z.left + 2; x < z.right + 20; x += 4) { ev('pointermove', x); if (vues[vues.length - 1] !== choisie()) vues.push(choisie()); }
      ev('pointerup', z.right); ev('pointermove', z.left + 2);
      return { toutes: JSON.stringify(vues) === JSON.stringify(c.map(x => x.dataset.semaine)), fin: choisie() === c[c.length - 1].dataset.semaine, detail: document.querySelector('.ps-detail-t').textContent.startsWith('Semaine ' + c.length), defile: getComputedStyle(document.querySelector('.ps-g-cols')).touchAction };
    });
    pb.push(egal({ toutes: true, fin: true, detail: true, defile: 'pan-y' }, g, 'Mon plan : glisser le doigt passe par chaque semaine ; la page défile toujours de haut en bas'));
    await o.ctx.close();

    // Objectif dont seul le mois est connu, le 3 de ce mois : ni couru, ni à saisir ; « Préciser la date ». Le mois fini : « Course courue ».
    const mois = copie(jeu); mois.courses = mois.courses.filter(c => c.etat === 'courue' || c.id === id(3));
    Object.assign(mois.courses.find(c => c.id === id(3)), { date: '2026-11-01', date_approx: true, heure: null });
    for (const [jour, attendu] of [['2026-11-03', ['Ce mois-ci · novembre 2026', true, false]], ['2026-11-30', ['Ce mois-ci · novembre 2026', true, false]], ['2026-12-01', ['Course courue', false, true]]]) {
      o = await ouvrir(nav, 'preparation.html', 390, copie(mois), {}, Object.assign({}, TEL, { maintenant: new Date(jour + 'T10:00:00+01:00') }));
      await o.p.waitForSelector('.ps-courue');
      const sous = await txt(o.p, '.ps-sous');
      pb.push(egal(attendu, [attendu[1] ? sous : sous.split(' · ')[0], await o.p.locator('[data-preciser]').count() === 1, await o.p.locator('[data-resultat]').count() === 1], 'Mon plan, Objectif au mois seul, le ' + jour));
      if (jour === '2026-11-03') { await o.p.click('[data-preciser]'); await o.p.waitForSelector('.fc-fiche'); pb.push(egal('date_approx', await o.p.evaluate(() => document.activeElement.dataset.k), '« Préciser la date » : la fiche, sur la date')); }
      pb.push(egal([], o.erreurs, 'Mon plan, Objectif au mois seul, le ' + jour + ' : aucune erreur'));
      await o.ctx.close();
    }

    // Mon profil : une section repliée a la hauteur d'une ligne des Réglages.
    o = await ouvrir(nav, 'profil.html', 390, copie(jeu), {}, TEL); await o.p.waitForSelector('.pref-tete');
    const h = await o.p.evaluate(() => { const pas = l => [...new Set(l.slice(1).map((e, i) => Math.round(e.getBoundingClientRect().top - l[i].getBoundingClientRect().top)))];
      document.querySelectorAll('.mp-sec > details').forEach(d => { d.open = false; });
      return [pas([...document.querySelectorAll('.mp-sec > details > summary')]), Math.round(document.querySelectorAll('.pref-tete')[0].getBoundingClientRect().height) + 1]; });
    pb.push(egal([[45], 45], h, 'Mon profil : sections repliées et lignes des Réglages à la même hauteur'));
    await o.ctx.close();

    // Mon palmarès, tablette tenue en hauteur : le temps et l'allure en vue, sans défiler.
    for (const l of [744, 768, 834]) {
      o = await ouvrir(nav, 'palmares.html', l, copie(db0), { 'mrt-palmares-groupe': '1' }, PARIS); // rangé par type, comme d'office
      await o.p.waitForSelector('.pv2-table thead th');
      pb.push(egal([[], false], await o.p.evaluate(() => { const s = document.querySelector('.pv2 .table-scroll').getBoundingClientRect();
        return [[...document.querySelectorAll('.pv2-table thead th button')].filter(e => e.getBoundingClientRect().right > s.right + 1).map(e => e.textContent), document.querySelector('.pv2-table').classList.contains('pv2-wide')]; }), 'Mon palmarès à ' + l + ' px : toutes les colonnes en vue'));
      await o.ctx.close();
    }
    return pb;
  },
};
