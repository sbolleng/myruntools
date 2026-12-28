// Contrôles du banc d'essai (voir ../essais.js) : d'une page du site à l'autre (spécification générale, § 5 bis) : pas d'attente, les données déjà
// lues servent tout de suite, la base relue derrière ; le passage du grand en-tête à la barre fine (design, § 9) part de la page quittée.
const { fs, path, PROJET, AUJOURDHUI, LIB, simulerBase, jeuObjectif, egal } = require('../commun');

// Le site servi sur une adresse https locale, sans serveur (chaque demande est interceptée) : le navigateur dit alors d'où l'on vient (pas avec des fichiers).
const SITE = 'https://localhost/', DOSSIER_SITE = path.resolve(__dirname, '../../..');
const TYPES = { html: 'text/html', js: 'application/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', txt: 'text/plain', woff2: 'font/woff2', json: 'application/json' };
async function visiter(nav, db, largeur, opts = {}) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, isMobile: largeur < 500, hasTouch: largeur < 500, reducedMotion: opts.calme ? 'reduce' : 'no-preference' });
  await ctx.route('**/*', r => r.fulfill({ status: 200, body: '' }));
  const fichiers = [], pages = []; // fichiers servis ; pages ouvertes ou rechargées, dans l'ordre
  await ctx.route(SITE + '**', r => {
    const u = new URL(r.request().url()), f = decodeURIComponent(u.pathname.slice(1)) || 'index.html', ici = path.join(DOSSIER_SITE, f);
    fichiers.push(f); if (r.request().resourceType() === 'document') pages.push(f);
    if (!fs.existsSync(ici)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ contentType: TYPES[f.split('.').pop()] || 'text/plain', headers: { 'Cache-Control': 'max-age=600' }, body: fs.readFileSync(ici) });
  });
  await ctx.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: LIB, contentType: 'application/javascript' }));
  await simulerBase(ctx, db);
  const p = await ctx.newPage(), erreurs = [];
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => erreurs.push(e.message));
  // Ce que la page anime en la glissant, et l'instant où son contenu se voit.
  await p.addInitScript(() => {
    window.__glisse = []; window.__ouvertures = 0;
    const animer = Element.prototype.animate;
    Element.prototype.animate = function (cles, regle) { window.__glisse.push([(this.className || this.nodeName).split(' ')[0].toLowerCase(), (cles[0] || {}).transform || null, regle.duration]); return animer.call(this, cles, regle); };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('mrt-ouverture')) window.__ouvertures++; }))).observe(document, { childList: true, subtree: true });
  });
  await p.clock.install({ time: AUJOURDHUI });
  await p.goto(SITE + 'robots.txt');
  const t = Math.floor(AUJOURDHUI / 1000);
  await p.evaluate(([cle, v]) => localStorage.setItem(cle, v), ['sb-' + new URL(PROJET).host.split('.')[0] + '-auth-token', JSON.stringify({ access_token: 'essai', token_type: 'bearer', expires_in: 3600, expires_at: t + 3600, refresh_token: 'essai',
    user: { id: db.profils[0].id, email: 'essai@exemple.fr' } })]);
  const affichee = () => p.waitForFunction(() => document.documentElement.dataset.mrtDonnees && !/mrt-attente/.test(document.documentElement.className) && document.querySelector('main').textContent.trim().length > 40);
  // Un clic sur l'onglet, comme un coureur.
  const cliquer = async page => {
    await p.evaluate(h => { const a = [...document.querySelectorAll('.mrt-nav a')].find(x => x.getAttribute('href') === h); a.click(); }, page);
    await p.waitForURL('**/' + page);
  };
  return { ctx, p, erreurs, fichiers, pages, affichee, cliquer, ouvrir: async page => { await p.goto(SITE + page); await affichee(); } };
}
const jeu = db0 => { const { db, id } = jeuObjectif(db0); db.persister = true; db.ecritures = [];
  db.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Préparation', 'Calendrier', 'Nutrition', 'Palmarès', 'Profil', 'Stats']; return { db, id }; };
const pause = ms => new Promise(f => setTimeout(f, ms));

module.exports = {
  // Polices hébergées sur le site (design, § 3) : rien n'est demandé à un autre serveur, chaque page précharge les fichiers courants avant ses feuilles.
  async polices(nav, db0) {
    const pb = [], P = 'composants/polices/', COURANTS = ['space-grotesk', 'space-mono-400', 'space-mono-700'];
    const lire = f => fs.readFileSync(path.join(DOSSIER_SITE, f), 'utf8'), ici = d => fs.readdirSync(path.join(DOSSIER_SITE, d), { recursive: true }).map(f => (d ? d + '/' : '') + f);
    const pages = fs.readdirSync(DOSSIER_SITE).filter(f => f.endsWith('.html')), textes = pages.concat(ici('composants'), ici('docs/maquettes')).filter(f => /\.(html|css|js)$/.test(f));
    pb.push(egal([], textes.filter(f => /fonts\.(googleapis|gstatic)|@import/.test(lire(f))), 'aucun fichier ne cite un serveur de polices'));
    const avecFeuille = pages.filter(f => /composants\/en-tete\.css/.test(lire(f)));
    pb.push(egal([], avecFeuille.filter(f => { const t = lire(f), avant = t.slice(0, t.indexOf('rel="stylesheet"'));
      return !COURANTS.every(n => avant.includes('<link rel="preload" href="' + P + n + '.woff2" as="font" type="font/woff2" crossorigin>')); }), 'chaque page précharge les trois polices avant ses feuilles de style'));
    const declares = [...lire('composants/en-tete.css').matchAll(/url\((polices\/[^)]+)\)/g)].map(m => 'composants/' + m[1]);
    pb.push(egal([6, []], [declares.length, declares.filter(f => !fs.existsSync(path.join(DOSSIER_SITE, f)) || fs.readFileSync(path.join(DOSSIER_SITE, f)).subarray(0, 4).toString() !== 'wOF2')], 'six fichiers déclarés, tous présents'));
    pb.push(egal([true, true], ['grotesk', 'mono'].map(n => /SIL OPEN FONT LICENSE/i.test(lire(P + 'LICENCE-space-' + n + '.txt'))), 'les deux licences sont jointes'));
    // À l'ouverture : chaque fichier courant demandé une seule fois (préchargé et déclaré à la même adresse), les fichiers étendus jamais, puis au besoin.
    const db = jeuObjectif(db0).db, v = await visiter(nav, db, 390);
    await v.p.goto(SITE + 'objectif.html'); await v.affichee(); // Ma saison : les trois servent (textes, compteurs, compte à rebours de l'en-tête)
    const lues = () => v.fichiers.filter(f => f.endsWith('.woff2')).map(f => path.basename(f, '.woff2')).sort();
    const chargees = () => v.p.evaluate(() => document.fonts.ready.then(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, '') + ' ' + f.weight).sort()));
    pb.push(egal([COURANTS, ['Space Grotesk 300 700', 'Space Mono 400', 'Space Mono 700']], [lues(), await chargees()], 'à l\'ouverture : les trois polices, une demande chacune, au site'));
    await v.p.evaluate(() => { const e = document.createElement('p'); e.style.fontFamily = "'Space Grotesk', sans-serif"; e.textContent = 'Łódź'; document.querySelector('main').append(e); return document.fonts.ready; });
    await v.p.waitForFunction(() => [...document.fonts].filter(f => f.status === 'loaded').length === 4).catch(() => {});
    pb.push(egal(COURANTS.concat('space-grotesk-etendu').sort(), lues(), 'une lettre d\'Europe centrale : le fichier étendu, lui seul'));
    pb.push(egal([], v.erreurs, 'aucune erreur')); await v.ctx.close();
    return pb;
  },
  async ouverture(nav, db0) {
    const pb = [];
    const essai = async (quoi, largeur, f, opts) => {
      const { db, id } = jeu(db0), v = await visiter(nav, db, largeur, opts), qui = quoi + ' (' + largeur + ' px)';
      try { await f(Object.assign(v, { db, id, dire: (attendu, recu, texte) => pb.push(egal(attendu, recu, qui + ' : ' + texte)) })); pb.push(egal([], v.erreurs, qui + ', erreurs JavaScript')); }
      catch (e) { pb.push(qui + ' : ' + String(e.message).split('\n')[0]); }
      await v.ctx.close();
    };
    const nomsVus = p => p.evaluate(() => document.querySelector('main').textContent);
    const CAS = [
      // Base lente : la page déjà lue se montre avant la réponse, sans l'attente ; la base est bien relue.
      ['d\'une page à l\'autre', async ({ p, db, pages, ouvrir, cliquer, affichee, dire }) => {
        await ouvrir('objectif.html'); await cliquer('palmares.html'); await affichee();
        db.latence = 4000; db.depart = [];
        const debut = Date.now(); await cliquer('objectif.html'); await affichee();
        dire(true, Date.now() - debut < 3800, 'affichée avant la réponse de la base');
        dire(0, await p.evaluate(() => window.__ouvertures), 'pas d\'attente (« Chargement… »)');
        await pause(4500);
        dire(true, db.depart.some(x => x[0] === 'courses'), 'la base est relue derrière');
        dire(2, pages.filter(x => x === 'objectif.html').length, 'rien n\'a changé : pas rechargée');
      }],
      // Page pas encore lue, base lente : l'en-tête et le menu, sans l'attente.
      ['page jamais ouverte', async ({ p, db, ouvrir, cliquer, dire }) => {
        await ouvrir('palmares.html'); db.latence = 4000; await cliquer('nutrition.html');
        await p.waitForSelector('.mrt-nav'); await pause(700);
        dire([0, true], await p.evaluate(() => [window.__ouvertures, document.documentElement.classList.contains('mrt-attente-contenu')]), 'pas d\'attente, même quand la base tarde');
      }],
      // Course renommée sur un autre appareil : la page montre la copie, puis se recharge une fois avec le nouveau nom.
      ['base changée ailleurs', async ({ p, db, id, pages, ouvrir, cliquer, affichee, dire }) => {
        await ouvrir('objectif.html'); await cliquer('palmares.html'); await affichee();
        db.courses.find(c => c.id === id(1)).course = 'Trail du Belvédère'; db.latence = 500; db.depart = [];
        await cliquer('objectif.html');
        await p.waitForFunction(() => /Trail du Belvédère/.test(document.querySelector('main').textContent) && document.documentElement.dataset.mrtDonnees);
        await affichee(); await pause(900);
        dire(3, pages.filter(x => x === 'objectif.html').length, 'rechargée une fois');
        dire(1, db.depart.filter(x => x[0] === 'courses').length, 'sans relire la base une fois de plus');
      }],
      // La même chose, mais on se sert déjà de la page : elle ne se recharge pas sous les doigts ; la suivante est à jour.
      ['base changée, page en cours d\'usage', async ({ p, db, id, pages, ouvrir, cliquer, affichee, dire }) => {
        await ouvrir('objectif.html'); await cliquer('palmares.html'); await affichee();
        db.courses.find(c => c.id === id(1)).course = 'Trail du Belvédère'; db.latence = 2500;
        await cliquer('objectif.html'); await affichee();
        await p.keyboard.press('Shift'); await pause(3000);
        dire([2, true], [pages.filter(x => x === 'objectif.html').length, /Trail du Lac/.test(await nomsVus(p))], 'pas rechargée');
        db.latence = 0; await cliquer('palmares.html'); await affichee(); await cliquer('objectif.html'); await affichee();
        dire(true, /Trail du Belvédère/.test(await nomsVus(p)), 'à jour à la page suivante');
      }],
      // Une écriture efface les copies de sa table ; se déconnecter les efface toutes.
      ['après une écriture', async ({ p, id, pages, ouvrir, cliquer, affichee, dire }) => {
        const copies = () => p.evaluate(() => Object.keys(sessionStorage).filter(k => k.startsWith('mrt-copie')).map(k => k.match(/rest\/v1\/(\w+)/)[1]).sort());
        await ouvrir('calendrier.html'); await p.waitForFunction(() => Object.keys(sessionStorage).some(k => /mrt-copie.*seances/.test(k)));
        await p.evaluate(() => mrtSupabase.from('seances').insert({ date: '2026-10-22', type: 'run', libelle: 'Footing ajouté', faite: false }));
        const reste = await copies();
        dire([false, true], [reste.includes('seances'), reste.includes('courses')], 'copie des séances effacée, les autres gardées');
        await cliquer('objectif.html'); await affichee();
        await p.evaluate(i => mrtSupabase.from('courses').update({ course: 'Trail du Belvédère' }).eq('id', i), id(1));
        dire([], await copies(), 'une course change : toutes effacées');
        await cliquer('palmares.html'); await affichee(); await cliquer('objectif.html'); await affichee();
        dire([true, 2], [/Trail du Belvédère/.test(await nomsVus(p)), pages.filter(x => x === 'objectif.html').length], 'le nouveau nom, du premier coup');
        await p.evaluate(() => mrtDeconnecter()); dire([], await copies(), 'déconnecté : toutes effacées');
      }],
      // Deuxième ouverture de Mon profil, base relue (arrivée, rien en copie) : ses lectures partent ensemble, et non en trois vagues.
      ['lectures ensemble', async ({ p, db, ouvrir, affichee, dire }) => {
        db.depart = []; await ouvrir('profil.html');
        for (let k = 0; k < 60 && !['activites', 'connexions_strava'].every(t => db.depart.some(x => x[0] === t)); k++) await pause(100); // toutes ses lectures sont parties
        await pause(100); await p.clock.runFor(1500);
        // La synchronisation discrète de Strava (1,5 s après l'ouverture, une fois par heure) reprend l'état que la page a lu.
        await p.waitForFunction(() => localStorage.getItem('mrt-strava-vu')); await pause(200);
        dire(1, db.depart.filter(x => x[0] === 'connexions_strava').length, 'première ouverture : l\'état de Strava n\'est lu qu\'une fois');
        await p.evaluate(() => sessionStorage.clear());
        db.latence = 500; db.depart = []; await p.goto(SITE + 'profil.html'); await affichee();
        // À partir de la première lecture des courses : la page d'avant a pu finir les siennes après le départ. Deux vagues seraient à 0,5 s l'une de l'autre.
        const t0 = (db.depart.find(x => x[0] === 'courses') || [])[1], lues = db.depart.filter(x => x[1] >= t0 - 100 && /^(courses|profils|profil_entrainement|activites|connexions_strava)$/.test(x[0]));
        dire([5, []], [new Set(lues.map(x => x[0])).size, lues.filter(x => x[1] - t0 >= 400).map(x => x[0] + ' ' + (x[1] - t0))], 'une seule vague');
        dire([], lues.map(x => x[0]).filter((x, i, l) => l.indexOf(x) !== i), 'rien n\'est lu deux fois');
      }],
      // Au repos, les fichiers des autres pages du menu sont déjà là.
      ['fichiers d\'avance', async ({ p, ouvrir, fichiers, dire }) => {
        await ouvrir('palmares.html'); await p.clock.runFor(2500);
        const VOULUS = ['index.html', 'objectif.html', 'calendrier.html', 'preparation.html', 'composants/preparation.js', 'composants/calendrier.css', 'composants/stats.js'], manquants = () => VOULUS.filter(f => !fichiers.includes(f));
        for (let k = 0; k < 40 && manquants().length; k++) await pause(100);
        dire([], manquants(), 'pages et composants chargés');
      }],
      // Le grand en-tête se replie : la page part de la place du menu de la page quittée, puis se pose ; et l'inverse.
      ['passage de l\'en-tête', async ({ p, ouvrir, cliquer, affichee, dire }) => {
        const place = () => p.evaluate(() => Math.round(document.querySelector('.mrt-nav').getBoundingClientRect().top)), posee = () => p.waitForFunction(() => !document.querySelector('.is-quitte') && !document.getAnimations().some(a => /translateY/.test(JSON.stringify(a.effect.getKeyframes()))));
        const depart = () => p.evaluate(() => window.__glisse.filter(x => x[1]).map(x => x[0] + ' ' + Math.round(parseFloat(x[1].match(/-?[\d.]+/)[0])) + ' ' + x[2]));
        await ouvrir('objectif.html'); await cliquer('index.html'); await affichee(); await posee();
        const grand = await place();
        await cliquer('objectif.html'); await affichee(); await posee();
        const fin = await place(), g = await depart();
        dire([true, true], [grand > 150, grand - fin > 150], 'le grand en-tête est bien plus haut que la barre');
        for (const e of ['mrt-header', 'mrt-barre', 'mrt-nav', 'main']) dire(true, g.includes(e + ' ' + (grand - fin) + ' 400'), e + ' part de la place du menu quittée (' + (grand - fin) + ' px ; ' + g.join(', ') + ')');
        dire(1, await p.evaluate(() => document.querySelectorAll('.mrt-header, .mrt-barre').length), 'l\'en-tête quitté est parti');
        await cliquer('index.html'); await affichee(); await posee();
        dire(true, (await depart()).includes('mrt-nav ' + (fin - grand) + ' 400'), 'au retour, l\'inverse');
        await p.evaluate(() => { document.querySelector('main').style.minHeight = '2000px'; scrollTo(0, 700); }); await cliquer('palmares.html'); await affichee();
        dire([], await depart(), 'page quittée plus bas, en-tête déjà hors de vue : rien ne glisse');
        await cliquer('objectif.html'); await affichee(); dire([], await depart(), 'entre deux pages à barre fine : rien ne glisse');
      }]
    ];
    const file = [1200, 390].flatMap(l => CAS.map(([quoi, f]) => [quoi, l, f]));
    // « Moins d'animations » sur l'appareil : rien ne glisse.
    file.push(['animations réduites', 1200, async ({ p, ouvrir, cliquer, affichee, dire }) => { await ouvrir('index.html'); await cliquer('objectif.html'); await affichee(); dire([], await p.evaluate(() => window.__glisse), 'rien ne glisse'); }, { calme: true }]);
    await Promise.all([1, 2, 3, 4].map(async () => { while (file.length) await essai(...file.shift()); }));
    return pb;
  }
};
