// ===== Préparation d'une course : plan, phases, séances =====
//
// Composant partagé par le Calendrier et Mon plan : docs/module-calendrier-specification.md, § 4 et 5.
//   ctx.courses       courses de l'utilisateur (donnees.js)
//   ctx.seances       séances saisies à la main
//   ctx.semaines      semaines dont la phase a été modifiée à la main
//   ctx.lectureSeule  site partagé : rien ne se saisit ni ne se modifie
//   ctx.relire()      relit les données, rend { courses, seances, semaines }
//   ctx.actualiser()  relit puis redessine la page (fourni par la page)
(function () {
  // Noms des mois et des jours, dates : les formats communs (en-tete.js, mrtFormat) ; le 1er du mois s'écrit « 1er ».
  const F = window.mrtFormat, { MOIS, JOURS } = F;
  // Phases d'un plan (au choix dans « Paramétrer le plan ») ; hors saison, deux phases de plus (spécification Préparation, § 4).
  const PHASES = [['base', 'Base'], ['developpement', 'Développement'], ['affutage', 'Affûtage'], ['deload', 'Allègement']];
  const NOM_PHASE = Object.assign(Object.fromEntries(PHASES), { recuperation: 'Récupération', entretien: 'Entretien' });

  // Types de séance, en toutes lettres : ceux de la table des sports (sports.js ; Connexion Strava, § 4 bis), tirés des sports de
  // Strava ; pour en ajouter un, une ligne dans sports.js et une évolution SQL (valeur de `seance_type`) : la fenêtre de saisie et les vues les reprennent seules.
  const SP = window.mrtSports;
  const TYPES = Object.fromEntries(SP.LISTE.map(d => [d.type, d.nom]));
  // Mesures du type : sans distance ni dénivelé (durée seule : Renforcement, Natation, Danse…) ; sans dénivelé (Kayak, Aviron, Roller…).
  const sansDistance = t => SP.sansDistance(t);
  const sansDenivele = t => SP.sansDenivele(t);
  // Types dont la dépense dépend de l'intensité : elle se demande aussi pour une séance faite (natation ; vélo sans distance).
  const avecIntensite = t => t === 'natation' || t === 'velo';
  // Intensité d'une séance (facultative) : une séance facile est la seule permise pendant une récupération (spécification Préparation, § 3.3).
  const INTENSITES = { facile: 'Facile', moderee: 'Modérée', intense: 'Intense' };
  // Noms normalisés des séances de course (liste courte, d'après les usages courants) : le nom, son abréviation (Mois sur téléphone),
  // l'intensité proposée ; le libellé d'une séance est « Nom » ou « Nom : détail » (le détail, libre, vient après « : »).
  const NOMS = [
    { nom: 'Endurance', abr: 'EF', titre: 'Endurance fondamentale', intensite: 'facile' },
    { nom: 'Décrassage', abr: 'Décr.', titre: 'Footing très lent entre deux séances dures', intensite: 'facile', ancien: 'Récupération' }, // ancien : nom d'avant, encore lu dans les séances enregistrées
    { nom: 'Sortie longue', abr: 'SL', titre: 'Sortie longue', intensite: 'facile' },
    { nom: 'Seuil', abr: 'Seuil', titre: 'Allure seuil (tempo)', intensite: 'moderee' },
    { nom: 'Fractionné', abr: 'Frac.', titre: 'Fractionné (VMA)', intensite: 'intense' },
    { nom: 'Côtes', abr: 'Côtes', titre: 'Répétitions en côte', intensite: 'intense' }
  ];
  // Une séance faite compte avec son réalisé quand il est saisi, sinon avec le prévu (la séance elle-même n'est pas modifiée).
  const reel = s => (s && s.faite ? Object.assign({}, s, { duree_s: s.duree_reelle_s != null ? s.duree_reelle_s : s.duree_s,
    distance_km: s.distance_reelle_km != null ? s.distance_reelle_km : s.distance_km, denivele_m: s.denivele_reel_m != null ? s.denivele_reel_m : s.denivele_m }) : s);
  // Réalisé changé à la main : il devient « saisi » (il ne s'efface plus avec ce qui vient de Strava, docs/module-strava-specification.md, § 5 bis).
  const nb = v => (v == null || v === '' ? null : Number(v));
  const realiseSaisi = (s, champs) => {
    if (s && s.realise_provenance && s.realise_provenance !== 'saisie' && Object.keys(champs).some(k => nb(champs[k]) !== nb(s[k]))) champs.realise_provenance = 'saisie';
  };
  // Allure moyenne en min/km (« 6'20"/km ») à partir de la durée en secondes ; vide sans durée ni distance. Pour l'IA ; à l'écran : allureTxt.
  const allure = (sec, km) => { if (!(sec > 0 && km > 0)) return ''; const t = Math.round(sec / km); return Math.floor(t / 60) + '\'' + String(t % 60).padStart(2, '0') + '"/km'; };
  // La même à l'écran, comme partout : « 6:20 /km » (formats communs, en-tete.js).
  const allureTxt = (sec, km) => (sec > 0 && km > 0 ? window.mrtFormat.allure(Math.round(sec / km)) : '');
  // Moyenne affichée sous le réalisé : allure à pied (min/km), vitesse à vélo (km/h) ; rien pour les autres séances.
  const moyenne = (type, sec, km) => {
    if (SP.groupe(type) === 'Sports sur roues') return sec > 0 && km > 0 ? 'Vitesse moyenne : ' + (Math.round(km / sec * 36000) / 10).toLocaleString('fr-FR') + ' km/h' : '';
    const a = type === 'run' ? allureTxt(sec, km) : '';
    return a ? 'Allure moyenne : ' + a : '';
  };
  // Intensité : trois traits montants (un, deux ou trois allumés), gris, orange, rouge ; rien sans intensité (Calendrier, fenêtre d'une séance).
  const traits = i => (i && INTENSITES[i] ? '<i class="cal-int i-' + i + '" role="img" aria-label="Intensité : ' + INTENSITES[i] + '" title="' + INTENSITES[i] + '">' +
    [1, 2, 3].map(n => '<b' + (n <= ({ facile: 1, moderee: 2, intense: 3 })[i] ? ' class="on"' : '') + '></b>').join('') + '</i>' : '');
  // Les séances qui ne sont pas de la course à pied : un nom chacune (celui de Strava), qui donne le type, et son groupe Strava.
  const AUTRES = SP.LISTE.filter(d => d.type !== 'run').map(d => ({ nom: d.nom, abr: d.abr, titre: d.nom, intensite: d.type === 'natation' ? 'facile' : '', type: d.type, groupe: d.groupe }));
  const NOM_RENFO = AUTRES.find(x => x.type === 'renfo');
  // Liseré d'une séance (toutes les vues du Calendrier, export) : couleur du type de séance, d'après le nom de la liste ;
  // Sortie longue, Seuil, Fractionné, Côtes, Renforcement ; neutre (Bordure) pour Endurance, Décrassage et un nom libre. Pas de légende.
  const LISERES = { 'Sortie longue': 'l-sl', Seuil: 'l-seuil', 'Fractionné': 'l-frac', 'Côtes': 'l-cotes', Renforcement: 'l-renfo' };
  const lisere = s => { if (s.type === 'renfo') return 'l-renfo'; const d = lireLibelle(s.libelle).def; return (d && LISERES[d.nom]) || 'l-neutre'; };
  const nomsDuType = type => (type === 'run' ? NOMS : AUTRES.filter(x => x.type === type));
  // « Côtes : 8 x 1 min » → { nom: 'Côtes', detail: '8 x 1 min', def } ; def vide pour un nom libre d'avant la liste (affiché tel quel).
  function lireLibelle(lib) {
    lib = String(lib || '');
    const k = lib.indexOf(' : ') >= 0 ? lib.indexOf(' : ') : lib.indexOf(': ');
    const nom = (k > 0 ? lib.slice(0, k) : lib).trim(), detail = k > 0 ? lib.slice(k + (lib[k] === ' ' ? 3 : 2)).trim() : '';
    const def = NOMS.concat(AUTRES).find(x => x.nom.toLowerCase() === nom.toLowerCase() || (x.ancien || '').toLowerCase() === nom.toLowerCase()) || null;
    return { nom: def ? def.nom : nom, detail, def, abr: def ? def.abr : nom };
  }
  // Durée saisie : hh:mm:ss, en secondes (en-tete.js) ; vide : null ; illisible : NaN.
  const hms = v => window.mrtFormat.parseDuree(v);
  const DUREE_MAX = 86400;
  // Message d'une durée refusée (vide si elle est bonne).
  const erreurDuree = (d, lib) => (d === null ? '' : Number.isNaN(d) ? 'Durée ' + lib + ' illisible (ex. 00:28:57).' : d < 1 || d > DUREE_MAX ? 'La durée ' + lib + ' doit être comprise entre 00:00:01 et 24:00:00.' : '');
  // Nombre saisi (virgule acceptée) ; vide : null ; illisible : NaN.
  const nombre = v => { const t = String(v == null ? '' : v).trim().replace(',', '.'); return t === '' ? null : /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };

  // Dates en heure locale, au format 'AAAA-MM-JJ' : comparables comme du texte.
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const lundiDe = s => addDays(s, -((parse(s).getDay() + 6) % 7));
  const jourCourt = s => JOURS[parse(s).getDay()] + ' ' + F.jour(parse(s).getDate());
  const dateCourte = s => F.date(s, { annee: false });
  const longue = s => F.date(s, { semaine: true });
  const courte = s => F.date(s);
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const famille = c => (c.type === 'trail' ? 'trail' : 'route');
  // Curseurs : le bouton qui règle le plan.
  const REGLAGES = '<svg class="cal-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4.5h12M2 11.5h12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="10" cy="4.5" r="2" fill="currentColor"/><circle cx="6" cy="11.5" r="2" fill="currentColor"/></svg>';
  // Page d'une course (modale).
  const lienCourse = id => 'course.html?id=' + encodeURIComponent(id);
  // Chevron des titres repliables (le même que sur la page d'une course) ; poubelle de « Supprimer ».
  const CHEVRON = window.mrtIcone.chevron; // chevron commun des titres repliables (mrt-chev)
  const POUBELLE = '<svg class="cal-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ----- Plan d'une course : règles générales (spécification du Calendrier, § 5.1) -----

  // Phase de chaque semaine d'un plan de n semaines : affûtage sur les deux dernières, deload toutes les quatre,
  // le reste réparti par moitié entre base (arrondie à l'inférieur) et développement.
  function phasesRegle(n) {
    const ph = [];
    for (let i = 1; i <= n; i++) ph.push(i > n - 2 ? 'affutage' : i % 4 === 0 ? 'deload' : null);
    const reste = ph.filter(p => !p).length;
    let k = 0;
    return ph.map(p => p || (k++ < Math.floor(reste / 2) ? 'base' : 'developpement'));
  }

  // Plan d'une course : durée en semaines complètes lundi-dimanche, la dernière étant celle du jour J.
  // modifs : Map lundi → phase choisie à la main.
  function planDe(c, modifs, duree) {
    const n = duree || c.prepaSemaines;
    if (!n || !c.date) return null;
    const premier = addDays(lundiDe(c.date), -7 * (n - 1));
    return { course: c, n, premier, jourJ: c.date, semaines: phasesRegle(n).map((regle, i) => {
      const lundi = addDays(premier, 7 * i), choisie = modifs && modifs.get(lundi);
      return { n: i + 1, lundi, regle, phase: choisie || regle, modifiee: !!choisie && choisie !== regle };
    }) };
  }

  const modifsDe = (semaines, id) => new Map((semaines || []).filter(x => x.course === id).map(x => [x.lundi, x.phase]));
  // Les plans de l'ensemble du calendrier sont ceux des courses confirmées ; une option a son plan, mais seule.
  const confirmee = c => c.statut === 'confirmee' && c.etat === 'a_venir' && !!c.date;
  const aPlan = c => (c.statut === 'confirmee' || c.statut === 'option') && c.etat === 'a_venir' && !!c.date;
  const tousLesPlans = ctx => ctx.courses.filter(confirmee).map(c => planDe(c, modifsDe(ctx.semaines, c.id))).filter(Boolean);

  // Courses affichées dans la fenêtre : confirmées et options à venir (une option passée disparaît),
  // courues (grisées). Ni repérées, ni abandonnées.
  function visibles(courses, debut, fin, auj) {
    return courses.filter(c => c.date && c.date >= debut && c.date <= fin && (c.etat === 'courue' ||
      (c.etat === 'a_venir' && (c.statut === 'confirmee' || (c.statut === 'option' && c.date >= auj)))))
      .map(c => {
        const semaines = c.prepaSemaines || null; // celle de la course, sinon celle de son format
        return {
          id: c.id, date: c.date, nom: c.course,
          famille: famille(c),
          validee: c.statut === 'confirmee',
          courue: c.etat === 'courue',
          semaines,
          debutPrepa: semaines && c.etat !== 'courue' ? addDays(lundiDe(c.date), -7 * (semaines - 1)) : null
        };
      });
  }

  // Phase d'une semaine pour l'ensemble du calendrier : le plan de la course confirmée la plus proche qui la couvre.
  function phaseSemaine(lundi, plans) {
    const couvrent = plans.filter(p => lundi >= p.premier && lundi <= lundiDe(p.jourJ)).sort((a, b) => (a.jourJ < b.jourJ ? -1 : 1));
    if (!couvrent.length) return null;
    const w = couvrent[0].semaines.find(s => s.lundi === lundi);
    return { phase: w.phase, modifiee: w.modifiee, autres: couvrent.slice(1) };
  }

  // Plans (des courses confirmées) qui couvrent une semaine, du jour J le plus proche au plus lointain :
  // le premier est celui que l'on suit ; pour chacun, le numéro de la semaine dans le plan et sa phase.
  function plansDeLaSemaine(lundi, plans) {
    return plans.filter(p => lundi >= p.premier && lundi <= lundiDe(p.jourJ)).sort((a, b) => (a.jourJ < b.jourJ ? -1 : 1)).map(p => {
      const w = p.semaines.find(s => s.lundi === lundi);
      return { plan: p, n: w.n, phase: w.phase, modifiee: w.modifiee };
    });
  }


  // Durée minimum d'un plan, par format, en semaines (spécification Préparation, § 5.0, écran 8) : le bas des fourchettes publiées
  // pour un coureur déjà régulier ; sans valeur publiée, pas de minimum. Sous le minimum, le plan se construit, signalé « Plan court ».
  const MINIMUMS = { route_5km: 4, route_10km: 6, route_20km: 8, route_semi: 8, route_marathon: 12, route_100km: 12, trail_court: 8, trail_long: 12, trail_ultra: 12 };
  const minimumDe = c => MINIMUMS[c && c.format] || null;

  // ----- Plan de saison : une saison par Objectif, les autres courses insérées selon leur rôle (spécification Préparation, § 2 à 4) -----

  // Rôle dans le plan : l'ancien « objectif intermédiaire » compte comme un Objectif.
  const roleDe = c => (c.role === 'objectif_intermediaire' ? 'objectif' : c.role);
  // Kilomètres-effort : la distance, plus le dénivelé positif compté 1 km pour 100 m.
  const kmEffort = c => (Number(c.distance) || 0) + (Number(c.dplus) || 0) / 100;
  // ----- Récupération après une course (§ 3.3) -----
  // Pendant une préparation (Préparatoire, Plaisir) : un jour facile par 3 km de course (Daniels), sans compter le D+.
  // Après un Objectif : un jour par mile de km-effort ; la préparation suivante l'arrête, jamais sous la règle courte.
  const recupCourte = c => Math.round((Number(c.distance) || 0) / 3);
  const joursRecup = c => (roleDe(c) === 'objectif' ? Math.round(kmEffort(c) / 1.609) : recupCourte(c));
  // Dernier jour de récupération ; suivante : premier lundi de la préparation qui suit la course (vide : aucune).
  function finRecup(c, suivante) {
    const fin = addDays(c.date, joursRecup(c)), courte = addDays(c.date, recupCourte(c));
    if (roleDe(c) !== 'objectif' || !suivante || suivante > fin) return fin;
    const veille = addDays(suivante, -1);
    return veille > courte ? veille : courte;
  }
  // Jour de la sortie longue (1 : lundi … 7 : dimanche) : celui de Mon profil ; « Peu importe » : le dernier jour où l'on court ; sinon dimanche.
  function jourLongue(pr) {
    const n = Number((pr || {}).jour_long), js = ((pr || {}).jours_course || []).map(Number).filter(x => x >= 1 && x <= 7);
    return n >= 1 && n <= 7 ? n : js.length ? Math.max(...js) : 7;
  }
  // La récupération qui prend la semaine : celle qui couvre le jour de la sortie longue ; null dans la semaine d'une course (elle tient
  // lieu de sortie longue). recups : [{ course, recupDebut, recupFin }].
  function recupDeSemaine(recups, courses, lundi, pr) {
    const j = addDays(lundi, jourLongue(pr) - 1), dimanche = addDays(lundi, 6);
    if (courses.some(c => c.statut === 'confirmee' && c.role && c.date && c.date >= lundi && c.date <= dimanche && (c.etat === 'a_venir' || c.etat === 'courue'))) return null;
    return recups.find(r => j >= r.recupDebut && j <= r.recupFin) || null;
  }
  const ECART_OBJECTIFS = 12; // semaines au moins entre deux Objectifs
  const PLUS_DURE = 1.1; // une course est « plus dure » que l'Objectif à partir de 10 % de km-effort en plus (choix du module)
  const ecartJours = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);

  // La saison de chaque Objectif confirmé et à venir (le plan de sa course, raccourci s'il commence avant l'Objectif précédent),
  // les repères des courses (jours allégés, repos de la veille, récupération), et les alertes.
  function planSaison(ctx) {
    // Une course sans rôle (hors plan, évolution 040) n'agit pas sur le plan.
    const confirmees = ctx.courses.filter(c => c.statut === 'confirmee' && c.role && c.date && (c.etat === 'a_venir' || c.etat === 'courue'));
    const objectifs = confirmees.filter(c => c.etat === 'a_venir' && roleDe(c) === 'objectif').sort((a, b) => (a.date < b.date ? -1 : 1));
    const saisons = [], alertes = [], courus = confirmees.filter(c => c.etat === 'courue' && roleDe(c) === 'objectif');
    let avant = null;
    objectifs.forEach(c => {
      if (avant && ecartJours(avant.date, c.date) < ECART_OBJECTIFS * 7)
        alertes.push({ type: 'proches', course: c, autre: avant, semaines: Math.floor(ecartJours(avant.date, c.date) / 7) });
      const plan = planDe(c, modifsDe(ctx.semaines, c.id));
      if (plan) {
        // Commencée avant l'Objectif précédent, couru ou non : elle part de la semaine qui le suit ; la base se réduit la première.
        const passe = courus.filter(x => x.date < c.date).map(x => x.date).sort().pop() || '', prec = avant && avant.date > passe ? avant.date : passe;
        const depart = prec ? addDays(lundiDe(prec), 7) : null;
        const semaines = depart && plan.premier < depart ? plan.semaines.filter(w => w.lundi >= depart) : plan.semaines;
        if (semaines.length) saisons.push({ course: c, plan, semaines, premier: semaines[0].lundi, jourJ: c.date, raccourcie: semaines.length < plan.semaines.length,
          affutage: (semaines.find(w => w.phase === 'affutage') || {}).lundi || null });
      }
      avant = c;
    });
    const saisonDe = jour => saisons.find(x => jour >= x.premier && jour <= x.jourJ) || null;
    // Repères : récupération après toute course (même courue) ; jours allégés avant une Préparatoire ; repos la veille d'une Plaisir.
    const reperes = confirmees.filter(c => roleDe(c) !== 'objectif' || c.etat === 'a_venir' || c.etat === 'courue').map(c => {
      const role = roleDe(c), fin = finRecup(c, (saisons.find(x => x.jourJ > c.date) || {}).premier);
      const r = { course: c, role, recupDebut: addDays(c.date, 1), recupFin: fin, jours: ecartJours(c.date, fin) };
      if (c.etat === 'a_venir' && role === 'preparatoire') { r.allegeDebut = addDays(c.date, -3); r.allegeFin = addDays(c.date, -1); }
      if (c.etat === 'a_venir' && role === 'plaisir') r.repos = addDays(c.date, -1);
      return r;
    });
    // Alertes des autres courses à venir, par rapport à l'Objectif de leur saison (ou au suivant).
    reperes.filter(r => r.role !== 'objectif' && r.course.etat === 'a_venir').forEach(r => {
      const c = r.course, sx = saisons.find(x => x.jourJ >= c.date);
      if (!sx) return;
      if (sx.affutage && r.recupFin >= sx.affutage && c.date < sx.jourJ) alertes.push({ type: 'recup-affutage', course: c, autre: sx.course, fin: r.recupFin, affutage: sx.affutage });
      const mini = Number(sx.course.distance) >= 42 ? 21 : 14;
      if (r.role === 'preparatoire' && ecartJours(c.date, sx.jourJ) < mini) alertes.push({ type: 'prepa-proche', course: c, autre: sx.course, jours: ecartJours(c.date, sx.jourJ), conseillees: mini / 7 });
      if (c.date >= sx.premier && kmEffort(c) >= PLUS_DURE * kmEffort(sx.course)) alertes.push({ type: 'plus-longue', course: c, autre: sx.course });
    });
    const ps = { saisons, reperes, alertes, saisonDe, recupDe: lundi => recupDeSemaine(reperes, ctx.courses, lundi, ctx.profil) };
    ps.maintien = maintienDe(ctx, ps);
    return ps;
  }

  // Une course dont seul le mois est connu n'est pas passée tant que le mois n'est pas fini, sauf si elle est notée courue.
  const passee = c => { const auj = iso(new Date()), fin = window.mrtDernierJour ? window.mrtDernierJour(c) : c.date; return c.etat === 'courue' ? c.date <= auj : fin < auj; };
  // L'Objectif au mois seul, pendant ce mois : ni à venir (son plan visait le 1er), ni couru ; sinon null (Mon plan, « Préciser la date »).
  const objectifDuMois = ps => ps.reperes.find(r => r.role === 'objectif' && r.course.date_approx && r.course.date < iso(new Date()) && !passee(r.course)) || null;
  // Le dernier Objectif passé (ou couru aujourd'hui) dont la récupération n'est pas finie : son repère, sinon null (Mon plan, « Course courue »).
  function derniereCourue(ps) {
    const auj = iso(new Date());
    return ps.reperes.filter(r => r.role === 'objectif' && r.recupFin >= auj && passee(r.course))
      .sort((a, b) => (a.course.date < b.course.date ? 1 : -1))[0] || null;
  }

  // La récupération du jour (la plus longue s'il y en a deux), quel que soit le rôle de la course ; null sinon.
  function recupEnCours(ps) {
    const auj = iso(new Date());
    return ps.reperes.filter(r => auj >= r.recupDebut && auj <= r.recupFin && passee(r.course)).sort((a, b) => (a.recupFin < b.recupFin ? 1 : -1))[0] || null;
  }
  // Les récupérations qui touchent une semaine (une seule ligne quand l'une contient l'autre), et leur phrase, la même dans Mon plan et Mon calendrier.
  function recupsDeSemaine(ps, lundi) {
    const rs = ps.reperes.filter(r => r.recupDebut <= addDays(lundi, 6) && r.recupFin >= lundi && r.recupFin >= r.recupDebut).sort((a, b) => (a.recupFin < b.recupFin ? 1 : -1));
    return rs.filter((r, i) => !rs.slice(0, i).some(x => x.recupDebut <= r.recupDebut)).reverse();
  }
  const phraseRecup = r => 'Récupération jusqu\'au ' + window.mrtFormat.date(r.recupFin, { semaine: true, annee: false }) + ' : séances faciles seulement.';

  // ----- Me maintenir en forme (spécification Préparation, § 2.1) -----
  // Un plan sans Objectif : des semaines d'Entretien par cycles de 4 (3 de charge, 1 d'Allègement), comptés depuis le premier lundi
  // du maintien ; ni les semaines d'une préparation, ni celles de la récupération d'un Objectif. Rend une « saison » de maintien
  // (semaines de 4 semaines avant aujourd'hui à 16 semaines après), lue par phaseDe et la trajectoire ; null hors maintien.
  const MAINTIEN = { courte: { sl: 10, plafond: 75, nom: 'Courte', km: '5 à 10 km', famille: 'court' },
    moyenne: { sl: 16, plafond: 105, nom: 'Moyenne', km: '11 à 21 km', famille: 'semi' },
    longue: { sl: 24, plafond: 150, nom: 'Longue', km: '22 à 42 km', famille: 'marathon' } };
  const enMaintien = pr => !!pr && pr.plan_mode === 'forme' && !!MAINTIEN[pr.forme_distance];
  function maintienDe(ctx, ps, aujourdhui) {
    const pr = ctx.profil;
    if (!enMaintien(pr)) return null;
    const lundi = lundiDe(aujourdhui || iso(new Date())), debut = pr.forme_debut ? lundiDe(pr.forme_debut) : lundi;
    const dansSaison = l => ps.saisons.some(x => l >= x.premier && l <= lundiDe(x.jourJ));
    const enRecup = l => ps.reperes.some(r => r.role === 'objectif' && r.recupDebut <= addDays(l, 6) && r.recupFin >= l && l > r.course.date);
    const semaines = [];
    for (let l = addDays(lundi, -28) < debut ? debut : addDays(lundi, -28); l <= addDays(lundi, 7 * 16); l = addDays(l, 7)) {
      if (dansSaison(l) || enRecup(l)) continue;
      const i = Math.round((parse(l) - parse(debut)) / (7 * 86400000));
      semaines.push({ lundi: l, n: i + 1, phase: i % 4 === 3 ? 'deload' : 'entretien' });
    }
    if (!semaines.length) return null;
    const cfg = MAINTIEN[pr.forme_distance];
    return { maintien: pr.forme_distance, cfg, debut, semaines, premier: semaines[0].lundi, jourJ: addDays(semaines[semaines.length - 1].lundi, 6),
      course: { id: null, course: 'Me maintenir en forme', format: null, distance: null, dplus: null } };
  }

  // Phase d'une semaine dans le plan de saison : celle de sa saison ; hors saison, Récupération (la récupération d'un Objectif
  // couvre un de ses jours) puis Entretien jusqu'à la saison suivante ; après le dernier Objectif, rien.
  function phaseDe(ps, lundi) {
    const dimanche = addDays(lundi, 6);
    const sx = ps.saisons.find(x => lundi >= x.premier && lundi <= lundiDe(x.jourJ));
    // La récupération d'une course l'emporte sur la phase quand elle prend la sortie longue (§ 3.3) ; dessous : la phase du plan.
    // L'affûtage de fin de préparation garde son nom : il est déjà léger.
    const prise = ps.recupDe(lundi);
    if (sx) {
      const w = sx.semaines.find(x => x.lundi === lundi), o = { phase: w.phase, n: w.n, modifiee: w.modifiee, saison: sx };
      return prise && !affutageFinal(sx).has(lundi) ? Object.assign(o, { phase: 'recuperation', dessous: w.phase, apres: prise.course }) : o;
    }
    const recup = ps.reperes.find(r => r.role === 'objectif' && r.recupDebut <= dimanche && r.recupFin >= lundi && lundi > r.course.date);
    if (recup) return { phase: 'recuperation', dessous: 'entretien', saison: null, apres: recup.course };
    const suivante = ps.saisons.find(x => x.premier > lundi);
    // Me maintenir en forme (§ 2.1) : Entretien ou Allègement selon le cycle ; après le dernier Objectif aussi.
    const m = ps.maintien && ps.maintien.semaines.find(w => w.lundi === lundi);
    if (m) return Object.assign({ phase: m.phase, n: m.n, saison: null, maintien: ps.maintien, vers: suivante || null }, prise ? { phase: 'recuperation', dessous: m.phase, apres: prise.course } : {});
    return suivante ? { phase: 'entretien', saison: null, vers: suivante } : null;
  }
  // Phase d'un jour (fond du Calendrier) : Récupération pour les seuls jours de récupération, sinon la phase de sa semaine.
  function phaseDuJour(ps, jour) {
    if (ps.reperes.some(r => jour >= r.recupDebut && jour <= r.recupFin)) return 'recuperation';
    const x = phaseDe(ps, lundiDe(jour));
    return x ? x.dessous || x.phase : null;
  }

  // ----- Trajectoire du plan (spécification Préparation, § 4.1) -----
  // Pour chaque semaine de la saison, à partir de la semaine en cours : volume (km), sortie longue (km) et son D+ (m), calculés par
  // des règles (jamais par l'IA), que l'IA suit bloc après bloc et que les garde-fous vérifient. Rien n'est rangé.
  const SL_PART = 0.8;                       // sortie longue visée : 80 % de la distance de l'Objectif
  const HAUSSE = 1.1;                        // une séance : au plus 110 % de la plus longue des 30 jours d'avant
  const ALLEGEMENT = 0.7;                    // allègement : 70 % de la semaine de charge d'avant
  const AFFUTAGE = [0.58, 0.40];             // affûtage : part de la référence fixe, 1re semaine puis semaine du jour J
  const ALTERNANCE = 0.8;                    // une fois la sortie longue visée atteinte, une semaine de charge sur deux à 80 %
  // Plafond de durée de la sortie longue, en minutes, selon le format de l'Objectif.
  const PLAFOND_SL = { route_5km: 180, route_10km: 180, route_20km: 180, route_semi: 180, trail_court: 180, route_marathon: 240, trail_long: 240, route_100km: 300, trail_ultra: 300 };
  const plafondSL = c => PLAFOND_SL[c && c.format] || 240;
  // D+ maximal d'une sortie selon le terrain du profil (sans terrain : pas de plafond).
  const PLAFOND_DPLUS = { plat: 0, cotes: 50, vallonne: 500, montagne: Infinity };
  // Milieu des tranches déclarées dans le profil (borne basse pour la dernière) : volume en km, plus longue sortie en minutes.
  // La déclaration fixe le départ ; les séances faites ne peuvent que le relever (§ 4.1).
  const V0_TRANCHE = { inconnu: 10, '0-20': 10, '20-40': 30, '40-60': 50, '60-80': 70, '80+': 80 };
  const SL0_TRANCHE = { '-1h': 45, '1h-1h30': 75, '1h30-2h': 105, '2-3h': 150, '3h+': 180 };
  const bas05 = x => Math.floor(x * 2 + 1e-9) / 2, pres05 = x => Math.round(x * 2) / 2, d10 = x => Math.round(x / 10) * 10;
  // Vitesse d'endurance (km/h) d'après le repère d'allure : 65 % de la VMA ; VMA estimée d'un temps de course
  // (10 km à 90 %, semi à 85 %, marathon à 80 % de la VMA) ; sans repère, 8 km/h.
  function vitesseEndurance(pr) {
    pr = pr || {};
    const v = (km, s, part) => (s > 0 ? km / (s / 3600) / part : null);
    const vma = pr.allure_type === 'vma' ? Number(pr.vma) : pr.allure_type === '5km' ? v(5, pr.temps_5km_s, 0.95) : pr.allure_type === '10km' ? v(10, pr.temps_10km_s, 0.9) : pr.allure_type === 'semi' ? v(21.0975, pr.temps_semi_s, 0.85) : pr.allure_type === 'marathon' ? v(42.195, pr.temps_marathon_s, 0.8) : null;
    return vma > 0 ? vma * 0.65 : 8;
  }
  // VMA (km/h) tirée du repère d'allure (VMA, ou temps converti comme ci-dessus) ; null sans repère.
  function vmaDe(pr) {
    pr = pr || {};
    const v = (km, s, part) => (s > 0 ? km / (s / 3600) / part : null);
    const x = pr.allure_type === 'vma' ? Number(pr.vma) : pr.allure_type === '5km' ? v(5, pr.temps_5km_s, 0.95) : pr.allure_type === '10km' ? v(10, pr.temps_10km_s, 0.9) : pr.allure_type === 'semi' ? v(21.0975, pr.temps_semi_s, 0.85) : pr.allure_type === 'marathon' ? v(42.195, pr.temps_marathon_s, 0.8) : null;
    return x > 0 ? x : null;
  }
  // Temps estimé (secondes) sur une distance (km), d'après le repère d'allure : Riegel (T₂ = T₁ × (D₂ ÷ D₁)^1,06) depuis un temps de course,
  // ou la part de VMA tenue sur la distance (Mes stats, § 3.2) ; null sans repère.
  const REPERE_KM = { '5km': [5, 'temps_5km_s'], '10km': [10, 'temps_10km_s'], semi: [21.0975, 'temps_semi_s'], marathon: [42.195, 'temps_marathon_s'] };
  function tempsEstime(pr, km) {
    pr = pr || {};
    const r = REPERE_KM[pr.allure_type];
    if (r && Number(pr[r[1]]) > 0) return Math.round(Number(pr[r[1]]) * Math.pow(km / r[0], 1.06));
    if (pr.allure_type === 'vma' && Number(pr.vma) > 0) { const part = km <= 5 ? 0.95 : km <= 10 ? 0.9 : km <= 21.1 ? 0.85 : 0.8; return Math.round(km / (Number(pr.vma) * part) * 3600); }
    return null;
  }
  // Distance de course d'une séance (réalisé s'il est saisi) ; 0 pour ce qui n'est pas de la course à pied.
  const kmDe = s => (s && s.type === 'run' ? Number(reel(s).distance_km) || 0 : 0);
  // Semaines d'affûtage de fin de préparation : la suite des dernières semaines en Affûtage ; une autre se calcule en Allègement.
  function affutageFinal(sx) {
    const ws = sx.semaines, fin = new Set();
    for (let i = ws.length - 1; i >= 0 && ws[i].phase === 'affutage'; i--) fin.add(ws[i].lundi);
    return fin;
  }
  const affutageHorsFin = sx => { const fin = affutageFinal(sx); return sx.semaines.filter(w => w.phase === 'affutage' && !fin.has(w.lundi)); };

  // ctx : { courses, seances, profil } ; sx : une saison de planSaison ; aujourdhui : 'AAAA-MM-JJ' (par défaut, aujourd'hui).
  // Rend { slPic, plafondMin, densite, reference, depart, sl0, v0, semaines: Map lundi → { lundi, phase, volume, sortieLongue, dplus, qualite, course } }.
  // Départ de la trajectoire : la plus longue des 30 derniers jours (SL₀) et la moyenne des 4 dernières semaines (V₀), sinon les tranches du profil.
  function departDe(ctx, depart) {
    const pr = ctx.profil || {}, faites = (ctx.seances || []).filter(s => s.faite && s.date < depart);
    const courues = (ctx.courses || []).filter(c => c.etat === 'courue' && c.date && c.date < depart && c.date >= addDays(depart, -30)).map(c => Number(c.distance) || 0);
    const sl0Fait = Math.max(0, ...faites.filter(s => s.date >= addDays(depart, -30)).map(kmDe), ...courues);
    const v0Fait = faites.filter(s => s.date >= addDays(depart, -28)).reduce((t, s) => t + kmDe(s), 0) / 4;
    const slDecl = SL0_TRANCHE[pr.sortie_tranche] ? bas05(SL0_TRANCHE[pr.sortie_tranche] / 60 * vitesseEndurance(pr)) : 0, v0Decl = V0_TRANCHE[pr.volume_tranche] || 0;
    // En durée (trail, § 4.3) : la plus longue séance des 30 jours (minutes), les courses à leur durée estimée, la tranche déclarée.
    const minDe = s => (s && s.type === 'run' ? (Number(reel(s).duree_s) || 0) / 60 : 0);
    const sl0MinFait = Math.max(0, ...faites.filter(s => s.date >= addDays(depart, -30)).map(minDe),
      ...(ctx.courses || []).filter(c => c.etat === 'courue' && c.date && c.date < depart && c.date >= addDays(depart, -30)).map(c => dureeEffort(c, pr)));
    // Le plus haut de la déclaration et du mesuré ; sans l'une ni l'autre : 1 h à la vitesse d'endurance, 10 km.
    return { sl0: Math.max(sl0Fait, slDecl) || bas05(vitesseEndurance(pr)), v0: Math.max(v0Fait, v0Decl) || 10, sl0Min: Math.floor(Math.max(sl0MinFait, SL0_TRANCHE[pr.sortie_tranche] || 0)) || 60 };
  }
  // Trajectoire du maintien (§ 2.1) : sortie longue jusqu'à la visée de la distance d'entretien (110 % au plus de la plus longue des
  // 4 semaines d'avant), puis stable avec l'alternance ; volume tiré des séances (§ 4.3), jamais sous 70 % de V₀ ; Allègement à 70 %.
  const PLANCHER_V0 = 0.7;
  // ----- Une semaine bâtie à partir des séances (§ 4.3) -----
  // Durées d'une séance selon le niveau (minutes) : endurance (minimum, départ, maximum) et minimum d'une séance de qualité.
  const DUREES = { debutant: { min: 20, depart: 30, max: 45, qualite: 30 }, intermediaire: { min: 30, depart: 40, max: 60, qualite: 40 },
    confirme: { min: 40, depart: 45, max: 75, qualite: 45 }, expert: { min: 45, depart: 50, max: 90, qualite: 50 } };
  const dureesDe = pr => DUREES[pr && pr.niveau] || DUREES.intermediaire;
  const sortieMin = pr => dureesDe(pr).min;
  // Engagement (Mon profil) : la quantité. hausse : borne d'une semaine de charge à l'autre ; retour : sous le plus gros volume des 12 mois ;
  // depart : durée de départ des endurances (0 minimum, 1 départ, 2 départ + 10 min) ; garder : toutes les séances gardées à leur minimum.
  const ENGAGEMENTS = { douceur: { hausse: 1.1, retour: 1.1, depart: 0, garder: false }, equilibre: { hausse: 1.1, retour: 1.2, depart: 1, garder: false },
    engage: { hausse: 1.15, retour: 1.2, depart: 2, garder: true } };
  // Le cran qui s'applique : En douceur pendant une blessure en cours ; Équilibré par défaut.
  const engagementDe = pr => (pr && pr.blessure ? 'douceur' : pr && ENGAGEMENTS[pr.engagement] ? pr.engagement : 'equilibre');
  // Règles du cran ; un Débutant Engagé garde la hausse et les qualités d'Équilibré (seule la durée de départ change).
  function regleEngagement(pr) {
    const e = engagementDe(pr);
    if ((pr || {}).niveau === 'debutant' && e === 'engage') return Object.assign({}, ENGAGEMENTS.equilibre, { depart: 2, cle: e });
    return Object.assign({ cle: e }, ENGAGEMENTS[e]);
  }
  // Séances de qualité d'une semaine (§ 4.2, § 4.3) : une avec 3 séances ou moins, pour un Débutant ou En douceur ; deux sinon ;
  // Base : une (Expert ou Engagé : deux) ; Affûtage et Allègement : une.
  function qualitesDe(pr, phase) {
    pr = pr || {};
    const e = regleEngagement(pr);
    if (phase === 'affutage' || phase === 'deload' || phase === 'recuperation') return 1;
    if (e.cle === 'douceur' || (pr.nb_sorties || 0) <= 3 || pr.niveau === 'debutant') return 1;
    if (phase === 'base') return pr.niveau === 'expert' || e.cle === 'engage' ? 2 : 1;
    return 2;
  }
  // Plus gros volume des 12 mois (milieu de la tranche ; « Comme aujourd'hui » : 0).
  const volumeMaxDe = pr => V0_TRANCHE[(pr || {}).volume_max_tranche] || 0;
  // Hausse bornée (§ 4.3) : volume au plus de la semaine de charge qui suit une semaine de volume v.
  const borne = (pr, v) => { const e = regleEngagement(pr); return bas05(Math.max(e.hausse * v, Math.min(e.retour * v, volumeMaxDe(pr)))); };
  const dispoSemaine = pr => Number((pr || {}).duree_max_semaine_min) || Infinity;
  const dispoLongue = pr => Number((pr || {}).duree_max_longue_min) || Infinity;
  // Trois quarts (§ 4.1) : la sortie longue fait au plus 75 % du volume de sa semaine.
  const SL_MAX = 0.75, haut05 = x => Math.ceil(x * 2 - 1e-9) / 2;
  // Une semaine de charge : la sortie longue (km), q qualités, les endurances ; k : rang de la semaine de charge ; cap : hausse bornée.
  // Rend { volume, seances: { qualites, duree_qualite, endurances, duree_endurance, retirees } }.
  function semaineDeCharge(pr, sl, q, k, cap, phase) {
    pr = pr || {};
    const D = dureesDe(pr), e = regleEngagement(pr), ve = vitesseEndurance(pr), n = Math.max(1, pr.nb_sorties || 3), dispo = dispoSemaine(pr);
    const km = m => m / 60 * ve;
    q = Math.max(0, Math.min(q, n - 1));
    // Une qualité dure son travail (seuil ou côtes, § 4.2) plus 25 min d'échauffement et de retour au calme, au moins le minimum du niveau.
    const dq = Math.min(dispo, Math.max(D.qualite, (phase === 'developpement' ? Math.min(35, 15 + 5 * (k - 1)) : 15) + 25));
    const dep = e.depart === 0 ? D.min : e.depart === 1 ? D.depart : Math.min(D.max, D.depart + 10), dmin = Math.min(dispo, D.min);
    let de = Math.max(dmin, Math.min(dispo, D.max, dep + 5 * (Math.max(1, k) - 1))), nE = n - 1 - q, retirees = 0;
    const total = () => sl + km(q * dq + nE * de);
    if (cap > 0 && total() > cap + 0.25) {
      for (;;) {
        if (nE > 0) {
          const possible = (cap - sl - km(q * dq)) / ve * 60 / nE;
          if (possible >= dmin) { de = Math.min(de, Math.floor(possible)); break; }
          if (e.garder) { de = dmin; break; }
          nE--; retirees++;
        } else if (q > 1 && !e.garder) q--;
        else break;
      }
    }
    // Trois quarts : une endurance retirée revient (à son minimum), puis les endurances s'allongent ; sinon le volume monte.
    while (sl > SL_MAX * total() + 1e-9 && retirees > 0) { nE++; retirees--; de = Math.max(de, dmin); }
    if (nE > 0 && sl > SL_MAX * total()) de = Math.min(Math.max(dispo === Infinity ? D.max : dispo, dmin), Math.max(de, Math.ceil((sl / SL_MAX - sl - km(q * dq)) / ve * 60 / nE)));
    if (!nE) de = 0;
    return { volume: Math.max(pres05(total()), haut05(sl / SL_MAX)), seances: { qualites: q, duree_qualite: dq, endurances: nE, duree_endurance: de, retirees } };
  }
  // Allègement (§ 4.3) : chaque séance de la semaine de charge d'avant à 70 % de sa durée, jamais sous son minimum ; si la semaine
  // dépasse alors 77 % de la semaine de charge (70 %, à 10 % près), une endurance est retirée (puis une autre).
  function semaineAllegee(pr, sl, ref) {
    const D = dureesDe(pr), ve = vitesseEndurance(pr), dmin = Math.min(dispoSemaine(pr), D.min);
    const r = (ref && ref.seances) || { qualites: 1, duree_qualite: D.qualite, endurances: 0, duree_endurance: 0 };
    let nE = r.endurances, retirees = 0;
    const de = nE ? Math.max(dmin, Math.floor(ALLEGEMENT * r.duree_endurance)) : 0;
    const q = Math.min(1, r.qualites), dq = q ? Math.max(Math.min(dispoSemaine(pr), D.qualite), Math.floor(ALLEGEMENT * r.duree_qualite)) : 0;
    const total = () => sl + (q * dq + nE * de) / 60 * ve, cible = ref && ref.volume ? ALLEGEMENT * ref.volume : Infinity;
    while (nE > 0 && total() > 1.1 * cible && sl <= SL_MAX * (total() - de / 60 * ve) + 1e-9) { nE--; retirees++; }
    return { volume: Math.max(pres05(total()), haut05(sl / SL_MAX)), seances: { qualites: q, duree_qualite: dq, endurances: nE, duree_endurance: nE ? de : 0, retirees } };
  }
  // Semaine de récupération (§ 3.3) : ni sortie longue ni qualité ; autant de séances, toutes en endurance, et 70 % au plus du volume
  // de la semaine de charge d'avant (une séance de moins quand leur minimum ne tient pas).
  function semaineRecup(pr, ref) {
    const D = dureesDe(pr), ve = vitesseEndurance(pr), dmin = Math.min(dispoSemaine(pr), D.min), cible = ALLEGEMENT * ((ref && ref.volume) || 0);
    const r = (ref && ref.seances) || { qualites: 0, endurances: Math.max(0, ((pr || {}).nb_sorties || 3) - 1) };
    let nE = r.qualites + r.endurances + 1;
    while (nE > 1 && nE * dmin / 60 * ve > cible) nE--;
    const de = Math.max(dmin, Math.min(dispoSemaine(pr), D.max, Math.floor(cible / ve * 60 / nE)));
    return { phase: 'recuperation', volume: pres05(nE * de / 60 * ve), sortieLongue: 0, dplus: 0, qualite: 0, course: null,
      seances: { qualites: 0, duree_qualite: 0, endurances: nE, duree_endurance: de, retirees: 0 } };
  }
  // Les récupérations des courses confirmées, pour la trajectoire d'une saison (la course de la saison à part).
  const recupsPour = (ctx, sx) => ctx.courses.filter(c => c.statut === 'confirmee' && c.role && c.date && c.id !== sx.course.id && c.date < sx.jourJ && (c.etat === 'a_venir' || c.etat === 'courue'))
    .map(c => ({ course: c, recupDebut: addDays(c.date, 1), recupFin: finRecup(c, sx.maintien ? null : sx.premier) }));
  // Affûtage (§ 4.3) : autant de séances que la semaine de charge d'avant, chacune au moins à son minimum.
  function semaineAffutee(pr, vol, sl, ref) {
    const D = dureesDe(pr), ve = vitesseEndurance(pr), r = (ref && ref.seances) || { qualites: 1, endurances: Math.max(0, ((pr || {}).nb_sorties || 3) - 2) };
    const nE = r.endurances + (sl > 0 ? 0 : 1) + Math.max(0, r.qualites - 1), dq = Math.min(dispoSemaine(pr), D.qualite), dmin = Math.min(dispoSemaine(pr), D.min);
    const de = nE ? Math.max(dmin, Math.floor((vol - sl - dq / 60 * ve) / ve * 60 / nE)) : 0;
    return { qualites: 1, duree_qualite: dq, endurances: nE, duree_endurance: de, retirees: 0 };
  }
  // Durée estimée d'une course (minutes) : son km-effort à la vitesse d'endurance.
  const dureeEffort = (c, pr) => ((Number(c.distance) || 0) + (Number(c.dplus) || 0) / 100) / vitesseEndurance(pr) * 60;
  const estTrail = c => String((c && c.format) || '').startsWith('trail');
  // Temps disponible et sortie longue (§ 5.0 bis, n° Q9) : { conseille, limite } en minutes quand la durée déclarée empêche
  // d'atteindre la sortie longue visée de la course ; null sinon.
  function limiteDispo(pr, c) {
    const L = dispoLongue(pr), R = Number(c && c.distance) || 0;
    if (L === Infinity || !R) return null;
    const conseille = Math.min(plafondSL(c), Math.floor(SL_PART * (estTrail(c) ? R + (Number(c.dplus) || 0) / 100 : R) / vitesseEndurance(pr) * 60));
    return conseille > L ? { conseille, limite: L } : null;
  }
  function trajectoireMaintien(ctx, sx, auj) {
    const pr = ctx.profil || {}, depart = lundiDe(auj), { sl0, v0 } = departDe(ctx, depart), slPic = sx.cfg.sl;
    const courseDe = l => ctx.courses.find(c => c.statut === 'confirmee' && c.etat === 'a_venir' && c.date && lundiDe(c.date) === l && c.role);
    const out = new Map(), sls = [], recups = recupsPour(ctx, sx);
    let charge = null, k = 0;
    sx.semaines.filter(w => w.lundi >= depart).forEach(w => {
      let sl, vol, qualite, comp;
      if (recupDeSemaine(recups, ctx.courses, w.lundi, pr)) {
        out.set(w.lundi, Object.assign({ lundi: w.lundi, charge: k, maintien: sx.maintien }, semaineRecup(pr, charge || { volume: v0 })));
        sls.push(0); return;
      }
      if (w.phase === 'entretien') {
        k++;
        sl = Math.max(0, Math.min(slPic, bas05(HAUSSE * Math.max(sl0, ...sls.slice(-4)))));
        if (charge && !charge.course && charge.sortieLongue >= slPic) sl = Math.min(sl, bas05(ALTERNANCE * slPic));
        const s = semaineDeCharge(pr, sl, qualitesDe(pr, 'entretien'), k, borne(pr, charge ? charge.volume : v0), 'entretien');
        vol = Math.max(s.volume, bas05(PLANCHER_V0 * v0)); comp = s.seances; qualite = 1;
      } else {
        const ref = charge || { volume: v0, sortieLongue: sl0 };
        sl = bas05(ALLEGEMENT * ref.sortieLongue);
        const s = semaineAllegee(pr, sl, ref); vol = s.volume; comp = s.seances; qualite = 0;
      }
      const cs = courseDe(w.lundi);
      if (cs) sl = Number(cs.distance) || sl;
      out.set(w.lundi, { lundi: w.lundi, phase: w.phase, volume: vol, sortieLongue: sl, dplus: cs ? Number(cs.dplus) || 0 : 0, qualite, charge: k, maintien: sx.maintien, course: cs ? (roleDe(cs) || 'course') : null, seances: comp });
      sls.push(sl);
      if (w.phase === 'entretien') charge = { volume: vol, sortieLongue: sl, course: !!cs, seances: comp };
    });
    return { slPic, plafondMin: Math.min(sx.cfg.plafond, dispoLongue(pr)), densite: 0, reference: null, depart, sl0, v0, semaines: out, maintien: sx.maintien };
  }

  function trajectoire(ctx, sx, aujourdhui) {
    if (sx && sx.maintien) return trajectoireMaintien(ctx, sx, aujourdhui || iso(new Date()));
    const pr = ctx.profil || {}, auj = aujourdhui || iso(new Date()), depart = lundiDe(auj), ve = vitesseEndurance(pr);
    const obj = sx.course, R = Number(obj.distance) || 0, densite = R > 0 ? (Number(obj.dplus) || 0) / R : 0;
    const trail = estTrail(obj), dispoL = dispoLongue(pr);
    const plafondMin = Math.min(plafondSL(obj), dispoL), plafondD = PLAFOND_DPLUS[pr.terrain] != null ? PLAFOND_DPLUS[pr.terrain] : Infinity;
    // Sortie longue visée : route, 80 % de la distance (km), plafonnée par le temps disponible ; trail, une durée (§ 4.3) :
    // 80 % du km-effort à la vitesse d'endurance, sous le plafond du format et le temps disponible.
    const slPicMin = trail ? Math.min(plafondMin, Math.floor(SL_PART * (R + (Number(obj.dplus) || 0) / 100) / ve * 60)) : null;
    const slPicRoute = dispoL < Infinity ? Math.min(pres05(SL_PART * R), bas05(dispoL / 60 * ve)) : pres05(SL_PART * R);
    // Les courses courues comptent comme des séances (leur distance ; en trail, leur durée estimée).
    const { sl0, v0, sl0Min } = departDe(ctx, depart);
    // Trail : distance estimée d'une sortie de m minutes avec le facteur de D+ f (km-effort ramené au terrain), et son D+.
    const enTrail = (m, f) => {
      const effort = m / 60 * ve; let d = effort / (1 + densite * f / 100), dp = Math.min(plafondD, d10(d * densite * f));
      d = bas05(effort - dp / 100); return { sl: Math.max(0, d), dplus: dp };
    };
    const slPic = trail ? enTrail(slPicMin, 1).sl : slPicRoute;
    const fin = affutageFinal(sx);
    const phaseCalc = w => (w.phase === 'affutage' && !fin.has(w.lundi) ? 'deload' : w.phase);
    const ws = sx.semaines.filter(w => w.lundi >= depart);
    const charges = ws.filter(w => ['base', 'developpement'].includes(phaseCalc(w))).map(w => w.lundi), K = charges.length;
    // § 4.2 : la moitié du développement (sur toute la préparation) et le rang de chaque semaine de charge (progression des doses).
    const devs = sx.semaines.filter(w => phaseCalc(w) === 'developpement').map(w => w.lundi), rangs = sx.semaines.filter(w => ['base', 'developpement'].includes(phaseCalc(w))).map(w => w.lundi);
    // Une course de la semaine (autre que l'Objectif) tient lieu de sortie longue : sa distance, son D+.
    const courseDe = l => ctx.courses.find(c => c.statut === 'confirmee' && c.etat === 'a_venir' && c.date && lundiDe(c.date) === l && c.id !== obj.id);
    const out = new Map(), sls = [];   // sls : sorties longues des semaines calculées, dans l'ordre (km ; minutes en trail)
    let charge = null;                 // dernière semaine de charge : { volume, sortieLongue, slMin, facteur, seances }
    // Volume réel d'une semaine passée (référence d'affûtage quand elle précède le départ).
    const volumeFait = l => (ctx.seances || []).filter(s => s.faite && lundiDe(s.date) === l).reduce((t, s) => t + kmDe(s), 0);
    const premierAff = sx.semaines.find(w => fin.has(w.lundi));
    // Une récupération qui couvre le jour de la sortie longue prend la semaine (§ 3.3) ; les autres gardent leur place dans la montée.
    const recups = recupsPour(ctx, sx), enRecup = l => !!recupDeSemaine(recups, ctx.courses, l, pr);
    let reference = null;
    ws.forEach(w => {
      const ph = phaseCalc(w), j = charges.indexOf(w.lundi) + 1, rang = Math.max(1, rangs.indexOf(w.lundi) + 1);
      if (ph !== 'affutage' && enRecup(w.lundi)) {
        out.set(w.lundi, Object.assign({ lundi: w.lundi, cotes: false, moitie: null, charge: rang }, semaineRecup(pr, charge || { volume: v0 })));
        sls.push(0); return;
      }
      const pic = trail ? slPicMin : slPic, s0 = trail ? sl0Min : sl0, arr = trail ? (x => Math.floor(x + 1e-9)) : bas05;
      const M = Math.max(s0, ...sls.slice(-4));
      let slx, vol, facteur, qualite, comp;   // slx : sortie longue (km ; minutes en trail)
      if (ph === 'base' || ph === 'developpement') {
        slx = Math.max(0, Math.min(pic, arr(HAUSSE * M), arr(s0 + (pic - s0) * j / K)));
        // Sortie longue visée atteinte la semaine de charge d'avant : une semaine sur deux à 80 % (alternance).
        if (charge && !charge.course && charge.slx >= pic) slx = Math.min(slx, arr(ALTERNANCE * pic));
        facteur = 0.5 + 0.5 * j / K; qualite = 1; // Base : une séance courte (côtes courtes ou fartlek), d'intensité modérée
      } else if (ph === 'deload') {
        const ref = charge || { slx: s0, facteur: 0.5 };
        slx = arr(ALLEGEMENT * ref.slx); facteur = ref.facteur; qualite = 0;
      } else { // affûtage de fin de préparation
        // La moitié de la sortie longue visée, ou de la dernière de charge si la visée n'a pas été atteinte.
        slx = w.lundi === lundiDe(sx.jourJ) || enRecup(w.lundi) ? 0 : arr(0.5 * Math.min(pic, charge ? charge.slx : pic)); facteur = 1; qualite = 1;
      }
      let sl, dplus;
      if (trail) ({ sl, dplus } = enTrail(slx, facteur)); else { sl = slx; dplus = Math.min(plafondD, d10(sl * densite * facteur)); }
      if (ph === 'base' || ph === 'developpement') {
        const s = semaineDeCharge(pr, sl, qualitesDe(pr, ph), rang, borne(pr, charge ? charge.volume : v0), ph); vol = s.volume; comp = s.seances;
      } else if (ph === 'deload') {
        const s = semaineAllegee(pr, sl, charge); vol = s.volume; comp = s.seances;
      } else {
        if (reference == null) {
          const k = sx.semaines.indexOf(premierAff), prec = sx.semaines.slice(Math.max(0, k - 3), k).map(x => (out.has(x.lundi) ? out.get(x.lundi).volume : volumeFait(x.lundi)));
          reference = prec.length ? prec.reduce((a, b) => a + b, 0) / prec.length : v0;
        }
        const derniere = w.lundi === lundiDe(sx.jourJ);
        // Semaine du jour J : arrondi au 0,5 km supérieur, pour rester à 40 % au moins de la référence.
        vol = derniere ? Math.ceil(AFFUTAGE[1] * reference * 2 - 1e-9) / 2 : bas05(AFFUTAGE[0] * reference);
        comp = semaineAffutee(pr, vol, sl, charge);
      }
      const cs = courseDe(w.lundi);
      if (cs) { sl = Number(cs.distance) || sl; dplus = Number(cs.dplus) || 0; }
      const di = devs.indexOf(w.lundi);
      const x = { lundi: w.lundi, phase: ph, volume: vol, sortieLongue: sl, dplus, qualite, cotes: trail && ph === 'developpement', course: cs ? (roleDe(cs) || 'course') : null,
        moitie: di < 0 ? null : di < devs.length / 2 ? 1 : 2, charge: Math.max(0, ...sx.semaines.filter(z => rangs.includes(z.lundi) && z.lundi <= w.lundi).map(z => rangs.indexOf(z.lundi) + 1)), seances: comp };
      if (trail && !cs) x.slMin = slx;
      out.set(w.lundi, x); sls.push(slx);
      if (ph === 'base' || ph === 'developpement') charge = { volume: vol, sortieLongue: sl, slx, facteur, course: !!cs, seances: comp };
    });
    return { slPic, slPicMin, trail, plafondMin, densite, reference, depart, sl0, v0, sl0Min, semaines: out };
  }

  // Repères d'un jour : allégé (avant une Préparatoire), repos (veille d'une Plaisir), récupération (après une course).
  const reperesDuJour = (ps, jour) => ps.reperes.flatMap(r => [
    r.allegeDebut && jour >= r.allegeDebut && jour <= r.allegeFin ? { type: 'allege', course: r.course } : null,
    r.repos === jour ? { type: 'repos', course: r.course } : null,
    jour >= r.recupDebut && jour <= r.recupFin ? { type: 'recup', course: r.course, fin: r.recupFin } : null
  ]).filter(Boolean);

  const ecriture = ctx => !ctx.lectureSeule;

  // ----- Une semaine : jours, séances, courses, rendez-vous clés -----
  // opts : { phase, numero, modifiee, autres, liens } ; liens === false : le jour de course n'est pas un lien (déjà sur sa page).
  function semaineHtml(ctx, lundi, opts) {
    const auj = iso(new Date());
    const courses = visibles(ctx.courses, lundi, addDays(lundi, 6), auj);
    const autres = opts.autres || [];
    let jours = '';
    for (let i = 0; i < 7; i++) {
      const jour = addDays(lundi, i), d = parse(jour);
      const cls = ['cal-jr'];
      if (d.getDay() === 0 || d.getDay() === 6) cls.push('we');
      if (jour < auj) cls.push('passe');
      if (jour === auj) cls.push('auj');
      // Jour de course : un lien vers sa page (une course courue : son résultat), sauf sur la page de la course elle-même.
      const courseJour = courses.filter(c => c.date === jour).map(c => {
        const cls = 'cal-jr-course ' + (c.courue ? 'courue' : 'c-' + c.famille + (c.validee ? '-v' : '-n'));
        return opts.liens === false ? '<span class="' + cls + '">' + esc(c.nom) + '</span>'
          : '<a class="' + cls + '" href="' + lienCourse(c.id) + '">' + esc(c.nom) + '</a>';
      }).join('');
      const rdv = ctx.courses.filter(c => aPlan(c) && c.ouverture_inscriptions === jour).map(c =>
        opts.liens === false ? '<span class="cal-rdv">◆ Ouverture des inscriptions · ' + esc(c.course) + '</span>'
          : '<a class="cal-rdv" href="' + lienCourse(c.id) + '">◆ Ouverture des inscriptions · ' + esc(c.course) + '</a>').join('');
      const seances = ctx.seances.filter(s => s.date === jour).map(s =>
        '<div class="cal-se' + (s.faite ? ' faite' : '') + '"><input type="checkbox" data-fait="' + esc(s.id) + '"' + (s.faite ? ' checked' : '') + (ecriture(ctx) ? '' : ' disabled') +
        ' aria-label="Faite">' + (ecriture(ctx)
          ? '<button type="button" class="cal-se-txt" data-edit="' + esc(s.id) + '"><b>' + TYPES[s.type] + '</b> ' + esc(s.libelle) + '</button>'
          : '<span class="cal-se-txt"><b>' + TYPES[s.type] + '</b> ' + esc(s.libelle) + '</span>') + '</div>').join('');
      jours += '<div class="' + cls.join(' ') + '"><span class="cal-jr-nom">' + jourCourt(jour) + '</span>' + courseJour + rdv + seances +
        (ecriture(ctx) ? '<button type="button" class="mrt-rond is-petit cal-plus" data-ajout="' + jour + '" aria-label="Ajouter une séance le ' + longue(jour) + '">' + window.mrtIcone.plus + '</button>' : '') + '</div>';
    }
    // « Semaine 1 · du 16 au 22 nov. » ; sans numéro : « Semaine du 16 au 22 nov. », comme au Calendrier.
    const titre = (opts.numero ? 'Semaine ' + opts.numero + ' · ' : 'Semaine ') + F.semaine(lundi);
    const noms = autres.map(p => p.course.course).join(', ');
    return '<section class="cal-sem ' + (opts.phase ? 'ph-' + opts.phase : 'sans') + '" data-lundi="' + lundi + '"><div class="cal-sem-haut"><h3 class="cal-sem-titre">' + titre + '</h3>' +
      '<span class="cal-sem-phase">' + (opts.phase ? NOM_PHASE[opts.phase] + (opts.modifiee ? ' · modifiée' : '') : 'Sans objectif clair') + '</span>' +
      (autres.length ? '<span class="cal-aussi" title="Semaine aussi dans le plan de : ' + esc(noms) + '">aussi : ' + esc(noms) + '</span>' : '') +
      '</div><div class="cal-sem-jours">' + jours + '</div></section>';
  }

  // Phases consécutives regroupées, une case par groupe, large de ses semaines ; une poignée entre deux cases en édition.
  function frise(plan, interactive) {
    const groupes = [];
    plan.semaines.forEach((s, i) => {
      const g = groupes[groupes.length - 1];
      if (g && g.phase === s.phase) g.fin = i; else groupes.push({ phase: s.phase, debut: i, fin: i });
    });
    return '<div class="cal-frise-defile"><div class="cal-frise' + (interactive ? ' is-edit' : '') + '" style="--n:' + plan.semaines.length + '">' + groupes.map((g, k) =>
      (interactive && k > 0 ? '<i class="cal-poignee" data-bord="' + g.debut + '" title="Glisser pour déplacer la limite"></i>' : '') +
      '<span class="cal-seg ph-' + g.phase + '" style="flex:' + (g.fin - g.debut + 1) + '" title="' + NOM_PHASE[g.phase] + ' : ' + (g.fin - g.debut + 1) + ' sem.">' +
      '<b>' + NOM_PHASE[g.phase] + '</b><small>' + (g.fin - g.debut + 1) + ' sem.</small></span>').join('') + '</div></div>';
  }

  // ----- Avis sur une course et préparatoire conseillée (spécification Préparation, § 3.5) -----
  // Sources (usages d'entraîneurs, pas des études) : une course de la moitié de l'Objectif environ, quelques semaines avant.
  const SRC = {
    norris: ['Laura Norris', 'https://lauranorrisrunning.com/tune-up-races/'],
    mh: ['Marathon Handbook', 'https://marathonhandbook.com/tune-up-race/'],
    daniels: ['Daniels', 'https://us.humankinetics.com/blogs/excerpt/sample-running-program-from-daniels-running-formula'],
    bosquet: ['Bosquet, 2007', 'https://pubmed.ncbi.nlm.nih.gov/17762369/'],
    parry: ['Coach Parry', 'https://blog.coachparry.com/how-many-marathons-should-you-run-in-a-year-the-truth/']
  };
  // Préparatoire conseillée avant un Objectif : sa distance et sa fenêtre (semaines avant le jour J) ; null : aucune source.
  // Vérifié sur les pages entières (12 nov. 2026) : la moitié de l'Objectif environ, ou un peu plus (Marathon Handbook) ;
  // semi : 10 ou 15 km, 3 à 6 semaines avant ; marathon : semi, 4 à 6 semaines (Marathon Handbook ; 4 à 8 chez Laura Norris) ;
  // ultra : par exemple un 50 km avant un 100 km, 4 à 8 semaines avant (Laura Norris).
  function fenetreConseillee(o) {
    const d = Number(o.distance) || 0;
    if (famille(o) === 'trail') {
      if (d >= 130) return { texte: 'un trail d\'environ 80 km, sur un terrain proche', min: 4, max: 8, sources: [SRC.mh, SRC.norris] };
      if (d >= 60) return { texte: 'un trail d\'environ 50 km, sur un terrain proche', min: 4, max: 8, sources: [SRC.norris, SRC.mh] };
      if (d >= 42) return { texte: 'un trail de 21 à 30 km, sur un terrain proche', min: 4, max: 6, sources: [SRC.mh, SRC.norris] };
      return null;
    }
    if (d >= 42) return { texte: 'un semi-marathon', min: 4, max: 6, sources: [SRC.mh, SRC.norris] };
    if (d >= 21) return { texte: 'un 10 km ou un 15 km', min: 3, max: 6, sources: [SRC.norris, SRC.mh] };
    return null;
  }
  const SOURCES_ALERTE = { 'recup-affutage': [SRC.daniels, SRC.bosquet], 'prepa-proche': [SRC.mh, SRC.norris], 'plus-longue': [], proches: [SRC.parry] };
  // Texte d'une alerte (§ 3.4) : une ligne, le fait et, entre parenthèses, ce qui est conseillé ; nom(c) écrit le nom d'une course.
  function texteAlerte(a, nom) {
    if (a.type === 'proches') return nom(a.autre) + ' et ' + nom(a.course) + ' : ' + a.semaines + ' semaines d\'écart (12 conseillées)';
    if (a.type === 'recup-affutage') return nom(a.course) + ' : récupération jusqu\'au ' + longue(a.fin) + ', sur l\'affûtage de ' + nom(a.autre);
    if (a.type === 'prepa-proche') return nom(a.course) + ' : à ' + a.jours + ' jours de ' + nom(a.autre) + ' (' + a.conseillees + ' semaines conseillées)';
    return nom(a.course) + ' est plus dure que ' + nom(a.autre);
  }
  // Une option est jugée comme si elle était confirmée : c'est ce qui aide à décider.
  const avecCourse = (ctx, c) => Object.assign({}, ctx, { courses: ctx.courses.filter(x => x.id !== c.id).concat([Object.assign({}, c, { statut: 'confirmee' })]) });
  const aJuger = c => !!c.date && c.etat === 'a_venir' && (c.statut === 'confirmee' || c.statut === 'option');
  // Avis sur une course à venir qui n'est pas un Objectif : conseillee, possible ou deconseillee (null : hors saison),
  // par rapport à l'Objectif de sa saison (ou au suivant) ; plaisirAide : passer en Plaisir ferait tomber ses alertes.
  function avisCourse(ctx, c) {
    if (!aJuger(c) || !roleDe(c) || roleDe(c) === 'objectif') return null;
    const alertesDe = cc => planSaison(avecCourse(ctx, cc)).alertes.filter(a => a.course.id === c.id && a.type !== 'proches');
    const ps = planSaison(avecCourse(ctx, c)), sx = ps.saisons.find(x => x.jourJ >= c.date);
    if (!sx) return { niveau: null };
    const role = roleDe(c), alertes = alertesDe(c), ecart = ecartJours(c.date, sx.jourJ), f = fenetreConseillee(sx.course);
    const r = { niveau: 'possible', role, objectif: sx.course, semaines: Math.floor(ecart / 7), fenetre: f, alerte: alertes[0] || null, jours: joursRecup(c) };
    if (alertes.length) {
      r.niveau = 'deconseillee';
      r.plaisirAide = role === 'preparatoire' && !alertesDe(Object.assign({}, c, { role: 'plaisir' })).length;
    } else if (role === 'preparatoire' && f && r.semaines >= f.min && r.semaines <= f.max) r.niveau = 'conseillee'; // en semaines entières, comme elles s'affichent
    return r;
  }
  const NIVEAUX = { conseillee: 'Conseillée', possible: 'Possible', deconseillee: 'Déconseillée' };
  const PICTO_AVIS = { conseillee: 'valide', possible: 'attention', deconseillee: 'interdit' };
  // Raison d'un avis (HTML) et ses sources ; nom(c) écrit le nom d'une course.
  function raisonAvis(av, nom) {
    if (av.niveau === 'deconseillee') return { html: texteAlerte(av.alerte, nom), sources: SOURCES_ALERTE[av.alerte.type] || [] };
    if (av.role === 'plaisir') return { html: 'Sans affûtage ; récupération finie avant l\'affûtage de ' + nom(av.objectif), sources: [SRC.daniels] };
    const avant = av.semaines + ' semaines avant ' + nom(av.objectif);
    if (!av.fenetre) return { html: avant + ' (aucune fenêtre conseillée pour cet Objectif)', sources: [] };
    return { html: avant + (av.niveau === 'conseillee' ? ' : dans la fenêtre conseillée (' : ' (conseillé : ') + av.fenetre.min + ' à ' + av.fenetre.max + ' semaines)', sources: av.fenetre.sources };
  }
  const sourcesHtml = s => (s.length ? '<span class="pr-sources">Sources : ' + s.map(([n, u]) => '<a class="mrt-lien" href="' + u + '" target="_blank" rel="noopener">' + esc(n) + '</a>').join(', ') + '</span>' : '');
  // Le pourquoi de l'avis en une ou deux phrases, 200 caractères au plus (§ 3.5) : bâti par les règles, jamais par l'IA.
  function commentaireAvis(av) {
    const o = av.objectif.course, j = av.jours + (av.jours > 1 ? ' jours' : ' jour'), mini = 'mini-affûtage de 3 jours';
    let t;
    if (av.niveau === 'deconseillee') {
      const a = av.alerte;
      t = a.type === 'prepa-proche' ? 'Trop proche de ' + o + ' : ' + a.jours + ' jours seulement, pour ' + a.conseillees + ' semaines conseillées. Récupération de ' + j + ' : elle mordrait sur la préparation finale.'
        : a.type === 'recup-affutage' ? 'Sa récupération (' + j + ') irait jusqu\'au ' + longue(a.fin) + ', pendant l\'affûtage de ' + o + ' : les deux dernières semaines doivent rester légères.'
        : 'Plus dure que ' + o + ' : elle fatiguerait plus qu\'elle ne prépare. Récupération de ' + j + '.';
    } else if (av.role === 'plaisir') t = 'Course plaisir : pas d\'affûtage, repos la veille, récupération de ' + j + ' finie avant l\'affûtage de ' + o + '.';
    else if (!av.fenetre) t = 'Aucune fenêtre conseillée pour un Objectif de ce format, et aucun conflit : ' + mini + ', récupération de ' + j + ' finie avant l\'affûtage.';
    else if (av.niveau === 'conseillee') t = av.semaines + ' semaines avant ' + o + ', dans la fenêtre conseillée (' + av.fenetre.min + ' à ' + av.fenetre.max + '). Elle compte comme séance de qualité de sa semaine : ' + mini + ', récupération de ' + j + '.';
    else t = av.semaines + ' semaines avant ' + o + ' : hors de la fenêtre conseillée (' + av.fenetre.min + ' à ' + av.fenetre.max + '), mais sans conflit. ' + mini[0].toUpperCase() + mini.slice(1) + ', récupération de ' + j + ' finie avant l\'affûtage.';
    return t.length > 200 ? t.slice(0, 199).replace(/\s+\S*$/, '') + '…' : t;
  }
  // L'avis : picto et niveau, raison, sources ; dessous, le pourquoi (200 caractères au plus).
  function avisHtml(av, nom) {
    if (!av || !av.niveau) return '';
    const r = raisonAvis(av, nom);
    return '<p class="pr-avis is-' + av.niveau + '"><span class="pr-avis-n">' + window.mrtIcone[PICTO_AVIS[av.niveau]] + NIVEAUX[av.niveau] + '</span>' +
      '<span class="pr-avis-r">' + r.html + '</span>' + sourcesHtml(r.sources) + '</p><p class="pr-avis-c">' + esc(commentaireAvis(av)) + '</p>';
  }
  // Préparatoire conseillée pour un Objectif : sa fenêtre (à partir d'aujourd'hui) et les courses repérées qui y tombent ;
  // null quand l'Objectif n'a pas de fenêtre, qu'elle est passée, ou qu'une Préparatoire conseillée y est déjà.
  function suggestion(ctx, o) {
    const f = fenetreConseillee(o), auj = iso(new Date());
    if (!f) return null;
    const debut = addDays(o.date, -7 * f.max), fin = addDays(o.date, -7 * f.min);
    if (fin < auj) return null;
    if (ctx.courses.some(c => aJuger(c) && roleDe(c) === 'preparatoire' && (avisCourse(ctx, c) || {}).niveau === 'conseillee' && (avisCourse(ctx, c).objectif || {}).id === o.id)) return null;
    const d = debut < auj ? auj : debut;
    return { fenetre: f, debut: d, fin, reperees: ctx.courses.filter(c => c.statut === 'a_surveiller' && c.etat === 'a_venir' && c.date && c.date >= d && c.date <= fin).sort((a, b) => (a.date < b.date ? -1 : 1)) };
  }

  // ----- Fenêtres : séance, « Paramétrer le plan » -----
  // Comme la fiche d'une course (design, § 6) : « Annuler » à gauche et le bouton principal à droite, en haut ; le titre
  // en libellé ; les champs communs (mrt-champ) ; une action à part (« Supprimer », « Recalculer ») seule, en bas.
  // Audit, lot 2c : toutes les fenêtres au modèle de la séance. La croix en haut ferme sans enregistrer (« Fermer sans
  // modifications ? » après une saisie) ; le bouton principal, collé en bas (cal-pied), est le seul qui range.
  const croix = () => '<div class="cal-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-act="annuler" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>';
  const pied = principal => '<div class="cal-pied">' + MESSAGE + principal + '</div>';
  const titreFenetre = t => '<p class="cal-panneau-titre" id="cal-titre">' + t + '</p>';
  // Le message d'une fenêtre (erreur, attente) : dans le pied, au-dessus du bouton touché ; en haut du contenu, il serait hors de l'écran.
  const MESSAGE = '<p class="cal-msg" role="alert"></p>';
  function fenetre(contenu, classe) {
    const voile = document.createElement('div');
    voile.className = 'cal-voile';
    voile.innerHTML = '<div class="cal-panneau ' + (classe || '') + '" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="cal-titre">' + contenu + '</div>';
    document.body.appendChild(voile);
    const echap = e => { if (e.key === 'Escape' && !document.querySelector('.mrt-dialogue')) voile.demander(); };
    voile.fermer = () => { voile.remove(); document.removeEventListener('keydown', echap); retour.retirer(); };
    // Fermer sans enregistrer, par la croix, Échap ou un clic à côté : après une saisie (voile.garde() vrai), on demande d'abord.
    voile.garde = () => false;
    voile.demander = async () => { if (voile.garde() && !(await window.mrtConfirmer(window.mrtAbandon))) return; voile.fermer(); };
    const retour = window.mrtRetour(() => voile.demander()); // retour du navigateur : comme la croix (B30)
    document.addEventListener('keydown', echap);
    voile.addEventListener('mousedown', e => { if (e.target === voile) voile.demander(); });
    return voile;
  }

  // Fenêtre d'une séance ; avec opts.dans (un élément), un écran d'une feuille (Nutrition) : ni barre ni titre (ceux de la
  // feuille), « Enregistrer » collé en bas (mc-pied) ; opts.apres() est appelé après un enregistrement ou une suppression.
  // ----- Retour sur une séance (spécification Préparation, § 5.5) : faite, ressenti, douleur, fatigue, commentaire -----
  // Ressenti : effort perçu de 1 (très facile) à 10 (maximal), une fois la séance faite ; douleur : aucune, légère, forte (et où) ;
  // fatigue du jour : 1 à 5 ; commentaire : 300 caractères au plus, avant comme après la séance.
  const DOULEURS = { aucune: 'Aucune', legere: 'Légère', forte: 'Forte' };
  // Échelle de l'effort perçu (Borg modifiée, de 1 à 10 ; spécification Préparation, § 5.5) : jusqu'à quelle note, le mot affiché, son repère ;
  // en dernier, le type de séance qui va avec, envoyé à l'IA seulement (audit n° 2, lot 6).
  const NIVEAUX_RESSENTI = [
    [2, 'Très facile', 'marche active ou footing de récupération très lent ; respiration par le nez, sans effort', 'Très facile'],
    [4, 'Facile', 'allure confortable, conversation complète sans essoufflement', 'Endurance fondamentale'],
    [6, 'Soutenu', 'respiration plus rapide ; des phrases courtes, la discussion devient hachée', 'Endurance active, tempo'],
    [8, 'Difficile', 'effort inconfortable ; quelques mots isolés', 'Seuil, allure semi-marathon ou 10 km'],
    [9, 'Très difficile', 'proche du maximum ; impossible de parler', 'VMA, fractionné court'],
    [10, 'Maximal', 'effort absolu, intenable plus de quelques secondes', 'Sprint maximal']];
  const niveauRessenti = n => (n ? NIVEAUX_RESSENTI.find(x => n <= x[0]) : null);
  // Charge d'une séance (méthode de Foster) : ressenti × durée en minutes (la durée est en secondes), en unités arbitraires (UA) ; envoyée à l'IA, jamais affichée (unité inconnue du coureur).
  const charge = (ressenti, sec) => (ressenti && sec ? Math.round(ressenti * sec / 60) : null);
  const ligneRessenti = r => { const nv = niveauRessenti(r); return nv ? '<b>' + r + ' · ' + nv[1] + '</b> : ' + nv[2] + '.' : ''; };
  const pastilles = (nom, valeurs, choisie) => '<div class="ps-coches cal-pastilles" data-groupe="' + nom + '">' + valeurs.map(([v, lib]) =>
    '<button type="button" class="mrt-pastille" data-val="' + v + '" aria-pressed="' + (String(choisie) === String(v)) + '">' + lib + '</button>').join('') + '</div>';
  // Sensations : indépendantes de l'effort ; 1 (très bien) à 5 (très mal), un visage chacune.
  const SENSATIONS = [[1, 'Très bien', 'M4.8 9.4q3.2 3 6.4 0'], [2, 'Bien', 'M5.4 10q2.6 1.8 5.2 0'], [3, 'Moyennes', 'M5.4 10.6h5.2'], [4, 'Pas bien', 'M5.4 11.2q2.6-1.6 5.2 0'], [5, 'Très mal', 'M4.8 11.8q3.2-3 6.4 0']];
  const visage = d => '<svg class="cal-visage" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="5.9" cy="6.4" r="0.9" fill="currentColor"/><circle cx="10.1" cy="6.4" r="0.9" fill="currentColor"/><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  // Sous le curseur encore vide : de quoi choisir (audit, lot 5c).
  const AIDE_EFFORT = 'Glisse le curseur : 1, très facile ; 4, conversation complète ; 6, des phrases courtes ; 8, quelques mots ; 10, effort maximal.';
  const INFOS = {
    effort: 'L\'effort perçu note l\'intensité de la séance, de 1 (très facile) à 10 (maximal) : plus le curseur va loin, plus l\'effort a été dur. La description sous le curseur aide à choisir.',
    sensations: 'Les sensations sont indépendantes de l\'effort : on peut se sentir très bien sur une séance difficile, ou mal sur une séance facile.'
  };
  // « i » : un petit picto dessiné, sans cadre, collé au titre ; il ouvre l'explication (confirmation du site).
  const info = k => '<button type="button" class="cal-info" data-info="' + k + '" aria-label="Explication" title="Explication"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M8 7.2v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="4.9" r="0.85" fill="currentColor"/></svg></button>';
  // Les champs du retour (fenêtre d'une séance et feuille « Effort et sensations ») : effort au curseur, sensations ; la douleur
  // en trois pastilles, « Aucune » d'office, « Où » pour Légère ou Forte ; plus de fatigue du jour (gardée en base, plus demandée).
  function champsRetour(x) {
    const dou = ['legere', 'forte'].includes(x.douleur) ? x.douleur : 'aucune', r = x.ressenti || null;
    return '<div class="cal-champ cal-effort"><span class="cal-titre-info">Effort perçu' + info('effort') + '</span>' +
        '<input type="range" class="cal-curseur' + (r ? '' : ' is-vide') + '" name="ressenti" min="1" max="10" step="1" value="' + (r || 1) + '"' + (r ? '' : ' data-vide="1"') + ' aria-label="Effort perçu, de 1 à 10">' +
        '<p class="cal-ressenti-lib">' + ligneRessenti(r) + '</p></div>' +
      '<div class="cal-champ"><span class="cal-titre-info">Sensations' + info('sensations') + '</span><div class="cal-visages" data-groupe="sensations">' + SENSATIONS.map(([v, lib, d]) =>
        '<button type="button" class="mrt-rond cal-visage-b v-' + v + '" data-val="' + v + '" aria-pressed="' + (String(x.sensations) === String(v)) + '" aria-label="' + lib + '" title="' + lib + '">' + visage(d) + '</button>').join('') + '</div></div>' +
      '<div class="cal-champ"><span>Douleur</span>' + pastilles('douleur', Object.entries(DOULEURS), dou).replace('data-groupe="douleur"', 'data-groupe="douleur" data-requis') + '</div>' +
      '<label class="cal-champ cal-douleur-ou"' + (dou === 'aucune' ? ' hidden' : '') + '><span>Où</span><input class="mrt-champ" name="douleur_ou" maxlength="100" placeholder="ex. genou droit" value="' + esc(x.douleur_ou || '') + '"></label>';
  }
  const champCommentaire = x => '<label class="cal-champ"><span>Commentaire</span><textarea class="mrt-champ" name="commentaire" aria-label="Commentaire" maxlength="300" rows="2" placeholder="ex. genou sensible, pas disponible jeudi">' + esc(x.commentaire || '') + '</textarea><small class="cal-compteur">' + (x.commentaire || '').length + '/300</small></label>';
  // Réalisé d'une séance faite : durée, distance, dénivelé (le prévu en repère), l'allure calculée, fréquence cardiaque moyenne et maximale
  // (repliée derrière « + Fréquence cardiaque » dans la feuille, sauf si elle est déjà remplie).
  // Test de 6 min (§ 4.4) : la distance courue (m) ; elle donne la VMA (distance ÷ 100), rangée dans Mon profil.
  const estTest = x => !!(window.mrtSeancesIA && window.mrtSeancesIA.estTest && window.mrtSeancesIA.estTest(x));
  const champTest = x => (estTest(x) ? '<label class="cal-champ cal-test"><span>Distance en 6 min (m)</span><input class="mrt-champ" name="test_m" inputmode="numeric" placeholder="ex. 1 420" value="' + esc(x.test_m != null ? x.test_m : '') + '"></label>' : '');
  // { erreur } ou les champs à envoyer ({ test_m } ; rien hors d'un test, ou champ vide sur une séance qui n'en avait pas).
  function lireTest(f, s) {
    if (!f.test_m) return {};
    const v = f.test_m.value.replace(/\s/g, ''), n = v === '' ? null : Number(v);
    if (n !== null && !(Number.isInteger(n) && n >= 600 && n <= 3000)) return { erreur: 'La distance en 6 min doit être comprise entre 600 et 3 000 m.' };
    return n !== null || (s && s.test_m != null) ? { test_m: n } : {};
  }
  // Après l'enregistrement : la VMA dans Mon profil (repère d'allure « VMA »), et le message.
  // La ligne du profil est relue (la page, le Calendrier par exemple, ne l'a pas toujours).
  async function rangerTest(ctx, m) {
    if (!m) return;
    const sb = window.mrtSupabase, vma = Math.round(m / 10) / 10, { data } = await sb.from('profil_entrainement').select('*').limit(1);
    // Le plan n'est refait (à partir de la semaine suivante) que si le repère d'allure change (Préparation, § 6).
    const avant = (data && data[0]) || ctx.profil || {}, change = avant.allure_type !== 'vma' || Number(avant.vma) !== vma;
    const ligne = Object.assign({}, avant, { allure_type: 'vma', vma }, change ? { maj: new Date().toISOString() } : {});
    delete ligne.utilisateur;
    const { error } = await sb.from('profil_entrainement').upsert(ligne);
    if (error) return void console.warn(error);
    ctx.profil = Object.assign({}, ctx.profil, { allure_type: 'vma', vma });
    window.mrtConfirmer({ texte: 'VMA de ' + String(vma).replace('.', ',') + ' km/h enregistrée dans Mon profil.', action: 'Fermer', seul: true });
  }
  function realiseHtml(x, replier) {
    const fcRemplie = x.fc_moyenne != null || x.fc_max != null;
    return '<div class="cal-champs3"><label class="cal-champ"><span>Durée</span><input class="mrt-champ" name="duree_reelle" ' + window.mrtFormat.ATTR_DUREE.replace(/placeholder="[^"]*"/, 'placeholder="' + (x.duree_s != null ? window.mrtFormat.duree(x.duree_s) : '00:00:00') + '"') + ' value="' + esc(x.duree_reelle_s != null ? window.mrtFormat.duree(x.duree_reelle_s) : '') + '"></label>' +
    '<label class="cal-champ cal-seul-course"><span>Distance (km)</span><input class="mrt-champ" name="distance_reelle" inputmode="decimal" placeholder="' + esc(x.distance_km != null ? String(x.distance_km).replace('.', ',') : '') + '" value="' + esc(x.distance_reelle_km != null ? String(x.distance_reelle_km).replace('.', ',') : '') + '"></label>' +
    '<label class="cal-champ cal-seul-course cal-seul-dplus"><span>D+ (m)</span><input class="mrt-champ" name="denivele_reel" inputmode="numeric" placeholder="' + esc(x.denivele_m != null ? x.denivele_m : '') + '" value="' + esc(x.denivele_reel_m != null ? x.denivele_reel_m : '') + '"></label></div>' +
    '<p class="cal-allure" aria-live="polite"></p>' + champTest(x) +
    (replier ? '<button type="button" class="mrt-lien cal-fc-ouvrir" data-fc' + (fcRemplie ? ' hidden' : '') + '>' + window.mrtIcone.plus + 'Fréquence cardiaque</button>' : '') +
    '<div class="cal-champs2 cal-fc"' + (replier && !fcRemplie ? ' hidden' : '') + '><label class="cal-champ"><span>FC moyenne (bpm)</span><input class="mrt-champ" name="fc_moyenne" inputmode="numeric" value="' + esc(x.fc_moyenne != null ? x.fc_moyenne : '') + '"></label>' +
    '<label class="cal-champ"><span>FC max (bpm)</span><input class="mrt-champ" name="fc_max" inputmode="numeric" value="' + esc(x.fc_max != null ? x.fc_max : '') + '"></label></div>';
  }
  // Zones d'une séance faite (spécification Préparation, § 5.5 : 28, 56, 9, 31) : une carte titrée chacune ; le gris reste à la lecture.
  const zone = (titre, corps, classe) => '<section class="cal-zone' + (classe ? ' ' + classe : '') + '"><h3 class="cal-zone-t">' + titre + '</h3>' + corps + '</section>';
  // « L'avis du coach » (71 ; C42 pour une course) : deux ou trois phrases de l'IA, dans un cadre à filet d'Accent, avant son analyse.
  const avisCoach = t => '<p class="cal-avis">' + esc(t) + '</p>', TITRE_AVIS = 'L\'avis du coach';
  const zonesRetour = (x, replier) => zone('Ressenti', champsRetour(x)) + zone('Réalisé', realiseHtml(x, replier), 'cal-zone-realise') + zone('Commentaire', champCommentaire(x), 'cal-zone-commentaire');
  // Les zones de la fenêtre d'une séance ; la case « Faite » reste cachée : la bascule « Faite / À faire » en tête la règle (audit, lot 2b).
  function retourHtml(s) {
    const x = s || {}, faite = !!x.faite;
    const kase = '<input type="checkbox" name="faite" hidden' + (faite ? ' checked' : '') + '>';
    return '<div class="cal-retour">' + kase + '<div class="cal-si-faite"' + (faite ? '' : ' hidden') + '>' + zonesRetour(x) + '</div>' +
      (x.analyse_ia && x.avis_ia ? zone(TITRE_AVIS, avisCoach(x.avis_ia), 'cal-analyse-lue') : '') + (x.analyse_ia ? zone('Analyse de MyRunTools', '<p class="cal-analyse-texte">' + esc(x.analyse_ia) + '</p>', 'cal-analyse-lue') : '') + '</div>';
  }
  // Branche le retour : curseur de l'effort (sans note tant qu'il n'a pas bougé), visages et pastilles (une seule choisie par groupe,
  // un second toucher la retire), « i », « + Signaler une douleur », case « faite » (absente de la feuille : la séance y est faite),
  // compteur. Rend la lecture des champs (la fatigue n'y est plus : inchangée en base).
  function brancherRetour(f) {
    const choix = {}, cur = f.querySelector('.cal-curseur');
    f.querySelectorAll('[data-groupe]').forEach(g => { const on = g.querySelector('[aria-pressed="true"]'); choix[g.dataset.groupe] = on ? on.dataset.val : null; });
    const note = () => (cur.dataset.vide ? null : Number(cur.value));
    const majRessenti = () => { f.querySelector('.cal-ressenti-lib').innerHTML = ligneRessenti(note()) || AIDE_EFFORT; cur.classList.toggle('is-vide', !note()); cur.style.setProperty('--pos', note() ? ((note() - 1) / 9 * 100) + '%' : '0%'); };
    majRessenti();
    cur.addEventListener('input', () => { delete cur.dataset.vide; majRessenti(); });
    f.addEventListener('click', e => {
      const i = e.target.closest('[data-info]');
      if (i) return void window.mrtConfirmer({ texte: INFOS[i.dataset.info], action: 'Fermer', seul: true });
      const b = e.target.closest('[data-groupe] [data-val]');
      if (!b) return;
      const grp = b.closest('[data-groupe]'), g = grp.dataset.groupe, deja = choix[g] === b.dataset.val && !grp.hasAttribute('data-requis'); // un groupe requis garde toujours un choix
      choix[g] = deja ? null : b.dataset.val;
      grp.querySelectorAll('[data-val]').forEach(x => x.setAttribute('aria-pressed', String(!deja && x === b)));
      if (g === 'douleur') f.querySelector('.cal-douleur-ou').hidden = !['legere', 'forte'].includes(choix.douleur);
    });
    if (f.faite) f.faite.addEventListener('change', () => { f.querySelector('.cal-si-faite').hidden = !f.faite.checked; });
    f.commentaire.addEventListener('input', () => { f.commentaire.parentElement.querySelector('.cal-compteur').textContent = f.commentaire.value.length + '/300'; });
    return () => {
      const faite = f.faite ? f.faite.checked : true, n = k => (choix[k] == null ? null : Number(choix[k]));
      const dou = faite ? (choix.douleur || 'aucune') : null;
      return { faite, ressenti: faite ? note() : null, sensations: faite ? n('sensations') : null, douleur: dou,
        douleur_ou: ['legere', 'forte'].includes(dou) ? (f.douleur_ou.value.trim() || null) : null, commentaire: f.commentaire.value.trim() || null };
    };
  }
  // Le retour déjà noté sur la séance Strava proposée se retrouve dans la feuille.
  const avecRetour = (s, h) => Object.assign({}, s, Object.fromEntries(window.mrtAssociation.RETOUR.filter(k => s[k] == null && h[k] != null).map(k => [k, h[k]])));
  // Feuille « Effort et sensations » : s'ouvre quand une séance est cochée « faite » (vues du Calendrier, grille de Mon plan,
  // En un coup d'œil, Nutrition). La petite feuille du site (hauteur du contenu ; feuille du bas sur téléphone) ; en tête, le type
  // et le jour en libellé, puis le nom de la séance (avant « : ») et son détail (après) ; « Enregistrer » en bas, l'effort obligatoire.
  // Pas de séance faite sans effort noté : fermer sans enregistrer décoche la séance (sauf si son effort était déjà noté) ;
  // annule() redessine la page appelante, ctx.actualiser à défaut. opts.strava : la séance Strava qui vient de lui être associée (« Associer
  // une séance ») ; son réalisé se lit, rien d'autre n'est proposé, et fermer sans noter laisse la séance faite. opts.proposee : la course reçue
  // de Strava ce jour-là (E19), la séance n'est pas encore faite : « Est-ce cette séance Strava ? » ; « Enregistrer » l'associe et note l'effort,
  // « Non » la garde hors plan, fermer ne change rien (annule() retient que la question a été posée).
  function feuilleRetour(ctx, s, annule, opts) {
    const strava = (opts && opts.strava) || null, proposee = (opts && opts.proposee) || null;
    const lib = String(s.libelle || ''), k = lib.indexOf(' : ') >= 0 ? lib.indexOf(' : ') : lib.indexOf(': ');
    const nom = k > 0 ? lib.slice(0, k).trim() : lib, detail = k > 0 ? lib.slice(k + (lib[k] === ' ' ? 3 : 2)).trim() : '';
    // Séance à venir cochée « faite » (prise d'avance) : « Faite » (Aujourd'hui) (son jour), « Aujourd'hui » d'office ; elle se déplace, son jour prévu gardé.
    const aujourdhui = iso(new Date()), aVenir = !!s.date && s.date > aujourdhui, jourPrevu = F.date(s.date, { semaine: true, annee: false });
    const voile = document.createElement('div');
    voile.className = 'mc-voile';
    voile.innerHTML = '<div class="mc-panneau mc-etroit mc-court cal-feuille-retour" role="dialog" aria-modal="true" aria-labelledby="cal-retour-nom" tabindex="-1"><div class="mc-corps">' +
      '<div class="pc-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
      '<p class="fc-libelle">' + esc(TYPES[s.type] || '') + ' · ' + esc(jourPrevu) + '</p>' +
      '<h2 class="cal-retour-nom" id="cal-retour-nom">' + esc(nom.charAt(0).toUpperCase() + nom.slice(1)) + '</h2>' +
      (detail ? '<p class="cal-retour-detail">' + esc(detail.charAt(0).toUpperCase() + detail.slice(1)) + '</p>' : '') +
      '<form class="cal-ecran" novalidate>' + (strava ? '<div class="cal-strava is-associee">' + window.mrtAssociation.lignes('Associée à ta séance Strava', strava) + '</div>' : '<div class="cal-strava" hidden></div>') + (aVenir ? '<div class="cal-champ cal-jour-fait"><span>Faite</span>' +
        pastilles('jour_fait', [[aujourdhui, 'Aujourd\'hui'], [s.date, jourPrevu.charAt(0).toUpperCase() + jourPrevu.slice(1)]], aujourdhui).replace('data-groupe="jour_fait"', 'data-groupe="jour_fait" data-requis') + '</div>' : '') +
        zonesRetour(proposee ? avecRetour(s, proposee) : s, true) +
      '<div class="mc-pied">' + MESSAGE + '<button type="submit" class="mrt-btn is-principal">Enregistrer</button></div></form></div></div>';
    document.body.appendChild(voile);
    document.documentElement.classList.add('mc-ouvert');
    let range = false;
    const fermer = async () => {
      voile.remove(); document.documentElement.classList.remove('mc-ouvert'); document.removeEventListener('keydown', echap);
      if (proposee) { if (!range) annule(); return; }
      if (range || s.ressenti || strava) return;
      const { error } = await window.mrtSupabase.from('seances').update({ faite: false }).eq('id', s.id);
      if (error) console.warn(error);
      if (annule) annule(); else if (ctx.actualiser) await ctx.actualiser();
    };
    const echap = e => { if (e.key === 'Escape' && !document.querySelector('.mrt-dialogue')) fermer(); };
    document.addEventListener('keydown', echap);
    voile.addEventListener('mousedown', e => { if (e.target === voile) fermer(); });
    voile.addEventListener('click', e => { if (e.target.closest('[data-fermer]')) fermer(); });
    const f = voile.querySelector('form'), sansDist = sansDistance(s.type);
    const dureeCh = () => { const d = hms(f.duree_reelle.value); return d != null && !Number.isNaN(d) ? d : (s.duree_s || null); };
    const lire = brancherRetour(f);
    f.querySelectorAll('.cal-seul-course').forEach(x => { x.hidden = sansDist || (x.classList.contains('cal-seul-dplus') && sansDenivele(s.type)); });
    f.querySelector('[data-fc]').addEventListener('click', e => { e.currentTarget.hidden = true; f.querySelector('.cal-fc').hidden = false; f.fc_moyenne.focus(); });
    // Allure moyenne du réalisé (ou du prévu à défaut), mise à jour à la frappe.
    const majAllure = () => {
      const k = nombre(f.distance_reelle.value) != null ? nombre(f.distance_reelle.value) : (s.distance_km != null ? Number(s.distance_km) : null);
      const a = moyenne(s.type, dureeCh(), k);
      f.querySelector('.cal-allure').textContent = a;
    };
    f.addEventListener('input', majAllure); majAllure();
    voile.querySelector('.mc-panneau').focus({ preventScroll: true });
    // Ta séance sur Strava (Mes stats, § 6.1, 52 à 54) : les séances hors plan importées à 3 jours au plus, la plus probable choisie ;
    // le réalisé vient alors d'elle (en lecture) ; « Saisir à la main » rend les champs. Rien à proposer : la feuille d'avant.
    let liste = [], choisie = null, non = false; // non : « Non, la garder hors plan »
    const CHAMPS = { duree_reelle: x => (x.duree_reelle_s ? window.mrtFormat.duree(x.duree_reelle_s) : ''), distance_reelle: x => (x.distance_reelle_km != null ? String(x.distance_reelle_km).replace('.', ',') : ''),
      denivele_reel: x => (x.denivele_reel_m != null ? String(x.denivele_reel_m) : ''), fc_moyenne: x => (x.fc_moyenne != null ? String(x.fc_moyenne) : ''), fc_max: x => (x.fc_max != null ? String(x.fc_max) : '') };
    const avant = {}; Object.keys(CHAMPS).forEach(k => { avant[k] = f[k].value; });
    const appliquer = id => {
      choisie = liste.find(h => h.id === id) || null; non = !!proposee && !choisie;
      f.classList.toggle('is-non', non); // plus rien à noter
      f.querySelectorAll('.cal-strava .ps-choix').forEach(b => { const on = b.dataset.id === (choisie ? choisie.id : ''); b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
      Object.keys(CHAMPS).forEach(k => { f[k].value = choisie ? CHAMPS[k](choisie) : avant[k]; f[k].readOnly = !!choisie; });
      if (choisie && (choisie.fc_moyenne != null || choisie.fc_max != null)) { f.querySelector('[data-fc]').hidden = true; f.querySelector('.cal-fc').hidden = false; }
      majAllure();
    };
    if (strava) { if (s.realise_provenance && s.realise_provenance !== 'saisie') Object.keys(CHAMPS).forEach(k => { f[k].readOnly = true; }); } // un réalisé saisi avant l'association reste à la main
    else if (window.mrtAssociation && s.origine !== 'import') (proposee ? Promise.resolve([proposee]) : window.mrtAssociation.aCocher(ctx, s)).then(l => {
      liste = l;
      if (!liste.length || !voile.isConnected) return;
      const A = window.mrtAssociation, z = f.querySelector('.cal-strava');
      z.innerHTML = '<p class="fc-libelle" id="cal-strava-t">' + (proposee ? 'Est-ce cette séance Strava ?' : 'Ta séance sur Strava') + '</p><div class="ps-groupe-l" role="radiogroup" aria-labelledby="cal-strava-t">' + liste.map(h => {
        const det = [A.km(h), A.duree(h)].filter(Boolean).join(' · ');
        return '<button type="button" class="ps-choix" role="radio" aria-checked="false" data-id="' + esc(h.id) + '"><span class="ps-choix-t">' + esc(A.DATE(h.date) + ' · ' + h.libelle) +
          (det ? '<small>' + esc(det) + '</small>' : '') + '</span><i aria-hidden="true">✓</i></button>';
      }).join('') + '<button type="button" class="ps-choix" role="radio" aria-checked="false" data-id=""><span class="ps-choix-t">' + (proposee ? 'Non, la garder hors plan' : 'Saisir à la main') + '</span><i aria-hidden="true">✓</i></button></div>';
      z.hidden = false;
      z.querySelectorAll('.ps-choix').forEach(b => b.addEventListener('click', () => appliquer(b.dataset.id)));
      appliquer(liste[0].id);
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const m = voile.querySelector('.cal-msg');
      if (non) {
        const b = f.querySelector('[type="submit"]'); b.disabled = true;
        if (!await window.mrtAssociation.garderHorsPlan(proposee)) { b.disabled = false; m.textContent = 'Enregistrement impossible pour l\'instant.'; return; }
        range = true;
        if (ctx.actualiser) await ctx.actualiser();
        return void fermer();
      }
      // Séance Strava choisie : elle est associée (réalisé, activité), puis le retour s'enregistre ; son réalisé ne part pas à l'IA.
      if (choisie) {
        const champs = lire();
        if (!champs.ressenti) return void (m.textContent = 'Note ton effort perçu pour enregistrer la séance faite.');
        ['sensations', 'douleur', 'douleur_ou', 'commentaire'].forEach(k => { if (champs[k] == null && choisie[k] != null) delete champs[k]; }); // un retour déjà saisi sur la séance Strava la suit
        const jf = f.querySelector('[data-groupe="jour_fait"] [aria-pressed="true"]');
        if (jf && jf.dataset.val !== s.date) Object.assign(champs, { date: jf.dataset.val, date_prevue: datePrevue(s, jf.dataset.val) });
        const valider = f.querySelector('[type="submit"]');
        valider.disabled = true;
        m.innerHTML = window.mrtPatience('Association en cours…', 'ligne');
        const echec = () => { valider.disabled = false; m.textContent = 'Enregistrement impossible pour l\'instant.'; };
        const liee = await window.mrtAssociation.associer(s, choisie);
        if (!liee) return echec();
        const { error } = await window.mrtSupabase.from('seances').update(champs).eq('id', s.id);
        if (error) { echec(); console.warn(error); return; }
        range = true;
        if (ctx.actualiser) await ctx.actualiser();
        const notee = Object.assign({}, liee, champs);
        if (analysable(s, notee)) proposerAnalyse(voile, ctx, notee, fermer); else fermer();
        return;
      }
      // Réalisé : mêmes bornes que dans la fenêtre de la séance ; envoyé s'il y en a un (ou s'il y en avait un).
      const dureeR = hms(f.duree_reelle.value), distR = nombre(f.distance_reelle.value), denivR = nombre(f.denivele_reel.value), fcM = nombre(f.fc_moyenne.value), fcX = nombre(f.fc_max.value);
      if (erreurDuree(dureeR, 'réalisée')) return void (m.textContent = erreurDuree(dureeR, 'réalisée'));
      if (!sansDist && distR !== null && !(distR >= 0.1 && distR < 1000)) return void (m.textContent = 'La distance réalisée doit être comprise entre 0,1 et 999 km.');
      if (!sansDist && denivR !== null && !(Number.isInteger(denivR) && denivR >= 1 && denivR < 10000)) return void (m.textContent = 'Le dénivelé réalisé doit être un nombre de mètres entre 1 et 9 999.');
      if ([fcM, fcX].some(x => x !== null && !(Number.isInteger(x) && x >= 30 && x <= 250))) return void (m.textContent = 'La fréquence cardiaque doit être comprise entre 30 et 250 battements par minute.');
      if (fcM !== null && fcX !== null && fcM > fcX) return void (m.textContent = 'La FC moyenne ne peut pas dépasser la FC max.');
      const test = lireTest(f, s);
      if (test.erreur) return void (m.textContent = test.erreur);
      const brut = { duree_reelle_s: dureeR, distance_reelle_km: !sansDist && distR !== null ? Math.round(distR * 10) / 10 : null, denivele_reel_m: sansDist || sansDenivele(s.type) ? null : denivR, fc_moyenne: fcM, fc_max: fcX }, reelChamps = {};
      Object.keys(brut).forEach(k => { if (brut[k] !== null || s[k] != null) reelChamps[k] = brut[k]; });
      realiseSaisi(s, reelChamps);
      const champs = Object.assign(lire(), reelChamps, test);
      if (!champs.ressenti) return void (m.textContent = 'Note ton effort perçu pour enregistrer la séance faite.');
      const jf = f.querySelector('[data-groupe="jour_fait"] [aria-pressed="true"]');
      if (jf && jf.dataset.val !== s.date) Object.assign(champs, { date: jf.dataset.val, date_prevue: datePrevue(s, jf.dataset.val) });
      const { error } = await window.mrtSupabase.from('seances').update(champs).eq('id', s.id);
      if (error) { m.textContent = error.code === 'PGRST204' || /column/i.test(String(error.message || '')) ? 'Enregistrement impossible : la base n\'est pas à jour (une évolution SQL reste à passer).' : 'Enregistrement impossible pour l\'instant.'; console.warn(error); return; }
      range = true;
      if (test.test_m && test.test_m !== s.test_m) await rangerTest(ctx, test.test_m);
      if (ctx.actualiser) await ctx.actualiser();
      // L'effort est noté : l'analyse de l'IA se propose, dans cette même feuille.
      const notee = Object.assign({}, s, champs);
      if (analysable(s, notee)) proposerAnalyse(voile, ctx, notee, fermer); else fermer();
    });
  }

  // ----- Analyse de la séance faite par l'IA (spécification Préparation, § 6.3) -----
  // Jamais lancée d'office : elle se propose une fois l'effort noté (saisie ou séance Strava associée), et seulement si le retour est nouveau ou
  // changé (modifier la date ou la durée ne la propose pas) ; sinon elle se demande dans la fenêtre de la séance (70). Le texte se range sur la
  // séance (colonne « analyse_ia ») ; adapter le plan reste à la demande de l'utilisateur. Un autre sport venu de Strava ne part pas à l'IA.
  const pourIA = s => !!(window.mrtSeancesIA && !(window.mrtPourIA && window.mrtPourIA.horsIA(s)));
  const analysable = (avant, apres) => !!(pourIA(apres) && apres.ressenti && (['ressenti', 'sensations', 'douleur', 'douleur_ou', 'commentaire'].some(k => (avant[k] == null ? null : avant[k]) !== (apres[k] == null ? null : apres[k]))));
  // La zone de l'analyse, à la place du formulaire de la feuille.
  function zoneAnalyse(voile) {
    const f = voile.querySelector('form'), zone = document.createElement('div');
    zone.className = 'cal-analyse'; zone.setAttribute('aria-live', 'polite');
    if (f) f.replaceWith(zone); else voile.querySelector('.mc-corps').appendChild(zone);
    return zone;
  }
  // La proposition (E16 à E18) : la séance est déjà enregistrée, « Fermer » n'appelle pas l'IA ; séance déjà analysée dont le retour a changé : la refaire.
  function proposerAnalyse(voile, ctx, s, fermer) {
    const zone = zoneAnalyse(voile), refaire = !!s.analyse_ia;
    zone.innerHTML = '<p class="cal-analyse-ok">Séance enregistrée.</p><p class="cal-analyse-invite">' + (refaire ? 'Ton retour a changé : veux-tu refaire l\'analyse ?'
      : 'Veux-tu l\'analyse de ta séance ? Tu peux aussi la demander plus tard, en rouvrant la séance.') + '</p>' +
      '<div class="mc-pied">' + (refaire ? window.mrtBoutonIA('Refaire', 'data-analyser', { refaire }) : window.mrtBoutonIA('Analyser', 'data-analyser')) +
      '<button type="button" class="mrt-btn" data-fermer>Fermer</button></div>';
    zone.querySelector('[data-analyser]').addEventListener('click', () => analyseDans(zone, ctx, s, fermer));
    voile.querySelector('.mc-panneau').focus({ preventScroll: true }); // « Enregistrer » a disparu : la feuille garde la main
  }
  async function analyseDans(zone, ctx, s, fermer) {
    zone.innerHTML = window.mrtPatience('Analyse de ta séance avec l\'IA…', 'bloc');
    const r = await window.mrtSeancesIA.analyser(ctx, s);
    if (r.reserve) return fermer();
    if (r.message) { zone.innerHTML = '<p class="cal-msg" role="alert">' + esc(r.message) + '</p>'; return; }
    // L'avis du coach, l'analyse, les questions, puis « Adapter mon plan » collé en bas.
    zone.innerHTML = (r.avis ? '<h3 class="fc-libelle">' + TITRE_AVIS + '</h3>' + avisCoach(r.avis) : '') + '<h3 class="fc-libelle">Analyse de MyRunTools</h3><p class="cal-analyse-texte">' + esc(r.analyse) + '</p>' + (r.adapter ? '<div class="mc-pied"></div>' : '');
    const lue = Object.assign({}, s, { analyse_ia: r.analyse, questions_suggerees: r.questions });
    if (aQuestions(lue)) {
      const q = document.createElement('section');
      zone.querySelector('.cal-analyse-texte').after(q);
      questionsDans(q, ctx, lue);
    }
    if (r.adapter) boutonAdapter(zone.querySelector('.mc-pied'), ctx);
    if (ctx.actualiser) ctx.actualiser();
  }
  // « Adapter mon plan avec l'IA » dans une zone : le bouton, l'attente, puis ce qui s'est passé, à la même place.
  function boutonAdapter(zone, ctx) {
    zone.innerHTML = window.mrtBoutonIA('Adapter mon plan', 'data-adapter', { principal: true });
    zone.querySelector('[data-adapter]').addEventListener('click', async () => {
      zone.innerHTML = window.mrtPatience('Adaptation de ton plan avec l\'IA…', 'bloc');
      // Sur Mon plan, la page suit l'adaptation (ctx.surCommentaire) ; ailleurs, on appelle la réadaptation directement.
      let a;
      if (ctx.surCommentaire) { await ctx.surCommentaire(); a = ctx.ia && ctx.ia.message ? { message: ctx.ia.message } : { id: true }; } else a = await window.mrtSeancesIA.readapter(ctx);
      zone.innerHTML = '<p class="' + (a.id ? 'cal-analyse-ok' : 'cal-msg') + '" role="status">' + esc(a.id ? 'Plan adapté : les séances à venir sont à jour dans Mon plan.' : (a.message || 'Adaptation impossible pour l\'instant.')) + '</p>';
      if (a.id && ctx.actualiser) ctx.actualiser();
    });
  }
  // ----- Tes questions sur l'analyse (spécification Préparation, § 5.5, 63 à 69) -----
  // Trois par séance, pour de bon : la fonction les compte et range la réponse (questions_ia). Le bloc n'existe pas tant que la base n'a pas
  // sa colonne (évolution 077) ; une séance d'un autre sport venue de Strava ne part pas à l'IA : ses réponses se relisent, sans champ.
  const QUESTIONS = 3, MAX_QUESTION = 200;
  const echanges = s => (Array.isArray(s.questions_ia) ? s.questions_ia : []);
  const peutDemander = s => pourIA(s) && echanges(s).length < QUESTIONS;
  const aQuestions = s => !!(s.faite && s.analyse_ia && s.questions_ia !== undefined && (echanges(s).length || peutDemander(s)));
  // surAutre : les mêmes questions sur autre chose qu'une séance (le bilan d'une course, bilan-course.js) ; s porte alors questions_ia et
  // questions_suggerees, surAutre(question) rend la même chose que mrtSeancesIA.demander.
  function questionsDans(zone, ctx, s, surAutre) {
    const envoyer = surAutre || (q => window.mrtSeancesIA.demander(ctx, s, q));
    zone.className = 'cal-lire-bloc cal-questions';
    let saisie = '', enCours = '';
    const dessiner = message => {
      const l = echanges(s), n = l.length + (enCours ? 1 : 0), sugg = (Array.isArray(s.questions_suggerees) ? s.questions_suggerees : []).filter(q => !l.some(x => x.question === q));
      zone.innerHTML = '<div class="cal-questions-tete"><h3 class="cal-lire-titre">Tes questions</h3>' + (n < QUESTIONS && peutDemander(s) ? '<span class="cal-questions-reste">' + (n ? 'Encore ' + (QUESTIONS - n) : QUESTIONS + ' questions possibles') + '</span>' : '') + '</div>' +
        // Une question, sa réponse repliée dessous ; la dernière seule est ouverte.
        l.map((x, i) => '<details class="cal-question mrt-deroule"' + (i === l.length - 1 && !enCours ? ' open' : '') + '><summary><span>' + esc(x.question) + '</span>' + window.mrtIcone.chevronBas + '</summary><p class="cal-lire-txt">' + esc(x.reponse) + '</p></details>').join('') +
        (enCours ? '<p class="cal-question-posee">' + esc(enCours) + '</p>' + window.mrtPatience('Réponse avec l\'IA…', 'bloc') : '') +
        '<div class="cal-questions-adapter"></div>' +
        (enCours || !peutDemander(s) ? '' : '<div class="cal-questions-saisie">' + (sugg.length ? '<div class="cal-questions-sugg" role="group" aria-label="Questions suggérées">' +
            sugg.map(q => '<button type="button" class="mrt-pastille" data-suggestion="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>' : '') +
          '<label class="cal-champ"><textarea class="mrt-champ" aria-label="Ta question" maxlength="' + MAX_QUESTION + '" rows="2" placeholder="Pose ta question…"></textarea><small class="cal-compteur"></small></label>' +
          '<p class="cal-msg" role="alert">' + esc(message || '') + '</p>' + window.mrtBoutonIA('Demander', 'data-demander') + '</div>');
      suivre();
    };
    // Le champ, son compteur, la suggestion choisie et le bouton vont ensemble.
    const suivre = () => {
      const t = zone.querySelector('textarea'); if (!t) return;
      if (t.value !== saisie) t.value = saisie;
      zone.querySelector('.cal-compteur').textContent = saisie.length + '/' + MAX_QUESTION;
      zone.querySelectorAll('[data-suggestion]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.suggestion === saisie.trim())));
      zone.querySelector('[data-demander]').disabled = !saisie.trim();
    };
    const demander = async () => {
      enCours = saisie.trim(); if (!enCours) return;
      dessiner();
      const r = await envoyer(enCours);
      if (r.questions) {
        // La séance de la page suit : rouverte, elle montre l'échange sans relire la base.
        [s].concat((ctx.seances || []).filter(x => x.id === s.id)).forEach(x => { x.questions_ia = r.questions; });
        saisie = '';
      }
      enCours = '';
      dessiner(r.message);
      if (!r.questions) return;
      const der = [...zone.querySelectorAll('.cal-question > summary')].pop();
      if (der) der.focus({ preventScroll: true }); // le lecteur d'écran reprend à la question, sa réponse dessous
      const fenetreDe = zone.closest('.mc-panneau, .cal-panneau');
      if (r.adapter && fenetreDe && !fenetreDe.querySelector('[data-adapter]')) boutonAdapter(zone.querySelector('.cal-questions-adapter'), ctx);
    };
    zone.addEventListener('input', e => { if (e.target.matches('textarea')) { saisie = e.target.value; suivre(); } });
    zone.addEventListener('click', e => {
      const b = e.target.closest('[data-suggestion]');
      if (b) { saisie = b.getAttribute('aria-pressed') === 'true' ? '' : b.dataset.suggestion; suivre(); } // un second toucher la retire
      else if (e.target.closest('[data-demander]')) demander();
    });
    dessiner();
  }
  // La même feuille, ouverte seule : la proposition (séance faite enregistrée dans sa fenêtre, ou associée avec son retour) ;
  // demandee : l'analyse aussitôt (« Analyser avec l'IA » de la fenêtre, 70).
  function feuilleAnalyse(ctx, s, demandee) {
    const l = lireLibelle(s.libelle), voile = document.createElement('div');
    voile.className = 'mc-voile';
    voile.innerHTML = '<div class="mc-panneau mc-etroit mc-court cal-feuille-retour" role="dialog" aria-modal="true" aria-labelledby="cal-retour-nom" tabindex="-1"><div class="mc-corps">' +
      '<div class="pc-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
      '<p class="fc-libelle">' + esc(TYPES[s.type] || '') + ' · ' + esc(F.date(s.date, { semaine: true, annee: false })) + '</p>' +
      '<h2 class="cal-retour-nom" id="cal-retour-nom">' + esc(l.nom.charAt(0).toUpperCase() + l.nom.slice(1)) + '</h2>' +
      (l.detail ? '<p class="cal-retour-detail">' + esc(l.detail.charAt(0).toUpperCase() + l.detail.slice(1)) + '</p>' : '') + '</div></div>';
    document.body.appendChild(voile);
    document.documentElement.classList.add('mc-ouvert');
    const fermer = () => { voile.remove(); document.documentElement.classList.remove('mc-ouvert'); document.removeEventListener('keydown', echap); };
    const echap = e => { if (e.key === 'Escape' && !document.querySelector('.mrt-dialogue')) fermer(); };
    document.addEventListener('keydown', echap);
    voile.addEventListener('mousedown', e => { if (e.target === voile) fermer(); });
    voile.addEventListener('click', e => { if (e.target.closest('[data-fermer]')) fermer(); });
    voile.querySelector('.mc-panneau').focus({ preventScroll: true });
    if (demandee) analyseDans(zoneAnalyse(voile), ctx, s, fermer); else proposerAnalyse(voile, ctx, s, fermer);
  }

  // ----- Déplacer une séance : libre, avec un conseil quand une règle n'est pas respectée (spécification Préparation, § 5.5) -----
  // Les règles sont celles des garde-fous de l'IA (§ 6) : jour de course, veille d'une Plaisir, récupération (séance facile
  // seulement), jour non prévu dans Mon profil, plus de séances dans la semaine que prévu. Rend la liste des conseils.
  async function conseils(ctx, se) {
    const j = se.date, out = [], ps = planSaison(Object.assign({ courses: [], semaines: [] }, ctx));
    let pr = ctx.profil;
    if (pr === undefined) {
      try { const { data } = await window.mrtSupabase.from('profil_entrainement').select('*'); pr = (data && data[0]) || null; } catch (e) { pr = null; }
    }
    pr = pr || {};
    if ((ctx.courses || []).some(c => c.date === j && c.etat === 'a_venir' && c.statut === 'confirmee')) out.push('c\'est un jour de course');
    const reps = reperesDuJour(ps, j);
    if (reps.some(r => r.type === 'repos')) out.push('c\'est la veille d\'une course Plaisir : repos conseillé');
    if (reps.some(r => r.type === 'recup') && se.intensite !== 'facile') out.push('c\'est un jour de récupération : séance facile seulement');
    else if (reps.some(r => r.type === 'recup') && se.type === 'run' && lireLibelle(se.libelle).nom === 'Sortie longue') out.push('c\'est un jour de récupération : pas de sortie longue');
    if (se.type !== 'run' && se.type !== 'renfo') return out; // les règles de la semaine ne portent que sur la course et le renforcement
    const jour = (parse(j).getDay() + 6) % 7 + 1, liste = k => (Array.isArray(pr[k]) ? pr[k].map(Number) : []);
    if (se.type === 'run' && liste('jours_course').length && !liste('jours_course').includes(jour)) out.push('ce jour n\'est pas prévu pour courir (Mon profil)');
    if (se.type === 'renfo' && liste('jours_renfo').length && !liste('jours_renfo').includes(jour)) out.push('ce jour n\'est pas prévu pour le renforcement (Mon profil)');
    const max = se.type === 'run' ? pr.nb_sorties : pr.nb_renfo;
    const n = (ctx.seances || []).filter(x => x.id !== se.id && x.type === se.type && lundiDe(x.date) === lundiDe(j)).length + 1;
    if (max != null && n > max) out.push(n + (se.type === 'run' ? ' séances de course' : ' renforcements') + ' cette semaine pour ' + max + ' prévu' + (max > 1 ? 's' : ''));
    return out;
  }
  // Après un déplacement (fenêtre ou glisser) : les conseils, s'il y en a ; « Revenir au jour d'avant » remet la séance où elle était.
  async function conseiller(ctx, se, avant) {
    const cs = await conseils(ctx, se);
    if (!cs.length) return;
    const garder = await window.mrtConfirmer({ texte: 'Conseil : ' + cs.join(' ; ') + '.', action: 'Garder ce jour', annuler: 'Revenir au jour d\'avant' });
    if (garder) return;
    const { error } = await window.mrtSupabase.from('seances').update({ date: avant.date, date_prevue: avant.date_prevue || null }).eq('id', se.id);
    if (error) console.warn(error);
  }
  // Le jour d'origine reste celui d'avant le premier déplacement ; revenu à ce jour, la séance n'est plus « déplacée ».
  const datePrevue = (s, jour) => { const o = s.date_prevue || s.date; return o === jour ? null : o; };
  // Déplacer une séance (glisser) : à la main de l'utilisateur, dans la semaine en cours seulement (du lundi au dimanche soir).
  const semaineEnCours = jour => lundiDe(jour) === lundiDe(iso(new Date()));
  // Une séance à venir (pas encore faite) se déplace aussi d'une semaine à l'autre, vers aujourd'hui ou plus tard.
  const deplacable = (s, jour) => !!s && ((semaineEnCours(s.date) && (jour == null || semaineEnCours(jour))) ||
    (!s.faite && s.date >= iso(new Date()) && (jour == null || jour >= iso(new Date()))));
  async function deplacer(ctx, id, jour) {
    const s = ctx.seances.find(x => x.id === id);
    if (!s || s.date === jour || ctx.lectureSeule || !deplacable(s, jour)) return;
    // Confirmation avant de déplacer : « Déplacer Sortie longue du samedi 12 déc. au dimanche 13 déc. ? »
    const quand = j => F.date(j, { semaine: true, annee: false });
    if (!(await window.mrtConfirmer({ texte: 'Déplacer « ' + lireLibelle(s.libelle).nom + ' » du ' + quand(s.date) + ' au ' + quand(jour) + ' ?', action: 'Déplacer', annuler: 'Annuler' }))) { ctx.actualiser(); return; }
    const { error } = await window.mrtSupabase.from('seances').update({ date: jour, date_prevue: datePrevue(s, jour) }).eq('id', id);
    if (error) { console.warn(error); return; }
    await conseiller(ctx, Object.assign({}, s, { date: jour }), s);
    ctx.actualiser();
  }

  function ouvrirSeance(ctx, opts) {
    const s = opts.seance, dans = opts.dans, lu = lireLibelle(s ? s.libelle : '');
    const degage = false; // une séance de l'IA garde son origine : son prévu ne se modifie pas
    const verrou = !!(s && s.origine === 'ia'); // le prévu d'une séance de l'IA se lit, il ne s'édite pas 
    // Un seul choix de séance (le type s'en déduit : Renforcement ou course à pied) ; la date seule en tête, puis le détail,
    // puis durée, distance et dénivelé sur une ligne, l'intensité (proposée selon la séance) ; le retour (faite, effort, commentaire) dessous.
    const champDate = '<label class="cal-champ"><span>Date</span><input class="mrt-champ" type="date" name="date" value="' + esc(s ? s.date : opts.date) + '"></label>';
    const champNom = '<label class="cal-champ"><span>Séance</span><select class="mrt-champ" name="nom"></select></label>';
    const champPrecisions = '<label class="cal-champ"><span>Précisions</span><input class="mrt-champ" name="detail" maxlength="80" placeholder="ex. 8 x 1 min en côte" value="' + esc(lu.detail) + '"></label>';
    const champsPrevu = '<label class="cal-champ"><span>Description</span><textarea class="mrt-champ" name="description" maxlength="800" rows="4" placeholder="Le détail de la séance, si besoin">' + esc(s && s.description ? s.description : '') + '</textarea><small class="cal-compteur">' + (s && s.description ? s.description.length : 0) + '/800</small></label>' +
      '<div class="cal-champs3"><label class="cal-champ"><span>Durée</span><input class="mrt-champ" name="duree" ' + window.mrtFormat.ATTR_DUREE + ' value="' + esc(s && s.duree_s != null ? window.mrtFormat.duree(s.duree_s) : '') + '"></label>' +
      '<label class="cal-champ cal-seul-course"><span>Distance (km)</span><input class="mrt-champ" name="distance" inputmode="decimal" value="' + esc(s && s.distance_km != null ? String(s.distance_km).replace('.', ',') : '') + '"></label>' +
      '<label class="cal-champ cal-seul-course cal-seul-dplus"><span>D+ (m)</span><input class="mrt-champ" name="denivele" inputmode="numeric" value="' + esc(s && s.denivele_m != null ? s.denivele_m : '') + '"></label></div>';
    const champIntensite = '<label class="cal-champ cal-intensite"><span>Intensité</span><select class="mrt-champ" name="intensite"><option value="">—</option>' + Object.keys(INTENSITES).map(k => '<option value="' + k + '"' + (s && s.intensite === k ? ' selected' : '') + '>' + INTENSITES[k] + '</option>').join('') + '</select></label>';
    // Séance de l'IA : un texte structuré (le nom, ses précisions, durée, distance, D+, intensité), pas des champs ; les champs existent mais restent cachés.
    // Description : une étape par ligne, numérotée en Accent (une numérotation déjà écrite est reprise telle quelle).
    const etapes = t => { const l = String(t || '').split(/\n+/).map(x => x.trim().replace(/^\d+[.)]\s*/, '')).filter(Boolean); return l.length ? '<ol class="cal-prevu-etapes">' + l.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' : ''; };
    const jourDe = d => F.date(d, { semaine: true, annee: d.slice(0, 4) !== iso(new Date()).slice(0, 4) });
    const chiffre = (lib, val) => '<div><dt>' + lib + '</dt><dd>' + val + '</dd></div>';
    const chiffreIntensite = () => (s.intensite ? chiffre('Intensité', traits(s.intensite) + esc(INTENSITES[s.intensite] || '')) : '');
    // Prévu replié (29) d'une séance faite : son résumé sur une ligne ; déplié, ses chiffres et ses étapes. Toujours pour une séance de l'IA ;
    // pour une séance saisie à la main, s'il apporte quelque chose (une description, ou un réalisé différent) ; jamais pour une séance importée.
    const prevuUtile = () => s.faite && s.origine !== 'import' && (verrou || !!s.description ||
      [['duree_reelle_s', 'duree_s'], ['distance_reelle_km', 'distance_km'], ['denivele_reel_m', 'denivele_m']].some(([a, b]) => s[a] != null && s[b] != null && Number(s[a]) !== Number(s[b])));
    const prevuReplie = () => {
      const duree = sec => window.mrtFormat.duree(sec), course = !sansDistance(s.type), km = course && Number(s.distance_km) > 0, den = course && Number(s.denivele_m) > 0;
      const stats = (s.duree_s ? chiffre('Durée', duree(s.duree_s)) : '') + (km ? chiffre('Distance', esc(String(s.distance_km).replace('.', ',')) + ' km') : '') +
        (den ? chiffre('D+', window.mrtFormat.nombre(s.denivele_m) + ' m') : '') + chiffreIntensite();
      const resume = [s.duree_s ? duree(s.duree_s) : '', km ? String(s.distance_km).replace('.', ',') + ' km' : '', den ? window.mrtFormat.nombre(s.denivele_m) + ' m' : '', INTENSITES[s.intensite] || ''].filter(Boolean).join(' · ');
      return '<details class="cal-prevu-replie"><summary><span class="fc-libelle">Prévu</span><span class="cal-prevu-resume">' + esc(resume) + '</span>' + window.mrtIcone.chevronBas + '</summary>' +
        '<div class="cal-prevu-lecture">' + (stats ? '<dl class="cal-prevu-stats">' + stats + '</dl>' : '') + etapes(s.description) + '</div></details>';
    };
    // Une séance existante s'ouvre en lecture (audit, lot 5c ; audit n° 2, lot 6 : séances de l'IA comprises) ; seule exception, une séance de l'IA
    // faite dont l'effort n'est pas noté : en saisie tout de suite. À faire : « Déplacer » à côté du jour, « Marquer comme faite » en bas.
    const aFaire = !!(s && !s.faite), lire = !!(s && (aFaire || !verrou || s.ressenti));
    const nomLecture = titre => '<h2 class="cal-lire-nom"' + (titre ? ' id="cal-titre"' : '') + '>' + esc(lu.nom) + (lu.detail ? ' · ' + esc(lu.detail) : '') + '</h2>';
    // Le nom, le type et le jour (« Déplacer » ou « Faite »), les chiffres entre deux filets, puis la description, le ressenti (l'effort expliqué), le commentaire et l'analyse.
    const vueLecture = () => {
      const r = reel(s), course = !sansDistance(s.type), nv = s.faite ? niveauRessenti(s.ressenti) : null, prevu = prevuUtile();
      const al = s.faite && s.type === 'run' ? allureTxt(r.duree_s, Number(r.distance_km)) : ''; // l'allure se lit une fois la séance courue
      const chiffres = (r.duree_s ? chiffre('Durée', window.mrtFormat.duree(r.duree_s)) : '') + (course && Number(r.distance_km) > 0 ? chiffre('Distance', esc(String(r.distance_km).replace('.', ',')) + ' km') : '') +
        (course && Number(r.denivele_m) > 0 ? chiffre('D+', window.mrtFormat.nombre(r.denivele_m) + ' m') : '') + (al ? chiffre('Allure', al) : '') + (prevu ? '' : chiffreIntensite()) +
        (s.faite && s.fc_moyenne ? chiffre('FC moyenne', esc(s.fc_moyenne) + ' bpm') : '');
      const bloc = (titre, corps) => '<section class="cal-lire-bloc"><h3 class="cal-lire-titre">' + titre + '</h3>' + corps + '</section>';
      const ligne = (lib, val) => '<div class="cal-lire-ligne"><span class="cal-lire-lib">' + lib + '</span><span class="cal-lire-val">' + val + '</span></div>';
      const sens = s.faite && s.sensations ? SENSATIONS.find(x => x[0] === Number(s.sensations)) : null;
      const ressenti = (nv ? ligne('Effort perçu', '<span class="cal-jauge"><b style="width:' + (s.ressenti * 10) + '%"></b></span>' + esc(s.ressenti + '/10 · ' + nv[1])) +
          '<p class="cal-lire-aide">' + esc(nv[2].charAt(0).toUpperCase() + nv[2].slice(1)) + '.</p>' : s.faite ? '<p class="cal-lire-noter"><button type="button" class="mrt-lien" data-act="noter">Noter l\'effort</button></p>' : '') +
        (sens ? ligne('Sensations', '<span class="cal-lire-visage">' + visage(sens[2]) + '</span>' + esc(sens[1])) : '') +
        (s.faite && s.douleur ? ligne('Douleur', esc((DOULEURS[s.douleur] || '') + (s.douleur_ou ? ' · ' + s.douleur_ou : ''))) : '');
      return '<div class="cal-lire-tete">' + nomLecture(true) +
        '<div class="cal-lire-jour"><p class="cal-lire-sous">' + esc(TYPES[s.type] || '') + ' · <span class="cal-lire-date">' + esc(jourDe(s.date)) + '</span>' + (s.faite ? ' · <b class="cal-lire-faite">✓ Faite</b>' : '') + '</p>' +
          (aFaire ? '<button type="button" class="mrt-lien" data-act="deplacer">Déplacer</button>' : '') + '</div>' +
        (aFaire ? '<div class="cal-deplacer" hidden><input class="mrt-champ" type="date" name="jour" aria-label="Date" value="' + esc(s.date) + '">' +
          '<button type="button" class="mrt-rond cal-deplacer-ok" data-act="deplacer-ok" aria-label="Déplacer la séance" title="Déplacer la séance">' + window.mrtIcone.valide + '</button>' +
          '<button type="button" class="mrt-rond" data-act="deplacer-annuler" aria-label="Annuler" title="Annuler">' + window.mrtIcone.fermer + '</button></div>' : '') + '</div>' +
        '<div class="cal-lire-corps">' + (chiffres ? '<dl class="cal-lire-chiffres">' + chiffres + '</dl>' : '') + (prevu ? prevuReplie() : '') +
        (s.description && !prevu ? bloc('Description', /\n/.test(s.description.trim()) ? etapes(s.description) : '<p class="cal-lire-txt">' + esc(s.description.trim()) + '</p>') : '') + (ressenti ? bloc('Ressenti', ressenti) : '') +
        (s.commentaire ? bloc('Commentaire', '<p class="cal-lire-txt">' + esc(s.commentaire) + '</p>') : '') +
        // L'avis du coach (71) et l'analyse (31) ; pas encore demandée, le bouton qui la lance (70).
        (s.analyse_ia && s.avis_ia ? bloc(TITRE_AVIS, avisCoach(s.avis_ia)) : '') +
        (s.analyse_ia ? bloc('Analyse de MyRunTools', '<p class="cal-lire-txt">' + esc(s.analyse_ia) + '</p>')
          : s.faite && s.ressenti && pourIA(s) && !ctx.lectureSeule ? bloc('Analyse de MyRunTools', window.mrtBoutonIA('Analyser', 'data-act="analyser"')) : '') + (aQuestions(s) ? '<section class="cal-questions"></section>' : '') + '</div>';
    };
    // Le crayon, juste à gauche de la croix (design, § 1) ; pas pour une séance de l'IA à faire : son prévu ne se modifie pas, sa date se déplace.
    const crayon = !lire || (verrou && aFaire) ? '' : '<button type="button" class="mrt-rond" data-act="modifier" aria-label="Modifier la séance" title="Modifier la séance">' + window.mrtIcone.crayon + '</button>';
    // Une seule bascule « Faite / À faire », en tête de la fenêtre, à l'ajout comme à la modification (design, § 1 ; audit, lot 2b).
    const bascule = faite => '<div class="cal-quand cal-pastilles" role="group" aria-label="Faite ou à faire"><button type="button" class="mrt-pastille" data-quand="passee"' +
      (faite === null ? '' : ' aria-pressed="' + faite + '"') + '>Faite</button><button type="button" class="mrt-pastille" data-quand="avenir"' + (faite === null ? '' : ' aria-pressed="' + !faite + '"') + '>À faire</button></div>';
    // Le bouton du bas : « Marquer comme faite » pour une séance à faire (« Associer et noter » quand Strava a une séance à lui associer) ; en saisie, « Enregistrer ».
    const ENREGISTRER = '<button type="submit" class="mrt-btn is-principal">Enregistrer</button>';
    const principal = aFaire ? '<button type="button" class="mrt-btn is-principal" data-act="marquer">Marquer comme faite</button>' : ENREGISTRER;
    const bas = s ? '<div class="cal-bas"><button type="button" class="mrt-btn is-danger" data-act="supprimer">' + POUBELLE + 'Supprimer la séance</button></div>' : '';
    // Saisie. Ajout : « Faite » (séance passée : le réalisé seulement, saisi une fois) ou « À faire » (séance à venir : le prévu) ; présélectionné d'après la date.
    // Modification : tout ; pour une séance de l'IA, le nom et le prévu se lisent, ses champs restent cachés.
    const saisie = verrou ? nomLecture(!lire) + bascule(!!s.faite) + champDate + (s.faite ? prevuReplie() : '') + '<div class="cal-prevu-champs" hidden>' + champNom + champPrecisions + champsPrevu + champIntensite + '</div>' + retourHtml(s)
      : bascule(s ? !!s.faite : null) + '<div class="cal-champs2">' + champDate + champNom + '</div>' + champPrecisions + (s ? champsPrevu : '<div class="cal-prevu-bloc">' + champsPrevu + '</div>') + champIntensite + retourHtml(s);
    const champs = (lire ? '<div class="cal-lire">' + vueLecture() + '</div>' : '') + '<div class="cal-saisie"' + (lire ? ' hidden' : '') + '>' + saisie + '</div>' + bas;
    const piedCache = lire && !aFaire ? ' hidden' : '';
    // Partout la croix en haut et l'action principale collée en bas (§ 5.5, 20 et 27) ; dans une feuille (Nutrition, En un coup d'œil), la croix est celle de la feuille.
    let v;
    if (dans) {
      dans.innerHTML = '<form class="cal-seance cal-ecran" novalidate>' + champs + '<div class="mc-pied"' + piedCache + '>' + MESSAGE + principal + '</div></form>';
      const croixFeuille = dans.closest('.mc-panneau').querySelector('.pc-barre .is-fermer');
      if (crayon) croixFeuille.insertAdjacentHTML('beforebegin', crayon);
      v = { querySelector: q => dans.querySelector(q) || dans.closest('.mc-panneau').querySelector(q), fermer: () => opts.apres && opts.apres() };
    } else {
      v = fenetre('<form novalidate><div class="cal-barre"><span></span><span class="cal-barre-act">' + crayon + '<button type="button" class="mrt-rond is-fermer" data-act="annuler" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></span></div>' +
        (s ? '' : titreFenetre('Ajouter une séance')) + champs + '<div class="cal-pied"' + piedCache + '>' + MESSAGE + principal + '</div></form>', 'cal-seance');
    }
    const f = v.querySelector('form'), msg = v.querySelector('.cal-msg'), retour = brancherRetour(f);
    // Le choix de séance : la liste des courses, puis Renforcement ; un nom libre d'avant la liste reste proposé tel quel (avec son type).
    // Le type s'en déduit ; Renforcement n'a ni distance ni dénivelé.
    const typeOuvert = s ? s.type : (opts.type && TYPES[opts.type] ? opts.type : 'run'); // type proposé par la page qui ouvre la fenêtre (Nutrition)
    const noms = () => NOMS.map(x => x.nom).concat(AUTRES.map(x => x.nom)).concat(s && lu.nom && !lu.def ? [lu.nom] : []);
    // Deux groupes (intitulés non sélectionnables) : la course à pied, puis les autres sports ; un ancien nom libre rejoint le groupe de son type.
    const option = n => '<option value="' + esc(n) + '">' + esc(n) + '</option>', libre = s && lu.nom && !lu.def ? lu.nom : null;
    // Puis les groupes de Strava, dans son ordre (Connexion Strava, § 4 bis).
    f.nom.innerHTML = '<optgroup label="Course à pied">' + NOMS.map(x => option(x.nom)).join('') + (libre && s.type === 'run' ? option(libre) : '') + '</optgroup>' +
      SP.GROUPES.slice(1).map(g => '<optgroup label="' + esc(g) + '">' + AUTRES.filter(x => x.groupe === g).map(x => option(x.nom)).join('') +
        (libre && s.type !== 'run' && SP.groupe(s.type) === g ? option(libre) : '') + '</optgroup>').join('');
    f.nom.value = s && noms().includes(lu.nom) ? lu.nom : (nomsDuType(typeOuvert).find(x => x.type) || NOMS[0]).nom;
    const typeDe = () => { const a = AUTRES.find(x => x.nom === f.nom.value); return a ? a.type : s && !lu.def && f.nom.value === lu.nom ? s.type : 'run'; };
    const montrer = () => v.querySelector('form').querySelectorAll('.cal-seul-course').forEach(e => { e.hidden = sansDistance(typeDe()) || (e.classList.contains('cal-seul-dplus') && sansDenivele(typeDe())); });
    // Un nom choisi propose son intensité (modifiable).
    const proposer = () => { const d = NOMS.concat(AUTRES).find(x => x.nom === f.nom.value); if (d) f.intensite.value = d.intensite; };
    // Séance faite (ajout) : l'intensité ne se demande que si elle compte pour la dépense (natation, vélo) ; une séance à faire, ou modifiée, la garde toujours.
    let quand = null, touchee = false;
    const majIntensite = () => { const c = f.querySelector('.cal-intensite'); if (c) c.hidden = quand === 'passee' && !avecIntensite(typeDe()); };
    f.nom.addEventListener('change', () => { proposer(); montrer(); majIntensite(); });
    if (!s) proposer();
    montrer();
    // Allure moyenne du réalisé (ou du prévu à défaut), mise à jour à la frappe.
    const majAllure = () => {
      const m = hms(f.duree_reelle.value) != null ? hms(f.duree_reelle.value) : hms(f.duree.value), k = nombre(f.distance_reelle.value) != null ? nombre(f.distance_reelle.value) : nombre(f.distance.value);
      const a = moyenne(typeDe(), m, k);
      f.querySelector('.cal-allure').textContent = a;
    };
    f.addEventListener('input', majAllure); majAllure();
    // Bascule Faite / À faire (ajout seulement) : faite = le réalisé seul ; à faire = le prévu seul. Présélectionnée d'après la date (avant aujourd'hui : faite),
    // elle suit la date tant qu'on n'y a pas touché.
    const aujourdhui = iso(new Date());
    if (!s) {
      const defaut = () => (f.date.value && f.date.value <= aujourdhui ? 'passee' : 'avenir'); // aujourd'hui ou avant : faite ; à venir : à faire (d'où qu'on vienne)
      const regler = q => {
        quand = q;
        f.querySelectorAll('[data-quand]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.quand === q)));
        f.querySelector('.cal-prevu-bloc').hidden = q === 'passee';
        f.querySelector('.cal-retour').hidden = q === 'avenir';
        majIntensite();
        f.faite.checked = q === 'passee';
        f.faite.dispatchEvent(new Event('change'));
      };
      regler(defaut());
      f.querySelector('.cal-quand').addEventListener('click', e => { const b = e.target.closest('[data-quand]'); if (b) { touchee = true; regler(b.dataset.quand); } });
      f.date.addEventListener('change', () => { if (!touchee) regler(defaut()); });
    }
    // Modification : la bascule coche ou décoche la case cachée ; les zones du réalisé suivent.
    else f.querySelector('.cal-quand').addEventListener('click', e => {
      const b = e.target.closest('[data-quand]'); if (!b) return;
      f.querySelectorAll('[data-quand]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      f.faite.checked = b.dataset.quand === 'passee'; f.faite.dispatchEvent(new Event('change'));
    });
    f.description.addEventListener('input', () => { f.description.parentElement.querySelector('.cal-compteur').textContent = f.description.value.length + '/800'; });
    // Pas de focus sur un champ : sur téléphone, il ouvrirait le clavier et ferait remonter la fenêtre. La fenêtre prend la main (clavier d'ordinateur).
    if (!dans) v.querySelector('.cal-panneau').focus({ preventScroll: true });
    const sb = window.mrtSupabase;
    // Échec : le message au-dessus du bouton ; une colonne inconnue de la base (évolution SQL pas encore passée) est dite.
    const echec = err => {
      const colonne = err && (err.code === 'PGRST204' || /column|colonne/i.test(String(err.message || '')));
      msg.textContent = colonne ? 'Enregistrement impossible : la base n\'est pas à jour (une évolution SQL reste à passer).' : 'Enregistrement impossible pour l\'instant.';
      console.warn(err);
    };
    // « Annuler » après une saisie : la question « Fermer sans enregistrer », comme la fiche d'une course (design, § 1, Confirmations).
    // Une question à l'IA (63 à 69) n'est pas une modification de la séance.
    const etatSaisie = () => [...f.querySelectorAll('input, select, textarea')].filter(x => !x.closest('.cal-questions')).map(x => (x.type === 'checkbox' || x.type === 'radio' ? x.checked : x.value)).join('\u0001');
    const saisieDepart = etatSaisie();
    if (!dans) { v.garde = () => etatSaisie() !== saisieDepart; v.querySelector('[data-act="annuler"]').addEventListener('click', () => v.demander()); }
    else dans.garde = () => f.isConnected && etatSaisie() !== saisieDepart; // la feuille de Ma nutrition le demande avant de fermer
    // ✎ et « Noter l'effort » : la saisie remplace la lecture, « Enregistrer » le bouton du bas ; le crayon disparaît.
    let enLecture = lire;
    const pied = v.querySelector('.cal-pied, .mc-pied'), boutonModifier = v.querySelector('[data-act="modifier"]');
    const saisir = () => {
      if (aFaire) editer(false);
      enLecture = false;
      f.classList.add('is-saisie');
      f.querySelector('.cal-lire').hidden = true;
      f.querySelector('.cal-saisie').hidden = false;
      if (boutonModifier) boutonModifier.hidden = true;
      if (aFaire) pied.querySelector('.is-principal').outerHTML = ENREGISTRER;
      pied.hidden = false;
      msg.textContent = '';
    };
    if (lire && boutonModifier) boutonModifier.addEventListener('click', saisir);
    const zoneQ = f.querySelector('.cal-questions');
    if (zoneQ) questionsDans(zoneQ, ctx, s);
    if (lire && window.mrtFC) window.mrtFC.montrer(f.querySelector('.cal-lire-corps'), ctx, s); // les battements à viser ou le bilan (72 à 75, § 5.7)
    const demande = f.querySelector('[data-act="analyser"]');
    if (demande) demande.addEventListener('click', () => { v.fermer(); feuilleAnalyse(ctx, s, true); });
    const noter = f.querySelector('[data-act="noter"]');
    if (noter) noter.addEventListener('click', () => { saisir(); f.querySelector('.cal-si-faite').scrollIntoView({ block: 'start' }); });
    // Associer, Dissocier, Voir sur Strava (Mes stats, § 6.1) ; l'encart « Ta séance sur Strava » (§ 5.5, 25).
    if (s && window.mrtAssociation) window.mrtAssociation.fenetre(f, ctx, s, () => v.fermer());
    // « Déplacer » (22), séance à faire : la date à la place de la ligne du jour, le reste estompé et inactif ; ✓ (ou Entrée) la déplace aussitôt
    // (avec le conseil d'un déplacement), ✕ rend la ligne et la date d'avant.
    function editer(on) {
      f.querySelector('.cal-lire-jour').hidden = on; f.querySelector('.cal-deplacer').hidden = !on;
      f.classList.toggle('is-deplace', on); pied.querySelector('.is-principal').disabled = on; msg.textContent = '';
      if (on) f.jour.focus({ preventScroll: true }); else f.jour.value = s.date;
    }
    const deplacerOk = async () => {
      const date = f.jour.value;
      if (!date) return void (msg.textContent = 'Choisis une date.');
      if (date === s.date) return editer(false);
      const champs = { date, date_prevue: datePrevue(s, date) };
      const { error } = await sb.from('seances').update(champs).eq('id', s.id);
      if (error) return echec(error);
      v.fermer();
      await conseiller(ctx, Object.assign({}, s, champs), s);
      await ctx.actualiser();
    };
    if (aFaire) {
      f.querySelector('[data-act="deplacer"]').addEventListener('click', () => editer(true));
      f.querySelector('[data-act="deplacer-annuler"]').addEventListener('click', () => editer(false));
      f.querySelector('[data-act="deplacer-ok"]').addEventListener('click', () => deplacerOk());
      f.jour.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); deplacerOk(); } });
    }
    // « Marquer comme faite » (27) : comme la case d'une vue, la feuille « Effort et sensations » (fermée sans effort, la séance redevient à faire).
    if (aFaire) v.querySelector('[data-act="marquer"]').addEventListener('click', async () => {
      const { error } = await sb.from('seances').update({ faite: true }).eq('id', s.id);
      if (error) return echec(error);
      v.fermer();
      feuilleRetour(ctx, Object.assign({}, s, { faite: true }));
      ctx.actualiser();
    });
    if (s) v.querySelector('[data-act="supprimer"]').addEventListener('click', async e => {
      e.stopPropagation();
      if (!(await window.mrtConfirmer({ texte: 'Supprimer cette séance ?', action: 'Supprimer', danger: true }))) return;
      const { error } = await sb.from('seances').delete().eq('id', s.id);
      if (error) return echec(error);
      v.fermer(); ctx.actualiser();
    });
    f.addEventListener('submit', async e => {
      e.preventDefault(); e.stopPropagation();
      if (enLecture) return;
      const detail = f.detail.value.trim().replace(/\s+/g, ' '), libelle = f.nom.value + (detail ? ' : ' + detail : ''), date = f.date.value;
      if (!date) return void (msg.textContent = 'Choisis une date.');
      const passee = !s && quand === 'passee';
      if (passee && date > aujourdhui) return void (msg.textContent = 'Une séance passée ne peut pas être datée dans le futur : choisis « À faire » ou une autre date.');
      const duree = hms(f.duree.value), distance = nombre(f.distance.value);
      if (erreurDuree(duree, 'prévue')) return void (msg.textContent = erreurDuree(duree, 'prévue'));
      if (!sansDistance(typeDe()) && distance !== null && !(distance >= 0.1 && distance < 1000)) return void (msg.textContent = 'La distance doit être comprise entre 0,1 et 999 km.');
      const type = typeDe(), sansDist = sansDistance(type), sansDen = sansDist || sansDenivele(type), deniv = sansDen ? null : nombre(f.denivele.value);
      if (!sansDist && deniv !== null && !(Number.isInteger(deniv) && deniv >= 1 && deniv < 10000)) return void (msg.textContent = 'Le dénivelé doit être un nombre de mètres entre 1 et 9 999.');
      // Réalisé : seulement d'une séance faite ; envoyé s'il y en a un (ou s'il y en avait un) : la base peut ne pas avoir ses colonnes (évolution 042).
      const faiteCochee = f.faite.checked, dureeR = hms(f.duree_reelle.value), distR = nombre(f.distance_reelle.value), denivR = sansDen ? null : nombre(f.denivele_reel.value), fcM = nombre(f.fc_moyenne.value), fcX = nombre(f.fc_max.value);
      if (faiteCochee) {
        if (!(s && s.faite) && !retour().ressenti) return void (msg.textContent = 'Note ton effort perçu pour marquer la séance faite.');
        if (erreurDuree(dureeR, 'réalisée')) return void (msg.textContent = erreurDuree(dureeR, 'réalisée'));
        if (!sansDist && distR !== null && !(distR >= 0.1 && distR < 1000)) return void (msg.textContent = 'La distance réalisée doit être comprise entre 0,1 et 999 km.');
        if (!sansDist && denivR !== null && !(Number.isInteger(denivR) && denivR >= 1 && denivR < 10000)) return void (msg.textContent = 'Le dénivelé réalisé doit être un nombre de mètres entre 1 et 9 999.');
        if ([fcM, fcX].some(x => x !== null && !(Number.isInteger(x) && x >= 30 && x <= 250))) return void (msg.textContent = 'La fréquence cardiaque doit être comprise entre 30 et 250 battements par minute.');
        if (fcM !== null && fcX !== null && fcM > fcX) return void (msg.textContent = 'La FC moyenne ne peut pas dépasser la FC max.');
      }
      const test = faiteCochee ? lireTest(f, s) : {};
      if (test.erreur) return void (msg.textContent = test.erreur);
      const reelChamps = {}, brut = { duree_reelle_s: faiteCochee ? dureeR : null, distance_reelle_km: faiteCochee && !sansDist && distR !== null ? Math.round(distR * 10) / 10 : null, denivele_reel_m: faiteCochee && !sansDist ? denivR : null, fc_moyenne: faiteCochee ? fcM : null, fc_max: faiteCochee ? fcX : null };
      Object.keys(brut).forEach(k => { if (brut[k] !== null || (s && s[k] != null)) reelChamps[k] = brut[k]; });
      realiseSaisi(s, reelChamps);
      // Description : envoyée s'il y en a une (ou s'il y en avait une) : la base peut ne pas avoir sa colonne (évolution 043).
      const texte = f.description.value.trim(), descChamps = texte || (s && s.description) ? { description: texte || null } : {};
      // Séance passée saisie d'un coup : le réalisé est aussi le chiffre de la séance (comme une séance importée, sans plan) ; pas d'intensité (sauf natation et vélo).
      const dMin = passee ? dureeR : duree, dKm = passee ? distR : distance, dDen = passee ? denivR : deniv;
      const champs = Object.assign({ date, type, libelle, duree_s: dMin, distance_km: sansDist || dKm === null ? null : Math.round(dKm * 10) / 10, intensite: passee && !avecIntensite(type) ? null : f.intensite.value || null }, retour(),
        // Le dénivelé n'est envoyé que s'il y en a un (ou s'il y en avait un) : la base peut ne pas avoir sa colonne (évolution 039).
        !sansDist && dDen !== null ? { denivele_m: dDen } : (s && s.denivele_m != null ? { denivele_m: null } : {}), reelChamps, test, descChamps, degage ? { origine: 'saisie' } : {},
        s ? { date_prevue: date === s.date ? (s.date_prevue || null) : datePrevue(s, date) } : {});
      const connues = new Set((ctx.seances || []).map(x => x.id));
      const { error } = s ? await sb.from('seances').update(champs).eq('id', s.id)
        : await sb.from('seances').insert(Object.assign({ course: opts.course || null }, champs));
      if (error) return echec(error);
      v.fermer();
      if (test.test_m && (!s || test.test_m !== s.test_m)) await rangerTest(ctx, test.test_m);
      if (s && date !== s.date) await conseiller(ctx, Object.assign({}, s, champs), s);
      await ctx.actualiser();
      // Séance faite avec son effort noté : son analyse se propose ; jamais pour une séance à venir. Une séance ajoutée est retrouvée dans
      // les séances relues : l'analyse se range sur elle.
      const rangee = s ? Object.assign({}, s, champs, { date }) : (ctx.seances || []).find(x => !connues.has(x.id) && x.date === date && x.libelle === libelle);
      if (rangee && champs.faite && analysable(s || {}, rangee)) feuilleAnalyse(ctx, rangee);
    });
  }

  // Fenêtre « Préparer » (spécification § 5.3) : durée, frise à glisser, tableau semaine par semaine.
  // Ouverte depuis la page Préparation seulement (design § 12 : un seul lieu de réglage du plan).
  // opts.construire : ouverte par « Construire mon plan avec l'IA » (Personnaliser) ; les phases enregistrées, l'IA propose les séances.
  function ouvrirPreparer(ctx, id, opts) {
    const c = ctx.courses.find(x => x.id === id);
    if (!c) return;
    const draft = { duree: c.prepaSemaines || c.prepaFormat || 12, modifs: modifsDe(ctx.semaines, id) };
    const v = fenetre(croix() + titreFenetre('Régler les phases · ' + esc(c.course)) + '<div class="cal-prep"></div>' +
      '<div class="cal-bas"><button type="button" class="mrt-lien" data-act="recalculer">Revenir aux règles générales</button></div>' +
      pied('<button type="button" class="mrt-btn is-principal" data-act="enregistrer">Enregistrer</button>'), 'cal-preparer');
    const corps = v.querySelector('.cal-prep'), msg = v.querySelector('.cal-msg');
    const courant = () => planDe(c, draft.modifs, draft.duree);

    function dessinerPrep() {
      const plan = courant();
      corps.innerHTML = '<label class="cal-champ cal-duree"><span>Durée en semaines</span><input class="mrt-champ" type="number" min="1" max="52" name="duree" value="' + draft.duree + '"></label>' +
        '<p class="cal-plan-dates">Début : ' + longue(plan.premier) + ' ; jour J : ' + longue(c.date) + (c.prepaFormat ? ' · durée du format : ' + c.prepaFormat + ' sem.' : '') + '</p>' +
        frise(plan, true) +
        // Affûtage réglé hors fin de préparation : calculé en Allègement par la trajectoire (§ 4.1).
        affutageHorsFin(plan).map(w => '<p class="cal-plan-dates">Affûtage seulement en fin de préparation : la semaine ' + w.n + ' sera allégée.</p>').join('') +
        '<div class="cal-tab">' + plan.semaines.map(w => '<div class="cal-tab-l"><span class="cal-tab-sem">Semaine ' + w.n + '<small>' + F.semaine(w.lundi) + '</small></span>' +
          '<select class="mrt-champ is-compact" data-sem="' + w.lundi + '" aria-label="Phase de la semaine ' + w.n + '">' + PHASES.map(p => '<option value="' + p[0] + '"' + (p[0] === w.phase ? ' selected' : '') + '>' + p[1] + '</option>').join('') + '</select></div>').join('') + '</div>';
    }
    dessinerPrep();

    corps.addEventListener('change', e => {
      if (e.target.name === 'duree') {
        const n = Math.round(Number(e.target.value));
        if (n >= 1 && n <= 52) { draft.duree = n; dessinerPrep(); } else e.target.value = draft.duree;
      } else if (e.target.dataset.sem) {
        draft.modifs.set(e.target.dataset.sem, e.target.value);
        dessinerPrep();
      }
    });
    // Frise : glisser la poignée entre deux phases reporte les semaines de l'une sur l'autre.
    corps.addEventListener('pointerdown', e => {
      const poignee = e.target.closest('.cal-poignee');
      if (!poignee) return;
      e.preventDefault();
      const plan = courant(), depart = Number(poignee.dataset.bord), base = new Map(draft.modifs);
      const gauche = plan.semaines[depart - 1].phase, droite = plan.semaines[depart].phase;
      const bouge = ev => {
        const r = corps.querySelector('.cal-frise').getBoundingClientRect();
        const j = Math.max(0, Math.min(plan.n, Math.round((ev.clientX - r.left) / r.width * plan.n)));
        draft.modifs = new Map(base);
        plan.semaines.forEach((s, i) => {
          if (j > depart && i >= depart && i < j) draft.modifs.set(s.lundi, gauche);
          if (j < depart && i >= j && i < depart) draft.modifs.set(s.lundi, droite);
        });
        dessinerPrep();
      };
      const fin = () => { document.removeEventListener('pointermove', bouge); document.removeEventListener('pointerup', fin); };
      document.addEventListener('pointermove', bouge);
      document.addEventListener('pointerup', fin);
    });

    const phasesDepart = JSON.stringify([draft.duree, [...draft.modifs]]);
    v.garde = () => JSON.stringify([draft.duree, [...draft.modifs]]) !== phasesDepart;
    v.querySelector('[data-act="annuler"]').addEventListener('click', () => v.demander());
    v.querySelector('[data-act="recalculer"]').addEventListener('click', async () => {
      if (!(await window.mrtConfirmer({ texte: 'Revenir aux règles générales pour toutes les semaines ?', action: 'Revenir aux règles', danger: true }))) return;
      draft.modifs = new Map();
      dessinerPrep();
    });
    v.querySelector('[data-act="enregistrer"]').addEventListener('click', async ev => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      const lignes = courant().semaines.filter(s => s.phase !== s.regle).map(s => ({ course: id, lundi: s.lundi, phase: s.phase }));
      const sb = window.mrtSupabase;
      let r = await sb.from('courses').update({ prepa_semaines: draft.duree === c.prepaFormat ? null : draft.duree }).eq('id', id);
      if (!r.error) r = await sb.from('plan_semaines').delete().eq('course', id);
      if (!r.error && lignes.length) r = await sb.from('plan_semaines').insert(lignes);
      if (r.error) { msg.textContent = 'Enregistrement impossible pour l\'instant.'; btn.disabled = false; console.warn(r.error); return; }
      // Les phases font partie de la saison : Mon plan propose de se refaire en entier (spécification Préparation, § 6, mise à jour).
      if (ctx.saisonChangee) await ctx.saisonChangee();
      v.fermer(); await ctx.actualiser();
      if (opts && opts.construire && ctx.proposer) ctx.proposer();
    });
  }

  // Événements d'une zone qui contient des semaines : « + », séance à modifier, « Préparer », case « faite ».
  function brancher(root, ctx) {
    // Glisser une séance d'une case à l'autre (ordinateur ; sur téléphone, la date de la fenêtre).
    if (!ctx.lectureSeule) {
      let glisse = null;
      const cible = e => { const c = e.target.closest && e.target.closest('[data-jour], [data-jour-ligne]'); return c && deplacable(ctx.seances.find(x => x.id === glisse), c.dataset.jour || c.dataset.jourLigne) ? c : null; };
      const nettoyer = () => root.querySelectorAll('.is-cible').forEach(x => x.classList.remove('is-cible'));
      root.addEventListener('dragstart', e => { const d = e.target.closest && e.target.closest('[data-drag]'); if (!d) return; glisse = d.dataset.drag; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', glisse); });
      root.addEventListener('dragover', e => { const c = cible(e); if (!c || !glisse) return; e.preventDefault(); if (!c.classList.contains('is-cible')) { nettoyer(); c.classList.add('is-cible'); } });
      root.addEventListener('dragend', () => { glisse = null; nettoyer(); });
      root.addEventListener('drop', e => { const c = cible(e); if (!c || !glisse) return; e.preventDefault(); const id = glisse; glisse = null; nettoyer(); deplacer(ctx, id, c.dataset.jour || c.dataset.jourLigne); });
    }
    root.addEventListener('click', e => {
      const assoc = e.target.closest('[data-associer]');
      if (assoc && window.mrtAssociation) return void window.mrtAssociation.agir(ctx, assoc.dataset.associer, assoc.dataset.avec);
      const ajout = e.target.closest('[data-ajout]'), edit = e.target.closest('[data-edit]'), prep = e.target.closest('[data-preparer]');
      // Toute la carte d'une séance ouvre sa fenêtre, sauf la case « faite » et les liens.
      const carte = !edit && !ajout && !prep && e.target.closest('[data-carte]');
      if (carte && !e.target.closest('input, button, a, label')) ouvrirSeance(ctx, { seance: ctx.seances.find(s => s.id === carte.dataset.carte) });
      else if (ajout) ouvrirSeance(ctx, { date: ajout.dataset.ajout, course: null });
      else if (edit) ouvrirSeance(ctx, { seance: ctx.seances.find(s => s.id === edit.dataset.edit) });
      else if (prep) ouvrirPreparer(ctx, prep.dataset.preparer);
    });
    root.addEventListener('change', async e => {
      const fait = e.target.dataset && e.target.dataset.fait;
      if (!fait) return;
      const { error } = await window.mrtSupabase.from('seances').update({ faite: e.target.checked }).eq('id', fait);
      if (error) { e.target.checked = !e.target.checked; console.warn(error); return; }
      // Cochée « faite » : la feuille « Effort et sensations » s'ouvre aussitôt (la fermer sans enregistrer décoche la séance).
      const s = e.target.checked && (ctx.seances || []).find(x => x.id === fait);
      if (s) feuilleRetour(ctx, Object.assign({}, s, { faite: true }));
      ctx.actualiser();
    });
  }

  window.mrtPreparation = { traits, lisere, reel, allure, deplacable, NOMS, NOM_RENFO, AUTRES, sansDistance, sansDenivele, avecIntensite, nomsDuType, lireLibelle, MOIS, JOURS, PHASES, NOM_PHASE, TYPES, INTENSITES, nombre, fenetre, croix, pied, titreFenetre, iso, parse, addDays, lundiDe, jourCourt, dateCourte, longue, courte, esc, famille, lienCourse,
    ouvrirSeance, deplacer, conseils, champsRetour, champCommentaire, brancherRetour, zone, avisCoach, TITRE_AVIS, questionsDans, boutonAdapter, feuilleRetour, feuilleAnalyse, analysable, SENSATIONS, DOULEURS, NIVEAUX_RESSENTI, niveauRessenti, charge, phasesRegle, planDe, modifsDe, trajectoire, affutageHorsFin, vitesseEndurance, vmaDe, tempsEstime, MAINTIEN, enMaintien, maintienDe, HAUSSE, sortieMin, DUREES, dureesDe, ENGAGEMENTS, engagementDe, regleEngagement, qualitesDe, borne, limiteDispo, estTrail, dureeEffort, V0_TRANCHE, confirmee, aPlan, tousLesPlans, visibles, phaseSemaine, roleDe, kmEffort, joursRecup, planSaison, phaseDe, reperesDuJour, plansDeLaSemaine, semaineHtml, frise, brancher, ouvrirPreparer, REGLAGES,
    fenetreConseillee, minimumDe, derniereCourue, objectifDuMois, recupEnCours, recupsDeSemaine, phraseRecup, phaseDuJour, texteAlerte, avisCourse, avisHtml, commentaireAvis, raisonAvis, sourcesHtml, suggestion, NIVEAUX };
})();
