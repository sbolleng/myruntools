// Banc d'essai : outils communs aux contrôles (base simulée, ouverture des pages, comparaisons).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const RACINE = 'file://' + path.resolve(__dirname, '../..') + '/';
const PROJET = 'https://gifrpodrwesuhtgkxbuc.supabase.co';
const AUJOURDHUI = new Date('2026-10-20T10:00:00');
const LIB = fs.readFileSync(require.resolve('@supabase/supabase-js/dist/umd/supabase.js'), 'utf8');
const CAPTURES = process.argv.includes('--captures');
// Tuile de carte fictive : un pixel gris.
const TUILE = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
// Tracé fictif : une boucle de quatre points, de 500 à 620 m.
const GPX = '<?xml version="1.0"?><gpx version="1.1" creator="essai"><trk><trkseg>' +
  [[45.0, 4.0, 500], [45.01, 4.0, 580], [45.01, 4.02, 620], [45.0, 4.02, 540], [45.0, 4.0, 500]].map(p => '<trkpt lat="' + p[0] + '" lon="' + p[1] + '"><ele>' + p[2] + '</ele></trkpt>').join('') +
  '</trkseg></trk></gpx>';
// Deux tracés (« Le petit », la boucle de 5,4 km ; « Le grand », la même deux fois plus large) ; un tracé en deux segments éloignés.
const boucle = (k, d) => [[45.0, 4.0, 500], [45.01, 4.0, 580], [45.01, 4.02, 620], [45.0, 4.02, 540], [45.0, 4.0, 500]]
  .map(p => '<trkpt lat="' + (p[0] + (p[0] - 45) * (k - 1) + d) + '" lon="' + (p[1] + (p[1] - 4) * (k - 1)) + '"><ele>' + p[2] + '</ele></trkpt>').join('');
const GPX_DEUX = '<?xml version="1.0"?><gpx version="1.1" creator="essai"><trk><name>Le petit</name><trkseg>' + boucle(1, 0) + '</trkseg></trk>' +
  '<trk><name>Le grand</name><trkseg>' + boucle(2, 0) + '</trkseg></trk></gpx>';
const GPX_SEGMENTS = '<?xml version="1.0"?><gpx version="1.1"><trk><trkseg>' + boucle(1, 0).split('</trkpt>').slice(0, 3).join('</trkpt>') + '</trkpt></trkseg><trkseg>' +
  boucle(1, 1).split('</trkpt>').slice(2).join('</trkpt>') + '</trkseg></trk></gpx>';
const SEULS = process.argv.slice(2).filter(a => !a.startsWith('--'));
const LARGEURS = { ordinateur: 1200, tablette: 768, telephone: 390 };

