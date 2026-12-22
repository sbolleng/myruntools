// ===== Fiche d'une course : une seule fiche de champs, dans la feuille de la course =====
//
// Décrite par docs/module-objectif-specification.md (§ 3.7 et 3.8) et docs/module-palmares-specification.md (§ 10) ;
// style : fiche-course.css et modale-course.css (la feuille).
// Mêmes blocs, dans le même ordre, pour une course à venir et une course courue ; l'état choisit seulement les blocs
// montrés et ceux qui sont ouverts. Barre du haut : « Annuler », titre, « Enregistrer » ; pas de croix.
// mrtFicheCourse({ course, references, apres, mode, groupes, marquer, preparation, dans, fin })
//   dans  élément où dessiner la fiche (la feuille d'une course, modale-course.js) ; sans lui, la fiche ouvre
//         sa propre feuille (Palmarès, « + Ajouter une course ») et la ferme à la fin ; le retour du navigateur y fait « Annuler »
//   fin(r, id)  appelé à la fin : r = 'annule', 'enregistre' ou 'supprime'
// Rend { annuler() } : « Annuler », avec la question « Fermer sans enregistrer » s'il y a eu une saisie.
(function () {
  // Bouton « Supprimer la course » : à contour rouge, avec une poubelle.
  const POUBELLE = '<svg class="fc-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CHEVRON = window.mrtIcone.chevron; // chevron commun des titres repliables (mrt-chev)
  // Trois rôles (spécification Préparation, § 3) ; l'ancien « objectif intermédiaire » s'affiche et s'enregistre en Objectif.
  const ROLES = [['objectif', 'Objectif'], ['preparatoire', 'Préparatoire'], ['plaisir', 'Plaisir']];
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
  // Temps : toujours hh:mm:ss. Allure (par km) : m:ss.
  const fmtDuree = s => (s == null ? '' : pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60));
  const fmtAllure = s => (s == null ? '' : Math.floor(s / 60) + ':' + pad(s % 60));
  // Ravitaillements (Objectif, § 3.10, F57) : « 12, 25, 38 » ; séparés par une virgule suivie d'une espace, un point-virgule ou une espace,
  // ou par des virgules seules (« 12,25,38 ») ; la virgule décimale reste lue (« 12,5, 25 »). Rend une liste, null (vide) ou NaN.
  function parseKms(str) {
    const t = String(str || '').trim();
    if (!t) return null;
    let parts = t.split(/\s*;\s*|,\s+|\s+/).filter(Boolean);
    if (parts.length === 1 && (t.match(/,/g) || []).length > 1) parts = t.split(',');
    const v = parts.map(x => (/^\d+([.,]\d)?$/.test(x) ? Number(x.replace(',', '.')) : NaN));
    return v.some(Number.isNaN) ? NaN : v;
  }
  // Lieu et services des ravitaillements (F58) : une ligne par km de F57. « zone » reçoit les lignes, « champ » est F57, « avant » les détails rangés.
  // Les détails suivent leur km ; un km corrigé, même effacé puis retapé (un seul change dans une liste de même longueur), garde les siens. Rend lire(kms) → [{ km, nom, eau, solide }] ou null.
  function lieuxRavitos(zone, champ, avant) {
    const services = window.mrtLectureParcours.SERVICES, dits = new Map();
    (Array.isArray(avant) ? avant : []).forEach(d => { if (d && Number(d.km) > 0) dits.set(Number(d.km), { nom: String(d.nom || ''), eau: d.eau === true, solide: d.solide === true }); });
    const vide = () => ({ nom: '', eau: false, solide: false });
    const surs = new Set(dits.keys()), listes = new Map(); // km rangés ou renseignés à la main ; dernière liste lue de chaque longueur
    let kms = null;
    function dessiner() {
      const l = parseKms(champ.value);
      if (Number.isNaN(l)) return; // saisie en cours : les lignes restent
      const neufs = [...new Set(l || [])].slice(0, 50);
      if (kms && String(kms) === String(neufs)) return;
      const avantL = listes.get(neufs.length), change = avantL ? neufs.filter((k, j) => k !== avantL[j]) : [];
      if (change.length === 1 && !surs.has(change[0])) {
        const d = dits.get(avantL[neufs.indexOf(change[0])]);
        if (d) dits.set(change[0], Object.assign({}, d)); else dits.delete(change[0]);
      }
      kms = neufs;
      listes.set(kms.length, kms);
      zone.hidden = !kms.length;
      zone.innerHTML = '<p class="fc-lib-seul">Lieu et services (facultatif)</p>' + kms.map(k => {
        const d = dits.get(k) || vide(), km = 'km ' + String(k).replace('.', ',');
        return '<div class="fc-ravito" role="group" aria-label="Ravitaillement, ' + km + '" data-rv-km="' + k + '"><span class="fc-ravito-km">' + km + '</span>' +
          '<input type="text" class="mrt-champ" data-rv="nom" maxlength="60" value="' + esc(d.nom) + '" placeholder="Lieu" aria-label="Lieu, ' + km + '" autocomplete="off">' +
          '<span class="fc-ravito-services">' + services.map(([cle, lib]) => '<label class="mrt-pastille"><input type="checkbox" data-rv="' + cle + '"' + (d[cle] ? ' checked' : '') + '>' + lib + '</label>').join('') + '</span></div>';
      }).join('');
    }
    const noter = e => {
      const l = e.target.closest('[data-rv-km]'), cle = e.target.dataset.rv;
      if (!l || !cle) return;
      const k = Number(l.dataset.rvKm), d = dits.get(k) || vide();
      d[cle] = cle === 'nom' ? e.target.value : e.target.checked;
      dits.set(k, d);
      surs.add(k);
    };
    zone.addEventListener('input', noter);
    zone.addEventListener('change', noter);
    champ.addEventListener('input', dessiner);
    dessiner();
    return liste => {
      const l = (liste || []).map(k => { const d = dits.get(k) || vide(); return { km: k, nom: d.nom.trim() || null, eau: d.eau, solide: d.solide }; }).filter(d => d.nom || d.eau || d.solide);
      return l.length ? l : null;
    };
  }
  const fmtKms = l => (Array.isArray(l) && l.length ? l.map(x => String(x).replace('.', ',')).join(', ') : '');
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
    ['course', 'Course', 'texte', 'course', true],
    ['parcours', 'Parcours', 'texte', 'course'],
    ['date', 'Date', 'date', 'course', true],
    ['date_approx', 'Seul le mois est connu', 'case', 'course'],
    ['heure', 'Heure de départ', 'heure', 'course'],
    ['lieu', 'Lieu', 'texte', 'course'],
    ['type', 'Type', 'choix', 'course', true],
    ['format', 'Format', 'choix', 'course', true],
    ['distance', 'Distance (km)', 'nombre', 'course', true],
    ['dplus', 'D+ (m)', 'entier', 'course'],
    ['dmoins', 'D− (m)', 'entier', 'course'],
    ['objectif', 'Objectif', 'objectif', 'course'],
    ['objectif_precisions', 'Précisions sur l\'objectif', 'long', 'course'],
    ['description', 'Description', 'long', 'course'],
    ['lien', 'Site officiel', 'url', 'course'],
    ['statut', 'Statut', 'choix', 'plan'],
    ['role', 'Rôle', 'choix', 'plan'],
    ['groupe_options', 'Groupe d\'options', 'groupe', 'plan'],
    ['ouverture_inscriptions', 'Ouverture des inscriptions', 'dateLibre', 'dossard'],
    ['ouverture_heure', 'Heure d\'ouverture', 'heure', 'dossard'],
    ['ouverture_approx', 'Seul le mois est connu', 'case', 'dossard'],
    ['inscrit', 'Inscrit', 'case', 'dossard'],
    ['inscription', 'Site d\'inscription', 'url', 'dossard'],
    ['dossard', 'Numéro de dossard', 'texte', 'dossard'],
    ['prix', 'Prix (€)', 'nombre', 'dossard'],
    ['gpx', 'Tracé GPX', 'fichier', 'parcours'],
    ['ravitaillements_km', 'Ravitaillements (km)', 'kms', 'parcours'],
    ['strategie', 'Stratégie de course', 'long', 'parcours'],
    ['pourquoi', 'Pourquoi cette course', 'long', 'preparation'],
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
    ['lien_resultats', 'Résultats en direct', 'url', 'resultat'],
    ['montre_temps', 'Temps', 'duree', 'montre'],
    ['montre_distance', 'Distance (km)', 'nombre', 'montre'],
    ['montre_dplus', 'D+ (m)', 'entier', 'montre'],
    ['montre_dmoins', 'D− (m)', 'entier', 'montre'],
    ['montre_allure', 'Allure moyenne (par km)', 'allure', 'montre'],
    ['fc_moyenne', 'FC moyenne (bpm)', 'entier', 'montre']
  ];
  // Mêmes blocs partout ; un champ n'est retiré que s'il n'a plus de sens pour l'état de la course : une course courue n'a
  // ni statut, ni groupe d'options, ni inscription à venir, ni date approximative (ni plan : il n'est pas rangé, il se
  // recalculerait) ; une course à venir, ni résultat ni montre. Le tracé GPX et la stratégie (Parcours) sont partout.
  const VENIR_SEUL = new Set(['date_approx', 'statut', 'groupe_options', 'ouverture_inscriptions', 'ouverture_approx', 'ouverture_heure', 'inscrit', 'inscription']);
  const BLOCS_TOUS = [['course', 'Course'], ['plan', 'Place dans le plan'], ['dossard', 'Inscription'], ['parcours', 'Parcours'],
    ['preparation', 'Préparation'], ['logistique', 'Logistique'], ['resultat', 'Résultat'], ['montre', 'Montre']];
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
  const APPROX = 'Date approximative : préparation prévue pour le début du mois ; elle sera recalculée une fois la date précise saisie.';
  const DEFAUT = { statut: 'confirmee' }; // le rôle se donne dans Mon plan (vide : hors plan)
  const NOUVEAU = '__nouveau__';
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
    inscription: 'ex. https://…', lien: 'ex. https://…', lien_resultats: 'ex. https://…', groupe_nouveau: 'ex. Printemps 2027', ravitaillements_km: 'ex. 12, 25, 38',
    temps: 'ex. 00:00:00', allure: 'ex. 5:24 ou 524',
    place: 'ex. 99', effectif: 'ex. 873', place_categorie: 'ex. 12', effectif_categorie: 'ex. 140', place_sexe: 'ex. 15', effectif_sexe: 'ex. 310',
    montre_distance: 'ex. 24,1', montre_dplus: 'ex. 932', montre_dmoins: 'ex. 935', montre_temps: 'ex. 00:00:00', montre_allure: 'ex. 7:18 ou 718', fc_moyenne: 'ex. 163'
  };
  // Textes limités, avec un compteur sous le champ.
  const LONGUEURS = { description: 1000, objectif_precisions: 100 };
  const milliers = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
  // Remplir depuis la page de la course (Objectif, § 3.9) : encart F47 à F56, en ajout seulement.
  const RP_X = '<button type="button" class="mrt-rond is-petit is-fermer fc-rp-x" data-fc="rp-fermer" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button>';
  const REMPLIR = '<section class="fc-remplir">' +
    '<div class="fc-rp-ferme"><p class="fc-rp-phrase">Tu as la page de la course (Finishers, site officiel…) ?</p>' +
      '<p class="fc-rp-lien"><a class="mrt-lien fc-finishers" href="https://www.finishers.com/" target="_blank" rel="noopener"><img src="composants/images/finishers.png" alt="" width="18" height="18">Chercher sur Finishers ' + window.mrtCartes.FLECHE + '</a></p>' +
      '<button type="button" class="mrt-btn" data-fc="rp-ouvrir">Remplir depuis la page de la course</button></div>' +
    // Encart ouvert : la croix en haut à droite, comme une fenêtre (plus de lien « Fermer »).
    '<div class="fc-rp-ouvert" hidden>' + RP_X + '<p class="fc-rp-consigne">Copie tout le texte de la page (Ctrl+A puis Ctrl+C ; sur téléphone, « Tout sélectionner » puis « Copier ») et colle-le ici.</p>' +
      '<textarea class="mrt-champ fc-rp-texte" rows="5" placeholder="Colle ici le texte de la page" aria-label="Texte de la page de la course"></textarea>' +
      '<div class="fc-rp-actions"><button type="button" class="mrt-btn" data-fc="rp-remplir" disabled>Remplir</button></div></div>' +
    '<div class="fc-rp-choix" hidden>' + RP_X + '<p class="fc-rp-question">Plusieurs parcours trouvés : lequel ?</p><div class="fc-rp-liste"></div></div>' +
    '<p class="fc-rp-msg" aria-live="polite"></p></section>';
  const RP_MAX = 30000;
  const RP_MSG = {
    attente: 'Lecture du texte…', rien: 'Aucune information à ajouter n\'a été trouvée dans ce texte.',
    reserve: 'Réservé aux comptes pilotes pour l\'instant.', plafond: 'Plus de lecture de page ce mois-ci : remplis la fiche à la main, ou réessaie le 1er du mois prochain.',
    panne: 'La lecture n\'a pas abouti. Réessaie dans un moment, ou remplis la fiche à la main.',
    fait: n => n + (n > 1 ? ' champs remplis' : ' champ rempli') + ' : vérifie-les avant d\'enregistrer.'
  };

  // mrtFicheCourse({ course, references, apres, mode, groupes, marquer, preparation })
  //   mode     'courue' (défaut, Palmarès) ou 'a_venir' (Objectif) ; une course existante à venir s'ouvre en 'a_venir'
  //   groupes  noms des groupes d'options existants (mode à venir)
  //   marquer  vrai : la course existante passe à l'état Courue à l'enregistrement
  //   defauts  valeurs préremplies d'une nouvelle course (ex. { statut: 'a_surveiller' })
  //   preparation  { semaines, courses } (mode à venir) : phases modifiées à la main et autres courses ; la place de la course
  //                dans la saison s'affiche en tête du bloc Préparation (lecture) ; les phases se règlent dans Mon plan
  window.mrtFicheCourse = function ({ course, references, apres, mode, groupes, marquer, preparation, dans, fin, defauts, champ: champVise }) {
    const existe = !!(course && course.id);
    const c = Object.assign({}, defauts, course || {}); // defauts : valeurs d'une nouvelle course (ex. statut Repérée)
    mode = mode || 'courue';
    const venir = mode === 'a_venir';
    // Course à venir : « Résultats en direct » rejoint le bloc Course (sous « Plus de détails » à l'ajout) : plus de bloc Résultat.
    const CHAMPS = TOUS.filter(f => !(venir ? COURUE_SEUL : VENIR_SEUL).has(f[0])).map(f => (venir && f[0] === 'lien_resultats' ? [f[0], f[1], f[2], 'course'] : f));
    // Ajout (audit, lot 3) : les champs essentiels d'abord, le reste replié sous « Plus de détails ».
    const ajout = !existe && !marquer;
    // Une course qui n'a qu'une vitesse : son allure moyenne en est tirée, pour ne rien perdre en l'enregistrant.
    if (!venir) VITESSES.forEach(([a, v]) => { if (c[a] == null && Number(c[v]) > 0) c[a] = Math.round(3600 / Number(c[v])); });
    // Course courue : Résultat (ouvert) et Montre (fermée) juste après Course, avant Place dans le plan.
    const ORDRE_COURUE = ['course', 'resultat', 'montre'];
    const BLOCS = BLOCS_TOUS.filter(([b]) => CHAMPS.some(f => f[3] === b)).sort((x, y) => {
      if (venir) return 0;
      const r = b => (ORDRE_COURUE.includes(b[0]) ? ORDRE_COURUE.indexOf(b[0]) : ORDRE_COURUE.length);
      return r(x) - r(y);
    });
    const sousDe = type => references.sous.filter(s => s.type === type);
    const typeDe = sc => { const s = references.sous.find(x => x.id === sc); return s ? s.type : ''; };

    const champ = ([k, lib, genre, , oblig]) => {
      const id = 'fc-' + k;
      const valeur = k === 'type' ? typeDe(c.format) : c[k];
      let input;
      if (genre === 'case') {
        const caseHtml = '<label class="fc-case"><input type="checkbox" id="' + id + '" data-k="' + k + '"' + (valeur ? ' checked' : '') + '> ' + esc(lib) + '</label>';
        return k === 'dnf' || k === 'date_approx' ? caseHtml : '<div class="fc-champ fc-bas">' + caseHtml + '</div>';
      }
      if (genre === 'fichier') {
        // Tracé GPX (Objectif, § 3.4, n° 28) : rangé à l'enregistrement de la course.
        return '<div class="fc-champ fc-large"><span class="fc-lib-seul">' + esc(lib) + '</span><div class="fc-gpx">' +
          '<button type="button" class="mrt-btn" data-fc="gpx-choisir">Importer un tracé</button>' +
          (valeur ? '<button type="button" class="mrt-btn is-danger" data-fc="gpx-supprimer">Supprimer le tracé</button>' : '') +
          '<input type="file" class="fc-gpx-fichier" accept=".gpx" hidden></div><div class="tr-choix-zone" hidden></div><p class="fc-erreur" id="fc-gpx-err" aria-live="polite"></p><div class="fc-trace" hidden></div></div>';
      }
      if (genre === 'choix') {
        const opts = k === 'type' ? references.types.map(t => [t.id, t.libelle])
          : k === 'role' ? ROLES
          : k === 'statut' ? STATUTS
          : k === 'categorie' ? CATEGORIES
          : sousDe(typeDe(c.format)).map(s => [s.id, s.libelle]);
        const vide = DEFAUT[k] ? '' : '<option value="">—</option>';
        const courant = (k === 'role' && valeur === 'objectif_intermediaire' ? 'objectif' : valeur) || DEFAUT[k] || '';
        // Le rôle se donne dans Mon plan seulement (Préparation, § 5.1) : affiché sans choix ; vide, « Hors plan ».
        if (k === 'role') input = '<input type="hidden" id="' + id + '" data-k="' + k + '" value="' + esc(courant) + '"><p class="fc-fixe">' + ((ROLES.find(o => o[0] === courant) || [])[1] || 'Hors plan') + ' · <a class="mrt-lien" href="preparation.html">réglé dans Mon plan</a></p>';
        else input = '<select class="mrt-champ" id="' + id + '" data-k="' + k + '">' + vide + opts.map(o => '<option value="' + esc(o[0]) + '"' + (o[0] === courant ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
      } else if (genre === 'objectif') {
        const o = decouperObjectif(valeur), avec = o.type === 'sub' || o.type === 'temps';
        input = '<div class="fc-objectif"><select class="mrt-champ" id="fc-objectif_type" data-k="objectif_type" aria-label="Type d\'objectif">' +
          OBJECTIFS.map(([v, l]) => '<option value="' + v + '"' + (v === o.type ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>' +
          '<input class="mrt-champ" type="text" id="' + id + '" data-k="' + k + '" value="' + esc(o.val) + '" ' + window.mrtFormat.ATTR_DUREE + ' aria-label="Durée de l\'objectif"' +
          (avec ? '' : ' hidden') + '></div>';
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
          (LONGUEURS[k] ? '<p class="fc-compte" data-compte="' + k + '"></p>' : '');
      } else {
        const v = genre === 'duree' ? fmtDuree(valeur) : genre === 'allure' ? fmtAllure(valeur)
          : genre === 'heure' ? (valeur ? String(valeur).slice(0, 5) : '')
          : genre === 'date' && venir && c.date_approx && valeur ? String(valeur).slice(0, 7)
          : genre === 'dateLibre' && c.ouverture_approx && valeur ? String(valeur).slice(0, 7)
          : genre === 'kms' ? fmtKms(valeur)
          : valeur == null ? '' : genre === 'nombre' ? String(valeur).replace('.', ',') : String(valeur);
        const type = genre === 'date' ? (venir && c.date_approx ? 'month' : 'date') : genre === 'dateLibre' ? (c.ouverture_approx ? 'month' : 'date') : 'text';
        const saisie = genre === 'duree' ? ' ' + window.mrtFormat.ATTR_DUREE : genre === 'nombre' || genre === 'kms' ? ' inputmode="decimal"' : genre === 'entier' ? ' inputmode="numeric"' : genre === 'url' ? ' inputmode="url"' : '';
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
      const classes = 'fc-champ' + (k === 'distance' ? ' fc-seul' : '') + (['place', 'effectif', 'place_sexe', 'effectif_sexe'].includes(k) ? ' fc-moitie' : ['categorie', 'place_categorie', 'effectif_categorie'].includes(k) ? ' fc-tiers' : '') + (['long', 'url', 'objectif', 'groupe'].includes(genre) ? ' fc-large' : '') + (k === 'logistique' ? ' fc-sanslib' : '');
      const attrs = genre === 'groupe' ? ' data-champ="groupe_options"' + (c.statut === 'option' ? '' : ' hidden') : '';
      const html = '<div class="' + classes + '"' + attrs + '><label for="' + (k === 'objectif' ? 'fc-objectif_type' : id) + '">' + esc(lib) + (oblig ? ' <span class="fc-oblig" aria-hidden="true">*</span>' : '') + '</label>' + input + '<p class="fc-erreur" id="' + id + '-err" aria-live="polite"></p></div>';
      if (genre === 'kms') return html + '<div class="fc-ravitos fc-large" hidden></div>';
      return jourInconnu ? '<div class="fc-ligne-date">' + html + jourInconnu + '</div>' : ouverture ? '<div class="fc-ligne-ouv">' + html + ouverture + '</div>' : ligneRes ? '<div class="fc-ligne-res">' + html + ligneRes + '</div>' : html;
    };
    // Blocs ouverts : les mêmes pour une course nouvelle ou existante, les titres des autres restent visibles d'un coup d'œil :
    // à venir, Course et Place dans le plan ; courue, Course et Résultat. Un champ en erreur ouvre son bloc.
    // Bloc visé (crayon de la page d'une course : la zone qu'on regardait) : ouvert, et la fiche s'y place.
    const vise = window.mrtBlocVise || (marquer ? 'resultat' : null); window.mrtBlocVise = null; // « Marquer comme courue » : la fiche s'ouvre sur le Résultat
    const ouvert = b => b === 'course' || b === (venir ? (ajout ? '' : 'plan') : 'resultat') || b === vise;
    // Champs d'un bloc ; à l'ajout, le bloc Course garde les essentiels et range le reste sous « Plus de détails » (replié).
    const ESSENTIELS = ['course', 'parcours', 'date', 'type', 'format', 'distance', 'dplus'];
    const champsBloc = b => {
      const liste = CHAMPS.filter(f => f[3] === b && !['date_approx', 'ouverture_heure', 'ouverture_approx', 'dnf', 'allure'].includes(f[0]));
      if (!(ajout && b === 'course')) return liste.map(champ).join('');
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
    const racine = document.createElement('div');
    racine.className = 'fc-fiche';
    racine.innerHTML =
      '<form novalidate>' +
        // Modèle de la fenêtre d'une séance (design, § 6) : la croix en haut (fermer sans enregistrer, avec « Fermer sans
        // modifications ? » après une saisie), « Enregistrer » collé en bas, seul bouton qui range la course.
        '<div class="pc-barre fc-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-fc="annuler" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
        // Le mode, en libellé (capitales discrètes), comme le rôle et l'étape en consultation.
        '<p class="fc-libelle" id="fc-titre">' + titreForm + '</p>' +
        '<p class="fc-msg" aria-live="polite"></p>' +
        (existe || marquer ? '' : REMPLIR) +
        BLOCS.map(([b, titre]) =>
          '<section class="fc-bloc">' +
            (ajout && b === 'course' ? '' : '<button type="button" class="fc-bloc-titre" data-bloc="' + b + '" aria-expanded="' + ouvert(b) + '">' + CHEVRON + titre + '</button>') +
            '<div class="fc-grille' + (b === 'resultat' ? ' fc-grille-3' : '') + '"' + (ouvert(b) ? '' : ' hidden') + '>' +
              (b === 'preparation' && preparation ? '<div class="fc-prep fc-large"></div>' : '') + (b === 'logistique' && window.mrtLogistique ? '<div class="fc-logistique fc-large"></div>' : '') + champsBloc(b) + '</div>' +
          '</section>').join('') +
        // « Supprimer la course » : seul en bas, loin d'« Enregistrer », comme « Supprimer la séance » (design, § 11).
        (existe && !marquer ? '<div class="fc-bas-actions"><button type="button" class="mrt-btn is-danger" data-fc="supprimer">' + POUBELLE + 'Supprimer la course</button></div>' : '') +
        '<div class="mc-pied"><button type="submit" class="mrt-btn is-principal fc-plein">Enregistrer</button></div>' +
      '</form>';
    hote.replaceChildren(racine);
    if (seule) {
      document.body.appendChild(voile);
      document.documentElement.classList.add('mc-ouvert');
    }
    const $ = s => racine.querySelector(s);
    const val = k => racine.querySelector('[data-k="' + k + '"]');
    const avant = document.activeElement;
    val('course').focus({ preventScroll: true });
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
    if (vise) { const t = racine.querySelector('.fc-bloc-titre[data-bloc="' + vise + '"]'); if (t) requestAnimationFrame(() => t.scrollIntoView({ block: 'start' })); }

    // Fin : la feuille à elle seule se ferme ; la feuille d'une course reprend la main (fin).
    let finie = false;
    function terminer(r, id) {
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
      if (fin) fin(r, id);
    }
    // « Annuler » : rien n'est rangé ; une saisie en cours demande d'abord confirmation.
    let depart = '';
    const etat = () => JSON.stringify([...racine.querySelectorAll('[data-k], [data-rv]')].map(e => (e.type === 'checkbox' ? e.checked : e.value))) +
      (gpx.fichier ? 'gpx:' + gpx.fichier.name : gpx.supprimer ? 'gpx:-' : '');
    // Confirmation du site (en-tete.js, mrtConfirmer), comme toutes les questions.
    async function annuler() {
      if (etat() !== depart && !(await window.mrtConfirmer(window.mrtAbandon))) return;
      terminer('annule');
    }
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
      if (!entree) return;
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
    const gpx = { fichier: null, texte: null, supprimer: false };
    // Carte et profil (n° 86) : le tracé rangé, ou celui qu'on vient de choisir ; les ravitaillements suivent la saisie.
    let surTrace = null, lieux = null;
    const ravitosSaisis = () => {
      const l = val('ravitaillements_km') ? parseKms(val('ravitaillements_km').value) : null;
      return Number.isNaN(l) ? {} : { ravitaillements_km: l || [], ravitaillements_details: lieux ? lieux(l) : c.ravitaillements_details };
    };
    function tracer() {
      const hote = $('.fc-trace');
      surTrace = null;
      hote.innerHTML = '';
      hote.hidden = !(gpx.texte || (c.gpx && !gpx.supprimer));
      if (hote.hidden) return;
      const zone = hote.appendChild(Object.assign(document.createElement('div'), { className: 'tr-zone' }));
      window.mrtTrace.dessiner(zone, Object.assign({}, c, ravitosSaisis()), lu => { if (zone.isConnected) { surTrace = lu; lu.ravitos(ravitosSaisis()); } }, { texte: gpx.texte, telecharger: false });
    }
    const gpxZone = $('.fc-gpx');
    // Le tracé rangé n'est lu que quand sa place arrive à l'écran (le bloc Parcours est souvent replié).
    if (gpxZone && c.gpx && window.mrtTrace) {
      const hote = $('.fc-trace'), vu = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { vu.disconnect(); if (!gpx.texte && !gpx.supprimer) tracer(); } });
      hote.innerHTML = '<p class="tr-attente">Chargement du tracé…</p>';
      hote.hidden = false;
      vu.observe(hote);
    }
    if (gpxZone) {
      const entree = $('.fc-gpx-fichier'), err = $('#fc-gpx-err');
      entree.addEventListener('change', async () => {
        const f = entree.files[0];
        entree.value = '';
        if (!f) return;
        const v = await window.mrtTrace.verifier(f);
        err.textContent = v.erreur || '';
        if (v.erreur) return;
        // Plusieurs tracés dans le fichier : on garde celui de la course.
        const zone = $('.tr-choix-zone');
        const choisi = v.pistes.length > 1 ? await window.mrtTrace.choisir(zone, v.pistes, parseNombre(val('distance').value)) : v.pistes[0];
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
      });
    }

    // ----- Plan de préparation (mode à venir) -----
    // Tiré de la date, du format, du rôle et du statut saisis ; les phases se règlent ensuite dans Mon plan (design § 12).
    const P = window.mrtPreparation;
    const avecPlan = () => !!preparation && !!P && ['confirmee', 'option'].includes(val('statut').value);
    function virtuelle() {
      const fmt = val('format').value, s = references.sous.find(x => x.id === fmt);
      const prepaFormat = s && s.prepa_semaines != null ? s.prepa_semaines : null;
      // Date approximative : le plan vise le début du mois.
      const d = val('date').value, date = val('date_approx').checked ? (/^\d{4}-\d{2}$/.test(d) ? d + '-01' : '') : d;
      const n = k => { const x = P.nombre(val(k).value); return Number.isNaN(x) ? null : x; };
      return { id: c.id, course: val('course').value.trim() || 'nouvelle course', date, format: fmt, statut: val('statut').value, etat: 'a_venir',
        role: val('role').value || null, type: val('type').value, distance: n('distance'), dplus: n('dplus'),
        prepaFormat, prepaSemaines: c.prepa_semaines != null ? c.prepa_semaines : prepaFormat };
    }
    // Phases réglées à la main : rangées par semaine du calendrier, avec la date de course sur laquelle elles ont été réglées (base).
    // La date change : elles suivent la course (même numéro de semaine du plan). Date approximative décochée : le plan se
    // recalcule selon les règles, sur la date précise (phases réglées à la main oubliées).
    let base = existe && preparation && P ? { modifs: P.modifsDe(preparation.semaines, c.id), date: c.date, approx: !!c.date_approx } : { modifs: new Map(), date: '', approx: false };
    const remise = () => base.approx && !val('date_approx').checked;
    function modifs() {
      const a = virtuelle().date;
      if (remise()) return new Map();
      if (!base.date || !a || base.date === a) return new Map(base.modifs);
      const j = Math.round((Date.parse(P.lundiDe(a)) - Date.parse(P.lundiDe(base.date))) / 864e5);
      return new Map([...base.modifs].map(([l, ph]) => [P.addDays(l, j), ph]));
    }
    function majPrep() {
      const z = $('.fc-prep');
      if (!z) return;
      if (!avecPlan()) { z.innerHTML = ''; return; }
      const v = virtuelle(), note = t => '<p class="fc-prep-note">' + t + '</p>';
      const attente = !v.date || !v.format ? 'Choisis d\'abord la date et le format.' : '';
      // Sa place dans la saison, avec les autres courses (celles de la page) et les phases réglées, comme la page de la course.
      const ctxPlan = { courses: (preparation.courses || []).filter(x => x.id !== v.id).concat([v]), semaines: [...modifs()].map(([lundi, phase]) => ({ course: v.id, lundi, phase }))
        .concat((preparation.semaines || []).filter(x => x.course !== v.id)) };
      z.innerHTML = attente ? note(attente)
        : P.placeHtml(ctxPlan, v) + (val('date_approx').checked ? note(APPROX) : '') + note('Les phases se règlent dans Mon plan, une fois la course enregistrée.');
    }
    if (preparation) {
      racine.addEventListener('change', e => { if (['date', 'date_approx', 'type', 'format', 'distance', 'dplus', 'statut', 'role'].includes(e.target.dataset.k)) majPrep(); });
      majPrep();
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
    val('type').addEventListener('change', () => { remplirSous(''); proposerTrail(); });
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
      const inscrit = () => { val('dossard').disabled = !val('inscrit').checked; };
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
    // Lieu et services des ravitaillements (F58) ; cachés tant que la base n'a pas la colonne (évolution 070).
    lieux = val('ravitaillements_km') && window.mrtLectureParcours && (!existe || 'ravitaillements_details' in c)
      ? lieuxRavitos($('.fc-ravitos'), val('ravitaillements_km'), c.ravitaillements_details) : null;
    if (val('ravitaillements_km')) val('ravitaillements_km').addEventListener('input', () => { if (surTrace) surTrace.ravitos(ravitosSaisis()); });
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
      if (texte) {
        const bloc = val(k).closest('.fc-grille');
        if (bloc.hidden) { bloc.hidden = false; bloc.previousElementSibling.setAttribute('aria-expanded', 'true'); }
      }
      return !texte;
    }

    // Lit et contrôle le formulaire ; rend les champs à enregistrer, ou null.
    function lire() {
      const out = {};
      let ok = true;
      const statut = venir ? val('statut').value : null;
      const approx = venir && val('date_approx').checked;
      const approxO = venir && val('ouverture_approx').checked;
      for (const [k, lib, genre, , oblig0] of CHAMPS) {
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
        } else if (genre === 'kms') {
          v = parseKms(el.value);
          const dist = parseNombre(val('distance').value);
          if (Number.isNaN(v)) { msg = 'Indique les km séparés par des virgules.'; v = null; }
          else if (v && v.some((x, i) => x <= 0 || (dist > 0 && x >= dist) || (i && x <= v[i - 1]))) { msg = 'Des km dans l\'ordre, entre le départ et l\'arrivée.'; v = null; }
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
      if (lieux) { const l = lieux(out.ravitaillements_km); if (existe || l) out.ravitaillements_details = l; }
      if (venir && !out.ouverture_inscriptions) { out.ouverture_approx = false; out.ouverture_heure = null; } // sans date d'ouverture, ni mois seul ni heure
      if (venir && !out.inscrit) out.dossard = null; // un numéro de dossard suppose d'être inscrit
      if (!venir) {
        if (out.dnf) { out.temps = null; out.allure = null; }
        VITESSES.forEach(([a, v]) => { out[v] = out[a] ? Math.round(360000 / out[a]) / 100 : null; });
      }
      return ok ? out : null;
    }

    racine.addEventListener('click', async e => {
      const bloc = e.target.closest('[data-bloc]');
      if (bloc) {
        const grille = bloc.nextElementSibling;
        grille.hidden = !grille.hidden;
        bloc.setAttribute('aria-expanded', String(!grille.hidden));
        return;
      }
      const act = e.target.closest('[data-fc]');
      if (!act) return;
      const a = act.dataset.fc;
      if (a === 'annuler') annuler();
      if (a === 'gpx-choisir') $('.fc-gpx-fichier').click();
      if (a === 'gpx-supprimer') {
        gpx.fichier = null; gpx.texte = null; gpx.supprimer = true;
        tracer();
        act.hidden = true;
        $('#fc-gpx-err').textContent = '';
      }
      if (a === 'supprimer') {
        if (!(await window.mrtConfirmer({ texte: 'Supprimer cette course ? Cette action est définitive.', action: 'Supprimer', danger: true }))) return;
        act.disabled = true;
        const { error } = await window.mrtSupabase.from('courses').delete().eq('id', c.id);
        if (error) { $('.fc-msg').textContent = 'Suppression impossible pour l\'instant.'; act.disabled = false; return; }
        terminer('supprime', c.id);
        if (apres) apres({ supprimee: c.id });
      }
    });

    $('form').addEventListener('submit', async e => {
      e.preventDefault();
      const champs = lire();
      if (!champs) {
        $('.fc-msg').textContent = 'Corrige les champs signalés.';
        const faux = $('[aria-invalid="true"]');
        if (faux) faux.scrollIntoView({ block: 'center' });
        return;
      }
      if (lg) {
        const manque = lg.valider();
        if (manque) { $('.fc-msg').textContent = manque; return; }
      }
      if (marquer) champs.etat = 'courue';
      // Lieu changé : ses coordonnées (carte, distances, météo) seront recherchées d'après le nouveau lieu.
      if (existe && 'lieu' in champs && (champs.lieu || '') !== (c.lieu || '')) { champs.latitude = null; champs.longitude = null; }
      const btn = $('.fc-plein');
      btn.disabled = true;
      $('.fc-msg').textContent = 'Enregistrement…';
      // Plan réglé dans la fenêtre : durée avec la course (vide si c'est celle du format), phases modifiées à part.
      // Sans réglage : phases décalées avec la date, ou remises aux règles quand la date approximative devient précise.
      let lignes = null, id = c.id;
      // Nouvelle course : son identifiant est choisi ici, pour l'ouvrir aussitôt enregistrée.
      if (!existe) champs.id = id = crypto.randomUUID();
      if (preparation && P) {
        const v = virtuelle(), m = modifs();
        if (existe && (remise() || (base.modifs.size && v.date && v.date !== base.date))) {
          lignes = [...m].map(([lundi, phase]) => ({ course: id, lundi, phase }));
        }
      }
      const ranger = () => { const db = window.mrtSupabase.from('courses'); return existe ? db.update(champs).eq('id', c.id) : db.insert(Object.assign(venir ? { etat: 'a_venir' } : { statut: 'confirmee', etat: 'courue' }, champs)); };
      let { error } = await ranger(), sansLieux = false;
      // Évolution 070 pas encore passée : la course est rangée sans les lieux des ravitaillements.
      if (error && error.code === 'PGRST204' && 'ravitaillements_details' in champs) { delete champs.ravitaillements_details; ({ error } = await ranger()); sansLieux = !error; }
      if (error) { $('.fc-msg').textContent = 'Enregistrement impossible pour l\'instant.'; btn.disabled = false; console.warn(error); return; }
      if (sansLieux) await window.mrtConfirmer({ texte: 'Course enregistrée, mais pas les lieux des ravitaillements : la base n\'est pas à jour (une évolution SQL reste à passer).', action: 'Fermer', seul: true });
      if (lignes && id) {
        const sb = window.mrtSupabase;
        let r = existe ? await sb.from('plan_semaines').delete().eq('course', id) : {};
        if (!r.error && lignes.length) r = await sb.from('plan_semaines').insert(lignes);
        if (r.error) { console.warn(r.error); await window.mrtConfirmer({ texte: 'Course enregistrée, mais pas les phases du plan : réessaie depuis Mon plan.', action: 'Fermer', seul: true }); }
      }
      if ((gpx.fichier || (gpx.supprimer && c.gpx)) && window.mrtTrace) {
        const cc = Object.assign({}, c, { id });
        const err = gpx.fichier ? await window.mrtTrace.ranger(cc, gpx.texte, { chiffres: false }) : await window.mrtTrace.retirer(cc);
        if (err) await window.mrtConfirmer({ texte: 'Course enregistrée, mais pas le tracé : ' + err, action: 'Fermer', seul: true });
      }
      if (lg && !(await lg.enregistrer(id))) await window.mrtConfirmer({ texte: 'Course enregistrée, mais pas toute la logistique : réessaie dans un moment.', action: 'Fermer', seul: true });
      terminer('enregistre', id);
      if (apres) await apres();
      // Nouvelle course à venir, ajoutée depuis sa propre feuille : sa consultation, si elle est sur la feuille de route.
      if (seule && !existe && venir && window.mrtOuvrirCourse) { await sortie; window.mrtOuvrirCourse(id, '', { siPresente: true }); }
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
        msg.textContent = RP_MSG.attente;
        const corps = { texte: texte.value.slice(0, RP_MAX), aujourdhui: today(), types: references.types.map(t => ({ id: t.id, libelle: t.libelle })),
          formats: references.sous.map(x => ({ id: x.id, libelle: x.libelle, type: x.type })) };
        let data = null, code = null, panne = false;
        try {
          const r = await window.mrtSupabase.functions.invoke('lire-page-course', { body: corps });
          data = r.data;
          if (r.error) { panne = true; try { code = (await r.error.context.json()).code; } catch (e) { /* réponse sans corps lisible */ } if (code !== 'reserve' && code !== 'plafond') console.warn(r.error); }
        } catch (e) { panne = true; console.warn(e); }
        if (panne) { msg.textContent = code === 'reserve' ? RP_MSG.reserve : code === 'plafond' ? RP_MSG.plafond : RP_MSG.panne; btn.disabled = !texte.value.trim(); return; }
        const liste = (data && Array.isArray(data.parcours) ? data.parcours : []).filter(p => p && typeof p === 'object');
        if (liste.length <= 1) { appliquer(liste[0] || {}); return; }
        // Plusieurs parcours : un bouton par parcours (nom, distance, D+ s'ils sont connus).
        q('.fc-rp-liste').innerHTML = liste.map((p, i) => {
          const km = parseNombre(p.distance), dp = parseNombre(p.dplus);
          const lib = [p.parcours || p.course || 'Parcours ' + (i + 1), km > 0 ? String(km).replace('.', ',') + ' km' : '', dp > 0 ? milliers(Math.round(dp)) + ' m D+' : ''].filter(Boolean).join(' · ');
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

  // Pour les contrôles : lecture des durées, de l'heure et de l'objectif.
  window.mrtFicheCourse.parseDuree = parseDuree;
  window.mrtFicheCourse.parseHeure = parseHeure;
  window.mrtFicheCourse.parseObjectif = parseObjectif;
})();
