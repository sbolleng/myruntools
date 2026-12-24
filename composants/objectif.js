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

  // Compteur (§ 5.1), mis à jour par un seul minuteur pour toute la page : sur la page d'une course, quatre cases (j, h, min, s) ;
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
        // Sur la page d'une course, le libellé « Départ dans » devient « Départ » : « Départ · Donné à 8 h 30 ».
        const lib = el.classList.contains('is-court') ? null : el.closest('.ob-ligne') && el.closest('.ob-ligne').querySelector('.ob-lib');
        const jour = el.dataset.jour === aujourdhui(), h = el.dataset.heure;
        const mot = el.dataset.mois === aujourdhui().slice(0, 7) ? 'Ce mois-ci' : !jour ? 'Course courue' : !h ? 'Aujourd\'hui' : (lib ? 'Donné à ' : 'Départ donné à ') + h;
        if (el.textContent !== mot) { el.classList.add('is-fini'); el.textContent = mot; if (lib) lib.textContent = 'Départ'; }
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

  // Précisions de l'objectif : sous sa valeur, en Texte discret.
  const precisions = c => (c.objectif_precisions ? '<span class="pc-precisions">' + esc(c.objectif_precisions) + '</span>' : '');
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
  function carteCourse(c, o) {
    o = o || {};
    const sans = sansCompteur(c) || c.statut === 'a_surveiller';
    return '<article class="ob-carte' + (o.classe ? ' ' + o.classe : '') + (sans ? ' sans-cpt' : '') + '" data-id="' + esc(c.id) + '"' + (o.mini && c.gpx ? ' data-mini="' + esc(c.id) + '"' : '') + '>' +
      '<span class="ob-role ' + classeRole(c) + '">' + libelle(c, o.statut) + '</span>' + (sans ? '' : compteurHtml(c, true)) +
      titre(c, 'h3') + '<span class="ob-date">' + dateCourte(c) + '</span>' + info(c) + lignes(c, true) + '</article>';
  }
  function carteGroupe(e) {
    const n = e.candidats.length;
    // Rôle du groupe : celui de ses candidats (« 2 options · Objectif ou Préparatoire »).
    const roles = [...new Set(e.candidats.map(c => ROLES[c.role]).filter(Boolean))].join(' ou ');
    return '<article class="ob-carte ob-groupe"><h3 class="ob-nom">' + esc(e.groupe) + '</h3>' +
      '<span class="ob-role">' + n + (n > 1 ? ' options' : ' option') + (roles ? '\u00a0· ' + roles : '') + '</span><div class="ob-cands">' +
      e.candidats.map(c => '<div class="ob-cand">' + titre(c, 'h4') + '<span class="ob-date">' + dateCourte(c) + '</span>' + info(c) + lignes(c, false) + '</div>').join('') +
      '</div></article>';
  }

  // Boutons ronds du Palmarès (design.md, § 6) : « + » et crayon.
  const PLUS = '<svg class="ob-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  // Agenda : un fichier .ics (iCalendar) que le téléphone ou l'ordinateur ajoute à son agenda ; journée entière sans heure de départ, sinon une heure.
  const AGENDA = '<svg class="ob-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v10h-11z M2.5 6.5h11 M5.5 2v3 M10.5 2v3 M8 8.5v3.5 M6.25 10.25h3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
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

  // Tracé en filigrane (§ 3.1, n° 14) : sur la carte d'une étape seulement, quand la course a un tracé ; téléphone et ordinateur.
  // Dessinée une fois la feuille de route affichée : chaque tracé se télécharge, la liste n'attend pas.
  function miniatures(el, etapes) {
    if (!window.mrtTrace || !window.mrtTrace.miniature) return;
    const cartes = el.querySelectorAll('.ob-carte[data-mini]');
    etapes.filter(e => e.course && e.course.gpx).forEach(e => {
      const carte = [...cartes].find(x => x.dataset.mini === e.course.id);
      if (!carte) return;
      window.mrtTrace.miniature(e.course).then(svg => {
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

  // ----- Page d'une course (§ 3.4, option A) -----
  // Texte repliable : le titre, précédé d'un chevron ; un toucher sur le titre l'ouvre ou le ferme.
  const CHEVRON = window.mrtIcone.chevron; // chevron commun des titres repliables (mrt-chev)
  // Un texte vide n'est pas affiché, sauf depuis la page Courses (ctx.toutOuvert : montrerVides) ou quand il est demandé
  // (vide : Inscription, toujours là) : le bloc reste alors, fermé, avec « Non renseigné ».
  let montrerVides = false;
  const VIDE = '<p class="pc-vide">Non renseigné</p>';
  // Résumé (n° 102) : sous le titre replié, ce que la zone contient ; il disparaît à l'ouverture.
  const resumeHtml = r => '<span class="pc-resume">' + esc(r) + '</span>';
  const cellule = (titreCellule, html, ancre, vide, resume) => (html || montrerVides || vide ? '<details class="pc-cellule mrt-deroule' + (html ? '' : ' is-vide') + '"' + (ancre ? ' id="' + ancre + '"' : '') + '><summary>' + CHEVRON +
    '<span class="pc-cel-t">' + titreCellule + '</span>' + (!html ? resumeHtml('Non renseigné') : resume ? resumeHtml(resume) : '') + '</summary><div class="pc-corps">' + (html || VIDE) + '</div></details>' : '');
  const titreDe = d => d.querySelector('.pc-cel-t').textContent;
  const resumeParcours = c => { const n = (Array.isArray(c.ravitaillements_km) ? c.ravitaillements_km : []).filter(k => Number(k) > 0).length;
    return [c.gpx ? 'Tracé GPX' : '', n ? n + (n > 1 ? ' ravitaillements' : ' ravitaillement') : '', String(c.strategie || '').trim() ? 'Stratégie' : ''].filter(Boolean).join(' · ') || 'Non renseigné'; };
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
    return ligneZone('inscription', 'Inscription', dossardHtml(c, true) + (sous.length ? '<div class="pc-sous">' + sous.map(x => '<span>' + x + '</span>').join('') + '</div>' : ''), edition);
  }
  // Lieu (n° 6) : OpenStreetMap, sur les coordonnées si elles sont connues, sinon une recherche du nom.
  const REPERE = '<svg class="pc-repere" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 11s3.6-3.4 3.6-6.1A3.6 3.6 0 0 0 2.4 4.9C2.4 7.6 6 11 6 11z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><circle cx="6" cy="4.9" r="1.2" fill="currentColor"/></svg>';
  function lieuHtml(c) {
    if (!c.lieu) return '';
    const url = c.latitude != null && c.longitude != null
      ? 'https://www.openstreetmap.org/?mlat=' + c.latitude + '&mlon=' + c.longitude + '#map=13/' + c.latitude + '/' + c.longitude
      : 'https://www.openstreetmap.org/search?query=' + encodeURIComponent(c.lieu);
    const mots = c.lieu.trim().split(/\s+/), suite = mots.slice(1).join(' '); // point, repère et premier mot ne se quittent pas (pc-insec) ; la suite passe à la ligne
    return '<a class="pc-lieu mrt-zone" href="' + esc(url) + '" target="_blank" rel="noopener" title="Voir sur la carte">' + REPERE + '<span>' + esc(mots[0]) + (suite ? '<span class="pc-lieu-suite"> ' + esc(suite) + '</span>' : '') + '</span></a>';
  }
  // Heure de départ, « 7 h 30 » ; vide (ou date au mois seul) : rien, la date reste seule.
  const heureTxt = c => (c.date_approx || !c.heure ? '' : F.heure(c.heure));
  // Chiffres de la course (n° 9) : distance, D+ et D−, en tête de la fiche, en grand, le libellé dessous ; chacun seulement s'il est connu.
  // Milliers séparés d'une espace fine : en chasse fixe, l'espace ordinaire les écarte trop.
  const chiffre = (v, unite, lib) => '<div class="pc-ch"><b class="pc-ch-v">' + v + '<span class="pc-ch-u"> ' + unite + '</span></b><span class="ob-lib">' + lib + '</span></div>';
  function chiffresHtml(c) {
    const n = x => esc(nombre(x)).replace(/\u00a0/g, '\u202f');
    const html = (c.distance != null ? chiffre(n(c.distance), 'km', 'Distance') : '') + (c.dplus != null ? chiffre(n(c.dplus), 'm', 'D+') : '') +
      (c.dmoins != null ? chiffre(n(c.dmoins), 'm', 'D−') : '');
    return html ? '<div class="pc-chiffres">' + html + '</div>' : '';
  }

  // Logistique (spécification Logistique) : logements, trajets, matos, total ; jamais en lecture seule (partage). Sans le composant : le texte seul.
  const logistiqueHtml = (c, edition) => (!edition ? '' : window.mrtLogistique ? window.mrtLogistique.html(c) : cellule('Logistique', texte(c.logistique)));

  // Zones de la page (n° 107) : ce qui se lit ensemble se modifie ensemble. Un crayon par zone, toujours à droite ; il ouvre la saisie de la zone
  // à sa place (modale-course.js, fiche-course.js). Lecture seule : les mêmes zones, sans crayon.
  const crayonZone = (z, edition) => (edition ? '<button type="button" class="mrt-rond pc-crayon" data-ob="zone" data-z="' + z + '" aria-label="' + NOM_ZONE[z] + '" title="' + NOM_ZONE[z] + '">' + window.mrtIcone.crayon + '</button>' : '');
  const NOM_ZONE = { epreuve: 'Modifier l\'épreuve et la date', objectif: 'Modifier l\'objectif', inscription: 'Modifier l\'inscription', 'a-propos': 'Modifier la description et les liens', resultat: 'Modifier le résultat', montre: 'Modifier les valeurs de la montre' };
  const zone = (z, html) => '<section class="pc-zone" data-zone="' + z + '">' + html + '</section>';
  // Une ligne de la fiche et son crayon : libellé, valeur.
  const ligneZone = (z, lib, html, edition) => zone(z, '<div class="pc-zl"><div class="ob-ligne"><span class="ob-lib">' + lib + '</span><div>' + html + '</div></div>' + crayonZone(z, edition) + '</div>');
  // Objectif (n° 11) : la valeur en grand, en Accent, ses précisions dessous ; pas d'objectif : « Non renseigné », pour le crayon seulement.
  const zoneObjectif = (c, edition) => (c.objectif || edition ? ligneZone('objectif', 'Objectif', c.objectif ? '<b class="pc-obj">' + esc(c.objectif) + '</b>' + precisions(c) : '<span class="pc-vide">Non renseigné</span>', edition) : '');
  // À propos (n° 18) : la description repliée, le site officiel (n° 30) à droite du titre, puis le crayon.
  const zoneApropos = (c, edition, officiel) => (c.description || officiel || edition || montrerVides
    ? zone('a-propos', '<div class="pc-fiche-bas">' + cellule('À propos', texte(c.description), 'a-propos', !!edition) + (officiel || '') + crayonZone('a-propos', edition) + '</div>') : '');

  // Barre du haut : « ⋯ » (n° 108 : agenda, tout modifier, supprimer) puis la croix ; pas de menu s'il est vide.
  const POUBELLE = '<svg class="ob-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function barreHaut(c, edition) {
    const items = [c && c.etat === 'a_venir' && c.date && !c.date_approx ? ['agenda', AGENDA, 'Ajouter à l\'agenda'] : null,
      c && edition ? ['modifier', window.mrtIcone.crayon, 'Tout modifier'] : null, c && edition ? ['supprimer', POUBELLE, 'Supprimer la course'] : null].filter(Boolean);
    return '<div class="pc-barre">' + (items.length ? '<div class="pc-plus"><button type="button" class="mrt-rond" data-ob="plus" aria-expanded="false" aria-controls="pc-menu" aria-label="Autres actions" title="Autres actions">' + window.mrtIcone.points + '</button>' +
      '<div class="mrt-menu" id="pc-menu" hidden>' + items.map(([a, i, t]) => '<button type="button" class="mrt-menu-l" data-ob="' + a + '">' + i + t + '</button>').join('') + '</div></div>' : '') +
      '<button type="button" class="pc-fermer mrt-rond is-fermer" data-ob="fermer" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>';
  }
  // Le menu se ferme au choix, en touchant ailleurs et par Échap (modale-course.js) ; rend vrai s'il était ouvert.
  function fermerMenu(focus) {
    const m = document.getElementById('pc-menu'), b = document.querySelector('[data-ob="plus"]');
    if (!m || m.hidden) return false;
    m.hidden = true; b.setAttribute('aria-expanded', 'false');
    if (focus) b.focus();
    return true;
  }
  window.mrtFermerMenuCourse = () => fermerMenu(true);
  document.addEventListener('click', e => { if (!e.target.closest('.pc-plus')) fermerMenu(); });
  // Actions communes aux deux pages (à venir, courue) : le menu, les crayons, « Tout modifier » (la fiche entière, sur le bloc regardé).
  const actionsPage = (el, c, ctx, edition) => Object.assign({ fermer: ctx.modale.fermer,
    plus: (b, e) => { const m = document.getElementById('pc-menu'); if (fermerMenu()) return; m.hidden = false; b.setAttribute('aria-expanded', 'true'); if (e.detail === 0) m.firstElementChild.focus(); },
    agenda: () => { fermerMenu(true); ajouterAgenda(c); } }, edition && { zone: b => edition.zone(b.dataset.z),
    modifier: () => { fermerMenu(); window.mrtBlocVise = zoneVue(el); edition.modifier(c.id); }, supprimer: () => { fermerMenu(true); edition.supprimer(); },
    importer: () => el.querySelector('.tr-fichier').click() });

  // Zone de la page regardée (texte déplié le plus visible) → bloc de la fiche à ouvrir par « Tout modifier » (la description est dans Course).
  const BLOC_DE = { 'a-propos': 'course', parcours: 'parcours', logistique: 'logistique' };
  function zoneVue(el) {
    let meilleur = null, vu = 0;
    el.querySelectorAll('details.pc-cellule[open][id]').forEach(d => {
      const r = d.getBoundingClientRect(), h = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (h > vu && BLOC_DE[d.id]) { vu = h; meilleur = BLOC_DE[d.id]; }
    });
    return meilleur;
  }
  let parcoursOuvert = null;
  // Parcours (n° 25), à venir comme courue : carte et profil du GPX (26, 32), téléchargement (27), puis la stratégie (16) ;
  // sans GPX, « Importer un GPX » (28), sauf en lecture seule.
  function parcoursHtml(c, edition) {
    const T = window.mrtTrace;
    const trace = !T ? '' : c.gpx
      ? '<div class="tr-zone"></div>'
      : edition ? '<p class="tr-actions"><button type="button" class="mrt-btn" data-ob="importer">Importer un GPX</button><input type="file" class="tr-fichier" accept=".gpx" hidden></p>' +
        '<div class="tr-choix-zone" hidden></div><p class="tr-erreur" aria-live="polite"></p>' : '';
    // Lecture du parcours (78 à 85) : tableau des ravitaillements ; complété une fois le tracé lu.
    const lecture = window.mrtLectureParcours ? window.mrtLectureParcours.html(c, edition) : '';
    return cellule('Parcours', (trace ? '<div class="mrt-rubrique">' + trace + '</div>' : '') + lecture + strategieHtml(c, edition), 'parcours', false, resumeParcours(c));
  }
  // Stratégie à venir (§ 3.11) : le titre, ses actions à droite (Refaire avec l'IA, crayon, Mode course), hors lecture seule ; sans stratégie, dessous et à
  // gauche (Proposer une stratégie, Écrire moi-même) ; puis le message et la proposition (53 à 55), et le texte. Course courue : le titre et le texte.
  function strategieHtml(c, edition) {
    const S = window.mrtStrategie, avenir = c.etat === 'a_venir' && S, actions = edition && avenir;
    const texteStrat = c.strategie ? texteStrategie(String(c.strategie).replace(/^Stratégie\n/, '')) : '';
    const titre = '<h4 class="mrt-rub-titre">Stratégie de course</h4>';
    return !avenir ? (c.strategie ? '<div class="pc-strategie mrt-rubrique"><div class="pc-st-tete">' + titre + (edition && S ? S.actions(c) : '') + '</div>' + texteStrat + '</div>' : '')
      : !c.strategie && !actions ? ''
      : '<div class="pc-strategie mrt-rubrique"><div class="pc-st-tete' + (c.strategie ? '' : ' is-vide') + '">' + titre + (actions ? S.actions(c) : '') + '</div>' +
        (actions ? S.html(c) : '') + (c.strategie ? '<div class="pc-st-texte">' + texteStrat + '</div>' : '') + '</div>';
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
  // Tracé : dessiné à la première ouverture de Parcours (la carte a besoin de sa taille) ; import depuis la consultation.
  function brancherParcours(el, c, ctx, edition) {
    const T = window.mrtTrace, parcours = el.querySelector('#parcours');
    if (!T || !parcours) return;
    // Une saisie sur place (ravitaillements, stratégie) change le résumé : relu à chaque fermeture.
    parcours.addEventListener('toggle', () => { if (!parcours.open) parcours.querySelector('.pc-resume').textContent = resumeParcours(c); });
    const zone = parcours.querySelector('.tr-zone');
    const lecture = lu => { if (window.mrtLectureParcours) window.mrtLectureParcours.remplir(parcours.querySelector('.lp'), c, Object.assign({ editer: !!edition, zone }, lu)); };
    lecture();
    const tracer = () => T.dessiner(zone, c, lecture);
    if (c.gpx) parcours.addEventListener('toggle', () => { if (parcours.open) tracer(); });
    const fichier = el.querySelector('.tr-fichier');
    if (fichier) fichier.addEventListener('change', async () => {
      const f = fichier.files[0], msg = el.querySelector('.tr-erreur'), b = el.querySelector('[data-ob="importer"]');
      if (!f) return;
      fichier.value = '';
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
      if (!err) {
        parcoursOuvert = c.id; // la page redessinée rouvre Parcours, avec la carte
        if (ctx.actualiser) await ctx.actualiser();
      }
      traits.remove();
      b.disabled = false;
    });
    brancherStrategie(el, c, ctx, edition);
    if (parcoursOuvert === c.id && !c.gpx) { parcoursOuvert = null; parcours.open = true; }
    else if (parcoursOuvert === c.id && c.gpx) { parcoursOuvert = null; parcours.open = true; tracer(); }
    // À l'arrivée sur la page, Parcours reste replié comme les autres zones, renseigné ou non (il ne s'ouvre seul qu'après une action de sa part : import du tracé).
    el.dataset.pcOuvert = c.id;
  }

  // Toutes les zones repliées à l'arrivée sur la page d'une course, sur ordinateur comme sur téléphone, quelle que soit la page d'origine et le jour.
  const telephone = window.matchMedia('(max-width: 600px)');
  let replier = null;
  function replierCellules(el) {
    const cellules = [...el.querySelectorAll('.pc-cellule')];
    const regler = () => cellules.forEach(d => { d.open = false; });
    regler();
    if (replier) telephone.removeEventListener('change', replier);
    replier = regler;
    telephone.addEventListener('change', regler);
  }

  // ctx : données de préparation (séances, phases : composants/preparation.js), ancre demandée (ctx.ancre) et
  // modale (ctx.modale = { fermer } : modale-course.js).
  window.renderPageCourse = function (el, courses, id, edition, ctx) {
    majCap(courses);
    el.classList.add('pc');
    // Même course redessinée (séance ajoutée, plan paramétré, tracé importé) : les textes ouverts le restent.
    const ouverts = el.dataset.pcId === id ? [...el.querySelectorAll('.pc-cellule[open]')].map(titreDe) : [];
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
    montrerVides = !!(ctx && ctx.toutOuvert);
    const rang = etapes.findIndex(e => e.course === c || (e.candidats || []).includes(c)) + 1;
    const autres = c.statut === 'option' && c.groupe_options ? suite.filter(x => x !== c && x.statut === 'option' && x.groupe_options === c.groupe_options) : [];
    const retenable = c.statut === 'option' && !!c.groupe_options;
    const marquable = c.statut === 'confirmee' && !!c.date && c.date <= aujourdhui();
    // Passée sans résultat : le bandeau « À faire » (n° 40) tient lieu de « Départ dans · Course courue ».
    const aFaire = !!edition && marquable && window.mrtDernierJour(c) < aujourdhui();
    const officiel = lienSur(c.lien) ? lienExterne(c.lien, 'Site officiel', 'pc-officiel') : '';
    const enDirect = !c.date_approx && c.date === aujourdhui() && lienSur(c.lien_resultats);
    // Textes : Parcours, Logistique, un filet entre deux ; replié, chacun dit ce qu'il contient (n° 102). La place dans le plan se lit dans Mon plan seulement.
    const bas = parcoursHtml(c, edition) + logistiqueHtml(c, edition);
    el.innerHTML = barreHaut(c, edition) +
      zone('epreuve',
        '<p class="pc-sur"><span class="ob-role ' + classeRole(c) + '">' + libelle(c) + '</span>' + (rang ? ' <span class="ob-lib">· Étape ' + rang + ' sur ' + etapes.length + '</span>' : '') + '</p>' +
        '<div class="pc-haut"><h2 class="pc-titre">' + nomHtml(c) + '</h2>' + crayonZone('epreuve', edition) + '</div>' +
        // Sous le titre : le format, puis le lieu (n° 33), lien vers la carte ; une phrase qui passe à la ligne, le point jamais seul en bout de ligne.
        (c.formatLibelle || c.lieu ? '<p class="pc-info">' + (c.formatLibelle ? esc(c.formatLibelle) + ' ' : '') + (c.lieu ? '<span class="pc-insec">' + (c.formatLibelle ? '· ' : '') + lieuHtml(c) + '</span>' : '') + '</p>' : '') +
        (autres.length ? '<p class="pc-groupe">' + esc(c.groupe_options) + ' · ' + (autres.length > 1 ? 'autres options' : 'autre option') + ' : ' +
          autres.map(x => '<a href="' + pageCourse(x) + '">' + esc(nom(x)) + '</a>').join(', ') + '</p>' : '') +
        (aFaire ? '<p class="pc-afaire"><b>À faire</b> · Saisis ton résultat : la course a eu lieu le ' + esc(dateCourte(c)) + '.</p>' : '') +
        (edition && (retenable || marquable) ? '<div class="pc-actions">' +
          (retenable ? '<button type="button" class="mrt-btn" data-ob="retenir">Retenir cette course</button>' : '') +
          (marquable ? '<button type="button" class="mrt-btn" data-ob="marquer">Marquer comme courue</button>' : '') + '</div>' : '') +
        // La fiche (n° 22) : les chiffres de la course en tête, puis le jour J (date et heure, compteur, résultats en direct, météo).
        '<div class="ob-lignes pc-fiche">' +
          chiffresHtml(c) +
          ligne('Date', '<span class="ob-val">' + esc([dateLongue(c, true), heureTxt(c)].filter(Boolean).join(' · ')) + '</span>') +
          (sansCompteur(c) || aFaire ? '' : ligne('Départ dans', compteurHtml(c))) +
          (enDirect ? ligne('Résultats', lienExterne(c.lien_resultats, 'En direct', 'is-direct')) : '') +
          // Météo (§ 5.4) : sous le compteur, lue ensuite (meteo.js) ; sur téléphone, elle prend toute la largeur, sous son libellé.
          (window.mrtMeteo && window.mrtMeteo.possible(c) ? '<div class="ob-ligne is-meteo"><span class="ob-lib">Météo</span>' + window.mrtMeteo.html(c) + '</div>' : '') +
        '</div>') +
      zoneObjectif(c, edition) + zoneInscription(c, edition) + zoneApropos(c, edition, officiel) +
      (bas ? '<div class="pc-textes is-bas">' + bas + '</div>' : '') +
      '<nav class="pc-nav" aria-label="Courses voisines">' +
        (prec ? '<a class="is-precedente mrt-zone" href="' + pageCourse(prec) + '"><span>' + window.mrtIcone.gauche + 'Course précédente</span><b>' + esc(nom(prec)) + '</b></a>' : '') +
        (suiv ? '<a class="is-suivante mrt-zone" href="' + pageCourse(suiv) + '"><span>Course suivante' + window.mrtIcone.droite + '</span><b>' + esc(nom(suiv)) + '</b></a>' : '') +
      '</nav>';
    brancher(el, Object.assign(actionsPage(el, c, ctx, edition), edition && { retenir: () => edition.retenir(c.id), marquer: () => edition.marquer(c.id) }));
    replierCellules(el);
    el.querySelectorAll('.pc-cellule').forEach(d => { if (ouverts.includes(titreDe(d))) d.open = true; });
    el.dataset.pcId = id;
    brancherParcours(el, c, ctx, edition);
    if (edition && window.mrtLogistique) window.mrtLogistique.brancher(el, c);
    // Licence pas encore lue : l'Inscription est redessinée ensuite, dans sa page ou mise de côté pendant une saisie.
    const ins = el.querySelector('[data-zone="inscription"] .ob-ligne');
    if (licenceVoulue(c, edition) && licence === undefined) lireLicence().then(() => {
      const neuve = document.createElement('div');
      neuve.innerHTML = zoneInscription(c, edition);
      ins.replaceChildren(...neuve.querySelector('.ob-ligne').childNodes);
    });
    // Adresse en #ouverture : la zone Inscription s'ouvre à la saisie, sur la date d'ouverture des inscriptions, une seule fois.
    if (ctx.ancre === '#ouverture' && !ctx.ancreFaite) {
      ctx.ancreFaite = true;
      if (edition) edition.zone('inscription', 'ouverture_inscriptions');
    }
    const meteo = el.querySelector('.pc-fiche .mt-meteo');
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
    const ouverts = el.dataset.pcId === id ? [...el.querySelectorAll('.pc-cellule[open]')].map(titreDe) : [];
    const c = courses.find(x => x.id === id && x.etat === 'courue');
    montrerVides = !!(ctx && ctx.toutOuvert);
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
    const resultats = lienSur(c.lien_resultats);
    // Résultat : une ligne par valeur (libellé, valeur), le temps puis la place en grand ; une ligne vide n'est pas affichée.
    const effectif = n => (n != null ? ' <span class="pc-sur-n">/ ' + nombre(n) + '</span>' : '');
    const rang = (p, n) => (p == null ? '' : esc(place(p, null, ctx.feminin)) + effectif(n));
    const vitesse = c.dnf ? null : c.vitesse || (c.allure ? Math.round(36000 / c.allure) / 10 : null);
    const cat = categorie(c.categorie, ctx.feminin);
    const resultat = [
      ['Temps', temps ? '<b class="pc-grand ob-cible">' + esc(temps) + '</b>' : ''],
      // Objectif visé, juste sous le temps réalisé : on compare d'un coup d'œil.
      ['Objectif', c.objectif ? '<span class="ob-val">' + esc(c.objectif) + '</span>' + precisions(c) : ''],
      ['Place', c.place != null ? '<b class="pc-grand ob-cible-1">' + rang(c.place, c.effectif) + '</b>' : ''],
      ['Catégorie', c.place_categorie != null ? '<span class="ob-val">' + rang(c.place_categorie, c.effectif_categorie) + '</span>' + (cat ? ' <span class="pc-cat">' + esc(cat) + '</span>' : '') : ''],
      ['Sexe', c.place_sexe != null ? '<span class="ob-val">' + rang(c.place_sexe, c.effectif_sexe) + '</span>' : ''],
      ['Vitesse', vitesse ? '<span class="ob-val">' + esc(nombre(vitesse)) + ' km/h</span>' : ''],
      ['Allure', !c.dnf && c.allure != null ? '<span class="ob-val">' + esc(allureTxt(c.allure)) + '</span>' : '']].filter(r => r[1]);
    // Montre : ses valeurs seules, en liste comme Résultat ; section absente sans aucune valeur.
    const km = v => (v != null ? nombre(v) + ' km' : '');
    // Dénivelé écrit comme dans la fiche : « 200 m D+ · 200 m D− ».
    const deniv = (p, m) => [p != null ? nombre(p) + ' m D+' : '', m != null ? nombre(m) + ' m D−' : ''].filter(Boolean).join(' · ');
    const montre = [['Temps', hmsFiche(c.montre_temps)], ['Distance', km(c.montre_distance)], ['Dénivelé', deniv(c.montre_dplus, c.montre_dmoins)],
      ['Allure', allureTxt(c.montre_allure)], ['FC moyenne', c.fc_moyenne != null ? c.fc_moyenne + ' bpm' : '']].filter(r => r[1]).map(r => [r[0], '<span class="ob-val">' + esc(r[1]) + '</span>']);
    const liste = l => l.map(r => '<div class="pc-res-ligne"><span class="ob-lib">' + r[0] + '</span><span>' + r[1] + '</span></div>').join('');
    // Sous le titre : la date, l'heure (si connue et date exacte) et le lieu ; le format et le dossard ; la distance et le D+.
    const infos = [[dateLongue(c, true), heureTxt(c), c.lieu], [c.formatLibelle, c.dossard ? 'Dossard ' + c.dossard : ''], [km(c.distance), c.dplus != null ? nombre(c.dplus) + ' m D+' : '']].map(l => l.filter(Boolean).join(' · ')).filter(Boolean);
    // Sous le Résultat et la Montre, tout ce qui a été saisi, replié, comme pour une course à venir :
    // À propos, puis Parcours (carte, stratégie) et Logistique.
    const bas = parcoursHtml(c, edition) + logistiqueHtml(c, edition);
    el.innerHTML = barreHaut(c, edition) +
      zone('epreuve', '<div class="pc-haut"><h2 class="pc-titre">' + nomHtml(c) + '</h2>' + crayonZone('epreuve', edition) + '</div>' +
        infos.map(t => '<p class="pc-info">' + esc(t) + '</p>').join('') +
        (lienSur(c.lien) ? '<p class="pc-liens-haut">' + lienExterne(c.lien, 'Site officiel', 'pc-officiel') + '</p>' : '')) +
      // Résultat, puis la Montre dessous, repliée (un toucher sur son titre l'ouvre) ; sans valeur, « Non renseigné », pour le crayon seulement.
      (resultat.length || edition ? zone('resultat', '<div class="pc-section"><h3 class="pc-intertitre"><span>Résultat</span>' + (resultats ? '<a class="pc-lien-res mrt-lien" href="' + esc(resultats) + '" target="_blank" rel="noopener">Page des résultats' + FLECHE + '</a>' : '') +
        crayonZone('resultat', edition) + '</h3>' + (liste(resultat) || VIDE) + '</div>') : '') +
      (montre.length || edition || montrerVides ? zone('montre', '<div class="pc-fiche-bas">' + cellule('Montre', liste(montre), 'montre', !!edition) + crayonZone('montre', edition) + '</div>') : '') +
      zoneApropos(c, edition, '') +
      (bas ? '<div class="pc-textes is-bas">' + bas + '</div>' : '') +
      '<nav class="pc-nav" aria-label="Courses voisines">' +
        (prec ? '<a class="is-precedente mrt-zone" href="' + pageCourse(prec) + '"><span>' + window.mrtIcone.gauche + 'Course précédente</span><b>' + esc(nom(prec)) + '</b></a>' : '') +
        (suiv ? '<a class="is-suivante mrt-zone" href="' + pageCourse(suiv) + '"><span>Course suivante' + window.mrtIcone.droite + '</span><b>' + esc(nom(suiv)) + '</b></a>' : '') +
      '</nav>';
    brancher(el, actionsPage(el, c, ctx, edition));
    replierCellules(el);
    el.querySelectorAll('.pc-cellule').forEach(d => { if (ouverts.includes(titreDe(d))) d.open = true; });
    el.dataset.pcId = id;
    brancherParcours(el, c, ctx, edition);
    if (edition && window.mrtLogistique) window.mrtLogistique.brancher(el, c);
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
