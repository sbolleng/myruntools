// ===== Bilan d'une course courue (Objectif, § 3.8, C37 à C42) =====
//
// Le ressenti du coureur (effort, sensations, douleur, commentaire ; facultatif) et le bilan que l'IA en fait à sa demande, avec trois questions
// et, si la course le justifie, « Adapter mon plan ». Tout est rangé dans bilans_course (évolution 078), à part de la course : un site partagé
// ne le montre jamais. Sans la table, rien ne s'affiche.
//   mrtBilanCourse.html()               la place du bloc, dans l'onglet Course de la page d'une course courue (objectif.js)
//   mrtBilanCourse.brancher(el, c, ctx) lit la ligne de la course et dessine le bloc
//   mrtBilanCourse.apres(ctx, c)        après « Marquer comme courue » : la feuille du ressenti, puis la proposition du bilan
// ctx : { courses, seances, semaines, actualiserPage } ; ctx.bilans : les lignes lues, gardées à jour.
// Style : composants/objectif.css (bc-*), et les champs du retour d'une séance (preparation.css).
(function () {
  const P = window.mrtPreparation, { esc, iso, parse } = P, F = window.mrtFormat, sb = () => window.mrtSupabase;
  const ROLES = { objectif: 'Objectif', objectif_intermediaire: 'Objectif', preparatoire: 'Préparatoire', plaisir: 'Plaisir' };
  const num = v => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
  const nettoie = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length)));
  const nomCourse = c => (window.mrtNomCourse ? window.mrtNomCourse(c) : c.course);

  // ----- La ligne de la course -----
  // { course } tant que rien n'est noté ; null si la table ne se lit pas. Les passages touchés en course sur cet appareil et jamais partis (hors
  // réseau) sont rangés au passage.
  async function ligneDe(ctx, c) {
    if (!ctx.bilans) {
      const { data, error } = await sb().from('bilans_course').select('*');
      if (error) { console.warn('bilans illisibles (évolution 078 passée ?)', error); return null; }
      ctx.bilans = data || [];
    }
    let l = ctx.bilans.find(x => x.course === c.id);
    if (!l) ctx.bilans.push(l = { course: c.id });
    const M = window.mrtModeCourse;
    if (M && M.reels(c).length > (l.passages || []).length) l.passages = (await M.garder(c)) || M.reels(c);
    return l;
  }
  async function ranger(l, champs) {
    const { error } = await sb().from('bilans_course').upsert(Object.assign({ course: l.course }, champs), { onConflict: 'course' });
    if (error) { console.warn(error); return false; }
    Object.assign(l, champs);
    return true;
  }
  const note = l => !!(l.ressenti || l.sensations || l.commentaire || ['legere', 'forte'].includes(l.douleur));

  // ----- Ce que l'IA reçoit : jamais le nom de la course ; seulement ce qui est connu. Allures et écart calculés ici : l'IA les reprend, elle ne
  // calcule pas. -----
  const allure = (s, km) => F.allure(Math.round(s / km));
  function contexte(c, l, plan) {
    const S = window.mrtStrategie, IA = window.mrtSeancesIA, vise = window.mrtLectureParcours.tempsVise(c.objectif), temps = c.dnf ? null : num(c.temps), km = num(c.distance);
    const seances = window.mrtPourIA ? window.mrtPourIA.seances(plan.seances) : plan.seances;
    return nettoie({
      aujourd_hui: iso(new Date()), jours_depuis_la_course: Math.round((parse(iso(new Date())) - parse(c.date)) / 864e5),
      course: nettoie({ date: c.date, role: ROLES[c.role], type: c.typeLibelle || c.type, format: c.formatLibelle || c.format, distance_km: km, dplus_m: num(c.dplus), dmoins_m: num(c.dmoins), ravitaillements_km: c.ravitaillements_km }),
      objectif: c.objectif || null, precisions_objectif: c.objectif_precisions || null, strategie_prevue: c.strategie ? String(c.strategie).slice(0, 4000) : null,
      resultat: nettoie({ abandon: c.dnf ? true : null, temps: temps ? F.duree(temps) : null, ecart_a_l_objectif_s: temps && vise ? temps - vise : null, allure_au_km: temps && km ? allure(temps, km) : null, allure_visee_au_km: vise && km ? allure(vise, km) : null,
        place: num(c.place), effectif: num(c.effectif), place_categorie: num(c.place_categorie), effectif_categorie: num(c.effectif_categorie), place_sexe: num(c.place_sexe), effectif_sexe: num(c.effectif_sexe) }),
      montre: nettoie({ temps: num(c.montre_temps) ? F.duree(num(c.montre_temps)) : null, allure_au_km: num(c.montre_temps) && num(c.montre_distance) ? allure(num(c.montre_temps), num(c.montre_distance)) : null, distance_km: num(c.montre_distance), dplus_m: num(c.montre_dplus), fc_moyenne: num(c.fc_moyenne) }),
      passages: (l.passages || []).map(x => nettoie({ km: x.km, temps_vise: x.vise == null ? null : F.duree(x.vise), temps_reel: F.duree(x.s), ecart_s: x.vise == null ? null : x.s - x.vise })),
      ressenti: IA.retour(Object.assign({}, l, { type: 'run' })),
      entrainement_12_semaines_avant: S.entrainement(seances, c.date), courses_comparables_avant: S.comparables(c, plan.courses, c.date),
      prochaine_course: IA.prochaineCourse(plan, iso(new Date())), ...IA.profilUtile(plan.profil),
      zones_cardiaques: window.mrtFC ? window.mrtFC.pourCourse(plan.fc) : null
    });
  }
  const PANNE = 'Bilan impossible pour l\'instant, réessaie plus tard.';
  // Rend { adapter } (le bilan et ses questions suggérées sont dans l) ou { message }.
  async function faire(ctx, c, l) {
    const IA = window.mrtSeancesIA, r = await IA.appel({ mode: 'bilan', contexte: contexte(c, l, await IA.complet(ctx)) });
    if (r.epuise || /^Réservé/.test(r.erreur || '')) return { message: r.erreur };
    const texte = String((r.data && r.data.bilan) || '').trim();
    if (r.erreur || !texte) return { message: PANNE };
    const champs = { bilan: texte, questions_suggerees: (Array.isArray(r.data.questions) ? r.data.questions : []).map(String).slice(0, 3) };
    if (!(await ranger(l, champs))) Object.assign(l, champs); // payé : il se lit, même s'il n'a pas pu être rangé
    // (C42) L'avis, écrit à part : sans sa colonne (évolution 080), le bilan se range quand même ; un bilan refait sans avis efface l'ancien.
    const avis = String(r.data.avis || '').trim() || null;
    if ((avis || l.avis) && !(await ranger(l, { avis }))) l.avis = avis;
    return { adapter: r.data.adapter === true };
  }
  async function demander(ctx, c, l, question) {
    const IA = window.mrtSeancesIA, r = await IA.appel({ mode: 'question', course: c.id, question, contexte: contexte(c, l, await IA.complet(ctx)) });
    if (!r.erreur && Array.isArray((r.data || {}).questions)) return { questions: r.data.questions, adapter: r.data.adapter === true };
    if (r.questions) return { questions: r.questions, adapter: false }; // les trois sont déjà posées, depuis une autre page
    return { message: r.epuise || /^Réservé/.test(r.erreur || '') ? r.erreur : 'Réponse impossible pour l\'instant, réessaie plus tard.' };
  }
  // Le plan s'adapte sans redessiner la course : le message reste sous le bouton, la page derrière suit.
  const pourAdapter = ctx => Object.assign({}, ctx, { surCommentaire: null, actualiser: ctx.actualiserPage || null });

  // (C40 à C42) L'avis du coach, le bilan, ses questions, puis « Adapter mon plan » dans zoneAdapter, si la course le justifie.
  function lireBilan(zone, ctx, c, l, zoneAdapter, adapter) {
    zone.innerHTML = (l.avis ? '<h3 class="mrt-rub-titre">' + P.TITRE_AVIS + '</h3>' + P.avisCoach(l.avis) : '') + '<h3 class="mrt-rub-titre">Bilan de MyRunTools</h3><p class="bc-texte">' + esc(l.bilan) + '</p>';
    const q = document.createElement('section');
    zone.appendChild(q);
    P.questionsDans(q, pourAdapter(ctx), l, x => demander(ctx, c, l, x));
    if (adapter) P.boutonAdapter(zoneAdapter, pourAdapter(ctx));
  }

  // ----- Le bloc de la page d'une course courue -----
  const html = () => '<div class="bc-page" aria-live="polite"></div>';
  function ressentiHtml(l) {
    const sens = (P.SENSATIONS.find(x => x[0] === l.sensations) || [])[1], niveau = l.ressenti && P.niveauRessenti(l.ressenti), dou = { aucune: 'Aucune', legere: 'Légère', forte: 'Forte' }[l.douleur];
    const ligne = (t, v) => (v ? '<div><dt>' + t + '</dt><dd>' + esc(v) + '</dd></div>' : '');
    return '<section class="bc-bloc pc-zone"><div class="pc-zone-c"><h3 class="mrt-rub-titre">Ton ressenti</h3><dl class="bc-ressenti">' + ligne('Effort', l.ressenti ? l.ressenti + (niveau ? ' · ' + niveau[1] : '') : '') + ligne('Sensations', sens) +
      ligne('Douleur', dou && dou + (l.douleur_ou ? ', ' + l.douleur_ou : '')) + '</dl>' + (l.commentaire ? '<p class="bc-commentaire">« ' + esc(l.commentaire) + ' »</p>' : '') + '</div></section>';
  }
  async function brancher(el, c, ctx) {
    const page = el.querySelector('.bc-page');
    if (!page) return;
    const l = await ligneDe(ctx, c);
    if (!l || !page.isConnected) return;
    dessiner();
    // Ligne « Ton ressenti » de « Modifier la course » (objectif.js, n° 121) : elle attend que le ressenti soit lu.
    const saisir = () => feuille(ctx, c, l, { fin: () => { if (page.isConnected) dessiner(); } }), ligneMenu = el.querySelector('[data-ob="ressenti"]');
    page.addEventListener('ressenti', saisir);
    if (ligneMenu) ligneMenu.hidden = false;
    function dessiner(message, adapter) {
      page.innerHTML = (note(l) ? ressentiHtml(l) : '') + '<section class="bc-bloc bc-bilan"></section>';
      const zone = page.querySelector('.bc-bilan');
      if (l.bilan) {
        zone.innerHTML = '<div></div><div class="bc-adapter"></div>';
        lireBilan(zone.firstChild, ctx, c, l, zone.lastChild, adapter);
        // Un bilan d'avant « L'avis du coach » (la colonne existe, vide) : le refaire l'ajoute.
        if (l.avis === null) zone.querySelector('.bc-texte').insertAdjacentHTML('afterend', '<p class="bc-sans-avis">Ce bilan date d\'avant « L\'avis du coach » : refais-le pour l\'avoir.</p><div class="bc-act">' +
          window.mrtBoutonIA('Refaire', 'data-bc="bilan"', { refaire: true }) + '</div><p class="cal-msg" role="alert">' + esc(message || '') + '</p>');
      } else {
        zone.innerHTML = '<div class="bc-act">' + window.mrtBoutonIA('Faire le bilan', 'data-bc="bilan"') + (note(l) ? '' : '<button type="button" class="mrt-lien" data-bc="ressenti">Ajouter mon ressenti</button>') + '</div>' +
          '<p class="cal-msg" role="alert">' + esc(message || '') + '</p>';
      }
    }
    page.addEventListener('click', async e => {
      const b = e.target.closest('[data-bc]');
      if (!b) return;
      if (b.dataset.bc === 'ressenti') return saisir();
      page.querySelector('.bc-bilan').innerHTML = window.mrtPatience('Bilan de ta course avec l\'IA…', 'bloc');
      const r = await faire(ctx, c, l);
      if (page.isConnected) dessiner(r.message, r.adapter);
    });
  }

  // ----- La feuille du ressenti (C37), puis la proposition du bilan (C38) -----
  // marquee : la course vient d'être marquée courue ; « Plus tard » referme sans rien noter, tout se retrouve sur sa page. Depuis sa page : « Modifier la course »,
  // et la proposition de refaire un bilan écrit avant. fin() : la feuille se ferme.
  function feuille(ctx, c, l, { marquee, fin }) {
    const voile = document.createElement('div');
    voile.className = 'mc-voile';
    voile.innerHTML = '<div class="mc-panneau mc-etroit mc-court cal-feuille-retour" role="dialog" aria-modal="true" aria-labelledby="bc-nom" tabindex="-1"><div class="mc-corps">' +
      '<div class="pc-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
      '<p class="fc-libelle">' + (marquee ? 'Course enregistrée' : 'Course du ' + esc(F.date(c.date))) + (c.dnf ? ' · DNF' : num(c.temps) ? ' · ' + F.duree(num(c.temps)) : '') + '</p>' +
      '<h2 class="cal-retour-nom" id="bc-nom">' + esc(nomCourse(c)) + '</h2>' +
      '<form class="cal-ecran" novalidate>' + P.zone('Ressenti', P.champsRetour(l)) + P.zone('Commentaire', P.champCommentaire(l), 'cal-zone-commentaire') +
      '<div class="mc-pied"><p class="cal-msg" role="alert"></p><button type="submit" class="mrt-btn is-principal">Enregistrer</button>' + (marquee ? '<button type="button" class="mrt-lien bc-tard" data-fermer>Plus tard</button>' : '') + '</div></form></div></div>';
    const deja = !!document.querySelector('.mc-voile'), panneau = voile.querySelector('.mc-panneau'), f = voile.querySelector('form');
    document.body.appendChild(voile);
    document.documentElement.classList.add('mc-ouvert');
    f.commentaire.placeholder = 'ex. parti trop vite, dur après le km 15';
    const fermer = () => { voile.remove(); if (!deja) document.documentElement.classList.remove('mc-ouvert'); document.removeEventListener('keydown', echap, true); if (fin) fin(); };
    // Par-dessus la page de la course : Échap ne ferme que cette feuille.
    const echap = e => { if (e.key === 'Escape' && !document.querySelector('.mrt-dialogue')) { e.stopImmediatePropagation(); fermer(); } };
    document.addEventListener('keydown', echap, true);
    voile.addEventListener('mousedown', e => { if (e.target === voile) fermer(); });
    voile.addEventListener('click', e => { if (e.target.closest('[data-fermer]')) fermer(); });
    const lire = P.brancherRetour(f);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const { faite, ...champs } = lire(), avant = JSON.stringify(Object.keys(champs).map(k => l[k] || null)), rien = !note(champs);
      if (rien) champs.douleur = null; // rien de noté : pas de « douleur : aucune » d'office
      const change = JSON.stringify(Object.values(champs)) !== avant;
      f.querySelector('[type="submit"]').disabled = true;
      if (change && !(await ranger(l, champs))) { f.querySelector('[type="submit"]').disabled = false; f.querySelector('.cal-msg').textContent = 'Enregistrement impossible pour l\'instant.'; return; }
      if (marquee || (change && l.bilan)) proposer(!rien); else fermer();
    });
    // « Fermer » n'appelle pas l'IA ; le bilan demandé s'écrit dans cette même feuille.
    function proposer(enregistre) {
      const zone = document.createElement('div'), refaire = !!l.bilan;
      zone.className = 'cal-analyse'; zone.setAttribute('aria-live', 'polite');
      zone.innerHTML = (enregistre ? '<p class="cal-analyse-ok">Ressenti enregistré.</p>' : '') + '<p class="cal-analyse-invite">' + (refaire ? 'Ton ressenti a changé : veux-tu refaire le bilan ?' : 'Veux-tu le bilan de ta course ? Tu peux aussi le demander plus tard, sur sa page.') + '</p>' +
        '<div class="mc-pied">' + (refaire ? window.mrtBoutonIA('Refaire', 'data-bc="bilan"', { refaire }) : window.mrtBoutonIA('Faire le bilan', 'data-bc="bilan"')) + '<button type="button" class="mrt-btn" data-fermer>Fermer</button></div>';
      f.replaceWith(zone);
      panneau.focus({ preventScroll: true }); // « Enregistrer » a disparu : la feuille garde la main
      zone.querySelector('[data-bc="bilan"]').addEventListener('click', async () => {
        zone.innerHTML = window.mrtPatience('Bilan de ta course avec l\'IA…', 'bloc');
        panneau.focus({ preventScroll: true });
        const r = await faire(ctx, c, l);
        if (r.message) { zone.innerHTML = '<p class="cal-msg" role="alert">' + esc(r.message) + '</p>'; return; }
        zone.innerHTML = '<div class="bc-bloc"></div>' + (r.adapter ? '<div class="mc-pied"></div>' : '');
        lireBilan(zone.firstChild, ctx, c, l, zone.querySelector('.mc-pied'), r.adapter);
      });
    }
    panneau.focus({ preventScroll: true });
  }
  async function apres(ctx, c) {
    if (!c || c.etat !== 'courue') return;
    const suite = Object.assign({}, ctx, { bilans: null }), l = await ligneDe(suite, c);
    if (l) feuille(suite, c, l, { marquee: true });
  }

  window.mrtBilanCourse = { html, brancher, apres, contexte };
})();
