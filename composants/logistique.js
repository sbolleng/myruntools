// ===== Logistique d'une course (docs/module-logistique-specification.md) =====
// Page de la course : lecture seule (logements et transports confirmés, options en une ligne, carte, total), matos à cocher et « Jour J ».
// Fiche « Modifier la course », bloc Logistique : saisie de tout (cartes Option / Confirmé / Non retenu), enregistrée avec la fiche.
// En un coup d'œil : « Ta course approche », 5 jours avant la course. Mon profil : « Mon matériel ».
// Jamais montré en lecture seule (partage).
(function () {
  const sb = () => window.mrtSupabase;
  const F = () => window.mrtFormat;
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const uuid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const lienSur = u => (u && /^https?:\/\//i.test(u) ? u : null);
  const FLECHE = '<svg class="ob-fleche" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const POUBELLE = '<svg class="fc-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const GROUPES = [['en_course', 'En course'], ['avant_apres', 'Avant-après course'], ['autres', 'Autres']];
  const GROUPES_COURTS = { en_course: 'En course', avant_apres: 'Avant-après', autres: 'Autres' };
  const STATUTS = [['option', 'Option'], ['confirme', 'Confirmé'], ['non_retenu', 'Non retenu']];
  const TYPES_TRAJET = [['train', 'Train'], ['avion', 'Avion'], ['voiture', 'Voiture'], ['bus', 'Bus'], ['autre', 'Autre']];
  const TYPES_EQUIP = [['chaussures', 'Chaussures'], ['batons', 'Bâtons'], ['sac', 'Sac'], ['frontale', 'Frontale'], ['montre', 'Montre']];
  const nombre = n => F().nombre(Math.round(Number(n) * 100) / 100);
  const euros = n => nombre(n) + ' €';
  const sans = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const num = v => { const s = String(v == null ? '' : v).trim().replace(',', '.'); return s === '' || isNaN(Number(s)) ? null : Number(s); };
  const vide = v => (String(v == null ? '' : v).trim() || null);
  const prixDe = x => Number(x.prix) || 0;
  const confirme = x => (x.statut || 'confirme') === 'confirme';
  const option = x => x.statut === 'option';

  // Date et heure : « ven. 4 déc. · 15 h » ; une colonne timestamp ou « AAAA-MM-JJTHH:MM ».
  const quand = v => {
    if (!v) return '';
    const [d, h] = String(v).split('T');
    return F().date(d, { semaine: true, annee: false }) + (h && h.slice(0, 5) !== '00:00' ? ' · ' + F().heure(h.slice(0, 5)) : '');
  };
  const heure = v => { const h = v ? String(v).split('T')[1] : ''; return h && h.slice(0, 5) !== '00:00' ? F().heure(h.slice(0, 5)) : ''; };
  const jourDe = v => (v ? String(v).slice(0, 10) : '');
  const heureDe = v => { const h = v ? String(v).split('T')[1] : ''; return h ? h.slice(0, 5) : ''; };
  const assembler = (d, h) => (d ? d + 'T' + (h || '00:00') : null);
  const typeDe = nom => { const n = sans(nom); return (TYPES_EQUIP.find(t => n.includes(sans(t[1]).replace(/s$/, ''))) || [])[0] || null; };
  // Flèche dessinée (design § 12 : jamais un caractère tapé), posée après l'échappement du texte.
  const fleches = h => h.replace(/→/g, window.mrtIcone.droite);
  const nomEquip = e => [e.marque, e.modele].filter(Boolean).join(' ') + (e.surnom ? ' (' + e.surnom + ')' : '');

  // Distance à vol d'oiseau (km) et son écriture : « à 1,2 km du départ ».
  function km(a, b) {
    if (!a || !b || a.latitude == null || b.latitude == null) return null;
    const r = Math.PI / 180, dLat = (b.latitude - a.latitude) * r, dLon = (b.longitude - a.longitude) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }
  const distance = d => (d == null ? '' : 'à ' + F().nombre(d < 10 ? Math.round(d * 10) / 10 : Math.round(d)).replace('.', ',') + ' km');

  // ----- Adresses : Photon (OpenStreetMap), autocomplétion pendant la frappe, les plus proches du départ d'abord -----
  const formater = p => {
    const rue = [p.housenumber, p.street].filter(Boolean).join(' ');
    const tete = rue || p.name || '';
    const ville = [p.postcode, p.city || p.town || p.village || p.county].filter(Boolean).join(' ');
    return [tete && tete !== ville ? tete : '', ville].filter(Boolean).join(', ') + (p.country && p.countrycode && p.countrycode !== 'FR' ? ', ' + p.country : '');
  };
  // null : service indisponible.
  async function suggerer(q, centre, signal) {
    const pres = centre && centre.latitude != null ? '&lat=' + centre.latitude + '&lon=' + centre.longitude : '';
    try {
      const r = await fetch('https://photon.komoot.io/api/?limit=5&lang=fr&q=' + encodeURIComponent(q) + pres, { signal });
      if (!r.ok) return null;
      const vus = new Set();
      return ((await r.json()).features || []).map(f => ({ texte: formater(f.properties || {}), latitude: f.geometry.coordinates[1], longitude: f.geometry.coordinates[0] }))
        .filter(x => x.texte && !vus.has(x.texte) && vus.add(x.texte));
    } catch (e) { return e.name === 'AbortError' ? undefined : null; }
  }

  // Départ d'une course sans coordonnées : cherché d'après son lieu, une seule fois par lieu, quel que soit celui qui le demande
  // (ce bloc, la météo) ; rangé avec la course si son lieu n'a pas changé entre-temps. Rend vrai si la course est située.
  const departs = new Map();
  async function situer(c) {
    if (c.latitude != null) return true;
    if (!c.id || !String(c.lieu || '').trim()) return false;
    const cle = c.id + '|' + c.lieu;
    if (!departs.has(cle)) departs.set(cle, suggerer(c.lieu, null).then(s => {
      if (!s) { departs.delete(cle); return null; } // service indisponible : redemandé la prochaine fois
      if (s[0]) ecrire(sb().from('courses').update({ latitude: s[0].latitude, longitude: s[0].longitude }).eq('id', c.id).eq('lieu', c.lieu));
      return s[0] || null;
    }));
    const lieu = await departs.get(cle);
    if (!lieu) return false;
    c.latitude = lieu.latitude; c.longitude = lieu.longitude;
    return true;
  }

  // ----- Lecture / écriture -----
  async function lire(table, filtre, ordre) {
    let q = sb().from(table).select('*');
    if (filtre) q = q.eq(filtre[0], filtre[1]);
    if (ordre) q = q.order(ordre);
    const r = await q;
    return r.error ? [] : (r.data || []);
  }
  const ecrire = async p => { const r = await p; if (r.error) console.warn(r.error); return !r.error; };
  async function charger(id) {
    const [logements, trajets, catalogue, matos, equipements] = await Promise.all([
      id ? lire('logements', ['course', id], 'arrivee') : [], id ? lire('trajets', ['course', id], 'depart') : [],
      lire('materiel_catalogue', null, 'ordre'), id ? lire('course_materiel', ['course', id]) : [], lire('equipements', null, 'marque')]);
    return { logements, trajets, catalogue, matos, equipements };
  }

  // ----- Calculs -----
  // Total : seuls les éléments confirmés comptent ; les options sont rappelées à part.
  const somme = (l, f) => l.filter(f).reduce((s, x) => s + prixDe(x), 0);
  const totalDe = (c, S) => (Number(c.prix) || 0) + somme(S.logements, confirme) + somme(S.trajets, confirme);
  const optionsDe = S => somme(S.logements, option) + somme(S.trajets, option);

  // ----- Carte des logements (Leaflet, plan OpenStreetMap), centrée sur le départ de la course -----
  const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
  let chargement = null;
  function leaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (!chargement) chargement = new Promise((ok, ko) => {
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = LEAFLET + 'leaflet.min.css'; document.head.appendChild(css);
      const s = document.createElement('script'); s.src = LEAFLET + 'leaflet.min.js'; s.onload = () => ok(window.L); s.onerror = () => { chargement = null; ko(new Error('Leaflet')); };
      document.head.appendChild(s);
    });
    return chargement;
  }
  // Repères de la carte : le départ (drapeau à damier, Accent), un logement (maison : pleine si confirmé, en tirets si en option).
  const DRAPEAU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 3h14v10H5z" fill="var(--surface)" stroke="currentColor" stroke-width="1.6"/><path d="M5 3h3.5v3.3H5zM12 3h3.5v3.3H12zM8.5 6.3H12v3.4H8.5zM15.5 6.3H19v3.4h-3.5zM5 9.7h3.5V13H5zM12 9.7h3.5V13H12z" fill="currentColor"/></svg>';
  const MAISON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5L12 4l8.5 7.5V20a1 1 0 0 1-1 1H14v-5.5h-4V21H4.5a1 1 0 0 1-1-1z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  // zone : un élément vide ; points() rend les logements à montrer (avec _k). Rend { maj(), allumer(k) }.
  function plan(zone, c, points) {
    let carte = null, couche = null, L = null, reperes = {}, zoom = null, pleine = false;
    const icone = (cls, svg, t) => L.divIcon({ className: 'lg-pin ' + cls, html: svg, iconSize: [t, t], iconAnchor: [t / 2, t - 2] });
    const dessiner = () => {
      if (!carte) return;
      couche.clearLayers(); reperes = {};
      const vus = [];
      if (c.latitude != null) {
        L.marker([c.latitude, c.longitude], { icon: icone('is-course', DRAPEAU, 30), keyboard: false, zIndexOffset: 500 }).bindTooltip('Départ de la course').addTo(couche);
        vus.push([c.latitude, c.longitude]);
      }
      points().filter(l => l.latitude != null).forEach(l => {
        reperes[l._k] = L.marker([l.latitude, l.longitude], { icon: icone(confirme(l) ? 'is-confirme' : 'is-option', MAISON, 26), keyboard: false })
          .bindTooltip(esc(l.nom || 'Logement') + (l.prix != null ? ' · ' + euros(l.prix) : '')).addTo(couche);
        vus.push([l.latitude, l.longitude]);
      });
      if (vus.length > 1) carte.fitBounds(vus, { padding: [36, 36], maxZoom: 15 });
      else if (vus.length) carte.setView(vus[0], 14);
      zone.hidden = !vus.length;
    };
    const ouvrir = async () => {
      if (carte || !zone.offsetWidth) { if (carte) carte.invalidateSize(); return; }
      try { L = await leaflet(); } catch (e) { zone.hidden = true; return; }
      if (carte) return;
      // Bandeau : inerte (ni glisser, ni zoom, ni boutons) ; un toucher l'agrandit en plein écran.
      carte = L.map(zone, { scrollWheelZoom: false, attributionControl: true, zoomControl: false, dragging: false, touchZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(carte);
      couche = L.layerGroup().addTo(carte);
      zoom = L.control.zoom({ position: 'topleft' });
      dessiner();
    };
    const visibles = () => c.latitude != null || points().some(l => l.latitude != null);
    // Habillage : légende du bandeau (dit ce que montre la carte et qu'elle s'agrandit), puis, en plein écran, la croix et la liste des logements.
    const habillage = document.createElement('div');
    habillage.className = 'lg-plan-hab';
    zone.appendChild(habillage);
    const liste = () => {
      const l = points().filter(x => x.latitude != null);
      return l.map(x => '<button type="button" class="lg-plan-l" data-lg-plan="' + esc(x._k) + '"><span>' + esc(x.nom || 'Logement') + '</span><span>' + esc(distance(km(c, x)) || '') + (x.prix != null ? ' · ' + euros(x.prix) : '') + '</span></button>').join('');
    };
    const habiller = () => {
      habillage.innerHTML = pleine
        ? '<button type="button" class="mrt-rond is-fermer lg-plan-x" data-lg-plan-x aria-label="Quitter le plein écran" title="Quitter le plein écran">' + window.mrtIcone.fermer + '</button><div class="lg-plan-liste">' + liste() + '</div>'
        : '<span class="lg-plan-leg">Départ et logements · Agrandir</span>';
    };
    function basculer(on) {
      if (!carte || on === pleine) return;
      pleine = on;
      zone.classList.toggle('is-pleine', on);
      document.documentElement.classList.toggle('lg-plein-ouvert', on);
      ['dragging', 'touchZoom', 'doubleClickZoom', 'boxZoom', 'scrollWheelZoom', 'keyboard'].forEach(k => carte[k][on ? 'enable' : 'disable']());
      if (on) zoom.addTo(carte); else zoom.remove();
      // Vrai plein écran quand le navigateur le permet ; sinon (iPhone), la carte posée sur toute la page par la feuille de style.
      if (on) { if (zone.requestFullscreen) zone.requestFullscreen().catch(() => {}); }
      else if (document.fullscreenElement === zone) document.exitFullscreen().catch(() => {});
      habiller();
      setTimeout(() => { carte.invalidateSize(); dessiner(); }, 80);
    }
    habillage.addEventListener('click', e => {
      e.stopPropagation();
      if (e.target.closest('[data-lg-plan-x]')) { basculer(false); return; }
      const b = e.target.closest('[data-lg-plan]');
      if (b && reperes[b.dataset.lgPlan]) { api.allumer(b.dataset.lgPlan); carte.setView(reperes[b.dataset.lgPlan].getLatLng(), Math.max(carte.getZoom(), 15)); }
    });
    // Échap, dans un vrai plein écran, est pris par le navigateur : la carte suit.
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && pleine) basculer(false); });
    // Échap ne ferme que le plein écran, pas la feuille qui contient la carte.
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && pleine) { e.stopImmediatePropagation(); e.preventDefault(); basculer(false); } }, true);
    // Un toucher n'importe où sur le bandeau (repères compris) l'agrandit.
    zone.addEventListener('click', () => { if (!pleine) basculer(true); });
    habiller();
    zone.hidden = !visibles();
    if (window.ResizeObserver) new ResizeObserver(() => ouvrir()).observe(zone); else ouvrir();
    const api = {
      maj() { zone.hidden = !visibles(); if (carte) { carte.invalidateSize(); dessiner(); if (pleine) habiller(); } else ouvrir(); },
      // Survol (ou toucher) d'un logement : son repère s'allume ; null : tous éteints.
      allumer(k) { Object.entries(reperes).forEach(([x, m]) => { const e = m.getElement(); if (e) e.classList.toggle('is-allume', x === k); if (x === k) m.setZIndexOffset(1000); else m.setZIndexOffset(0); }); }
    };
    return api;
  }

  // ----- Adresse cliquable : menu Google Maps, Waze, application de l'appareil -----
  const appareil = q => {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return ['Plans', 'https://maps.apple.com/?q=' + q, true];
    if (/Android/i.test(ua)) return ['Application de cartes', 'geo:0,0?q=' + q, false];
    return ['OpenStreetMap', 'https://www.openstreetmap.org/search?query=' + q, true];
  };
  const adresseCliquable = adresse => {
    const q = encodeURIComponent(adresse);
    const choix = [['Google Maps', 'https://www.google.com/maps/search/?api=1&query=' + q, true], ['Waze', 'https://waze.com/ul?q=' + q + '&navigate=yes', true], appareil(q)];
    return '<span class="lg-adr"><button type="button" class="mrt-lien" data-lg-act="plans" aria-haspopup="true" aria-expanded="false" title="Ouvrir dans une application de cartes">' + esc(adresse) + '</button>' +
      '<span class="mrt-menu" hidden>' + choix.map(x => '<a class="mrt-menu-l" href="' + esc(x[1]) + '"' + (x[2] ? ' target="_blank" rel="noopener"' : '') + '>' + x[0] + '</a>').join('') + '</span></span>';
  };
  if (!window.__lgMenus) {
    window.__lgMenus = true;
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-lg-act="plans"]');
      document.querySelectorAll('.lg-adr .mrt-menu').forEach(m => { if (!b || m !== b.nextElementSibling) m.hidden = true; });
      if (b) { const m = b.nextElementSibling; m.hidden = !m.hidden; b.setAttribute('aria-expanded', String(!m.hidden)); }
    });
  }

  // ----- Lignes de lecture -----
  const typeLib = t => (TYPES_TRAJET.find(x => x[0] === t.type) || [])[1] || 'Trajet';
  const allerRetour = t => !!t.prix_aller_retour;
  const titreTrajet = t => typeLib(t) + (allerRetour(t) ? ' · aller-retour' : t.sens === 'retour' ? ' · retour' : '');
  const etape = (de, h1, a, h2) => [de, h1].filter(Boolean).join(' ') + (de || a ? ' → ' : '') + [a, h2].filter(Boolean).join(' ');
  function lignesTrajet(t) {
    const voiture = t.type === 'voiture';
    const aller = etape(t.lieu_depart, voiture ? '' : heure(t.depart), t.lieu_arrivee, voiture ? '' : heure(t.arrivee));
    const jA = t.depart && !voiture ? ', ' + F().date(jourDe(t.depart), { semaine: true, annee: false }) : '';
    const l = [];
    if (aller.trim()) l.push((allerRetour(t) ? 'Aller : ' : '') + aller + jA);
    if (allerRetour(t)) {
      const ret = etape(t.retour_lieu_depart, voiture ? '' : heure(t.retour_depart), t.retour_lieu_arrivee, voiture ? '' : heure(t.retour_arrivee));
      const jR = t.retour_depart && !voiture ? ', ' + F().date(jourDe(t.retour_depart), { semaine: true, annee: false }) : '';
      if (ret.trim()) l.push('Retour : ' + ret + jR);
    }
    return l;
  }
  // ----- Matériel -----
  const groupeDe = a => (a && GROUPES_COURTS[a.groupe] ? a.groupe : 'autres');
  function articlesDe(S) {
    return S.matos.map(m => Object.assign({}, m, { fiche: S.catalogue.find(a => a.id === m.article) })).filter(m => m.fiche)
      .sort((a, b) => GROUPES.findIndex(g => g[0] === groupeDe(a.fiche)) - GROUPES.findIndex(g => g[0] === groupeDe(b.fiche)) || (b.impose - a.impose) || (a.fiche.ordre - b.fiche.ordre));
  }
  function ligneCoche(m, S, grand) {
    const choisi = S.equipements.find(e => e.id === m.equipement);
    return '<div class="lg-art' + (grand ? ' is-grand' : '') + '"><label class="lg-art-l"><span class="mrt-coche"><input type="checkbox" data-champ="pris" data-article="' + esc(m.article) + '"' + (m.pris ? ' checked' : '') + '></span>' +
      '<span class="lg-art-nom">' + esc(m.fiche.nom) + '</span></label>' + (m.impose ? '<span class="lg-impose">Imposé</span>' : '') +
      (choisi ? '<span class="lg-equip">' + esc(nomEquip(choisi)) + '</span>' : '') + '</div>';
  }
  const comptePris = articles => articles.filter(a => a.pris).length + ' sur ' + articles.length + ' pris';
  const parGroupe = (articles, f) => GROUPES.map(([g, lib]) => { const l = articles.filter(a => groupeDe(a.fiche) === g); return l.length ? '<p class="pc-sous-titre lg-cat">' + lib + '</p>' + l.map(f).join('') : ''; }).join('');

  // Mode jour J : la liste du matos seule, plein écran, grandes cases ; cocher s'enregistre aussitôt.
  function jourJ(c, S, redessiner) {
    const voile = document.createElement('div');
    voile.className = 'lg-jourj';
    voile.setAttribute('role', 'dialog');
    voile.setAttribute('aria-label', 'Matériel du jour J');
    const dessiner = () => {
      const articles = articlesDe(S);
      const ancienne = voile.querySelector('.lg-jourj-liste'), defile = ancienne ? ancienne.scrollTop : 0, focus = document.activeElement && voile.contains(document.activeElement) ? document.activeElement.dataset.article : null;
      voile.innerHTML = '<div class="lg-jourj-haut"><span class="lg-jourj-titre">Jour J · <span class="lg-compte">' + comptePris(articles) + '</span></span>' +
        '<button type="button" class="mrt-rond is-fermer" data-jj="fermer" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div><div class="lg-jourj-liste">' +
        parGroupe(articles, a => ligneCoche(a, S, true)) + '</div>';
      // Le redessin recrée la liste : on remet le défilement (et le focus) là où il était.
      voile.querySelector('.lg-jourj-liste').scrollTop = defile;
      if (focus) { const r = [...voile.querySelectorAll('[data-article]')].find(x => x.dataset.article === focus); if (r) r.focus({ preventScroll: true }); }
    };
    const fermer = () => { document.removeEventListener('keydown', clavier, true); voile.remove(); redessiner(); };
    const clavier = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fermer(); } };
    voile.addEventListener('click', e => { if (e.target.closest('[data-jj="fermer"]')) fermer(); });
    voile.addEventListener('change', async e => {
      const t = e.target, a = t.dataset.article, ligne = S.matos.find(m => m.article === a);
      if (!ligne || t.dataset.champ !== 'pris') return;
      ligne.pris = t.checked;
      dessiner();
      await ecrire(sb().from('course_materiel').update({ pris: t.checked }).eq('course', c.id).eq('article', a));
    });
    document.addEventListener('keydown', clavier, true);
    dessiner();
    document.body.appendChild(voile);
    voile.querySelector('[data-jj="fermer"]').focus();
  }

  // ===================== Autocomplétion (adresse, matos) =====================
  // wrap : l'élément .lg-auto qui contient le champ ; source(q, signal) rend [{ texte, aside, valeur }] (ou null : service absent) ;
  // choisir(item) ; la liste s'affiche sous le champ pendant la frappe ; flèches, Entrée, Échap. Une réponse qui tarde (plus de 150 ms) : les trois
  // traits de l'attente au bout du champ, jusqu'à la dernière réponse demandée.
  function autocompletion(wrap, source, choisir, attente) {
    const champ = wrap.querySelector('input');
    let liste = null, items = [], actif = -1, minuteur = null, ctrl = null, pour = null, fermeture = null, tour = 0; // pour : le texte des propositions affichées
    const traits = on => { const t = wrap.querySelector('.mrt-patience'); if (on && !t) champ.insertAdjacentHTML('afterend', window.mrtPatience('Recherche en cours…')); else if (!on && t) t.remove(); wrap.classList.toggle('is-cherche', on); };
    const fermer = () => { if (liste) liste.remove(); liste = null; items = []; actif = -1; pour = null; champ.setAttribute('aria-expanded', 'false'); };
    const montrer = () => {
      if (!items.length) { fermer(); return; }
      if (!liste) { liste = document.createElement('div'); liste.className = 'lg-auto-liste'; liste.setAttribute('role', 'listbox'); wrap.appendChild(liste); }
      liste.innerHTML = items.map((x, i) => '<div class="lg-auto-l' + (i === actif ? ' is-on' : '') + '" role="option" data-i="' + i + '"><span>' + (x.html || esc(x.texte)) + '</span>' + (x.aside ? '<small>' + esc(x.aside) + '</small>' : '') + '</div>').join('');
      champ.setAttribute('aria-expanded', 'true');
    };
    const chercher = async () => {
      const q = champ.value.trim();
      if (ctrl) ctrl.abort();
      ctrl = window.AbortController ? new AbortController() : null;
      const n = ++tour, signe = setTimeout(() => { if (n === tour) traits(true); }, 150);
      const r = await source(q, ctrl && ctrl.signal);
      clearTimeout(signe);
      if (n === tour) traits(false);
      if (r === undefined || champ.value.trim() !== q) return; // réponse dépassée
      items = r || []; pour = q; actif = items.length ? 0 : -1; montrer();
    };
    champ.setAttribute('autocomplete', 'off');
    champ.setAttribute('aria-autocomplete', 'list');
    champ.addEventListener('input', () => { clearTimeout(fermeture); clearTimeout(minuteur); if (attente) minuteur = setTimeout(chercher, attente); else chercher(); });
    champ.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        // Propositions d'une frappe précédente : relancer la recherche sur le texte actuel avant de choisir.
        const choix = () => { if (liste && items[actif]) { const x = items[actif]; fermer(); choisir(x); } };
        if (pour !== champ.value.trim()) { clearTimeout(minuteur); chercher().then(choix); } else choix();
        return;
      }
      if (!liste) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); actif = (actif + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; montrer(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); }
    });
    // Fermeture différée (le temps d'un toucher sur une proposition), annulée si l'on revient dans le champ.
    champ.addEventListener('blur', () => { fermeture = setTimeout(fermer, 150); });
    champ.addEventListener('focus', () => clearTimeout(fermeture));
    wrap.addEventListener('mousedown', e => { const l = e.target.closest('.lg-auto-l'); if (l) { e.preventDefault(); const x = items[+l.dataset.i]; fermer(); choisir(x); } });
  }

  // ===================== Le bloc Logistique : le même sur la page de la course et dans la fiche =====================
  // mode 'page' : chaque carte dépliée a son « Annuler · Enregistrer » (une seule dépliée à la fois), le matos s'enregistre aussitôt ;
  // mode 'fiche' : tout part avec « Enregistrer » de la fiche (rend { valider, enregistrer }).
  const pastilles = (act, choix, v, extra) => '<span class="lg-pastilles">' + choix.map(([k, lib]) => '<button type="button" class="mrt-pastille' + (k === v ? ' is-on' : '') + '" aria-pressed="' + (k === v) + '" data-ed="' + act + '" data-v="' + k + '"' + (extra || '') + '>' + lib + '</button>').join('') + '</span>';
  const champE = (f, lib, v, type, extra, large) => '<div class="lg-champ' + (large ? ' lg-large' : '') + '"><label>' + lib + '</label><input class="mrt-champ" data-f="' + f + '" type="' + (type || 'text') + '" value="' + esc(v == null ? '' : v) + '"' + (extra || '') + '></div>';
  const quandE = (f, lib, v) => '<div class="lg-champ"><label>' + lib + '</label><span class="lg-duo"><input class="mrt-champ" type="date" data-f="' + f + ':d" value="' + esc(jourDe(v)) + '" aria-label="' + lib + ', jour"><input class="mrt-champ" type="time" data-f="' + f + ':h" value="' + esc(heureDe(v) === '00:00' ? '' : heureDe(v)) + '" aria-label="' + lib + ', heure"></span></div>';
  const choixE = (k, lib, options, v) => '<label class="lg-reglage"><span>' + lib + '</span><select class="mrt-champ" data-ed-sel="' + k + '">' +
    options.map(([o, l]) => '<option value="' + o + '"' + (o === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></label>';
  const etiquette = s => '<span class="lg-etat is-' + (s || 'confirme') + '">' + (STATUTS.find(x => x[0] === (s || 'confirme')) || [])[1] + '</span>';
  const rond = (act, ico, lib, extra) => '<button type="button" class="mrt-rond lg-rond" data-ed="' + act + '" aria-label="' + lib + '" title="' + lib + '"' + (extra || '') + '>' + ico + '</button>';
  const POUBELLE_RONDE = '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const cache = {};

  function bloc(zone, c, mode, info) {
    const page = mode === 'page';
    const E = { logements: [], trajets: [], catalogue: [], matos: [], equipements: [], suppr: { logement: new Set(), trajet: new Set() }, retires: new Set(), ouverts: new Set(), nonRetenus: { logement: false, trajet: false },
      matosOuvert: null, ajout: false, ranger: 'autres', imposeAjout: false, detail: false, avant: null, aRetirer: [], charge: false, matosAvant: new Set() };
    zone.innerHTML = window.mrtPatience('Chargement…', 'bloc');
    zone.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') e.preventDefault(); });
    let carte = null;
    const liste = r => (r === 'logement' ? E.logements : E.trajets);
    const ouvert = x => E.ouverts.has(x._k);
    const vus = l => l.filter(x => x.statut !== 'non_retenu' || (!page && ouvert(x)));

    // --- Lignes d'un logement et d'un transport (résumé), les mêmes en page et en fiche ---
    function resume(x, r) {
      const cls = 'lg-carte' + (option(x) ? ' is-option' : '') + (x.statut === 'non_retenu' ? ' is-non' : '');
      const lien = lienSur(x.url) ? '<a class="lg-lien-nom mrt-lien mrt-zone is-etroit" href="' + esc(x.url) + '" target="_blank" rel="noopener" aria-label="Ouvrir le lien" title="Ouvrir le lien">' + FLECHE + '</a>' : '';
      const nomX = r === 'logement' ? (x.nom || 'Logement') : titreTrajet(x), coupe = nomX.lastIndexOf(' ') + 1; // la flèche ne quitte pas le dernier mot
      const tete = '<div class="lg-carte-h"><span class="lg-carte-nom" data-ed="allumer">' + (lien ? esc(nomX.slice(0, coupe)) + '<span class="lg-insec">' + esc(nomX.slice(coupe)) + lien + '</span>' : esc(nomX)) + '</span>' + etiquette(x.statut) +
        (x.prix != null ? '<span class="lg-prix">' + euros(x.prix) + (r === 'trajet' && allerRetour(x) ? '' : '') + '</span>' : '') + rond('deplier', window.mrtIcone.crayon, r === 'logement' ? 'Modifier ce logement' : 'Modifier ce transport') + '</div>';
      let corps = '';
      if (r === 'logement') {
        const d = distance(km(c, x));
        corps = (x.adresse ? '<div class="lg-bas">' + adresseCliquable(x.adresse) + (d ? '<span>' + d + ' du départ</span>' : '') + '</div>' : '') +
          (x.arrivee ? '<div class="lg-bas"><span>Arrivée : ' + esc(quand(x.arrivee)) + '</span></div>' : '') +
          (x.depart ? '<div class="lg-bas"><span>Départ : ' + esc(quand(x.depart)) + '</span></div>' : '');
      } else corps = lignesTrajet(x).map(t => '<div class="lg-bas"><span>' + fleches(esc(t)) + '</span></div>').join('');
      return '<div class="' + cls + '" data-k="' + x._k + '">' + tete + corps + '</div>';
    }
    // --- Carte dépliée (saisie) ---
    function pied(x, r) {
      const mot = r === 'logement' ? 'ce logement' : 'ce transport';
      const supprimer = '<button type="button" class="mrt-lien is-danger" data-ed="supprimer">Supprimer ' + mot + '</button>';
      if (page) return '<div class="lg-carte-pied">' + (x._nouveau ? '<span></span>' : supprimer) + '<span class="lg-pied-d"><button type="button" class="mrt-btn" data-ed="annuler">Annuler</button><button type="button" class="mrt-btn is-principal" data-ed="enregistrer">Enregistrer</button></span></div>';
      return '<div class="lg-carte-pied">' + (x._nouveau ? '<span></span>' : '<button type="button" class="mrt-lien" data-ed="replier">Replier</button>') + supprimer + '</div>';
    }
    function saisieLogement(l) {
      return '<div class="lg-carte is-ouverte' + (option(l) ? ' is-option' : '') + '" data-k="' + l._k + '"><div class="lg-reglages">' + choixE('statut', 'État', STATUTS, l.statut || 'confirme') + '</div>' +
        '<div class="lg-grille">' + champE('nom', 'Nom', l.nom, 'text', ' maxlength="100"') + champE('url', 'Lien', l.url, 'url', ' maxlength="500" placeholder="https://"') +
        '<div class="lg-champ lg-large"><label>Adresse</label><div class="lg-auto"><input class="mrt-champ" data-f="adresse" type="text" value="' + esc(l.adresse || '') + '" maxlength="200" placeholder="Commence à taper l\'adresse"></div></div>' +
        quandE('arrivee', 'Arrivée', l.arrivee) + quandE('depart', 'Départ', l.depart) +
        champE('prix', 'Prix (€)', l.prix != null ? String(l.prix).replace('.', ',') : '', 'text', ' inputmode="decimal"') + '</div>' + pied(l, 'logement') + '</div>';
    }
    function saisieTrajet(t) {
      const voiture = t.type === 'voiture', ar = allerRetour(t);
      const sens = (pre, lib) => '<div class="lg-sens"><span class="lg-sens-t">' + lib + '</span><div class="lg-sens-l">' +
        '<div class="lg-champ"><label>De</label><input class="mrt-champ" data-f="' + pre + 'lieu_depart" value="' + esc(t[pre + 'lieu_depart'] || '') + '" maxlength="100"></div>' +
        (voiture ? '' : quandE(pre + 'depart', 'Départ', t[pre + 'depart'])) +
        '<div class="lg-champ"><label>À</label><input class="mrt-champ" data-f="' + pre + 'lieu_arrivee" value="' + esc(t[pre + 'lieu_arrivee'] || '') + '" maxlength="100"></div>' +
        (voiture ? '' : quandE(pre + 'arrivee', 'Arrivée', t[pre + 'arrivee'])) + '</div></div>';
      return '<div class="lg-carte is-ouverte' + (option(t) ? ' is-option' : '') + '" data-k="' + t._k + '"><div class="lg-reglages">' + choixE('type', 'Mode', TYPES_TRAJET, t.type || 'train') +
        '<label class="lg-reglage lg-bascule"><span class="mrt-coche"><input type="checkbox" data-ed-coche="ar"' + (ar ? ' checked' : '') + '></span>Aller-retour</label>' +
        choixE('statut', 'État', STATUTS, t.statut || 'confirme') + '</div>' +
        sens('', ar ? 'Aller' : 'Trajet') + (ar ? sens('retour_', 'Retour') : '') +
        '<div class="lg-grille">' + champE('prix', ar ? 'Prix de l\'aller-retour (€)' : 'Prix (€)', t.prix != null ? String(t.prix).replace('.', ',') : '', 'text', ' inputmode="decimal"') +
        champE('url', 'Lien de réservation', t.url, 'url', ' maxlength="500" placeholder="https://"') + '</div>' + pied(t, 'trajet') + '</div>';
    }
    function rubrique(r) {
      const box = zone.querySelector('.lg-cartes[data-r="' + r + '"]');
      const l = liste(r), actifs = vus(l), nr = l.filter(x => x.statut === 'non_retenu' && !ouvert(x));
      const f = x => (ouvert(x) ? (r === 'logement' ? saisieLogement(x) : saisieTrajet(x)) : resume(x, r));
      box.innerHTML = actifs.map(f).join('') +
        (!page && nr.length ? '<button type="button" class="mrt-lien lg-replie" data-ed="non-retenus" aria-expanded="' + E.nonRetenus[r] + '">Non retenus (' + nr.length + ')</button>' + (E.nonRetenus[r] ? nr.map(f).join('') : '') : '') +
        '<button type="button" class="mrt-btn lg-ajouter" data-ed="ajouter" title="Ajouter un ' + (r === 'logement' ? 'logement' : 'transport') + '" aria-label="Ajouter un ' + (r === 'logement' ? 'logement' : 'transport') + '">' + window.mrtIcone.plus + (r === 'logement' ? 'Logement' : 'Transport') + '</button>';
      if (r === 'logement') {
        box.querySelectorAll('.lg-carte.is-ouverte').forEach(el => {
          const x = E.logements.find(y => y._k === el.dataset.k);
          autocompletion(el.querySelector('.lg-auto'), async (q, signal) => {
            if (q.length < 3) return [];
            const s = await suggerer(q, c, signal);
            if (!s) return s;
            return s.map(a => ({ texte: a.texte, aside: distance(km(c, a)) ? distance(km(c, a)) + ' du départ' : '', valeur: a }));
          }, it => { Object.assign(x, { adresse: it.texte, latitude: it.valeur.latitude, longitude: it.valeur.longitude }); el.querySelector('[data-f="adresse"]').value = it.texte; if (carte) carte.maj(); }, 300);
        });
        if (carte) carte.maj();
      }
      total();
    }

    // Sous le nom de l'onglet Logistique (Objectif, n° 123) : le total ; à défaut, ce qui est noté.
    function resumer() {
      if (!info) return;
      const t = totalDe(c, E), la = [[vus(E.logements), 'logement'], [vus(E.trajets), 'transport'], [articlesDe(E), 'matériel'], [vide(c.logistique) || '', 'notes']].filter(x => x[0].length).map(x => x[1]).join(', ');
      info(t > 0 ? 'Total ' + euros(t) : la ? la[0].toUpperCase() + la.slice(1) : 'À remplir');
    }
    // --- Total (dossard + confirmés), le même en page et en fiche ---
    function total() {
      const z = zone.querySelector('.lg-total');
      if (!z) return;
      const t = totalDe(c, E), opt = optionsDe(E);
      resumer();
      const parties = [['Dossard', Number(c.prix) || 0], ['Logement', somme(E.logements, confirme)], ['Transport', somme(E.trajets, confirme)]].filter(p => p[1] > 0);
      z.innerHTML = t > 0 ? '<button type="button" class="mrt-lien" data-ed="detail" aria-expanded="' + E.detail + '">Total ' + euros(t) + '</button>' +
        (E.detail ? '<div class="lg-detail">' + parties.map(p => '<span>' + p[0] + ' ' + euros(p[1]) + '</span>').join('') + (opt ? '<span class="lg-opt">En option : ' + euros(opt) + '</span>' : '') + '</div>' : '') : '';
    }
    // --- Matos : une ligne par article (case Pris, nom, Imposé, équipement, crayon, poubelle) ; le crayon ouvre ses réglages ---
    function matos() {
      const box = zone.querySelector('.lg-matos');
      const articles = articlesDe(E);
      resumer();
      const cpt = zone.querySelector('.lg-matos-t .lg-compte');
      if (cpt) cpt.textContent = articles.length ? comptePris(articles) : '';
      const jj = zone.querySelector('.lg-matos-t [data-ed="jour-j"]');
      if (jj) jj.hidden = !articles.length;
      // Une ligne : la case Pris, puis le nom, Imposé et l'équipement ; toucher le nom (chevron ›) ouvre la petite feuille de l'article.
      const ligne = m => {
        const choisi = E.equipements.find(e => e.id === m.equipement);
        return '<div class="lg-art-b" data-article="' + esc(m.article) + '"><div class="lg-art"><label class="lg-art-case"><span class="mrt-coche"><input type="checkbox" data-ed-coche="pris"' + (m.pris ? ' checked' : '') + ' aria-label="Pris : ' + esc(m.fiche.nom) + '"></span></label>' +
          '<span class="lg-art-ouvrir mrt-zone" role="button" tabindex="0" data-ed="regler" aria-label="Modifier ' + esc(m.fiche.nom) + '"><span class="lg-art-nom">' + esc(m.fiche.nom) + '</span>' +
          (m.impose ? '<span class="lg-impose">Imposé</span>' : '') + (choisi ? '<span class="lg-equip">' + esc(nomEquip(choisi)) + '</span>' : '') + '<span class="lg-art-chev">' + window.mrtIcone.droite + '</span></span></div></div>';
      };
      box.innerHTML = '<div class="lg-ranger"' + (E.ajout ? '' : ' hidden') + '><span class="lg-reglage"><span>Ranger dans</span>' + pastilles('ranger', Object.entries(GROUPES_COURTS), E.ranger) + '</span>' +
        '<label class="lg-reglage lg-bascule"><span class="mrt-coche"><input type="checkbox" data-ed-coche="impose-ajout"' + (E.imposeAjout ? ' checked' : '') + '></span>Imposé</label></div>' +
        '<div class="lg-ajout"><div class="lg-auto lg-auto-matos"><input class="mrt-champ" type="text" maxlength="80" placeholder="Ajouter un article" aria-label="Ajouter un article"></div>' +
        (window.mrtListes ? '<button type="button" class="mrt-btn" data-ed="listes" title="Ajouter des listes de matériel">Listes</button>' : '') + '</div>' +
        // (73) Après « Ajouter n articles » : le compte et « Annuler », jusqu'au changement suivant du matériel.
        (E.annonce ? '<p class="lg-ajoutes" role="status">' + E.annonce.length + (E.annonce.length > 1 ? ' articles ajoutés' : ' article ajouté') + '<button type="button" class="mrt-lien" data-ed="annuler-ajout">Annuler</button></p>' : '') + parGroupe(articles, ligne);
      E.ajoutes = E.annonce; E.annonce = null;
      // « Ranger dans » et « Imposé » (61) : au premier toucher du champ d'ajout, au-dessus de lui ; la page défile d'autant, il reste sous le doigt.
      if (!E.ajout) box.querySelector('.lg-auto-matos input').addEventListener('focus', e => {
        const y = e.target.getBoundingClientRect().top;
        E.ajout = true; box.querySelector('.lg-ranger').hidden = false;
        let d = box.parentElement; while (d && !(d.scrollHeight > d.clientHeight && /auto|scroll/.test(getComputedStyle(d).overflowY))) d = d.parentElement;
        (d || document.scrollingElement).scrollTop += e.target.getBoundingClientRect().top - y;
      }, { once: true });
      const dans = new Set(E.matos.map(m => m.article));
      autocompletion(box.querySelector('.lg-auto'), async q => {
        if (!q) return [];
        const s = sans(q);
        const connus = E.catalogue.filter(a => !dans.has(a.id) && sans(a.nom).includes(s)).slice(0, 6).map(a => ({ texte: a.nom, html: esc(a.nom), aside: 'déjà dans ton matériel', valeur: a }));
        return E.catalogue.some(a => sans(a.nom) === s) ? connus : connus.concat([{ texte: q, html: 'Ajouter « ' + esc(q) + ' » comme nouvel article', aside: 'Entrée', valeur: null }]);
      }, async it => {
        let a = it.valeur;
        if (!a) { a = { id: uuid(), nom: it.texte.slice(0, 80), groupe: E.ranger, ordre: E.catalogue.length, _nouveau: true }; E.catalogue.push(a); }
        else if (a.groupe !== E.ranger) { a.groupe = E.ranger; a._groupe = true; majArticle(a, { groupe: a.groupe }); } // rangé dans le groupe choisi, pour les autres courses aussi
        E.retires.delete(a.id);
        const m = { article: a.id, impose: E.imposeAjout, pris: false, equipement: null, _nouveau: !E.matosAvant.has(a.id) };
        E.matos.push(m);
        if (page) {
          let ok = true;
          if (a._nouveau) { ok = await ecrire(sb().from('materiel_catalogue').insert({ id: a.id, nom: a.nom, groupe: a.groupe, categorie: 'Autre', ordre: a.ordre })); a._nouveau = false; }
          if (ok) ok = await ecrire(sb().from('course_materiel').insert({ course: c.id, article: a.id, impose: m.impose, pris: false, equipement: null }));
          m._nouveau = false; E.matosAvant.add(a.id);
          message(ok);
        }
        matos();
        const champ = zone.querySelector('.lg-auto-matos input'); if (champ) champ.focus();
      });
    }
    // Listes de matériel (64 à 68, listes-materiel.js) : leurs articles arrivent non pris, non imposés, sans équipement (page : aussitôt en base ;
    // fiche : avec la fiche) ; « Annuler » (73) retire ceux-là seulement.
    async function ajouterArticles(ids) {
      const neufs = ids.filter(a => !E.matos.some(m => m.article === a)).map(a => ({ article: a, impose: false, pris: false, equipement: null, _nouveau: !E.matosAvant.has(a) }));
      if (page) {
        if (!await ecrire(sb().from('course_materiel').insert(neufs.map(m => ({ course: c.id, article: m.article, impose: false, pris: false, equipement: null }))))) return false;
        neufs.forEach(m => { m._nouveau = false; E.matosAvant.add(m.article); });
      } else neufs.forEach(m => E.retires.delete(m.article));
      E.matos.push(...neufs); E.annonce = neufs.map(m => m.article);
      message(); matos();
      return true;
    }
    async function annulerAjout() {
      const ids = E.ajoutes || [];
      if (page) { if (!message(await ecrire(sb().from('course_materiel').delete().eq('course', c.id).in('article', ids)))) return; ids.forEach(a => E.matosAvant.delete(a)); }
      else ids.filter(a => E.matosAvant.has(a)).forEach(a => E.retires.add(a));
      E.matos = E.matos.filter(m => !ids.includes(m.article));
      matos();
    }
    const volet = page && zone.closest('.pc-volet'); // l'annonce s'en va aussi quand on quitte l'onglet
    if (volet) new MutationObserver(() => { const z = volet.hidden && zone.querySelector('.lg-ajoutes'); if (z) z.remove(); }).observe(volet, { attributes: true, attributeFilter: ['hidden'] });
    // Petite feuille d'un article (59, 60, 62, 63) : nom, Ranger dans, Imposé, équipement ; « Enregistrer » (page : aussitôt en base ;
    // fiche : avec la fiche) ; « Retirer de la course » seul en bas, avec confirmation (l'article reste au catalogue).
    async function retirerArticle(m) {
      E.matos = E.matos.filter(y => y !== m);
      if (page) { message(await ecrire(sb().from('course_materiel').delete().eq('course', c.id).eq('article', m.article))); E.matosAvant.delete(m.article); }
      else if (E.matosAvant.has(m.article)) E.retires.add(m.article);
      matos();
    }
    function feuilleArticle(m) {
      const a = E.catalogue.find(y => y.id === m.article) || { nom: m.fiche.nom };
      const type = typeDe(a.nom), equips = type ? E.equipements.filter(e => e.type === type && e.actif !== false) : [];
      let groupe = groupeDe(a);
      const f = feuille('Modifier l\'article', '<form class="lg-form lg-form-art" id="lg-feuille-form" novalidate>' +
        '<div class="lg-champ"><label for="lg-art-nom">Nom</label><input class="mrt-champ" id="lg-art-nom" name="nom" maxlength="80" value="' + esc(a.nom) + '"></div>' +
        '<div class="lg-champ"><span class="fc-libelle">Ranger dans</span>' + pastilles('groupe', Object.entries(GROUPES_COURTS), groupe) + '</div>' +
        '<label class="lg-bascule"><span class="mrt-coche"><input type="checkbox" name="impose"' + (m.impose ? ' checked' : '') + '></span>Imposé</label>' +
        (equips.length ? '<div class="lg-champ"><label for="lg-art-eq">Équipement</label><select class="mrt-champ" id="lg-art-eq" name="equipement"><option value="">—</option>' +
          equips.map(e => '<option value="' + esc(e.id) + '"' + (e.id === m.equipement ? ' selected' : '') + '>' + esc(nomEquip(e)) + '</option>').join('') + '</select></div>' : '') +
        '<div class="lg-bas-seul"><button type="button" class="mrt-btn is-danger" data-art-retirer>' + POUBELLE + 'Retirer de la course</button></div></form>');
      const form = f.el.querySelector('form');
      form.addEventListener('click', async ev => {
        const g = ev.target.closest('[data-ed="groupe"]');
        if (g) { groupe = g.dataset.v; form.querySelectorAll('[data-ed="groupe"]').forEach(x => { x.setAttribute('aria-pressed', String(x === g)); x.classList.toggle('is-on', x === g); }); return; }
        if (ev.target.closest('[data-art-retirer]')) {
          if (!await window.mrtConfirmer({ texte: 'Retirer « ' + a.nom + ' » de cette course ? Il reste dans ton catalogue.', action: 'Retirer', danger: true })) return;
          f.fermer(); retirerArticle(m);
        }
      });
      form.addEventListener('submit', ev => {
        ev.preventDefault();
        const nom = form.nom.value.trim().slice(0, 80);
        if (a.id && nom && nom !== a.nom) { a.nom = nom; a._nom = true; majArticle(a, { nom }); }
        if (a.id && groupe !== groupeDe(a)) { a.groupe = groupe; a._groupe = true; majArticle(a, { groupe }); }
        const impose = form.impose.checked, equipement = form.equipement ? form.equipement.value || null : m.equipement;
        if (impose !== !!m.impose || equipement !== m.equipement) { m.impose = impose; m.equipement = equipement; majMatos(m, { impose, equipement }); }
        f.fermer(); matos();
      });
    }
    // Page : chaque réglage du matos s'enregistre aussitôt.
    const majMatos = (m, patch) => (page ? ecrire(sb().from('course_materiel').update(patch).eq('course', c.id).eq('article', m.article)).then(message) : null);
    const majArticle = (a, patch) => (page ? ecrire(sb().from('materiel_catalogue').update(patch).eq('id', a.id)).then(message) : null);
    function message(ok) { const z = zone.querySelector('.lg-msg'); if (z) z.textContent = ok === false ? 'Enregistrement impossible. Réessaie dans un moment.' : ''; return ok; }

    function tout() {
      const notes = page && c.logistique ? '<div class="mrt-rubrique"><h4 class="mrt-rub-titre lg-rub-titre">Notes complémentaires</h4><p>' + esc(c.logistique).replace(/\n/g, '<br>') + '</p></div>' : '';
      zone.innerHTML = '<div class="lg-ed" data-mode="' + mode + '"><div class="lg-total"></div><div class="lg-plan"></div>' +
        '<div class="mrt-rubrique"><h4 class="mrt-rub-titre lg-rub-titre">Logement</h4><div class="lg-cartes" data-r="logement"></div></div>' +
        '<div class="mrt-rubrique"><h4 class="mrt-rub-titre lg-rub-titre">Transport</h4><div class="lg-cartes" data-r="trajet"></div></div>' +
        '<div class="mrt-rubrique"><h4 class="mrt-rub-titre lg-rub-titre lg-titre lg-matos-t">Matériel <span class="lg-compte"></span>' + (page ? '<span class="lg-actions"><button type="button" class="mrt-btn" data-ed="jour-j">Jour J</button></span>' : '') + '</h4><div class="lg-matos"></div></div>' +
        notes + '<p class="lg-msg" role="status"></p></div>';
      carte = plan(zone.querySelector('.lg-plan'), c, () => E.logements.filter(l => l.statut !== 'non_retenu'));
      rubrique('logement'); rubrique('trajet'); matos();
    }
    async function recharger() {
      const d = await charger(c.id);

      const k = x => Object.assign({}, x, { _k: x.id });
      E.logements = d.logements.map(k); E.trajets = d.trajets.map(k);
      E.catalogue = d.catalogue.map(a => Object.assign({}, a)); E.matos = d.matos.map(m => Object.assign({}, m)); E.equipements = d.equipements;
      E.matosAvant = new Set(d.matos.map(m => m.article));
      E.charge = true;
      if (page) cache[c.id] = d;
      tout();
      // Départ sans coordonnées : cherchées d'après le lieu, après l'affichage.
      if (c.latitude == null) situer(c).then(ok => {
        if (!ok) return;
        if (carte) carte.maj();
        zone.querySelectorAll('.lg-cartes').forEach(b => rubrique(b.dataset.r)); // distances au départ
      });
      return d;
    }

    // --- Enregistrement d'une carte (page) ou de toutes (fiche) ---
    const videLogement = l => !vide(l.nom) && !vide(l.adresse) && l.prix == null && !vide(l.url) && !l.arrivee && !l.depart;
    const videTrajet = t => !vide(t.lieu_depart) && !vide(t.lieu_arrivee) && t.prix == null && !vide(t.url) && !t.depart && !t.arrivee;
    async function ecrireLogement(l, id) {
      if (vide(l.adresse) && l.latitude == null) { const s = await suggerer(l.adresse, c); if (s && s[0]) { l.latitude = s[0].latitude; l.longitude = s[0].longitude; } }
      const p = { nom: String(l.nom).trim(), adresse: vide(l.adresse), url: vide(l.url), prix: l.prix == null ? null : Number(l.prix), arrivee: l.arrivee || null, depart: l.depart || null,
        statut: l.statut || 'confirme', latitude: vide(l.adresse) ? l.latitude : null, longitude: vide(l.adresse) ? l.longitude : null };
      return ecrire(l._nouveau ? sb().from('logements').insert(Object.assign({ course: id }, p)) : sb().from('logements').update(p).eq('id', l.id));
    }
    function ecrireTrajet(x, id) {
      const ar = allerRetour(x), voiture = x.type === 'voiture';
      const p = { type: x.type || 'train', sens: x.sens === 'retour' && !ar ? 'retour' : 'aller', prix_aller_retour: ar, statut: x.statut || 'confirme',
        lieu_depart: vide(x.lieu_depart), lieu_arrivee: vide(x.lieu_arrivee), depart: voiture ? null : x.depart || null, arrivee: voiture ? null : x.arrivee || null,
        retour_lieu_depart: ar ? vide(x.retour_lieu_depart) : null, retour_lieu_arrivee: ar ? vide(x.retour_lieu_arrivee) : null,
        retour_depart: ar && !voiture ? x.retour_depart || null : null, retour_arrivee: ar && !voiture ? x.retour_arrivee || null : null,
        url: vide(x.url), prix: x.prix == null ? null : Number(x.prix) };
      return ecrire(x._nouveau ? sb().from('trajets').insert(Object.assign({ course: id }, p)) : sb().from('trajets').update(p).eq('id', x.id));
    }
    // Les options passées en Non retenu à la confirmation d'une autre (« Garder les autres options ? » : non).
    const retirerOptions = async () => { let ok = true; for (const [r, x] of E.aRetirer) if (!x._nouveau) ok = (await ecrire(sb().from(r === 'logement' ? 'logements' : 'trajets').update({ statut: 'non_retenu' }).eq('id', x.id))) && ok; E.aRetirer = []; return ok; };

    // --- Événements ---
    const element = el => { const k = el.closest('[data-k]'); if (!k) return null; return E.logements.find(x => x._k === k.dataset.k) || E.trajets.find(x => x._k === k.dataset.k); };
    const rubriqueDe = el => el.closest('.lg-cartes').dataset.r;
    const articleDe = el => { const b = el.closest('[data-article]'); return b && E.matos.find(m => m.article === b.dataset.article); };
    // Page : une seule carte dépliée ; la quitter sans enregistrer rend ses valeurs d'avant.
    const fermerOuverte = () => {
      if (!page || !E.avant) return;
      const [r, x, copie] = E.avant;
      if (x._nouveau) { const l = liste(r); l.splice(l.indexOf(x), 1); } else Object.keys(x).forEach(k => delete x[k]), Object.assign(x, copie);
      E.aRetirer.forEach(([, y, s]) => { y.statut = s; }); E.aRetirer = [];
      E.ouverts.delete(x._k); E.avant = null;
    };
    // Ligne d'un article : Entrée ou Espace ouvrent sa feuille, comme un toucher.
    zone.addEventListener('keydown', ev => { const o = ev.target.closest('.lg-art-ouvrir'); if (o && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); o.click(); } });
    zone.addEventListener('click', async ev => {
      const b = ev.target.closest('[data-ed]');
      if (!b || !zone.contains(b)) return;
      const act = b.dataset.ed;
      if (act === 'detail') { E.detail = !E.detail; total(); return; }
      if (act === 'jour-j') { jourJ(c, E, () => matos()); return; }
      if (act === 'allumer') { if (carte) carte.allumer(b.closest('[data-k]').dataset.k); return; }
      // Matos
      if (act === 'ranger') { E.ranger = b.dataset.v; matos(); const champ = zone.querySelector('.lg-auto-matos input'); if (champ) champ.focus(); return; }
      if (act === 'groupe') { const m = articleDe(b), a = m && E.catalogue.find(x => x.id === m.article); if (a) { a.groupe = b.dataset.v; a._groupe = true; majArticle(a, { groupe: a.groupe }); matos(); } return; }
      if (act === 'listes') { window.mrtListes.surCourse({ page, articles: () => articlesDe(E), catalogue: () => E.catalogue, ajouter: ajouterArticles }); return; }
      if (act === 'annuler-ajout') { b.disabled = true; await annulerAjout(); return; }
      if (act === 'regler') { const m = articleDe(b); if (m) feuilleArticle(m); return; }
      const r = b.closest('.lg-cartes') ? rubriqueDe(b) : null;
      if (act === 'ajouter') {
        fermerOuverte(); if (page) { rubrique('logement'); rubrique('trajet'); }
        const x = r === 'logement' ? { _k: uuid(), _nouveau: true, statut: 'option' } : { _k: uuid(), _nouveau: true, statut: 'option', type: 'train', sens: 'aller', prix_aller_retour: false };
        liste(r).push(x); E.ouverts.add(x._k); if (page) E.avant = [r, x, null];
        rubrique(r);
        const champ = zone.querySelector('[data-k="' + x._k + '"] input[data-f]'); if (champ) champ.focus();
        return;
      }
      if (act === 'non-retenus') { E.nonRetenus[r] = !E.nonRetenus[r]; rubrique(r); return; }
      const x = element(b);
      if (!x) return;
      if (act === 'deplier') {
        if (page) { fermerOuverte(); E.avant = [r, x, Object.assign({}, x)]; rubrique('logement'); rubrique('trajet'); }
        E.ouverts.add(x._k); rubrique(r);
        const champ = zone.querySelector('[data-k="' + x._k + '"] input[data-f], [data-k="' + x._k + '"] select'); if (champ) champ.focus({ preventScroll: true });
        return;
      }
      if (act === 'replier') { E.ouverts.delete(x._k); rubrique(r); return; }
      if (act === 'annuler') { fermerOuverte(); rubrique('logement'); rubrique('trajet'); return; }
      if (act === 'enregistrer') {
        if (r === 'logement' && !vide(x.nom)) { const champ = zone.querySelector('[data-k="' + x._k + '"] [data-f="nom"]'); champ.setAttribute('aria-invalid', 'true'); champ.focus(); message(); zone.querySelector('.lg-msg').textContent = 'Indique le nom du logement.'; return; }
        b.disabled = true;
        const ok = (await (r === 'logement' ? ecrireLogement(x, c.id) : ecrireTrajet(x, c.id))) && (await retirerOptions());
        E.avant = null; E.ouverts.clear();
        await recharger(); message(ok);
        return;
      }
      if (act === 'supprimer') {
        if (!x._nouveau && !await window.mrtConfirmer({ texte: r === 'logement' ? 'Supprimer ce logement ?' : 'Supprimer ce transport ?', action: 'Supprimer', danger: true })) return;
        if (page) { E.avant = null; E.ouverts.clear(); message(await ecrire(sb().from(r === 'logement' ? 'logements' : 'trajets').delete().eq('id', x.id))); await recharger(); return; }
        if (!x._nouveau) E.suppr[r].add(x.id);
        const l = liste(r); l.splice(l.indexOf(x), 1); rubrique(r);
      }
    });
    // Survol d'un logement : son repère s'allume sur la carte.
    zone.addEventListener('mouseover', ev => { const k = ev.target.closest('.lg-cartes[data-r="logement"] [data-k]'); if (carte) carte.allumer(k ? k.dataset.k : null); });
    zone.addEventListener('mouseleave', () => { if (carte) carte.allumer(null); });
    zone.addEventListener('input', ev => {
      const f = ev.target.dataset.f, x = f && element(ev.target);
      if (!x) return;
      if (f.includes(':')) {
        const base = f.split(':')[0], k = ev.target.closest('[data-k]');
        x[base] = assembler(k.querySelector('[data-f="' + base + ':d"]').value, k.querySelector('[data-f="' + base + ':h"]').value);
      } else if (f === 'prix') x.prix = num(ev.target.value);
      else x[f] = ev.target.value;
      if (f === 'adresse') { x.latitude = null; x.longitude = null; } // saisie à la main : coordonnées cherchées à l'enregistrement
      if (f === 'prix') total();
    });
    zone.addEventListener('change', async ev => {
      const t = ev.target;
      // Matos : Pris, Imposé, équipement, nom.
      if (t.dataset.edCoche === 'impose-ajout') { E.imposeAjout = t.checked; return; }
      const m = articleDe(t);
      if (m && t.dataset.edCoche === 'pris') { m.pris = t.checked; majMatos(m, { pris: m.pris }); matos(); return; }
      if (m && t.dataset.edCoche === 'impose') { m.impose = t.checked; majMatos(m, { impose: m.impose }); matos(); return; }
      if (m && t.hasAttribute('data-ed-equip')) { m.equipement = t.value || null; majMatos(m, { equipement: m.equipement }); matos(); return; }
      if (m && t.hasAttribute('data-ed-nom')) {
        const a = E.catalogue.find(y => y.id === m.article), nom = t.value.trim().slice(0, 80);
        if (a && nom && nom !== a.nom) { a.nom = nom; a._nom = true; majArticle(a, { nom }); }
        matos(); return;
      }
      // Réglages d'une carte : Mode, État, Aller-retour (la carte est redessinée).
      const k = t.dataset.edSel || (t.dataset.edCoche === 'ar' ? 'ar' : null), x = k && element(t);
      if (!x) return;
      const r = rubriqueDe(t);
      if (k === 'ar') {
        x.prix_aller_retour = t.checked;
        if (x.prix_aller_retour) { if (!x.retour_lieu_depart) x.retour_lieu_depart = x.lieu_arrivee || ''; if (!x.retour_lieu_arrivee) x.retour_lieu_arrivee = x.lieu_depart || ''; }
      } else x[k] = t.value;
      // Confirmer : les autres options de la rubrique restent-elles ? Non : elles passent en Non retenu (visibles dans la fiche seulement).
      if (k === 'statut' && t.value === 'confirme') {
        const autres = liste(r).filter(y => y !== x && option(y));
        if (autres.length && await window.mrtConfirmer({ texte: (r === 'logement' ? 'Passer les autres logements en option' : 'Passer les autres transports en option') + ' en Non retenu ?', action: 'Passer en Non retenu', annuler: 'Les garder' })) {
          autres.forEach(y => { E.aRetirer.push([r, y, y.statut]); y.statut = 'non_retenu'; });
        }
      }
      rubrique(r);
    });

    // Fiche : contrôle puis enregistrement de tout, après celui de la course.
    function valider() {
      if (!E.charge) return null;
      const manque = E.logements.find(l => !(l._nouveau && videLogement(l)) && !vide(l.nom));
      if (!manque) return null;
      E.ouverts.add(manque._k); rubrique('logement');
      const champ = zone.querySelector('[data-k="' + manque._k + '"] [data-f="nom"]'); if (champ) { champ.setAttribute('aria-invalid', 'true'); champ.focus(); }
      return 'Indique le nom de chaque logement.';
    }
    async function enregistrer(id) {
      if (!E.charge) return true;
      let ok = true;
      const t = async p => { ok = (await p) && ok; };
      E.aRetirer = E.aRetirer.filter(([, y]) => !E.suppr.logement.has(y.id) && !E.suppr.trajet.has(y.id));
      for (const x of E.suppr.logement) await t(ecrire(sb().from('logements').delete().eq('id', x)));
      for (const x of E.suppr.trajet) await t(ecrire(sb().from('trajets').delete().eq('id', x)));
      for (const l of E.logements) if (!(l._nouveau && videLogement(l))) await t(ecrireLogement(l, id));
      for (const x of E.trajets) if (!(x._nouveau && videTrajet(x))) await t(ecrireTrajet(x, id));
      E.aRetirer = [];
      const nouveaux = E.catalogue.filter(a => a._nouveau && E.matos.some(m => m.article === a.id));
      if (nouveaux.length) await t(ecrire(sb().from('materiel_catalogue').insert(nouveaux.map(a => ({ id: a.id, nom: a.nom, groupe: a.groupe, categorie: 'Autre', ordre: a.ordre })))));
      for (const a of E.catalogue.filter(y => (y._groupe || y._nom) && !y._nouveau)) await t(ecrire(sb().from('materiel_catalogue').update({ groupe: a.groupe, nom: a.nom }).eq('id', a.id)));
      for (const a of E.retires) await t(ecrire(sb().from('course_materiel').delete().eq('course', id).eq('article', a)));
      const neufs = E.matos.filter(m => m._nouveau);
      if (neufs.length) await t(ecrire(sb().from('course_materiel').insert(neufs.map(m => ({ course: id, article: m.article, impose: !!m.impose, pris: !!m.pris, equipement: m.equipement || null })))));
      for (const m of E.matos.filter(y => !y._nouveau)) await t(ecrire(sb().from('course_materiel').update({ impose: !!m.impose, pris: !!m.pris, equipement: m.equipement || null }).eq('course', id).eq('article', m.article)));
      delete cache[id];
      return ok;
    }
    recharger();
    return { valider, enregistrer };
  }

  // ===================== Page de la course =====================
  // Le contenu du volet Logistique de la page (objectif.js), rempli une fois les données lues.
  const html = () => '<div class="lg-corps"></div>';
  function brancher(el, c) {
    const zone = el.querySelector('#logistique > .lg-corps'), sous = el.querySelector('#pc-onglet-logistique .pc-onglet-info'); // Objectif, n° 123
    if (zone) bloc(zone, c, 'page', t => { if (sous) sous.textContent = t; });
  }
  function edition(zone, c) { return bloc(zone, c, 'fiche'); }

  // ===================== En un coup d'œil : « Ta course approche » (J-5) =====================
  function approche(zone, c) {
    charger(c.id).then(S => {
      const l = S.logements.find(confirme), t = S.trajets.find(confirme), articles = articlesDe(S), pris = articles.filter(a => a.pris).length;
      const lignes = [];
      if (l) lignes.push('Logement : ' + esc(l.nom) + (l.arrivee ? ' · arrivée ' + esc(quand(l.arrivee)) : ''));
      if (t) lignes.push(esc(typeLib(t)) + ' : ' + esc([t.depart && t.type !== 'voiture' ? quand(t.depart) : '', t.lieu_depart].filter(Boolean).join(', ') || titreTrajet(t)));
      if (!lignes.length && !articles.length) { zone.hidden = true; return; }
      zone.innerHTML = lignes.map(x => '<p class="lg-approche-l">' + x + '</p>').join('') +
        (articles.length ? '<div class="lg-jauge" role="img" aria-label="' + pris + ' sur ' + articles.length + ' pris"><i style="width:' + Math.round(100 * pris / articles.length) + '%"></i></div>' +
          '<p class="lg-approche-b"><span>Matériel : ' + comptePris(articles) + '</span><button type="button" class="mrt-btn" data-lg-act="jour-j">Jour J</button></p>' : '');
      const b = zone.querySelector('[data-lg-act="jour-j"]');
      if (b) b.addEventListener('click', () => jourJ(c, S, () => approche(zone, c)));
    });
  }

  // ----- Petite feuille (29 nov. 2026) : glisse du bas sur téléphone, centrée sur ordinateur ; croix, Échap, toucher à côté ou retour la ferment -----
  // Sert à modifier un article du matos et un équipement de Mon matériel, par-dessus la liste (qui garde sa place).
  // opts.bouton : le bouton du bas à la place d'« Enregistrer » ; opts.surFermer : prévenu, quelle que soit la façon (« Proposer un objectif »).
  // opts.formulaire : l'identifiant du formulaire que valide « Enregistrer » ; opts.modifie() : y a-t-il une saisie à perdre (sinon : un champ a changé) ;
  // opts.sansQuestion : se ferme sans demander. Une feuille peut s'ouvrir par-dessus une autre : seule celle du dessus répond à Échap et au retour.
  const PILE = [];
  function feuille(titre, corps, opts) {
    opts = opts || {};
    const moi = { avaler: false }; // avaler : le prochain retour vient de la feuille du dessus, qui se ferme
    const voile = document.createElement('div');
    voile.className = 'mc-voile lg-voile';
    voile.innerHTML = '<div class="mc-panneau mc-etroit mc-court lg-feuille" role="dialog" aria-modal="true" aria-label="' + esc(titre) + '" tabindex="-1"><div class="mc-corps">' +
      // Comme toutes les fenêtres (audit, lot 2c) : la croix en haut ferme sans enregistrer, « Enregistrer » collé en bas.
      '<div class="pc-barre"><h2 class="lg-feuille-t">' + esc(titre) + '</h2>' +
      '<button type="button" class="mrt-rond is-fermer" data-feuille-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
      '<div class="lg-feuille-c">' + corps + '</div>' +
      '<div class="mc-pied">' + (opts.bouton || '<button type="submit" form="' + (opts.formulaire || 'lg-feuille-form') + '" class="mrt-btn is-principal">Enregistrer</button>') + '</div></div></div>';
    document.body.appendChild(voile);
    moi.el = voile; PILE.push(moi);
    window.mrtFeuilleOuverte = true;
    const avant = document.documentElement.classList.contains('mc-ouvert');
    document.documentElement.classList.add('mc-ouvert');
    let ouverte = true;
    // Échap ferme la feuille seule (pas la page de la course dessous) ; le retour du téléphone aussi.
    const dessus = () => PILE[PILE.length - 1] === moi;
    const echap = e => { if (e.key === 'Escape' && dessus() && !document.querySelector('.mrt-dialogue')) { e.stopImmediatePropagation(); e.preventDefault(); demander(); } };
    // Fermer sans enregistrer (croix, Échap, clic à côté, retour) après une saisie : on demande d'abord.
    const etat = () => [...voile.querySelectorAll('input, select, textarea')].map(x => (x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value)).join('\u0001');
    const depart = etat();
    const change = () => !opts.sansQuestion && (opts.modifie ? opts.modifie() : etat() !== depart);
    const demander = async () => { if (change() && !(await window.mrtConfirmer(window.mrtAbandon))) return; fermer(); };
    // Le retour du téléphone ne ferme que la feuille (la page de la course dessous l'ignore tant que la feuille est ouverte) ;
    // après une saisie, la feuille reste le temps de la question, son entrée d'historique remise.
    // Ce retour est celui de la feuille : ni la page de la course ni la fiche ouvertes dessous ne le voient (elles se fermeraient).
    const retour = async e => {
      if (!dessus()) return;
      e.stopImmediatePropagation();
      if (moi.avaler) { moi.avaler = false; return; }
      if (change()) {
        try { history.pushState(Object.assign({}, history.state, { lgFeuille: true }), ''); } catch (e) { /* sans historique */ }
        if (!(await window.mrtConfirmer(window.mrtAbandon))) return;
        fermer(); return;
      }
      fermer(true);
    };
    const fermer = parRetour => {
      if (!ouverte) return; ouverte = false;
      PILE.splice(PILE.indexOf(moi), 1);
      const dessous = PILE[PILE.length - 1];
      window.mrtFeuilleOuverte = !!dessous;
      voile.remove();
      if (dessous) dessous.el.querySelector('.mc-panneau').focus({ preventScroll: true });
      if (opts.surFermer) opts.surFermer();
      if (!avant) document.documentElement.classList.remove('mc-ouvert');
      window.removeEventListener('keydown', echap, true); window.removeEventListener('popstate', retour, true);
      // Fermée autrement (croix, Échap, Enregistrer) : son entrée d'historique est retirée, sans que la page dessous ne réagisse.
      if (!parRetour) {
        try {
          if (history.state && history.state.lgFeuille) {
            if (dessous) dessous.avaler = true; else window.mrtRetourAvale = true; // ni la feuille du dessous, ni la page de la course (modale-course.js) ne réagissent à ce retour
            history.back();
          }
        } catch (e) { /* adresse inchangée */ }
      }
    };
    window.addEventListener('keydown', echap, true);
    try { history.pushState(Object.assign({}, history.state, { lgFeuille: true }), ''); window.addEventListener('popstate', retour, true); } catch (e) { /* sans historique : croix et Échap */ }
    voile.addEventListener('mousedown', e => { if (e.target === voile) demander(); });
    voile.addEventListener('click', e => { if (e.target.closest('[data-feuille-fermer]')) demander(); });
    voile.querySelector('.mc-panneau').focus({ preventScroll: true });
    return { el: voile, fermer };
  }

  // Champs de « Mon matériel » : libellé au-dessus, champ commun mrt-champ.
  const champ = (nom, lib, valeur, type, extra) => '<div class="lg-champ"><label>' + lib + '</label><input class="mrt-champ" name="' + nom + '" type="' + (type || 'text') + '" value="' + esc(valeur) + '"' + (extra || '') + '></div>';
  const liste = (nom, lib, options, valeur) => '<div class="lg-champ"><label>' + lib + '</label><select class="mrt-champ" name="' + nom + '">' +
    options.map(o => '<option value="' + o[0] + '"' + (o[0] === valeur ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>';

  // ===================== Mon matériel (Mon profil) =====================
  let equipements = [];
  // Une ligne par équipement : toucher la ligne (chevron ›) ouvre sa petite feuille.
  function equipHtml(e) {
    const type = (TYPES_EQUIP.find(t => t[0] === e.type) || [])[1] || e.type;
    const km = e.type === 'chaussures' ? [Number(e.km_depart) ? 'départ ' + nombre(e.km_depart) + ' km' : '', e.km_limite ? 'limite ' + nombre(e.km_limite) + ' km' : ''].filter(Boolean).join(' · ') : '';
    return '<div class="st-connexion lg-eq-l" role="button" tabindex="0" data-mm-act="modifier" data-id="' + esc(e.id) + '" aria-label="Modifier ' + esc(nomEquip(e) || type) + '"><span>' + esc(nomEquip(e) || type) + '<small>' + esc([type, km, e.actif === false ? 'retiré' : ''].filter(Boolean).join(' · ')) + '</small></span>' +
      '<span class="lg-art-chev">' + window.mrtIcone.droite + '</span></div>';
  }
  function formEquip(e) {
    e = e || {};
    const km = e.type === 'chaussures' || !e.id;
    return '<form class="lg-form lg-form-eq" id="lg-feuille-form" autocomplete="off">' + liste('type', 'Type', TYPES_EQUIP, e.type || 'chaussures') + champ('marque', 'Marque', e.marque, 'text', ' maxlength="60"') +
      champ('modele', 'Modèle', e.modele, 'text', ' maxlength="60"') + champ('surnom', 'Surnom', e.surnom, 'text', ' maxlength="40" placeholder="les rouges"') +
      '<div class="lg-champ lg-km"' + (km ? '' : ' hidden') + '><label>Kilomètres au départ</label><input class="mrt-champ" name="km_depart" type="text" inputmode="decimal" value="' + esc(e.km_depart != null ? String(e.km_depart).replace('.', ',') : '') + '"></div>' +
      '<div class="lg-champ lg-km"' + (km ? '' : ' hidden') + '><label>Limite (km)</label><input class="mrt-champ" name="km_limite" type="text" inputmode="decimal" value="' + esc(e.km_limite != null ? String(e.km_limite).replace('.', ',') : '') + '"></div>' +
      '<label class="lg-bascule lg-actif"><span class="mrt-coche"><input type="checkbox" name="actif"' + (e.actif === false ? '' : ' checked') + '></span>En service</label>' +
      (e.id ? '<div class="lg-bas-seul"><button type="button" class="mrt-btn is-danger" data-mm-act="supprimer" data-id="' + esc(e.id) + '">' + POUBELLE + 'Supprimer</button></div>' : '') + '</form>';
  }

  // Section de la page Mon profil : « zone » est le contenu de la section repliable (Mon profil fait le titre) ; redessinée sans attendre
  // depuis le cache. Les équipements, « + Équipement » dessous, puis les listes (69, listes-materiel.js) ; surCompte(n, listes) : leurs nombres, pour le titre.
  function materiel(zone, surCompte) {
    if (!zone) return;
    zone.innerHTML = '<div class="lg-eq-zone"></div><div class="lm-zone"></div>';
    let listes = 0;
    const compter = () => { if (surCompte) surCompte(equipements.length, listes); };
    const dessiner = () => {
      zone.querySelector('.lg-eq-zone').innerHTML = (window.mrtListes ? '<h3 class="mrt-rub-titre lm-titre">Équipements</h3>' : '') + (equipements.length ? '<div class="ps-groupe-l">' + equipements.map(e => equipHtml(e)).join('') + '</div>' : '<p class="pc-vide lg-vide-eq">Aucun équipement.</p>') +
        '<div class="lg-eq-ajout"><button type="button" class="mrt-btn" data-mm-act="ajouter" title="Ajouter un équipement" aria-label="Ajouter un équipement">' + window.mrtIcone.plus + 'Équipement</button></div>';
      compter();
    };
    const recharger = async () => { equipements = await lire('equipements', null, 'marque'); dessiner(); };
    // Ajouter ou modifier : la petite feuille, par-dessus la liste.
    function ouvrir(e) {
      const f = feuille(e ? 'Modifier l\'équipement' : 'Ajouter un équipement', formEquip(e));
      const form = f.el.querySelector('form');
      form.addEventListener('change', ev => { if (ev.target.name === 'type') form.querySelectorAll('.lg-km').forEach(x => { x.hidden = ev.target.value !== 'chaussures'; }); });
      form.addEventListener('click', async ev => {
        if (!ev.target.closest('[data-mm-act="supprimer"]')) return;
        if (!await window.mrtConfirmer({ texte: 'Supprimer cet équipement ?', action: 'Supprimer', danger: true })) return;
        await ecrire(sb().from('equipements').delete().eq('id', e.id));
        f.fermer(); await recharger();
      });
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        const d = Object.fromEntries(new FormData(form)), vide = v => (String(v || '').trim() || null);
        const ligne = { type: d.type, marque: vide(d.marque), modele: vide(d.modele), surnom: vide(d.surnom), actif: d.actif === 'on',
          km_depart: d.type === 'chaussures' ? (num(d.km_depart) || 0) : 0, km_limite: d.type === 'chaussures' ? num(d.km_limite) : null };
        if (!ligne.marque && !ligne.modele && !ligne.surnom) { form.querySelector('[name="marque"]').focus(); return; }
        await ecrire(e ? sb().from('equipements').update(ligne).eq('id', e.id) : sb().from('equipements').insert(Object.assign({ id: uuid() }, ligne)));
        f.fermer(); await recharger();
      });
    }
    zone.addEventListener('click', ev => {
      const b = ev.target.closest('[data-mm-act]');
      if (!b) return;
      if (b.dataset.mmAct === 'ajouter') ouvrir(null);
      else if (b.dataset.mmAct === 'modifier') ouvrir(equipements.find(x => x.id === b.dataset.id));
    });
    zone.addEventListener('keydown', ev => { const l = ev.target.closest('.lg-eq-l'); if (l && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); l.click(); } });
    dessiner();
    recharger();
    if (window.mrtListes) window.mrtListes.section(zone.querySelector('.lm-zone'), n => { listes = n; compter(); });
  }

  const outils = { esc, sans, uuid, ecrire, feuille, groupeDe, parGroupe, pastilles, GROUPES, GROUPES_COURTS, POUBELLE, autocompletion }; // partagés avec listes-materiel.js et outils.js
  window.mrtLogistique = { html, brancher, edition, approche, materiel, totalDe, feuille, situer, GROUPES, outils };
})();
