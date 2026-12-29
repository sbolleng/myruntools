// ===== Proposer une stratégie (Objectif, § 3.10) =====
// Sur la page d'une course à venir : une IA propose la stratégie de course, puis quoi boire et manger, d'après la course (tracé en
// tronçons, ravitaillements), Mon profil, le Palmarès, l'entraînement récent et les aliments favoris. « Remplacer » range la proposition à
// la place du texte de la stratégie, « Garder l'actuelle » l'abandonne. Fonction Supabase « proposer-strategie » (pilotes seulement au début).
// Jamais envoyés : le nom de la course, son parcours, son lieu, ses coordonnées, ni le nom ou l'adresse du coureur.
(function () {
  const sb = () => window.mrtSupabase;
  const ROLES = { objectif: 'Objectif', objectif_intermediaire: 'Objectif', preparatoire: 'Préparatoire', plaisir: 'Plaisir' };
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const ilYa = (jours, jour) => { const d = jour ? new Date(jour + 'T12:00:00') : new Date(); d.setDate(d.getDate() - jours); return iso(d); };
  const num = v => (v == null || v === '' ? null : Number(v));
  const arrondi = (v, n) => Math.round(v * 10 ** n) / 10 ** n;
  const MSG = {
    reserve: 'Réservé aux comptes pilotes pour l\'instant.',
    panne: 'La proposition n\'a pas abouti. Réessaie dans un moment.',
    manque: 'Indique d\'abord la distance et le format de la course.'
  };

  // Tracé : tronçons de 1 km (D+, D−, pente moyenne) et montées ou descentes de plus de 100 m.
  function troncons(pts) {
    const alt = pts.filter(p => p[2] != null);
    if (alt.length < 2) return null;
    // Altitude lissée (moyenne glissante sur 50 m) : le GPS bouge de quelques mètres sans que le sol change.
    const lisse = alt.map((p, i) => {
      let s = 0, n = 0;
      for (let j = i; j >= 0 && p[3] - alt[j][3] <= 0.025; j--) { s += alt[j][2]; n++; }
      for (let j = i + 1; j < alt.length && alt[j][3] - p[3] <= 0.025; j++) { s += alt[j][2]; n++; }
      return [p[3], s / n];
    });
    const parKm = [];
    for (let i = 1; i < lisse.length; i++) {
      const [k0, a0] = lisse[i - 1], [, a1] = lisse[i], b = Math.floor(k0);
      if (!parKm[b]) parKm[b] = { km: b + 1, dplus: 0, dmoins: 0, a0, a1 };
      if (a1 > a0) parKm[b].dplus += a1 - a0; else parKm[b].dmoins += a0 - a1;
      parKm[b].a1 = a1;
    }
    const km = parKm.filter(Boolean).map(t => ({ km: t.km, dplus_m: Math.round(t.dplus), dmoins_m: Math.round(t.dmoins), pente_pct: arrondi((t.a1 - t.a0) / 10, 1) }));
    // Montées et descentes : extrêmes successifs, à 30 m près ; seules celles de plus de 100 m sont gardées.
    const ext = [lisse[0]];
    let sens = 0;
    for (const p of lisse) {
      const der = ext[ext.length - 1];
      if ((sens === 1 && p[1] >= der[1]) || (sens === -1 && p[1] <= der[1])) ext[ext.length - 1] = p;
      else if (Math.abs(p[1] - der[1]) >= 30) { sens = p[1] > der[1] ? 1 : -1; ext.push(p); }
    }
    const pentes = [];
    for (let i = 1; i < ext.length; i++) {
      const d = ext[i][1] - ext[i - 1][1], l = ext[i][0] - ext[i - 1][0];
      if (Math.abs(d) >= 100 && l > 0) pentes.push({ sens: d > 0 ? 'montée' : 'descente', du_km: arrondi(ext[i - 1][0], 1), au_km: arrondi(ext[i][0], 1), denivele_m: Math.round(Math.abs(d)), pente_moyenne_pct: arrondi(d / l / 10, 1) });
    }
    return { altitude_depart_m: Math.round(lisse[0][1]), altitude_max_m: Math.round(Math.max(...lisse.map(p => p[1]))), par_km: km, montees_descentes: pentes };
  }
  async function trace(c) {
    const T = window.mrtTrace;
    if (!c.gpx || !T || !T.texteDe) return null;
    try {
      const t = await T.texteDe(c), p = t && T.lire(t, Number(c.distance));
      return p ? troncons(p.points) : null;
    } catch (e) { console.warn(e); return null; }
  }

  // Palmarès : courses courues comparables (même format, ou même type et distance à ± 30 %), des 24 derniers mois, 5 au plus.
  // jour : pour le bilan d'une course courue, celles d'avant ce jour, sans elle.
  function comparables(c, courses, jour) {
    const d = num(c.distance);
    return (courses || []).filter(x => x.etat === 'courue' && !x.dnf && Number(x.temps) > 0 && x.date && x.date >= ilYa(730, jour) && (!jour || (x.date < jour && x.id !== c.id)) &&
      (x.format === c.format || (x.type && x.type === c.type && d > 0 && Math.abs(num(x.distance) - d) <= 0.3 * d)))
      .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5)
      .map(x => ({ date: x.date, format: x.formatLibelle || x.format, distance_km: num(x.distance), dplus_m: num(x.dplus), temps_s: Number(x.temps),
        allure_min_km: num(x.distance) > 0 ? arrondi(Number(x.temps) / 60 / num(x.distance), 2) : null, fc_moyenne: num(x.fc_moyenne) }));
  }
  // Entraînement des 12 dernières semaines (séances de course faites) : volume, D+, plus longue sortie, par mois.
  // jour : pour le bilan d'une course courue, les 12 semaines d'avant ce jour, avec ce qui était prévu et pas fait.
  function entrainement(seances, jour) {
    const P = window.mrtPreparation;
    // Sans ce qui vient de la connexion Strava (docs/module-strava-specification.md, § 7).
    if (window.mrtPourIA) seances = window.mrtPourIA.seances(seances);
    const periode = (seances || []).filter(s => s.type === 'run' && s.date >= ilYa(84, jour) && (jour ? s.date < jour : s.date <= iso(new Date())));
    const faites = periode.filter(s => s.faite).map(s => (P ? P.reel(s) : s));
    if (!faites.length) return null;
    const mois = {};
    let longue = null;
    faites.forEach(s => {
      const m = s.date.slice(0, 7), km = num(s.distance_km) || 0;
      mois[m] = mois[m] || { mois: m, seances: 0, km: 0, dplus_m: 0, duree_min: 0 };
      mois[m].seances++; mois[m].km += km; mois[m].dplus_m += num(s.denivele_m) || 0; mois[m].duree_min += Math.round((num(s.duree_s) || 0) / 60);
      if (!longue || km > longue.distance_km) longue = { date: s.date, distance_km: km, dplus_m: num(s.denivele_m), duree_min: s.duree_s == null ? null : Math.round(num(s.duree_s) / 60) };
    });
    return Object.assign({ par_mois: Object.values(mois).sort((a, b) => (a.mois < b.mois ? -1 : 1)).map(m => Object.assign(m, { km: arrondi(m.km, 1) })), plus_longue_sortie: longue }, jour ? { seances_prevues_pas_faites: periode.length - faites.length } : {});
  }

  async function lire(table) {
    try { const { data, error } = await sb().from(table).select('*'); if (error) console.warn(error); return data || []; } catch (e) { return []; }
  }
  async function contexte(c, ctx) {
    const [pe, aliments, session, parcours, fc] = await Promise.all([lire('profil_entrainement'), lire('aliments'), window.mrtSession ? window.mrtSession() : null, trace(c), window.mrtFC ? window.mrtFC.lire() : null]);
    const pr = pe[0] || {}, id = (session && session.profil) || {};
    const age = id.naissance ? Math.floor((Date.now() - Date.parse(id.naissance)) / 31557600000) : null;
    const lib = (cle, v) => (v == null ? null : (window.mrtProfil && window.mrtProfil.libelleDe(cle, v)) || v);
    const nettoie = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length)));
    return {
      aujourd_hui: iso(new Date()),
      course: nettoie({
        date: c.date_approx ? c.date.slice(0, 7) : c.date, heure_depart: c.heure ? String(c.heure).slice(0, 5) : null,
        type: c.typeLibelle || c.type, format: c.formatLibelle || c.format, distance_km: num(c.distance), dplus_m: num(c.dplus), dmoins_m: num(c.dmoins),
        objectif: c.objectif || null, precisions_objectif: c.objectif_precisions || null, role: ROLES[c.role] || null,
        ravitaillements_km: c.ravitaillements_km || null, parcours: parcours
      }),
      profil: nettoie({
        sexe: id.sexe || null, age, poids_kg: num(id.poids),
        niveau: lib('niveau', pr.niveau), anciennete: lib('anciennete', pr.anciennete), volume_par_semaine: lib('volume_tranche', pr.volume_tranche),
        plus_longue_sortie_recente: lib('sortie_tranche', pr.sortie_tranche), vma_kmh: num(pr.vma), temps_10km_s: num(pr.temps_10km_s), temps_semi_s: num(pr.temps_semi_s),
        zones_cardiaques: window.mrtFC ? window.mrtFC.pourCourse(fc) : null, /* calculées ici : l'IA les reprend (Préparation, § 5.7) */ terrain: lib('terrain', pr.terrain), points_fragiles: pr.fragiles || null, blessure_en_cours: pr.blessure || null
      }),
      palmares_comparable: comparables(c, ctx && ctx.courses),
      entrainement_12_semaines: entrainement(ctx && ctx.seances),
      aliments_favoris: aliments.filter(a => a.favori).map(a => nettoie({ nom: a.nom, portion: a.portion, kcal: num(a.kcal), glucides_g: num(a.glucides) }))
    };
  }

  // Rend { texte } (les deux parties assemblées) ou { message }.
  async function proposer(c, ctx) {
    let cx;
    try { cx = await contexte(c, ctx); } catch (e) { console.warn(e); return { message: MSG.panne }; }
    const { data, error } = await sb().functions.invoke('proposer-strategie', { body: { contexte: cx } });
    if (error) {
      let code = null, prochaine = null;
      try { ({ code, prochaine } = await error.context.json()); } catch (e) { /* réponse sans corps lisible */ }
      if (code !== 'reserve' && code !== 'plafond') console.warn(error);
      return { message: code === 'reserve' ? MSG.reserve : code === 'plafond' ? window.mrtUtilisationIA.epuisee(prochaine) : MSG.panne };
    }
    const s = String((data && data.strategie) || '').trim(), b = String((data && data.boire_manger) || '').trim();
    if (!s) return { message: MSG.panne };
    const texte = 'Stratégie\n' + s + (b ? '\n\nBoire et manger\n' + b : '');
    return { texte, resume: resumeDe(data, texte) };
  }

  // Bouton (53), proposition (54), « Nouvelle · Actuelle » (114), « Garder l'actuelle » (115) et « Remplacer » (55), dans Parcours.
  // Un seul texte à la fois, à la même place : la proposition d'abord. apres() : la page se redessine (stratégie rangée).
  function brancher(el, c, ctx, apres) {
    const bloc = el.querySelector('.pc-strategie'), cadre = bloc && bloc.querySelector('.st-proposition');
    if (!cadre) return;
    const q = s => bloc.querySelector(s), bouton = q('[data-st="proposer"]'), msg = q('.st-msg'), vues = q('.st-vues'), pied = q('.st-ok'), actuel = q('.pc-st-texte');
    const crayon = q('[data-st="modifier"]') || {}; // pas d'écriture à la main pendant une proposition : l'une effacerait l'autre
    if (!bouton || bouton.disabled) return;
    let texte = null, resume = null;
    const montrer = vue => {
      cadre.hidden = vue !== 'nouvelle';
      if (actuel) actuel.hidden = vue === 'nouvelle';
      vues.querySelectorAll('[data-st-vue]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.stVue === vue)));
      // Un texte plus court que l'endroit où on lisait : son début revient à l'écran.
      const lu = cadre.hidden ? actuel : cadre, barre = el.querySelector('.pc-barre');
      if (lu && lu.getBoundingClientRect().bottom < (barre ? barre.getBoundingClientRect().bottom : 0) + 96) q('.pc-st-tete').scrollIntoView({ block: 'start' });
    };
    const choix = ouvert => {
      bouton.hidden = crayon.hidden = ouvert;
      vues.hidden = !ouvert || !actuel;
      pied.hidden = !ouvert;
      montrer(ouvert ? 'nouvelle' : 'actuelle');
    };
    vues.addEventListener('click', e => { const b = e.target.closest('[data-st-vue]'); if (b) montrer(b.dataset.stVue); });
    bouton.addEventListener('click', async () => {
      bouton.disabled = crayon.disabled = true;
      msg.textContent = '';
      // Attente : les trois traits à droite du titre.
      q('.pc-st-tete .mrt-rub-titre').insertAdjacentHTML('afterend', window.mrtPatience('Proposition en cours…'));
      const traits = q('.mrt-patience');
      const r = await proposer(c, ctx);
      traits.remove();
      bouton.disabled = crayon.disabled = false;
      msg.textContent = r.message || '';
      if (!r.texte) return;
      texte = r.texte; resume = r.resume;
      const esc = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
      cadre.querySelector('.st-texte').innerHTML = window.mrtTexteStrategie ? window.mrtTexteStrategie(texte.replace(/^Stratégie\n/, '')) /* présentée comme le texte en place : le titre est déjà au-dessus */ : '<p>' + esc(texte).replace(/\n/g, '<br>') + '</p>';
      choix(true);
    });
    q('[data-st="garder"]').addEventListener('click', () => { choix(false); texte = resume = null; bouton.focus({ preventScroll: true }); });
    q('[data-st="ok"]').addEventListener('click', async e => {
      const ok = e.currentTarget, garder = q('[data-st="garder"]'), erreur = q('.st-erreur');
      ok.disabled = garder.disabled = true;
      erreur.textContent = '';
      ok.insertAdjacentHTML('beforebegin', window.mrtPatience('Enregistrement de la stratégie…'));
      const traits = ok.previousElementSibling, fini = () => { traits.remove(); ok.disabled = garder.disabled = false; };
      // Son résumé pour le mode course (§ 3.11), rendu dans la même réponse, se range avec elle.
      const champs = Object.assign({ strategie: texte }, resume ? { strategie_course: resume } : {});
      const { error } = await sb().from('courses').update(champs).eq('id', c.id);
      if (error) { fini(); console.warn(error); erreur.textContent = 'Enregistrement impossible pour l\'instant.'; return; }
      Object.assign(c, champs);
      msg.textContent = '';
      // La proposition reste, avec l'attente, jusqu'à la page redessinée.
      if (apres) await apres();
      fini();
      choix(false);
    });
  }

  // Empreinte du texte de la stratégie : un résumé fait d'après un autre texte est à refaire.
  const empreinte = t => { let h = 5381; for (const ch of String(t || '')) h = ((h << 5) + h + ch.charCodeAt(0)) | 0; return String(h >>> 0); };
  // Le résumé rendu par la fonction (avec la stratégie, ou seul), prêt à ranger ; null sans tronçon.
  const resumeDe = (data, texte) => (data && Array.isArray(data.troncons) && data.troncons.length ? { troncons: data.troncons, eau_ml_h: data.eau_ml_h == null ? null : data.eau_ml_h,
    glucides: data.glucides || '', consigne: data.consigne || '', source: empreinte(texte) } : null);
  // À jour : fait d'après ce texte, et en tronçons (un résumé d'avant le 20 déc. 2026, en ravitaillements seuls, ne l'est pas).
  const resumeAJour = c => !!(c.strategie_course && c.strategie_course.source === empreinte(c.strategie) && Array.isArray(c.strategie_course.troncons));

  // Pour une course à venir hors lecture seule. actions() : à droite du titre « Stratégie de course » (§ 3.11) ; sans stratégie, dessous et à gauche,
  // « Proposer une stratégie avec l'IA » (53) et « Écrire moi-même » (92) ; avec une stratégie, « Refaire avec l'IA » (74, mrtBoutonIA), le crayon et « Mode course » (59).
  // Proposer et refaire sont grisés sans distance ou sans format. html(c, texte) : sous le titre, le message ; les pastilles
  // « Nouvelle · Actuelle » (114), la proposition (54), le texte en place (73) et le pied (115, 55), visibles seulement tant qu'une proposition attend.
  const manque = c => !(num(c.distance) > 0) || !c.format;
  const avecTexte = c => !!String(c.strategie || '').trim();
  const off = c => (manque(c) ? ' disabled' : '');
  // Crayon (n° 92), sur la page à venir comme courue : la stratégie s'écrit sur place (saisie-parcours.js, branché par objectif.js).
  // Sans stratégie, rien à modifier : le bouton secondaire « Écrire moi-même », à côté de « Proposer une stratégie avec l'IA » (design, § 1 : un crayon veut dire « modifier »).
  const crayon = c => (avecTexte(c) ? '<button type="button" class="mrt-rond" data-st="modifier" aria-label="Modifier la stratégie" title="Modifier la stratégie">' + window.mrtIcone.crayon + '</button>'
    : '<button type="button" class="mrt-btn" data-st="modifier">Écrire moi-même</button>');
  const actions = c => (c.etat !== 'a_venir' ? '<div class="st-act">' + crayon(c) + '</div>' : '<div class="st-act">' + (!avecTexte(c) ? window.mrtBoutonIA('Proposer une stratégie', 'data-st="proposer"' + off(c)) + crayon(c)
    : window.mrtBoutonIA('Refaire', 'data-st="proposer" title="Refaire la stratégie avec l\'IA"' + off(c), { refaire: true }) + crayon(c) +
      '<button type="button" class="mrt-btn" data-st="mode-course">' + window.mrtIcone.chrono + 'Mode course</button>') + '</div>');
  function html(c, texte) {
    const vue = (cle, lib, on) => '<button type="button" class="mrt-pastille is-vue" data-st-vue="' + cle + '" aria-pressed="' + on + '">' + lib + '</button>', b = avecTexte(c);
    return '<div class="st-zone"><p class="st-msg" aria-live="polite">' + (manque(c) ? MSG.manque : '') + '</p></div>' +
      '<div class="st-vues" role="group" aria-label="Stratégie affichée" hidden>' + vue('nouvelle', 'Nouvelle', true) + vue('actuelle', 'Actuelle', false) + '</div>' +
      '<div class="st-proposition" hidden><div class="st-texte"></div></div>' + (texte || '') +
      '<div class="st-ok mrt-pied-panneau" hidden><p class="st-erreur" aria-live="polite"></p><button type="button" class="mrt-btn" data-st="garder">' + (b ? 'Garder l\'actuelle' : 'Annuler') + '</button>' +
        '<button type="button" class="mrt-btn is-principal" data-st="ok">' + (b ? 'Remplacer' : 'Enregistrer') + '</button></div>';
  }

  // Résumé seul, pour une stratégie écrite ou modifiée à la main (§ 3.11) : l'IA reprend le texte, sans rien ajouter ; rend { resume } ou { message }.
  async function resumer(c) {
    const course = Object.fromEntries(Object.entries({ distance_km: num(c.distance), objectif: c.objectif || null, heure_depart: c.heure ? String(c.heure).slice(0, 5) : null,
      ravitaillements_km: c.ravitaillements_km || null }).filter(([, v]) => v != null));
    const { data, error } = await sb().functions.invoke('proposer-strategie', { body: { mode: 'resume', strategie: c.strategie, course } });
    if (error) {
      let code = null, corps = null;
      try { corps = await error.context.json(); code = corps.code; } catch (e) { /* réponse sans corps lisible */ }
      if (code !== 'reserve' && code !== 'plafond') console.warn(error, corps); // la raison renvoyée par la fonction (code, message), pour le diagnostic
      return { message: code === 'reserve' ? MSG.reserve : code === 'plafond' ? window.mrtUtilisationIA.epuisee(corps.prochaine) : MSG.panne };
    }
    const resume = resumeDe(data, c.strategie);
    return resume ? { resume } : { message: 'Pas de tronçon trouvé dans ta stratégie : refais-la ou complète-la.' };
  }
  // « Mode course » (59) : l'écran s'ouvre aussitôt, sans appel à l'IA. Son résumé vient avec la stratégie écrite par l'IA ; pour une stratégie écrite ou
  // modifiée à la main, l'écran propose de le faire (116, 117) ; touché, il est rangé avec la course. Fait mais pas rangé (réseau) : il sert pour cette fois.
  function brancherResume(el, c) {
    const mc = el.querySelector('[data-st="mode-course"]');
    if (!mc || !window.mrtModeCourse) return;
    const preparer = async () => {
      const r = await resumer(c);
      if (!r.resume) return { message: r.message };
      const { error } = await sb().from('courses').update({ strategie_course: r.resume }).eq('id', c.id);
      if (error) console.warn(error);
      c.strategie_course = r.resume;
      return {};
    };
    const modifier = () => { const b = el.querySelector('[data-st="modifier"]'); if (b) b.click(); };
    mc.addEventListener('click', () => window.mrtModeCourse.ouvrir(c, resumeAJour(c) ? null : { etat: c.strategie_course && c.strategie_course.source !== empreinte(c.strategie) ? 'change' : 'completer', preparer, modifier }));
  }

  window.mrtStrategie = { html, actions, brancher: (el, c, ctx, apres) => { brancher(el, c, ctx, apres); brancherResume(el, c); }, contexte, troncons, comparables, entrainement, MSG, empreinte };
})();
