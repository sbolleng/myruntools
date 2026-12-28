// ===== Mode course (Objectif, § 3.11) =====
// Un seul écran de téléphone, sans défilement, lu en courant (20 déc. 2026, sobre) : le chrono et l'heure, où j'en suis, le tableau de tous les
// tronçons (km, temps de passage cumulé, allure ; goutte en fin de tronçon s'il y a un ravitaillement), boire et manger, une consigne. Les chiffres viennent du résumé
// rangé avec la stratégie (courses.strategie_course : l'IA le rend avec le texte), ou des tronçons lus dans le texte lui-même :
// rien n'est demandé au réseau une fois l'écran ouvert. Toujours en Blanc et orange (lisible en plein soleil) ; l'écran reste allumé.
// L'IA ne part jamais seule : sans tronçons, l'écran propose « Préparer avec l'IA » (116) ; sinon une ligne propose de le mettre à jour (117).
//   mrtModeCourse.ouvrir(c)         l'écran : pleine page sur téléphone, fenêtre de la taille d'un téléphone sur ordinateur
//   mrtModeCourse.ouvrir(c, { etat, preparer, modifier })   le résumé n'est pas à jour. etat : « change » (la stratégie a changé depuis) ou « completer » ;
//                                   preparer() (async, au toucher) range le résumé dans c.strategie_course et rend {} ou { message } ; modifier() ouvre la stratégie à l'écriture
//   mrtModeCourse.passages(c)       passages visés de la stratégie : [{ km, s }] (tableau des ravitaillements, lecture-parcours.js)
//   mrtModeCourse.reels(c)          passages touchés le jour de la course : [{ km, s, vise }] (secondes depuis le départ) ; .garder(c) les range avec la course
//   mrtModeCourse.integrer(el, c)   le même contenu dans une carte de la page (le jour de la course, En un coup d'œil)
// Sur l'appareil : « mrt-top-<course> » (heure du top départ) et « mrt-troncons-<course> » (heure de fin de chaque tronçon touché) ; les passages
// sont aussi rangés dans la base (bilans_course.passages, évolution 078), pour le bilan de la course.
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
  // Temps de passage : « 14:30 » sous l'heure, « 1:21:58 » au-delà.
  const passage = s => (s == null ? '—' : s < 3600 ? pad(Math.floor(s / 60)) + ':' + pad(Math.round(s % 60)) : duree(s));
  const km = v => String(v).replace('.', ',');
  const GOUTTE = '<svg class="mco-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2c2.6 3 4 5 4 7a4 4 0 0 1-8 0c0-2 1.4-4 4-7z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';

  // Départ prévu : la date et l'heure de la course (heure locale) ; sans heure : null.
  const departPrevu = c => (c.date && c.heure && !c.date_approx ? new Date(c.date + 'T' + String(c.heure).slice(0, 5) + ':00').getTime() : null);

  const ICO_PLEIN = '<svg class="mco-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Téléphone (ou écran tactile) : pleine page ; ordinateur : une fenêtre de la taille d'un téléphone, au-dessus d'un fond assombri.
  const sansFenetre = () => window.matchMedia('(max-width: 600px), (pointer: coarse)').matches;

  // Un résumé en tronçons (depuis le 20 déc. 2026). Ancien résumé (ravitaillements et arrivée) : lu comme des tronçons d'un passage au suivant, sans allure.
  const troncons = r => {
    if (!r) return [];
    if (Array.isArray(r.troncons)) return r.troncons;
    if (!Array.isArray(r.passages)) return [];
    const hm = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 : null; };
    return r.passages.map((x, k) => ({ du_km: k ? r.passages[k - 1].km : 0, au_km: x.km, temps_s: hm(x.temps), allure: '' }));
  };
  // Le texte de la stratégie fait foi : chaque bloc « ## … · km A à B » donne son passage visé (« passage visé : 1:15:40 ») et son allure
  // (« 6:50 par km », « 5:30 à 6:00 par km ») ; ils remplacent ceux du résumé quand le texte les donne. Une allure toujours absente se déduit
  // des deux passages (durée du tronçon ÷ sa distance), précédée de « ≈ ».
  const nb = x => Number(String(x).replace(',', '.'));
  const sec = t => {
    let m = /(\d{1,2}):(\d{2}):(\d{2})/.exec(t); if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3];
    m = /(\d{1,2})\s*h\s*(\d{2})/.exec(t); if (m) return +m[1] * 3600 + +m[2] * 60;
    m = /(\d{1,3}):(\d{2})/.exec(t); if (m) return +m[1] * 60 + +m[2];
    m = /(\d{1,3})\s*min/.exec(t); return m ? +m[1] * 60 : null;
  };
  const blocs = texte => String(texte || '').split(/\n(?=##)/).map(b => {
    const m = /^##[^\n]*?km\s*(\d+(?:[.,]\d+)?)\s*(?:à|-|→)\s*(\d+(?:[.,]\d+)?)/.exec(b.trim());
    if (!m) return null;
    const p = /passage vis[ée]+\s*:\s*([^\n;.]*(?:[.:]\d{2})*)/i.exec(b), a = /(\d{1,2}:\d{2})(?:\s*(?:à|-|\/)\s*(\d{1,2}:\d{2}))?\s*(?:par km|\/\s*km|min\/km)/.exec(b);
    return { du: nb(m[1]), au: nb(m[2]), temps_s: p ? sec(p[1]) : null, allure: a ? a[1] + (a[2] ? '/' + a[2] : '') : '' };
  }).filter(Boolean);
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  // Résumé absent ou fait d'après un autre texte : les tronçons du texte, s'il en donne au moins deux avec leur passage visé ; sinon ceux du résumé.
  const aJour = c => { const S = window.mrtStrategie, r = c && c.strategie_course; return !!(r && S && Array.isArray(r.troncons) && r.source === S.empreinte(c.strategie)); };
  const tronconsDe = c => {
    const b = blocs(c && c.strategie), lus = aJour(c) || b.filter(x => x.temps_s != null).length < 2 ? [] : b.slice().sort((x, y) => x.du - y.du).map(x => ({ du_km: x.du, au_km: x.au, temps_s: x.temps_s, allure: x.allure }));
    const t = (lus.length ? lus : troncons(c && c.strategie_course)).map(x => {
      const y = b.find(z => Math.abs(z.du - x.du_km) < 0.05 && Math.abs(z.au - x.au_km) < 0.05);
      return Object.assign({}, x, y && y.temps_s ? { temps_s: y.temps_s } : {}, y && y.allure ? { allure: y.allure } : {});
    });
    return t.map((x, k) => {
      if (x.allure) return x;
      const av = k ? t[k - 1].temps_s : 0, d = x.au_km - x.du_km;
      return x.temps_s != null && av != null && d > 0 && x.temps_s > av ? Object.assign({}, x, { allure: '≈' + mmss((x.temps_s - av) / d) }) : x;
    });
  };
  // Passages visés de la stratégie, dans l'ordre : [{ km, s }] (secondes depuis le départ). Le texte seul, ou complété par son résumé s'il est à jour.
  const passages = c => {
    if (!c || !String(c.strategie || '').trim()) return [];
    const S = window.mrtStrategie, r = c.strategie_course;
    const l = (r && S && r.source === S.empreinte(c.strategie) ? tronconsDe(c).map(x => ({ km: Number(x.au_km), s: x.temps_s })) : blocs(c.strategie).map(x => ({ km: x.au, s: x.temps_s })));
    return l.filter(x => x.km > 0 && x.s > 0).sort((a, b) => a.km - b.km).filter((x, i, t) => !i || x.s > t[i - 1].s);
  };
  // Passages réels (§ 3.11, § 3.8) : les tronçons touchés « finis » le jour de la course (un essai de l'écran un autre jour ne compte pas), depuis le top
  // départ, à défaut l'heure de la course. Un passage touché en retard (le suivant serait couru à moins de 2 min au km) est écarté.
  function reels(c) {
    const faits = (c && lire('mrt-troncons-' + c.id)) || {}, t0 = c && (lire('mrt-top-' + c.id) || departPrevu(c)), d = t0 && new Date(t0);
    if (!d || d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) !== c.date) return [];
    const t = tronconsDe(c), l = Object.keys(faits).map(Number).filter(k => t[k]).sort((a, b) => a - b).map(k => ({ km: Number(t[k].au_km), s: Math.round((faits[k] - t0) / 1000), vise: t[k].temps_s == null ? null : t[k].temps_s }));
    return l.filter((x, k) => x.km > 0 && x.s >= 120 * x.km && (!l[k + 1] || l[k + 1].s - x.s >= 120 * (l[k + 1].km - x.km)));
  }
  // Rangés avec la course (sans bloquer l'écran ; hors réseau, ils restent sur l'appareil et la page de la course les rattrape).
  async function garder(c) {
    const l = reels(c), { error } = await window.mrtSupabase.from('bilans_course').upsert({ course: c.id, passages: l.length ? l : null }, { onConflict: 'course' });
    if (error) console.warn('passages non rangés (hors réseau, ou évolution 078 à passer)', error);
    return error ? null : l;
  }
  // Les tronçons sont là (résumé ou texte) : l'écran peut s'ouvrir.
  const avecResume = c => tronconsDe(c).length > 0;
  // Un ravitaillement tombe en fin de tronçon (à 300 m près) : la goutte.
  const ravitoEn = (c, k) => (c.ravitaillements_km || []).some(x => Math.abs(Number(x) - Number(k)) <= 0.3);

  // hote : un élément de la page (carte « C'est aujourd'hui ») ; sans hôte, l'écran se pose au-dessus de la page.
  // opts : le résumé manque ou n'est plus à jour ; l'IA se propose, à la place de l'écran s'il n'y a aucun tronçon, sinon en une ligne au-dessus du chrono.
  function lancer(c, hote, opts) {
    if (!opts && !avecResume(c)) return;
    const integre = !!hote, fenetre = !integre && !sansFenetre();
    const cleTop = 'mrt-top-' + c.id, clePass = 'mrt-troncons-' + c.id;
    const voile = integre ? hote : document.createElement('div');
    voile.classList.add('mco', 't-blanc-orange'); if (integre) voile.classList.add('mco-integre'); else if (fenetre) voile.classList.add('mco-fenetre');
    const fond = fenetre ? document.createElement('div') : null;
    if (!integre) {
      voile.setAttribute('role', 'dialog'); voile.setAttribute('aria-modal', 'true'); voile.setAttribute('aria-label', 'Mode course');
      if (fond) { fond.className = 'mco-fond'; document.body.appendChild(fond); }
      document.body.appendChild(voile);
      document.documentElement.classList.add('mc-ouvert');
    }
    // Deux secondes après le dernier toucher (un tronçon touché par erreur se corrige) ; à la fermeture de l'écran, tout de suite.
    let envoi = null;
    const ranger = tout => { clearTimeout(envoi); if (tout) { if (envoi) garder(c).catch(e => console.warn(e)); envoi = null; } else envoi = setTimeout(() => ranger(true), 2000); };
    let verrou = null, minuteur = null, ferme = false, travail = false, message = '';
    // L'écran reste allumé tant que le mode course est ouvert (repris au retour sur l'onglet) ; pas dans la carte d'une page.
    const garderAllume = async () => { try { if (!integre && 'wakeLock' in navigator && document.visibilityState === 'visible') verrou = await navigator.wakeLock.request('screen'); } catch (e) { /* refusé : l'écran suit ses réglages */ } };
    const visible = () => { if (document.visibilityState === 'visible') garderAllume(); };
    document.addEventListener('visibilitychange', visible);
    garderAllume();

    // Tout l'écran ; chaque seconde, seule la partie vivante (chrono, où j'en suis) est redessinée : un toucher en cours n'est pas perdu.
    const barre = () => '<div class="mco-barre"><span class="mco-nom">' + esc(window.mrtNomCourse ? window.mrtNomCourse(c) : c.course) + (c.objectif ? ' · <b>' + esc(c.objectif) + '</b>' : '') + '</span>' +
        (integre ? '<button type="button" class="mrt-rond" data-mco="plein" aria-label="Plein écran" title="Plein écran">' + ICO_PLEIN + '</button>'
          : '<button type="button" class="mrt-rond is-fermer" data-mco="fermer" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button>') + '</div>';
    // (116) Aucun tronçon : la barre (croix) et, au milieu, ce qui manque et « Préparer avec l'IA », puis son attente ; ce qui l'a empêchée, dessous.
    const msg = () => (message ? '<p class="mco-msg" role="status" aria-live="polite">' + esc(message) + '</p>' : '');
    const ATTENTE = 'Préparation du mode course avec l\'IA…';
    const proposer = () => { voile.innerHTML = barre() + '<div class="mco-attente">' + (travail ? window.mrtPatience(ATTENTE, 'bloc') : '<div class="mco-propose"><p class="mco-propose-t">Ta stratégie n\'a pas de tronçons</p>' +
      '<p>Pour l\'écran du jour J, il faut des tronçons, des temps de passage, quoi boire et manger. L\'IA les tire de ton texte, sans rien y ajouter.</p>' +
      window.mrtBoutonIA('Préparer', 'data-mco="preparer"') + msg() + (opts.modifier ? '<button type="button" class="mrt-lien" data-mco="modifier">Modifier ma stratégie</button>' : '') + '</div>') + '</div>'; };
    // (117) L'écran est là, son résumé n'est pas à jour : une ligne sous la barre, jusqu'au top départ.
    const ligne = () => (!opts || lire(cleTop) ? '' : '<div class="mco-maj">' + (travail ? window.mrtPatience(ATTENTE, 'ligne') :
      '<p>' + (opts.etat === 'change' ? 'Ta stratégie a changé depuis.' : 'Cet écran peut être complété.') + '</p>' +
      (opts.etat === 'change' ? window.mrtBoutonIA('Mettre à jour', 'data-mco="preparer"', { refaire: true }) : window.mrtBoutonIA('Compléter', 'data-mco="preparer"')) + msg()) + '</div>');
    async function preparer() {
      if (travail) return;
      travail = true; message = ''; dessiner();
      let res = {};
      try { res = (await opts.preparer()) || {}; } catch (e) { console.warn(e); res = { message: 'Le mode course n\'a pas pu être préparé. Réessaie dans un moment.' }; }
      travail = false; message = res.message || '';
      if (!message) opts = null;
      if (!ferme) dessiner();
    }
    // Tronçon en cours : après le dernier tronçon touché « fini » ; sans toucher, d'après le temps de course (le premier dont le passage visé est à venir).
    const enCours = (t, faits, ecoule) => {
      const touches = Object.keys(faits).map(Number);
      if (touches.length) { const k = Math.max(...touches) + 1; return k < t.length ? k : -1; }
      if (ecoule == null || ecoule < 0) return 0;
      const k = t.findIndex(x => x.temps_s != null && x.temps_s > ecoule);
      return k >= 0 ? k : t.length - 1;
    };
    function dessiner(vivantSeul) {
      const r = c.strategie_course || {}, t = tronconsDe(c), maintenant = Date.now(), top = lire(cleTop), t0 = top || departPrevu(c), faits = lire(clePass) || {};
      const ecoule = t0 != null ? (maintenant - t0) / 1000 : null, avant = ecoule != null && ecoule < 0;
      if (!t.length) { if (!vivantSeul) proposer(); return; }
      const i = enCours(t, faits, ecoule);
      // Écart : au dernier tronçon touché « fini », son heure réelle contre son passage visé.
      const touches = Object.keys(faits).map(Number), d = touches.length ? Math.max(...touches) : null;
      const ecart = d != null && t0 != null && t[d] && t[d].temps_s != null ? (faits[d] - t0) / 1000 - t[d].temps_s : null;
      const fin = i >= 0 && t[i].temps_s != null && ecoule != null && !avant ? t[i].temps_s - ecoule : null;
      const ou = i < 0 ? 'Arrivée' : avant ? 'Départ à ' + esc(heure(t0)) : 'Tronçon ' + (i + 1) + (fin != null ? ' · ' + (fin >= 0 ? 'fin dans ' + minutes(fin) : 'fin visée il y a ' + minutes(fin)) : '');
      const vivant = '<p class="mco-chrono"><b class="mco-grand">' + (ecoule == null ? '—' : avant ? '−' + duree(-ecoule) : duree(ecoule)) + '</b><span class="mco-lib">' + (avant ? 'Avant le départ' : 'En course') + '</span>' +
          '<span class="mco-heure">' + esc(heure(maintenant)) + '</span></p>' +
        '<p class="mco-ou">' + ou + (ecart != null ? ' · <span class="mco-ecart ' + (ecart <= 0 ? 'is-avance' : 'is-retard') + '">' + (ecart <= 0 ? minutes(ecart) + ' d\'avance' : minutes(ecart) + ' de retard') + '</span>' : '') + '</p>';
      if (vivantSeul) { const z = voile.querySelector('.mco-vivant'); if (z) { z.innerHTML = vivant; return; } }
      voile.innerHTML = barre() + ligne() + '<div class="mco-vivant">' + vivant + '</div>' +
        '<div class="mco-tableau" style="--mco-n:' + t.length + '"><p class="mco-tete"><span>N°</span><span>Km</span><span>Passage</span><span>Allure</span></p>' +
        '<ul class="mco-troncons">' + t.map((x, k) => '<li class="mco-troncon' + (faits[k] ? ' is-fait' : '') + (k === i ? ' is-encours' : '') + '" role="button" tabindex="0" data-mco-troncon="' + k + '" aria-pressed="' + !!faits[k] + '"' +
          ' aria-label="Tronçon ' + (k + 1) + ', km ' + km(x.du_km) + ' à ' + km(x.au_km) + (faits[k] ? ', fini' : '') + '">' +
          '<span>' + (faits[k] ? '✓' : k + 1) + '</span><span class="mco-km">' + esc(km(x.du_km)) + ' → ' + esc(km(x.au_km)) + (ravitoEn(c, x.au_km) ? GOUTTE : '') + '</span>' +
          '<span class="mco-pass">' + esc(passage(x.temps_s)) + '</span><span class="mco-allure">' + esc(x.allure || '—') + '</span></li>').join('') + '</ul></div>' +
        '<div class="mco-bas">' + ((r.eau_ml_h != null || r.glucides) ? '<p class="mco-nutri">' + GOUTTE + [r.eau_ml_h != null ? esc(r.eau_ml_h) + ' ml/h' : '', r.glucides ? esc(r.glucides) : ''].filter(Boolean).join(' · ') + '</p>' : '') +
          (r.consigne ? '<p class="mco-consigne">« ' + esc(r.consigne) + ' »</p>' : '') +
          '<p class="mco-top">' + (top ? '<span>Parti à ' + esc(heure(top)) + '</span><button type="button" class="mrt-lien" data-mco="top">Refaire le top départ</button>' : '<button type="button" class="mrt-btn is-principal" data-mco="top">Top départ</button>') + '</p></div>';
    }

    const fermer = () => {
      ferme = true;
      if (envoi) ranger(true);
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
      const b = e.target.closest('[data-mco]'), p = e.target.closest('[data-mco-troncon]');
      if (b && b.dataset.mco === 'fermer') { fermer(); return; }
      if (b && b.dataset.mco === 'plein') { ouvrir(c); return; }
      if (b && b.dataset.mco === 'preparer') { preparer(); return; }
      if (b && b.dataset.mco === 'modifier') { const m = opts.modifier; fermer(); m(); return; }
      if (b && b.dataset.mco === 'top') {
        if (lire(cleTop) && !(await window.mrtConfirmer({ texte: 'Refaire le top départ ? Le chrono repart de maintenant.', action: 'Refaire' }))) return;
        const avait = lire(clePass);
        ecrire(cleTop, Date.now()); ecrire(clePass, null); dessiner(); if (avait) ranger(); return;
      }
      // Toucher un tronçon : « fini » (son heure est retenue) ; le retoucher l'annule.
      if (p) { const k = p.dataset.mcoTroncon, passes = lire(clePass) || {}; if (passes[k]) delete passes[k]; else passes[k] = Date.now(); ecrire(clePass, passes); dessiner(); ranger(); }
    });
    voile.addEventListener('keydown', e => { const p = e.target.closest('[data-mco-troncon]'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.click(); } });
    dessiner();
    // Dans une carte de la page : le minuteur s'arrête quand la carte quitte la page.
    minuteur = setInterval(() => { if (integre && !voile.isConnected) { fermer(); return; } dessiner(true); }, 1000);
    return { fermer };
  }
  const ouvrir = (c, opts) => lancer(c, null, opts);
  const integrer = (el, c) => lancer(c, el);

  window.mrtModeCourse = { ouvrir, integrer, avecResume, passages, reels, garder };
})();