// Base simulée : lecture filtrée par les « eq. » de l'adresse ; fonctions lues
// dans db.rpc ; les préférences enregistrées (upsert) sont gardées dans db,
// les suppressions par id sont appliquées, les autres écritures acceptées sans rien changer ; db.panne : écritures en échec ;
// db.ecritures (liste, si elle existe) : les écritures reçues, pour les relire ;
// db.auth : connexion par mot de passe simulée (voir plus bas), db.auth.appels : les appels reçus.
// Réglages du site (donnees/supabase.js) remplacés au chargement : sans anti-robot, plus ce que le contrôle demande.
const reglagesSite = r => `(() => { let v; Object.defineProperty(window, 'MRT_SUPABASE', { configurable: true, get: () => v, set: x => { v = Object.assign(x, { captcha: '' }, ${JSON.stringify(r || {})}); } }); })()`;
const SANS_CAPTCHA = reglagesSite();
function simulerBase(ctx, db) {
  return ctx.route(PROJET + '/**', async route => {
    const req = route.request(), u = new URL(req.url());
    // db.latence (ms) : chaque réponse attend ; db.depart : instant où chaque table est demandée (requêtes en parallèle).
    if (db.depart) db.depart.push([u.pathname.split('/').pop(), Date.now()]);
    if (db.latence) await new Promise(r => setTimeout(r, db.latence));
    // Connexion (db.auth : { mdp: { adresse: mot de passe }, appels: [], maintenant }) : mots de passe fictifs, réponses de Supabase Auth.
    if (db.auth && u.pathname.startsWith('/auth/v1/')) {
      const chemin = u.pathname.slice('/auth/v1/'.length), corps = req.postData() ? req.postDataJSON() : {};
      const adresse = db.auth.adresse || 'essai@exemple.fr';
      const utilisateur = { id: db.profils[0].id, aud: 'authenticated', role: 'authenticated', email: adresse, app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
      db.auth.appels.push({ chemin, methode: req.method(), requete: u.search, corps });
      const json = (statut, o) => route.fulfill({ status: statut, contentType: 'application/json', body: JSON.stringify(o) });
      if (db.auth.captchaRefuse && ['recover', 'token', 'signup'].includes(chemin) && u.searchParams.get('grant_type') !== 'refresh_token') return json(400, { code: 400, error_code: 'captcha_failed', msg: 'captcha protection: request disallowed (invalid-input-response)' });
      if (chemin === 'token') {
        const t0 = Math.floor((db.auth.maintenant || new Date()).getTime() / 1000);
        if (u.searchParams.get('grant_type') === 'refresh_token') return json(200, { access_token: 'essai', token_type: 'bearer', expires_in: 3600, expires_at: t0 + 3600, refresh_token: 'essai', user: utilisateur });
        if (db.auth.mdp[corps.email] !== undefined && db.auth.mdp[corps.email] === corps.password) {
          const t = Math.floor((db.auth.maintenant || new Date()).getTime() / 1000);
          return json(200, { access_token: 'essai', token_type: 'bearer', expires_in: 3600, expires_at: t + 3600, refresh_token: 'essai', user: Object.assign({}, utilisateur, { email: corps.email }) });
        }
        return json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      }
      if (chemin === 'recover') return json(200, {});
      // Inscription : db.auth.fermee, inscriptions désactivées ; sinon un compte à confirmer, sans session (même réponse pour une adresse déjà inscrite).
      if (chemin === 'signup') {
        if (db.auth.fermee) return json(422, { code: 422, error_code: 'signup_disabled', msg: 'Signups not allowed for this instance' });
        return json(200, Object.assign({}, utilisateur, { email: corps.email, user_metadata: corps.data || {}, confirmation_sent_at: '2026-10-20T08:00:00Z' }));
      }
      if (chemin === 'logout') return route.fulfill({ status: 204, body: '' });
      if (chemin === 'user' && req.method() === 'PUT') {
        if (corps.password === db.auth.mdp[adresse]) return json(422, { code: 422, error_code: 'same_password', msg: 'New password should be different from the old password.' });
        db.auth.mdp[adresse] = corps.password;
        return json(200, utilisateur);
      }
      if (chemin === 'user') return json(200, utilisateur);
      return json(404, { msg: 'inconnu' });
    }
    // Stockage (tracés GPX) : db.fichiers = { 'traces/<utilisateur>/<course>.gpx': texte }.
    if (u.pathname.startsWith('/storage/v1/object/')) {
      if (!db.fichiers) db.fichiers = {};
      const cle = decodeURIComponent(u.pathname.slice('/storage/v1/object/'.length));
      // Espace pas encore créé (évolution SQL pas passée) : db.espacesAbsents = ['licences'].
      if ((db.espacesAbsents || []).some(x => cle.replace(/^list\//, '').startsWith(x))) return route.fulfill({ status: 400, contentType: 'application/json', body: '{"statusCode":"404","error":"Bucket not found","message":"Bucket not found"}' });
      if (db.panneStockage && req.method() !== 'GET') return route.fulfill({ status: 500, contentType: 'application/json', body: '{"statusCode":"500","error":"panne","message":"panne"}' });
      if (cle.startsWith('list/')) {
        const dossier = cle.slice(5) + '/' + JSON.parse(req.postData() || '{}').prefix + '/';
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify(Object.keys(db.fichiers).filter(k => k.startsWith(dossier)).map(k => ({ name: k.slice(dossier.length) }))) });
      }
      if (db.ecritures && req.method() !== 'GET') db.ecritures.push({ methode: req.method(), table: 'stockage', filtres: cle, corps: null });
      if (req.method() === 'GET') {
        const t = db.fichiers[cle];
        return t == null ? route.fulfill({ status: 400, contentType: 'application/json', body: '{"statusCode":"404","error":"not_found","message":"Object not found"}' })
          : route.fulfill({ contentType: Buffer.isBuffer(t) ? 'image/jpeg' : 'application/gpx+xml', body: t });
      }
      if (req.method() === 'DELETE') {
        (JSON.parse(req.postData() || '{}').prefixes || []).forEach(x => { delete db.fichiers[cle + '/' + x]; });
        return route.fulfill({ contentType: 'application/json', body: '[]' });
      }
      // Image (carte de licence) : ses octets, du début (FF D8) à la fin (FF D9) du JPEG, dans le formulaire envoyé.
      const octets = req.postDataBuffer(), debut = octets ? octets.indexOf(Buffer.from([0xff, 0xd8, 0xff])) : -1;
      if (debut >= 0) { db.fichiers[cle] = octets.subarray(debut, octets.lastIndexOf(Buffer.from([0xff, 0xd9])) + 2); return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ Key: cle, Id: 'essai' }) }); }
      const brut = req.postDataBuffer() ? req.postDataBuffer().toString('utf8') : '';
      const m = brut.match(/<\?xml[\s\S]*<\/gpx>|<gpx[\s\S]*<\/gpx>/);
      db.fichiers[cle] = m ? m[0] : brut;
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ Key: cle, Id: 'essai' }) });
    }
    // Fonctions Supabase (relais de recherche d'aliments) : db.relais(corps) rend { status, body } ; sans relais : absent (404).
    // attente (ms, facultatif) : la réponse tarde, pour voir le message d'attente.
    if (u.pathname.startsWith('/functions/v1/')) {
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, body: 'ok' });
      // Jauge de l'IA (fonction « proposer-seances », mode « utilisation ») : db.utilisationIA, sans passer par db.relais ; absente : pas de budget réglé.
      const jauge = u.pathname.endsWith('/proposer-seances') && (req.postDataJSON() || {}).mode === 'utilisation';
      if (jauge) db.lecturesJauge = (db.lecturesJauge || 0) + 1;
      const r = jauge ? { status: 200, body: Object.assign({ fonction: 'proposer-seances', budget: false }, db.utilisationIA) } : db.relais ? db.relais(req.postDataJSON(), u.pathname.split('/').pop()) : { status: 404, body: { message: 'Function not found' } };
      if (r.attente) await new Promise(f => setTimeout(f, r.attente));
      return route.fulfill({ status: r.status, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(r.body) });
    }
    if (u.pathname.startsWith('/rest/v1/rpc/')) {
      const r = (db.rpc || {})[u.pathname.split('/').pop()] || [];
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(r) });
    }
    if (req.method() !== 'GET') {
      if (db.ecritures) db.ecritures.push({ methode: req.method(), table: u.pathname.split('/').pop(), filtres: u.search, corps: req.postData() ? req.postDataJSON() : null });
      if (db.panne) return route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"panne"}' });
      // Déclencheur de la base (évolution 075) imité si db.declencheurCourses (l'heure à poser) : toute écriture d'une course pose plan_maj.
      if (db.declencheurCourses && u.pathname.endsWith('/courses')) {
        const x = (db.preferences = db.preferences || []).find(y => y.utilisateur === db.profils[0].id);
        if (x) x.plan_maj = db.declencheurCourses; else db.preferences.push({ utilisateur: db.profils[0].id, plan_maj: db.declencheurCourses });
      }
      // Calendrier : séances et phases modifiées s'écrivent vraiment dans la base simulée ; la durée de prépa d'une course aussi.
      const tab = u.pathname.split('/').pop();
      const filtresEq = [...u.searchParams].filter(([k, v]) => /^eq\./.test(v) && k !== 'select');
      const filtresIn = [...u.searchParams].filter(([k, v]) => /^in\.\(/.test(v));
      const correspond = x => filtresEq.every(([k, v]) => String(x[k]) === v.slice(3)) && filtresIn.every(([k, v]) => v.slice(4, -1).split(',').includes(String(x[k])));
      if (['seances', 'plan_semaines', 'aliments', 'repas_lignes', 'sport_jour', 'propositions', 'activites', 'analyses_stats', 'logements', 'trajets', 'materiel_catalogue', 'course_materiel', 'equipements', 'connexions_strava'].includes(tab) || (tab === 'courses' && req.method() === 'PATCH' && Object.keys(req.postDataJSON()).every(k => ['prepa_semaines', 'statut', 'role', 'groupe_options', 'temps_vise_s'].includes(k)))) {
        if (db.panne080 && tab === 'seances' && req.method() === 'PATCH' && 'avis_ia' in req.postDataJSON()) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"code":"PGRST204","message":"Could not find the column in the schema cache"}' });
        if (!db[tab]) db[tab] = [];
        // Valeurs par défaut de la base : identifiant, utilisateur ; `activites.importe_le` (default now()) à l'heure figée du jeu.
        // Écriture suivie d'une lecture (insert(…).select(…)) : les lignes écrites, comme Supabase.
        if (req.method() === 'POST') { // Identifiant jamais repris, même après des suppressions (un compteur par base).
          const ecrites = [].concat(req.postDataJSON()).map((l, i) => Object.assign({ id: 'nouveau-' + (db.ids = (db.ids || db[tab].length) + 1) + '-' + i, utilisateur: db.profils[0].id },
          tab === 'activites' ? { importe_le: AUJOURDHUI.toISOString() } : {}, l)); db[tab].push(...ecrites);
          if (u.searchParams.has('select')) return route.fulfill({ contentType: 'application/json', body: JSON.stringify(ecrites) }); }
        else if (req.method() === 'PATCH') db[tab].filter(correspond).forEach(x => Object.assign(x, req.postDataJSON()));
        else if (req.method() === 'DELETE') {
          if (tab === 'materiel_catalogue') { const parti = l => db.materiel_catalogue.some(a => a.id === l.article && correspond(a)); // « on delete cascade »
            for (const t of ['course_materiel', 'materiel_liste_articles']) db[t] = (db[t] || []).filter(l => !parti(l)); }
          db[tab] = db[tab].filter(x => !correspond(x));
        }
        return route.fulfill({ contentType: 'application/json', body: '[]' });
      }
      // Listes de matériel (évolution 079) : upsert sur leur clé ; un article supprimé du catalogue emporte ses lignes, comme en base ; db.panne079 : la table manque.
      if (['materiel_listes', 'materiel_liste_articles'].includes(tab)) {
        if (db.panne079) return route.fulfill({ status: 404, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"code":"PGRST205","message":"Could not find the table in the schema cache"}' });
        db[tab] = db[tab] || [];
        const cles = tab === 'materiel_listes' ? ['id'] : ['liste', 'article'];
        if (req.method() === 'POST') [].concat(req.postDataJSON()).forEach(l => {
          const y = db[tab].find(z => cles.every(k => z[k] === l[k]));
          if (y) Object.assign(y, l); else db[tab].push(Object.assign({ utilisateur: db.profils[0].id }, tab === 'materiel_listes' ? { cree_le: new Date(AUJOURDHUI.getTime() + db[tab].length * 1000).toISOString() } : {}, l));
        });
        else if (req.method() === 'DELETE') {
          if (tab === 'materiel_listes') db.materiel_liste_articles = (db.materiel_liste_articles || []).filter(a => !db.materiel_listes.some(l => l.id === a.liste && correspond(l)));
          db[tab] = db[tab].filter(x => !correspond(x));
        }
        return route.fulfill({ contentType: 'application/json', body: '[]' });
      }
      // Semaines adaptées et bilans de course (évolution 078) : upsert sur leur clé, comme Supabase (colonnes envoyées seulement) ; db.panne078 : la table manque ;
      // db.panne080 : la colonne « avis » manque (évolution 080), aussi avis_ia des séances, plus haut.
      if (['semaines_adaptees', 'bilans_course'].includes(tab)) {
        if (db.panne078) return route.fulfill({ status: 404, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"code":"PGRST205","message":"Could not find the table in the schema cache"}' });
        if (db.panne080 && req.method() === 'POST' && [].concat(req.postDataJSON()).some(l => 'avis' in l)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"code":"PGRST204","message":"Could not find the column in the schema cache"}' });
        db[tab] = db[tab] || [];
        const cles = tab === 'bilans_course' ? ['course'] : ['utilisateur', 'lundi'];
        if (req.method() === 'POST') [].concat(req.postDataJSON()).forEach(l => {
          const x = Object.assign({ utilisateur: db.profils[0].id }, l), y = db[tab].find(z => cles.every(k => z[k] === x[k]));
          if (y) Object.assign(y, l); else db[tab].push(x);
        });
        else if (req.method() === 'PATCH') db[tab].filter(correspond).forEach(x => Object.assign(x, req.postDataJSON()));
        else if (req.method() === 'DELETE') db[tab] = db[tab].filter(x => !correspond(x));
        return route.fulfill({ contentType: 'application/json', body: '[]' });
      }
      // Profil d'entraînement (Préparation) : une ligne par utilisateur ; un enregistrement (upsert) n'écrit que les colonnes envoyées, comme Supabase.
      if (tab === 'profil_entrainement' && req.method() === 'POST') {
        // Évolution SQL pas encore passée (db.colonnesAbsentes) : Supabase refuse la ligne entière.
        if ((db.colonnesAbsentes || []).some(k => k in req.postDataJSON())) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"code":"PGRST204","message":"Could not find the column in the schema cache"}' });
        const moi = (db.profil_entrainement = db.profil_entrainement || []).find(x => x.utilisateur === db.profils[0].id);
        if (moi) Object.assign(moi, req.postDataJSON()); else db.profil_entrainement.push(Object.assign({ utilisateur: db.profils[0].id }, req.postDataJSON()));
        return route.fulfill({ contentType: 'application/json', body: '[]' });
      }
      // Profil (Nutrition) : les champs modifiés s'écrivent dans la base simulée.
      // Comme Supabase avec select() : la réponse rend les lignes modifiées (aucune si le profil n'existe pas).
      if (tab === 'profils' && req.method() === 'PATCH') {
        const touchees = db.profilAbsent ? [] : db.profils.filter(correspond); // db.profilAbsent : la ligne manque dans la base
        touchees.forEach(x => Object.assign(x, req.postDataJSON()));
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify(touchees.map(x => ({ id: x.id }))) });
      }
      // Évolution SQL pas encore passée : db.colonnesAbsentes (courses) ; Supabase refuse la ligne entière.
      if (tab === 'courses' && (db.colonnesAbsentes || []).some(k => req.postData() && [].concat(req.postDataJSON()).some(l => k in l))) {
        return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"code":"PGRST204","message":"Could not find the column in the schema cache"}' });
      }
      // Fiche v2 : les courses ajoutées ou modifiées s'écrivent dans la base simulée (db.persister).
      if (tab === 'courses' && db.persister && req.method() !== 'DELETE') {
        if (req.method() === 'POST') [].concat(req.postDataJSON()).forEach(l => db.courses.push(Object.assign({ utilisateur: db.profils[0].id }, l)));
        else db.courses.filter(correspond).forEach(x => Object.assign(x, req.postDataJSON()));
        return route.fulfill({ contentType: 'application/json', body: '[]' });
      }
      if (req.method() === 'DELETE' && db[u.pathname.split('/').pop()]) { // ligne effacée, relue sans elle
        const t = u.pathname.split('/').pop(), cible = u.searchParams.get('id');
        db[t] = db[t].filter(x => 'eq.' + x.id !== cible);
      }
      if (u.pathname.endsWith('/preferences') && req.method() === 'POST') {
        [].concat(req.postDataJSON()).forEach(l => {
          const x = db.preferences.find(y => y.utilisateur === l.utilisateur);
          if (x) Object.assign(x, l); else db.preferences.push(l);
        });
      }
      return route.fulfill({ contentType: 'application/json', body: '[]' });
    }
    const table = u.pathname.split('/').pop();
    if ((db.panne078 && ['semaines_adaptees', 'bilans_course'].includes(table)) || (db.panne079 && ['materiel_listes', 'materiel_liste_articles'].includes(table))) return route.fulfill({ status: 404, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"code":"PGRST205"}' });
    const filtres = [...u.searchParams].filter(([k]) => !['select', 'order', 'limit', 'offset'].includes(k));
    // Filtres : eq. (et valeur nue), neq., gte., lte., in.(…), un nombre comparé comme un nombre ; avec une limite, l'ordre (première colonne) puis la limite.
    const garde = (x, k, v) => (/^in\.\(/.test(v) ? v.slice(4, -1).split(',').includes(String(x[k])) : /^neq\./.test(v) ? String(x[k]) !== v.slice(4) : /^[gl]te\./.test(v) ? x[k] != null && (([a, b]) => (v[0] === 'g' ? a >= b : a <= b))(typeof x[k] === 'number' ? [x[k], Number(v.slice(4))] : [String(x[k]), v.slice(4)]) : String(x[k]) === v.replace(/^eq\./, ''));
    let lignes = (db[table] || []).filter(x => filtres.every(([k, v]) => garde(x, k, v)));
    const limite = Number(u.searchParams.get('limit')) || 0, [col, sens] = String(u.searchParams.get('order') || '').split(',')[0].split('.');
    if (limite && col) lignes = lignes.slice().sort((a, b) => (a[col] == null) - (b[col] == null) || (a[col] < b[col] ? -1 : a[col] > b[col] ? 1 : 0) * (sens === 'desc' ? -1 : 1));
    if (limite) lignes = lignes.slice(0, limite);
    // Comme Supabase, seulement les colonnes demandées (une simple liste) : une colonne oubliée dans select() se voit ici.
    const colonnes = String(u.searchParams.get('select') || '*').split(',');
    if (colonnes.every(c => /^\w+$/.test(c))) lignes = lignes.map(x => Object.fromEntries(colonnes.filter(c => c in x).map(c => [c, x[c]])));
    const une = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(une ? lignes[0] || null : lignes) });
  });
}

