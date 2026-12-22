// ===== Mes stats : progression mois par mois et analyse de l'IA =====
//
// docs/module-stats-specification.md. Les séances de course faites (réalisé, sinon prévu), avec la pratique, la cadence et les
// meilleurs temps de leur activité importée (import-strava.js) ; Mon profil (VMA ou repère d'allure, FC max, FC de repos) ;
// la Saison (courses au rôle Objectif). Ni renforcement, ni FC de repos ou FC max affichées, ni appareil, ni provenance.
//   mrtStats.calculer(entree)   tous les chiffres de la page (banc d'essai) ; entree : { seances, activites, courses, mesures,
//                               entrainement, periode ('12mois' | 'annee' | 'tout'), aujourdhui (Date) }
//   mrtStats.page(el, ctx)      la page ; ctx : { id, courses, mesures, lectureSeule }
// Graphiques : graphique.js (barres et courbes) ; feuille d'import : import-strava.js.
(function () {
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const F = () => window.mrtFormat;
  const virgule = (n, dec) => Number(n).toFixed(dec).replace('.', ',');
  const nombre = n => F().nombre(Math.round(n));
  // Temps : « 25:14 », « 1:56:05 » ; allure : « 5:03 ».
  const temps = s => window.mrtFormat.duree(Math.round(s)); // « 01:56:05 », « 00:25:00 » : la durée commune (design, § 1, Formats)
  const allure = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + pad(s % 60); };
  // Écart de temps : « 2:24 », « 0:02 », « 1:02:00 ».
  const duree = s => { s = Math.round(s); return s >= 3600 ? Math.floor(s / 3600) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60) : allure(s); };
  const PRATIQUES_COURSE = new Set(['course', 'trail', 'tapis']);
  const MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const cleMois = d => d.getFullYear() + '-' + pad(d.getMonth() + 1);
  const moisSuivant = c => { const [a, m] = c.split('-').map(Number); return m === 12 ? (a + 1) + '-01' : a + '-' + pad(m + 1); };
  const indexMois = c => { const [a, m] = c.split('-').map(Number); return a * 12 + m - 1; };
  const milieu = c => { const [a, m] = c.split('-').map(Number); return new Date(a, m - 1, 15).getTime(); };
  const nomMois = c => { const [a, m] = c.split('-').map(Number); return F().MOIS[m - 1] + ' ' + a; };

  // Distances des meilleurs temps et des temps estimés.
  const MEILLEURS = [['1000', '1 km', 1], ['5000', '5 km', 5], ['10000', '10 km', 10], ['15000', '15 km', 15], ['20000', '20 km', 20], ['21097', 'Semi-marathon', 21.0975], ['30000', '30 km', 30], ['42195', 'Marathon', 42.195]];
  const REPERES = { '5km': ['5 km', 5, 'temps_5km_s', 0.95], '10km': ['10 km', 10, 'temps_10km_s', 0.90], semi: ['Semi', 21.0975, 'temps_semi_s', 0.85], marathon: ['Marathon', 42.195, 'temps_marathon_s', 0.80] };
  const ALLURES = [['1', 'Endurance', null, 0.75], ['2', 'Marathon', 0.75, 0.85], ['3', 'Seuil', 0.85, 0.92], ['4', 'VMA', 0.95, 1.05], ['5', 'Sprint', 1.05, null]];
  const ZONES = [['Z1', 'Récupération', 0.5, 0.6], ['Z2', 'Endurance fondamentale', 0.6, 0.7], ['Z3', 'Tempo', 0.7, 0.8], ['Z4', 'Seuil', 0.8, 0.9], ['Z5', 'VMA', 0.9, 1]];
  const AIDES = {
    volume: 'Distance courue chaque mois, toutes pratiques.',
    dplus: 'Dénivelé positif cumulé chaque mois.',
    allure: 'Barre plus haute = plus rapide. 100 m de D+ comptent comme 1 km à plat.',
    cadence: 'Pas par minute, moyenne du mois. La zone efficiente se situe autour de 170 à 180.',
    efficience: 'Battements de cœur pour 1 km-effort. La courbe descend = tu progresses.',
    specificite: 'Mètres de D+ par km courus, comparés à ceux de tes Objectifs.'
  };

  // Valeurs d'une séance : réalisé, sinon prévu ; pratique, cadence et meilleurs temps de son activité.
  function valeurs(s, act) {
    const v = (r, p) => (s[r] != null ? Number(s[r]) : s[p] != null ? Number(s[p]) : null);
    return { id: s.id, date: s.date, duree: (d => (d == null ? null : d / 60))(v('duree_reelle_s', 'duree_s')),  // en minutes
      dist: v('distance_reelle_km', 'distance_km'), dplus: v('denivele_reel_m', 'denivele_m') || 0,
      fc: s.fc_moyenne != null ? Number(s.fc_moyenne) : null, pratique: act ? act.pratique : 'course', cadence: act && act.cadence ? Number(act.cadence) : null,
      meilleurs: act && act.meilleurs, libelle: s.libelle };
  }

  function bornes(periode, aujourdhui, seances) {
    const fin = cleMois(aujourdhui);
    let debut;
    if (periode === 'annee') debut = aujourdhui.getFullYear() + '-01';
    else if (periode === 'tout') debut = seances.length ? seances.map(s => s.date.slice(0, 7)).sort()[0] : fin;
    else debut = cleMois(new Date(aujourdhui.getFullYear(), aujourdhui.getMonth() - 11, 1));
    if (debut > fin) debut = fin;
    const mois = [];
    for (let c = debut; c <= fin; c = moisSuivant(c)) mois.push(c);
    return { debut, fin, mois };
  }

  // Droite des moindres carrés (x : rang du mois) : pente par mois, et valeur à un rang donné.
  function tendance(pts) {
    if (pts.length < 3) return null;
    const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    const sxx = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
    if (!sxx) return null;
    const pente = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / sxx;
    return { pente, a: x => my + pente * (x - mx) };
  }

  // ----- Temps estimés (§ 3.2) : une courbe vitesse-durée tirée des meilleurs efforts des 6 derniers mois.
  // Courses du Palmarès sur route (distance fixe) ; meilleurs tronçons des séances de course (le meilleur de chaque mois, par distance).
  const FORMATS_EST = { route_5km: 5, route_10km: 10, route_20km: 20, route_semi: 21.0975, route_marathon: 42.195 };
  const NOM_DIST = { 5: '5 km', 10: '10 km', 20: '20 km', 21.0975: 'Semi-marathon', 42.195: 'Marathon' };
  const TUILES = [['vma', 'VMA', 360], ['seuil', 'Seuil', 3600], ['5km', '5 km', 5], ['10km', '10 km', 10], ['semi', 'Semi', 21.0975], ['marathon', 'Marathon', 42.195]];
  const EXPO = 1.06, EXPO_MIN = 1.03, EXPO_MAX = 1.12, ECART_GPS = 1.10, STABLE = 0.005;
  const moisAvant = (d, n) => new Date(d.getFullYear(), d.getMonth() - n, d.getDate());
  // Équivalent 10 km d'un effort ; temps sur une distance ; vitesse tenue sur une durée (km/h).
  const eq10 = (s, km, e) => s * Math.pow(10 / km, e);
  const tempsSur = (ref, km, e) => ref * Math.pow(km / 10, e);
  const vitesseSur = (ref, t, e) => 10 * Math.pow(t / ref, 1 / e) / t * 3600;

  // Exposant du coureur (§ 3.2.3) : ses courses sur route des 24 derniers mois, s'il y en a deux de distances bien différentes.
  function exposant(courses, debut, fin) {
    const best = {};
    courses.forEach(c => { if (c.etat === 'courue' && !c.dnf && Number(c.temps) > 0 && FORMATS_EST[c.format] && c.date && c.date >= debut && c.date <= fin) {
      const km = FORMATS_EST[c.format]; if (!best[km] || Number(c.temps) < best[km]) best[km] = Number(c.temps); } });
    const kms = Object.keys(best).map(Number);
    if (kms.length < 2 || Math.max(...kms) < 2 * Math.min(...kms)) return { e: EXPO, courses: false };
    const pts = kms.map(k => [Math.log(k), Math.log(best[k])]), n = pts.length;
    const mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n;
    const pente = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0);
    return { e: Math.min(EXPO_MAX, Math.max(EXPO_MIN, pente)), courses: true, brut: pente };
  }

  // Les efforts d'une fenêtre de 6 mois finissant le jour « quand », et la référence (meilleur équivalent 10 km).
  function efforts(e, quand, seances) {
    const fin = iso(quand), debut = iso(moisAvant(quand, 6));
    const ex = exposant(e.courses || [], iso(moisAvant(quand, 24)), fin);
    const liste = [];
    (e.courses || []).forEach(c => { if (c.etat === 'courue' && !c.dnf && Number(c.temps) > 0 && FORMATS_EST[c.format] && c.date && c.date >= debut && c.date <= fin)
      liste.push({ origine: 'course', km: FORMATS_EST[c.format], nom: NOM_DIST[FORMATS_EST[c.format]], s: Number(c.temps), date: c.date, source: 'c' + (c.id || c.course), libelle: c.course }); });
    const parCle = {};
    seances.filter(v => v.date >= debut && v.date <= fin && v.meilleurs && (v.pratique === 'course' || v.pratique === 'trail')).forEach(v => {
      MEILLEURS.forEach(([cle, nom, km]) => {
        const s = Number(v.meilleurs[cle]);
        if (!(s > 0)) return;
        // Course : le meilleur de chaque mois ; trail (non compté) : le meilleur de la fenêtre.
        const k = v.pratique + '|' + cle + (v.pratique === 'course' ? '|' + v.date.slice(0, 7) : '');
        if (!parCle[k] || s < parCle[k].s) parCle[k] = { origine: v.pratique === 'trail' ? 'trail' : 'troncon', km, nom, s, date: v.date, source: 's' + v.id, libelle: v.libelle, dist: v.dist, dplus: v.dplus };
      });
    });
    Object.values(parCle).forEach(x => liste.push(x));
    liste.forEach(x => { x.eq = eq10(x.s, x.km, ex.e); x.vitesse = x.km / x.s * 3600; });
    // Effort écarté (erreur de GPS probable) : un tronçon plus de 10 % plus rapide que le meilleur effort d'une autre séance ou d'une course.
    const comptes = liste.filter(x => x.origine !== 'trail');
    comptes.filter(x => x.origine === 'troncon').forEach(x => {
      const autres = comptes.filter(y => y.source !== x.source).map(y => y.eq);
      if (autres.length && x.eq * ECART_GPS < Math.min(...autres)) x.ecarte = true;
    });
    const retenus = comptes.filter(x => !x.ecarte);
    const ref = retenus.length ? retenus.reduce((a, b) => (b.eq < a.eq ? b : a)) : null;
    if (ref) ref.reference = true;
    // Par distance, les efforts comptés avant le trail, du plus récent au plus ancien.
    liste.sort((a, b) => a.km - b.km || (a.origine === 'trail') - (b.origine === 'trail') || (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    return { debut, fin, expo: ex, liste, ref };
  }

  function valeursEstimees(ref, e) {
    const o = {};
    TUILES.forEach(([cle, , x]) => { o[cle] = cle === 'vma' || cle === 'seuil' ? vitesseSur(ref, x, e) : tempsSur(ref, x, e); });
    return o;
  }

  function estimer(e, auj, seances) {
    const en = e.entrainement || {};
    const cur = efforts(e, auj, seances);
    let ref = cur.ref ? cur.ref.eq : null, source = 'efforts', texte = '';
    if (cur.ref) {
      const r = cur.ref;
      texte = r.origine === 'course' ? 'D\'après ' + r.libelle + ', ' + temps(r.s) + ', le ' + F().date(r.date) + ', le meilleur de tes 6 derniers mois.'
        : 'D\'après ton ' + r.nom.toLowerCase() + ' du ' + F().date(r.date) + ' (' + temps(r.s) + '), le meilleur de tes 6 derniers mois.';
    } else if (REPERES[en.allure_type] && Number(en[REPERES[en.allure_type][2]]) > 0) {
      // Repli sur Mon profil (§ 3.2.2) : un temps sur 10 km ou sur semi compte comme une course.
      const r = REPERES[en.allure_type], s = Number(en[r[2]]);
      ref = eq10(s, r[1], cur.expo.e); source = 'repere';
      texte = 'D\'après ton repère de Mon profil : ' + r[0] + ' en ' + temps(s) + '.';
    } else if (Number(en.vma) > 0) {
      // Une VMA compte comme 6 minutes à cette vitesse.
      ref = eq10(360, Number(en.vma) / 10, cur.expo.e); source = 'vma';
      texte = 'D\'après ta VMA de Mon profil (' + virgule(Number(en.vma), 1) + ' km/h).';
    }
    if (ref == null) return null;
    const v = valeursEstimees(ref, cur.expo.e);
    // Évolution (§ 3.2.4) : le même calcul au dernier jour du mois précédent, sans le repli sur Mon profil.
    let evol = null, depuis = null;
    if (source === 'efforts') {
      const veille = new Date(auj.getFullYear(), auj.getMonth(), 0), prec = efforts(e, veille, seances);
      if (prec.ref) { evol = valeursEstimees(prec.ref.eq, prec.expo.e); depuis = veille; }
    }
    if (depuis) { const m = F().MOIS[depuis.getMonth()]; texte += ' Évolution depuis le ' + F().jour(depuis.getDate()) + ' ' + m + (m.endsWith('.') ? '' : '.'); }
    const tuiles = TUILES.map(([cle, nom, x]) => {
      const vitesse = cle === 'vma' || cle === 'seuil', val = v[cle];
      let ecart = null;
      if (evol) {
        const d = val - evol[cle];
        ecart = Math.abs(d) < STABLE * evol[cle] ? 'Stable' : vitesse ? (d > 0 ? '+' : '−') + virgule(Math.abs(d), 1) + ' km/h' : (d > 0 ? '+' : '−') + duree(Math.abs(d));
      }
      return { cle, nom, vitesse, valeur: val, allure: vitesse ? 3600 / val : val / x, ecart };
    });
    return { source, texte, expo: cur.expo, efforts: source === 'efforts' ? cur.liste : [], ref, tuiles, depuis: depuis ? iso(depuis) : null };
  }

  function calculer(e) {
    const auj = e.aujourdhui || new Date(), aujIso = iso(auj);
    const parSeance = {};
    (e.activites || []).forEach(a => { if (a.seance) parSeance[a.seance] = a; });
    // La course à pied, plus la marche et la randonnée importées (séances Marche ou Randonnée depuis le 20 déc. 2026, comptées
    // comme avant) ; les autres sports (pratique « autre ») restent hors des chiffres (Connexion Strava, § 4 bis).
    const compte = s => s.type === 'run' || ((s.type === 'marche' || s.type === 'randonnee') && parSeance[s.id] && ['marche', 'randonnee'].includes(parSeance[s.id].pratique));
    const faites = (e.seances || []).filter(s => compte(s) && s.faite && s.date && s.date <= aujIso);
    const b = bornes(e.periode, auj, faites);
    const dans = faites.filter(s => s.date.slice(0, 7) >= b.debut).map(s => valeurs(s, parSeance[s.id]));

    // Mois par mois.
    const mois = b.mois.map(c => {
      const ss = dans.filter(v => v.date.slice(0, 7) === c), course = ss.filter(v => PRATIQUES_COURSE.has(v.pratique));
      const r = { mois: c, volume: null, dplus: null, allure: null, cadence: null, efficience: null, dkm: null };
      if (ss.length) {
        r.volume = Math.round(ss.reduce((s, v) => s + (v.dist || 0), 0) * 10) / 10;
        r.dplus = Math.round(ss.reduce((s, v) => s + v.dplus, 0));
        if (r.volume > 0) r.dkm = Math.round(r.dplus / r.volume * 10) / 10;
      }
      const al = course.filter(v => v.dist > 0 && v.duree > 0);
      const ke = al.reduce((s, v) => s + v.dist + v.dplus / 100, 0);
      if (ke > 0) r.allure = Math.round(al.reduce((s, v) => s + v.duree * 60, 0) / ke);
      const ca = course.filter(v => v.cadence && v.duree > 0), dca = ca.reduce((s, v) => s + v.duree, 0);
      if (dca > 0) r.cadence = Math.round(ca.reduce((s, v) => s + v.cadence * v.duree, 0) / dca);
      const ef = al.filter(v => v.fc > 0), kef = ef.reduce((s, v) => s + v.dist + v.dplus / 100, 0);
      if (kef > 0) r.efficience = Math.round(ef.reduce((s, v) => s + v.fc * v.duree, 0) / kef);
      return r;
    });
    const avecAllure = mois.filter(m => m.allure != null).map(m => [indexMois(m.mois), m.allure]);
    const tend = tendance(avecAllure);

    // Temps estimés (§ 3.2), sur les 6 derniers mois (pas la période) ; meilleurs tronçons (§ 3.1) : le meilleur de chaque distance.
    const estimes = estimer(e, auj, faites.map(s => valeurs(s, parSeance[s.id])));
    const meilleurs = [];
    MEILLEURS.forEach(([cle, nom, km]) => {
      const l = (estimes ? estimes.efforts : []).filter(x => x.origine !== 'course' && !x.ecarte && x.km === km);
      if (l.length) { const m = l.reduce((a, b) => (b.s < a.s ? b : a)); meilleurs.push({ nom, temps: m.s, allure: m.s / km, date: m.date, seance: m.libelle, dist: m.dist, dplus: m.dplus, trail: m.origine === 'trail' }); }
    });
    const en = e.entrainement || {};
    // VMA (§ 3.3) : celle de Mon profil, sinon celle du repère d'allure en temps.
    let vma = Number(en.vma) > 0 ? Number(en.vma) : null;
    if (!vma && REPERES[en.allure_type] && Number(en[REPERES[en.allure_type][2]]) > 0) { const r = REPERES[en.allure_type]; vma = r[1] / (Number(en[r[2]]) / 3600) / r[3]; }
    const allures = vma ? ALLURES.map(([n, type, a, z]) => ({ n, type, lente: a == null ? null : 3600 / (vma * a), rapide: z == null ? null : 3600 / (vma * z) })) : null;

    // Bilan de la période (§ 3.4).
    const avecCad = mois.filter(m => m.cadence != null);
    const progression = {
      volume: dans.length ? Math.round(dans.reduce((s, v) => s + (v.dist || 0), 0)) : null,
      dplus: dans.length ? Math.round(dans.reduce((s, v) => s + v.dplus, 0)) : null,
      cadence: avecCad.length ? avecCad[avecCad.length - 1].cadence - avecCad[0].cadence : null
    };

    // Zones cardiaques (§ 3.5).
    const fcMax = Number(en.fc_max) || null, fcRepos = Number((e.mesures || {}).fc_repos) || null;
    const zones = fcMax && fcRepos && fcMax > fcRepos ? ZONES.map(([z, nom, a, c]) => ({ z, nom, de: Math.round(fcRepos + a * (fcMax - fcRepos)), a: Math.round(fcRepos + c * (fcMax - fcRepos)) })) : null;

    // Écart de spécificité (§ 3.7) : cible en ligne droite, du premier mois réel jusqu'à chaque Objectif.
    const objectifs = (window.mrtObjectifsCap ? window.mrtObjectifsCap(e.courses || []) : []).filter(c => c.date > aujIso && Number(c.distance) > 0)
      .map(c => ({ nom: c.course, date: c.date, mois: c.date.slice(0, 7), dkm: Math.round((Number(c.dplus) || 0) / Number(c.distance) * 10) / 10 }));
    const premier = mois.find(m => m.dkm != null);
    const cible = [];
    if (premier && objectifs.some(o => o.dkm >= 10)) {
      let c0 = premier.mois, v0 = premier.dkm;
      cible.push({ mois: c0, dkm: v0 });
      objectifs.forEach(o => {
        const n = indexMois(o.mois) - indexMois(c0);
        if (n <= 0) return;
        for (let k = 1, c = moisSuivant(c0); k <= n; k++, c = moisSuivant(c)) cible.push({ mois: c, dkm: Math.round((v0 + (o.dkm - v0) * k / n) * 10) / 10 });
        c0 = o.mois; v0 = o.dkm;
      });
    }
    const specificite = { masque: !objectifs.some(o => o.dkm >= 10), objectifs, cible };

    return { aujourdhui: aujIso, debut: b.debut, fin: b.fin, mois, tendance: tend ? { pente: tend.pente, a: tend.a } : null, meilleurs, estimes, allures, progression, zones, specificite, vide: !faites.length };
  }

  // ----- Échelle d'un axe : un pas de 1, 2 ou 5 × 10^n, quatre graduations environ.
  function echelle(vals, o) {
    o = o || {};
    let min = Math.min(...vals), max = Math.max(...vals);
    if (o.zero) min = Math.min(0, min);
    if (o.repere != null) { min = Math.min(min, o.repere); max = Math.max(max, o.repere); }
    const pm = o.pasMin || 1;
    if (max - min < 2 * pm) { const c = (max + min) / 2; min = o.zero ? Math.min(0, c - pm) : c - pm; max = c + pm; }
    const brut = (max - min) / 4, p10 = Math.pow(10, Math.floor(Math.log10(brut))), pas = Math.max(pm, [1, 2, 5, 10].map(k => k * p10).find(x => x >= brut) || brut);
    return { min: Math.floor(min / pas) * pas, max: Math.ceil(max / pas) * pas, pas };
  }

  // ----- La page
  const PERIODES = [['12mois', '12 mois'], ['annee', 'Année'], ['tout', 'Depuis le début']];
  const CLE_PERIODE = 'mrt-stats-periode';
  const lire = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* stockage indisponible */ } };

  const carte = (cls, titre, corps) => '<section class="card st-carte ' + cls + '"><h2 class="mg-titre is-fixe st-titre">' + titre + '</h2>' + corps + '</section>';
  const tableau = (tete, lignes) => '<div class="table-scroll"><table class="st-table"><thead><tr>' + tete.map(t => '<th>' + t + '</th>').join('') + '</tr></thead><tbody>' +
    lignes.map(l => '<tr>' + l.map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  const lienProfil = t => '<p class="st-vide">' + t + ' <button type="button" class="mrt-lien" data-profil>Mon profil</button></p>';

  function htmlTableaux(r) {
    // Temps estimés (19) : six tuiles, l'aide (22) et « Voir le calcul » (23), absent quand les temps viennent de Mon profil.
    const es = r.estimes;
    const estimes = carte('st-estimes', 'Temps estimés · au ' + F().date(r.aujourdhui), es ? '<div class="st-tuiles st-tuiles-est">' + es.tuiles.map(x =>
      '<div class="st-tuile" data-tuile="' + x.cle + '"><span class="st-tuile-l">' + x.nom + '</span><span class="st-grand">' + (x.vitesse ? virgule(x.valeur, 1) + ' km/h' : temps(x.valeur)) + '</span>' +
      '<span class="st-tuile-s">' + allure(x.allure) + ' /km</span>' + (x.ecart ? '<span class="st-tuile-s st-evol">' + esc(x.ecart) + '</span>' : '') + '</div>').join('') + '</div>' +
      '<p class="st-aide">' + esc(es.texte) + '</p>' + (es.source === 'efforts' ? '<p class="st-lien-calcul"><button type="button" class="mrt-lien" data-calcul>Voir le calcul' + window.mrtIcone.droite + '</button></p>' : '')
      : lienProfil('Renseigne ta VMA dans'));
    const allures = carte('st-allures', 'Allures d\'entraînement', r.allures ? tableau(['N°', 'Type', 'Allure'], r.allures.map(a => [a.n, a.type,
      a.lente == null ? 'plus lente que ' + allure(a.rapide) + ' /km' : a.rapide == null ? 'plus rapide que ' + allure(a.lente) + ' /km' : allure(a.lente) + ' à ' + allure(a.rapide) + ' /km']))
      : lienProfil('Renseigne ta VMA dans'));
    const p = r.progression, tuile = (lib, val) => '<div class="st-tuile"><span class="st-tuile-l">' + lib + '</span><span class="st-grand">' + val + '</span></div>';
    const progression = carte('st-progression', 'Bilan de la période', '<div class="st-tuiles">' +
      tuile('Volume total', p.volume == null ? '—' : nombre(p.volume) + ' km') + tuile('D+ cumulé', p.dplus == null ? '—' : nombre(p.dplus) + ' m') +
      tuile('Cadence', p.cadence == null ? '—' : (p.cadence > 0 ? '+' : p.cadence < 0 ? '−' : '') + Math.abs(p.cadence) + ' pas/min') + '</div>');
    const zones = carte('st-zones', 'Zones cardiaques', r.zones ? tableau(['Zone', 'Nom', 'Plage'], r.zones.map(z => [z.z, z.nom, z.de + ' – ' + z.a + ' bpm']))
      : lienProfil('Renseigne ta FC max et ta FC de repos dans'));
    return { estimes, allures, progression, zones };
  }

  // Un graphique mensuel : barres ou courbe, une valeur par mois.
  function graphique(el, r, o) {
    const ms = r.mois.filter(m => m[o.champ] != null);
    const debut = new Date(...r.debut.split('-').map((x, i) => Number(x) - i)).getTime();
    const finMois = o.finMois || r.fin, [fa, fm] = finMois.split('-').map(Number), fin = new Date(fa, fm, 0).getTime();
    const vals = ms.map(m => m[o.champ]).concat((o.cible || []).map(c => c.dkm));
    const cfg = { cle: 'mrt-stats-' + o.champ, titre: o.titre, fixe: true, debut, fin, bas: '<p class="st-aide">' + esc(o.aide) + '</p>' };
    if (!ms.length) return window.mrtGraphique(el, Object.assign(cfg, { vide: 'Pas encore de donnée sur la période.' }));
    const ech = echelle(vals, { zero: o.barres && !o.inverse, repere: o.repere, pasMin: o.pasMin });
    if (o.inverse) { ech.max += ech.pas; }
    const points = ms.map(m => ({ id: m.mois, t: milieu(m.mois), y: m[o.champ], forme: o.barres ? 'barre' : 'plein', aria: nomMois(m.mois) + ' : ' + o.fmt(m[o.champ]),
      bulle: { valeur: o.fmt(m[o.champ]), nom: MOIS_LONG[Number(m.mois.slice(5)) - 1] + ' ' + m.mois.slice(0, 4) } }));
    (o.cible || []).forEach(c => points.push({ id: 'c' + c.mois, t: milieu(c.mois), y: c.dkm, forme: 'cible', aria: 'Cible ' + nomMois(c.mois) + ' : ' + o.fmt(c.dkm),
      bulle: { valeur: o.fmt(c.dkm), nom: 'Cible · ' + MOIS_LONG[Number(c.mois.slice(5)) - 1] + ' ' + c.mois.slice(0, 4) } }));
    (o.etiquettes || []).forEach(x => points.push({ id: 'o' + x.mois + x.nom, t: milieu(x.mois), y: x.dkm, forme: 'losange', etiquette: x.nom + ' · ' + virgule(x.dkm, 0) + ' m/km', aria: x.nom + ' : ' + virgule(x.dkm, 1) + ' m/km',
      bulle: { valeur: virgule(x.dkm, 1) + ' m/km', nom: x.nom } }));
    const nMois = indexMois(finMois) - indexMois(r.debut) + 1;
    Object.assign(cfg, {
      axeY: { libelle: o.libelle, min: o.inverse ? ech.min : ech.min, max: ech.max, pas: ech.pas, fmt: o.fmtAxe || o.fmt, inverse: !!o.inverse }, points,
      barres: o.barres ? Math.min(6, 96 / nMois * 0.55) : 0, ligne: o.barres ? null : ms.map(m => m.mois), ligne2: (o.cible || []).map(c => 'c' + c.mois),
      tendance: o.tendance || null, aujourdhui: o.cible && o.cible.length ? Date.now() : null, etiquettesHautGauche: true
    });
    if (o.repere != null) cfg.tendance = { y0: o.repere, y1: o.repere }; // repère horizontal (cadence : 170)
    return window.mrtGraphique(el, cfg);
  }

  // Texte de l'IA, par sécurité : sans phrase qui cite un appareil, une provenance ou le renforcement, et 1 500 caractères au plus,
  // coupé à la dernière phrase entière.
  const INTERDITS = /\b(huawei|garmin|strava|coros|polar|suunto|apple|montres?|applications?|renforcement|renfo)\b/i;
  function nettoyer(t) {
    const paras = String(t || '').split(/\n\s*\n/).map(p => (p.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || []).filter(x => !INTERDITS.test(x)).join('').trim()).filter(Boolean);
    let x = paras.join('\n\n');
    if (x.length > 1500) {
      const c = x.slice(0, 1500), fin = Math.max(c.lastIndexOf('. '), c.lastIndexOf('.\n'), c.lastIndexOf('! '), c.lastIndexOf('? '), c.endsWith('.') ? 1499 : -1);
      x = fin > 750 ? c.slice(0, fin + 1) : c.slice(0, 1499).trimEnd() + '…';
    }
    return x;
  }

  async function lireTout(ctx) {
    const db = window.mrtSupabase;
    const [s, a, e, an] = await Promise.all([
      db.from('seances').select('*').eq('utilisateur', ctx.id).order('date'),
      db.from('activites').select('id, seance, pratique, cadence, meilleurs, date, provenance'),
      db.from('profil_entrainement').select('*'),
      db.from('analyses_stats').select('*').order('cree', { ascending: false }).limit(1)
    ]);
    return { seances: s.data || [], activites: a.data || [], entrainement: (e.data && e.data[0]) || {}, analyses: an.error ? [] : (an.data || []) };
  }

  // Ce qui part à l'IA : les chiffres de la page, sans nom ni adresse.
  function contexteIA(r, entrainement, periode) {
    const m = r.mois.filter(x => x.volume != null || x.cadence != null);
    return {
      periode, mois: m.map(x => ({ mois: x.mois, volume_km: x.volume, dplus_m: x.dplus, allure_effort_s_par_km_effort: x.allure, cadence_pas_min: x.cadence, battements_par_km_effort: x.efficience, dplus_par_km: x.dkm })),
      tendance_allure_effort_s_par_mois: r.tendance ? Math.round(r.tendance.pente * 10) / 10 : null,
      meilleurs_temps: r.meilleurs.map(x => ({ distance: x.nom, temps: temps(x.temps), date: x.date, trail: x.trail || undefined })),
      temps_estimes: r.estimes ? r.estimes.tuiles.map(x => ({ repere: x.nom, valeur: x.vitesse ? virgule(x.valeur, 1) + ' km/h' : temps(x.valeur), evolution_depuis_fin_du_mois_precedent: x.ecart })) : null,
      allures: r.allures ? r.allures.map(a => ({ type: a.type, de: a.lente ? allure(a.lente) : null, a: a.rapide ? allure(a.rapide) : null })) : null,
      zones: r.zones, progression: r.progression,
      objectifs: r.specificite.objectifs.map(o => ({ date: o.date, dplus_par_km: o.dkm })), cible_dplus_par_km: r.specificite.masque ? null : r.specificite.cible,
      niveau: entrainement.niveau || null
    };
  }


  // ----- Feuille « Calcul des temps estimés » (§ 2) : le graphique vitesse-durée (24), le texte du calcul (25), les efforts retenus (4).
  function texteCalcul(es) {
    const perte = virgule((Math.pow(2, es.expo.e - 1) - 1) * 100, 1);
    return ['Chaque point est un effort : une distance courue en un temps donné, en course ou à l\'entraînement. Ton meilleur effort des 6 derniers mois fixe la courbe, qui le prolonge sur toutes les durées.',
      'Quand la distance double, tu perds ' + perte + ' % de vitesse ' + (es.expo.courses ? '(d\'après tes courses).' : '(valeur moyenne : il faut deux courses sur route de distances bien différentes pour calculer la tienne).'),
      'Sur marathon, l\'estimation suppose l\'entraînement qui va avec : sans sorties longues, compte plus.'];
  }
  function graphiqueCalcul(el, es) {
    const e = es.expo.e, ref = es.ref, marathon = es.tuiles.find(x => x.cle === 'marathon').valeur;
    const fin = marathon * 1.04, pas = [900, 1800, 3600].find(p => fin / p <= 6) || 3600;
    const hm = t => Math.floor(t / 3600) + ':' + pad(Math.round(t % 3600 / 60));
    const reperes = [];
    for (let t = pas; t <= fin; t += pas) reperes.push({ t: t * 1000, txt: hm(t) });
    const courbe = [];
    for (let k = 0; k <= 60; k++) { const t = 150 + (fin - 150) * k / 60; courbe.push([t * 1000, vitesseSur(ref, t, e)]); }
    const vus = es.efforts.filter(x => x.origine !== 'trail');
    const points = vus.map((x, k) => ({ id: 'e' + k, t: x.s * 1000, y: x.vitesse, forme: x.ecarte ? 'croix' : x.origine === 'course' ? 'texte' : 'creux',
      aria: x.nom + ' · ' + temps(x.s) + ' · ' + F().date(x.date) + (x.ecarte ? ', écarté' : ''),
      bulle: { valeur: x.nom + ' · ' + temps(x.s), nom: F().date(x.date) + ' · ' + x.libelle, details: x.ecarte ? 'écarté' : '' } }));
    es.tuiles.forEach(x => {
      const t = x.vitesse ? (x.cle === 'vma' ? 360 : 3600) : x.valeur, v = x.vitesse ? x.valeur : TUILES.find(y => y[0] === x.cle)[2] / x.valeur * 3600;
      // Le seuil (1 h) tombe près du 10 km : son étiquette passe dessous.
      points.push({ id: 'r' + x.cle, t: t * 1000, y: v, forme: 'carre', etiquette: x.nom, dessous: x.cle === 'seuil', aria: x.nom + ' estimé : ' + (x.vitesse ? virgule(x.valeur, 1) + ' km/h' : temps(x.valeur)),
        bulle: { valeur: x.vitesse ? virgule(x.valeur, 1) + ' km/h' : temps(x.valeur), nom: x.nom + ' estimé' } });
    });
    const ech = echelle(points.map(p => p.y).concat(courbe.map(c => c[1])), { pasMin: 1 });
    return window.mrtGraphique(el, { cle: 'mrt-stats-calcul', titre: 'Vitesse selon la durée', fixe: true, debut: 0, fin: fin * 1000,
      axeX: { reperes }, courbe, axeY: { libelle: 'km/h', min: ech.min, max: ech.max, pas: ech.pas, fmt: v => String(v) }, points, etiquettesHautGauche: true });
  }
  function feuilleCalcul(r) {
    const es = r && r.estimes;
    if (!es || es.source !== 'efforts') return;
    const lignes = es.efforts.map(x => {
      const etat = x.origine === 'trail' ? 'trail, non compté' : x.ecarte ? 'écarté' : '';
      const origine = x.origine === 'course' ? esc(x.libelle) : esc(x.libelle) + (x.dist || etat ? '<span class="st-sous">' + [x.dist ? virgule(x.dist, 1) + ' km' + (x.dplus ? ' · ' + nombre(x.dplus) + ' m D+' : '') : '', etat].filter(Boolean).join(' · ') + '</span>' : '');
      return '<tr' + (x.reference ? ' class="is-ref"' : etat ? ' class="is-discret"' : '') + '><td>' + esc(x.nom) + '</td><td>' + temps(x.s) + '</td><td>' + allure(x.s / x.km) + ' /km</td><td>' + F().date(x.date) + '</td><td>' + origine + '</td></tr>';
    });
    const voile = document.createElement('div');
    voile.className = 'mc-voile';
    voile.innerHTML = '<div class="mc-panneau st-calcul" role="dialog" aria-modal="true" aria-labelledby="st-calcul-t" tabindex="-1"><div class="mc-corps">' +
      '<div class="pc-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
      '<p class="fc-libelle" id="st-calcul-t">Calcul des temps estimés</p>' +
      '<div class="st-g-calcul"></div>' +
      '<div class="st-texte st-calcul-texte">' + texteCalcul(es).map(x => '<p>' + esc(x) + '</p>').join('') + '</div>' +
      '<section class="st-efforts"><h2 class="mg-titre is-fixe st-titre">Efforts retenus · 6 derniers mois</h2><div class="table-scroll"><table class="st-table"><thead><tr><th>Distance</th><th>Temps</th><th>Allure</th><th>Date</th><th>Origine</th></tr></thead><tbody>' +
      lignes.join('') + '</tbody></table></div></section></div></div>';
    document.body.appendChild(voile);
    document.documentElement.classList.add('mc-ouvert');
    const fermer = () => { voile.remove(); retour.retirer(); document.documentElement.classList.remove('mc-ouvert'); document.removeEventListener('keydown', clavier); };
    const retour = window.mrtRetour(() => fermer()); // retour du navigateur : comme la croix
    const clavier = ev => { if (ev.key === 'Escape') fermer(); };
    document.addEventListener('keydown', clavier);
    voile.addEventListener('mousedown', ev => { if (ev.target === voile) fermer(); });
    voile.querySelector('[data-fermer]').addEventListener('click', fermer);
    graphiqueCalcul(voile.querySelector('.st-g-calcul'), es);
    voile.querySelectorAll('.table-scroll').forEach(x => window.mrtSuite(x));
    voile.querySelector('.mc-panneau').focus();
  }

  async function page(el, ctx) {
    if (ctx.lectureSeule) { el.innerHTML = '<div class="card"><p class="st-vide">Les stats ne sont pas partagées.</p></div>'; return; }
    let [donnees, strava] = await Promise.all([lireTout(ctx), window.mrtStrava ? window.mrtStrava.lire() : null]);
    let periode = PERIODES.some(p => p[0] === lire(CLE_PERIODE)) ? lire(CLE_PERIODE) : '12mois';
    let analyse = donnees.analyses[0] ? Object.assign({}, donnees.analyses[0], { texte: nettoyer(donnees.analyses[0].texte) }) : null, enCours = false, panne = false, reserve = false;
    const aujourdhui = () => new Date();
    const calc = () => calculer({ seances: donnees.seances, activites: donnees.activites, courses: ctx.courses, mesures: ctx.mesures, entrainement: donnees.entrainement, periode, aujourdhui: aujourdhui() });
    // Ce qui part à l'IA : calculé sans ce qui vient de la connexion Strava (docs/module-strava-specification.md, § 7) ; la page, elle, montre tout.
    const calcIA = () => calculer({ seances: window.mrtPourIA.seances(donnees.seances), activites: window.mrtPourIA.activites(donnees.activites), courses: ctx.courses, mesures: ctx.mesures,
      entrainement: donnees.entrainement, periode, aujourdhui: aujourdhui() });

    const htmlAnalyse = () => {
      if (reserve || (!analyse && !enCours && !panne)) return '';
      const date = analyse ? F().date(String(analyse.cree).slice(0, 10)) : F().date(iso(aujourdhui()));
      return '<section class="card st-analyse" aria-live="polite"><div class="st-analyse-haut"><h2 class="st-libelle">Analyse · au ' + date + '</h2>' +
        '</div>' +
        (panne ? '<p class="st-msg">Analyse impossible pour l\'instant.</p>' : '') +
        (enCours ? window.mrtPatience('Analyse en cours…', 'bloc') : analyse ? '<div class="st-texte">' + esc(analyse.texte).split(/\n+/).map(x => '<p>' + x + '</p>').join('') + '</div>' : '') + '</section>';
    };

    const dessiner = message => {
      const r = calc(), t = htmlTableaux(r);
      el.__resultat = r; // banc d'essai
      // Période : un bouton Menu, comme la Vue du Calendrier et des courses (barre d'outils commune, audit, lot 2c).
      const nomPeriode = PERIODES.find(x => x[0] === periode)[1];
      el.innerHTML = '<div class="st-haut"><div class="st-periode"><button type="button" class="mrt-btn st-periode-btn" data-periode-menu aria-expanded="false" aria-controls="st-periodes" aria-label="Période : ' + nomPeriode + '">' +
        nomPeriode + window.mrtIcone.chevronBas + '</button><div class="mrt-menu" id="st-periodes" role="menu" hidden><span class="st-libelle st-menu-lib">Période</span>' +
        PERIODES.map(([v, l]) => '<button type="button" class="mrt-menu-l' + (v === periode ? ' is-on' : '') + '" role="menuitemradio" aria-checked="' + (v === periode) + '" data-periode="' + v + '">' + l + '</button>').join('') + '</div></div>' +
        (r.vide ? '' : '<button type="button" class="mrt-btn" data-importer>Importer</button>') + '</div>' + // vide : le seul « Importer » est celui de la carte
        (strava && strava.etat === 'connecte' && strava.derniere_synchro ? '<p class="st-synchro">Synchronisé avec Strava le ' + esc(window.mrtStrava.quand(strava.derniere_synchro)) + '</p>' : '') +
        // Strava non connecté (ou connexion expirée) : le rappel, vers la section Strava de Mon profil (Connexion Strava, § 2).
        (window.mrtStrava && (!strava || strava.etat === 'expire') ? '<p class="st-synchro st-rappel">Reçois tes séances d\'elles-mêmes : <a class="mrt-lien" href="profil.html#connexions">' + (strava ? 'Reconnecter' : 'Connecter') + ' Strava' + window.mrtIcone.droite + '</a></p>' : '') +
        (message ? '<p class="st-info" role="status">' + esc(message) + '</p>' : '') +
        '<div class="st-zone-analyse">' + htmlAnalyse() + '</div>' +
        (r.vide ? '<div class="card"><p class="st-vide">Aucune séance faite pour l\'instant. Importe ton historique Strava ou note tes séances dans Mon calendrier.</p>' +
          '<button type="button" class="mrt-btn is-principal" data-importer>Importer</button></div>' + t.estimes :
        // Page réorganisée (version 0.16) : temps estimés sous l'analyse, allures et zones côte à côte, bilan en pleine largeur, puis les graphiques.
        t.estimes + '<div class="st-grille">' + t.allures + t.zones + t.progression +
          '<div class="st-g" data-g="volume"></div><div class="st-g" data-g="dplus"></div><div class="st-g" data-g="allure"></div><div class="st-g" data-g="cadence"></div>' +
          '<div class="st-g" data-g="efficience"></div>' + (r.specificite.masque ? '' : '<div class="st-g" data-g="specificite"></div>') + '</div>') + (window.mrtStrava ? window.mrtStrava.mentionHtml() : '');
      if (window.mrtStrava) window.mrtStrava.secours(el);
      if (r.vide) return;
      el.querySelectorAll('.table-scroll').forEach(s => window.mrtSuite(s)); // tableau plus large que l'écran : l'indice commun
      const g = k => el.querySelector('[data-g="' + k + '"]');
      graphique(g('volume'), r, { champ: 'volume', titre: 'Volume mensuel', libelle: 'km', barres: true, fmt: v => virgule(v, 1) + ' km', fmtAxe: v => String(v), aide: AIDES.volume });
      graphique(g('dplus'), r, { champ: 'dplus', titre: 'D+ mensuel', libelle: 'm', barres: true, fmt: v => nombre(v) + ' m', fmtAxe: v => nombre(v), aide: AIDES.dplus });
      let tend = null, aideAllure = AIDES.allure;
      if (r.tendance) {
        const d0 = indexMois(r.debut), d1 = indexMois(r.fin) + 1;
        tend = { y0: r.tendance.a(d0 - 0.5), y1: r.tendance.a(d1 - 0.5) };
        aideAllure += ' Tendance : ' + (r.tendance.pente > 0 ? '+' : r.tendance.pente < 0 ? '−' : '') + virgule(Math.abs(r.tendance.pente), 1) + ' s par km-effort et par mois.';
      }
      graphique(g('allure'), r, { champ: 'allure', titre: 'Allure-effort', libelle: 'min:s par km-effort', barres: true, inverse: true, pasMin: 5, fmt: v => allure(v) + ' /km-effort', fmtAxe: v => allure(v), aide: aideAllure, tendance: tend });
      graphique(g('cadence'), r, { champ: 'cadence', titre: 'Cadence', libelle: 'pas/min', fmt: v => v + ' pas/min', fmtAxe: v => String(v), aide: AIDES.cadence, repere: 170 });
      graphique(g('efficience'), r, { champ: 'efficience', titre: 'Efficience cardiaque', libelle: 'battements par km-effort', fmt: v => nombre(v) + ' battements', fmtAxe: v => nombre(v), aide: AIDES.efficience });
      if (!r.specificite.masque) {
        const objs = r.specificite.objectifs.filter(o => o.dkm >= 10);
        graphique(g('specificite'), r, { champ: 'dkm', titre: 'Écart de spécificité', libelle: 'm de D+ par km', fmt: v => virgule(v, 1) + ' m/km', fmtAxe: v => String(v), pasMin: 1, aide: AIDES.specificite,
          cible: r.specificite.cible, etiquettes: objs, finMois: objs.length ? objs[objs.length - 1].mois > r.fin ? objs[objs.length - 1].mois : r.fin : r.fin });
      }
    };

    // Analyse de l'IA (§ 5) : réservée aux pilotes ; refaite après chaque import.
    // Première analyse (à l'arrivée) : rien ne s'affiche avant la réponse, et une panne reste silencieuse (la page ne bouge pas pour rien).
    const analyser = async motif => {
      if (reserve || enCours) return;
      const discret = motif === 'premiere';
      enCours = !discret; panne = false;
      majAnalyse();
      let res = null;
      try {
        const { data, error } = await window.mrtSupabase.functions.invoke('analyser-stats', { body: { motif, periode, contexte: contexteIA(calcIA(), donnees.entrainement, periode) } });
        let code = data && data.code;
        if (error && error.context && typeof error.context.json === 'function') { try { code = (await error.context.json()).code; } catch (x) { /* corps illisible */ } }
        if (code === 'reserve') reserve = true;
        else if (!error && data && data.texte) res = data;
        else panne = !discret;
      } catch (e) { panne = !discret; }
      enCours = false;
      if (res) { analyse = { texte: nettoyer(res.texte), cree: res.cree || new Date().toISOString(), motif }; donnees.analyses.unshift(analyse); }
      majAnalyse();
    };
    const majAnalyse = () => { const z = el.querySelector('.st-zone-analyse'); if (z) z.innerHTML = htmlAnalyse(); };

    const menuPeriode = ouvrir => { const m = el.querySelector('#st-periodes'), b = el.querySelector('[data-periode-menu]'); if (!m) return; m.hidden = !ouvrir; b.setAttribute('aria-expanded', String(ouvrir)); };
    document.addEventListener('click', ev => { if (!ev.target.closest('.st-periode')) menuPeriode(false); });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && el.querySelector('#st-periodes:not([hidden])')) { menuPeriode(false); el.querySelector('[data-periode-menu]').focus(); } });
    el.addEventListener('click', ev => {
      if (ev.target.closest('[data-periode-menu]')) { menuPeriode(el.querySelector('#st-periodes').hidden); return; }
      const choix = ev.target.closest('[data-periode]');
      if (choix) { periode = choix.dataset.periode; ecrire(CLE_PERIODE, periode); dessiner(); return; }
      if (ev.target.closest('[data-calcul]')) { feuilleCalcul(el.__resultat); return; }
      if (ev.target.closest('[data-importer]')) window.mrtImport.feuille({ id: ctx.id, surFin: async res => {
        donnees = await lireTout(ctx);
        dessiner(window.mrtImport.finTexte(res));
        analyser('import');
      } });
      else if (ev.target.closest('[data-profil]') && window.mrtProfil) window.mrtProfil.feuille({ etat: { id: ctx.id, mesures: ctx.mesures, courses: ctx.courses }, surFermer: async () => { donnees = await lireTout(ctx); dessiner(); } });
    });
    // Synchronisation discrète de Strava (strava.js) qui a ajouté des séances : la page est relue.
    window.addEventListener('mrt-strava', async e => { if (e.detail && e.detail.bilan) donnees = await lireTout(ctx); strava = window.mrtStrava.etat(); dessiner(); });
    dessiner();
    // Première visite d'un pilote avec des séances : une première analyse ; un compte non pilote est refusé sans frais (le bloc reste absent).
    if (!analyse && donnees.seances.some(s => s.type === 'run' && s.faite)) analyser('premiere');
  }

  window.mrtStats = { calculer, page, contexteIA, nettoyer, temps, allure, texteCalcul };
})();
