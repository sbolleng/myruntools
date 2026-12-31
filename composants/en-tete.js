// ===== Socle : thème, en-tête, menu et rechargement automatique =====
//
// renderEnTete(config) place l'en-tête et le menu en haut de la page, décrits
// par docs/specification-generale.md (§ 4 et 5) et docs/design.md.
//
// config :
//   theme      'bleu-orange' | 'vert-rose' | 'violet-turquoise'
//   objectif   { nom, distance (km), dplus (m, si connu), date
//                ('AAAA-MM-JJ', ou 'AAAA-MM' si le jour est inconnu), cible (texte libre) }
//   saison     courses du profil de la saison (spécification générale, § 4) : [{ nom, date 'AAAA-MM-JJ' (au 1er du mois
//                si approx), approx, effort (km-effort, ou null), objectif (rôle Objectif), cap }], dans l'ordre des dates
//   modules    [{ nom, page }] dans l'ordre du menu ; page absente = pas encore construit
//   ajouterModules  un module à cocher manque au menu : « Ajouter des modules » en bas du menu du téléphone
//   courant    page ouverte, pour mettre son onglet en avant
//   maintenant date du jour imposée (contrôles) ; sinon l'heure réelle
//   racine     préfixe des liens, pour une page rangée dans un sous-dossier
//   partage    site partagé en lecture seule : pas d'engrenage
//   sansEnTete une barre fine à la place de l'en-tête : « Cap sur … » et l'engrenage (pages autres qu'Accueil et Objectif)
(function () {
  // iPhone et iPad : pas de zoom automatique sur un champ touché (Safari garde ensuite la page agrandie,
  // formulaire coupé). Safari ignore maximum-scale pour le zoom à deux doigts, qui reste possible.
  if (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    const vp = document.querySelector('meta[name="viewport"]');
    if (vp && !/maximum-scale/.test(vp.content)) vp.content += ', maximum-scale=1';
  }
  const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  // Thèmes : seules les couleurs changent ; le premier sert par défaut. « auto » : blanc-orange ou noir-orange,
  // selon le réglage clair ou sombre de l'appareil, et il suit ce réglage s'il change pendant la visite.
  const THEMES = ['bleu-orange', 'vert-rose', 'violet-turquoise', 'blanc-orange', 'noir-orange'];
  const sombre = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let choisi = null;
  const DAY = 86400000;
  const pad = n => String(n).padStart(2, '0');
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });

  // ===== Formats communs (design, § 3) : une date, une heure, une durée s'écrivent pareil sur tout le site =====
  //   mrtFormat.date('2027-03-07')                « 7 mars 2027 » ; { semaine: true } « dim. 7 mars 2027 » ; { annee: false } « 7 mars » ;
  //                                               { long: true } mois en toutes lettres ; 'AAAA-MM' (mois seul) : « mars 2027 »
  //   mrtFormat.jour(1)                           « 1er » (le premier du mois, partout)
  //   mrtFormat.heure('07:30:00')                 « 7 h 30 » ; « 9 h »
  //   mrtFormat.semaine('2026-10-26', { annee })  « du 26 oct. au 1er nov. » ; annee : l'année de fin, si ce n'est pas l'année en cours
  //   mrtFormat.duree(6965), allure(330)          « 01:56:05 », « 5:30 /km »
  //   mrtFormat.ATTR_DUREE, masqueDuree('2857'), parseDuree('00:28:57')   saisie d'une durée : toujours hh:mm:ss (« 00:28:57 »)
  //   mrtFormat.nombre(2100)                      « 2 100 » (espace insécable ordinaire : l'espace fine d'Intl se voit à peine en Space Grotesk)
  const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const JOURS_COURT = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  const jourDuMois = n => (Number(n) === 1 ? '1er' : String(Number(n)));
  window.mrtFormat = {
    MOIS: MOIS_COURT, MOIS_LONG: MONTHS, JOURS: JOURS_COURT,
    jour: jourDuMois,
    date(iso, o) {
      o = o || {};
      const p = String(iso).split('-').map(Number);
      if (!p[2]) return MONTHS[p[1] - 1] + ' ' + p[0];
      return (o.semaine ? JOURS_COURT[new Date(p[0], p[1] - 1, p[2]).getDay()] + ' ' : '') + jourDuMois(p[2]) + ' ' + (o.long ? MONTHS : MOIS_COURT)[p[1] - 1] +
        (o.annee === false ? '' : ' ' + p[0]);
    },
    heure(h) { const p = String(h).split(':').map(Number); return p[0] + ' h' + (p[1] ? ' ' + pad(p[1]) : ''); },
    semaine(lundi, o) {
      const p = String(lundi).split('-').map(Number), a = new Date(p[0], p[1] - 1, p[2]), b = new Date(p[0], p[1] - 1, p[2] + 6);
      return 'du ' + jourDuMois(a.getDate()) + (a.getMonth() === b.getMonth() ? '' : ' ' + MOIS_COURT[a.getMonth()]) + ' au ' + jourDuMois(b.getDate()) + ' ' + MOIS_COURT[b.getMonth()] +
        (o && o.annee && b.getFullYear() !== new Date().getFullYear() ? ' ' + b.getFullYear() : '');
    },
    duree: s => pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60),
    // Durée saisie : un seul format, hh:mm:ss. Les champs portent ATTR_DUREE : on tape les chiffres seuls, ils se rangent par la droite
    // (2857 → 00:28:57) et les « : » s'ajoutent. parseDuree : secondes, null si vide, NaN si illisible.
    ATTR_DUREE: 'data-duree inputmode="numeric" autocomplete="off" placeholder="00:00:00"',
    masqueDuree(t) { const c = String(t == null ? '' : t).replace(/\D/g, '').slice(-6); return c ? c.padStart(6, '0').replace(/^(\d\d)(\d\d)(\d\d)$/, '$1:$2:$3') : ''; },
    parseDuree(t) {
      const v = String(t == null ? '' : t).trim();
      if (!v) return null;
      const m = v.match(/^(\d{2}):([0-5]\d):([0-5]\d)$/);
      return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : NaN;
    },
    allure: s => Math.floor(s / 60) + ':' + pad(s % 60) + ' /km',
    nombre: n => nf.format(Number(n)).replace(/ /g, ' ')
  };

  // Champs de durée (ATTR_DUREE) : le masque s'applique à la frappe, y compris sur les champs créés après coup.
  document.addEventListener('input', e => {
    const c = e.target;
    if (!c || !c.matches || !c.matches('input[data-duree]')) return;
    const v = window.mrtFormat.masqueDuree(c.value);
    if (v !== c.value) c.value = v;
  }, true);  // en capture : le masque passe avant les écouteurs des pages

  // ===== Date en trois champs (design, § 11) : Jour, Mois (liste), Année ; pour une date connue par cœur (date de naissance),
  // sans calendrier à faire défiler. html(nom, '1979-06-08') ; lire(conteneur, nom) : '1979-06-08', '' (tout vide) ou null (incomplète
  // ou impossible). Les trois champs s'appellent <nom>_j, <nom>_m et <nom>_a. o.annee : l'année donnée en exemple, pour une autre date
  // qu'une naissance (l'appareil ne propose alors pas de remplir l'anniversaire).
  window.mrtDateTrois = {
    html(nom, iso, o) {
      const auto = k => (o && o.annee ? 'off' : 'bday-' + k);
      const p = /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').map(Number) : [];
      const id = 'd3-' + nom + '-' + Math.random().toString(36).slice(2, 7);
      return '<div class="mrt-date3" role="group">' +
        '<label class="mrt-date3-j"><span>Jour</span><input class="mrt-champ" id="' + id + '" name="' + nom + '_j" inputmode="numeric" maxlength="2" autocomplete="' + auto('day') + '" placeholder="ex. 8" value="' + (p[2] || '') + '"></label>' +
        '<label class="mrt-date3-m"><span>Mois</span><select class="mrt-champ" name="' + nom + '_m" autocomplete="' + auto('month') + '"><option value="">—</option>' +
          MONTHS.map((m, i) => '<option value="' + (i + 1) + '"' + (p[1] === i + 1 ? ' selected' : '') + '>' + m + '</option>').join('') + '</select></label>' +
        '<label class="mrt-date3-a"><span>Année</span><input class="mrt-champ" name="' + nom + '_a" inputmode="numeric" maxlength="4" autocomplete="' + auto('year') + '" placeholder="ex. ' + ((o && o.annee) || 1985) + '" value="' + (p[0] || '') + '"></label></div>';
    },
    lire(el, nom) {
      const v = k => String((el.querySelector('[name="' + nom + '_' + k + '"]') || {}).value || '').trim();
      const j = v('j'), m = v('m'), a = v('a');
      if (!j && !m && !a) return '';
      if (!/^\d{1,2}$/.test(j) || !m || !/^\d{4}$/.test(a)) return null;
      const d = new Date(Number(a), Number(m) - 1, Number(j));
      if (d.getFullYear() !== Number(a) || d.getMonth() !== Number(m) - 1 || d.getDate() !== Number(j)) return null;
      return a + '-' + pad(Number(m)) + '-' + pad(Number(j));
    }
  };

  // ===== Icônes communes (design, § 11) : dessinées en trait fin, de la couleur du texte ; plus aucun caractère tapé (×, +, ‹ ›, ↑ ↓) =====
  const icone = d => '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  window.mrtIcone = {
    fermer: icone('M4 4l8 8M12 4l-8 8'),
    plus: icone('M8 3.5v9M3.5 8h9'),
    // « i » : bouton d'information (Mon plan, vers le Guide).
    info: icone('M8 7.2v4.3M8 4.7h.01'),
    moins: icone('M3.5 8h9'),
    gauche: icone('M10 3.5L5.5 8l4.5 4.5'),
    droite: icone('M6 3.5L10.5 8 6 12.5'),
    agrandir: icone('M3 6V3h3M13 6V3h-3M3 10v3h3M13 10v3h-3'),
    reduire: icone('M6 3v3H3M10 3v3h3M6 13v-3H3M10 13v-3h3'),
    // QR code : la carte de licence ou de PPS en plein écran (En un coup d'œil).
    qr: icone('M2.5 2.5h4v4h-4zM9.5 2.5h4v4h-4zM2.5 9.5h4v4h-4zM9.5 9.5v1.2M13.5 9.5h-1.6v1.8M13.5 13.5v-1M9.5 13.5h1.8'),
    // Œil ouvert (affiché) et œil barré (masqué) : bouton « Phases » du Calendrier.
    oeil: icone('M1.5 8C3 5 5.3 3.5 8 3.5S13 5 14.5 8C13 11 10.7 12.5 8 12.5S3 11 1.5 8zM8 6.3a1.7 1.7 0 1 1 0 3.4a1.7 1.7 0 1 1 0-3.4z'),
    oeilBarre: icone('M1.5 8C3 5 5.3 3.5 8 3.5S13 5 14.5 8C13 11 10.7 12.5 8 12.5S3 11 1.5 8zM3 13.5L13 2.5'),
    haut: icone('M8 12.5V3.5M4.5 7L8 3.5 11.5 7'),
    // Trois points : le rond « Autres actions » (Mon plan, Calendrier).
    points: '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="3.5" cy="8" r="1.3" fill="currentColor"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="12.5" cy="8" r="1.3" fill="currentColor"/></svg>',
    // Trois traits égaux : le menu du site sur téléphone, seul bouton Menu sans chevron (design, § 8 et 11).
    menu: icone('M2.5 4.5h11M2.5 8h11M2.5 11.5h11'),
    // Chevron d'un bouton Menu (design, § 11) : vers le bas, il tourne quand le menu est ouvert (classe mrt-ico-bas, en-tete.css).
    chevronBas: icone('M4 6l4 4 4-4').replace('class="mrt-ico"', 'class="mrt-ico mrt-ico-bas"'),
    // Deux flèches en cercle : refaire avec l'IA (mrtBoutonIA).
    refaire: icone('M13.3 7.3a5.3 5.3 0 0 0-9.5-3.3L2.7 5.3M2.7 2.3v3h3M2.7 8.7a5.3 5.3 0 0 0 9.5 3.3l1.1-1.3M13.3 13.7v-3h-3'),
    // Chrono : ouvrir le mode course.
    chrono: icone('M8 4a5 5 0 1 1 0 10a5 5 0 1 1 0-10zM8 9V6.6M6.5 1.7h3M8 1.7V4M12.4 4.6l.9-.9'),
    // Crayon : modifier une course (page d'une course, Palmarès).
    crayon: icone('M11.3 1.9l2.8 2.8-8.6 8.6-3.4.6.6-3.4z'),
    // Poubelle : le bouton Danger, « Supprimer … » (design, § 11).
    poubelle: icone('M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5'),
    // Le coureur du logo (design, § 4 et 8), de la couleur du texte : le nom de l'application dans l'en-tête, début de la barre fine ; ordinateur seulement.
    coureur: '<svg class="mrt-coureur" viewBox="0 0 100 100" aria-hidden="true"><path d="M75.2 0.5C71.2 1.3 69.1 4.3 69.5 8.6C69.8 11.1 69.7 11.4 68.9 11.9C67.6 12.8 65.9 12.6 63.1 11.4C60.7 10.3 60.3 10.2 57.5 10.1C55.6 10 54.6 9.8 53 9.4C51.9 9.2 50.6 8.8 50.1 8.7C48.6 8.4 42.5 8.4 41.4 8.8C39.8 9.4 36.8 11.8 32.7 15.9C29.3 19.4 28.7 19.9 26.2 21.2C22.1 23.5 21.6 25 23.8 28.4C25.2 30.4 25.7 30.7 26.9 30C27.4 29.7 27.5 29.6 28.1 29.8C29.6 30.3 31.6 27.7 31.9 24.6C32 23.1 33.1 22.3 39.1 19C40.5 18.2 42.2 17.2 43 16.7C44.5 15.7 44.5 15.7 45 16C46.5 16.6 48.4 17.3 51.3 18C53.9 18.7 56.4 19.6 56.2 19.9C56.2 19.9 55.5 19.8 54.6 19.7C52.8 19.4 53 19.2 51.7 22.2C48.8 29 46.6 32.7 44.3 34.8C38.1 40.4 37.1 42.2 37 47.3C37 49.9 37.2 49.5 34.6 52.9C32.6 55.6 31.2 57.8 29 61.3C27.3 64.1 26.9 64.5 23.5 66.1C19.2 68.2 18.1 69.1 14.3 73.6C9.2 79.5 7.9 80.6 5.6 80.8C0.4 81.3 -0.7 82.8 1 87.3C1.4 88.5 1.7 89.5 1.8 90.5C1.9 91.3 2 92.6 2.1 93.3C2.5 96.5 5.2 98.9 8.6 98.9C11.5 98.9 12.1 97.1 10 94.7C9 93.5 9.1 92.7 10.7 89.2C10.8 89 11.1 88.2 11.3 87.5C11.9 85.8 12 85.7 14.5 83.5C19.5 79.1 24.2 75.9 30.6 72.8C32.2 71.9 32.8 71.6 34.1 70.3C35.7 68.9 38.1 66.9 40.9 64.8C43.5 62.8 48.9 57.1 48.5 56.8C48.4 56.8 47.9 56.6 47.3 56.4C44.5 55.4 42 53.6 40.8 51.6C40.4 50.9 40.6 50.9 41.5 51.8C44.3 54.4 48.7 56.1 56.1 57.4C58.5 57.8 59.8 58 62.4 58.5C63 58.6 63 58.6 61.9 59.2C59.5 60.5 58.1 62.2 56 66.3C54.8 68.7 54.4 69.3 52.9 71.3C51.1 73.6 50.1 74.5 48 75.5C45.8 76.5 44.6 77.5 43.9 79C43 80.7 43.2 81 46.3 84.1C47.7 85.5 49.5 87.3 50.3 88.2C53.3 91.3 57.6 92.5 59.6 90.7C60.4 89.9 60 88.7 58.3 86.9C56.7 85.2 56.3 84.2 55.6 79.4C55.4 78.1 55.4 78.1 56.3 77.1C58.4 74.7 63 70.6 69.8 65.2C74.7 61.3 76.3 57.9 74.6 55C72.9 52.2 68 48.3 62.7 45.5C58.4 43.2 58.6 43.4 59.4 42.4C59.7 42 60.4 41.2 61 40.4C62.6 38.3 63.8 37.2 66.7 35C69.7 32.8 71.6 31 72.2 29.8C72.8 28.9 72.8 28.9 72.9 29.1C72.9 29.1 72.8 29.5 72.7 29.9C72.1 31.5 73.2 33.3 76.9 37.1C82.3 42.6 83.1 42.3 92.8 31.3C93.7 30.3 95.6 28.4 97.3 26.9C100.1 24.3 100.3 23.5 98.7 21.1C96.6 17.9 96.1 17.7 94.3 19.4C93.7 20 93.7 20 93.4 19.7C92 18.5 90.6 21.1 90.8 24.3C90.9 26 90.3 26.6 84.8 30.2C82.2 31.9 82.3 31.9 82.3 31.5C82.3 30.8 81.2 28.7 79.8 26.8C79.1 25.8 78.9 25.5 78.6 24.1C78.2 22.2 77.7 21.4 76.4 20C74.9 18.4 75.5 17.8 77.8 18.5C79.9 19.2 80.7 18.9 81.5 17.3C82.4 15.3 82.7 14.9 83.2 14.7C84.2 14.5 84.3 14.1 83.8 12.2C83.6 11.1 83.6 11 83.8 10.2C84 9.6 84.1 8.8 84.1 7.9C84.1 6.6 84.1 6.5 84.6 6C86.5 3.9 79.3 -0.3 75.2 0.5" fill="currentColor"/></svg>',
    // Repère d'une course dans la frise de Mon plan : triangle plein.
    repere: '<svg class="mrt-ico mrt-repere" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5l5 9H3z" fill="currentColor"/></svg>',
    bas: icone('M8 3.5v9M4.5 9L8 12.5 11.5 9'),
    // Avis sur une course (Mon plan) : conseillée, possible, déconseillée.
    valide: icone('M3.5 8.5l3 3 6-7'),
    attention: icone('M8 2.5L14 13H2zM8 6.5v3M8 11.2v.1'),
    interdit: icone('M8 2.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11zM4.2 4.2l7.6 7.6'),
    // En-tête de colonne triable (mrt-tri) : deux triangles ; celui du sens choisi s'allume.
    tri: '<svg class="mrt-tri-ico" viewBox="0 0 10 14" aria-hidden="true"><path class="mrt-tri-haut" d="M5 1l4 5H1z"/><path class="mrt-tri-bas" d="M5 13L1 8h8z"/></svg>',
    // Chevron des titres repliables : tourné vers la droite quand c'est replié (mrt-chev, en-tete.css).
    chevron: '<svg class="mrt-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  // Repère de l'IA (design, § 1 et 11) : « IA » en Accent, sur tout ce qui la fait travailler (bouton ou attente), et sur rien d'autre.
  const REPERE_IA = 'l\'<span class="mrt-ia-mot">IA</span>';
  // Bouton qui la lance : « Proposer une stratégie avec l'IA » ; attr : ses attributs. Un secondaire ; opts.principal : l'action qui conclut l'écran ;
  // opts.refaire : les deux flèches, pour un contenu qui existe déjà.
  // Rappel de l'utilisation sous le bouton (utilisation-ia.js) : posé juste après, une fois le bouton dans la page.
  window.mrtBoutonIA = (verbe, attr, opts) => (window.mrtUtilisationIA && window.mrtUtilisationIA.surBouton(), '') + '<button type="button" class="mrt-btn' + (opts && opts.principal ? ' is-principal' : '') + ' mrt-ia" ' + attr + '>' + (opts && opts.refaire ? window.mrtIcone.refaire : '') +
    '<span>' + verbe + ' avec ' + REPERE_IA + '</span></button>';
  // Page vide (design, § 1) : une phrase et le bouton qui la remplit, dans un cadre ; ni titre ni barre d'outils au-dessus.
  window.mrtVide = (phrase, bouton) => '<div class="mrt-cadre mrt-vide"><p>' + phrase + '</p>' + (bouton || '') + '</div>';
  // Attente (design, § 1) : trois traits qui s'allument l'un après l'autre, la seule animation de chargement du site (figés si l'appareil demande
  // moins d'animations). Trois formes :
  //   mrtPatience(texte)            les traits seuls, à droite d'un titre ou d'un bouton ; le texte pour les lecteurs d'écran
  //   mrtPatience(texte, 'ligne')   dans une ligne de message : la phrase, puis les traits à sa droite
  //   mrtPatience(texte, 'bloc')    à la place d'un contenu : plus grands, centrés, la phrase dessous
  // « l'IA » dans la phrase porte son repère.
  window.mrtPatience = (texte, forme) => {
    const t = String(texte).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/l'IA(?![\wÀ-ÿ])/g, REPERE_IA), trois = '<span class="mrt-trait"></span>'.repeat(3), traits = '<span class="mrt-patience" aria-hidden="true">' + trois + '</span>';
    return forme === 'bloc' ? '<div class="mrt-patience-bloc" role="status">' + traits + '<p>' + t + '</p></div>'
      : forme === 'ligne' ? '<span class="mrt-patience-ligne" role="status">' + t + '\u00a0' + traits + '</span>'
      : '<span class="mrt-patience" role="status">' + trois + '<span class="mrt-sr">' + t + '</span></span>';
  };
  // Arrivée sur le site (tout est masqué, session.js) : l'attente au milieu de l'écran. Elle ne se montre qu'après 0,4 s (feuille de style) : un site
  // qui s'ouvre vite s'en passe ; mrtAfficher la retire. Jamais d'une page à l'autre : l'en-tête et le menu y sont dessinés aussitôt.
  const contenu = document.querySelector('main');
  if (contenu && document.documentElement.classList.contains('mrt-attente')) {
    const o = document.createElement('div');
    o.className = 'mrt-ouverture';
    o.innerHTML = window.mrtPatience('Chargement…', 'bloc');
    contenu.before(o);
  }
  // Plein écran (ordinateur) : un rond à mettre dans une zone qui porte data-plein-cible ; la zone prend tout l'écran, Échap ou le même rond en sort.
  // Le rond est redessiné avec sa zone : il se met dans l'état du moment. Absent sans plein écran (téléphone, navigateur sans la fonction : css).
  const pleinOn = () => !!document.fullscreenElement;
  window.mrtPleinEcran = {
    bouton: () => !document.fullscreenEnabled ? '' : '<button type="button" class="mrt-rond mrt-plein" data-plein aria-label="' + (pleinOn() ? 'Quitter le plein écran' : 'Plein écran') + '" title="' + (pleinOn() ? 'Quitter le plein écran' : 'Plein écran') + '">' + (pleinOn() ? window.mrtIcone.reduire : window.mrtIcone.agrandir) + '</button>'
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-plein]'), cible = b && b.closest('[data-plein-cible]');
    if (!cible) return;
    if (document.fullscreenElement) document.exitFullscreen(); else if (cible.requestFullscreen) cible.requestFullscreen().catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => document.querySelectorAll('[data-plein]').forEach(b => {
    const t = pleinOn() ? 'Quitter le plein écran' : 'Plein écran';
    b.innerHTML = pleinOn() ? window.mrtIcone.reduire : window.mrtIcone.agrandir; b.setAttribute('aria-label', t); b.title = t;
  }));

  // 'AAAA-MM-JJ' ou 'AAAA-MM' : minuit, heure locale ; jour inconnu = le 1er du mois.
  // heure 'HH:MM' : l'heure de départ, heure locale.
  function parseDate(str, heure) {
    const p = String(str).split('-').map(Number), h = heure ? String(heure).split(':').map(Number) : [0, 0];
    return new Date(p[0], p[1] - 1, p[2] || 1, h[0], h[1] || 0);
  }
  const fmtDate = str => window.mrtFormat.date(str, { long: true });
  // Jours calendaires entre deux dates, sans tenir compte de l'heure.
  function daysBetween(from, to) {
    const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((b - a) / DAY);
  }
  const dash = '—';

  // Thème venu des préférences ; inconnu ou absent : le premier. Retenu sur l'appareil : la page suivante le pose
  // dès son chargement (script en tête de chaque page), sans montrer d'abord un autre fond.
  window.appliquerTheme = function (name) {
    choisi = name === 'auto' ? 'auto' : THEMES.indexOf(name) !== -1 ? name : THEMES[0];
    const t = choisi === 'auto' ? (sombre && sombre.matches ? 'noir-orange' : 'blanc-orange') : choisi;
    THEMES.forEach(x => document.documentElement.classList.toggle('t-' + x, x === t));
    try { localStorage.setItem('mrt-theme', choisi); } catch (e) { /* stockage indisponible */ }
  };
  if (sombre && sombre.addEventListener) sombre.addEventListener('change', () => { if (choisi === 'auto') window.appliquerTheme('auto'); });

  // ===== Profil de la saison (spécification générale, § 4 ; design, § 4) =====
  // La saison à l'échelle du temps : bord gauche 30 jours avant aujourd'hui, sommet du cap à 93 % de la largeur. Un sommet par course
  // (plus haut et plus large selon son km-effort), sur un terrain vallonné toujours le même (un décor) ; le trait en Accent jusqu'à
  // aujourd'hui ; l'avatar à aujourd'hui ; un anneau par course à venir, le drapeau au cap ; les jours sur la prochaine course et près du drapeau.
  // Le dessin s'étire sur toute la largeur (SVG sans proportions fixes) ; repères et noms en HTML, placés en %.
  const COUREUR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="15.5" cy="3.6" r="2.1" fill="currentColor" stroke="none"/><path d="M13.6 7.4l-2.8 6.1"/><path d="M13.6 7.4l3.3 3.1 2.6-1.2"/>' +
    '<path d="M13.6 7.4l-4 .7-2.1 3"/><path d="M10.8 13.5l3.6 2.7-1.2 5"/><path d="M10.8 13.5l-2.9 4.1-3.9.2"/></svg>';
  const DRAPEAU = '<svg viewBox="0 0 20 26" aria-hidden="true"><path d="M3 25V2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3 2.5h13l-3 4.5 3 4.5H3z" fill="currentColor"/></svg>';
  window.mrtProfilSaison = { coureur: COUREUR, drapeau: DRAPEAU }; // repris par le relief des Premiers pas (premiers-pas.js)
  const jourNum = iso => { const p = String(iso).split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2] || 1) / DAY; };
  const isoDe = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function profilSaison(cfg, o, maintenant, lien) {
    const liste = cfg.saison || [], cap = liste.find(c => c.cap);
    if (!o.nom || !cap) return '';
    const auj = jourNum(isoDe(maintenant)), d0 = auj - 30, dc = Math.max(jourNum(cap.date), auj + 1);
    const X = j => Math.max(0, (j - d0) / (dc - d0) * 0.93);
    const courses = liste.filter(c => jourNum(c.date) >= d0 && jourNum(c.date) <= dc);
    const max = Math.max(0, ...courses.map(c => c.effort || 0));
    const pics = courses.map(c => {
      const part = c.effort && max ? c.effort / max : 0;
      return Object.assign({}, c, { j: jourNum(c.date), x: X(jourNum(c.date)), h: part ? 0.8 * part : 0.15, w: 0.012 + 0.024 * part });
    });
    // Le profil : un terrain de fond (deux ondulations, toujours les mêmes) et un sommet arrondi par course.
    const f = x => Math.min(0.96, 0.1 + 0.03 * Math.sin(2 * Math.PI * x * 5.3 + 0.7) + 0.018 * Math.sin(2 * Math.PI * x * 13.1 + 2) +
      pics.reduce((s, p) => s + p.h * Math.exp(-(((x - p.x) / p.w) ** 2)), 0));
    const xa = X(auj), N = 400, pts = [...Array(N + 1)].map((_, i) => [i / N, f(i / N)]);
    const P = ([x, y]) => (x * 1000).toFixed(1) + ',' + ((1 - y) * 100).toFixed(2);
    const fait = pts.filter(p => p[0] < xa).concat([[xa, f(xa)]]), reste = [[xa, f(xa)]].concat(pts.filter(p => p[0] > xa));
    const aire = a => 'M' + (a[0][0] * 1000).toFixed(1) + ',100 L' + a.map(P).join(' L') + ' L' + (a[a.length - 1][0] * 1000).toFixed(1) + ',100 Z';
    const trait = a => 'M' + a.map(P).join(' L');
    const at = (x, y) => 'left:' + (x * 100).toFixed(2) + '%;bottom:' + (y * 100).toFixed(2) + '%';
    // Jours : comme les cartes de Ma saison, des jours entiers jusqu'à l'heure de départ (minuit si elle est inconnue) : « 26 j ».
    // Dans les dernières 24 heures : « Demain » la veille ; « Aujourd'hui » tout le jour même, départ donné ou non (on court encore).
    // Date courte : sans l'année dans les douze mois.
    const avantDepart = c => parseDate(c.date, c.heure) - maintenant;
    const etat = c => { const n = Math.floor(avantDepart(c) / DAY); return n >= 1 ? n : c.j > auj ? 'demain' : 'aujourdhui'; };
    // Datée au mois seulement, pendant ce mois : « Ce mois-ci ».
    const m = new Date(maintenant), mois = m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0'), ceMois = c => c.approx && c.date.slice(0, 7) === mois;
    const MOTS = { demain: 'Demain', aujourdhui: 'Aujourd\'hui' };
    const jours = c => { const e = etat(c); return ceMois(c) ? 'Ce mois-ci' : typeof e === 'number' ? nf.format(e) + '\u00a0j' : MOTS[e]; };
    const quand = c => (c.approx ? window.mrtFormat.date(c.date.slice(0, 7)) : window.mrtFormat.date(c.date, { annee: c.j - auj <= 365 ? false : undefined }));
    const aVenir = pics.filter(c => c.j >= auj), prochaine = aVenir[0];
    let h = '<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="' + aire(reste) + '" fill="var(--surface)"/>' + (fait.length > 1 ? '<path d="' + aire(fait) + '" fill="var(--surface2)"/>' : '') +
      '<path d="' + trait(reste) + '" fill="none" stroke="var(--border)" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
      (fait.length > 1 ? '<path d="' + trait(fait) + '" fill="none" stroke="var(--accent)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>' : '') + '</svg>';
    pics.forEach(c => {
      if (c.j < auj) return; // courue dans les 30 derniers jours : son sommet, sans repère
      const y = f(c.x), nom = esc(c.nom) + ' · ' + esc(quand(c));
      if (c.cap) h += '<span class="mrt-pf-drapeau" style="' + at(c.x, y) + '">' + DRAPEAU + '</span>' +
        '<span class="mrt-pf-lab is-cap is-garde" style="' + at(c.x, y) + '"><b>' + esc(jours(c)) + '</b><span>' + nom + '</span></span>';
      else {
        const proch = c === prochaine;
        h += '<span class="mrt-pf-mk' + (proch ? ' is-proch' : c.objectif ? ' is-obj' : '') + '" style="' + at(c.x, y) + '"></span>' +
          '<span class="mrt-pf-lab' + (proch ? ' is-proch is-garde' : '') + '" style="' + at(c.x, y) + '">' + (proch ? '<b>' + esc(jours(c)) + '</b>' : '') + '<span>' + nom + '</span></span>';
      }
    });
    h += '<span class="mrt-pf-avatar" style="' + at(xa, f(xa)) + '">' + COUREUR + '</span>';
    // Lecteurs d'écran : une phrase ; tout le profil ouvre Ma saison.
    const dire = c => { const e = etat(c);
      return esc(c.nom) + (ceMois(c) ? ' ce mois-ci' : typeof e === 'number' ? ' dans ' + nf.format(e) + ' jour' + (e > 1 ? 's' : '') : e === 'demain' ? ' demain' : ' aujourd\'hui'); };
    return '<a class="mrt-profil" href="' + lien('objectif.html') + '" aria-label="Ma saison : ' + aVenir.map(dire).join(', ') + '.">' + h + '</a>';
  }
  // Noms du profil : de gauche à droite, un nom qui chevauche un nom déjà gardé se masque ; ceux de la prochaine course et du cap passent d'abord.
  function demeler(profil) {
    const labs = [...profil.querySelectorAll('.mrt-pf-lab')];
    labs.forEach(l => l.classList.remove('is-cache'));
    const gardes = [];
    const boite = l => { const s = l.querySelector('span'); return s && s.offsetParent ? s.getBoundingClientRect() : null; };
    const touche = (a, b) => a.left < b.right + 8 && b.left < a.right + 8 && a.top < b.bottom && b.top < a.bottom;
    labs.filter(l => l.classList.contains('is-garde')).concat(labs.filter(l => !l.classList.contains('is-garde'))).forEach(l => {
      const b = boite(l);
      if (!b) return;
      if (gardes.some(g => touche(b, g))) { if (!l.classList.contains('is-garde')) l.classList.add('is-cache'); return; }
      gardes.push(b);
    });
  }

  // ===== Menu du téléphone : le bouton au nom de la page (« ☰ Mon plan ») ouvre la liste ; un toucher ailleurs (ou Échap) la ferme =====
  function menuTelephone(nav) {
    const btn = nav.querySelector('.mrt-nav-menu'), liste = nav.querySelector('.mrt-nav-liste');
    if (!btn || !liste) return;
    let voile = null;
    const fermer = () => {
      liste.hidden = true; btn.setAttribute('aria-expanded', 'false');
      if (voile) { voile.remove(); voile = null; }
      document.removeEventListener('keydown', clavier, true);
    };
    function clavier(e) { if (e.key === 'Escape') { e.preventDefault(); fermer(); btn.focus(); } }
    btn.addEventListener('click', () => {
      if (!liste.hidden) { fermer(); return; }
      liste.hidden = false; btn.setAttribute('aria-expanded', 'true');
      voile = document.createElement('div');
      voile.className = 'mrt-voile';
      voile.addEventListener('click', fermer);
      document.body.appendChild(voile);
      document.addEventListener('keydown', clavier, true);
    });
  }

  // Passage entre la page à grand en-tête et les autres (design, § 9) : la page part de là où était le menu et glisse jusqu'à sa place (0,4 s),
  // l'en-tête quitté s'efface juste au-dessus du menu, et le nouveau apparaît dessous. Rien ne saute : la première image est celle de la page quittée.
  // Le genre de l'en-tête et la place du menu sont retenus en quittant la page (« barre 51 »), le temps de la visite.
  const HAUT = 'mrt-haut', DUREE_PASSAGE = 400;
  let genreHaut = null, passage = [];
  const retenirHaut = place => { try { sessionStorage.setItem(HAUT, genreHaut + (place == null ? '' : ' ' + Math.round(place))); } catch (e) { /* stockage indisponible */ } };
  window.addEventListener('pagehide', () => { const nav = document.querySelector('.mrt-nav'); if (genreHaut && nav) retenirHaut(nav.getBoundingClientRect().top); });
  function passer(genre, nav, quitte) {
    let avant = null;
    try { avant = sessionStorage.getItem(HAUT); } catch (e) { /* stockage indisponible */ }
    const premiere = !genreHaut;
    genreHaut = genre; retenirHaut();
    const [ancien, place] = String(avant || '').split(' ');
    const calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!premiere || !ancien || ancien === genre || !place || calme || !nav.animate) return;
    const ici = nav.getBoundingClientRect().top, ecart = Number(place) - ici;
    // Menu déjà en haut (page quittée plus bas) : le grand en-tête ne se voyait plus, rien à replier.
    if (!ecart || (genre === 'barre' && ecart < 0)) return;
    quitte.classList.add('is-quitte'); quitte.inert = true; quitte.setAttribute('aria-hidden', 'true');
    document.body.prepend(quitte);
    quitte.style.top = (ici + window.scrollY - quitte.offsetHeight) + 'px';
    const regle = { duration: DUREE_PASSAGE, easing: 'cubic-bezier(0.25, 0.7, 0.25, 1)' };
    const glisser = [...document.body.children].filter(e => /^(HEADER|NAV|MAIN|DIV|FOOTER)$/.test(e.nodeName) && getComputedStyle(e).position !== 'fixed');
    passage = glisser.map(e => e.animate([{ transform: 'translateY(' + ecart + 'px)' }, { transform: 'none' }], regle));
    const fondu = quitte.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], regle);
    const fin = () => quitte.remove();
    passage.push(fondu); fondu.onfinish = fin; fondu.oncancel = fin;
  }

  window.renderEnTete = function (cfg) {
    const o = cfg.objectif || {};
    const now = () => (cfg.maintenant ? parseDate(cfg.maintenant) : new Date());
    // Redessiné (Préférences) : l'ancien en-tête et son compte à rebours disparaissent.
    passage.forEach(a => a.cancel()); passage = [];
    document.querySelectorAll('.mrt-header, .mrt-barre, .mrt-nav, .mrt-voile').forEach(e => e.remove());
    window.appliquerTheme(cfg.theme);
    const lien = href => (cfg.racine || '') + href;

    const stats = [
      // Le dénivelé, quand il est connu, suit la distance en texte discret.
      ['Distance', esc(o.distance != null ? nf.format(o.distance) + ' km' : dash) +
        (o.dplus != null ? '<span class="mrt-stat-dplus"> / ' + esc(nf.format(o.dplus)) + ' m D+</span>' : '')],
      // Téléphone : le dénivelé devient un indicateur à part, juste après Distance (masqué sur ordinateur).
      o.dplus != null ? ['D+', esc(nf.format(o.dplus) + ' m'), 'is-tel'] : null,
      ['Date', esc(o.date ? fmtDate(o.date) : dash)],
      ['Objectif', esc(o.cible || dash)]
    ].filter(Boolean);

    // Nom de l'application (vers la page de démarrage) et pastille aux initiales (audit, lot 5b ; l'engrenage avant) : elle ouvre Mon profil,
    // en haut (Le coureur, puis Réglages), et sa bordure prend l'Accent sur Mon profil, qui n'a pas d'onglet. Sans prénom ni nom : un pictogramme.
    // Site partagé en lecture seule : pas de pastille, les réglages sont ceux du visiteur, pas du site regardé.
    const PERSONNE = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
      '<path d="M3.2 13.5c.6-2.6 2.5-3.9 4.8-3.9s4.2 1.3 4.8 3.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
    const engrenage = cfg.partage ? '' : '<a class="mrt-gear mrt-moi' + (cfg.courant === 'profil.html' ? ' is-on' : '') + '" href="' + lien('profil.html') + '" aria-label="Mon profil et réglages" title="Mon profil et réglages"' +
      (cfg.courant === 'profil.html' ? ' aria-current="page"' : '') + '>' + (cfg.initiales ? esc(cfg.initiales) : PERSONNE) + '</a>';
    const marque = '<div class="mrt-brand"><a class="mrt-nom" href="' + lien(cfg.accueil || 'index.html') + '">' + window.mrtIcone.coureur + 'MyRunTools</a>' + engrenage + '</div>';
    const header = document.createElement('header');
    header.className = 'mrt-header';
    // Sans cap (compte neuf, aucune course à venir) : « Bienvenue, prénom » et une phrase, sans indicateurs ni compte à rebours.
    const bienvenue = !o.nom && cfg.bienvenue != null;
    const salut = 'Bienvenue' + (cfg.bienvenue ? ',' : '');
    if (bienvenue) header.innerHTML =
      '<div class="mrt-grid is-bienvenue">' +
        '<div class="mrt-gauche">' +
          '<h1><span class="mrt-cap">' + salut + '</span>' + (cfg.bienvenue ? '<em>' + esc(cfg.bienvenue) + '</em>' : '') + '</h1>' +
          '<p class="mrt-bienvenue">Ajoute une course pour fixer ton cap.</p>' +
        '</div>' +
        '<div class="mrt-droite">' + marque + '</div>' +
      '</div>' +
      '<div class="mrt-bar"></div>';
    else header.innerHTML =
      '<div class="mrt-grid">' +
        '<div class="mrt-gauche">' +
          '<h1><span class="mrt-cap">Cap sur</span><em>' + esc(o.nom || dash) + '</em></h1>' +
          '<div class="mrt-stats">' + stats.map(s =>
            '<div class="mrt-stat' + (s[2] ? ' ' + s[2] : '') + '"><span class="mrt-stat-val">' + s[1] + '</span><span class="mrt-stat-label">' + esc(s[0]) + '</span></div>').join('') + '</div>' +
        '</div>' +
        '<div class="mrt-droite">' + marque + '</div>' +
      '</div>' +
      // Le profil de la saison ferme l'en-tête ; sans course à venir, le filet.
      (profilSaison(cfg, o, now(), lien) || '<div class="mrt-bar"></div>');

    const nav = document.createElement('nav');
    nav.className = 'mrt-nav';
    // Nom d'un onglet ; « œil » en picto pour En un coup d'œil (le nom complet reste lu par les lecteurs d'écran).
    const OEIL = '<svg class="mrt-picto" viewBox="0 0 24 16" aria-hidden="true"><path d="M1.5 8C4 3.5 7.8 1.5 12 1.5S20 3.5 22.5 8C20 12.5 16.2 14.5 12 14.5S4 12.5 1.5 8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="8" r="3" fill="currentColor"/></svg>';
    const nomOnglet = m => (m.picto === 'oeil' ? esc(m.nom.replace(/œil$/, '')) + OEIL : esc(m.libelle || m.nom));
    // Page ouverte hors du menu (Mon plan, Nutrition non cochés) : son onglet s'ajoute au bout, le temps de la visite, pour savoir où l'on est.
    let modules = cfg.modules || [];
    if (cfg.courant && modules.length && !modules.some(m => m.page === cfg.courant)) {
      const ici = (window.mrtModules || []).find(m => m.page === cfg.courant);
      if (ici) modules = modules.concat([ici]);
    }
    // Nom de la page ouverte, sur le bouton du menu (téléphone) : celui de son onglet ; Mon profil et le Guide, sans onglet, ont le leur.
    const ouverte = (window.mrtModules || []).concat(modules).find(m => m.page && m.page === cfg.courant);
    const nomPage = ouverte ? ouverte.libelle || ouverte.nom : { 'profil.html': 'Mon profil', 'guide.html': 'Guide' }[cfg.courant] || 'Menu';
    nav.innerHTML = '<div class="mrt-nav-inner">' + modules.map(m => {
      const titre = m.picto ? ' aria-label="' + esc(m.nom) + '" title="' + esc(m.nom) + '"' : '';
      if (!m.page) return '<span class="mrt-tab is-soon" title="Bientôt">' + nomOnglet(m) + '</span>';
      const on = m.page === cfg.courant;
      return '<a class="mrt-tab' + (on ? ' is-on' : '') + '" href="' + lien(m.page) + '"' + titre + (on ? ' aria-current="page"' : '') + '>' + nomOnglet(m) + '</a>';
    }).join('') + '</div>' +
      // Téléphone (spécification générale, § 5) : à gauche le bouton du menu, qui porte le nom de la page (« ☰ Mon plan »), la pastille à droite ; sur les pages sans en-tête,
      // « Cap sur … » entre les deux (la barre fine ne fait qu'une avec elle). La liste : une ligne par module, le nom complet ;
      // sous un filet (audit, lot 4c) : Mon profil et réglages, Guide, « Ajouter des modules » quand un module à cocher manque au menu, Se déconnecter.
      '<div class="mrt-nav-tel"><button type="button" class="mrt-btn mrt-nav-menu" aria-expanded="false" aria-controls="mrt-menu-site" aria-label="' + esc(nomPage) + ', ouvrir le menu">' + window.mrtIcone.menu + esc(nomPage) + '</button>' +
      (cfg.sansEnTete ? '<a class="mrt-barre-cap" href="' + lien(cfg.accueil || 'index.html') + '">' +
        (!o.nom && cfg.bienvenue != null ? 'Bienvenue' + (cfg.bienvenue ? ', <b>' + esc(cfg.bienvenue) + '</b>' : '') : 'Cap sur <b>' + esc(o.nom || dash) + '</b>') + '</a>' : '') +
      engrenage +
      '<div class="mrt-menu mrt-nav-liste" id="mrt-menu-site" role="menu" hidden>' + modules.filter(m => m.page).map(m => {
        const on = m.page === cfg.courant;
        return '<a class="mrt-menu-l' + (on ? ' is-on' : '') + '" role="menuitem" href="' + lien(m.page) + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(m.picto ? m.nom : m.libelle || m.nom) + '</a>';
      }).join('') +
      '<div class="mrt-menu-sep" role="separator"></div>' +
      (cfg.partage ? '' : '<a class="mrt-menu-l' + (cfg.courant === 'profil.html' ? ' is-on' : '') + '" role="menuitem" href="' + lien('profil.html') + '"' + (cfg.courant === 'profil.html' ? ' aria-current="page"' : '') + '>Mon profil et réglages</a>') +
      '<a class="mrt-menu-l' + (cfg.courant === 'guide.html' ? ' is-on' : '') + '" role="menuitem" href="' + lien('guide.html') + '"' + (cfg.courant === 'guide.html' ? ' aria-current="page"' : '') + '>Guide</a>' +
      (cfg.ajouterModules && !cfg.partage ? '<a class="mrt-menu-l mrt-menu-plus" role="menuitem" href="' + lien('profil.html#bloc-modules') + '">' + window.mrtIcone.plus + 'Ajouter des modules</a>' : '') +
      '<button type="button" class="mrt-menu-l mrt-menu-sortir" role="menuitem" data-deconnexion>Se déconnecter</button>' +
      '</div></div>';
    menuTelephone(nav);
    const sortir = nav.querySelector('[data-deconnexion]');
    if (sortir) sortir.addEventListener('click', async () => { if (window.mrtDeconnecter) await window.mrtDeconnecter(); location.href = 'connexion.html'; });
    // Téléphone : le menu défile ; l'onglet de la page ouverte est ramené dans l'écran (au centre), une fois la barre posée dans la page.
    const ramener = () => { const dedans = nav.querySelector('.mrt-nav-inner'), ici = nav.querySelector('.mrt-tab.is-on');
      if (dedans && ici && dedans.scrollWidth > dedans.clientWidth) dedans.scrollLeft = Math.max(0, ici.offsetLeft - (dedans.clientWidth - ici.offsetWidth) / 2); };
    requestAnimationFrame(ramener); setTimeout(ramener, 150);

    // Grand en-tête sur la page de démarrage seulement ; ailleurs une barre fine : le rappel du cap et l'engrenage.
    const barre = document.createElement('header');
    barre.className = 'mrt-barre';
    // Rappel du cap, discret (pas en Accent : il ne doit pas concurrencer le titre de la page).
    barre.innerHTML = '<div class="mrt-barre-in"><a class="mrt-barre-cap" href="' + lien(cfg.accueil || 'index.html') + '">' + window.mrtIcone.coureur +
      (bienvenue ? salut + (cfg.bienvenue ? ' <b>' + esc(cfg.bienvenue) + '</b>' : '') : 'Cap sur <b>' + esc(o.nom || dash) + '</b>') + '</a>' + engrenage + '</div>';
    document.body.prepend(cfg.sansEnTete ? barre : header, nav);
    passer(cfg.sansEnTete ? 'barre' : 'entete', nav, cfg.sansEnTete ? header : barre);
    // Hauteur du menu collant, pour les barres qui se collent juste dessous (Calendrier).
    const hauteurMenu = () => document.documentElement.style.setProperty('--mrt-nav-h', nav.offsetHeight + 'px');
    hauteurMenu();
    window.addEventListener('resize', hauteurMenu);
    // Sur téléphone, l'onglet de la page ouverte est ramené dans la barre visible.
    const onTab = nav.querySelector('.is-on'), bar = nav.firstChild;
    if (onTab && onTab.offsetLeft + onTab.offsetWidth > bar.clientWidth) {
      bar.scrollLeft = onTab.offsetLeft - (bar.clientWidth - onTab.offsetWidth) / 2;
    }

    // Profil de la saison : les noms qui se chevauchent se masquent (ceux de la prochaine course et du cap restent), à chaque largeur.
    const profil = header.querySelector('.mrt-profil');
    if (profil && cfg.sansEnTete && header.isConnected) demeler(profil); // l'en-tête quitté, le temps du passage
    if (profil && !cfg.sansEnTete) { requestAnimationFrame(() => demeler(profil)); window.addEventListener('resize', () => demeler(profil)); }
  };

  // ===== Rechargement automatique =====
  // Un onglet resté ouvert (iPhone) garde l'ancienne page : on compare la
  // version affichée à celle en ligne, et on recharge une fois par version.
  function checkNewVersion() {
    const meta = document.querySelector('meta[name="site-version"]');
    if (!meta || !window.fetch || location.protocol === 'file:' || meta.content === '__VERSION__') return;
    const current = meta.content;
    fetch(location.pathname + '?check=' + Date.now(), { cache: 'no-store' })
      .then(r => (r.ok ? r.text() : ''))
      .then(html => {
        const m = html.match(/<meta name="site-version" content="([^"]+)"/);
        if (!m || m[1] === current) return;
        try {
          if (sessionStorage.getItem('mrtReloadedFor') === m[1]) return;
          sessionStorage.setItem('mrtReloadedFor', m[1]);
        } catch (e) { /* stockage indisponible : on recharge quand même une fois */ }
        // Nouvelle adresse, pour ne pas reprendre la page gardée en cache.
        const q = new URLSearchParams(location.search);
        q.set('v', m[1]);
        location.replace(location.pathname + '?' + q + location.hash);
      })
      .catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkNewVersion(); });
  window.addEventListener('pageshow', e => { if (e.persisted) checkNewVersion(); });
  window.addEventListener('load', checkNewVersion);

  // ----- Déroulé commun (design § 1) : ouvrir ou fermer une zone en hauteur, avec un fondu -----
  // 0,25 s à l'ouverture, 0,2 s à la fermeture, ease-out ; rien ne bouge si l'appareil demande moins d'animations.
  //   mrtDeroule(el, ouvrir)   el : la zone (attribut hidden), ou le contenu d'un <details class="mrt-deroule">
  //   les <details class="mrt-deroule"> s'ouvrent et se ferment ainsi d'eux-mêmes (le contenu : l'élément qui suit le <summary>)
  const moinsDeMouvement = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.mrtDeroule = function (el, ouvrir, fin) {
    if (el.__deroule) { el.__deroule.onfinish = null; el.__deroule.cancel(); el.__deroule = null; }
    const termine = () => { if (!ouvrir) el.hidden = true; if (fin) fin(); };
    if (ouvrir) el.hidden = false;
    if (moinsDeMouvement() || !el.animate) return termine();
    const st = getComputedStyle(el);
    const plein = { height: el.getBoundingClientRect().height - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom) - parseFloat(st.borderTopWidth) - parseFloat(st.borderBottomWidth) + 'px',
      paddingTop: st.paddingTop, paddingBottom: st.paddingBottom, marginTop: st.marginTop, marginBottom: st.marginBottom, opacity: 1 };
    const vide = { height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 };
    if (st.boxSizing === 'border-box') plein.height = el.getBoundingClientRect().height + 'px';
    el.style.overflow = 'hidden';
    const a = el.animate(ouvrir ? [vide, plein] : [plein, vide], { duration: ouvrir ? 250 : 200, easing: 'ease-out' });
    el.__deroule = a;
    a.onfinish = () => { el.style.overflow = ''; el.__deroule = null; termine(); };
  };
  // ----- Confirmation (design, § 11) : la question dans un encadré du site, jamais la fenêtre du navigateur -----
  //   mrtConfirmer({ texte, action, annuler, danger, seul }) → promesse : vrai si l'action est choisie.
  //   « Annuler » à gauche (choisi d'office ; `annuler` le renomme quand « Annuler » prêterait à confusion : « Continuer » pour abandonner une saisie), l'action à droite (en Alerte si danger) ; seul : un bouton (un avertissement).
  //   Échap ou un toucher à côté : « Annuler », sans rien fermer de ce qui est dessous (fiche, page d'une course).
  // ----- Retour du navigateur ou du téléphone : il ferme la fenêtre du dessus, pas la page (audit, lot 2c, B30) -----
  //   const r = mrtRetour(demander)  à l'ouverture : une entrée d'historique ; le retour appelle demander(), comme la croix
  //                                  (avec la question « Fermer sans enregistrer » après une saisie ; refusée, la fenêtre reste).
  //   r.retirer()                    à la fermeture, quelle qu'en soit la façon : l'entrée est retirée sans que la page ne réagisse.
  // Une pile : seule la fenêtre du dessus répond. La page d'une course et sa fiche gardent leur propre historique (modale-course.js).
  const pileRetour = [];
  let retoursAvales = 0;
  window.addEventListener('popstate', e => {
    if (retoursAvales) { retoursAvales--; e.stopImmediatePropagation(); return; }
    const haut = pileRetour[pileRetour.length - 1];
    if (!haut) return;
    e.stopImmediatePropagation();
    // La fenêtre reste le temps de la question : son entrée est remise ; fermée, retirer() la reprend.
    try { history.pushState(Object.assign({}, history.state, { mrtFenetre: true }), ''); } catch (er) { haut.sans = true; }
    haut.demander();
  }, true);
  window.mrtRetour = function (demander) {
    const o = { demander, sans: false };
    try { history.pushState(Object.assign({}, history.state, { mrtFenetre: true }), ''); } catch (e) { o.sans = true; }
    pileRetour.push(o);
    return { retirer() {
      const i = pileRetour.indexOf(o);
      if (i < 0) return;
      pileRetour.splice(i, 1);
      if (!o.sans) { retoursAvales++; history.back(); }
    } };
  };
  // Clavier du téléphone encore ouvert quand une fenêtre se ferme (« Enregistrer » touché depuis un champ) : Safari sur iPhone laisse la
  // page remontée de la hauteur du clavier, ses barres fixes au milieu de l'écran. Au premier champ pris dans une fenêtre (un élément
  // posé dans <body>), la place de la page est retenue ; la fenêtre retirée, la page y revient : aussitôt, puis une fois le clavier
  // rentré. Un seul mécanisme pour toutes les fenêtres ; écrans tactiles seulement ; rien si le coureur a déjà touché l'écran.
  (function () {
    const vv = window.visualViewport;
    if (!vv || !window.matchMedia('(pointer: coarse)').matches) return;
    const CHAMP = 'input, textarea, select', places = new WeakMap();
    document.addEventListener('focusin', e => {
      const bloc = e.target.matches(CHAMP) && e.target.closest('body > *');
      if (bloc && !places.has(bloc)) places.set(bloc, Math.max(0, Math.round(vv.pageTop - vv.offsetTop)));
    });
    function replacer(y) {
      const caler = () => {
        if (vv.scale > 1.01 || (document.activeElement && document.activeElement.matches(CHAMP))) return; // page agrandie au doigt, ou clavier encore utile
        if (vv.offsetTop <= 1 && window.scrollY <= y + 1) return;
        window.scrollTo(0, y > 0 ? y - 1 : 1); // un vrai mouvement : demander la place où Safari se croit déjà ne ferait rien
        window.scrollTo(0, y);
      };
      const finir = () => { vv.removeEventListener('resize', caler); document.removeEventListener('touchstart', finir, true); clearTimeout(minuteur); };
      const minuteur = setTimeout(() => { caler(); finir(); }, 600);
      vv.addEventListener('resize', caler);
      document.addEventListener('touchstart', finir, true);
      caler();
    }
    new MutationObserver(l => l.forEach(m => m.removedNodes.forEach(n => { if (places.has(n)) { const y = places.get(n); places.delete(n); replacer(y); } })))
      .observe(document.body, { childList: true });
  })();
  // Fermer une saisie sans l'enregistrer (croix, Échap, clic à côté, retour du navigateur) : la même question partout,
  // qui dit clairement que rien n'est rangé ; « Enregistrer » reste le seul bouton qui range (audit, lot 2c).
  // Tableau de courses sur téléphone (audit n° 2, lot 5 ; Ma saison et Mon palmarès), posé sur la table avec `mrt-tab-tel` : la date sur deux lignes,
  // puis le nom et, dessous, sa distance ; la colonne du nom (is-nom) prend la place que lui laisse ce qui doit rester en vue à sa droite
  // et ne bouge pas quand le reste glisse. mrtColonneNom(scroll, droite) : droite, la largeur gardée en px, ou « suivante » (la colonne d'après entière).
  window.mrtColonneNom = function (scroll, droite) {
    const t = scroll.querySelector('table'), nom = t && t.querySelector('td.is-nom');
    if (!nom) return;
    const l = x => (x ? x.getBoundingClientRect().width : 0), texte = nom.querySelector('.mrt-nom');
    t.style.setProperty('--col-nom', '6rem'); t.style.minWidth = '0'; // largeurs naturelles des autres colonnes
    const place = scroll.clientWidth - l(nom.previousElementSibling) - (droite === 'suivante' ? l(nom.nextElementSibling) : droite) - (l(nom) - l(texte));
    t.style.setProperty('--col-nom', Math.max(112, Math.floor(place)) + 'px'); t.style.minWidth = '';
  };
  // « 13 déc. 2026 » sur deux lignes : le jour, l'année dessous en petit.
  window.mrtDateTel = texte => String(texte).replace(/^(.+?)[ \u00a0]+(\d{4})$/, '$1<span class="mrt-sous">$2</span>');
  // Fermer un panneau de filtres par « Voir 12 courses » : la liste revient en vue si on avait défilé plus bas.
  window.mrtRemonter = function (el) {
    const h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mrt-nav-h')) || 0, y = el.getBoundingClientRect().top;
    if (y < h) window.scrollBy(0, y - h - 16);
  };

  // Tableau plus large que son cadre (audit, lot 3) : au bord droit, un dégradé et une flèche en Accent montrent qu'il continue ;
  // retirés une fois au bout. mrtSuite(scroll) pose l'indice sur un `.table-scroll` et rend sa mise à jour ; surMaj(deborde) en option.
  window.mrtSuite = function (scroll, surMaj) {
    const hote = scroll.parentElement;
    let f = scroll.mrtSuiteEl;
    if (!f) {
      f = document.createElement('span'); f.className = 'mrt-suite'; f.setAttribute('aria-hidden', 'true'); f.innerHTML = window.mrtIcone.droite;
      hote.classList.add('mrt-suite-hote'); hote.appendChild(f); scroll.mrtSuiteEl = f;
    }
    const maj = () => {
      const deborde = scroll.scrollWidth > scroll.clientWidth + 1, auBout = scroll.scrollLeft + scroll.clientWidth >= scroll.scrollWidth - 2;
      f.hidden = !deborde || auBout;
      if (!f.hidden) Object.assign(f.style, { top: scroll.offsetTop + 'px', height: scroll.offsetHeight + 'px', right: (hote.clientWidth - scroll.offsetLeft - scroll.offsetWidth) + 'px' });
      if (surMaj) surMaj(deborde);
    };
    if (!scroll.mrtSuite) {
      scroll.addEventListener('scroll', maj, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(maj).observe(scroll); else window.addEventListener('resize', maj);
    }
    scroll.mrtSuite = maj;
    maj();
    return maj;
  };
  window.mrtAbandon = { texte: 'Tes modifications ne sont pas enregistrées.', action: 'Fermer sans enregistrer', annuler: 'Continuer la saisie', danger: true };
  window.mrtConfirmer = function (o) {
    return new Promise(fin => {
      const voile = document.createElement('div');
      voile.className = 'mrt-dialogue';
      voile.innerHTML = '<div class="mrt-dialogue-cadre' + (o.danger ? ' is-danger' : '') + '" role="alertdialog" aria-modal="true" aria-labelledby="mrt-dialogue-q">' +
        '<p id="mrt-dialogue-q"></p><div class="mrt-dialogue-boutons">' + (o.seul ? '' : '<button type="button" class="mrt-btn" data-r="non"></button>') +
        '<button type="button" class="mrt-btn ' + (o.danger ? 'is-danger' : 'is-principal') + '" data-r="oui"></button></div></div>';
      voile.querySelector('p').textContent = o.texte;
      voile.querySelector('[data-r="oui"]').textContent = o.action || 'Confirmer';
      const non = voile.querySelector('[data-r="non"]'); if (non) non.textContent = o.annuler || 'Annuler';
      const avant = document.activeElement;
      function clavier(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fermer(false); } }
      function fermer(r) {
        window.removeEventListener('keydown', clavier, true);
        voile.remove();
        if (avant && avant.isConnected && avant.focus) avant.focus({ preventScroll: true });
        fin(!!r);
      }
      window.addEventListener('keydown', clavier, true);
      voile.addEventListener('click', e => {
        e.stopPropagation();
        const b = e.target.closest('[data-r]');
        if (b) fermer(b.dataset.r === 'oui'); else if (e.target === voile) fermer(false);
      });
      document.body.appendChild(voile);
      voile.querySelector('[data-r]').focus();
    });
  };

  // ----- Typographie française (design, § 3) : espace insécable devant « ? ! : ; » et à l'intérieur des guillemets « », posée à
  // l'affichage dans tout le texte de la page : un « ? » ne passe jamais seul à la ligne. Jamais dans un champ de saisie
  // (la saisie et la valeur enregistrée restent telles quelles), ni dans une liste de choix.
  const HORS_TYPO = /^(TEXTAREA|INPUT|SELECT|OPTION|SCRIPT|STYLE|CODE|PRE)$/;
  function typo(racine) {
    const marcher = n => {
      if (n.nodeType === 3) {
        const p = n.parentNode;
        if (!p || HORS_TYPO.test(p.nodeName) || p.isContentEditable) return;
        const t = n.nodeValue, u = t.replace(/ ([?!:;»])/g, ' $1').replace(/« /g, '« ');
        if (u !== t) n.nodeValue = u;
      } else if (n.nodeType === 1 && !HORS_TYPO.test(n.nodeName)) n.childNodes.forEach(marcher);
    };
    marcher(racine);
  }
  function poserTypo() {
    typo(document.body);
    new MutationObserver(ms => ms.forEach(m => (m.type === 'characterData' ? typo(m.target) : m.addedNodes.forEach(typo))))
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poserTypo); else poserTypo();

  // ----- Pied de page (spécification générale § 11 bis, M12) : en bas de toutes les pages, page de connexion comprise -----
  // Lien rangé d'après l'adresse de ce script (composants/en-tete.js) : juste aussi pour une page d'un sous-dossier.
  // Pas sur les maquettes (docs/), ni sur la page des mentions elle-même.
  const piedLien = document.currentScript ? new URL('../mentions-legales.html', document.currentScript.src).href : 'mentions-legales.html';
  const piedConf = document.currentScript ? new URL('../confidentialite.html', document.currentScript.src).href : 'confidentialite.html';
  function poserPied() {
    if (/\/docs\//.test(location.pathname) || document.querySelector('.mrt-pied')) return;
    const f = document.createElement('footer');
    f.className = 'mrt-pied';
    // « Version bêta · Donner mon avis », puis « Mentions légales · Confidentialité » (deux lignes sur téléphone) ; sur l'une de ces deux pages, son nom en texte simple.
    const lienOu = (re, href, nom) => (re.test(location.pathname) ? '<span>' + nom + '</span>' : '<a href="' + href + '">' + nom + '</a>');
    f.innerHTML = '<span class="mrt-pied-l">' + lienOu(/mentions-legales\.html$/, piedLien + '#beta', 'Version bêta') + ' · <a href="#" data-avis>Donner mon avis</a></span><span class="mrt-pied-sep"> · </span>' +
      '<span class="mrt-pied-l">' + lienOu(/mentions-legales\.html$/, piedLien, 'Mentions légales') + ' · ' + lienOu(/confidentialite\.html$/, piedConf, 'Confidentialité') + '</span>';
    document.body.appendChild(f);
    poserBeta();
  }
  // Languette BÊTA (spécification générale, § 11 quater) : au bord droit de toutes les pages ; son menu : avis, bug, en savoir plus.
  // Elle apparaît en fondu une fois par visite. À retirer avec la bêta.
  function poserBeta() {
    const d = document.createElement('div'), CLE = 'mrt-beta-vue';
    d.className = 'mrt-beta';
    d.innerHTML = '<button type="button" class="mrt-beta-b" aria-expanded="false" aria-controls="mrt-beta-m" aria-label="Version bêta : donner ton avis ou signaler un bug" title="Version bêta"><span>Bêta</span></button>' +
      '<nav class="mrt-menu" id="mrt-beta-m" aria-label="Version bêta" hidden><span class="mrt-beta-t">Version bêta</span><a class="mrt-menu-l" href="#" data-avis>Donner mon avis</a>' +
      '<a class="mrt-menu-l" href="#" data-avis="bug">Signaler un bug</a><a class="mrt-menu-l" href="' + piedLien + '#beta">En savoir plus' + window.mrtIcone.droite + '</a></nav>';
    document.body.appendChild(d);
    const b = d.querySelector('button'), m = d.querySelector('nav');
    const regler = ouvert => { m.hidden = !ouvert; b.setAttribute('aria-expanded', String(ouvert)); };
    b.addEventListener('click', e => { regler(m.hidden); if (!m.hidden && e.detail === 0) m.querySelector('a').focus(); });
    m.addEventListener('click', e => { if (e.target.closest('a')) regler(false); });
    document.addEventListener('click', e => { if (!m.hidden && !d.contains(e.target)) regler(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) { regler(false); b.focus(); } });
    try {
      if (!sessionStorage.getItem(CLE)) { d.classList.add('is-arrivee'); b.addEventListener('animationend', () => { sessionStorage.setItem(CLE, '1'); d.classList.remove('is-arrivee'); }); }
    } catch (err) { /* stockage indisponible : pas de fondu */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poserPied); else poserPied();

  // Donner mon avis, Signaler un bug (data-avis="bug") : un e-mail au contact, la page (sans ses paramètres) et la version du site déjà notées,
  // l'appareil et l'écran en plus pour un bug ; tout se lit avant l'envoi ; l'adresse n'est assemblée qu'au toucher.
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-avis]');
    if (!a) return;
    const v = document.querySelector('meta[name="site-version"]'), bug = a.dataset.avis === 'bug';
    const lignes = (bug ? ['Ce que je faisais :', '', 'Ce qui s\'est passé :', '', 'Ce que j\'attendais :', ''] : ['', '']).concat('Page : ' + (location.pathname.split('/').pop() || 'index.html'),
      v ? 'Version du site : ' + v.content.slice(0, 7) : [], bug ? ['Écran : ' + innerWidth + ' × ' + innerHeight, 'Appareil : ' + navigator.userAgent] : []);
    a.href = 'mailto:' + ['contact', 'myruntools.fr'].join('@') + '?subject=' + encodeURIComponent(bug ? 'Bug sur MyRunTools' : 'Mon avis sur MyRunTools') + '&body=' + encodeURIComponent(lignes.join('\r\n'));
  });

  document.addEventListener('click', e => {
    const resume = e.target.closest('details.mrt-deroule > summary');
    if (!resume || getComputedStyle(resume).pointerEvents === 'none') return;
    const d = resume.parentNode, corps = resume.nextElementSibling;
    if (!corps || moinsDeMouvement()) return; // ouverture native, sans animation
    e.preventDefault();
    if (d.open && !corps.hidden) window.mrtDeroule(corps, false, () => { d.open = false; corps.hidden = false; });
    else { d.open = true; window.mrtDeroule(corps, true); }
  });
})();
