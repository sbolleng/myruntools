// ===== Proposer une stratégie (Objectif, § 3.10) =====
// Sur la page d'une course à venir : une IA propose la stratégie de course, puis quoi boire et manger, d'après la course (tracé en
// tronçons, ravitaillements), sa météo, les temps estimés de Mes stats, Mon profil, le Palmarès, l'entraînement récent et les aliments favoris.
// À l'approche du jour J, la prévision arrivée ou changée depuis se signale (118, 119) : refaire reste au choix du coureur. « Remplacer » range la proposition à
// la place du texte de la stratégie, « Garder l'actuelle » l'abandonne. Fonction Supabase « proposer-strategie » (pilotes seulement au début).
// Jamais envoyés : le nom de la course, son parcours, son lieu, ses coordonnées, le nom d'un ravitaillement, ni le nom ou l'adresse du coureur.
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

  // Temps estimés de Mes stats et temps pour cette course (Assuré, Réaliste, Ambitieux) : les calculs de « Proposer un objectif » (§ 3.12), sans le nom
  // de la course de référence. Chaleur prévue : le temps réaliste ralenti d'autant, borne prudente. Tout est calculé ici, l'IA n'a qu'à reprendre.
  const hms = s => window.mrtFormat.duree(Math.round(s));
  const D_APRES = { efforts: 'ses meilleurs efforts des 6 derniers mois', repere: 'son repère d\'allure de Mon profil', vma: 'sa VMA de Mon profil' };
  function tempsPour(c, ctx, activites, entrainement, chaud) {
    const P = window.mrtProposerObjectif, seances = (ctx && ctx.seances) || [];
    const r = P && P.calculer({ course: c, courses: (ctx && ctx.courses) || [], seances: window.mrtPourIA ? window.mrtPourIA.seances(seances) : seances,
      activites: window.mrtPourIA ? window.mrtPourIA.activites(activites) : activites, entrainement });
    if (!r) return null;
    const allure = s => window.mrtFormat.allure(Math.round(s / r.km)), donne = s => ({ temps: hms(s), allure: allure(s) }), t = Object.fromEntries(r.tuiles.map(x => [x.cle, x]));
    const vitesse = x => arrondi(x.valeur, 1);
    return { realiste: r.temps.realiste, contexte: {
      estimes: { d_apres: D_APRES[r.source] || null, vma_km_h: vitesse(t.vma), seuil_km_h: vitesse(t.seuil), '5 km': hms(t['5km'].valeur), '10 km': hms(t['10km'].valeur), semi: hms(t.semi.valeur), marathon: hms(t.marathon.valeur) },
      cette_course: Object.assign({ assure: donne(r.temps.assure), realiste: donne(r.temps.realiste), ambitieux: donne(r.temps.ambitieux) },
        chaud ? { realiste_avec_la_chaleur: donne(r.temps.realiste * (1 + chaud / 100)) } : {}, r.comparables ? { corriges_d_apres_trails_comparables: r.comparables } : {})
    } };
  }
  // Arrivée visée : 4 à 6 % sous l'objectif quand le temps réaliste (chaleur comprise) le permet, sinon l'objectif. Allure moyenne hors arrêts prévus.
  function arrivee(c, realiste, chaud) {
    const L = window.mrtLectureParcours, but = L && L.tempsVise(c.objectif), d = num(c.distance);
    if (!but || !(d > 0)) return null;
    const avec = realiste && realiste * (1 + (chaud || 0) / 100), marge = !!avec && avec <= but * 0.96, arrets = L.arrets(c);
    const minute = s => Math.round(s / 60) * 60, l = marge ? [minute(but * 0.94), minute(but * 0.96)] : [but];
    return Object.assign(l.length > 1 ? { de: hms(l[0]), a: hms(l[1]) } : { temps: hms(but) }, { allure_moyenne: l.map(s => window.mrtFormat.allure(Math.round((s - arrets) / d))).join(' à ') },
      arrets ? { arrets_prevus_min: arrets / 60 } : {},
      { marge: marge ? '4 à 6 % sous l\'objectif : le temps réaliste la permet' : !avec ? 'aucune : pas de temps estimé pour en juger'
        : realiste > but ? 'aucune : l\'objectif est plus rapide que le temps réaliste' : avec > but ? 'aucune : avec la chaleur prévue, l\'objectif est plus rapide que le temps réaliste' : 'aucune : l\'objectif est proche du temps réaliste' });
  }
  function zones(repos, max) {
    const T = window.mrtTempsEstimes;
    return T && repos && max && max > repos ? Object.fromEntries(T.zones(repos, max).map(z => [z.z, z.de + ' à ' + z.a + ' bpm'])) : null;
  }

  async function lire(table, colonnes) {
    try { const { data, error } = await sb().from(table).select(colonnes || '*'); if (error) console.warn(error); return data || []; } catch (e) { return []; }
  }
  // Rend { contexte, meteo } : ce qui part à l'IA, et la prévision en bref, rangée avec la stratégie (118).
  async function contexte(c, ctx) {
    const [pe, aliments, activites, session, parcours, ciel] = await Promise.all([lire('profil_entrainement'), lire('aliments'),
      lire('activites', 'id, seance, pratique, cadence, meilleurs, date, provenance'), window.mrtSession ? window.mrtSession() : null, trace(c),
      // La météo ne retient jamais la stratégie : en panne ou trop lente (8 s), elle part sans.
      window.mrtMeteo ? Promise.race([window.mrtMeteo.pourIA(c).catch(e => { console.warn(e); return null; }), new Promise(ok => { setTimeout(ok, 8000, null); })]) : null]);
    const pr = pe[0] || {}, id = (session && session.profil) || {};
    const age = id.naissance ? Math.floor((Date.now() - Date.parse(id.naissance)) / 31557600000) : null;
    const lib = (cle, v) => (v == null ? null : (window.mrtProfil && window.mrtProfil.libelleDe(cle, v)) || v);
    const nettoie = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length)));
    const chaud = ciel && ciel.contexte.chaleur ? ciel.contexte.chaleur.ralentissement_pct.a : 0;
    let temps = null;
    try { temps = tempsPour(c, ctx, activites, pr, chaud); } catch (e) { console.warn(e); } // un calcul impossible n'empêche pas la stratégie
    const saisi = window.mrtLectureParcours ? window.mrtLectureParcours.pourIA(c) : {};
    return { meteo: ciel && ciel.releve, contexte: Object.assign({
      aujourd_hui: iso(new Date()),
      course: nettoie(Object.assign({
        date: c.date_approx ? c.date.slice(0, 7) : c.date, heure_depart: c.heure ? String(c.heure).slice(0, 5) : null,
        type: c.typeLibelle || c.type, format: c.formatLibelle || c.format, distance_km: num(c.distance), dplus_m: num(c.dplus), dmoins_m: num(c.dmoins),
        objectif: c.objectif || null, precisions_objectif: c.objectif_precisions || null, role: ROLES[c.role] || null,
        ravitaillements_km: c.ravitaillements_km || null, parcours: parcours, arrivee_visee: arrivee(c, temps && temps.realiste, chaud)
      }, saisi)),
      profil: nettoie({
        sexe: id.sexe || null, age, poids_kg: num(id.poids), fc_repos: num(id.fc_repos),
        niveau: lib('niveau', pr.niveau), anciennete: lib('anciennete', pr.anciennete), volume_par_semaine: lib('volume_tranche', pr.volume_tranche),
        plus_longue_sortie_recente: lib('sortie_tranche', pr.sortie_tranche), vma_kmh: num(pr.vma), temps_10km_s: num(pr.temps_10km_s), temps_semi_s: num(pr.temps_semi_s),
        fc_max: num(pr.fc_max), zones_cardiaques: zones(num(id.fc_repos), num(pr.fc_max)), terrain: lib('terrain', pr.terrain), points_fragiles: pr.fragiles || null, blessure_en_cours: pr.blessure || null
      }),
      palmares_comparable: comparables(c, ctx && ctx.courses),
      entrainement_12_semaines: entrainement(ctx && ctx.seances),
      aliments_favoris: aliments.filter(a => a.favori).map(a => nettoie({ nom: a.nom, portion: a.portion, kcal: num(a.kcal), glucides_g: num(a.glucides) }))
    }, temps ? { temps_estimes: temps.contexte } : {}, ciel ? { meteo: ciel.contexte } : {}) };
  }

  // Rend { texte } (les deux parties assemblées) ou { message }.
  async function proposer(c, ctx) {
    let cx;
    try { cx = await contexte(c, ctx); } catch (e) { console.warn(e); return { message: MSG.panne }; }
    const { data, error } = await sb().functions.invoke('proposer-strategie', { body: { contexte: cx.contexte } });
    if (error) {
      let code = null, prochaine = null;
      try { ({ code, prochaine } = await error.context.json()); } catch (e) { /* réponse sans corps lisible */ }
      if (code !== 'reserve' && code !== 'plafond') console.warn(error);
      return { message: code === 'reserve' ? MSG.reserve : code === 'plafond' ? window.mrtUtilisationIA.epuisee(prochaine) : MSG.panne };
    }
    const s = String((data && data.strategie) || '').trim(), b = String((data && data.boire_manger) || '').trim();
    if (!s) return { message: MSG.panne };
    const texte = 'Stratégie\n' + s + (b ? '\n\nBoire et manger\n' + b : '');
    const resume = resumeDe(data, texte);
    return { texte, resume: resume && cx.meteo ? Object.assign(resume, { meteo: cx.meteo }) : resume };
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
      bloc.classList.toggle('is-choix', ouvert); // la phrase sur la prévision (118) parle du texte en place : elle s'efface le temps du choix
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

  // Écrite par l'IA et pas retouchée depuis : la prévision du jour J peut proposer de la refaire. « main » : un résumé fait d'après un texte écrit ou retouché à la main.
  const parIA = c => { const r = c.strategie_course; return !!(r && !r.main && r.source === empreinte(c.strategie) && /^Stratégie\n/.test(String(c.strategie || ''))); };
  // De J-7 à la course (118, 119) : la prévision que la stratégie ne connaît pas, ou qui a nettement changé depuis ; sinon, de quand date celle dont elle
  // tient compte. Une phrase sous le titre, et un lien sous la météo de la page, qui mène ici : l'IA ne part qu'au toucher de « Refaire avec l'IA » (74).
  async function suivreMeteo(el, c) {
    const zone = el.querySelector('.st-meteo'), M = window.mrtMeteo, ancien = el.querySelector('.st-adapter');
    if (ancien) ancien.remove();
    if (!zone || !M || c.etat !== 'a_venir' || !parIA(c)) return;
    const P = await M.releve(c);
    if (!P || !zone.isConnected) return;
    const avant = c.strategie_course.meteo, change = avant ? M.changement(avant, P) : '', alerte = !avant || !!change;
    zone.textContent = !avant ? 'Prévision du jour J\u00a0: ' + (P.depart != null ? M.degres(P.depart) + ' au départ' : M.degres(P.max) + ' au plus chaud') + '. Ta stratégie ne la connaît pas encore.'
      : change ? 'La prévision a changé\u00a0: ' + change + '.' : 'Écrite avec la prévision du ' + window.mrtFormat.date(avant.le) + '.';
    zone.classList.toggle('is-discret', !alerte);
    zone.hidden = false;
    const meteo = el.querySelector('.pc-case .mt-meteo');
    if (!alerte || !meteo) return;
    meteo.insertAdjacentHTML('afterend', '<button type="button" class="mrt-lien st-adapter">Adapter ma stratégie' + window.mrtIcone.droite + '</button>');
    meteo.nextElementSibling.addEventListener('click', () => {
      window.mrtVoletCourse(el, 'parcours');
      el.querySelector('.pc-st-tete').scrollIntoView({ block: 'start' });
      const b = el.querySelector('[data-st="proposer"]');
      if (b) b.focus({ preventScroll: true });
    });
  }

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
    return '<div class="st-zone"><p class="st-msg" aria-live="polite">' + (manque(c) ? MSG.manque : '') + '</p><p class="st-meteo" hidden></p></div>' +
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
      const r = await resumer(c), ia = parIA(c);
      if (!r.resume) return { message: r.message };
      Object.assign(r.resume, ia ? (c.strategie_course.meteo ? { meteo: c.strategie_course.meteo } : {}) : { main: true });
      const { error } = await sb().from('courses').update({ strategie_course: r.resume }).eq('id', c.id);
      if (error) console.warn(error);
      c.strategie_course = r.resume;
      return {};
    };
    const modifier = () => { const b = el.querySelector('[data-st="modifier"]'); if (b) b.click(); };
    mc.addEventListener('click', () => window.mrtModeCourse.ouvrir(c, resumeAJour(c) ? null : { etat: c.strategie_course && c.strategie_course.source !== empreinte(c.strategie) ? 'change' : 'completer', preparer, modifier }));
  }

  window.mrtStrategie = { html, actions, brancher: (el, c, ctx, apres) => { brancher(el, c, ctx, apres); brancherResume(el, c); suivreMeteo(el, c).catch(e => console.warn(e)); }, contexte, arrivee, troncons, comparables, entrainement, MSG, empreinte };
})();
