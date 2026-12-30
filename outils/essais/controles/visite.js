// Contrôles du banc d'essai (voir ../essais.js) : les Premiers pas, la visite d'un compte neuf (spécification générale, § 5 bis et 13) :
// premiersPas (le parcours complet), visiteChoix (passer, reprendre, revenir, refaire), visiteStrava (la connexion et son retour), visiteTailles (rien ne déborde).
const { ouvrir, dateTrois, jeuObjectif, RACINE, PARIS, pause, egal } = require('../commun');

const TEL = Object.assign({ mobile: true, hauteur: 844 }, PARIS);
const copie = x => JSON.parse(JSON.stringify(x));
const simple = t => String(t || '').replace(/[\s\u00a0\u202f]+/g, ' ').replace(/’/g, '\'').trim();
function neuf(db0) {
  const d = copie(db0), moi = d.profils[0].id;
  d.profils = [{ id: moi, prenom: 'Essai', nom: 'Fictif', sexe: null, naissance: null, poids: null, taille: null, activite: null }];
  d.preferences = [{ utilisateur: moi, theme: null, modules: null, course_cap: null, decouverte_vue: false }];
  d.courses = []; d.courses_circuits = []; d.seances = []; d.plan_semaines = []; d.profil_entrainement = []; d.connexions_strava = []; d.persister = true; d.ecritures = [];
  return d;
}
// Un écran : son étiquette (la page, puis « 2 sur 7 »), son titre, ses boutons ; « off » : pas encore possible.
const ecran = async p => { const [e, t, b] = await p.evaluate(() => [(document.querySelector('.vi-etiq') || {}).textContent, document.querySelector('.vi h2').textContent, [...document.querySelectorAll('.vi-boutons button')].map(x => (x.classList.contains('is-principal') ? '*' : '') + x.textContent + (x.disabled ? ' off' : ''))]);
  return [simple(e), simple(t), b.map(simple).join(' | ')]; };
const titre = async p => (await ecran(p))[1];
// Le texte entier d'un écran (tête, extrait, lignes), sans les boutons.
const texte = async p => simple(await p.evaluate(() => { const l = []; const w = document.createTreeWalker(document.querySelector('.vi'), NodeFilter.SHOW_TEXT, n => n.parentElement.closest('button, style, title') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT); while (w.nextNode()) if (w.currentNode.data.trim()) l.push(w.currentNode.data.trim()); return l.join(' / '); }));
// Les deux écrans figés (Spécification générale, § 5 bis) : à ne changer qu'à la demande. Le texte, puis les semaines et les briques du graphique.
const FIGES = [
  'Mes stats / · au choix / Tu progresses ? Réponse en une phrase / D\'abord la réponse, puis le détail si tu veux creuser. / Tu progresses : 10 km estimé en 00:50:20, 1 min 05 s de mieux qu\'au 30 sept. / Temps estimés / ' +
    'VMA / 14,3 km/h / 4:11 /km / +0,3 km/h / Seuil / 11,7 km/h / 5:07 /km / +0,2 km/h / 5 km / 00:23:34 / 4:43 /km / −0:30 / 10 km / 00:50:20 / 5:02 /km / −1:05 / Semi / 01:53:58 / 5:24 /km / −2:27 / Marathon / 04:03:23 / 5:46 /km / −5:14 / ' +
    'Connecte Strava, gagne en efficacité / Tes séances arrivent toutes seules.',
  'Mon plan / · au choix / Ajoute ta course, ton plan se construit / Un seul plan pour toutes tes courses, semaine après semaine, jusqu\'à l\'affûtage. / Volume / max. 56 km-effort / 5 oct. / Jour J / ' +
    'Semaine 3 · du 19 oct. · / Base / L\'endurance d\'abord : du volume facile et une séance courte d\'intensité modérée. / Il part de toi / Ton niveau, tes jours, le temps que tu as. / Des séances proposées par l\'IA / Tu les déplaces ou les supprimes quand tu veux.',
  20, 44];
