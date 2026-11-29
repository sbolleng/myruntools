// ===== Météo d'une course (Objectif, § 5.4) =====
//
// Un seul composant, à deux places : la carte Prochaine course d'En un coup d'œil (spécification générale, § 5 bis,
// n° 21 à 25) et la fiche de la course, sous « Départ dans » (sans titre ; « Heure par heure » à déplier). Source : Open-Meteo, gratuit, sans clé.
//   mrtMeteo.possible(c)      vrai pour une course à venir, datée au jour, avec ses coordonnées
//   mrtMeteo.html(c)          la place de la météo (vide si elle n'est pas possible)
//   mrtMeteo.remplir(el, c, { fiche })   lit et dessine : « D'habitude » (10 années passées), « Prévue » à partir de J-15, « Au sommet »
// Style : composants/meteo.css.
(function () {
  const PREVISION = 'https://api.open-meteo.com/v1/forecast', ARCHIVES = 'https://archive-api.open-meteo.com/v1/archive';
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

  // Ciel en un mot, d'après le code météo (WMO) d'Open-Meteo.
  const ciel = code => (code == null ? '' : code === 0 ? 'Ciel dégagé' : code <= 2 ? 'Peu nuageux' : code === 3 ? 'Couvert' : code <= 48 ? 'Brouillard' : code <= 57 ? 'Bruine'
    : code <= 67 ? 'Pluie' : code <= 77 ? 'Neige' : code <= 82 ? 'Averses' : code <= 86 ? 'Averses de neige' : 'Orage');

  const possible = c => !!c && c.etat === 'a_venir' && !!c.date && !c.date_approx && c.latitude != null && c.longitude != null && c.date >= aujourdhui();

  // Heures de la course : de l'heure de départ à la fin de la durée prévue (l'objectif quand c'est un temps) ; sans heure : la journée.
  function heures(c) {
    if (!c.heure) return null;
    const h = Number(String(c.heure).slice(0, 2)), m = Number(String(c.heure).slice(3, 5));
    const o = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(String(c.objectif || '').trim());
    const duree = o ? Number(o[1]) + Number(o[2]) / 60 + Number(o[3]) / 3600 : 0;
    const fin = h + m / 60 + duree, liste = [];
    for (let x = h; x < Math.max(fin, h + 1) && x < 24; x++) liste.push(x);
    return { depart: h, liste };
  }

  // Stockage sur l'appareil : jamais indispensable (navigation privée, stockage plein).
  const lireStock = cle => { try { return JSON.parse(localStorage.getItem(cle) || '{}'); } catch (e) { return {}; } };
  const ecrireStock = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* tant pis : relu la prochaine fois */ } };
  const lireJson = url => fetch(url).then(r => (r.ok ? r.json() : Promise.reject(new Error('Open-Meteo : ' + r.status))));
  const lieu = p => 'latitude=' + p.lat + '&longitude=' + p.lon + (p.alt != null ? '&elevation=' + Math.round(p.alt) : '');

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
      '&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m,wind_gusts_10m&timezone=auto').then(r => {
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
        heures: dans.map(i => ({ h: Number(H.time[i].slice(11, 13)), ciel: ciel(H.weather_code[i]), temp: H.temperature_2m[i], pluie: H.precipitation_probability[i], vent: H.wind_speed_10m[i] }))
      };
    });
    prevues.set(cle, { quand: Date.now(), promesse });
    promesse.catch(() => prevues.delete(cle));
    return promesse;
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
  const ligne = (lib, txt, classe) => '<p class="mt-l' + (classe ? ' ' + classe : '') + '"><span class="mt-lib">' + lib + '</span> <span>' + txt + '</span></p>';
  const textePrevu = (p, h) => [p.ciel, h ? degres(p.temp) + (p.ressenti != null && Math.round(p.ressenti) !== Math.round(p.temp) ? ' (ressenti ' + degres(p.ressenti) + ')' : '') : degres(p.min) + ' à ' + degres(p.max),
    'pluie ' + Math.round(p.pluie) + '\u00a0%', 'vent ' + kmh(p.vent) + (p.rafales > p.vent + 10 ? ', rafales\u00a0' + Math.round(p.rafales) : '')].filter(Boolean).map(esc).join(' · ');
  const texteHab = r => esc('le plus souvent ' + degres(r.min) + ' à ' + degres(r.max)) + ' · pluie ' + r.pluie + ' jour' + (r.pluie > 1 ? 's' : '') + ' sur 10 · vent ' + esc(kmh(r.vent));
  const texteSommet = (p, r) => (p ? esc(degres(p.temp != null ? p.temp : p.min) + ' · vent ' + kmh(p.vent)) : r ? esc('le plus souvent ' + degres(r.min) + ' à ' + degres(r.max)) : '');
  function fiabilite(c, p) {
    const n = joursAvant(c.date), q = new Date(p.quand), heure = F().heure(pad(q.getHours()) + ':' + pad(q.getMinutes()));
    if (n >= 8) return 'Tendance à ' + n + ' jours, encore incertaine';
    if (n >= 2) return 'Prévision du ' + F().date(isoDe(q), { semaine: true, annee: false }) + ' à ' + heure;
    return 'Mise à jour à ' + heure;
  }

  // « Heure par heure » (fiche de la course) : une ligne par heure de la course, repliée.
  const heureParHeure = P => '<details class="mt-heures mrt-deroule"><summary>' + window.mrtIcone.chevron + 'Heure par heure</summary><ul>' +
    P.heures.map(x => '<li><span class="mt-lib">' + esc(F().heure(pad(x.h) + ':00')) + '</span> ' + esc([x.ciel, degres(x.temp), 'pluie ' + Math.round(x.pluie) + '\u00a0%', 'vent ' + kmh(x.vent)].join(' · ')) + '</li>').join('') + '</ul></details>';

  const derniers = new Map(); // dernier dessin par course et par place : une page redessinée ne repart pas de rien
  async function remplir(el, c, opts) {
    if (!el || !possible(c)) { if (el) el.remove(); return; }
    const fiche = !!(opts && opts.fiche), cleDessin = c.id + (fiche ? '|fiche' : '');
    if (derniers.has(cleDessin)) el.innerHTML = derniers.get(cleDessin);
    const h = heures(c), depart = { lat: Number(c.latitude), lon: Number(c.longitude), alt: null };
    // Dans la fiche, l'heure de départ est sur la ligne du dessus : pas de titre.
    const titre = fiche ? '' : '<p class="mt-titre">' + (h ? 'Météo au départ · ' + esc(F().heure(String(c.heure).slice(0, 5))) : 'Météo du jour') + '</p>';
    el.dataset.course = c.id;
    const avecPrev = joursAvant(c.date) <= HORIZON;
    const [hab, prev, haut] = await Promise.allSettled([habituel(c, depart), avecPrev ? prevision(c, depart) : Promise.resolve(null), sommet(c).catch(() => null)]);
    const pointHaut = haut.status === 'fulfilled' ? haut.value : null;
    let habHaut = null, prevHaut = null;
    if (pointHaut) {
      const r = await Promise.allSettled([avecPrev ? prevision(c, pointHaut) : Promise.resolve(null), avecPrev ? Promise.resolve(null) : habituel(c, pointHaut)]);
      prevHaut = r[0].status === 'fulfilled' ? r[0].value : null; habHaut = r[1].status === 'fulfilled' ? r[1].value : null;
    }
    if (!el.isConnected || el.dataset.course !== c.id) return;
    const H = hab.status === 'fulfilled' ? hab.value : null, P = prev.status === 'fulfilled' ? prev.value : null;
    const erreur = (avecPrev && !P) || (!avecPrev && !H);
    const ouvert = !!el.querySelector('.mt-heures[open]');
    const html = titre +
      (P ? ligne('Prévue', textePrevu(P, h)) : '') +
      (pointHaut && (prevHaut || habHaut) ? ligne('Au sommet (' + esc(F().nombre(pointHaut.alt)) + ' m)', texteSommet(prevHaut, habHaut)) : '') +
      (H ? ligne('D\'habitude', texteHab(H)) : '') +
      (P ? '<p class="mt-fiab">' + esc(fiabilite(c, P)) + '</p>' : '') +
      (fiche && P && P.heures && P.heures.length > 1 ? heureParHeure(P) : '') +
      (erreur ? '<p class="mt-fiab">Météo indisponible pour l\'instant</p>' : '');
    el.innerHTML = html;
    if (ouvert && el.querySelector('.mt-heures')) el.querySelector('.mt-heures').open = true;
    derniers.set(cleDessin, html);
  }

  window.mrtMeteo = {
    possible,
    html: c => (possible(c) ? '<div class="mt-meteo" data-course="' + esc(c.id) + '"></div>' : ''),
    remplir
  };
})();
