// Contrôles du banc d'essai (voir ../essais.js) : Connexion Strava (module-strava-specification.md, § 8), réponses de Strava simulées.
const fs = require('fs');
const path = require('path');
const { DOSSIER, RACINE, PARIS, AUJOURDHUI, ouvrir, egal } = require('../commun');

// Réponse fictive de « strava-synchro », au format d'avant la version 0.9 (fonction pas encore recollée : sans sport, pratique null
// pour les autres sports) : une course de 10,2 km le 15 octobre (cadence 85 : une jambe), une randonnée de 12 km le 17 octobre,
// un vélo le 18 octobre (ignoré). Les autres sports (version 0.9) ont leur propre réponse, SPORTS, plus bas.
const ACTIVITES = [
  { strava_id: '901', debut: '2026-10-15T15:00:00Z', date: '2026-10-15', nom: 'Endurance du soir', pratique: 'course', duree_s: 3660, distance_m: 10200, denivele_m: 60, fc_moyenne: 150, fc_max: 168, cadence: 85, meilleurs: { 1000: 300, 5000: 1600, 10000: 3540 } },
  { strava_id: '902', debut: '2026-10-17T08:00:00Z', date: '2026-10-17', nom: 'Randonnée', pratique: 'randonnee', duree_s: 10800, distance_m: 12000, denivele_m: 800, fc_moyenne: 110, fc_max: 140, cadence: null, meilleurs: null },
  { strava_id: '903', debut: '2026-10-18T09:00:00Z', date: '2026-10-18', nom: 'Vélo', pratique: null, duree_s: 5400, distance_m: 40000, denivele_m: 300, fc_moyenne: 130, fc_max: 150, cadence: 80, meilleurs: null }
];
// Réponse de la version 0.9 (§ 8) : chaque activité porte son sport (code Strava) ; pratique « autre » pour les autres sports.
const SPORTS = [
  Object.assign({}, ACTIVITES[0], { sport: 'Run' }),
  { strava_id: '911', debut: '2026-10-16T06:00:00Z', date: '2026-10-16', nom: 'Abdo', sport: 'Workout', pratique: 'autre', duree_s: 1200, distance_m: 0, denivele_m: 0, fc_moyenne: null, fc_max: null, cadence: null, meilleurs: null },
  Object.assign({}, ACTIVITES[1], { nom: 'Randonnée le matin', sport: 'Hike' }),
  { strava_id: '912', debut: '2026-10-17T15:00:00Z', date: '2026-10-17', nom: 'Sport inconnu', sport: 'Inconnu', pratique: 'autre', duree_s: 1800, distance_m: 0, denivele_m: 0, fc_moyenne: null, fc_max: null, cadence: null, meilleurs: null },
  { strava_id: '913', debut: '2026-10-18T09:00:00Z', date: '2026-10-18', nom: 'Vélo en extérieur', sport: 'Ride', pratique: 'autre', duree_s: 5400, distance_m: 31500, denivele_m: 120, fc_moyenne: 130, fc_max: 150, cadence: null, meilleurs: null },
  { strava_id: '914', debut: '2026-10-19T17:00:00Z', date: '2026-10-19', nom: 'Entraînement du soir 🏋️', sport: 'WeightTraining', pratique: 'autre', duree_s: 1800, distance_m: 0, denivele_m: 0, fc_moyenne: null, fc_max: null, cadence: null, meilleurs: null }
];

// Une fonction Supabase rejouée dans Node : son code, avec une base (tables : listes de lignes) et un réseau (fetch) simulés.
// Rend appel(corps) → [statut, réponse], pour l'utilisateur « u1 ».
function rejouer(nom, tables, reseau) {
  const code = fs.readFileSync(path.resolve(DOSSIER, '../../supabase/functions/' + nom + '/index.ts'), 'utf8').replace(/^import .*$/m, '');
  const requete = table => {
    const f = []; let maj = null, efface = false, tri = null, max = Infinity, une = false;
    const q = { select: () => q, update: v => { maj = v; return q; }, delete: () => { efface = true; return q; }, eq: (k, v) => { f.push(x => x[k] === v); return q; }, in: (k, l) => { f.push(x => l.includes(x[k])); return q; },
      is: (k, v) => { f.push(x => (x[k] == null ? null : x[k]) === v); return q; }, gte: (k, v) => { f.push(x => x[k] >= v); return q; }, order: (k, o) => { tri = [k, o && o.ascending === false ? -1 : 1]; return q; },
      limit: n => { max = n; return q; }, maybeSingle: () => { une = true; return q; },
      then: (ok, ko) => { let l = tables[table].filter(x => f.every(g => g(x))); if (maj) l.forEach(x => Object.assign(x, maj)); if (efface) tables[table] = tables[table].filter(x => !l.includes(x)); if (tri) l = l.slice().sort((a, b) => (a[tri[0]] < b[tri[0]] ? -1 : a[tri[0]] > b[tri[0]] ? 1 : 0) * tri[1]);
        l = l.slice(0, max); return Promise.resolve({ data: une ? l[0] || null : l, error: null }).then(ok, ko); } };
    return q;
  };
  let traiter = null;
  new Function('createClient', 'Deno', 'fetch', code)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, from: requete }), { env: { get: () => 'x' }, serve: f => { traiter = f; } }, reseau);
  return async (corps = {}) => { const r = await traiter(new Request('https://x/', { method: 'POST', body: JSON.stringify(corps) })); return [r.status, await r.json()]; };
}