const bas = (p, va) => p.click('.vi-boutons [data-vi="' + va + '"]');
// Attend que l'écran ait changé après une action.
async function puis(p, agir) {
  const lire = () => p.evaluate(() => ((document.querySelector('.vi-etiq') || {}).textContent || '') + '|' + (document.querySelector('.vi h2') || {}).textContent);
  const avant = await lire(); await agir();
  await p.waitForFunction(a => ((document.querySelector('.vi-etiq') || {}).textContent || '') + '|' + (document.querySelector('.vi h2') || {}).textContent !== a, avant, { timeout: 5000 }).catch(() => {});
  return ecran(p);
}
const onglets = p => p.evaluate(() => [...document.querySelectorAll('.mrt-tab')].map(t => (t.getAttribute('aria-label') || t.textContent).trim()));
const fermee = p => p.waitForFunction(() => !document.querySelector('.vi'), null, { timeout: 5000 });
async function ajouterCourse(p, nom = 'Trail des Crêtes', date = '2027-02-21') {
  await bas(p, 'ajouter'); await p.waitForSelector('.mc-voile [data-k="course"]');
  for (const [k, v] of [['course', nom], ['date', date], ['distance', '45'], ['dplus', '2100']]) await p.fill('.mc-voile [data-k="' + k + '"]', v);
  await p.selectOption('.mc-voile [data-k="type"]', 'trail'); await p.selectOption('.mc-voile [data-k="format"]', 'trail_long');
  await p.click('.mc-voile [data-fc="enregistrer"], .mc-voile button[type="submit"]');
  await p.waitForFunction(() => !document.querySelector('.mc-voile'));
}