// Open-Meteo simulé. Archives : 1° à 9° à toute heure selon le jour (un jour sur dix de chaque valeur), pluie (2 mm/h) trois jours
// sur dix, vent 15 km/h. Prévision : couvert, 4° (ressenti 0°), pluie 40 % à 10 h, 90 % à 12 h, 10 % sinon, vent 20 km/h, rafales 45.
// Avec une altitude (sommet) : 6° de moins, vent 45 km/h. db.meteo.erreur : réponse 503. db.meteo.appels : adresses demandées.
// Plusieurs lieux en un appel (passages d'une course) : une liste, un élément par lieu ; température : l'heure + 20 − altitude ÷ 100.
function meteoSimulee(url, db) {
  const u = new URL(url), m = (db && db.meteo) || {};
  // Recherche d'une ville (meteoblue) : db.meteo.villes = { nom cherché: [résultats] }, aucune d'office ; db.meteo.recherches : les noms demandés.
  if (/^geocoding/.test(u.host)) {
    const nom = u.searchParams.get('name');
    if (db) { db.meteo = m; (m.recherches = m.recherches || []).push(nom); }
    return m.erreur ? { status: 503, body: '' } : { status: 200, contentType: 'application/json', body: JSON.stringify({ results: (m.villes || {})[nom] }) };
  }
  if (db) { db.meteo = m; (m.appels = m.appels || []).push(url); }
  if (m.erreur) return { status: 503, body: '' };
  // Mes outils : aujourd'hui et demain (20 et 21 oct. 2026, ou db.meteo.jour), température et point de rosée ; db.meteo.air = { heure: [température, rosée] } ;
  // db.meteo.decalage : l'écart de la ville à l'heure universelle, en secondes (Paris, l'été, d'office).
  if (/forecast_days/.test(url)) {
    const j0 = m.jour || '2026-10-20', j1 = new Date(Date.parse(j0 + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10), h = [j0, j1].flatMap(j => Array.from({ length: 24 }, (_, x) => [j, x]));
    const air = x => (m.air || {})[x] || [15, 10];
    return { status: 200, contentType: 'application/json', body: JSON.stringify({ utc_offset_seconds: m.decalage == null ? 7200 : m.decalage,
      hourly: { time: h.map(([j, x]) => j + 'T' + String(x).padStart(2, '0') + ':00'), temperature_2m: h.map(x => air(x[1])[0]), dew_point_2m: h.map(x => air(x[1])[1]) } }) };
  }
  const haut = u.searchParams.has('elevation'), debut = u.searchParams.get('start_date'), fin = u.searchParams.get('end_date');
  const lats = String(u.searchParams.get('latitude')).split(',');
  if (lats.length > 1) {
    const alts = String(u.searchParams.get('elevation') || lats.map(() => 0)).split(',').map(Number), jours = [];
    for (let d = new Date(debut + 'T00:00:00Z'); d <= new Date(fin + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) jours.push(d.toISOString().slice(0, 10));
    const h = jours.flatMap(j => Array.from({ length: 24 }, (_, x) => [j + 'T' + String(x).padStart(2, '0') + ':00', x]));
    return { status: 200, contentType: 'application/json', body: JSON.stringify(alts.map(a => ({ hourly: { time: h.map(x => x[0]), temperature_2m: h.map(x => x[1] + 20 - a / 100), precipitation_probability: h.map(x => x[1] * 5), weather_code: h.map(() => 3) } }))) };
  }
  const time = [], H = {};
  const ajout = (k, v) => (H[k] = H[k] || []).push(v);
  for (let d = new Date(debut + 'T00:00:00Z'); d <= new Date(fin + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10), n = Math.round(d.getTime() / 864e5);
    for (let h = 0; h < 24; h++) {
      time.push(iso + 'T' + String(h).padStart(2, '0') + ':00');
      if (/archive/.test(u.host)) {
        ajout('temperature_2m', 1 + (n % 9) - (haut ? 6 : 0)); ajout('precipitation', n % 10 < 3 ? 2 : 0); ajout('wind_speed_10m', 15);
      } else {
        const f = m.prevu || {}; // db.meteo.prevu = { temp, ressenti, rosee, pluie, vent } : une autre prévision, la même à chaque heure
        ajout('temperature_2m', f.temp != null ? f.temp - (haut ? 7 : 0) : haut ? -3 : 4); ajout('apparent_temperature', f.ressenti != null ? f.ressenti : haut ? -8 : 0); ajout('dew_point_2m', f.rosee != null ? f.rosee : 2);
        ajout('precipitation_probability', f.pluie != null ? f.pluie : h === 10 ? 40 : h === 12 ? 90 : 10);
        ajout('weather_code', 3); ajout('wind_speed_10m', f.vent != null ? f.vent : haut ? 45 : 20); ajout('wind_gusts_10m', 45);
      }
    }
  }
  return { status: 200, contentType: 'application/json', body: JSON.stringify({ hourly: Object.assign({ time }, H) }) };
}

// Ouvre une page du site, connecté, à la largeur demandée.
// stockage : valeurs posées dans localStorage avant d'ouvrir la page.
// opts : { fuseau, maintenant } pour un jeu d'essai daté à une heure précise ; { hauteur } pour un téléphone tenu en largeur.
async function ouvrir(navigateur, page, largeur, db, stockage = {}, opts = {}) {
  const ctx = await navigateur.newContext({ viewport: { width: largeur, height: opts.hauteur || 900 }, deviceScaleFactor: 2, acceptDownloads: true, timezoneId: opts.fuseau,
    isMobile: !!opts.mobile, hasTouch: !!opts.mobile });
  await ctx.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: LIB, contentType: 'application/javascript' }));
  // Carte du tracé : Leaflet du banc d'essai (même version), tuiles vides (pas de réseau).
  await ctx.route('https://cdnjs.cloudflare.com/ajax/libs/leaflet/**', r => {
    const f = /\.css$/.test(r.request().url()) ? 'leaflet.css' : 'leaflet.js';
    r.fulfill({ body: fs.readFileSync(path.join(path.dirname(require.resolve('leaflet/package.json')), 'dist', f), 'utf8'), contentType: f.endsWith('css') ? 'text/css' : 'application/javascript' });
  });
  await ctx.route(/tile\.opentopomap\.org/, r => r.fulfill({ body: TUILE, contentType: 'image/png' }));
  // Météo (Open-Meteo) simulée, sans réseau : db.meteo = { erreur, appels } (meteoSimulee).
  await ctx.route(/open-meteo\.com/, r => r.fulfill(meteoSimulee(r.request().url(), db)));
  // Position d'une ville (Photon) : introuvable d'office, sans réseau ; un groupe qui en a besoin pose sa propre réponse par-dessus.
  await ctx.route(/photon\.komoot\.io/, r => r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"features":[]}' }));
  // Réglages du site remplacés (donnees/supabase.js), le temps d'un essai : db.reglages (ex. { inscription: false }).
  if (db && db.reglages) await ctx.addInitScript(`(() => { let v; Object.defineProperty(window, 'MRT_SUPABASE', { configurable: true, get: () => v, set: x => { v = Object.assign(x, ${JSON.stringify(db.reglages)}); } }); })()`);
  await simulerBase(ctx, db);
  const p = await ctx.newPage();
  const erreurs = [];
  p.on('pageerror', e => erreurs.push(e.message));
  // État de la page au moment où elle devient visible (classe mrt-attente retirée).
  await p.addInitScript(() => {
    let masquee = false;
    new MutationObserver(() => {
      const att = document.documentElement.classList.contains('mrt-attente');
      if (att) masquee = true;
      else if (masquee && !window.__revelee) {
        const m = document.querySelector('main');
        window.__revelee = { entete: !!document.querySelector('.mrt-nav'), haut: m ? Math.round(m.getBoundingClientRect().top) : null, contenu: m ? m.textContent.trim().length : 0 };
      }
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] });
  });
  const maintenant = opts.maintenant || AUJOURDHUI;
  await p.clock.install({ time: maintenant });
  // Page de départ sans script, seulement pour poser le stockage : connexion.html se redirige vers l'accueil dès qu'elle voit
  // la session, et cette redirection, si elle tombe pendant la navigation suivante, l'abandonne (ERR_ABORTED).
  await p.goto(RACINE + 'robots.txt');
  const t = Math.floor(maintenant / 1000);
  // Palmarès sans regroupement, comme dans son jeu d'essai.
  await p.evaluate(() => localStorage.setItem('mrt-palmares-groupe', '0'));
  await p.evaluate(st => Object.entries(st).forEach(([k, v]) => localStorage.setItem(k, v)), stockage);
  await p.evaluate(s => localStorage.setItem('sb-gifrpodrwesuhtgkxbuc-auth-token', s), JSON.stringify({
    access_token: 'essai', token_type: 'bearer', expires_in: 3600, expires_at: t + 3600, refresh_token: 'essai',
    user: { id: db.profils[0].id, email: 'essai@exemple.fr' } }));
  await p.goto(RACINE + page);
  await p.waitForSelector('html[data-mrt-donnees]');
  // Adresse d'une course : la feuille de route, et la course ouverte par-dessus (modale).
  if (/^course\.html/.test(page)) await p.waitForSelector('.mc-panneau .pc-barre');
  // Polices du site chargées avant toute mesure : leur arrivée décale la page d'une fraction de pixel.
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.clock.runFor(1500);
  return { p, ctx, erreurs };
}

