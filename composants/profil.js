// ===== Mon profil : tout ce qui décrit le coureur =====
//
// docs/module-profil-specification.md. Une liste en cinq sections (Moi, Mon niveau, Ma semaine, Santé, Licence ou PPS), repliables sur la page ; chaque ligne
// ouvre sa question, un écran par question, enregistrée à chaque choix. Deux usages, une seule liste :
//   mrtProfil.page(el, etat)          la page Mon plan (profil.html) : la liste dans la page, une question en feuille
//   mrtProfil.feuille({ etat, surMaj }) la feuille « Mon profil » (Mon plan, Nutrition) : la liste et ses questions
//   mrtProfil.feuille({ etat, suite: ['poids', …], surMaj }) les questions de la suite qui manquent, l'une après l'autre, puis la feuille se ferme
//   mrtProfil.feuille({ etat, question: 'fc_repos', dessus: true, surFermer }) par-dessus la fenêtre d'une séance (fc-seance.js)
//                                       (Ma nutrition)
//   mrtProfil.feuille({ etat, question: 'poids', hote: el, surMaj, surFermer }) une question dans `el`, sans feuille ni barre (Premiers pas, premiers-pas.js) ;
//                                       etat.entrainement connu ; surFermer : la réponse est enregistrée
//   mrtProfil.feuille({ etat, lecture: true, surMaj }) « Mon PPS » ou « Ma licence » (En un coup d'œil) : la licence en lecture, à copier ;
//                                       le crayon ouvre sa question
//   mrtProfil.validite(entrainement)    l'échéance de la licence ou du PPS (null sans date) : { fin, expiree, alerte }
//   mrtProfil.quandLicence(entrainement) l'échéance en mots : « Valable jusqu'au 30 sept. 2027 », « Expire le… », « Expiré depuis le… »
//   mrtProfil.manquants(entrainement)   questions indispensables à l'IA qui manquent (Mon plan)
// etat : { id, mesures (ligne de `profils`), entrainement (ligne de `profil_entrainement`, lue si absente), courses }.
// Les mesures sont rangées dans `profils`, le reste dans `profil_entrainement` (règles par ligne : chacun sa ligne).
// À charger après composants/besoin.js (niveaux d'activité), en-tete.js (mrtFormat, mrtIcone) et carte-licence.js (la carte en image).
(function () {
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const nombre = v => { const t = String(v == null ? '' : v).trim().replace(',', '.'); return t === '' ? null : /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
  const virgule = v => (v == null ? '' : String(v).replace('.', ','));
  const pad2 = n => String(n).padStart(2, '0');
  // Temps : toujours hh:mm:ss (« 00:45:30 ») ; vide : null ; illisible : NaN (en-tete.js).
  const enTemps = s => (s == null ? '' : window.mrtFormat.duree(s));
  const secondes = v => window.mrtFormat.parseDuree(v);
  const iso = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());

  const POUBELLE = '<svg class="cal-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ECHELLES = {
    sexe: [['femme', 'Femme'], ['homme', 'Homme']],
    anciennete: [['debut', 'Je débute'], ['1-3', '1 à 3 ans'], ['3-6', '3 à 6 ans'], ['6-10', '6 à 10 ans'], ['10+', 'Plus de 10 ans']],
    // Niveau (remplace « Je cours depuis ») : chaque choix a sa ligne (Préparation, § 5.0).
    niveau: [['debutant', 'Débutant', 'Tu cours depuis peu, jusqu\'à 10 km.'], ['intermediaire', 'Intermédiaire', 'Tu cours chaque semaine, jusqu\'au semi ou à un trail court.'],
      ['confirme', 'Confirmé', 'Marathon ou trails de plus de 40 km, entraînement suivi.'], ['expert', 'Expert', 'Entraînement structuré depuis des années, tu vises la performance.']],
    // Engagement (Préparation, § 4.3, § 5.0 bis) : la quantité ; Équilibré par défaut.
    engagement: [['douceur', 'En douceur', 'Moins de séances, une hausse lente.'], ['equilibre', 'Équilibré', 'Le plan qui suit ton niveau.'], ['engage', 'Engagé', 'Plus de temps de course, une hausse plus rapide.']],
    // Plus gros volume par semaine sur 12 mois (moyenne d'au moins 4 semaines) : revenir plus vite à un volume déjà tenu.
    volume_max_tranche: [['idem', 'Comme aujourd\'hui'], ['20-40', '20 à 40 km'], ['40-60', '40 à 60 km'], ['60-80', '60 à 80 km'], ['80+', 'Plus de 80 km']],
    volume_tranche: [['inconnu', 'Aucune idée'], ['0-20', '0 à 20 km'], ['20-40', '20 à 40 km'], ['40-60', '40 à 60 km'], ['60-80', '60 à 80 km'], ['80+', 'Plus de 80 km']],
    sortie_tranche: [['-1h', 'Moins de 01:00:00'], ['1h-1h30', '01:00:00 à 01:30:00'], ['1h30-2h', '01:30:00 à 02:00:00'], ['2-3h', '02:00:00 à 03:00:00'], ['3h+', 'Plus de 03:00:00']],
    terrain: [['plat', 'Pas de dénivelé'], ['cotes', 'Petites côtes (moins de 50 m de D+)'], ['vallonne', 'Vallonné (50 à 500 m de D+)'], ['montagne', 'Montagne (plus de 500 m de D+)']],
    renfo_niveau: [['debutant', 'Débutant'], ['intermediaire', 'Intermédiaire'], ['confirme', 'Confirmé'], ['expert', 'Expert']],
    // Licence ou PPS (sa section) : le numéro est relu dans l'Inscription d'une course pas encore inscrite (Objectif, n° 76).
    licence_type: [['ffa', 'Licencié FFA'], ['pps', 'Passe PPS'], ['aucun', 'Aucun']],
    allure_type: [['vma', 'VMA'], ['5km', 'Temps sur 5 km'], ['10km', 'Temps sur 10 km'], ['semi', 'Temps sur semi-marathon'], ['marathon', 'Temps sur marathon'], ['inconnu', 'Je ne sais pas']]
  };
  const activites = () => Object.entries((window.mrtBesoin && window.mrtBesoin.ACTIVITES) || {}).map(([k, a]) => [k, a.libelle]);
  const echelle = cle => (cle === 'activite' ? activites() : ECHELLES[cle] || []);
  // Un choix et, s'il en a une, sa ligne de description (niveau).
  const choixTexte = (cle, k, lib) => { const d = (echelle(cle).find(x => String(x[0]) === String(k)) || [])[2]; return d ? '<span class="ps-choix-t">' + esc(lib) + '<small>' + esc(d) + '</small></span>' : esc(lib); };
  const libelleDe = (cle, v) => (echelle(cle).find(x => String(x[0]) === String(v)) || [])[1] || null;
  const JOURS_COURTS = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.'];
  const JOURS_LONGS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const joursDe = (pr, k) => (Array.isArray(pr && pr[k]) ? pr[k].map(Number) : []);
  const seances = n => n + (n > 1 ? ' séances' : ' séance');
  // Temps disponible (Préparation, § 5.0 bis) : en minutes ; 0 (rangé vide) : « Selon le plan », le plan décide.
  const DUREES_SEMAINE = [45, 60, 90, 0].map(m => [m, m ? window.mrtFormat.duree(m * 60) : 'Selon le plan']);
  const DUREES_LONGUE = [90, 120, 180, 240, 0].map(m => [m, m ? window.mrtFormat.duree(m * 60) : 'Selon le plan']);
  const libDuree = (l, v) => ((l.find(x => x[0] === Number(v || 0)) || [])[1] || null);
  const listeJours = l => l.map(n => JOURS_COURTS[n - 1].toLowerCase()).join(', ');

  // Repère d'allure : complet s'il est « je ne sais pas », ou si la valeur de son type est là.
  const allureFaite = pr => !!pr && (pr.allure_type === 'inconnu' || (pr.allure_type === 'vma' && pr.vma != null) || (pr.allure_type === '5km' && pr.temps_5km_s != null) || (pr.allure_type === '10km' && pr.temps_10km_s != null) || (pr.allure_type === 'semi' && pr.temps_semi_s != null) || (pr.allure_type === 'marathon' && pr.temps_marathon_s != null));
  const resumeAllure = pr => (!allureFaite(pr) ? null : pr.allure_type === 'inconnu' ? 'Je ne sais pas' : pr.allure_type === 'vma' ? 'VMA ' + virgule(pr.vma) + ' km/h' :
    pr.allure_type === '5km' ? '5 km en ' + enTemps(pr.temps_5km_s) : pr.allure_type === '10km' ? '10 km en ' + enTemps(pr.temps_10km_s) : pr.allure_type === 'marathon' ? 'Marathon en ' + enTemps(pr.temps_marathon_s) : 'Semi en ' + enTemps(pr.temps_semi_s));
  // Ma semaine : course complète avec au moins un jour et un nombre de séances ; renforcement, facultatif.
  const resumeCourse = pr => (!joursDe(pr, 'jours_course').length || !pr.nb_sorties ? null :
    listeJours(joursDe(pr, 'jours_course')) + ' · ' + seances(pr.nb_sorties) + (pr.jour_long ? ', longue le ' + JOURS_LONGS[pr.jour_long - 1] : '') +
    (Number(pr.duree_max_semaine_min) > 0 ? ' · ' + libDuree(DUREES_SEMAINE, pr.duree_max_semaine_min) : '') + (Number(pr.duree_max_longue_min) > 0 ? ' · sortie longue ' + libDuree(DUREES_LONGUE, pr.duree_max_longue_min) : ''));
  const resumeRenfo = pr => (!pr.nb_renfo ? (pr.nb_renfo === 0 ? 'Aucune' : null) : (joursDe(pr, 'jours_renfo').length ? listeJours(joursDe(pr, 'jours_renfo')) + ' · ' : '') + seances(pr.nb_renfo));

  // Licence ou PPS : « PPS n° P1234567 », « Licence n° 1234567 », le type seul sans numéro ; « Aucun » ou rien : « — ».
  const resumeLicence = pr => (!pr || !['ffa', 'pps'].includes(pr.licence_type) ? null
    : (pr.licence_type === 'pps' ? 'PPS' : 'Licence') + (pr.licence_numero ? ' n° ' + pr.licence_numero : ''));
  // Validité (n° 18) : le dernier jour, recopié de la carte. Alerte dès 30 jours avant, et tant qu'une nouvelle date n'est pas saisie.
  const ALERTE_J = 30;
  const validite = pr => {
    if (!resumeLicence(pr) || !pr.licence_fin) return null;
    const auj = new Date(), fin = pr.licence_fin;
    return { fin, expiree: fin < iso(auj), alerte: fin <= iso(new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + ALERTE_J)) };
  };
  const quandLicence = pr => {
    const v = validite(pr), ffa = (pr || {}).licence_type === 'ffa';
    return !v ? 'Date de validité non renseignée' : (v.expiree ? (ffa ? 'Expirée' : 'Expiré') + ' depuis le ' : v.alerte ? 'Expire le ' : 'Valable jusqu\'au ') + window.mrtFormat.date(v.fin);
  };
  // La ligne de Mon profil : le numéro, puis la validité ; elle ne se coupe qu'entre les deux (téléphone), le point avec la date.
  const resumeLicenceDate = pr => { const r = resumeLicence(pr); return r && pr.licence_fin ? (r + ' · jusqu\'au ' + window.mrtFormat.date(pr.licence_fin)).replace(/ /g, '\u00a0').replace('\u00a0·', ' ·') : r; };
  // Une licence FFA court jusqu'au 31 août : la date proposée à la saisie (celle d'un PPS, un an de date à date, se lit sur la carte).
  const finSaison = () => { const d = new Date(); return (d.getFullYear() + (d.getMonth() > 7 ? 1 : 0)) + '-08-31'; };
  // Les lignes : [clé, question, résumé(mesures, entraînement), obligatoire, écran].
  // Écrans : choix (une liste), nombre, date, texte, ligne (prénom, nom), semaine, allure, blessure, licence.
  const NOMBRES = {
    poids: { table: 'mesures', unite: 'kg', min: 20, max: 300, pas: 0.1, ex: 'ex. 72', erreur: 'Le poids doit être compris entre 20 et 300 kg.' },
    taille: { table: 'mesures', unite: 'cm', min: 100, max: 250, pas: 1, ex: 'ex. 178', erreur: 'La taille doit être comprise entre 100 et 250 cm.' },
    pointure: { table: 'mesures', unite: '', min: 30, max: 55, pas: 0.5, ex: 'ex. 42,5', erreur: 'La pointure doit être comprise entre 30 et 55 (demi-pointures acceptées).' },
    fc_max: { table: 'entrainement', unite: 'bpm', min: 100, max: 230, pas: 1, ex: 'ex. 185', erreur: 'La FC max doit être comprise entre 100 et 230.',
      aide: 'Le plus haut chiffre vu sur ta montre lors d\'un effort à fond, une course par exemple.' },
    fc_repos: { table: 'mesures', unite: 'bpm', min: 30, max: 120, pas: 1, ex: 'ex. 52', erreur: 'La FC de repos doit être comprise entre 30 et 120.',
      aide: 'Au réveil, encore allongé : compte tes battements pendant une minute, ou regarde ta montre.' }
  };
  const unite = (cle, v) => (v == null ? null : virgule(v) + (NOMBRES[cle].unite ? ' ' + NOMBRES[cle].unite : ''));
  const SECTIONS = [
    ['moi', 'Moi', [
      ['prenom', 'Prénom', m => (m.prenom || '').trim() || null, true, 'ligne'],
      ['nom', 'Nom', m => (m.nom || '').trim() || null, true, 'ligne'],
      ['sexe', 'Sexe', m => libelleDe('sexe', m.sexe), true, 'choix'],
      ['naissance', 'Date de naissance', m => (m.naissance ? window.mrtFormat.date(m.naissance) : null), true, 'date'],
      ['poids', 'Poids', m => unite('poids', m.poids), true, 'nombre'],
      ['taille', 'Taille', m => unite('taille', m.taille), true, 'nombre'],
      ['activite', 'Activité hors sport', m => (libelleDe('activite', m.activite) || '').split(' · ')[0] || null, true, 'choix'],
      ['pointure', 'Pointure', m => unite('pointure', m.pointure), false, 'nombre']]],
    ['niveau', 'Mon niveau', [
      ['niveau', 'Niveau', (m, e) => libelleDe('niveau', e.niveau), true, 'choix'],
      ['engagement', 'Engagement', (m, e) => libelleDe('engagement', e.engagement || 'equilibre'), false, 'choix'],
      ['volume_tranche', 'Distance moyenne par semaine', (m, e) => libelleDe('volume_tranche', e.volume_tranche), true, 'choix'],
      ['sortie_tranche', 'Plus longue séance récente', (m, e) => libelleDe('sortie_tranche', e.sortie_tranche), true, 'choix'],
      ['volume_max_tranche', 'Plus gros volume sur 12 mois', (m, e) => libelleDe('volume_max_tranche', e.volume_max_tranche), false, 'choix'],
      ['allure', 'Repère d\'allure', (m, e) => resumeAllure(e), true, 'allure'],
      ['terrain', 'Terrains d\'entraînement', (m, e) => (libelleDe('terrain', e.terrain) || '').replace(/ \(.*\)$/, '') || null, false, 'choix'],
      ['renfo_niveau', 'Niveau en renforcement', (m, e) => libelleDe('renfo_niveau', e.renfo_niveau), false, 'choix']]],
    ['semaine', 'Ma semaine', [
      ['semaine', 'Course', (m, e) => resumeCourse(e), true, 'semaine'],
      ['renfo', 'Renforcement', (m, e) => resumeRenfo(e), false, 'semaine']]],
    ['sante', 'Santé', [
      ['fc_max', 'FC max', (m, e) => unite('fc_max', e.fc_max), false, 'nombre'],
      ['fc_repos', 'FC de repos', m => unite('fc_repos', m.fc_repos), false, 'nombre'],
      ['fragiles', 'Points fragiles et blessures passées', (m, e) => e.fragiles || null, false, 'texte'],
      ['blessure', 'Blessure en cours', (m, e) => (e.blessure ? e.blessure + (e.blessure_debut ? ', depuis le ' + window.mrtFormat.date(e.blessure_debut, { annee: false }) : '') : null), false, 'blessure']]],
    // Licence ou PPS : une section à part (n° 17), le résumé à droite ; la ligne « Type et numéro » (n° 16).
    ['licence', 'Licence ou PPS', [
      ['licence', 'Type et numéro', (m, e) => resumeLicenceDate(e), false, 'licence']]]
  ];
  const LIGNES = SECTIONS.flatMap(s => s[2]);
  const ligneDe = cle => LIGNES.find(l => l[0] === cle);
  const TABLE = { prenom: 'mesures', nom: 'mesures', sexe: 'mesures', naissance: 'mesures', activite: 'mesures', poids: 'mesures', taille: 'mesures', pointure: 'mesures', fc_repos: 'mesures' };
  // Questions indispensables pour que l'IA propose des séances (Mon plan) : leur nom, dans l'ordre.
  const IA = [['niveau', 'niveau'], ['volume_tranche', 'distance moyenne par semaine'], ['sortie_tranche', 'plus longue séance récente'], ['semaine', 'ma semaine'], ['allure', 'repère d\'allure']];
  const faiteDe = (k, m, e) => !!ligneDe(k)[2](m || {}, e || {});
  const manquants = e => IA.filter(([k]) => !ligneDe(k)[2]({}, e || {})).map(x => x[1]);
  // Toutes les questions obligatoires qui manquent (état de la page).
  const tousManquants = (m, e) => LIGNES.filter(l => l[3] && !l[2](m || {}, e || {})).map(l => (l[0] === 'semaine' ? 'ma semaine' : l[1].toLowerCase()));

  const CHAMP_TEMPS = { '5km': 'temps_5km_s', '10km': 'temps_10km_s', semi: 'temps_semi_s', marathon: 'temps_marathon_s' };
  const NOM_TEMPS = { '5km': '5 km', '10km': '10 km', semi: 'Semi', marathon: 'Marathon' };
  // Bornes du temps de chaque distance, en secondes, et le message d'un temps refusé.
  const BORNES_TEMPS = { '5km': [600, 3600, 'Le temps sur 5 km s\'écrit 00:22:30 (entre 00:10:00 et 01:00:00).'], '10km': [1200, 7200, 'Le temps sur 10 km s\'écrit 00:45:30 (entre 00:20:00 et 02:00:00).'], semi: [3000, 14400, 'Le temps sur semi s\'écrit 01:42:00 (entre 00:50:00 et 04:00:00).'],
    marathon: [6600, 28800, 'Le temps sur marathon s\'écrit 03:45:00 (entre 01:50:00 et 08:00:00).'] };
  const repereDe = sg => ({ allure_type: sg.type, [CHAMP_TEMPS[sg.type]]: sg.s });
  // Repère tiré du Palmarès : la dernière course courue sur 5 km, 10 km, semi-marathon ou marathon (route), de moins de 12 mois, avec un temps.
  function duPalmares(etat) {
    const auj = new Date(), il12 = iso(new Date(auj.getFullYear() - 1, auj.getMonth(), auj.getDate()));
    const c = (etat.courses || []).filter(x => x.etat === 'courue' && !x.dnf && Number(x.temps) > 0 && ['route_5km', 'route_10km', 'route_semi', 'route_marathon'].includes(x.format) && x.date && x.date >= il12 && x.date <= iso(auj))
      .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (!c) return null;
    const type = c.format === 'route_5km' ? '5km' : c.format === 'route_10km' ? '10km' : c.format === 'route_marathon' ? 'marathon' : 'semi', e = etat.entrainement || {};
    if (e.allure_type === type && Number(e[CHAMP_TEMPS[type]]) === Number(c.temps)) return null;
    return { type, s: Number(c.temps), course: c };
  }
  const suggestionHtml = sg => '<div class="mp-palmares"><span>Dans ton Palmarès : <b>' + NOM_TEMPS[sg.type] + ' en ' + enTemps(sg.s) + '</b> · ' + esc(sg.course.course) + ', ' +
    window.mrtFormat.date(sg.course.date, { semaine: true }) + '</span><button type="button" class="mrt-btn" data-reprendre>Reprendre</button></div>';
  // FC max plus haute que celle du profil, vue par Strava depuis 12 mois en course à pied (§ 3) : proposée sous la FC max, jamais reprise d'office.
  // La plus haute des activités est lue une fois ; elle est comparée à chaque affichage. Profil vide : rien, un pic d'entraînement n'est pas une FC max.
  async function lireFcVue(etat) {
    if (etat.fcVue !== undefined) return;
    etat.fcVue = null;
    const auj = new Date(), il12 = iso(new Date(auj.getFullYear() - 1, auj.getMonth(), auj.getDate()));
    try {
      const { data, error } = await window.mrtSupabase.from('activites').select('nom, date, fc_max').eq('utilisateur', etat.id).in('pratique', ['course', 'trail', 'tapis'])
        .gte('date', il12).gte('fc_max', NOMBRES.fc_max.min).lte('fc_max', NOMBRES.fc_max.max).order('fc_max', { ascending: false }).limit(1);
      if (error) throw error;
      etat.fcVue = (data && data[0]) || null;
    } catch (e) { console.warn('FC max de Strava illisible', e); }
  }
  const fcPlusHaute = etat => { const v = etat.fcVue, e = etat.entrainement || {}; return v && Number(e.fc_max) > 0 && Number(v.fc_max) > Number(e.fc_max) ? v : null; };
  const fcVueHtml = v => '<div class="mp-palmares"><span>Vue par Strava : <b>' + Number(v.fc_max) + ' bpm</b> · ' + esc(v.nom || 'Course à pied') + ', ' + window.mrtFormat.date(v.date, { semaine: true }) +
    '<small>Un pic isolé peut être une erreur de la montre.</small></span><button type="button" class="mrt-btn" data-reprendre="fc">Reprendre</button></div>';
  // Une fois lue, elle vient sous la ligne de la FC max, si la liste est toujours là.
  async function poserFcVue(zone, etat) {
    if (etat.fcVue !== undefined) return;
    await lireFcVue(etat);
    const v = fcPlusHaute(etat), l = zone.querySelector('.ps-ligne-q[data-q="fc_max"]');
    if (v && l && !zone.querySelector('[data-reprendre="fc"]')) l.insertAdjacentHTML('afterend', fcVueHtml(v));
  }
  // « Reprendre » : ce que le bouton touché range (le repère du Palmarès, ou la FC max).
  const aReprendre = (etat, bouton) => {
    if (bouton.dataset.reprendre === 'fc') { const v = fcPlusHaute(etat); return v && { fc_max: Number(v.fc_max) }; }
    const sg = duPalmares(etat); return sg && repereDe(sg);
  };

  // La liste : un titre de section commun par section, le compte des obligatoires à droite ; chaque ligne ouvre sa question.
  // Sur la page (ouvert : l'état de chaque section), chaque section est repliable : le titre à chevron (mrt-chev) ouvre et ferme sa liste
  // (details.mrt-deroule, en-tete.js) ; Santé, sans obligatoire, montre à droite s'il y a une blessure en cours, Licence ou PPS son résumé. Dans la feuille, tout est déplié.
  const CHEVRON = '<svg class="mrt-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const sectionRepliable = (id, titre, droite, ouvert, corps) => '<section class="mrt-section mp-sec" id="' + id + '"><details class="mrt-deroule"' + (ouvert ? ' open' : '') + '>' +
    '<summary class="mrt-section-titre ps-section-t"><span class="mp-sec-t">' + CHEVRON + titre + '</span>' + droite + '</summary>' + corps + '</details></section>';
  // Section repliée par défaut : complète (toutes ses obligatoires remplies), ou sans obligatoire (Santé).
  const ouverteDOffice = (ls, m, e) => ls.some(l => l[3] && !l[2](m, e));
  function listeHtml(etat, ouvert) {
    const m = etat.mesures || {}, e = etat.entrainement || {}, sg = duPalmares(etat), fv = fcPlusHaute(etat);
    return SECTIONS.map(([id, titre, ls]) => {
      const ob = ls.filter(l => l[3]), faites = ob.filter(l => l[2](m, e)).length;
      const compte = ob.length ? '<span class="ps-compte' + (faites === ob.length ? ' is-complet' : '') + '">' + faites + ' sur ' + ob.length + '</span>' : '';
      const lignes = '<div class="ps-groupe-l">' + ls.map(l => {
        const r = l[2](m, e);
        return '<button type="button" class="ps-ligne-q" data-q="' + l[0] + '"><span>' + l[1] + '</span><span class="ps-rep' + (!r && l[3] ? ' is-a-faire' : '') + '">' + (r ? esc(r) : l[3] ? 'À renseigner' : '—') + '</span><i aria-hidden="true">' + window.mrtIcone.droite + '</i></button>' +
          (l[0] === 'allure' && sg ? suggestionHtml(sg) : l[0] === 'fc_max' && fv ? fcVueHtml(fv) : '');
      }).join('') + '</div>';
      if (!ouvert) return '<section class="mrt-section" id="' + id + '"><h2 class="mrt-section-titre ps-section-t">' + titre + ' ' + compte + '</h2>' + lignes + '</section>';
      const droite = compte || (id === 'sante' ? '<span class="mp-resume">' + (e.blessure ? 'Blessure en cours' : 'Aucune blessure en cours') + '</span>'
        : id === 'licence' ? '<span class="mp-resume">' + esc(resumeLicence(e) || '—') + '</span>' : '');
      return sectionRepliable(id, titre, droite, ouvert[id], lignes);
    }).join('');
  }

  // Champs sans effet sur les séances (la licence ; la FC max : le site calcule les battements à l'affichage, Préparation, § 5.7) ; champs qui refont aussi la semaine en cours (Préparation, § 6).
  const HORS_PLAN = ['fc_max', 'licence_type', 'licence_numero', 'licence_fin', 'licence_carte'];
  const SEMAINE = ['jours_course', 'jours_renfo', 'nb_sorties', 'nb_renfo', 'jour_long', 'blessure', 'blessure_debut'];
  // Enregistre des champs dans leur table ; rend vrai si c'est fait.
  async function ranger(etat, table, champs) {
    const sb = window.mrtSupabase;
    if (table === 'mesures') {
      // select : une mise à jour qui ne touche aucune ligne (profil absent de la base) n'est pas une erreur pour Supabase ; ici, si.
      const { data, error } = await sb.from('profils').update(champs).eq('id', etat.id).select('id');
      if (error || !data || !data.length) { console.warn(error || 'Profil introuvable : rien d\'enregistré'); return false; }
      etat.mesures = Object.assign({}, etat.mesures, champs);
    } else {
      // Mise à jour du plan (Préparation, § 6 ; audit du plan, lot 1) : seule une réponse qui change et touche les séances pose `maj` ;
      // les jours possibles, le nombre de séances ou la blessure posent aussi `maj_semaine` (la semaine en cours est refaite aussi).
      const avant = etat.entrainement || {}, val = v => JSON.stringify(Array.isArray(v) ? v.map(Number).sort() : v == null || v === '' ? null : v);
      const touche = Object.keys(champs).filter(k => !HORS_PLAN.includes(k) && val(champs[k]) !== val(avant[k])), t = new Date().toISOString();
      // Les champs changés seulement : une page ouverte avant un autre changement ne réécrit pas les autres réponses.
      const ligne = Object.assign({}, champs, touche.length ? { maj: t } : {}, touche.some(k => SEMAINE.includes(k)) ? { maj_semaine: t } : {});
      delete ligne.utilisateur;
      let { error } = await sb.from('profil_entrainement').upsert(ligne);
      // Évolution 074 pas encore passée : rangé sans `maj_semaine` (la semaine en cours reste alors telle quelle).
      if (error && error.code === 'PGRST204' && 'maj_semaine' in ligne) { delete ligne.maj_semaine; ({ error } = await sb.from('profil_entrainement').upsert(ligne)); }
      // Évolution 072 pas encore passée : la licence est rangée sans sa date, et on le dit.
      if (error && error.code === 'PGRST204' && 'licence_fin' in champs) {
        const date = champs.licence_fin;
        champs = Object.assign({}, champs); delete champs.licence_fin; delete ligne.licence_fin;
        ({ error } = await sb.from('profil_entrainement').upsert(ligne));
        if (!error && date) await window.mrtConfirmer({ texte: 'Numéro enregistré, mais pas la date de validité : la base n\'est pas à jour (une évolution SQL reste à passer).', action: 'Fermer', seul: true });
      }
      if (error) { console.warn(error); return false; }
      etat.entrainement = Object.assign({}, etat.entrainement, champs, ligne.maj ? { maj: ligne.maj } : {}, ligne.maj_semaine ? { maj_semaine: ligne.maj_semaine } : {});
      if ('licence_type' in champs && window.mrtOublierLicence) window.mrtOublierLicence(); // l'Inscription d'une course la relira
    }
    if (('fc_max' in champs || 'fc_repos' in champs) && window.mrtFC) window.mrtFC.oublier(); // les battements d'une séance suivent
    return true;
  }
  async function lireEntrainement(etat) {
    if (etat.entrainement !== undefined) return;
    const { data, error } = await window.mrtSupabase.from('profil_entrainement').select('*');
    if (error) console.warn(error);
    etat.entrainement = (data && data[0]) || null;
  }

  // La feuille (celle d'une course, modale-course.css) : la liste et ses questions (opts.question absent), ou une seule question
  // (la page : opts.question ; la croix ou un enregistrement la ferme). opts.surMaj(etat) après chaque enregistrement ; opts.surFermer(etat) à la fermeture.
  // Clic qui traverse : la feuille fermée, un clic de plus (double clic, rebond) tomberait sur la ligne de la liste juste
  // dessous et rouvrirait une autre question. La page ignore les clics pendant un court instant après une fermeture.
  let fermeeA = 0;
  const justeFermee = () => Date.now() - fermeeA < 400;
  function feuille(opts) {
    const etat = opts.etat, suite = opts.suite || null;
    // Suite : on commence par la première question qui manque ; chacune, enregistrée, passe à la suivante qui manque.
    const lecture = !!opts.lecture; // « Mon PPS » : la licence en lecture tient lieu de liste
    const seule = opts.question || (suite ? (suite.find(k => !faiteDe(k, etat.mesures, etat.entrainement)) || suite[0]) : null);
    let courante = seule;
    const voile = document.createElement('div'), hote = opts.hote || null;
    voile.className = hote ? 'ps-hote' : 'mc-voile' + (opts.dessus ? ' is-dessus' : ''); // dessus : par-dessus la fenêtre d'une séance
    // Petite feuille, comme les saisies rapides de Nutrition : 30 rem de large. Une seule question (page Mon profil) : hauteur
    // selon le contenu (sur téléphone, elle monte du bas), suite de questions (Ma nutrition) comprise ; la liste : hauteur fixe, le contenu glisse.
    if (!hote) voile.innerHTML = '<div class="mc-panneau mc-etroit ' + (opts.question || suite || lecture ? 'mc-court' : 'mc-ecrans') + ' ps-profil" role="dialog" aria-modal="true" aria-labelledby="ps-titre" tabindex="-1"><div class="mc-corps"></div></div>';
    const corps = hote ? voile : voile.querySelector('.mc-corps');
    (hote || document.body).appendChild(voile);
    const dejaOuverte = document.documentElement.classList.contains('mc-ouvert'); // une feuille dessous garde la page immobile
    if (!hote) document.documentElement.classList.add('mc-ouvert');
    const fermer = () => { if (hote) return void (opts.surFermer && opts.surFermer(etat)); fermeeA = Date.now(); voile.remove(); retour.retirer(); if (!dejaOuverte) document.documentElement.classList.remove('mc-ouvert'); ecoute[0].removeEventListener('keydown', clavier, ecoute[1]); if (opts.surFermer) opts.surFermer(etat); };
    // Retour du navigateur (B30) : d'une question, retour à la liste (comme « ‹ ») ; sinon, la feuille se ferme (comme la croix).
    const retour = hote ? null : window.mrtRetour(() => quitter(ecran === 'question' && !seule ? racine : fermer));
    // Par-dessus une séance, Échap ne ferme que cette feuille.
    const clavier = e => { if (e.key !== 'Escape' || document.querySelector(opts.dessus ? '.mrt-dialogue' : '.mrt-dialogue, .cal-voile')) return; if (opts.dessus) e.stopImmediatePropagation(); quitter(fermer); };
    const ecoute = opts.dessus ? [window, true] : [document, false];
    if (!hote) {
      ecoute[0].addEventListener('keydown', clavier, ecoute[1]);
      voile.addEventListener('mousedown', e => { if (e.target === voile) quitter(fermer); });
    }
    const msg = () => corps.querySelector('.ps-msg');
    // La carte de la licence ou du PPS, en image (carte-licence.js) : son chemin dans le profil ; celle qui vient d'être choisie attend « Enregistrer ».
    const C = window.mrtCarteLicence, noterCarte = chemin => ranger(etat, 'entrainement', { licence_carte: chemin });
    let choisie = null;
    const m = () => etat.mesures || {}, e = () => etat.entrainement || {};
    // Après un enregistrement : la liste (feuille), ou la feuille fermée (page).
    const apres = () => {
      if (opts.surMaj) opts.surMaj(etat);
      if (suite) { const i = suite.indexOf(courante), k = suite.slice(i + 1).concat(suite.slice(0, i)).find(x => !faiteDe(x, m(), e())); return k ? question(k) : fermer(); }
      if (seule || (lecture && !resumeLicence(e()))) fermer(); else racine();
    };
    const garder = async (table, champs) => { if (await ranger(etat, table, champs)) apres(); else msg().textContent = 'Enregistrement impossible pour l\'instant.'; };
    // Barre du haut : « ‹ » (retour à la liste, feuille seulement) à gauche dans une question, la croix à droite ; dessous, le titre en libellé.
    // Ma semaine aussi (audit, lot 2c) : « Enregistrer » en bas, la croix ferme sans enregistrer.
    const barre = (titre, retour) => (hote ? '<p class="ps-msg" role="alert"></p>' : '<div class="pc-barre ps-profil-barre">' +
        (retour && !seule ? '<button type="button" class="mrt-rond" data-q="liste" aria-label="' + (lecture ? 'Retour' : 'Retour à la liste') + '" title="Retour">' + window.mrtIcone.gauche + '</button>' : '<span></span>') +
        '<button type="button" class="mrt-rond is-fermer" data-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
      '<p class="fc-libelle" id="ps-titre">' + titre + (suite && suite.includes(courante) ? '<span class="ps-etape"> · ' + (suite.indexOf(courante) + 1) + ' sur ' + suite.length + '</span>' : '') + '</p><p class="ps-msg" role="alert"></p>');

    // Glissement du contenu (ordinateur seulement, voir modale-course.css) : vers une question par la droite, retour à la liste par la gauche.
    let ecran = seule ? 'question' : 'liste';
    const glisse = sens => { corps.classList.remove('mc-glisse-avant', 'mc-glisse-retour'); void corps.offsetWidth; corps.classList.add('mc-glisse-' + sens); };
    const versQuestion = () => { if (ecran === 'liste') glisse('avant'); ecran = 'question'; };
    function liste() {
      semaineChangee = null;
      if (ecran === 'question') glisse('retour');
      ecran = 'liste';
      corps.innerHTML = barre('Mon profil', false) + listeHtml(etat);
    }
    // « Mon PPS », « Ma licence » (En un coup d'œil, n° 50) : le numéro à copier et la validité ; le crayon, à gauche de la croix, ouvre la question.
    function carte() {
      if (ecran === 'question') glisse('retour');
      ecran = 'liste';
      const pr = e(), ffa = pr.licence_type === 'ffa', num = pr.licence_numero, v = validite(pr);
      corps.innerHTML = '<div class="pc-barre"><button type="button" class="mrt-rond" data-q="licence" aria-label="Modifier" title="Modifier">' + window.mrtIcone.crayon + '</button>' +
          '<button type="button" class="mrt-rond is-fermer" data-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
        '<p class="fc-libelle" id="ps-titre">' + (ffa ? 'Ma licence' : 'Mon PPS') + '</p>' +
        '<div class="ps-licence"><p class="ps-licence-n">' + (num ? esc(num) : 'Numéro non renseigné') + '</p>' +
        '<p class="ps-licence-v' + (v && v.alerte ? ' is-alerte' : '') + '">' + quandLicence(pr) + '</p>' +
        '<div class="ps-licence-act">' + (num ? '<button type="button" class="mrt-btn" data-copier>Copier le numéro</button>' : '<span></span>') +
          (pr.licence_carte ? '<button type="button" class="mrt-rond" data-carte-plein aria-label="Carte en plein écran" title="Carte en plein écran" disabled>' + window.mrtIcone.agrandir + '</button>' : '') + '</div>' +
        (pr.licence_carte ? '<div class="ps-carte-place">' + window.mrtPatience('Ouverture de la carte…', 'ligne') + '</div>'
          : '<div class="ps-carte-ajout"><button type="button" class="mrt-btn" data-carte-choisir>Ajouter ma carte</button><input type="file" accept="image/*" hidden></div>') +
        '<p class="ps-msg" role="alert"></p></div>';
      if (pr.licence_carte) montrerCarte(pr.licence_carte);
      else brancherChoix(async f => {
        const b = corps.querySelector('[data-carte-choisir]');
        b.disabled = true; msg().textContent = ''; b.insertAdjacentHTML('afterend', window.mrtPatience('Envoi de la carte'));
        let refus;
        try { refus = await C.envoyer((await C.preparer(f)).blob, noterCarte); } catch (err) { refus = err.message; }
        if (!refus && opts.surMaj) opts.surMaj(etat);
        if (!voile.isConnected || !b.isConnected) return; // fermée, ou passée à la question entre-temps
        if (!refus) return carte();
        b.disabled = false; corps.querySelector('.ps-carte-ajout .mrt-patience').remove(); msg().textContent = refus;
      });
      const cp = corps.querySelector('[data-copier]');
      if (cp) cp.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(num); cp.textContent = 'Numéro copié'; setTimeout(() => { cp.textContent = 'Copier le numéro'; }, 2000); }
        catch (err) { console.warn(err); msg().textContent = 'Copie impossible : sélectionne le numéro.'; }
      });
    }
    // Le bouton « Ajouter ma carte » ou « Remplacer » ouvre les photos de l'appareil ; faire(fichier) quand une image est choisie.
    function brancherChoix(faire) {
      const champ = corps.querySelector('input[type="file"]');
      corps.querySelector('[data-carte-choisir]').addEventListener('click', () => champ.click());
      champ.addEventListener('change', () => { const f = champ.files[0]; champ.value = ''; if (f) faire(f); });
    }
    // L'image à sa place ; un toucher sur elle, ou sur le rond, l'ouvre en plein écran.
    async function montrerCarte(chemin) {
      const place = corps.querySelector('.ps-carte-place'), url = await C.lire(chemin);
      if (!place.isConnected) return;
      place.innerHTML = url ? '<button type="button" class="ps-carte" data-carte-plein aria-label="Carte en plein écran"><img src="' + url + '" alt=""></button>' : '<p class="ps-licence-v">Carte illisible pour l\'instant.</p>';
      if (url) corps.querySelectorAll('[data-carte-plein]').forEach(b => { b.disabled = false; b.addEventListener('click', () => C.pleinEcran(url)); });
    }
    const racine = lecture ? carte : liste;
    // Une question à choix : un toucher enregistre.
    function choix(cle, titre) {
      versQuestion();
      corps.innerHTML = barre(titre, true) + '<div class="ps-groupe-l">' + echelle(cle).map(([k, lib]) =>
        '<button type="button" class="ps-choix' + (String((TABLE[cle] === 'mesures' ? m() : e())[cle]) === String(k) ? ' is-on' : '') + '" data-val="' + esc(k) + '">' + choixTexte(cle, k, lib) + '<i aria-hidden="true">✓</i></button>').join('') + '</div>';
      corps.querySelectorAll('[data-val]').forEach(b => b.addEventListener('click', () =>
        garder(TABLE[cle] || 'entrainement', { [cle]: b.dataset.val })));
    }
    // Un champ et « Enregistrer » : un nombre, une date, un texte.
    function champ(cle, titre, type) {
      versQuestion();
      const n = NOMBRES[cle], src = (TABLE[cle] === 'mesures' ? m() : e())[cle];
      const entree = type === 'ligne' ? '<input class="mrt-champ" name="valeur" maxlength="60" autocomplete="' + (cle === 'prenom' ? 'given-name' : 'family-name') + '" value="' + esc(src || '') + '">'
        : type === 'date' ? window.mrtDateTrois.html('valeur', src || '')
        : type === 'texte' ? '<textarea class="mrt-champ" name="valeur" maxlength="300" rows="3" placeholder="ex. tendon d\'Achille gauche">' + esc(src || '') + '</textarea>'
        : '<input class="mrt-champ" name="valeur" inputmode="decimal" placeholder="' + n.ex + '" value="' + esc(virgule(src)) + '">';
      corps.innerHTML = barre(titre, true) + '<form class="ps-valeur" novalidate>' + (type === 'date' ? '<div class="cal-champ">' + entree + '</div>' // date : Jour, Mois, Année, sans redire le titre
          : '<label class="cal-champ"><span>' + titre + (n && n.unite ? ' (' + n.unite + ')' : '') + '</span>' + entree + '</label>' + (n && n.aide ? '<p class="ps-aide">' + n.aide + '</p>' : '')) +
        (suite ? '<div class="ps-pied"><button type="submit" class="mrt-btn is-principal">Continuer</button></div>' : '<button type="submit" class="mrt-btn is-principal">Enregistrer</button>') + '</form>';
      const f = corps.querySelector('form');
      f.addEventListener('submit', ev => {
        ev.preventDefault();
        const v = type === 'date' ? window.mrtDateTrois.lire(f, 'valeur') : f.valeur.value;
        if (type === 'ligne') return v.trim() ? garder('mesures', { [cle]: v.trim() }) : void (msg().textContent = 'Le ' + titre.toLowerCase() + ' ne peut pas être vide.');
        if (type === 'date') {
          const a = window.mrtBesoin ? window.mrtBesoin.age(v, iso(new Date())) : 30;
          if (!v || !a || a < 10 || a > 110) return void (msg().textContent = 'Cette date de naissance n\'est pas possible.');
          return garder('mesures', { naissance: v });
        }
        if (type === 'texte') return garder('entrainement', { [cle]: v.trim() || null });
        const x = nombre(v);
        if (x !== null && (Number.isNaN(x) || x < n.min || x > n.max || Math.abs(Math.round(x / n.pas) * n.pas - x) > 1e-9)) return void (msg().textContent = n.erreur);
        if (x === null && ligneDe(cle)[3]) return void (msg().textContent = n.erreur);
        garder(n.table, { [cle]: x });
      });
    }
    // Ma semaine : jours pour courir et pour le renforcement (cumulables), jour de la sortie longue, en pastilles ; nombres de
    // séances, un chiffre de 0 à 7. Gardés dans la feuille ; « Enregistrer » (en bas) les range.
    function semaine(brouillon) {
      versQuestion();
      const p0 = e(), b = brouillon || { jc: joursDe(p0, 'jours_course'), jr: joursDe(p0, 'jours_renfo'), jl: p0.jour_long || null, ns: p0.nb_sorties, nr: p0.nb_renfo,
        ds: Number(p0.duree_max_semaine_min) || 0, dl: Number(p0.duree_max_longue_min) || 0 };
      const sig = x => JSON.stringify([x.jc, x.jr, x.jl, x.ns == null ? null : String(x.ns), x.nr == null ? null : String(x.nr), x.ds, x.dl]);
      if (!brouillon) semaineDepart = sig(b);
      // Quitter (croix, « ‹ », Échap) après un changement : la question « Fermer sans enregistrer ».
      semaineChangee = () => { lire(); return sig(b) !== semaineDepart; };
      const pastille = (attr, val, on, lib) => '<button type="button" class="mrt-pastille" ' + attr + '="' + val + '" aria-pressed="' + on + '">' + lib + '</button>';
      const q = (lib, html) => '<div class="ps-sem-q"><p class="cal-champ"><span>' + lib + '</span></p><div class="ps-coches">' + html + '</div></div>';
      const chiffre = (nom, lib, v) => '<label class="ps-sem-q ps-chiffre"><span>' + lib + '</span><input class="mrt-champ" name="' + nom + '" inputmode="numeric" maxlength="1" placeholder="0 à 7" value="' + (v == null ? '' : v) + '"></label>';
      const section = (titre, html) => '<section class="mrt-section"><h2 class="mrt-section-titre">' + titre + '</h2><div class="ps-groupe-l">' + html + '</div></section>';
      corps.innerHTML = barre('Ma semaine', true) +
        section('Course',
          q('Jours possibles', JOURS_COURTS.map((j, i) => pastille('data-jc', i + 1, b.jc.includes(i + 1), j)).join('')) +
          chiffre('nb_sorties', 'Séances maximum par semaine', b.ns) +
          q('Sortie longue', (b.jc.length ? b.jc.map(n => pastille('data-long', n, b.jl === n, JOURS_COURTS[n - 1])).join('') : '') + pastille('data-long', 0, !b.jl, 'Peu importe')) +
          q('Durée max d\'une séance en semaine', DUREES_SEMAINE.map(([v, l]) => pastille('data-ds', v, b.ds === v, l)).join('')) +
          q('Durée max de la sortie longue', DUREES_LONGUE.map(([v, l]) => pastille('data-dl', v, b.dl === v, l)).join(''))) +
        section('Renforcement',
          q('Jours possibles', JOURS_COURTS.map((j, i) => pastille('data-jr', i + 1, b.jr.includes(i + 1), j)).join('')) +
          chiffre('nb_renfo', 'Séances maximum par semaine', b.nr)) +
        '<div class="ps-pied"><button type="button" class="mrt-btn is-principal" data-enregistrer>Enregistrer</button></div>';
      const bascule = (l, n) => (l.includes(n) ? l.filter(x => x !== n) : l.concat([n]).sort((a, c) => a - c));
      const lire = () => corps.querySelectorAll('.ps-chiffre input').forEach(x => { const t = x.value.trim(); b[x.name === 'nb_sorties' ? 'ns' : 'nr'] = t === '' ? null : t; });
      corps.querySelectorAll('button[data-jc], button[data-jr], button[data-long], button[data-ds], button[data-dl]').forEach(btn => btn.addEventListener('click', () => {
        lire();
        const d = btn.dataset;
        if (d.jc) { b.jc = bascule(b.jc, Number(d.jc)); if (b.jl && !b.jc.includes(b.jl)) b.jl = null; }
        if (d.jr) b.jr = bascule(b.jr, Number(d.jr));
        if (d.long) b.jl = Number(d.long) || null;
        if (d.ds != null) b.ds = Number(d.ds);
        if (d.dl != null) b.dl = Number(d.dl);
        semaine(b);
      }));
      corps.querySelector('[data-enregistrer]').addEventListener('click', () => {
        lire();
        if ([b.ns, b.nr].some(t => t !== null && !/^[0-7]$/.test(t))) { msg().textContent = 'Un chiffre de 0 à 7.'; return; }
        msg().textContent = '';
        garder('entrainement', { jours_course: b.jc, jours_renfo: b.jr, jour_long: b.jl, nb_sorties: b.ns === null ? null : Number(b.ns), nb_renfo: b.nr === null ? null : Number(b.nr),
          duree_max_semaine_min: b.ds || null, duree_max_longue_min: b.dl || null });
      });
    }
    // Repère d'allure : son type, puis sa valeur (« Je ne sais pas » : enregistré aussitôt).
    function allure(type) {
      versQuestion();
      const t = type || e().allure_type;
      const saisie = t === 'vma' ? ['VMA (km/h)', virgule(e().vma), 'ex. 15,5', 'decimal'] : t === '5km' ? ['Temps sur 5 km', enTemps(e().temps_5km_s), '', 'duree'] : t === '10km' ? ['Temps sur 10 km', enTemps(e().temps_10km_s), '', 'duree'] :
        t === 'semi' ? ['Temps sur semi-marathon', enTemps(e().temps_semi_s), '', 'duree'] : t === 'marathon' ? ['Temps sur marathon', enTemps(e().temps_marathon_s), '', 'duree'] : null;
      corps.innerHTML = barre('Repère d\'allure', true) + '<div class="ps-groupe-l">' + ECHELLES.allure_type.map(([k, lib]) =>
        '<button type="button" class="ps-choix' + (t === k ? ' is-on' : '') + '" data-type="' + k + '">' + lib + '<i aria-hidden="true">✓</i></button>').join('') + '</div>' +
        (saisie ? '<form class="ps-valeur" novalidate><label class="cal-champ"><span>' + saisie[0] + '</span><input class="mrt-champ" name="valeur" ' + (saisie[3] === 'duree' ? window.mrtFormat.ATTR_DUREE : 'inputmode="' + saisie[3] + '" placeholder="' + saisie[2] + '"') + ' value="' + esc(saisie[1]) + '"></label>' +
          '<button type="submit" class="mrt-btn is-principal">Enregistrer</button></form>' : '');
      corps.querySelectorAll('[data-type]').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.type === 'inconnu') garder('entrainement', { allure_type: 'inconnu' }); else allure(b.dataset.type);
      }));
      const f = corps.querySelector('.ps-valeur');
      if (f) {
        f.valeur.focus();
        f.addEventListener('submit', ev => {
          ev.preventDefault();
          if (t === 'vma') {
            const x = nombre(f.valeur.value);
            if (x === null || Number.isNaN(x) || x < 8 || x > 30) return void (msg().textContent = 'La VMA doit être comprise entre 8 et 30 km/h.');
            garder('entrainement', { allure_type: 'vma', vma: x });
          } else {
            const x = secondes(f.valeur.value), [a, b2, err] = BORNES_TEMPS[t];
            if (x === null || Number.isNaN(x) || x < a || x > b2) return void (msg().textContent = err);
            garder('entrainement', { allure_type: t, [CHAMP_TEMPS[t]]: x });
          }
        });
      }
    }
    // Blessure en cours : où et quoi, depuis quand ; « Plus de blessure » l'efface (données de santé : visibles de l'utilisateur seul).
    function blessure() {
      versQuestion();
      corps.innerHTML = barre('Blessure en cours', true) + '<form class="ps-valeur" novalidate>' +
        '<label class="cal-champ"><span>Blessure</span><textarea class="mrt-champ" name="blessure" maxlength="300" rows="2" placeholder="ex. entorse de la cheville droite">' + esc(e().blessure || '') + '</textarea></label>' +
        '<label class="cal-champ"><span>Depuis le</span><input class="mrt-champ" type="date" name="debut" value="' + esc(e().blessure_debut || '') + '"></label>' +
        '<button type="submit" class="mrt-btn is-principal">Enregistrer</button>' + (e().blessure ? ' <button type="button" class="mrt-btn" data-guerie>Plus de blessure</button>' : '') + '</form>';
      const f = corps.querySelector('form');
      f.addEventListener('submit', ev => {
        ev.preventDefault();
        const t = f.blessure.value.trim(), d = f.debut.value || null;
        if (!t) return void (msg().textContent = 'Décris la blessure, ou touche « Plus de blessure ».');
        if (d && d > iso(new Date())) return void (msg().textContent = 'La date de début ne peut pas être dans le futur.');
        garder('entrainement', { blessure: t, blessure_debut: d });
      });
      const g = corps.querySelector('[data-guerie]');
      if (g) g.addEventListener('click', () => garder('entrainement', { blessure: null, blessure_debut: null }));
    }
    // Licence ou PPS : le type, puis le numéro, la validité et la carte (« Aucun » : enregistré aussitôt, tout est effacé).
    function licence(type) {
      versQuestion();
      if (!type) choisie = null;
      const chemin = e().licence_carte;
      const t = type || e().licence_type, nom = t === 'ffa' ? 'Numéro de licence' : t === 'pps' ? 'Numéro du PPS' : null;
      corps.innerHTML = barre('Licence ou PPS', true) + '<div class="ps-groupe-l">' + ECHELLES.licence_type.map(([k, lib]) =>
        '<button type="button" class="ps-choix' + (t === k ? ' is-on' : '') + '" data-licence="' + k + '">' + lib + '<i aria-hidden="true">✓</i></button>').join('') + '</div>' +
        (nom ? '<form class="ps-valeur" novalidate><label class="cal-champ"><span>' + nom + '</span><input class="mrt-champ" name="valeur" autocomplete="off" value="' +
          esc(t === e().licence_type ? e().licence_numero || '' : '') + '"></label><div class="cal-champ"><span>Valable jusqu\'au</span>' +
          window.mrtDateTrois.html('fin', (t === e().licence_type && e().licence_fin) || (t === 'ffa' ? finSaison() : ''), { annee: new Date().getFullYear() + 1 }) +
          '</div><div class="cal-champ"><span>Carte</span><div class="ps-carte-l"></div><input type="file" accept="image/*" hidden><p class="ps-msg" data-carte-msg role="alert"></p></div>' +
          '<button type="submit" class="mrt-btn is-principal">Enregistrer</button></form>' +
          (chemin ? '<button type="button" class="mrt-btn is-danger ps-carte-suppr" data-carte-supprimer>' + POUBELLE + 'Supprimer la carte</button>' : '') : '');
      const surCarte = t => { const p = corps.querySelector('[data-carte-msg]') || msg(); p.textContent = t; };
      // Effacer l'image rangée ; un refus est dit, et rien d'autre ne change.
      const effacer = async () => { const refus = await C.supprimer(chemin, noterCarte); if (refus) surCarte(refus); return !refus; };
      corps.querySelectorAll('[data-licence]').forEach(b => b.addEventListener('click', async () => {
        if (b.dataset.licence !== 'aucun') return licence(b.dataset.licence);
        if (chemin && !((await window.mrtConfirmer({ texte: 'Supprimer aussi la carte ? Le numéro et la date sont effacés avec elle.', action: 'Tout supprimer', danger: true })) && (await effacer()))) return;
        garder('entrainement', { licence_type: 'aucun', licence_numero: null, licence_fin: null });
      }));
      const bs = corps.querySelector('[data-carte-supprimer]');
      if (bs) bs.addEventListener('click', async () => {
        if ((await window.mrtConfirmer({ texte: 'Supprimer la carte ? Le numéro et la date restent.', action: 'Supprimer', danger: true })) && (await effacer())) apres();
      });
      // La vignette (celle qui vient d'être choisie, sinon celle rangée), « Remplacer » et « Télécharger » ; sans carte, « Ajouter ma carte ».
      const dessinerCarte = async () => {
        const place = corps.querySelector('.ps-carte-l'), url = choisie ? choisie.url : chemin ? await C.lire(chemin) : null;
        if (!place || !place.isConnected) return;
        place.innerHTML = (url ? '<button type="button" class="ps-carte is-vignette" data-carte-plein aria-label="Carte en plein écran"><img src="' + url + '" alt=""></button>' : '') +
          '<div><button type="button" class="mrt-btn" data-carte-choisir>' + (choisie || chemin ? 'Remplacer' : 'Ajouter ma carte') + '</button>' +
          (url && !choisie ? '<a class="mrt-lien" href="' + url + '" download="' + (t === 'ffa' ? 'ma-licence' : 'mon-pps') + '.jpg">Télécharger</a>' : '') + '</div>';
        if (chemin && !url) surCarte('Carte illisible pour l\'instant.');
        if (url) place.querySelector('[data-carte-plein]').addEventListener('click', () => C.pleinEcran(url));
        place.querySelector('[data-carte-choisir]').addEventListener('click', () => corps.querySelector('input[type="file"]').click());
      };
      const f = corps.querySelector('.ps-valeur');
      if (f) {
        f.valeur.focus();
        dessinerCarte();
        const fichier = f.querySelector('input[type="file"]');
        fichier.addEventListener('change', async () => {
          const x = fichier.files[0]; fichier.value = '';
          if (!x) return;
          surCarte('');
          try { choisie = await C.preparer(x); } catch (err) { return surCarte(err.message); }
          dessinerCarte();
        });
        f.addEventListener('submit', async ev => {
          ev.preventDefault();
          const v = f.valeur.value.trim(), envoi = f.querySelector('[type="submit"]');
          if (v.length > 30) return void (msg().textContent = 'Le numéro tient en 30 caractères au plus.');
          const fin = window.mrtDateTrois.lire(f, 'fin'), auj = new Date();
          if (fin === null) return void (msg().textContent = 'Cette date de validité n\'est pas possible.');
          // Garde-fou d'une année mal tapée : ni un PPS ni une licence ne dure plus de deux ans.
          if (fin > iso(new Date(auj.getFullYear() + 2, auj.getMonth(), auj.getDate()))) return void (msg().textContent = 'Cette date est dans plus de deux ans : vérifie l\'année.');
          // Numéro, date ou type changés sans nouvelle image : la carte rangée est sans doute l'ancienne.
          const avant = e(), autre = (a, b) => a && a !== b, perimee = chemin && !choisie && (autre(avant.licence_type, t) || autre(avant.licence_numero, v) || autre(avant.licence_fin, fin));
          const retirer = perimee && await window.mrtConfirmer({ texte: 'Ta carte date d\'avant ce changement. Retirer l\'ancienne carte ?', action: 'Retirer', annuler: 'Garder', danger: true });
          if (envoi.disabled) return;
          envoi.disabled = true; msg().textContent = ''; surCarte('');
          // Le numéro et la date d'abord : un envoi d'image raté ne les perd pas.
          if (!(await ranger(etat, 'entrainement', { licence_type: t, licence_numero: v || null, licence_fin: fin || null }))) { envoi.disabled = false; msg().textContent = 'Enregistrement impossible pour l\'instant.'; return; }
          if (choisie) envoi.insertAdjacentHTML('afterend', window.mrtPatience('Envoi de la carte'));
          const refus = choisie ? await C.envoyer(choisie.blob, noterCarte) : retirer ? await C.supprimer(chemin, noterCarte) : null;
          if (!refus) { choisie = null; return voile.isConnected ? apres() : opts.surMaj && opts.surMaj(etat); }
          if (opts.surMaj) opts.surMaj(etat);
          const traits = f.querySelector('.mrt-patience'); if (traits) traits.remove();
          envoi.disabled = false; surCarte(refus);
        });
      }
    }
    function question(k) {
      const l = ligneDe(k);
      if (!l) return;
      courante = k;
      semaineChangee = null;
      if (l[4] === 'blessure') return blessure();
      if (l[4] === 'licence') return licence();
      if (l[4] === 'semaine') semaine(); else if (l[4] === 'allure') allure(); else if (l[4] === 'choix') choix(k, l[1]); else champ(k, l[1], l[4]);
    }
    let semaineDepart = '', semaineChangee = null;
    // En quittant Ma semaine : sans changement, on quitte ; après un changement, on demande d'abord.
    const quitter = async faire => {
      const garde = semaineChangee; semaineChangee = null;
      if (garde && garde() && !(await window.mrtConfirmer(window.mrtAbandon))) { semaineChangee = garde; return; }
      faire();
    };
    corps.addEventListener('click', ev => {
      if (ev.target.closest('[data-fermer]')) return quitter(fermer);
      const rep = ev.target.closest('[data-reprendre]');
      if (rep) { const x = aReprendre(etat, rep); if (x) garder('entrainement', x); return; }
      const q = ev.target.closest('[data-q]');
      if (!q) return;
      const k = q.dataset.q;
      if (k === 'fermer') quitter(fermer); else if (k === 'liste') quitter(racine); else question(k);
    });
    if (hote) return void question(seule);
    lireEntrainement(etat).then(() => {
      if (!seule && !lecture) poserFcVue(corps, etat);
      if (seule) question(seule); else racine();
      voile.querySelector('.mc-panneau').focus({ preventScroll: true });
    });
  }

  // Export de toutes ses données (droit à la portabilité, RGPD ; Profil, § 2, élément 15) : un fichier JSON, une liste par table,
  // ses seules lignes (le site partagé rend lisibles celles d'autres coureurs), lues par paquets de 1 000. Les jetons Strava ne sont
  // jamais lisibles dans le navigateur : la connexion part sans eux. Tables de référence (types, formats) exclues.
  const EXPORT = [['profils', 'id'], ['preferences', 'utilisateur'], ['profil_entrainement', 'utilisateur'], ['courses', 'utilisateur'], ['courses_circuits', 'utilisateur'], ['logements', 'utilisateur'],
    ['trajets', 'utilisateur'], ['course_materiel', 'utilisateur'], ['materiel_catalogue', 'utilisateur'], ['materiel_listes', 'utilisateur'], ['materiel_liste_articles', 'utilisateur'], ['equipements', 'utilisateur'], ['plan_semaines', 'utilisateur'],
    ['seances', 'utilisateur'], ['propositions', 'utilisateur'], ['semaines_adaptees', 'utilisateur'], ['bilans_course', 'utilisateur'], ['activites', 'utilisateur'], ['analyses_stats', 'utilisateur'], ['aliments', 'utilisateur'],
    ['repas_lignes', 'utilisateur'], ['sport_jour', 'utilisateur'], ['partages', 'proprietaire'], ['usage_ia', 'utilisateur'],
    ['connexions_strava', 'utilisateur', 'utilisateur, athlete_id, permissions, etat, derniere_synchro, cree']];
  async function exporter(id) {
    const db = window.mrtSupabase, tables = {};
    for (const [t, col, champs] of EXPORT) {
      const lignes = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await db.from(t).select(champs || '*').eq(col, id).range(de, de + 999);
        if (error) { if (/does not exist|PGRST205|schema cache/i.test(String(error.message || '') + error.code)) break; throw error; }
        lignes.push(...(data || []));
        if (!data || data.length < 1000) break;
      }
      tables[t] = lignes;
    }
    const jour = new Date(), iso = jour.getFullYear() + '-' + String(jour.getMonth() + 1).padStart(2, '0') + '-' + String(jour.getDate()).padStart(2, '0');
    const fichier = new Blob([JSON.stringify({ site: 'MyRunTools', exporte_le: jour.toISOString(), tables }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(fichier); a.download = 'myruntools-mes-donnees-' + iso + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return Object.values(tables).reduce((n, l) => n + l.length, 0);
  }

  // La page : la section Strava en tête, puis les sections repliables (ouvertes d'office s'il y manque une réponse obligatoire),
  // Mon matériel en dernier ; une ligne ouvre sa question dans la feuille ; « Reprendre » range le repère du Palmarès.
  async function page(el, etat) {
    if (etat.lectureSeule) { el.innerHTML = '<div class="mp-cadre"><p class="mp-vide">Le profil n\'est pas partagé.</p></div>'; return; }
    await lireEntrainement(etat);
    // L'état ouvert ou fermé de chaque section : d'office au premier affichage, puis celui que le coureur a choisi (gardé à chaque redessin).
    const ouvert = {}, m0 = etat.mesures || {}, e0 = etat.entrainement || {};
    SECTIONS.forEach(([id, , ls]) => { ouvert[id] = ouverteDOffice(ls, m0, e0); });
    ouvert.materiel = false; ouvert.donnees = false;
    const cible = location.hash.slice(1);
    if (cible in ouvert) ouvert[cible] = true;
    el.addEventListener('toggle', ev => { const d = ev.target, sec = d.closest && d.closest('.mp-sec'); if (sec && d.parentElement === sec) { ouvert[sec.id] = d.open; if (sec.id === 'sante' && d.open) montrerFcVue(); } }, true);
    // Santé ouverte : la FC max plus haute vue par Strava, lue à ce moment-là seulement, vient sous sa ligne.
    const montrerFcVue = () => poserFcVue(el, etat);
    let compteMateriel = '';
    const materielHtml = () => (window.mrtLogistique ? sectionRepliable('materiel', 'Mon matériel', '<span class="mp-resume" data-mm-compte>' + compteMateriel + '</span>', ouvert.materiel, '<div class="mp-materiel"></div>') : '');
    // (10) Strava : la connexion (strava.js, docs/module-strava-specification.md, § 2) ; l'import de l'export Strava au menu « Plus »
    // (la même feuille que sur Mes stats, § 6). Sans la connexion (strava.js absent) : l'import seul.
    const stravaHtml = () => (window.mrtImport ? '<section class="mrt-section" id="connexions"><h2 class="mrt-section-titre ps-section-t">Strava</h2><div class="ps-groupe-l st-groupe-strava">' +
      (window.mrtStrava ? window.mrtStrava.ligneHtml({ importer: true, dernier }) : '<div class="st-strava"><div class="st-strava-actions"><button type="button" class="mrt-btn" data-import>Importer un export</button></div></div>') + '</div></section>' : '');
    // (15) Mes données : l'export de toutes ses données, en dernier.
    const donneesHtml = () => sectionRepliable('donnees', 'Mes données', '', ouvert.donnees, '<div class="mp-donnees"><p class="mp-vide">Toutes tes données dans un fichier, à garder ou à emporter ailleurs.</p>' +
      '<button type="button" class="mrt-btn" data-exporter>Exporter</button><p class="mp-donnees-msg" role="status"></p></div>');
    const dessiner = () => {
      // Un cadre par bloc, jamais un cadre dans un cadre (design.md, § 1) : Strava, puis les rubriques du coureur.
      const st = stravaHtml();
      el.innerHTML = (st ? '<div class="mp-cadre mp-bloc-strava">' + st + '</div>' : '') + '<div class="mp-cadre">' + listeHtml(etat, ouvert) + materielHtml() + donneesHtml() + '</div>';
      if (window.mrtLogistique) window.mrtLogistique.materiel(el.querySelector('.mp-materiel'), (n, listes) => {
        compteMateriel = (!n ? 'Aucun équipement' : n + (n > 1 ? ' équipements' : ' équipement')) + (listes ? ' · ' + listes + (listes > 1 ? ' listes' : ' liste') : '');
        const z = el.querySelector('[data-mm-compte]'); if (z) z.textContent = compteMateriel;
      });
    };
    // Le bloc Strava seul, redessiné (état, menu Plus avec la date du dernier import).
    let dernier = null;
    const stravaMaj = () => { const z = el.querySelector('[data-strava]'); if (z && window.mrtStrava) z.outerHTML = window.mrtStrava.ligneHtml({ importer: true, dernier }); };
    // Le bilan d'un import, sous les boutons de Strava (jusqu'au prochain affichage).
    const annoncer = texte => { const z = el.querySelector('[data-strava]'); if (!z) return; const p = z.querySelector('.st-strava-bilan') || document.createElement('p');
      p.className = 'st-strava-bilan'; p.setAttribute('role', 'status'); p.textContent = texte; if (!p.parentNode) z.querySelector('.st-strava-actions').after(p); };
    el.addEventListener('click', async ev => {
      const rep = ev.target.closest('[data-reprendre]');
      if (rep) {
        const x = aReprendre(etat, rep);
        if (x && await ranger(etat, 'entrainement', x)) dessiner();
        return;
      }
      const bx = ev.target.closest('[data-exporter]');
      if (bx) {
        const msg = el.querySelector('.mp-donnees-msg');
        bx.disabled = true; msg.innerHTML = window.mrtPatience('Préparation du fichier…', 'ligne');
        try { const n = await exporter(etat.id); msg.textContent = 'Fichier téléchargé : ' + n + (n > 1 ? ' lignes.' : ' ligne.'); }
        catch (e) { console.warn(e); msg.textContent = 'Export impossible pour l\'instant, réessaie plus tard.'; }
        bx.disabled = false;
        return;
      }
      if (ev.target.closest('[data-import]')) {
        // Import fini : la date du dernier import relue (menu Plus), puis le bilan sous les boutons.
        window.mrtImport.feuille({ id: etat.id, surFin: async r => { dernier = (await window.mrtImport.dernierImport()) || null; stravaMaj(); annoncer(window.mrtImport.finTexte(r)); } });
        return;
      }
      const q = ev.target.closest('[data-q]');
      if (q && !justeFermee()) feuille({ etat, question: q.dataset.q, surMaj: dessiner });
    });
    if (window.mrtImport) [dernier] = await Promise.all([window.mrtImport.dernierImport().then(d => d || null), window.mrtStrava ? window.mrtStrava.lire() : null]);
    dessiner();
    if (ouvert.sante) montrerFcVue();
    if (window.mrtStrava && window.mrtImport) window.mrtStrava.brancher(el, stravaMaj);
    if (location.hash) { const z = el.querySelector(location.hash); if (z) z.scrollIntoView(); }
  }

  // Pour le parcours de Mon plan (plan-parcours.js) : les mêmes échelles, résumés, contrôles et enregistrements.
  window.mrtProfil = { page, feuille, validite, quandLicence, manquants, tousManquants, duPalmares, ECHELLES, libelleDe, choixTexte, ranger, lireEntrainement, faiteDe,
    resumeAllure, resumeCourse, allureFaite, DUREES_SEMAINE, DUREES_LONGUE, libDuree, secondes, enTemps, nombre, virgule, CHAMP_TEMPS, NOM_TEMPS, BORNES_TEMPS, repereDe, JOURS_COURTS, JOURS_LONGS, joursDe };
})();