module.exports = {
  // Le parcours complet : trois pages ajoutées, une course, toutes les questions, Mon plan prêt à construire ; rien à l'IA.
  async premiersPas(nav, db0) {
    const pb = [], d = neuf(db0); d.appelsIA = [];
    d.relais = (corps, nom) => { d.appelsIA.push(nom); return { status: 404, body: {} }; };
    const { p, ctx, erreurs } = await ouvrir(nav, 'index.html', 390, d, {}, TEL);
    await p.waitForSelector('.vi');
    const vus = [await ecran(p)];
    pb.push(egal([true, 'hidden', 'hidden', 'Premiers pas'], await p.evaluate(() => { const r = document.querySelector('.vi').getBoundingClientRect(); return [r.top === 0 && r.left === 0 && r.width === innerWidth && r.height === innerHeight,
      getComputedStyle(document.querySelector('main')).visibility, getComputedStyle(document.querySelector('.mrt-tab')).visibility, document.querySelector('.vi').getAttribute('aria-label')]; }), 'compte neuf : la visite en plein écran, rien à atteindre derrière'));
    vus.push(await puis(p, () => bas(p, 'suite')), await puis(p, () => bas(p, 'suite')), await puis(p, () => bas(p, 'suite')));
    const sommets = () => p.locator('.vi-relief .mrt-pf-mk').count(), s0 = await sommets(), figes = [await texte(p)];
    vus.push(await puis(p, () => bas(p, 'oui')));
    figes.push(await texte(p), await p.locator('.ps-g-col').count(), await p.locator('.ps-g-b').count());
    pb.push(egal(FIGES, figes, 'écrans figés (Mes stats, Mon plan) : pas un mot, pas une semaine du graphique ne change'));
    await p.clock.runFor(1000);
    const s1 = await sommets();
    vus.push(await puis(p, () => bas(p, 'oui')), await puis(p, () => bas(p, 'oui')));
    await p.clock.runFor(1000);
    pb.push(egal([['', 'Toutes tes courses. Un seul endroit.', '*Découvrir'], ['Ma saison', 'Vois toute ta saison d\'un coup d\'œil', '*Continuer'], ['Le jour J', 'Tu connais déjà le parcours', '*Continuer'],
      ['Mes stats · au choix', 'Tu progresses ? Réponse en une phrase', 'Pas besoin | *Ajouter Mes stats'], ['Mon plan · au choix', 'Ajoute ta course, ton plan se construit', 'Pas besoin | *Ajouter Mon plan'],
      ['Ma nutrition · au choix', 'Mange selon ta séance du jour', 'Pas besoin | *Ajouter Ma nutrition'], ['Ta première course', 'Ajoute ta prochaine course', 'Plus tard | *Course']], vus, 'sept premiers écrans : étiquette, titre, boutons (un seul principal)'));
    pb.push(egal([0, 1, 3], [s0, s1, await sommets()], 'le relief : un sommet par page ajoutée'));
    pb.push(egal(['En un coup d\'œil', 'Ma saison', 'Mon calendrier', 'Mon plan', 'Ma nutrition', 'Mon palmarès', 'Mes stats'], await onglets(p), 'les pages ajoutées sont au menu, à leur place'));
    // La fiche d'ajout du site ; la course ajoutée : sa carte, son compte à rebours ; sa page ne s'ouvre pas.
    await ajouterCourse(p);
    await p.waitForSelector('.vi .ob-carte .ob-cpt-case'); await p.clock.runFor(1000);
    pb.push(egal([['Ta première course', 'Trail des Crêtes est dans ta saison', '*Continuer'], 'Plus que 123 jours : le compte à rebours est lancé.', '123j', '123 j', 'Trail des Crêtes', 0],
      [await ecran(p), simple(await p.textContent('.vi-p')), simple(await p.textContent('.vi .ob-cpt')), simple(await p.textContent('.vi-relief .mrt-pf-lab')), simple(await p.textContent('.vi .ob-nom')), await p.locator('.mc-voile').count()],
      'course ajoutée : sa carte, les mêmes jours dans la phrase, sur la carte et au drapeau'));
    const toi = await puis(p, () => bas(p, 'suite'));
    pb.push(egal([['Toi', 'Réponds à quelques questions', '*Commencer'], ['Mes stats Strava, en une touche', 'Mon plan Ton niveau, ton volume, tes jours, ton but', 'Ma nutrition Sexe, âge, poids, taille, activité']],
      [toi, await p.evaluate(() => [...document.querySelectorAll('.vi-lignes li')].map(l => l.firstChild.textContent + ' ' + l.lastChild.textContent))], 'Toi : ce qui sera demandé, page par page'));
    // Les questions, dans l'ordre des pages.
    const q = [await puis(p, () => bas(p, 'suite'))];
    const strava = await p.locator('.vi-q button.mrt-strava[data-strava-connecter]').count();
    q.push(await puis(p, () => bas(p, 'suite')), await puis(p, () => p.click('.vi-q [data-val="confirme"]')), await puis(p, () => bas(p, 'relais')));
    for (const v of ['volume_tranche|20-40', 'sortie_tranche', 'volume_max_tranche|idem']) { await p.click('.vi-q [data-vol^="' + v + '"]'); await pause(150); }
    const pret = (await ecran(p))[2];
    q.push(await puis(p, () => bas(p, 'relais')));
    await p.click('.vi-q [data-allure="10km"]'); await p.fill('.vi-q [name="valeur"]', '004500');
    q.push(await puis(p, () => p.press('.vi-q [name="valeur"]', 'Enter')));
    for (const j of [2, 4, 7]) { await p.click('.vi-q [data-jc="' + j + '"]'); await pause(150); }
    await p.fill('.vi-q [name="nb_sorties"]', '3');
    q.push(await puis(p, () => bas(p, 'relais')));
    const pour = simple(await p.textContent('.vi-p'));
    q.push(await puis(p, () => p.click('.vi-q [data-but="finir"]')), await puis(p, () => p.click('.vi-q [data-debut="0"]')), await puis(p, () => p.click('.vi-q [data-val="femme"]')));
    await dateTrois(p, '.vi-q', 'valeur', '1990-05-12');
    q.push(await puis(p, () => bas(p, 'relais')));
    await p.fill('.vi-q [name="valeur"]', '62'); q.push(await puis(p, () => bas(p, 'relais')));
    await p.fill('.vi-q [name="valeur"]', '168'); q.push(await puis(p, () => p.press('.vi-q [name="valeur"]', 'Enter')));
    pb.push(egal([['Mes stats', 'Connecte Strava, gagne en efficacité', 'Pas maintenant'], ['Mon plan · 1 sur 7', 'Ton niveau', ''], ['Mon plan · 2 sur 7', 'Tes blessures', '*Continuer'], ['Mon plan · 3 sur 7', 'Ton volume actuel', '*Continuer off'],
      ['Mon plan · 4 sur 7', 'Repère d\'allure', ''], ['Mon plan · 5 sur 7', 'Ta semaine', '*Continuer'], ['Mon plan · 6 sur 7', 'Ton but', ''], ['Mon plan · 7 sur 7', 'Début', ''],
      ['Ma nutrition · 1 sur 5', 'Sexe', ''], ['Ma nutrition · 2 sur 5', 'Date de naissance', '*Continuer'], ['Ma nutrition · 3 sur 5', 'Poids', '*Continuer'], ['Ma nutrition · 4 sur 5', 'Taille', '*Continuer'], ['Ma nutrition · 5 sur 5', 'Activité hors sport', '']], q,
      'les questions, dans l\'ordre des pages ; « Continuer » grisé tant que le volume n\'est pas choisi ; Entrée vaut « Continuer »'));
    pb.push(egal([1, '*Continuer', 'Pour Trail des Crêtes, le 21 févr. 2027.'], [strava, pret, pour], 'le bouton officiel de Strava ; volume choisi : « Continuer » ; « Ton but » nomme la course'));
    const fin = await puis(p, () => p.click('.vi-q .ps-choix >> nth=1'));
    await p.clock.runFor(1000);
    pb.push(egal([['C\'est prêt', 'Concentre-toi sur ta course. Le reste est géré.', 'Ouvrir MyRunTools | *Ouvrir Mon plan'], ['Ton plan', 'Ton menu', 'Une page de trop ?'], 1],
      [fin, await p.evaluate(() => [...document.querySelectorAll('.vi-lignes b')].map(b => b.textContent.replace(/\u00a0/g, ' '))), await p.locator('.vi-relief .is-tenu').count()], 'c\'est prêt : le plan d\'abord ; le coureur est au drapeau'));
    const e = d.profil_entrainement[0] || {}, f = d.profils[0];
    pb.push(egal([['confirme', '20-40', 'idem', '10km', 2700, [2, 4, 7], 3], ['femme', '1990-05-12', 62, 168, 'peu']],
      [[e.niveau, e.volume_tranche, e.volume_max_tranche, e.allure_type, e.temps_10km_s, e.jours_course, e.nb_sorties], [f.sexe, f.naissance, f.poids, f.taille, f.activite]], 'chaque réponse est enregistrée à sa place, dans Mon profil'));
    // Mon plan s'ouvre sur son récapitulatif : construire reste une proposition.
    await bas(p, 'plan'); await p.waitForURL('**/preparation.html*'); await p.waitForSelector('.pp');
    await p.waitForFunction(() => /Récapitulatif/.test(document.querySelector('.pp').textContent), null, { timeout: 5000 }).catch(() => {});
    const recap = simple(await p.textContent('.pp'));
    pb.push(egal([true, true, true, true, []], [/Récapitulatif/.test(recap), /Trail des Crêtes/.test(recap), /Finir/.test(recap), /Construire mon plan avec l'IA/.test(recap), d.appelsIA.filter(x => !/strava/.test(x))], 'Mon plan : le récapitulatif, rempli ; aucun appel à l\'IA'));
    pb.push(egal([true, null], [d.preferences[0].decouverte_vue, await p.evaluate(() => localStorage.getItem('mrt-premiers-pas'))], 'visite finie : retenu dans la base, rien ne reste sur l\'appareil'));
    pb.push(egal([], erreurs, 'Premiers pas : erreurs JavaScript'));
    await ctx.close();
    return pb;
  },

  // Passer, reprendre, revenir, refuser, refaire ; qui voit la visite.
  async visiteChoix(nav, db0) {
    const pb = [];
    // « Passer », « Plus tard » : aucune question, le menu de base ; la visite ne revient pas.
    let d = neuf(db0), { p, ctx, erreurs } = await ouvrir(nav, 'index.html', 390, d, {}, TEL);
    await p.waitForSelector('.vi');
    const passe = [await puis(p, () => p.click('[data-vi="passer"]')), await puis(p, () => bas(p, 'suite'))];
    pb.push(egal([['Ta première course', 'Ajoute ta prochaine course', 'Plus tard | *Course'], ['C\'est prêt', 'Concentre-toi sur ta course. Le reste est géré.', '*Ouvrir MyRunTools']], passe, '« Passer », puis « Plus tard » : la course, puis la fin ; aucune question'));
    pb.push(egal('En un coup d\'œil · Ma saison · Mon calendrier · Mon palmarès', simple(await p.evaluate(() => document.querySelector('.vi-lignes li span').textContent)), 'rien d\'ajouté : le menu de base'));
    await p.dblclick('[data-vi="retour"]'); await pause(100);
    for (let i = 0; i < 9 && (await ecran(p))[0] !== 'Mes stats · au choix'; i++) await puis(p, () => p.click('[data-vi="retour"]'));
    await p.dblclick('.vi-boutons [data-vi="oui"]'); await pause(200);
    pb.push(egal(['Mon plan · au choix', false], [(await ecran(p))[0], (await onglets(p)).includes('Mon plan')], 'double toucher sur « Ajouter Mes stats » : la page suivante n\'est pas ajoutée'));
    await puis(p, () => p.click('[data-vi="retour"]')); await puis(p, () => bas(p, 'non'));
    await puis(p, () => p.click('[data-vi="passer"]')); await puis(p, () => bas(p, 'suite'));
    await bas(p, 'ouvrir'); await fermee(p);
    await p.waitForSelector('[data-ajout-course]');
    pb.push(egal([true, 'visible', 'visible', ['En un coup d\'œil', 'Ma saison', 'Mon calendrier', 'Mon palmarès'], 1], [d.preferences[0].decouverte_vue, await p.evaluate(() => getComputedStyle(document.querySelector('main')).visibility),
      await p.evaluate(() => getComputedStyle(document.documentElement).overflowY.replace('auto', 'visible')), await onglets(p), await p.locator('.ac-plus-modules').count()], '« Ouvrir MyRunTools » : la page, son menu, « Ajouter des modules »'));
    await p.reload(); await p.waitForSelector('html[data-mrt-donnees]'); await p.waitForSelector('.ac-grille');
    pb.push(egal(0, await p.locator('.vi').count(), 'finie : elle ne revient pas'));
    // Sans course : « + Course » de la carte Prochaine course ouvre la fiche.
    await p.click('[data-ajout-course]'); await p.waitForSelector('.mc-voile [data-k="course"]');
    pb.push(egal([1, []], [await p.locator('.mc-voile [data-k="course"]').count(), erreurs], 'aucune course : « + Course » ouvre la fiche d\'ajout'));
    await ctx.close();

    // Quittée en route : reprise au même écran, sans redemander ce qui est répondu ; le retour du téléphone revient d'un écran.
    d = neuf(db0); Object.assign(d.profils[0], { sexe: 'homme', naissance: '1985-03-15' });
    ({ p, ctx, erreurs } = await ouvrir(nav, 'index.html', 390, d, {}, TEL));
    await p.waitForSelector('.vi');
    for (const va of ['suite', 'suite', 'suite', 'non', 'non']) await puis(p, () => bas(p, va));
    const retour = await puis(p, () => p.goBack()), retour2 = await puis(p, () => p.click('[data-vi="retour"]'));
    pb.push(egal(['Mon plan · au choix', 'Mes stats · au choix'], [retour[0], retour2[0]], 'retour du téléphone, puis bouton Retour : l\'écran précédent'));
    await puis(p, () => bas(p, 'non')); await puis(p, () => bas(p, 'non')); await puis(p, () => bas(p, 'oui')); await puis(p, () => bas(p, 'suite'));
    const reste = await puis(p, () => bas(p, 'suite'));
    await p.reload(); await p.waitForSelector('.vi');
    const reprise = await ecran(p);
    await p.fill('.vi-q [name="valeur"]', '70'); await puis(p, () => bas(p, 'relais'));
    await p.reload(); await p.waitForSelector('.vi');
    pb.push(egal([['Ma nutrition · 1 sur 3', 'Poids', '*Continuer'], ['Ma nutrition · 1 sur 3', 'Poids', '*Continuer'], ['Ma nutrition · 1 sur 2', 'Taille', '*Continuer']], [reste, reprise, await ecran(p)], 'sexe et naissance connus : le poids d\'abord ; page rouverte : la même question ; répondue : la suivante'));
    // Une valeur impossible : le message du site, la question reste.
    await p.fill('.vi-q [name="valeur"]', '900'); await bas(p, 'relais'); await pause(200);
    pb.push(egal(['Taille', true], [await titre(p), (await p.textContent('.vi-q .ps-msg')).trim().length > 0], 'taille impossible : un message, la question reste'));
    // Profil absent de la base (aucune ligne touchée) : l'échec se dit, la question reste.
    d.profilAbsent = true; await p.fill('.vi-q [name="valeur"]', '175'); await bas(p, 'relais');
    await p.waitForFunction(() => /impossible/.test((document.querySelector('.vi-q .ps-msg') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
    pb.push(egal(['Enregistrement impossible pour l\'instant.', 'Taille'], [simple(await p.textContent('.vi-q .ps-msg')), await titre(p)], 'réponse refusée par la base : « Enregistrement impossible », la question reste'));
    const tard = await puis(p, () => p.click('[data-vi="passer"]'));
    pb.push(egal('C\'est prêt', tard[0], 'une question, « Plus tard » : la fin'));
    pb.push(egal([], erreurs, 'reprise : erreurs JavaScript'));
    // Base injoignable : la page n'est pas ajoutée, et on le dit.
    await puis(p, () => p.click('[data-vi="retour"]'));
    for (let i = 0; i < 9 && (await ecran(p))[0] !== 'Mon plan · au choix'; i++) await puis(p, () => p.click('[data-vi="retour"]'));
    d.panne = true; await bas(p, 'oui');
    await p.waitForFunction(() => /Enregistrement impossible/.test(document.body.textContent), null, { timeout: 5000 }).catch(() => {});
    pb.push(egal([true, false], [/Enregistrement impossible/.test(await p.textContent('body')), (await onglets(p)).includes('Mon plan')], 'base injoignable : « Enregistrement impossible pour l\'instant. », la page n\'est pas au menu'));
    await ctx.close();

    // Qui la voit : un compte qui ne l'a pas finie, même avec des courses ; une fois finie, plus ; « Refaire les Premiers pas » (Mon profil) l'ouvre avec ses choix.
    const { db } = jeuObjectif(db0);
    d = copie(db); d.preferences[0].decouverte_vue = false; d.preferences[0].modules = ['Préparation'];
    ({ p, ctx, erreurs } = await ouvrir(nav, 'index.html', 1200, d, {}, PARIS));
    await p.waitForSelector('.vi');
    const deja = await puis(p, () => p.click('[data-vi="passer"]')), menu = JSON.stringify(d.preferences[0].modules);
    await puis(p, () => bas(p, 'suite')); await puis(p, () => p.click('[data-vi="passer"]'));
    await bas(p, 'ouvrir'); await fermee(p);
    pb.push(egal(['Ta prochaine course', true, true, db.courses.length], [deja[0], d.preferences[0].decouverte_vue, JSON.stringify(d.preferences[0].modules) === menu, d.courses.length], 'un compte qui a déjà des courses : la visite aussi, une fois ; passée, ni son menu ni ses courses ne changent'));
    await p.reload(); await p.waitForSelector('html[data-mrt-donnees]'); await p.waitForSelector('.ac-grille');
    pb.push(egal(0, await p.locator('.vi').count(), 'finie : elle ne revient pas'));
    await p.goto(RACINE + 'profil.html#bloc-modules'); await p.waitForSelector('.pref-revoir', { state: 'visible' });
    const lien = [simple(await p.textContent('.pref-revoir')), await p.getAttribute('.pref-revoir', 'href')];
    await p.click('.pref-revoir'); await p.waitForSelector('.vi');
    pb.push(egal([['Refaire les Premiers pas', 'index.html?premiers-pas'], 'Toutes tes courses. Un seul endroit.', ''], [lien, await titre(p), await p.evaluate(() => location.search)], 'Mon profil : « Refaire les Premiers pas » ouvre la visite'));
    for (const va of ['suite', 'suite', 'suite']) await puis(p, () => bas(p, va));
    const plan = await puis(p, () => bas(p, 'non'));
    pb.push(egal(['Mon plan · au choix', 'Ajoute ta course, ton plan se construit', 'Retirer | *Garder Mon plan'], plan, 'une page déjà au menu : « Retirer » ou « Garder »'));
    await puis(p, () => bas(p, 'non'));
    const prochaine = await puis(p, () => bas(p, 'non'));
    pb.push(egal([['Ta prochaine course', 'Trail du Lac est dans ta saison', '*Continuer'], []], [[prochaine[0], prochaine[1].replace(' · Le Tour du Lac', ''), prochaine[2]], d.preferences[0].modules.filter(m => m === 'Préparation')], 'la prochaine course du compte ; « Retirer » : Mon plan quitte le menu'));
    await puis(p, () => bas(p, 'suite')); await bas(p, 'ouvrir'); await fermee(p);
    pb.push(egal([[], 1], [erreurs, await p.locator('[data-bloc="prochaine"]').count()], 'refaite : la page revient, sans erreur'));
    await ctx.close();
    // L'écran de la course selon ce qui est dans le compte : celle qu'on vient d'ajouter (Repérée, déjà courue), sinon la prochaine Confirmée, sinon l'invitation.
    const seule = (nom, date, plus) => Object.assign({}, db.courses[0], { id: '00000000-0000-0000-0002-0000000000' + (90 + date.slice(5, 7) % 10), course: nom, parcours: null, date, heure: null, date_approx: false, statut: 'confirmee', etat: 'a_venir', groupe_options: null }, plus);
    const rep = seule('Trail Repéré', '2026-11-15', { statut: 'a_surveiller' }), conf = seule('Trail Confirmé', '2026-12-13', {}), passe2 = seule('Trail Couru', '2026-09-06', { etat: 'courue' });
    const vues = [];
    for (const [l, ajoutee] of [[[rep], rep.id], [[passe2], passe2.id], [[rep, conf]], [[rep, passe2]]]) {
      d = neuf(db0); d.courses = l;
      ({ p, ctx, erreurs } = await ouvrir(nav, 'index.html', 390, d, { 'mrt-premiers-pas': JSON.stringify({ id: d.profils[0].id, ecran: 'course', course: ajoutee || null }) }, TEL));
      await p.waitForSelector('.vi'); vues.push((await ecran(p)).concat(erreurs)); await ctx.close();
    }
    pb.push(egal([['Ta première course', 'Trail Repéré est dans ta liste', '*Continuer'], ['Ta première course', 'Trail Couru est dans ton palmarès', 'Continuer | *Course'], ['Ta prochaine course', 'Trail Confirmé est dans ta saison', '*Continuer'],
      ['Ta prochaine course', 'Ajoute ta prochaine course', 'Plus tard | *Course']], vues, 'la course : Repérée ajoutée, déjà courue ajoutée (la prochaine reste à ajouter), Confirmée du compte, ni l\'une ni l\'autre'));
    d = neuf(db0); d.preferences[0].decouverte_vue = null;
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, d, {}, TEL));
    pb.push(egal([0, 1], [await p.locator('.vi').count(), await p.locator('[data-ajout-course]').count()], 'un compte d\'avant la visite : la page, sans elle'));
    await ctx.close();
    return pb;
  },

  // Strava, pendant la visite : le bouton officiel ; le retour rouvre la question et reprend la suite ; annulé, elle reste possible.
  async visiteStrava(nav, db0) {
    const pb = [], U = db0.profils[0].id;
    const jeu = () => { const d = neuf(db0); d.preferences[0].modules = ['Stats']; d.activites = [];
      d.relais = (corps, nom) => {
        if (nom === 'strava-connexion') { d.connexions_strava = [{ utilisateur: U, etat: 'connecte', derniere_synchro: null, permissions: corps.permissions }]; return { status: 200, body: { etat: 'connecte' } }; }
        return { status: 200, body: { etat: 'connecte', depuis: '2025-10-20T08:00:00Z', complet: true, activites: [], presentes: [] } };
      };
      return d; };
    const revenir = async (d, params) => {
      const o = await ouvrir(nav, 'index.html', 390, d, { 'mrt-premiers-pas': JSON.stringify({ id: U, ecran: 'q:strava' }) }, TEL);
      await o.p.waitForSelector('.vi');
      o.avant = await ecran(o.p);
      await o.ctx.route('https://www.strava.com/**', r => r.fulfill({ contentType: 'text/html', body: '<title>Strava</title>' }));
      await o.p.click('.vi-q [data-strava-connecter]'); await o.p.waitForURL(/strava\.com/);
      const q = new URL(o.p.url()).searchParams;
      o.adresse = q.get('redirect_uri');
      await o.p.goto(o.adresse + '?state=' + q.get('state') + '&' + params);
      await o.p.waitForSelector('.vi'); await o.p.waitForSelector('.vi-strava-msg');
      return o;
    };
    let o = await revenir(jeu(), 'code=c0de&scope=read,activity:read_all');
    pb.push(egal([['Mes stats', 'Connecte Strava, gagne en efficacité', 'Pas maintenant'], RACINE + 'index.html', ['Mes stats', 'Connecte Strava, gagne en efficacité', '*Continuer'], true, 0, ''],
      [o.avant, o.adresse, await ecran(o.p), /^Strava est connecté\./.test(simple(await o.p.textContent('.vi-strava-msg'))), await o.p.locator('.vi [data-strava-connecter]').count(), await o.p.evaluate(() => location.search)], 'Strava : le retour rouvre la question, connectée ; « Continuer »'));
    pb.push(egal(['C\'est prêt', []], [(await puis(o.p, () => bas(o.p, 'suite')))[0], o.erreurs], 'Strava connecté : la suite'));
    await o.p.evaluate(() => { window.__avant = true; });
    await bas(o.p, 'ouvrir'); await o.p.waitForFunction(() => !window.__avant && document.querySelector('.ac-grille'), null, { timeout: 5000 }).catch(() => {});
    pb.push(egal([0, false], [await o.p.locator('.vi').count(), await o.p.evaluate(() => !!window.__avant)], 'la page est relue, avec les séances reçues'));
    await o.ctx.close();
    o = await revenir(jeu(), 'error=access_denied');
    pb.push(egal([['Mes stats', 'Connecte Strava, gagne en efficacité', 'Pas maintenant'], 'Connexion à Strava annulée.', 1], [await ecran(o.p), simple(await o.p.textContent('.vi-strava-msg')), await o.p.locator('.vi [data-strava-connecter]').count()], 'Strava annulé : le message, le bouton, « Pas maintenant »'));
    await o.ctx.close();
    return pb;
  },

  // Rien ne déborde, les boutons restent à l'écran, 44 px à toucher : téléphones et ordinateur, chaque écran avant les questions.
  async visiteTailles(nav, db0) {
    const pb = [];
    await Promise.all([[360, 640], [375, 667], [430, 932], [1280, 720]].map(async ([l, h]) => {
      const { p, ctx, erreurs } = await ouvrir(nav, 'index.html', l, neuf(db0), {}, Object.assign({ hauteur: h }, PARIS));
      await p.waitForSelector('.vi');
      for (const va of ['suite', 'suite', 'suite', 'oui', 'oui', 'oui', 'suite', 'suite', null]) {
        await p.clock.runFor(1000);
        const m = await p.evaluate(() => { const b = [...document.querySelectorAll('.vi-boutons button')].map(x => x.getBoundingClientRect()), c = document.querySelector('.vi-corps'), t = document.querySelector('.vi h2').getBoundingClientRect();
          return [document.documentElement.scrollWidth <= innerWidth && c.scrollWidth <= c.clientWidth, b.every(r => r.bottom <= innerHeight && r.right <= innerWidth && r.left >= 0 && r.height >= 44), t.top >= 0 && t.bottom < innerHeight,
            [...document.querySelectorAll('.vi-extrait')].every(x => x.getBoundingClientRect().height >= 100)]; });
        pb.push(egal([true, true, true, true], m, l + ' × ' + h + ', « ' + await titre(p) + ' » : pas de débordement, boutons à l\'écran, titre et extrait en vue'));
        if (va) await puis(p, () => bas(p, va));
      }
      pb.push(egal([], erreurs, l + ' × ' + h + ' : erreurs JavaScript'));
      await ctx.close();
    }));
    return pb;
  }
};