// Réglages du plan (Mon plan, design § 11) : rangés dans le menu « Réglages du plan ▾ » ; l'ouvrir s'il est fermé, puis toucher le réglage.
// Audit, lot 5c ; audit n° 2, lot 6 : une séance existante s'ouvre en lecture ; ✎ passe à la saisie (rien quand elle s'ouvre déjà en saisie).
async function modifier(p) {
  await p.waitForSelector('.cal-seance');
  const b = p.locator('.cal-seance [data-act="modifier"]');
  if (await b.count() && await b.isVisible()) await b.click();
}
// Menu « ⋯ » du Calendrier (36) : l'ouvre, puis choisit [data-plan], [data-legende] ou [data-exporter].
async function actionCalendrier(p, sel) {
  if (await p.locator('#cal-actions').isHidden()) await p.click('[data-reglages]');
  await p.click('#cal-actions ' + sel);
}
async function reglage(p, sel) {
  await p.waitForSelector('[data-reglages]');
  // Audit, lot 6b : ✎ (Régler les phases) n'est plus dans le menu ⋯ : un rond à côté.
  if (!(await p.locator('#ps-reglages-menu ' + sel).count()) && (await p.locator('.ps-ronds > ' + sel).count())) return p.click('.ps-ronds > ' + sel);
  // « Mon profil » n'est pas au menu quand le bandeau invite à le compléter (un seul accès) : le lien du bandeau.
  if (!(await p.locator('#ps-reglages-menu ' + sel).count()) && (await p.locator('.ps-ia-aide ' + sel).count())) return p.click('.ps-ia-aide ' + sel);
  // Un redessin de la page peut refermer le menu entre l'ouverture et le clic : on rouvre et on recommence.
  for (let essai = 0; ; essai++) {
    if (await p.locator('#ps-reglages-menu').isHidden()) await p.click('[data-reglages]');
    try { return await p.click('#ps-reglages-menu ' + sel, { timeout: 4000 }); } catch (e) { if (essai >= 4) throw e; }
  }
}

