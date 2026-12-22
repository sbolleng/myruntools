// ===== Lecture du parcours d'une course (Objectif, § 3.4) =====
// Dans Parcours, sous la carte et le profil : le tableau des ravitaillements (n° 78 à 85). Toucher une ligne met son tronçon en valeur sur la
// carte et le profil (mrtTrace.dessiner, montrer). Tout est calculé sur l'appareil, d'après le tracé, les km saisis, la stratégie et l'objectif.
//   mrtLectureParcours.html(c)               le bloc, avant la lecture du tracé (distances seules), ou '' s'il n'a rien à montrer
//   mrtLectureParcours.remplir(el, c, { trace, montrer, saisir })   le bloc complet, une fois le tracé lu ; saisir() ouvre la fiche sur les
//                                            ravitaillements (absent en lecture seule)
//   mrtLectureParcours.lignes(c, trace)      les lignes du tableau, sans mise en page (banc d'essai)
// Style : composants/lecture-parcours.css.
(function () {
  const F = window.mrtFormat;
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const km1 = v => F.nombre(Math.round(v * 10) / 10);
  const kmsDe = c => (Array.isArray(c.ravitaillements_km) ? c.ravitaillements_km.map(Number).filter(k => k > 0) : []);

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

  // Une ligne par ravitaillement, puis l'arrivée : { nom, rang, de, km, dplus, dmoins, passage } ; D+ et D− depuis la ligne d'avant.
  function lignes(c, t) {
    const kms = kmsDe(c), D = distance(c, t);
    if (!kms.length) return [];
    const p = passages(c, t), ok = fidele(c, t), bouts = kms.filter(k => !D || k < D).map((k, i) => ({ rang: i + 1, km: k }));
    if (D) bouts.push({ rang: null, km: D });
    return bouts.map((b, i) => {
      const de = i ? bouts[i - 1].km : 0;
      // Le dernier tronçon va jusqu'au bout du tracé, même s'il finit un peu avant ou après la distance saisie.
      const fin = b.rang == null && ok ? t.km : b.km;
      const x = t && window.mrtTrace.entre && de < t.km && fin <= t.km + 0.05 && fin > de ? window.mrtTrace.entre(t, de, fin) : null;
      return { rang: b.rang, nom: b.rang == null ? 'Arrivée' : 'N° ' + b.rang, de, km: b.km, fin, trace: !!x, dplus: x ? Math.round(x.dplus) : null, dmoins: x ? Math.round(x.dmoins) : null, passage: p ? p.au(b.km) : null };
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

  function tableau(c, t, actif) {
    const l = lignes(c, t);
    if (!l.length) return '';
    const relief = l.some(x => x.dplus != null), temps = l.some(x => x.rang && x.passage); // l'arrivée seule n'apprend rien
    const colonnes = ' style="--lp-c:' + (1 + relief + temps) + '"';
    const corps = l.map(x => {
      const touche = actif && x.trace, p = x.passage, est = p && p.estime ? '≈ ' : '', h = p && heure(c, p.s);
      return '<li class="lp-ligne"' + (touche ? ' role="button" tabindex="0" aria-pressed="false" data-lp-de="' + x.de + '" data-lp-a="' + x.fin + '" title="Montrer ce tronçon sur la carte et le profil"' : '') + '>' +
        '<span class="lp-lieu">' + deux(esc(x.nom)) + '</span>' +
        '<span class="lp-n">' + deux(km1(x.km), '+' + km1(x.km - x.de) + ' km') + '</span>' +
        (relief ? '<span class="lp-n">' + (x.dplus == null ? deux('—') : deux(signe('+', x.dplus), signe('−', x.dmoins))) + '</span>' : '') +
        (temps ? '<span class="lp-n">' + (!p ? deux('—') : h ? deux(est + h, F.duree(p.s)) : deux(est + F.duree(p.s))) + '</span>' : '') + '</li>';
    }).join('');
    // D'où viennent les heures, et le geste.
    const pa = passages(c, t), estime = l.some(x => x.passage && x.passage.estime), strat = pa && pa.strategie && l.some(x => x.passage && !x.passage.estime);
    const notes = [];
    if (strat) notes.push('Passages de ta stratégie' + (estime ? ' ; ≈ : estimés entre deux selon ' + pa.mesure + '.' : '.'));
    else if (estime) notes.push('≈ : estimé d\'après ton objectif, réparti selon ' + pa.mesure + '.');
    if (actif && l.some(x => x.trace)) notes.push('Touche une ligne pour voir son tronçon.');
    return '<div class="lp-bloc lp-ravitos"' + colonnes + '><p class="pc-sous-titre">Ravitaillements</p>' +
      '<p class="lp-tete" aria-hidden="true"><span>Lieu</span><span>Km</span>' + (relief ? '<span>D+ / D−</span>' : '') + (temps ? '<span>Passage</span>' : '') + '</p>' +
      '<ul class="lp-liste">' + corps + '</ul>' + (notes.length ? '<p class="lp-note">' + notes.join(' ') + '</p>' : '') + '</div>';
  }
  // Tracé sans ravitaillement, course à venir : une ligne et l'action pour les saisir.
  const vide = (c, saisir) => (saisir && c.etat === 'a_venir' && !kmsDe(c).length
    ? '<p class="lp-vide">Pas de ravitaillement saisi. <button type="button" class="mrt-lien" data-lp="saisir">Ajouter les ravitaillements</button></p>' : '');

  const html = c => { const h = tableau(c, null, false); return h || c.gpx ? '<div class="lp">' + h + '</div>' : ''; };

  function remplir(el, c, p) {
    if (!el) return;
    el.innerHTML = tableau(c, p.trace, true) || vide(c, p.saisir);
    if (el.__lpBranche) return;
    el.__lpBranche = true;
    const choisir = l => {
      const on = l.getAttribute('aria-pressed') !== 'true';
      el.querySelectorAll('[data-lp-de]').forEach(x => x.setAttribute('aria-pressed', x === l && on ? 'true' : 'false'));
      if (on) p.montrer(Number(l.dataset.lpDe), Number(l.dataset.lpA)); else p.montrer();
    };
    el.addEventListener('click', e => { if (e.target.closest('[data-lp="saisir"]')) { p.saisir(); return; } const l = e.target.closest('[data-lp-de]'); if (l) choisir(l); });
    el.addEventListener('keydown', e => { const l = e.target.closest('[data-lp-de]'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choisir(l); } });
  }

  window.mrtLectureParcours = { html, remplir, lignes };
})();
