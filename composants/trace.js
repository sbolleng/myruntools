// ===== Tracé GPX d'une course : import, carte, profil altimétrique, téléchargement =====
//
// Décrit par docs/module-objectif-specification.md (§ 3.4, n° 25 à 28 et 32) ; style : composants/trace.css.
// Le fichier est rangé dans le stockage Supabase (espace privé « traces », supabase/evolutions/016-traces-gpx.sql) :
// traces/<utilisateur>/<course>.gpx ; la course garde le chemin dans courses.gpx.
//   mrtTrace.verifier(fichier)        → Promise<{ pistes: [{ nom, km, texte }] } | { erreur }> : extension, taille (5 Mo),
//                                       contenu lisible ; un élément par tracé du fichier (texte : le fichier réduit à ce tracé)
//   mrtTrace.choisir(zone, pistes, km) → Promise<piste|null> : plusieurs tracés, l'utilisateur garde le sien
//   mrtTrace.ranger(course, texte)    → Promise<erreur|null> : envoie le fichier, note son chemin dans la course et y remet à jour
//                                       distance, D+ et D− d'après le tracé (sauf ranger(course, texte, { chiffres: false }))
//   mrtTrace.retirer(course)          → Promise<erreur|null> : efface le fichier et le chemin
//   mrtTrace.telecharger(course)      télécharge le fichier (nom : celui de la course), ses ravitaillements ajoutés en points d'intérêt
//   mrtTrace.dessiner(el, course, pret, options)  carte (Leaflet, fond OpenTopoMap) et profil dans el ; une seule fois par élément ; pret({ trace, montrer })
//                                     dès que le tracé est lu : montrer(a, b) met en valeur le tronçon du km a au km b (carte et profil), montrer() montre tout ;
//                                     ravitos({ ravitaillements_km, ravitaillements_details }) les replace ; poser(fn) : le profil sert à placer (n° 93),
//                                     fn(km) rend le mot à montrer, poser(null) arrête ; rend false sans profil ; options : { texte } un tracé pas encore rangé, { telecharger: false } sans « GPX »
//   mrtTrace.lieu(trace, km)          → { lat, lon, alt } au km (alt null sans altitudes)
//   mrtTrace.chiffres(trace)          → { distance, dplus, dmoins } : km (une décimale), D+ et D− en m (variations de plus de 3 m)
//   mrtTrace.entre(trace, a, b)       → { dplus, dmoins } en m du km a au km b (mêmes règles ; la somme des tronçons fait le total), null sans altitudes
//   mrtTrace.raide(trace)             → { de, a, pente } : les 500 m qui montent le plus (altitude lissée, pente moyenne en %), null sans altitudes
//   mrtTrace.pentes(trace)            → [{ de, a, cran }] : les zones de 8 à 15 % (1) et de plus de 15 % (2), en montée ou en descente
//   mrtTrace.pente(trace, km)         → { alt, pente } : altitude lissée (m) et pente (%) sur 100 m centrés au kilomètre km
//   mrtTrace.miniature(course)        → Promise<svg|null> : le tracé seul, en un trait (couleur du texte), filigrane de la carte d'une étape ; null sans tracé
//   mrtTrace.lire(texte, km)          → { nom, points: [[lat, lon, alt|null, km, saut]], segments, km } : le tracé (le plus proche de km
//                                       s'il y en a plusieurs) ou null
(function () {
  const ESPACE = 'traces';
  const MAX = 5 * 1024 * 1024;
  const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  const nombre = n => nf.format(n).replace(/[  ]/g, ' ');
  const FLECHE_BAS = '<svg class="tr-ico" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.5v6.5M3 5.5L6 8.5l3-3M2 10.5h8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const stockage = () => window.mrtSupabase.storage.from(ESPACE);

  // Un fichier peut contenir plusieurs tracés (<trk>, sinon <rte>), par exemple toutes les distances d'une épreuve ;
  // un tracé peut être coupé en segments (<trkseg>) : la distance ne compte pas le saut d'un segment au suivant.
  const rad = x => x * Math.PI / 180;
  function piste(nom, segs) {
    const points = [], segments = [];
    let km = 0;
    segs.forEach(pts => {
      const seg = [];
      pts.forEach(p => {
        const lat = parseFloat(p.getAttribute('lat')), lon = parseFloat(p.getAttribute('lon'));
        if (!isFinite(lat) || !isFinite(lon)) return;
        const e = p.getElementsByTagName('ele')[0], alt = e ? parseFloat(e.textContent) : NaN;
        const q = seg.length ? points[points.length - 1] : null;
        if (q) {
          const dLat = rad(lat - q[0]), dLon = rad(lon - q[1]);
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(q[0])) * Math.cos(rad(lat)) * Math.sin(dLon / 2) ** 2;
          km += 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        }
        points.push([lat, lon, isFinite(alt) ? alt : null, km, !seg.length && points.length > 0]);
        seg.push([lat, lon]);
      });
      if (seg.length) segments.push(seg);
    });
    return points.length >= 2 ? { nom, points, segments, km } : null;
  }
  const enfants = (el, tag) => [...el.getElementsByTagName(tag)];
  function analyser(texte) {
    let doc;
    try { doc = new DOMParser().parseFromString(texte, 'application/xml'); } catch (e) { return null; }
    if (!doc || doc.getElementsByTagName('parsererror').length) return null;
    const nomDe = (el, i) => { const n = [...el.children].find(x => x.localName === 'name'); return (n && n.textContent.trim()) || 'Tracé ' + (i + 1); };
    const trk = enfants(doc, 'trk'), rte = enfants(doc, 'rte');
    let pistes = trk.map((t, i) => Object.assign(piste(nomDe(t, i), enfants(t, 'trkseg').map(sg => enfants(sg, 'trkpt'))) || {}, { el: t }));
    let tag = 'trk';
    if (!pistes.some(x => x.points)) { pistes = rte.map((r, i) => Object.assign(piste(nomDe(r, i), [enfants(r, 'rtept')]) || {}, { el: r })); tag = 'rte'; }
    pistes = pistes.filter(x => x.points);
    return pistes.length ? { doc, pistes, tag } : null;
  }
  // Tracé à montrer : le seul, ou celui dont la longueur est la plus proche de la distance de la course.
  const proche = (pistes, km) => (km > 0 ? pistes.slice().sort((a, b) => Math.abs(a.km - km) - Math.abs(b.km - km))[0] : pistes[0]);
  function lire(texte, km) {
    const a = analyser(texte);
    return a ? proche(a.pistes, km) : null;
  }
  // Fichier réduit à un seul tracé (les autres tracés retirés ; points d'intérêt gardés).
  function seul(a, i) {
    a.pistes.forEach((x, k) => { if (k !== i) x.el.remove(); });
    return new XMLSerializer().serializeToString(a.doc);
  }

  // Rend { pistes: [{ nom, km, texte }] } (texte : le fichier réduit à ce tracé) ou { erreur }.
  async function verifier(f) {
    if (!f) return { erreur: 'Aucun fichier.' };
    if (!/\.gpx$/i.test(f.name)) return { erreur: 'Fichier .gpx attendu.' };
    if (f.size > MAX) return { erreur: 'Fichier trop lourd : 5 Mo au plus.' };
    const texte = await f.text();
    const a = analyser(texte);
    if (!a) return { erreur: 'Tracé illisible : le fichier ne contient pas de points.' };
    if (a.pistes.length === 1) return { pistes: [{ nom: a.pistes[0].nom, km: a.pistes[0].km, texte }] };
    return { pistes: a.pistes.map((x, i) => ({ nom: x.nom, km: x.km, texte: seul(analyser(texte), i) })) };
  }

  // Plusieurs tracés : un bouton par tracé (nom et longueur), le plus proche de la distance de la course en premier.
  // Rend le tracé choisi, ou null (la croix).
  function choisir(zone, pistes, km) {
    const ordre = km > 0 ? pistes.slice().sort((a, b) => Math.abs(a.km - km) - Math.abs(b.km - km)) : pistes;
    return new Promise(ok => {
      // Encart : la petite croix en haut à droite, comme « Remplir depuis la page de la course » (audit, lot 2c).
      zone.innerHTML = '<div class="tr-choix-tete"><p class="tr-choix-titre">Ce fichier contient ' + pistes.length + ' tracés : lequel garder ?</p>' +
        '<button type="button" class="mrt-rond is-petit is-fermer" data-piste="annuler" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div><div class="tr-choix">' +
        ordre.map((x, i) => '<button type="button" class="mrt-btn" data-piste="' + i + '">' + esc(x.nom) + ' · ' + nombre(x.km) + ' km</button>').join('') + '</div>';
      zone.hidden = false;
      zone.querySelectorAll('[data-piste]').forEach(b => b.addEventListener('click', () => {
        const v = b.dataset.piste;
        zone.innerHTML = '';
        ok(v === 'annuler' ? null : ordre[Number(v)]);
      }));
    });
  }

  // Dossier du propriétaire : celui de la course, ou l'utilisateur connecté (course qui vient d'être créée).
  async function chemin(c) {
    let u = c.utilisateur;
    if (!u) { const s = await window.mrtSupabase.auth.getSession(); u = s.data.session && s.data.session.user.id; }
    return u + '/' + c.id + '.gpx';
  }

  const memoire = new Map(); // chemin → texte du fichier, déjà lu
  // texte : le fichier GPX, réduit à un seul tracé (verifier, choisir).
  // Sauf opts.chiffres === false, la distance, le D+ et le D− de la course sont remis à jour d'après le tracé (n° 51).
  async function ranger(c, texte, opts) {
    const p = await chemin(c);
    const r = await stockage().upload(p, new Blob([texte], { type: 'application/gpx+xml' }), { upsert: true, contentType: 'application/gpx+xml' });
    if (r.error) { console.warn(r.error); return 'Envoi du GPX impossible pour l\'instant.'; }
    const maj = { gpx: p };
    if (!opts || opts.chiffres !== false) {
      const t = lire(texte, Number(c.distance)), ch = t && chiffres(t);
      if (ch) { maj.distance = ch.distance; if (ch.dplus != null) { maj.dplus = ch.dplus; maj.dmoins = ch.dmoins; } }
    }
    const m = await window.mrtSupabase.from('courses').update(maj).eq('id', c.id);
    if (m.error) { console.warn(m.error); return 'GPX envoyé, mais pas noté dans la course.'; }
    memoire.set(p, texte);
    return null;
  }
  async function retirer(c) {
    if (!c.gpx) return null;
    const r = await stockage().remove([c.gpx]);
    if (r.error) console.warn(r.error);
    const m = await window.mrtSupabase.from('courses').update({ gpx: null }).eq('id', c.id);
    if (m.error) { console.warn(m.error); return 'Suppression du GPX impossible pour l\'instant.'; }
    memoire.delete(c.gpx);
    return null;
  }
  // Lu une seule fois, même demandé par deux endroits à la fois (la carte et la météo des passages).
  const enLecture = new Map();
  function texteDe(c) {
    if (memoire.has(c.gpx)) return Promise.resolve(memoire.get(c.gpx));
    if (!enLecture.has(c.gpx)) enLecture.set(c.gpx, telechargerTexte(c).finally(() => enLecture.delete(c.gpx)));
    return enLecture.get(c.gpx);
  }
  async function telechargerTexte(c) {
    const r = await stockage().download(c.gpx);
    if (r.error || !r.data) { if (r.error) console.warn(r.error); return null; }
    const t = await r.data.text();
    if (!memoire.has(c.gpx)) memoire.set(c.gpx, t); // un tracé rangé entre-temps l'emporte
    return memoire.get(c.gpx);
  }
  const nomFichier = c => (window.mrtNomCourse ? window.mrtNomCourse(c) : c.course).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.gpx';
  // Le fichier avec un point d'intérêt (<wpt>) par ravitaillement, avant les tracés (ordre voulu par le format GPX) ; le reste du fichier n'est pas
  // touché. Un point du même nom déjà là, à moins de 100 m, n'est pas doublé (fichier téléchargé ici puis réimporté).
  function avecRavitos(texte, c) {
    const a = analyser(texte), t = a && proche(a.pistes, Number(c.distance)), tete = texte.search(/<(?:trk|rte)\b/);
    const kms = t && tete >= 0 && Array.isArray(c.ravitaillements_km) ? c.ravitaillements_km.map(Number).filter(k => k > 0 && k < t.km) : [];
    if (!kms.length) return texte;
    const deja = enfants(a.doc, 'wpt').map(w => ({ nom: ((enfants(w, 'name')[0] || {}).textContent || '').trim(), lat: Number(w.getAttribute('lat')), lon: Number(w.getAttribute('lon')) }));
    const points = kms.map((k, i) => {
      const { lat, lon, alt } = lieu(t, k), nom = nomRavito(c, k, i), d = window.mrtLectureParcours && window.mrtLectureParcours.detail(c, k);
      if (deja.some(w => esc(w.nom) === nom && Math.hypot(w.lat - lat, (w.lon - lon) * Math.cos(lat * Math.PI / 180)) * 111195 < 100)) return '';
      return '<wpt lat="' + lat.toFixed(6) + '" lon="' + lon.toFixed(6) + '">' + (alt == null ? '' : '<ele>' + Math.round(alt) + '</ele>') +
        '<name>' + nom + '</name><desc>' + ['km ' + nombre(k)].concat(d ? d.services : []).join(' · ') + '</desc></wpt>\n';
    }).join('');
    const r = texte.slice(0, tete) + points + texte.slice(tete);
    return analyser(r) ? r : texte; // au moindre doute, le fichier d'origine
  }
  async function telecharger(c) {
    const brut = await texteDe(c), t = brut == null ? null : avecRavitos(brut, c);
    if (t == null) { window.mrtConfirmer({ texte: 'Téléchargement impossible pour l\'instant.', action: 'Fermer', seul: true }); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([t], { type: 'application/gpx+xml' }));
    a.download = nomFichier(c);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Leaflet : chargé une seule fois, à la première carte.
  let chargement = null;
  function leaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (!chargement) {
      chargement = new Promise((ok, ko) => {
        const css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = LEAFLET + 'leaflet.min.css';
        document.head.appendChild(css);
        const s = document.createElement('script');
        s.src = LEAFLET + 'leaflet.min.js';
        s.onload = () => ok(window.L);
        s.onerror = () => { chargement = null; ko(new Error('Leaflet')); };
        document.head.appendChild(s);
      });
    }
    return chargement;
  }

  // Chiffres du tracé : distance (km, une décimale), D+ et D− (m). Le GPS bouge de quelques mètres sans que le sol change :
  // une variation ne compte qu'une fois qu'elle dépasse 3 m depuis le dernier sommet ou creux.
  const SEUIL = 3;
  // D+ et D− cumulés à chaque point qui a une altitude : [[km, D+, D−], …].
  function cumuls(t) {
    if (t.__cumuls) return t.__cumuls;
    const pts = t.points.filter(p => p[2] != null);
    let dp = 0, dm = 0, haut = null, ref = pts.length ? pts[0][2] : 0;
    t.__cumuls = pts.map(p => {
      const a = p[2];
      if (haut === null) { if (a - ref >= SEUIL) { haut = true; dp += a - ref; ref = a; } else if (ref - a >= SEUIL) { haut = false; dm += ref - a; ref = a; } }
      else if (haut) { if (a > ref) { dp += a - ref; ref = a; } else if (ref - a >= SEUIL) { haut = false; dm += ref - a; ref = a; } }
      else if (a < ref) { dm += ref - a; ref = a; } else if (a - ref >= SEUIL) { haut = true; dp += a - ref; ref = a; }
      return [p[3], dp, dm];
    });
    return t.__cumuls;
  }
  function chiffres(t) {
    const c = cumuls(t), fin = c[c.length - 1];
    return { distance: Math.round(t.km * 10) / 10, dplus: fin ? Math.round(fin[1]) : null, dmoins: fin ? Math.round(fin[2]) : null };
  }
  // D+ et D− du km a au km b.
  function entre(t, a, b) {
    const c = cumuls(t);
    if (c.length < 2) return null;
    const au = km => {
      let lo = 0, hi = c.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m][0] <= km) lo = m; else hi = m; }
      const d = c[hi][0] - c[lo][0], f = d > 0 ? Math.min(1, Math.max(0, (km - c[lo][0]) / d)) : 0;
      return [1, 2].map(i => c[lo][i] + (c[hi][i] - c[lo][i]) * f);
    };
    const x = au(a), y = au(b);
    return { dplus: y[0] - x[0], dmoins: y[1] - x[1] };
  }

  // Altitude lissée tous les 10 m (moyenne sur 50 m) : le GPS est bruité, une pente lue point par point serait absurde.
  const PAS = 0.01;
  function lisse(t) {
    if (t.__lisse) return t.__lisse;
    const pts = t.points.filter(p => p[2] != null), n = Math.max(2, Math.round(t.km / PAS) + 1), brut = [];
    let j = 0;
    for (let i = 0; i < n; i++) {
      const k = Math.min(i * PAS, t.km);
      while (j < pts.length - 2 && pts[j + 1][3] < k) j++;
      const a = pts[j], b = pts[j + 1], d = b[3] - a[3];
      brut.push(d > 0 ? a[2] + (b[2] - a[2]) * Math.min(1, Math.max(0, (k - a[3]) / d)) : a[2]);
    }
    t.__lisse = brut.map((v, i) => { let s = 0, c = 0; for (let m = Math.max(0, i - 2); m <= Math.min(n - 1, i + 2); m++) { s += brut[m]; c++; } return s / c; });
    return t.__lisse;
  }
  // Altitude et pente (%) au kilomètre km : pente sur 100 m centrés (moins aux extrémités du tracé).
  function pente(t, km) {
    const alt = lisse(t), n = alt.length, i = Math.min(n - 1, Math.max(0, Math.round(km / PAS)));
    const a = Math.max(0, i - 5), b = Math.min(n - 1, i + 5);
    return { alt: alt[i], pente: b > a ? (alt[b] - alt[a]) / ((b - a) * PAS * 1000) * 100 : 0 };
  }
  // Les 500 m qui montent le plus.
  function raide(t) {
    if (cumuls(t).length < 2) return null;
    const alt = lisse(t), n = Math.round(0.5 / PAS);
    let m = null;
    for (let i = 0; i + n < alt.length; i++) { const d = alt[i + n] - alt[i]; if (!m || d > m.d + 1e-6) m = { i, d }; }
    return m ? { de: m.i * PAS, a: (m.i + n) * PAS, pente: m.d / 5 } : null;
  }
  // Position (lat, lon) au kilomètre km.
  function position(t, km) {
    const P = t.points;
    let lo = 0, hi = P.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m][3] <= km) lo = m; else hi = m; }
    const d = P[hi][3] - P[lo][3], f = d > 0 ? Math.min(1, Math.max(0, (km - P[lo][3]) / d)) : 0;
    return [P[lo][0] + (P[hi][0] - P[lo][0]) * f, P[lo][1] + (P[hi][1] - P[lo][1]) * f];
  }
  // Le même point, avec son altitude (la plus proche du tracé ; null sans altitudes) : { lat, lon, alt }.
  const lieu = (t, km) => { const [lat, lon] = position(t, km); return { lat, lon, alt: t.points.reduce((m, p) => (Math.abs(p[3] - km) < Math.abs(m[3] - km) ? p : m))[2] }; };
  // Le tracé du km a au km b, en segments [[lat, lon], …] (un saut entre deux segments du fichier n'est pas relié).
  function portion(t, a, b) {
    const segs = [[position(t, a)]];
    t.points.forEach(p => { if (p[3] > a && p[3] < b) { if (p[4]) segs.push([]); segs[segs.length - 1].push([p[0], p[1]]); } });
    segs[segs.length - 1].push(position(t, b));
    return segs;
  }
  // Lignes horizontales : un pas rond (10, 20, 50, 100, 200, 500, 1 000 m) qui donne trois à six lignes au plus.
  function lignes(min, max) {
    const pas = [10, 20, 50, 100, 200, 500, 1000, 2000].find(x => (max - min) / x <= 5) || 5000, r = [];
    for (let v = (Math.floor(min / pas) + 1) * pas; v < max; v += pas) r.push(v);
    return { pas, valeurs: r };
  }
  // Pente en trois crans (n° 84), en montée comme en descente : moins de 8 %, 8 à 15 %, plus de 15 %. Lue tous les 50 m sur une fenêtre d'un
  // centième du parcours (200 à 500 m) ; les bouts plus courts que la fenêtre sont réunis, à leur cran moyen ; un bout court isolé rejoint le précédent : des zones, pas un code-barres.
  // Rend [{ de, a, cran }], sans les zones du premier cran.
  const CRANS = [8, 15];
  function pentes(t) {
    const alt = lisse(t), fin = alt.length - 1, f = Math.round(Math.min(0.5, Math.max(0.2, t.km / 100)) / PAS), r = [];
    const joindre = (de, a, cran) => { const d = r[r.length - 1]; if (d && d.cran === cran) d.a = a; else r.push({ de, a, cran }); };
    for (let i = 0; i < fin; i += 5) {
      const m = i + 2, a = Math.max(0, m - (f >> 1)), b = Math.min(fin, m + (f >> 1)), p = Math.abs(alt[b] - alt[a]) / ((b - a) * PAS * 1000) * 100;
      joindre(i, Math.min(fin, i + 5), p > CRANS[1] ? 2 : p >= CRANS[0] ? 1 : 0);
    }
    const zones = r.splice(0);
    let att = null;
    const poser = c => { joindre(att.de, att.a, c); att = null; }, avant = c => (r.length ? r[r.length - 1].cran : c);
    zones.forEach(z => {
      const l = z.a - z.de;
      if (l >= f) { if (att) poser(avant(z.cran)); joindre(z.de, z.a, z.cran); return; }
      att = { de: att ? att.de : z.de, a: z.a, s: (att ? att.s : 0) + l * z.cran };
      if (att.a - att.de >= f) poser(Math.round(att.s / (att.a - att.de)));
    });
    if (att) poser(avant(0));
    return r.filter(z => z.cran).map(z => ({ de: z.de * PAS, a: z.a * PAS, cran: z.cran }));
  }
  const fmtPente = p => { const r = Math.round(p); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r) + ' %'; };

  // Profil altimétrique : courbe et aire en Accent ; altitudes mini et maxi à gauche, distances en bas ;
  // lignes horizontales à pas rond (n° 48) et lecture de la pente au survol (n° 49).
  // Nom d'un ravitaillement : son lieu s'il est saisi (n° 85), sinon « Ravitaillement 1 ».
  const nomRavito = (c, k, i) => { const d = window.mrtLectureParcours && window.mrtLectureParcours.detail(c, k); return d && d.nom ? esc(d.nom) : 'Ravitaillement ' + (i + 1); };
  // Ravitaillements de la course (Objectif, § 3.10, n° 56), en traits pointillés sur le profil.
  const traitsRavitos = (kms, t) => (Array.isArray(kms) ? kms : []).filter(k => k > 0 && k < t.km).map(k => '<span class="tr-ravito" style="left:' + (k / t.km * 100).toFixed(2) + '%" title="Ravitaillement · km ' + nombre(k) + '"><i>' + nombre(k) + '</i></span>').join('');
  function profil(t, bouton, kms) {
    const pts = t.points.filter(p => p[2] != null);
    if (pts.length < 2) return '';
    const L = 600, H = 120, pas = Math.max(1, Math.floor(pts.length / 600));
    const ech = pts.filter((p, i) => i % pas === 0 || i === pts.length - 1);
    const alts = ech.map(p => p[2]), min = Math.min(...alts), max = Math.max(...alts), ecart = Math.max(max - min, 1);
    const x = km => (km / t.km) * L, y = a => H - 6 - ((a - min) / ecart) * (H - 12);
    const ligne = ech.map((p, i) => (i && !p[4] ? 'L' : 'M') + x(p[3]).toFixed(1) + ' ' + y(p[2]).toFixed(1)).join(' ');
    const li = lignes(min, max), pct = v => (y(v) / H) * 100;
    const traits = li.valeurs.map(v => '<line class="tr-ligne" x1="0" x2="' + L + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" vector-effect="non-scaling-stroke"/>').join('');
    // Étiquette d'une ligne : seulement si elle ne recouvre pas l'altitude mini ou maxi.
    const etiq = li.valeurs.filter(v => pct(v) > 18 && pct(v) < 82).map(v => '<i style="top:' + pct(v).toFixed(1) + '%">' + v + '</i>').join('');
    // Tranches raides : l'aire de la courbe, redessinée entre deux km, dans un Accent plus soutenu.
    const raides = pentes(t).map(z => {
      const pts2 = [[z.de, pente(t, z.de).alt]].concat(ech.filter(p => p[3] > z.de && p[3] < z.a).map(p => [p[3], p[2]]), [[z.a, pente(t, z.a).alt]]);
      return '<path class="tr-raide is-' + z.cran + '" d="M' + x(z.de).toFixed(1) + ' ' + H + pts2.map(p => ' L' + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('') + ' L' + x(Math.min(z.a, t.km)).toFixed(1) + ' ' + H + ' Z"/>';
    }).join('');
    const legende = raides ? '<p class="tr-legende"><span>Pente</span><span><i class="tr-cran"></i>moins de ' + CRANS[0] + ' %</span><span><i class="tr-cran is-1"></i>' + CRANS[0] + ' à ' + CRANS[1] + ' %</span><span><i class="tr-cran is-2"></i>plus de ' + CRANS[1] + ' %</span></p>' : '';
    return '<div class="tr-profil">' +
      '<div class="tr-alt"><span>' + Math.round(max) + ' m</span>' + etiq + '<span>' + Math.round(min) + ' m</span></div>' +
      '<div class="tr-trace" data-pas="' + li.pas + '"><svg viewBox="0 0 ' + L + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Profil altimétrique : de ' + Math.round(min) + ' à ' + Math.round(max) + ' m">' + traits +
        '<path class="tr-aire" d="' + ligne + ' L' + L + ' ' + H + ' L0 ' + H + ' Z"/>' + raides + '<path class="tr-courbe" d="' + ligne + '" vector-effect="non-scaling-stroke"/></svg>' +
        traitsRavitos(kms, t) +
        '<span class="tr-voile" hidden></span><span class="tr-voile" hidden></span>' +
        '<div class="tr-reperes" hidden><span class="tr-trait"></span><span class="tr-bulle"></span></div></div>' +
      '<div class="tr-km"><span>0 km</span><i class="tr-pas">1 trait = ' + li.pas + ' m</i><span>' + nombre(t.km) + ' km</span></div>' +
      // Téléchargement (n° 27) : bouton à contour, à droite, sous la ligne des distances.
      (bouton || '').replace('<div class="tr-bas">', '<div class="tr-bas">' + legende) + '</div>';
  }

  // Survol (souris) ou glissement du doigt sur le profil : trait vertical, bulle « km · altitude · pente »,
  // repère sur la carte (n° 50, via marque(lat, lon) ou marque(null)).
  // Pose d'un ravitaillement (n° 93), tant qu'une saisie est ouverte : un clic de souris au km lu ; au doigt, on vise d'abord,
  // puis « Ajouter » apparaît dans la bulle. Rend la fonction qui règle la pose, null sans profil.
  function survol(el, t, marque) {
    const zone = el.querySelector('.tr-trace');
    if (!zone) return null;
    const rep = zone.querySelector('.tr-reperes'), trait = rep.querySelector('.tr-trait'), bulle = rep.querySelector('.tr-bulle');
    let lu = null, poser = null, appui = null, offert = 0;
    const cacher = () => { rep.hidden = true; lu = null; marque(null); };
    const caler = () => { const l = zone.getBoundingClientRect().width, w = bulle.offsetWidth; bulle.style.left = Math.min(Math.max(lu.f * l - w / 2, 0), Math.max(0, l - w)) + 'px'; };
    const montrer = e => {
      const r = zone.getBoundingClientRect();
      if (!r.width || e.target.closest('.tr-poser')) return;
      const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), km = f * t.km, m = pente(t, km);
      rep.hidden = false;
      trait.style.left = (f * 100) + '%';
      bulle.innerHTML = 'km ' + nombre(km) + ' · ' + Math.round(m.alt) + ' m · <b class="' + (m.pente < -0.5 ? 'tr-descente' : 'tr-montee') + '">' + fmtPente(m.pente) + '</b>';
      lu = { f, km: Math.round(km * 10) / 10 };
      caler();
      marque(position(t, km));
    };
    zone.addEventListener('pointerdown', e => { appui = { x: e.clientX, souris: e.pointerType === 'mouse' }; });
    zone.addEventListener('pointerup', e => {
      if (!poser || !lu || e.pointerType === 'mouse' || e.target.closest('.tr-poser')) return;
      if (!bulle.querySelector('.tr-poser')) bulle.insertAdjacentHTML('beforeend', '<button type="button" class="mrt-btn tr-poser" aria-label="Ajouter un ravitaillement au km ' + nombre(lu.km) + '">Ajouter</button>');
      offert = e.timeStamp;
      caler();
    });
    zone.addEventListener('click', e => {
      if (!poser || !lu) return;
      // Le bouton vient de paraître sous le doigt qui se lève : ce clic-là n'est pas pour lui. À la souris, glisser n'est pas cliquer.
      if (e.target.closest('.tr-poser') ? e.timeStamp - offert < 350 : !appui || !appui.souris || Math.abs(e.clientX - appui.x) > 4) return;
      bulle.textContent = lu.km > 0 && lu.km < t.km ? poser(lu.km) : 'Entre le départ et l\'arrivée';
      caler();
    });
    zone.addEventListener('pointermove', montrer);
    zone.addEventListener('pointerdown', montrer);
    zone.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') cacher(); });
    // Au doigt, la lecture reste affichée jusqu'au prochain toucher ailleurs.
    document.addEventListener('pointerdown', e => { if (!zone.contains(e.target)) cacher(); });
    return fn => { poser = fn; zone.classList.toggle('is-pose', !!fn); if (!fn) cacher(); };
  }

  async function dessiner(el, c, pret, o = {}) {
    if (!el || el.__trace) return;
    el.__trace = true;
    el.innerHTML = window.mrtPatience('Chargement du tracé…', 'bloc');
    const texte = o.texte != null ? o.texte : await texteDe(c);
    const t = texte != null && lire(texte, Number(c.distance));
    if (!t) { el.innerHTML = '<p class="tr-attente">Tracé indisponible pour l\'instant.</p>'; el.__trace = false; return; }
    const bouton = o.telecharger === false ? '<div class="tr-bas"></div>' : '<div class="tr-bas"><button type="button" class="mrt-btn tr-telecharger" title="Télécharger le GPX, ravitaillements saisis compris">' + FLECHE_BAS + 'GPX</button></div>';
    el.innerHTML = '<div class="tr-carte" role="img" aria-label="Carte du tracé"></div>' + (profil(t, bouton, c.ravitaillements_km) || bouton) +
      '<div class="tr-cles"></div>'; // les points clés, en plein écran seulement (lecture-parcours.js)
    if (o.telecharger !== false) el.querySelector('.tr-telecharger').addEventListener('click', () => telecharger(c));
    let reperage = null;
    const pose = survol(el, t, p => { if (reperage) reperage(p); });
    const poser = fn => { if (pose) pose(fn); return !!pose; };
    // Tronçon mis en valeur (n° 79) : le reste du profil est voilé, le reste du tracé pâlit sur la carte (dès qu'elle est là).
    let tronc = null, surCarte = null;
    const montrer = (a, b) => {
      tronc = b > a ? [Math.max(0, a), Math.min(t.km, b)] : null;
      const v = el.querySelectorAll('.tr-voile');
      if (v.length) {
        v.forEach(x => { x.hidden = !tronc; });
        if (tronc) { v[0].style.cssText = 'left:0;width:' + (tronc[0] / t.km * 100).toFixed(2) + '%'; v[1].style.cssText = 'right:0;width:' + ((1 - tronc[1] / t.km) * 100).toFixed(2) + '%'; }
      }
      if (surCarte) surCarte();
    };
    // Ravitaillements changés dans la fiche (n° 86) : replacés sur le profil et la carte, sans tout redessiner.
    let surRavitos = null;
    const ravitos = saisie => {
      c = Object.assign({}, c, saisie);
      const premier = el.querySelector('.tr-voile');
      el.querySelectorAll('.tr-ravito').forEach(x => x.remove());
      if (premier) premier.insertAdjacentHTML('beforebegin', traitsRavitos(c.ravitaillements_km, t));
      if (surRavitos) surRavitos();
    };
    if (pret) pret({ trace: t, montrer, ravitos, poser });
    let L;
    try { L = await leaflet(); } catch (e) { el.querySelector('.tr-carte').innerHTML = '<p class="tr-attente">Carte indisponible pour l\'instant.</p>'; return; }
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ffb700';
    const carte = L.map(el.querySelector('.tr-carte'), { scrollWheelZoom: false, attributionControl: true });
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      maxZoom: 17, attribution: 'Carte © <a href="https://opentopomap.org" target="_blank" rel="noopener">OpenTopoMap</a> (CC-BY-SA), données © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(carte);
    const ll = t.points.map(p => [p[0], p[1]]);
    const trait = L.polyline(t.segments, { color: accent, weight: 4, opacity: 0.95 }).addTo(carte);
    const borne = (p, titre) => L.circleMarker(p, { radius: 6, color: '#0b1220', weight: 2, fillColor: accent, fillOpacity: 1 }).bindTooltip(titre).addTo(carte);
    borne(ll[0], 'Départ');
    borne(ll[ll.length - 1], 'Arrivée');
    // Ravitaillements (n° 78) : l'inverse des bornes, contour Accent et cœur sombre.
    const points = L.layerGroup().addTo(carte);
    surRavitos = () => { points.clearLayers(); (c.ravitaillements_km || []).filter(k => k > 0 && k < t.km).forEach((k, i) =>
      L.circleMarker(position(t, k), { radius: 5, color: accent, weight: 3, fillColor: '#0b1220', fillOpacity: 1 }).bindTooltip(nomRavito(c, k, i) + ' · km ' + nombre(k)).addTo(points)); };
    surRavitos();
    let surligne = null;
    surCarte = () => {
      if (surligne) { surligne.remove(); surligne = null; }
      trait.setStyle({ opacity: tronc ? 0.35 : 0.95 });
      if (tronc) { surligne = L.polyline(portion(t, tronc[0], tronc[1]), { color: accent, weight: 6, opacity: 1, interactive: false }).addTo(carte); surligne.bringToBack(); trait.bringToBack(); }
    };
    carte.fitBounds(trait.getBounds(), { padding: [12, 12] });
    if (tronc) surCarte(); // après le cadrage : avant, Leaflet n'a encore rien dessiné
    // La carte naît dans un texte qui se déplie : sa taille est relue une fois l'ouverture finie.
    const recadrer = () => { carte.invalidateSize(); carte.fitBounds(trait.getBounds(), { padding: [12, 12] }); };
    setTimeout(recadrer, 300);
    // Dessinée pendant que sa place est cachée (onglet changé, saisie ouverte) : recadrée dès qu'elle retrouve sa taille.
    const cadre = el.querySelector('.tr-carte');
    if (!cadre.offsetWidth && window.ResizeObserver) { const vu = new ResizeObserver(() => { if (cadre.offsetWidth) { vu.disconnect(); recadrer(); } }); vu.observe(cadre); }
    // Repère de la position survolée sur le profil (n° 50).
    let rond = null;
    reperage = p => {
      if (!p) { if (rond) { rond.remove(); rond = null; } return; }
      if (!rond) rond = L.circleMarker(p, { radius: 5, color: '#0b1220', weight: 2, fillColor: accent, fillOpacity: 1, interactive: false }).addTo(carte);
      else rond.setLatLng(p);
    };
    pleinEcran(L, el, carte, trait);
    el.__carte = carte;
  }

  // Bouton plein écran (n° 47), sous les boutons + et − : l'API du navigateur, sinon un plein écran « posé » en CSS (iPhone).
  const ICO_PLEIN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICO_SORTIE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function pleinEcran(L, el, carte, trait) {
    const Controle = L.Control.extend({
      onAdd() {
        const d = L.DomUtil.create('div', 'leaflet-bar tr-plein-zone'), b = L.DomUtil.create('button', 'mrt-rond tr-plein', d);
        b.type = 'button';
        L.DomEvent.disableClickPropagation(d);
        b.addEventListener('click', () => bascule(!el.classList.contains('tr-pleine')));
        return d;
      }
    });
    const bouton = new Controle({ position: 'topleft' }).addTo(carte).getContainer().querySelector('button');
    const dit = on => { bouton.innerHTML = on ? ICO_SORTIE : ICO_PLEIN; bouton.title = bouton.ariaLabel = on ? 'Quitter le plein écran' : 'Plein écran'; bouton.setAttribute('aria-pressed', on ? 'true' : 'false'); };
    dit(false);
    function bascule(on) {
      if (on === el.classList.contains('tr-pleine')) return;
      el.classList.toggle('tr-pleine', on);
      document.documentElement.classList.toggle('tr-plein-ouvert', on);
      if (on) { carte.scrollWheelZoom.enable(); if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }
      else { carte.scrollWheelZoom.disable(); if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {}); }
      dit(on);
      setTimeout(() => { carte.invalidateSize(); carte.fitBounds(trait.getBounds(), { padding: [12, 12] }); }, 120);
    }
    // Échap quitte le plein écran du navigateur : le plein écran « posé » suit.
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && el.classList.contains('tr-pleine')) bascule(false); });
    // En phase de capture : Échap ne ferme que le plein écran, pas la page de la course qui le contient.
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('tr-pleine')) { e.stopImmediatePropagation(); bascule(false); } }, true);
  }

  // Miniature (Objectif, § 3.1, n° 14) : le tracé seul en SVG, un trait sans fond, calé en bas à droite ; ni fond de carte téléchargé, ni Leaflet.
  // Projection plane corrigée de la latitude ; au plus 240 points. Couleur et épaisseur : la feuille de style (currentColor).
  const MW = 184, MH = 90, MP = 4;
  async function miniature(c) {
    if (!c || !c.gpx) return null;
    const texte = await texteDe(c);
    const t = texte == null ? null : lire(texte, Number(c.distance));
    if (!t) return null;
    const pas = Math.max(1, Math.ceil(t.points.length / 240));
    const pts = t.points.filter((p, i) => i % pas === 0 || i === t.points.length - 1 || p[4]);
    const lat0 = pts.reduce((s, p) => s + p[0], 0) / pts.length, k = Math.cos(rad(lat0));
    const xs = pts.map(p => p[1] * k), ys = pts.map(p => -p[0]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), dx = Math.max(...xs) - x0 || 1e-9, dy = Math.max(...ys) - y0 || 1e-9;
    const e = Math.min((MW - 2 * MP) / dx, (MH - 2 * MP) / dy);
    const W = (dx * e + 2 * MP).toFixed(1), H = (dy * e + 2 * MP).toFixed(1), ox = MP, oy = MP; // la boîte du tracé : collée en bas à droite
    const X = i => (ox + (xs[i] - x0) * e).toFixed(1), Y = i => (oy + (ys[i] - y0) * e).toFixed(1);
    let d = '';
    pts.forEach((p, i) => { d += (i === 0 || p[4] ? 'M' : 'L') + X(i) + ' ' + Y(i); });
    return '<svg class="tr-mini" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMaxYMax meet" aria-hidden="true"><path class="tr-mini-trace" d="' + d + '"/></svg>';
  }

  window.mrtTrace = { texteDe, verifier, choisir, ranger, retirer, telecharger, dessiner, miniature, lire, lieu, pente, chiffres, entre, raide, pentes, MAX };
})();