// Aucun saut au chargement : à l'instant où la page devient visible, le menu (et l'en-tête,
// sur l'Accueil et la feuille de route) est déjà en place et le contenu de la page n'a plus à bouger.
async function sansSaut(nav, db, page, w, nom, opts) {
  const { p, ctx, erreurs } = await ouvrir(nav, page, w, db, {}, opts);
  // Machine chargée : la page peut mettre plusieurs secondes à se montrer ; ce qui compte est son état à cet instant, pas la vitesse du banc.
  await p.waitForFunction(() => window.__revelee, null, { timeout: 20000 }).catch(() => {});
  const r = await p.evaluate(() => ({ revelee: window.__revelee, hautFinal: Math.round(document.querySelector('main').getBoundingClientRect().top),
    contenuFinal: document.querySelector('main').textContent.trim().length, masquee: document.documentElement.classList.contains('mrt-attente') }));
  await ctx.close();
  return [
    egal(false, r.masquee, nom + ', page encore masquée'),
    egal(true, !!r.revelee && r.revelee.entete, nom + ', menu présent à l\'affichage'),
    egal(r.hautFinal, r.revelee && r.revelee.haut, nom + ', contenu déjà à sa place à l\'affichage'),
    // Mon profil charge les listes du partage (Réglages) plus bas dans la page : seul le haut compte.
    ...(/^profil\.html/.test(page) ? [] : [egal(r.contenuFinal, r.revelee && r.revelee.contenu, nom + ', contenu complet à l\'affichage')]),
    egal([], erreurs, nom + ', erreurs JavaScript')];
}

