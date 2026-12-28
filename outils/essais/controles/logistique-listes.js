// Contrôles du banc d'essai (voir ../essais.js) : les listes de matériel (spécification Logistique, § 3.5 ; jeu d'essai, § 6 bis, cas 17 à 27).
const { path, CAPTURES, DOSSIER, PARIS, jeuObjectif, ouvrir, volet, toutModifier, ouvrirBloc, pause, egal } = require('../commun');

const TEL = Object.assign({ mobile: true, hauteur: 844 }, PARIS), net = t => String(t || '').replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const CAT = [['Sac de trail', 0], ['Flasques', 0], ['Gobelet pliable', 0], ['Téléphone chargé', 0], ['Couverture de survie', 0], ['Sifflet', 0], ['Veste imperméable', 0], ['Gants', 0], ['Bâtons', 0], ['Frontale', 0], ['Bonnet', 0], ['Tour de cou', 0],
  ['Collant long', 0], ['Casquette', 0], ['Piles de rechange', 0], ['Épingles à nourrice', 1], ['Crème anti-frottements', 1], ['Tenue de rechange', 1], ['Pièce d\'identité', 2], ['Licence ou PPS', 2]];
const LISTES = { Base: ['Sac de trail', 'Flasques', 'Gobelet pliable', 'Téléphone chargé', 'Épingles à nourrice', 'Crème anti-frottements', 'Tenue de rechange', 'Pièce d\'identité', 'Licence ou PPS'],
  Montagne: ['Gobelet pliable', 'Couverture de survie', 'Sifflet', 'Veste imperméable', 'Gants', 'Bâtons'], Froid: ['Gants', 'Bonnet', 'Tour de cou', 'Collant long'], Nuit: ['Frontale', 'Piles de rechange'] };
const art = nom => 'art-' + (CAT.findIndex(c => c[0] === nom) + 1);

// « Trail des Gorges », quatre articles ; quatre listes, deux équipements.
function jeu(db0, listes = Object.keys(LISTES)) {
  const { db, id } = jeuObjectif(db0), moi = db.profils[0].id, course = id(3);
  db.materiel_catalogue = CAT.map(([nom, g], i) => ({ id: 'art-' + (i + 1), utilisateur: moi, nom, groupe: ['en_course', 'avant_apres', 'autres'][g], categorie: 'Autre', ordre: i + 1 }));
  db.equipements = [{ id: 'eq-ch', utilisateur: moi, type: 'chaussures', marque: 'Salomon', modele: 'Speedcross', surnom: null, km_depart: 0, km_limite: null, actif: true }, { id: 'eq-fr', utilisateur: moi, type: 'frontale', marque: 'Petzl', modele: 'Actik', surnom: null, km_depart: 0, km_limite: null, actif: true }];
  db.logements = []; db.trajets = [];
  db.course_materiel = [['Flasques', false, true], ['Téléphone chargé', false, false], ['Couverture de survie', true, false], ['Frontale', true, false]]
    .map(([nom, impose, pris]) => ({ utilisateur: moi, course, article: art(nom), impose, pris, equipement: nom === 'Frontale' ? 'eq-fr' : null }));
  db.materiel_listes = listes.map((nom, i) => ({ id: 'l-' + nom, utilisateur: moi, nom, cree_le: '2026-10-0' + (i + 1) + 'T08:00:00Z' }));
  db.materiel_liste_articles = listes.flatMap(nom => LISTES[nom].map(a => ({ utilisateur: moi, liste: 'l-' + nom, article: art(a) })));
  return { db, id, course };
}
const nomDe = (db, a) => (db.materiel_catalogue.find(x => x.id === a) || {}).nom;
const deListe = (db, nom) => { const l = db.materiel_listes.find(x => x.nom === nom); return l && db.materiel_liste_articles.filter(a => a.liste === l.id).map(a => nomDe(db, a.article)).sort(); };
const F = '.lg-voile:last-of-type ', textes = (p, sel) => p.$$eval(sel, l => l.map(x => x.textContent.replace(/[\s\u00a0\u202f]+/g, ' ').trim()));
const cochesDe = p => p.$$eval(F + '.lg-art', l => l.filter(x => x.querySelector('input').checked).map(x => x.querySelector('.lg-art-nom').textContent));
const pied = p => p.$eval(F + '.mc-pied button', b => [b.textContent, b.disabled]);
const compte = async (p, sel) => net(await p.textContent((sel || '#logistique ') + '.lg-matos-t .lg-compte'));
const boite = async (p, oui) => { await p.waitForSelector('.mrt-dialogue'); const t = net(await p.textContent('.mrt-dialogue p')); await p.click('.mrt-dialogue [data-r="' + (oui ? 'oui' : 'non') + '"]'); await pause(); return t; };
const cocher = (p, nom) => p.click(F + '.lg-art:has(.lg-art-nom:text-is("' + nom + '")) .lg-art-l');
const enregistrer = async p => { await p.click(F + '.mc-pied button'); await pause(); };
const debord = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 0 && [...document.querySelectorAll('.lg-feuille')].every(x => x.scrollWidth <= x.clientWidth + 1));
const posee = p => p.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity)); // la feuille a fini de monter
const piedVisible = p => p.$eval(F + '.mc-pied button', b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; });

