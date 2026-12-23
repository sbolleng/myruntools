// Contrôles du banc d'essai (voir ../essais.js) : la page d'une course (module-objectif-specification.md, § 3.4) : filets sans cadre, résumés, liens.
const { ouvrir, jeuParcours, jeuObjectif, PARIS, pause, egal } = require('../commun');

const TEL = Object.assign({ mobile: true }, PARIS);
const simple = t => String(t || '').replace(/[\s  ]+/g, ' ').trim();
const resumes = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.pc-cellule')].filter(d => d.querySelector('.pc-resume')).map(d => [d.querySelector('.pc-cel-t').textContent, d.querySelector('.pc-resume').textContent.replace(/\s+/g, ' ').trim()])));

module.exports = {
  async pageCourse(nav, db0) {
    const pb = [], moi = db0.profils[0].id;
    const charger = async (page, largeur, db, opts) => { const o = await ouvrir(nav, page, largeur, db, {}, opts || TEL); await o.p.waitForSelector('.pc-titre'); await pause(); return o; };
    const fermer = async (o, quoi) => { pb.push(egal([], o.erreurs, quoi + ' : aucune erreur')); await o.ctx.close(); };
    // Une course remplie : tracé, trois ravitaillements, stratégie, logement au nom long avec un lien, matériel, lieu long.
    const remplie = () => {
      const j = jeuParcours(db0, { ravitaillements_km: [5, 12, 16], strategie: 'Partir doucement.', lieu: 'Saint-Étienne-de-Montluc (Loire-Atlantique)', prix: 58 });
      j.db.logements = [{ id: 'lo-1', utilisateur: moi, course: j.c.id, nom: 'Gîte des Crêtes et du Grand Plateau', statut: 'confirme', prix: 164, url: 'https://example.org/gite', ordre: 0 }];
      j.db.trajets = []; j.db.materiel_catalogue = ['Frontale', 'Sifflet'].map((nom, k) => ({ id: 'art-' + k, utilisateur: moi, nom, ordre: k }));
      j.db.course_materiel = [0, 1].map(k => ({ id: 'cm-' + k, utilisateur: moi, course: j.c.id, article: 'art-' + k, pris: k === 0, ordre: k }));
      return j;
    };
    await Promise.all([
      // 1. Remplie, au téléphone : aucun cadre, un filet entre deux zones ; chaque zone repliée dit ce qu'elle contient, le résumé part à l'ouverture.
      async () => {
        const { db, page } = remplie(), o = await charger(page, 390, db), { p } = o;
        await p.waitForFunction(() => /€/.test(document.querySelector('#logistique .pc-resume').textContent));
        const r = await resumes(p);
        pb.push(egal({ Parcours: 'Tracé GPX · 3 ravitaillements · Stratégie', Logistique: '222 € · matériel : 1 sur 2 pris' }, { Parcours: r.Parcours, Logistique: r.Logistique }, 'résumés : Parcours et Logistique remplis'));
        pb.push(egal(true, /^Commence le lun\. \d+ nov\. · 16 semaines$/.test(r['Préparation']), 'résumé de Préparation : début et durée du plan (' + r['Préparation'] + ')'));
        pb.push(egal([[], true], await p.evaluate(() => { const cel = [...document.querySelectorAll('.pc-textes > .pc-cellule')];
          return [[...document.querySelectorAll('.pc-fiche, .pc-textes, .pc-cellule, .pc-strategie')].filter(e => { const s = getComputedStyle(e); return parseFloat(s.borderLeftWidth) > 0 || s.backgroundColor !== 'rgba(0, 0, 0, 0)'; }).map(e => e.className),
            cel.slice(1).every(e => parseFloat(getComputedStyle(e).borderTopWidth) > 0)]; }), 'aucun cadre : un filet entre deux zones'));
        // Format et lieu : une phrase qui passe à la ligne, le point jamais seul en bout de ligne ; le repère reste avec le premier mot.
        // Essayé à toutes les largeurs : la coupure tombe à un endroit différent selon le nom et l'écran.
        pb.push(egal([], await p.evaluate(() => { const i = document.querySelector('.pc-info'), l = i.querySelector('.pc-lieu'), a = document.createRange(), m = document.createRange(), mot = l.querySelector('span').firstChild, x = document.createTreeWalker(i, NodeFilter.SHOW_TEXT), rates = []; let pt;
          while ((pt = x.nextNode()) && !pt.data.includes('·')); a.setStart(pt, pt.data.indexOf('·')); a.setEnd(pt, pt.data.indexOf('·') + 1); m.setStart(mot, 0); m.setEnd(mot, 5);
          const y = r => { const q = r.getBoundingClientRect(); return (q.top + q.bottom) / 2; };
          for (let w = 100; w <= 358; w += 3) { i.style.width = w + 'px'; if (Math.abs(y(a) - y(m)) > 4 || Math.abs(y(l.querySelector('svg')) - y(m)) > 4) rates.push(w); }
          i.style.width = '240px'; const s = l.querySelector('.pc-lieu-suite').getClientRects(); if (s[s.length - 1].bottom < m.getBoundingClientRect().bottom + 8 || i.scrollWidth > 241) rates.push('ne passe pas à la ligne');
          i.style.width = ''; return rates; }), 'format et lieu : le point et le repère sur la ligne du premier mot du lieu'));
        await p.click('#parcours > summary');
        pb.push(egal([false, true, 0], [await p.locator('#parcours .pc-resume').isVisible(), await p.locator('.pc-st-texte').isVisible(), await p.locator('.pc-strategie details').count()], 'Parcours ouvert : plus de résumé ; le texte de la stratégie affiché directement'));
        await p.click('#preparation > summary'); await p.waitForTimeout(350);
        pb.push(egal([true, true], await p.evaluate(() => { const f = document.querySelector('#preparation .cal-frise-defile'), s = f.mrtSuiteEl; return [f.scrollWidth > f.clientWidth + 1, !!s && !s.hidden && s.getClientRects().length > 0]; }), 'frise plus large que l\'écran : l\'indice « continue à droite »'));
        // Logement au nom long : la flèche reste avec le dernier mot.
        await p.click('#logistique > summary'); await p.waitForSelector('.lg-carte-nom .lg-lien-nom');
        pb.push(egal([], await p.evaluate(() => { const h = document.querySelector('.lg-carte-nom'), l = h.querySelector('.lg-lien-nom'), x = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), m = document.createRange(), rates = []; let t, d;
          while ((t = x.nextNode())) if (t.data.trim()) d = t;
          m.setStart(d, d.data.trimEnd().length - 1); m.setEnd(d, d.data.trimEnd().length); h.style.flex = 'none';
          for (let w = 90; w <= 260; w += 2) { h.style.width = w + 'px'; const a = l.getBoundingClientRect(), b = m.getBoundingClientRect(); if (Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) > 8) rates.push(w); }
          h.style.width = h.style.flex = ''; return rates; }), 'logement : la flèche sur la ligne du dernier mot'));
        // Fenêtre d'un article : son titre comme celui de toutes les fenêtres.
        await p.locator('.lg-art-ouvrir').first().click(); await p.waitForSelector('.lg-feuille-t');
        pb.push(egal(['uppercase', 'Space Mono'], await p.evaluate(() => { const s = getComputedStyle(document.querySelector('.lg-feuille-t')); return [s.textTransform, s.fontFamily.split(',')[0].replace(/["']/g, '')]; }), 'fenêtre d\'un article : titre en libellé'));
        await fermer(o, 'course remplie');
      },
      // 2. Sans tracé ni stratégie : « + Ravitaillement », « Proposer une stratégie » et « Écrire moi-même » à gauche, sans crayon ; un ravitaillement enregistré change le résumé.
      async () => {
        const { db, page } = jeuParcours(db0, { gpx: null, ravitaillements_km: null }), o = await charger(page, 390, db), { p } = o;
        pb.push(egal('Non renseigné', (await resumes(p)).Parcours, 'résumé : rien de saisi, « Non renseigné »'));
        await p.click('#parcours > summary');
        pb.push(egal([['Ravitaillement', 'Ajouter un ravitaillement', 1], ['Proposer une stratégie', 'Écrire moi-même'], true, 0], await p.evaluate(() => { const b = document.querySelector('.lp-vide .mrt-btn'), t = document.querySelector('.pc-st-tete .mrt-rub-titre').getBoundingClientRect(), a = [...document.querySelectorAll('.st-act button')];
          return [[b.textContent.trim(), b.title, b.querySelectorAll('svg').length], a.map(x => x.textContent.trim()), Math.abs(a[0].getBoundingClientRect().left - t.left) <= 1 && a[0].getBoundingClientRect().top >= t.bottom, document.querySelectorAll('.pc-strategie .mrt-rond').length]; }), 'Parcours vide : « + Ravitaillement », puis les deux actions sous le titre, à gauche, sans crayon'));
        await p.click('.lp-vide .mrt-btn'); await p.locator('.sp-ligne [data-rv="km"]').first().fill('8'); await p.click('.lp-saisie [type="submit"]'); await p.waitForSelector('.lp-saisie', { state: 'detached' });
        await p.click('#parcours > summary'); await pause();
        pb.push(egal('1 ravitaillement', (await resumes(p)).Parcours, 'ravitaillement ajouté : le résumé suit à la fermeture'));
        await fermer(o, 'sans tracé');
      },
      // 3. Résumé de Préparation selon le rôle et la date.
      async () => {
        const { db, id } = jeuObjectif(db0), vus = {}; db.courses.find(c => c.id === id(4)).role = 'objectif';
        for (const [n, i, quand] of [['pendant', 3, '2026-12-22T10:00:00+01:00'], ['plaisir', 2, null], ['preparatoire', 1, null], ['option', 4, null]]) {
          const o = await charger('course.html?id=' + id(i), 390, db, quand ? { fuseau: 'Europe/Paris', maintenant: new Date(quand), mobile: true } : TEL);
          vus[n] = [(await resumes(o.p))['Préparation'], db.courses.find(c => c.id === id(i)).role]; await fermer(o, 'Préparation ' + n);
        }
        pb.push(egal([true, true, true, true], [/^Semaine \d+ sur 16 · \S+$/.test(vus.pendant[0]), /^Plaisir · repos la veille$/.test(vus.plaisir[0]), /^Préparatoire · (Possible|Conseillée|Déconseillée)$/i.test(vus.preparatoire[0]), /^Objectif \(option\) · \d+ semaines de préparation$/.test(vus.option[0])], 'résumé de Préparation : ' + JSON.stringify(vus)));
      },
      // 3 bis. Depuis la page Courses, les zones vides sont là : « Non renseigné » sous leur titre ; ouvrir et refermer ne casse rien.
      async () => {
        const { db, id } = jeuObjectif(db0), o = await ouvrir(nav, 'objectif.html', 390, db, {}, TEL), { p } = o;
        await p.waitForSelector('.ob-et, .cs-barre'); await p.evaluate(i => window.mrtOuvrirCourse(i, '', { toutOuvert: true }), id(9)); await p.waitForSelector('.pc-titre');
        await pause(); const r = await resumes(p); await p.click('#parcours > summary'); await pause(); await p.click('#parcours > summary'); await pause();
        pb.push(egal([true, 'Non renseigné'], [Object.keys(r).length >= 3 && Object.values(r).every(x => x), (await resumes(p)).Parcours], 'depuis Courses : chaque zone, vide comprise, a son résumé (' + JSON.stringify(r) + ')'));
        await fermer(o, 'depuis Courses');
      },
      // 4. Course courue : « Site officiel » sous les informations, aucun compteur de matériel.
      async () => {
        const j = remplie(); Object.assign(j.c, { date: '2026-10-04', etat: 'courue', lien: 'https://example.org' });
        const o = await charger(j.page, 390, j.db), { p } = o; await p.waitForFunction(() => /€/.test(document.querySelector('#logistique .pc-resume').textContent));
        pb.push(egal([0, 'Site officiel', '222 €'], [await p.locator('.pc-titre a').count(), simple(await p.textContent('.pc-liens-haut .pc-officiel')), (await resumes(p)).Logistique], 'course courue : « Site officiel » en toutes lettres, le total seul'));
        await fermer(o, 'course courue');
      },
      // 5. Ordinateur : « Cap sur » et le rond de compte alignés sur le contenu.
      async () => {
        const { db } = jeuObjectif(db0);
        await Promise.all(['index.html', 'calendrier.html', 'objectif.html'].map(async page => {
          const o = await ouvrir(nav, page, 1200, db, {}, PARIS); await o.p.waitForSelector('.mrt-moi', { state: 'attached' }); await pause();
          pb.push(egal([0, 0], await o.p.evaluate(() => { const vu = s => [...document.querySelectorAll(s)].filter(x => x.getClientRects().length)[0], cap = [...document.querySelectorAll('.mrt-barre-in a, .mrt-grid a, .mrt-grid h1')].filter(x => /Cap sur/.test(x.textContent) && x.getClientRects().length)[0], r = document.createRange(), m = document.querySelector('main'), s = getComputedStyle(m), b = m.getBoundingClientRect();
            r.selectNodeContents(cap); return [Math.round(r.getBoundingClientRect().left - b.left - parseFloat(s.paddingLeft)), Math.round(b.right - parseFloat(s.paddingRight) - vu('.mrt-moi').getBoundingClientRect().right)]; }), page + ' : « Cap sur » et le compte alignés sur le contenu'));
          await o.ctx.close();
        }));
      }
    ].map(f => f()));
    return pb;
  }
};
