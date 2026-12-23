// ===== Courses : toutes les courses de l'utilisateur, en cartes ou en tableau, derrière un bouton Filtres =====
//
// Décrit par docs/module-courses-a-surveiller-specification.md ; style : composants/courses.css (et objectif.css, dont la
// carte est reprise telle quelle : mrtCartes.carteCourse), rangées en colonnes (une sur téléphone). Ce qui est à venir d'abord, puis
// « Courses passées », à déplier : une ligne par course, par année.
//   renderCourses(el, courses, edition, etat)   la barre (filtres, affichage) et la liste ; etat : { cats, ouvertes, annee, panneau, mode, col, dir, plis }, modifié sur place
(function () {
  const { esc, nomHtml, couperNoms, dateCourte, distance, dossardHtml, lienSur, pageCourse, FLECHE, PLUS, STATUTS_LIB } = window.mrtCartes;
  // Les statuts de la page (une course courue n'a plus que « Courue »), dans l'ordre du filtre.
  const CATS = [['confirmee', 'Confirmée'], ['option', 'Option'], ['a_surveiller', STATUTS_LIB.a_surveiller], ['courue', 'Courue']];

  // Toutes les courses sauf les abandonnées : ce qui reste à venir du plus proche au plus lointain (sans date à la fin), puis les courues et les repérées passées, les plus récentes d'abord.
  const croissant = (a, b) => (!a.date ? (b.date ? 1 : 0) : !b.date ? -1 : a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const categorie = c => (c.etat === 'courue' ? 'courue' : c.statut);
  // Une course repérée dont la date est passée (le mois entier, si seul le mois est connu) : rangée avec les courues, sans inscription.
  const passee = c => { if (c.etat !== 'a_venir' || c.statut !== 'a_surveiller' || !c.date) return false;
    const d = new Date(), auj = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return window.mrtDernierJour(c) < auj; };
  const finie = c => c.etat === 'courue' || passee(c);
  const toutes = courses => courses.filter(c => c.etat === 'a_venir' && !passee(c)).sort(croissant).concat(courses.filter(finie).sort((a, b) => croissant(b, a)));
  // Filtres : au choix dans un même groupe (statut), ET entre groupes. « Ouvertes » : à venir, pas inscrit, ouverture atteinte (date et heure).
  const passe = (c, etat) => (!etat.cats.length || etat.cats.includes(categorie(c))) &&
    (!etat.ouvertes || (!finie(c) && window.mrtCartes.dossardEtat(c) === 'ouvert')) &&
    (!etat.annee || (c.date && c.date.slice(0, 4) === etat.annee));

  // Tri par ouverture des inscriptions : les plus proches d'abord, puis les dates inconnues ; les inscrits à la fin.
  const cleOuverture = c => (finie(c) ? '99' : c.inscrit ? '9' : c.ouverture_inscriptions ? '0' + c.ouverture_inscriptions + (c.ouverture_heure || '') : '5');

  const statut = c => (c.etat === 'courue' ? 'Courue' : c.statut === 'option' ? 'Option' + (c.groupe_options ? '\u00a0· ' + c.groupe_options.replace(/ (?=\d)/g, '\u00a0') : '') : STATUTS_LIB[c.statut]);
  // Une carte de Toutes : celle de la Saison, son cadre en pointillé pour une option ou une course repérée. Toucher la carte ouvre la course.
  const carte = c => window.mrtCartes.carteCourse(c, { classe: ('cs-carte ' + (c.statut === 'confirmee' ? '' : 'is-opt ') + window.mrtCartes.classeRole(c)).trim(), statut: statut(c) });

  // Courses passées (n° 39 à 41) : une ligne par course, le jour, le nom et sa distance, le temps et l'allure ; une course repérée
  // dont la date est passée dit « Repérée » à la place du temps.
  const nomLigne = c => window.mrtNomCourse(c).replace(' · ', '\u00a0· '); // le point ne commence jamais une ligne
  const nbCourses = n => n + (n > 1 ? ' courses' : ' course');
  const jourSeul = c => (!c.date ? 'À définir' : c.date_approx ? window.mrtFormat.date(c.date.slice(0, 7)).replace(/[ \u00a0]\d{4}$/, '') : window.mrtFormat.date(c.date, { annee: false }));
  function lignePassee(c, records) {
    const d = distance(c), M = window.mrtFormat;
    const temps = c.etat !== 'courue' ? '<span class="cs-reperee">' + STATUTS_LIB.a_surveiller + '</span>'
      : c.dnf ? 'DNF' : c.temps != null ? M.duree(c.temps) + (records.has(c.id) ? ' <span role="img" aria-label="record" title="Record · ' + esc(c.formatLibelle) + '">🥇</span>' : '') : '<span class="cs-reperee">—</span>';
    return '<a class="cs-passee" href="' + pageCourse(c) + '" data-id="' + esc(c.id) + '"><span>' + jourSeul(c) + '</span>' +
      '<span class="cs-passee-nom"><span class="cs-passee-lib">' + esc(nomLigne(c)) + '</span>' + (d ? '<span class="mrt-sous">' + esc(d) + '</span>' : '') + '</span>' +
      '<span class="cs-passee-temps">' + temps + (c.etat === 'courue' && !c.dnf && c.allure != null ? '<span class="mrt-sous">' + M.allure(c.allure) + '</span>' : '') + '</span></a>';
  }
  // Par année, la plus récente d'abord ; une course sans date en dernier.
  function anneesHtml(liste, records) {
    const annees = [...new Set(liste.map(c => (c.date ? c.date.slice(0, 4) : '')))].sort().reverse();
    return annees.map(a => { const l = liste.filter(c => (c.date ? c.date.slice(0, 4) : '') === a);
      return '<h3 class="cs-annee ob-lib">' + (a || 'Date à définir') + ' · ' + nbCourses(l.length) + '</h3>' + l.map(c => lignePassee(c, records)).join(''); }).join('');
  }

  // Tableau : toutes les colonnes d'une page de course, au choix (rond « Colonnes », comme le Palmarès) ; une ligne par course.
  // Par défaut : Date et Événement (toujours là), Course, Distance · D+, Inscription. tel : la cellule sur téléphone (la date sur deux lignes ;
  // le nom avec, dessous, la distance : les colonnes Course et Distance · D+ y sont fondues, le lieu vient au bout).
  const heureTxt = h => window.mrtFormat.heure(h);
  const tiret = '<span class="cs-sous">—</span>';
  const nb = window.mrtFormat.nombre;
  const lienTxt = (u, t) => (lienSur(u) ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + t + ' ' + FLECHE + '</a>' : '');
  const texteLong = t => (t ? '<span class="cs-long" title="' + esc(t) + '">' + esc(t) + '</span>' : '');
  const km = v => (v != null ? nb(v) + ' km' : '');
  const dp = (p, m) => [p != null ? nb(p) + ' m D+' : '', m != null ? nb(m) + ' m D−' : ''].filter(Boolean).join(' · ');
  const dur = v => (v != null ? window.mrtFormat.duree(v) : '');
  const all = v => (v != null ? window.mrtFormat.allure(v) : '');
  const rang = (p, n) => (p != null ? p + (n != null ? ' / ' + n : '') : '');
  const vit = c => (c.dnf ? null : c.vitesse || (c.allure ? Math.round(36000 / c.allure) / 10 : null));
  // k, libellé, texte affiché (ou html), valeur de tri (texte, nombre ou null), html (le texte est alors déjà du html)
  const COLS = [
    { k: 'date', lib: 'Date', fixe: true, cls: 'cs-date', cle: c => c.date || null, tel: c => window.mrtDateTel(dateCourte(c)),
      html: c => dateCourte(c) + (c.heure && !c.date_approx ? '<br><span class="cs-sous">' + heureTxt(c.heure) + '</span>' : '') },
    { k: 'evenement', lib: 'Événement', fixe: true, cls: 'is-nom', cle: c => c.course.toLowerCase(),
      tel: (c, avecDistance) => '<div class="mrt-nom"><strong>' + esc(nomLigne(c)) + '</strong>' + (avecDistance && distance(c) ? '<span class="mrt-sous">' + esc(distance(c)) + '</span>' : '') + '</div>',
      html: c => '<strong>' + esc(c.course) + '</strong>' + (c.lieu ? '<br><span class="cs-sous">' + esc(c.lieu) + '</span>' : '') },
    { k: 'course', lib: 'Course', def: true, cle: c => (c.parcours || '').toLowerCase() || null, txt: c => (c.parcours && c.parcours !== c.course ? c.parcours : '') },
    { k: 'statut', lib: 'Statut', cle: c => statut(c), txt: c => statut(c) },
    { k: 'role', lib: 'Rôle', cle: c => c.role || null, txt: c => ({ objectif: 'Objectif', objectif_intermediaire: 'Objectif', preparatoire: 'Préparatoire', plaisir: 'Plaisir' })[c.role] || '' },
    { k: 'type', lib: 'Type', cle: c => c.typeLibelle || null, txt: c => c.typeLibelle || '' },
    { k: 'format', lib: 'Format', cle: c => c.formatLibelle || null, txt: c => c.formatLibelle || '' },
    { k: 'distance', lib: 'Distance · D+', def: true, cle: c => (c.distance != null ? Number(c.distance) : null), txt: c => distance(c) || '' },
    { k: 'dmoins', lib: 'D−', cle: c => (c.dmoins != null ? Number(c.dmoins) : null), txt: c => (c.dmoins != null ? nb(c.dmoins) + ' m' : '') },
    { k: 'heure', lib: 'Heure de départ', cle: c => (c.heure && !c.date_approx ? String(c.heure).slice(0, 5) : null), txt: c => (c.heure && !c.date_approx ? heureTxt(c.heure) : '') },
    { k: 'lieu', lib: 'Lieu', cls: 'cs-large', cle: c => (c.lieu || '').toLowerCase() || null, html: c => (c.lieu ? '<span>' + esc(c.lieu) + '</span>' : '') },
    { k: 'objectif', lib: 'Objectif', cle: c => c.objectif || null, txt: c => c.objectif || '' },
    { k: 'precisions', lib: 'Précisions sur l\'objectif', cle: c => c.objectif_precisions || null, html: c => texteLong(c.objectif_precisions) },
    { k: 'description', lib: 'Description', cle: c => c.description || null, html: c => texteLong(c.description) },
    { k: 'site', lib: 'Site officiel', cle: c => (lienSur(c.lien) ? '1' : null), html: c => lienTxt(c.lien, 'Site officiel') },
    { k: 'ouverture', lib: 'Inscription', def: true, cls: 'cs-large cs-ins', cle: cleOuverture, html: c => (finie(c) ? '' : dossardHtml(c, true)) },
    { k: 'inscription', lib: 'Site d\'inscription', cle: c => (lienSur(c.inscription) ? '1' : null), html: c => lienTxt(c.inscription, 'S\'inscrire') },
    { k: 'dossard', lib: 'Numéro de dossard', cle: c => c.dossard || null, txt: c => c.dossard || '' },
    { k: 'prix', lib: 'Prix', cle: c => (c.prix != null ? Number(c.prix) : null), txt: c => (c.prix != null ? nb(c.prix) + ' €' : '') },
    { k: 'strategie', lib: 'Stratégie de course', cle: c => c.strategie || null, html: c => texteLong(c.strategie) },
    { k: 'pourquoi', lib: 'Pourquoi cette course', cle: c => c.pourquoi || null, html: c => texteLong(c.pourquoi) },
    { k: 'logistique', lib: 'Logistique', cle: c => c.logistique || null, html: c => texteLong(c.logistique) },
    { k: 'gpx', lib: 'Tracé GPX', cle: c => (c.gpx ? '1' : null), txt: c => (c.gpx ? 'Importé' : '') },
    { k: 'temps', lib: 'Temps', cle: c => (c.dnf ? null : c.temps != null ? Number(c.temps) : null), txt: c => (c.dnf ? 'DNF' : dur(c.temps)) },
    { k: 'allure', lib: 'Allure moyenne', cle: c => (c.dnf || c.allure == null ? null : Number(c.allure)), txt: c => (c.dnf ? '' : all(c.allure)) },
    { k: 'vitesse', lib: 'Vitesse', cle: c => vit(c), txt: c => (vit(c) ? nb(vit(c)) + ' km/h' : '') },
    { k: 'place', lib: 'Classement', cle: c => (c.place != null ? Number(c.place) : null), txt: c => rang(c.place, c.effectif) },
    { k: 'categorie', lib: 'Catégorie', cle: c => c.categorie || null, txt: c => c.categorie || '' },
    { k: 'place_categorie', lib: 'Classement catégorie', cle: c => (c.place_categorie != null ? Number(c.place_categorie) : null), txt: c => rang(c.place_categorie, c.effectif_categorie) },
    { k: 'place_sexe', lib: 'Classement sexe', cle: c => (c.place_sexe != null ? Number(c.place_sexe) : null), txt: c => rang(c.place_sexe, c.effectif_sexe) },
    { k: 'resultats', lib: 'Résultats en direct', cle: c => (lienSur(c.lien_resultats) ? '1' : null), html: c => lienTxt(c.lien_resultats, 'Classement') },
    { k: 'montre_distance', lib: 'Distance montre', cle: c => (c.montre_distance != null ? Number(c.montre_distance) : null), txt: c => km(c.montre_distance) },
    { k: 'montre_dplus', lib: 'D+ montre', cle: c => (c.montre_dplus != null ? Number(c.montre_dplus) : null), txt: c => dp(c.montre_dplus, null) },
    { k: 'montre_dmoins', lib: 'D− montre', cle: c => (c.montre_dmoins != null ? Number(c.montre_dmoins) : null), txt: c => dp(null, c.montre_dmoins) },
    { k: 'montre_temps', lib: 'Temps montre', cle: c => (c.montre_temps != null ? Number(c.montre_temps) : null), txt: c => dur(c.montre_temps) },
    { k: 'montre_allure', lib: 'Allure moyenne montre', cle: c => (c.montre_allure != null ? Number(c.montre_allure) : null), txt: c => all(c.montre_allure) },
    { k: 'fc_moyenne', lib: 'FC moyenne', cle: c => (c.fc_moyenne != null ? Number(c.fc_moyenne) : null), txt: c => (c.fc_moyenne != null ? c.fc_moyenne + ' bpm' : '') }
  ];
  const parCle = k => COLS.find(c => c.k === k);
  const cellule = (col, c, tel) => {
    const h = tel && col.tel ? col.tel(c, tel.distance) : col.html ? col.html(c) : col.txt(c) ? esc(col.txt(c)) : '';
    return '<td' + (col.cls ? ' class="' + col.cls + '"' : '') + '>' + (h || tiret) + '</td>';
  };
  function ligneTableau(c, cols, tel) {
    return '<tr class="cs-ligne" data-id="' + esc(c.id) + '" tabindex="0" role="button" aria-label="Ouvrir ' + esc(window.mrtNomCourse(c)) + '">' + cols.map(col => cellule(col, c, tel)).join('') + '</tr>';
  }
  // Pictos : le filtre (trois traits), le chevron du panneau et celui du menu d'affichage ; le double triangle des colonnes triables (comme le Palmarès).
  const FILTRE = '<svg class="cs-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5h11M4.75 8h6.5M7 11.5h2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const REDUIRE = '<svg class="cs-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Bascule Cartes / Tableau : le picto montre l'autre affichage.
  const picto = d => '<svg class="cs-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const CARTES_ICO = picto('M2.5 2.5h11V7h-11z M2.5 9h11v4.5h-11z'), TABLEAU_ICO = picto('M2.5 3h11v10h-11z M2.5 6.3h11 M2.5 9.7h11 M6.5 6.3V13');
  const CHEVRON = window.mrtIcone.chevron; // titres repliables
  const TRI = window.mrtIcone.tri; // en-tête triable commun (mrt-tri), comme le Palmarès
  const COLONNES_ICO = '<svg class="cs-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v9h-11z M6.2 3.5v9 M9.8 3.5v9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const CLE_COLS = 'mrt-courses-colonnes';
  const lireCols = () => { try { const l = JSON.parse(localStorage.getItem(CLE_COLS)); if (Array.isArray(l)) return l.filter(k => parCle(k) && !parCle(k).fixe); } catch (e) { /* stockage indisponible */ } return COLS.filter(c => c.def).map(c => c.k); };
  const ecrireCols = l => { try { localStorage.setItem(CLE_COLS, JSON.stringify(l)); } catch (e) { /* stockage indisponible */ } };
  const CLE_MODE = 'mrt-courses-affichage';
  const lireMode = () => { try { return localStorage.getItem(CLE_MODE) === 'tableau' ? 'tableau' : 'cartes'; } catch (e) { return 'cartes'; } };
  const ecrireMode = m => { try { localStorage.setItem(CLE_MODE, m); } catch (e) { /* stockage indisponible */ } };

  const TEL = window.matchMedia('(max-width: 600px)'); // téléphone : le tableau tient la date, le nom et la distance sans glisser
  // etat.mode : 'saison' (la feuille de route, dessinée par la page), 'cartes' ou 'tableau' (Toutes, le dernier affichage choisi sur l'appareil) ;
  // etat.surVue(mode) est appelé à chaque dessin, pour que la page montre ou cache sa feuille de route.
  window.renderCourses = function (el, courses, edition, etat) {
    if (!etat.mode) etat.mode = 'saison';
    const vueSaison = etat.mode === 'saison';
    if (!etat.cats) etat.cats = [];
    if (!etat.plis) etat.plis = {}; // groupes ouverts ou fermés à la main (venir, passees) ; sans choix : À venir ouvert, Courses passées fermé, sauf avec un filtre
    window.mrtCartes.majCap(courses);
    if (!etat.cols) etat.cols = lireCols();
    // Colonnes affichées : Date et Événement d'abord, puis celles choisies dans l'ordre de la liste ; téléphone : Course et Distance · D+
    // sont dans la cellule du nom, le lieu au bout.
    const tel = TEL.matches ? { distance: etat.cols.includes('distance') } : null;
    const cols = COLS.filter(c => (c.fixe || etat.cols.includes(c.k)) && !(tel && ['course', 'distance'].includes(c.k)));
    if (tel && !etat.cols.includes('lieu')) cols.push(parCle('lieu'));
    if (etat.col && !cols.some(c => c.k === etat.col)) etat.col = null;
    const tous = toutes(courses);
    // Année : un filtre du panneau, s'il y a plus d'une année.
    const annees = [...new Set(tous.filter(c => c.date).map(c => c.date.slice(0, 4)))].sort().reverse();
    if (!annees.includes(etat.annee)) etat.annee = null;
    let liste = tous.filter(c => passe(c, etat));
    const actifs = (etat.cats.length ? 1 : 0) + (etat.ouvertes ? 1 : 0) + (etat.annee ? 1 : 0);
    const seulesCourues = etat.cats.length === 1 && etat.cats[0] === 'courue';
    const tab = etat.mode === 'tableau';
    // Cartes : toujours par date ; tableau : les colonnes se trient dans chaque groupe (premier toucher croissant, deuxième décroissant, troisième : ordre d'origine).
    const col = tab ? etat.col : null;
    if (tab && col) {
      const f = parCle(col).cle, sens = etat.dir === 'desc' ? -1 : 1;
      liste = liste.slice().sort((x, y) => {
        const u = f(x), v = f(y);
        if (u == null && v == null) return croissant(x, y);
        if (u == null) return 1;
        if (v == null) return -1;
        return (u < v ? -1 : u > v ? 1 : 0) * sens || croissant(x, y);
      });
    }
    // Ce qui est à venir, puis les courses passées (courues, et repérées dont la date est passée), dans un groupe à plier.
    const venir = liste.filter(c => !finie(c)), passees = liste.filter(finie);
    const ouvert = { venir: etat.plis.venir !== false, passees: etat.plis.passees == null ? !!actifs || !venir.length : etat.plis.passees };

    const pastille = (attr, cle, texte, on) => '<button type="button" class="mrt-pastille cs-pastille' + (on ? ' is-on' : '') + '" data-' + attr + '="' + cle + '" aria-pressed="' + on + '">' + texte + '</button>';
    const nbCat = k => tous.filter(c => categorie(c) === k).length;
    const libFiltres = actifs ? 'Filtres · ' + actifs + ' actif' + (actifs > 1 ? 's' : '') : 'Filtres';
    const champ = (legende, html) => '<fieldset class="cs-champ"><legend class="cs-lib">' + legende + '</legend><div class="cs-choix">' + html + '</div></fieldset>';
    const panneau = '<div class="cs-panneau mrt-cadre" id="cs-filtres"' + (etat.panneau ? '' : ' hidden') + '>' +
      '<button type="button" class="mrt-rond cs-fermer" data-cs="fermer" aria-label="Réduire les filtres" title="Réduire">' + REDUIRE + '</button>' +
      champ('Statut', CATS.map(([k, lib]) => pastille('cat', k, lib + ' <span class="cs-n">' + nbCat(k) + '</span>', etat.cats.includes(k))).join('')) +
      champ('Inscriptions', pastille('ouvertes', '1', 'Ouvertes <span class="cs-n">' + tous.filter(c => passe(c, { cats: [], ouvertes: true })).length + '</span>', !!etat.ouvertes)) +
      (annees.length > 1 ? champ('Année', pastille('annee', '', 'Toutes', !etat.annee) + annees.map(a => pastille('annee', a, a, a === etat.annee)).join('')) : '') +
      '<div class="mrt-pied-panneau">' + (actifs ? '<button type="button" class="mrt-lien cs-raz" data-cs="raz" title="Réinitialiser les filtres">Réinitialiser</button>' : '') +
        '<button type="button" class="mrt-btn" data-cs="voir"' + (liste.length ? '' : ' disabled') + '>' + (liste.length ? 'Voir ' + nbCourses(liste.length) : 'Aucune course') + '</button></div></div>';
    const panneauCols = tab ? '<div class="cs-panneau mrt-cadre" id="cs-colonnes"' + (etat.panneauCols ? '' : ' hidden') + '>' +
      '<button type="button" class="mrt-rond cs-fermer" data-cs="fermer-cols" aria-label="Réduire les colonnes" title="Réduire">' + REDUIRE + '</button>' +
      champ('Colonnes', COLS.filter(c => !c.fixe).map(c => pastille('colonne', c.k, esc(c.lib), etat.cols.includes(c.k))).join('')) + '</div>' : '';
    // Ligne 1, la même partout : Saison ou Toutes à gauche, « + Course » à droite. Ligne 2, dans Toutes seulement : les outils de la liste.
    const vue = (cle, lib, on) => '<button type="button" class="mrt-pastille is-vue" data-vue="' + cle + '" aria-pressed="' + on + '">' + lib + '</button>';
    const autre = tab ? 'Afficher en cartes' : 'Afficher en tableau';
    const boutonAjout = edition ? '<button type="button" class="ob-ajout mrt-btn is-principal" data-cs="ajouter" title="Ajouter une course" aria-label="Ajouter une course">' + PLUS + 'Course</button>' : '';
    const haut = '<div class="cs-barre"><div class="cs-vues" role="group" aria-label="Courses affichées">' + vue('saison', 'Saison', vueSaison) + vue('toutes', 'Toutes', !vueSaison) + '</div>' + boutonAjout + '</div>' +
      (vueSaison ? '' : '<div class="cs-outils"><button type="button" class="mrt-rond cs-filtre' + (actifs ? ' is-on' : '') + '" data-cs="filtres" aria-expanded="' + !!etat.panneau + '" aria-controls="cs-filtres" aria-label="' + libFiltres + '" title="Filtres">' +
        FILTRE + (actifs ? '<span class="cs-badge">' + actifs + '</span>' : '') + '</button>' +
      (actifs ? '<span class="cs-compte" aria-live="polite">' + liste.length + ' sur ' + tous.length + ' course' + (tous.length > 1 ? 's' : '') + '</span>' : '') +
      '<span class="cs-droite">' + (tab ? '<button type="button" class="mrt-rond cs-cols-btn" data-cs="colonnes" aria-expanded="' + !!etat.panneauCols + '" aria-controls="cs-colonnes" aria-label="Ajouter ou retirer des colonnes" title="Ajouter ou retirer des colonnes">' + COLONNES_ICO + '</button>' : '') +
      '<button type="button" class="mrt-rond" data-mode="' + (tab ? 'cartes' : 'tableau') + '" aria-label="' + autre + '" title="' + autre + '">' + (tab ? CARTES_ICO : TABLEAU_ICO) + '</button></span></div>' + panneau + panneauCols);

    const redessiner = () => window.renderCourses(el, courses, edition, etat);

    // Cartes : à venir côte à côte, puis « Courses passées · 40 » (39), à déplier : par année (40), une ligne par course (41).
    const html = (venir.length ? '<div class="cs-grille">' + venir.map(carte).join('') + '</div>' : '') +
      (passees.length ? '<details class="mrt-deroule cs-passees mrt-cadre"' + (ouvert.passees ? ' open' : '') + '><summary class="mg-titre" data-pli-cartes>' + CHEVRON + '<span>Courses passées <span class="mrt-groupe-n">· ' + passees.length + '</span></span></summary><div class="cs-annees">' +
        anneesHtml(passees, window.mrtRecords(courses)) + '</div></details>' : '');
    // Tableau : dans un cadre, les deux mêmes groupes, à plier comme au Palmarès (sans course passée, pas de titre de groupe) ; il défile sur le côté s'il est plus large que l'écran.
    const groupe = (cle, lib, l) => (!l.length ? '' : '<tr class="mrt-groupe-ligne"><th colspan="' + cols.length + '"><button type="button" class="mrt-groupe" data-pli="' + cle + '" aria-expanded="' + ouvert[cle] + '">' + CHEVRON + lib +
      '<span class="mrt-groupe-n">· ' + nbCourses(l.length) + '</span></button></th></tr>' + (ouvert[cle] ? l.map(c => ligneTableau(c, cols, tel)).join('') : ''));
    const tableau = '<div class="cs-tableau mrt-cadre"><div class="table-scroll"><table' + (tel ? ' class="mrt-tab-tel"' : '') + '><thead><tr>' + cols.map(({ k, lib, cls }) => {
        const actif = col ? col === k : k === 'date', sens = col ? etat.dir : seulesCourues ? 'desc' : 'asc';
        return '<th' + (cls === 'is-nom' ? ' class="is-nom"' : '') + ' aria-sort="' + (actif ? (sens === 'desc' ? 'descending' : 'ascending') : 'none') + '"><button type="button" class="mrt-tri" data-col="' + k + '">' + lib + TRI + '</button></th>';
      }).join('') + '</tr></thead><tbody>' +
      (passees.length ? groupe('venir', 'À venir', venir) + groupe('passees', 'Courses passées', passees) : venir.map(c => ligneTableau(c, cols, tel)).join('')) + '</tbody></table></div></div>';
    // Aucune course : la page vide commune (design, § 1), la même dans les trois vues.
    el.innerHTML = !tous.length ? window.mrtVide('Aucune course pour l\'instant.' + (edition ? ' Ajoute la prochaine, ou une course déjà courue.' : ''), boutonAjout) : haut + (vueSaison ? '' : liste.length ? (etat.mode === 'tableau' ? tableau : '<div class="cs-liste">' + html + '</div>') : '<p class="ob-vide cs-vide">' + 'Aucune course ne correspond aux filtres.</p>');
    if (!vueSaison) window.mrtCartes.lancerCompteurs();
    couperNoms();
    // Passer du téléphone à l'ordinateur (écran tourné, fenêtre élargie) : le tableau change de colonnes.
    el.__redessiner = redessiner;
    if (!el.__tel) { el.__tel = true; TEL.addEventListener('change', () => el.__redessiner()); }
    // Audit, lot 6a : tableau plus large que son cadre : une ligne par course et l'indice commun au bord droit, comme le Palmarès.
    const defile = el.querySelector('.cs-tableau .table-scroll');
    if (defile) {
      const cadre = defile.parentElement, mesurer = () => {
        cadre.classList.remove('is-large');
        if (tel) window.mrtColonneNom(defile, 100); // l'inscription (courses.css, cs-ins) reste en vue
        if (!tel && defile.scrollWidth > defile.clientWidth + 1) cadre.classList.add('is-large');
        if (window.mrtSuite) window.mrtSuite(defile);
      };
      mesurer();
      if (window.ResizeObserver && !defile.__mesure) { defile.__mesure = new ResizeObserver(() => mesurer()); defile.__mesure.observe(defile); }
    }

    const sur = (sel, f) => el.querySelectorAll(sel).forEach(b => b.addEventListener('click', () => f(b)));
    // Ouvrir et fermer le panneau : le déroulé commun, comme le Palmarès (sans redessiner la page, pour que l'animation se voie).
    const panneauEl = el.querySelector('#cs-filtres'), boutonFiltres = el.querySelector('[data-cs="filtres"]');
    const regler = ouvrir => { etat.panneau = ouvrir; window.mrtDeroule(panneauEl, ouvrir); boutonFiltres.setAttribute('aria-expanded', String(ouvrir)); };
    sur('[data-cs="filtres"]', () => regler(!etat.panneau));
    sur('[data-cs="fermer"]', () => regler(false));
    const colsEl = el.querySelector('#cs-colonnes'), boutonCols = el.querySelector('[data-cs="colonnes"]');
    const reglerCols = ouvrir => { etat.panneauCols = ouvrir; window.mrtDeroule(colsEl, ouvrir); boutonCols.setAttribute('aria-expanded', String(ouvrir)); };
    sur('[data-cs="colonnes"]', () => reglerCols(!etat.panneauCols));
    sur('[data-cs="fermer-cols"]', () => reglerCols(false));
    sur('[data-colonne]', b => { const k = b.dataset.colonne; etat.cols = etat.cols.includes(k) ? etat.cols.filter(x => x !== k) : etat.cols.concat(k); ecrireCols(etat.cols); redessiner(); });
    sur('[data-cs="voir"]', () => { regler(false); boutonFiltres.focus({ preventScroll: true }); window.mrtRemonter(el); });
    // Un filtre qui change : les deux groupes reviennent à leur état d'office (tout ouvert avec un filtre).
    const filtrer = () => { etat.plis = {}; redessiner(); };
    sur('[data-cs="raz"]', () => { etat.cats = []; etat.ouvertes = false; etat.annee = null; filtrer(); });
    sur('[data-cat]', b => { const k = b.dataset.cat; etat.cats = etat.cats.includes(k) ? etat.cats.filter(x => x !== k) : etat.cats.concat(k); filtrer(); });
    sur('[data-ouvertes]', () => { etat.ouvertes = !etat.ouvertes; filtrer(); });
    sur('[data-pli]', b => { const k = b.dataset.pli; etat.plis[k] = !ouvert[k]; redessiner(); el.querySelector('[data-pli="' + k + '"]').focus({ preventScroll: true }); });
    sur('[data-pli-cartes]', b => { etat.plis.passees = !b.parentNode.open; });
    // Changer de vue ou d'affichage ; au clavier, la main reste sur le bouton touché.
    const passer = (mode, sel) => { etat.mode = mode; if (mode !== 'saison') ecrireMode(mode); redessiner(); el.querySelector(sel).focus({ preventScroll: true }); };
    sur('[data-vue]', b => { const k = b.dataset.vue; if ((k === 'saison') !== vueSaison) passer(k === 'saison' ? 'saison' : lireMode(), '[data-vue="' + k + '"]'); });
    sur('[data-mode]', b => passer(b.dataset.mode, '[data-mode]'));
    el.querySelectorAll('[data-col]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.col;
      if (etat.col !== k) { etat.col = k; etat.dir = 'asc'; } else if (etat.dir === 'asc') etat.dir = 'desc'; else etat.col = null;
      redessiner();
    }));
    sur('[data-annee]', b => { etat.annee = b.dataset.annee || null; filtrer(); });
    // Toucher une carte ou une ligne : la page de la course, blocs vides compris. Les cartes et les courses passées sont des liens (nouvel onglet possible).
    const ouvrir = id => window.mrtOuvrirCourse(id, '', { toutOuvert: true });
    el.querySelectorAll('.cs-carte .ob-nom a, .cs-passee').forEach(a => a.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); ouvrir(a.closest('[data-id]').dataset.id);
    }));
    el.querySelectorAll('.cs-ligne').forEach(k => {
      k.addEventListener('click', e => { if (!e.target.closest('a')) ouvrir(k.dataset.id); });
      k.addEventListener('keydown', e => { if (e.target === k && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ouvrir(k.dataset.id); } });
    });
    const ajout = el.querySelector('[data-cs="ajouter"]');
    if (ajout) ajout.addEventListener('click', () => edition.ajouter(!vueSaison && seulesCourues ? { mode: 'courue' } : !vueSaison && etat.cats.length === 1 && etat.cats[0] === 'a_surveiller' ? { defauts: { statut: 'a_surveiller' } } : undefined));
    if (etat.surVue) etat.surVue(etat.mode);
  };
})();
