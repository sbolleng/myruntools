// Contrôles du banc d'essai (voir ../essais.js) : la page d'une course (module-objectif-specification.md, § 3.4) : aucun cadre, volets Parcours et Logistique, lecture seule.
const { ouvrir, volet, casesCourse, jeuParcours, jeuObjectif, PARIS, pause, egal } = require('../commun');

const TEL = Object.assign({ mobile: true }, PARIS);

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
      // 1. Remplie, au téléphone : aucun cadre ; Parcours et Logistique, chacun son volet, contenu ouvert.
      async () => {
        const { db, page } = remplie(), o = await charger(page, 390, db), { p } = o;
        pb.push(egal([], await p.evaluate(() => [...document.querySelectorAll('.pc-tete, .pc-onglets, .pc-volet, .pc-case, .pc-strategie')].filter(e => { const s = getComputedStyle(e); return parseFloat(s.borderLeftWidth) > 0 || s.backgroundColor !== 'rgba(0, 0, 0, 0)'; }).map(e => e.className)), 'aucun cadre'));
        // Lieu long : il passe à la ligne sans déborder.
        pb.push(egal([true, false], await p.evaluate(() => { const l = document.querySelector('.pc-lieu'), i = l.parentNode; i.style.width = '160px'; const r = [l.getClientRects().length > 1, i.scrollWidth > 161]; i.style.width = ''; return r; }), 'lieu long : il passe à la ligne'));
        await volet(p);
        pb.push(egal([true, 0], [await p.locator('.pc-st-texte').isVisible(), await p.locator('.pc-strategie details').count()], 'Parcours : le texte de la stratégie affiché directement'));
        // Logement au nom long : la flèche reste avec le dernier mot.
        await volet(p, 'logistique'); await p.waitForSelector('.lg-carte-nom .lg-lien-nom');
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
      // 2. Sans tracé ni stratégie : « + Ravitaillement », « Proposer une stratégie » et « Écrire moi-même » à gauche, sans crayon ; un ravitaillement enregistré reste à l'écran.
      async () => {
        const { db, page } = jeuParcours(db0, { gpx: null, ravitaillements_km: null }), o = await charger(page, 390, db), { p } = o;
        await volet(p);
        pb.push(egal([['Ravitaillement', 'Ajouter un ravitaillement', 1], [['Proposer une stratégie', 'mrt-btn'], ['Écrire moi-même', 'mrt-btn']], true, 0], await p.evaluate(() => { const b = document.querySelector('.lp-vide .mrt-btn'), t = document.querySelector('.pc-st-tete .mrt-rub-titre').getBoundingClientRect(), a = [...document.querySelectorAll('.st-act button')];
          return [[b.textContent.trim(), b.title, b.querySelectorAll('svg').length], a.map(x => [x.textContent.trim(), x.className]), Math.abs(a[0].getBoundingClientRect().left - t.left) <= 1 && a[0].getBoundingClientRect().top >= t.bottom, document.querySelectorAll('.pc-strategie .mrt-rond').length]; }), 'Parcours vide : « + Ravitaillement », puis les deux actions en boutons secondaires sous le titre, à gauche, sans crayon'));
        await p.click('.lp-vide .mrt-btn'); await p.locator('.sp-ligne [data-rv="km"]').first().fill('8'); await p.click('.lp-saisie [type="submit"]'); await p.waitForSelector('.lp-saisie', { state: 'detached' });
        pb.push(egal([true, 1], [await p.locator('#parcours').isVisible(), await p.locator('.lp-ravitos .lp-ligne:not(.is-arrivee)').count() ? 1 : 0], 'ravitaillement ajouté : le volet Parcours reste, le tableau le montre'));
        await fermer(o, 'sans tracé');
      },
      // 3. Site partagé en lecture seule : ni « Modifier la course », ni Logistique ; sans Parcours, un seul volet, donc pas d'onglets ; ce qui manque ne s'affiche pas.
      async () => {
        const autre = '00000000-0000-0000-0000-00000000000b', partage = JSON.parse(JSON.stringify(jeuObjectif(db0).db)), { id } = jeuObjectif(db0);
        partage.courses.forEach(c => { c.utilisateur = autre; }); partage.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
        partage.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
        for (const [n, onglets] of [[3, ['Course', 'Parcours']], [5, []]]) {
          const o = await ouvrir(nav, 'course.html?id=' + id(n), 390, partage, { 'mrt-vue': autre }, TEL), { p } = o; await p.waitForSelector('.pc-titre');
          pb.push(egal([onglets, true, 0, 0], [await p.locator('.pc-onglet').allTextContents(), await p.locator('#course').isVisible(), await p.locator('[data-ob="ajuster"], .pc-crayon').count(), await p.locator('.pc-vide').count()], 'lecture seule, course ' + n));
          await fermer(o, 'lecture seule');
        }
      },
      // 4. Course courue : le site officiel dans À propos, le total de Logistique sans compteur de matériel.
      async () => {
        const j = remplie(); Object.assign(j.c, { date: '2026-10-04', etat: 'courue', lien: 'https://example.org' });
        const o = await charger(j.page, 390, j.db), { p } = o; await volet(p, 'logistique'); await p.waitForSelector('#logistique [data-ed="detail"]');
        pb.push(egal(['À propos | Site officiel', 'Total 222 €'], [(await casesCourse(p, '[data-zone="a-propos"]')).map(x => x.replace(/^(À propos) \| .* \| /, '$1 | '))[0], (await p.textContent('#logistique [data-ed="detail"]')).replace(/[\u00a0\u202f]/g, ' ')], 'course courue : « Site officiel » en toutes lettres, le total'));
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
