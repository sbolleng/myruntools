// ===== Mes stats : où en est le coureur (phrase, analyse de l'IA), temps estimés, mois par mois, repères d'entraînement =====
//
// docs/module-stats-specification.md. Les séances de course faites (réalisé, sinon prévu), avec la pratique, la cadence et les
// meilleurs temps de leur activité importée (import-strava.js) ; Mon profil (VMA ou repère d'allure, FC max, FC de repos) ;
// la Saison (courses au rôle Objectif). Ni renforcement, ni FC de repos ou FC max affichées, ni appareil, ni provenance.
//   mrtStats.calculer(entree)   tous les chiffres de la page (banc d'essai) ; entree : { seances, activites, courses, mesures,
//                               entrainement, periode ('12mois' | 'annee' | 'tout'), aujourdhui (Date) }
//   mrtStats.phrase(r)          la phrase du haut de page, sans IA (§ 3.8) ; r : calculer(…) sur 12 mois
//   mrtStats.page(el, ctx)      la page ; ctx : { id, courses, mesures, lectureSeule }
// Temps estimés : temps-estimes.js ; graphiques : graphique.js (barres et courbes) ; feuille d'import : import-strava.js.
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
  const PRATIQUES_COURSE = new Set(['course', 'trail', 'tapis']);
  const MOIS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const cleMois = d => d.getFullYear() + '-' + pad(d.getMonth() + 1);
  const moisSuivant = c => { const [a, m] = c.split('-').map(Number); return m === 12 ? (a + 1) + '-01' : a + '-' + pad(m + 1); };
  const indexMois = c => { const [a, m] = c.split('-').map(Number); return a * 12 + m - 1; };
  const milieu = c => { const [a, m] = c.split('-').map(Number); return new Date(a, m - 1, 15).getTime(); };
  const nomMois = c => { const [a, m] = c.split('-').map(Number); return F().MOIS[m - 1] + ' ' + a; };

  // Temps estimés (§ 3.2) : le calcul est partagé avec la fiche d'une course (temps-estimes.js).
  const { MEILLEURS, REPERES, TUILES, valeurs, estimer, vitesseSur } = window.mrtTempsEstimes;
  const ALLURES = [['1', 'Endurance', null, 0.75], ['2', 'Marathon', 0.75, 0.85], ['3', 'Seuil', 0.85, 0.92], ['4', 'VMA', 0.95, 1.05], ['5', 'Sprint', 1.05, null]];
  const ZONES = [['Z1', 'Récupération', 0.5, 0.6], ['Z2', 'Endurance fondamentale', 0.6, 0.7], ['Z3', 'Endurance active', 0.7, 0.8], ['Z4', 'Seuil', 0.8, 0.9], ['Z5', 'VMA', 0.9, 1]];
  const AIDES = {
    allure: 'La courbe monte = tu progresses. 100 m de D+ comptent comme 1 km à plat.',
    cadence: 'Pas par minute, moyenne du mois. La zone efficiente se situe autour de 170 à 180.',
    efficience: 'La courbe monte = tu progresses : moins de battements de cœur pour 1 km-effort.',
    specificite: 'Mètres de D+ par km courus, comparés à ceux de tes Objectifs.'
  };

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

    // Totaux et évolution de la période (résumés, § 3.4 ; aides, § 3.6).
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

    return { aujourdhui: aujIso, debut: b.debut, fin: b.fin, mois, tendance: tend ? { pente: tend.pente, a: tend.a } : null, meilleurs, estimes, vma, allures, progression, zones, specificite, vide: !faites.length };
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

  // Temps estimés (19) : six tuiles, l'aide (22) et « Voir le calcul » (23), absent quand les temps viennent de Mon profil.
  function htmlEstimes(r) {
    const es = r.estimes;
    return carte('st-estimes', 'Temps estimés', es ? '<div class="st-tuiles">' + es.tuiles.map(x =>
      '<div class="st-tuile" data-tuile="' + x.cle + '"><span class="st-tuile-l">' + x.nom + '</span><span class="st-grand">' + (x.vitesse ? virgule(x.valeur, 1) + ' km/h' : temps(x.valeur)) + '</span>' +
      '<span class="st-tuile-s">' + allure(x.allure) + ' /km</span>' + (x.ecart ? '<span class="st-tuile-s st-evol">' + esc(x.ecart) + '</span>' : '') + '</div>').join('') + '</div>' +
      '<p class="st-aide">' + esc(es.texte) + '</p>' + (es.source === 'efforts' ? '<p class="st-lien-calcul"><button type="button" class="mrt-lien" data-calcul>Voir le calcul' + window.mrtIcone.droite + '</button></p>' : '')
      : lienProfil('Renseigne ta VMA dans'));
  }

  // Phrase du haut (59, § 3.8) : « est-ce que je progresse ? », calculée ici, donc juste à chaque visite et pour tous les comptes.
  // D'abord le 10 km estimé, comparé à la fin du mois précédent ; sans comparaison, la tendance de l'allure-effort sur 12 mois.
  function phrase(r) {
    const es = r.estimes, dix = es && es.source === 'efforts' ? es.tuiles.find(x => x.cle === '10km') : null;
    if (dix && dix.avant) {
      const s = Math.round(Math.abs(dix.valeur - dix.avant)), m = Math.floor(s / 60), sec = s % 60;
      const ecart = [m ? m + '\u00a0min' : '', sec || !m ? (m ? pad(sec) : sec) + '\u00a0s' : ''].filter(Boolean).join('\u00a0');
      const jour = F().date(es.depuis, { annee: false }), t = temps(dix.valeur), fin = jour + (jour.endsWith('.') ? '' : '.');
      if (dix.ecart === 'Stable') return 'Tu tiens ton niveau : 10 km estimé en ' + t + ', comme au ' + fin;
      return dix.valeur < dix.avant ? 'Tu progresses : 10 km estimé en ' + t + ', ' + ecart + ' de mieux qu\'au ' + fin
        : 'Ton 10 km estimé recule : ' + t + ', ' + ecart + ' de plus qu\'au ' + fin;
    }
    if (!r.tendance) return 'Encore trop peu de séances pour dire si tu progresses.';
    const p = r.tendance.pente, v = virgule(Math.abs(p), 1) + '\u00a0s par mois.';
    return Math.abs(p) < 0.5 ? 'Tu tiens ton niveau : ton allure-effort est stable.' : p < 0 ? 'Tu progresses : ton allure-effort gagne ' + v : 'Ton allure-effort recule de ' + v;
  }

  // Petite courbe (64) d'une ligne de « Mois par mois » : la forme des 12 derniers mois au plus, le dernier en Accent ; la cible en pointillé. Rien sous trois mois.
  function mini(r, champ, o) {
    const d0 = Math.max(indexMois(r.debut), indexMois(r.fin) - 11), l = r.mois.filter(m => m[champ] != null && indexMois(m.mois) >= d0).map(m => [indexMois(m.mois), m[champ]]);
    if (o.barres ? !l.some(x => x[1] > 0) : l.length < 3) return ''; // deux points ne font pas une forme
    const c = (o.cible || []).map(x => [indexMois(x.mois), x.dkm]).filter(x => x[0] >= d0), vals = l.concat(c).map(x => x[1]);
    const d1 = Math.max(indexMois(r.fin), ...c.map(x => x[0]), d0 + 1), bas = o.barres ? 0 : Math.min(...vals), haut = Math.max(...vals) > bas ? Math.max(...vals) : bas + 1;
    const X = i => 3 + 90 * (i - d0) / (d1 - d0), Y = v => { const q = (v - bas) / (haut - bas); return Math.round((3 + 22 * (o.inverse ? q : 1 - q)) * 10) / 10; }, der = l[l.length - 1];
    const trait = (pts, cls) => (pts.length > 1 ? '<polyline' + (cls ? ' class="' + cls + '"' : '') + ' points="' + pts.map(x => X(x[0]).toFixed(1) + ',' + Y(x[1])).join(' ') + '"/>' : '');
    const largeur = Math.min(5.5, 62 / (d1 - d0 + 1));
    return '<svg class="st-mini" viewBox="0 0 96 28" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">' + (o.barres
      ? l.map(x => '<rect x="' + (X(x[0]) - largeur / 2).toFixed(1) + '" y="' + Y(x[1]) + '" width="' + largeur + '" height="' + (25 - Y(x[1])).toFixed(1) + '" rx="1"' + (x === der ? ' class="is-der"' : '') + '/>').join('')
      : trait(c, 'is-cible') + trait(l) + '<circle cx="' + X(der[0]).toFixed(1) + '" cy="' + Y(der[1]) + '" r="2.6"/>') + '</svg>';
  }

  // Une ligne repliable (62, 63) : titre, résumé dessous et petite courbe tant qu'elle est repliée ; le graphique ou les tableaux au toucher.
  const ligne = (cle, titre, resume, dessin, corps, ouverte) => '<details class="st-ligne mrt-deroule" data-ligne="' + cle + '"' + (ouverte ? ' open' : '') + '><summary>' + window.mrtIcone.chevron +
    '<span class="st-ligne-t">' + titre + '<small class="st-resume">' + resume + '</small></span>' + dessin + '</summary>' + corps + '</details>';

  // Résumés des lignes : le dernier mois, puis ce qui a changé ; un mois sans donnée ne compte pas.
  function resumes(r) {
    const moisNom = MOIS_LONG[Number(r.fin.slice(5)) - 1], enCours = r.mois[r.mois.length - 1], RIEN = 'Pas encore de donnée sur la période';
    const avec = k => r.mois.filter(m => m[k] != null), signe = n => (n > 0 ? '+' : '−') + nombre(Math.abs(n));
    // « depuis nov. » ; l'année en plus quand le premier mois a plus d'un an.
    const depuis = k => { const c = avec(k)[0].mois, n = nomMois(c); return ' depuis ' + (indexMois(r.fin) - indexMois(c) < 12 ? n.replace(/ \d{4}$/, '') : n); };
    const evolution = k => { const l = avec(k); if (l.length < 2) return ''; const d = l[l.length - 1][k] - l[0][k]; return ' · ' + (d ? signe(d) : 'stable') + depuis(k); };
    const der = k => { const l = avec(k); return l.length ? l[l.length - 1][k] : null; };
    const vide = !avec('volume').length, pente = r.tendance ? Math.round(r.tendance.pente * 10) / 10 : null, obj = r.specificite.objectifs.find(o => o.dkm >= 10);
    return {
      volume: vide ? RIEN : virgule(enCours.volume || 0, 0) + ' km en ' + moisNom + ', mois en cours',
      dplus: vide ? RIEN : nombre(enCours.dplus || 0) + ' m en ' + moisNom + ', mois en cours',
      allure: der('allure') == null ? RIEN : allure(der('allure')) + ' /km-effort' + (pente == null ? '' : pente === 0 ? ' · stable' : ' · ' + (pente > 0 ? '+' : '−') + virgule(Math.abs(pente), 1) + ' s par mois'),
      efficience: der('efficience') == null ? RIEN : nombre(der('efficience')) + ' battements' + evolution('efficience'),
      cadence: der('cadence') == null ? RIEN : der('cadence') + ' pas/min' + evolution('cadence'),
      dkm: !obj ? '' : (der('dkm') == null ? 'Il faut ' + virgule(obj.dkm, 0) + ' m de D+ par km' : virgule(der('dkm'), 0) + ' m de D+ par km · il en faut ' + virgule(obj.dkm, 0))
    };
  }

  // Repères d'entraînement (63) : allures (6) et zones (14), repliés ; d'où vient la VMA, et celle que donnent les efforts récents si elle diffère.
  function htmlReperes(r, ouverte) {
    const bloc = (cls, titre, corps) => '<div class="st-bloc ' + cls + '"><h3 class="mg-titre is-fixe st-titre">' + titre + '</h3>' + corps + '</div>';
    const est = r.estimes && r.estimes.source === 'efforts' ? virgule(r.estimes.tuiles[0].valeur, 1) : null, vma = r.vma ? virgule(r.vma, 1) : null;
    const allures = bloc('st-allures', 'Allures d\'entraînement', r.allures ? tableau(['Type', 'Allure'], r.allures.map(a => [a.type,
      a.lente == null ? 'plus lente que ' + allure(a.rapide) + ' /km' : a.rapide == null ? 'plus rapide que ' + allure(a.lente) + ' /km' : allure(a.lente) + ' à ' + allure(a.rapide) + ' /km'])) +
      '<p class="st-aide">D\'après <button type="button" class="mrt-lien" data-profil>Mon profil</button> : VMA ' + vma + ' km/h.' + (est && est !== vma ? ' Tes efforts récents donnent ' + est + ' km/h.' : '') + '</p>'
      : lienProfil('Renseigne ta VMA dans'));
    const zones = bloc('st-zones', 'Zones cardiaques', r.zones ? tableau(['Zone', 'Plage'], r.zones.map(z => [z.z + ' · ' + z.nom, z.de + ' – ' + z.a + ' bpm']))
      : lienProfil('Renseigne ta FC max et ta FC de repos dans'));
    const resume = [vma ? 'VMA ' + vma + ' km/h, de Mon profil' : '', r.zones ? 'Z2 ' + r.zones[1].de + ' à ' + r.zones[1].a + ' bpm' : ''].filter(Boolean).join(' · ') || 'À renseigner dans Mon profil';
    return '<section class="card st-rep">' + ligne('reperes', 'Repères d\'entraînement', resume, '', '<div class="st-reperes">' + allures + zones + '</div>', ouverte) + '</section>';
  }

  // Un graphique mensuel : barres ou courbe, une valeur par mois ; le mois en cours en barre plus pâle.
  function graphique(el, r, o) {
    const ms = r.mois.filter(m => m[o.champ] != null);
    const debut = new Date(...r.debut.split('-').map((x, i) => Number(x) - i)).getTime();
    const finMois = o.finMois || r.fin, [fa, fm] = finMois.split('-').map(Number), fin = new Date(fa, fm, 0).getTime();
    const vals = ms.map(m => m[o.champ]).concat((o.cible || []).map(c => c.dkm));
    const cfg = { nu: true, debut, fin, bas: '<p class="st-aide">' + esc(o.aide) + '</p>' };
    if (!ms.length) return window.mrtGraphique(el, Object.assign(cfg, { vide: 'Pas encore de donnée sur la période.' }));
    const ech = echelle(vals, { zero: o.barres, repere: o.repere, pasMin: o.pasMin });
        const points = ms.map(m => ({ id: m.mois, t: milieu(m.mois), y: m[o.champ], partiel: m.mois === r.fin, forme: o.barres ? 'barre' : 'plein', aria: nomMois(m.mois) + ' : ' + o.fmt(m[o.champ]),
      bulle: { valeur: o.fmt(m[o.champ]), nom: MOIS_LONG[Number(m.mois.slice(5)) - 1] + ' ' + m.mois.slice(0, 4) } }));
    (o.cible || []).forEach(c => points.push({ id: 'c' + c.mois, t: milieu(c.mois), y: c.dkm, forme: 'cible', aria: 'Cible ' + nomMois(c.mois) + ' : ' + o.fmt(c.dkm),
      bulle: { valeur: o.fmt(c.dkm), nom: 'Cible · ' + MOIS_LONG[Number(c.mois.slice(5)) - 1] + ' ' + c.mois.slice(0, 4) } }));
    (o.etiquettes || []).forEach(x => points.push({ id: 'o' + x.mois + x.nom, t: milieu(x.mois), y: x.dkm, forme: 'losange', etiquette: x.nom + ' · ' + virgule(x.dkm, 0) + ' m/km', aria: x.nom + ' : ' + virgule(x.dkm, 1) + ' m/km',
      bulle: { valeur: virgule(x.dkm, 1) + ' m/km', nom: x.nom } }));
    const nMois = indexMois(finMois) - indexMois(r.debut) + 1;
    Object.assign(cfg, {
      axeY: { libelle: o.libelle, min: ech.min, max: ech.max, pas: ech.pas, fmt: o.fmtAxe || o.fmt, inverse: !!o.inverse }, points,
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
      db.from('activites').select('id, seance, pratique, cadence, meilleurs, date, provenance, importe_le'),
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
    let analyse = donnees.analyses[0] ? Object.assign({}, donnees.analyses[0], { texte: nettoyer(donnees.analyses[0].texte) }) : null, enCours = false, panne = false, reserve = false, suite = false;
    const ouvertes = new Set(['volume']); // lignes dépliées : Volume à l'arrivée ; gardées d'un dessin à l'autre
    const aujourdhui = () => new Date();
    const calc = p => calculer({ seances: donnees.seances, activites: donnees.activites, courses: ctx.courses, mesures: ctx.mesures, entrainement: donnees.entrainement, periode: p || periode, aujourdhui: aujourdhui() });
    // Ce qui part à l'IA : calculé sans ce qui vient de la connexion Strava (docs/module-strava-specification.md, § 7) ; la page, elle, montre tout.
    const calcIA = () => calculer({ seances: window.mrtPourIA.seances(donnees.seances), activites: window.mrtPourIA.activites(donnees.activites), courses: ctx.courses, mesures: ctx.mesures,
      entrainement: donnees.entrainement, periode, aujourdhui: aujourdhui() });

    // Séances faites depuis l'analyse (61) : courues un jour suivant, ou reçues de Strava après elle.
    const nouvelles = () => {
      const jour = iso(new Date(analyse.cree)), recue = {};
      donnees.activites.forEach(a => { if (a.seance && a.importe_le) recue[a.seance] = new Date(a.importe_le) > new Date(analyse.cree); });
      return donnees.seances.filter(s => s.type === 'run' && s.faite && s.date <= iso(aujourdhui()) && (s.date > jour || recue[s.id])).length;
    };
    const htmlAnalyse = () => {
      if (reserve || (!analyse && !enCours && !panne)) return '';
      const paras = analyse ? analyse.texte.split(/\n+/).filter(Boolean) : [], n = analyse ? nouvelles() : 0, p = l => l.map(x => '<p>' + esc(x) + '</p>').join('');
      return '<section class="st-analyse"><h2 class="mg-titre is-fixe st-titre">Analyse' + (analyse ? '<small>au ' + F().date(iso(new Date(analyse.cree))) + '</small>' : '') + '</h2>' +
        (panne ? '<p class="st-msg">' + (panne === true ? 'Analyse impossible pour l\'instant.' : esc(panne)) + '</p>' : '') +
        (enCours ? window.mrtPatience('Analyse avec l\'IA…', 'bloc') : analyse ? '<div class="st-texte">' + p(paras.slice(0, 1)) +
          (paras.length > 1 ? '<div class="st-suite" id="st-suite"' + (suite ? '' : ' hidden') + '>' + p(paras.slice(1)) + '</div>' : '') + '</div>' +
          (paras.length > 1 || n ? '<div class="st-analyse-bas">' + (paras.length > 1 ? '<button type="button" class="mrt-lien" data-suite aria-expanded="' + suite + '" aria-controls="st-suite">' + (suite ? 'Réduire' : 'Lire la suite') + '</button>' : '') +
            (n ? '<span class="st-depuis">' + window.mrtBoutonIA('Mettre à jour', 'data-maj title="Mettre à jour l\'analyse avec l\'IA"', { refaire: true }) + ' ' + n + ' séance' + (n > 1 ? 's' : '') + ' depuis</span>' : '') + '</div>' : '') : '') + '</section>';
    };

    const dessiner = message => {
      const r = calc();
      el.__resultat = r; // banc d'essai
      const connecte = !!strava && strava.etat === 'connecte', verbe = strava && !connecte ? 'Reconnecter' : 'Connecter';
      const importer = cls => '<button type="button" class="' + cls + '" data-importer>Importer un fichier</button>';
      const info = message ? '<p class="st-info" role="status">' + esc(message) + '</p>' : '';
      const bas = (connecte && strava.derniere_synchro ? '<p class="st-synchro">Synchronisé avec Strava le ' + esc(window.mrtStrava.quand(strava.derniere_synchro)) + '</p>' : '') + (window.mrtStrava ? window.mrtStrava.mentionHtml() : '');
      if (r.vide) {
        // Page vide : connecter Strava d'abord, importer un fichier en second ; une fois Strava connecté, l'import seul (l'historique).
        el.innerHTML = info + window.mrtVide('Aucune séance faite pour l\'instant. ' + (connecte ? 'Les prochaines arriveront d\'elles-mêmes ; importe un fichier pour ton historique.'
          : 'Connecte Strava pour recevoir tes séances, ou note-les dans Mon calendrier.'),
          connecte ? importer('mrt-btn is-principal') : '<a class="mrt-btn is-principal" href="profil.html#connexions">' + verbe + ' Strava</a>' + importer('mrt-btn')) + htmlEstimes(r) + bas;
        if (window.mrtStrava) window.mrtStrava.secours(el);
        return;
      }
      const nomPeriode = PERIODES.find(x => x[0] === periode)[1], txt = resumes(r), sp = r.specificite;
      const rang = (cle, champ, titre, o) => ligne(cle, titre, txt[champ], mini(r, champ, o || {}), '<div class="st-g" data-g="' + cle + '"></div>', ouvertes.has(cle));
      el.innerHTML =
        // Strava non connecté (ou connexion expirée) : le rappel, vers la section Strava de Mon profil (Connexion Strava, § 2) ; l'import en second.
        (connecte ? '' : '<p class="st-rappel">' + (window.mrtStrava ? 'Reçois tes séances d\'elles-mêmes : <a class="mrt-lien" href="profil.html#connexions">' + verbe + ' Strava' + window.mrtIcone.droite + '</a> ou ' : '') + importer('mrt-lien') + '</p>') + info +
        '<section class="card st-etat"><p class="st-phrase">' + esc(phrase(periode === '12mois' ? r : calc('12mois'))) + '</p><div class="st-zone-analyse" aria-live="polite">' + htmlAnalyse() + '</div></section>' +
        htmlEstimes(r) +
        // Mois par mois (62) : la période est à côté de ce qu'elle règle ; une ligne par indicateur.
        '<section class="card st-mois"><div class="st-mois-haut"><h2 class="mg-titre is-fixe">Mois par mois</h2><div class="st-periode"><button type="button" class="mrt-btn st-periode-btn" data-periode-menu aria-expanded="false" aria-controls="st-periodes" aria-label="Période : ' + nomPeriode + '">' +
          nomPeriode + window.mrtIcone.chevronBas + '</button><div class="mrt-menu" id="st-periodes" role="menu" hidden><span class="st-libelle st-menu-lib">Période</span>' +
          PERIODES.map(([v, l]) => '<button type="button" class="mrt-menu-l' + (v === periode ? ' is-on' : '') + '" role="menuitemradio" aria-checked="' + (v === periode) + '" data-periode="' + v + '">' + l + '</button>').join('') + '</div></div></div>' +
          rang('volume', 'volume', 'Volume', { barres: true }) + rang('dplus', 'dplus', 'D+', { barres: true }) + rang('allure', 'allure', 'Allure-effort', { inverse: true }) +
          rang('efficience', 'efficience', 'Efficience cardiaque', { inverse: true }) + rang('cadence', 'cadence', 'Cadence') + (sp.masque ? '' : rang('specificite', 'dkm', 'Vers ton Objectif', { cible: sp.cible })) + '</section>' +
        htmlReperes(r, ouvertes.has('reperes')) + bas;
      if (window.mrtStrava) window.mrtStrava.secours(el);
      el.querySelectorAll('.table-scroll').forEach(s => window.mrtSuite(s)); // tableau plus large que l'écran : l'indice commun
      const g = k => el.querySelector('[data-g="' + k + '"]');
      // Totaux de la période, sous le graphique ; le mois en cours, plus pâle, n'est pas une baisse.
      const surPeriode = periode === '12mois' ? 'sur 12 mois' : periode === 'annee' ? 'en ' + r.fin.slice(0, 4) : 'depuis le début', nm = MOIS_LONG[Number(r.fin.slice(5)) - 1];
      const pale = r.mois[r.mois.length - 1].volume != null ? ' ' + nm[0].toUpperCase() + nm.slice(1) + ', plus pâle, est en cours.' : '';
      graphique(g('volume'), r, { champ: 'volume', libelle: 'km', barres: true, fmt: v => virgule(v, 1) + ' km', fmtAxe: v => String(v), aide: nombre(r.progression.volume || 0) + ' km ' + surPeriode + ', toutes pratiques.' + pale });
      graphique(g('dplus'), r, { champ: 'dplus', libelle: 'm', barres: true, fmt: v => nombre(v) + ' m', fmtAxe: v => nombre(v), aide: nombre(r.progression.dplus || 0) + ' m ' + surPeriode + ', toutes pratiques.' + pale });
      let tend = null, aideAllure = AIDES.allure;
      if (r.tendance) {
        const d0 = indexMois(r.debut), d1 = indexMois(r.fin) + 1;
        tend = { y0: r.tendance.a(d0 - 0.5), y1: r.tendance.a(d1 - 0.5) };
        aideAllure += ' Tendance : ' + (r.tendance.pente > 0 ? '+' : r.tendance.pente < 0 ? '−' : '') + virgule(Math.abs(r.tendance.pente), 1) + ' s par km-effort et par mois.';
      }
      graphique(g('allure'), r, { champ: 'allure', libelle: 'min:s par km-effort', inverse: true, pasMin: 5, fmt: v => allure(v) + ' /km-effort', fmtAxe: v => allure(v), aide: aideAllure, tendance: tend });
      graphique(g('efficience'), r, { champ: 'efficience', libelle: 'battements par km-effort', inverse: true, fmt: v => nombre(v) + ' battements', fmtAxe: v => nombre(v), aide: AIDES.efficience });
      graphique(g('cadence'), r, { champ: 'cadence', libelle: 'pas/min', fmt: v => v + ' pas/min', fmtAxe: v => String(v), aide: AIDES.cadence, repere: 170 });
      if (!sp.masque) {
        const objs = sp.objectifs.filter(o => o.dkm >= 10);
        graphique(g('specificite'), r, { champ: 'dkm', libelle: 'm de D+ par km', fmt: v => virgule(v, 1) + ' m/km', fmtAxe: v => String(v), pasMin: 1, aide: AIDES.specificite,
          cible: sp.cible, etiquettes: objs, finMois: objs.length ? objs[objs.length - 1].mois > r.fin ? objs[objs.length - 1].mois : r.fin : r.fin });
      }
    };

    // Analyse de l'IA (§ 5) : réservée aux pilotes ; refaite après un import, ou au toucher de « Mettre à jour ».
    // Première analyse (à l'arrivée) : rien ne s'affiche avant la réponse, et une panne reste silencieuse (la page ne bouge pas pour rien).
    const analyser = async motif => {
      if (reserve || enCours) return;
      const discret = motif === 'premiere';
      enCours = !discret; panne = false;
      majAnalyse();
      let res = null;
      try {
        const { data, error } = await window.mrtSupabase.functions.invoke('analyser-stats', { body: { motif, periode, contexte: contexteIA(calcIA(), donnees.entrainement, periode) } });
        let code = data && data.code, prochaine = null;
        if (error && error.context && typeof error.context.json === 'function') { try { ({ code, prochaine } = await error.context.json()); } catch (x) { /* corps illisible */ } }
        if (code === 'reserve') reserve = true;
        else if (!error && data && data.texte) res = data;
        else panne = !discret && (code === 'plafond' ? window.mrtUtilisationIA.epuisee(prochaine) : true); // true : une panne ; sinon le message
      } catch (e) { panne = !discret; }
      enCours = false;
      if (res) { suite = false; analyse = { texte: nettoyer(res.texte), cree: res.cree || new Date().toISOString(), motif }; donnees.analyses.unshift(analyse); }
      majAnalyse();
    };
    const majAnalyse = () => { const z = el.querySelector('.st-zone-analyse'); if (z) z.innerHTML = htmlAnalyse(); };

    const menuPeriode = ouvrir => { const m = el.querySelector('#st-periodes'), b = el.querySelector('[data-periode-menu]'); if (!m) return; m.hidden = !ouvrir; b.setAttribute('aria-expanded', String(ouvrir)); };
    document.addEventListener('click', ev => { if (!ev.target.closest('.st-periode')) menuPeriode(false); });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && el.querySelector('#st-periodes:not([hidden])')) { menuPeriode(false); el.querySelector('[data-periode-menu]').focus(); } });
    el.addEventListener('click', ev => {
      if (ev.target.closest('[data-periode-menu]')) { menuPeriode(el.querySelector('#st-periodes').hidden); return; }
      const choix = ev.target.closest('[data-periode]');
      if (choix) { periode = choix.dataset.periode; ecrire(CLE_PERIODE, periode); dessiner(); el.querySelector('[data-periode-menu]').focus(); return; }
      const plus = ev.target.closest('[data-suite]');
      if (plus) { suite = !suite; plus.textContent = suite ? 'Réduire' : 'Lire la suite'; plus.setAttribute('aria-expanded', String(suite)); window.mrtDeroule(el.querySelector('#st-suite'), suite); return; }
      if (ev.target.closest('[data-maj]')) { analyser('actualiser'); return; }
      if (ev.target.closest('[data-calcul]')) { feuilleCalcul(el.__resultat); return; }
      if (ev.target.closest('[data-importer]')) window.mrtImport.feuille({ id: ctx.id, surFin: async res => {
        donnees = await lireTout(ctx);
        dessiner(window.mrtImport.finTexte(res));
        analyser('import');
      } });
      else if (ev.target.closest('[data-profil]') && window.mrtProfil) window.mrtProfil.feuille({ etat: { id: ctx.id, mesures: ctx.mesures, courses: ctx.courses }, surFermer: async () => { donnees = await lireTout(ctx); dessiner(); } });
    });
    el.addEventListener('toggle', ev => { const l = ev.target.dataset && ev.target.dataset.ligne; if (l) ouvertes[ev.target.open ? 'add' : 'delete'](l); }, true);
    // Synchronisation discrète de Strava (strava.js) qui a ajouté des séances : la page est relue.
    window.addEventListener('mrt-strava', async e => { if (e.detail && (e.detail.bilan || e.detail.completees)) donnees = await lireTout(ctx); strava = window.mrtStrava.etat(); dessiner(); });
    dessiner();
    // Première visite d'un pilote avec des séances : une première analyse ; un compte non pilote est refusé sans frais (le bloc reste absent).
    if (!analyse && donnees.seances.some(s => s.type === 'run' && s.faite)) analyser('premiere');
  }

  window.mrtStats = { calculer, phrase, resumes, page, contexteIA, nettoyer, temps, allure, texteCalcul };
})();