// Jeu d'essai de la page Objectif (module-objectif-specification.md, § 10) :
// les courses courues des données fictives, et ces courses à la place des autres.
const PARIS = { fuseau: 'Europe/Paris', maintenant: new Date('2026-10-20T10:00:00+02:00') };
// Date en trois champs (mrtDateTrois) : remplit Jour, Mois et Année d'une date ISO.
async function dateTrois(p, zone, nom, iso) {
  const [a, m, j] = iso.split('-').map(Number);
  await p.fill(zone + ' [name="' + nom + '_j"]', String(j));
  await p.selectOption(zone + ' [name="' + nom + '_m"]', String(m));
  await p.fill(zone + ' [name="' + nom + '_a"]', String(a));
}

function jeuObjectif(db0) {
  const db = JSON.parse(JSON.stringify(db0));
  const moi = db.profils[0].id;
  const id = n => '00000000-0000-0000-0002-0000000000' + String(n).padStart(2, '0');
  const web = n => 'https://example.org/' + n;
  const base = { utilisateur: moi, parcours: null, heure: null, date_approx: false, dmoins: null, statut: 'confirmee', role: 'preparatoire', etat: 'a_venir',
    groupe_options: null, objectif: null, inscrit: false, dossard: null, prix: null, ouverture_inscriptions: null, lien: null, inscription: null, lien_resultats: null,
    pourquoi: null, strategie: null, logistique: null, description: null, lieu: null };
  const jeu = [
    { id: id(1), course: 'Trail du Lac', parcours: 'Le Tour du Lac', date: '2026-11-15', heure: '09:00:00', lieu: 'Mont-Clair', format: 'trail_court', distance: 24, dplus: 650,
      objectif: '02:45:00', inscrit: true, dossard: '412', prix: 32, lien: web('trail-du-lac') },
    { id: id(2), course: 'Corrida de Noël', date: '2026-12-13', heure: '18:30:00', lieu: 'Ville-Haute', format: 'route_10km', distance: 10, dplus: 40, role: 'plaisir',
      objectif: 'Sub 45 min', ouverture_inscriptions: '2026-11-01', lien: web('corrida') },
    { id: id(3), course: 'Trail des Gorges', date: '2027-03-07', heure: '07:30:00', lieu: 'Mont-Clair', format: 'trail_long', distance: 45, dplus: 2100, dmoins: 2100,
      role: 'objectif_intermediaire', objectif: '06:30:00', objectif_precisions: 'Sous 6 h 45 dans tous les cas.', inscrit: true, dossard: '1287', prix: 58, lien: web('gorges'), inscription: web('gorges/inscription'),
      lien_resultats: web('gorges/resultats'), pourquoi: 'Répétition générale du matériel et de la nutrition.', strategie: 'Partir prudemment jusqu\'au premier ravitaillement.',
      logistique: 'Navette depuis le stade à 6 h 30.', description: 'Boucle par les crêtes et les gorges.' },
    { id: id(4), course: 'Trail des Cimes', date: '2027-05-30', lieu: 'Haut-Val', format: 'trail_long', distance: 42, dplus: 2500, statut: 'option',
      groupe_options: 'Printemps 2027', ouverture_inscriptions: '2027-01-10', lien: web('cimes') },
    { id: id(5), course: 'Ultra du Plateau', parcours: 'Le 55', date: '2027-06-26', lieu: 'Plaine-Neuve', format: 'trail_long', distance: 55, dplus: 2800, statut: 'option',
      groupe_options: 'Printemps 2027', ouverture_inscriptions: '2026-09-01', lien: web('plateau'), inscription: web('plateau/inscription') },
    { id: id(6), course: 'Trail de la Forêt', date: '2027-07-01', date_approx: true, lieu: 'Bois-Joli', format: 'trail_court', distance: 30, dplus: 1200, statut: 'option' },
    { id: id(7), course: 'Trail des Crêtes', date: '2027-08-28', heure: '05:00:00', lieu: 'Mont-Clair', format: 'trail_ultra', distance: 60, dplus: 3500, role: 'objectif',
      objectif: 'Finisher', inscrit: true, dossard: '88' },
    { id: id(8), course: 'Cross des Collines', date: '2026-12-06', lieu: 'Ville-Haute', format: 'trail_decouverte', distance: 12, dplus: 300, etat: 'abandonnee' },
    { id: id(9), course: 'Trail des Sommets', date: '2028-09-10', lieu: 'Haut-Val', format: 'trail_ultra', distance: 80, dplus: 5000, statut: 'a_surveiller' }
  ].map(c => Object.assign({}, base, c));
  db.courses = db.courses.filter(c => c.etat === 'courue').concat(jeu);
  // Une course d'un autre utilisateur : introuvable pour l'utilisateur connecté.
  db.courses.push(Object.assign({}, base, { id: id(99), utilisateur: '00000000-0000-0000-0000-00000000000b', course: 'Course d\'un autre', date: '2027-01-01' }));
  return { db, id };
}

