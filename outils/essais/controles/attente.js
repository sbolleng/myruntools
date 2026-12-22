// Contrôles du banc d'essai (voir ../essais.js) : l'attente (design, § 1), une seule animation sur tout le site, les trois traits de mrtPatience.
const { fs, path, CAPTURES, DOSSIER, GPX, ouvrir, ouvrirBloc, jeuObjectif, PARIS, egal } = require('../commun');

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
        r = await p.evaluate(([s, z]) => {
          const t = document.querySelector(s), l = t.closest('.mrt-patience-ligne'), b = t.closest('.mrt-patience-bloc'), rt = t.getBoundingClientRect(), hote = document.querySelector(z).getBoundingClientRect();
          const visible = l ? l.textContent : b ? b.textContent : '', seul = l || b || t;
          return { nombre: document.querySelectorAll(s).length, forme: b ? 'bloc' : l ? 'ligne' : 'seuls', texte: seul.textContent.replace(/[\u00a0\u202f\s]+/g, ' ').trim(), traits: t.querySelectorAll('.mrt-trait').length,
            role: seul.getAttribute('role'), taille: Math.round(rt.height) >= (b ? 28 : 11), dedans: rt.left >= hote.left - 1 && rt.right <= hote.right + 1, deborde: document.documentElement.scrollWidth > innerWidth };
        }, [sel, zone]);
        if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'attente-' + quoi.replace(/[^a-zà-ÿ0-9]+/gi, '-') + '-' + largeur + '.png') });
      } catch (e) { r = String(e.message).split('\n')[0]; }
      if (r && texte instanceof RegExp && texte.test(r.texte)) texte = r.texte;
      pb.push(egal({ nombre: 1, forme, texte: String(texte), traits: 3, role: 'status', taille: true, dedans: true, deborde: false }, r, quoi + ' (' + largeur + ' px) : l\'attente'));
      d.latence = 0;
      try { await p.waitForFunction(s => !document.querySelector(s), sel, { timeout: 8000 }); } catch (e) { pb.push(quoi + ' : les traits restent après la réponse'); }
      pb.push(egal([], o.erreurs, quoi + ', erreurs JavaScript'));
      await o.ctx.close();
    }
    const deplier = (p, sel) => p.evaluate(s => { const d = document.querySelector(s); if (!d.open) d.querySelector('summary').click(); }, sel);
    // Le tracé et la logistique sont lus une fois : la course s'ouvre depuis le Calendrier, qui ne les lit pas.
    const annee = p => p.waitForSelector('.cal-a-j[data-course="' + id(3) + '"]');
    const course = async p => { await p.click('.cal-a-j[data-course="' + id(3) + '"]'); await p.waitForSelector('.pc-titre'); };
    const CAS = l => [
      ['page d\'une course', 'objectif.html', l, jeu(), '.mc-panneau', 'bloc', 'Chargement…', p => p.waitForSelector('.ob-et .ob-info'), p => p.locator('.ob-et .ob-nom a').nth(2).click()],
      ['tracé', 'calendrier.html#annee', l, jeu(avecTrace), '#parcours .tr-zone', 'bloc', 'Chargement du tracé…', async p => { await annee(p); await course(p); }, p => deplier(p, '#parcours')],
      ['tracé dans la fiche', 'calendrier.html#annee', l, jeu(avecTrace), '.fc-trace', 'bloc', 'Chargement du tracé…', async p => { await annee(p); await course(p); await p.click('[data-ob="modifier"]'); await p.waitForSelector('.fc-fiche'); }, p => ouvrirBloc(p, 'parcours')],
      ['import d\'un GPX', 'course.html?id=' + id(2), l, jeu(), '#parcours .tr-actions', 'seuls', 'Envoi du GPX…', async p => { await p.waitForSelector('.pc-titre'); await deplier(p, '#parcours'); },
        p => p.setInputFiles('.tr-fichier', { name: 'corrida.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(GPX) })],
      ['logistique', 'calendrier.html#annee', l, jeu(), '#logistique', 'bloc', 'Chargement…', annee, async p => { await course(p); await deplier(p, '#logistique'); }],
      ['remplir la fiche', 'objectif.html', l, jeu(d => { d.relais = () => ({ status: 200, body: { parcours: [] } }); }), '.fc-rp-msg', 'ligne', 'Lecture du texte…',
        async p => { await p.click('[data-cs="ajouter"]'); await p.waitForSelector('.fc-fiche'); await p.click('[data-fc="rp-ouvrir"]'); await p.fill('.fc-rp-texte', 'Trail des Hauts'); }, p => p.click('[data-fc="rp-remplir"]')],
      ['nutrition à l\'accueil', 'index.html', l, jeu(d => Object.assign(d.profils[0], COMPLET)), 'main', 'bloc', 'Chargement…'],
      ['recherche d\'aliment', 'nutrition.html', l, jeu(d => Object.assign(d.profils[0], COMPLET)), '.nu-produits', 'bloc', 'Recherche…', async (p, ctx) => {
        await ctx.route(/openfoodfacts\.org/, async r => { await new Promise(f => setTimeout(f, 1500)); r.fulfill({ status: 200, contentType: 'application/json', body: '{"products":[]}' }); });
        await p.click('.nu-tuile[data-act="ajout-repas"]'); await p.fill('.nu-recherche [name="q"]', 'quinoa'); }, p => p.press('.nu-recherche [name="q"]', 'Enter')],
      ['Mon plan', 'preparation.html', l, jeu(d => { d.profil_entrainement = [{ utilisateur: U, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 6], jours_renfo: [4], nb_sorties: 2, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730 }];
        d.seances = []; d.propositions = []; d.relais = () => ({ status: 502, body: { code: 'ia' } }); }), '.ps-bandeau .ps-reco', 'ligne', /^MyRunTools prépare tes séances…( \(bloc 1 sur \d\))?$/],
      ['synchronisation Strava', 'profil.html', l, jeu(d => { d.connexions_strava = [{ utilisateur: U, etat: 'connecte', derniere_synchro: null, permissions: 'read,activity:read_all' }];
        d.relais = () => ({ status: 502, body: { code: 'strava' } }); }), '.st-strava-actions', 'seuls', 'Synchronisation…', p => p.waitForSelector('[data-strava-synchro]'), p => p.click('[data-strava-synchro]'), { 'mrt-strava-vu': String(PARIS.maintenant.getTime()) }],
      ['export de ses données', 'profil.html', l, jeu(), '.mp-donnees-msg', 'ligne', 'Préparation du fichier…', async p => { await p.waitForSelector('[data-exporter]', { state: 'attached' }); if (!(await p.locator('[data-exporter]').isVisible())) await p.click('.mrt-section-titre:has-text("Mes données")'); }, p => p.click('[data-exporter]')],
      ['import d\'un export Strava', 'stats.html', l, jeu(), '.st-bilan', 'ligne', 'Lecture du fichier…', async p => { await p.click('[data-importer]'); await p.waitForSelector('.st-import'); },
        p => p.setInputFiles('.st-import input[type=file]', { name: 'export.zip', mimeType: 'application/zip', buffer: Buffer.from('rien') })]
    ];
    const cas = [].concat(CAS(1200), CAS(390));
    // Quatre pages à la fois : chaque cas attend la base, pas le processeur.
    await Promise.all([0, 1, 2, 3].map(async () => { for (let c = cas.shift(); c; c = cas.shift()) await voir(...c); }));
    return pb;
  }
};
