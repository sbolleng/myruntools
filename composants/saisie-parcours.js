// ===== Saisie du parcours d'une course (Objectif, § 3.4, n° 87 à 101 ; § 3.10, F57, F58, F66, F67) =====
// Les ravitaillements, une ligne chacun (km, lieu, Eau, Solide, arrêt, barrière), puis la barrière de l'arrivée et les repères par heure, dans la fiche comme sur la page ; sur la page, un crayon ouvre la saisie sur place
// (ravitaillements, stratégie), avec « Annuler · Enregistrer », rangée aussitôt.
//   mrtSaisieParcours.ravitaillements(zone, { course, lieux, reperes, premiere, change })   les lignes dans zone ; lieux : false sans la
//        colonne (évolution 070) ; reperes : false sans la barrière d'arrivée ni les repères par heure (évolution 071) ; premiere : une ligne vide d'emblée ; change() à chaque frappe. Rend { lire(distance), saisis(), etat(), poser(km), profil(oui) } :
//        lire → { message } ou { champs } à ranger ; saisis → ce qui est déjà lisible (repères de la carte) ; etat → pour savoir si on a modifié ;
//        poser → un ravitaillement au km touché sur le profil (n° 93), rend le mot à montrer ; profil → dire que le profil sert aussi
//   mrtSaisieParcours.texte(zone, valeur)      la stratégie, en texte libre ; rend { lire(), etat() }
//   mrtSaisieParcours.ouvrir(hote, { titre, course, corps(zone), fin(range) })   la saisie à la place de hote ; corps rend { lire, etat } ;
//        « Enregistrer » range les champs dans la course (base et objet) ; fin(true) une fois rangé, fin(false) à « Annuler »
//   mrtSaisieParcours.modifiee(el)             une saisie ouverte dans el, et modifiée (question avant de quitter)
// Style : composants/saisie-parcours.css.
(function () {
  const MAX = 50; // limite de la base (évolution 044)
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmt = k => String(k).replace('.', ',');
  // « 12 », « 12,5 », « 12.5 km » : au dixième ; null si ce n'est pas un nombre.
  const lireKm = t => { const m = /^(\d{1,4}(?:[.,]\d+)?)(?:\s*km)?$/i.exec(String(t).trim()); return m ? Math.round(Number(m[1].replace(',', '.')) * 10) / 10 : null; };

  // Arrêt prévu : « 5 », « 5 min » ; 600 min au plus. null : vide ou zéro ; NaN : illisible.
  const lireArret = t => { const v = String(t).trim(), m = /^(\d{1,3})(?:\s*min)?$/i.exec(v); return !v ? null : m && Number(m[1]) <= 600 ? Number(m[1]) || null : NaN; };
  // Barrière horaire : « 14:30 », « 14 h 30 », « 9h », « dim. 14:30 » (le jour, quand ce n'est pas la première fois que cette heure passe).
  // Rangée « 14:30 » ou « dim 14:30 » ; null : vide ; undefined : illisible.
  const lireBarriere = t => {
    const v = String(t).trim(), m = /^(?:(lun|mar|mer|jeu|ven|sam|dim)[a-z]*\.?\s+)?(\d{1,2})\s*(?::\s*(\d{2})|h\s*(\d{2})?)$/i.exec(v);
    if (!v) return null;
    const h = m ? Number(m[2]) : 24, min = m ? Number(m[3] || m[4] || 0) : 0;
    return h > 23 || min > 59 ? undefined : (m[1] ? m[1].toLowerCase() + ' ' : '') + String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
  };
  const fmtBarriere = b => String(b || '').replace(/^([a-z]{3}) /, '$1. ').replace(/(^| )0(\d:)/, '$1$2');
  // Repères de glucides et d'eau par heure (Objectif, § 3.10, sources citées) : ceux de cette course quand son format ou son temps visé les désigne.
  function repere(c) {
    const m = /(\d{1,2}):(\d{2}):\d{2}$/.exec(String(c.objectif || '')), min = m ? Number(m[1]) * 60 + Number(m[2]) : null;
    if (c.format === 'trail_ultra') return 'Repères en ultra-trail : 30 à 50 g et 450 à 750 ml par heure, plus d\'eau par forte chaleur.';
    if (min == null) return 'Repères par heure : 30 à 60 g pour une course de 1 h à 2 h 30, 60 à 70 g au-delà ; en ultra-trail, 30 à 50 g et 450 à 750 ml.';
    return min < 60 ? 'Repère : pas besoin de glucides sur une course de moins d\'une heure.' : min <= 150 ? 'Repère de 1 h à 2 h 30 : 30 à 60 g de glucides par heure.'
      : 'Repère au-delà de 2 h 30 : 60 à 70 g de glucides par heure, jusqu\'à 90 g si ton estomac y est entraîné.';
  }

  function ravitaillements(zone, o) {
    const c = o.course || {}, avecLieux = o.lieux !== false, avecReperes = o.reperes !== false, services = avecLieux ? window.mrtLectureParcours.SERVICES : [];
    const details = Array.isArray(c.ravitaillements_details) ? c.ravitaillements_details : [];
    const barriere = (attr, v) => '<label class="sp-champ"><span class="sp-lib">Barrière</span><input type="text" class="mrt-champ" ' + attr + ' maxlength="16" value="' + esc(fmtBarriere(v)) + '" placeholder="ex. 14:30" aria-label="Barrière" autocomplete="off"></label>';
    const mesure = (attr, nom, v) => '<label class="sp-champ"><span class="sp-lib">' + nom + '</span><input type="text" class="mrt-champ" ' + attr + ' inputmode="numeric" maxlength="7" value="' + (v == null ? '' : esc(v)) + '" placeholder="—" aria-label="' + nom + '" autocomplete="off"></label>';
    const ligne = d => '<li class="sp-ligne" role="group"><span class="sp-km"><input type="text" class="mrt-champ" data-rv="km" inputmode="decimal" maxlength="8" value="' + (d ? fmt(d.km) : '') + '" placeholder="ex. 12" aria-label="Kilomètre" autocomplete="off"><span>km</span></span>' +
      (avecLieux ? '<input type="text" class="mrt-champ sp-lieu" data-rv="nom" maxlength="60" value="' + esc(d && d.nom) + '" placeholder="Lieu" aria-label="Lieu" autocomplete="off">' +
        '<span class="sp-services">' + services.map(([cle, lib]) => '<label class="mrt-pastille"><input type="checkbox" data-rv="' + cle + '"' + (d && d[cle] === true ? ' checked' : '') + '>' + lib + '</label>').join('') + '</span>' +
        '<span class="sp-temps">' + mesure('data-rv="arret"', 'Arrêt (min)', d && d.arret_min) + barriere('data-rv="barriere"', d && d.barriere) + '</span>' : '') +
      '<button type="button" class="mrt-rond is-petit is-fermer" data-rv-act="retirer" aria-label="Retirer ce ravitaillement" title="Retirer ce ravitaillement">' + window.mrtIcone.fermer + '</button></li>';
    const depart = (Array.isArray(c.ravitaillements_km) ? c.ravitaillements_km : []).map(Number).filter(k => k > 0).map(k => Object.assign({ km: k }, details.find(x => x && Math.abs(Number(x.km) - k) < 0.05), { km: k }));
    // Les noms des colonnes : au-dessus sur ordinateur, sur chaque champ en dessous de 900 px.
    zone.innerHTML = (avecLieux ? '<p class="sp-tete" aria-hidden="true"><span>Km</span><span>Lieu</span><span>Services</span><span>Arrêt (min)</span><span>Barrière</span></p>' : '') + '<ul class="sp-lignes' + (avecLieux ? '' : ' is-km') + '">' + depart.map(ligne).join('') + (!depart.length && o.premiere ? ligne() : '') + '</ul>' +
      '<p class="sp-ajout"><button type="button" class="mrt-btn" data-rv-act="ajouter" title="Ajouter un ravitaillement" aria-label="Ajouter un ravitaillement">' + window.mrtIcone.plus + 'Ravitaillement</button><span class="sp-ou" hidden>ou directement sur le profil</span></p>' +
      (avecReperes ? '<div class="mrt-rubrique is-suite" role="group" aria-label="Arrivée"><h4 class="mrt-rub-titre">Arrivée</h4><div class="sp-grille">' + barriere('data-rc="barriere_arrivee"', c.barriere_arrivee) + '</div>' +
        '<p class="sp-aide">Barrière le lendemain ou après : ajoute le jour (« dim. 16:30 »).</p></div>' +
        '<div class="mrt-rubrique" role="group" aria-label="À prévoir par heure"><h4 class="mrt-rub-titre">À prévoir par heure</h4><div class="sp-grille">' + mesure('data-rc="glucides_h"', 'Glucides (g)', c.glucides_h) + mesure('data-rc="eau_h"', 'Eau (ml)', c.eau_h) + '</div>' +
        '<p class="sp-aide">' + esc(repere(c)) + '</p></div>' : '');
    const liste = zone.querySelector('.sp-lignes'), ajouter = zone.querySelector('[data-rv-act="ajouter"]');
    const champ = (l, k) => l.querySelector('[data-rv="' + k + '"]');
    const commun = k => zone.querySelector('[data-rc="' + k + '"]');
    const lire1 = l => {
      const d = { brut: champ(l, 'km').value.trim(), nom: avecLieux ? champ(l, 'nom').value.trim() : '' };
      services.forEach(([cle]) => { d[cle] = champ(l, cle).checked; });
      if (avecLieux) Object.assign(d, { arret: champ(l, 'arret').value.trim(), barriere: champ(l, 'barriere').value.trim() });
      return Object.assign(d, { km: lireKm(d.brut), rempli: !!(d.nom || d.arret || d.barriere) || services.some(([cle]) => d[cle]) });
    };
    // Repère par heure : un nombre entier de 1 à max ; null vide, NaN illisible.
    const lireRepere = (k, max) => { const v = commun(k).value.replace(/[\s\u00a0\u202f]/g, ''); return !v ? null : /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= max ? Number(v) : NaN; };
    const lignes = () => [...liste.children];
    const champs = l => {
      const r = { ravitaillements_km: l.length ? l.map(d => d.km) : null };
      if (avecLieux) {
        const dits = l.filter(d => d.rempli).map(d => Object.assign({ km: d.km, nom: d.nom || null }, Object.fromEntries(services.map(([cle]) => [cle, d[cle]])),
          lireArret(d.arret) ? { arret_min: lireArret(d.arret) } : null, lireBarriere(d.barriere) ? { barriere: lireBarriere(d.barriere) } : null));
        r.ravitaillements_details = dits.length ? dits : null;
      }
      if (avecReperes) Object.assign(r, { barriere_arrivee: lireBarriere(commun('barriere_arrivee').value) || null, glucides_h: lireRepere('glucides_h', 200) || null, eau_h: lireRepere('eau_h', 3000) || null });
      return r;
    };
    const parKm = (a, b) => a.km - b.km;

    function maj() {
      lignes().forEach(l => { const k = lireKm(champ(l, 'km').value); l.setAttribute('aria-label', 'Ravitaillement' + (k == null ? '' : ', km ' + fmt(k))); });
      ajouter.parentNode.hidden = liste.children.length >= MAX;
      if (o.change) o.change();
    }
    // Les lignes se rangent par km, les lignes sans km en dernier ; la ligne où l'on écrit ne quitte pas la page (elle garde le curseur).
    function ranger() {
      const avant = lignes(), cle = l => { const k = lireKm(champ(l, 'km').value); return k == null ? 1e9 : k; };
      const tri = avant.map((l, i) => [cle(l), i, l]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
      if (tri.every((l, i) => l === avant[i])) return;
      const fixe = avant.find(l => l.contains(document.activeElement)), i = fixe ? tri.indexOf(fixe) : 0;
      tri.slice(0, i).forEach(l => liste.insertBefore(l, fixe));
      tri.slice(fixe ? i + 1 : 0).forEach(l => liste.appendChild(l));
    }
    // Pas pendant qu'on remplit une ligne : une fois qu'on en sort, et jamais entre l'appui et le clic (le bouton visé bougerait sous le doigt).
    let aRanger = null, appui = false;
    const suivre = e => {
      if (!zone.isConnected) { SUIVIS.forEach(t => document.removeEventListener(t, suivre, true)); return; }
      if (e.type === 'pointerdown') { appui = true; return; }
      if (e.type === 'pointerup' || e.type === 'pointercancel') { setTimeout(() => { appui = false; }, 0); return; }
      if (e.type === 'focusin' && appui) return;
      if (aRanger && !aRanger.contains(e.target)) { aRanger = null; setTimeout(() => { if (!aRanger) ranger(); }, 0); } // déjà en train d'en écrire une autre : plus tard
    };
    const SUIVIS = ['pointerdown', 'pointerup', 'pointercancel', 'focusin', 'click'];
    SUIVIS.forEach(t => document.addEventListener(t, suivre, true));

    zone.addEventListener('input', e => {
      if (e.target.dataset.rv === 'km') aRanger = e.target.closest('.sp-ligne');
      e.target.removeAttribute('aria-invalid');
      maj();
    });
    zone.addEventListener('click', e => {
      const b = e.target.closest('[data-rv-act]');
      if (!b) return;
      if (b.dataset.rvAct === 'ajouter') {
        ranger();
        liste.insertAdjacentHTML('beforeend', ligne());
        maj();
        champ(liste.lastElementChild, 'km').focus();
        return;
      }
      const l = b.closest('.sp-ligne'), voisine = l.nextElementSibling || l.previousElementSibling;
      l.remove();
      maj();
      (voisine ? voisine.querySelector('[data-rv-act="retirer"]') : ajouter).focus({ preventScroll: true });
    });
    maj();

    return {
      // Une ligne toute vide est ignorée ; le premier défaut fait le message, chaque km fautif est signalé.
      lire(distance) {
        const vus = new Set(), bons = [];
        let message = '';
        const HEURE = 'Barrière illisible (ex. 14:30, ou dim. 14:30).', faux = (el, ko, m) => { el.setAttribute('aria-invalid', String(ko)); if (ko) message = message || m; };
        lignes().forEach(l => {
          const d = lire1(l);
          let m = '';
          if (!d.brut) m = d.rempli ? 'Indique le km de chaque ravitaillement.' : '';
          else if (d.km == null) m = 'Km illisible (ex. 12,5).';
          else if (d.km <= 0 || (distance > 0 && d.km >= distance)) m = 'Un ravitaillement se place entre le départ et l\'arrivée.';
          else if (vus.has(d.km)) m = 'Deux ravitaillements au même km.';
          else { vus.add(d.km); bons.push(d); }
          champ(l, 'km').setAttribute('aria-invalid', String(!!m));
          message = message || m;
          if (avecLieux) { faux(champ(l, 'arret'), Number.isNaN(lireArret(d.arret)), 'Arrêt illisible : des minutes (ex. 5).'); faux(champ(l, 'barriere'), lireBarriere(d.barriere) === undefined, HEURE); }
        });
        if (avecReperes) {
          faux(commun('barriere_arrivee'), lireBarriere(commun('barriere_arrivee').value) === undefined, HEURE);
          faux(commun('glucides_h'), Number.isNaN(lireRepere('glucides_h', 200)), 'Glucides par heure : un nombre de 1 à 200.');
          faux(commun('eau_h'), Number.isNaN(lireRepere('eau_h', 3000)), 'Eau par heure : un nombre de 1 à 3 000.');
        }
        return message ? { message } : { champs: champs(bons.sort(parKm)) };
      },
      // La ligne vide, s'il y en a une, sert d'abord. Le curseur ne bouge pas : on peut en poser plusieurs de suite.
      poser(k) {
        if (lignes().some(l => lireKm(champ(l, 'km').value) === k)) return 'Déjà un ravitaillement au km ' + fmt(k);
        let l = lignes().find(x => { const d = lire1(x); return !d.brut && !d.rempli; });
        if (!l) {
          if (liste.children.length >= MAX) return MAX + ' ravitaillements au plus';
          liste.insertAdjacentHTML('beforeend', ligne());
          l = liste.lastElementChild;
        }
        champ(l, 'km').value = fmt(k);
        champ(l, 'km').removeAttribute('aria-invalid');
        ranger();
        l.classList.add('is-neuve');
        maj();
        return 'Ajouté au km ' + fmt(k);
      },
      profil(oui) { zone.querySelector('.sp-ou').hidden = !oui; },
      saisis() {
        const vus = new Set();
        return champs(lignes().map(lire1).filter(d => d.km > 0 && !vus.has(d.km) && vus.add(d.km)).sort(parKm));
      },
      etat: () => JSON.stringify(lignes().map(lire1).filter(d => d.brut || d.rempli).sort((a, b) => (a.km || 0) - (b.km || 0))
        .concat(avecReperes ? ['barriere_arrivee', 'glucides_h', 'eau_h'].map(k => commun(k).value.trim()) : []))
    };
  }

  function texte(zone, valeur) {
    zone.innerHTML = '<textarea class="mrt-champ sp-texte" rows="8" aria-label="Stratégie de course" placeholder="Allures, passages, boire et manger…">' + esc(valeur) + '</textarea>';
    const t = zone.firstChild;
    // Le champ suit son texte : pas de défilement dans le défilement.
    const grandir = () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
    t.addEventListener('input', grandir);
    grandir();
    return { lire: () => ({ champs: { strategie: t.value.trim() || null } }), etat: () => t.value.trim() };
  }

  function ouvrir(hote, o) {
    hote.innerHTML = '<form class="sp" novalidate><h4 class="mrt-rub-titre">' + esc(o.titre) + '</h4><div class="sp-corps"></div><p class="sp-msg" aria-live="polite"></p>' +
      '<p class="sp-pied"><button type="button" class="mrt-btn" data-sp="annuler">Annuler</button><button type="submit" class="mrt-btn is-principal">Enregistrer</button></p></form>';
    const form = hote.firstChild, msg = form.querySelector('.sp-msg'), valider = form.querySelector('[type="submit"]');
    const s = o.corps(form.querySelector('.sp-corps')), depart = s.etat();
    form.mrtModifiee = () => s.etat() !== depart;
    form.querySelector('[data-sp="annuler"]').addEventListener('click', () => o.fin(false));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (valider.disabled) return;
      const r = s.lire();
      msg.textContent = r.message || '';
      if (r.message) { const faux = form.querySelector('[aria-invalid="true"]'); if (faux) faux.focus(); return; }
      valider.disabled = true;
      const { error } = await window.mrtSupabase.from('courses').update(r.champs).eq('id', o.course.id);
      valider.disabled = false;
      if (error) { console.warn(error); msg.textContent = 'Enregistrement impossible pour l\'instant.'; return; }
      Object.assign(o.course, r.champs);
      o.fin(true);
    });
    const premier = form.querySelector('.sp-corps input, .sp-corps textarea');
    if (premier) premier.focus({ preventScroll: true });
    form.scrollIntoView({ block: 'nearest' });
  }

  const modifiee = el => !!el && [...el.querySelectorAll('form.sp')].some(f => f.mrtModifiee && f.mrtModifiee());

  window.mrtSaisieParcours = { ravitaillements, texte, ouvrir, modifiee };
})();
