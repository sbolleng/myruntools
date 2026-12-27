// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { demanderPlan, chromium, fs, path, RACINE, PROJET, AUJOURDHUI, LIB, CAPTURES, TUILE, GPX, boucle, GPX_DEUX, GPX_SEGMENTS, SEULS, LARGEURS, reglagesSite, SANS_CAPTCHA, simulerBase, ouvrir, reglage, sansSaut, PARIS, dateTrois, jeuObjectif, ouvrirBloc, repondre, surDialogue, toucher, navigateur, pause, sansInsecable, egal, DOSSIER } = require('../commun');

module.exports = {
  // Spécification générale, thèmes : chaque page prend le thème de l'utilisateur, cadres compris.
  // Connexion par adresse e-mail et mot de passe (specification-generale.md, § 3 ; module-preferences-specification.md, § 6).
  // Spécification Préparation, § 10 : plan de saison (saisons, phases hors saison, repères, alertes) et page Préparation.
  async preparationSaison(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const copie = f => { const d = JSON.parse(JSON.stringify(db)); if (f) f(d); return d; };
    const course = (d, n) => d.courses.find(c => c.id === id(n));
    // La vue d'ensemble (§ 5.1 bis, audit, lot 6b) : carte de l'Objectif et sa place, ✎ et ⋯, le bandeau (le fil du plan), le graphique de la sortie longue, le détail d'une semaine.
    const lire = p => p.evaluate(() => {
      const t = s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
      const cols = [...document.querySelectorAll('.ps-g-col')];
      // Les phases de toute la saison (calcul commun avec le Calendrier) : lues par le calcul de la page.
      const hote = [...document.querySelectorAll('*')].find(x => x.__ctx), P = window.mrtPreparation, ps = hote ? P.planSaison(hote.__ctx) : null;
      const ph = l => { const x = ps && P.phaseDe(ps, l); return 'ph-' + (x ? x.phase : 'entretien'); };
      return {
        titre: t('.ps-objectif .ps-titre'), sous: t('.ps-objectif .ps-sous'), j: t('.ps-objectif .ob-cpt'), court: t('.ps-court'), place: t('.ps-place'), fil: t('.ps-fil'),
        reglages: [...document.querySelectorAll('#ps-reglages-menu .mrt-menu-l')].map(b => b.textContent.trim()), ronds: [...document.querySelectorAll('.ps-ronds > .mrt-rond, .ps-ronds .ps-reglages > .mrt-rond')].map(b => b.getAttribute('aria-label')),
        semaines: cols.length ? [cols[0].dataset.semaine, cols[cols.length - 1].dataset.semaine, cols.length] : [], courante: (document.querySelector('.ps-g-col.is-courante') || { dataset: {} }).dataset.semaine || null,
        phases: ['2026-11-09', '2026-11-16', '2026-11-30', '2027-03-08', '2027-04-12', '2027-04-19', '2027-05-03', '2027-05-10', '2027-08-16', '2027-08-30'].map(ph),
        marques: [...document.querySelectorAll('.ps-g-c')].map(e => e.closest('.ps-g-col').dataset.semaine + ' ' + [...e.classList].filter(c => c !== 'ps-g-c').join(' ')),
        alertes: ['Alertes (' + document.querySelectorAll('.ps-alerte').length + ')', ...[...document.querySelectorAll('.ps-alerte')].map(e => e.dataset.alerte)],
        textesAlertes: [...document.querySelectorAll('.ps-alerte')].map(e => e.textContent.replace(/\s+/g, ' ').trim()),
        retires: document.querySelectorAll('.ps-courses, .ps-suggestion, .ps-historique, [data-frise], .mrt-plein, .ps-profil-etat, .ps-prop-repli, [data-ia="proposer"], .ps-frise-z, .ps-semaine, [data-profil]:not(.ps-ia-aide [data-profil])').length,
        reperes: [...document.querySelectorAll('.cal-s-ligne .cal-v-rep')].map(e => e.closest('.cal-s-ligne').dataset.jourLigne + ' ' + e.textContent),
        detail: t('.ps-detail-t'), raison: t('.ps-detail-r'), sl: t('.ps-detail-sl'),
        lien: (document.querySelector('a.ps-vers-cal') || { getAttribute: () => null }).getAttribute('href'), texteLien: t('a.ps-vers-cal'), guideBas: document.querySelectorAll('.mrt-guide').length,
        libelleObjectif: document.querySelectorAll('.ps-objectif .ob-role, .ps-saison .ob-lib').length,
        ordre: [...document.querySelectorAll('.ps-vue > :not(.ps-volet), .ps-volet > *')].map(e => e.className.split(' ').find(c => c.startsWith('ps-'))),
        debordement: document.documentElement.scrollWidth > innerWidth
      };
    });
    for (const [nom, w] of [['ordinateur', 1200], ['téléphone', 390]]) {
      const { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', w, copie(), {}, PARIS);
      await p.waitForSelector('.ps-graphe');
      const r = await lire(p);
      pb.push(
        egal(['Trail des Gorges', 'dim. 7 mars 2027 · 45 km · 2 100 m D+', '137j', null, 'Début le lun. 16 nov. 2026', ['Changer d\'Objectif', 'Exporter'], ['Régler les phases', 'Autres actions']], [r.titre, r.sous, r.j, r.court, r.place, r.reglages, r.ronds],
          nom + ', carte de l\'Objectif : nom, date, distance et D+, compteur 137 j, début de la préparation ; ✎ Régler les phases, ⋯ Changer d\'Objectif et Exporter'),
        egal('Ta plus grosse sortie longue : 04:00:00, la semaine du 15 févr. Tu pars de 02:38:00.', r.fil, nom + ', bandeau : le fil du plan en une phrase, tiré de la trajectoire'),
        egal(['2026-11-16', '2027-03-01', 16], r.semaines, nom + ', graphique : une barre par semaine de la préparation, du 16 novembre à la semaine du jour J'),
        egal(['ph-entretien', 'ph-recuperation', 'ph-base', 'ph-recuperation', 'ph-recuperation', 'ph-entretien', 'ph-entretien', 'ph-base', 'ph-affutage', 'ph-recuperation'], r.phases,
          nom + ', phases : Entretien avant la saison, saison du Trail des Gorges dès le 16 novembre (d\'abord la récupération du Trail du Lac), Récupération jusqu\'au 17 avril, Entretien, saison du Trail des Crêtes dès le 10 mai, affûtage dès le 16 août'),
        egal(['2026-11-30 r-preparatoire', '2026-12-07 r-plaisir', '2027-03-01 r-objectif'], r.marques, nom + ', graphique : les courses de la préparation sous leur semaine, par rôle'),
        egal(['Semaine 1 · du 16 nov. · Récupération', 'Récupération jusqu\'au lun. 23 nov. : séances faciles seulement.', 'Pas de sortie longue'], [r.detail, r.raison, r.sl], nom + ', détail de la première semaine (avant le début) : la récupération du Trail du Lac, sa consigne, pas de sortie longue'),
        egal([['Alertes (0)'], 0, ['ps-objectif', 'ps-bandeau', 'ps-graphe', 'ps-detail', 'ps-guide-bas']], [r.alertes, r.retires, r.ordre], nom + ', pas d\'alerte ; plus de frise par colonnes, de « Cette semaine », de « Mon profil » ni de lien « Mon calendrier » en double ; l\'ordre de la page'),
        egal(false, r.debordement, nom + ', débordement horizontal'),
        egal([], erreurs, nom + ', erreurs JavaScript'));
      await p.click('.ps-g-col[data-semaine="2027-02-22"]');
      pb.push(egal(['Semaine 15 · du 22 févr. · Affûtage', 'calendrier.html#semaines=2027-02-22'], [await p.textContent('.ps-detail-t'), await p.getAttribute('.ps-detail a', 'href')], nom + ', toucher une barre : le détail de sa semaine, son lien vers Mon calendrier'));
      if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'preparation-' + nom.replace('é', 'e') + '.png'), fullPage: true });
      await ctx.close();
    }
    // Un seul lien vers la semaine : « Voir la semaine » du détail (la semaine en cours d'office) ; « + Préparatoire » principal, comme « + Course » ; le Guide en bas.
    let { p, ctx } = await ouvrir(nav, 'preparation.html', 1200, copie(), {}, { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-30T10:00:00+01:00') });
    await p.waitForSelector('.ps-graphe');
    let r = await lire(p);
    pb.push(egal([0, ['calendrier.html#semaines=2026-11-30'], true, 1, 0], [await p.locator('a.ps-vers-cal').count(), await p.$$eval('.ps-vue a[href^="calendrier.html"]', l => l.map(a => a.getAttribute('href'))),
      await p.evaluate(() => document.querySelector('[data-prepa]').classList.contains('is-principal')), r.guideBas, r.libelleObjectif],
      'un seul lien vers Mon calendrier (« Voir la semaine », la semaine en cours) ; « + Préparatoire » en bouton principal ; le Guide en bas ; pas de libellé « Objectif »'));
    await ctx.close();
    // Les repères du plan sont au Calendrier, vue Semaine (audit, lot 4a).
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html', 1200, copie(), {}, { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-09T10:00:00+01:00') }));
    await p.waitForSelector('.cal-s-ligne');
    pb.push(egal(['2026-11-12 Allégé', '2026-11-13 Allégé', '2026-11-14 Allégé'], (await lire(p)).reperes.filter(x => x < '2026-11-16'), 'Calendrier : repères dans les lignes, allégé du 12 au 14 novembre avant le Trail du Lac'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, copie(), {}, { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-30T10:00:00+01:00') }));
    await p.waitForSelector('.ps-objectif');
    r = await lire(p);
    const cal = await ouvrir(nav, 'calendrier.html', 1200, copie(), {}, { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-30T10:00:00+01:00') });
    await cal.p.waitForSelector('.cal-s-ligne'); r.reperes = (await lire(cal.p)).reperes; await cal.ctx.close();
    pb.push(egal([0, '2026-11-30', '2026-11-16', 'Semaine 3 sur 16', true], [r.reperes.filter(x => /Récupération/.test(x)).length, r.courante, r.semaines[0], r.place, / Tu es parti de /.test(r.fil)],
      'au 30 novembre : plus de « Récupération » dans les lignes des jours ; le graphique part du début de la préparation, la semaine en cours repérée, « Semaine 3 sur 16 », « Tu es parti de »'));
    await ctx.close();
    // Alertes, dans le bandeau de MyRunTools.
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, copie(d => { course(d, 5).statut = 'confirmee'; course(d, 5).date = '2027-07-31'; }), {}, PARIS));
    await p.waitForSelector('.ps-objectif');
    r = await lire(p);
    pb.push(egal([['Alertes (1)', 'recup-affutage'], true, 1], [r.alertes, /^Ultra du Plateau : récupération jusqu'au .*18 août.*, sur l'affûtage de Trail des Crêtes$/.test(r.textesAlertes[0]), await p.locator('.ps-bandeau .ps-alerte').count()],
      'Ultra du Plateau confirmé au 31 juillet : récupération dans l\'affûtage du Trail des Crêtes, l\'alerte dans le bandeau'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, copie(d => { course(d, 7).date = '2027-05-02'; }), {}, PARIS));
    await p.waitForSelector('.ps-objectif');
    r = await lire(p);
    pb.push(egal([['Alertes (1)', 'proches'], true, 'ph-recuperation'], [r.alertes, r.textesAlertes[0] === 'Trail des Gorges et Trail des Crêtes : 8 semaines d\'écart (12 conseillées)', r.phases[3]],
      'données d\'avant le parcours, Trail des Crêtes au 2 mai : alerte Objectifs trop proches ; la saison suivante commence le 8 mars, par la récupération'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, copie(d => { course(d, 4).statut = 'confirmee'; course(d, 4).date = '2027-08-14'; }), {}, PARIS));
    await p.waitForSelector('.ps-objectif');
    r = await lire(p);
    pb.push(egal([['Alertes (2)', 'recup-affutage', 'prepa-proche'], 'Trail des Cimes : à 14 jours de Trail des Crêtes (3 semaines conseillées)'], [r.alertes, r.textesAlertes[1]], 'Trail des Cimes au 14 août : Préparatoire trop proche et récupération dans l\'affûtage, en une ligne chacune'));
    await ctx.close();
    // Plan plus court que le minimum du format (trail long : 12 semaines) : dit dans la carte.
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, copie(d => { course(d, 3).prepa_semaines = 8; }), {}, PARIS));
    await p.waitForSelector('.ps-objectif');
    pb.push(egal('Plan court : 8 semaines (12 au minimum)', (await lire(p)).court, 'plan de 8 semaines pour un trail long : « Plan court » dans la carte'));
    await ctx.close();
    // L'Objectif a un parcours : le titre se coupe sans erreur et l'IA propose (une erreur dans le dessin empêchait la proposition).
    let erreursP;
    ({ p, ctx, erreurs: erreursP } = await ouvrir(nav, 'preparation.html', 1200, copie(d => { course(d, 3).parcours = 'Le grand'; }), {}, PARIS));
    await p.waitForSelector('.ps-objectif .ob-p');
    await p.waitForFunction(() => document.querySelector('.ps-bandeau'));
    pb.push(egal([[], true], [erreursP, (await p.textContent('.ps-titre')).includes('Le grand')], 'Objectif avec un parcours : aucune erreur JavaScript, le bandeau s\'affiche'));
    await ctx.close();
    // Sans Objectif : le parcours « Construire mon plan » (§ 5.0) à la place de la page.
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, copie(d => { d.courses.forEach(c => { if (c.role === 'objectif' || c.role === 'objectif_intermediaire') c.role = 'preparatoire'; }); }), {}, PARIS));
    await p.waitForSelector('.pp[data-ecran="plan"]');
    pb.push(egal([0, 'Ton plan'], [await p.locator('.ps-g-col').count(), await p.textContent('.pp .fc-libelle')], 'sans Objectif : le parcours, pas de graphique'));
    await ctx.close();
    // Calendrier : la récupération d'un Objectif en rose (semaine du 8 mars), l'Entretien sans fond.
    ({ p, ctx } = await ouvrir(nav, 'calendrier.html#mois=2027-03', 1200, copie(), { 'mrt-calendrier-phases': '1' }, PARIS));
    await p.waitForSelector('.cal-m2');
    pb.push(egal(['ph-affutage', 'ph-recuperation', true], await p.evaluate(() => {
      const c = j => document.querySelector('.cal-m2-case[data-jour="' + j + '"]'), cl = j => [...c(j).closest('.cal-m2-ligne').classList].find(x => x.startsWith('ph-')) || null;
      return [cl('2027-03-02'), cl('2027-03-09'), getComputedStyle(c('2027-03-09')).backgroundColor !== getComputedStyle(c('2027-03-02')).backgroundColor];
    }), 'Calendrier, mars 2027 : affûtage puis Récupération du Trail des Gorges, d\'une autre couleur'));
    await ctx.close();
    // Lecture seule : la vue s'affiche, sans réglages ni « + ».
    const autre = '00000000-0000-0000-0000-00000000000b';
    const partage = copie(d => {
      d.courses = d.courses.filter(c => c.utilisateur !== autre).map(c => Object.assign({}, c, { utilisateur: autre }));
      d.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
      d.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
    });
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, partage, { 'mrt-vue': autre }, PARIS));
    await p.waitForSelector('.ps-objectif');
    r = await lire(p);
    pb.push(egal([true, ['Autres actions'], ['Exporter'], 0], [/Trail des Gorges/.test(r.titre || ''), r.ronds, r.reglages, await p.locator('[data-prepa]').count()], 'lecture seule : la vue s\'affiche, pas de ✎ ni de « + Préparatoire », seul « Exporter » sous ⋯'));
    await ctx.close();
    return pb;
  },
  // Spécification Préparation, § 6 (lot 3) : séances proposées par l'IA ; l'appel est remplacé par des réponses fixes, sans coût.
  // Construire mon plan (spécification Préparation, § 5.0) : le parcours, écran par écran ; le chevauchement de deux Objectifs ;
  // la préparatoire pertinente (règles fixes) ; les questions déjà répondues sautées.
  async preparationParcours(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const COMPLET = { utilisateur: moi, niveau: 'intermediaire', engagement: 'equilibre', volume_tranche: '20-40', volume_max_tranche: 'idem', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], nb_sorties: 3, jour_long: 6, allure_type: '10km', temps_10km_s: 2730 };
    const copie = f => {
      const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = []; d.appels = [];
      d.relais = corps => { d.appels.push(corps); return { status: 200, body: { id: 'prop-1', reponse: { recommandation: 'Entretien.', seances: [] } } }; };
      if (f) f(d);
      return d;
    };
    const sansObjectif = d => d.courses.forEach(c => { if (c.role === 'objectif' || c.role === 'objectif_intermediaire') c.role = 'preparatoire'; });
    const ecran = p => p.evaluate(() => { const e = document.querySelector('.pp'); return e ? e.dataset.ecran : null; });
    const vers = async (p, k) => { await p.waitForFunction(k => (document.querySelector('.pp') || {}).dataset && document.querySelector('.pp').dataset.ecran === k, k); };
    const choix = p => p.evaluate(() => [...document.querySelectorAll('.pp .ps-choix')].map(b => b.textContent.replace('✓', '').replace(/\s+/g, ' ').trim() + (b.disabled ? ' [inactif]' : '')));
    const msg = p => p.evaluate(() => document.querySelector('.pp .ps-msg').textContent);
    const prog = p => p.evaluate(() => Number(document.querySelector('.pp-prog').getAttribute('aria-valuenow')));
    // 1. Sans Objectif : la page est le parcours ; ni retour ni croix au premier écran.
    let d = copie(sansObjectif);
    let { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS);
    await vers(p, 'plan');
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'parcours-plan.png') });
    pb.push(egal([['Une course ou un trailPréparer une course de ta saison.', 'Me maintenir en formeGarder ton niveau, sans course visée.'], 0, 0, 0],
      [await choix(p), await p.locator('.pp [data-pp="retour"]').count(), await p.locator('.pp [data-pp="fermer"]').count(), await prog(p)], 'écran 1 : une course ou Me maintenir en forme ; ni retour ni croix'));
    pb.push(egal('Quel est ton objectif ?', (await p.textContent('.pp .pp-invite')).trim(), 'écran 1 : la phrase d\'invite sous le titre'));
    await p.click('[data-plan="course"]'); await vers(p, 'course');
    const confirmees = await choix(p);
    await p.click('[data-filtre="toutes"]'); await pause();
    const toutes = await choix(p);
    pb.push(egal([['Trail du Lacdim. 15 nov. 2026 · 24 km · 650 m D+', 'Corrida de Noëldim. 13 déc. 2026 · 10 km · 40 m D+', 'Trail des Gorgesdim. 7 mars 2027 · 45 km · 2 100 m D+', 'Trail des Crêtessam. 28 août 2027 · 60 km · 3 500 m D+'],
      ['Trail du Lac', 'Corrida de Noël', 'Trail des Gorges', 'Trail des Cimes', 'Ultra du Plateau', 'Trail de la Forêtdate à préciser', 'Trail des Crêtes', 'Trail des Sommets'], 1],
      [confirmees, toutes.map(t => t.replace(/(dim|sam)\. .*?(?= \[|$)/, '').replace(/ · .*?(?= \[|$)/, '')), await p.locator('.pp [data-pp="ajouter"]').count()],
      'écran 2 : les confirmées à venir par défaut (date, distance, D+), « Toutes » ajoute options et Repérées ; mois seul : « date à préciser » ; « Ajouter une course » en tête'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'parcours-course.png') });
    await p.click('[data-filtre="confirmees"]'); await pause();
    await p.click('[data-course="' + id(3) + '"]'); await vers(p, 'niveau');
    pb.push(egal([['DébutantTu cours depuis peu, jusqu\'à 10 km.', 'IntermédiaireTu cours chaque semaine, jusqu\'au semi ou à un trail court.', 'ConfirméMarathon ou trails de plus de 40 km, entraînement suivi.', 'ExpertEntraînement structuré depuis des années, tu vises la performance.'], 1, 20],
      [await choix(p), await p.locator('.pp [data-pp="retour"]').count(), await prog(p)], 'écran 3 : quatre niveaux décrits ; retour présent ; progression'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'parcours-niveau.png') });
    await p.click('.pp [data-val="intermediaire"]'); await vers(p, 'engagement');
    pb.push(egal(['En douceurMoins de séances, une hausse lente.', 'Équilibré RecommandéeLe plan qui suit ton niveau.', 'EngagéPlus de temps de course, une hausse plus rapide.'], await choix(p),
      'écran 3 bis : trois engagements décrits, Équilibré recommandé'));
    await p.click('.pp [data-val="engage"]'); await vers(p, 'blessures');
    await p.waitForSelector('.pp-form [name="fragiles"]');
    const champs4 = await p.evaluate(() => [...document.querySelectorAll('.pp-form .cal-champ > span')].map(e => e.textContent).concat([document.querySelector('[data-blesse][aria-pressed="true"]').textContent, document.querySelectorAll('.pp-form [name="blessure"], .pp-form [type="date"]').length]));
    await p.fill('.pp-form [name="fragiles"]', 'genou droit'); await p.click('.pp [data-blesse="oui"]'); await pause();
    await p.click('.pp [data-pp="continuer"]'); await pause();
    const m1 = await msg(p);
    const garde = await p.inputValue('.pp-form [name="fragiles"]');
    await p.fill('.pp-form [name="blessure"]', 'entorse de la cheville droite'); await p.click('.pp [data-pp="continuer"]'); await vers(p, 'volume');
    pb.push(egal([['Points fragiles et blessures passées', 'Blessé en ce moment ?', 'Non', 0], 'Décris la blessure, ou réponds « Non ».', 'genou droit'], [champs4, m1, garde],
      'écran 4 : points fragiles, « Blessé en ce moment ? » Non d\'office, sans date ; Oui sans texte refusé, le texte tapé gardé'));
    await p.click('.pp [data-vol="volume_tranche|20-40"]'); await pause();
    const resteVolume = await ecran(p);
    const contGrise = await p.locator('.pp [data-pp="continuer"]').isDisabled();
    await p.click('.pp [data-vol="sortie_tranche|1h30-2h"]'); await pause();
    const contGrise2 = await p.locator('.pp [data-pp="continuer"]').isDisabled();
    const maxi = await p.evaluate(() => [...document.querySelectorAll('.pp [data-vol^="volume_max_tranche|"]')].map(b => b.textContent));
    await p.click('.pp [data-vol="volume_max_tranche|60-80"]'); await pause();
    const contActif = !(await p.locator('.pp [data-pp="continuer"]').isDisabled());
    await p.click('.pp [data-pp="continuer"]'); await vers(p, 'allure');
    pb.push(egal([true, true, true, ['Comme aujourd\'hui', '40 à 60 km', '60 à 80 km', 'Plus de 80 km']], [contGrise, contGrise2, contActif, maxi],
      'écran 5 : « Continuer » grisé tant qu\'une des trois n\'est pas choisie, actif ensuite ; plus gros volume : « Comme aujourd\'hui » et les tranches au-dessus ; aucun passage automatique'));
    const allure0 = await p.evaluate(() => [document.querySelector('.pp [data-allure][aria-pressed="true"]').textContent, document.querySelector('.pp-form [name="valeur"]').value, document.querySelector('.pp-form .pp-note').textContent]);
    pb.push(egal(['volume', ['Semi', '01:56:05', 'Palmarès · 4 oct. 2026']], [resteVolume, allure0], 'écran 5 : « Continuer » ; écran 6 : le semi du Palmarès prérempli'));
    await p.click('.pp [data-allure="marathon"]'); await pause();
    await p.fill('.pp-form [name="valeur"]', '014000'); await p.click('.pp [data-pp="continuer"]'); await pause();
    const m2 = await msg(p);
    await p.fill('.pp-form [name="valeur"]', '034500'); await p.click('.pp [data-pp="continuer"]'); await vers(p, 'semaine');
    pb.push(egal('Le temps sur marathon s\'écrit 03:45:00 (entre 01:50:00 et 08:00:00).', m2, 'repère sur marathon : 1:40:00 refusé'));
    pb.push(egal([0, 'Course'], [await p.locator('.pp [name="nb_renfo"]').count(), await p.textContent('.pp .mrt-section-titre')], 'écran 7 : Ta semaine, section Course seulement'));
    await p.click('.pp [data-jc="2"]'); await p.click('.pp [data-jc="4"]'); await p.fill('.pp [name="nb_sorties"]', '3');
    await p.click('.pp [data-pp="continuer"]'); await pause();
    const m3 = await msg(p);
    const durees = await p.evaluate(() => [...document.querySelectorAll('.pp .ps-sem-q')].slice(-2).map(q => q.textContent));
    await p.click('.pp [data-jc="7"]'); await p.click('.pp [data-long="7"]'); await p.click('.pp [data-ds="60"]'); await p.click('.pp [data-dl="180"]');
    await p.click('.pp [data-pp="continuer"]'); await vers(p, 'but');
    pb.push(egal(['Choisis au moins 3 jours.', ['Durée max d\'une séance en semaine00:45:0001:00:0001:30:00Selon le plan', 'Durée max de la sortie longue01:30:0002:00:0003:00:0004:00:00Selon le plan']], [m3, durees],
      'ma semaine : moins de jours que de séances refusé ; les deux durées max, « Selon le plan » compris'));
    const buts = await choix(p);
    await p.click('[data-but="temps"]'); await pause();
    const but = await p.evaluate(() => [document.querySelector('.pp-form [name="but"]').value, document.querySelector('.pp-form .pp-note').textContent]);
    await p.click('.pp [data-pp="continuer"]'); await vers(p, 'debut');
    pb.push(egal([['FinirArriver au bout, à ton rythme.', 'Viser un tempsTes allures suivent le temps que tu vises.'], ['06:01:31', 'Estimé d\'après Marathon en 03:45:00 : 06:01:31.']], [buts, but],
      'écran 6 bis en trail : Finir ou Viser un temps ; le temps estimé sur le km-effort (45 km, 2 100 m D+)'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'parcours-semaine.png') });
    const debuts = await choix(p);
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'parcours-debut.png') });
    await p.click('.pp [data-debut="0"]'); await vers(p, 'recap');
    const recap = await p.evaluate(() => [document.querySelector('.pp .ps-titre').textContent, document.querySelector('.pp .ps-sous').textContent,
      [...document.querySelectorAll('.pp-recap .ps-ligne-q')].map(b => b.children[0].textContent + ' | ' + b.children[1].textContent), [...document.querySelectorAll('.pp-recap ~ .pp-note')].map(e => e.textContent)]);
    pb.push(egal([['Plan de 16 semaines Recommandéeà partir du lun. 16 nov. 2026', 'Plan de 19 semainesà partir du lun. 26 oct. 2026', 'PersonnaliserRégler les phases semaine par semaine'],
      ['Trail des Gorges', 'dim. 7 mars 2027 · 16 semaines · 45 km', ['Niveau | Intermédiaire · Engagé', 'Blessures | En ce moment : entorse de la cheville droite', 'Volume | 20 à 40 km · 01:30:00 à 02:00:00', 'Repère d\'allure | Marathon en 03:45:00', 'Ta semaine | mar., jeu., dim. · 3 séances, longue le dimanche · 01:00:00 · sortie longue 03:00:00', 'Début | lun. 16 nov. 2026 · 16 semaines', 'But | Viser un temps · 06:01:31'], ['Sortie longue limitée à 03:00:00 par ton temps disponible (04:00:00 conseillées).']]],
      [debuts, recap], 'écran 8 : « Plan de 16 semaines » (recommandé), « Plan de 19 semaines » (dès lundi), personnaliser, la date seule dessous ; écran 9 : le récapitulatif'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'parcours-recap.png') });
    // Le récapitulatif ramène à une question, puis revient.
    await p.click('[data-recap="volume"]'); await vers(p, 'volume');
    const contVol = await p.locator('.pp [data-pp="continuer"]').count();
    await p.click('.pp [data-vol="volume_tranche|40-60"]'); await pause(); await p.click('.pp [data-pp="continuer"]'); await vers(p, 'recap');
    pb.push(egal([1, '40 à 60 km · 01:30:00 à 02:00:00', 'Ton volume actuel'], [contVol, await p.evaluate(() => document.querySelector('[data-recap="volume"] .ps-rep').textContent), 'Ton volume actuel'],
      'récapitulatif, volume : « Continuer » (deux questions), il range et ramène au récapitulatif'));
    await p.click('[data-recap="niveau"]'); await vers(p, 'niveau');
    await p.click('.pp [data-val="confirme"]'); await vers(p, 'recap');
    const niveau2 = await p.evaluate(() => document.querySelector('[data-recap="niveau"] .ps-rep').textContent);
    pb.push(egal('Confirmé · Engagé', niveau2, 'récapitulatif : une ligne ramène à sa question, puis au récapitulatif'));
    d.ecritures = [];
    // Pendant la construction (§ 5.0 bis) : les traits de l'attente à gauche du bouton grisé, au nom inchangé ; seuls, puis avec la phrase.
    await p.evaluate(() => { window.__attentes = []; new MutationObserver(() => { const pied = document.querySelector('.pp-pied'), a = pied && pied.querySelector('.mrt-patience'); if (!a) return;
      const b = pied.querySelector('button'), x = (a.closest('.mrt-patience-ligne') ? 'ligne' : 'seuls') + ' | ' + pied.textContent.replace(/[\s\u00a0]+/g, ' ').trim() + ' | ' + b.disabled + ' | ' + (a.getBoundingClientRect().right <= b.getBoundingClientRect().left);
      if (!window.__attentes.includes(x)) window.__attentes.push(x); }).observe(document.body, { childList: true, subtree: true }); });
    await p.click('.pp [data-pp="construire"]');
    await p.waitForSelector('.ps-objectif .ps-titre');
    pb.push(egal(['seuls | Construction en cours…Construire mon plan avec l\'IA | true | true', 'ligne | MyRunTools prépare tes séances avec l\'IA… Construire mon plan avec l\'IA | true | true'], (await p.evaluate(() => window.__attentes)).filter(x => !/bloc \d/.test(x)), 'construire : l\'attente à gauche du bouton grisé'));
    await p.waitForFunction(() => document.querySelector('.ps-bandeau .ps-ia-msg, .ps-bandeau .ps-reco'));
    const maj = d.ecritures.filter(x => x.table === 'courses').map(x => x.filtres + ' ' + JSON.stringify(x.corps));
    const pr = d.profil_entrainement[0] || {};
    pb.push(egal([['?id=eq.' + id(3) + ' {"role":"objectif","statut":"confirmee","groupe_options":null,"prepa_semaines":null,"temps_vise_s":21691}'], 'Trail des Gorges', 1],
      [maj, (await p.textContent('.ps-objectif .ps-titre')).trim(), Math.min(d.appels.length, 1)], '« Construire mon plan » : Objectif confirmé, durée conseillée ; la page du plan ; l\'IA propose aussitôt le premier bloc'));
    pb.push(egal(['entorse de la cheville droite', '2026-10-20'], [pr.blessure, pr.blessure_debut], 'blessure en cours : datée du jour'));
    pb.push(egal({ niveau: 'confirme', engagement: 'engage', fragiles: 'genou droit', volume_tranche: '40-60', sortie_tranche: '1h30-2h', volume_max_tranche: '60-80', allure_type: 'marathon', temps_marathon_s: 13500, jours_course: [2, 4, 7], nb_sorties: 3, jour_long: 7, duree_max_semaine_min: 60, duree_max_longue_min: 180 },
      (({ niveau, engagement, fragiles, volume_tranche, sortie_tranche, volume_max_tranche, allure_type, temps_marathon_s, jours_course, nb_sorties, jour_long, duree_max_semaine_min, duree_max_longue_min }) => ({ niveau, engagement, fragiles, volume_tranche, sortie_tranche, volume_max_tranche, allure_type, temps_marathon_s, jours_course, nb_sorties, jour_long, duree_max_semaine_min, duree_max_longue_min }))(pr),
      'les réponses rangées dans Mon profil'));
    pb.push(egal([], erreurs, 'parcours, erreurs JavaScript'));
    await ctx.close();

    // 2. Deux Objectifs : le Trail des Crêtes avancé au 2 mai chevauche le Trail des Gorges (récupération jusqu'au 17 avril). Profil complet : sauté.
    d = copie(x => { x.courses.find(c => c.id === id(7)).date = '2027-05-02'; x.profil_entrainement = [Object.assign({}, COMPLET)]; });
    ({ p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 390, d, {}, PARIS));
    await p.waitForSelector('[data-reglages]'); await pause();
    await reglage(p, '[data-parcours]'); await vers(p, 'plan');
    pb.push(egal(1, await p.locator('.pp [data-pp="fermer"]').count(), '« + Objectif » : le parcours, avec la croix'));
    await p.click('[data-plan="course"]'); await vers(p, 'course');
    await p.click('[data-course="' + id(7) + '"]'); await vers(p, 'conflit');
    const conflit = await p.evaluate(() => [document.querySelector('.pp-alerte').textContent, document.querySelector('.pp .fc-libelle') ? 'libellé' : 'sans libellé',
      ...[...document.querySelectorAll('.pp-c-col')].map(c => [...c.querySelectorAll('.ob-role, .ob-date, .ob-nom, .ob-info, .ob-val, .mrt-btn.is-actif, .pp-note')].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '))]);
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'parcours-conflit-tel.png') });
    await p.click('[data-conflit="prendre"]'); await vers(p, 'but');
    const sautes = await ecran(p);
    await p.click('.pp [data-pp="retour"]'); await vers(p, 'conflit');
    await p.click('[data-conflit="garder"]');
    await p.waitForFunction(() => !document.querySelector('.pp'));
    pb.push(egal([['Attention : deux Objectifs se chevauchent', 'sans libellé',
      'Objectif en cours | dim. 7 mars 2027 | Trail des Gorges | Mont-Clair · Trail long | 45 km · 2 100 m D+ | Garder l\'Objectif en cours | Trail des Crêtes devient Plaisir',
      'Nouvel Objectif | dim. 2 mai 2027 | Trail des Crêtes | Mont-Clair · Ultra-trail | 60 km · 3 500 m D+ | Remplacer l\'Objectif en cours | Trail des Gorges devient Plaisir'], 'but', ['?id=eq.' + id(7) + ' {"role":"plaisir"}']],
      [conflit, sautes, d.ecritures.filter(x => x.table === 'courses').map(x => x.filtres + ' ' + JSON.stringify(x.corps))],
      'chevauchement : choisir ; l\'autre devient Plaisir (pas de règle de préparatoire avant un ultra) ; profil complet : du conflit au but ; « Garder » range le rôle et ramène au plan'));
    pb.push(egal(false, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'téléphone : pas de débordement'));
    pb.push(egal([], erreurs, 'chevauchement, erreurs JavaScript'));
    // 3. Préparatoire pertinente (règles fixes) : avant le Trail des Gorges (trail de 42 à 59 km : 21 à 30 km, 4 à 6 semaines).
    const role = (date, distance, format) => p.evaluate(([date, distance, format, idg]) => {
      const c = document.getElementById('saison').__ctx, w = c.courses.find(x => x.id === idg);
      return window.mrtParcours.rolePerdant(c, Object.assign({}, w, { id: 'essai', course: 'Essai', date, distance, dplus: 500, format, type: format.split('_')[0], role: 'objectif' }), w);
    }, [date, distance, format, id(3)]);
    pb.push(egal(['preparatoire', 'plaisir', 'plaisir', 'plaisir', 'plaisir'],
      [await role('2027-01-31', 25, 'trail_court'), await role('2026-12-20', 25, 'trail_court'), await role('2027-01-31', 35, 'trail_court'), await role('2027-01-31', 25, 'route_semi'), await role('2027-04-04', 25, 'trail_court')],
      'préparatoire pertinente : 25 km de trail 5 semaines avant ; sinon Plaisir (11 semaines, 35 km, route, après l\'Objectif)'));
    await ctx.close();
    // Le plan entier est déjà proposé après le premier bloc (blocs du 16 novembre au 8 février) : seule la mise à jour est à voir.
    const couvrirPlan = x => { ['2026-11-16', '2026-12-14', '2027-01-11', '2027-02-08'].forEach((b, i) => x.propositions.push({ id: 'plan-' + i, utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: b, essai: 1, statut: 'acceptee', motif: 'readaptation', reponse: { recommandation: 'Suite.', seances: [] } })); };
    // 4. Mon profil changé après la dernière proposition : la mise à jour se propose (rien avant), et se fait sur demande ; dans Mon profil, aucune ligne d'information.
    const relaisOk = d0 => { d0.appels = []; d0.relais = corps => { d0.appels.push(corps); const id = 'prop-' + d0.appels.length, r = { recommandation: 'Mise à jour.', seances: [] };
      d0.propositions.push({ id, utilisateur: moi, cree: '2026-10-20T10:00:00Z', bloc: corps.bloc, essai: corps.essai, statut: 'brute', motif: corps.motif, reponse: r }); return { status: 200, body: { id, reponse: r } }; }; return d0; };
    const avecProp = maj => relaisOk(copie(x => {
      x.profil_entrainement = [Object.assign({}, COMPLET, { maj })];
      x.propositions = [{ id: 'p1', utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: '2026-10-19', essai: 1, statut: 'acceptee', motif: 'proposer', reponse: { recommandation: 'Entretien.', seances: [] } }];
      couvrirPlan(x);
    }));
    let dAvant = avecProp('2026-10-18T10:00:00Z');
    ({ p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, dAvant, {}, PARIS));
    await p.waitForSelector('.ps-bandeau .ps-reco'); await pause();
    const avant = [dAvant.appels.length, await p.locator('[data-plan-ia]').count()];
    await ctx.close();
    d = avecProp('2026-10-19T12:00:00Z');
    ({ p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    const typeMaj = await demanderPlan(p, true);
    await p.waitForSelector('.ps-bandeau .ps-reco');
    const miseAJour = [typeMaj, d.appels.length > 0, (d.appels[0] || {}).motif, (d.appels[0] || {}).bloc];
    // Audit, lot 6b : « Mon profil » n'est plus au menu de Mon plan (la pastille y mène) ; la feuille, et la mise à jour du plan à sa fermeture, s'ouvrent par le même geste.
    await p.evaluate(() => { const b = document.createElement('button'); b.type = 'button'; b.dataset.profil = ''; document.querySelector('.ps-vue').appendChild(b); b.click(); }); await p.waitForSelector('.ps-profil .ps-ligne-q');
    const infoAvant = await p.locator('.ps-profil .ps-info').count();
    await p.click('.ps-profil [data-q="niveau"]'); await p.click('.ps-profil [data-val="expert"]'); await p.waitForSelector('.ps-profil .ps-ligne-q');
    pb.push(egal([[0, 0], ['maj', true, 'readaptation', '2026-10-19'], 0, 0],
      [avant, miseAJour, infoAvant, await p.locator('.ps-profil .ps-info').count()],
      'profil changé après la dernière proposition : rien de proposé avant ; après, la mise à jour se propose et, demandée, refait le plan (réadaptation, de la semaine en cours) ; dans Mon profil, aucune ligne d\'information'));
    pb.push(egal([], erreurs, 'profil changé, erreurs JavaScript'));
    await ctx.close();
    return pb;
  },
  // Ajouter une course préparatoire (Préparation, § 5.1, n° 16, 26 à 28) : courses de la saison, ajout et son avis, feuille d'une course.
  async preparationPrepa(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const copie = f => { const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = []; if (f) f(d); return d; };
    const hiver = x => x.courses.push(Object.assign({}, x.courses.find(k => k.id === id(1)), { id: id(40), course: 'Trail de l\'Hiver', parcours: null, date: '2027-01-31', statut: 'a_surveiller', inscrit: false, dossard: null, role: null }));
    const puces = p => p.evaluate(() => [...document.querySelectorAll('.ps-sc, .ps-sc-plus')].map(b => b.textContent.replace(/\s+/g, ' ').trim()));
    const majCourses = d => d.ecritures.filter(x => x.table === 'courses').map(x => x.filtres + ' ' + JSON.stringify(x.corps));
    const planMaj = d => d.ecritures.some(x => x.table === 'preferences' && x.corps && x.corps.plan_maj);
    // Le plan entier est déjà proposé après le premier bloc : seule la mise à jour est à voir ; le relais note les appels.
    const couvrirPlan = x => { ['2026-11-16', '2026-12-14', '2027-01-11', '2027-02-08'].forEach((b, i) => x.propositions.push({ id: 'plan-' + i, utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: b, essai: 1, statut: 'acceptee', motif: 'readaptation', reponse: { recommandation: 'Suite.', seances: [] } })); };
    const relaisOk = d0 => { d0.appels = []; d0.relais = corps => { d0.appels.push(corps); const id2 = 'prop-' + d0.appels.length, r = { recommandation: 'Mise à jour.', seances: [] };
      d0.propositions.push({ id: id2, utilisateur: moi, cree: '2026-10-20T10:00:00Z', bloc: corps.bloc, essai: corps.essai, statut: 'brute', motif: corps.motif, reponse: r }); return { status: 200, body: { id: id2, reponse: r } }; }; return d0; };
    // La carte : les courses de la saison ; le bandeau : la préparatoire conseillée.
    let d = copie(hiver);
    let { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS);
    await p.waitForSelector('.ps-saison');
    pb.push(egal([['Trail du Lac', 'Corrida de Noël', 'Préparatoire'], 1,
      'Préparatoire conseillée : un trail de 21 à 30 km, sur un terrain proche, du dim. 24 janv. 2027 au dim. 7 févr. 2027. Ajouter une course'],
      [await puces(p), await p.locator('.ps-saison [data-prepa]').count(), (await p.textContent('.ps-sg-ligne')).replace(/\s+/g, ' ').trim()],
      'carte : « Avant : » les Préparatoires et les Plaisirs avant l\'Objectif (sans lui), et « + Préparatoire » ; bandeau : la préparatoire conseillée'));
    // « Ajouter » : la fenêtre d'abord ; la course repérée, Conseillée, devient Préparatoire et Confirmée ; la saison a changé.
    await p.click('[data-prepa="fenetre"]'); await p.waitForSelector('.pp[data-ecran="prepa"]');
    await p.click('[data-filtre="toutes"]'); await pause();
    const liste = await p.evaluate(() => [...document.querySelectorAll('.pp [data-prepa-c]')].map(b => b.querySelector('b').textContent + ' ' + ((b.querySelector('.pp-avis') || {}).textContent || '')));
    await p.click('[data-prepa-c="' + id(40) + '"]');
    await p.waitForSelector('.ps-sc[data-sc="' + id(40) + '"]');
    pb.push(egal(['Trail de l\'Hiver Conseillée', ['?id=eq.' + id(40) + ' {"role":"preparatoire","statut":"confirmee"}'], true, true],
      [liste[0], majCourses(d), planMaj(d), (await puces(p)).includes('Trail de l\'Hiver')],
      'ajout : la course de la fenêtre en tête, Conseillée ; un toucher l\'ajoute en Préparatoire (Confirmée), la saison a changé'));
    pb.push(egal([], erreurs, 'ajout, erreurs JavaScript'));
    await ctx.close();
    // Déconseillée en Préparatoire : l'écran de l'avis ; « Ajouter en Plaisir ».
    d = copie(x => { Object.assign(x.courses.find(k => k.id === id(2)), { date: '2027-02-15', role: null }); });
    ({ p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await p.waitForSelector('.ps-saison [data-prepa]'); await p.click('.ps-saison [data-prepa]'); await p.waitForSelector('.pp[data-ecran="prepa"]');
    await p.click('[data-prepa-c="' + id(2) + '"]'); await p.waitForSelector('.pp[data-ecran="avis"]');
    const avis = await p.evaluate(() => [document.querySelector('.pp-alerte').textContent.trim(), [...document.querySelectorAll('.pp [data-avis]')].map(b => b.textContent + (b.classList.contains('is-principal') ? ' *' : ''))]);
    await p.click('[data-avis="plaisir"]'); await p.waitForSelector('.ps-saison');
    pb.push(egal([['Corrida de Noël : à 20 jours de Trail des Gorges (3 semaines conseillées)', ['Ajouter quand même en Préparatoire', 'Ajouter en Plaisir *']], ['?id=eq.' + id(2) + ' {"role":"plaisir","statut":"confirmee"}']],
      [avis, majCourses(d)], 'Déconseillée : la raison, « Ajouter en Plaisir » conseillé ; la course ajoutée en Plaisir'));
    await ctx.close();
    // La feuille d'une course : son rôle, son avis, « Passer en Plaisir », « Retirer du plan » (confirmé : rôle vide).
    d = copie();
    ({ p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await p.waitForSelector('.ps-sc'); await p.click('[data-sc="' + id(1) + '"]'); await p.waitForSelector('.ps-feuille-c');
    const feuille = await p.evaluate(() => [document.querySelector('.ps-feuille-c .fc-libelle').textContent, document.querySelector('.ps-feuille-c .ps-fc-nom').textContent, !!document.querySelector('.ps-feuille-c .pr-avis'),
      [...document.querySelectorAll('.ps-fc-actions > *')].map(b => b.textContent.trim())]);
    const pourquoi = await p.evaluate(() => (document.querySelector('.ps-feuille-c .pr-avis-c') || {}).textContent || '');
    pb.push(egal([true, true, ['mrt-btn', 'mrt-btn', 'mrt-btn is-danger']], [pourquoi.length >= 40 && pourquoi.length <= 200, /semaines avant|Course plaisir|Trop proche|Plus longue|récupération/.test(pourquoi),
      await p.evaluate(() => [...document.querySelectorAll('.ps-fc-actions > *')].map(b => b.className))], 'feuille d\'une course : le pourquoi de l\'avis en 200 caractères au plus ; trois boutons de même forme, « Retirer du plan » en danger'));
    await surDialogue(p, () => true);
    await p.click('.ps-feuille-c [data-role="retirer"]');
    await p.waitForSelector('.ps-feuille-c', { state: 'detached' }); await pause();
    pb.push(egal([['Préparatoire', 'Trail du Lac', true, ['Passer en Plaisir', 'Voir la course', 'Retirer du plan']], ['?id=eq.' + id(1) + ' {"role":null}'], true, false],
      [feuille, majCourses(d), planMaj(d), (await puces(p)).includes('Trail du Lac')],
      'feuille : Préparatoire, son avis, ses actions ; « Retirer du plan » : rôle vide, la saison a changé, la course quitte la carte'));
    pb.push(egal([], erreurs, 'feuille d\'une course, erreurs JavaScript'));
    await ctx.close();
    // La saison a changé après la dernière proposition : la mise à jour se propose, et se fait sur demande.
    d = relaisOk(copie(x => {
      x.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 6], nb_sorties: 3, jour_long: 6, allure_type: '10km', temps_10km_s: 2730, maj: '2026-10-18T10:00:00Z' }];
      x.propositions = [{ id: 'p1', utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: '2026-10-19', essai: 1, statut: 'acceptee', motif: 'proposer', reponse: { recommandation: 'Entretien.', seances: [] } }];
      x.preferences[0].plan_maj = '2026-10-19T12:00:00Z';
      couvrirPlan(x);
    }));
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    const typeS = await demanderPlan(p, true);
    await p.waitForSelector('.ps-bandeau .ps-reco');
    pb.push(egal(['maj', true, 'readaptation', 0], [typeS, d.appels.length > 0, (d.appels[0] || {}).motif, await p.locator('.ps-profil-change, [data-ia="refaire"]').count()], 'saison changée après la dernière proposition : la mise à jour se propose et se fait sur demande, sans « Refaire »'));
    await ctx.close();
    // Fiche d'une course : le rôle en lecture seule (« réglé dans Mon plan ») ; une course sans rôle : « Hors plan ».
    d = copie(x => { x.courses.find(k => k.id === id(2)).role = null; });
    ({ p, ctx } = await ouvrir(nav, 'objectif.html', 1200, d, {}, PARIS));
    await p.waitForSelector('.ob-carte');
    const roles = await p.evaluate(() => [...document.querySelectorAll('.ob-carte .ob-role')].slice(0, 3).map(e => e.textContent));
    await ctx.close();
    pb.push(egal(['Confirmée · Préparatoire', 'Confirmée', 'Confirmée · Objectif'], roles, 'page Saison : le statut, puis le rôle de Mon plan s\'il y en a un (Préparation, § 5.1)'));
    return pb;
  },
};
