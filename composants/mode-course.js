// ===== Mode course (Objectif, § 3.11) =====
// Un seul écran de téléphone, sans défilement, lu en courant : les chronos, le prochain passage, les passages, boire et manger,
// une consigne. Les chiffres viennent du résumé de la stratégie (courses.strategie_course), fait une fois avant la course :
// rien n'est demandé au réseau une fois l'écran ouvert. Toujours en Blanc et orange (lisible en plein soleil) ; l'écran reste allumé.
//   mrtModeCourse.ouvrir(c)         l'écran : pleine page sur téléphone, fenêtre de la taille d'un téléphone sur ordinateur
//   mrtModeCourse.ouvrir(c, { preparer })   l'écran s'ouvre aussitôt sur « Préparation du mode course… » ; preparer() (async) range le résumé
//                                   dans c.strategie_course et rend {} ou { message } : sans résumé au retour, le message reste à l'écran
//   mrtModeCourse.integrer(el, c)   le même contenu dans une carte de la page (le jour de la course, En un coup d'œil)
// Sur l'appareil : « mrt-top-<course> » (heure du top départ) et « mrt-passages-<course> » (heure de chaque passage touché).
// Style : composants/mode-course.css.
(function () {
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = n => String(n).padStart(2, '0');
  const lire = cle => { try { return JSON.parse(localStorage.getItem(cle)); } catch (e) { return null; } };
  const ecrire = (cle, v) => { try { if (v == null) localStorage.removeItem(cle); else localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* gardé le temps de l'écran */ } };
  // « 1:28 » → secondes ; vide : null.
  const secondes = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 : null; };
  const duree = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 3600) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };
  const heure = ms => { const d = new Date(ms); return d.getHours() + ' h ' + pad(d.getMinutes()); };
  const minutes = s => { const m = Math.round(Math.abs(s) / 60); return m + ' min'; };
  const GOUTTE = '<svg class="mco-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2c2.6 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1.4-4 4-7z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  const ECLAIR = '<svg class="mco-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M9 1.5L3.5 9h4l-1 5.5L12.5 7h-4z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';

  // Départ prévu : la date et l'heure de la course (heure locale) ; sans heure : null.
  const departPrevu = c => (c.date && c.heure && !c.date_approx ? new Date(c.date + 'T' + String(c.heure).slice(0, 5) + ':00').getTime() : null);

  const ICO_PLEIN = '<svg class="mco-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Téléphone (ou écran tactile) : pleine page ; ordinateur : une fenêtre de la taille d'un téléphone, au-dessus d'un fond assombri.
  const sansFenetre = () => window.matchMedia('(max-width: 600px), (pointer: coarse)').matches;

  const avecResume = c => { const r = c && c.strategie_course; return !!(r && Array.isArray(r.passages) && r.passages.length); };

  // hote : un élément de la page (carte « C'est aujourd'hui ») ; sans hôte, l'écran se pose au-dessus de la page.
  // preparer : le résumé manque ou est à refaire ; l'écran attend, puis se dessine (ou montre pourquoi il ne peut pas).
  function lancer(c, hote, preparer) {
    if (!preparer && !avecResume(c)) return;
    const integre = !!hote, fenetre = !integre && !sansFenetre();
    const cleTop = 'mrt-top-' + c.id, clePass = 'mrt-passages-' + c.id;
    const voile = integre ? hote : document.createElement('div');
    voile.classList.add('mco', 't-blanc-orange'); if (integre) voile.classList.add('mco-integre'); else if (fenetre) voile.classList.add('mco-fenetre');
    const fond = fenetre ? document.createElement('div') : null;
    if (!integre) {
      voile.setAttribute('role', 'dialog'); voile.setAttribute('aria-modal', 'true'); voile.setAttribute('aria-label', 'Mode course');
      if (fond) { fond.className = 'mco-fond'; document.body.appendChild(fond); }
      document.body.appendChild(voile);
      document.documentElement.classList.add('mc-ouvert');
    }
    let verrou = null, minuteur = null, pret = !preparer, ferme = false;
    // L'écran reste allumé tant que le mode course est ouvert (repris au retour sur l'onglet) ; pas dans la carte d'une page.
    const garderAllume = async () => { try { if (!integre && 'wakeLock' in navigator && document.visibilityState === 'visible') verrou = await navigator.wakeLock.request('screen'); } catch (e) { /* refusé : l'écran suit ses réglages */ } };
    const visible = () => { if (document.visibilityState === 'visible') garderAllume(); };
    document.addEventListener('visibilitychange', visible);
    garderAllume();

    // Tout l'écran ; chaque seconde, seule la partie vivante (chronos, prochain passage) est redessinée : un toucher en cours n'est pas perdu.
    const barre = () => '<div class="mco-barre"><span class="mco-nom">' + esc(window.mrtNomCourse ? window.mrtNomCourse(c) : c.course) + (c.objectif ? ' · <b>' + esc(c.objectif) + '</b>' : '') + '</span>' +
        (integre ? '<button type="button" class="mrt-rond" data-mco="plein" aria-label="Plein écran" title="Plein écran">' + ICO_PLEIN + '</button>'
          : '<button type="button" class="mrt-rond is-fermer" data-mco="fermer" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button>') + '</div>';
    // Écran d'attente : la barre (croix) et un message au milieu (préparation, ou ce qui l'empêche).
    const attente = texte => { voile.innerHTML = barre() + '<div class="mco-attente"><p class="mco-msg" role="status" aria-live="polite">' + esc(texte) + '</p></div>'; };
    function dessiner(vivantSeul) {
      if (!pret) return;
      const r = c.strategie_course, maintenant = Date.now(), top = lire(cleTop), t0 = top || departPrevu(c), passes = lire(clePass) || {};
      const ecoule = t0 != null ? (maintenant - t0) / 1000 : null;
      const i = r.passages.findIndex((x, k) => !passes[k]), prochain = i >= 0 ? r.passages[i] : null;
      const vise = prochain ? secondes(prochain.temps) : null;
      // Écart : au dernier passage touché, son heure réelle contre le temps visé.
      const derniers = Object.keys(passes).map(Number).sort((a, b) => b - a), d = derniers.length ? derniers[0] : null;
      const ecart = d != null && t0 != null && secondes(r.passages[d].temps) != null ? (passes[d] - t0) / 1000 - secondes(r.passages[d].temps) : null;
      const avant = ecoule != null && ecoule < 0;
      const vivant = '<div class="mco-chronos"><div><b class="mco-grand">' + (ecoule == null ? '—' : avant ? '−' + duree(-ecoule) : duree(ecoule)) + '</b><span>' + (avant ? 'Avant le départ' : 'En course') + '</span></div>' +
          '<div><b class="mco-grand">' + esc(heure(maintenant)) + '</b><span>Maintenant</span></div></div>' +
        (prochain ? '<div class="mco-prochain"><span class="mco-lib">Prochain : ' + esc(prochain.nom) + '</span>' +
          '<b class="mco-grand">km ' + esc(String(prochain.km).replace('.', ',')) + (vise != null ? ' → ' + esc(prochain.temps) : '') + '</b>' +
          (vise != null && t0 != null ? '<span>' + esc(heure(t0 + vise * 1000)) + (ecoule != null && ecoule >= 0 ? ' · ' + (vise - ecoule >= 0 ? 'dans ' + minutes(vise - ecoule) : 'visé il y a ' + minutes(ecoule - vise)) : '') + '</span>' : '') +
          (ecart != null ? '<span class="mco-ecart ' + (ecart <= 0 ? 'is-avance' : 'is-retard') + '">' + (ecart <= 0 ? minutes(ecart) + ' d\'avance' : minutes(ecart) + ' de retard') + ' au ' + esc(r.passages[d].nom) + '</span>' : '') + '</div>'
          : '<div class="mco-prochain"><b class="mco-grand">Arrivée !</b></div>');
      if (vivantSeul) { const z = voile.querySelector('.mco-vivant'); if (z) { z.innerHTML = vivant; return; } }
      voile.innerHTML = barre() + '<div class="mco-vivant">' + vivant + '</div>' +
        '<ul class="mco-passages">' + r.passages.map((x, k) => '<li class="mco-passage' + (passes[k] ? ' is-passe' : '') + (k === i ? ' is-prochain' : '') + '" role="button" tabindex="0" data-mco-passage="' + k + '" aria-pressed="' + !!passes[k] + '">' +
          '<span>km ' + esc(String(x.km).replace('.', ',')) + '</span><b>' + esc(x.nom) + '</b><span>' + esc(x.temps || '—') + (passes[k] ? ' ✓' : '') + '</span></li>').join('') + '</ul>' +
        '<div class="mco-bas">' + ((r.eau_ml_h != null || r.glucides) ? '<p class="mco-nutri">' + (r.eau_ml_h != null ? '<span>' + GOUTTE + esc(r.eau_ml_h) + ' ml/h</span>' : '') + (r.glucides ? '<span>' + ECLAIR + esc(r.glucides) + '</span>' : '') + '</p>' : '') +
          (r.consigne ? '<p class="mco-consigne">« ' + esc(r.consigne) + ' »</p>' : '') +
          '<p class="mco-top">' + (top ? '<span>Parti à ' + esc(heure(top)) + '</span><button type="button" class="mrt-lien" data-mco="top">Refaire le top départ</button>' : '<button type="button" class="mrt-btn is-principal" data-mco="top">Top départ</button>') + '</p></div>';
    }

    const fermer = () => {
      ferme = true;
      clearInterval(minuteur);
      document.removeEventListener('visibilitychange', visible);
      document.removeEventListener('keydown', echap, true);
      try { if (verrou) verrou.release(); } catch (e) { /* déjà relâché */ }
      if (integre) { voile.innerHTML = ''; return; }
      voile.remove();
      if (fond) fond.remove();
      if (!document.querySelector('.mc-voile')) document.documentElement.classList.remove('mc-ouvert');
    };
    const echap = e => { if (e.key === 'Escape' && !document.querySelector('.mrt-dialogue')) { e.stopImmediatePropagation(); fermer(); } };
    if (!integre) document.addEventListener('keydown', echap, true);
    voile.addEventListener('click', async e => {
      const b = e.target.closest('[data-mco]'), p = e.target.closest('[data-mco-passage]');
      if (b && b.dataset.mco === 'fermer') { fermer(); return; }
      if (b && b.dataset.mco === 'plein') { ouvrir(c); return; }
      if (b && b.dataset.mco === 'top') {
        if (lire(cleTop) && !(await window.mrtConfirmer({ texte: 'Refaire le top départ ? Le chrono repart de maintenant.', action: 'Refaire' }))) return;
        ecrire(cleTop, Date.now()); ecrire(clePass, null); dessiner(); return;
      }
      // Toucher un passage : « j'y suis » (son heure est retenue) ; le retoucher l'annule.
      if (p) { const k = p.dataset.mcoPassage, passes = lire(clePass) || {}; if (passes[k]) delete passes[k]; else passes[k] = Date.now(); ecrire(clePass, passes); dessiner(); }
    });
    voile.addEventListener('keydown', e => { const p = e.target.closest('[data-mco-passage]'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.click(); } });
    if (preparer) {
      attente('Préparation du mode course…');
      (async () => {
        let res = {};
        try { res = (await preparer()) || {}; } catch (e) { console.warn(e); res = { message: 'Le mode course n\'a pas pu être préparé. Réessaie dans un moment.' }; }
        if (ferme) return;
        // Un résumé (le nouveau, ou l'ancien si la mise à jour a échoué : en course, pas toujours de réseau) : l'écran se dessine.
        if (avecResume(c)) { pret = true; dessiner(); } else attente(res.message || 'Le mode course n\'a pas pu être préparé. Réessaie dans un moment.');
      })();
    } else dessiner();
    // Dans une carte de la page : le minuteur s'arrête quand la carte quitte la page.
    minuteur = setInterval(() => { if (integre && !voile.isConnected) { fermer(); return; } dessiner(true); }, 1000);
    return { fermer };
  }
  const ouvrir = (c, opts) => lancer(c, null, opts && opts.preparer);
  const integrer = (el, c) => lancer(c, el);

  window.mrtModeCourse = { ouvrir, integrer };
})();
