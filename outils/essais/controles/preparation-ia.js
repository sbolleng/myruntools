// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { modifier, chromium, fs, path, RACINE, PROJET, AUJOURDHUI, LIB, CAPTURES, TUILE, GPX, boucle, GPX_DEUX, GPX_SEGMENTS, SEULS, LARGEURS, reglagesSite, SANS_CAPTCHA, simulerBase, ouvrir, reglage, sansSaut, PARIS, dateTrois, jeuObjectif, ouvrirBloc, repondre, surDialogue, toucher, navigateur, pause, sansInsecable, egal, DOSSIER } = require('../commun');

module.exports = {
  async preparationIA(nav, db0) {
    const pb = [];
    const { db } = jeuObjectif(db0);
    const moi = db.profils[0].id;
    const PROFIL = { utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 6], jours_renfo: [4], nb_sorties: 2, nb_renfo: 1, jour_long: 6, allure_type: '10km', temps_10km_s: 2730 };
    // Bloc du 19 octobre au 15 novembre : séances les mardis, jeudis et samedis (jours du profil).
    const LUNDIS = ['2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09'];
    const bonne = () => ({ recommandation: 'Entretien : deux footings et une sortie longue par semaine.', seances: LUNDIS.flatMap(l => [1, 3, 5].map(k => {
      const d = new Date(l + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); const j = d.toISOString().slice(0, 10);
      // Semaine du Trail du Lac (9 au 15 novembre) : la course tient lieu de sortie longue.
      return { date: j, type: k === 3 ? 'renfo' : 'run', libelle: k === 5 && l !== '2026-11-09' ? 'Sortie longue' : k === 3 ? 'Renforcement : Gainage' : 'Endurance', duree_min: k === 5 ? 90 : 45, distance_km: k === 3 ? 0 : k === 5 ? 15 : 8, intensite: 'facile' };
    })) });
    // Le plan entier est déjà proposé (les 4 blocs après le premier) : seul le premier bloc reste à voir.
    const couvrir = x => { ['2026-11-16', '2026-12-14', '2027-01-11', '2027-02-08'].forEach((b, i) => x.propositions.push({ id: 'plan-' + i, utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: b, essai: 1, statut: 'acceptee', motif: 'readaptation', reponse: { recommandation: 'Suite.', seances: [] } })); return x; };
    const aPart = d => d.propositions.filter(x => !String(x.id).startsWith('plan-'));
    const mauvaise = () => { const r = bonne(); r.seances.push({ date: '2026-10-21', type: 'run', libelle: 'Fractionné', duree_min: 50, distance_km: 9, intensite: 'intense' }); return r; };
    // Base simulée : le relais range chaque appel dans « propositions », comme la fonction, et rend la réponse choisie.
    const copie = (reponses, f) => {
      const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = [Object.assign({}, PROFIL)];
      d.appels = []; d.analyses = [];
      d.relais = corps => {
        // Analyse d'une séance faite : rangée à part, hors des appels de proposition.
        if (corps.mode === 'analyse') { d.analyses.push(corps); if (d.analyseReponse) return d.analyseReponse; return { status: 200, body: { analyse: 'Séance bien menée.', adapter: true } }; }
        d.appels.push(corps);
        let r = reponses[Math.min(d.appels.length - 1, reponses.length - 1)];
        if (r.status) return r;
        // Un autre bloc que le premier (2026-10-19) : les séances de la réponse sont décalées d'autant de jours.
        const decal = Math.round((Date.parse(corps.bloc) - Date.parse('2026-10-19')) / 864e5);
        if (decal && Array.isArray(r.seances)) {
          // Comme la vraie fonction : rien un jour de course, la veille d'une Plaisir ni un jour sans possibilité (le contexte les désigne).
          const interdits = new Set(((corps.contexte && corps.contexte.semaines) || []).flatMap(w => w.jours).filter(j => j.course || (j.reperes || []).some(x => /repos/.test(x))).map(j => j.date));
          // Semaines d'affûtage : durées réduites (le garde-fou veut 40 à 59 % des 3 semaines d'avant).
          const affutage = new Set(((corps.contexte && corps.contexte.semaines) || []).filter(w => w.phase === 'Affûtage').flatMap(w => w.jours.map(j => j.date)));
          r = Object.assign({}, r, { seances: r.seances.map(x => { const date = new Date(Date.parse(x.date) + decal * 864e5).toISOString().slice(0, 10); return Object.assign({}, x, { date }, affutage.has(date) ? { duree_min: Math.max(30, Math.round(x.duree_min * 0.45)) } : {}); }).filter(x => !interdits.has(x.date)) });
        }
        // Comme la vraie IA : rien dans la semaine en cours gardée par une mise à jour (jours « garde », § 6).
        const gardes = new Set(((corps.contexte && corps.contexte.semaines) || []).flatMap(w => w.jours).filter(j => j.garde).map(j => j.date));
        if (gardes.size && Array.isArray(r.seances)) r = Object.assign({}, r, { seances: r.seances.filter(x => !gardes.has(x.date)) });
        // Comme la vraie IA : chaque semaine qui porte une trajectoire (§ 4.1) la suit (sortie longue et son D+, volume, qualité).
        const trajs = ((corps.contexte && corps.contexte.semaines) || []).filter(w => w.trajectoire);
        if (trajs.length && Array.isArray(r.seances)) {
          r = Object.assign({}, r, { seances: r.seances.map(x => Object.assign({}, x)) });
          trajs.forEach(w => {
            const t = w.trajectoire, fin = new Date(Date.parse(w.lundi) + 6 * 864e5).toISOString().slice(0, 10);
            // Semaine de récupération (§ 3.3) : aucune sortie longue, la séance devient une endurance.
            if (t.sortie_longue === 'aucune') r.seances.filter(x => x.libelle === 'Sortie longue' && x.date >= w.lundi && x.date <= fin).forEach(x => { x.libelle = 'Endurance'; });
            const runs = r.seances.filter(x => x.type === 'run' && x.date >= w.lundi && x.date <= fin);
            if (!runs.length) return;
            const sl = runs[runs.length - 1], autres = runs.slice(0, -1), slKm = t.sortie_longue_km || 0;
            if (slKm > 0 && autres.length) { sl.distance_km = slKm; sl.denivele_m = t.sortie_longue_dplus_m || 0; autres.forEach(x => { x.distance_km = Math.round((t.volume_km - slKm) / autres.length * 10) / 10; }); }
            else runs.forEach(x => { x.distance_km = Math.round(t.volume_km / runs.length * 10) / 10; x.denivele_m = 0; });
            if (t.seances_de_qualite) runs[0].intensite = 'moderee';
            // Trail (§ 4.3) : la sortie longue à sa durée ; test d'évaluation (§ 4.4) : la première séance de la semaine.
            if (t.sortie_longue_min && slKm > 0 && autres.length) sl.duree_min = t.sortie_longue_min;
          });
        }
        // Test d'évaluation (§ 4.4), porté par la semaine : la première séance de la semaine.
        if (Array.isArray(r.seances) && ((corps.contexte && corps.contexte.semaines) || []).some(w => w.test)) r = Object.assign({}, r, { seances: r.seances.map(x => Object.assign({}, x)) });
        ((corps.contexte && corps.contexte.semaines) || []).filter(w => w.test).forEach(w => {
          const fin = new Date(Date.parse(w.lundi) + 6 * 864e5).toISOString().slice(0, 10), run = (r.seances || []).find(x => x.type === 'run' && x.date >= w.lundi && x.date <= fin);
          if (run) Object.assign(run, { libelle: w.test.seance, intensite: 'intense' });
        });
        const id = 'prop-' + d.appels.length;
        d.propositions.push({ id, utilisateur: moi, cree: '2026-10-20T10:00:00Z', bloc: corps.bloc, essai: corps.essai, statut: 'brute', motif: corps.motif || 'proposer', reponse: r });
        return { status: 200, body: { id, reponse: r } };
      };
      if (f) f(d);
      return d;
    };
    const lire = p => p.evaluate(() => ({
      reste: (document.querySelector('.ps-ia-reste') || {}).textContent || null, msg: (document.querySelector('.ps-ia-msg') || {}).textContent || null,
      aide: (document.querySelector('.ps-ia-aide') || {}).textContent || null, reco: ((document.querySelector('.ps-reco') || {}).textContent || '').replace(/\s+/g, ' ').trim() || null,
      refaire: document.querySelectorAll('[data-ia="refaire"]').length, desactive: !!(document.querySelector('[data-ia="refaire"]') || {}).disabled,
      anciens: document.querySelectorAll('[data-ia="proposer"], [data-ia="tout"], [data-ia="choisir"], [data-ia="abandonner"], .ps-prop-repli, .cal-v-prop').length
    }));
    // La page a fini : la recommandation et « Refaire », un message, ou le lien vers le profil.
    const fini = p => p.waitForFunction(() => document.querySelector('.ps-ia-msg, .ps-ia-aide, .ps-reco b'));

    // Profil complet, aucune proposition : l'IA propose d'office, les séances s'écrivent (§ 6) ; rien à accepter.
    let d = copie([Object.assign(bonne(), { recommandation: 'Entretien : deux footings et une sortie longue par semaine. Garde une allure facile. Hydrate-toi bien.' })]);
    let { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS);
    await fini(p);
    let r = await lire(p);
    const envoi = d.appels[0];
    pb.push(egal([5, 59, 'ia', 'acceptee', 'acceptee', null, null, 0],
      [d.appels.length, d.seances.length, d.seances[0].origine, d.seances[0].etat, d.propositions[0].statut, d.seances.find(x => x.type === 'renfo').distance_km, r.reste, r.anciens],
      'à l\'arrivée : l\'IA propose d\'office tout le plan, bloc après bloc (5 blocs jusqu\'à l\'Objectif), 59 séances écrites (origine IA), propositions acceptées ; plus rien à accepter'));
    pb.push(egal('MyRunTools : Entretien : deux footings et une sortie longue par semaine. Garde une allure facile.', r.reco, 'bandeau : la recommandation en deux phrases au plus, sans « Refaire » ni compteur'));
    pb.push(egal([1, '2026-10-19', '2026-11-15', 'Entretien', false, false, [['mardi', 'samedi'], ['jeudi']], ['allégé (avant une course Préparatoire)']],
      [envoi.essai, envoi.contexte.bloc.debut, envoi.contexte.bloc.fin, envoi.contexte.semaines[0].phase, /Trail du Lac|Trail des Gorges|Corrida/.test(JSON.stringify(envoi)), JSON.stringify(envoi).includes(db.profils[0].prenom || '§§'),
        [envoi.contexte.profil.jours_possibles_course, envoi.contexte.profil.jours_possibles_renforcement], envoi.contexte.semaines[3].jours[3].reperes],
      'contexte envoyé : le bloc, ses phases et repères, le profil ; ni nom de course ni prénom'));
    await p.reload(); await fini(p);
    pb.push(egal(5, d.appels.length, 'retour sur la page : le plan est couvert, pas de nouvel appel'));
    pb.push(egal([], erreurs, 'erreurs JavaScript'));
    await ctx.close();

    // Mise à jour d'office (la saison a changé) : remplace les séances de l'IA non faites, sans toucher aux séances saisies ni aux faites.
    d = copie([bonne()], x => {
      x.propositions.push({ id: 'p0', utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: '2026-10-19', essai: 1, statut: 'acceptee', motif: 'proposer', reponse: { recommandation: 'Ancienne.', seances: [] } });
      couvrir(x);
      x.preferences[0].plan_maj = '2026-10-19T12:00:00Z';
      x.seances.push(
        { id: 'ia-a', utilisateur: moi, date: '2026-10-21', type: 'run', libelle: 'Ancien footing', duree_s: 1800, origine: 'ia', etat: 'acceptee', faite: false },
        { id: 'ia-b', utilisateur: moi, date: '2026-10-22', type: 'run', libelle: 'Footing fait', duree_s: 1800, origine: 'ia', etat: 'acceptee', faite: true },
        { id: 'main-c', utilisateur: moi, date: '2026-10-23', type: 'run', libelle: 'Ma séance', duree_s: 1800, origine: 'saisie', etat: 'acceptee', faite: false });
    });
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    for (let k = 0; k < 60 && d.appels.length < 5; k++) await pause();
    await p.waitForFunction(() => document.querySelector('.ps-reco b') && /deux footings/.test(document.querySelector('.ps-reco').textContent));
    pb.push(egal([5, 'readaptation', [false, true, true, true, true], ['ia-a', 'ia-b', 'main-c'], 1, 0, true], [d.appels.length, d.appels[0].motif, d.appels.map(x => x.suite === true), d.seances.filter(x => !String(x.id).startsWith('nouveau')).map(x => x.id), d.seances.filter(x => x.libelle === 'Ancien footing').length, await p.locator('[data-ia="refaire"]').count(),
      d.seances.some(x => String(x.id).startsWith('nouveau') && x.date >= '2026-10-26')],
      'saison changée : le plan est refait d\'office (5 blocs, les suivants annoncés « suite » : un plan commencé se termine) à partir de la semaine suivante ; la semaine en cours est gardée (séance de l\'IA non faite comprise, § 6) ; la saisie et la faite restent ; plus de « Refaire »'));
    await ctx.close();

    // Garde-fou : un jour non disponible ; la demande est refaite une fois, avec la correction, puis écrite.
    d = copie([mauvaise(), bonne()], couvrir);
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await fini(p);
    pb.push(egal([2, 2, true, 'invalide', 'acceptee', 12], [d.appels.length, d.appels[1].essai, (d.appels[1].corrections || []).some(x => /mer\. 21 oct.* : jour non prévu pour courir/.test(x)), aPart(d)[0].statut, aPart(d)[1].statut, d.seances.length],
      'garde-fou : jour non prévu pour courir, proposition refaite (essai 2, avec la correction) ; la première marquée invalide, la seconde écrite'));
    await ctx.close();

    // Deux réponses fautives de suite : message, rien d'écrit, pas de nouvel essai dans la visite.
    d = copie([mauvaise()]);
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await fini(p); await pause();
    r = await lire(p);
    pb.push(egal(['Proposition impossible à vérifier, réessaie plus tard.', 10, true, null, 0, 10], [r.msg, d.propositions.length, d.propositions.every(x => x.statut === 'echec'), r.reste, d.seances.length, d.appels.length],
      'deux échecs à chaque bloc : chaque bloc tenté (5 blocs, 2 essais), tous en échec, message général, rien de décompté ni d\'écrit'));
    // Raisons du refus rangées sur chaque proposition (évolution 056).
    const notes = (d.ecritures || []).filter(x => x.table === 'propositions' && x.corps && Array.isArray(x.corps.corrections));
    pb.push(egal([10, true], [notes.length, notes.every(x => x.corps.corrections.some(c => /jour non prévu pour courir/.test(c)))], 'deux échecs : les raisons du refus rangées sur chaque proposition'));
    await ctx.close();

    // Premier bloc refusé deux fois, les suivants acceptés : la suite est écrite, le message nomme les semaines ; à la visite suivante, le bloc manquant est reproposé.
    d = copie([mauvaise(), mauvaise(), bonne()]);
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await p.waitForFunction(() => /prochaine visite|impossible/.test((document.querySelector('.ps-ia-msg') || {}).textContent || ''));
    r = await lire(p);
    const suite = [r.msg, d.appels.length, d.propositions.filter(x => x.statut === 'acceptee').map(x => x.bloc)];
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await fini(p); await pause(); await pause();
    pb.push(egal(['Semaines du 19 oct. au 15 nov. : séances pas encore à jour, nouvel essai à ta prochaine visite.', 6, ['2026-11-16', '2026-12-14', '2027-01-11', '2027-02-08'], 7, true],
      suite.concat([d.appels.length, d.propositions.some(x => x.statut === 'acceptee' && x.bloc === '2026-10-19')]),
      'bloc refusé : la suite est écrite, message des semaines manquantes ; visite suivante : le bloc manquant reproposé et écrit'));
    await ctx.close();

    // Une proposition restée en attente (d'avant) pour la semaine : écrite à l'arrivée, sans appel.
    d = copie([bonne()], x => { x.propositions.push({ id: 'p-att', utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: '2026-10-19', essai: 1, statut: 'brute', motif: 'proposer', reponse: bonne() }); couvrir(x); });
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await p.waitForFunction(() => document.querySelector('.ps-reco b') && /Entretien/.test(document.querySelector('.ps-reco').textContent));
    for (let k = 0; k < 40 && d.propositions[0].statut !== 'acceptee'; k++) await pause(); // l'écriture du statut suit celle des séances
    pb.push(egal([0, 12, 'acceptee'], [d.appels.length, d.seances.length, d.propositions[0].statut], 'proposition en attente d\'avant : écrite à l\'arrivée, sans appel'));
    await ctx.close();

    // La même, avec une séance le jour du Trail du Lac (Confirmée, 15 novembre) : elle repasse les garde-fous, est refusée (« échec », ses corrections)
    // et le bloc est reproposé (Préparation 3.60, § 6).
    d = copie([bonne()], x => { const r = bonne(); r.seances.push(Object.assign({}, r.seances[0], { date: '2026-11-15', libelle: 'Endurance : la course' }));
      x.propositions.push({ id: 'p-att', utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: '2026-10-19', essai: 1, statut: 'brute', motif: 'proposer', reponse: r }); couvrir(x); });
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await p.waitForFunction(() => document.querySelector('.ps-reco b'));
    for (let k = 0; k < 40 && !d.seances.length; k++) await pause();
    const pAtt = d.propositions.find(y => y.id === 'p-att');
    pb.push(egal(['echec', true, 1, false], [pAtt.statut, (pAtt.corrections || []).some(e => /jour de course/.test(e)), d.appels.length, d.seances.some(z => z.date === '2026-11-15')],
      'proposition en attente avec une séance un jour de course : refusée à l\'arrivée (échec, corrections), le bloc reproposé, rien le jour de la course'));
    await ctx.close();

    // Page quittée en route : la proposition du bloc du 16 novembre est restée en attente (les autres blocs sont couverts).
    d = copie([bonne()], x => {
      x.propositions.push({ id: 'p0', utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: '2026-10-19', essai: 1, statut: 'acceptee', motif: 'proposer', reponse: { recommandation: 'Ancienne.', seances: [] } });
      couvrir(x);
      const nov = x.propositions.find(y => y.id === 'plan-0'); nov.id = 'att-nov'; nov.statut = 'brute';
      nov.reponse = { recommandation: 'Suite.', seances: bonne().seances.map(z => Object.assign({}, z, { date: new Date(Date.parse(z.date) + 28 * 864e5).toISOString().slice(0, 10) })) };
    });
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await fini(p);
    for (let k = 0; k < 40 && d.propositions.find(y => y.id === 'att-nov').statut !== 'acceptee'; k++) await pause();
    // Ses séances (celles du 19 octobre décalées de 4 semaines) ne passent pas les garde-fous de leurs semaines : elle est refusée et le bloc reproposé
    // (Préparation 3.60, § 6 ; une proposition en attente valable est écrite sans appel : contrôle ci-dessus).
    pb.push(egal([1, 'echec', 11], [d.appels.length, d.propositions.find(y => y.id === 'att-nov').statut, d.seances.length], 'bloc resté en attente (page quittée en route) : repasse les garde-fous à l\'arrivée ; refusé, reproposé et écrit'));
    await ctx.close();

    // Revue : la proposition qui couvre la semaine date de plus de 4 semaines (15 septembre) : les 4 prochaines semaines sont refaites, à l'arrivée.
    d = copie([bonne()], x => { x.propositions.push({ id: 'p-vieille', utilisateur: moi, cree: '2026-09-15T10:00:00Z', bloc: '2026-09-28', essai: 1, statut: 'acceptee', motif: 'proposer', reponse: { recommandation: 'Ancienne.', seances: [] } }); couvrir(x); });
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await fini(p);
    for (let k = 0; k < 40 && !d.appels.length; k++) await pause();
    await p.waitForFunction(() => document.querySelector('.ps-reco b'));
    pb.push(egal([1, 'readaptation', '2026-10-19'], [d.appels.length, d.appels[0] && d.appels[0].motif, d.appels[0] && d.appels[0].bloc], 'revue : une proposition de plus de 4 semaines est revue à l\'arrivée (un appel, bloc de la semaine en cours)'));
    await ctx.close();

    // IA du mois épuisée (429 de la fonction) : un seul appel, rien d'écrit. Une mise à jour laisse le plan tel quel, et le dit.
    const epuisee = { status: 429, body: { code: 'plafond', prochaine: '2026-11-01' } };
    d = copie([epuisee], x => { x.propositions.push({ id: 'p0', utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: '2026-10-19', essai: 1, statut: 'acceptee', motif: 'proposer', reponse: { recommandation: 'Ancienne.', seances: [] } });
      couvrir(x); x.preferences[0].plan_maj = '2026-10-19T12:00:00Z'; x.seances.push({ id: 'ia-a', utilisateur: moi, date: '2026-10-28', type: 'run', libelle: 'Endurance', duree_s: 1800, origine: 'ia', etat: 'acceptee', faite: false }); });
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await p.waitForSelector('.ps-ia-msg'); await pause();
    pb.push(egal([1, ['ia-a'], 'Ton IA du mois est épuisée : ton plan reste tel quel jusqu\'au 1er nov.'], [d.appels.length, d.seances.map(x => x.id), String((await lire(p)).msg).replace(/[\u00a0\u202f]/g, ' ')], 'mise à jour du plan, IA du mois épuisée : un appel, rien de changé, c\'est dit'));
    await ctx.close();
    for (const [rep, attendu, nom] of [[epuisee, /^Ton IA du mois est épuisée, elle revient le 1er\snov\.$/, 'IA du mois épuisée'],
      [{ status: 403, body: { code: 'reserve' } }, /^Réservé aux comptes pilotes pour l'instant\.$/, 'compte non pilote']]) {
      d = copie([rep]);
      ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
      await p.waitForSelector('.ps-ia-msg');
      r = await lire(p);
      pb.push(egal(true, attendu.test(r.msg || ''), nom + ' : « ' + r.msg + ' »'));
      await ctx.close();
    }

    // Profil incomplet : rien d'office, le lien vers le profil.
    d = copie([bonne()], x => { x.profil_entrainement = [Object.assign({}, PROFIL, { jours_course: [] })]; });
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS));
    await fini(p);
    r = await lire(p);
    pb.push(egal([0, true], [d.appels.length, /Compléter mon profil/.test(r.aide || '')], 'profil incomplet : rien d\'office, « Compléter mon profil »'));
    await ctx.close();

    // Garde-fous au 17 novembre : récupération du Trail du Lac (séance facile seulement), repos la veille de la Corrida de Noël.
    d = copie([bonne()]);
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, d, {}, { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-17T10:00:00+01:00') }));
    await fini(p);
    const gf = await p.evaluate(() => {
      const s = (date, intensite) => ({ date, type: 'run', libelle: 'Endurance', duree_min: 50, distance_km: 9, intensite });
      return window.mrtSeancesIA.gardeFous({ recommandation: '', seances: [s('2026-11-19', 'intense'), s('2026-12-08', 'intense'), s('2026-12-12', 'facile')] }, document.getElementById('saison').__ctx, '2026-11-16');
    });
    pb.push(egal([true, false, true], [gf.some(x => /19 nov.* : jour de récupération/.test(x)), gf.some(x => /8 déc/.test(x)), gf.some(x => /12 déc.* : jour de repos/.test(x))],
      'garde-fous : fractionné le 19 novembre (récupération du Trail du Lac) refusé, le 8 décembre accepté, séance la veille de la Corrida refusée'));
    await ctx.close();

    // Site partagé : rien de l'IA.
    const autre = '00000000-0000-0000-0000-00000000000b';
    const partage = copie([bonne()], x => {
      x.courses = x.courses.filter(c => c.utilisateur !== autre).map(c => Object.assign({}, c, { utilisateur: autre }));
      x.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
      x.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
    });
    ({ p, ctx } = await ouvrir(nav, 'preparation.html', 1200, partage, { 'mrt-vue': autre }, PARIS));
    await p.waitForSelector('.ps-cadre');
    pb.push(egal(0, await p.locator('[data-ia], .ps-ia-aide, .ps-proposition').count(), 'lecture seule : rien de l\'IA'));
    await ctx.close();
    // Lot 6b : un commentaire sur une séance relance aussitôt une réadaptation, avec les retours et la blessure en cours.
    {
      const d6 = copie([bonne()], x => {
        x.seances = [
          { id: 'se-p', utilisateur: moi, date: '2026-10-13', date_prevue: '2026-10-12', type: 'run', libelle: 'Seuil', faite: true, ressenti: 8, douleur: 'legere', douleur_ou: 'mollet', fatigue: 4, commentaire: 'Dur', duree_s: 3000, distance_km: 9, intensite: 'intense', origine: 'saisie', etat: 'acceptee', course: null },
          { id: 'se-a', utilisateur: moi, date: '2026-10-20', type: 'run', libelle: 'Footing', faite: false, duree_s: 2700, distance_km: 8, intensite: 'facile', origine: 'saisie', etat: 'acceptee', course: null }];
        x.profil_entrainement[0].blessure = 'tendinite'; x.profil_entrainement[0].blessure_debut = '2026-10-10';
        x.propositions.push({ id: 'p0', utilisateur: moi, cree: '2026-10-19T10:00:00Z', bloc: '2026-10-19', essai: 1, statut: 'acceptee', motif: 'proposer', reponse: { recommandation: 'Ancienne.', seances: [] } });
        couvrir(x);
      });
      // La séance s'ouvre au Calendrier (Mon plan n'a plus que la ligne « Cette semaine », audit, lot 4a).
      const q = await ouvrir(nav, 'calendrier.html', 1200, d6, {}, PARIS);
      await q.p.click('[data-edit="se-a"]'); await q.p.waitForSelector('.cal-seance'); await modifier(q.p);
      // Séance à venir : le commentaire est là, mais l'IA n'intervient pas (elle n'agit que sur une séance faite).
      const avant = d6.appels.length;
      pb.push(egal([false, true], [await q.p.locator('.cal-seance [name="commentaire"]').isVisible(), await (async () => { await q.p.click('.cal-seance [data-quand="passee"]'); return q.p.locator('.cal-seance [name="commentaire"]').isVisible(); })()],
        'séance à venir : champ « Commentaire » caché, il apparaît avec « Faite »'));
      // « Faite » cochée puis « Annuler » : « Tes modifications ne sont pas enregistrées. », comme la fiche d'une course ; on abandonne.
      await q.p.click('.cal-seance [data-act="annuler"]'); await q.p.waitForSelector('.mrt-dialogue');
      pb.push(egal(['Continuer la saisie', 'Fermer sans enregistrer'], await q.p.locator('.mrt-dialogue-boutons button').allTextContents(), 'séance modifiée puis « Annuler » : la confirmation d\'abandon'));
      await q.p.click('.mrt-dialogue-boutons button:last-child'); await q.p.waitForSelector('.cal-seance', { state: 'detached' }); await pause();
      pb.push(egal(avant, d6.appels.length, 'fenêtre fermée sans enregistrer : aucun appel à l\'IA'));
      // Séance faite, effort noté : l'analyse est proposée, puis écrite sur demande (animation puis texte, dans la feuille) ; adapter le plan aussi.
      await q.p.click('[data-edit="se-a"]'); await q.p.waitForSelector('.cal-seance'); await modifier(q.p);
      await q.p.click('.cal-seance [data-quand="passee"]');
      await q.p.evaluate(() => { const c = document.querySelector('.cal-seance [name="ressenti"]'); c.value = '6'; c.dispatchEvent(new Event('input', { bubbles: true })); });
      await q.p.fill('.cal-seance [name="commentaire"]', 'Jambes lourdes');
      await q.p.click('.cal-seance button[type="submit"]');
      await q.p.waitForSelector('[data-analyser]'); pb.push(egal(0, d6.analyses.length, 'séance faite, effort noté : aucune analyse sans accord'));
      await q.p.click('[data-analyser]'); await q.p.waitForSelector('.cal-analyse-texte');
      const an = d6.analyses[0] || {}, fiche = (an.contexte || {}).seance || {};
      pb.push(egal([1, 'Séance bien menée.', 'Jambes lourdes', 6, 'tendinite', 'Séance bien menée.', 0, 1],
        [d6.analyses.length, await q.p.textContent('.cal-analyse-texte'), fiche.commentaire, fiche.ressenti_sur_10, ((an.contexte || {}).blessure_en_cours || {}).description, (d6.seances.find(x => x.id === 'se-a') || {}).analyse_ia, d6.appels.length - avant, await q.p.locator('[data-adapter]').count()],
        'séance faite, effort noté : analyse demandée (fiche, commentaire, blessure), texte affiché et rangé sur la séance, aucune réadaptation sans accord ; « Adapter mon plan » proposé'));
      // « Adapter mon plan » : la réadaptation s'écrit, sur l'accord de l'utilisateur.
      await q.p.click('[data-adapter]');
      for (let k = 0; k < 40 && !aPart(d6).some(x => x.motif === 'readaptation' && x.statut === 'acceptee'); k++) await pause();
      const ap = d6.appels[d6.appels.length - 1] || {}, cx = ap.contexte || {};
      pb.push(egal(['readaptation', '2026-10-19', [], { description: 'tendinite', depuis: '2026-10-10' }],
        [ap.motif, ap.bloc, cx.commentaires_a_venir, cx.blessure_en_cours], 'adaptation acceptée : réadaptation relancée, blessure envoyée, plus de commentaire à venir'));
      pb.push(egal({ ressenti_sur_10: 8, ressenti: 'Seuil, allure semi-marathon ou 10 km', charge_ua: 400, douleur: 'légère (mollet)', fatigue_sur_5: 4, commentaire: 'Dur', deplacee_du: '2026-10-12' }, (h => h && { ressenti_sur_10: h.ressenti_sur_10, ressenti: h.ressenti, charge_ua: h.charge_ua, douleur: h.douleur, fatigue_sur_5: h.fatigue_sur_5, commentaire: h.commentaire, deplacee_du: h.deplacee_du })((cx.historique || []).find(x => x.date === '2026-10-13')),
        'séances passées : ressenti, douleur, fatigue, commentaire et jour d\'origine envoyés'));
      const q2 = await ouvrir(nav, 'preparation.html', 1200, d6, {}, PARIS); await fini(q2.p);
      pb.push(egal(['acceptee', 14], [(aPart(d6).find(x => x.motif === 'readaptation') || {}).statut, d6.seances.length],
        'réadaptation : ses 12 séances écrites d\'office ; la séance saisie et la passée restent'));
      pb.push(egal([], q.erreurs.concat(q2.erreurs), 'réadaptation : erreurs JavaScript'));
      await q.ctx.close(); await q2.ctx.close();
      // Calendrier : la même analyse ; « Adapter mon plan » écrit la réadaptation et le dit dans la feuille.
      const d7 = copie([bonne()], x => { x.seances = [{ id: 'se-a', utilisateur: moi, date: '2026-10-20', type: 'run', libelle: 'Footing', faite: false, origine: 'saisie', etat: 'acceptee', course: null }]; });
      const c = await ouvrir(nav, 'calendrier.html', 1200, d7, {}, PARIS);
      await c.p.click('[data-edit="se-a"]'); await c.p.waitForSelector('.cal-seance'); await modifier(c.p);
      await c.p.click('.cal-seance [data-quand="passee"]');
      await c.p.evaluate(() => { const r = document.querySelector('.cal-seance [name="ressenti"]'); r.value = '5'; r.dispatchEvent(new Event('input', { bubbles: true })); });
      await c.p.fill('.cal-seance [name="commentaire"]', 'Genou sensible');
      await c.p.click('.cal-seance button[type="submit"]');
      await c.p.click('[data-analyser]'); await c.p.waitForSelector('[data-adapter]'); await c.p.click('[data-adapter]'); await c.p.waitForSelector('.cal-analyse-ok');
      pb.push(egal([1, 'readaptation', 'Plan adapté : les séances à venir sont à jour dans Mon plan.'], [d7.analyses.length, (d7.appels[0] || {}).motif, await c.p.textContent('.cal-analyse-ok')], 'Calendrier : analyse, puis adaptation sur demande'));
      // Rouvrir la séance : l'analyse est relue ; enregistrer sans rien changer ne relance pas l'IA.
      await c.p.click('[data-fermer]'); await c.p.waitForSelector('.cal-feuille-retour', { state: 'detached' });
      await c.p.click('[data-edit="se-a"]'); await c.p.waitForSelector('.cal-seance'); await modifier(c.p);
      const relue = await c.p.textContent('.cal-analyse-lue .cal-analyse-texte');
      await c.p.click('.cal-seance button[type="submit"]'); await c.p.waitForSelector('.cal-seance', { state: 'detached' }); await pause();
      pb.push(egal(['Séance bien menée.', 1, 0], [relue, d7.analyses.length, await c.p.locator('.cal-analyse-texte, [data-analyser]').count()], 'séance rouverte : analyse relue ; rien de changé, pas de nouvelle analyse, ni proposée'));
      // Le retour change : l'analyse à refaire est proposée ; « Fermer » garde l'ancienne, sans appel.
      await c.p.click('[data-edit="se-a"]'); await c.p.waitForSelector('.cal-seance'); await modifier(c.p); await c.p.fill('.cal-seance [name="commentaire"]', 'Genou sensible, finalement'); await c.p.click('.cal-seance button[type="submit"]');
      await c.p.waitForSelector('[data-analyser]');
      pb.push(egal(['Ton retour a changé : veux-tu refaire l\'analyse ?', 'Refaire avec l\'IA'], [await c.p.textContent('.cal-analyse-invite'), (await c.p.textContent('[data-analyser]')).trim()], 'retour changé : refaire l\'analyse est proposé'));
      await c.p.click('.cal-analyse [data-fermer]'); await c.p.waitForSelector('.cal-feuille-retour', { state: 'detached' });
      pb.push(egal([1, 'Séance bien menée.'], [d7.analyses.length, d7.seances.find(x => x.id === 'se-a').analyse_ia], '« Fermer » : aucun appel, l\'analyse d\'avant reste'));
      await c.ctx.close();
      // Compte non pilote : l'IA répond « réservé » ; l'analyse a été demandée, la raison est dite.
      const d8 = copie([bonne()], x => { x.seances = [{ id: 'se-a', utilisateur: moi, date: '2026-10-20', type: 'run', libelle: 'Endurance', faite: false, origine: 'saisie', etat: 'acceptee', course: null }]; });
      d8.analyseReponse = { status: 403, body: { code: 'reserve' } };
      const c8 = await ouvrir(nav, 'calendrier.html', 1200, d8, {}, PARIS);
      await c8.p.click('[data-edit="se-a"]'); await c8.p.waitForSelector('.cal-seance'); await modifier(c8.p);
      await c8.p.click('.cal-seance [data-quand="passee"]');
      await c8.p.evaluate(() => { const r = document.querySelector('.cal-seance [name="ressenti"]'); r.value = '4'; r.dispatchEvent(new Event('input', { bubbles: true })); });
      await c8.p.click('.cal-seance button[type="submit"]');
      await c8.p.click('[data-analyser]'); await c8.p.waitForSelector('.cal-analyse .cal-msg');
      pb.push(egal([1, 'Réservé aux comptes pilotes pour l\'instant.', []], [d8.analyses.length, await c8.p.textContent('.cal-analyse'), c8.erreurs], 'compte non pilote : analyse refusée, la raison est dite'));
      await c8.ctx.close();
    }
    return pb;
  },

  // Trajectoire du plan (spécification Préparation, § 4.1, jeu d'essai § 10) : Trail des Gorges, 3 sorties, Montagne, SL₀ 15 km, V₀ 30 km.
  async preparationTrajectoire(nav, db0) {
    const pb = [];
    const { db, id } = jeuObjectif(db0);
    const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.seances = []; d.propositions = []; d.profil_entrainement = [];
    const { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS);
    await p.waitForSelector('.ps-saison');
    // Sur route, la sortie longue reste en km (§ 4.1) : le Trail des Gorges passe en marathon pour ces contrôles (window.__route) ;
    // en trail, elle est une durée (§ 4.3, contrôles plus bas, window.__trail).
    await p.evaluate(() => {
      window.__trail = false;
      window.__route = c => (window.__trail ? c : Object.assign({}, c, { courses: c.courses.map(x => (x.course === 'Trail des Gorges' ? Object.assign({}, x, { format: 'route_marathon', formatLibelle: 'Marathon' }) : x)) }));
    });
    const calc = (profil, modifs) => p.evaluate(([profil, modifs]) => {
      const P = window.mrtPreparation, base = window.__route(document.getElementById('saison').__ctx);
      // 4 semaines avant le 19 octobre : 2 sorties de 15 km par semaine (V₀ 30 km, SL₀ 15 km).
      const seances = [0, 1, 2, 3].flatMap(k => [2, 5].map(j => ({ id: 'f' + k + j, type: 'run', faite: true, date: P.addDays('2026-09-21', 7 * k + j), distance_km: 15 })));
      const c = Object.assign({}, base, { profil, seances, semaines: modifs || [] });
      const sx = P.planSaison(c).saisons.find(x => x.course.course === 'Trail des Gorges'), t = P.trajectoire(c, sx, '2026-10-20');
      const ws = [...t.semaines.values()];
      return { pic: t.slPic, ref: t.reference, sl: ws.map(w => w.sortieLongue), dplus: ws.map(w => w.dplus), vol: ws.map(w => w.volume), phases: ws.map(w => w.phase), hors: P.affutageHorsFin(sx).map(w => w.n) };
    }, [profil, modifs]);
    const r = await calc({ nb_sorties: 3, terrain: 'montagne' });
    pb.push(egal([36, 45.5, [0, 23, 25, 10, 26.5, 27.5, 29, 20, 30.5, 31.5, 33, 23, 34.5, 36, 18, 0],
      [0, 630, 740, 40, 840, 930, 1050, 720, 1160, 1270, 1400, 980, 1540, 1680, 840, 0],
      [21, 33, 36, 27, 39, 41, 45, 31, 46.5, 47.5, 49, 34, 50.5, 52, 26, 18.5]], [r.pic, Math.round(r.ref * 10) / 10, r.sl, r.dplus, r.vol],
      'trajectoire du Trail des Gorges passé sur route (SL₀ 21,1 km : le semi couru le 4 octobre ; S1 en récupération du Trail du Lac, sans sortie longue) : sorties longues, D+, volumes (somme des séances, § 4.3), SLpic 36 km, référence d\'affûtage 45,5 km'));
    const v = await calc({ nb_sorties: 3, terrain: 'vallonne' }), plat = await calc({ nb_sorties: 3, terrain: 'plat' }), q4 = await calc({ nb_sorties: 4, terrain: 'montagne' });
    pb.push(egal([500, 40, [21, 33]], [Math.max(...v.dplus), Math.max(...plat.dplus), q4.vol.slice(0, 2)], 'terrain Vallonné : D+ à 500 m au plus ; Pas de dénivelé : 0, sauf la Corrida de Noël (S4, sa course : 40 m) ; 4 séances : 21 km en récupération puis 33 km'));
    // S4 réglée à la main en Affûtage : calculée en Allègement, signalée dans « Régler les phases ».
    const modif = [{ course: id(3) || null, lundi: '2026-12-07', phase: 'affutage' }];
    const m = await p.evaluate(m => { const c = document.getElementById('saison').__ctx; const g = c.courses.find(x => x.course === 'Trail des Gorges'); return m.map(x => Object.assign({}, x, { course: g.id })); }, modif);
    const a = await calc({ nb_sorties: 3, terrain: 'montagne' }, m);
    pb.push(egal(['deload', [4], 10], [a.phases[3], a.hors, a.sl[3]], 'affûtage en S4 : calculé en Allègement (la Corrida de Noël tient lieu de sortie longue)'));
    await p.evaluate(m => { const c = document.getElementById('saison').__ctx; c.semaines = m; window.mrtPreparation.ouvrirPreparer(c, m[0].course); }, m);
    await p.waitForSelector('.cal-preparer');
    pb.push(egal(true, sansInsecable(await p.textContent('.cal-preparer')).includes('Affûtage seulement en fin de préparation : la semaine 4 sera allégée.'), '« Régler les phases » : message de l\'affûtage hors fin de préparation'));
    // Enregistrer les phases : la saison a changé (plan_maj), tout le plan sera refait.
    await p.click('.cal-preparer [data-act="enregistrer"]');
    await p.waitForFunction(() => !document.querySelector('.cal-preparer'));
    pb.push(egal(true, d.ecritures.some(x => x.table === 'preferences' && x.corps && x.corps.plan_maj), 'phases enregistrées : la saison a changé, le plan sera refait en entier'));
    // Garde-fous de la trajectoire, au 20 octobre (bloc du 16 novembre au 13 décembre ; S6 : 21 au 27 décembre, hors bloc).
    const gf = await p.evaluate(() => {
      const P = window.mrtPreparation, base = window.__route(document.getElementById('saison').__ctx);
      const seances = [0, 1, 2, 3].flatMap(k => [2, 5].map(j => ({ id: 'f' + k + j, type: 'run', faite: true, date: P.addDays('2026-09-21', 7 * k + j), distance_km: 15 })));
      const c = Object.assign({}, base, { profil: Object.assign({}, base.profil || {}, { nb_sorties: 3, terrain: 'montagne', jours_course: [2, 4, 7], jours_renfo: [] }), seances });
      const s = (date, km, dplus, intensite) => ({ date, type: 'run', libelle: km > 15 ? 'Sortie longue' : 'Endurance', duree_min: Math.round(km * 6), distance_km: km, denivele_m: dplus, intensite: intensite || 'facile' });
      // Semaine du 21 décembre (S6, Base, hors récupérations) : 41 km, sortie longue de 27,5 km et 930 m ; 26 km le 6 décembre (30 jours d'avant).
      c.seances = seances.concat([{ id: 'p6', type: 'run', faite: false, origine: 'saisie', date: '2026-12-06', distance_km: 26 }]);
      const g = l => window.mrtSeancesIA.gardeFous({ recommandation: '', seances: l }, c, '2026-12-14');
      const r1 = g([s('2026-12-22', 8, 0, 'moderee'), s('2026-12-24', 6), s('2026-12-27', 27.5, 930)]);
      const r2 = g([s('2026-12-22', 8, 0, 'moderee'), s('2026-12-24', 6), s('2026-12-27', 27.5, 300)]);
      const r3 = g([s('2026-12-22', 17, 0, 'moderee'), s('2026-12-24', 17), s('2026-12-27', 27.5, 930)]);
      const r4 = g([s('2026-12-22', 8.5, 0, 'moderee'), s('2026-12-24', 8.5), s('2026-12-27', 30, 1000)]);
      // Semaine du jour J (1er au 7 mars 2027) : 40 à 59 % de 61,5 km, la course comptée à part.
      const j = l => window.mrtSeancesIA.gardeFous({ recommandation: '', seances: l }, c, '2027-02-22').filter(x => /affûtage/.test(x));
      const r5 = j([s('2027-03-02', 12.5, 0, 'moderee'), s('2027-03-04', 12.5)]), r6 = j([s('2027-03-02', 18.5, 0, 'moderee'), s('2027-03-04', 18.5)]);
      // Base sans séance de qualité : refusée. Les 26 km du 20 décembre, séance de l'IA non faite du bloc (remplacée), ne comptent plus : 27,5 km dépasse 110 % de la Corrida (10 km).
      const r7 = g([s('2026-12-22', 11.5), s('2026-12-24', 8), s('2026-12-27', 27.5, 930)]);
      c.seances = seances.concat([{ id: 'p6', type: 'run', faite: false, origine: 'ia', date: '2026-12-20', distance_km: 26 }]);
      const r8 = g([s('2026-12-22', 11.5, 0, 'moderee'), s('2026-12-24', 8), s('2026-12-27', 27.5, 930)]);
      // Une course de 26 km le 5 décembre compte comme la plus longue des 30 jours d'avant.
      c.courses = c.courses.concat([{ id: 'cx', course: 'Course X', statut: 'confirmee', etat: 'courue', date: '2026-12-05', distance: 26, role: 'plaisir' }]);
      const r9 = g([s('2026-12-22', 11.5, 0, 'moderee'), s('2026-12-24', 8), s('2026-12-27', 27.5, 930)]);
      return [r1, r2, r3, r4, r5, r6, r7, r8, r9];
    });
    pb.push(egal([0, true, true, true], [gf[0].length, gf[1].some(x => /D\+/.test(x)), gf[2].some(x => /km, il faut 41 km/.test(x)), gf[3].some(x => /plus de 110 %/.test(x))],
      'garde-fous : semaine conforme acceptée ; D+ trop faible, volume hors des 10 %, sortie longue au-delà de 110 % refusés'));
    pb.push(egal([true, true, false], [gf[6].some(x => /au moins une séance/.test(x)), gf[7].some(x => /plus de 110 %/.test(x)), gf[8].some(x => /plus de 110 %/.test(x))],
      'Base sans qualité refusée ; séance de l\'IA remplacée hors du contrôle des 110 % ; une course compte comme séance'));
    pb.push(egal([0, true], [gf[4].length, gf[5].some(x => /il faut entre 40 et 59 %/.test(x))], 'semaine du jour J : 25 km accepté, 37 km refusé (affûtage contrôlé malgré la course Objectif)'));
    // Une course courue dans les 30 jours compte dans SL₀ : 24 km le 11 octobre, sortie longue de 26 km en S2 (S1 : récupération).
    const cc = await p.evaluate(() => {
      const P = window.mrtPreparation, base = window.__route(document.getElementById('saison').__ctx);
      const c = Object.assign({}, base, { profil: { nb_sorties: 3, terrain: 'montagne' }, seances: [], courses: base.courses.concat([{ id: 'cc', course: 'Course C', statut: 'confirmee', etat: 'courue', date: '2026-10-11', distance: 24, role: 'plaisir' }]) });
      const sx = P.planSaison(c).saisons.find(x => x.course.course === 'Trail des Gorges');
      return [...P.trajectoire(c, sx, '2026-10-20').semaines.values()].map(w => [w.sortieLongue, w.volume, w.phase]);
    });
    pb.push(egal([0, 26], [cc[0][0], cc[1][0]], 'course courue (24 km) comptée dans SL₀ : 26 km en S2 (110 % au plus), S1 en récupération'));
    // Trois quarts : sans séance faite (V₀ 10 km), la sortie longue de 26 km garde ses deux séances (planchers, § 4.3) : 37,5 km ; jamais plus de 75 % de la semaine (hors affûtage).
    pb.push(egal([37.5, []], [cc[1][1], cc.filter(w => w[2] !== 'affutage' && w[0] > 0.75 * w[1] + 1e-9).map(w => w.join(' / '))], 'trois quarts : V₀ 10 km et sortie longue de 26 km, volume de 37,5 km en S2 (la sortie longue et deux séances) ; aucune sortie longue au-delà de 75 % de sa semaine'));
    // Alternance : SL₀ de 40 km, la sortie longue visée (36 km) est atteinte d'emblée ; la semaine de charge suivante descend à 80 % (28,5 km).
    const alt = await p.evaluate(() => {
      const P = window.mrtPreparation, base = window.__route(document.getElementById('saison').__ctx);
      const seances = [0, 1, 2, 3].flatMap(k => [2, 5].map(j => ({ id: 'a' + k + j, type: 'run', faite: true, date: P.addDays('2026-09-21', 7 * k + j), distance_km: 40 })));
      const c = Object.assign({}, base, { profil: { nb_sorties: 3, terrain: 'montagne' }, seances });
      const sx = P.planSaison(c).saisons.find(x => x.course.course === 'Trail des Gorges');
      return [...P.trajectoire(c, sx, '2026-10-20').semaines.values()].map(w => w.sortieLongue);
    });
    pb.push(egal([0, 36, 28.5, 10, 36, 28.5, 36, 25, 28.5, 36, 28.5, 19.5, 36, 28.5, 14, 0], alt, 'alternance : visée atteinte, une semaine de charge sur deux à 80 % (28,5 km)'));
    // Trail (§ 4.3) : la sortie longue est une durée. Trail des Gorges (45 km, 2 100 m), 3 séances, 8 km/h : visée de 240 min (plafond
    // du format ; 80 % du km-effort ferait 396 min) ; SL₀ : le semi couru le 4 octobre, à sa durée estimée ; garde-fou en durée.
    await p.evaluate(() => { window.__trail = true; });
    const tr = await p.evaluate(() => {
      const P = window.mrtPreparation, base = document.getElementById('saison').__ctx;
      const c = Object.assign({}, base, { profil: { nb_sorties: 3, terrain: 'montagne', jours_course: [2, 4, 7], jours_renfo: [] }, seances: [] });
      const sx = P.planSaison(c).saisons.find(x => x.course.course === 'Trail des Gorges'), t = P.trajectoire(c, sx, '2026-10-20');
      // Une séance de 3 h le 13 décembre (30 jours d'avant la sortie longue du 27) : 110 % font 198 min.
      c.seances = [{ id: 'tx', type: 'run', origine: 'saisie', date: '2026-12-13', duree_s: 10800, distance_km: 18 }];
      const ws = [...t.semaines.values()], w6 = t.semaines.get('2026-12-21');
      const s = (date, min, km, dplus, intensite, lib) => ({ date, type: 'run', libelle: lib || (min > 100 ? 'Sortie longue' : 'Endurance'), duree_min: min, distance_km: km, denivele_m: dplus, intensite: intensite || 'facile' });
      const g = l => window.mrtSeancesIA.gardeFous({ recommandation: '', seances: l }, c, '2026-12-14').filter(x => /sortie longue/.test(x));
      const autres = km => [s('2026-12-22', 45, km, 0, 'moderee', 'Seuil'), s('2026-12-24', 45, km)];
      const reste = (w6.volume - w6.sortieLongue) / 2;
      return { min: t.slPicMin, sl0: t.sl0Min, sl: ws.map(w => w.slMin || 0), w6: [w6.slMin, w6.sortieLongue, w6.dplus, w6.volume],
        ok: g(autres(reste).concat([s('2026-12-27', w6.slMin, w6.sortieLongue + 3, w6.dplus)])), court: g(autres(reste).concat([s('2026-12-27', Math.round(0.8 * w6.slMin), w6.sortieLongue, w6.dplus)])) };
    });
    pb.push(egal([240, 158, [0, 172, 180, 0, 187, 195, 202, 141, 210, 217, 225, 157, 232, 240, 120, 0], [195, 19, 660, 32.5], [], ['semaine du lun. 21 déc. 2026 : sortie longue de 156 min, il faut 195 min (- 15 % à + 5 %)']], [tr.min, tr.sl0, tr.sl, tr.w6, tr.ok, tr.court.filter(x => /min, il faut/.test(x))],
      'trail : sortie longue en durée (visée, SL₀, progression en minutes ; S6) ; garde-fou en durée : une distance plus longue que l\'estimation acceptée, 80 % de la durée refusée'));
    await p.evaluate(() => { window.__trail = false; });
    // Lendemain d'une course et semaine de course (Trail du Lac, dim. 15 novembre ; bloc du 9 novembre).
    const lc = await p.evaluate(() => {
      const c = Object.assign({}, document.getElementById('saison').__ctx, { profil: { nb_sorties: 3, jours_course: [1, 2, 4, 6], jours_renfo: [] }, seances: [] });
      const s = (date, libelle) => ({ date, type: 'run', libelle, duree_min: 40, distance_km: 7, intensite: 'facile' });
      const g = l => window.mrtSeancesIA.gardeFous({ recommandation: '', seances: l }, c, '2026-11-09');
      return [g([s('2026-11-16', 'Endurance')]), g([s('2026-11-16', 'Décrassage')]), g([s('2026-11-14', 'Sortie longue')])];
    });
    pb.push(egal([true, false, true], [lc[0].some(x => /lendemain de course/.test(x)), lc[1].some(x => /lendemain de course/.test(x)), lc[2].some(x => /la course tient lieu de sortie longue/.test(x))],
      'lendemain de course : endurance refusée, décrassage accepté ; sortie longue la semaine d\'une course refusée'));
    // 30 min au moins par sortie (§ 4.1) : une Endurance de 20 min refusée, un Décrassage de 20 min accepté (mardi 10 novembre).
    // Débutant : 20 min au moins ; une Endurance de 20 min acceptée, de 15 min refusée ; trajectoire à 4 sorties : 22 km + 3 × 20 min à 8 km/h (8 km) = 30 km en S1.
    const court = await p.evaluate(() => {
      const base = window.__route(document.getElementById('saison').__ctx), prof = n => ({ nb_sorties: 3, jours_course: [1, 2, 4, 6], jours_renfo: [], niveau: n });
      const g = (lib, min, n) => window.mrtSeancesIA.gardeFous({ recommandation: '', seances: [{ date: '2026-11-10', type: 'run', libelle: lib, duree_min: min, distance_km: 3, intensite: 'facile' }] }, Object.assign({}, base, { profil: prof(n), seances: [] }), '2026-11-09');
      const P = window.mrtPreparation, c4 = Object.assign({}, base, { profil: { nb_sorties: 4, terrain: 'montagne', niveau: 'debutant' }, seances: [0, 1, 2, 3].flatMap(k => [2, 5].map(j => ({ id: 'd' + k + j, type: 'run', faite: true, date: P.addDays('2026-09-21', 7 * k + j), distance_km: 15 }))) });
      const sx = P.planSaison(c4).saisons.find(x => x.course.course === 'Trail des Gorges');
      return [g('Endurance', 20, 'intermediaire').some(x => /Endurance de 20 min, 30 min au moins/.test(x)), g('Décrassage', 20, 'intermediaire').some(x => /min au moins/.test(x)),
        g('Endurance', 20, 'debutant').some(x => /min au moins/.test(x)), g('Endurance', 15, 'debutant').some(x => /Endurance de 15 min, 20 min au moins/.test(x)),
        [...P.trajectoire(c4, sx, '2026-10-20').semaines.values()][1].volume];
    });
    pb.push(egal([true, false, false, true, 33], court, 'durées minimales (§ 4.3) : Intermédiaire, Endurance de 20 min refusée, Décrassage accepté ; Débutant : 20 min acceptée, 15 min refusée ; volume en S2 (S1 : récupération) à 4 séances'));
    // Faute d'année de l'IA : « 2012-12-31 » ramené au 31 décembre 2026 (bloc du 21 décembre) ; hors de tout jour du bloc, laissé tel quel.
    const nd = await p.evaluate(() => window.mrtSeancesIA.normaliser({ seances: [{ date: '2012-12-31' }, { date: '2012-03-15' }, { date: '2026-12-22' }] }, '2026-12-21').seances.map(x => x.date));
    pb.push(egal(['2026-12-31', '2012-03-15', '2026-12-22'], nd, 'faute d\'année : date ramenée dans le bloc quand un seul jour correspond'));
    pb.push(egal([], erreurs, 'trajectoire, erreurs JavaScript'));
    await ctx.close();
    return pb;
  },
};
