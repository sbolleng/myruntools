// Contrôles du banc d'essai (voir ../essais.js) : l'attente (design, § 1), une seule animation sur tout le site, les trois traits de mrtPatience.
const { zip, fs, path, RACINE, TUILE, CAPTURES, DOSSIER, GPX, ouvrir, ouvrirBloc, jeuParcours, jeuObjectif, PARIS, egal, toutModifier, volet } = require('../commun');

module.exports = {
  async attente(nav, db0) {
    const pb = [];
    // 1. Dans le code : une phrase d'attente (« Chargement… », « … en cours… ») passe toujours par mrtPatience ; seuls les enregistrements très courts gardent leur texte.
    const dossier = path.join(__dirname, '../../../composants'), COURTS = /'(Enregistrement|Partage en cours)…'/;
    const PHRASES = /'(Chargement|Lecture|Préparation|Recherche|Synchronisation|Envoi|Analyse|Adaptation|Construction|Proposition|Import|Téléchargement|MyRunTools (prépare|met|révise|réadapte))[^']*…'|[^']* en cours…'|>\s*(Chargement|Recherche)…/;
    const seules = fs.readdirSync(dossier).filter(f => f.endsWith('.js')).flatMap(f => fs.readFileSync(path.join(dossier, f), 'utf8').split('\n')
      .map((l, i) => [f + ':' + (i + 1), l.replace(/^\s*\/\/.*$/, '')]).filter(([, l]) => PHRASES.test(l) && !COURTS.test(l) && !/mrtPatience\(/.test(l) && !/^\s*attente: '/.test(l)).map(([ou]) => ou));
    pb.push(egal([], seules, 'code : toute phrase d\'attente passe par mrtPatience'));
    // La forme : rien (traits seuls), « ligne » ou « bloc » ; toute autre valeur retomberait sans bruit sur les traits seuls.
    const formes = fs.readdirSync(dossier).filter(f => f.endsWith('.js')).flatMap(f => (fs.readFileSync(path.join(dossier, f), 'utf8').match(/mrtPatience\([^\n]*?, *(true|false|null|'(?!ligne'|bloc')[a-z]*') *\)/g) || []).map(x => f + ' : ' + x));
    pb.push(egal([], formes, 'code : mrtPatience, forme « ligne » ou « bloc », ou rien'));

    // 2. À l'écran : la base répond lentement (db.latence) le temps de lire l'attente, puis d'un coup : les traits s'en vont.
    const { db, id } = jeuObjectif(db0), U = db.profils[0].id;
    const jeu = maj => { const d = JSON.parse(JSON.stringify(db)); d.persister = true; d.ecritures = [];
      d.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Préparation', 'Calendrier', 'Nutrition', 'Palmarès', 'Profil', 'Stats']; if (maj) maj(d); return d; };
    const avecTrace = d => { const c = d.courses.find(x => x.id === id(3)); c.gpx = c.utilisateur + '/' + c.id + '.gpx'; d.fichiers = { ['traces/' + c.gpx]: GPX }; };
    const COMPLET = { sexe: 'homme', naissance: '1986-03-15', poids: 70, taille: 175, activite: 'peu' };
    // zone : où l'attente se montre ; forme : « seuls » (à droite d'un titre ou d'un bouton), « ligne » (la phrase, puis les traits), « bloc » (à la place d'un contenu).
    const PLUS_BAS = ['nutrition à l\'accueil', 'météo à l\'accueil', 'météo des passages']; // plus bas dans la page, sans qu'on y ait touché
    async function voir(quoi, page, largeur, d, zone, forme, texte, avant, action, stockage) {
      if (!avant && !action) d.latence = 700;
      const o = await ouvrir(nav, page, largeur, d, stockage || {}, PARIS), p = o.p;
      p.setDefaultTimeout(8000);
      const sel = zone + ' .mrt-patience';
      let r = null;
      try {
        if (avant) await avant(p, o.ctx);
        if (action) { d.latence = 1500; await action(p, o.ctx); }
        await p.waitForSelector(sel, { timeout: 8000 });
        // L'arrivée sur le site ne montre son attente qu'après 0,4 s ; d'une page à l'autre, il n'y en a pas (groupe « ouverture »).
        if (zone === '.mrt-ouverture') await p.waitForFunction(() => { const o = document.querySelector('.mrt-ouverture'); return o && getComputedStyle(o).opacity === '1'; }, null, { timeout: 8000 });
        // Sous les yeux : ni hors de l'écran, ni sous un pied ou une barre collée (une seconde au plus, le temps qu'une section finisse de s'ouvrir).
        const enVue = PLUS_BAS.includes(quoi) || await p.waitForFunction(s => {
          const t = document.querySelector(s); if (!t) return false;
          const seul = t.closest('.mrt-patience-ligne, .mrt-patience-bloc') || t, rt = t.getBoundingClientRect();
          seul.style.pointerEvents = 'auto';
          const dessus = document.elementFromPoint((rt.left + rt.right) / 2, rt.bottom - 2);
          seul.style.pointerEvents = '';
          return !!dessus && (seul.contains(dessus) || (dessus.matches('button, a') && dessus.contains(seul))); // dans un bouton, sa zone de toucher est au-dessus
        }, sel, { timeout: 1000 }).then(() => true, () => false);
        r = await p.evaluate(([s, z]) => {
          const t = document.querySelector(s), l = t.closest('.mrt-patience-ligne'), b = t.closest('.mrt-patience-bloc'), rt = t.getBoundingClientRect(), hote = document.querySelector(z).getBoundingClientRect();
          const seul = l || b || t;
          return { nombre: document.querySelectorAll(s).length, forme: b ? 'bloc' : l ? 'ligne' : 'seuls', texte: seul.textContent.replace(/[\u00a0\u202f\s]+/g, ' ').trim(), traits: t.querySelectorAll('.mrt-trait').length,
            role: seul.getAttribute('role'), taille: Math.round(rt.height) >= (b ? 28 : 11), dedans: rt.left >= hote.left - 1 && rt.right <= hote.right + 1, deborde: document.documentElement.scrollWidth > innerWidth };
        }, [sel, zone]);
        r.enVue = enVue;
        if (CAPTURES && PLUS_BAS.includes(quoi)) await p.locator(sel).scrollIntoViewIfNeeded();
        if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'attente-' + quoi.replace(/[^a-zà-ÿ0-9]+/gi, '-') + '-' + largeur + '.png') });
      } catch (e) { r = String(e.message).split('\n')[0]; }
      if (r && texte instanceof RegExp && texte.test(r.texte)) texte = r.texte;
      pb.push(egal({ nombre: 1, forme, texte: String(texte), traits: 3, role: 'status', taille: true, dedans: true, deborde: false, enVue: true }, r, quoi + ' (' + largeur + ' px) : l\'attente'));
      d.latence = 0;
      try { await p.waitForFunction(s => !document.querySelector(s), sel, { timeout: 8000 }); } catch (e) { pb.push(quoi + ' : les traits restent après la réponse'); }
      pb.push(egal([], o.erreurs, quoi + ', erreurs JavaScript'));
      await o.ctx.close();
    }
    // Le tracé et la logistique sont lus une fois : la course s'ouvre depuis le Calendrier, qui ne les lit pas.
    const annee = p => p.waitForSelector('.cal-a-j[data-course="' + id(3) + '"]');
    const course = async p => { await p.click('.cal-a-j[data-course="' + id(3) + '"]'); await p.waitForSelector('.pc-titre'); };
    // Un service hors de la base (météo, adresses) répond après 1,5 s ; la simulation du banc suit.
    const lent = (ctx, re, reponse) => ctx.route(re, async r => { await new Promise(f => setTimeout(f, 1500)); return reponse ? r.fulfill(reponse).catch(() => {}) : r.fallback().catch(() => {}); });
    // La section finit de s'ouvrir et la page de se remplir : un élément est posé quand il n'a pas bougé pendant 0,5 s.
    const pose = (p, sel) => p.evaluate(async s => { const haut = () => Math.round(document.querySelector(s).getBoundingClientRect().top);
      for (let a = haut(), n = 0, k = 0; n < 5 && k < 60; k++) { await new Promise(f => setTimeout(f, 100)); const b = haut(); n = a === b ? n + 1 : 0; a = b; } }, sel);
    const aller = (p, page) => p.goto(RACINE + page, { waitUntil: 'commit' });
    const situee = d => Object.assign(d.courses.find(x => x.id === id(3)), { latitude: 45.0, longitude: 4.0 });
    // Séance du plan du 17 octobre et séance hors plan importée le 15.
    const horsPlan = d => { d.seances = [{ id: 's-plan', utilisateur: U, date: '2026-10-17', type: 'run', libelle: 'Footing', faite: false, distance_km: 8, origine: 'saisie' },
      { id: 's-imp', utilisateur: U, date: '2026-10-15', type: 'run', libelle: 'Endurance du soir', faite: true, distance_reelle_km: 12, duree_reelle_s: 3600, origine: 'import', realise_provenance: 'export' }];
      d.activites = [{ id: 'a-1', utilisateur: U, strava_id: '106', date: '2026-10-15', pratique: 'course', seance: 's-imp', provenance: 'export' }]; };
    const ZIP = zip([['activities.csv', 'Activity ID,Activity Date,Activity Name,Activity Type,Elapsed Time,Distance,Max Heart Rate,Filename,Moving Time,Distance,Elevation Gain,Average Cadence,Average Heart Rate\n' +
      '106,"Oct 15, 2026, 5:00:00 PM",Endurance du soir,Run,3600,12.00,168,,3600,12000.0,60,85,152\n', true]]);
    const CAS = l => { const proche = jeu(d => Object.assign(d.courses.find(x => x.id === id(1)), { date: '2026-10-30', latitude: 45.0, longitude: 6.0 })); return [
      ['arrivée sur le site', 'objectif.html', l, jeu(), '.mrt-ouverture', 'bloc', 'Chargement…', p => p.waitForSelector('.ob-et'), async p => { await p.evaluate(() => sessionStorage.clear()); await aller(p, 'palmares.html'); }],
      ['météo d\'une course', 'calendrier.html#annee', l, jeu(situee), '.pc .mt-meteo', 'seuls', 'Chargement de la météo…', async (p, ctx) => { await annee(p); await lent(ctx, /open-meteo\.com/); }, course],
      ['météo à l\'accueil', 'index.html', l, proche, '.ac-course .mt-tuile', 'ligne', 'Chargement de la météo…',
        async (p, ctx) => { await p.waitForSelector('.ac-course .mt-l'); await lent(ctx, /open-meteo\.com/); }, p => { proche.latence = 0; return aller(p, 'index.html'); }], // la base répond : seule la météo tarde
      ['météo des passages', 'calendrier.html#annee', l, Object.assign(jeuParcours(db0, { date: '2026-10-31' }).db, { persister: true }), '.lp-ravitos .lp-titre', 'seuls', 'Chargement de la météo…',
        async (p, ctx) => { await annee(p); await lent(ctx, /open-meteo\.com/); await course(p); }, p => volet(p)],
      ['recherche d\'adresse', 'course.html?id=' + id(3), l, jeu(situee), '#logistique .lg-carte.is-ouverte .lg-auto', 'seuls', 'Recherche en cours…', async (p, ctx) => {
        await ctx.route(/tile\.openstreetmap\.org/, r => r.fulfill({ body: TUILE, contentType: 'image/png' }));
        await lent(ctx, /photon\.komoot\.io/, { contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"features":[]}' });
        await p.waitForSelector('.pc-titre'); await volet(p, 'logistique'); await p.click('#logistique .lg-cartes[data-r="logement"] [data-ed="ajouter"]'); await pose(p, '#logistique .lg-carte.is-ouverte [data-f="adresse"]'); },
        async p => { const champ = p.locator('#logistique .lg-carte.is-ouverte [data-f="adresse"]'); await champ.click(); await champ.pressSequentially('rue des Crêtes'); }],
      ['OK d\'une stratégie', 'course.html?id=' + id(3), l, jeu(d => { d.relais = () => ({ status: 200, body: { strategie: 'Partir à l\'économie.', boire_manger: '- 60 g de glucides par heure.' } }); }), '.st-ok', 'seuls', 'Enregistrement de la stratégie…',
        async p => { await p.waitForSelector('.pc-titre'); await volet(p); await p.click('[data-st="proposer"]'); await p.waitForSelector('.st-proposition:not([hidden])'); await p.locator('[data-st="ok"]').scrollIntoViewIfNeeded(); await pose(p, '[data-st="ok"]'); }, p => p.click('[data-st="ok"]')],
      ['association d\'une séance', 'calendrier.html#semaines=2026-10-12', l, jeu(d => { horsPlan(d); d.seances[1].date = d.activites[0].date = '2026-10-12'; }), '.as-feuille .cal-msg', 'ligne', 'Association en cours…',
        async p => { await p.click('[data-carte="s-plan"] [data-edit]'); await p.click('[data-associer-f]'); await p.click('.as-feuille .ps-choix'); }, p => p.click('[data-associer-ok]')],
      ['association et effort', 'calendrier.html#semaines=2026-10-12', l, jeu(horsPlan), '.cal-feuille-retour .mc-pied', 'ligne', 'Association en cours…',
        async p => { await p.click('[data-carte="s-plan"] input[data-fait]'); await p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden]) .ps-choix.is-on'); await p.fill('.cal-feuille-retour .cal-curseur', '4'); }, p => p.click('.cal-feuille-retour .mc-pied .is-principal')],
      ['dissociation', 'calendrier.html#semaines=2026-10-12', l, jeu(d => { horsPlan(d); d.seances = [Object.assign(d.seances[0], { faite: true, distance_reelle_km: 12, realise_provenance: 'export' })]; d.activites[0].seance = 's-plan'; }), '.as-fenetre', 'seuls', 'Dissociation en cours…',
        async p => { await p.click('[data-carte="s-plan"] [data-edit]'); await p.click('[data-dissocier]'); }, p => p.click('.mrt-dialogue [data-r="oui"]')],
      ['import confirmé', 'stats.html', l, jeu(), '.st-import .st-msg', 'ligne', 'Import en cours…', async p => { await p.click('[data-importer]'); await p.waitForSelector('.st-import');
        await p.setInputFiles('.st-import input[type=file]', { name: 'export.zip', mimeType: 'application/zip', buffer: ZIP }); await p.waitForSelector('.mc-pied [data-importer]:not([disabled])'); }, p => p.click('.mc-pied [data-importer]')],
      ['page d\'une course', 'objectif.html', l, jeu(), '.mc-panneau', 'bloc', 'Chargement…', p => p.waitForSelector('.ob-et .ob-info'), p => p.locator('.ob-et .ob-nom a').nth(2).click()],
      // Le tracé est lu à l'ouverture de la page, une fois : son attente se voit dans la case Parcours (n° 120), puis dans le volet et dans la fiche ouverts pendant cette lecture.
      ['tracé en petit', 'calendrier.html#annee', l, jeu(avecTrace), '.pc-mini', 'seuls', 'Chargement du tracé…', annee, course],
      ['tracé', 'calendrier.html#annee', l, jeu(avecTrace), '#parcours .tr-zone', 'bloc', 'Chargement du tracé…', annee, async p => { await course(p); await volet(p); }],
      ['tracé dans la fiche', 'calendrier.html#annee', l, jeu(avecTrace), '.fc-trace', 'bloc', 'Chargement du tracé…', annee, async p => { await course(p); await toutModifier(p); await p.waitForSelector('.fc-fiche'); await ouvrirBloc(p, 'parcours'); }],
      ['import d\'un GPX', 'course.html?id=' + id(2), l, jeu(), '#parcours .tr-actions', 'seuls', 'Envoi du GPX…', async p => { await p.waitForSelector('.pc-titre'); await volet(p); },
        p => p.setInputFiles('.tr-fichier', { name: 'corrida.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(GPX) })],
      ['logistique', 'calendrier.html#annee', l, jeu(), '#logistique', 'bloc', 'Chargement…', annee, async p => { await course(p); await volet(p, 'logistique'); }],
      ['remplir la fiche', 'objectif.html', l, jeu(d => { d.relais = () => ({ status: 200, body: { parcours: [] } }); }), '.fc-rp-msg', 'ligne', 'Lecture du texte avec l\'IA…',
        async p => { await p.click('[data-cs="ajouter"]'); await p.waitForSelector('.fc-fiche'); await p.click('[data-fc="rp-ouvrir"]'); await p.fill('.fc-rp-texte', 'Trail des Hauts'); }, p => p.click('[data-fc="rp-remplir"]')],
      // Une inscription cochée redessine la page : le bloc Nutrition relit la base (à l'ouverture, ses lectures sont déjà là : pas d'attente).
      ['nutrition à l\'accueil', 'index.html', l, jeu(d => Object.assign(d.profils[0], COMPLET)), 'main', 'bloc', 'Chargement…', p => p.waitForSelector('main [data-inscrit]'), async p => { await p.locator('main [data-inscrit]').first().click(); await p.click('.mrt-dialogue [data-r="oui"]'); }],
      ['recherche d\'aliment', 'nutrition.html', l, jeu(d => Object.assign(d.profils[0], COMPLET)), '.nu-produits', 'bloc', 'Recherche…', async (p, ctx) => {
        await ctx.route(/openfoodfacts\.org/, async r => { await new Promise(f => setTimeout(f, 1500)); r.fulfill({ status: 200, contentType: 'application/json', body: '{"products":[]}' }); });
        await p.click('.nu-tuile[data-act="ajout-repas"]'); await p.fill('.nu-recherche [name="q"]', 'quinoa'); }, p => p.press('.nu-recherche [name="q"]', 'Enter')],
      ['Mon plan', 'preparation.html', l, jeu(d => { d.profil_entrainement = [{ utilisateur: U, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 6], jours_renfo: [4], nb_sorties: 2, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730 }];
        d.seances = []; d.propositions = []; d.relais = () => ({ status: 502, body: { code: 'ia' } }); }), '.ps-propose', 'ligne', /^MyRunTools prépare tes séances avec l['’]IA…( \(bloc 1 sur \d\))?$/,
        p => p.waitForSelector('[data-plan-ia]'), p => p.click('[data-plan-ia]')],
      ['synchronisation Strava', 'profil.html', l, jeu(d => { d.connexions_strava = [{ utilisateur: U, etat: 'connecte', derniere_synchro: null, permissions: 'read,activity:read_all' }];
        d.relais = () => ({ status: 502, body: { code: 'strava' } }); }), '.st-strava-actions', 'seuls', 'Synchronisation…', p => p.waitForSelector('[data-strava-synchro]'), p => p.click('[data-strava-synchro]'), { 'mrt-strava-vu': String(PARIS.maintenant.getTime()) }],
      ['export de ses données', 'profil.html', l, jeu(), '.mp-donnees-msg', 'ligne', 'Préparation du fichier…', async p => { await p.waitForSelector('[data-exporter]', { state: 'attached' }); if (!(await p.locator('[data-exporter]').isVisible())) await p.click('.mrt-section-titre:has-text("Mes données")'); }, p => p.click('[data-exporter]')],
      ['import d\'un export Strava', 'stats.html', l, jeu(), '.st-bilan', 'ligne', 'Lecture du fichier…', async p => { await p.click('[data-importer]'); await p.waitForSelector('.st-import'); },
        p => p.setInputFiles('.st-import input[type=file]', { name: 'export.zip', mimeType: 'application/zip', buffer: Buffer.from('rien') })]
    ]; };
    const cas = [].concat(CAS(1200), CAS(390));
    // Quatre pages à la fois : chaque cas attend la base, pas le processeur.
    await Promise.all([0, 1, 2, 3].map(async () => { for (let c = cas.shift(); c; c = cas.shift()) await voir(...c); }));
    return pb;
  }
};
