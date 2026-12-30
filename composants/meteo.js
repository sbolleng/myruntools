// ===== Météo d'une course (Objectif, § 5.4) =====
//
// Un seul composant, à deux places : la carte Prochaine course d'En un coup d'œil (spécification générale, § 5 bis,
// n° 21 à 25) et la fiche de la course, sous « Départ dans » (sans titre ; « Heure par heure » à déplier). Source : Open-Meteo, gratuit, sans clé.
//   mrtMeteo.possible(c)      vrai pour une course à venir, datée au jour, avec ses coordonnées
//   mrtMeteo.html(c, { situer })   la place de la météo (vide si elle n'est pas possible) ; situer : une course sans coordonnées, mais avec un lieu,
//                             a sa place aussi, le temps de les chercher (jamais sur un espace partagé)
//   mrtMeteo.remplir(el, c, { fiche })   lit et dessine : « Prévue » à partir de J-15, sinon « D'habitude » (10 années passées) ; « Au sommet » ;
//                                         rond vers les prévisions détaillées (meteoblue)
//   mrtMeteo.prevue(c)        vrai pour une course à venir, datée au jour, à partir de J-15 (sans ses coordonnées : le tracé donne les lieux)
//   mrtMeteo.passages(points) tableau des ravitaillements (n° 98) : points [{ lat, lon, alt, quand: 'AAAA-MM-JJTHH' } ou null], un seul appel ;
//                             rend pour chacun son HTML (ciel, température, pluie), '' au-delà de l'horizon de la prévision
//   mrtMeteo.villes(q, signal)  Mes outils : cinq villes au plus d'après le début d'un nom : [{ nom: 'Lyon, Rhône, France', lat, lon }]
//   mrtMeteo.moments(v)       Mes outils : [{ cle: 'AAAA-MM-JJTHH', h, demain, temp, rosee }], heure par heure, de l'heure en cours à demain soir, à l'heure de la ville
//   mrtMeteo.releve(c)        la prévision en bref, de J-7 à la course : { le, depart, max, pluie, vent }, null avant, sans position ou en panne
//   mrtMeteo.changement(a, b) ce qui a nettement changé d'un relevé à l'autre, en toutes lettres (« 14° au départ (4° avant) »), '' sinon
//   mrtMeteo.pourIA(c)        la stratégie (§ 3.10) : { releve, contexte } ; contexte : la prévision heure par heure (à partir de J-15), sinon « D'habitude » ;
//                             l'effet de la chaleur est calculé ici, jamais par l'IA ; ni ville, ni coordonnées ; null sans météo
// Style : composants/meteo.css.
(function () {
  const PREVISION = 'https://api.open-meteo.com/v1/forecast', ARCHIVES = 'https://archive-api.open-meteo.com/v1/archive', VILLES = 'https://geocoding-api.open-meteo.com/v1/search';
  const HORIZON = 15; // jours : la prévision commence à J-15
  const QUART = 15 * 60 * 1000; // une prévision est gardée 15 minutes
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = n => String(n).padStart(2, '0');
  const isoDe = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const aujourdhui = () => isoDe(new Date());
  const joursAvant = iso => { const [a, m, j] = iso.split('-').map(Number), d = new Date(); return Math.round((Date.UTC(a, m - 1, j) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); };
  const decaler = (iso, n) => { const [a, m, j] = iso.split('-').map(Number); return isoDe(new Date(a, m - 1, j + n)); };
  const F = () => window.mrtFormat;
  const degres = v => (Math.round(v) < 0 ? '−' + Math.abs(Math.round(v)) : String(Math.round(v))) + '°';
  const kmh = v => Math.round(v) + '\u00a0km/h'; // espaces insécables : « 20 km/h » ne se coupe pas

  // Icônes dessinées (trait fin, couleur du texte), à la place des mots : le nom reste lu par les lecteurs d'écran et au survol.
  const NUAGE = 'M4.5 12h7a2.5 2.5 0 0 0 .3-5A3.5 3.5 0 0 0 5 6.2 2.9 2.9 0 0 0 4.5 12z';
  const NUAGE_HAUT = 'M4.5 9.5h7a2.3 2.3 0 0 0 .2-4.6A3.3 3.3 0 0 0 5.3 4.1 2.7 2.7 0 0 0 4.5 9.5z';
  const TRACES = {
    soleil: 'M11 8a3 3 0 1 1-6 0a3 3 0 1 1 6 0M8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9',
    eclaircies: 'M5.5 1.8v1M2 5.3h1M3 2.8l.7.7M8 2.8l-.7.7M3.8 7a2 2 0 0 1 3.4-2.3' + 'M5.5 13.5h6.2a2.2 2.2 0 0 0 .3-4.4A3.1 3.1 0 0 0 6.2 8.3 2.6 2.6 0 0 0 5.5 13.5z',
    nuage: NUAGE,
    brouillard: 'M3 5.5h10M2 8.5h12M4 11.5h8',
    pluie: NUAGE_HAUT + 'M6 12l-.8 2M9 12l-.8 2M12 12l-.8 2',
    neige: NUAGE_HAUT + 'M6 12.5v.01M9 13.5v.01M12 12.5v.01',
    orage: NUAGE_HAUT + 'M9 10.5l-1.6 2.3h2.2l-1.6 2.2',
    goutte: 'M8 2.2c2.6 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1.4-4 4-7z',
    vent: 'M2 6h8.5a2 2 0 1 0-2-2M2 10h10a2 2 0 1 1-2 2M2 8h5'
  };
  const ico = (nom, titre) => '<svg class="mt-ico" viewBox="0 0 16 16" role="img" aria-label="' + esc(titre) + '"><title>' + esc(titre) + '</title><path d="' + TRACES[nom] +
    '" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Ciel d'après le code météo (WMO) d'Open-Meteo : son icône, son nom en titre.
  const ciel = code => (code == null ? null : code === 0 ? ['soleil', 'Ciel dégagé'] : code <= 2 ? ['eclaircies', 'Peu nuageux'] : code === 3 ? ['nuage', 'Couvert'] : code <= 48 ? ['brouillard', 'Brouillard']
    : code <= 57 ? ['pluie', 'Bruine'] : code <= 67 ? ['pluie', 'Pluie'] : code <= 77 ? ['neige', 'Neige'] : code <= 82 ? ['pluie', 'Averses'] : code <= 86 ? ['neige', 'Averses de neige'] : ['orage', 'Orage']);
  const icoCiel = c => (c ? ico(c[0], c[1]) : '');
  const icoPluie = ico('goutte', 'Pluie'), icoVent = ico('vent', 'Vent');
  // Prévisions détaillées (meteoblue) : la page de la ville quand elle est connue (meteoblue la range sous son numéro GeoNames), sinon celle du point du départ.
  const lienDetail = c => 'https://www.meteoblue.com/fr/meteo/semaine/' + (lireStock('mrt-meteo-ville')[cleVille(c)] ||
    Math.abs(Number(c.latitude)).toFixed(3) + (Number(c.latitude) >= 0 ? 'N' : 'S') + Math.abs(Number(c.longitude)).toFixed(3) + (Number(c.longitude) >= 0 ? 'E' : 'W'));
  const NUAGE_ROND = '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="' + NUAGE + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const FLECHE = '<svg class="mt-fleche" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const rond = c => '<a class="mrt-rond mt-rond" href="' + esc(lienDetail(c)) + '" target="_blank" rel="noopener" aria-label="Prévisions détaillées (meteoblue)" title="Prévisions détaillées (meteoblue)">' + NUAGE_ROND + '</a>';

  const aVenir = c => !!c && c.etat === 'a_venir' && !!c.date && !c.date_approx && c.date >= aujourdhui();
  const possible = c => aVenir(c) && c.latitude != null && c.longitude != null;
  const aSituer = c => aVenir(c) && c.latitude == null && !!String(c.lieu || '').trim() && !!window.mrtLogistique;

  // Heures de la course : de l'heure de départ à la fin de la durée prévue (l'objectif quand c'est un temps) ; sans heure : la journée.
  function heures(c) {
    if (!c.heure) return null;
    const h = Number(String(c.heure).slice(0, 2)), m = Number(String(c.heure).slice(3, 5));
    // Temps visé, lu partout de la même façon (« 02:45:00 », « Sub 02:30:00 », « Sub 2h30 ») : lecture-parcours.js.
    const L = window.mrtLectureParcours, duree = ((L && L.tempsVise(c.objectif)) || 0) / 3600;
    const fin = h + m / 60 + duree, liste = [];
    for (let x = h; x < Math.max(fin, h + 1) && x < 24; x++) liste.push(x);
    return { depart: h, liste };
  }

  // Stockage sur l'appareil : jamais indispensable (navigation privée, stockage plein).
  const lireStock = cle => { try { return JSON.parse(localStorage.getItem(cle) || '{}'); } catch (e) { return {}; } };
  const ecrireStock = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* tant pis : relu la prochaine fois */ } };
  const lireJson = (url, signal) => fetch(url, signal ? { signal } : undefined).then(r => (r.ok ? r.json() : Promise.reject(new Error('Open-Meteo : ' + r.status))));
  const lieu = p => 'latitude=' + p.lat + '&longitude=' + p.lon + (p.alt != null ? '&elevation=' + Math.round(p.alt) : '');

  // ----- La ville du départ chez meteoblue (« le-touquet-paris-plage_france_2999139 »), gardée sur l'appareil -----
  // Le nom saisi, sans son département entre parenthèses ni ce qui suit une virgule ; seule une ville à moins de 20 km du départ convient (homonymes).
  const cleVille = c => [String(c.lieu || '').trim(), c.latitude, c.longitude].join('|');
  const mots = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const loin = (c, v) => Math.hypot(v.latitude - c.latitude, (v.longitude - c.longitude) * Math.cos(c.latitude * Math.PI / 180)) * 111 > 20;
  const cherchees = new Map(); // une seule recherche par ville et par visite
  function ville(c) {
    const nom = String(c.lieu || '').replace(/\([^)]*\)/g, ' ').split(',')[0].trim(), cle = cleVille(c);
    if (!nom || lireStock('mrt-meteo-ville')[cle]) return Promise.resolve(false);
    if (!cherchees.has(cle)) cherchees.set(cle, lireJson(VILLES + '?name=' + encodeURIComponent(nom) + '&count=100&language=fr&format=json').then(r => {
      const v = (r.results || []).find(x => /^PPL/.test(x.feature_code || '') && !loin(c, x));
      if (!v) return false;
      const tout = lireStock('mrt-meteo-ville'); tout[cle] = [mots(v.name), mots(v.country), v.id].filter(Boolean).join('_'); ecrireStock('mrt-meteo-ville', tout);
      return true;
    }));
    return cherchees.get(cle);
  }

  // ----- D'habitude : les 10 dernières années complètes, même date à trois jours près (70 jours), gardé sur l'appareil -----
  const enCours = new Map();
  function habituel(c, point) {
    const h = heures(c), cle = [c.id, c.date, point.lat, point.lon, point.alt == null ? '' : Math.round(point.alt), c.heure || '', h ? h.liste.length : 0].join('|');
    const garde = lireStock('mrt-meteo-hab')[cle];
    if (garde) return Promise.resolve(garde);
    if (enCours.has(cle)) return enCours.get(cle);
    const an = new Date().getFullYear(), md = c.date.slice(4);
    const lectures = [];
    for (let a = an - 10; a < an; a++) {
      const centre = a + md;
      lectures.push(lireJson(ARCHIVES + '?' + lieu(point) + '&start_date=' + decaler(centre, -3) + '&end_date=' + decaler(centre, 3) +
        '&hourly=temperature_2m,precipitation,wind_speed_10m&timezone=auto'));
    }
    const p = Promise.all(lectures).then(rs => {
      const temp = [], vent = [];
      let jours = 0, pluie = 0;
      rs.forEach(r => {
        const H = r.hourly || {}, parJour = {};
        (H.time || []).forEach((t, i) => { const j = t.slice(0, 10), x = Number(t.slice(11, 13)); (parJour[j] = parJour[j] || []).push({ x, t: H.temperature_2m[i], p: H.precipitation[i], v: H.wind_speed_10m[i] }); });
        Object.values(parJour).forEach(l => {
          const dans = h ? l.filter(y => h.liste.includes(y.x)) : l;
          if (!dans.length) return;
          jours++;
          if (dans.reduce((s, y) => s + (y.p || 0), 0) >= 1) pluie++;
          if (h) { const d = l.find(y => y.x === h.depart); if (d) { temp.push(d.t); vent.push(d.v); } }
          else { temp.push(Math.min(...l.map(y => y.t))); temp.push(Math.max(...l.map(y => y.t))); vent.push(l.reduce((s, y) => s + y.v, 0) / l.length); }
        });
      });
      if (!jours || !temp.length) throw new Error('Open-Meteo : archives vides');
      temp.sort((a, b) => a - b);
      const rang = q => temp[Math.floor(q * (temp.length - 1))];
      const r = { min: rang(0.1), max: rang(0.9), pluie: Math.round(pluie / jours * 10), vent: vent.reduce((s, v) => s + v, 0) / vent.length };
      const tout = lireStock('mrt-meteo-hab'); tout[cle] = r; ecrireStock('mrt-meteo-hab', tout);
      return r;
    });
    enCours.set(cle, p);
    p.catch(() => {}).then(() => enCours.delete(cle));
    return p;
  }

  // ----- Prévue : à partir de J-15 ; gardée 15 minutes -----
  const prevues = new Map();
  function prevision(c, point) {
    const h = heures(c), cle = [c.date, point.lat, point.lon, point.alt == null ? '' : Math.round(point.alt), c.heure || '', h ? h.liste.length : 0].join('|');
    const g = prevues.get(cle);
    if (g && Date.now() - g.quand < QUART) return g.promesse;
    const promesse = lireJson(PREVISION + '?' + lieu(point) + '&start_date=' + c.date + '&end_date=' + c.date +
      '&hourly=temperature_2m,apparent_temperature,dew_point_2m,precipitation_probability,weather_code,wind_speed_10m,wind_gusts_10m&timezone=auto').then(r => {
      const H = r.hourly || {}, idx = (H.time || []).map((t, i) => [Number(t.slice(11, 13)), i]);
      const dans = idx.filter(([x]) => !h || h.liste.includes(x)).map(([, i]) => i);
      if (!dans.length) throw new Error('Open-Meteo : prévision vide');
      const dep = h ? (idx.find(([x]) => x === h.depart) || [])[1] : null;
      const vals = k => dans.map(i => H[k][i]).filter(v => v != null);
      return {
        quand: Date.now(),
        ciel: ciel(dep != null ? H.weather_code[dep] : Math.max(...vals('weather_code'))),
        temp: dep != null ? H.temperature_2m[dep] : null, ressenti: dep != null ? H.apparent_temperature[dep] : null,
        min: Math.min(...vals('temperature_2m')), max: Math.max(...vals('temperature_2m')),
        pluie: Math.max(...vals('precipitation_probability')),
        vent: dep != null ? H.wind_speed_10m[dep] : vals('wind_speed_10m').reduce((s, v) => s + v, 0) / dans.length,
        rafales: Math.max(...vals('wind_gusts_10m')),
        // Heure par heure, sur la durée prévue (la journée sans heure de départ).
        heures: dans.map(i => ({ h: Number(H.time[i].slice(11, 13)), ciel: ciel(H.weather_code[i]), temp: H.temperature_2m[i], pluie: H.precipitation_probability[i], vent: H.wind_speed_10m[i],
          ressenti: H.apparent_temperature[i], rosee: (H.dew_point_2m || [])[i], rafales: H.wind_gusts_10m[i] }))
      };
    });
    prevues.set(cle, { quand: Date.now(), promesse });
    promesse.catch(() => prevues.delete(cle));
    return promesse;
  }

  // ----- Pour la stratégie (§ 3.10 et 3.11, n° 118 et 119) -----
  const PROCHE = 7; // jours : la prévision est assez sûre pour revoir la stratégie
  const pointDe = c => ({ lat: Number(c.latitude), lon: Number(c.longitude), alt: null });
  const situee = async c => possible(c) || (aSituer(c) && !!(await window.mrtLogistique.situer(c)));
  const entier = v => (v == null ? null : Math.round(v));
  const enBref = P => ({ le: aujourdhui(), depart: entier(P.temp), max: entier(P.max), pluie: entier(P.pluie), vent: entier(P.vent) });
  async function releve(c) {
    if (!aVenir(c) || joursAvant(c.date) > PROCHE) return null;
    try { return (await situee(c)) ? enBref(await prevision(c, pointDe(c))) : null; } catch (e) { console.warn(e); return null; }
  }
  // Nettement : 5° au départ ou au plus chaud, 40 points de pluie, 20 km/h de vent.
  function changement(a, b) {
    const ecart = (k, seuil) => a[k] != null && b[k] != null && Math.abs(a[k] - b[k]) >= seuil, l = [];
    if (ecart('depart', 5)) l.push(degres(b.depart) + ' au départ (' + degres(a.depart) + ' avant)');
    else if (ecart('max', 5)) l.push(degres(b.max) + ' au plus chaud (' + degres(a.max) + ' avant)');
    if (ecart('pluie', 40)) l.push('pluie\u00a0' + b.pluie + '\u00a0% (' + a.pluie + '\u00a0% avant)');
    if (ecart('vent', 20)) l.push('vent\u00a0' + kmh(b.vent) + ' (' + kmh(a.vent) + ' avant)');
    return l.join(', ');
  }
  const dixieme = v => Math.round(v * 10) / 10;
  async function pourIA(c) {
    if (!aVenir(c) || !(await situee(c).catch(() => false))) return null;
    const n = joursAvant(c.date), h = heures(c), haut = await sommet(c).catch(() => null), sans = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null));
    const P = n <= HORIZON ? await prevision(c, pointDe(c)).catch(() => null) : null;
    if (!P) {
      const H = await habituel(c, pointDe(c)).catch(() => null), S = H && haut ? await habituel(c, haut).catch(() => null) : null;
      const dit = r => ({ temperature_c: Math.round(r.min) + ' à ' + Math.round(r.max), vent_km_h: Math.round(r.vent) });
      return H ? { releve: null, contexte: sans({ source: 'habitude', annees: 10, jours_de_pluie_sur_10: H.pluie, ...dit(H), au_sommet: S ? { altitude_m: haut.alt, ...dit(S) } : null }) } : null;
    }
    const S = haut ? await prevision(c, haut).catch(() => null) : null, l = P.heures;
    // Chaleur : la moyenne sur la durée prévue (0,3 à 0,6 % par degré de trop), et l'heure la plus chaude ; rien sous un demi pour cent.
    const T = window.mrtTempsEstimes, chauds = T ? l.filter(x => x.rosee != null).map(x => Object.assign({ h: x.h }, T.chaleur({ temp: x.temp, rosee: x.rosee }))) : [];
    const moyenne = k => dixieme(chauds.reduce((s, x) => s + x[k], 0) / chauds.length * 100), pic = chauds.reduce((a, b) => (!a || b.indice > a.indice ? b : a), null);
    return { releve: enBref(P), contexte: sans({
      source: 'prévision', jours_avant: n, fiabilite: n > PROCHE ? 'tendance, encore incertaine' : null, periode: h ? 'la durée prévue de la course' : 'toute la journée (heure de départ inconnue)',
      heures: l.map(x => sans({ heure: x.h + ' h', ciel: x.ciel && x.ciel[1], temperature_c: entier(x.temp), ressenti_c: entier(x.ressenti), pluie_pct: entier(x.pluie), vent_km_h: entier(x.vent), rafales_km_h: entier(x.rafales) })),
      au_sommet: S ? { altitude_m: haut.alt, temperature_c: Math.round(S.min) + ' à ' + Math.round(S.max), ressenti_min_c: Math.round(Math.min(...S.heures.map(x => x.ressenti))), vent_max_km_h: Math.round(Math.max(...S.heures.map(x => x.vent))) } : null,
      chaleur: chauds.length && moyenne('a') >= 0.5 ? { ralentissement_pct: { de: moyenne('de'), a: moyenne('a') }, heure_la_plus_chaude: pic.h + ' h', extreme: pic.extreme } : null
    }) };
  }

  // ----- À chaque passage d'une course : plusieurs points en un appel, chacun à son heure ; gardé 15 minutes -----
  function passages(points) {
    const l = points.filter(Boolean), limite = decaler(aujourdhui(), HORIZON), jours = l.map(p => p.quand.slice(0, 10)).filter(j => j <= limite).sort();
    if (!jours.length) return Promise.resolve(points.map(() => ''));
    const rond4 = v => Math.round(v * 1e4) / 1e4, avecAlt = l.every(p => p.alt != null);
    const url = PREVISION + '?latitude=' + l.map(p => rond4(p.lat)).join(',') + '&longitude=' + l.map(p => rond4(p.lon)).join(',') + (avecAlt ? '&elevation=' + l.map(p => Math.round(p.alt)).join(',') : '') +
      '&start_date=' + jours[0] + '&end_date=' + jours[jours.length - 1] + '&hourly=temperature_2m,precipitation_probability,weather_code&timezone=auto';
    const g = prevues.get(url), promesse = g && Date.now() - g.quand < QUART ? g.promesse : lireJson(url).then(r => [].concat(r)); // un seul point : l'objet seul
    if (!g || g.promesse !== promesse) { prevues.set(url, { quand: Date.now(), promesse }); promesse.catch(() => prevues.delete(url)); }
    return promesse.then(r => points.map(p => {
      const H = p && (r[l.indexOf(p)] || {}).hourly, i = H ? (H.time || []).indexOf(p.quand + ':00') : -1;
      if (i < 0 || H.temperature_2m[i] == null) return '';
      const pluie = H.precipitation_probability[i];
      return '<span class="mt-v">' + icoCiel(ciel(H.weather_code[i])) + esc(degres(H.temperature_2m[i])) + '</span>' + (pluie == null ? '' : '<span class="mt-v">' + icoPluie + Math.round(pluie) + '\u00a0%</span>');
    }));
  }

  // ----- Mes outils (allure selon la chaleur) : une ville d'après son nom ; température et point de rosée d'aujourd'hui et de demain -----
  function villes(q, signal) {
    return lireJson(VILLES + '?name=' + encodeURIComponent(q) + '&count=20&language=fr&format=json', signal).then(r => {
      const vus = new Set();
      return (r.results || []).filter(x => /^PPL/.test(x.feature_code || '')).map(x => {
        // Le département distingue deux villes du même nom ; quand il ne dit que le nom de la ville (« Département de Paris »), la région.
        const ou = x.admin2 && !('-' + mots(x.admin2) + '-').includes('-' + mots(x.name) + '-') ? x.admin2 : x.admin1;
        return { nom: [x.name, ou, x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude };
      }).filter(x => !vus.has(x.nom) && vus.add(x.nom)).slice(0, 5);
    });
  }
  function moments(v) {
    const url = PREVISION + '?latitude=' + v.lat + '&longitude=' + v.lon + '&hourly=temperature_2m,dew_point_2m&forecast_days=2&timezone=auto';
    const g = prevues.get(url), promesse = g && Date.now() - g.quand < QUART ? g.promesse : lireJson(url);
    if (!g || g.promesse !== promesse) { prevues.set(url, { quand: Date.now(), promesse }); promesse.catch(() => prevues.delete(url)); }
    return promesse.then(r => {
      const H = r.hourly || {}, ici = new Date(Date.now() + (r.utc_offset_seconds || 0) * 1000).toISOString(); // l'heure de la ville, pas celle de l'appareil
      return (H.time || []).map((t, i) => ({ cle: t.slice(0, 13), h: Number(t.slice(11, 13)), demain: t.slice(0, 10) > ici.slice(0, 10), temp: H.temperature_2m[i], rosee: H.dew_point_2m[i] }))
        .filter(x => x.cle >= ici.slice(0, 13) && x.temp != null && x.rosee != null);
    });
  }

  // ----- Le point le plus haut du tracé (s'il dépasse le départ de 300 m ou plus), lu une fois et gardé sur l'appareil -----
  async function sommet(c) {
    if (!c.gpx || !window.mrtTrace) return null;
    const garde = lireStock('mrt-meteo-sommet');
    if (Object.prototype.hasOwnProperty.call(garde, c.gpx)) return garde[c.gpx];
    const texte = await window.mrtTrace.texteDe(c);
    const piste = texte && window.mrtTrace.lire(texte, Number(c.distance));
    let r = null;
    if (piste) {
      const avec = piste.points.filter(p => p[2] != null);
      if (avec.length) {
        const haut = avec.reduce((a, b) => (b[2] > a[2] ? b : a));
        if (haut[2] - avec[0][2] >= 300) r = { lat: Math.round(haut[0] * 1e4) / 1e4, lon: Math.round(haut[1] * 1e4) / 1e4, alt: Math.round(haut[2]) };
      }
    }
    if (texte) { const tout = lireStock('mrt-meteo-sommet'); tout[c.gpx] = r; ecrireStock('mrt-meteo-sommet', tout); }
    return r;
  }

  // ----- Dessin -----
  const ligne = (lib, html, cls) => '<p class="mt-l' + (cls ? ' ' + cls : '') + '">' + (lib ? '<span class="mt-lib">' + lib + '</span> ' : '') + html + '</p>';
  // Ligne de la tuile : le libellé (colonne commune), puis les valeurs dans leur propre colonne.
  const ligneTuile = (lib, html, cls) => '<p class="mt-l' + (cls ? ' ' + cls : '') + '">' + (lib ? '<span class="mt-lib">' + lib + '</span> ' : '') + '<span class="mt-vals">' + html + '</span></p>';
  const temps = (p, h) => (h ? esc(degres(p.temp)) + (p.ressenti != null && Math.round(p.ressenti) !== Math.round(p.temp) ? ' <span class="mt-disc">(ressenti ' + esc(degres(p.ressenti)) + ')</span>' : '') : esc(degres(p.min) + ' à ' + degres(p.max)));
  const pluieVent = (pluie, vent, rafales) => '<span class="mt-v">' + icoPluie + esc(pluie) + '</span><span class="mt-v">' + icoVent + esc(kmh(vent)) +
    (rafales ? ' <span class="mt-disc">rafales ' + Math.round(rafales) + '</span>' : '') + '</span>';
  const textePrevu = (p, h) => '<span class="mt-v">' + icoCiel(p.ciel) + temps(p, h) + '</span>' + pluieVent(Math.round(p.pluie) + ' %', p.vent, p.rafales > p.vent + 10 ? p.rafales : 0);
  const texteHab = r => '<span class="mt-v">' + esc(degres(r.min) + ' à ' + degres(r.max)) + '</span>' + pluieVent(r.pluie + ' jour' + (r.pluie > 1 ? 's' : '') + ' sur 10', r.vent, 0);
  const texteSommet = (p, r) => (p ? '<span class="mt-v">' + esc(degres(p.temp != null ? p.temp : p.min)) + '</span><span class="mt-v">' + icoVent + esc(kmh(p.vent)) + '</span>'
    : r ? '<span class="mt-v">' + esc(degres(r.min) + ' à ' + degres(r.max)) + '</span>' : '');
  // Seule la tendance (J-15 à J-8) est signalée ; ensuite, la prévision se lit sans mention.
  const tendance = c => { const n = joursAvant(c.date); return n >= 8 ? '<p class="mt-fiab">Tendance à ' + n + ' jours, encore incertaine</p>' : ''; };
  // « Heure par heure » (fiche de la course) : une ligne par heure de la course, repliée.
  const heureParHeure = P => '<details class="mt-heures mrt-deroule"><summary>' + window.mrtIcone.chevron + 'Heure par heure</summary><ul>' +
    P.heures.map(x => '<li><span class="mt-lib">' + esc(F().heure(pad(x.h) + ':00')) + '</span><span class="mt-v">' + icoCiel(x.ciel) + esc(degres(x.temp)) + '</span>' +
      pluieVent(Math.round(x.pluie) + ' %', x.vent, 0) + '</li>').join('') + '</ul></details>';

  const derniers = new Map(); // dernier dessin par course et par place : une page redessinée ne repart pas de rien
  async function remplir(el, c, opts) {
    if (!el) return;
    const fiche = !!(opts && opts.fiche);
    const retirer = () => ((fiche && el.closest('.pc-case')) || el).remove();
    if (!possible(c) && !aSituer(c)) { retirer(); return; }
    // Le lieu fait partie de la clé : un lieu changé ne montre pas la météo de l'ancien, même un instant.
    const cleDessin = c.id + '|' + (c.lieu || '') + (fiche ? '|fiche' : '');
    // Rien à montrer encore : l'attente, à droite du libellé « Météo » (fiche de la course), ou dans le cadre de la tuile (En un coup d'œil).
    if (derniers.has(cleDessin)) el.innerHTML = derniers.get(cleDessin);
    else el.innerHTML = fiche ? window.mrtPatience('Chargement de la météo…') : '<div class="mt-tuile">' + window.mrtPatience('Chargement de la météo…', 'ligne') + '</div>';
    // Lieu sans coordonnées : cherchées d'abord ; introuvables, la place disparaît (pas de trou).
    if (!possible(c) && !(await window.mrtLogistique.situer(c))) { retirer(); return; }
    const h = heures(c), depart = { lat: Number(c.latitude), lon: Number(c.longitude), alt: null };
    el.dataset.course = c.id;
    const avecPrev = joursAvant(c.date) <= HORIZON;
    // Soit la prévision (à partir de J-15), soit « D'habitude » : les archives ne servent qu'avant, ou si la prévision manque.
    const [prev, haut] = await Promise.allSettled([avecPrev ? prevision(c, depart) : Promise.resolve(null), sommet(c).catch(() => null)]);
    const P = prev.status === 'fulfilled' ? prev.value : null;
    const hab = P ? null : await habituel(c, depart).catch(() => null);
    const pointHaut = haut.status === 'fulfilled' ? haut.value : null;
    let sHaut = null;
    if (pointHaut) sHaut = await (P ? prevision(c, pointHaut) : habituel(c, pointHaut)).catch(() => null);
    if (!el.isConnected || el.dataset.course !== c.id) return;
    const erreur = (avecPrev && !P) || (!P && !hab);
    // La ligne principale : soit « Prévue », soit « D'habitude » ; « Au sommet » toujours dessous.
    // Carte d'En un coup d'œil : la prévision sans son libellé (l'icône du ciel suffit).
    const principale = (P ? ligne(fiche ? 'Prévue' : '', textePrevu(P, h)) : '') + (!P && hab ? ligne('D\'habitude', texteHab(hab)) : '');
    const ligneSommet = pointHaut && sHaut ? ligne('Au sommet (' + esc(F().nombre(pointHaut.alt)) + ' m)', P ? texteSommet(sHaut, null) : texteSommet(null, sHaut), 'mt-sommet') : '';
    const notes = (P ? tendance(c) : '') + (erreur ? '<p class="mt-fiab">Météo indisponible pour l\'instant</p>' : '');
    const ouvert = !!el.querySelector('.mt-heures[open]');
    // Sans titre, aux deux places (l'heure de départ est sur la ligne de la date, juste au-dessus) ; le rond des prévisions détaillées à droite.
    // Fiche de la course : « Au sommet » juste sous la ligne principale, puis la tendance ; « Heure par heure » en dernier.
    const html = fiche
      ? '<div class="mt-flex"><div class="mt-lignes">' + principale + ligneSommet + notes + '</div>' + rond(c) + '</div>' + (P && P.heures && P.heures.length > 1 ? heureParHeure(P) : '')
      // Carte d'En un coup d'œil (à partir de J-15) : une tuile, toute entière lien vers les prévisions détaillées ; le ciel et la température
      // en grand. Les libellés dans une colonne commune, les valeurs alignées sur un même bord (design, § 9) ; la prévision n'a pas de libellé.
      : '<a class="mt-tuile" href="' + esc(lienDetail(c)) + '" target="_blank" rel="noopener" title="Prévisions détaillées (meteoblue)"><span class="mt-lignes mt-cols">' +
        (P ? ligneTuile('', '<span class="mt-v mt-ciel">' + icoCiel(P.ciel) + '<b>' + esc(degres(h ? P.temp : P.max)) + '</b></span>' +
          (h && P.ressenti != null && Math.round(P.ressenti) !== Math.round(P.temp) ? '<span class="mt-v mt-disc">ressenti ' + esc(degres(P.ressenti)) + '</span>' : '') +
          pluieVent(Math.round(P.pluie) + '\u00a0%', P.vent, P.rafales > P.vent + 10 ? P.rafales : 0), 'mt-grand') : hab ? ligneTuile('D\'habitude', texteHab(hab)) : '') +
        (pointHaut && sHaut ? ligneTuile('Au sommet <small>' + esc(F().nombre(pointHaut.alt)) + '\u00a0m</small>', P ? texteSommet(sHaut, null) : texteSommet(null, sHaut), 'mt-sommet') : '') +
        notes + '</span>' + FLECHE + '</a>';
    el.innerHTML = html;
    if (ouvert && el.querySelector('.mt-heures')) el.querySelector('.mt-heures').open = true;
    derniers.set(cleDessin, html);
    // La ville chez meteoblue, sans retenir l'affichage : le lien la prend dès qu'elle est trouvée ; sinon il garde le point du départ.
    ville(c).then(ok => { if (ok) el.querySelectorAll('a[href*="meteoblue.com"]').forEach(a => { a.href = lienDetail(c); }); }).catch(() => {});
  }

  window.mrtMeteo = {
    possible,
    prevue: c => aVenir(c) && joursAvant(c.date) <= HORIZON,
    passages, villes, moments, releve, changement, pourIA, degres,
    html: (c, opts) => (possible(c) || (opts && opts.situer && aSituer(c)) ? '<div class="mt-meteo" data-course="' + esc(c.id) + '"></div>' : ''),
    remplir
  };
})();