module.exports = {
  // Sur la page d'une course : combiner, ajouter, annuler, enregistrer comme liste.
  async listesCourse(nav, db0) {
    const pb = [], { db, course } = jeu(db0);
    const o = await ouvrir(nav, 'course.html?id=' + course, 390, db, {}, TEL), p = o.p;
    await volet(p, 'logistique'); await p.waitForSelector('#logistique [data-ed="listes"]');
    const ouvrirListes = async () => { await p.click('#logistique [data-ed="listes"]'); await p.waitForSelector(F + '.mrt-pastille'); await posee(p); };
    const choisir = nom => p.click(F + '.mrt-pastille:text-is("' + nom + '")');

    // 17. Rien de choisi, puis Base.
    await ouvrirListes();
    pb.push(egal([['Base', 'Montagne', 'Froid', 'Nuit'], 0, ['Choisis une ou plusieurs listes.'], ['Ajouter', true]],
      [await textes(p, F + '.mrt-pastille'), await p.locator(F + '.mrt-pastille[aria-pressed="true"]').count(), await textes(p, F + '.lm-articles .lm-note'), await pied(p)], '17. quatre listes, aucune choisie, bouton inactif'));
    await choisir('Base');
    pb.push(egal([['Sac de trail', 'Gobelet pliable', 'Épingles à nourrice', 'Crème anti-frottements', 'Tenue de rechange', 'Pièce d\'identité', 'Licence ou PPS'], ['En course', 'Avant-après course', 'Autres'], 'Déjà sur la course : Flasques, Téléphone chargé', ['Ajouter 7 articles', false]],
      [await cochesDe(p), await textes(p, F + '.lg-cat'), (await textes(p, F + '.lm-note'))[0], await pied(p)], '17. Base : sept articles, rangés par groupe, deux déjà sur la course'));

    // 18. Montagne en plus, un seul gobelet ; un article décoché le reste.
    await choisir('Montagne');
    pb.push(egal([11, 1, ['Ajouter 11 articles', false]], [(await cochesDe(p)).length, (await cochesDe(p)).filter(x => x === 'Gobelet pliable').length, await pied(p)], '18. deux listes réunies sans doublon'));
    await cocher(p, 'Bâtons'); await choisir('Froid');
    const avecFroid = (await pied(p))[0];
    await choisir('Froid');
    pb.push(egal(['Ajouter 13 articles', false, ['Ajouter 10 articles', false]], [avecFroid, (await cochesDe(p)).includes('Bâtons'), await pied(p)], '18. Bâtons décoché le reste quand une autre liste est choisie puis retirée'));
    pb.push(egal([true, true], [await debord(p), await piedVisible(p)], '27. téléphone : feuille sans débordement, bouton visible'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'listes-course.png') });

    // 19. Ajout, puis Annuler.
    const avant = JSON.stringify(db.course_materiel);
    await enregistrer(p);
    pb.push(egal([0, '1 sur 14 pris', '10 articles ajoutésAnnuler', 14, [false, false, null], avant],
      [await p.locator('.lg-feuille').count(), await compte(p), net(await p.textContent('.lg-ajoutes')), db.course_materiel.length, (m => [m.impose, m.pris, m.equipement])(db.course_materiel.find(m => m.article === art('Gants')) || {}), JSON.stringify(db.course_materiel.slice(0, 4))],
      '19. dix articles ajoutés, non pris, non imposés ; les quatre d\'avant inchangés'));
    await p.click('[data-ed="annuler-ajout"]'); await pause();
    pb.push(egal([avant, '1 sur 4 pris', 0], [JSON.stringify(db.course_materiel), await compte(p), await p.locator('.lg-ajoutes').count()], '19. Annuler retire ces dix articles seulement'));

    // 20. Tout ajouté : plus rien à ajouter ; l'annonce s'en va au changement suivant, ou avec l'onglet.
    await ouvrirListes(); await choisir('Base'); await choisir('Montagne'); await enregistrer(p);
    await p.click('#logistique .lg-art-case >> nth=0'); await pause();
    pb.push(egal([0, '2 sur 15 pris'], [await p.locator('.lg-ajoutes').count(), await compte(p)], '20. cocher un article retire l\'annonce'));
    await ouvrirListes(); await choisir('Base'); await choisir('Montagne');
    pb.push(egal([['Tout est déjà sur la course.'], ['Ajouter', true]], [await textes(p, F + '.lm-articles .lm-note'), await pied(p)], '20. tout est déjà là'));
    await choisir('Nuit'); await enregistrer(p); // Frontale déjà là : un seul article
    const un = net(await p.textContent('.lg-ajoutes'));
    await volet(p, 'parcours'); await volet(p, 'logistique');
    pb.push(egal(['1 article ajoutéAnnuler', 0], [un, await p.locator('.lg-ajoutes').count()], '20. un seul article : singulier ; l\'onglet quitté, l\'annonce s\'en va'));

    // 21. Enregistrer comme liste : nom demandé, liste existante remplacée après confirmation, nouvelle liste ; la feuille du dessous reste.
    await ouvrirListes(); await p.click(F + '[data-lm="enregistrer"]'); await p.waitForSelector('#lm-form-course');
    await enregistrer(p);
    const vide = net(await p.textContent(F + '.lm-msg'));
    for (const nom of ['Gobelet pliable', 'Sac de trail']) await cocher(p, nom);
    await p.fill('#lm-nom-course', 'montagne'); await enregistrer(p);
    const question = await boite(p, false), intacte = deListe(db, 'Montagne').length;
    await p.fill('#lm-nom-course', 'Alpes'); await enregistrer(p); await pause();
    pb.push(egal(['Donne un nom à la liste.', 'Remplacer la liste « Montagne » ?', 6, 14, false, 1, ['Base', 'Montagne', 'Froid', 'Nuit', 'Alpes']],
      [vide, question, intacte, (deListe(db, 'Alpes') || []).length, (deListe(db, 'Alpes') || []).includes('Sac de trail'), await p.locator('.lg-feuille').count(), await textes(p, F + '.mrt-pastille')], '21. la course devient une liste, celle du même nom demande avant'));
    await p.click(F + '[data-lm="enregistrer"]'); await p.waitForSelector('#lm-form-course');
    for (const nom of await cochesDe(p)) if (nom !== 'Flasques') await cocher(p, nom);
    await p.fill('#lm-nom-course', 'Montagne'); await enregistrer(p); await boite(p, true); await pause();
    pb.push(egal([['Flasques'], 5, 1], [deListe(db, 'Montagne'), db.materiel_listes.length, await p.locator('.lg-feuille').count()], '21. liste remplacée, pas de sixième'));
    // Le retour du téléphone ferme la seule feuille du dessus, puis celle du dessous, jamais la page de la course.
    await p.click(F + '[data-lm="enregistrer"]'); await p.waitForSelector('#lm-form-course');
    await p.goBack(); await pause(); const r1 = await p.locator('.lg-feuille').count();
    await p.click(F + '[data-lm="enregistrer"]'); await p.waitForSelector('#lm-form-course'); await p.keyboard.press('Escape'); await pause(); const r2 = await p.locator('.lg-feuille').count();
    await p.goBack(); await pause();
    pb.push(egal([1, 1, 0, true], [r1, r2, await p.locator('.lg-feuille').count(), await p.locator('#logistique .lg-matos').isVisible()], 'feuille sur feuille : retour et Échap ferment celle du dessus seule'));
    const lien = await (async () => { await ouvrirListes(); return p.getAttribute(F + '.lm-liens a', 'href'); })();
    pb.push(egal(['profil.html#materiel', []], [lien, o.erreurs], '« Gérer mes listes » ; aucune erreur JavaScript'));
    await o.ctx.close();
    return pb;
  },

  // Dans Mon profil : nommer, cocher, créer un article, dupliquer, supprimer.
  async listesProfil(nav, db0) {
    const pb = [], { db } = jeu(db0);
    const o = await ouvrir(nav, 'profil.html#materiel', 390, db, {}, TEL), p = o.p;
    const L = '.lm-zone .lg-eq-l', titre = async () => net(await p.textContent('[data-mm-compte]'));
    const ouvrirListe = async nom => { await p.click(L + '[aria-label="Modifier la liste ' + nom + '"]'); await p.waitForSelector('#lm-form'); await posee(p); };
    await p.waitForSelector(L);
    // 22. Quatre listes ; Montagne modifiée sans toucher à la course.
    const course0 = JSON.stringify(db.course_materiel);
    pb.push(egal(['2 équipements · 4 listes', ['Équipements', 'Listes'], ['Base9 articles', 'Montagne6 articles', 'Froid4 articles', 'Nuit2 articles']], [await titre(), await textes(p, '.lm-titre'), await textes(p, L)], '22. les listes sous les équipements, comptées au titre'));
    await ouvrirListe('Montagne');
    const lignes = () => p.$$eval('#lm-form .lm-lignes > *', l => l.reduce((r, x) => { if (x.matches('.lg-cat')) r.push([x.textContent, 0]); else r[r.length - 1][1]++; return r; }, []));
    pb.push(egal(['Modifier la liste', 'Montagne', [['Dans la liste · 6', 6], ['Autres articles du catalogue', 14]], true, true], [net(await p.textContent(F + '.lg-feuille-t')), await p.inputValue('#lm-nom'), await lignes(), await debord(p), await piedVisible(p)], '22 et 27. six articles cochés, puis quatorze ; sans débordement'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'listes-profil.png') });
    await cocher(p, 'Bâtons');
    const n5 = (await lignes())[0];
    await enregistrer(p);
    pb.push(egal([['Dans la liste · 5', 6], 0, ['Couverture de survie', 'Gants', 'Gobelet pliable', 'Sifflet', 'Veste imperméable'], 'Montagne5 articles', true], [n5, await p.locator('.lg-feuille').count(), deListe(db, 'Montagne'), (await textes(p, L))[1], JSON.stringify(db.course_materiel) === course0], '22. Bâtons retiré de la liste, la course inchangée'));

    // 23. Refus : nom vide, déjà pris, rien de coché ; la croix demande après un changement.
    await p.click('[data-lm="nouvelle"]'); await p.waitForSelector('#lm-form');
    const msg = async () => { await enregistrer(p); return net(await p.textContent(F + '.lm-msg')); }, dits = [net(await p.textContent(F + '.lg-feuille-t')), await msg()];
    await p.fill('#lm-nom', ' montagne '); dits.push(await msg());
    await p.fill('#lm-nom', 'Canicule'); dits.push(await msg());
    await p.click(F + '[data-feuille-fermer]'); const perdu = await boite(p, false);
    pb.push(egal([['Nouvelle liste', 'Donne un nom à la liste.', 'Tu as déjà une liste « Montagne ».', 'Coche au moins un article.'], true, 4, 0], [dits, /ne sont pas enregistrées/.test(perdu), db.materiel_listes.length, await p.locator(F + '[data-lm="supprimer"]').count()], '23. trois refus, rien d\'écrit ; fermer demande'));
    // Recherche : elle filtre ; Entrée coche le premier trouvé, ou crée l'article ; il est écrit avec la liste.
    await p.fill('#lm-q', 'casq'); const filtre = await lignes(); await p.press('#lm-q', 'Enter');
    await p.fill('#lm-q', 'Crème solaire'); const propose = net(await p.textContent('.lm-creer')); await p.press('#lm-q', 'Enter');
    const avantEcriture = db.materiel_catalogue.length;
    await enregistrer(p);
    pb.push(egal([[['Articles du catalogue', 1]], 'Ajouter « Crème solaire » comme nouvel article', 20, 21, ['Casquette', 'Crème solaire'], '2 équipements · 5 listes'], [filtre, propose, avantEcriture, db.materiel_catalogue.length, deListe(db, 'Canicule'), await titre()], '71. chercher, cocher et créer un article à la frappe'));

    // 24. Dupliquer, supprimer.
    await ouvrirListe('Froid'); await p.click('[data-lm="dupliquer"]');
    const copie = [net(await p.textContent(F + '.lg-feuille-t')), await p.inputValue('#lm-nom'), await p.locator('.lm-fin').count(), db.materiel_listes.length];
    await enregistrer(p);
    pb.push(egal([['Nouvelle liste', 'Froid (copie)', 0, 5], ['Bonnet', 'Collant long', 'Gants', 'Tour de cou'], 4, 6], [copie, deListe(db, 'Froid (copie)'), (deListe(db, 'Froid') || []).length, db.materiel_listes.length], '24. la copie s\'écrit par « Enregistrer », l\'original reste'));
    await ouvrirListe('Froid (copie)'); await p.click('[data-lm="supprimer"]'); const adieu = await boite(p, true);
    pb.push(egal(['Supprimer la liste « Froid (copie) » ? Tes courses gardent leur matériel.', null, 5, true], [adieu, deListe(db, 'Froid (copie)') || null, (await textes(p, L)).length, JSON.stringify(db.course_materiel) === course0], '24. liste supprimée après confirmation, la course garde son matériel'));

    // Un article depuis son chevron : renommé partout, nom déjà pris refusé ; 25. supprimé du catalogue, des listes et des courses.
    await ouvrirListe('Montagne');
    const chevron = async nom => { await p.click('#lm-form [data-lm="article"][aria-label="Modifier ' + nom + '"]'); await p.waitForSelector('#lm-form-article'); };
    await chevron('Sifflet'); await p.fill('#lm-art-nom', 'gants'); const pris = await msg(); await p.fill('#lm-art-nom', 'Sifflet de secours'); await enregistrer(p);
    pb.push(egal(['Tu as déjà un article « Gants ».', 'Sifflet de secours', 1, true], [pris, nomDe(db, art('Sifflet')), await p.locator('.lg-feuille').count(), (await cochesDe(p)).includes('Sifflet de secours')], 'article renommé depuis la liste, qui reste ouverte'));
    await chevron('Couverture de survie'); await p.click('[data-lm="retirer"]'); const fin = await boite(p, true); await pause();
    pb.push(egal([true, false, false, 3, 1], [/disparaît aussi de tes listes et de tes courses/.test(fin), db.materiel_catalogue.some(a => a.nom === 'Couverture de survie'), deListe(db, 'Montagne').includes('Couverture de survie'), db.course_materiel.length, await p.locator('.lg-feuille').count()], '25. article supprimé partout'));
    await p.click(F + '[data-feuille-fermer]'); await pause();
    pb.push(egal([0, 0, 'Montagne4 articles', []], [await p.locator('.mrt-dialogue').count(), await p.locator('.lg-feuille').count(), (await textes(p, L))[1], o.erreurs], '25. rien d\'autre à enregistrer : la feuille se ferme sans demander'));
    await o.ctx.close();
    return pb;
  },

  // 26. Cas limites : fiche, aucune liste, une seule, évolution 079 absente, partage.
  async listesLimites(nav, db0) {
    const pb = [];
    // Fiche : les articles partent avec « Enregistrer » ; « Gérer mes listes » n'y est pas ; un article créé dans la fiche peut entrer dans une liste.
    let j = jeu(db0), o = await ouvrir(nav, 'course.html?id=' + j.course, 1200, j.db, {}, PARIS), p = o.p;
    const Z = '.fc-logistique ';
    await toutModifier(p); await p.waitForSelector('.fc-fiche'); await ouvrirBloc(p, 'logistique'); await p.waitForSelector(Z + '[data-ed="listes"]');
    await p.click(Z + '.lg-auto-matos input'); await p.fill(Z + '.lg-auto-matos input', 'Moufles'); await p.press(Z + '.lg-auto-matos input', 'Enter'); await pause();
    await p.click(Z + '[data-ed="listes"]'); await p.waitForSelector(F + '.mrt-pastille');
    const gerer = await p.locator(F + '.lm-liens a').count();
    await p.click(F + '[data-lm="enregistrer"]'); await p.waitForSelector('#lm-form-course'); await p.fill('#lm-nom-course', 'Hiver'); await enregistrer(p); await pause();
    await p.click(F + '.mrt-pastille:text-is("Montagne")'); await enregistrer(p);
    pb.push(egal([0, ['Couverture de survie', 'Flasques', 'Frontale', 'Moufles', 'Téléphone chargé'], '1 sur 10 pris', '5 articles ajoutésAnnuler', 4], [gerer, deListe(j.db, 'Hiver'), await compte(p, Z), net(await p.textContent(Z + '.lg-ajoutes')), j.db.course_materiel.length], '26. fiche : la liste s\'écrit aussitôt, les articles attendent « Enregistrer »'));
    await p.click(Z + '[data-ed="annuler-ajout"]'); await pause(); const annule = await compte(p, Z);
    await p.click(Z + '[data-ed="listes"]'); await p.waitForSelector(F + '.mrt-pastille'); await p.click(F + '.mrt-pastille:text-is("Nuit")'); await enregistrer(p);
    await p.click('.fc-fiche .mrt-btn.is-principal'); await p.waitForFunction(() => !document.querySelector('.fc-fiche')); await pause();
    pb.push(egal(['1 sur 5 pris', 6, true, []], [annule, j.db.course_materiel.length, j.db.course_materiel.some(m => m.article === art('Piles de rechange')), o.erreurs], '26. fiche : enregistrée avec ses articles'));
    await o.ctx.close();

    // Aucune liste, avec puis sans matériel ; une seule liste : déjà choisie.
    const ouvrirSur = async jj => { const x = await ouvrir(nav, 'course.html?id=' + jj.course, 390, jj.db, {}, TEL); await volet(x.p, 'logistique'); await x.p.click('#logistique [data-ed="listes"]'); await x.p.waitForSelector(F + '.lm-note, ' + F + '.mrt-pastille'); await pause(); return x; };
    j = jeu(db0, []); o = await ouvrirSur(j); p = o.p;
    const sansListe = [await textes(p, F + '.lm-note'), await pied(p)];
    await p.click(F + '.mc-pied button'); await p.waitForSelector('#lm-form-course'); await p.fill('#lm-nom-course', 'Première'); await enregistrer(p); await pause();
    pb.push(egal([[['Aucune liste pour l\'instant.'], ['Enregistrer ce matériel comme liste', false]], ['Première'], 4], [sansListe, await textes(p, F + '.mrt-pastille'), deListe(j.db, 'Première').length], '26. aucune liste : la course fait la première'));
    await o.ctx.close();
    j = jeu(db0, []); j.db.course_materiel = []; o = await ouvrirSur(j); p = o.p;
    pb.push(egal([true, false], [/Crée la première dans Mon profil/.test((await textes(p, F + '.lm-note'))[0]), await p.locator(F + '.mc-pied').isVisible()], '26. ni liste ni matériel : où créer la première'));
    await o.ctx.close();
    j = jeu(db0, ['Froid']); o = await ouvrirSur(j);
    pb.push(egal(['true', ['Ajouter 4 articles', false]], [await o.p.getAttribute(F + '.mrt-pastille', 'aria-pressed'), await pied(o.p)], '65. une seule liste : déjà choisie'));
    await o.ctx.close();

    // Évolution 079 pas encore passée : la feuille le dit, Mon profil n'affiche pas de listes.
    j = jeu(db0); j.db.panne079 = true; o = await ouvrirSur(j);
    const dit = (await textes(o.p, F + '.lm-note'))[0], bas = await o.p.locator(F + '.mc-pied').isVisible(); await o.ctx.close();
    o = await ouvrir(nav, 'profil.html#materiel', 390, j.db, {}, TEL); await o.p.waitForSelector('.lg-eq-zone .lg-eq-l'); await pause();
    pb.push(egal([true, false, '2 équipements', 0, []], [/pas disponibles/.test(dit), bas, net(await o.p.textContent('[data-mm-compte]')), await o.p.locator('.lm-zone .mrt-btn').count(), o.erreurs], 'évolution 079 absente : rien ne casse'));
    await o.ctx.close();
    return pb;
  }
};
