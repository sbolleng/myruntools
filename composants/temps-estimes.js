// ===== Temps estimés : la courbe vitesse-durée du coureur (Mes stats, § 3.2) =====
//
// Un seul calcul, partagé par Mes stats (les six tuiles, la feuille du calcul), par la fiche d'une course (« Proposer un
// objectif », Objectif, § 3.12) et par Mes outils. Aucune lecture en base, aucun affichage.
//   mrtTempsEstimes.valeurs(seance, activite)       réalisé, sinon prévu ; pratique, cadence et meilleurs temps de l'activité
//   mrtTempsEstimes.estimer(entree, jour, valeurs)  entree : { courses, entrainement } ; rend { source, texte, origine, km, expo, efforts, ref,
//                                                   tuiles, depuis }, ou null (ni effort ni repère). ref : l'équivalent 10 km, en secondes
//   mrtTempsEstimes.efforts(entree, jour, valeurs)  les efforts des 6 mois qui finissent ce jour-là, sans le repli sur Mon profil
//   mrtTempsEstimes.tempsSur(ref, km, exposant), vitesseSur(ref, secondes, exposant)
//   mrtTempsEstimes.vmaProfil(entrainement)         la VMA de Mon profil, sinon celle de son repère d'allure (Mes stats, § 3.3) ; null sans l'une ni l'autre
//   mrtTempsEstimes.zones(bas, haut)                les cinq zones cardiaques (§ 3.5) : (FC de repos, FC max) pour Karvonen, (0, FC max) pour % de FC max
//   mrtTempsEstimes.chaleur({ temp, rosee | humidite })  l'effet de la chaleur sur l'allure (Mes outils, § 3.1), en part de l'allure : { indice, de, a, extreme } ; vapeur(rosee) : la pression de vapeur (hPa)
(function () {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const F = () => window.mrtFormat;
  const virgule = (n, dec) => Number(n).toFixed(dec).replace('.', ',');
  const temps = s => window.mrtFormat.duree(Math.round(s)); // « 01:56:05 » : la durée commune (design, § 1, Formats)
  const allure = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + pad(s % 60); };
  // Écart de temps : « 2:24 », « 0:02 », « 1:02:00 ».
  const duree = s => { s = Math.round(s); return s >= 3600 ? Math.floor(s / 3600) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60) : allure(s); };

  // Distances des meilleurs temps et des temps estimés.
  const MEILLEURS = [['1000', '1 km', 1], ['5000', '5 km', 5], ['10000', '10 km', 10], ['15000', '15 km', 15], ['20000', '20 km', 20], ['21097', 'Semi-marathon', 21.0975], ['30000', '30 km', 30], ['42195', 'Marathon', 42.195]];
  const REPERES = { '5km': ['5 km', 5, 'temps_5km_s', 0.95], '10km': ['10 km', 10, 'temps_10km_s', 0.90], semi: ['Semi', 21.0975, 'temps_semi_s', 0.85], marathon: ['Marathon', 42.195, 'temps_marathon_s', 0.80] };

  // Valeurs d'une séance : réalisé, sinon prévu ; pratique, cadence et meilleurs temps de son activité.
  function valeurs(s, act) {
    const v = (r, p) => (s[r] != null ? Number(s[r]) : s[p] != null ? Number(s[p]) : null);
    return { id: s.id, date: s.date, duree: (d => (d == null ? null : d / 60))(v('duree_reelle_s', 'duree_s')),  // en minutes
      dist: v('distance_reelle_km', 'distance_km'), dplus: v('denivele_reel_m', 'denivele_m') || 0,
      fc: s.fc_moyenne != null ? Number(s.fc_moyenne) : null, pratique: act ? act.pratique : 'course', cadence: act && act.cadence ? Number(act.cadence) : null,
      meilleurs: act && act.meilleurs, libelle: s.libelle };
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
      liste.push({ origine: 'course', km: FORMATS_EST[c.format], nom: NOM_DIST[FORMATS_EST[c.format]], s: Number(c.temps), date: c.date, libelle: c.course }); });
    const parCle = {};
    seances.filter(v => v.date >= debut && v.date <= fin && v.meilleurs && (v.pratique === 'course' || v.pratique === 'trail')).forEach(v => {
      MEILLEURS.forEach(([cle, nom, km]) => {
        const s = Number(v.meilleurs[cle]);
        if (!(s > 0)) return;
        // Course : le meilleur de chaque mois ; trail (non compté) : le meilleur de la fenêtre.
        const k = v.pratique + '|' + cle + (v.pratique === 'course' ? '|' + v.date.slice(0, 7) : '');
        if (!parCle[k] || s < parCle[k].s) parCle[k] = { origine: v.pratique === 'trail' ? 'trail' : 'troncon', km, nom, s, date: v.date, libelle: v.libelle, dist: v.dist, dplus: v.dplus };
      });
    });
    Object.values(parCle).forEach(x => liste.push(x));
    liste.forEach(x => { x.eq = eq10(x.s, x.km, ex.e); x.vitesse = x.km / x.s * 3600; });
    // Effort écarté (erreur de GPS probable) : un tronçon plus de 10 % plus rapide que tous les autres efforts, ceux de sa propre séance
    // compris. Une séance rapide confirmée par ses autres distances compte donc, même quand les autres mois n'ont que des footings.
    const comptes = liste.filter(x => x.origine !== 'trail');
    comptes.filter(x => x.origine === 'troncon').forEach(x => {
      const autres = comptes.filter(y => y !== x).map(y => y.eq);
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
    let ref = cur.ref ? cur.ref.eq : null, source = 'efforts', texte = '', origine = '', km = null; // origine, km : l'effort de référence, pour l'objectif proposé
    if (cur.ref) {
      const r = cur.ref;
      origine = r.origine === 'course' ? 'D\'après ' + r.libelle + ', ' + temps(r.s) + ', le ' + F().date(r.date)
        : 'D\'après ton ' + r.nom.toLowerCase() + ' du ' + F().date(r.date) + ' (' + temps(r.s) + ')';
      km = r.km;
      texte = origine + ', le meilleur de tes 6 derniers mois.';
    } else if (REPERES[en.allure_type] && Number(en[REPERES[en.allure_type][2]]) > 0) {
      // Repli sur Mon profil (§ 3.2.2) : un temps sur 10 km ou sur semi compte comme une course.
      const r = REPERES[en.allure_type], s = Number(en[r[2]]);
      ref = eq10(s, r[1], cur.expo.e); source = 'repere';
      origine = 'D\'après ton repère de Mon profil : ' + r[0] + ' en ' + temps(s);
      km = r[1];
      texte = origine + '.';
    } else if (Number(en.vma) > 0) {
      // Une VMA compte comme 6 minutes à cette vitesse.
      ref = eq10(360, Number(en.vma) / 10, cur.expo.e); source = 'vma';
      origine = 'D\'après ta VMA de Mon profil (' + virgule(Number(en.vma), 1) + ' km/h)';
      texte = origine + '.';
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
      return { cle, nom, vitesse, valeur: val, avant: evol ? evol[cle] : null, allure: vitesse ? 3600 / val : val / x, ecart };
    });
    return { source, texte, origine, km, expo: cur.expo, efforts: source === 'efforts' ? cur.liste : [], ref, tuiles, depuis: depuis ? iso(depuis) : null };
  }

  // ----- Repères d'entraînement (Mes stats, § 3.3 et 3.5 ; Mes outils, § 3) -----
  function vmaProfil(en) {
    if (Number((en || {}).vma) > 0) return Number(en.vma);
    const r = REPERES[(en || {}).allure_type], s = r ? Number(en[r[2]]) : 0;
    return s > 0 ? r[1] / (s / 3600) / r[3] : null;
  }
  const ZONES = [['Z1', 'Récupération', 0.5, 0.6], ['Z2', 'Endurance fondamentale', 0.6, 0.7], ['Z3', 'Endurance active', 0.7, 0.8], ['Z4', 'Seuil', 0.8, 0.9], ['Z5', 'VMA', 0.9, 1]];
  const zones = (bas, haut) => ZONES.map(([z, nom, a, b]) => ({ z, nom, de: Math.round(bas + a * (haut - bas)), a: Math.round(bas + b * (haut - bas)) }));

  // ----- Allure selon la chaleur (Mes outils, § 3.1) : WBGT simplifié (température et vapeur d'eau), puis 0,3 à 0,6 % par degré au-dessus de 15.
  const vapeur = t => 6.105 * Math.exp(17.27 * t / (237.7 + t)); // hPa : pression de vapeur au point de rosée (à la température : la saturante)
  const SEUIL_CHALEUR = 15, EXTREME = 28, RAPIDE = 0.003, LENTE = 0.006;
  function chaleur(air) {
    const e = air.rosee != null ? vapeur(air.rosee) : air.humidite / 100 * vapeur(air.temp);
    const indice = 0.567 * air.temp + 0.393 * e + 3.94, trop = Math.max(0, indice - SEUIL_CHALEUR);
    return { indice, de: RAPIDE * trop, a: LENTE * trop, extreme: indice > EXTREME };
  }

  window.mrtTempsEstimes = { MEILLEURS, REPERES, TUILES, valeurs, efforts, estimer, tempsSur, vitesseSur, vmaProfil, zones, chaleur, vapeur };
})();
