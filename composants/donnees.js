// ===== Données de l'utilisateur connecté, lues dans Supabase =====
//
// À charger après composants/session.js. mrtPage({ courant }) attend la
// session (sans session, session.js renvoie vers la connexion), lit les
// courses, dessine l'en-tête et le menu, puis rend { session, courses } pour
// la suite de la page, qui dessine son contenu avant que la page (masquée
// jusque-là) ne s'affiche d'un seul coup. Les règles par ligne de la base ne renvoient que les
// lignes de l'utilisateur connecté.
(function () {
  // Catalogue des modules, dans l'ordre par défaut ; page absente = pas encore construit.
  // « En un coup d'œil » (index.html) : un module comme les autres, le premier par défaut ; son « œil » est un picto.
  const MODULES = [
    { nom: 'En un coup d\'œil', page: 'index.html', picto: 'oeil' },
    { nom: 'Objectif', libelle: 'Ma saison', page: 'objectif.html' }, // les courses à venir, rangées en saison ; vue Toutes, en cartes ou en tableau : toutes les courses (l'ancienne page Les courses, audit, lot 4b)
    { nom: 'Calendrier', libelle: 'Mon calendrier', page: 'calendrier.html' }, // ta saison en calendrier, avec tes propres rendez-vous ; juste après Ma saison (audit, lot 5a)
    { nom: 'Préparation', libelle: 'Mon plan', page: 'preparation.html', defaut: false, aide: 'Ta préparation, ses phases, tes courses et les séances proposées.' }, // facultatif : à cocher dans les Préférences ou au pas à pas d'En un coup d'œil
    { nom: 'Nutrition', libelle: 'Ma nutrition', page: 'nutrition.html', defaut: false, aide: 'Ton besoin du jour et ton journal des repas.' }, // facultatif
    { nom: 'Palmarès', libelle: 'Mon palmarès', page: 'palmares.html' },
    { nom: 'Stats', libelle: 'Mes stats', page: 'stats.html', defaut: false, aide: 'Ta progression mois par mois, tes meilleurs temps et une analyse.' }, // facultatif
    { nom: 'Outils', libelle: 'Mes outils', page: 'mes-outils.html', defaut: false, aide: 'Allure selon la chaleur, zones cardiaques et VO2 max.' } // facultatif
  ];
  // Hors des onglets (audit, lot 4c) : Mon profil (la pastille aux initiales, lot 5b ; une ligne de la liste du téléphone) et le Guide (liens « Comment MyRunTools… »,
  // pied de page, liste du téléphone). Une clé « Profil » ou « Guide » encore rangée dans un menu enregistré est ignorée.
  const PLAN = new Set(['option', 'confirmee']); // statuts de la page Objectif
  window.mrtModules = MODULES;
  // Blocs de la page En un coup d'œil, dans l'ordre par défaut ; bientot : pas encore construit (jamais affiché sur la page,
  // annoncé dans les Préférences).
  // Ordre proposé (spécification générale, § 5 bis, 12 déc. 2026) : Prochaine course, Nutrition (Aujourd'hui, Demain compris, est toujours
  // en tête, hors liste). D'ici là retiré (les courses jusqu'au cap
  // sont sur le profil de la saison) ; Demain n'a plus son bloc (12 déc. 2026) : un identifiant « demain » encore enregistré est ignoré.
  window.mrtBlocsAccueil = [
    { id: 'prochaine', nom: 'Prochaine course' },
    { id: 'nutrition', nom: 'Nutrition', module: 'Nutrition' }, // affiché seulement si le module Nutrition est dans le menu
    { id: 'pensebete', nom: 'Pense-bête', bientot: true }
  ];
  // Blocs affichés (audit, lot 5b : plus de choix des blocs) : l'ordre proposé, sans les blocs « bientôt » ;
  // Nutrition seulement si le module est activé. Un choix encore enregistré (preferences.accueil_blocs) est ignoré.
  window.mrtBlocsAffiches = prefs => window.mrtBlocsAccueil.filter(b => !b.bientot && (!b.module || modulesAffiches(prefs).some(m => m.nom === b.module)));
  // Modules du menu (audit, lot 5b) : l'ordre du catalogue, toujours ; le socle (sans « defaut: false ») est toujours là,
  // les options (Mon plan, Ma nutrition, Mes stats, Mes outils) seulement si elles sont activées (leur clé dans preferences.modules).
  // L'ordre enregistré et les modules du socle retirés d'un ancien menu ne comptent plus.
  const OPTIONS = MODULES.filter(m => m.defaut === false).map(m => m.nom);
  window.mrtOptions = OPTIONS;
  const modulesAffiches = prefs => { const choix = new Set((prefs && prefs.modules) || []);
    return MODULES.filter(m => m.page && (m.defaut !== false || choix.has(m.nom))); };
  window.mrtModulesAffiches = modulesAffiches;
  // Liste à enregistrer (preferences.modules) pour activer ou retirer une option.
  window.mrtModulesAvec = (prefs, nom) => { const noms = modulesAffiches(prefs).map(m => m.nom); return MODULES.map(m => m.nom).filter(n => n === nom || noms.includes(n)); };
  window.mrtModulesSans = (prefs, nom) => modulesAffiches(prefs).map(m => m.nom).filter(n => n !== nom);
  // Page de démarrage : celle qui s'ouvre en arrivant sur le site, la seule avec le grand en-tête : En un coup d'œil, premier du menu.
  window.mrtDemarrage = prefs => {
    const premier = modulesAffiches(prefs).find(m => m.page);
    return premier ? premier.page : 'index.html';
  };

  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const plusJoursIso = (iso, n) => { const p = iso.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2] + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

  // Listes de référence (types, formats) : elles ne changent presque jamais ; lues une fois par visite et gardées
  // dans l'onglet (sessionStorage), sous la version du site : une nouvelle version du site les relit.
  const version = () => { const m = document.querySelector('meta[name="site-version"]'); return m ? m.content : ''; };
  const CLE_REFS = 'mrt-refs';
  let refs = null;
  async function lireReferences() {
    if (refs) return refs;
    try {
      const g = JSON.parse(sessionStorage.getItem(CLE_REFS));
      if (g && g.version === version() && g.refs) return (refs = g.refs);
    } catch (e) { /* stockage indisponible */ }
    const db = window.mrtSupabase;
    const [sous, types] = await Promise.all([
      db.from('formats').select('*').order('ordre'),
      db.from('types_course').select('id, libelle, ordre').order('ordre')
    ]);
    for (const r of [sous, types]) if (r.error) throw r.error;
    refs = { types: types.data, sous: sous.data };
    try { sessionStorage.setItem(CLE_REFS, JSON.stringify({ version: version(), refs })); } catch (e) { /* stockage indisponible */ }
    return refs;
  }

  // Courses d'un utilisateur (soi-même, ou un site partagé en lecture seule).
  async function lireCourses(qui) {
    const db = window.mrtSupabase;
    const [courses, circuits, r] = await Promise.all([
      db.from('courses').select('*').eq('utilisateur', qui),
      db.from('courses_circuits').select('*').eq('utilisateur', qui),
      lireReferences()
    ]);
    for (const x of [courses, circuits]) if (x.error) throw x.error;
    const typeLib = Object.fromEntries(r.types.map(t => [t.id, t.libelle]));
    const sc = Object.fromEntries(r.sous.map(x => [x.id, x]));
    return courses.data.map(c => Object.assign({}, c, {
      type: c.format && sc[c.format] ? sc[c.format].type : null,
      typeLibelle: c.format && sc[c.format] ? typeLib[sc[c.format].type] : null,
      formatLibelle: c.format && sc[c.format] ? sc[c.format].libelle : null,
      // Durée de préparation en semaines : celle de la course, sinon celle de son format (vide : pas de préparation).
      prepaFormat: c.format && sc[c.format] && sc[c.format].prepa_semaines != null ? sc[c.format].prepa_semaines : null,
      prepaSemaines: c.prepa_semaines != null ? c.prepa_semaines : (c.format && sc[c.format] && sc[c.format].prepa_semaines != null ? sc[c.format].prepa_semaines : null),
      circuits: circuits.data.filter(x => x.course === c.id)
    }));
  }
  window.mrtReferences = lireReferences;

  // Ce qui vient de la connexion Strava (docs/module-strava-specification.md, § 7) : montré à son seul propriétaire. Sur le site
  // partagé, une séance hors plan reçue de Strava est retirée ; une séance dont le réalisé vient de Strava le perd.
  // IA : tout est envoyé (sauf les autres sports, plus bas), risque accepté le 18 déc. 2026 (docs/todo.md, Points de vigilance) ;
  // pour revenir en arrière, mrtPourIA reprend sansStrava pour les séances et retire les activités de provenance « connexion ».
  const REALISE = ['duree_reelle_s', 'distance_reelle_km', 'denivele_reel_m', 'fc_moyenne', 'fc_max'];
  const sansStrava = seances => (seances || []).filter(s => !(s.origine === 'import' && s.realise_provenance === 'connexion'))
    .map(s => (s.realise_provenance === 'connexion' ? Object.assign({}, s, Object.fromEntries(REALISE.map(k => [k, null]))) : s));
  window.mrtPartage = sansStrava;
  // Autres sports (20 déc. 2026, Connexion Strava, § 7) : une séance d'un sport hors course à pied, marche et randonnée ne part pas
  // à l'IA quand elle vient de Strava (connexion ou export) : hors plan retirée, séance prévue associée sans son réalisé, pas d'analyse ;
  // les activités de pratique « autre » sont retirées. Saisie à la main, elle part comme le reste.
  const deStrava = s => s.realise_provenance === 'connexion' || s.realise_provenance === 'export';
  const horsIA = s => !!s && !!window.mrtSports && !window.mrtSports.ia(s.type) && deStrava(s);
  window.mrtPourIA = {
    horsIA,
    seances: seances => (seances || []).filter(s => !(horsIA(s) && s.origine === 'import'))
      .map(s => (horsIA(s) ? Object.assign({}, s, Object.fromEntries(REALISE.map(k => [k, null]))) : s)),
    activites: activites => (activites || []).filter(a => a.pratique !== 'autre')
  };

  // Calendrier : séances, semaines dont la phase a été modifiée à la main (évolution 009) et profil d'entraînement (le jour de la
  // sortie longue, le maintien) ; le profil n'est lu que par son propriétaire (null sur un site partagé, ou s'il est illisible).
  // Site partagé (qui n'est pas l'utilisateur connecté) : sans ce qui vient de Strava.
  window.mrtLirePlan = async function (qui) {
    const db = window.mrtSupabase;
    const [seances, semaines, moi, profil] = await Promise.all([
      db.from('seances').select('*').eq('utilisateur', qui).order('date'),
      db.from('plan_semaines').select('*').eq('utilisateur', qui),
      window.mrtIdentifiant ? window.mrtIdentifiant() : null,
      db.from('profil_entrainement').select('*').eq('utilisateur', qui)
    ]);
    for (const x of [seances, semaines]) if (x.error) throw x.error;
    return { seances: moi && qui !== moi ? sansStrava(seances.data) : seances.data, semaines: semaines.data, profil: (!profil.error && profil.data && profil.data[0]) || null };
  };

  // Nom affiché : « Course · Parcours », ou la course seule.
  window.mrtNomCourse = c => c.course + (c.parcours && c.parcours !== c.course ? ' · ' + c.parcours : '');

  // En-tête depuis les courses : cap choisi, sinon la course à venir la plus
  // lointaine de la page Objectif (modèle de données, § 7).
  // Courses à venir de la page Objectif, de la plus proche à la plus lointaine :
  // celles qui peuvent servir de cap.
  const parDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  // Dernier jour possible d'une course : sa date ; connue au mois seulement (rangée au 1er), la fin de ce mois. Elle est à venir jusque-là.
  window.mrtDernierJour = c => { if (!c.date || !c.date_approx) return c.date; const [a, m] = c.date.split('-').map(Number); return c.date.slice(0, 8) + String(new Date(a, m, 0).getDate()).padStart(2, '0'); };
  const pasFinie = c => window.mrtDernierJour(c) >= today();
  window.mrtCoursesCap = courses => courses.filter(c => PLAN.has(c.statut) && c.etat === 'a_venir' && c.date && pasFinie(c)).sort(parDate);
  // Courses de la feuille de route : les mêmes, plus les courses confirmées dont la date est passée et qui
  // ne sont pas encore marquées courues (elles restent là jusqu'à ce qu'on saisisse leur résultat).
  window.mrtCoursesRoute = courses => courses.filter(c => c.etat === 'a_venir' && c.date && (pasFinie(c) ? PLAN.has(c.statut) : c.statut === 'confirmee')).sort(parDate);

  // Formats à distance fixe : les seuls qui ont un record 🥇 (Palmarès, § 5) ; mrtRecords rend les courses qui en portent un (Ma saison, courses passées).
  window.mrtFormatsRecord = new Set(['5 km', '10 km', '20 km', 'Semi-marathon', 'Marathon', '100 km', 'Triathlon XS', 'Triathlon S', 'Triathlon M', 'Triathlon L', 'Ironman 70.3', 'Triathlon XL', 'Ironman']);
  window.mrtRecords = courses => {
    const l = courses.filter(c => c.etat === 'courue' && !c.dnf && c.temps != null && window.mrtFormatsRecord.has(c.formatLibelle)), mieux = {};
    l.forEach(c => { const t = Number(c.temps); if (!(mieux[c.formatLibelle] <= t)) mieux[c.formatLibelle] = t; });
    return new Set(l.filter(c => Number(c.temps) === mieux[c.formatLibelle]).map(c => c.id));
  };

  // Objectifs à venir (rôle donné dans Mon plan), du plus proche au plus lointain : ceux que les Préférences proposent comme cap.
  window.mrtObjectifsCap = courses => window.mrtCoursesCap(courses).filter(c => c.statut === 'confirmee' && (c.role === 'objectif' || c.role === 'objectif_intermediaire'));
  // Le cap (Préparation, § 5.0) : l'Objectif choisi dans les Préférences, sinon le dernier Objectif à venir ; sans Objectif,
  // la course à venir la plus lointaine.
  // Toute course à venir peut être choisie (Saison s'utilise sans Mon plan) ; par défaut, le dernier Objectif s'il y a un plan.
  window.mrtCap = (courses, prefs) => {
    const aVenir = window.mrtCoursesCap(courses), objectifs = window.mrtObjectifsCap(courses);
    return aVenir.find(c => c.id === (prefs || {}).course_cap) || objectifs[objectifs.length - 1] || aVenir[aVenir.length - 1] || null;
  };

  function configEnTete(prefs, courses) {
    const aVenir = window.mrtCoursesCap(courses);
    prefs = prefs || {};
    const cap = window.mrtCap(courses, prefs);
    let objectif = {}, saison = [];
    if (cap) {
      objectif = {
        nom: cap.parcours || cap.course,
        distance: cap.distance != null ? Number(cap.distance) : null,
        dplus: cap.dplus != null ? cap.dplus : null,
        date: cap.date_approx ? cap.date.slice(0, 7) : cap.date,
        cible: cap.objectif
      };
      // Profil de la saison (spécification générale, § 4) : les courses Confirmées (une course courue garde son sommet) entre
      // 30 jours avant aujourd'hui et le cap ; datée au mois seulement : au 1er du mois, puis à sa fin une fois le mois entamé. Le cap, quel que soit son statut.
      const debut = plusJoursIso(today(), -30), jour = c => (!c.date_approx ? c.date : c.date < today() && pasFinie(c) ? window.mrtDernierJour(c) : c.date.slice(0, 7) + '-01');
      const effort = c => (c.distance != null ? Number(c.distance) + (c.dplus != null ? Number(c.dplus) / 100 : 0) : null);
      saison = courses.filter(c => c.id === cap.id || (c.date && (c.statut === 'confirmee' || c.etat === 'courue') && c.etat !== 'abandonnee' &&
        jour(c) >= debut && jour(c) <= jour(cap)))
        .map(c => ({ nom: c.id === cap.id ? objectif.nom : c.course, date: jour(c), approx: !!c.date_approx,
          heure: !c.date_approx && c.heure ? String(c.heure).slice(0, 5) : null, effort: effort(c),
          objectif: c.role === 'objectif' || c.role === 'objectif_intermediaire', cap: c.id === cap.id }))
        .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.cap ? 1 : b.cap ? -1 : 0));
    }
    // « Ajouter des modules » (spécification générale, § 5) : un module à cocher manque au menu.
    const affiches = modulesAffiches(prefs).map(m => m.nom);
    const ajouterModules = MODULES.some(m => m.page && m.defaut === false && !affiches.includes(m.nom));
    return {
      theme: prefs.theme,
      objectif,
      saison,
      modules: modulesAffiches(prefs),
      ajouterModules,
      accueil: window.mrtDemarrage(prefs) // « Cap sur … » et le nom de l'application y mènent
    };
  }

  // Site partagé en lecture seule : le choix est retenu sur l'appareil.
  const VUE = 'mrt-vue';
  const lireVue = () => { try { return localStorage.getItem(VUE); } catch (e) { return null; } };
  window.mrtVoirSite = id => { try { localStorage.setItem(VUE, id); } catch (e) { /* stockage indisponible */ } location.href = 'index.html'; };
  window.mrtRevenir = () => { try { localStorage.removeItem(VUE); } catch (e) { /* stockage indisponible */ } location.reload(); };

  function bandeau(prenom) {
    const div = document.createElement('div');
    div.className = 'mrt-bandeau';
    div.innerHTML = '<span>Lecture seule · espace de <b></b></span><a href="#">Revenir à mon espace</a>';
    div.querySelector('b').textContent = prenom || '—';
    div.querySelector('a').addEventListener('click', e => { e.preventDefault(); window.mrtRevenir(); });
    const nav = document.querySelector('.mrt-nav');
    nav.parentNode.insertBefore(div, nav.nextSibling);
  }

  // Attend la session, lit les courses (les siennes, ou celles d'un site
  // partagé), dessine l'en-tête et le menu. Rend de quoi construire la page.
  // En-tête et menu de la dernière page, gardés pour la visite (sessionStorage) : la page suivante les dessine
  // aussitôt, sans attendre la base ; ils ne sont redessinés que s'ils ont changé.
  const CACHE = 'mrt-entete';
  const lireCache = () => { try { return JSON.parse(sessionStorage.getItem(CACHE)); } catch (e) { return null; } };
  const ecrireCache = c => { try { sessionStorage.setItem(CACHE, JSON.stringify(c)); } catch (e) { /* stockage indisponible */ } };

  // Les autres pages du menu (page, scripts, feuilles de style) sont chargées d'avance, une fois par visite et par version, quand la page est au repos :
  // la première ouverture de chacune n'attend plus ses fichiers. Rien si le navigateur demande d'économiser les données.
  async function prevoir() {
    const CLE = 'mrt-prevu', v = version();
    if (!/^http/.test(location.protocol) || (navigator.connection && navigator.connection.saveData)) return;
    try { if (sessionStorage.getItem(CLE) === v) return; sessionStorage.setItem(CLE, v); } catch (e) { return; }
    const vus = new Set(performance.getEntriesByType('resource').map(r => r.name).concat(location.href.replace(/[?#].*$/, '')));
    const charger = async u => { if (vus.has(u)) return ''; vus.add(u); const r = await fetch(u, { priority: 'low' }); return r.ok ? r.text() : ''; };
    const pages = [...document.querySelectorAll('.mrt-nav-liste a[href]')].map(a => a.href.replace(/[?#].*$/, '')).filter(u => u.startsWith(location.origin));
    try {
      for (const p of new Set(pages)) {
        const fichiers = [...(await charger(p)).matchAll(/<(?:script|link)[^>]+(?:src|href)="((?:composants|donnees)\/[^"]+)"/g)].map(m => new URL(m[1], p).href);
        await Promise.all(fichiers.map(charger));
      }
    } catch (e) { /* réseau absent : les pages chargeront leurs fichiers à l'ouverture */ }
  }

  window.mrtPage = async function (opts) {
    const cache = lireCache();
    let dessine = null; // configuration dessinée, pour ne pas redessiner à l'identique
    const tracer = (cfg, demarrage) => {
      const complet = Object.assign({}, cfg, { courant: opts.courant, sansEnTete: !!opts.sansEnTete || opts.courant !== demarrage });
      const cle = JSON.stringify(complet);
      // Le thème est toujours réappliqué : session.js a pu entre-temps poser celui du visiteur (site partagé).
      window.appliquerTheme(complet.theme);
      if (cle === dessine) return;
      dessine = cle;
      window.renderEnTete(complet);
    };
    if (cache && !(opts.courant === 'index.html' && cache.demarrage !== 'index.html')) tracer(cache.cfg, cache.demarrage);
    // Tout en même temps : dès que l'identifiant est connu (session gardée par le navigateur), les courses (et le plan
    // du Calendrier) sont demandées en même temps que le profil et les préférences. Site partagé : relues pour son propriétaire.
    const id0 = await window.mrtIdentifiant();
    const partage0 = !!(lireVue() && lireVue() !== id0);
    const avance = id0 && !partage0 ? {
      courses: lireCourses(id0).catch(err => { console.warn('Courses : lecture impossible', err); return []; }),
      plan: opts.plan ? window.mrtLirePlan(id0).catch(err => { console.warn('Calendrier : séances illisibles', err); return { seances: [], semaines: [], profil: null }; }) : null
    } : null;
    const session = await window.mrtSession();
    if (!session) return new Promise(() => {}); // renvoi vers la connexion en cours
    const db = window.mrtSupabase;
    let qui = session.id, prefs = session.preferences, proprietaire = null;
    const vue = lireVue();
    if (vue && vue !== session.id) {
      const { data } = await db.rpc('partages_avec_moi');
      proprietaire = (data || []).find(p => p.id === vue) || null;
      if (proprietaire) {
        qui = vue;
        const r = await db.from('preferences').select('*').eq('utilisateur', vue).maybeSingle();
        prefs = r.data;
      } else {
        try { localStorage.removeItem(VUE); } catch (e) { /* accord retiré */ }
      }
    }
    // Arrivée sur le site (pas un clic depuis une de ses pages) : l'Accueil cède la place à la page de démarrage.
    const demarrage = window.mrtDemarrage(prefs);
    // Dans le site : une de ses pages a déjà été affichée dans cet onglet (en-tete.js retient « mrt-haut ») ;
    // venir de la page de connexion compte comme une arrivée.
    const depuisLeSite = (() => {
      let deja = false;
      try { deja = !!sessionStorage.getItem('mrt-haut'); } catch (e) { /* stockage indisponible */ }
      return deja && !/connexion\.html(\?|$)/.test(document.referrer);
    })();
    if (opts.courant === 'index.html' && demarrage !== 'index.html' && !depuisLeSite) {
      location.replace(demarrage + location.search);
      return new Promise(() => {});
    }
    const avanceValable = avance && qui === id0;
    let courses = [];
    if (avanceValable) courses = await avance.courses;
    else { try { courses = await lireCourses(qui); } catch (err) { console.warn('Courses : lecture impossible', err); } }
    // Calendrier : séances et phases modifiées, lues avant que la page ne s'affiche (opts.plan).
    const lirePlan = async () => { try { return await window.mrtLirePlan(qui); } catch (err) { console.warn('Calendrier : séances illisibles', err); return { seances: [], semaines: [] }; } };
    const plan = opts.plan ? (avanceValable && avance.plan ? await avance.plan : await lirePlan()) : null;
    let prefsCourantes = prefs;
    window.mrtPrefs = () => prefsCourantes || {}; // la course principale de Saison (objectif.js) les lit
    // Grand en-tête sur la page de démarrage seulement ; ailleurs, la barre fine.
    const dessiner = p => {
      prefsCourantes = p;
      const cfg = Object.assign(configEnTete(p, courses), { partage: !!proprietaire }), demarrage = window.mrtDemarrage(p);
      // Sans cap, sur son propre site : « Bienvenue, prénom » à la place de « Cap sur — » (prénom vide : « Bienvenue »).
      if (!cfg.objectif.nom && !proprietaire) cfg.bienvenue = ((session.profil && session.profil.prenom) || '').trim();
      // Pastille de l'en-tête (audit, lot 5b) : les initiales du coureur (prénom, nom) ; sans nom, un pictogramme.
      const pr = session.profil || {}; cfg.initiales = [pr.prenom, pr.nom].map(x => (x || '').trim().charAt(0)).join('').toUpperCase();
      ecrireCache({ cfg, demarrage });
      tracer(cfg, demarrage);
      document.documentElement.dataset.mrtDonnees = '1'; // en-tête tiré des données (et non de la copie gardée)
    };
    dessiner(prefs);
    if (proprietaire) bandeau(proprietaire.prenom);
    // Connexion Strava : synchronisation discrète, au plus une fois par heure (strava.js), sur son propre site seulement.
    else if (window.mrtStrava) setTimeout(() => window.mrtStrava.auto(), 1500);
    setTimeout(prevoir, 2000);
    // La page s'affiche une fois que la suite de la page (then) a dessiné son contenu ; une page dont le contenu se lit ensuite
    // (Nutrition) le déclare par mrtAttendre(promesse) : elle s'affiche alors avec son fondu, comme les autres (filet : 6 s).
    window.mrtAttendre = promesse => { window.__mrtAttente = promesse; };
    setTimeout(() => Promise.resolve(window.__mrtAttente).then(window.mrtAfficher, window.mrtAfficher), 0);
    return {
      session, courses, qui, plan, relirePlan: lirePlan, lectureSeule: !!proprietaire, proprietaire, preferences: () => prefsCourantes || {},
      // Relit les courses et redessine l'en-tête (cap, compte à rebours) avec elles.
      relire: async () => { courses = await lireCourses(qui); dessiner(prefsCourantes); return courses; },
      redessiner: dessiner // en-tête et menu, avec d'autres préférences
    };
  };
})();
