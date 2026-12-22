// ===== Lecture du parcours d'une course (Objectif, § 3.4) =====
// Dans Parcours, sous la carte et le profil : les points clés, puis le tableau des ravitaillements (n° 78 à 85). Toucher une ligne met son tronçon
// en valeur sur la carte et le profil (mrtTrace.dessiner, montrer). Tout est calculé sur l'appareil, d'après le tracé, les km saisis, la stratégie et l'objectif.
//   mrtLectureParcours.html(c, edition)      le bloc, avant la lecture du tracé (distances seules), ou '' s'il n'a rien à montrer
//   mrtLectureParcours.remplir(el, c, { editer, trace, montrer, ravitos, poser, zone })   le bloc branché ; d'abord sans tracé, puis avec, une fois lu ;
//                                            editer : crayon et saisie sur place (saisie-parcours.js), absent en lecture seule
//   mrtLectureParcours.pointsCles(c, trace)  les points clés, sans mise en page
//   mrtLectureParcours.detail(c, km)         { nom, services } d'un ravitaillement, null si rien n'est saisi
//   mrtLectureParcours.lignes(c, trace)      les lignes du tableau, sans mise en page (banc d'essai)
// Style : composants/lecture-parcours.css.
(function () {
  const F = window.mrtFormat;
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const km1 = v => F.nombre(Math.round(v * 10) / 10);
  const kmsDe = c => (Array.isArray(c.ravitaillements_km) ? c.ravitaillements_km.map(Number).filter(k => k > 0) : []);

  // Ce qu'on sait d'un ravitaillement (n° 85, F58) : { nom, services }, d'après « ravitaillements_details » [{ km, nom, eau, solide }] ; null sans rien.
  const SERVICES = [['eau', 'Eau'], ['solide', 'Solide']];
  function detail(c, k) {
    const d = (Array.isArray(c.ravitaillements_details) ? c.ravitaillements_details : []).find(x => x && Math.abs(Number(x.km) - k) < 0.05);
    const nom = d ? String(d.nom || '').trim() : '', services = d ? SERVICES.filter(s => d[s[0]] === true).map(s => s[1]) : [];
    return nom || services.length ? { nom, services } : null;
  }

  // Temps visé, en secondes : « 06:30:00 » ou « Sub 06:30:00 » ; « Finisher » ou autre : null.
  const tempsVise = o => { const m = /^(?:sub\s+)?(\d{1,2}):(\d{2}):(\d{2})$/i.exec(String(o || '').trim()); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null; };
  const distance = (c, t) => (Number(c.distance) > 0 ? Number(c.distance) : t ? t.km : null);
  // Le tracé décrit bien la course : même longueur que la distance saisie, à 5 % près (500 m au moins).
  const fidele = (c, t) => { const d = distance(c, t); return !!t && Math.abs(t.km - d) <= Math.max(0.5, d * 0.05); };

  // Temps de passage au km k : celui de la stratégie, ou l'objectif à l'arrivée ; entre deux temps connus, réparti selon le km-effort
  // (distance + D+ ÷ 100), et noté « estimé ». Course à venir seulement ; sans temps connu après k : null.
  function passages(c, t) {
    const D = distance(c, t), but = tempsVise(c.objectif);
    if (c.etat !== 'a_venir' || !D) return null;
    const vises = (window.mrtModeCourse ? window.mrtModeCourse.passages(c) : []).filter(x => x.km <= D + 0.5);
    const ancres = [{ km: 0, s: 0 }].concat(vises), fin = ancres[ancres.length - 1];
    if (but && D - fin.km > 0.5 && but > fin.s) ancres.push({ km: D, s: but });
    if (ancres.length < 2) return null;
    const E = window.mrtTrace && window.mrtTrace.entre, relief = fidele(c, t) && E && E(t, 0, t.km);
    const effort = relief ? k => k + E(t, 0, Math.min(k, t.km)).dplus / 100 : c.type === 'route' ? k => k : null;
    const au = k => {
      const juste = ancres.slice(1).find(a => Math.abs(a.km - k) <= (a.km >= D - 0.5 && k >= D ? 0.5 : 0.3));
      if (juste) return { s: juste.s, estime: false };
      const i = ancres.findIndex(a => a.km > k);
      if (i < 1 || !effort) return null;
      const a = ancres[i - 1], b = ancres[i], e = effort(b.km) - effort(a.km);
      return e > 0 ? { s: Math.round((a.s + (b.s - a.s) * (effort(k) - effort(a.km)) / e) / 60) * 60, estime: true } : null;
    };
    return { au, strategie: vises.length > 0, mesure: relief ? 'le km-effort' : 'la distance' };
  }

  // Une ligne par ravitaillement, puis l'arrivée : { nom, services, rang, de, km, dplus, dmoins, passage } ; D+ et D− depuis la ligne d'avant.
  function lignes(c, t) {
    const kms = kmsDe(c), D = distance(c, t);
    if (!kms.length) return [];
    const p = passages(c, t), ok = fidele(c, t), bouts = kms.filter(k => !D || k < D).map((k, i) => ({ rang: i + 1, km: k }));
    if (D) bouts.push({ rang: null, km: D });
    return bouts.map((b, i) => {
      const de = i ? bouts[i - 1].km : 0, d = b.rang == null ? null : detail(c, b.km);
      // Le dernier tronçon va jusqu'au bout du tracé, même s'il finit un peu avant ou après la distance saisie.
      const fin = b.rang == null && ok ? t.km : b.km;
      const x = t && window.mrtTrace.entre && de < t.km && fin <= t.km + 0.05 && fin > de ? window.mrtTrace.entre(t, de, fin) : null;
      return { rang: b.rang, nom: b.rang == null ? 'Arrivée' : (d && d.nom) || 'N° ' + b.rang, services: d ? d.services : [], de, km: b.km, fin, trace: !!x, dplus: x ? Math.round(x.dplus) : null, dmoins: x ? Math.round(x.dmoins) : null, passage: p ? p.au(b.km) : null };
    });
  }

  // Heure de passage : « 9 h 12 », « lun. 1 h 12 » le lendemain ; null sans heure de départ.
  function heure(c, s) {
    if (!c.heure || !c.date || c.date_approx) return null;
    const h = String(c.heure).split(':').map(Number), min = h[0] * 60 + (h[1] || 0) + Math.round(s / 60), jours = Math.floor(min / 1440), reste = min % 1440;
    const d = new Date(c.date + 'T12:00:00');
    d.setDate(d.getDate() + jours);
    return (jours ? F.JOURS[d.getDay()] + ' ' : '') + F.heure(Math.floor(reste / 60) + ':' + reste % 60);
  }
  const deux = (haut, bas) => '<span class="lp-h">' + haut + '</span>' + (bas ? '<span class="lp-b">' + bas + '</span>' : '');

  const signe = (s, m) => (m ? s : '') + F.nombre(m) + ' m';

  // Ce qui se touche : une ligne et son tronçon, du km a au km b.
  const touchable = (a, b) => ' role="button" tabindex="0" aria-pressed="false" data-lp-de="' + a + '" data-lp-a="' + b + '"';

  // Points clés (n° 83) : montée majeure (le plus de D+ d'un trait, 100 m au moins : les montées envoyées à l'IA, strategie.js), les 500 m les plus
  // raides (10 % au moins), la plus longue portion sans ravitaillement (en km-effort), la dernière montée. Rien sur un parcours sans relief.
  function pointsCles(c, t) {
    const T = window.mrtTrace, S = window.mrtStrategie, tr = t && S && S.troncons(t.points);
    if (!tr) return [];
    const montees = tr.montees_descentes.filter(x => x.sens === 'montée'), l = [], dixieme = k => Math.round(k * 10) / 10;
    // Une montée commence où le sol monte vraiment et finit en haut : les replats du bas et du haut (2 % du dénivelé, 3 m au moins) sont ôtés.
    const montee = (cle, nom, x) => {
      const n = Math.round((x.au_km - x.du_km) * 100), alts = Array.from({ length: n + 1 }, (_, i) => T.pente(t, x.du_km + i / 100).alt);
      const bas = Math.min(...alts), haut = Math.max(...alts), marge = Math.max(3, (haut - bas) * 0.02);
      const b = alts.findIndex(v => v >= haut - marge);
      let a = b;
      while (a > 0 && alts[a] > bas + marge) a--;
      const de = dixieme(x.du_km + a / 100), fin = Math.min(dixieme(x.du_km + b / 100), t.km);
      l.push({ cle, nom, de, a: fin, valeur: signe('+', x.denivele_m), detail: Math.round((alts[b] - alts[a]) / Math.max(1, (b - a) * 10) * 100) + ' % sur ' + km1(fin - de) + ' km' });
    };
    const majeure = montees.reduce((m, x) => (!m || x.denivele_m > m.denivele_m ? x : m), null), derniere = montees[montees.length - 1];
    if (majeure) montee('majeure', majeure === derniere && montees.length > 1 ? 'Montée majeure, la dernière' : 'Montée majeure', majeure);
    const r = T.raide(t);
    if (r && r.pente >= 10) l.push({ cle: 'raide', nom: 'Passage le plus raide', de: dixieme(r.de), a: dixieme(r.de) + 0.5, valeur: Math.round(r.pente) + ' %', detail: 'sur 500 m' });
    if (!l.length) return [];
    const x = lignes(c, t), poids = p => p.km - p.de + (p.dplus || 0) / 100;
    if (x.length > 1 && x.every(p => p.trace)) {
      const i = x.reduce((m, p, k) => (poids(p) > poids(x[m]) ? k : m), 0), p = x[i], avant = i ? x[i - 1].passage : { s: 0 };
      l.push({ cle: 'ravitaillement', nom: 'Plus longue portion sans ravitaillement', de: p.de, a: p.fin, valeur: km1(p.km - p.de) + ' km', detail: p.passage && avant ? '≈ ' + F.duree(p.passage.s - avant.s) : '' });
    }
    if (derniere && derniere !== majeure) montee('derniere', 'Dernière montée', derniere);
    return l;
  }
  function pointsHtml(c, t) {
    const l = pointsCles(c, t);
    return l.length ? '<div class="lp-bloc lp-points" style="--lp-c:1"><p class="pc-sous-titre">Points clés</p><ul class="lp-liste">' + l.map(x =>
      '<li class="lp-ligne"' + touchable(x.de, x.a) + '><span class="lp-lieu">' + deux(x.nom, 'km ' + km1(x.de) + ' à ' + km1(x.a)) + '</span><span class="lp-n">' + deux(x.valeur, x.detail) + '</span></li>').join('') + '</ul></div>' : '';
  }

  // Titre du tableau, et son crayon (n° 87) hors lecture seule.
  const titre = editer => '<div class="lp-titre"><p class="pc-sous-titre">Ravitaillements</p>' + (editer ? '<button type="button" class="mrt-rond" data-lp="modifier" aria-label="Modifier les ravitaillements" title="Modifier les ravitaillements">' + window.mrtIcone.crayon + '</button>' : '') + '</div>';
  function tableau(c, t, editer) {
    const l = lignes(c, t);
    if (!l.length) return '';
    const relief = l.some(x => x.dplus != null), temps = l.some(x => x.rang && x.passage); // l'arrivée seule n'apprend rien
    const colonnes = ' style="--lp-c:' + (1 + relief + temps) + '"';
    const corps = l.map(x => {
      const p = x.passage, est = p && p.estime ? '≈ ' : '', h = p && heure(c, p.s);
      return '<li class="lp-ligne"' + (x.trace ? touchable(x.de, x.fin) : '') + '>' +
        '<span class="lp-lieu">' + deux(esc(x.nom), x.services.join(' · ')) + '</span>' +
        '<span class="lp-n">' + deux(km1(x.km), '+' + km1(x.km - x.de) + ' km') + '</span>' +
        (relief ? '<span class="lp-n">' + (x.dplus == null ? deux('—') : deux(signe('+', x.dplus), signe('−', x.dmoins))) + '</span>' : '') +
        (temps ? '<span class="lp-n">' + (!p ? deux('—') : h ? deux(est + h, F.duree(p.s)) : deux(est + F.duree(p.s))) + '</span>' : '') + '</li>';
    }).join('');
    // D'où viennent les heures, et le geste.
    const pa = passages(c, t), estime = l.some(x => x.passage && x.passage.estime), strat = pa && pa.strategie && l.some(x => x.passage && !x.passage.estime);
    const notes = [];
    if (strat) notes.push('Passages de ta stratégie' + (estime ? ' ; ≈ : estimés entre deux selon ' + pa.mesure + '.' : '.'));
    else if (estime) notes.push('≈ : estimé d\'après ton objectif, réparti selon ' + pa.mesure + '.');
    return '<div class="lp-bloc lp-ravitos' + (l.some(x => x.rang && detail(c, x.km)) ? ' is-nommes' : '') + '"' + colonnes + '>' + titre(editer) +
      '<p class="lp-tete" aria-hidden="true"><span>Lieu</span><span>Km</span>' + (relief ? '<span>D+ / D−</span>' : '') + (temps ? '<span>Passage</span>' : '') + '</p>' +
      '<ul class="lp-liste">' + corps + '</ul>' + (notes.length ? '<p class="lp-note">' + notes.join(' ') + '</p>' : '') + '</div>';
  }
  // Course à venir sans ravitaillement : une ligne et l'action pour les saisir.
  const vide = (c, editer) => (editer && c.etat === 'a_venir' && !kmsDe(c).length
    ? '<p class="lp-vide">Pas de ravitaillement saisi. <button type="button" class="mrt-lien" data-lp="modifier">Ajouter les ravitaillements</button></p>' : '');

  const html = (c, edition) => { const h = tableau(c, null, false); return h || c.gpx || edition ? '<div class="lp">' + h + '</div>' : ''; };

  // Le profil hors de l'écran (téléphone, bas du tableau) : la page remonte à la carte, sans quoi le geste ne montrerait rien.
  function amener(zone) {
    const r = (zone.querySelector('.tr-profil') || zone).getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= innerHeight) return;
    zone.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function remplir(el, c, p) {
    if (!el) return;
    const E = window.mrtSaisieParcours;
    el.__lp = Object.assign({ montrer() {}, ravitos() {}, poser() { return false; } }, p);
    // Saisie en cours : elle reste, le tracé qui vient d'être lu prend ses ravitaillements.
    if (el.__lpRelier) { el.__lpRelier(); return; }
    const dessiner = () => { const q = el.__lp; el.innerHTML = pointsHtml(c, q.trace) + (tableau(c, q.trace, !!(q.editer && E)) || vide(c, q.editer && E)); };
    dessiner();
    if (el.__lpBranche) return;
    el.__lpBranche = true;
    // À la souris, le tronçon suit la ligne survolée ; un clic, un toucher ou Entrée le garde (et amène le profil à l'écran), un second le rend.
    let survolee = null;
    const montrer = l => { if (l) el.__lp.montrer(Number(l.dataset.lpDe), Number(l.dataset.lpA)); else el.__lp.montrer(); };
    const gardee = () => el.querySelector('[data-lp-de][aria-pressed="true"]');
    const choisir = l => {
      const on = l.getAttribute('aria-pressed') !== 'true';
      el.querySelectorAll('[data-lp-de]').forEach(x => x.setAttribute('aria-pressed', x === l && on ? 'true' : 'false'));
      montrer(on ? l : survolee);
      if (on && el.__lp.zone) amener(el.__lp.zone);
    };
    const survoler = l => { if (l !== survolee) { survolee = l; montrer(l || gardee()); } };
    // Crayon (n° 87) ou « Ajouter les ravitaillements » (82) : la saisie prend la place du tableau ; la carte et le profil suivent la frappe.
    const saisir = () => {
      const place = el.querySelector('.lp-ravitos, .lp-vide'), hote = document.createElement('div');
      let s = null;
      hote.className = 'lp-bloc lp-saisie';
      survolee = null;
      el.querySelectorAll('[data-lp-de]').forEach(x => x.setAttribute('aria-pressed', 'false'));
      montrer(null);
      place.replaceWith(hote);
      const suivre = () => { if (s) el.__lp.ravitos(s.saisis()); };
      el.__lpRelier = () => { suivre(); s.profil(el.__lp.poser(s.poser)); }; // le profil sert aussi à placer (n° 93)
      E.ouvrir(hote, {
        titre: 'Ravitaillements', course: c,
        corps: zone => {
          s = E.ravitaillements(zone, { kms: c.ravitaillements_km, details: c.ravitaillements_details, lieux: 'ravitaillements_details' in c, premiere: true, change: suivre });
          el.__lpRelier();
          return { lire: () => s.lire(distance(c, el.__lp.trace)), etat: s.etat };
        },
        fin: () => {
          el.__lpRelier = null;
          el.__lp.poser(null);
          dessiner();
          el.__lp.ravitos({ ravitaillements_km: c.ravitaillements_km, ravitaillements_details: c.ravitaillements_details });
          const b = el.querySelector('[data-lp="modifier"]');
          if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
        }
      });
    };
    el.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') survoler(e.target.closest('[data-lp-de]')); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') survoler(null); });
    el.addEventListener('click', e => { if (e.target.closest('[data-lp="modifier"]')) { saisir(); return; } const l = e.target.closest('[data-lp-de]'); if (l) choisir(l); });
    el.addEventListener('keydown', e => { const l = e.target.closest('[data-lp-de]'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choisir(l); } });
  }

  window.mrtLectureParcours = { html, remplir, lignes, pointsCles, detail, SERVICES };
})();