// Un bloc de la fiche. « Tout modifier » : l'onglet qui le contient. Fiche seule dans sa feuille : le bloc replié (seuls Course et, une fois courue, Résultat s'ouvrent d'office).
async function ouvrirBloc(p, b) {
  if (await p.locator('.fc-volet').count()) return p.click('.pc-onglet[data-volet="' + (['parcours', 'logistique'].includes(b) ? b : 'course') + '"]');
  const t = p.locator('.fc-bloc-titre[data-bloc="' + b + '"]');
  if (await t.getAttribute('aria-expanded') === 'false') await t.click();
}
// Confirmation du site : attendre l'encadré, choisir (vrai : l'action ; faux : « Annuler ») ; rend la question.
async function repondre(p, oui) {
  await p.waitForSelector('.mrt-dialogue');
  const q = await p.textContent('.mrt-dialogue p');
  await p.click('.mrt-dialogue [data-r="' + (oui ? 'oui' : 'non') + '"]');
  return q;
}

// Confirmations du site (mrtConfirmer) au fil de la page : rappel(question) rend vrai (l'action) ou faux (« Annuler »).
async function surDialogue(p, rappel) {
  await p.exposeFunction('__mrtQuestion', q => rappel(q));
  const brancher = () => new MutationObserver(async () => {
    const d = document.querySelector('.mrt-dialogue');
    if (!d || d.__vu) return;
    d.__vu = true;
    const oui = await window.__mrtQuestion(d.querySelector('p').textContent);
    d.querySelector('[data-r="' + (oui ? 'oui' : 'non') + '"]').click();
  }).observe(document, { childList: true, subtree: true });
  await p.addInitScript(brancher);
  await p.evaluate(brancher);
}

// Toucher un point d'un élément, quel que soit l'élément au-dessus (lien qui couvre une carte).
async function toucher(p, sel) {
  await p.locator(sel).first().evaluate(e => e.scrollIntoView({ block: 'center' }));
  const b = await p.locator(sel).first().boundingBox();
  await p.mouse.click(b.x + 5, b.y + b.height / 2);
}

// Session Claude Code dans le nuage : Chromium y est déjà installé, à cet endroit ; ailleurs, celui de Playwright.
function navigateur() {
  const local = '/opt/pw-browsers/chromium';
  return fs.existsSync(local) ? { executablePath: local } : {};
}

// Attente réelle (la base simulée répond hors de l'horloge de la page).
const pause = () => new Promise(r => setTimeout(r, 400));
// Mon plan : l'IA ne part jamais seule (Préparation, § 6). Touche la proposition du bandeau (« … avec l'IA ») si la page en a une et attend qu'elle ait
// fini ; rend son type (« maj », « blessure », « revue », « manque »), ou null. voulue : la page en aura une, on l'attend.
const demanderPlan = async (p, voulue) => {
  await p.waitForFunction(v => document.querySelector('.ps-propose [data-plan-ia]') || (!v && document.querySelector('.ps-ia-msg, .ps-ia-aide, .ps-reco b')), !!voulue, { timeout: 60000 });
  const type = await p.evaluate(() => { const b = document.querySelector('.ps-propose [data-plan-ia]'); if (!b) return null; b.click(); return b.dataset.planIa; });
  if (type) await p.waitForFunction(() => !document.querySelector('.ps-propose .mrt-patience'), null, { timeout: 90000 });
  return type;
};
// Une espace insécable (posée à l'affichage devant « ? : ; ! », design § 3) compte comme une espace.
const sansInsecable = x => String(JSON.stringify(x)).replace(/[\u00a0\u202f]/g, ' ');
const egal = (attendu, obtenu, quoi) => (sansInsecable(attendu) === sansInsecable(obtenu) ? null : quoi + ' : attendu ' + JSON.stringify(attendu) + ', obtenu ' + JSON.stringify(obtenu));
const DOSSIER = __dirname; // dossier du banc : captures/ s'y range

// Page d'une course : montre un volet (Course à l'arrivée, puis Parcours et Logistique) ; sans effet sur une autre page.
const volet = (p, v = 'parcours') => p.evaluate(k => { const b = document.querySelector('.pc-onglet[data-volet="' + k + '"]'); if (b) b.click(); }, v);
async function ouvrirParcours(...a) {
  const r = await ouvrir(...a);
  await volet(r.p);
  return r;
}
// Ses cases, dans l'ordre : « Distance | 45 km | Trail long » (libellé, valeur, détails).
// Lues une fois la ville cherchée (météo, Objectif § 5.4) : la case Météo d'une ville introuvable est partie.
const casesCourse = (p, sel = '#course') => p.waitForFunction(() => !document.querySelector('.pc-case .mt-meteo > .mrt-patience')).then(() => p.evaluate(s => { const t = e => e.textContent.replace(/\s+/g, ' ').trim();
  return [...document.querySelectorAll(s + ' .pc-lib')].map(l => [l, ...[...l.parentNode.children].filter(e => e.matches('.pc-val, .pc-det'))].map(t).join(' | ')); }, sel));
