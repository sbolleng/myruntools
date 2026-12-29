// ===== Proposer un objectif (Objectif, § 3.12) =====
//
// Dans la fiche d'une course à venir, à droite de l'Objectif : trois temps, Assuré, Réaliste et Ambitieux, tirés des temps estimés
// du coureur (temps-estimes.js, le même calcul que Mes stats) et de la course saisie : distance, D+ et, en trail, ses trails
// comparables du Palmarès. Un calcul dans la page : ni IA, ni fonction Supabase, rien d'enregistré.
//   mrtProposerObjectif.calculer(e)   e : { course: { id, type, format, distance, dplus }, courses, seances, activites, entrainement, aujourdhui } ;
//                                     rend { origine, km, kmEffort, comparables, coef, brut, temps: { assure, realiste, ambitieux }, tuiles } (secondes), ou null
//   mrtProposerObjectif.ouvrir(o)     la fenêtre ; o : { utilisateur, typeDe(format), course(), saisie(), importer(rappels), retenir(temps) }
//                                     saisie() : la fiche a changé ; importer : choisir un tracé ; rappels : { erreur(texte), choix(), fini() }
// La petite feuille est celle de logistique.js (croix, Échap, toucher à côté, retour du téléphone).
(function () {
  const F = () => window.mrtFormat;
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const NB = '\u00a0';
  // Écart avec le temps calculé, et arrondi (secondes) : à la minute sur route, à 5 min en trail.
  const ROUTE = { assure: 1.05, realiste: 1, ambitieux: 0.97, pas: 60 }, TRAIL = { assure: 1.10, realiste: 1, ambitieux: 0.95, pas: 300 };
  const NIVEAUX = [['assure', 'Assuré'], ['realiste', 'Réaliste'], ['ambitieux', 'Ambitieux']];
  // Correction par les trails comparables : bornée, pour qu'une course ratée ou mal saisie ne fausse pas tout.
  const COEF_MIN = 0.9, COEF_MAX = 1.5;
  const kmEffort = c => Number(c.distance) + (Number(c.dplus) || 0) / 100;

  function calculer(e) {
    const T = window.mrtTempsEstimes, c = e.course, trail = c.type === 'trail', auj = e.aujourdhui || new Date();
    if (!(Number(c.distance) > 0)) return null;
    const parSeance = {};
    (e.activites || []).forEach(a => { if (a.seance) parSeance[a.seance] = a; });
    const seances = (e.seances || []).filter(s => s.type === 'run' && s.faite && s.date && s.date <= iso(auj)).map(s => T.valeurs(s, parSeance[s.id]));
    const es = T.estimer({ courses: e.courses, entrainement: e.entrainement }, auj, seances);
    if (!es) return null;
    const km = trail ? kmEffort(c) : Number(c.distance);
    let coef = 1, n = 0;
    if (trail) {
      // Ce que le coureur a mis sur ses trails comparables, par rapport à ce que le même calcul donnait ce jour-là.
      const r = window.mrtStrategie.comparables(c, (e.courses || []).filter(x => x.id !== c.id)).map(x => {
        const f = T.efforts({ courses: e.courses }, new Date(x.date + 'T12:00:00'), seances);
        return f.ref && x.dplus_m != null ? x.temps_s / T.tempsSur(f.ref.eq, x.distance_km + x.dplus_m / 100, f.expo.e) : null;
      }).filter(x => x > 0);
      n = r.length;
      if (n) coef = Math.min(COEF_MAX, Math.max(COEF_MIN, r.reduce((s, x) => s + x, 0) / n));
    }
    const brut = T.tempsSur(es.ref, km, es.expo.e) * coef, m = trail ? TRAIL : ROUTE, temps = {};
    NIVEAUX.forEach(([k]) => { temps[k] = Math.max(m.pas, Math.round(brut * m[k] / m.pas) * m.pas); });
    return { trail, source: es.source, origine: es.origine, refKm: es.km, km: Number(c.distance), dplus: c.dplus, kmEffort: km, comparables: n, coef, brut, temps, tuiles: es.tuiles };
  }

  // Textes de la fenêtre : l'allure (F62) et l'explication (F63), deux phrases.
  const allure = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + pad(s % 60); };
  const allures = (r, k) => allure(r.temps[k] / r.km) + ' /km' + (r.trail && r.dplus > 0 ? ' · ' + allure(r.temps[k] / r.kmEffort) + ' /km-effort' : '');
  function explication(r, k) {
    const e = r.source === 'vma' ? 'e' : '', dist = String(Math.round(r.km * 10) / 10).replace('.', ',') + NB + 'km', n = r.comparables;
    const pct = Math.round(Math.abs((r.trail ? TRAIL : ROUTE)[k] - 1) * 100) + NB + '%';
    // L'effort de référence est déjà sur cette distance : rien à prolonger.
    const memes = !r.trail && r.refKm && Math.abs(r.refKm - r.km) < 0.3;
    return r.origine + (memes ? '' : ', prolongé' + e + ' sur ' + dist + (!r.trail ? '' : r.dplus > 0 ? ' et ' + F().nombre(r.dplus) + NB + 'm' + NB + 'D+, soit ' + Math.round(r.kmEffort) + NB + 'km-effort' : ' (D+ non renseigné)')) +
      (n ? ', et corrigé' + e + ' d\'après ' + (n > 1 ? 'tes ' + n + ' trails comparables' : 'ton trail comparable') : '') + '. ' +
      (k === 'assure' ? 'Assuré ajoute ' + pct + ' de marge à ce temps.' : k === 'ambitieux' ? 'Ambitieux retire ' + pct + ' à ce temps.' : 'Réaliste reprend ce temps tel quel.');
  }

  async function lire(o) {
    const db = window.mrtSupabase, qui = o.utilisateur || await window.mrtIdentifiant();
    const r = await Promise.all([
      db.from('courses').select('*').eq('utilisateur', qui),
      db.from('seances').select('*').eq('utilisateur', qui).order('date'),
      db.from('activites').select('id, seance, pratique, cadence, meilleurs, date, provenance'),
      db.from('profil_entrainement').select('*')
    ]);
    r.forEach(x => { if (x.error) throw x.error; });
    return { courses: r[0].data.map(x => Object.assign({}, x, { type: o.typeDe(x.format) })), seances: r[1].data, activites: r[2].data, entrainement: r[3].data[0] || {} };
  }

  function ouvrir(o) {
    let donnees = null, niveau = 'realiste', r = null, ouverte = true;
    const f = window.mrtLogistique.feuille('Proposer un objectif', '<div class="po-corps" aria-live="polite">' + window.mrtPatience('Calcul en cours…', 'bloc') + '</div>',
      { bouton: '<button type="button" class="mrt-btn is-principal" data-po="ajouter">Ajouter à l\'objectif</button>', surFermer: () => { ouverte = false; } });
    const corps = f.el.querySelector('.po-corps'), pied = f.el.querySelector('.mc-pied');
    pied.hidden = true;

    function dessiner() {
      if (!ouverte) return;
      const c = o.course();
      r = calculer(Object.assign({ course: c }, donnees));
      pied.hidden = !r;
      if (!r) { corps.innerHTML = '<p class="po-texte">Renseigne ta VMA dans Mon profil.</p><p class="po-aide"><a class="mrt-lien" data-po="profil" href="profil.html#niveau">Mon profil' + window.mrtIcone.droite + '</a></p>'; return; }
      corps.innerHTML = '<div class="po-niveaux" role="group" aria-label="Niveau">' + NIVEAUX.map(([k, l]) => '<button type="button" class="mrt-pastille" data-niveau="' + k + '">' + l + '</button>').join('') + '</div>' +
        '<p class="po-temps"></p><p class="po-allure"></p><p class="po-texte"></p>' +
        // Sans tracé (trail) : la distance et le D+ sont ceux de l'organisateur, un tracé donne ceux du parcours.
        (r.trail && !c.trace ? '<div class="po-trace"><p>Sans tracé, ce temps s\'appuie sur la distance et le D+ saisis' + NB + ': un tracé donnerait ceux du parcours.</p>' +
          '<button type="button" class="mrt-btn" data-po="importer">Importer un tracé</button><p class="po-erreur"></p></div>' : '');
      choisir();
    }
    function choisir() {
      corps.querySelectorAll('[data-niveau]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.niveau === niveau)));
      corps.querySelector('.po-temps').textContent = F().duree(r.temps[niveau]);
      corps.querySelector('.po-allure').textContent = allures(r, niveau);
      corps.querySelector('.po-texte').textContent = explication(r, niveau);
    }
    f.el.addEventListener('click', e => {
      const b = e.target.closest('[data-niveau], [data-po]');
      if (!b) return;
      // « Mon profil » quitte la page : après une saisie dans la fiche, on demande d'abord.
      if (b.dataset.po === 'profil') {
        if (!o.saisie()) return;
        e.preventDefault();
        window.mrtConfirmer(window.mrtAbandon).then(oui => { if (oui) location.href = b.href; });
        return;
      }
      if (b.dataset.niveau) { niveau = b.dataset.niveau; choisir(); return; }
      if (b.dataset.po === 'importer') {
        o.importer({ erreur: t => { const p = corps.querySelector('.po-erreur'); if (p) p.textContent = t; }, choix: () => f.fermer(), fini: () => { if (donnees) dessiner(); } });
        return;
      }
      if (!r) return;
      const t = F().duree(r.temps[niveau]);
      f.fermer();
      o.retenir(t);
    });
    lire(o).then(d => { donnees = d; dessiner(); }).catch(e => { console.warn(e); if (ouverte) corps.innerHTML = '<p class="po-texte">Calcul impossible pour l\'instant. Réessaie dans un moment.</p>'; });
  }

  window.mrtProposerObjectif = { calculer, explication, allures, ouvrir };
})();
