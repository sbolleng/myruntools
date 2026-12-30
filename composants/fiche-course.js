// ===== Fiche d'une course : une seule fiche de champs, dans la feuille de la course =====
//
// Décrite par docs/module-objectif-specification.md (§ 3.7 et 3.8) et docs/module-palmares-specification.md (§ 10) ;
// style : fiche-course.css et modale-course.css (la feuille).
// Mêmes champs, dans le même ordre, pour une course à venir et une course courue. Trois présentations : une zone de la page, à sa place (zone) ;
// « Tout modifier », tous les champs sous les onglets de la page (onglets) ; seule dans sa feuille, en blocs à déplier (ajout, « préciser la date »).
// mrtFicheCourse({ course, references, apres, mode, groupes, marquer, preparation, dans, fin, onglets })
//   dans  élément où dessiner la fiche (la feuille d'une course, modale-course.js) ; sans lui, la fiche ouvre
//         sa propre feuille (Palmarès, « + Ajouter une course ») et la ferme à la fin ; le retour du navigateur y fait « Annuler »
//   fin(r, id)  appelé à la fin : r = 'annule', 'enregistre' ou 'supprime'
// Rend { annuler() } : « Annuler », avec la question « Fermer sans enregistrer » s'il y a eu une saisie.
(function () {
  // Bouton « Supprimer la course » : à contour rouge, avec une poubelle.
  const POUBELLE = '<svg class="fc-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CHEVRON = window.mrtIcone.chevron; // chevron commun des titres repliables (mrt-chev)
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

  // Durée : un seul format, hh:mm:ss (en-tete.js) ; secondes, null si vide, NaN si illisible.
  const parseDuree = str => window.mrtFormat.parseDuree(str);
  // Allure (par km) en secondes. Accepte 5:24 ou les chiffres seuls lus par la droite (524 = 5:24).
  function parseAllure(str) {
    const s = String(str || '').trim().toLowerCase().replace(/\s+/g, '').replace(/"$/, '');
    if (!s) return null;
    let m = s.match(/^(\d{3,6})$/);
    if (m) {
      const d = m[1].padStart(6, '0');
      const h = +d.slice(0, 2), mi = +d.slice(2, 4), se = +d.slice(4, 6);
      return mi > 59 || se > 59 ? NaN : h * 3600 + mi * 60 + se;
    }
    m = s.match(/^(\d+)h(?:(\d{1,2})(?:['m:](\d{1,2}))?)?$/);
    if (m) return +(m[2] || 0) > 59 || +(m[3] || 0) > 59 ? NaN : +m[1] * 3600 + +(m[2] || 0) * 60 + +(m[3] || 0);
    m = s.match(/^(\d+)[:'](\d{1,2})(?:[:'](\d{1,2}))?$/);
    if (m) {
      if (m[3] !== undefined) return +m[2] > 59 || +m[3] > 59 ? NaN : +m[1] * 3600 + +m[2] * 60 + +m[3];
      return +m[2] > 59 ? NaN : +m[1] * 60 + +m[2];
    }
    return NaN;
  }
  const REPERES = ['barriere_arrivee', 'glucides_h', 'eau_h']; // colonnes de l'évolution 071
  // Temps : toujours hh:mm:ss. Allure (par km) : m:ss.
  const fmtDuree = s => (s == null ? '' : pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60));
  const fmtAllure = s => (s == null ? '' : Math.floor(s / 60) + ':' + pad(s % 60));
  const parseNombre = str => { const s = String(str || '').trim().replace(',', '.'); return s === '' ? null : (isNaN(s) ? NaN : Number(s)); };
  const trailSelonDistance = km => (km < 21 ? 'trail_decouverte' : km < 42 ? 'trail_court' : km < 80 ? 'trail_long' : 'trail_ultra');

  // Heure de départ : 07:30, 7h30, 7h, 730, 0730 ; rend « HH:MM », null si vide, NaN si illisible.
  function parseHeure(str) {
    const s = String(str || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!s) return null;
    const m = s.match(/^(\d{1,2})(?:[h:](\d{2})?)?$/) || s.match(/^(\d{1,2})(\d{2})$/);
    if (!m || +m[1] > 23 || +(m[2] || 0) > 59) return NaN;
    return pad(+m[1]) + ':' + pad(+(m[2] || 0));
  }

  // Objectif : une durée (rangée en hh:mm:ss), « Finisher », ou « Sub » suivi d'une durée en hh:mm:ss (« Sub 03:00:00 »).
  // Rend le texte rangé, null si vide, NaN si illisible.
  function parseObjectif(str) {
    const s = String(str || '').trim().replace(/\s+/g, ' ');
    if (!s) return null;
    if (/^finisher$/i.test(s)) return 'Finisher';
    const sub = s.match(/^sub\s*(.+)$/i);
    if (sub) { const d = parseDuree(sub[1]); return d == null || Number.isNaN(d) || d === 0 ? NaN : 'Sub ' + fmtDuree(d); }
    const d = parseDuree(s);
    return d == null || Number.isNaN(d) || d === 0 ? NaN : fmtDuree(d);
  }

  // Champs : clé de la base, libellé, genre (date, dateLibre, heure, texte, long, url, objectif, choix, groupe,
  // nombre, entier, duree, case), bloc, obligatoire. Une seule liste, dans l'ordre de la fiche (§ 3.8).
  const TOUS = [
    ['course', 'Événement', 'texte', 'course', true],
    ['parcours', 'Épreuve', 'texte', 'course'],
    ['date', 'Date', 'date', 'course', true],
    ['date_approx', 'Seul le mois est connu', 'case', 'course'],
    ['heure', 'Heure de départ', 'heure', 'course'],
    ['lieu', 'Lieu', 'texte', 'course'],
    ['type', 'Type', 'choix', 'course', true],
    ['format', 'Format', 'choix', 'course', true],
    ['distance', 'Distance (km)', 'nombre', 'course', true],
    ['dplus', 'D+ (m)', 'entier', 'course'],
    ['dmoins', 'D− (m)', 'entier', 'course'],
    ['statut', 'Statut', 'choix', 'course'],
    ['groupe_options', 'Groupe d\'options', 'groupe', 'course'],
    ['objectif', 'Objectif', 'objectif', 'course'],
    ['objectif_precisions', 'Précisions sur l\'objectif', 'long', 'course'],
    ['description', 'Description', 'long', 'course'],
    ['lien', 'Site officiel', 'url', 'course'],
    ['ouverture_inscriptions', 'Ouverture des inscriptions', 'dateLibre', 'dossard'],
    ['ouverture_heure', 'Heure d\'ouverture', 'heure', 'dossard'],
    ['ouverture_approx', 'Seul le mois est connu', 'case', 'dossard'],
    ['inscrit', 'Inscrit', 'case', 'dossard'],
    ['inscription', 'Site d\'inscription', 'url', 'dossard'],
    ['dossard', 'Numéro de dossard', 'texte', 'dossard'],
    ['prix', 'Prix du dossard (€)', 'nombre', 'dossard'],
    ['gpx', 'Tracé GPX', 'fichier', 'parcours'],
    ['ravitaillements_km', 'Ravitaillements', 'ravitaillements', 'parcours'],
    ['strategie', 'Stratégie de course', 'long', 'parcours'],
    ['logistique', 'Notes complémentaires', 'long', 'logistique'],
    // Résultat, puis classements : un seul bloc. Général et sexe : deux champs sur toute la largeur ; catégorie : trois.
    ['temps', 'Temps', 'duree', 'resultat', true],
    ['dnf', 'DNF', 'case', 'resultat'],
    ['allure', 'Allure moyenne (par km)', 'allure', 'resultat'],
    ['place', 'Place au général', 'entier', 'resultat'],
    ['effectif', 'Effectif du général', 'entier', 'resultat'],
    ['categorie', 'Catégorie', 'choix', 'resultat'],
    ['place_categorie', 'Place en catégorie', 'entier', 'resultat'],
    ['effectif_categorie', 'Effectif de la catégorie', 'entier', 'resultat'],
    ['place_sexe', 'Place par sexe', 'entier', 'resultat'],
    ['effectif_sexe', 'Effectif par sexe', 'entier', 'resultat'],
    ['lien_resultats', 'Page des résultats', 'url', 'resultat'],
    ['montre_temps', 'Temps', 'duree', 'montre'],
    ['montre_distance', 'Distance (km)', 'nombre', 'montre'],
    ['montre_dplus', 'D+ (m)', 'entier', 'montre'],
    ['montre_dmoins', 'D− (m)', 'entier', 'montre'],
    ['montre_allure', 'Allure moyenne (par km)', 'allure', 'montre'],
    ['fc_moyenne', 'FC moyenne (bpm)', 'entier', 'montre']
  ];
  // Mêmes blocs partout ; un champ n'est retiré que s'il n'a plus de sens pour l'état de la course : une course courue n'a
  // ni statut, ni groupe d'options, ni inscription à venir, ni date approximative ; une course à venir, ni résultat ni
  // montre. Le tracé GPX et la stratégie (Parcours) sont partout. Le rôle n'est pas dans la fiche : il se donne dans Mon plan.
  const VENIR_SEUL = new Set(['date_approx', 'statut', 'groupe_options', 'ouverture_inscriptions', 'ouverture_approx', 'ouverture_heure', 'inscrit', 'inscription']);
  const BLOCS_TOUS = [['course', 'Course'], ['dossard', 'Inscription'], ['parcours', 'Parcours'], ['logistique', 'Logistique'],
    ['resultat', 'Résultat'], ['montre', 'Montre']];
  // Le lien des résultats en direct sert avant la course : il est le seul champ de Résultat d'une course à venir.
  const COURUE_SEUL = new Set(TOUS.filter(f => (f[3] === 'resultat' && f[0] !== 'lien_resultats') || f[3] === 'montre').map(f => f[0]));
  // Vitesse : plus saisie, tirée de l'allure moyenne (3 600 ÷ allure, en km/h) à l'enregistrement.
  const VITESSES = [['allure', 'vitesse'], ['montre_allure', 'montre_vitesse']];
  // Catégories d'âge de la Fédération française d'athlétisme (saison du 1er septembre au 31 août).
  const CATEGORIES = [['CA', 'Cadet (CA)'], ['JU', 'Junior (JU)'], ['ES', 'Espoir (ES)'], ['SE', 'Senior (SE)']]
    .concat(Array.from({ length: 11 }, (_, i) => ['M' + i, 'Master ' + i + ' (M' + i + ', ' + (35 + 5 * i) + (i < 10 ? '-' + (39 + 5 * i) : ' et plus') + ' ans)']))
    // Regroupements utilisés par certaines courses (classements « S-M0 », « M1-M2 »…).
    .concat([['S-M0', 'Senior à Master 0 (S-M0)'], ['M1-M2', 'Master 1-2 (M1-M2)'], ['M3-M4', 'Master 3-4 (M3-M4)'], ['M5-M6', 'Master 5-6 (M5-M6)'], ['M7-M8', 'Master 7-8 (M7-M8)'], ['M9-M10', 'Master 9-10 (M9-M10)']]);
  const STATUTS = [['confirmee', 'Confirmée'], ['option', 'Option'], ['a_surveiller', 'Repérée']];
  const DEFAUT = { statut: 'confirmee' };
  const NOUVEAU = '__nouveau__';
  const SUPPRIMER = { texte: 'Supprimer cette course ? Cette action est définitive.', action: 'Supprimer', danger: true };
  // Objectif : une liste à choix unique, puis une durée quand le choix en demande une. Rangé : « Finisher », « Sub 03:00:00 », « 02:45:00 ».
  const OBJECTIFS = [['', '— Aucun'], ['finisher', 'Finisher (terminer)'], ['sub', 'Moins de… (Sub)'], ['temps', 'Temps précis']];
  const AIDE_OBJECTIF = { sub: 'ex. 03:00:00', temps: 'ex. 02:45:00' };
  const decouperObjectif = o => { const t = String(o || '').trim(), m = t.match(/^Sub\s+(.+)$/i);
    return !t ? { type: '', val: '' } : /^finisher$/i.test(t) ? { type: 'finisher', val: '' } : m ? { type: 'sub', val: ancienneDuree(m[1]) } : { type: 'temps', val: t }; };
  // Anciens « Sub 3h », « Sub 1h30 », « Sub 45 min » : relus en hh:mm:ss à l'ouverture de la fiche.
  const ancienneDuree = v => { const r = String(v).toLowerCase().replace(/\s+/g, ''), h = r.match(/^(\d+)h(\d{1,2})?$/), n = r.match(/^(\d+)(?:min|mn|')?$/);
    return h ? fmtDuree(+h[1] * 3600 + +(h[2] || 0) * 60) : n ? fmtDuree(+n[1] * 60) : v; };
  // Exemples affichés dans les champs vides.
  const AIDE = {
    course: 'ex. Forez Trails', parcours: 'ex. L\'Olmetoise (facultatif)', distance: 'ex. 24,4', dplus: 'ex. 933', dmoins: 'ex. 930',
    heure: 'ex. 07:30', ouverture_heure: 'ex. 12:00', lieu: 'ex. Mont-Clair',
    description: 'Texte libre pour donner des détails sur la course : ex. boucle par les crêtes, 3 ravitaillements, barrière horaire au km 30, descente technique', objectif: 'ex. 02:45:00, Finisher ou Sub 3h', objectif_precisions: 'ex. Partir prudemment, sous 4 h dans tous les cas', dossard: 'ex. 412', prix: 'ex. 85',
    inscription: 'ex. https://…', lien: 'ex. https://…', lien_resultats: 'ex. https://…', groupe_nouveau: 'ex. Printemps 2027',
    temps: 'ex. 00:00:00', allure: 'ex. 5:24 ou 524',
    place: 'ex. 99', effectif: 'ex. 873', place_categorie: 'ex. 12', effectif_categorie: 'ex. 140', place_sexe: 'ex. 15', effectif_sexe: 'ex. 310',
    montre_distance: 'ex. 24,1', montre_dplus: 'ex. 932', montre_dmoins: 'ex. 935', montre_temps: 'ex. 00:00:00', montre_allure: 'ex. 7:18 ou 718', fc_moyenne: 'ex. 163'
  };
  // Ligne d'aide (n° 109) : ce que le champ veut dire ou à quoi il sert, toujours visible sous lui ; seulement là où le nom ne suffit pas.
  const AIDE_STATUT = { confirmee: 'Tu y vas, inscrit ou pas encore.', option: 'Tu hésites encore : elle est dans ta saison, en pointillé.', a_surveiller: 'Elle t\'intéresse, sans plus : elle reste hors de ta saison.' };
  const EXPLIQUE = {
    course: 'Le nom de l\'organisation, celui de l\'affiche.',
    parcours: 'La course choisie, quand l\'événement en propose plusieurs.',
    lieu: venir => 'Celui du départ : il sert ' + (venir ? 'à la météo et à la carte.' : 'à la carte.'),
    groupe_options: 'Les courses entre lesquelles tu hésites.',
    objectif_precisions: 'Une phrase à garder en tête, affichée sous l\'objectif.',
    description: 'Ce que tu veux savoir de la course : terrain, règlement, ambiance.',
    lien_resultats: venir => (venir ? 'Le direct le jour J, le classement ensuite.' : 'Le classement officiel.'),
    ouverture_inscriptions: 'Affichée aussi dans Mon calendrier.',
    inscrit: 'À cocher quand l\'organisation a validé ton inscription.',
    dossard: venir => (venir ? 'Souvent connu quelques jours avant la course.' : ''),
    prix: 'Compté dans le total de Logistique.',
    inscription: 'La page où l\'on s\'inscrit, si ce n\'est pas le site officiel.'
  };
  // Zones de la page d'une course (n° 107) : les champs de chacune, à leur place, dans cet ordre ; « trois » : distance, D+ et D− sur une ligne.
  // Les champs qui vont ensemble (date et mois seul, ouverture et son heure, temps, DNF et allure) suivent leur premier.
  const ZONES = {
    epreuve: { titre: 'Épreuve et date', venir: ['course', 'parcours', 'date', 'heure', 'lieu', 'type', 'format', 'trois'], courue: ['course', 'parcours', 'date', 'heure', 'lieu', 'type', 'format', 'trois', 'dossard', 'prix'] },
    objectif: { titre: 'Objectif', venir: ['objectif', 'objectif_precisions'] },
    inscription: { titre: 'Inscription', venir: ['statut', 'groupe_options', 'inscrit', 'dossard', 'ouverture_inscriptions', 'prix', 'inscription'] },
    'a-propos': { titre: 'À propos', venir: ['description', 'lien', 'lien_resultats'], courue: ['description', 'lien'] },
    resultat: { titre: 'Résultat', courue: ['temps', 'objectif', 'objectif_precisions', 'place', 'effectif', 'categorie', 'place_categorie', 'effectif_categorie', 'place_sexe', 'effectif_sexe', 'lien_resultats'] },
    montre: { titre: 'Montre', courue: ['montre_temps', 'montre_distance', 'montre_dplus', 'montre_dmoins', 'montre_allure', 'fc_moyenne'] },
    parcours: { titre: 'Parcours et tracé', venir: ['gpx', 'ravitaillements_km', 'strategie'], courue: ['gpx', 'ravitaillements_km', 'strategie'] },
    logistique: { titre: 'Logistique', venir: ['logistique'], courue: ['logistique'] }
  };
  // « Tout modifier » : les zones de chaque onglet, dans l'ordre de la page ; « Marquer comme courue » commence par le résultat.
  const ONGLETS = { course: { venir: ['epreuve', 'objectif', 'inscription', 'a-propos'], courue: ['epreuve', 'resultat', 'montre', 'a-propos'] }, parcours: ['parcours'], logistique: ['logistique'] };
  const SUITE = { date: ['date_approx'], ouverture_inscriptions: ['ouverture_heure', 'ouverture_approx'], temps: ['dnf', 'allure'], trois: ['distance', 'dplus', 'dmoins'] };
  // Textes limités, avec un compteur sous le champ.
  const RUBRIQUES = ['strategie', 'logistique']; // des textes à la suite d'autres rubriques de leur bloc : leur titre et leur filet
  const LONGUEURS = { description: 1000, objectif_precisions: 100 };
  const milliers = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
  // Remplir depuis la page de la course (Objectif, § 3.9) : encart F47 à F56, en ajout seulement.
  const RP_X = '<button type="button" class="mrt-rond is-petit is-fermer fc-rp-x" data-fc="rp-fermer" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button>';
  const remplir = () => '<section class="fc-remplir">' +
    '<div class="fc-rp-ferme"><p class="fc-rp-phrase">Tu as la page de la course (Finishers, site officiel…) ?</p>' +
      '<p class="fc-rp-lien"><a class="mrt-lien fc-finishers" href="https://www.finishers.com/" target="_blank" rel="noopener"><img src="composants/images/finishers.png" alt="" width="18" height="18">Chercher sur Finishers ' + window.mrtCartes.FLECHE + '</a></p>' +
      '<button type="button" class="mrt-btn" data-fc="rp-ouvrir">Remplir depuis la page de la course</button></div>' +
    // Encart ouvert : la croix en haut à droite, comme une fenêtre (plus de lien « Fermer »).
    '<div class="fc-rp-ouvert" hidden>' + RP_X + '<p class="fc-rp-consigne">Copie tout le texte de la page (Ctrl+A puis Ctrl+C ; sur téléphone, « Tout sélectionner » puis « Copier ») et colle-le ici.</p>' +
      '<textarea class="mrt-champ fc-rp-texte" rows="5" placeholder="Colle ici le texte de la page" aria-label="Texte de la page de la course"></textarea>' +
      '<div class="fc-rp-actions">' + window.mrtBoutonIA('Remplir', 'data-fc="rp-remplir" disabled') + '</div></div>' +
    '<div class="fc-rp-choix" hidden>' + RP_X + '<p class="fc-rp-question">Plusieurs épreuves trouvées : laquelle ?</p><div class="fc-rp-liste"></div></div>' +
    '<p class="fc-rp-msg" aria-live="polite"></p></section>';
  const RP_MAX = 30000;
  const RP_MSG = {
    attente: 'Lecture du texte avec l\'IA…', rien: 'Aucune information à ajouter n\'a été trouvée dans ce texte.',
    reserve: 'Réservé aux comptes pilotes pour l\'instant.',
    panne: 'La lecture n\'a pas abouti. Réessaie dans un moment, ou remplis la fiche à la main.',
    fait: n => n + (n > 1 ? ' champs remplis' : ' champ rempli') + ' : vérifie-les avant d\'enregistrer.'
  };

  // mrtFicheCourse({ course, references, apres, mode, groupes, marquer, preparation })
  //   mode     'courue' (défaut, Palmarès) ou 'a_venir' (Objectif) ; une course existante à venir s'ouvre en 'a_venir'
  //   groupes  noms des groupes d'options existants (mode à venir)
  //   marquer  vrai : la course existante passe à l'état Courue à l'enregistrement
  //   defauts  valeurs préremplies d'une nouvelle course (ex. { statut: 'a_surveiller' })
  //   rester   une fois ajoutée, la page de la course ne s'ouvre pas (Premiers pas)
  //   zone     une seule zone de la page (ZONES) : ses champs, un titre, « Annuler » et « Enregistrer », dans l'élément `dans` ; les autres
  //            champs sont là, cachés, pour les calculs (format, objectif, phases), et ne sont pas enregistrés
  //   onglets  la page de la course (« Tout modifier ») : toutes ses zones, réparties dans trois volets que montrent les onglets de la page, dans
  //            l'élément `dans` ; un seul « Enregistrer », en bas ; le titre et la croix sont ceux de la page (modale-course.js)
  //   preparation  { semaines } (mode à venir) : phases réglées à la main dans Mon plan ; elles suivent la date de la course
  window.mrtFicheCourse = function ({ course, references, apres, mode, groupes, marquer, preparation, dans, fin, defauts, champ: champVise, zone, onglets, rester }) {
    const existe = !!(course && course.id);
    const c = Object.assign({}, defauts, course || {}); // defauts : valeurs d'une nouvelle course (ex. statut Repérée)
    mode = mode || 'courue';
    const venir = mode === 'a_venir';
    // Course à venir : « Résultats en direct » rejoint le bloc Course (sous « Plus de détails » à l'ajout) : plus de bloc Résultat.
    const CHAMPS = TOUS.filter(f => !(venir ? COURUE_SEUL : VENIR_SEUL).has(f[0])).map(f => (venir && f[0] === 'lien_resultats' ? [f[0], f[1], f[2], 'course'] : f));
    // Ajout (audit, lot 3) : les champs essentiels d'abord, le reste replié sous « Plus de détails ».
    const ajout = !existe && !marquer;
    // Une zone : ses champs dans l'ordre, et tous ceux qu'elle range (leur suite comprise).
    const Z = zone ? ZONES[zone][venir ? 'venir' : 'courue'] : null;
    const RANGES = Z ? CHAMPS.filter(f => Z.some(k => k === f[0] || (SUITE[k] || []).includes(f[0]))) : CHAMPS;
    // Une course qui n'a qu'une vitesse : son allure moyenne en est tirée, pour ne rien perdre en l'enregistrant.
    if (!venir) VITESSES.forEach(([a, v]) => { if (c[a] == null && Number(c[v]) > 0) c[a] = Math.round(3600 / Number(c[v])); });
    // Course courue : Résultat (ouvert) et Montre (fermée) juste après Course.
    const ORDRE_COURUE = ['course', 'resultat', 'montre'];
    const BLOCS = BLOCS_TOUS.filter(([b]) => CHAMPS.some(f => f[3] === b)).sort((x, y) => {
      if (venir) return 0;
      const r = b => (ORDRE_COURUE.includes(b[0]) ? ORDRE_COURUE.indexOf(b[0]) : ORDRE_COURUE.length);
      return r(x) - r(y);
    });
    const sousDe = type => references.sous.filter(s => s.type === type);
    const typeDe = sc => { const s = references.sous.find(x => x.id === sc); return s ? s.type : ''; };

    // Ligne d'aide sous le champ (n° 109), reliée à lui plus bas (aria-describedby).
    const aideDe = k => (k === 'statut' ? AIDE_STATUT[c.statut || DEFAUT.statut] : typeof EXPLIQUE[k] === 'function' ? EXPLIQUE[k](venir) : EXPLIQUE[k]) || '';
    const aide = k => (aideDe(k) ? '<p class="fc-aide" id="fc-' + k + '-aide">' + aideDe(k) + '</p>' : '');
    const champ = ([k, lib, genre, , oblig]) => {
      const id = 'fc-' + k;
      const valeur = k === 'type' ? typeDe(c.format) : c[k];
      let input;
      // Statut en pastilles (n° 110) : un choix parmi trois, son explication dessous ; le champ caché porte la valeur.
      if (k === 'statut') {
        const v = valeur || DEFAUT.statut;
        return '<div class="fc-champ fc-large"><span class="fc-lib-seul" id="fc-statut-lib">' + esc(lib) + '</span><div class="fc-pastilles" role="radiogroup" aria-labelledby="fc-statut-lib" aria-describedby="fc-statut-aide">' +
          STATUTS.map(([x, l]) => '<label class="mrt-pastille"><input type="radio" name="fc-statut" value="' + x + '"' + (x === v ? ' checked' : '') + '>' + esc(l) + '</label>').join('') + '</div>' +
          '<input type="hidden" id="' + id + '" data-k="statut" value="' + esc(v) + '">' + aide(k) + '</div>';
      }
      if (genre === 'case') {
        const caseHtml = '<label class="fc-case"><input type="checkbox" id="' + id + '" data-k="' + k + '"' + (valeur ? ' checked' : '') + '> ' + esc(lib) + '</label>';
        return k === 'dnf' || k === 'date_approx' ? caseHtml : '<div class="fc-champ ' + (k === 'inscrit' ? 'fc-large' : 'fc-bas') + '">' + caseHtml + aide(k) + '</div>';
      }
      if (genre === 'fichier') {
        // Tracé GPX (Objectif, § 3.4, n° 28) : rangé à l'enregistrement de la course.
        return '<div class="fc-champ fc-large"><span class="fc-lib-seul">' + esc(lib) + '</span><div class="fc-gpx">' +
          '<button type="button" class="mrt-btn" data-fc="gpx-choisir">Importer un tracé</button>' +
          (valeur ? '<button type="button" class="mrt-btn is-danger" data-fc="gpx-supprimer">Supprimer le tracé</button>' : '') +
          '<input type="file" class="fc-gpx-fichier" accept=".gpx" hidden></div><div class="tr-choix-zone" hidden></div><p class="fc-erreur" id="fc-gpx-err" aria-live="polite"></p><div class="fc-trace" hidden></div></div>';
      }
      // Ravitaillements (Objectif, § 3.10, F57) : une ligne chacun, par saisie-parcours.js, comme sur la page de la course.
      if (genre === 'ravitaillements') return '<div class="fc-large mrt-rubrique is-suite"><h4 class="mrt-rub-titre" id="' + id + '-lib">' + esc(lib) + '</h4><div class="fc-ravitos" id="' + id + '" data-k="' + k + '" role="group" aria-labelledby="' + id + '-lib"></div><p class="fc-erreur" id="' + id + '-err" aria-live="polite"></p></div>';
      if (genre === 'choix') {
        const opts = k === 'type' ? references.types.map(t => [t.id, t.libelle])
          : k === 'categorie' ? CATEGORIES
          : sousDe(typeDe(c.format)).map(s => [s.id, s.libelle]);
        const vide = DEFAUT[k] ? '' : '<option value="">—</option>';
        const courant = valeur || DEFAUT[k] || '';
        input = '<select class="mrt-champ" id="' + id + '" data-k="' + k + '">' + vide + opts.map(o => '<option value="' + esc(o[0]) + '"' + (o[0] === courant ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
      } else if (genre === 'objectif') {
        const o = decouperObjectif(valeur), avec = o.type === 'sub' || o.type === 'temps';
        // La liste, puis à sa droite le temps (« Moins de… » et « Temps précis ») et « Proposer un objectif » ; dessous sur téléphone.
        return '<div class="fc-champ fc-large"><div class="fc-objectif"><div><label for="fc-objectif_type">' + (venir ? 'Ce que tu vises' : 'Ce que tu visais') + '</label><select class="mrt-champ" id="fc-objectif_type" data-k="objectif_type">' +
          OBJECTIFS.map(([v, l]) => '<option value="' + v + '"' + (v === o.type ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></div>' +
          '<div class="fc-objectif-suite"><label for="' + id + '">Temps</label><input class="mrt-champ" type="text" id="' + id + '" data-k="' + k + '" value="' + esc(o.val) + '" ' + window.mrtFormat.ATTR_DUREE + (avec ? '' : ' hidden') + '>' +
          (venir && window.mrtProposerObjectif ? '<button type="button" class="mrt-btn" data-fc="objectif-proposer">Proposer un objectif</button>' : '') + '</div></div><p class="fc-erreur" id="' + id + '-err" aria-live="polite"></p></div>';
      } else if (genre === 'groupe') {
        const noms = (groupes || []).slice();
        if (valeur && !noms.includes(valeur)) noms.push(valeur);
        input = '<select class="mrt-champ" id="' + id + '" data-k="' + k + '"><option value="">—</option>' +
          noms.map(n => '<option value="' + esc(n) + '"' + (n === valeur ? ' selected' : '') + '>' + esc(n) + '</option>').join('') +
          '<option value="' + NOUVEAU + '">Nouveau groupe…</option></select>' +
          '<input type="text" id="fc-groupe_nouveau" data-k="groupe_nouveau" class="mrt-champ fc-nouveau" hidden placeholder="' + AIDE.groupe_nouveau + '" autocomplete="off" aria-label="Nom du nouveau groupe">';
      } else if (genre === 'long') {
        const max = LONGUEURS[k] ? ' maxlength="' + LONGUEURS[k] + '"' : '';
        const lignes = LONGUEURS[k] && LONGUEURS[k] <= 100 ? 2 : 3;
        input = '<textarea class="mrt-champ" id="' + id + '" data-k="' + k + '" rows="' + lignes + '"' + max + (AIDE[k] ? ' placeholder="' + AIDE[k] + '"' : '') + '>' + esc(valeur == null ? '' : valeur) + '</textarea>' +
          (LONGUEURS[k] ? '<div class="fc-sous">' + aide(k) + '<p class="fc-compte" data-compte="' + k + '"></p></div>' : '');
      } else {
        const v = genre === 'duree' ? fmtDuree(valeur) : genre === 'allure' ? fmtAllure(valeur)
          : genre === 'heure' ? (valeur ? String(valeur).slice(0, 5) : '')
          : genre === 'date' && venir && c.date_approx && valeur ? String(valeur).slice(0, 7)
          : genre === 'dateLibre' && c.ouverture_approx && valeur ? String(valeur).slice(0, 7)
          : valeur == null ? '' : genre === 'nombre' ? String(valeur).replace('.', ',') : String(valeur);
        const type = genre === 'date' ? (venir && c.date_approx ? 'month' : 'date') : genre === 'dateLibre' ? (c.ouverture_approx ? 'month' : 'date') : 'text';
        const saisie = genre === 'duree' ? ' ' + window.mrtFormat.ATTR_DUREE : genre === 'nombre' ? ' inputmode="decimal"' : genre === 'entier' ? ' inputmode="numeric"' : genre === 'url' ? ' inputmode="url"' : '';
        const borne = genre !== 'date' ? '' : venir ? ' min="' + (c.date_approx ? today().slice(0, 7) : today()) + '"' : ' max="' + today() + '"';
        input = '<input class="mrt-champ" type="' + type + '" id="' + id + '" data-k="' + k + '" value="' + esc(v) + '"' + saisie + borne + (AIDE[k] && genre !== 'duree' ? ' placeholder="' + AIDE[k] + '"' : '') + ' autocomplete="off">';
      }
      // « Date approximative » reste à droite de la date, même sur téléphone.
      // Course courue : la case n'a pas de sens, sa place reste vide, pour que les champs suivants ne remontent pas.
      const jourInconnu = k !== 'date' ? '' : venir ? '<div class="fc-champ fc-bas">' + champ(CHAMPS.find(f => f[0] === 'date_approx')) + '</div>'
        : '<div class="fc-champ fc-vide" aria-hidden="true"></div>';
      // Ouverture des inscriptions : la date, l'heure et « Seul le mois est connu » sur une seule ligne.
      // Résultat : le temps, la case DNF et l'allure moyenne sur une seule ligne.
      const ligneRes = k === 'temps' ? '<div class="fc-champ fc-bas">' + champ(CHAMPS.find(f => f[0] === 'dnf')) + '</div>' + champ(CHAMPS.find(f => f[0] === 'allure')) : '';
      const ouverture = k === 'ouverture_inscriptions' ? champ(CHAMPS.find(f => f[0] === 'ouverture_heure')) + champ(CHAMPS.find(f => f[0] === 'ouverture_approx')) : '';
      const classes = 'fc-champ' + (k === 'distance' && ajout ? ' fc-seul' : '') + (['place', 'effectif', 'place_sexe', 'effectif_sexe'].includes(k) ? ' fc-moitie' : ['categorie', 'place_categorie', 'effectif_categorie'].includes(k) ? ' fc-tiers' : '') + (['long', 'url', 'groupe'].includes(genre) ? ' fc-large' : '') + (RUBRIQUES.includes(k) ? ' mrt-rubrique is-suite' : '');
      const attrs = genre === 'groupe' ? ' data-champ="groupe_options"' + (c.statut === 'option' ? '' : ' hidden') : '';
      const html = '<div class="' + classes + '"' + attrs + '><label' + (RUBRIQUES.includes(k) ? ' class="mrt-rub-titre"' : '') + ' for="' + id + '">' + esc(lib) + (oblig ? ' <span class="fc-oblig" aria-hidden="true">*</span>' : '') + '</label>' + input +
        (LONGUEURS[k] || ouverture ? '' : k === 'format' ? '<p class="fc-aide" id="fc-format-aide" hidden>Proposé d\'après la distance ; tu peux le changer.</p>' : aide(k)) + '<p class="fc-erreur" id="' + id + '-err" aria-live="polite"></p></div>';
      return jourInconnu ? '<div class="fc-ligne-date">' + html + jourInconnu + '</div>' : ouverture ? '<div class="fc-ligne-ouv">' + html + ouverture + aide(k) + '</div>' : ligneRes ? '<div class="fc-ligne-res">' + html + ligneRes + '</div>' : html;
    };
    // Distance, D+ et D− sur une ligne, une seule aide dessous (à l'ajout, D− est sous « Plus de détails » : la distance reste seule sur sa ligne).
    const trois = () => '<div class="fc-trois">' + SUITE.trois.map(k => champ(CHAMPS.find(f => f[0] === k))).join('') +
      '<p class="fc-aide" id="fc-distance-aide">' + (c.gpx ? 'Repris du tracé GPX ; tu peux les corriger.' : 'Un tracé GPX importé dans Parcours les remplit.') + '</p></div>';
    // Blocs ouverts : les mêmes pour une course nouvelle ou existante, les titres des autres restent visibles d'un coup d'œil :
    // à venir, Course ; courue, Course et Résultat. Un champ en erreur ouvre son bloc.
    const ouvert = b => b === 'course' || (!venir && b === 'resultat');
    // Champs d'un bloc ; à l'ajout, le bloc Course garde les essentiels et range le reste sous « Plus de détails » (replié).
    const ESSENTIELS = ['course', 'parcours', 'date', 'type', 'format', 'distance', 'dplus', 'statut', 'groupe_options'];
    const champsBloc = b => {
      const liste = CHAMPS.filter(f => f[3] === b && !['date_approx', 'ouverture_heure', 'ouverture_approx', 'dnf', 'allure'].includes(f[0]));
      if (!ajout) return liste.filter(f => !['dplus', 'dmoins'].includes(f[0])).map(f => (f[0] === 'distance' ? trois() : champ(f))).join('');
      if (b !== 'course') return liste.map(champ).join('');
      return liste.filter(f => ESSENTIELS.includes(f[0])).map(champ).join('') +
        '<section class="fc-bloc fc-plus fc-large"><button type="button" class="fc-bloc-titre" data-bloc="plus" aria-expanded="false">' + CHEVRON + 'Plus de détails</button>' +
        '<div class="fc-grille" hidden>' + liste.filter(f => !ESSENTIELS.includes(f[0])).map(champ).join('') + '</div></section>';
    };
    const titreForm = marquer ? 'Marquer comme courue' : existe ? 'Modifier la course' : 'Ajouter une course';
    // Feuille à elle seule (Palmarès, « + Ajouter une course ») : la même que celle d'une course (modale-course.css).
    const seule = !dans;
    let voile = null, hote = dans;
    if (seule) {
      voile = document.createElement('div');
      voile.className = 'mc-voile';
      voile.innerHTML = '<div class="mc-panneau" role="dialog" aria-modal="true" aria-labelledby="fc-titre" tabindex="-1"><div class="mc-corps"></div></div>';
      hote = voile.querySelector('.mc-corps');
    }
    // « Supprimer la course » : seul en bas, loin d'« Enregistrer », comme « Supprimer la séance » (design, § 11).
    const SUPPRIMER_BAS = '<div class="fc-bas-actions"><button type="button" class="mrt-btn is-danger" data-fc="supprimer">' + POUBELLE + 'Supprimer la course</button></div>';
    const PIED = '<div class="mc-pied"><p class="fc-msg" aria-live="polite"></p><button type="submit" class="mrt-btn is-principal fc-plein">Enregistrer</button></div>';
    const longue = zone === 'parcours' || zone === 'logistique';
    const racine = document.createElement('div');
    racine.className = zone ? 'fc-zone' : 'fc-fiche';
    // Les champs d'une zone : les mêmes à leur place dans la page et sous un onglet de « Tout modifier ».
    const parNom = k => CHAMPS.find(f => f[0] === k), temps = venir ? 'venir' : 'courue';
    const grille = z => '<div class="fc-grille' + (z === 'resultat' ? ' fc-grille-3' : '') + '">' + (z === 'logistique' && window.mrtLogistique ? '<div class="fc-logistique fc-large"></div>' : '') +
      ZONES[z][temps].map(k => (k === 'trois' ? trois() : champ(parNom(k)))).join('');
    if (zone) {
      const vus = new Set(RANGES.map(f => f[0]));
      const suites = new Set(Object.entries(SUITE).flatMap(([k, l]) => (k === 'trois' ? [] : l)));
      racine.innerHTML = '<form novalidate role="group" aria-labelledby="fc-titre"><h3 class="mrt-rub-titre" id="fc-titre" tabindex="-1">' + ZONES[zone].titre + '</h3>' + grille(zone) +
          // « Proposer un objectif » sait importer un tracé : son choix de fichier, et la question d'un fichier à plusieurs tracés.
          (zone === 'objectif' ? '<div class="fc-large fc-gpx is-discret"><input type="file" class="fc-gpx-fichier" accept=".gpx" hidden><div class="tr-choix-zone" hidden></div><p class="fc-erreur" id="fc-gpx-err" aria-live="polite"></p></div>' : '') + '</div>' +
        '<div hidden>' + CHAMPS.filter(f => !vus.has(f[0]) && !suites.has(f[0]) && !['fichier', 'ravitaillements'].includes(f[2])).map(champ).join('') + '</div>' +
        // Parcours et Logistique, longs : « Annuler · Enregistrer » restent collés en bas de la feuille.
        (longue ? '<div class="fc-pied mrt-pied-panneau">' : '') +
        '<p class="fc-msg" aria-live="polite"></p><p class="fc-actions"><button type="button" class="mrt-btn" data-fc="annuler">Annuler</button><button type="submit" class="mrt-btn is-principal">Enregistrer</button></p>' + (longue ? '</div>' : '') + '</form>';
    } else if (onglets) {
      const zones = v => { const l = v === 'course' ? ONGLETS.course[temps] : ONGLETS[v]; return marquer && v === 'course' ? ['resultat', ...l.filter(z => z !== 'resultat')] : l; };
      racine.innerHTML = '<form novalidate role="group" aria-labelledby="fc-titre">' + Object.keys(ONGLETS).map(v =>
        '<div class="fc-volet" id="fc-volet-' + v + '" data-volet="' + v + '" role="tabpanel" aria-labelledby="pc-onglet-' + v + '" hidden>' +
          zones(v).map(z => '<section class="fc-bloc" data-bloc-zone="' + z + '">' + (v === 'course' ? '<h3 class="mrt-rub-titre">' + ZONES[z].titre + '</h3>' : '') + grille(z) + '</div></section>').join('') + '</div>').join('') +
        (marquer ? '' : SUPPRIMER_BAS) + PIED + '</form>';
    } else racine.innerHTML =
      '<form novalidate>' +
        // Modèle de la fenêtre d'une séance (design, § 6) : la croix en haut (fermer sans enregistrer, avec « Fermer sans
        // modifications ? » après une saisie), « Enregistrer » collé en bas, seul bouton qui range la course.
        '<div class="pc-barre fc-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-fc="annuler" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
        // Le mode, en libellé, comme le rôle et l'étape en consultation.
        '<p class="fc-libelle" id="fc-titre">' + titreForm + '</p>' +
        (existe || marquer ? '' : remplir()) +
        BLOCS.map(([b, titre]) =>
          '<section class="fc-bloc">' +
            (ajout && b === 'course' ? '' : '<button type="button" class="fc-bloc-titre" data-bloc="' + b + '" aria-expanded="' + ouvert(b) + '">' + CHEVRON + titre + '</button>') +
            '<div class="fc-grille' + (b === 'resultat' ? ' fc-grille-3' : '') + '"' + (ouvert(b) ? '' : ' hidden') + '>' +
              (b === 'logistique' && window.mrtLogistique ? '<div class="fc-logistique fc-large"></div>' : '') + champsBloc(b) + '</div>' +
          '</section>').join('') +
        (existe && !marquer ? SUPPRIMER_BAS : '') + PIED + '</form>';
    hote.replaceChildren(racine);
    if (seule) {
      document.body.appendChild(voile);
      document.documentElement.classList.add('mc-ouvert');
    }
    const $ = s => racine.querySelector(s);
    const val = k => racine.querySelector('[data-k="' + k + '"]');
    const avant = document.activeElement;
    racine.querySelectorAll('.fc-aide[id]').forEach(a => { const e = racine.querySelector('#' + a.id.slice(0, -5)); if (e && e.type !== 'hidden') e.setAttribute('aria-describedby', a.id); });
    // « Tout modifier » : le volet regardé, puis son premier champ ; Parcours et Logistique commencent par des boutons : la main reste à l'onglet (ou au titre de la zone).
    const montrer = v => window.mrtVoletCourse(onglets, v);
    if (onglets) montrer(onglets.dataset.pcVolet);
    (longue ? $('#fc-titre') : zone ? $('.fc-grille :is(input:checked, input:not([type="radio"]), select, textarea)')
      : onglets && onglets.dataset.pcVolet !== 'course' ? onglets.querySelector('.pc-onglet[aria-selected="true"]') : val(marquer ? 'temps' : 'course')).focus({ preventScroll: true });
    // Champ visé (lien « Ouverture à renseigner ») : son bloc s'ouvre, le curseur s'y place.
    const visee = champVise && val(champVise);
    if (visee) {
      const titreBloc = racine.querySelector('[data-bloc="' + (CHAMPS.find(f => f[0] === champVise) || [])[3] + '"]');
      if (titreBloc) { titreBloc.setAttribute('aria-expanded', 'true'); titreBloc.nextElementSibling.hidden = false; }
      visee.focus({ preventScroll: true });
      visee.scrollIntoView({ block: 'center' });
    }
    // Logistique (spécification Logistique) : logements, transports, matos, saisis ici et enregistrés avec la course.
    const lg = $('.fc-logistique') ? window.mrtLogistique.edition($('.fc-logistique'), c) : null;
    let lgTouche = false; // une saisie dans ses cartes compte aussi pour la question avant de fermer
    if (lg) ['input', 'change'].forEach(t => $('.fc-logistique').addEventListener(t, () => { lgTouche = true; }));

    // Fin : la feuille à elle seule se ferme ; la feuille d'une course reprend la main (fin).
    let finie = false;
    function terminer(r, id, suite) {
      if (finie) return;
      finie = true;
      if (seule) {
        voile.remove();
        document.documentElement.classList.remove('mc-ouvert');
        document.removeEventListener('keydown', clavier);
        window.removeEventListener('popstate', surRetour);
        retirerEntree();
        if (avant && avant.focus) avant.focus();
      }
      if (fin) fin(r, id, suite);
    }
    // « Annuler » : rien n'est rangé ; une saisie en cours demande d'abord confirmation.
    let depart = '';
    const etat = () => JSON.stringify([...racine.querySelectorAll('[data-k]')].map(e => (e.type === 'checkbox' ? e.checked : e.value))) + (ravitos ? ravitos.etat() : '') +
      (gpx.fichier ? 'gpx:' + gpx.fichier.name : gpx.supprimer ? 'gpx:-' : '') + (lgTouche ? 'logistique' : '');
    // Confirmation du site (en-tete.js, mrtConfirmer), comme toutes les questions.
    async function annuler() {
      if (finie) return; // rangée, la page se relit
      if (etat() !== depart && !(await window.mrtConfirmer(window.mrtAbandon))) return;
      terminer('annule');
    }
    if (zone) $('[data-fc="annuler"]').addEventListener('click', e => { e.stopPropagation(); terminer('annule'); }); // le bouton dit ce qu'il fait : pas de question
    function clavier(e) { if (e.key === 'Escape' && !document.querySelector('.cal-voile')) annuler(); }
    // Retour du navigateur ou du téléphone, feuille à elle seule : comme « Annuler », sans quitter la page. La feuille
    // ajoute une entrée d'historique à son ouverture et la retire à la fin, quelle qu'en soit la façon.
    let entree = false, sortie = Promise.resolve();
    function pousser() { try { history.pushState({ mrtFiche: true }, ''); entree = true; } catch (e) { /* historique refusé */ } }
    function retirerEntree() {
      if (!entree) return;
      entree = false;
      // Le retour s'achève avant toute nouvelle entrée (la course ouverte après un ajout).
      sortie = new Promise(ok => { const fait = () => { window.removeEventListener('popstate', fait); ok(); }; window.addEventListener('popstate', fait); setTimeout(fait, 600); });
      history.back();
    }
    async function surRetour() {
      // Retour sur l'entrée de la fiche : c'est une petite feuille ouverte par-dessus qui vient de se fermer.
      if (!entree || (history.state && history.state.mrtFiche)) return;
      entree = false;
      // Saisie en cours : la feuille reste le temps de la question, son entrée d'historique est remise ; abandon accepté : « Annuler ».
      if (etat() !== depart) {
        pousser();
        if (!(await window.mrtConfirmer(window.mrtAbandon))) return;
      }
      terminer('annule');
    }
    if (seule) {
      document.addEventListener('keydown', clavier);
      voile.addEventListener('click', e => { if (e.target === voile) annuler(); });
      pousser();
      window.addEventListener('popstate', surRetour);
    }

    // ----- Tracé GPX (à venir comme courue) : choisi ici, rangé avec la course -----
    const gpx = { fichier: null, texte: null, supprimer: false, suite: null }; // suite : l'import vient de « Proposer un objectif »
    // Carte et profil (n° 86) : le tracé rangé, ou celui qu'on vient de choisir ; les ravitaillements suivent la saisie.
    let surTrace = null, ravitos = null;
    const ravitosSaisis = () => (ravitos ? ravitos.saisis() : {});
    function tracer() {
      const hote = $('.fc-trace');
      if (!hote) { dire('Tracé prêt : il sera rangé avec « Enregistrer ».', true); return; } // zone Objectif : pas de carte ici
      surTrace = null;
      if (ravitos) ravitos.profil(false);
      hote.innerHTML = '';
      hote.hidden = !(gpx.texte || (c.gpx && !gpx.supprimer));
      if (hote.hidden) return;
      const zone = hote.appendChild(Object.assign(document.createElement('div'), { className: 'tr-zone' }));
      window.mrtTrace.dessiner(zone, Object.assign({}, c, ravitosSaisis()), lu => { if (zone.isConnected) { surTrace = lu; lu.ravitos(ravitosSaisis()); if (ravitos) ravitos.profil(lu.poser(ravitos.poser)); } }, { texte: gpx.texte, telecharger: false });
    }
    const gpxZone = $('.fc-gpx');
    // Le tracé rangé n'est lu que quand sa place arrive à l'écran (le bloc Parcours est souvent replié).
    if ($('.fc-trace') && c.gpx && window.mrtTrace) { // la zone Objectif sait importer un tracé, mais n'a pas de carte
      const hote = $('.fc-trace'), vu = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { vu.disconnect(); if (!gpx.texte && !gpx.supprimer) tracer(); } });
      hote.innerHTML = window.mrtPatience('Chargement du tracé…', 'bloc');
      hote.hidden = false;
      vu.observe(hote);
    }
    if (gpxZone) {
      const entree = $('.fc-gpx-fichier'), err = $('#fc-gpx-err');
      entree.addEventListener('change', async () => {
        const f = entree.files[0];
        entree.value = '';
        if (!f) return;
        const v = await window.mrtTrace.verifier(f), suite = gpx.suite, plusieurs = !v.erreur && v.pistes.length > 1;
        gpx.suite = null;
        err.textContent = v.erreur || '';
        if (v.erreur) { if (suite) suite.erreur(v.erreur); return; }
        // Plusieurs tracés dans le fichier : on garde celui de la course.
        const zone = $('.tr-choix-zone');
        if (suite && plusieurs) {
          // Le choix se fait dans Parcours ; la fenêtre de l'objectif revient ensuite, recalculée.
          suite.choix();
          ouvrirPour(zone);
          requestAnimationFrame(() => zone.scrollIntoView({ block: 'center' }));
        }
        const choisi = plusieurs ? await window.mrtTrace.choisir(zone, v.pistes, parseNombre(val('distance').value)) : v.pistes[0];
        zone.hidden = true;
        if (!choisi) return;
        gpx.fichier = f; gpx.texte = choisi.texte; gpx.supprimer = false;
        tracer();
        // Distance, D+ et D− suivent le tracé (Objectif, § 3.4, n° 51) ; on peut encore les corriger avant « Enregistrer ».
        const t = window.mrtTrace.lire(choisi.texte), ch = t && window.mrtTrace.chiffres(t);
        if (ch) {
          [['distance', ch.distance], ['dplus', ch.dplus], ['dmoins', ch.dmoins]].forEach(([k, v]) => {
            if (v == null || !val(k)) return;
            val(k).value = String(v).replace('.', ',');
            val(k).dispatchEvent(new Event('change', { bubbles: true }));
          });
        }
        if (suite) { if (plusieurs) proposerObjectif(); else suite.fini(); }
      });
    }

    // ----- Proposer un objectif (Objectif, § 3.12) : la fenêtre lit la course telle qu'elle est saisie, tracé compris -----
    const boutonObjectif = $('[data-fc="objectif-proposer"]');
    function proposerObjectif() {
      const n = k => { const x = parseNombre(val(k).value); return Number.isNaN(x) ? null : x; };
      window.mrtProposerObjectif.ouvrir({
        utilisateur: c.utilisateur, typeDe, saisie: () => etat() !== depart,
        course: () => ({ id: c.id, type: val('type').value, format: val('format').value, distance: n('distance'), dplus: n('dplus'), trace: !!(gpx.texte || (c.gpx && !gpx.supprimer)) }),
        importer: suite => { gpx.suite = suite; $('.fc-gpx-fichier').click(); },
        // « Moins de… » et le temps, dans la fiche seulement : « Enregistrer » range la course, comme pour toute saisie.
        retenir: t => {
          val('objectif_type').value = 'sub';
          val('objectif').hidden = false;
          val('objectif').value = t;
          erreur('objectif', '');
          boutonObjectif.focus({ preventScroll: true });
        }
      });
    }
    if (boutonObjectif) {
      // Sans distance ni type, rien à calculer.
      const maj = () => {
        const manque = !(parseNombre(val('distance').value) > 0) || !val('type').value;
        boutonObjectif.disabled = manque;
        boutonObjectif.title = manque ? 'Indique d\'abord le type et la distance de la course' : '';
      };
      racine.addEventListener('input', maj);
      racine.addEventListener('change', maj);
      maj();
    }

    // ----- Phases du plan (mode à venir) -----
    // Phases réglées à la main dans Mon plan : rangées par semaine du calendrier, avec la date de course sur laquelle elles
    // ont été réglées (base). La date change : elles suivent la course (même numéro de semaine du plan). Date approximative
    // décochée : le plan se recalcule selon les règles, sur la date précise (phases réglées à la main oubliées).
    const P = window.mrtPreparation;
    const base = existe && preparation && P ? { modifs: P.modifsDe(preparation.semaines, c.id), date: c.date, approx: !!c.date_approx } : null;
    // Date approximative : le plan vise le début du mois.
    const datePlan = () => { const d = val('date').value; return !val('date_approx').checked ? d : /^\d{4}-\d{2}$/.test(d) ? d + '-01' : ''; };
    const remise = () => base.approx && !val('date_approx').checked;
    function phasesDecalees(date) {
      if (remise()) return [];
      const j = Math.round((Date.parse(P.lundiDe(date)) - Date.parse(P.lundiDe(base.date))) / 864e5);
      return [...base.modifs].map(([l, phase]) => ({ course: c.id, lundi: P.addDays(l, j), phase }));
    }

    // Objectif : la durée n'apparaît que pour « Moins de… » et « Temps précis ».
    val('objectif_type').addEventListener('change', () => {
      const t = val('objectif_type').value, d = val('objectif'), avec = t === 'sub' || t === 'temps';
      d.hidden = !avec;
      d.value = '';
      if (avec) d.focus(); else erreur('objectif', '');
    });
    // Étoiles : une course repérée n'a pas besoin de date ni de distance ; une course DNF, pas de temps.
    function majOblig() {
      const facultatif = k => (venir ? (k === 'date' || k === 'distance') && val('statut').value === 'a_surveiller' : k === 'temps' && val('dnf').checked);
      ['date', 'distance', 'temps'].forEach(k => { const e = racine.querySelector('label[for="fc-' + k + '"] .fc-oblig'); if (e) e.hidden = facultatif(k); });
    }
    if (venir) racine.querySelectorAll('[name="fc-statut"]').forEach(r => r.addEventListener('change', () => {
      val('statut').value = r.value;
      $('#fc-statut-aide').textContent = AIDE_STATUT[r.value];
      val('statut').dispatchEvent(new Event('change', { bubbles: true }));
    }));
    if (venir) val('statut').addEventListener('change', majOblig); else val('dnf').addEventListener('change', majOblig);
    majOblig();

    // Type → formats du type ; trail : celui de la distance, modifiable.
    function remplirSous(choix) {
      const t = val('type').value;
      val('format').innerHTML = '<option value="">—</option>' + sousDe(t).map(s => '<option value="' + esc(s.id) + '">' + esc(s.libelle) + '</option>').join('');
      if (choix) val('format').value = choix;
    }
    function proposerTrail() {
      const km = parseNombre(val('distance').value);
      if (val('type').value === 'trail' && km > 0) val('format').value = trailSelonDistance(km);
    }
    const aideFormat = () => { $('#fc-format-aide').hidden = val('type').value !== 'trail'; };
    aideFormat();
    val('type').addEventListener('change', () => { remplirSous(''); proposerTrail(); aideFormat(); });
    val('distance').addEventListener('change', proposerTrail);

    // L'heure de départ n'a de sens qu'avec une date exacte : sans date ou en mois seul, le champ se vide et se grise.
    const heureDepart = () => {
      const approx = val('date_approx'), sans = !val('date').value || (approx && approx.checked);
      val('heure').disabled = sans;
      if (sans) { val('heure').value = ''; erreur('heure', ''); }
    };
    val('date').addEventListener('input', heureDepart);
    val('date').addEventListener('change', heureDepart);
    if (venir) val('date_approx').addEventListener('change', heureDepart);
    heureDepart();
    if (venir) {
      // « Date approximative » : la date devient un mois.
      val('date_approx').addEventListener('change', () => {
        const d = val('date'), mois = val('date_approx').checked, v = d.value;
        d.type = mois ? 'month' : 'date';
        d.min = mois ? today().slice(0, 7) : today();
        d.value = mois ? v.slice(0, 7) : (/^\d{4}-\d{2}$/.test(v) ? v + '-01' : v);
      });
      // Le groupe d'options n'existe que pour une Option ; « Nouveau groupe… » ouvre un champ de nom.
      const montrerGroupe = () => { $('[data-champ="groupe_options"]').hidden = val('statut').value !== 'option'; };
      val('statut').addEventListener('change', montrerGroupe);
      val('groupe_options').addEventListener('change', () => { val('groupe_nouveau').hidden = val('groupe_options').value !== NOUVEAU; });
      // « Mois seulement » (ouverture des inscriptions) : la date devient un mois, l'heure se vide et se grise.
      const ouv = () => {
        const d = val('ouverture_inscriptions'), mois = val('ouverture_approx').checked, v = d.value;
        d.type = mois ? 'month' : 'date';
        d.value = mois ? v.slice(0, 7) : (/^\d{4}-\d{2}$/.test(v) ? v + '-01' : v);
        val('ouverture_heure').disabled = mois;
        if (mois) val('ouverture_heure').value = '';
      };
      val('ouverture_approx').addEventListener('change', ouv);
      val('ouverture_heure').disabled = val('ouverture_approx').checked;
      // Le numéro de dossard ne se saisit qu'une fois inscrit.
      // Sur la page (zone Inscription, « Tout modifier »), seuls les champs utiles se voient : le dossard une fois inscrit, l'ouverture avant.
      const inscrit = () => {
        const oui = val('inscrit').checked;
        val('dossard').disabled = !oui;
        if (zone || onglets) { val('dossard').closest('.fc-champ').hidden = !oui; $('.fc-ligne-ouv').hidden = oui; }
      };
      val('inscrit').addEventListener('change', inscrit);
      inscrit();
    }
    // DNF (course non terminée) : ni temps ni allure moyenne ; les deux champs se vident et se grisent.
    if (!venir) {
      const dnf = () => ['temps', 'allure'].forEach(k => {
        val(k).disabled = val('dnf').checked;
        if (val('dnf').checked) { val(k).value = ''; erreur(k, ''); }
      });
      val('dnf').addEventListener('change', dnf);
      dnf();
    }
    // Ravitaillements (F57) ; lieu, services, arrêt et barrière cachés tant que la base n'a pas la colonne (évolution 070), repères par heure de même (071).
    if (val('ravitaillements_km')) ravitos = window.mrtSaisieParcours.ravitaillements(val('ravitaillements_km'), { course: c,
      lieux: !existe || 'ravitaillements_details' in c, reperes: !existe || 'glucides_h' in c, change: () => { if (surTrace) surTrace.ravitos(ravitosSaisis()); } });
    // Compteurs des textes limités (description, précisions).
    Object.keys(LONGUEURS).forEach(k => {
      const el = val(k);
      if (!el) return;
      const compte = () => { $('[data-compte="' + k + '"]').textContent = milliers(el.value.length) + ' / ' + milliers(LONGUEURS[k]); };
      el.addEventListener('input', compte);
      compte();
    });

    function erreur(k, texte) {
      const p = $('#fc-' + k + '-err');
      if (!p) return true; // case à cocher : jamais en erreur
      p.textContent = texte || '';
      val(k).setAttribute('aria-invalid', String(!!texte));
      if (texte && !onglets) ouvrirPour(val(k)); // sous les onglets, l'enregistrement choisit lequel montrer
      return !texte;
    }
    // Montre ce qui contient e : son bloc replié s'ouvre, ou son onglet.
    function ouvrirPour(e) {
      const volet = onglets && e.closest('.fc-volet'), bloc = e.closest('.fc-grille');
      if (volet) { if (volet.hidden) montrer(volet.dataset.volet); }
      else if (bloc && bloc.hidden) { bloc.hidden = false; bloc.previousElementSibling.setAttribute('aria-expanded', 'true'); }
    }

    // Lit et contrôle le formulaire ; rend les champs à enregistrer, ou null.
    function lire() {
      const out = {};
      let ok = true;
      const statut = venir ? val('statut').value : null;
      const approx = venir && val('date_approx').checked;
      const approxO = venir && val('ouverture_approx').checked;
      for (const [k, lib, genre, , oblig0] of RANGES) {
        if ((zone || onglets) && /^ouverture_/.test(k) && val('inscrit').checked) continue; // champs cachés : ils gardent leur valeur
        if (k === 'type') { ok = erreur(k, val(k).value ? '' : 'Choisis un type.') && ok; continue; }
        if (k === 'date_approx') { out[k] = approx; continue; }
        if (k === 'ouverture_approx') { out[k] = approxO; continue; }
        if (k === 'gpx') continue; // rangé à part, après la course
        const el = val(k);
        const oblig = oblig0 && !(venir ? (k === 'date' || k === 'distance') && statut === 'a_surveiller' : k === 'temps' && val('dnf').checked);
        let v, msg = '';
        if (genre === 'case') v = el.checked;
        else if (genre === 'choix') v = el.value || null;
        else if (genre === 'groupe') {
          v = statut === 'option' ? el.value || null : null;
          if (v === NOUVEAU) {
            v = val('groupe_nouveau').value.trim() || null;
            if (!v) msg = 'Écris le nom du groupe.';
          }
        }
        else if (genre === 'texte') v = el.value.trim() || null;
        else if (genre === 'long') {
          v = el.value.trim() || null;
          if (LONGUEURS[k] && v && v.length > LONGUEURS[k]) msg = 'Limité à ' + milliers(LONGUEURS[k]) + ' caractères.';
        } else if (genre === 'url') {
          v = el.value.trim() || null;
          if (v && !/^https?:\/\//i.test(v)) msg = 'Lien attendu : il commence par http:// ou https://.';
        } else if (genre === 'heure') {
          v = parseHeure(el.value);
          if (Number.isNaN(v)) { msg = 'Heure illisible (' + AIDE[k] + ').'; v = null; }
          else if ((k === 'heure' && approx) || (k === 'ouverture_heure' && approxO)) v = null;
        } else if (genre === 'objectif') {
          const t = val('objectif_type').value, txt = el.value.trim();
          v = null;
          if (t === 'finisher') v = 'Finisher';
          else if (t && !txt) msg = 'Indique la durée.';
          else if (t) {
            v = parseObjectif(t === 'sub' ? 'Sub ' + txt : txt);
            if (Number.isNaN(v) || (t === 'temps' && !/^\d{2}:/.test(v))) { msg = 'Durée illisible (' + AIDE_OBJECTIF[t] + ').'; v = null; }
          }
        } else if (genre === 'dateLibre') {
          v = el.value || null;
          // Mois seul : le mois saisi est rangé au 1er du mois.
          if (v && approxO) { if (/^\d{4}-\d{2}$/.test(v)) v += '-01'; else msg = 'Mois illisible (ex. 2027-01).'; }
        }
        else if (genre === 'date') {
          v = el.value || null;
          if (venir && v && approx) {
            if (!/^\d{4}-\d{2}$/.test(v)) msg = 'Mois illisible (ex. 2027-07).';
            else if (v < today().slice(0, 7) && v + '-01' !== c.date) msg = 'Le mois d\'une course à venir ne peut pas être passé.';
            if (!msg) v += '-01';
          } else if (venir && v && v < today() && v !== c.date) msg = 'La date d\'une course à venir ne peut pas être dans le passé.';
          else if (!venir && v && v > today()) msg = 'La date d\'une course courue ne peut pas être dans le futur.';
        } else if (genre === 'ravitaillements') {
          const lu = ravitos.lire(parseNombre(val('distance').value));
          msg = lu.message || '';
          v = lu.champs ? lu.champs.ravitaillements_km : null;
          // Nouvelle course sans lieu ni service : la colonne n'est pas envoyée (évolution 070).
          if (lu.champs && lu.champs.ravitaillements_details !== undefined && (existe || lu.champs.ravitaillements_details)) out.ravitaillements_details = lu.champs.ravitaillements_details;
          REPERES.forEach(x => { if (lu.champs && lu.champs[x] !== undefined && (existe || lu.champs[x] != null)) out[x] = lu.champs[x]; });
        } else if (genre === 'duree' || genre === 'allure') {
          v = genre === 'duree' ? parseDuree(el.value) : parseAllure(el.value);
          if (Number.isNaN(v)) msg = 'Durée illisible (' + AIDE[k] + ').';
          else if (v === 0) msg = 'La durée doit être positive.';
        } else {
          v = parseNombre(el.value);
          if (Number.isNaN(v)) msg = 'Nombre illisible.';
          else if (v != null && (v < 0 || (v === 0 && !['dplus', 'dmoins', 'prix', 'montre_dplus', 'montre_dmoins'].includes(k)))) msg = 'Le nombre doit être positif.';
          else if (v != null && genre === 'entier' && !Number.isInteger(v)) msg = 'Nombre entier attendu.';
        }
        if (!msg && oblig && (v == null || v === '')) msg = 'Champ obligatoire.';
        ok = erreur(k, msg) && ok;
        out[k] = v;
      }
      // Une course qui entre dans la saison a une date et une distance : elles se donnent dans une autre zone.
      if (zone === 'inscription' && ok && statut !== 'a_surveiller' && statut !== c.statut && (!c.date || c.distance == null)) { dire('Donne d\'abord sa date et sa distance (« Épreuve et date ») : sans elles, la course reste Repérée.'); return null; }
      if ('ouverture_inscriptions' in out && !out.ouverture_inscriptions) { out.ouverture_approx = false; out.ouverture_heure = null; } // sans date d'ouverture, ni mois seul ni heure
      if ('inscrit' in out && !out.inscrit) out.dossard = null; // un numéro de dossard suppose d'être inscrit
      if (!venir) {
        if (out.dnf) { out.temps = null; out.allure = null; }
        VITESSES.filter(([a]) => a in out).forEach(([a, v]) => { out[v] = out[a] ? Math.round(360000 / out[a]) / 100 : null; });
      }
      return ok ? out : null;
    }

    // Un bloc ouvert près du bas se déplierait sous « Enregistrer » : la feuille défile juste assez pour le montrer, son titre
    // restant sous la barre du haut.
    function montrerBloc(titre, grille) {
      const pan = racine.closest('.mc-panneau');
      if (!pan) return;
      const cache = grille.getBoundingClientRect().bottom - $('.mc-pied').getBoundingClientRect().top;
      const place = titre.getBoundingClientRect().top - $('.fc-barre').getBoundingClientRect().bottom;
      const y = Math.min(cache, place);
      if (y > 0) pan.scrollBy({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }

    racine.addEventListener('click', async e => {
      const bloc = e.target.closest('[data-bloc]');
      if (bloc) {
        const grille = bloc.nextElementSibling;
        grille.hidden = !grille.hidden;
        bloc.setAttribute('aria-expanded', String(!grille.hidden));
        if (!grille.hidden) montrerBloc(bloc, grille);
        return;
      }
      const act = e.target.closest('[data-fc]');
      if (!act) return;
      const a = act.dataset.fc;
      if (a === 'annuler') annuler();
      if (a === 'gpx-choisir') { gpx.suite = null; $('.fc-gpx-fichier').click(); }
      if (a === 'objectif-proposer') proposerObjectif();
      if (a === 'gpx-supprimer') {
        gpx.fichier = null; gpx.texte = null; gpx.supprimer = true;
        tracer();
        act.hidden = true;
        $('#fc-gpx-err').textContent = '';
      }
      if (a === 'supprimer') {
        if (!(await window.mrtConfirmer(SUPPRIMER))) return;
        act.disabled = true;
        const { error } = await window.mrtSupabase.from('courses').delete().eq('id', c.id);
        if (error) { dire('Suppression impossible pour l\'instant.'); act.disabled = false; return; }
        terminer('supprime', c.id);
        if (apres) apres({ supprimee: c.id });
      }
    });

    // Message au-dessus d'« Enregistrer » : une erreur (Alerte), ou une attente (Texte discret).
    function dire(texte, attente) { const m = $('.fc-msg'); m.textContent = texte; m.classList.toggle('is-attente', !!attente); }
    $('form').addEventListener('submit', async e => {
      e.preventDefault();
      const champs = lire();
      if (!champs) {
        const faux = $('.fc-volet:not([hidden]) [aria-invalid="true"]') || $('[aria-invalid="true"]'); // l'onglet regardé d'abord
        if (faux) { dire('Corrige les champs signalés.'); ouvrirPour(faux); faux.scrollIntoView({ block: 'center' }); }
        return;
      }
      if (lg) {
        const manque = lg.valider();
        if (manque) { ouvrirPour($('.fc-logistique')); lg.valider(); dire(manque); return; } // une fois visible, le champ reprend le curseur
      }
      if (marquer) champs.etat = 'courue';
      // Lieu changé : ses coordonnées (carte, distances, météo) seront recherchées d'après le nouveau lieu.
      if (existe && 'lieu' in champs && (champs.lieu || '') !== (c.lieu || '')) { champs.latitude = null; champs.longitude = null; }
      const btn = $('[type="submit"]');
      btn.disabled = true;
      dire('Enregistrement…', true);
      // Phases réglées à la main dans Mon plan : décalées avec la date, ou remises aux règles quand la date approximative devient précise.
      let lignes = null, id = c.id;
      // Nouvelle course : son identifiant est choisi ici, pour l'ouvrir aussitôt enregistrée.
      if (!existe) champs.id = id = crypto.randomUUID();
      if (base) {
        const date = datePlan();
        if (remise() || (base.modifs.size && base.date && date && date !== base.date)) lignes = phasesDecalees(date);
      }
      const ranger = () => { const db = window.mrtSupabase.from('courses'); return existe ? db.update(champs).eq('id', c.id) : db.insert(Object.assign(venir ? { etat: 'a_venir' } : { statut: 'confirmee', etat: 'courue' }, champs)); };
      let { error } = await ranger(), sans = '';
      // Évolution pas encore passée : la course est rangée sans les repères par heure (071), puis sans les lieux des ravitaillements (070).
      for (const [cles, nom] of [[REPERES, 'la barrière de l\'arrivée ni les repères par heure'], [['ravitaillements_details'], 'les lieux des ravitaillements']]) {
        if (!error || error.code !== 'PGRST204' || !cles.some(k => k in champs)) continue;
        cles.forEach(k => { delete champs[k]; });
        ({ error } = await ranger());
        sans = nom;
      }
      if (error) { dire('Enregistrement impossible pour l\'instant.'); btn.disabled = false; console.warn(error); return; }
      if (sans) await window.mrtConfirmer({ texte: 'Course enregistrée, mais pas ' + sans + ' : la base n\'est pas à jour (une évolution SQL reste à passer).', action: 'Fermer', seul: true });
      if (lignes && id) {
        const sb = window.mrtSupabase;
        let r = existe ? await sb.from('plan_semaines').delete().eq('course', id) : {};
        if (!r.error && lignes.length) r = await sb.from('plan_semaines').insert(lignes);
        if (r.error) { console.warn(r.error); await window.mrtConfirmer({ texte: 'Course enregistrée, mais pas les phases du plan : réessaie depuis Mon plan.', action: 'Fermer', seul: true }); }
      }
      let trace = false; // un tracé vient d'être rangé : la page de la course s'ouvre sur Parcours (n° 28)
      if ((gpx.fichier || (gpx.supprimer && c.gpx)) && window.mrtTrace) {
        const cc = Object.assign({}, c, { id });
        const err = gpx.fichier ? await window.mrtTrace.ranger(cc, gpx.texte, { chiffres: !!zone }) : await window.mrtTrace.retirer(cc);
        if (err) await window.mrtConfirmer({ texte: 'Course enregistrée, mais pas le tracé : ' + err, action: 'Fermer', seul: true });
        else trace = !!gpx.fichier;
      }
      if (lg && !(await lg.enregistrer(id))) await window.mrtConfirmer({ texte: 'Course enregistrée, mais pas toute la logistique : réessaie dans un moment.', action: 'Fermer', seul: true });
      terminer('enregistre', id, { trace });
      if (apres) await apres();
      // Nouvelle course à venir, ajoutée depuis sa propre feuille : sa consultation, si elle est sur la feuille de route.
      if (seule && !existe && venir && !rester && window.mrtOuvrirCourse) { await sortie; window.mrtOuvrirCourse(id, '', { siPresente: true, volet: trace ? 'parcours' : '' }); }
    });
    // ----- Remplir depuis la page de la course (§ 3.9) -----
    const rp = $('.fc-remplir');
    if (rp) {
      const q = s => rp.querySelector(s), texte = q('.fc-rp-texte'), btn = q('[data-fc="rp-remplir"]'), msg = q('.fc-rp-msg');
      const vue = v => { q('.fc-rp-ferme').hidden = v !== 'ferme'; q('.fc-rp-ouvert').hidden = v !== 'ouvert'; q('.fc-rp-choix').hidden = v !== 'choix'; };
      q('[data-fc="rp-ouvrir"]').addEventListener('click', () => { msg.textContent = ''; vue('ouvert'); texte.focus(); });
      rp.querySelectorAll('[data-fc="rp-fermer"]').forEach(b => b.addEventListener('click', () => { texte.value = ''; btn.disabled = true; msg.textContent = ''; vue('ferme'); }));
      texte.addEventListener('input', () => { btn.disabled = !texte.value.trim(); });
      // Un parcours choisi (ou le seul) : la fiche est remplie, l'encart se replie, le message reste dessous.
      const appliquer = p => { const n = remplirAvec(p); texte.value = ''; btn.disabled = true; vue('ferme'); msg.textContent = n ? RP_MSG.fait(n) : RP_MSG.rien; };
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        msg.innerHTML = window.mrtPatience(RP_MSG.attente, 'ligne');
        const corps = { texte: texte.value.slice(0, RP_MAX), aujourdhui: today(), types: references.types.map(t => ({ id: t.id, libelle: t.libelle })),
          formats: references.sous.map(x => ({ id: x.id, libelle: x.libelle, type: x.type })) };
        let data = null, code = null, prochaine = null, panne = false;
        try {
          const r = await window.mrtSupabase.functions.invoke('lire-page-course', { body: corps });
          data = r.data;
          if (r.error) { panne = true; try { ({ code, prochaine } = await r.error.context.json()); } catch (e) { /* réponse sans corps lisible */ } if (code !== 'reserve' && code !== 'plafond') console.warn(r.error); }
        } catch (e) { panne = true; console.warn(e); }
        if (panne) { msg.textContent = code === 'reserve' ? RP_MSG.reserve : code === 'plafond' ? window.mrtUtilisationIA.epuisee(prochaine) : RP_MSG.panne; btn.disabled = !texte.value.trim(); return; }
        const liste = (data && Array.isArray(data.parcours) ? data.parcours : []).filter(p => p && typeof p === 'object');
        if (liste.length <= 1) { appliquer(liste[0] || {}); return; }
        // Plusieurs parcours : un bouton par parcours (nom, distance, D+ s'ils sont connus).
        q('.fc-rp-liste').innerHTML = liste.map((p, i) => {
          const km = parseNombre(p.distance), dp = parseNombre(p.dplus);
          const lib = [p.parcours || p.course || 'Épreuve ' + (i + 1), km > 0 ? String(km).replace('.', ',') + ' km' : '', dp > 0 ? milliers(Math.round(dp)) + ' m D+' : ''].filter(Boolean).join(' · ');
          return '<button type="button" class="mrt-btn" data-rp="' + i + '">' + esc(lib) + '</button>';
        }).join('');
        q('.fc-rp-liste').querySelectorAll('[data-rp]').forEach(b => b.addEventListener('click', () => appliquer(liste[+b.dataset.rp])));
        msg.textContent = '';
        vue('choix');
      });
    }
    // Remplit les seuls champs vides avec les valeurs qui passent les contrôles de saisie ; rend le nombre de champs remplis.
    function remplirAvec(p) {
      const brut = k => String((p && p[k]) || '').trim();
      const vides = new Set(CHAMPS.map(f => f[0]).filter(k => { const e = val(k); return e && e.type !== 'checkbox' && e.type !== 'hidden' && !String(e.value).trim(); }));
      const remplis = [];
      const poser = (k, v) => {
        const e = val(k);
        if (!e || !vides.has(k) || v == null || v === '' || e.disabled) return false;
        e.value = v;
        if (e.value !== v) { e.value = ''; return false; } // valeur absente d'une liste
        e.dispatchEvent(new Event('input', { bubbles: true }));
        e.dispatchEvent(new Event('change', { bubbles: true }));
        remplis.push(e);
        return true;
      };
      const cocher = (k, oui) => { const e = val(k); if (e && e.checked !== oui) { e.checked = oui; e.dispatchEvent(new Event('change', { bubbles: true })); } };
      const jourValide = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d;
      const moisValide = d => /^\d{4}-(0[1-9]|1[0-2])$/.test(d);
      const nombre = (k, entier) => { const x = parseNombre(brut(k).replace(/\s/g, '')); return x == null || isNaN(x) || x < 0 || (k === 'distance' && x === 0) ? null : entier ? String(Math.round(x)) : String(x).replace('.', ','); };
      const heure = k => { const h = parseHeure(brut(k)); return typeof h === 'string' ? h : null; };
      const url = k => (/^https?:\/\/\S+$/i.test(brut(k)) ? brut(k) : null);
      ['course', 'parcours', 'lieu'].forEach(k => poser(k, brut(k).slice(0, 200)));
      // Type, puis le format après la distance (la distance propose un format de trail) ; le format décide du type.
      const sc = references.sous.find(x => x.id === brut('format')), tp = sc ? sc.type : (references.types.some(t => t.id === brut('type')) ? brut('type') : '');
      poser('type', tp);
      // Date : à venir, aujourd'hui ou plus tard (mois seul : ce mois-ci ou plus tard) ; courue, aujourd'hui ou avant.
      const d = brut('date');
      if (vides.has('date')) {
        if (jourValide(d) && (venir ? d >= today() : d <= today())) { if (venir) cocher('date_approx', false); poser('date', d); }
        else if (venir && moisValide(d) && d >= today().slice(0, 7)) { cocher('date_approx', true); if (!poser('date', d)) cocher('date_approx', false); }
      }
      poser('heure', heure('heure'));
      poser('distance', nombre('distance'));
      if (sc && vides.has('format') && val('type').value === sc.type) { vides.add('format'); val('format').value = ''; poser('format', sc.id); }
      poser('dplus', nombre('dplus', true));
      poser('dmoins', nombre('dmoins', true));
      poser('description', brut('description').slice(0, LONGUEURS.description));
      poser('lien', url('lien'));
      if (venir) {
        const o = brut('ouverture_inscriptions');
        if (vides.has('ouverture_inscriptions')) {
          if (jourValide(o)) { cocher('ouverture_approx', false); poser('ouverture_inscriptions', o); }
          else if (moisValide(o)) { cocher('ouverture_approx', true); if (!poser('ouverture_inscriptions', o)) cocher('ouverture_approx', false); }
        }
        poser('ouverture_heure', heure('ouverture_heure'));
        poser('inscription', url('inscription'));
      }
      poser('prix', nombre('prix'));
      // Liseré Accent sur les champs remplis, blocs ouverts.
      remplis.forEach(e => {
        const ch = e.closest('.fc-champ');
        if (ch) ch.classList.add('fc-rempli');
        const bloc = e.closest('.fc-grille');
        if (bloc && bloc.hidden) { bloc.hidden = false; bloc.previousElementSibling.setAttribute('aria-expanded', 'true'); }
      });
      return remplis.length;
    }
    // Le liseré disparaît à la première modification du champ par le coureur.
    const garde = e => { if (!e.isTrusted || !e.target.dataset || !e.target.dataset.k) return; const ch = e.target.closest('.fc-rempli'); if (ch) ch.classList.remove('fc-rempli'); };
    racine.addEventListener('input', garde);
    racine.addEventListener('change', garde);

    depart = etat();
    return { annuler };
  };
  // Supprimer une course depuis sa page (« Modifier la course », n° 121) : la même question que dans la fiche ; vrai si c'est fait.
  window.mrtSupprimerCourse = async id => {
    if (!(await window.mrtConfirmer(SUPPRIMER))) return false;
    const { error } = await window.mrtSupabase.from('courses').delete().eq('id', id);
    if (error) { console.warn(error); await window.mrtConfirmer({ texte: 'Suppression impossible pour l\'instant.', action: 'Fermer', seul: true }); }
    return !error;
  };

  // Pour les contrôles : lecture des durées, de l'heure et de l'objectif.
  window.mrtFicheCourse.parseDuree = parseDuree;
  window.mrtFicheCourse.parseHeure = parseHeure;
  window.mrtFicheCourse.parseObjectif = parseObjectif;
})();