module.exports = {
  async strava(nav, db0) {
    const pb = [];
    const U = db0.profils[0].id;
    // Le plan : une séance « Endurance », 10 km, le 15 octobre, pas faite. reponse : 'ok' | 'expire' | 'panne' ; connecte : ligne de connexions_strava.
    const jeu = (o = {}) => {
      const db = JSON.parse(JSON.stringify(db0));
      db.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Préparation', 'Calendrier', 'Palmarès', 'Profil', 'Stats'];
      db.seances = [{ id: 's-plan', utilisateur: U, date: '2026-10-15', type: 'run', libelle: 'Endurance', faite: false, distance_km: 10, duree_s: 3600, origine: 'ia', realise_provenance: 'saisie' }];
      db.activites = []; db.analyses_stats = []; db.ecritures = []; db.appels = [];
      db.connexions_strava = o.connecte ? [Object.assign({ utilisateur: U, etat: 'connecte', derniere_synchro: null, permissions: 'read,activity:read_all' }, o.connecte)] : [];
      db.reponse = o.reponse || 'ok';
      db.synchro = o.synchro || { activites: ACTIVITES, presentes: ['901', '902', '903'] };
      db.relais = (corps, nom) => {
        db.appels.push([nom, corps && corps.action || null]);
        if (nom === 'strava-connexion' && corps.action === 'echanger') {
          db.connexions_strava = [{ utilisateur: U, etat: 'connecte', derniere_synchro: null, permissions: corps.permissions }];
          return { status: 200, body: { etat: 'connecte' } };
        }
        if (nom === 'strava-connexion' && corps.action === 'deconnecter') { db.connexions_strava = []; return { status: 200, body: { etat: 'non_connecte' } }; }
        if (nom === 'strava-synchro') {
          (db.corpsSynchro = db.corpsSynchro || []).push(corps || {});
          if (db.reponse === 'panne') return { status: 502, body: { code: 'strava' } };
          if (db.reponse === 'expire') { db.connexions_strava.forEach(c => { c.etat = 'expire'; }); return { status: 200, body: { etat: 'expire' } }; }
          db.connexions_strava.forEach(c => { c.derniere_synchro = new Date(AUJOURDHUI).toISOString(); });
          return { status: 200, body: Object.assign({ etat: 'connecte', depuis: '2026-09-20T08:00:00Z', complet: true }, JSON.parse(JSON.stringify(db.synchro))) };
        }
        if (nom === 'proposer-seances' && db.mauvaisCode) return { status: 200, body: { fonction: 'proposer-strategie', strategie: '## Bilan' } };
        if (nom === 'proposer-seances') { db.envoiAnalyse = corps; return { status: 200, body: { analyse: 'Séance bien menée.', adapter: false } }; }
        if (nom === 'analyser-stats') { db.envoiStats = corps; return { status: 200, body: { texte: 'Analyse.', cree: '2026-10-20T08:00:00Z' } }; }
        return { status: 404, body: { message: 'Function not found' } };
      };
      if (o.maj) o.maj(db);
      return db;
    };
    // L'état en deux lignes : etatTxt, la première (« Connecté ») ; detailTxt, la seconde (« Synchronisé le … »).
    const etatTxt = p => p.evaluate(() => document.querySelector('[data-strava-etat]').firstChild.textContent.trim());
    const detailTxt = p => p.evaluate(() => document.querySelector('[data-strava-etat] small').textContent.replace(/\s+/g, ' ').trim());
    // Les choix du menu Plus, sans la ligne discrète (date du dernier import).
    const items = p => p.evaluate(() => [...document.querySelectorAll('#st-strava-menu .mrt-menu-l')].map(b => (b.firstElementChild ? b.firstElementChild.firstChild : b).textContent));
    // « Déconnecter » est au menu « Plus ».
    const deconnecter = async p => { await p.click('[data-strava-plus]'); await p.click('[data-strava-deconnecter]'); };
    const bilan = async p => { await p.waitForSelector('.st-strava-bilan'); return (await p.textContent('.st-strava-bilan')).trim(); };
    const synchroniser = async p => { await p.click('[data-strava-synchro]'); return bilan(p); };
    // Pas de synchronisation discrète à l'ouverture (contrôlée à part, en fin de groupe).
    const CALME = { 'mrt-strava-vu': String(PARIS.maintenant.getTime()) };
    // Heure de la synchronisation (l'heure figée de la page), à Paris, au format du site : « 10 h ».
    const HEURE_SYNCHRO = Number(PARIS.maintenant.toLocaleString('fr-FR', { timeZone: PARIS.fuseau, hour: 'numeric' }).replace(/\D/g, '')) + ' h';
    const appels = (db, nom) => db.appels.filter(a => a[0] === nom).length;
    // Mon profil, retour de Strava : jeton de contrôle rangé, puis l'adresse de retour.
    const retour = async (db, jeton, params) => {
      const o = await ouvrir(nav, 'profil.html', 1200, db, CALME, PARIS);
      await o.p.evaluate(j => sessionStorage.setItem('mrt-strava-jeton', j), jeton);
      await o.p.goto(RACINE + 'profil.html?' + params);
      await o.p.waitForSelector('[data-strava]');
      return o;
    };

    // Non connecté : section Strava en tête de Mon profil, « Non connecté », le bouton officiel ; au menu « Plus », « Importer un export » seul ;
    // pas de « Powered by Strava ».
    let db = jeu();
    let o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    await o.p.waitForSelector('[data-strava]');
    pb.push(egal(['connexions', 'Strava', 'Non connecté', 1, 'img', 'Connect with Strava', ['Importer un export'], 0],
      [await o.p.evaluate(() => document.querySelector('.mp-cadre > section').id), (await o.p.textContent('#connexions h2')).trim(), await etatTxt(o.p), await o.p.locator('button.mrt-strava[data-strava-connecter]').count(),
      await o.p.evaluate(() => document.querySelector('.mrt-strava').firstElementChild.tagName.toLowerCase()), await o.p.getAttribute('.mrt-strava', 'aria-label'),
      await items(o.p), await o.p.locator('.mrt-strava-mention').count()], 'non connecté : en tête de page, état, bouton officiel, menu Plus, mention'));
    // Menu « Plus » : fermé, il s'ouvre d'un toucher ; Échap le referme ; un toucher ailleurs aussi.
    const menuOuvert = () => o.p.evaluate(() => [!document.getElementById('st-strava-menu').hidden, document.querySelector('[data-strava-plus]').getAttribute('aria-expanded')]);
    const m0 = await menuOuvert(); await o.p.click('[data-strava-plus]'); const m1 = await menuOuvert();
    // Le chevron du bouton Menu tourne à l'ouverture (règle commune, en-tete.css), même seul dans le bouton.
    await o.p.waitForTimeout(250);
    pb.push(egal(true, await o.p.evaluate(() => /^matrix\(-1,/.test(getComputedStyle(document.querySelector('[data-strava-plus] .mrt-ico-bas')).transform)), 'menu Plus ouvert : le chevron est tourné'));
    await o.p.keyboard.press('Escape'); const m2 = await menuOuvert();
    await o.p.click('[data-strava-plus]'); await o.p.click('#connexions h2'); const m3 = await menuOuvert();
    pb.push(egal([[false, 'false'], [true, 'true'], [false, 'false'], [false, 'false']], [m0, m1, m2, m3], 'menu Plus : ouverture d\'un toucher, Échap et toucher ailleurs le ferment'));
    // « Connecter » : page d'autorisation de Strava, lecture de toutes les activités, jeton de contrôle.
    let adresse = null;
    await o.ctx.route('https://www.strava.com/**', r => { adresse = r.request().url(); r.fulfill({ contentType: 'text/html', body: '<p>Strava</p>' }); });
    await o.p.click('[data-strava-connecter]');
    await o.p.waitForURL(/strava\.com/);
    const q = new URL(adresse).searchParams;
    pb.push(egal(['www.strava.com/oauth/authorize', '306518', 'activity:read_all', 'code', true, true], [new URL(adresse).host + new URL(adresse).pathname, q.get('client_id'), q.get('scope'), q.get('response_type'),
      /^[0-9a-f]{32}$/.test(q.get('state') || ''), /profil\.html$/.test(q.get('redirect_uri') || '')], 'Connecter : adresse d\'autorisation'));
    pb.push(egal([], o.erreurs, 'non connecté : erreurs JavaScript'));
    await o.ctx.close();

    // Retour avec un code : échange, état « Connecté », synchronisation, bilan ; adresse nettoyée.
    db = jeu();
    o = await retour(db, 'abc', 'state=abc&code=c0de&scope=read,activity:read_all');
    const b1 = await bilan(o.p);
    pb.push(egal(['3 activités : 2 nouvelles, 1 ignorée · 2 séances hors plan ajoutées : associe-les à ton plan depuis le Calendrier.', 1, 1, 'Connecté · Synchronisé le 20 oct. à ' + HEURE_SYNCHRO, false],
      [b1, appels(db, 'strava-connexion'), appels(db, 'strava-synchro'), (await etatTxt(o.p)) + ' · ' + (await detailTxt(o.p)), /code=/.test(o.p.url())], 'retour avec un code : connecté, synchronisé'));
    const neuves = db.seances.filter(s => s.origine === 'import').map(s => [s.date, s.realise_provenance, s.distance_reelle_km]).sort();
    pb.push(egal([[['2026-10-15', 'connexion', 10.2], ['2026-10-17', 'connexion', 12]], [170, null], ['connexion', 'connexion']],
      [neuves, db.activites.map(a => a.cadence), db.activites.map(a => a.provenance)], 'synchronisation : séances hors plan, cadence doublée, provenance'));
    pb.push(egal([1, 20, ['Importer un export', 'Déconnecter']], [await o.p.locator('[data-strava] .mrt-strava-mention').count(),
      await o.p.evaluate(() => Math.round([...document.querySelectorAll('.mrt-strava-mention img')].find(i => i.offsetHeight).offsetHeight)), await items(o.p)], 'connecté : « Powered by Strava » (20 px) dans le bloc, menu Plus complet'));
    // « Synchroniser » une deuxième fois, même réponse : rien de nouveau.
    pb.push(egal(['Rien de nouveau.', 2], [await synchroniser(o.p), db.activites.length], 'deuxième synchronisation : rien de nouveau'));
    pb.push(egal([], o.erreurs, 'retour de Strava : erreurs JavaScript'));
    await o.ctx.close();

    // Rattachement d'office (audit du plan, lot 8) : seule séance de course prévue le 15 octobre, seule activité de course ce jour-là :
    // à l'ouverture du Calendrier, l'activité reçue lui est associée sans question.
    const seule = Object.assign(JSON.parse(JSON.stringify(db)), { relais: db.relais });
    o = await ouvrir(nav, 'calendrier.html#semaines=2026-10-12', 1200, seule, CALME, PARIS);
    for (let k = 0; k < 20 && seule.seances.some(x => x.origine === 'import' && x.date === '2026-10-15'); k++) await new Promise(r => setTimeout(r, 200));
    const so = seule.seances.find(x => x.id === 's-plan');
    pb.push(egal([true, 10.2, 'connexion', false], [so.faite, so.distance_reelle_km, so.realise_provenance, seule.seances.some(x => x.origine === 'import' && x.date === '2026-10-15')], 'rattachement d\'office : la séance du 15 octobre faite avec le réalisé reçu, la séance hors plan retirée'));
    await o.ctx.close();

    // Deux séances de course prévues le 15 octobre : pas de rattachement d'office ; la séance du plan propose la séance reçue ; « Associer ».
    db.seances.push({ id: 's-plan-b', utilisateur: U, date: '2026-10-15', type: 'run', libelle: 'Décrassage', faite: false, distance_km: 3, duree_s: 1200, origine: 'saisie' });
    o = await ouvrir(nav, 'calendrier.html#semaines=2026-10-12', 1200, db, CALME, PARIS);
    // Cocher la séance du plan du 15 octobre : la course reçue proposée (pas la randonnée : autre groupe, § 4 bis), puis « Saisir à la main » ; effort, Enregistrer.
    await o.p.waitForSelector('[data-carte="s-plan"] input[data-fait]');
    await o.p.click('[data-carte="s-plan"] input[data-fait]');
    await o.p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden]) .ps-choix.is-on');
    pb.push(egal([2, 'jeu. 15 oct. · Endurance du soir', '10,2'], [await o.p.locator('.cal-strava .ps-choix').count(), (await o.p.textContent('.cal-strava .ps-choix.is-on .ps-choix-t')).trim().replace(/\d+,\d km.*$/, ''),
      await o.p.inputValue('.cal-feuille-retour [name="distance_reelle"]')], 'cocher : séances Strava proposées, la plus proche choisie'));
    await o.p.fill('.cal-feuille-retour .cal-curseur', '4');
    await o.p.click('.cal-feuille-retour .mc-pied .is-principal');
    await o.p.waitForSelector('.cal-analyse-texte, .cal-analyse .cal-msg');
    pb.push(egal('Séance bien menée.', (await o.p.textContent('.cal-analyse p')).trim(), 'analyse affichée après l\'association'));
    await o.p.click('.cal-feuille-retour [data-fermer]');
    await o.p.waitForFunction(() => !document.querySelector('.cal-feuille-retour'));
    pb.push(egal([true, true], [!!db.envoiAnalyse, /10[.,]2/.test(JSON.stringify(db.envoiAnalyse || {}))], 'analyse demandée, avec le réalisé reçu de Strava'));
    let pl = db.seances.find(x => x.id === 's-plan');
    pb.push(egal([true, 10.2, 'connexion', false], [pl.faite, pl.distance_reelle_km, pl.realise_provenance, db.seances.some(x => x.origine === 'import' && x.date === '2026-10-15')], 'Associer : réalisé de provenance connexion'));
    // Carte faite : la case cochée, sans libellé « Faite » (audit, lot 2b) ; le réalisé d'abord, le prévu sur sa ligne (audit n° 2, lot 4).
    await o.p.waitForSelector('[data-carte="s-plan"] [data-fait]:checked');
    pb.push(egal(['01:01:00 · 10,2 km · 60 m D+', 'prévu 01:00:00 · 10 km'], await o.p.$$eval('[data-carte="s-plan"] .cal-carte-det', l => l.map(e => e.textContent.trim())), 'carte faite : case cochée sans libellé, réalisé puis prévu'));
    await o.ctx.close();

    // Séance reçue deux jours après : proposée en cochant ; « Saisir à la main » rend les champs, rien n'est associé.
    const decale = jeu({ maj: d => d.seances.push({ id: 'h17', utilisateur: U, date: '2026-10-17', type: 'run', libelle: 'Course en extérieur', faite: true, origine: 'import', realise_provenance: 'connexion',
      distance_km: 6.4, distance_reelle_km: 6.4, duree_s: 2316, duree_reelle_s: 2316 }) });
    o = await ouvrir(nav, 'calendrier.html#semaines=2026-10-12', 1200, decale, CALME, PARIS);
    await o.p.waitForSelector('[data-carte="s-plan"] input[data-fait]');
    await o.p.click('[data-carte="s-plan"] input[data-fait]');
    await o.p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden]) .ps-choix.is-on');
    await o.p.click('.cal-strava .ps-choix:last-child');
    pb.push(egal(['', false], [await o.p.inputValue('.cal-feuille-retour [name="distance_reelle"]'), await o.p.evaluate(() => document.querySelector('.cal-feuille-retour [name="distance_reelle"]').readOnly)], 'à la main : champs vides et modifiables'));
    await o.p.fill('.cal-feuille-retour [name="distance_reelle"]', '9');
    await o.p.fill('.cal-feuille-retour .cal-curseur', '4');
    await o.p.click('.cal-feuille-retour .mc-pied .is-principal');
    await o.p.waitForSelector('.cal-analyse-texte, .cal-analyse .cal-msg'); await o.p.click('.cal-feuille-retour [data-fermer]');
    await o.p.waitForFunction(() => !document.querySelector('.cal-feuille-retour'));
    const p17 = decale.seances.find(x => x.id === 's-plan');
    pb.push(egal([true, 9, true], [p17.faite, p17.distance_reelle_km, decale.seances.some(x => x.id === 'h17')], 'à la main : réalisé saisi, séance Strava gardée hors plan'));
    pb.push(egal([], o.erreurs, 'saisie à la main : erreurs JavaScript'));
    await o.ctx.close();

    // Site partagé en lecture seule : la séance du 15 octobre sans réalisé, la randonnée reçue de Strava absente.
    const autre = '00000000-0000-0000-0000-00000000000b';
    const partage = JSON.parse(JSON.stringify(db));
    partage.seances = partage.seances.map(x => Object.assign({}, x, { utilisateur: autre }));
    partage.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
    partage.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
    o = await ouvrir(nav, 'calendrier.html#semaines=2026-10-12', 1200, partage, { 'mrt-vue': autre }, PARIS);
    await o.p.waitForFunction(() => /Endurance/.test(document.querySelector('main').textContent));
    const vu = await o.p.textContent('main');
    pb.push(egal([false, false, true], [vu.includes('10,2'), vu.includes('Randonnée'), vu.includes('Endurance')], 'lecture seule : sans ce qui vient de Strava'));
    await o.ctx.close();

    // Envoi à l'IA (risque accepté le 18 déc. 2026) : séance du 15 octobre avec son réalisé, randonnée présente (proposer-seances) ; Mes stats avec les activités reçues.
    o = await ouvrir(nav, 'preparation.html', 1200, db, CALME, PARIS);
    const cx = await o.p.evaluate(s => JSON.stringify(window.mrtSeancesIA.contexte({ courses: [], seances: s, semaines: [], profil: {} }, '2026-10-19').historique), db.seances);
    const h15 = JSON.parse(cx).find(x => x.date === '2026-10-15');
    pb.push(egal([true, true, true, true], [!!h15, !!(h15 && h15.faite), (h15 && h15.charge_ua) === 244, /Randonnée/.test(cx)], 'proposer-seances : avec ce qui vient de Strava (charge sur les 61 min reçues)'));
    await o.ctx.close();
    db.seances.push({ id: 's-saisie', utilisateur: U, date: '2026-10-18', type: 'run', libelle: 'Endurance', faite: true, distance_km: 8, duree_s: 2700, distance_reelle_km: 8, duree_reelle_s: 2700, origine: 'saisie', realise_provenance: 'saisie' });
    o = await ouvrir(nav, 'stats.html', 1200, db, CALME, PARIS);
    await o.p.waitForFunction(() => document.querySelector('[data-g="volume"]'));
    for (let i = 0; i < 20 && !db.envoiStats; i++) await o.p.waitForTimeout(100);
    const oct = db.envoiStats && (db.envoiStats.contexte.mois || []).find(m => m.mois === '2026-10');
    pb.push(egal([true, 30.2], [!!db.envoiStats, oct ? oct.volume_km != null ? oct.volume_km : oct.volume : null], 'analyser-stats : octobre avec les 10,2 km et les 12 km reçus de Strava'));
    pb.push(egal([true, 0], [/Synchronisé avec Strava le /.test(await o.p.textContent('main')), await o.p.locator('main [data-importer]').count()], 'Mes stats, Strava connecté : « Synchronisé avec Strava » en bas, plus d\'« Importer »'));
    await o.ctx.close();

    // « Déconnecter » : séance du 15 octobre faite sans réalisé, randonnée supprimée, activités effacées.
    o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    await deconnecter(o.p);
    await o.p.click('.mrt-dialogue [data-r="oui"]');
    const b2 = await bilan(o.p);
    pl = db.seances.find(x => x.id === 's-plan');
    pb.push(egal(['Les données reçues de Strava sont effacées.', 'Non connecté', true, null, false, 0, true], [b2, await etatTxt(o.p), pl.faite, pl.distance_reelle_km == null ? null : pl.distance_reelle_km,
      db.seances.some(x => x.date === '2026-10-17'), db.activites.length, db.seances.some(x => x.id === 's-saisie')], 'Déconnecter : ce qui vient de Strava est effacé'));
    pb.push(egal([], o.erreurs, 'déconnexion : erreurs JavaScript'));
    await o.ctx.close();

    // Réalisé saisi puis « Déconnecter » : il reste intact.
    db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z' }, maj: d => {
      Object.assign(d.seances[0], { faite: true, distance_reelle_km: 9.5, duree_reelle_s: 3400 });
      d.activites = [{ id: 'a1', utilisateur: U, strava_id: '901', provenance: 'connexion', seance: 's-plan', date: '2026-10-15', debut: '2026-10-15T15:00:00Z', pratique: 'course' }];
    } });
    o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    await deconnecter(o.p);
    await o.p.click('.mrt-dialogue [data-r="oui"]');
    await bilan(o.p);
    pl = db.seances.find(x => x.id === 's-plan');
    pb.push(egal([9.5, 3400, 0], [pl.distance_reelle_km, pl.duree_reelle_s, db.activites.length], 'réalisé saisi : intact après la déconnexion'));
    await o.ctx.close();

    // Activité déjà importée par l'export : doublon ; activité supprimée sur Strava : effacée.
    db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z' }, maj: d => {
      d.activites = [{ id: 'a1', utilisateur: U, strava_id: '901', provenance: 'export', seance: null, date: '2026-10-15', debut: '2026-10-15T15:00:00Z', pratique: 'course' },
        { id: 'a2', utilisateur: U, strava_id: '904', provenance: 'connexion', seance: 'h4', date: '2026-10-16', debut: '2026-10-16T08:00:00Z', pratique: 'randonnee' }];
      d.seances.push({ id: 'h4', utilisateur: U, date: '2026-10-16', type: 'run', libelle: 'Rando', faite: true, origine: 'import', realise_provenance: 'connexion', distance_reelle_km: 9 });
    } });
    o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    pb.push(egal(['3 activités : 1 nouvelle, 1 déjà importée, 1 ignorée · 1 séance hors plan ajoutée : associe-la à ton plan depuis le Calendrier.', false, false],
      [await synchroniser(o.p), db.seances.some(x => x.id === 'h4'), db.activites.some(a => a.strava_id === '904')], 'doublon de l\'export ignoré ; activité supprimée sur Strava effacée'));
    await o.ctx.close();

    // Tous les sports (version 0.9, § 4 bis et § 8) : six activités, dont un sport inconnu ; deux séances saisies à faire (Vélo le 19, Renforcement le 20).
    db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z', rattrapage: '2026-10-19T08:00:00Z', cree: '2026-10-12T08:00:00Z' },
      synchro: { activites: SPORTS, presentes: SPORTS.map(a => a.strava_id) }, maj: d => {
        d.seances.push({ id: 's-velo', utilisateur: U, date: '2026-10-19', type: 'velo', libelle: 'Vélo 1 h', faite: false, duree_s: 3600, origine: 'saisie', realise_provenance: 'saisie' },
          { id: 's-renfo', utilisateur: U, date: '2026-10-20', type: 'renfo', libelle: 'Gainage', faite: false, duree_s: 1800, origine: 'saisie', realise_provenance: 'saisie' });
      } });
    o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    pb.push(egal('6 activités : 5 nouvelles, 1 ignorée · 5 séances hors plan ajoutées : associe-les à ton plan depuis le Calendrier.', await synchroniser(o.p), 'tous les sports : bilan (le code inconnu est ignoré)'));
    pb.push(egal([['2026-10-15', 'run', 'Endurance du soir'], ['2026-10-16', 'entrainement', 'Abdo'], ['2026-10-17', 'randonnee', 'Randonnée · 12 km'], ['2026-10-18', 'velo', 'Vélo · 31,5 km'], ['2026-10-19', 'renfo', 'Entraînement aux poids · 30 min']],
      db.seances.filter(x => x.origine === 'import').map(x => [x.date, x.type, x.libelle]).sort(), 'tous les sports : type et libellé des séances hors plan'));
    const velo18 = db.seances.find(x => x.date === '2026-10-18' && x.origine === 'import') || {}, renfo19 = db.seances.find(x => x.date === '2026-10-19' && x.origine === 'import') || {};
    pb.push(egal([[31.5, 120, 5400, 'connexion'], [null, null, 1800]], [[velo18.distance_reelle_km, velo18.denivele_reel_m, velo18.duree_reelle_s, velo18.realise_provenance], [renfo19.distance_reelle_km, renfo19.denivele_reel_m, renfo19.duree_reelle_s]],
      'tous les sports : réalisé selon les mesures du type'));
    pb.push(egal([['Run', 'course'], ['Workout', 'autre'], ['Hike', 'randonnee'], ['Ride', 'autre'], ['WeightTraining', 'autre']], db.activites.map(a => [a.sport, a.pratique]), 'tous les sports : sport et pratique des activités'));
    // Kinésithérapie rangée en Renforcement (21 déc. 2026) : code, intitulé de l'export, libellé.
    pb.push(egal(['renfo', 'renfo', 'PhysicalTherapy', 'Séance de kinésithérapie · 30 min', 'Gainage dos'], await o.p.evaluate(() => { const S = window.mrtSports, r = S.type('renfo');
      return [S.parCode('PhysicalTherapy').type, S.parIntitule('Séance de kinésithérapie').def.type, S.parIntitule('Physical Therapy').code,
        S.libelle({ nom: 'Séance de kinésithérapie du matin', sport: 'PhysicalTherapy', duree_s: 1800 }, r), S.libelle({ nom: 'Gainage dos', sport: 'PhysicalTherapy', duree_s: 1800 }, r)]; }),
      'kinésithérapie : type Renforcement, libellé « Séance de kinésithérapie · 30 min » si le nom est générique'));
    // Libellés génériques, dépense de Nutrition, ce qui part à l'IA : les règles partagées.
    pb.push(egal([true, true, true, false, false], await o.p.evaluate(() => { const S = window.mrtSports;
      return [S.generique('Vélo en extérieur', S.type('velo')), S.generique('Natation le soir', S.type('natation')), S.generique('Entraînement d\'après-midi 💪', S.type('renfo')),
        S.generique('Abdo', S.type('entrainement')), S.generique('Sortie avec le club', S.type('velo'))]; }), 'libellés : noms génériques reconnus, noms écrits gardés'));
    pb.push(egal([7, 5, null], await o.p.evaluate(() => { const B = window.mrtBesoin, v = B.activiteSeance({ type: 'velo', faite: true, duree_reelle_s: 5400, distance_reelle_km: 31.5 }, 15);
      const e = B.activiteSeance({ type: 'entrainement', faite: true, duree_reelle_s: 1200 }, 15);
      return [v && v.met, e && e.met, B.activiteSeance({ type: 'velomobile', faite: true, duree_reelle_s: 3600 }, 15)]; }), 'Nutrition : le vélo compte (21 km/h : 7 MET), l\'Entraînement 5 MET, le Vélomobile (sans entrée) non'));
    pb.push(egal([6, true, null], await o.p.evaluate(s => { const l = window.mrtPourIA.seances(s), v = l.find(x => x.id === 'pv');
      return [l.length, l.some(x => x.type === 'randonnee'), v ? v.distance_reelle_km : 'absente']; }, db.seances.concat([{ id: 'pv', type: 'velo', faite: true, origine: 'saisie', realise_provenance: 'connexion', distance_reelle_km: 31.5 }])),
      'IA : les autres sports reçus de Strava sont retirés (hors plan) ou sans réalisé (séance associée) ; la randonnée part'));
    await o.ctx.close();
    // Cocher le Vélo du 19 : seul le vélo du 18 est proposé (même groupe) ; Enregistrer l'associe, sans analyse de l'IA.
    o = await ouvrir(nav, 'calendrier.html#semaines=2026-10-12', 1200, db, CALME, PARIS);
    await o.p.waitForSelector('[data-carte="s-velo"] input[data-fait]');
    await o.p.click('[data-carte="s-velo"] input[data-fait]');
    await o.p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden]) .ps-choix.is-on');
    pb.push(egal([2, true], [await o.p.locator('.cal-strava .ps-choix').count(), (await o.p.textContent('.cal-strava .ps-choix.is-on .ps-choix-t')).includes('Vélo · 31,5 km')], 'Vélo du 19 : seul le vélo du 18 est proposé, déjà choisi'));
    await o.p.fill('.cal-feuille-retour .cal-curseur', '4');
    await o.p.click('.cal-feuille-retour .mc-pied .is-principal');
    for (let i = 0; i < 40 && !(db.seances.find(x => x.id === 's-velo') || {}).faite; i++) await o.p.waitForTimeout(100);
    await o.p.waitForTimeout(300);
    const sv = db.seances.find(x => x.id === 's-velo') || {};
    pb.push(egal([true, 'velo', 'Vélo 1 h', 5400, 31.5, 120, 130, 'connexion', false, 0], [sv.faite, sv.type, sv.libelle, sv.duree_reelle_s, sv.distance_reelle_km, sv.denivele_reel_m, sv.fc_moyenne, sv.realise_provenance,
      db.seances.some(x => x.id === velo18.id), appels(db, 'proposer-seances')], 'Vélo du 19 associé : réalisé reçu, type et libellé gardés, hors plan supprimée, pas d\'analyse de l\'IA'));
    // Cocher le Renforcement du 20 : la séance du 19 seulement (l'« Abdo » du 16 est à 4 jours).
    await o.p.click('[data-carte="s-renfo"] input[data-fait]');
    await o.p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden]) .ps-choix.is-on');
    pb.push(egal([2, true], [await o.p.locator('.cal-strava .ps-choix').count(), (await o.p.textContent('.cal-strava .ps-choix.is-on .ps-choix-t')).includes('Entraînement aux poids')], 'Renforcement du 20 : la séance du 19 seulement'));
    pb.push(egal([], o.erreurs, 'tous les sports : erreurs JavaScript'));
    await o.ctx.close();

    // Rattrapage (§ 4) : connecté le 12 octobre, déjà synchronisé, rattrapage pas fait, aucun export : la fenêtre repart du 12 septembre,
    // le rattrapage est noté, la synchronisation suivante reprend la fenêtre ordinaire.
    db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z', rattrapage: null, cree: '2026-10-12T08:00:00Z' } });
    o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    await synchroniser(o.p);
    const rat = (db.connexions_strava[0] || {}).rattrapage;
    await o.p.click('[data-strava-synchro]'); await o.p.waitForTimeout(500);
    const cs = db.corpsSynchro || [];
    pb.push(egal([['2026-09-12', true], true, false], [[String((cs[0] || {}).apres).slice(0, 10), (cs[0] || {}).rattrapage], !!rat, !!(cs[1] || {}).rattrapage],
      'rattrapage : depuis 30 jours avant la connexion, une seule fois'));
    await o.ctx.close();

    // Séances manquantes (§ 4) : la demande remonte à 30 jours même si la dernière synchronisation est d'hier. Une course du 15 octobre jamais
    // reçue arrive ; déjà reçue avant la fenêtre (10 octobre, sa séance supprimée par le coureur) ou d'un sport inconnu (5 octobre) : ni
    // recréée, ni comptée au bilan. Strava simulé rend ce qui commence après la date demandée.
    const selonFenetre = (d, liste) => { d.relais = (r => (corps, nom) => { if (nom === 'strava-synchro') d.synchro = { activites: liste.filter(x => x.debut >= corps.apres), presentes: liste.map(x => x.strava_id) }; return r(corps, nom); })(d.relais); };
    const PASSEES = [Object.assign({}, SPORTS[3], { strava_id: '920', date: '2026-10-05', debut: '2026-10-05T08:00:00Z' }), Object.assign({}, SPORTS[0], { strava_id: '921', date: '2026-10-10', debut: '2026-10-10T08:00:00Z' }), SPORTS[0], SPORTS[2]];
    db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z', rattrapage: '2026-10-12T08:00:00Z', cree: '2026-10-12T08:00:00Z' }, maj: d => {
      d.activites = [{ id: 'm1', utilisateur: U, strava_id: '921', provenance: 'connexion', seance: null, date: '2026-10-10', debut: '2026-10-10T08:00:00Z', pratique: 'course' },
        { id: 'm2', utilisateur: U, strava_id: '902', provenance: 'connexion', seance: null, date: '2026-10-17', debut: '2026-10-17T08:00:00Z', pratique: 'randonnee' }]; } });
    selonFenetre(db, PASSEES);
    o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    const m1a = await synchroniser(o.p), m1b = db.seances.filter(x => x.origine === 'import').map(x => [x.date, x.realise_provenance]);
    await o.p.click('[data-strava-synchro]');
    await o.p.waitForFunction(() => (document.querySelector('.st-strava-bilan') || {}).textContent === 'Rien de nouveau.', null, { timeout: 5000 }).catch(() => {});
    pb.push(egal(['2 activités : 1 nouvelle, 1 déjà importée · 1 séance hors plan ajoutée : associe-la à ton plan depuis le Calendrier.', [['2026-10-15', 'connexion']], 'Rien de nouveau.', 3,
      new Date(PARIS.maintenant.getTime() - 30 * 864e5 + 36e5).toISOString().slice(0, 13)], [m1a, m1b, (await bilan(o.p)), db.activites.length, String(db.corpsSynchro[0].apres).slice(0, 13)],
      'séance manquante des 30 derniers jours : reçue une fois, les autres laissées'));
    pb.push(egal([], o.erreurs, 'séance manquante : erreurs JavaScript'));
    await o.ctx.close();
    // Première synchronisation après un import : depuis la dernière séance de l'archive (1er septembre), pas depuis la date de l'import (5 septembre) ;
    // sans heure de départ dans l'export, depuis l'import ; sans export, 12 mois. 1 000 activités au plus (rattrapage).
    for (const [debut, attendu] of [['2026-09-01T07:00:00.000Z', '2026-09-01'], [null, '2026-09-05'], [undefined, '2025-10-20']]) {
      db = jeu({ connecte: { rattrapage: null, cree: '2026-10-20T08:00:00Z' }, maj: d => { d.activites = debut === undefined ? [] : [
        { id: 'e2', utilisateur: U, strava_id: '702', provenance: 'export', seance: null, date: '2026-08-20', debut: debut && '2026-08-20T07:00:00.000Z', pratique: 'course', importe_le: '2026-09-05T10:00:00Z' },
        { id: 'e1', utilisateur: U, strava_id: '701', provenance: 'export', seance: null, date: '2026-09-01', debut, pratique: 'course', importe_le: '2026-09-05T10:00:00Z' }]; } });
      o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
      await synchroniser(o.p);
      pb.push(egal([attendu, true], [String(db.corpsSynchro[0].apres).slice(0, 10), db.corpsSynchro[0].rattrapage], 'première synchronisation : début de la fenêtre (' + (debut === undefined ? 'sans export' : debut ? 'export' : 'export sans heure de départ') + ')'));
      await o.ctx.close();
    }

    // Un an de séances (250), puis « Déconnecter » : tout est effacé, 100 identifiants au plus par demande (longueur de l'adresse).
    db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z', rattrapage: '2026-10-19T08:00:00Z' }, maj: d => { for (let i = 0; i < 250; i++) {
      d.seances.push({ id: 'an' + i, utilisateur: U, date: '2026-02-01', type: 'run', libelle: 'Sortie', faite: true, origine: 'import', realise_provenance: 'connexion', distance_reelle_km: 8 });
      d.activites.push({ id: 'act' + i, utilisateur: U, strava_id: String(5000 + i), date: '2026-02-01', debut: '2026-02-01T08:00:00Z', pratique: 'course', provenance: 'connexion', seance: 'an' + i }); } } });
    o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    await o.p.waitForSelector('[data-strava-plus]');
    // Sous « Importer un export » : à quoi il sert, connecté ou non.
    const usage = p => p.textContent('#st-strava-menu [data-import] small');
    const u1 = await usage(o.p);
    await deconnecter(o.p); await o.p.click('.mrt-dialogue [data-r="oui"]');
    const effaces = await bilan(o.p), lots = db.ecritures.filter(e => e.methode === 'DELETE').map(e => [e.table, (decodeURIComponent(e.filtres).match(/in\.\((.*?)\)/) || ['', ''])[1].split(',').length]);
    pb.push(egal(['Les données reçues de Strava sont effacées.', 0, 0, [['activites', 100], ['activites', 100], ['activites', 50], ['seances', 100], ['seances', 100], ['seances', 50]]],
      [effaces, db.activites.length, db.seances.filter(x => x.origine === 'import').length, lots], 'Déconnecter après un an de séances : effacées par lots'));
    pb.push(egal(['Seulement pour remonter à plus de 12 mois', 'Pour récupérer tes séances sans connecter Strava'], [u1, await usage(o.p)], 'menu Plus : l\'usage de l\'import, connecté puis non connecté'));
    await o.ctx.close();

    // Accès retiré, puis panne.
    db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z' }, reponse: 'expire' });
    o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    pb.push(egal(['Connexion expirée : reconnecte Strava.', 'Connexion expirée', 1, true], [await synchroniser(o.p), await etatTxt(o.p), await o.p.locator('.mrt-strava').count(),
      await o.p.evaluate(() => document.querySelector('[data-strava-etat] small').classList.contains('is-alerte'))], 'accès retiré : connexion expirée (en Alerte), le bouton officiel revient'));
    await o.ctx.close();
    db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z' }, reponse: 'panne' });
    o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
    pb.push(egal(['Synchronisation impossible pour l\'instant.', 0], [await synchroniser(o.p), db.ecritures.filter(e => e.table === 'seances' || e.table === 'activites').length], 'panne : rien n\'est enregistré'));
    await o.ctx.close();

    // Retour avec un jeton de contrôle différent ; retour sans la permission de lecture.
    db = jeu();
    o = await retour(db, 'abc', 'state=autre&code=c0de&scope=read,activity:read_all');
    pb.push(egal(['Connexion à Strava annulée.', 0], [await bilan(o.p), db.appels.length], 'jeton de contrôle différent : rien n\'est appelé'));
    await o.ctx.close();
    db = jeu();
    o = await retour(db, 'abc', 'state=abc&code=c0de&scope=read');
    pb.push(egal(['Sans l\'accès à tes activités, rien ne peut être synchronisé.', 0], [await bilan(o.p), db.appels.length], 'sans la permission de lecture'));
    await o.ctx.close();

    // Ouverture d'une page : synchronisée il y a moins d'une heure, aucun appel ; il y a trois heures, une synchronisation discrète.
    // Mon profil a déjà lu l'état : la synchronisation part quand même, avec cet état.
    for (const [il, n, page] of [[30, 0, 'calendrier.html'], [180, 1, 'calendrier.html'], [180, 1, 'profil.html']]) {
      db = jeu({ connecte: { derniere_synchro: new Date(PARIS.maintenant.getTime() - il * 60000).toISOString() } });
      o = await ouvrir(nav, page, 1200, db, {}, PARIS);
      await o.p.clock.runFor(2000);
      for (let i = 0; i < 20 && appels(db, 'strava-synchro') < n; i++) await o.p.waitForTimeout(100);
      await o.p.waitForTimeout(200);
      pb.push(egal(n, appels(db, 'strava-synchro'), 'ouverture d\'une page (' + page + '), synchronisée il y a ' + il + ' min'));
      await o.ctx.close();
    }
    // Meilleurs temps complétés sur des séances déjà dans le site (§ 4) : dits à la suite du bilan ; « Déconnecter » les oublie, sans
    // toucher à ceux lus dans la trace de l'export.
    const acts = d => { d.activites = [
      { id: 'a-lue', utilisateur: U, strava_id: '801', date: '2026-09-01', pratique: 'course', provenance: 'export', meilleurs: { 1000: 310 } },
      { id: 'a-completee', utilisateur: U, strava_id: '802', date: '2026-09-05', pratique: 'course', provenance: 'export', meilleurs: { 1000: 305, strava: 1 } }]; };
    for (const [completees, reste, attendu] of [[1, false, 'Rien de nouveau. Meilleurs temps ajoutés à 1 séance.'], [60, true, 'Rien de nouveau. Meilleurs temps ajoutés à 60 séances, la suite à la prochaine synchronisation.']]) {
      db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z', rattrapage: '2026-10-19T08:00:00Z' }, synchro: { activites: [], presentes: [], completees, reste }, maj: acts });
      o = await ouvrir(nav, 'profil.html#connexions', 1200, db, CALME, PARIS);
      pb.push(egal(attendu, await synchroniser(o.p), 'meilleurs temps complétés : bilan (' + completees + ')'));
      if (reste) {
        await deconnecter(o.p);
        await o.p.click('.mrt-dialogue [data-r="oui"]');
        await o.p.waitForFunction(() => /effacées/.test((document.querySelector('.st-strava-bilan') || {}).textContent || ''));
        pb.push(egal([{ 1000: 310 }, null], db.activites.map(x => x.meilleurs), 'Déconnecter : meilleurs temps complétés oubliés, ceux de l\'export gardés'));
      }
      pb.push(egal([], o.erreurs, 'meilleurs temps complétés : erreurs JavaScript'));
      await o.ctx.close();
    }
    // Mes stats ouverte pendant une synchronisation discrète qui complète des meilleurs temps : la page est relue.
    db = jeu({ connecte: { derniere_synchro: '2026-10-19T08:00:00Z', rattrapage: '2026-10-19T08:00:00Z' }, synchro: { activites: [], presentes: [], completees: 1, reste: false }, maj: d => {
      d.courses = []; d.profil_entrainement = [];
      d.seances.push({ id: 'h9', utilisateur: U, date: '2026-10-09', type: 'run', libelle: 'Sortie', faite: true, origine: 'import', realise_provenance: 'export', distance_reelle_km: 10.2, duree_reelle_s: 3600 });
      d.activites = [{ id: 'a9', utilisateur: U, strava_id: '809', date: '2026-10-09', pratique: 'course', provenance: 'export', seance: 'h9', meilleurs: null, importe_le: '2026-10-10T08:00:00Z' }]; } });
    db.relais = (r => (corps, nom) => { if (nom === 'strava-synchro') db.activites[0].meilleurs = { 10000: 3000, strava: 1 }; return r(corps, nom); })(db.relais);
    o = await ouvrir(nav, 'stats.html', 1200, db, {}, PARIS);
    await o.p.waitForSelector('#st-blocs, .st-cadre, main section');
    const avantStats = /00:50:00/.test(await o.p.evaluate(() => document.body.textContent));
    await o.p.clock.runFor(2000);
    await o.p.waitForFunction(() => /00:50:00/.test(document.body.textContent), null, { timeout: 5000 }).catch(() => {});
    pb.push(egal([false, true], [avantStats, /00:50:00/.test(await o.p.evaluate(() => document.body.textContent))], 'Mes stats : temps estimés apparus après la synchronisation discrète'));
    await o.ctx.close();
    // Mon profil, Mes données : un fichier JSON avec ses seules lignes (pas celles d'un autre coureur), la connexion Strava comprise.
    db = jeu({ connecte: {} });
    db.seances.push({ id: 's-autre', utilisateur: 'autre-coureur', date: '2026-10-10', type: 'run', libelle: 'Endurance', faite: false });
    o = await ouvrir(nav, 'profil.html', 1200, db, CALME, PARIS);
    await o.p.waitForSelector('#donnees summary');
    await o.p.click('#donnees summary');
    const [dl] = await Promise.all([o.p.waitForEvent('download'), o.p.click('[data-exporter]')]);
    const fx = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    await o.p.waitForFunction(() => /Fichier téléchargé/.test(document.querySelector('.mp-donnees-msg').textContent));
    pb.push(egal([true, 'MyRunTools', true, false, 1, true], [/^myruntools-mes-donnees-2026-10-20\.json$/.test(dl.suggestedFilename()), fx.site, fx.tables.seances.length > 0,
      fx.tables.seances.some(x => x.id === 's-autre'), (fx.tables.connexions_strava || []).length, Array.isArray(fx.tables.profils) && fx.tables.profils.length === 1], 'Mes données : export JSON, ses seules lignes'));
    await o.ctx.close();
    // Fonction collée sous le mauvais nom : l'appel échoue, un bandeau dit laquelle recoller ; avec le bon nom, rien.
    db = jeu({ connecte: {} });
    o = await ouvrir(nav, 'calendrier.html', 1200, db, CALME, PARIS);
    db.relais = ((r) => (c, nom) => (nom === 'proposer-seances' ? { status: 200, body: db.mauvaisCode ? { fonction: 'proposer-strategie', strategie: '## Bilan' } : { fonction: 'proposer-seances', analyse: 'Bien.' } } : r(c, nom)))(db.relais);
    const essai = () => o.p.evaluate(async () => { const r = await window.mrtSupabase.functions.invoke('proposer-seances', { body: {} }); return [!!r.error, r.data && r.data.analyse || null]; });
    const bon = await essai();
    db.mauvaisCode = true;
    const mauvais = await essai();
    pb.push(egal([[false, 'Bien.'], [true, null], 'La fonction « proposer-seances » contient le code de « proposer-strategie » : recolle son code dans Supabase.'],
      [bon, mauvais, ((await o.p.textContent('.mrt-bandeau[data-fonction]').catch(() => '')) || '').trim()], 'fonction collée sous le mauvais nom : bandeau'));
    await o.ctx.close();
    return pb;
  },

  // La fonction « strava-synchro » elle-même (§ 4, meilleurs temps manquants) : son code rejoué ici, Supabase et Strava simulés.
  async stravaMeilleurs() {
    const pb = [];
    const jour = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    // tables : les lignes ; strava(id) : meilleurs temps du détail ({ 1000: 300 }), ou un statut d'erreur (429, 404…).
    const lancer = (activites, strava, recentes = []) => {
      const tables = { activites, connexions_strava: [{ utilisateur: 'u1', etat: 'connecte', access_token: 'a', refresh_token: 'r', expire_le: new Date(Date.now() + 36e5).toISOString() }] };
      const details = [];
      const reponse = (statut, corps) => new Response(JSON.stringify(corps), { status: statut });
      const reseau = async url => {
        const u = new URL(url);
        if (u.pathname.endsWith('/athlete/activities')) return reponse(200, u.searchParams.get('page') === '1' ? recentes : []);
        const id = u.pathname.split('/').pop(), r = strava(id); details.push(id);
        return typeof r === 'number' ? reponse(r, {}) : reponse(200, { best_efforts: Object.entries(r || {}).map(([d, t]) => ({ distance: Number(d), elapsed_time: t })) });
      };
      const demander = rejouer('strava-synchro', tables, reseau);
      const appel = corps => { details.length = 0; return demander(corps); };
      return { appel, details, tables };
    };
    const act = (id, n, o) => Object.assign({ id: 'l' + id, utilisateur: 'u1', strava_id: String(id), date: jour(n), pratique: 'course', provenance: 'export', meilleurs: null }, o);

    // Seules les courses et les trails sans meilleurs temps, à soi, des 7 derniers mois ; les plus récents d'abord ; la marque « strava ».
    let l = lancer([act(1, 60), act(2, 40, { pratique: 'trail' }), act(3, 50, { pratique: 'tapis' }), act(4, 30, { meilleurs: { 1000: 280 } }), act(5, 300), act(6, 20, { utilisateur: 'u2' }), act(7, 90)],
      id => ({ 1: { 1000: 300, 5000: 1600, 804.7: 200 }, 2: {}, 7: 404 }[id]));
    let [st, d] = await l.appel();
    pb.push(egal([200, 'connecte', 1, false, ['2', '1', '7']], [st, d.etat, d.completees, d.reste, l.details.slice()], 'meilleurs temps manquants : activités lues, bilan'));
    pb.push(egal([{ 1000: 300, 5000: 1600, strava: 1 }, { strava: 1 }, null, { 1000: 280 }, null, null, { strava: 1 }], l.tables.activites.map(x => x.meilleurs), 'meilleurs temps manquants : rangés, marqués ; le reste intact'));
    [st, d] = await l.appel();
    pb.push(egal([0, false, []], [d.completees, d.reste, l.details.slice()], 'deuxième synchronisation : plus rien à lire, même sans meilleurs temps chez Strava'));

    // 65 séances à compléter : 60 par synchronisation, nouvelles activités comprises.
    const course = { id: 900, sport_type: 'Run', name: 'Endurance', start_date: new Date(Date.now() - 864e5).toISOString(), start_date_local: new Date(Date.now() - 864e5).toISOString(), moving_time: 3600, distance: 10000 };
    l = lancer(Array.from({ length: 65 }, (_, i) => act(100 + i, 10 + i)), () => ({ 1000: 300 }), [course]);
    const tours = [];
    for (let i = 0; i < 2; i++) { [st, d] = await l.appel(); tours.push([d.completees, d.reste, l.details.length, d.activites[0].meilleurs]); }
    pb.push(egal([[59, true, 60, { 1000: 300 }], [6, false, 7, { 1000: 300 }]], tours, '60 détails au plus par synchronisation, la nouvelle activité d\'abord'));

    // Première connexion, 70 courses sur un an : le détail des 60 plus récentes ; la fois suivante, rangées par le site, les autres
    // des 7 derniers mois.
    const an = Array.from({ length: 70 }, (_, i) => Object.assign({}, course, { id: 1000 + i, start_date: new Date(Date.now() - (350 - i * 5) * 864e5).toISOString() }));
    l = lancer([], () => ({ 1000: 300 }), an);
    [st, d] = await l.appel({ apres: new Date(Date.now() - 365 * 864e5).toISOString(), rattrapage: true });
    pb.push(egal([70, 60, '1069', 10, true, true], [d.activites.length, l.details.length, l.details[0], d.activites.filter(a => !a.meilleurs).length, !d.activites[9].meilleurs, !!d.activites[10].meilleurs],
      'première connexion : meilleurs temps des plus récentes d\'abord'));

    // Quota de Strava atteint en route : la synchronisation réussit, la suite vient à la prochaine.
    let n = 0;
    l = lancer(Array.from({ length: 20 }, (_, i) => act(200 + i, 10 + i)), () => (++n > 8 ? 429 : { 1000: 300 }));
    [st, d] = await l.appel();
    pb.push(egal([200, 'connecte', 8, true, 12, 12], [st, d.etat, d.completees, d.reste, l.details.length, l.tables.activites.filter(x => !x.meilleurs).length], 'quota atteint : ce qui est lu est gardé, le reste attend'));
    return pb;
  },

  // La fonction « strava-connexion », déconnexion (§ 5) : l'accès est retiré chez Strava et la ligne des jetons effacée, celle du seul
  // coureur ; Strava en panne ou injoignable n'empêche jamais de se déconnecter.
  async stravaDeconnexion() {
    const pb = [];
    const dans = h => new Date(Date.now() + h * 36e5).toISOString();
    // strava(chemin) : [statut, corps], ou null pour un réseau coupé.
    const essai = async (expire_le, strava) => {
      const tables = { connexions_strava: [{ utilisateur: 'u1', access_token: 'ancien', refresh_token: 'r1', expire_le }, { utilisateur: 'u2', access_token: 'autre', refresh_token: 'r2', expire_le }] }, appels = [];
      const demander = rejouer('strava-connexion', tables, async (url, o) => {
        const chemin = new URL(url).pathname, rep = strava(chemin);
        appels.push([chemin, (o.headers || {}).Authorization || null]);
        if (!rep) throw new TypeError('réseau coupé');
        return new Response(JSON.stringify(rep[1]), { status: rep[0] });
      });
      const [statut, corps] = await demander({ action: 'deconnecter' }).catch(e => ['erreur', { etat: e.message }]);
      return [statut, corps.etat, tables.connexions_strava.map(x => x.utilisateur), appels];
    };
    const RENOUVELER = '/oauth/token', RETIRER = '/oauth/deauthorize';
    const erreurs = console.error; console.error = () => {}; // refus de Strava écrits dans les Logs : attendus ici
    try {
      const marche = c => (c === RENOUVELER ? [200, { access_token: 'neuf' }] : [200, {}]);
      pb.push(egal([200, 'non_connecte', ['u2'], [[RETIRER, 'Bearer ancien']]], await essai(dans(3), marche), 'déconnexion : accès retiré chez Strava, jetons effacés'));
      pb.push(egal([200, 'non_connecte', ['u2'], [[RENOUVELER, null], [RETIRER, 'Bearer neuf']]], await essai(dans(-3), marche), 'déconnexion, jeton expiré : renouvelé, puis accès retiré'));
      pb.push(egal([200, 'non_connecte', ['u2'], [[RETIRER, 'Bearer ancien']]], await essai(dans(3), () => [503, {}]), 'déconnexion, Strava en panne : jetons effacés'));
      pb.push(egal([200, 'non_connecte', ['u2'], [[RENOUVELER, null]]], await essai(dans(-3), () => [503, {}]), 'déconnexion, jeton expiré et Strava en panne : jetons effacés'));
      pb.push(egal([200, 'non_connecte', ['u2'], [[RETIRER, 'Bearer ancien']]], await essai(dans(3), () => null), 'déconnexion, Strava injoignable : jetons effacés'));
      pb.push(egal([200, 'non_connecte', ['u2'], [[RENOUVELER, null]]], await essai(dans(-3), () => null), 'déconnexion, jeton expiré et Strava injoignable : jetons effacés'));
    } finally { console.error = erreurs; }
    return pb;
  }
};
