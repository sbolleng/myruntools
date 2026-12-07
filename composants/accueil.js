// ===== Accueil : la page en un coup d'œil =====
//
// Décrit par docs/specification-generale.md (§ 6) ; style : composants/accueil.css.
// renderAccueil(el, courses, prefs) dessine les blocs choisis dans les Préférences
// (preferences.accueil_blocs, dans l'ordre ; vide : les blocs par défaut, mrtBlocsAccueil).
// La carte de la prochaine course est celle de la feuille de route (renderCarteCourse, objectif.js).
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
  const dureeTxt = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? pad(m % 60) : '') : m + ' min');
  // Nom d'une séance sur une ligne : son libellé (ou son type), sa durée.
  const nomSeance = x => { const P = window.mrtPreparation; return esc(x.libelle || (P && P.TYPES && P.TYPES[x.type]) || x.type || 'Séance') + (x.duree_min ? ' · ' + esc(dureeTxt(x.duree_min)) : ''); };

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

  // Carte de la prochaine course, en affiche (29 nov. 2026) : nom (14), parcours et format (32), date · heure · lieu (29), chrono qui défile
  // en cases (34, celui de la page de la course), trois chiffres (35), tuile météo (36), puis l'inscription s'il reste à faire (15) et « Puis » (28).
  function carteCompacte(c, suite) {
    const C = window.mrtCartes, N = F.nombre;
    const quand = [c.date_approx ? F.date(c.date.slice(0, 7)) : jourCourt(c.date), c.heure && !c.date_approx ? F.heure(String(c.heure).slice(0, 5)) : '', c.lieu].filter(Boolean).join(' · ');
    const sous = [c.parcours, c.formatLibelle].filter(Boolean).join(' · ');
    const ind = (v, lib, cls) => '<span class="ac-ind"><b' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(v) + '</b><span>' + lib + '</span></span>';
    const inds = [c.distance != null ? ind(N(c.distance) + ' km', 'Distance') : '', c.dplus != null ? ind(N(c.dplus) + ' m', 'Dénivelé') : '',
      c.objectif ? ind(c.objectif, 'Objectif', 'ob-cible') : ''].join('');
    // L'inscription seulement s'il reste quelque chose à faire (ouverture à renseigner, inscription ouverte…), sans lien : la carte en est un.
    const ins = C.dossardEtat(c) === 'inscrit' ? '' : C.dossardHtml(c, true).replace(/<a [^>]*>/, '<span class="ob-ins is-saisie">').replace('</a>', '</span>');
    return '<div class="ac-course"><a class="ac-course-l1" href="' + pageCourse(c) + '"><b class="ac-course-nom">' + esc(c.course) + '</b></a>' +
      (sous ? '<span class="ac-course-sous">' + esc(sous) + '</span>' : '') + '<span class="ac-course-l2">' + esc(quand) + '</span>' +
      (C.compteurHtml(c) ? '<div class="ac-course-cpt ac-grand">' + C.compteurHtml(c) + '</div>' : '') +
      (inds ? '<div class="ac-inds">' + inds + '</div>' : '') + (window.mrtMeteo ? window.mrtMeteo.html(c) : '') +
      (ins || suite ? '<div class="ac-course-bas"><span>' + ins + '</span>' + suite + '</div>' : '') + '</div>';
  }
  // « Puis : » (n° 28) : la course confirmée suivante de la saison, en lien.
  function puis(route, c) {
    const s = route.filter(x => x.statut === 'confirmee' && x.date > c.date)[0];
    return s ? '<span class="ac-puis">Puis : <a class="mrt-lien" href="' + pageCourse(s) + '">' + esc(window.mrtNomCourse(s)) + window.mrtIcone.droite + '</a></span>' : '';
  }

  const BLOCS = {
    // La prochaine course confirmée de la feuille de route.
    prochaine: (courses, prefs, nutrition) => {
      const route = window.mrtCoursesRoute(courses), c = route.find(x => x.statut === 'confirmee' && x.date >= jourIso());
      if (!c) return bloc('prochaine', 'Prochaine course', ['objectif.html', 'Ma saison'], vide('Aucune course confirmée à venir.'));
      // Cinq jours avant (Logistique) : « Ta course approche », avec logement, transport et matos sous la carte.
      const proche = !c.date_approx && joursAvant(c.date) <= 5;
      // Le jour de la course, avec un résumé de stratégie (préparé depuis la page de la course) : le mode course est là, sans bouton (Objectif, § 3.11).
      const jourJ = !c.date_approx && c.date === jourIso() && !(nutrition && nutrition.lectureSeule) && c.strategie_course && Array.isArray(c.strategie_course.passages) && c.strategie_course.passages.length;
      return bloc('prochaine', jourJ ? 'C\'est aujourd\'hui' : proche ? 'Ta course approche' : 'Prochaine course', ['objectif.html', 'Ma saison'],
        (jourJ ? '<div class="ac-mode-course" data-course="' + esc(c.id) + '"></div>' : '') +
        carteCompacte(c, puis(route, c)) + (proche ? '<div class="lg-approche" data-course="' + esc(c.id) + '"></div>' : ''));
    },
    // Demain, puis les sept prochains jours (l'ancien « Cette semaine ») : séances et courses, dépliés par « 7 jours ».
    demain: (courses, prefs, nutrition) => {
      const nu = nutrition || {}, seances = nu.lectureSeule ? [] : (nu.seances || []).filter(x => x.etat !== 'proposee');
      const duJour = iso => courses.filter(c => c.etat === 'a_venir' && c.date === iso && !c.date_approx && c.statut === 'confirmee').map(c => '<a href="' + pageCourse(c) + '">' + esc(window.mrtNomCourse(c)) + '</a>')
        .concat(seances.filter(x => x.date === iso).map(nomSeance));
      const jour = jourIso(), demainIso = plusJours(jour, 1), lignes = [];
      for (let i = 1; i <= 7; i++) { const iso = plusJours(jour, i), l = duJour(iso); if (l.length) lignes.push('<li><span class="ac-jour-type">' + esc(jourCourt(iso)) + '</span> ' + l.join(' · ') + '</li>'); }
      const d = duJour(demainIso);
      return '<section class="ac-bloc ac-demain" data-bloc="demain"><h2 class="ac-titre"><span>Demain</span><button type="button" class="mrt-lien ac-7j" aria-expanded="false">7 jours' + window.mrtIcone.droite + '</button></h2>' +
        '<p class="ac-demain-l">' + (d.length ? d.join(' · ') : '<span class="ac-vide">Rien de prévu.</span>') + '</p>' +
        '<ul class="ac-semaine" hidden>' + (lignes.length ? lignes.join('') : '<li class="ac-vide">Rien de prévu ces sept jours.</li>') + '</ul></section>';
    },
    pensebete: () => bloc('pensebete', 'Pense-bête', null, vide('Rappels tirés de tes courses (inscriptions, objectifs à fixer) et notes perso.'), true),
    // Le bilan du jour et l'ajout en une touche (nutrition.js, renderNutritionAccueil).
    // « Détail → » : le lien de titre commun (comme « Feuille de route → »), vers la page Nutrition.
    nutrition: () => '<section class="ac-bloc" data-bloc="nutrition"><h2 class="ac-titre"><span>Nutrition</span><a class="mrt-lien" href="nutrition.html">Détail' + window.mrtIcone.droite + '</a></h2><div class="nu-accueil"></div></section>',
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
    const case_ = (attr, fait, label) => (lecture ? '' : '<input type="checkbox" ' + attr + (fait ? ' checked' : '') + ' aria-label="' + label + '">');
    // Une ligne : la case, puis le nom (une ligne, coupé au besoin) et, dessous, « type · état » en petit.
    const corps = (nom, meta) => '<span class="ac-jour-corps"><span class="ac-jour-nom">' + nom + '</span><span class="ac-jour-meta">' + meta + '</span></span>';
    const ligne = (contenu, fait, label) => '<li class="ac-jour-ligne' + (fait ? ' is-fait' : '') + '">' + (label ? '<label>' + contenu + '</label>' : contenu) + '</li>';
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
        corps('<a href="' + pageCourse(c) + '">' + esc(window.mrtNomCourse(c)) + '</a>', 'Inscription · ' + (fait ? 'inscrit' : etatInscription(c))), fait));
    });
    (lecture ? [] : (nu.seances || []).filter(x => x.date === jour && x.etat !== 'proposee')).forEach(x => {
      const fait = !!x.faite, P = window.mrtPreparation;
      (fait ? faits : aFaire).push(ligne(case_('data-faite="' + esc(x.id) + '"', fait, 'Faite') +
        corps(esc(x.libelle || (P && P.TYPES && P.TYPES[x.type]) || x.type), esc((P && P.TYPES && P.TYPES[x.type]) || x.type) + (x.duree_min ? ' · ' + esc(dureeTxt(x.duree_min)) : '')), fait, true));
    });
    const lignes = tete.concat(aFaire, faits), total = aFaire.length + faits.length;
    return '<section class="ac-bloc ac-aujourdhui" data-bloc="aujourdhui"><h2 class="ac-titre"><span><span class="ac-titre-t">Aujourd\'hui · ' + esc(jourCourt(jour)) + '</span>' +
      (total && !lecture ? ' <span class="ac-compte" aria-label="' + faits.length + ' fait sur ' + total + '">' + faits.length + '/' + total + '</span>' : '') + '</span>' +
      '<a class="mrt-lien" href="calendrier.html">Calendrier' + window.mrtIcone.droite + '</a></h2>' +
      (lignes.length ? '<ul class="ac-jour">' + lignes.join('') + '</ul>' : vide('Rien de prévu aujourd\'hui.')) + '</section>';
  }

  // Barre d'ajout (n° 18, 19) : collée en bas sur téléphone, en haut de la page sur ordinateur. Un seul principal :
  // le repas quand Nutrition est au menu, sinon la séance.
  function barreAjout(prefs) {
    const avecNutrition = window.mrtModulesAffiches(prefs).some(m => m.nom === 'Nutrition');
    const plus = window.mrtIcone.plus, N = window.mrtNutrition || {};
    return '<div class="ac-barre"><button type="button" class="mrt-btn' + (avecNutrition ? '' : ' is-principal') + '" data-rapide="activite">' + plus + 'Ajouter une séance' + (N.PICTO_HALTERE || '') + '</button>' +
      (avecNutrition ? '<button type="button" class="mrt-btn is-principal" data-rapide="repas">' + plus + 'Ajouter un repas' + (N.PICTO_ASSIETTE || '') + '</button>' : '') + '</div>';
  }

  // Lien du bas de page (n° 17) : Dernière course, quand son bloc n'est pas choisi.
  function liens(courses, blocs) {
    const ids = blocs.map(b => b.id), l = [];
    const der = courses.filter(x => x.etat === 'courue' && x.date).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (!ids.includes('derniere') && der) l.push('<a class="mrt-lien" href="' + pageCourse(der) + '">Dernière course' + window.mrtIcone.droite + '</a>');
    return l.length ? '<p class="ac-liens">' + l.join('<span aria-hidden="true"> · </span>') + '</p>' : '';
  }

  // nutrition : { profil, id, semaines, lectureSeule } pour le bloc Nutrition (page index.html).
  // Pour aller plus loin : un module à cocher (Préparation, Nutrition) qui n'est pas au menu, avec son bouton « Ajouter au menu » ;
  // le bloc disparaît quand tous sont au menu, et sur le site d'un autre.
  const decouvrir = (prefs, lectureSeule) => {
    if (lectureSeule) return '';
    const affiches = window.mrtModulesAffiches(prefs).map(m => m.nom);
    const absents = window.mrtModules.filter(m => m.page && m.defaut === false && !affiches.includes(m.nom));
    if (!absents.length) return '';
    return '<section class="ac-bloc ac-decouvrir" data-bloc="decouvrir"><h2 class="ac-titre"><span>Pour aller plus loin</span></h2><ul>' + absents.map(m =>
      '<li><span class="ac-module"><b>' + esc(m.libelle || m.nom) + '</b><span>' + esc(m.aide || '') + '</span></span>' +
      '<button type="button" class="mrt-btn" data-module="' + esc(m.nom) + '">Ajouter au menu</button></li>').join('') + '</ul></section>';
  };

  // ----- Premiers pas : un compte neuf, en tête de page ; deux étapes, cochées une fois faites ; le bloc disparaît quand les deux le sont -----
  // nutrition.entrainement : la ligne de profil_entrainement (undefined tant qu'elle n'est pas lue : pas de bloc) ;
  // nutrition.ouvrirProfil() : le profil express ; nutrition.ajouterCourse() : la fiche d'ajout d'une course.
  const premiers = (courses, nutrition) => {
    if (!nutrition || nutrition.lectureSeule || nutrition.entrainement === undefined || !window.mrtProfil) return '';
    const profil = window.mrtProfil.expressFait(nutrition.profil, nutrition.entrainement), course = courses.length > 0;
    if (profil && course) return '';
    const etape = (n, cle, nom, aide, fait, bouton) => '<li class="ac-pas' + (fait ? ' is-fait' : '') + '" data-pas="' + cle + '"><span class="ac-pas-n" aria-hidden="true">' + (fait ? '✓' : n) + '</span>' +
      '<span class="ac-module"><b>' + nom + '</b><span>' + aide + '</span></span>' +
      (fait ? '<span class="ac-pas-fait">Fait</span>' : '<button type="button" class="mrt-btn' + (premier(cle) ? ' is-principal' : '') + '" data-premier="' + cle + '">' + bouton + '</button>') + '</li>';
    // Un seul bouton principal par écran (design, § 1) : celui de la première étape à faire.
    const premier = cle => cle === (!profil ? 'profil' : 'course');
    return '<section class="ac-bloc ac-premiers" data-bloc="premiers"><h2 class="ac-titre"><span>Premiers pas</span></h2><ol>' +
      etape(1, 'profil', 'Mon profil', 'Quelques questions, pour ton plan et ta nutrition.', profil, 'Compléter') +
      etape(2, 'course', 'Ma première course', 'Une course à venir, ou déjà courue.', course, 'Ajouter une course') + '</ol></section>';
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

  // nutrition : { ..., lectureSeule, ajouterModule(nom) } ; ajouterModule enregistre le choix et redessine la page.
  window.renderAccueil = function (el, courses, prefs, nutrition) {
    // Aucune course : les blocs qui en montrent une (Prochaine course, D'ici là, Dernière course) attendent la première.
    const SANS = ['prochaine', 'derniere'];
    const blocs = window.mrtBlocsAffiches(prefs).filter(b => courses.length || !SANS.includes(b.id));
    // Compte neuf (aucune course) : les Premiers pas et la découverte seuls ; le reste de la page vient avec la première course.
    // La découverte, tant qu'elle est là, tient lieu de « Pour aller plus loin ».
    const pas = premiers(courses, nutrition), dec = decouverteAffichee(prefs, nutrition) ? decouverte(prefs) : '';
    const lecture = !nutrition || !!nutrition.lectureSeule, complet = !(pas && !courses.length);
    // Barre d'ajout : absente d'un site partagé et d'un compte sans course ; tant que les Premiers pas sont là, ses boutons
    // passent en secondaire (un seul principal par écran : celui des Premiers pas).
    const barre = !lecture && complet ? (pas ? barreAjout(prefs).replace(/ is-principal/g, '') : barreAjout(prefs)) : '';
    el.innerHTML = barre + '<div class="ac-grille">' + pas + dec + (complet ? aujourdhui(courses, nutrition) + blocs.map(b => BLOCS[b.id](courses, prefs, nutrition)).join('') + (courses.length ? liens(courses, blocs) : '') + (dec ? '' : decouvrir(prefs, nutrition && nutrition.lectureSeule)) : '') + '</div>';
    document.body.classList.toggle('ac-avec-barre', !!barre);
    const sept = el.querySelector('.ac-7j');
    if (sept) sept.addEventListener('click', () => { const ul = el.querySelector('.ac-semaine'), ouvert = ul.hidden; ul.hidden = !ouvert; sept.setAttribute('aria-expanded', String(ouvert)); });
    el.querySelectorAll('[data-menu]').forEach(c => c.addEventListener('change', () => { c.disabled = true; nutrition.basculerModule(c.dataset.menu, c.checked); }));
    const compris = el.querySelector('[data-compris]');
    if (compris) compris.addEventListener('click', () => { compris.disabled = true; nutrition.decouverteVue(); });
    el.querySelectorAll('[data-premier]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.premier === 'profil') nutrition.ouvrirProfil(); else nutrition.ajouterCourse();
    }));
    el.querySelectorAll('[data-module]').forEach(b => b.addEventListener('click', () => { b.disabled = true; if (nutrition && nutrition.ajouterModule) nutrition.ajouterModule(b.dataset.module); }));
    // « Ajouter un repas » : la feuille d'ajout de Nutrition ; « Ajouter une séance » : le formulaire du Calendrier, sur « Faite ».
    el.querySelectorAll('[data-rapide]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.rapide === 'repas') { location.href = 'nutrition.html?ajout=repas'; return; }
      const ctxSeance = { courses, seances: nutrition.seances || [], semaines: nutrition.semaines || [], id: nutrition.id, actualiser: async () => { if (nutrition.actualiserPlan) await nutrition.actualiserPlan(); } };
      window.mrtPreparation.ouvrirSeance(ctxSeance, { date: jourIso(), quand: 'passee' });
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
    // Chrono de la carte : les cases de la page de la course, qui défilent (objectif.js).
    if (el.querySelector('.ac-course .ob-cpt')) window.mrtCartes.lancerCompteurs();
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
