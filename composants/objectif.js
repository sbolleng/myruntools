// ===== Objectif : feuille de route et page d'une course =====
//
// Décrits par docs/module-objectif-specification.md (§ 3, § 5.1) ; style :
// composants/objectif.css. Tout vient de la liste de courses de l'utilisateur
// (mrtPage, composants/donnees.js) : rien n'est écrit en dur.
//   mrtEtapes(courses)                  étapes de la feuille de route
//   renderFeuilleDeRoute(el, courses, edition)   la feuille de route, les courses courues à déplier en tête
//   renderPageCourse(el, courses, id, edition)   la page d'une course ; rend la course, ou null
//   renderCarteCourse(el, course)       une carte seule (Accueil)
//   mrtEdition(page, courses, apres)    saisie (§ 3.7) : ajouter (feuille de la fiche, fiche-course.js), retenir ;
//                                       null sur un site partagé en lecture seule. courses : () => liste à jour
// Page d'une course : edition = { modifier(id), marquer(id), retenir(id) }, fourni par modale-course.js (modifier et
// marquer basculent la feuille en édition) ; les boutons n'existent que s'il est donné.
(function () {
  // Dates, heures, nombres : les formats communs (en-tete.js, mrtFormat).
  const F = window.mrtFormat;
  // Trois rôles (spécification Préparation, § 3) ; l'ancien « objectif intermédiaire » compte comme un Objectif.
  const ROLES = { preparatoire: 'Préparatoire', plaisir: 'Plaisir', objectif_intermediaire: 'Objectif', objectif: 'Objectif' };
  const STATUTS_LIB = { a_surveiller: 'Repérée', option: 'Option', confirmee: 'Confirmée' };
  const UNITE = { j: 'j', h: 'h', m: 'min', s: 's' };
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = n => String(n).padStart(2, '0');
  const nombre = F.nombre; // espace insécable ordinaire entre les milliers (formats communs)
  const aujourdhui = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  // Liens saisis par l'utilisateur : seulement des adresses web.
  const lienSur = u => (u && /^https?:\/\//i.test(u) ? u : null);
  const pageCourse = c => 'course.html?id=' + encodeURIComponent(c.id);
  // Saison s'utilise sans Mon plan : la course mise en avant est la course principale (« Cap sur », Préférences), pas un rôle.
  // Chaque carte dit son statut ; le rôle, une notion de Mon plan, s'ajoute en petit quand la course en a un.
  let capId = null;
  const majCap = courses => { const c = window.mrtCap ? window.mrtCap(courses || [], window.mrtPrefs ? window.mrtPrefs() : {}) : null; capId = c ? c.id : null; };
  const classeRole = c => (c.id === capId ? 'is-obj' : '');
  const libelle = (c, statut) => esc(statut || STATUTS_LIB[c.statut] || '') + (ROLES[c.role] ? '<span class="ob-role-plan">\u00a0· ' + ROLES[c.role] + '</span>' : '');

  // Départ : jour et heure locale de la course, lus dans le fuseau du navigateur (§ 5.1) ;
  // mois seul : le 1er du mois, à minuit.
  function depart(c) {
    const d = c.date.split('-').map(Number), h = (!c.date_approx && c.heure ? c.heure : '00:00').split(':').map(Number);
    return new Date(d[0], d[1] - 1, d[2], h[0], h[1]);
  }
  // « 15 nov. 2026 » ; mois seul : « juillet 2027 » ; sans date : « À définir ».
  const dateCourte = c => (!c.date ? 'À définir' : F.date(c.date_approx ? c.date.slice(0, 7) : c.date));
  // « dim. 7 mars 2027 » (et « , 7 h 30 » si l'heure est connue et demandée).
  const dateLongue = (c, sansHeure) => (!c.date ? 'À définir' : c.date_approx ? F.date(c.date.slice(0, 7))
    : F.date(c.date, { semaine: true }) + (c.heure && !sansHeure ? ', ' + F.heure(c.heure) : ''));
  const nom = c => window.mrtNomCourse(c);
  // Course · Parcours, en deux morceaux : si les deux ne tiennent pas sur une ligne,
  // le parcours passe à la ligne, sans le point (couperNoms).
  const nomHtml = c => (c.parcours && c.parcours !== c.course
    ? '<span class="ob-c">' + esc(c.course) + '</span> <span class="ob-p"><span class="ob-sep">· </span>' + esc(c.parcours) + '</span>'
    : esc(c.course));
  function couperNoms() {
    document.querySelectorAll('.ob-p').forEach(p => {
      const n = p.parentNode.closest('.ob-nom, .pc-titre, .ps-titre');
      if (!n) return;
      n.classList.remove('is-coupe');
      if (p.offsetTop > p.previousElementSibling.offsetTop + 2) n.classList.add('is-coupe');
    });
  }
  let coupe = null;
  window.addEventListener('resize', () => { clearTimeout(coupe); coupe = setTimeout(couperNoms, 100); });
  const lieuFormat = c => [c.lieu, c.formatLibelle].filter(Boolean).join('\u00a0· '); // le point ne commence jamais une ligne
  const distance = c => [c.distance != null ? nombre(c.distance) + ' km' : '', c.dplus != null ? nombre(c.dplus) + ' m D+' : ''].filter(Boolean).join(' · ');

  // Étapes : les courses de la feuille de route (Option ou Confirmée à venir, datées, et confirmées passées pas encore
  // courues), dans l'ordre ; un groupe d'options fait une seule étape, à la date de son premier candidat.
  window.mrtEtapes = function (courses) {
    const etapes = [];
    window.mrtCoursesRoute(courses).forEach(c => {
      if (c.statut === 'option' && c.groupe_options) {
        const g = etapes.find(e => e.groupe === c.groupe_options);
        if (g) g.candidats.push(c);
        else etapes.push({ groupe: c.groupe_options, candidats: [c] });
      } else etapes.push({ course: c });
    });
    return etapes;
  };

  // Dossard (§ 3.5) : inscrit, inscription ouverte, ouvre bientôt, ou ouverture à venir (date inconnue).
  function dossard(c) {
    if (c.inscrit) return { etat: 'inscrit', texte: 'Inscrit' + (c.dossard ? ' · n°\u00a0' + c.dossard : '') };
    const o = c.ouverture_inscriptions;
    // Option ou Confirmée : la date est à saisir (lien vers la fiche) ; sinon l'ouverture reste « à venir ».
    if (!o) return c.statut === 'option' || c.statut === 'confirmee' ? { etat: 'inconnu', texte: 'Ouverture à renseigner', saisie: true } : { etat: 'inconnu', texte: 'Ouverture à venir' };
    const auj = aujourdhui(), ouvert = { etat: 'ouvert', texte: 'Inscription ouverte', lien: lienSur(c.inscription) };
    // Mois seul (évolution 017) : « Ouverture : janvier 2027 » tant que le mois n'est pas passé.
    if (c.ouverture_approx) return o.slice(0, 7) >= auj.slice(0, 7) ? { etat: 'bientot', texte: 'Ouverture : ' + F.date(o.slice(0, 7)) } : ouvert;
    // Avec une heure d'ouverture, le jour même, l'inscription n'est ouverte qu'à partir de cette heure (heure locale).
    const h = c.ouverture_heure ? String(c.ouverture_heure).slice(0, 5) : '';
    const maintenant = new Date(), hm = pad(maintenant.getHours()) + ':' + pad(maintenant.getMinutes());
    if (o > auj || (o === auj && h && h > hm)) return { etat: 'bientot', texte: 'Ouvre le ' + F.date(o) + (h ? ' à ' + F.heure(h) : '') };
    return ouvert;
  }
  // sansLien : page d'une course, où l'inscription passe par « S'inscrire » (§ 3.4, n° 29).
  function dossardHtml(c, sansLien) {
    const d = dossard(c);
    if (sansLien) d.lien = null;
    // À renseigner : lien vers la fiche d'édition, le curseur sur la date d'ouverture (modale-course.js).
    if (d.saisie) return '<a class="ob-ins is-saisie" href="' + pageCourse(c) + '#ouverture"><i></i>' + esc(d.texte) + '</a>';
    const html = '<i></i>' + esc(d.texte) + (d.lien ? ' ' + FLECHE : '');
    return d.lien
      ? '<a class="ob-ins is-ouvert" href="' + esc(d.lien) + '" target="_blank" rel="noopener">' + html + '</a>'
      : '<span class="ob-ins is-' + d.etat + '">' + html + '</span>';
  }
  // Flèche dessinée, pour tous les liens externes : le caractère ↗ s'affiche en emoji sur iPhone.
  const FLECHE = '<svg class="ob-fleche" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // Compteur (§ 5.1), mis à jour par un seul minuteur pour toute la page : sur la page d'une course, j, h, min et s, en grand ;
  // sur une carte (court), les jours seuls (« 137 j »), puis les heures et les minutes le dernier jour. Jamais de zéro en tête
  // (« 2 h 59 min 57 s », pas « 0 j 02 h … »). Le jour de la course, départ passé : « Départ donné à 8 h 30 » (on court encore),
  // « Aujourd'hui » sans heure connue ; « Course courue » dès le lendemain.
  // Mois seul : compteur pour une course confirmée (jusqu'au 1er du mois), puis « Ce mois-ci » jusqu'à la fin du mois ; aucun pour une option.
  const sansCompteur = c => !c.date || (c.date_approx && c.statut !== 'confirmee');
  const compteurHtml = (c, court) => (sansCompteur(c) ? '' : '<div class="ob-cpt' + (court ? ' is-court' : '') + '" data-depart="' + depart(c).getTime() + '"' +
    (c.date_approx ? ' data-mois="' + c.date.slice(0, 7) + '"' : ' data-jour="' + c.date + '"' + (c.heure ? ' data-heure="' + F.heure(String(c.heure).slice(0, 5)) + '"' : '')) + '></div>');
  let minuteur = null;
  function tic() {
    const maintenant = Date.now();
    document.querySelectorAll('.ob-cpt[data-depart]').forEach(el => {
      const ms = Number(el.dataset.depart) - maintenant;
      if (ms <= 0) {
        const jour = el.dataset.jour === aujourdhui(), h = el.dataset.heure;
        const mot = el.dataset.mois === aujourdhui().slice(0, 7) ? 'Ce mois-ci' : !jour ? 'Course courue' : !h ? 'Aujourd\'hui' : 'Départ donné à ' + h;
        if (el.textContent !== mot) { el.classList.add('is-fini'); el.textContent = mot; }
        return;
      }
      const t = { j: Math.floor(ms / 864e5), h: Math.floor(ms % 864e5 / 36e5), m: Math.floor(ms % 36e5 / 6e4), s: Math.floor(ms % 6e4 / 1e3) };
      const debut = ['j', 'h', 'm', 's'].slice(['j', 'h', 'm', 's'].findIndex(u => t[u] || u === 's')); // sans les zéros du début
      const unites = !el.classList.contains('is-court') ? debut : t.j ? ['j'] : debut.length > 1 ? debut.filter(u => u !== 's') : debut;
      if (el.dataset.unites !== unites.join()) {
        el.dataset.unites = unites.join();
        el.innerHTML = unites.map(u => '<span class="ob-cpt-case"><b data-u="' + u + '"></b>' + UNITE[u] + '</span>').join('');
      }
      el.querySelectorAll('b').forEach(b => { const v = t[b.dataset.u]; b.textContent = b.dataset.u === unites[0] ? v : pad(v); });
    });
  }
  function lancerCompteurs() {
    clearInterval(minuteur);
    tic();
    minuteur = setInterval(tic, 1000);
  }

  const ligne = (lib, html) => '<div class="ob-ligne"><span class="ob-lib">' + lib + '</span><span>' + html + '</span></div>';
  function lignes(c, avecObjectif) {
    const dist = distance(c);
    return '<div class="ob-lignes">' +
      (dist ? ligne('Distance', '<span class="ob-val">' + esc(dist) + '</span>') : '') +
      (avecObjectif && c.objectif ? ligne('Objectif', '<span class="ob-cible">' + esc(c.objectif) + '</span>') : '') +
      ligne('Inscription', dossardHtml(c)) + '</div>';
  }
  const titre = (c, balise) => '<' + balise + ' class="ob-nom"><a href="' + pageCourse(c) + '">' + nomHtml(c) + '</a></' + balise + '>';
  const info = c => (lieuFormat(c) ? '<p class="ob-info">' + esc(lieuFormat(c)) + '</p>' : '');

  // La carte d'une course, la même dans Saison et dans Toutes (audit n° 2, lot 5). o.mini : tracé en filigrane (feuille de route) ;
  // o.classe, o.statut : dans Toutes, sa classe et « Option · Été 2027 ». Une course repérée, pas encore décidée, n'a pas de compteur.
  const dataMini = c => (c.gpx ? ' data-mini="' + esc(c.id) + '"' : '');
  function carteCourse(c, o) {
    o = o || {};
    const sans = sansCompteur(c) || c.statut === 'a_surveiller';
    return '<article class="ob-carte' + (o.classe ? ' ' + o.classe : '') + (sans ? ' sans-cpt' : '') + '" data-id="' + esc(c.id) + '"' + (o.mini ? dataMini(c) : '') + '>' +
      '<span class="ob-role ' + classeRole(c) + '">' + libelle(c, o.statut) + '</span>' + (sans ? '' : compteurHtml(c, true)) +
      titre(c, 'h3') + '<span class="ob-date">' + dateCourte(c) + '</span>' + info(c) + lignes(c, true) + '</article>';
  }
  function carteGroupe(e) {
    const n = e.candidats.length;
    // Rôle du groupe : celui de ses candidats (« 2 options · Objectif ou Préparatoire »).
    const roles = [...new Set(e.candidats.map(c => ROLES[c.role]).filter(Boolean))].join(' ou ');
    return '<article class="ob-carte ob-groupe"><h3 class="ob-nom">' + esc(e.groupe) + '</h3>' +
      '<span class="ob-role">' + n + (n > 1 ? ' options' : ' option') + (roles ? '\u00a0· ' + roles : '') + '</span><div class="ob-cands">' +
      e.candidats.map(c => '<div class="ob-cand"' + dataMini(c) + '>' + titre(c, 'h4') + '<span class="ob-date">' + dateCourte(c) + '</span>' + info(c) + lignes(c, false) + '</div>').join('') +
      '</div></article>';
  }

  // Boutons ronds du Palmarès (design.md, § 6) : « + » et crayon.
  const PLUS = '<svg class="ob-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  // Agenda : un fichier .ics (iCalendar) que le téléphone ou l'ordinateur ajoute à son agenda ; journée entière sans heure de départ, sinon une heure.
  const AGENDA = '<svg class="ob-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v10h-11z M2.5 6.5h11 M5.5 2v3 M10.5 2v3 M8 8.5v3.5 M6.25 10.25h3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const pourAgenda = c => c.etat === 'a_venir' && !!c.date && !c.date_approx; // une course à venir, à la date exacte
  const sansTiret = d => String(d).replace(/-/g, '');
  const icsTexte = t => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  function ajouterAgenda(c) {
    const jour = c.date, h = c.heure ? String(c.heure).slice(0, 5) : '';
    const fin = d => { const x = new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)) + 1); return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()); };
    const quand = h
      ? 'DTSTART:' + sansTiret(jour) + 'T' + h.replace(':', '') + '00\r\nDURATION:PT1H'
      : 'DTSTART;VALUE=DATE:' + sansTiret(jour) + '\r\nDTEND;VALUE=DATE:' + fin(jour);
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MyRunTools//FR', 'BEGIN:VEVENT', 'UID:' + c.id + '@myruntools.fr',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'SUMMARY:' + icsTexte(window.mrtNomCourse(c)),
      c.lieu ? 'LOCATION:' + icsTexte(c.lieu) : null, quand, 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n') + '\r\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'course.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const brancher = (el, actions) => el.querySelectorAll('[data-ob]').forEach(b => b.addEventListener('click', e => { if (actions[b.dataset.ob]) actions[b.dataset.ob](b, e); }));

  // Une course passée, sur une ligne (vue Toutes, n° 41 ; Saison, n° 105) : le jour, le nom et sa distance, le temps et l'allure ; une course
  // repérée dont la date est passée dit « Repérée » à la place du temps. opts.annee : l'année sous le jour (Saison, sans titre d'année).
  const nomLigne = c => window.mrtNomCourse(c).replace(' · ', '\u00a0· '); // le point ne commence jamais une ligne
  const jourSeul = c => (!c.date ? 'À définir' : c.date_approx ? F.date(c.date.slice(0, 7)).replace(/[ \u00a0]\d{4}$/, '') : F.date(c.date, { annee: false }));
  function lignePassee(c, records, opts) {
    const d = distance(c), sous = t => (t ? '<span class="mrt-sous">' + t + '</span>' : '');
    const temps = c.etat !== 'courue' ? '<span class="cs-reperee">' + STATUTS_LIB.a_surveiller + '</span>'
      : c.dnf ? 'DNF' : c.temps != null ? F.duree(c.temps) + (records.has(c.id) ? ' <span role="img" aria-label="record" title="Record · ' + esc(c.formatLibelle) + '">🥇</span>' : '') : '<span class="cs-reperee">—</span>';
    return '<a class="cs-passee" href="' + pageCourse(c) + '" data-id="' + esc(c.id) + '"><span>' + jourSeul(c) + (opts && opts.annee && c.date ? sous(c.date.slice(0, 4)) : '') + '</span>' +
      '<span class="cs-passee-nom"><span class="cs-passee-lib">' + esc(nomLigne(c)) + '</span>' + sous(esc(d)) + '</span>' +
      '<span class="cs-passee-temps">' + temps + (c.etat === 'courue' && !c.dnf && c.allure != null ? sous(F.allure(c.allure)) : '') + '</span></a>';
  }

  // Le chemin déjà parcouru (§ 3.1, n° 103 à 106), en tête de la saison : fermé à chaque visite ; ouvert, les trois dernières courses courues,
  // la plus récente en bas, contre la prochaine, et le lien vers toutes (vue Toutes, filtrée sur Courue). seul : rien à venir, le trait s'arrête.
  const COURUES_VUES = 3;
  function cheminCouru(courses, ouvert, seul) {
    const l = courses.filter(c => c.etat === 'courue').sort((a, b) => ((a.date || '') < (b.date || '') ? -1 : (a.date || '') > (b.date || '') ? 1 : 0));
    if (!l.length) return '';
    const records = window.mrtRecords(courses);
    return '<details class="ob-courues mrt-deroule' + (seul ? ' is-seul' : '') + '"' + (ouvert ? ' open' : '') + '><summary class="ob-jalon"><span class="ob-rail">' + window.mrtIcone.chevron + '</span>' +
      '<span class="mg-titre"><span>Courses courues <span class="mrt-groupe-n">· ' + l.length + '</span></span></span></summary><div>' +
      (l.length > COURUES_VUES ? '<div class="ob-jalon is-lien"><span class="ob-rail"></span><p><a class="mrt-lien" href="objectif.html?vue=courue">Voir les ' + l.length + ' courses</a></p></div>' : '') +
      l.slice(-COURUES_VUES).map(c => '<div class="ob-jalon"><span class="ob-rail"><span class="ob-pt"></span></span>' + lignePassee(c, records, { annee: true }) + '</div>').join('') + '</div></details>';
  }

  // Une carte seule, comme sur la feuille de route (bloc Prochaine course de l'Accueil).
  window.renderCarteCourse = function (el, c) {
    el.innerHTML = carteCourse(c);
    lancerCompteurs();
    couperNoms();
  };

  // Briques de la carte, partagées avec la vue Toutes de Ma saison (courses.js).
  window.mrtCartes = { carteCourse, lignePassee, nomLigne, classeRole, majCap, compteurHtml, lancerCompteurs, dossardEtat: c => dossard(c).etat, esc, nomHtml, couperNoms, dateCourte, ligne, distance, lieuFormat, dossardHtml, lienSur, pageCourse, FLECHE, PLUS, STATUTS_LIB };

  // opts.sansAjout (Ma saison, audit, lot 4b) : « + Course » est dans la barre de la vue, au-dessus.
  window.renderFeuilleDeRoute = function (el, courses, edition, opts) {
    majCap(courses);
    const etapes = window.mrtEtapes(courses);
    const option = e => !!e && (!!e.groupe || e.course.statut === 'option');
    document.querySelectorAll('.ob-haut').forEach(h => { if (!el.contains(h)) h.remove(); }); // bouton déplacé par le dessin précédent
    const couru = el.querySelector('.ob-courues'); // redessinée après un enregistrement : les courses courues restent ouvertes
    el.innerHTML = (edition && !(opts && opts.sansAjout) ? '<div class="ob-haut">' + '<button type="button" class="ob-ajout mrt-btn is-principal" data-ob="ajouter" title="Ajouter une course" aria-label="Ajouter une course">' + PLUS + 'Course</button></div>' : '') + cheminCouru(courses, !!couru && couru.open, !etapes.length) + (etapes.length
      ? '<div class="ob-route">' + etapes.map((e, i) => {
        const k = ['ob-et', option(e) ? 'is-opt' : '', option(etapes[i + 1]) ? 'suite-opt' : '', i === etapes.length - 1 ? 'is-fin' : '',
          e.course ? classeRole(e.course) : ''].filter(Boolean).join(' ');
        return '<div class="' + k + '"><div class="ob-rail"><span class="ob-pt"></span></div>' + (e.groupe ? carteGroupe(e) : carteCourse(e.course, { mini: true })) + '</div>';
      }).join('') + '</div>'
      // Sans aucune course, la page vide est dessinée par courses.js ; ici, des courses passées seulement (« + Course » est dans la barre).
      : !courses.length && opts && opts.sansAjout ? '' : window.mrtVide('Aucune course à venir.' + (edition ? ' Ajoute la prochaine : son compte à rebours s\'affichera ici.' : '')));
    if (edition) brancher(el, { ajouter: edition.ajouter });
    // Le bouton « + Course » passe au-dessus du cadre « Évolution de l’effort » (quand la page en a un).
    const haut = el.querySelector('.ob-haut'), effort = document.getElementById('difficulte');
    if (haut && effort && effort.parentNode) effort.parentNode.insertBefore(haut, effort);
    couperNoms();
    lancerCompteurs();
    miniatures(el, etapes);
  };

  // Tracé en filigrane (§ 3.1, n° 14) : sur la carte d'une étape, ou le bloc d'une course dans un groupe d'options, quand la course a un tracé ; téléphone et ordinateur.
  // Dessinée une fois la feuille de route affichée : chaque tracé se télécharge, la liste n'attend pas.
  function miniatures(el, etapes) {
    if (!window.mrtTrace || !window.mrtTrace.miniature) return;
    const cartes = el.querySelectorAll('[data-mini]');
    etapes.flatMap(e => e.candidats || [e.course]).filter(c => c.gpx).forEach(c => {
      const carte = [...cartes].find(x => x.dataset.mini === c.id);
      if (!carte) return;
      window.mrtTrace.miniature(c).then(svg => {
        if (!svg || !carte.isConnected || carte.querySelector('.ob-mini')) return;
        const m = document.createElement('div');
        m.className = 'ob-mini';
        m.innerHTML = svg;
        carte.appendChild(m);
        carte.classList.add('a-mini');
      }).catch(() => {});
    });
  }

  // ----- Graphique de difficulté (§ 5.2) : km-effort de chaque course, dans le temps -----
  // Courses de la feuille de route, d'aujourd'hui à la dernière du plan (règle commune à tous) ; dessin : graphique.js.
  const nf1 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const un = v => nf1.format(v).replace(/ /g, ' ');
  window.renderDifficulte = function (el, courses) {
    if (!el || !window.mrtGraphique) return;
    const maint = new Date(), t0 = new Date(maint.getFullYear(), maint.getMonth(), maint.getDate()).getTime();
    const jour = c => { const d = c.date.split('-').map(Number); return new Date(d[0], d[1] - 1, d[2]).getTime(); };
    // Fin d'une course : sa date, ou le dernier jour du mois quand seul le mois est connu.
    const finDe = c => (c.date_approx ? new Date(new Date(jour(c)).getFullYear(), new Date(jour(c)).getMonth() + 1, 0).getTime() : jour(c));
    const liste = window.mrtCoursesRoute(courses).filter(c => c.etat !== 'courue' && c.date && finDe(c) >= t0).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const ke = c => window.mrtKmEffort(c.distance, c.dplus);
    const places = liste.filter(c => ke(c) != null);
    if (!places.length) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    // Trois signes : une course de préparation (point plein), une course en option (point à contour) et un objectif, principal ou intermédiaire (losange).
    majCap(courses);
    const forme = c => (c.id === capId ? 'losange' : c.statut === 'option' ? 'vide' : 'plein');
        const quand = c => dateCourte(c);
    const profil = c => [c.distance != null ? nombre(c.distance) + ' km' : '', c.dplus != null ? nombre(c.dplus) + ' m D+' : 'D+ non renseigné'].filter(Boolean).join(' · ');
    const points = places.map(c => {
      // Date au mois seul : le point au milieu du mois, sans trait.
      const t = c.date_approx ? Math.max((jour(c) + finDe(c)) / 2, t0) : Math.max(jour(c), t0), v = ke(c);
      return {
        id: c.id, t, y: v, forme: forme(c),
        aria: nom(c) + ', ' + un(v) + ' km-effort',
        bulle: { valeur: un(v) + ' km-effort', nom: nom(c), lien: pageCourse(c), details: quand(c) + ' · ' + profil(c) }
      };
    });
    const max = Math.max(20, Math.ceil(Math.max(...points.map(p => p.y)) / 20) * 20);
    const fin = Math.max(t0, ...places.map(finDe));
    // La ligne : les étapes confirmées et l'objectif, dans l'ordre ; ni options, ni courues.
    const ligne = places.filter(c => c.etat !== 'courue' && c.statut === 'confirmee').map(c => c.id);
    // Sous le graphique : la légende, puis la définition du km-effort, en clair (spécification générale, § 12 bis).
    const legende = '<ul class="mg-legende"><li><span class="mg-sym is-plein" aria-hidden="true"></span>Course</li>' +
      '<li><span class="mg-sym is-vide" aria-hidden="true"></span>Option</li>' +
      '<li><span class="mg-sym is-losange" aria-hidden="true"></span>Objectif</li></ul>';
    const definition = '<p class="mg-definition">L\'effort d\'une course se mesure ici en <b>km-effort</b>, la mesure normée de l\'ITRA (association internationale du trail). ' +
      'Le principe : on ajoute au kilométrage l\'effort de la montée, 100 m de dénivelé positif comptant pour 1 km de plus. ' +
      'Un trail de 40 km avec 2 000 m de D+ pèse donc comme une course de 60 km à plat. La descente n\'est pas comptée.</p>';
    window.mrtGraphique(el, {
      cle: 'mrt-graphe-difficulte', titre: 'Évolution de l\'effort', toujoursFerme: true,
      axeY: { libelle: 'km-effort', min: 0, max, pas: 20, fmt: v => String(v) },
      debut: t0, fin, points, ligne, ligneDiscrete: true, bas: legende + definition
    });
  };

  // ----- Page d'une course (§ 3.4) -----
  // La tête (nom, date, lieu, compteur), puis trois onglets : Course, Parcours, Logistique (n° 111). Un seul volet à l'écran ; son contenu est
  // ouvert, rien à déplier. Dans Course, une grille de cases (n° 112) : un libellé discret, la valeur, son détail dessous.
  // Case vide (n° 122) : un bouton « + … » qui ouvre la saisie de sa zone ; en lecture seule, « Non renseigné » (ou pas de case du tout).
  const VIDE = '<span class="pc-vide">Non renseigné</span>';
  const boutonVide = (z, mot, nom) => '<button type="button" class="mrt-btn pc-ajout" data-ob="zone" data-z="' + z + '" title="' + nom + '" aria-label="' + nom + '">' + window.mrtIcone.plus + mot + '</button>';
  const contenuCase = (lib, val, detail) => '<span class="pc-lib">' + lib + '</span><div class="pc-val">' + val + '</div>' + [].concat(detail || []).filter(Boolean).map(d => '<div class="pc-det">' + d + '</div>').join('');
  const caseHtml = (lib, val, detail, classe) => '<div class="pc-case' + (classe ? ' ' + classe : '') + '">' + contenuCase(lib, val, detail) + '</div>';
  const VOLETS = { course: 'Course', parcours: 'Parcours', logistique: 'Logistique' };
  // Un volet vide (lecture seule) n'existe pas ; un seul volet : pas d'onglets.
  function voletsHtml(contenus) {
    const la = Object.keys(VOLETS).filter(k => contenus[k]);
    return (la.length > 1 ? '<div class="pc-onglets" role="tablist" aria-label="Parties de la page">' + la.map(k => '<button type="button" class="pc-onglet" role="tab" id="pc-onglet-' + k + '" aria-controls="' + k + '" data-volet="' + k + '">' + VOLETS[k] + '</button>').join('') + '</div>' : '') +
      la.map(k => '<div class="pc-volet" id="' + k + '"' + (la.length > 1 ? ' role="tabpanel" aria-labelledby="pc-onglet-' + k + '"' : '') + ' hidden>' + contenus[k] + '</div>').join('');
  }
  // Le volet montré reste tant qu'on est sur la course, même redessinée (el est neuf à chaque course). Le volet prévient (événement « volet ») : la carte du tracé a besoin de sa taille pour se dessiner.
  function montrerVolet(el, voulu) {
    const v = el.querySelector('.pc-volet#' + voulu) || el.querySelector('.pc-volet');
    el.dataset.pcVolet = v.id;
    el.querySelectorAll('.pc-volet').forEach(x => { x.hidden = x !== v; });
    el.querySelectorAll('.pc-onglet').forEach(b => { const oui = b.dataset.volet === v.id; b.setAttribute('aria-selected', String(oui)); b.tabIndex = oui ? 0 : -1; });
    v.dispatchEvent(new Event('volet'));
  }
  window.mrtVoletCourse = montrerVolet;
  function brancherVolets(el) {
    const onglets = [...el.querySelectorAll('.pc-onglet')];
    onglets.forEach((b, i) => {
      b.addEventListener('click', () => montrerVolet(el, b.dataset.volet));
      b.addEventListener('keydown', e => {
        const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: onglets.length - 1 }[e.key];
        if (j == null) return;
        e.preventDefault();
        const suivant = onglets[(j + onglets.length) % onglets.length];
        montrerVolet(el, suivant.dataset.volet);
        suivant.focus();
      });
    });
    montrerVolet(el, el.dataset.pcVolet || 'course');
  }
  // « Modifier la course » (n° 113), dans la barre du haut, le même dans les trois volets : la liste (n° 121) de tout ce qui se modifie, dans l'ordre de
  // la page. Une zone s'ouvre à sa place (data-ob « zone ») ; Parcours et Logistique ouvrent la fiche sur leur bloc (« bloc ») ; « Tout modifier », en
  // dernier, la fiche sur le volet regardé. Le ressenti d'une course courue : montré par bilan-course.js, une fois lu.
  const NOM_ZONE = { epreuve: 'Épreuve et date', objectif: 'Objectif', inscription: 'Inscription', resultat: 'Résultat', montre: 'Montre', 'a-propos': 'À propos' };
  const NOM_BLOC = { parcours: 'Parcours et tracé', logistique: 'Logistique' };
  const LIGNES = { a_venir: ['epreuve', 'objectif', 'inscription', 'parcours', 'logistique', 'a-propos'], courue: ['epreuve', 'resultat', 'ressenti', 'montre', 'parcours', 'logistique', 'a-propos'] };
  function menuModifier(c) {
    const ligne = (attr, t) => '<button type="button" class="mrt-menu-l" ' + attr + '>' + t + '</button>';
    return menuHtml('pc-modifier', '<button type="button" class="mrt-btn" data-ob="ajuster" aria-expanded="false" aria-controls="pc-modifier">Modifier la course' + window.mrtIcone.chevronBas + '</button>',
      LIGNES[c.etat === 'courue' ? 'courue' : 'a_venir'].map(k => (k === 'ressenti' ? (window.mrtBilanCourse ? ligne('data-ob="ressenti" hidden', 'Ton ressenti') : '')
        : NOM_BLOC[k] ? ligne('data-ob="bloc" data-b="' + k + '"', NOM_BLOC[k]) : ligne('data-ob="zone" data-z="' + k + '"', NOM_ZONE[k]))).join('') +
      '<div class="mrt-menu-sep" role="separator"></div>' + ligne('data-ob="modifier"', 'Tout modifier'));
  }
  const texte = t => (t ? '<p>' + esc(t).replace(/\n/g, '<br>') + '</p>' : '');
  // Stratégie : blocs séparés par une ligne vide ; un bloc = « Stratégie » ou « Boire et manger » (titre de partie), ou « ## Titre » (titre de tronçon, en gras), puis des lignes « - » (liste) ou du texte.
  // Un ancien texte sans titre ni liste s'affiche comme avant.
  const TITRES_PARTIE = ['Stratégie', 'Boire et manger'];
  function texteStrategie(t) {
    if (!t) return '';
    return String(t).split(/\n{2,}/).map(bloc => {
      const l = bloc.split('\n').filter(x => x.trim()), sortie = [];
      if (l.length && TITRES_PARTIE.includes(l[0].trim())) sortie.push('<p class="pc-sous-titre pc-st-partie">' + esc(l.shift().trim()) + '</p>');
      if (l.length && /^##\s/.test(l[0])) sortie.push('<p class="pc-st-titre">' + esc(l.shift().replace(/^##\s+/, '')) + '</p>');
      let puces = [], txt = [];
      const vider = () => { if (puces.length) sortie.push('<ul class="pc-st-liste">' + puces.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'); if (txt.length) sortie.push('<p>' + txt.map(esc).join('<br>') + '</p>'); puces = []; txt = []; };
      l.forEach(x => { if (/^-\s/.test(x)) { if (txt.length) vider(); puces.push(x.replace(/^-\s+/, '')); } else { if (puces.length) vider(); txt.push(x); } });
      vider();
      return sortie.join('');
    }).join('');
  }
  window.mrtTexteStrategie = texteStrategie;
  // Lien externe écrit en toutes lettres, suivi de la flèche dessinée.
  const lienExterne = (url, txt, classe) => '<a class="mrt-lien pc-ext' + (classe ? ' ' + classe : '') + '" href="' + esc(url) + '" target="_blank" rel="noopener">' + txt + ' ' + FLECHE + '</a>';
  // Licence ou PPS (n° 76) : relus dans Mon profil, pour une course à venir pas encore inscrite, jamais en lecture seule (edition absent).
  // Lus une fois (profil_entrainement) ; tant qu'ils ne sont pas là, la ligne attend, puis l'Inscription est redessinée.
  let licence;
  const licenceVoulue = (c, edition) => !!edition && c.etat === 'a_venir' && !c.inscrit;
  function lireLicence() {
    if (licence !== undefined) return Promise.resolve(licence);
    if (!lireLicence.p) lireLicence.p = window.mrtSupabase.from('profil_entrainement').select('*')
      .then(({ data }) => (licence = (data && data[0]) || {}), () => (licence = {}));
    return lireLicence.p;
  }
  // Licence modifiée (profil.js) : relue à la prochaine page d'une course.
  window.mrtOublierLicence = () => { licence = undefined; lireLicence.p = null; };
  // Le numéro, puis la validité ; en Alerte quand elle finit avant la course (son premier jour possible, si le mois seul est connu) ; « Aucun » : rien.
  function ligneLicence(c) {
    const t = licence ? licence.licence_type : 'aucun';
    if (t === 'aucun') return '';
    if (t !== 'ffa' && t !== 'pps') return '<a class="mrt-lien pc-a-renseigner" href="profil.html#licence">PPS à renseigner ›</a>';
    const fin = licence.licence_fin, tard = !!fin && !!c.date && fin < c.date;
    return (t === 'ffa' ? 'Licence ' : 'PPS ') + esc(licence.licence_numero || '—') + (!fin ? '' : ' ·\u00a0' + // le point avec la date, jamais seul en bout de ligne
      (tard ? '<span class="pc-licence-tard">expire le ' + F.date(fin) + ', avant la course</span>' : 'jusqu\'au ' + F.date(fin)));
  }
  // Inscription (n° 12) : l'état, puis dessous, en Texte discret, ce qui sert à s'inscrire : le prix, le site (n° 29 : « S'inscrire ↗ » tant qu'on n'est
  // pas inscrit, en Alerte quand c'est ouvert) et la licence ou le passe PPS ; chacun seulement s'il est connu.
  function zoneInscription(c, edition) {
    const sous = [c.prix != null ? 'Dossard ' + esc(nombre(c.prix)) + ' €' : '',
      lienSur(c.inscription) ? lienExterne(c.inscription, c.inscrit ? 'Site d\'inscription' : 'S\'inscrire', !c.inscrit && dossard(c).etat === 'ouvert' ? 'is-ouvert' : '') : '',
      licenceVoulue(c, edition) ? ligneLicence(c) : ''].filter(Boolean);
    return caseZone('inscription', contenuCase('Inscription', dossardHtml(c, true), sous));
  }
  // Lieu (n° 33) : OpenStreetMap, sur les coordonnées si elles sont connues, sinon une recherche du nom.
  function lieuHtml(c) {
    if (!c.lieu) return '';
    const url = c.latitude != null && c.longitude != null
      ? 'https://www.openstreetmap.org/?mlat=' + c.latitude + '&mlon=' + c.longitude + '#map=13/' + c.latitude + '/' + c.longitude
      : 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(c.lieu);
    return '<p class="pc-info"><a class="pc-lieu mrt-zone" href="' + esc(url) + '" target="_blank" rel="noopener" title="Voir sur la carte">' + esc(c.lieu) + '</a></p>';
  }
  // Heure de départ, « 7 h 30 » ; vide (ou date au mois seul) : rien, la date reste seule.
  const heureTxt = c => (c.date_approx || !c.heure ? '' : F.heure(c.heure));
  // Chiffres de la course (n° 9) : la distance et le format dessous (tu quand il répète la distance : « 10 km »), le D+ et le D− dessous ; chacun s'il est connu.
  function chiffresHtml(c) {
    const m = (v, sens) => (v != null ? esc(nombre(v)) + ' m ' + sens : ''), km = c.distance != null ? nombre(c.distance) + ' km' : '', format = c.formatLibelle || '';
    const hauteurs = [m(c.dplus, 'D+'), m(c.dmoins, 'D−')].filter(Boolean);
    return (km ? caseHtml('Distance', esc(km), format.replace(/\s/g, ' ') === km.replace(/\s/g, ' ') ? '' : esc(format)) : format ? caseHtml('Format', esc(format)) : '') +
      (hauteurs.length ? caseHtml('Dénivelé', hauteurs[0], hauteurs[1]) : '');
  }
  // Ma saison (n° 2) : le rang, puis le rôle et le statut ; hors de la saison, le statut seul. Le rôle en Accent pour la course principale.
  function saisonHtml(c, rang, total) {
    const statut = STATUTS_LIB[c.statut] || '', role = ROLES[c.role] ? '<span class="pc-role ' + classeRole(c) + '">' + ROLES[c.role] + '</span>' : '';
    return rang ? caseHtml('Ma saison', 'Étape ' + rang + ' sur ' + total, role ? role + ', ' + statut.toLowerCase() : statut) : caseHtml('Ma saison', statut, role);
  }

  // Logistique (spécification Logistique) : logements, trajets, matos, total ; jamais en lecture seule (partage). Sans le composant : le texte seul.
  const logistiqueHtml = (c, edition) => (!edition ? '' : window.mrtLogistique ? window.mrtLogistique.html() : texte(c.logistique) || VIDE);

  // Zones de la page (n° 107) : ce qui se lit ensemble se modifie ensemble. « Modifier la course » (n° 113) ou une case vide (n° 122) ouvrent la saisie
  // d'une zone à sa place (modale-course.js, fiche-course.js).
  const zone = (z, html, classe) => '<section class="pc-zone ' + classe + '" data-zone="' + z + '"><div class="pc-zone-c">' + html + '</div></section>';
  const caseZone = (z, html, large) => zone(z, html, 'pc-case' + (large ? ' ' + large : ''));
  // Objectif (n° 11) : la valeur en grand, en Accent, ses précisions dessous ; pas d'objectif : « + Objectif ».
  const zoneObjectif = (c, edition) => (c.objectif || edition ? caseZone('objectif', contenuCase('Objectif', c.objectif ? '<b class="pc-obj">' + esc(c.objectif) + '</b>' : boutonVide('objectif', 'Objectif', 'Ajouter un objectif'), esc(c.objectif_precisions)), 'is-large') : '');
  // Parcours (n° 120) : le tracé en petit, qui mène à la carte (volet Parcours) ; sans tracé, « Importer un tracé », sauf en lecture seule.
  const caseParcours = (c, edition) => (!window.mrtTrace ? '' : c.gpx
    ? caseHtml('Parcours', '<button type="button" class="mrt-lien pc-mini" data-ob="carte"><span class="pc-mini-t">' + window.mrtPatience('Chargement du tracé…') + '</span><span>Voir la carte' + window.mrtIcone.droite + '</span></button>', '', 'is-double')
    : edition ? caseHtml('Parcours', '<button type="button" class="mrt-btn pc-ajout" data-ob="importer">Importer un tracé</button>', '', 'is-double') : '');
  // Tracé illisible ou injoignable : le lien reste, et le volet Parcours dit ce qui manque.
  function remplirMini(el, c) {
    const place = el.querySelector('.pc-mini-t');
    if (place) window.mrtTrace.miniature(c).catch(() => null).then(svg => { if (svg) place.innerHTML = svg; else place.remove(); });
  }
  // À propos (n° 18) : la description, puis le site officiel (n° 30).
  function zoneApropos(c, edition) {
    const site = lienSur(c.lien) ? lienExterne(c.lien, 'Site officiel', 'pc-officiel') : '';
    return c.description || site || edition ? caseZone('a-propos', contenuCase('À propos', c.description ? '<div class="pc-texte">' + texte(c.description) + '</div>' : site || boutonVide('a-propos', 'Description', 'Ajouter une description'), c.description ? site : ''), 'is-double') : '';
  }
  // Tête de la page, à venir comme courue : nom, date et heure, lieu ; puis ce que chaque page y ajoute.
  // Date (n° 34) : la toucher ajoute la course à l'agenda, comme le menu « ⋯ ».
  function dateHtml(c) {
    const t = esc([dateLongue(c, true), heureTxt(c)].filter(Boolean).join(' · '));
    return '<p class="pc-date">' + (pourAgenda(c) ? '<button type="button" class="mrt-lien pc-ext" data-ob="agenda" aria-label="' + t + ', ajouter à l\'agenda" title="Ajouter à l\'agenda">' + t + AGENDA + '</button>' : t) + '</p>';
  }
  const teteHtml = (c, suite) => zone('epreuve', '<h2 class="pc-titre">' + nomHtml(c) + '</h2>' + dateHtml(c) + lieuHtml(c) + (suite || ''), 'pc-tete');
  const voisinesHtml = (prec, suiv) => '<nav class="pc-nav" aria-label="Courses voisines">' +
    (prec ? '<a class="is-precedente mrt-zone" href="' + pageCourse(prec) + '"><span>' + window.mrtIcone.gauche + 'Course précédente</span><b>' + esc(nom(prec)) + '</b></a>' : '') +
    (suiv ? '<a class="is-suivante mrt-zone" href="' + pageCourse(suiv) + '"><span>Course suivante' + window.mrtIcone.droite + '</span><b>' + esc(nom(suiv)) + '</b></a>' : '') + '</nav>';

  // Barre du haut : « Modifier la course » (n° 113), « ⋯ » (n° 108 : agenda, supprimer) puis la croix ; pas de menu s'il est vide.
  const menuHtml = (id, bouton, lignes) => '<div class="pc-plus">' + bouton + '<div class="mrt-menu" id="' + id + '" hidden>' + lignes + '</div></div>';
  const POUBELLE = '<svg class="ob-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function barreHaut(c, edition) {
    const items = [c && pourAgenda(c) ? ['agenda', AGENDA, 'Ajouter à l\'agenda'] : null,
      c && edition ? ['supprimer', POUBELLE, 'Supprimer la course'] : null].filter(Boolean);
    return '<div class="pc-barre">' + (c && edition ? menuModifier(c) : '') + (items.length ? menuHtml('pc-menu', '<button type="button" class="mrt-rond" data-ob="plus" aria-expanded="false" aria-controls="pc-menu" aria-label="Autres actions" title="Autres actions">' + window.mrtIcone.points + '</button>',
      items.map(([a, i, t]) => '<button type="button" class="mrt-menu-l" data-ob="' + a + '">' + i + t + '</button>').join('')) : '') +
      '<button type="button" class="pc-fermer mrt-rond is-fermer" data-ob="fermer" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>';
  }
  // Un menu se ferme au choix, en touchant ailleurs, en ouvrant l'autre et par Échap (modale-course.js) ; rend le bouton du menu qui était ouvert.
  function fermerMenu(focus) {
    const b = document.querySelector('.pc-plus > [aria-expanded="true"]');
    if (!b) return null;
    b.nextElementSibling.hidden = true; b.setAttribute('aria-expanded', 'false');
    if (focus) b.focus({ preventScroll: true });
    return b;
  }
  // Au clavier (e.detail nul), la main passe à la première ligne.
  function ouvrirMenu(b, e) {
    if (fermerMenu() === b) return;
    const m = b.nextElementSibling;
    m.hidden = false; b.setAttribute('aria-expanded', 'true');
    if (e.detail === 0) m.firstElementChild.focus();
  }
  window.mrtFermerMenuCourse = () => fermerMenu(true);
  document.addEventListener('click', e => { if (!e.target.closest('.pc-plus')) fermerMenu(); });
  // Actions communes aux deux pages (à venir, courue) : les deux menus, les zones, la fiche entière sur un bloc (« Tout modifier » : celui du volet regardé),
  // et la case Parcours (n° 120).
  const actionsPage = (el, c, ctx, edition) => Object.assign({ fermer: ctx.modale.fermer,
    plus: ouvrirMenu, carte: () => { montrerVolet(el, 'parcours'); el.querySelector('.pc-onglets').scrollIntoView({ block: 'nearest' }); el.querySelector('#pc-onglet-parcours').focus({ preventScroll: true }); },
    agenda: () => { fermerMenu(true); ajouterAgenda(c); } }, edition && { ajuster: ouvrirMenu, zone: b => { fermerMenu(); edition.zone(b.dataset.z); },
    bloc: b => { fermerMenu(); edition.modifier(c.id, { volet: b.dataset.b }); }, modifier: () => { fermerMenu(); edition.modifier(c.id, { volet: el.dataset.pcVolet }); },
    ressenti: () => { fermerMenu(true); el.querySelector('.bc-page').dispatchEvent(new Event('ressenti')); }, supprimer: () => { fermerMenu(true); edition.supprimer(); },
    importer: () => el.querySelector('.tr-fichier').click() });

  // Parcours (n° 25), à venir comme courue : carte et profil du GPX (26, 32), téléchargement (27), puis la stratégie (16) ;
  // sans GPX, « Importer un tracé » (28), sauf en lecture seule.
  function parcoursHtml(c, edition) {
    const T = window.mrtTrace;
    const trace = !T ? '' : c.gpx
      ? '<div class="tr-zone"></div>'
      : edition ? '<p class="tr-actions"><button type="button" class="mrt-btn" data-ob="importer">Importer un tracé</button><input type="file" class="tr-fichier" accept=".gpx" hidden></p>' +
        '<div class="tr-choix-zone" hidden></div><p class="tr-erreur" aria-live="polite"></p>' : '';
    // Lecture du parcours (78 à 85) : tableau des ravitaillements ; complété une fois le tracé lu.
    const lecture = window.mrtLectureParcours ? window.mrtLectureParcours.html(c, edition) : '';
    return (trace ? '<div class="mrt-rubrique">' + trace + '</div>' : '') + lecture + strategieHtml(c, edition);
  }
  // Stratégie à venir (§ 3.11) : le titre, ses actions à droite (Refaire avec l'IA, crayon, Mode course), hors lecture seule ; sans stratégie, dessous et à
  // gauche (Proposer une stratégie, Écrire moi-même) ; puis le message, la proposition et le texte, un seul à la fois (54, 55, 114, 115). Course courue : le titre et le texte.
  function strategieHtml(c, edition) {
    const S = window.mrtStrategie, avenir = c.etat === 'a_venir' && S, actions = edition && avenir;
    const texteStrat = c.strategie ? texteStrategie(String(c.strategie).replace(/^Stratégie\n/, '')) : '';
    const titre = '<h4 class="mrt-rub-titre">Stratégie de course</h4>', texte = c.strategie ? '<div class="pc-st-texte">' + texteStrat + '</div>' : '';
    return !avenir ? (c.strategie ? '<div class="pc-strategie mrt-rubrique"><div class="pc-st-tete">' + titre + (edition && S ? S.actions(c) : '') + '</div>' + texteStrat + '</div>' : '')
      : !c.strategie && !actions ? ''
      : '<div class="pc-strategie mrt-rubrique"><div class="pc-st-tete' + (c.strategie ? '' : ' is-vide') + '">' + titre + (actions ? S.actions(c) : '') + '</div>' +
        (actions ? S.html(c, texte) : texte) + '</div>';
  }
  // La stratégie : IA et mode course (strategie.js), et son crayon (n° 92) qui l'ouvre à l'écriture, à sa place. Rangée, elle est redessinée seule :
  // ni la carte, ni une autre saisie ouverte ne bougent ; les heures de passage du tableau la suivent.
  function brancherStrategie(el, c, ctx, edition) {
    const S = window.mrtStrategie, E = window.mrtSaisieParcours, zone = el.querySelector('.pc-strategie');
    if (!S || !zone) return;
    const redessiner = () => {
      const lp = el.querySelector('.lp');
      zone.outerHTML = strategieHtml(c, edition);
      brancherStrategie(el, c, ctx, edition);
      const b = el.querySelector('[data-st="modifier"]');
      if (b) b.focus({ preventScroll: true });
      if (lp && lp.__lp) window.mrtLectureParcours.remplir(lp, c, lp.__lp);
    };
    S.brancher(el, c, ctx, async () => redessiner());
    const crayon = zone.querySelector('[data-st="modifier"]');
    if (crayon) crayon.addEventListener('click', () => E.ouvrir(zone, { titre: 'Stratégie de course', course: c, corps: z => E.texte(z, c.strategie), fin: () => redessiner() }));
  }
  // Tracé : dessiné la première fois que Parcours s'affiche (la carte a besoin de sa taille) ; import depuis la consultation (volet Parcours, ou case n° 120
  // du volet Course) : un fichier choisi, la page passe sur Parcours, où se lisent l'erreur, le choix entre plusieurs tracés, puis la carte.
  function brancherParcours(el, c, ctx, edition) {
    const T = window.mrtTrace, parcours = el.querySelector('#parcours');
    if (!T || !parcours) return;
    const zone = parcours.querySelector('.tr-zone');
    const lecture = lu => { if (window.mrtLectureParcours) window.mrtLectureParcours.remplir(parcours.querySelector('.lp'), c, Object.assign({ editer: !!edition, zone }, lu)); };
    lecture();
    if (c.gpx) parcours.addEventListener('volet', () => T.dessiner(zone, c, lecture));
    const fichier = el.querySelector('.tr-fichier');
    if (fichier) fichier.addEventListener('change', async () => {
      const f = fichier.files[0], msg = parcours.querySelector('.tr-erreur'), b = parcours.querySelector('[data-ob="importer"]');
      if (!f) return;
      fichier.value = '';
      montrerVolet(el, 'parcours');
      if (ctx.modale && ctx.modale.libre && !(await ctx.modale.libre())) return; // la page est relue après l'import : une saisie ouverte serait perdue
      const v = await T.verifier(f);
      msg.textContent = v.erreur || '';
      if (v.erreur) return;
      // Plusieurs tracés dans le fichier : on garde celui de la course.
      const zone = el.querySelector('.tr-choix-zone');
      const choisi = v.pistes.length > 1 ? await T.choisir(zone, v.pistes, Number(c.distance)) : v.pistes[0];
      zone.hidden = true;
      if (!choisi) return;
      b.disabled = true;
      b.insertAdjacentHTML('afterend', window.mrtPatience('Envoi du GPX…')); // les traits de l'attente, jusqu'à la page redessinée
      const traits = b.nextElementSibling;
      const err = await T.ranger(c, choisi.texte);
      msg.textContent = err || '';
      if (!err && ctx.actualiser) await ctx.actualiser(); // la page redessinée garde Parcours, avec la carte
      traits.remove();
      b.disabled = false;
    });
    brancherStrategie(el, c, ctx, edition);
  }

  // ctx : données de préparation (séances, phases : composants/preparation.js), ancre demandée (ctx.ancre) et
  // modale (ctx.modale = { fermer } : modale-course.js).
  window.renderPageCourse = function (el, courses, id, edition, ctx) {
    majCap(courses);
    el.classList.add('pc');
    const etapes = window.mrtEtapes(courses);
    // Ordre de la feuille de route, candidats d'un groupe compris, un par un.
    const suite = etapes.flatMap(e => (e.course ? [e.course] : e.candidats));
    let i = suite.findIndex(c => c.id === id);
    // Hors feuille de route (course repérée, sans date ou option passée) : la page s'ouvre sans voisines ni numéro d'étape.
    const horsRoute = i < 0 ? courses.find(x => x.id === id && x.etat === 'a_venir') : null;
    if (horsRoute) { suite.push(horsRoute); i = suite.length - 1; }
    if (i < 0) {
      el.innerHTML = barreHaut(null) + '<p class="ob-vide">Course introuvable.</p>';
      brancher(el, { fermer: ctx.modale.fermer });
      return null;
    }
    const c = suite[i], prec = horsRoute ? null : suite[i - 1], suiv = horsRoute ? null : suite[i + 1];
    const rang = etapes.findIndex(e => e.course === c || (e.candidats || []).includes(c)) + 1;
    const autres = c.statut === 'option' && c.groupe_options ? suite.filter(x => x !== c && x.statut === 'option' && x.groupe_options === c.groupe_options) : [];
    const retenable = c.statut === 'option' && !!c.groupe_options;
    const marquable = c.statut === 'confirmee' && !!c.date && c.date <= aujourdhui();
    // Passée sans résultat : le bandeau « À faire » (n° 40) tient lieu de « Départ dans · Course courue ».
    const aFaire = !!edition && marquable && window.mrtDernierJour(c) < aujourdhui();
    const enDirect = !c.date_approx && c.date === aujourdhui() && lienSur(c.lien_resultats);
    const meteoHtml = window.mrtMeteo ? window.mrtMeteo.html(c, { situer: !!edition }) : '';
    el.innerHTML = barreHaut(c, edition) +
      teteHtml(c,
        (sansCompteur(c) || aFaire ? '' : '<div class="pc-cpt" role="timer" title="Départ dans">' + compteurHtml(c) + '</div>') +
        (enDirect ? '<p class="pc-direct">' + lienExterne(c.lien_resultats, 'Résultats en direct') + '</p>' : '') +
        (autres.length ? '<p class="pc-groupe">' + esc(c.groupe_options) + ' · ' + (autres.length > 1 ? 'autres options' : 'autre option') + ' : ' +
          autres.map(x => '<a href="' + pageCourse(x) + '">' + esc(nom(x)) + '</a>').join(', ') + '</p>' : '') +
        (aFaire ? '<p class="pc-afaire"><b>À faire</b> · Saisis ton résultat : la course a eu lieu le ' + esc(dateCourte(c)) + '.</p>' : '') +
        (edition && (retenable || marquable) ? '<div class="pc-actions">' +
          (retenable ? '<button type="button" class="mrt-btn" data-ob="retenir">Retenir cette course</button>' : '') +
          (marquable ? '<button type="button" class="mrt-btn" data-ob="marquer">Marquer comme courue</button>' : '') + '</div>' : '')) +
      voletsHtml({
        course: '<div class="pc-grille">' + zoneObjectif(c, edition) + chiffresHtml(c) + saisonHtml(c, rang, etapes.length) + zoneInscription(c, edition) + caseParcours(c, edition) +
          // Météo (§ 5.4) : lue ensuite (meteo.js).
          (meteoHtml ? '<div class="pc-case is-double"><span class="pc-lib">Météo</span>' + meteoHtml + '</div>' : '') +
          zoneApropos(c, edition) + '</div>',
        parcours: parcoursHtml(c, edition), logistique: logistiqueHtml(c, edition) }) +
      voisinesHtml(prec, suiv);
    brancher(el, Object.assign(actionsPage(el, c, ctx, edition), edition && { retenir: () => edition.retenir(c.id), marquer: () => edition.marquer(c.id) }));
    brancherParcours(el, c, ctx, edition);
    if (edition && window.mrtLogistique) window.mrtLogistique.brancher(el, c);
    brancherVolets(el);
    remplirMini(el, c);
    // Licence pas encore lue : l'Inscription est redessinée ensuite, dans sa page ou mise de côté pendant une saisie.
    const ins = el.querySelector('[data-zone="inscription"] .pc-zone-c');
    if (licenceVoulue(c, edition) && licence === undefined) lireLicence().then(() => {
      const neuve = document.createElement('div');
      neuve.innerHTML = zoneInscription(c, edition);
      ins.replaceChildren(...neuve.querySelector('.pc-zone-c').childNodes);
    });
    // Adresse en #ouverture : la zone Inscription s'ouvre à la saisie, sur la date d'ouverture des inscriptions, une seule fois.
    if (ctx.ancre === '#ouverture' && !ctx.ancreFaite) {
      ctx.ancreFaite = true;
      if (edition) edition.zone('inscription', 'ouverture_inscriptions');
    }
    const meteo = el.querySelector('.mt-meteo');
    if (meteo) window.mrtMeteo.remplir(meteo, c, { fiche: true });
    couperNoms();
    lancerCompteurs();
    return c;
  };

  // ----- Consultation d'une course courue (§ 3.8) : ouverte depuis le Palmarès -----
  const hmsFiche = s => (s == null ? '' : F.duree(s));
  const allureTxt = s => (s == null ? '' : F.allure(s));
  // « place / effectif » (la place seule si l'effectif est inconnu) ; rien sans place.
  // Rang ordinal comme dans le Palmarès : « 1er » (« 1re » pour une coureuse), « 2e », « 14e », suivi de l'effectif s'il est connu.
  // Catégorie d'âge FFA, en clair, suivie du sexe : « Master 2 Homme ».
  const CATEGORIES = { CA: 'Cadet', JU: 'Junior', ES: 'Espoir', SE: 'Senior', 'S-M0': 'Senior-Master 0' };
  const categorie = (code, feminin) => (code ? (CATEGORIES[code] || 'Master ' + code.slice(1)) + (feminin ? ' Femme' : ' Homme') : '');
  const place = (p, n, feminin) => (p == null ? '' : (p === 1 ? (feminin ? '1re' : '1er') : nombre(p) + 'e') + (n != null ? ' / ' + nombre(n) : ''));

  // ctx.ordre() : identifiants des courses du Palmarès, dans l'ordre du tableau (précédente et suivante).
  window.renderPageCourseCourue = function (el, courses, id, edition, ctx) {
    el.classList.add('pc');
    const c = courses.find(x => x.id === id && x.etat === 'courue');
    if (!c) {
      el.innerHTML = barreHaut(null) + '<p class="ob-vide">Course introuvable.</p>';
      brancher(el, { fermer: ctx.modale.fermer });
      return null;
    }
    // Précédente et suivante : l'ordre du tableau du Palmarès ; ailleurs (Calendrier, accueil, adresse), de la plus récente à la plus ancienne.
    const ordre = ctx.ordre ? ctx.ordre().map(i => courses.find(x => x.id === i)).filter(Boolean)
      : courses.filter(x => x.etat === 'courue' && x.date).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    const k = ordre.findIndex(x => x.id === id), prec = ordre[k - 1], suiv = ordre[k + 1];
    const temps = c.dnf ? 'DNF' : hmsFiche(c.temps);
    // Une case par valeur, une valeur vide n'est pas affichée : le temps en grand, puis l'objectif visé (on compare d'un coup d'œil), les places et l'allure.
    const effectif = n => (n != null ? ' <span class="pc-sur-n">/ ' + nombre(n) + '</span>' : '');
    const rang = (p, n) => (p == null ? '' : esc(place(p, null, ctx.feminin)) + effectif(n));
    const vitesse = c.dnf ? null : c.vitesse || (c.allure ? Math.round(36000 / c.allure) / 10 : null);
    const cases = l => l.filter(r => r[1]).map(r => caseHtml(r[0], r[1], r[2])).join('');
    const page = lienSur(c.lien_resultats) ? lienExterne(c.lien_resultats, 'Page des résultats', 'pc-lien-res') : '';
    const places = cases([['Objectif', esc(c.objectif), esc(c.objectif_precisions)], ['Place', rang(c.place, c.effectif)],
      ['Catégorie', rang(c.place_categorie, c.effectif_categorie), c.place_categorie != null ? esc(categorie(c.categorie, ctx.feminin)) : ''], ['Sexe', rang(c.place_sexe, c.effectif_sexe)],
      ['Vitesse', vitesse ? esc(nombre(vitesse)) + ' km/h' : ''], ['Allure', !c.dnf && c.allure != null ? esc(allureTxt(c.allure)) : '']]);
    // Montre : ses valeurs seules, plus discrètes que le résultat ; section absente sans aucune valeur, sauf « + Valeurs de la montre » pour les saisir.
    const km = v => (v != null ? esc(nombre(v)) + ' km' : ''), m = (v, sens) => (v != null ? esc(nombre(v)) + ' m ' + sens : '');
    const montre = cases([['Temps', esc(hmsFiche(c.montre_temps))], ['Distance', km(c.montre_distance)], ['Dénivelé', m(c.montre_dplus, 'D+') || m(c.montre_dmoins, 'D−'), c.montre_dplus != null ? m(c.montre_dmoins, 'D−') : ''],
      ['Allure', esc(allureTxt(c.montre_allure))], ['FC moyenne', c.fc_moyenne != null ? esc(c.fc_moyenne) + ' bpm' : '']]);
    el.innerHTML = barreHaut(c, edition) + teteHtml(c) +
      voletsHtml({
        course: '<div class="pc-grille">' +
          (temps || places || page || edition ? caseZone('resultat', '<div class="pc-grille">' + caseHtml('Temps', temps ? '<b class="pc-obj">' + esc(temps) + '</b>' : edition ? boutonVide('resultat', 'Résultat', 'Ajouter le résultat') : VIDE, page, 'is-large') + places + '</div>', 'is-large') : '') +
          chiffresHtml(c) + (c.dossard ? caseHtml('Dossard', esc(c.dossard)) : '') +
          (edition && window.mrtBilanCourse ? window.mrtBilanCourse.html() : '') + // ton ressenti et le bilan (C37 à C41), jamais sur un site partagé
          (montre || edition ? caseZone('montre', '<h3 class="mrt-rub-titre">Montre</h3>' + (montre ? '<div class="pc-grille">' + montre + '</div>' : boutonVide('montre', 'Valeurs de la montre', 'Ajouter les valeurs de la montre')), 'is-large') : '') +
          caseParcours(c, edition) + zoneApropos(c, edition) + '</div>',
        parcours: parcoursHtml(c, edition), logistique: logistiqueHtml(c, edition) }) +
      voisinesHtml(prec, suiv);
    brancher(el, actionsPage(el, c, ctx, edition));
    if (edition && window.mrtBilanCourse) window.mrtBilanCourse.brancher(el, c, ctx);
    brancherParcours(el, c, ctx, edition);
    if (edition && window.mrtLogistique) window.mrtLogistique.brancher(el, c);
    brancherVolets(el);
    remplirMini(el, c);
    couperNoms();
    return c;
  };

  // ----- Saisie et édition (§ 3.7) -----
  window.mrtEdition = function (page, courses, apres) {
    if (page.lectureSeule) return null;
    const ouvrir = async (course, extra) => {
      const liste = courses();
      const groupes = [...new Set(liste.filter(x => x.statut === 'option' && x.groupe_options).map(x => x.groupe_options))];
      // Course à venir : les phases réglées dans Mon plan, qui suivent sa date.
      const preparation = extra.mode === 'a_venir' && window.mrtPreparation ? { semaines: (await page.relirePlan()).semaines } : null;
      window.mrtFicheCourse(Object.assign({ course, references: await window.mrtReferences(), groupes, apres, preparation }, extra));
    };
    const trouver = id => courses().find(x => x.id === id) || null;
    return {
      ajouter: extra => ouvrir(null, Object.assign({ mode: 'a_venir' }, extra)),
      // Modifier : la fiche d'édition directement (cartes de la vue Toutes) ; une course courue s'ouvre dans sa fiche de résultat.
      modifier: (id, extra) => { const c = trouver(id); if (c) ouvrir(c, Object.assign({ mode: c.etat === 'courue' ? 'courue' : 'a_venir' }, extra)); },
      // Le candidat devient Confirmée et quitte le groupe ; les autres passent Repérée, sans être supprimés.
      retenir: async id => {
        const c = trouver(id);
        if (!c || !(await window.mrtConfirmer({ texte: 'Retenir cette course ? Les autres options de « ' + c.groupe_options + ' » passeront au statut Repérée.', action: 'Retenir' }))) return;
        const db = window.mrtSupabase.from('courses');
        const autres = await db.update({ statut: 'a_surveiller', groupe_options: null }).eq('groupe_options', c.groupe_options).eq('statut', 'option').neq('id', c.id);
        const lui = autres.error ? autres : await window.mrtSupabase.from('courses').update({ statut: 'confirmee', groupe_options: null }).eq('id', c.id);
        if (lui.error) { console.warn(lui.error); window.mrtConfirmer({ texte: 'Enregistrement impossible pour l\'instant.', action: 'Fermer', seul: true }); return; }
        apres();
      }
    };
  };
})();