// « Modifier la course » (n° 113), puis la ligne d'une zone (n° 121).
async function ouvrirZone(p, z) {
  await p.click('[data-ob="ajuster"]'); await p.click('#pc-modifier [data-z="' + z + '"]'); await p.waitForSelector('.fc-zone');
}
// Archive ZIP fictive : fichiers rangés tels quels (0) ou compressés (8).
const zlib = require('zlib');
const zip = fichiers => {
  const locaux = [], centraux = []; let pos = 0;
  for (const [nom, contenu, comp] of fichiers) {
    const brut = Buffer.isBuffer(contenu) ? contenu : Buffer.from(contenu), data = comp ? zlib.deflateRawSync(brut) : brut, n = Buffer.from(nom);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(comp ? 8 : 0, 8); l.writeUInt32LE(data.length, 18); l.writeUInt32LE(brut.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(comp ? 8 : 0, 10); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(brut.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(pos, 42);
    locaux.push(l, n, data); centraux.push(c, n); pos += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(centraux), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(fichiers.length, 8); e.writeUInt16LE(fichiers.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(pos, 16);
  return Buffer.concat([...locaux, cd, e]);
};

// ----- Lecture du parcours d'une course (lecture-parcours.js, parcours-passages.js) -----
// Tracé fictif de 20 km vers le nord, un point tous les 50 m : plat 2 km, +300 m en 3 km, −100 m en 3 km, plat 4 km, +240 m en 1,5 km (16 %), plat 2,5 km,
// −440 m en 4 km. D+ 540 m, D− 540 m.
const SOMMETS = [[0, 500], [2, 500], [5, 800], [8, 700], [12, 700], [13.5, 940], [16, 940], [20, 500]];
const altitude = k => { for (let i = 1; i < SOMMETS.length; i++) if (k <= SOMMETS[i][0] + 1e-9) { const [a, x] = SOMMETS[i - 1], [b, y] = SOMMETS[i]; return x + (y - x) * (k - a) / (b - a); } return 500; };
const TRACE = '<?xml version="1.0"?><gpx version="1.1"><trk><trkseg>' + Array.from({ length: 401 }, (_, i) => i / 20)
  .map(k => '<trkpt lat="' + (45 + k / 111.1949).toFixed(7) + '" lon="4"><ele>' + altitude(k).toFixed(1) + '</ele></trkpt>').join('') + '</trkseg></trk></gpx>';

// Une course à venir sur ce tracé (départ 7 h 30, objectif 02:32:24 : 6 min par km-effort), ravitaillements 5 et 12.
const jeuParcours = (db0, champs) => {
  const { db, id } = jeuObjectif(db0), moi = db.profils[0].id, c = db.courses.find(x => x.id === id(3));
  Object.assign(c, { distance: 20, dplus: 540, dmoins: 540, heure: '07:30:00', objectif: '02:32:24', strategie: null, strategie_course: null, ravitaillements_km: [5, 12], gpx: moi + '/' + c.id + '.gpx' }, champs);
  if (c.gpx) db.fichiers = { ['traces/' + c.gpx]: TRACE };
  db.persister = true; db.ecritures = [];
  return { db, page: 'course.html?id=' + c.id, c };
};

// Page d'une course : « Tout modifier », dans « Modifier la course » (la fiche entière) ; statut : une pastille de la fiche ou de la zone Inscription.
async function toutModifier(p) { await p.click('[data-ob="ajuster"]'); await p.click('[data-ob="modifier"]'); }
const choisirStatut = (p, v) => p.click('.fc-pastilles label:has([value="' + v + '"])');
// Une fonction Supabase rejouée dans Node : son code, avec une base (tables : listes de lignes) et un réseau (fetch) simulés.
// Rend appel(corps) → [statut, réponse], pour l'utilisateur « u1 ». ia(demande) : la réponse de l'IA (messages.create) ; env : les secrets (« x » à défaut).
// plus (facultatif) : { jeton (de la session, envoyé dans Authorization), inconnu (vrai : session refusée), admin (auth.admin), stockage (storage) }, pour « supprimer-compte ».
function rejouer(nom, tables, reseau, ia, env, plus = {}) {
  const code = fs.readFileSync(path.resolve(DOSSIER, '../../supabase/functions/' + nom + '/index.ts'), 'utf8').replace(/^import .*$/gm, '');
  const requete = table => {
    const f = []; let maj = null, neuf = null, efface = false, tri = null, max = Infinity, une = false;
    const q = { select: () => q, update: v => { maj = v; return q; }, insert: v => { neuf = v; return q; }, delete: () => { efface = true; return q; }, eq: (k, v) => { f.push(x => x[k] === v); return q; }, in: (k, l) => { f.push(x => l.includes(x[k])); return q; },
      is: (k, v) => { f.push(x => (x[k] == null ? null : x[k]) === v); return q; }, gte: (k, v) => { f.push(x => x[k] >= v); return q; }, order: (k, o) => { tri = [k, o && o.ascending === false ? -1 : 1]; return q; },
      limit: n => { max = n; return q; }, maybeSingle: () => { une = true; return q; },
      then: (ok, ko) => { if (neuf) { tables[table].push(Object.assign({}, neuf)); return Promise.resolve({ data: null, error: null }).then(ok, ko); } let l = tables[table].filter(x => f.every(g => g(x))); if (maj) l.forEach(x => Object.assign(x, maj)); if (efface) tables[table] = tables[table].filter(x => !l.includes(x)); if (tri) l = l.slice().sort((a, b) => (a[tri[0]] < b[tri[0]] ? -1 : a[tri[0]] > b[tri[0]] ? 1 : 0) * tri[1]);
        l = l.slice(0, max); return Promise.resolve({ data: une ? l[0] || null : l, count: l.length, error: null }).then(ok, ko); } };
    return q;
  };
  // utilisation_ia() (évolution 076) : la part du mois, par usage ; tables.usage_ia est le journal du mois.
  const rpc = async () => ({ data: [...new Set(tables.usage_ia.map(l => l.usage))].map(usage => { const l = tables.usage_ia.filter(x => x.usage === usage && x.compte !== false);
    return { usage, cout: String(l.reduce((t, x) => t + x.cout, 0)), appels: l.length, reprises: 0 }; }), error: null });
  let traiter = null;
  new Function('createClient', 'Deno', 'fetch', 'Anthropic', code)(() => ({ auth: { getUser: async () => ({ data: { user: plus.inconnu ? null : { id: 'u1' } } }), admin: plus.admin }, storage: plus.stockage, from: requete, rpc }), { env: { get: k => (env ? env[k] : 'x') }, serve: f => { traiter = f; } }, reseau, function () { this.beta = { messages: { create: async d => ia(d) } }; });
  return async (corps = {}) => { const r = await traiter(new Request('https://x/', { method: 'POST', headers: plus.jeton ? { Authorization: 'Bearer ' + plus.jeton } : {}, body: JSON.stringify(corps) })); return [r.status, await r.json()]; };
}

module.exports = { demanderPlan, rejouer, toutModifier, choisirStatut, zlib, zip, TRACE, jeuParcours, modifier, ouvrirParcours, volet, ouvrirZone, casesCourse, chromium, fs, path, RACINE, PROJET, AUJOURDHUI, LIB, CAPTURES, TUILE, GPX, boucle, GPX_DEUX, GPX_SEGMENTS, SEULS, LARGEURS, reglagesSite, SANS_CAPTCHA, simulerBase, ouvrir, reglage, actionCalendrier, sansSaut, PARIS, dateTrois, jeuObjectif, ouvrirBloc, repondre, surDialogue, toucher, navigateur, pause, sansInsecable, egal, DOSSIER };
