// ===== Lecture du parcours d'une course (Objectif, § 3.4) =====
// Dans Parcours, sous la carte et le profil : les points clés, puis le tableau des ravitaillements (n° 78 à 99). Toucher une ligne met son tronçon
// en valeur sur la carte et le profil (mrtTrace.dessiner, montrer). Tout est calculé sur l'appareil, d'après le tracé, les km saisis, la stratégie et l'objectif ; la météo
// à chaque passage (n° 98) vient de meteo.js.
//   mrtLectureParcours.html(c, edition)      le bloc, avant la lecture du tracé (distances seules), ou '' s'il n'a rien à montrer
//   mrtLectureParcours.remplir(el, c, { editer, trace, montrer, ravitos, poser, zone })   le bloc branché ; d'abord sans tracé, puis avec, une fois lu ;
//                                            editer : crayon et saisie sur place (saisie-parcours.js), absent en lecture seule
//   mrtLectureParcours.pointsCles(c, trace)  les points clés, sans mise en page
//   mrtLectureParcours.detail(c, km)         { nom, services } d'un ravitaillement, null si rien n'est saisi
//   mrtLectureParcours.pourIA(c)             ce qui est saisi sur les ravitaillements, pour la stratégie (§ 3.10) : jamais leur nom ; {} sans rien
//   mrtLectureParcours.lignes(c, trace)      les lignes du tableau, sans mise en page (banc d'essai)
// Style : composants/lecture-parcours.css.
(function () {
  const F = window.mrtFormat;
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const km1 = v => F.nombre(Math.round(v * 10) / 10);
  const kmsDe = c => (Array.isArray(c.ravitaillements_km) ? c.ravitaillements_km.map(Number).filter(k => k > 0) : []);

  // Ce qu'on sait d'un ravitaillement (n° 85, F58) : { nom, services }, d'après « ravitaillements_details » [{ km, nom, eau, solide }] ; null sans rien.
  const SERVICES = [['eau', 'Eau'], ['solide', 'Solide']];
  const dit = (c, k) => (Array.isArray(c.ravitaillements_details) ? c.ravitaillements_details : []).find(x => x && Math.abs(Number(x.km) - k) < 0.05);
  // Arrêt prévu (n° 95), en secondes ; 0 sans rien.
  const arret = (c, k) => { const d = dit(c, k), n = d ? Number(d.arret_min) : 0; return n > 0 ? n * 60 : 0; };
  function detail(c, k) {
    const d = dit(c, k);
    const nom = d ? String(d.nom || '').trim() : '', services = d ? SERVICES.filter(s => d[s[0]] === true).map(s => s[1]) : [];
    return nom || services.length ? { nom, services } : null;
  }

  // Temps visé, en secondes : « 06:30:00 », « Sub 06:30:00 », et les anciens « Sub 2h », « Sub 1h30 », « Sub 45 min » (fiche-course.js) ; « Finisher » ou autre : null.
  const tempsVise = o => {
    const t = String(o || '').trim().replace(/^sub\s*/i, ''), m = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(t), h = /^(\d{1,2})\s*h\s*([0-5]\d)?$/i.exec(t), n = /^(\d{1,3})\s*(?:min|mn|')$/i.exec(t);
    return (m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : h ? +h[1] * 3600 + +(h[2] || 0) * 60 : n ? +n[1] * 60 : 0) || null;
  };
  const distance = (c, t) => (Number(c.distance) > 0 ? Number(c.distance) : t ? t.km : null);
  // Le tracé décrit bien la course : même longueur que la distance saisie, à 5 % près (500 m au moins).
  const fidele = (c, t) => { const d = distance(c, t); return !!t && Math.abs(t.km - d) <= Math.max(0.5, d * 0.05); };

  // Temps de passage au km k : celui de la stratégie, ou l'objectif à l'arrivée ; entre deux temps connus, réparti selon le km-effort
  // (distance + D+ ÷ 100), et noté « estimé ». Un passage est une arrivée : les arrêts prévus (n° 95) d'avant k sont comptés, le temps connu
  // ne change pas. Course à venir seulement ; sans temps connu après k, ou des arrêts plus longs que le temps restant : null.
  function passages(c, t) {
    const D = distance(c, t), but = tempsVise(c.objectif);
    if (c.etat !== 'a_venir' || !D) return null;
    const vises = (window.mrtModeCourse ? window.mrtModeCourse.passages(c) : []).filter(x => x.km <= D + 0.5);
    const ancres = [{ km: 0, s: 0 }].concat(vises), fin = ancres[ancres.length - 1];
    if (but && D - fin.km > 0.5 && but > fin.s) ancres.push({ km: D, s: but });
    if (ancres.length < 2) return null;
    const E = window.mrtTrace && window.mrtTrace.entre, relief = fidele(c, t) && E && E(t, 0, t.km);
    const effort = relief ? k => k + E(t, 0, Math.min(k, t.km)).dplus / 100 : c.type === 'route' ? k => k : null;
    const pauses = (de, a) => kmsDe(c).filter(r => r >= de && r < a).reduce((s, r) => s + arret(c, r), 0);
    const au = k => {
      const juste = ancres.slice(1).find(a => Math.abs(a.km - k) <= (a.km >= D - 0.5 && k >= D ? 0.5 : 0.3));
      if (juste) return { s: juste.s, estime: false };
      const i = ancres.findIndex(a => a.km > k);
      if (i < 1 || !effort) return null;
      const a = ancres[i - 1], b = ancres[i], e = effort(b.km) - effort(a.km), debut = a.km - (i > 1 ? 0.3 : 0);
      const course = b.s - a.s - pauses(debut, b.km - 0.3);
      return e > 0 && course > 0 ? { s: Math.round((a.s + pauses(debut, k) + course * (effort(k) - effort(a.km)) / e) / 60) * 60, estime: true } : null;
    };
    return { au, strategie: vises.length > 0, mesure: relief ? 'le km-effort' : 'la distance' };
  }

  // Barrières horaires (n° 96, 101), en secondes depuis le départ : la première fois que cette heure passe après la barrière d'avant (ou le départ) ;
  // avec un jour (« dim 16:30 »), la première fois ce jour-là. Sans heure ni date de départ : l'heure seule, sans marge.
  const JOURS3 = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  function barrieres(c, textes) {
    const lu = textes.map(t => /^(?:(dim|lun|mar|mer|jeu|ven|sam) )?(\d{2}):(\d{2})$/.exec(t || '')), situe = c.heure && c.date && !c.date_approx;
    if (!situe) return lu.map(m => m && { s: null, texte: (m[1] ? m[1] + '. ' : '') + F.heure(m[2] + ':' + m[3]) });
    const h = String(c.heure).split(':').map(Number), depart = h[0] * 60 + (h[1] || 0), jour = new Date(c.date + 'T12:00:00').getDay();
    let ref = depart + 1;
    return lu.map(m => {
      if (!m) return null;
      const min = Number(m[2]) * 60 + Number(m[3]);
      let d = 0;
      while (d * 1440 + min < ref || (m[1] && JOURS3[(jour + d) % 7] !== m[1])) d++;
      ref = d * 1440 + min;
      return { s: (ref - depart) * 60, texte: heure(c, (ref - depart) * 60) };
    });
  }

  // Glucides et eau à prévoir (n° 99) pour s secondes de course, d'après les repères par heure (n° 100) : au plus proche 5 g et 50 ml ; null sans repère.
  function prevoir(c, s) {
    const g = Number(c.glucides_h) || 0, e = Number(c.eau_h) || 0, h = s / 3600;
    if (!(g || e) || !(s > 0)) return null;
    return { glucides: g ? Math.max(5, Math.round(g * h / 5) * 5) : null, eau: e ? Math.max(50, Math.round(e * h / 50) * 50) : null };
  }

  // Une ligne par ravitaillement, puis l'arrivée : { nom, services, rang, de, km, dplus, dmoins, passage, arret, barriere, marge, prevoir } ; D+, D− et
  // ce qu'il faut prévoir depuis la ligne d'avant ; marge (s) avant la barrière, comptée à la sortie du ravitaillement (arrêt compris), négative en retard.
  function lignes(c, t) {
    const kms = kmsDe(c), D = distance(c, t);
    if (!kms.length) return [];
    const p = passages(c, t), ok = fidele(c, t), bouts = kms.filter(k => !D || k < D).map((k, i) => ({ rang: i + 1, km: k }));
    if (D) bouts.push({ rang: null, km: D });
    const venir = c.etat === 'a_venir', limites = barrieres(c, bouts.map(b => (!venir ? null : b.rang == null ? c.barriere_arrivee : (dit(c, b.km) || {}).barriere)));
    let sortie = 0; // sortie du ravitaillement d'avant, arrêt compris ; null si son passage est inconnu
    return bouts.map((b, i) => {
      const de = i ? bouts[i - 1].km : 0, d = b.rang == null ? null : detail(c, b.km);
      // Le dernier tronçon va jusqu'au bout du tracé, même s'il finit un peu avant ou après la distance saisie.
      const fin = b.rang == null && ok ? t.km : b.km;
      const x = t && window.mrtTrace.entre && de < t.km && fin <= t.km + 0.05 && fin > de ? window.mrtTrace.entre(t, de, fin) : null;
      const passage = p ? p.au(b.km) : null, stop = venir && b.rang != null ? arret(c, b.km) : 0, part = passage && passage.s + stop, l = limites[i];
      const duree = passage && sortie != null ? passage.s - sortie : null;
      sortie = part;
      return { rang: b.rang, nom: b.rang == null ? 'Arrivée' : (d && d.nom) || 'N° ' + b.rang, services: d ? d.services : [], de, km: b.km, fin, trace: !!x, dplus: x ? Math.round(x.dplus) : null, dmoins: x ? Math.round(x.dmoins) : null, passage,
        arret: stop, duree, barriere: l ? l.texte : null, marge: l && l.s != null && passage ? l.s - part : null, prevoir: duree == null ? null : prevoir(c, duree) };
    });
  }

  // Pour la stratégie proposée par l'IA (§ 3.10) : services, arrêt et barrière (heure, et temps de course) de chaque ravitaillement, barrière de
  // l'arrivée, repères par heure. Jamais le nom d'un ravitaillement : c'est un lieu. Rien que des km : {} (ils partent déjà avec la course).
  function pourIA(c) {
    const D = Number(c.distance) || 0, kms = kmsDe(c).filter(k => !D || k < D), dits = kms.map(k => dit(c, k) || {});
    const limites = barrieres(c, dits.map(d => d.barriere).concat(c.barriere_arrivee)), g = Number(c.glucides_h) || 0, e = Number(c.eau_h) || 0;
    const barriere = l => (l ? Object.assign({ barriere: l.texte }, l.s == null ? {} : { barriere_temps_de_course: F.duree(l.s) }) : {});
    const l = kms.map((k, i) => Object.assign({ km: k }, SERVICES.some(s => dits[i][s[0]]) ? { services: SERVICES.filter(s => dits[i][s[0]] === true).map(s => s[1].toLowerCase()) } : {},
      arret(c, k) ? { arret_min: arret(c, k) / 60 } : {}, barriere(limites[i])));
    return Object.assign({}, l.some(x => Object.keys(x).length > 1) ? { ravitaillements: l } : {}, limites[kms.length] ? { arrivee: barriere(limites[kms.length]) } : {},
      g || e ? { reperes_par_heure: Object.assign({}, g ? { glucides_g: g } : {}, e ? { eau_ml: e } : {}) } : {});
  }
  const arrets = c => { const D = Number(c.distance) || 0; return kmsDe(c).filter(k => !D || k < D).reduce((s, k) => s + arret(c, k), 0); }; // secondes

  // Heure de passage : « 9 h 12 », « lun. 1 h 12 » le lendemain ; null sans heure de départ.
  function heure(c, s) {
    if (!c.heure || !c.date || c.date_approx) return null;
    const h = String(c.heure).split(':').map(Number), min = h[0] * 60 + (h[1] || 0) + Math.round(s / 60), jours = Math.floor(min / 1440), reste = min % 1440;
    const d = new Date(c.date + 'T12:00:00');
    d.setDate(d.getDate() + jours);
    return (jours ? F.JOURS[d.getDay()] + ' ' : '') + F.heure(Math.floor(reste / 60) + ':' + reste % 60);
  }
  const deux = (haut, bas) => '<span class="lp-h">' + haut + '</span>' + (bas ? '<span class="lp-b">' + bas + '</span>' : '');

  const signe = (s, m) => (m ? s : '') + F.nombre(m) + ' m';

  // Ce qui se touche : une ligne et son tronçon, du km a au km b.
  const touchable = (a, b) => ' role="button" tabindex="0" aria-pressed="false" data-lp-de="' + a + '" data-lp-a="' + b + '"';

  // Points clés (n° 83) : montée majeure (le plus de D+ d'un trait, 100 m au moins : les montées envoyées à l'IA, strategie.js), les 500 m les plus
  // raides (10 % au moins), la plus longue portion sans ravitaillement (en km-effort), la dernière montée. Rien sur un parcours sans relief.
  function pointsCles(c, t) {
    const T = window.mrtTrace, S = window.mrtStrategie, tr = t && S && S.troncons(t.points);
    if (!tr) return [];
    const montees = tr.montees_descentes.filter(x => x.sens === 'montée'), l = [], dixieme = k => Math.round(k * 10) / 10;
    // Une montée commence où le sol monte vraiment et finit en haut : les replats du bas et du haut (2 % du dénivelé, 3 m au moins) sont ôtés.
    const montee = (cle, nom, x) => {
      const n = Math.round((x.au_km - x.du_km) * 100), alts = Array.from({ length: n + 1 }, (_, i) => T.pente(t, x.du_km + i / 100).alt);
      const bas = Math.min(...alts), haut = Math.max(...alts), marge = Math.max(3, (haut - bas) * 0.02);
      const b = alts.findIndex(v => v >= haut - marge);
      let a = b;
      while (a > 0 && alts[a] > bas + marge) a--;
      const de = dixieme(x.du_km + a / 100), fin = Math.min(dixieme(x.du_km + b / 100), t.km);
      l.push({ cle, nom, de, a: fin, valeur: signe('+', x.denivele_m), detail: Math.round((alts[b] - alts[a]) / Math.max(1, (b - a) * 10) * 100) + ' % sur ' + km1(fin - de) + ' km' });
    };
    const majeure = montees.reduce((m, x) => (!m || x.denivele_m > m.denivele_m ? x : m), null), derniere = montees[montees.length - 1];
    if (majeure) montee('majeure', majeure === derniere && montees.length > 1 ? 'Montée majeure, la dernière' : 'Montée majeure', majeure);
    const r = T.raide(t);
    if (r && r.pente >= 10) l.push({ cle: 'raide', nom: 'Passage le plus raide', de: dixieme(r.de), a: dixieme(r.de) + 0.5, valeur: Math.round(r.pente) + ' %', detail: 'sur 500 m' });
    if (!l.length) return [];
    const x = lignes(c, t), poids = p => p.km - p.de + (p.dplus || 0) / 100;
    if (x.length > 1 && x.every(p => p.trace)) {
      const i = x.reduce((m, p, k) => (poids(p) > poids(x[m]) ? k : m), 0), p = x[i];
      l.push({ cle: 'ravitaillement', nom: 'Plus longue portion sans ravitaillement', de: p.de, a: p.fin, valeur: km1(p.km - p.de) + ' km', detail: p.duree > 0 ? '≈ ' + F.duree(p.duree) : '' });
    }
    if (derniere && derniere !== majeure) montee('derniere', 'Dernière montée', derniere);
    return l;
  }
  function pointsHtml(c, t) {
    const l = pointsCles(c, t);
    return l.length ? '<div class="lp-bloc lp-points mrt-rubrique" style="--lp-c:1"><h4 class="mrt-rub-titre">Points clés</h4><ul class="lp-liste">' + l.map(x =>
      '<li class="lp-ligne"' + touchable(x.de, x.a) + '><span class="lp-lieu">' + deux(x.nom, 'km ' + km1(x.de) + ' à ' + km1(x.a)) + '</span><span class="lp-n">' + deux(x.valeur, x.detail) + '</span></li>').join('') + '</ul></div>' : '';
  }

  // Barrière, À prévoir : une cellule du tableau sur ordinateur ; sous 900 px, une ligne avec son nom. Vide : « — » sur ordinateur seulement.
  const plus = (nom, haut, bas, alerte) => '<span class="lp-n lp-plus' + (haut ? '' : ' is-vide') + '"><span class="lp-nom">' + nom + '</span>' + deux(haut || '—', '') + (bas ? '<span class="lp-b' + (alerte ? ' is-retard' : '') + '">' + bas + '</span>' : '') + '</span>';

  // Titre du tableau, et son crayon (n° 87) hors lecture seule.
  const titre = editer => '<div class="lp-titre"><h4 class="mrt-rub-titre">Ravitaillements</h4>' + (editer ? '<button type="button" class="mrt-rond" data-lp="modifier" aria-label="Modifier les ravitaillements" title="Modifier les ravitaillements">' + window.mrtIcone.crayon + '</button>' : '') + '</div>';
  // « 40 min », « 1 h 15 » ; « 1,65 L » à partir d'un litre.
  const ecart = s => { const m = Math.round(Math.abs(s) / 60); return m < 60 ? m + ' min' : F.heure(Math.floor(m / 60) + ':' + m % 60); };
  const texteMarge = s => ecart(s) + (Math.round(s / 60) < 0 ? ' de retard' : ' d\'avance');
  const texteEau = ml => (ml < 1000 ? ml + ' ml' : F.nombre(ml / 1000) + ' L');
  const METEO = 'Météo à l\'heure et à l\'altitude du passage.';
  // Météo possible à chaque passage : à partir de J-15, avec un tracé qui donne le lieu.
  const meteoDe = (c, t, l) => !!(t && window.mrtMeteo && window.mrtMeteo.passages && window.mrtMeteo.prevue(c) && c.heure && l.some(x => x.trace && x.passage));

  function tableau(c, t, editer) {
    const l = lignes(c, t);
    if (!l.length) return '';
    const relief = l.some(x => x.dplus != null), temps = l.some(x => x.rang && x.passage); // l'arrivée seule n'apprend rien
    // Colonnes de plus, vides le plus souvent : absentes sans donnée ; sous 900 px, elles deviennent des lignes sous les chiffres.
    const limites = l.some(x => x.barriere), aPrevoir = l.some(x => x.prevoir), meteo = meteoDe(c, t, l);
    const colonnes = ' style="--lp-c:' + (1 + relief + temps) + ';--lp-x:' + (limites + aPrevoir) + '"';
    const corps = l.map(x => {
      const p = x.passage, est = p && p.estime ? '≈ ' : '', h = p && heure(c, p.s);
      return '<li class="lp-ligne"' + (x.trace ? touchable(x.de, x.fin) : '') + '>' +
        '<span class="lp-lieu">' + deux(esc(x.nom), x.services.join(' · ')) + (meteo ? '<span class="lp-b lp-meteo"></span>' : '') + '</span>' +
        '<span class="lp-n">' + deux(km1(x.km), '+' + km1(x.km - x.de) + ' km') + '</span>' +
        (relief ? '<span class="lp-n">' + (x.dplus == null ? deux('—') : deux(signe('+', x.dplus), signe('−', x.dmoins))) + '</span>' : '') +
        (temps ? '<span class="lp-n">' + (!p ? deux('—') : h ? deux(est + h, F.duree(p.s)) : deux(est + F.duree(p.s))) + (x.arret ? '<span class="lp-b lp-arret">arrêt ' + ecart(x.arret) + '</span>' : '') + '</span>' : '') +
        (x.arret ? '<span class="lp-plus lp-seul"><span class="lp-nom">Arrêt</span><span class="lp-h">' + ecart(x.arret) + '</span></span>' : '') +
        (limites ? plus('Barrière', x.barriere, x.marge == null ? '' : texteMarge(x.marge), Math.round(x.marge / 60) < 0) : '') +
        (aPrevoir ? plus('À prévoir', x.prevoir && (x.prevoir.glucides ? F.nombre(x.prevoir.glucides) + ' g' : texteEau(x.prevoir.eau)), x.prevoir && x.prevoir.glucides && x.prevoir.eau ? texteEau(x.prevoir.eau) : '') : '') + '</li>';
    }).join('');
    // D'où viennent les heures, et le geste.
    const pa = passages(c, t), estime = l.some(x => x.passage && x.passage.estime), strat = pa && pa.strategie && l.some(x => x.passage && !x.passage.estime);
    const notes = [];
    if (strat) notes.push('Passages de ta stratégie' + (estime ? ' ; ≈ : estimés entre deux selon ' + pa.mesure + '.' : '.'));
    else if (estime) notes.push('≈ : estimé d\'après ton objectif, réparti selon ' + pa.mesure + (l.some(x => x.arret) ? ', arrêts compris.' : '.'));
    if (l.some(x => x.marge != null)) notes.push('Marge : à la sortie du ravitaillement.');
    const reperes = [c.glucides_h ? F.nombre(c.glucides_h) + ' g de glucides' : '', c.eau_h ? F.nombre(c.eau_h) + ' ml d\'eau' : ''].filter(Boolean).join(' et ') + ' par heure';
    if (aPrevoir) notes.push('À prévoir depuis le ravitaillement précédent : ' + reperes + '.');
    else if ((c.glucides_h || c.eau_h) && c.etat === 'a_venir') notes.push('À prévoir (' + reperes + ') : ' + (tempsVise(c.objectif) ? 'les passages ne peuvent pas être estimés.' : 'il manque un temps visé dans l\'objectif de la course.'));
    if (meteo) notes.push(METEO);
    return '<div class="lp-bloc lp-ravitos mrt-rubrique' + (meteo || l.some(x => x.rang && detail(c, x.km)) ? ' is-nommes' : '') + (limites || aPrevoir ? ' is-plus' : '') + '"' + colonnes + '>' + titre(editer) +
      '<p class="lp-tete" aria-hidden="true"><span>Lieu</span><span>Km</span>' + (relief ? '<span>D+ / D−</span>' : '') + (temps ? '<span>Passage</span>' : '') + (limites ? '<span class="lp-plus">Barrière</span>' : '') + (aPrevoir ? '<span class="lp-plus">À prévoir</span>' : '') + '</p>' +
      '<ul class="lp-liste">' + corps + '</ul>' + (notes.length ? '<p class="lp-note">' + notes.join(' ') + '</p>' : '') + '</div>';
  }
  // Météo de chaque passage (n° 98) : ciel, température et pluie, posés dans les lignes du tableau dès qu'ils sont lus ; rien si le service ne répond pas.
  async function meteos(el, c, t) {
    const l = lignes(c, t), places = [...el.querySelectorAll('.lp-ravitos .lp-meteo')];
    if (!places.length || !meteoDe(c, t, l)) return;
    const depart = new Date(c.date + 'T' + String(c.heure).slice(0, 5) + ':00Z').getTime();
    const points = l.map(x => (x.trace && x.passage ? Object.assign(window.mrtTrace.lieu(t, x.fin), { quand: new Date(depart + x.passage.s * 1000).toISOString().slice(0, 13) }) : null));
    // L'attente à droite du titre, une seule pour toutes les lignes.
    const titreT = el.querySelector('.lp-ravitos .mrt-rub-titre');
    titreT.insertAdjacentHTML('afterend', window.mrtPatience('Chargement de la météo…'));
    const traits = titreT.nextElementSibling;
    const r = await window.mrtMeteo.passages(points).catch(e => { console.warn(e); return null; });
    traits.remove();
    if (!places[0].isConnected) return; // redessiné entre-temps
    places.forEach((p, i) => { if (r && r[i]) p.innerHTML = r[i]; else p.remove(); });
    if (!r) { const n = el.querySelector('.lp-ravitos .lp-note'); if (n) n.textContent = n.textContent.replace(METEO, 'Météo indisponible pour l\'instant.'); }
  }
  // Course à venir sans ravitaillement : le titre et le bouton de la saisie, à la même place (n° 82).
  const vide = (c, editer) => (editer && c.etat === 'a_venir' && !kmsDe(c).length
    ? '<div class="lp-bloc lp-vide mrt-rubrique"><h4 class="mrt-rub-titre">Ravitaillements</h4><button type="button" class="mrt-btn" data-lp="modifier" title="Ajouter un ravitaillement" aria-label="Ajouter un ravitaillement">' + window.mrtIcone.plus + 'Ravitaillement</button></div>' : '');

  const html = (c, edition) => { const h = tableau(c, null, false); return h || c.gpx || edition ? '<div class="lp mrt-rubrique">' + h + '</div>' : ''; };

  // Le profil hors de l'écran (téléphone, bas du tableau) : la page remonte à la carte, sans quoi le geste ne montrerait rien.
  function amener(zone) {
    const r = (zone.querySelector('.tr-profil') || zone).getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= innerHeight) return;
    zone.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function remplir(el, c, p) {
    if (!el) return;
    const E = window.mrtSaisieParcours;
    el.__lp = Object.assign({ montrer() {}, ravitos() {}, poser() { return false; } }, p);
    // Saisie en cours : elle reste, le tracé qui vient d'être lu prend ses ravitaillements.
    if (el.__lpRelier) { el.__lpRelier(); return; }
    // Les points clés, une seconde fois dans la zone du tracé : la carte en plein écran cache le reste de la page (trace.css, tr-cles).
    const copie = () => el.__lp.zone && el.__lp.zone.querySelector('.tr-cles');
    const dessiner = () => { const q = el.__lp, points = pointsHtml(c, q.trace), z = copie(); el.innerHTML = points + (tableau(c, q.trace, !!(q.editer && E)) || vide(c, q.editer && E)); if (z) z.innerHTML = points; meteos(el, c, q.trace); };
    dessiner();
    if (el.__lpBranche) { if (el.__lpSuivre) el.__lpSuivre(); return; }
    el.__lpBranche = true;
    // À la souris, le tronçon suit la ligne survolée ; un clic, un toucher ou Entrée le garde (et amène le profil à l'écran), un second le rend.
    let survolee = null;
    const montrer = l => { if (l) el.__lp.montrer(Number(l.dataset.lpDe), Number(l.dataset.lpA)); else el.__lp.montrer(); };
    const gardee = () => el.querySelector('[data-lp-de][aria-pressed="true"]');
    // La même ligne dans la page et en plein écran : les deux s'allument ensemble.
    const allumer = l => [el, copie()].forEach(h => h && h.querySelectorAll('[data-lp-de]').forEach(x =>
      x.setAttribute('aria-pressed', l && (x === l || (!!x.closest('.lp-points') && !!l.closest('.lp-points') && x.dataset.lpDe === l.dataset.lpDe && x.dataset.lpA === l.dataset.lpA)) ? 'true' : 'false')));
    const choisir = l => {
      const on = l.getAttribute('aria-pressed') !== 'true';
      allumer(on ? l : null);
      montrer(on ? l : survolee);
      if (on && el.__lp.zone && el.contains(l)) amener(el.__lp.zone);
    };
    const survoler = l => { if (l !== survolee) { survolee = l; montrer(l || gardee()); } };
    // Crayon (n° 87) ou « Ajouter un ravitaillement » (82) : la saisie prend la place du tableau ; la carte et le profil suivent la frappe.
    const saisir = () => {
      const place = el.querySelector('.lp-ravitos, .lp-vide'), hote = document.createElement('div');
      let s = null;
      hote.className = 'lp-bloc lp-saisie mrt-rubrique';
      survolee = null;
      allumer(null);
      montrer(null);
      place.replaceWith(hote);
      const suivre = () => { if (s) el.__lp.ravitos(s.saisis()); };
      el.__lpRelier = () => { suivre(); s.profil(el.__lp.poser(s.poser)); }; // le profil sert aussi à placer (n° 93)
      E.ouvrir(hote, {
        titre: 'Ravitaillements', course: c,
        corps: zone => {
          s = E.ravitaillements(zone, { course: c, lieux: 'ravitaillements_details' in c, reperes: 'glucides_h' in c, premiere: true, change: suivre });
          el.__lpRelier();
          return { lire: () => s.lire(distance(c, el.__lp.trace)), etat: s.etat };
        },
        fin: () => {
          el.__lpRelier = null;
          el.__lp.poser(null);
          dessiner();
          el.__lp.ravitos({ ravitaillements_km: c.ravitaillements_km, ravitaillements_details: c.ravitaillements_details });
          const b = el.querySelector('[data-lp="modifier"]');
          if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
        }
      });
    };
    const suivreLignes = h => {
      h.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') survoler(e.target.closest('[data-lp-de]')); });
      h.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') survoler(null); });
      h.addEventListener('click', e => { if (e.target.closest('[data-lp="modifier"]')) { saisir(); return; } const l = e.target.closest('[data-lp-de]'); if (l) choisir(l); });
      h.addEventListener('keydown', e => { const l = e.target.closest('[data-lp-de]'); if (l && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choisir(l); } });
    };
    suivreLignes(el);
    // La copie n'existe qu'une fois le tracé dessiné : branchée à ce moment-là, une seule fois.
    el.__lpSuivre = () => { const z = copie(); if (z && !z.__lp) { z.__lp = true; suivreLignes(z); } };
    el.__lpSuivre();
  }

  window.mrtLectureParcours = { tempsVise, pourIA, arrets, html, remplir, lignes, pointsCles, detail, SERVICES };
})();
