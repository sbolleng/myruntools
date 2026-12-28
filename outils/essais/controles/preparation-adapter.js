// Contrôles du banc d'essai (voir ../essais.js) : « Adapter ma semaine » (spécification Préparation, § 5.6, n° 44 à 49, et § 6).
const { path, CAPTURES, DOSSIER, PARIS, jeuObjectif, ouvrir, rejouer, pause, egal } = require('../commun');
const { relais, jour } = require('../ia-simulee');
const LE = iso => Object.assign({}, PARIS, { maintenant: new Date(iso) });

const TEL = Object.assign({ mobile: true }, PARIS), net = t => String(t || '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
// Mardi 20 octobre 2026 : la semaine du 19 porte une séance faite (mardi), trois séances de l'IA à venir, une séance saisie (samedi).
const jeuSemaine = (db0, f) => {
  const { db } = jeuObjectif(db0), d = JSON.parse(JSON.stringify(db)), moi = d.profils[0].id;
  Object.assign(d, { ecritures: [], demandes: [], propositions: [] });
  d.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', volume_tranche: '20-40', sortie_tranche: '1h30-2h', jours_course: [2, 4, 5, 7], jours_renfo: [3], nb_sorties: 4, nb_renfo: 1, jour_long: 7, allure_type: '10km', temps_10km_s: 2730, duree_max_semaine_min: 75 }];
  const s = (id, date, libelle, min, km, intensite, o) => Object.assign({ id, utilisateur: moi, date, type: 'run', libelle, duree_s: min * 60, distance_km: km, denivele_m: 100, intensite, description: 'Courir ' + min + ' min', origine: 'ia', etat: 'acceptee', faite: false, date_prevue: null, commentaire: null, course: null }, o);
  d.seances = [s('mar', '2026-10-20', 'Endurance', 50, 7.5, 'facile', { faite: true, ressenti: 4 }), s('jeu', '2026-10-22', 'Seuil : 3 x 8 min', 65, 10, 'intense', { commentaire: 'Au stade' }), s('ven', '2026-10-23', 'Endurance', 45, 6.5, 'facile'),
    s('sam', '2026-10-24', 'Vélo', 60, null, 'facile', { type: 'velo', origine: 'saisie', denivele_m: null }), s('dim', '2026-10-25', 'Sortie longue', 120, 18, 'facile'),
    s('proch', '2026-10-27', 'Endurance', 50, 7.5, 'facile'), s('apres', '2026-11-03', 'Endurance', 50, 7.5, 'facile')];
  d.relais = corps => { d.demandes.push(corps); return { status: 200, attente: d.lent || 0, body: { reponse: d.reponses[Math.min(d.demandes.length, d.reponses.length) - 1] } }; };
  if (f) f(d, s);
  return d;
};
const garder = numero => ({ numero, action: 'garder', date: '2026-10-22', libelle: 'Endurance', description: 'x', duree_min: 40, distance_km: 5, denivele_m: 0, intensite: 'facile' });
const changer = (numero, date, libelle, duree_min, distance_km, o) => Object.assign({ numero, action: 'changer', date, libelle, description: 'Courir\nMarcher', duree_min, distance_km, denivele_m: 50, intensite: 'facile' }, o);
const retirer = numero => Object.assign(garder(numero), { action: 'retirer' });
const reponse = (seances, o) => Object.assign({ explication: 'Le seuil saute, sans le rattraper.', jours_ouverts: [], seances }, o);

// Lire et conduire la fenêtre.
function outils(nav) {
  const liens = p => p.evaluate(() => [...document.querySelectorAll('[data-adapter-semaine]')].map(b => b.dataset.adapterSemaine));
  const feuille = p => p.evaluate(() => { const f = document.querySelector('.cal-adapter'), t = x => (x ? x.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim() : null); if (!f) return null; const b = f.querySelector('[data-semaine-ia]');
    return { titre: t(f.querySelector('h2')), semaines: [...f.querySelectorAll('[data-adapter-l]')].map(x => [t(x), x.getAttribute('aria-pressed') === 'true']), dates: t(f.querySelector('.cal-adapter-dates')), champ: (f.querySelector('textarea') || {}).value, compteur: t(f.querySelector('.cal-compteur')),
      bouton: b && [t(b), !b.disabled], message: t(f.querySelector('.cal-msg')) }; });
  const apercu = p => p.evaluate(() => { const f = document.querySelector('.cal-adapter'), t = x => (x ? x.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim() : null);
    return { titre: t(f.querySelector('h2')), demande: t(f.querySelector('.cal-adapter-demande')), texte: t(f.querySelector('.cal-adapter-txt')), lignes: [...f.querySelectorAll('.cal-adapter-l')].map(l => [t(l.querySelector('b')), t(l.querySelector('.cal-carte-nom')), [...l.querySelectorAll('.cal-carte-det')].map(t).join(' | '), t(l.querySelector('.cal-adapter-etat'))]),
      total: t(f.querySelector('.cal-adapter-total')), boutons: [...f.querySelectorAll('.mc-pied button')].map(t) }; });
  const adapter = async (p, texte) => { await p.fill('.cal-adapter textarea', texte); await p.click('[data-semaine-ia]'); await p.waitForFunction(() => document.querySelector('.cal-adapter-liste') || (document.querySelector('.cal-adapter .cal-msg') || {}).textContent, null, { timeout: 15000 }); };
  const voir = async (d, page, largeur, quand) => { const o = await ouvrir(nav, page || 'calendrier.html', largeur || 390, d, {}, quand || (largeur ? PARIS : TEL)); await o.p.waitForSelector(page ? '.ps-detail' : '.cal-s-semaine .cal-carte'); return o; };
  return { liens, feuille, apercu, adapter, voir };
}

module.exports = {
  async semaineAdapter(nav, db0) {
    const pb = [], SAGE = reponse([retirer(1), garder(2), changer(3, '2026-10-25', 'Sortie longue', 90, 13)]);
    const { liens, feuille, apercu, adapter, voir } = outils(nav);

    // 1. Le lien : la semaine en cours et la prochaine seulement ; la fenêtre, ses deux semaines, ses débuts de phrase ; rien ne part sans phrase.
    let d = jeuSemaine(db0); d.reponses = [SAGE]; d.lent = 200;
    let { p, ctx, erreurs } = await voir(d);
    pb.push(egal(['2026-10-19', '2026-10-26'], await liens(p), 'calendrier : le lien pour la semaine en cours et la prochaine, pas la suivante'));
    await p.click('[data-adapter-semaine="2026-10-26"]');
    pb.push(egal({ titre: 'Adapter ma semaine', semaines: [['Cette semaine', false], ['Semaine prochaine', true]], dates: 'Semaine du 26 oct. au 1er nov.', champ: '', compteur: '0/200', bouton: ['Adapter ma semaine avec l\'IA', false], message: '' }, await feuille(p), 'la fenêtre : la semaine touchée, une phrase à écrire, le bouton inactif'));
    await p.click('[data-adapter-l="2026-10-19"]'); await p.click('[data-adapter-debut="0"]');
    let f = await feuille(p);
    pb.push(egal(['Semaine du 19 au 25 oct.', 'Pas dispo ', false], [f.dates, f.champ, f.bouton[1]], 'cette semaine ; « Un jour pris » commence la phrase, à compléter'));
    await p.type('.cal-adapter textarea', 'jeudi'); await p.click('[data-adapter-debut="1"]'); f = await feuille(p);
    pb.push(egal(['Pas dispo jeudi, grosse fatigue', true, 0], [f.champ, f.bouton[1], d.demandes.length], 'la phrase se complète, un second début s\'ajoute ; rien ne part sans le bouton'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'adapter-1.png') });
    await p.click('[data-semaine-ia]'); await p.waitForSelector('.cal-adapter .mrt-patience-bloc');
    pb.push(egal('Adaptation de ta semaine avec l\'IA…', net(await p.textContent('.cal-adapter .mrt-patience-bloc p')), 'l\'attente nomme l\'IA'));
    await p.waitForSelector('.cal-adapter-liste');

    // 2. L'aperçu : chaque séance de la semaine et ce qui lui arrive ; rien d'écrit. Ce qui part à l'IA : ses séances à venir, numérotées.
    const VU = { titre: 'Ta semaine adaptée', demande: '« Pas dispo jeudi, grosse fatigue »Modifier', texte: 'Le seuil saute, sans le rattraper.',
      lignes: [['20', 'Endurance', '00:50:00 · 7,5 km', 'Faite'], ['22', 'Seuil', '01:05:00 · 10 km', 'Retirée'], ['23', 'Endurance', '00:45:00 · 6,5 km', 'Inchangée'], ['24', 'Vélo', '01:00:00', 'Inchangée'], ['25', 'Sortie longue', '02:00:00 → 01:30:00 · 13 km', 'Raccourcie']],
      total: '27 km au lieu de 42', boutons: ['Garder l\'actuelle', 'Remplacer'] };
    pb.push(egal(VU, await apercu(p), 'l\'aperçu : faite, retirée, inchangées, raccourcie, la distance avant et après'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'adapter-2.png') });
    const c = d.demandes[0], cx = c.contexte;
    pb.push(egal(['semaine', 1, undefined, 'Pas dispo jeudi, grosse fatigue', [[1, '2026-10-22', 'Seuil : 3 x 8 min', 65, 'Au stade'], [2, '2026-10-23', 'Endurance', 45, undefined], [3, '2026-10-25', 'Sortie longue', 120, undefined]], [['2026-10-20', true]], ['2026-10-24']],
      [c.mode, c.essai, c.bloc, cx.demande, cx.seances_a_adapter.map(s => [s.numero, s.date, s.libelle, s.duree_min, s.commentaire]), cx.deja_passees.map(s => [s.date, s.faite]), cx.semaine.jours.filter(j => j.seances_gardees).map(j => j.date)], 'envoi : la demande, trois séances à adapter, la séance faite et la séance saisie à part'));
    pb.push(egal([true, false], [await p.evaluate(() => document.documentElement.scrollWidth <= 390 && document.querySelector('.cal-adapter').scrollWidth <= document.querySelector('.cal-adapter').clientWidth), d.ecritures.some(x => /seances|semaines_adaptees/.test(JSON.stringify(x)) && !/functions/.test(JSON.stringify(x)))], 'téléphone : rien ne dépasse ; rien d\'écrit avant « Remplacer »'));
    // Fermée sans choisir : la proposition, déjà payée, se retrouve sans nouvel appel ; « Modifier » rend la phrase.
    await p.click('.cal-adapter [data-fermer]'); await p.click('[data-adapter-semaine="2026-10-19"]');
    pb.push(egal(['Ta semaine adaptée', 1], [(await apercu(p)).titre, d.demandes.length], 'fermée puis rouverte : la même proposition, sans nouvel appel'));
    await p.click('[data-adapter-modifier]');
    pb.push(egal('Pas dispo jeudi, grosse fatigue', (await feuille(p)).champ, '« Modifier » : la phrase est gardée'));
    await adapter(p, 'Pas dispo jeudi');

    // 3. « Remplacer » : la séance retirée part, la raccourcie est réécrite, les autres ne bougent pas ; la demande est gardée avec la semaine.
    await p.click('[data-adapter-ok]'); await p.waitForSelector('.cal-adapter', { state: 'detached' }); await pause(); await pause();
    const etat = () => d.seances.map(s => [/^nouveau/.test(s.id) ? 'n' : s.id, s.date, s.libelle, s.duree_s / 60, s.distance_km, s.denivele_m, s.origine]).sort((a, b) => (a[1] < b[1] ? -1 : 1));
    pb.push(egal([['mar', '2026-10-20', 'Endurance', 50, 7.5, 100, 'ia'], ['ven', '2026-10-23', 'Endurance', 45, 6.5, 100, 'ia'], ['sam', '2026-10-24', 'Vélo', 60, null, null, 'saisie'], ['n', '2026-10-25', 'Sortie longue', 90, 13, 50, 'ia'], ['proch', '2026-10-27', 'Endurance', 50, 7.5, 100, 'ia'], ['apres', '2026-11-03', 'Endurance', 50, 7.5, 100, 'ia']],
      etat(), '« Remplacer » : le seuil parti, la sortie longue réécrite, le reste intact'));
    pb.push(egal([[{ lundi: '2026-10-19', demande: 'Pas dispo jeudi', jours_ouverts: [] }], false], [(d.semaines_adaptees || []).map(({ utilisateur, ...x }) => x), await p.evaluate(() => /Seuil/.test(document.querySelector('.cal-s-semaine').textContent))], 'la demande gardée ; le calendrier se redessine'));
    await p.click('[data-adapter-semaine="2026-10-19"]');
    pb.push(egal('Semaine du 19 au 25 oct. · déjà adaptée : « Pas dispo jeudi »', (await feuille(p)).dates, 'rouverte : la semaine dit qu\'elle est déjà adaptée'));
    pb.push(egal([], erreurs, 'adapter : erreurs JavaScript')); await ctx.close();

    // 4. Un jour ouvert par la phrase, un déplacement, une séance allégée ; refus d'abord : la reprise reçoit les règles à corriger.
    d = jeuSemaine(db0); d.reponses = [reponse([garder(1), garder(2)]), reponse([changer(1, '2026-10-21', 'Endurance', 80, 12, { denivele_m: 400 }), garder(2), changer(3, '2026-10-24', 'Sortie longue', 120, 18, { denivele_m: 100 })], { jours_ouverts: ['2026-10-21', '2026-10-24', '2026-10-30', 'samedi'] })];
    ({ p, ctx, erreurs } = await voir(d)); await p.click('[data-adapter-semaine="2026-10-19"]'); await adapter(p, 'Pas dispo jeudi ni dimanche, je peux courir mercredi et samedi');
    let v = await apercu(p);
    pb.push(egal([[1, 2], ['séance n° 3 (Sortie longue) : une décision, et une seule (garder, changer ou retirer)']], [d.demandes.map(x => x.essai), d.demandes[1].corrections], 'séance oubliée : une reprise, avec la règle à corriger'));
    pb.push(egal([['20', 'Endurance', '00:50:00 · 7,5 km', 'Faite'], ['21', 'Endurance', '01:05:00 · 9,8 km | prévue jeu. 22 oct. · au lieu de Seuil · jour ouvert pour cette semaine', 'Déplacée'], ['23', 'Endurance', '00:45:00 · 6,5 km', 'Inchangée'], ['24', 'Sortie longue', '02:00:00 · 18 km | prévue dim. 25 oct. · jour ouvert pour cette semaine', 'Déplacée'], ['24', 'Vélo', '01:00:00', 'Inchangée']], v.lignes,
      'déplacées sur des jours ouverts ; la séance rallongée par l\'IA est ramenée à sa durée d\'avant (65 min, 9,8 km)'));
    await p.click('[data-adapter-ok]'); await p.waitForSelector('.cal-adapter', { state: 'detached' });
    pb.push(egal([['2026-10-21', '2026-10-24'], 100, 'Au stade'], [d.semaines_adaptees[0].jours_ouverts, d.seances.find(s => s.date === '2026-10-21').denivele_m, d.seances.find(s => s.date === '2026-10-21').commentaire], 'jours ouverts gardés (ceux qui portent une séance) ; D+ plafonné ; le commentaire suit sa séance'));
    pb.push(egal([], erreurs, 'jour ouvert : erreurs JavaScript')); await ctx.close();

    return pb;
  },

  // Ce qui empêche une adaptation, et le même lien dans Mon plan.
  async semaineRefus(nav, db0) {
    const pb = [], SAGE = reponse([retirer(1), garder(2), changer(3, '2026-10-25', 'Sortie longue', 90, 13)]), { liens, feuille, apercu, adapter, voir } = outils(nav);
    // 5. Rien à changer : l'explication et « Fermer ». Deux refus, une panne, l'IA épuisée : la raison, la phrase gardée, rien d'écrit.
    const MAUVAISE = reponse([changer(1, '2026-10-20', 'Endurance', 40, 6), garder(2), garder(3)]);
    let d, p, ctx, erreurs, f, v;
    for (const [quoi, prepare, attendu] of [
      ['rien à changer', x => { x.reponses = [reponse([garder(1), garder(2), garder(3)], { explication: 'Ta semaine tient.' })]; }, null],
      ['deux refus', x => { x.reponses = [MAUVAISE, MAUVAISE]; }, 'Adaptation impossible à vérifier : ta semaine reste telle quelle. Réessaie en précisant ce qui change.'],
      ['panne', x => { x.relais = () => ({ status: 502, body: { code: 'ia' } }); }, 'Adaptation impossible pour l\'instant, réessaie plus tard.'],
      ['IA épuisée', x => { x.relais = () => ({ status: 429, body: { code: 'plafond', prochaine: '2026-11-01' } }); }, 'Ton IA du mois est épuisée, elle revient le 1er nov.'],
      ['plan en cours de calcul ailleurs', x => { x.reponses = [MAUVAISE]; x.propositions = [{ id: 'autre', utilisateur: x.profils[0].id, cree: PARIS.maintenant ? new Date(PARIS.maintenant).toISOString() : '2026-10-20T08:00:00.000Z', bloc: '2026-10-19', essai: 1, statut: 'brute', motif: 'proposer', reponse: {} }]; }, 'Ton plan est en cours de mise à jour (autre onglet ou autre appareil) : reviens dans une minute.']]) {
      d = jeuSemaine(db0); prepare(d); ({ p, ctx, erreurs } = await voir(d)); await p.click('[data-adapter-semaine="2026-10-19"]'); await adapter(p, 'Une semaine normale');
      if (attendu) { f = await feuille(p); pb.push(egal([attendu, 'Une semaine normale', 7], [f.message, f.champ, d.seances.length], quoi + ' : le message, la phrase gardée, la semaine intacte')); }
      else { v = await apercu(p); pb.push(egal(['Ta semaine tient.', '42 km, comme prévu', ['Fermer']], [v.texte, v.total, v.boutons], quoi + ' : l\'explication, « Fermer » seulement')); }
      pb.push(egal([], erreurs, quoi + ' : erreurs JavaScript')); await ctx.close();
    }

    // 6. Une séance faite entre-temps (autre appareil) : rien ne s'écrit. Évolution 078 pas passée : la semaine s'adapte quand même.
    d = jeuSemaine(db0); d.reponses = [SAGE]; ({ p, ctx, erreurs } = await voir(d)); await p.click('[data-adapter-semaine="2026-10-19"]'); await adapter(p, 'Pas dispo jeudi');
    d.seances.find(s => s.id === 'jeu').faite = true; await p.click('[data-adapter-ok]'); await p.waitForFunction(() => document.querySelector('.cal-adapter .cal-msg').textContent);
    pb.push(egal(['Ta semaine a changé entre-temps : recommence depuis la page à jour.', 7, 120], [net(await p.textContent('.cal-adapter .cal-msg')), d.seances.length, d.seances.find(s => s.id === 'dim').duree_s / 60], 'séance faite entre-temps : rien d\'écrit, la raison'));
    await ctx.close();
    d = jeuSemaine(db0, x => { x.panne078 = true; }); d.reponses = [SAGE]; ({ p, ctx, erreurs } = await voir(d)); await p.click('[data-adapter-semaine="2026-10-19"]'); await adapter(p, 'Pas dispo jeudi');
    await p.click('[data-adapter-ok]'); await p.waitForSelector('.cal-adapter', { state: 'detached' });
    pb.push(egal([6, []], [d.seances.length, erreurs.filter(x => !/404|Could not find/.test(x))], 'sans l\'évolution 078 : la semaine est adaptée quand même'));
    await ctx.close();

    // 7. Mon plan (le mardi 17 novembre, plan commencé) : le même lien sous le détail de la semaine en cours, pas sous une semaine plus lointaine.
    d = jeuSemaine(db0, x => x.seances.forEach(s => { s.date = jour(s.date, 28); })); d.reponses = [reponse([retirer(1), garder(2), changer(3, '2026-11-22', 'Sortie longue', 90, 13)])];
    ({ p, ctx, erreurs } = await voir(d, 'preparation.html', 1200, LE('2026-11-17T10:00:00+01:00')));
    const detail = () => p.evaluate(() => [...document.querySelectorAll('.ps-detail-liens > *')].map(x => x.textContent.trim()));
    const ici = await detail(); await p.click('.ps-g-col[data-semaine="2026-11-30"]'); await pause();
    pb.push(egal([['Adapter ma semaine', 'Voir la semaine'], ['Voir la semaine']], [ici, await detail()], 'Mon plan : le lien sous la semaine en cours, pas sous une semaine plus lointaine'));
    if (CAPTURES) await p.locator('.ps-volet-graphe').screenshot({ path: path.join(DOSSIER, 'captures', 'adapter-plan.png') });
    await p.click('.ps-g-col[data-semaine="2026-11-16"]'); await p.click('.ps-detail [data-adapter-semaine]'); await adapter(p, 'Pas dispo jeudi'); await p.click('[data-adapter-ok]'); await p.waitForSelector('.cal-adapter', { state: 'detached' });
    pb.push(egal([6, []], [d.seances.length, erreurs], 'depuis Mon plan : la semaine adaptée')); await ctx.close();
    d = jeuSemaine(db0, x => { x.seances.forEach(s => { s.origine = 'saisie'; }); }); ({ p, ctx } = await voir(d));
    pb.push(egal([], await liens(p), 'séances saisies par le coureur : pas de lien')); await ctx.close();
    return pb;
  },

  // Les garde-fous d'une semaine adaptée, règle par règle ; et la mémoire de la demande quand le plan est refait.
  async semaineGardeFous(nav, db0) {
    const pb = [], d = jeuSemaine(db0, (x, s) => { x.seances.push(s('ren', '2026-10-21', 'Renforcement : Gainage', 30, null, 'facile', { type: 'renfo', denivele_m: null })); });
    const { p, ctx, erreurs } = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS); await p.waitForSelector('.ps-saison'); await pause();
    // Séances à venir : 1 renforcement mercredi 21, 2 seuil jeudi 22, 3 endurance vendredi 23, 4 sortie longue dimanche 25.
    const juger = (seances, o, courses) => p.evaluate(([r, cs]) => { const c = document.getElementById('saison').__ctx, IA = window.mrtSeancesIA, x = Object.assign({}, c, { courses: c.courses.concat(cs || []) }); return IA.gardeFousSemaine(x, IA.lireSemaine(x, '2026-10-19', r)); }, [reponse(seances, o), courses]);
    const pose = (k, x) => [1, 2, 3, 4].map(n => (n === k ? x : garder(n))), COURSE = o => Object.assign({ id: 'co', course: 'Course', etat: 'a_venir', statut: 'confirmee', role: 'preparatoire', distance: 10, dplus: 0, format: 'route_10km' }, o);
    for (const [quoi, seances, o, courses, attendu] of [
      ['semaine gardée', [1, 2, 3, 4].map(garder), null, null, []],
      ['séance décidée deux fois', [garder(1), garder(2), retirer(2), garder(3), garder(4)], null, null, ['séance n° 2 (Seuil : 3 x 8 min) : une décision, et une seule (garder, changer ou retirer)']],
      ['hors de la semaine', pose(3, changer(3, '2026-10-29', 'Endurance', 40, 6)), null, null, ['séance n° 3 (Endurance) : date hors de la semaine (2026-10-19 au 2026-10-25)']],
      ['jour non prévu, pas ouvert', pose(2, changer(2, '2026-10-24', 'Endurance', 40, 6)), null, null, ['sam. 24 oct. 2026 : jour non prévu pour courir']],
      ['jour ouvert', pose(2, changer(2, '2026-10-24', 'Endurance', 40, 6)), { jours_ouverts: ['2026-10-24'] }, null, []],
      ['jour déjà pris', pose(2, changer(2, '2026-10-23', 'Endurance', 40, 6)), null, null, ['ven. 23 oct. 2026 : une autre séance de course ce jour-là, une au plus']],
      ['jour d\'une séance faite', pose(3, changer(3, '2026-10-20', 'Endurance', 40, 6)), null, null, ['mar. 20 oct. 2026 : une autre séance de course ce jour-là, une au plus']],
      ['plus intense, collée au seuil de la veille, nom inconnu, trop courte', pose(3, changer(3, '2026-10-23', 'Footing', 10, 2, { intensite: 'moderee' })), null, null, ['ven. 23 oct. 2026 : le libellé doit commencer par un nom de la liste (', 'ven. 23 oct. 2026 : séance de moins de 15 min, retire-la plutôt', 'ven. 23 oct. 2026 : plus intense que la séance qu\'elle remplace (Endurance)', 'jeu. 22 oct. 2026 et ven. 23 oct. 2026 : deux séances modérées ou intenses de suite']],
      ['endurance devenue sortie longue', pose(3, changer(3, '2026-10-23', 'Sortie longue', 45, 6)), null, null, ['ven. 23 oct. 2026 : une autre séance ne devient pas une sortie longue']],
      ['déplacée sur un jour de course', [garder(1), changer(2, '2026-10-23', 'Endurance', 40, 6), retirer(3), garder(4)], null, [COURSE({ date: '2026-10-23' })], ['ven. 23 oct. 2026 : jour de course, aucune séance']],
      ['sortie longue raccourcie un jour où la règle ne tenait déjà plus', pose(4, changer(4, '2026-10-25', 'Sortie longue', 60, 9)), null, [COURSE({ date: '2026-10-24' })], []],
      ['renforcement devenu course', pose(1, changer(1, '2026-10-21', 'Endurance', 30, 5)), null, null, ['mer. 21 oct. 2026 : le libellé doit commencer par un nom de la liste (']]]) {
      const e = await juger(seances, o, courses);
      pb.push(egal([attendu.length, []], [e.length, attendu.filter(x => !e.some(y => y.startsWith(x)))], 'garde-fou, ' + quoi + (e.length !== attendu.length ? ' : ' + e.join(' / ') : '')));
    }
    // Deux séances dures de suite : seulement quand la séance changée en est.
    pb.push(egal([1, 0], await p.evaluate(([r1, r2]) => { const c = document.getElementById('saison').__ctx, IA = window.mrtSeancesIA, x = Object.assign({}, c, { seances: c.seances.map(s => (s.id === 'mar' ? Object.assign({}, s, { intensite: 'intense' }) : s)) });
      return [r1, r2].map(r => IA.gardeFousSemaine(x, IA.lireSemaine(x, '2026-10-19', r)).filter(y => /de suite/.test(y)).length); },
    [reponse(pose(2, changer(2, '2026-10-21', 'Seuil : 2 x 8 min', 50, 8, { intensite: 'intense' })), { jours_ouverts: ['2026-10-21'] }), reponse([1, 2, 3, 4].map(garder))]), 'deux jours durs de suite : refusé si la séance changée en est une, pas pour une semaine gardée'));
    // Une semaine de qualité, adaptée : plus de séance de qualité réclamée.
    pb.push(egal([true, true], await p.evaluate(() => { const c = document.getElementById('saison').__ctx, IA = window.mrtSeancesIA, q = x => IA.contexte(Object.assign({}, c, { adaptees: x, bilans: [] }), '2026-12-14').semaines.filter(s => 'seances_de_qualite' in (s.trajectoire || {})).map(s => s.lundi);
      const l = q([]), sans = q([{ lundi: l[0], demande: 'Fatigue', jours_ouverts: [] }]); return [l.length > 0, l.length - sans.length === 1 && !sans.includes(l[0])]; }), 'semaine adaptée : plus de séance de qualité réclamée, les autres semaines gardent la leur'));
    pb.push(egal([], erreurs, 'garde-fous : erreurs JavaScript')); await ctx.close();

    // Le plan refait plus tard (Mon plan, le mardi 17 novembre) : la semaine adaptée porte la demande et ses jours ouverts, sans séance de qualité ni volume
    // à tenir ; les autres gardent les leurs. Le retour sur la dernière course suit.
    const moi = d.profils[0].id, COURUE = '00000000-0000-0000-0001-000000000999';
    const e = jeuSemaine(db0, x => { x.seances = []; x.semaines_adaptees = [{ utilisateur: moi, lundi: '2026-11-30', demande: 'Pas dispo jeudi, je peux samedi', jours_ouverts: ['2026-12-05'] }];
      x.courses.push(Object.assign({}, x.courses.find(c => c.etat === 'courue'), { id: COURUE, date: '2026-11-01', etat: 'courue' })); x.bilans_course = [{ course: COURUE, utilisateur: moi, ressenti: 9, douleur: 'forte', douleur_ou: 'mollet' }]; });
    e.relais = relais(e, moi);
    const v = await ouvrir(nav, 'preparation.html', 1200, e, {}, LE('2026-11-17T10:00:00+01:00')); await v.p.waitForSelector('.ps-propose [data-plan-ia]'); await v.p.click('.ps-propose [data-plan-ia]');
    for (let k = 0; k < 40 && !e.appels.length; k++) await pause();
    const w = e.appels[0].contexte.semaines, de = l => w.find(s => s.lundi === l), vu = (l, j) => { const s = de(l), x = s.trajectoire || {}; return [s.demande_du_coureur, 'semaine_adaptee' in x, 'volume_km' in x, 'seances_de_qualite' in x, s.jours.find(y => y.date === j).possible]; };
    pb.push(egal([['Pas dispo jeudi, je peux samedi', true, true, false, ['course', 'renforcement']], [undefined, false, true, false, []], 'forte (mollet)'],
      [vu('2026-11-30', '2026-12-05'), vu('2026-12-07', '2026-12-12'), ((e.appels[0].contexte.courses_courues || []).slice(-1)[0] || {}).douleur], 'plan refait : la semaine adaptée garde sa demande et son jour ouvert ; le retour sur la dernière course suit'));
    await v.ctx.close();
    return pb;
  },

  // La fonction « proposer-seances », modes « semaine » et « bilan », et la question sur un bilan, rejoués avec une IA simulée.
  async semaineFonction() {
    const pb = [], MOI = 'u1', S = { seances_a_adapter: [{ numero: 1 }], demande: 'Pas dispo jeudi' };
    const jeu = () => ({ preferences: [{ utilisateur: MOI, ton_textes: 'proche' }], usage_ia: [], propositions: [], bilans_course: [{ course: 'c1', utilisateur: MOI, bilan: 'Un départ trop rapide.', questions_ia: null }, { course: 'c2', utilisateur: MOI, bilan: null }] });
    const demander = async (corps, tables, rendu) => { const envois = [], f = rejouer('proposer-seances', tables, null, async x => { envois.push(x); return typeof rendu === 'function' ? rendu(x) : { model: 'claude-sonnet-5-5', usage: { input_tokens: 4000, output_tokens: 600 }, content: [{ type: 'text', text: JSON.stringify(rendu) }] }; }, { PILOTES: MOI }); return { r: await f(corps, MOI), envois }; };
    let t = jeu(), x = await demander({ mode: 'semaine', essai: 1, contexte: S }, t, { explication: 'Le seuil saute.', jours_ouverts: [], seances: [garder(1)] });
    pb.push(egal([200, 'Le seuil saute.', 1, 0, ['plan', true], true, false], [x.r[0], x.r[1].reponse.explication, x.r[1].reponse.seances.length, t.propositions.length, [t.usage_ia[0].usage, t.usage_ia[0].compte], /Pas dispo jeudi/.test(x.envois[0].messages[0].content), /ne respectait pas/.test(x.envois[0].messages[0].content)], 'semaine : la réponse rendue, rien de rangé, comptée avec le plan'));
    x = await demander({ mode: 'semaine', essai: 2, contexte: S, corrections: ['jour passé'] }, t, { explication: '', jours_ouverts: [], seances: [] });
    pb.push(egal([200, false, true], [x.r[0], t.usage_ia[1].compte, /ne respectait pas.*\n- jour passé/s.test(x.envois[0].messages[0].content)], 'semaine, reprise : les corrections envoyées, pas comptée'));
    x = await demander({ mode: 'semaine', essai: 1, contexte: { demande: 'x', seances_a_adapter: [] } }, t, {});
    pb.push(egal([400, 0], [x.r[0], x.envois.length], 'semaine sans séance à venir : refusée sans appel'));
    t = jeu(); x = await demander({ mode: 'bilan', contexte: {} }, t, { bilan: 'Bien. '.repeat(200), adapter: true, questions: ['Suis-je parti trop vite ?', '', 'x'.repeat(90)] });
    pb.push(egal([200, true, true, ['Suis-je parti trop vite ?'], ['analyse', true], true], [x.r[0], x.r[1].bilan.length <= 1000, x.r[1].adapter, x.r[1].questions, [t.usage_ia[0].usage, t.usage_ia[0].compte], /coach proche/.test(x.envois[0].system)], 'bilan : 1 000 caractères au plus, une question gardée, compté avec les analyses, le ton choisi'));
    // « L'avis du coach » : dans le même appel, borné, ses règles et celle des calculs dans la consigne ; relu avec le bilan pour une question.
    x = await demander({ mode: 'bilan', contexte: {} }, jeu(), { bilan: 'Bien.', avis: 'Belle course. '.repeat(40), adapter: false, questions: [] });
    pb.push(egal([1, true, 'course.', [true, true, true], true], [x.envois.length, x.r[1].avis.length <= 300 && x.r[1].avis.length > 200, x.r[1].avis.slice(-7), [/avis : ce que tu penses de cette course/, /Ne calcule aucune allure/, /jamais la personne/].map(m => m.test(x.envois[0].system)), x.envois[0].output_config.format.schema.required.includes('avis')], 'avis du coach : un seul appel, 300 caractères au plus, coupé à la phrase'));
    x = await demander({ mode: 'analyse', contexte: {} }, jeu(), { analyse: 'Bien.', avis: 'Solide.', adapter: false, questions: [] });
    pb.push(egal([1, 'Solide.', true], [x.envois.length, x.r[1].avis, /avis : ce que tu penses de cette séance/.test(x.envois[0].system)], 'avis du coach sur une séance : le même appel'));
    { const y = jeu(); y.bilans_course[0].avis = 'Un peu juste.'; x = await demander({ mode: 'question', course: 'c1', question: 'Pourquoi juste ?', contexte: {} }, y, { reponse: 'Le départ.', adapter: false });
      pb.push(egal([200, true], [x.r[0], /Ton avis :\nUn peu juste\./.test(x.envois[0].messages[0].content)], 'question : l\'avis part avec le bilan')); }
    x = await demander({ mode: 'question', course: 'c1', question: 'Suis-je parti trop vite ?', contexte: {} }, t, { reponse: 'Oui, au début.', adapter: false });
    pb.push(egal([200, [['Suis-je parti trop vite ?', 'Oui, au début.']], 1, true, true], [x.r[0], x.r[1].questions.map(q => [q.question, q.reponse]), (t.bilans_course[0].questions_ia || []).length, /Un départ trop rapide/.test(x.envois[0].messages[0].content), /sur cette course/.test(x.envois[0].system)], 'question sur un bilan : le bilan lu dans la base, l\'échange rangé avec lui'));
    x = await demander({ mode: 'question', course: 'c2', question: 'Et ?', contexte: {} }, t, {});
    pb.push(egal([404, 0], [x.r[0], x.envois.length], 'question sur une course sans bilan : refusée sans appel'));
    x = await demander({ mode: 'semaine', essai: 1, contexte: S }, jeu(), () => { throw new Error('panne'); });
    pb.push(egal([502, 'ia'], [x.r[0], x.r[1].code], 'panne de l\'IA : 502, rien de compté'));
    return pb;
  }
};
