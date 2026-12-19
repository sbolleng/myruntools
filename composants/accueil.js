// ===== Accueil : la page en un coup d'œil =====
//
// Décrit par docs/specification-generale.md (§ 5 bis) ; style : composants/accueil.css.
// renderAccueil(el, courses, prefs) dessine Aujourd'hui (toujours en tête, Demain en dernière ligne), puis les blocs choisis
// dans les Préférences (preferences.accueil_blocs, dans l'ordre ; vide : les blocs par défaut, mrtBlocsAccueil) :
// deux colonnes sur ordinateur (Aujourd'hui à gauche, les blocs à droite), une sur téléphone.
(function () {
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // Dates, durées, allures : les formats communs (en-tete.js).
  const { date: dateCourte, duree, allure } = window.mrtFormat;
  const pageCourse = c => 'course.html?id=' + encodeURIComponent(c.id);

  // Blocs affichés : mrtBlocsAffiches (donnees.js), aussi lu par l'en-tête.

  const bloc = (id, titre, lien, corps, bientot) => '<section class="ac-bloc' + (bientot ? ' is-bientot' : '') + '" data-bloc="' + id + '">' +
    '<h2 class="ac-titre"><span>' + esc(titre) + (bientot ? ' · bientôt' : '') + '</span>' + (lien ? '<a class="mrt-lien" href="' + lien[0] + '">' + esc(lien[1]) + window.mrtIcone.droite + '</a>' : '') + '</h2>' + corps + '</section>';
  const vide = t => '<p class="ac-vide">' + esc(t) + '</p>';

  const pad = n => String(n).padStart(2, '0');
  const jourIso = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  // Course confirmée dont la date est passée et dont le résultat n'est pas saisi (état À venir).
  const enRetard = c => c.etat === 'a_venir' && c.statut === 'confirmee' && !!c.date && c.date < jourIso();

  // Jours entre aujourd'hui et une date ISO (0 : aujourd'hui).
  const joursAvant = iso => { const [a, m, j] = String(iso).split('-').map(Number), d = new Date(); return Math.round((Date.UTC(a, m - 1, j) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); };

  const F = window.mrtFormat;
  const plusJours = (iso, n) => { const [a, m, j] = String(iso).split('-').map(Number), d = new Date(a, m - 1, j + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const heureMaintenant = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const jourCourt = iso => F.date(iso, { semaine: true, annee: false });
  const dureeTxt = sec => window.mrtFormat.duree(sec);
  // Nom d'une séance sur une ligne : son libellé (ou son type), sa durée.
  const nomSeance = x => { const P = window.mrtPreparation; return esc(x.libelle || (P && P.TYPES && P.TYPES[x.type]) || x.type || 'Séance') + (x.duree_s ? ' · ' + esc(dureeTxt(x.duree_s)) : ''); };

  // ----- Jour J (spécification générale, § 5 ter) : de la veille à 12 h à la fin du jour de la prochaine course confirmée -----
  const jourJ = courses => {
    const jour = jourIso();
    const c = window.mrtCoursesRoute(courses).find(x => x.statut === 'confirmee' && x.date >= jour && !x.date_approx);
    if (!c) return null;
    return c.date === jour || (plusJours(c.date, -1) === jour && heureMaintenant() >= '12:00') ? c : null;
  };
  window.mrtJourJ = jourJ;

  // ----- Inscriptions à faire : pas inscrit, Option ou Confirmée (une course repérée n'est qu'en veille), ouverture connue au jour près ; de la veille de l'ouverture à la course -----
  const inscritsDuJour = new Set(); // cochées pendant la visite : la ligne reste, faite
  const inscriptions = courses => {
    const jour = jourIso();
    return courses.filter(c => c.etat === 'a_venir' && ['option', 'confirmee'].includes(c.statut) && c.ouverture_inscriptions && !c.ouverture_approx &&
      (!c.date || c.date >= jour) && plusJours(c.ouverture_inscriptions, -1) <= jour && (!c.inscrit || inscritsDuJour.has(c.id)))
      .sort((a, b) => (a.ouverture_inscriptions < b.ouverture_inscriptions ? -1 : 1));
  };
  const etatInscription = c => {
    const jour = jourIso(), o = c.ouverture_inscriptions, h = c.ouverture_heure ? String(c.ouverture_heure).slice(0, 5) : '';
    if (o > jour) return '<span class="ac-ouvre">ouvre demain' + (h ? ' à ' + esc(F.heure(h)) : '') + '</span>';
    if (o === jour && h && h > heureMaintenant()) return '<span class="ac-ouvre">ouvre aujourd\'hui à ' + esc(F.heure(h)) + '</span>';
    const C = window.mrtCartes, url = C && C.lienSur(c.inscription) ? c.inscription : '';
    return url ? '<a class="ob-ins is-ouvert" href="' + esc(url) + '" target="_blank" rel="noopener">Inscription ouverte ' + C.FLECHE + '</a>' : '<span class="ob-ins is-ouvert">Inscription ouverte</span>';
  };

  // Carte de la prochaine course (18 déc. 2026, comme les cartes de Ma saison) : titre (13) et chevron, nom (14), lieu · format (29),
  // puis des lignes à libellé : Date (44), Distance (45), Objectif (46), Inscription (15) s'il reste quelque chose à faire ;
  // puis la tuile météo (36, à partir de J-15). Ni chrono (les jours sont sur le profil de la saison), ni rôle, ni miniature. Toute la carte ouvre la course.
  function carteCourse(c, titre) {
    const C = window.mrtCartes;
    const quand = [c.date_approx ? F.date(c.date.slice(0, 7)) : jourCourt(c.date), c.heure && !c.date_approx ? F.heure(String(c.heure).slice(0, 5)) : ''].filter(Boolean).join(' · ');
    const ligne = (lib, html) => '<div class="ob-ligne"><span class="ob-lib">' + lib + '</span><span class="ob-val">' + html + '</span></div>';
    // L'inscription seulement s'il reste quelque chose à faire (ouverture à renseigner, inscription ouverte…), sans lien : la carte en est un.
    const ins = C.dossardEtat(c) === 'inscrit' ? '' : C.dossardHtml(c, true).replace(/<a [^>]*>/, '<span class="ob-ins is-saisie">').replace('</a>', '</span>');
    const meteo = window.mrtMeteo && !c.date_approx && joursAvant(c.date) <= 15 ? window.mrtMeteo.html(c) : '';
    const info = C.lieuFormat(c), dist = C.distance(c);
    return '<div class="ac-course"><h2 class="ac-titre"><span>' + esc(titre) + '</span>' + window.mrtIcone.droite + '</h2>' +
      '<a class="ac-course-l1" href="' + pageCourse(c) + '"><b class="ac-course-nom">' + esc(window.mrtNomCourse(c)) + '</b></a>' +
      (info ? '<span class="ac-course-l2">' + esc(info) + '</span>' : '') +
      '<div class="ob-lignes ac-lignes ac-course-lignes">' + ligne('Date', esc(quand)) + (dist ? ligne('Distance', esc(dist)) : '') +
      (c.objectif ? ligne('Objectif', '<span class="ob-cible">' + esc(c.objectif) + '</span>') : '') + (ins ? ligne('Inscription', ins) : '') + '</div>' +
      meteo + '</div>';
  }

  const BLOCS = {
    // La prochaine course confirmée de la feuille de route.
    prochaine: (courses, prefs, nutrition) => {
      const c = window.mrtCoursesRoute(courses).find(x => x.statut === 'confirmee' && x.date >= jourIso());
      if (!c) return bloc('prochaine', 'Prochaine course', ['objectif.html', 'Ma saison'], vide('Aucune course confirmée à venir.'));
      // Cinq jours avant (Logistique) : « Ta course approche », avec logement, transport et matos sous la carte.
      const proche = !c.date_approx && joursAvant(c.date) <= 5;
      // Le jour de la course, avec un résumé de stratégie (préparé depuis la page de la course) : le mode course est là, sans bouton (Objectif, § 3.11).
      const jourJ = !c.date_approx && c.date === jourIso() && !(nutrition && nutrition.lectureSeule) && c.strategie_course && Array.isArray(c.strategie_course.passages) && c.strategie_course.passages.length;
      return '<section class="ac-bloc" data-bloc="prochaine">' + (jourJ ? '<div class="ac-mode-course" data-course="' + esc(c.id) + '"></div>' : '') +
        carteCourse(c, jourJ ? 'C\'est aujourd\'hui' : proche ? 'Ta course approche' : 'Prochaine course') +
        (proche ? '<div class="lg-approche" data-course="' + esc(c.id) + '"></div>' : '') + '</section>';
    },
    pensebete: () => bloc('pensebete', 'Pense-bête', null, vide('Rappels tirés de tes courses (inscriptions, objectifs à fixer) et notes perso.'), true),
    // Le bilan du jour et l'ajout en une touche (nutrition.js, renderNutritionAccueil).
    // « Ma nutrition → » : le lien de titre commun (comme « Feuille de route → »), vers la page, sous son nom du menu.
    nutrition: () => '<section class="ac-bloc" data-bloc="nutrition"><h2 class="ac-titre"><span>Calories du jour</span><a class="mrt-lien" href="nutrition.html">Ma nutrition' + window.mrtIcone.droite + '</a></h2><div class="nu-accueil"></div></section>',
    // La dernière course courue ; son nom ouvre son résultat (la page de la course, en modale).
    derniere: courses => {
      const c = courses.filter(x => x.etat === 'courue' && x.date).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
      if (!c) return bloc('derniere', 'Dernière course', ['palmares.html', 'Mon palmarès'], vide('Aucune course courue pour l\'instant.'));
      const temps = c.dnf ? 'DNF' : c.temps != null ? duree(c.temps) + (c.allure ? ' · ' + allure(c.allure) : '') : '—';
      const ligne = (lib, html) => '<div class="ob-ligne"><span class="ob-lib">' + lib + '</span><span class="ob-val">' + html + '</span></div>';
      return bloc('derniere', 'Dernière course', ['palmares.html', 'Mon palmarès'],
        '<div class="ob-lignes ac-lignes">' + ligne('Course', '<a href="' + pageCourse(c) + '">' + esc(window.mrtNomCourse(c)) + '</a>') + ligne('Date', esc(dateCourte(c.date))) + ligne('Temps', esc(temps)) + '</div>');
    }
  };

  // ----- Aujourd'hui : en tête de page, une seule liste à cocher (spécification générale, § 5 bis) -----
  // Jour J, courses en retard, course du jour, inscriptions à faire, séances du jour ; une ligne faite descend, estompée.
  function aujourdhui(courses, nutrition) {
    // Toujours affiché (décidé le 27 nov. 2026) ; en lecture seule, sans case ni saisie.
    const nu = nutrition || {}, lecture = !nutrition || !!nutrition.lectureSeule;
    const jour = jourIso();
    // La case commune (mrt-coche) : 44 px touchables sur écran tactile, sans libellé à côté (il est dans aria-label).
    const case_ = (attr, fait, label) => (lecture ? '' : '<label class="mrt-coche"><input type="checkbox" ' + attr + (fait ? ' checked' : '') + ' aria-label="' + label + '"></label>');
    // Une ligne : la case, puis le nom (une ligne, coupé au besoin) et, dessous, « type · état » en petit.
    const corps = (nom, meta) => '<span class="ac-jour-corps"><span class="ac-jour-nom">' + nom + '</span><span class="ac-jour-meta">' + meta + '</span></span>';
    const ligne = (contenu, fait) => '<li class="ac-jour-ligne' + (fait ? ' is-fait' : '') + '">' + contenu + '</li>';
    const tete = [], aFaire = [], faits = [];
    const j = lecture ? null : jourJ(courses);
    if (j) tete.push('<li class="ac-jour-ligne ac-jourj"><span class="ac-jour-type">Jour J</span><a href="' + pageCourse(j) + '">' + esc(window.mrtNomCourse(j)) + window.mrtIcone.droite + '</a></li>');
    courses.filter(enRetard).sort((a, b) => (a.date < b.date ? -1 : 1)).forEach(c => aFaire.push(ligne(case_('data-course-faite="' + esc(c.id) + '"', false, 'Marquer comme courue') +
      corps('<a href="' + pageCourse(c) + '">' + esc(window.mrtNomCourse(c)) + '</a>', 'Course · <span class="ac-retard">en retard · ' + esc(dateCourte(c.date)) + ' · saisis ton résultat</span>'))));
    courses.filter(c => c.etat === 'a_venir' && c.date === jour && !c.date_approx && c.statut !== 'a_surveiller')
      .forEach(c => tete.push(ligne(corps('<a href="' + pageCourse(c) + '">' + esc(window.mrtNomCourse(c)) + '</a>', 'Course · aujourd\'hui'))));
    if (!lecture) inscriptions(courses).forEach(c => {
      const fait = inscritsDuJour.has(c.id);
      (fait ? faits : aFaire).push(ligne(case_('data-inscrit="' + esc(c.id) + '"' + (fait ? ' disabled' : ''), fait, 'Inscrit') +
        corps('<a href="' + pageCourse(c) + '">' + esc(window.mrtNomCourse(c)) + '</a>', (fait ? 'Inscription · inscrit' : (o => /ac-ouvre/.test(o) ? 'Inscription · ' + o : o)(etatInscription(c)))), fait)); // « Inscription ouverte » se suffit
    });
    (lecture ? [] : (nu.seances || []).filter(x => x.date === jour && x.etat !== 'proposee')).forEach(x => {
      const fait = !!x.faite, P = window.mrtPreparation;
      (fait ? faits : aFaire).push(ligne(case_('data-faite="' + esc(x.id) + '"', fait, 'Faite') +
        corps(esc(x.libelle || (P && P.TYPES && P.TYPES[x.type]) || x.type), esc((P && P.TYPES && P.TYPES[x.type]) || x.type) + (x.duree_s ? ' · ' + esc(dureeTxt(x.duree_s)) : '')), fait));
    });
    const lignes = tete.concat(aFaire, faits), total = aFaire.length + faits.length;
    return '<section class="ac-bloc ac-aujourdhui" data-bloc="aujourdhui"><h2 class="ac-titre"><span><span class="ac-titre-t">Aujourd\'hui · ' + esc(jourCourt(jour)) + '</span>' +
      (total && !lecture ? ' <span class="ac-compte" aria-label="' + faits.length + ' fait sur ' + total + '">' + faits.length + '/' + total + '</span>' : '') + '</span>' +
      '<a class="mrt-lien" href="calendrier.html">Calendrier' + window.mrtIcone.droite + '</a></h2>' +
      (lignes.length ? '<ul class="ac-jour">' + lignes.join('') + '</ul>' : vide('Rien de prévu aujourd\'hui.')) + demain(courses, nu, lecture) + '</section>';
  }

  // Demain (9, 10 ; 12 déc. 2026) : la dernière ligne d'Aujourd'hui, sous un filet ; « 7 jours › » déplie dessous les sept prochains jours
  // (séances et courses, un jour par ligne).
  function demain(courses, nu, lecture) {
    const seances = lecture ? [] : (nu.seances || []).filter(x => x.etat !== 'proposee');
    const duJour = iso => courses.filter(c => c.etat === 'a_venir' && c.date === iso && !c.date_approx && c.statut === 'confirmee').map(c => '<a href="' + pageCourse(c) + '">' + esc(window.mrtNomCourse(c)) + '</a>')
      .concat(seances.filter(x => x.date === iso).map(nomSeance));
    const jour = jourIso(), lignes = [];
    for (let i = 1; i <= 7; i++) { const iso = plusJours(jour, i), l = duJour(iso); if (l.length) lignes.push('<li><span class="ac-jour-type">' + esc(jourCourt(iso)) + '</span> ' + l.join(' · ') + '</li>'); }
    const d = duJour(plusJours(jour, 1));
    return '<div class="ac-demain"><p class="ac-demain-l"><span class="ac-jour-type">Demain</span><span class="ac-demain-v">' + (d.length ? d.join(' · ') : '<span class="ac-vide">Rien de prévu</span>') + '</span>' +
      '<button type="button" class="mrt-lien ac-7j" aria-expanded="false">7 jours' + window.mrtIcone.droite + '</button></p>' +
      '<ul class="ac-semaine" hidden>' + (lignes.length ? lignes.join('') : '<li class="ac-vide">Rien de prévu ces sept jours.</li>') + '</ul></div>';
  }

  // Barre d'ajout (n° 18, 19) : collée en bas sur téléphone ; sur ordinateur, en bas à droite du grand en-tête (en haut de la page
  // quand En un coup d'œil n'est pas la page de démarrage). Un seul principal :
  // le repas quand Nutrition est au menu, sinon la séance.
  function barreAjout(prefs) {
    const avecNutrition = window.mrtModulesAffiches(prefs).some(m => m.nom === 'Nutrition');
    const plus = window.mrtIcone.plus, N = window.mrtNutrition || {};
    const bouton = (rapide, nom, quoi, principal, picto) => '<button type="button" class="nu-tuile mrt-btn' + (principal ? ' is-principal' : '') + '" data-rapide="' + rapide + '" title="Ajouter ' + quoi + '" aria-label="Ajouter ' + quoi + '">' + plus + '<span class="nu-tuile-l">' + nom + '</span>' + (picto || '') + '</button>';
    // Mêmes boutons que Ma nutrition : Repas (principal) à gauche, Séance à droite, « + » et picto.
    return '<div class="ac-barre">' + (avecNutrition ? bouton('repas', 'Repas', 'un repas', true, N.PICTO_ASSIETTE) : '') +
      bouton('activite', 'Séance', 'une séance', !avecNutrition, N.PICTO_SEANCE) + '</div>';
  }

  // Liens du bas de page : Dernière course (17), quand son bloc n'est pas choisi ; Ajouter des modules (43, ordinateur ; sur téléphone,
  // la dernière ligne du menu), tant qu'un module à cocher manque au menu : il ouvre la section Menu des Préférences. Pas sur le site d'un autre,
  // ni tant que Découvrir MyRunTools est là (il en tient lieu).
  function liens(courses, blocs, prefs, plusModules) {
    const ids = blocs.map(b => b.id), l = [];
    const der = courses.filter(x => x.etat === 'courue' && x.date).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (!ids.includes('derniere') && der) l.push('<a class="mrt-lien" href="' + pageCourse(der) + '">Dernière course' + window.mrtIcone.droite + '</a>');
    const affiches = window.mrtModulesAffiches(prefs).map(m => m.nom);
    if (plusModules && window.mrtModules.some(m => m.page && m.defaut === false && !affiches.includes(m.nom)))
      l.push('<a class="mrt-lien ac-plus-modules" href="preferences.html#bloc-menu">Ajouter des modules' + window.mrtIcone.droite + '</a>');
    return l.length ? '<p class="ac-liens">' + l.join('') + '</p>' : '';
  }

  // ----- Premiers pas : un compte neuf, en tête de page ; deux étapes, cochées une fois faites ; le bloc disparaît quand les deux le sont -----
  // nutrition.entrainement : la ligne de profil_entrainement (undefined tant qu'elle n'est pas lue : pas de bloc) ;
  // nutrition.ouvrirProfil() : le profil express ; nutrition.ajouterCourse() : la fiche d'ajout d'une course.
  // Troisième étape, facultative (elle ne retient pas le bloc) : Strava, un lien vers la section Strava de Mon profil, où est le bouton officiel.
  // nutrition.strava : l'état de la connexion (strava.js ; undefined tant qu'il n'est pas lu : pas d'étape).
  const strava = nutrition => {
    if (!window.mrtStrava || nutrition.strava === undefined) return '';
    const fait = !!(nutrition.strava && nutrition.strava.etat === 'connecte');
    return '<li class="ac-pas' + (fait ? ' is-fait' : '') + '" data-pas="strava"><span class="ac-pas-n" aria-hidden="true">' + (fait ? '✓' : 3) + '</span>' +
      '<span class="ac-module"><b>Strava</b><span>Facultatif : tes séances arrivent d\'elles-mêmes.</span></span>' +
      (fait ? '<span class="ac-pas-fait">Fait</span>' : '<a class="mrt-btn" href="profil.html#connexions">Connecter Strava</a>') + '</li>';
  };
  const premiers = (courses, nutrition) => {
    if (!nutrition || nutrition.lectureSeule || nutrition.entrainement === undefined || !window.mrtProfil) return '';
    const profil = window.mrtProfil.expressFait(nutrition.profil, nutrition.entrainement), course = courses.length > 0;
    if (profil && course) return '';
    const etape = (n, cle, nom, aide, fait, bouton) => '<li class="ac-pas' + (fait ? ' is-fait' : '') + '" data-pas="' + cle + '"><span class="ac-pas-n" aria-hidden="true">' + (fait ? '✓' : n) + '</span>' +
      '<span class="ac-module"><b>' + nom + '</b><span>' + aide + '</span></span>' +
      (fait ? '<span class="ac-pas-fait">Fait</span>' : '<button type="button" class="mrt-btn' + (premier(cle) ? ' is-principal' : '') + '" data-premier="' + cle + '">' + bouton + '</button>') + '</li>';
    // Trois étapes de même rang, en bouton secondaire ; un seul principal par écran (design, § 1) : celui de la première étape à faire.
    const premier = cle => cle === (!profil ? 'profil' : 'course');
    return '<section class="ac-bloc ac-premiers" data-bloc="premiers"><h2 class="ac-titre"><span>Premiers pas</span></h2><ol>' +
      etape(1, 'profil', 'Mon profil', 'Quelques questions, pour ton plan et ta nutrition.', profil, 'Compléter') +
      etape(2, 'course', 'Ma première course', 'Une course à venir, ou déjà courue.', course, window.mrtIcone.plus + 'Course') + strava(nutrition) + '</ol></section>';
  };

  // ----- Découvrir MyRunTools : chaque module, dans l'ordre où il sert, une phrase et sa case « Au menu » ; jusqu'à « J'ai compris » -----
  // Affiché quand preferences.decouverte_vue vaut false (compte neuf) ; absent (colonne pas encore créée) : jamais.
  const DECOUVRIR = [
    ['Courses à surveiller', 'Toutes les courses qui t\'intéressent : repérées, en option, confirmées ou déjà courues.'],
    ['Objectif', 'Le chemin vers ton Objectif principal, ton cap : les courses à venir, dans l\'ordre.'],
    ['Profil', 'Qui tu es, comment tu t\'entraînes : il règle Mon plan et Nutrition.'],
    ['Préparation', 'Ta préparation en phases, et des séances proposées.'],
    ['Calendrier', 'Tes séances et tes courses, jour par jour.'],
    null, // les options
    ['Palmarès', 'Tes résultats et ta progression.'],
    ['Stats', 'Ta progression mois par mois, tes meilleurs temps et une analyse.'],
    ['Nutrition', 'Ton besoin du jour et ton journal des repas.']
  ];
  const decouverteAffichee = (prefs, nutrition) => !!nutrition && !nutrition.lectureSeule && !!prefs && prefs.decouverte_vue === false;
  const decouverte = prefs => {
    const affiches = window.mrtModulesAffiches(prefs).map(m => m.nom);
    const ligne = ([nom, aide]) => {
      const m = window.mrtModules.find(x => x.nom === nom);
      if (!m) return '';
      return '<li><span class="ac-module"><b>' + esc(m.libelle || m.nom) + '</b><span>' + esc(aide) + '</span></span>' +
        '<label class="ac-au-menu"><input type="checkbox" data-menu="' + esc(nom) + '"' + (affiches.includes(nom) ? ' checked' : '') + '> Au menu</label></li>';
    };
    return '<section class="ac-bloc ac-decouverte" data-bloc="decouverte"><h2 class="ac-titre"><span>Découvrir MyRunTools</span><button type="button" class="mrt-btn" data-compris>J\'ai compris</button></h2><ul>' +
      DECOUVRIR.map(x => (x ? ligne(x) : '</ul><p class="fc-libelle ac-options">Options</p><ul>')).join('') + '</ul></section>';
  };

  // nutrition : { profil, id, seances, semaines, lectureSeule, … } (page index.html).
  window.renderAccueil = function (el, courses, prefs, nutrition) {
    // Aucune course : les blocs qui en montrent une (Prochaine course, Dernière course) attendent la première.
    const SANS = ['prochaine', 'derniere'];
    const blocs = window.mrtBlocsAffiches(prefs).filter(b => courses.length || !SANS.includes(b.id));
    // Compte neuf (aucune course) : les Premiers pas et la découverte seuls ; le reste de la page vient avec la première course.
    // La découverte, tant qu'elle est là, tient lieu d'« Ajouter des modules ».
    const pas = premiers(courses, nutrition), dec = decouverteAffichee(prefs, nutrition) ? decouverte(prefs) : '';
    const lecture = !nutrition || !!nutrition.lectureSeule, complet = !(pas && !courses.length);
    // Barre d'ajout : absente d'un site partagé et d'un compte sans course ; tant que les Premiers pas sont là, ses boutons
    // passent en secondaire (un seul principal par écran : celui des Premiers pas).
    const barre = !lecture && complet ? (pas ? barreAjout(prefs).replace(/ is-principal/g, '') : barreAjout(prefs)) : '';
    // Sur ordinateur, la barre est en tête du contenu, juste avant Aujourd'hui (après les Premiers pas), alignée à droite ;
    // sur téléphone, collée en bas de l'écran (accueil.css).
    // Aujourd'hui sur toute la largeur, puis les blocs choisis en une rangée de cartes de même hauteur (une colonne sur téléphone).
    const cartes = complet ? blocs.map(b => BLOCS[b.id](courses, prefs, nutrition)).filter(Boolean) : [];
    const rangee = cartes.length ? '<div class="ac-rangee" style="--n:' + Math.min(cartes.length, 3) + '">' + cartes.join('') + '</div>' : '';
    el.innerHTML = '<div class="ac-grille">' + pas + dec + (complet ? barre + aujourdhui(courses, nutrition) + rangee +
      liens(courses, blocs, prefs, !lecture && !dec) : '') + '</div>';
    document.body.classList.toggle('ac-avec-barre', !!barre);
    const sept = el.querySelector('.ac-7j');
    if (sept) sept.addEventListener('click', () => { const ul = el.querySelector('.ac-semaine'), ouvert = ul.hidden; ul.hidden = !ouvert; sept.setAttribute('aria-expanded', String(ouvert)); });
    el.querySelectorAll('[data-menu]').forEach(c => c.addEventListener('change', () => { c.disabled = true; nutrition.basculerModule(c.dataset.menu, c.checked); }));
    const compris = el.querySelector('[data-compris]');
    if (compris) compris.addEventListener('click', () => { compris.disabled = true; nutrition.decouverteVue(); });
    el.querySelectorAll('[data-premier]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.premier === 'profil') nutrition.ouvrirProfil(); else nutrition.ajouterCourse();
    }));
    // « Ajouter un repas » : la feuille d'ajout de Nutrition ; « Ajouter une séance » : le formulaire du Calendrier, sur « Faite ».
    document.querySelectorAll('.ac-barre [data-rapide]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.rapide === 'repas') { location.href = 'nutrition.html?ajout=repas'; return; }
      const ctxSeance = { courses, seances: nutrition.seances || [], semaines: nutrition.semaines || [], id: nutrition.id, actualiser: async () => { if (nutrition.actualiserPlan) await nutrition.actualiserPlan(); } };
      window.mrtPreparation.ouvrirSeance(ctxSeance, { date: jourIso() }); // aujourd'hui : « Faite », par la règle commune
    }));
    // Inscription cochée : inscrit ; une course Option passe en Confirmée (une option de groupe, comme « Retenir cette course »).
    el.querySelectorAll('[data-inscrit]').forEach(c => c.addEventListener('change', async () => {
      if (!c.checked) return;
      const course = courses.find(x => x.id === c.dataset.inscrit);
      if (!course) return;
      const groupe = course.statut === 'option' && course.groupe_options;
      if (groupe && !(await window.mrtConfirmer({ texte: 'Inscrit à cette course ? Les autres options de « ' + course.groupe_options + ' » passeront au statut Repérée.', action: 'Confirmer' }))) { c.checked = false; return; }
      c.disabled = true;
      const db = () => window.mrtSupabase.from('courses');
      const autres = groupe ? await db().update({ statut: 'a_surveiller', groupe_options: null }).eq('groupe_options', course.groupe_options).eq('statut', 'option').neq('id', course.id) : {};
      const r = autres.error ? autres : await db().update(Object.assign({ inscrit: true }, course.statut === 'confirmee' ? {} : { statut: 'confirmee', groupe_options: null })).eq('id', course.id);
      if (r.error) { console.warn(r.error); c.checked = false; c.disabled = false; window.mrtConfirmer({ texte: 'Enregistrement impossible pour l\'instant.', action: 'Fermer', seul: true }); return; }
      inscritsDuJour.add(course.id);
      if (nutrition.relireCourses) nutrition.relireCourses();
    }));
    // Course passée : cocher ouvre la fiche du résultat ; la case reste vide tant que rien n'est enregistré.
    el.querySelectorAll('[data-course-faite]').forEach(c => c.addEventListener('change', () => {
      c.checked = false;
      if (window.mrtOuvrirCourse) window.mrtOuvrirCourse(c.dataset.courseFaite, '', { marquer: true });
    }));
    el.querySelectorAll('[data-faite]').forEach(c => c.addEventListener('change', async () => {
      const { error } = await window.mrtSupabase.from('seances').update({ faite: c.checked }).eq('id', c.dataset.faite);
      if (error) { console.warn(error); c.checked = !c.checked; return; }
      const x = (nutrition.seances || []).find(y => y.id === c.dataset.faite); if (x) x.faite = c.checked;
      // Cochée « faite » : la feuille « Effort et sensations », la même que dans le Calendrier.
      if (x && c.checked && window.mrtPreparation && window.mrtPreparation.feuilleRetour) window.mrtPreparation.feuilleRetour({ courses, seances: nutrition.seances || [], actualiser: async () => {} }, Object.assign({}, x, { faite: true }),
        () => { c.checked = false; x.faite = false; });
    }));
    // Carte Prochaine course : un toucher hors d'un lien ou d'un bouton ouvre la course (son nom est le lien).
    el.querySelectorAll('.ac-course').forEach(k => k.addEventListener('click', e => { if (!e.target.closest('a, button, summary, details')) k.querySelector('.ac-course-l1').click(); }));
    // Météo de la prochaine course (Objectif, § 5.4) : lue ensuite, sans retenir la page.
    const meteo = el.querySelector('.mt-meteo');
    if (meteo && window.mrtMeteo) window.mrtMeteo.remplir(meteo, courses.find(c => c.id === meteo.dataset.course));
    const modeCourse = el.querySelector('.ac-mode-course');
    if (modeCourse && window.mrtModeCourse) window.mrtModeCourse.integrer(modeCourse, courses.find(c => c.id === modeCourse.dataset.course));
    const approche = el.querySelector('.lg-approche');
    if (approche) {
      // Jamais sur un espace partagé (la logistique ne se partage pas).
      if (window.mrtLogistique && !(nutrition && nutrition.lectureSeule)) window.mrtLogistique.approche(approche, courses.find(c => c.id === approche.dataset.course));
      else approche.remove();
    }
    const nu = el.querySelector('.nu-accueil');
    if (nu && nutrition && window.renderNutritionAccueil) window.renderNutritionAccueil(nu, Object.assign({ courses }, nutrition));
  };
})();
