// Contrôles du banc d'essai (voir ../essais.js) : Connexion Strava (module-strava-specification.md, § 8), réponses de Strava simulées.
const fs = require('fs');
const { RACINE, PARIS, AUJOURDHUI, ouvrir, egal } = require('../commun');

// Réponse fictive de « strava-synchro » : une course de 10,2 km le 15 octobre (cadence 85 : une jambe), une randonnée de 12 km
// le 17 octobre, un vélo le 18 octobre (ignoré).
const ACTIVITES = [
  { strava_id: '901', debut: '2026-10-15T15:00:00Z', date: '2026-10-15', nom: 'Endurance du soir', pratique: 'course', duree_s: 3660, distance_m: 10200, denivele_m: 60, fc_moyenne: 150, fc_max: 168, cadence: 85, meilleurs: { 1000: 300, 5000: 1600, 10000: 3540 } },
  { strava_id: '902', debut: '2026-10-17T08:00:00Z', date: '2026-10-17', nom: 'Randonnée', pratique: 'randonnee', duree_s: 10800, distance_m: 12000, denivele_m: 800, fc_moyenne: 110, fc_max: 140, cadence: null, meilleurs: null },
  { strava_id: '903', debut: '2026-10-18T09:00:00Z', date: '2026-10-18', nom: 'Vélo', pratique: null, duree_s: 5400, distance_m: 40000, denivele_m: 300, fc_moyenne: 130, fc_max: 150, cadence: 80, meilleurs: null }
];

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

    // La séance du plan du 15 octobre propose la séance hors plan reçue ; « Associer ».
    o = await ouvrir(nav, 'calendrier.html#semaines=2026-10-12', 1200, db, CALME, PARIS);
    // Cocher la séance du plan du 15 octobre : les deux séances reçues proposées, celle du 15 choisie ; effort, Enregistrer.
    await o.p.waitForSelector('[data-carte="s-plan"] input[data-fait]');
    await o.p.click('[data-carte="s-plan"] input[data-fait]');
    await o.p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden]) .ps-choix.is-on');
    pb.push(egal([3, 'jeu. 15 oct. · Endurance du soir', '10,2'], [await o.p.locator('.cal-strava .ps-choix').count(), (await o.p.textContent('.cal-strava .ps-choix.is-on .ps-choix-t')).trim().replace(/\d+,\d km.*$/, ''),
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
    // Carte faite : la case cochée, sans libellé « Faite » (audit, lot 2b) ; le réalisé d'abord, le prévu entre parenthèses.
    await o.p.waitForSelector('[data-carte="s-plan"] [data-fait]:checked');
    pb.push(egal([0, 'Course à pied · 01:01:00 · 10,2 km · 60 m D+ (prévu 01:00:00 · 10 km)'], [await o.p.locator('[data-carte="s-plan"] .cal-carte-etat').count(),
      (await o.p.textContent('[data-carte="s-plan"] .cal-carte-det')).trim()], 'carte faite : case cochée sans libellé, réalisé puis prévu'));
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
    pb.push(egal(true, /Synchronisé avec Strava le /.test(await o.p.textContent('main')), 'Mes stats : ligne « Synchronisé avec Strava »'));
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
    for (const [il, n] of [[30, 0], [180, 1]]) {
      db = jeu({ connecte: { derniere_synchro: new Date(PARIS.maintenant.getTime() - il * 60000).toISOString() } });
      o = await ouvrir(nav, 'calendrier.html', 1200, db, {}, PARIS);
      await o.p.clock.runFor(2000);
      for (let i = 0; i < 20 && appels(db, 'strava-synchro') < n; i++) await o.p.waitForTimeout(100);
      await o.p.waitForTimeout(200);
      pb.push(egal(n, appels(db, 'strava-synchro'), 'ouverture d\'une page, synchronisée il y a ' + il + ' min'));
      await o.ctx.close();
    }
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
  }
};
