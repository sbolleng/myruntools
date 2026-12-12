'use strict';
// Nutrition : unités d'un aliment (module-nutrition-specification.md, § 4.6, § 4.8 et 10).
const { path, DOSSIER, ouvrir, egal } = require('../commun');

module.exports = {
  // L'unité d'un produit d'Open Food Facts, lue dans serving_size et serving_quantity (relais, fonction pure).
  async uniteOff() {
    const pb = [];
    const m = await import(path.resolve(DOSSIER, '../../supabase/functions/recherche-aliments/index.ts'));
    for (const [texte, q, attendu, quoi] of [
      ['1 bar (40 g)', 40, { nom: 'barre', g: 40 }, '« 1 bar (40 g) » : barre (traduit), 40 g'],
      ['42 g (2 barres)', 42, { nom: 'barre', g: 21 }, '« 42 g (2 barres) » : barre, 21 g'],
      ['42.9 g (1 tranche)', 42.9, { nom: 'tranche', g: 42.9 }, '« 42.9 g (1 tranche) » : tranche, 42,9 g'],
      ['35.7 g (1 tranche de pain de mie (environ 35,7 g))', 35.7, { nom: 'tranche', g: 35.7 }, 'texte long : le premier mot de l\'unité'],
      ['110g', 110, { nom: 'portion', g: 110 }, '« 110g » : portion, 110 g'],
      ['1 serving (100 g)', 100, { nom: 'portion', g: 100 }, '« 1 serving » : portion (traduit)'],
      ['1 tablespoon (15 g)', 15, { nom: 'c. à soupe', g: 15 }, 'cuillère à soupe traduite'],
      ['100', undefined, null, 'sans serving_quantity : aucune unité'],
      ['', 40, null, 'sans texte : aucune unité'],
      ['6 gram', 3, null, 'poids de 3 g : aucune unité'],
      ['250 ml', 250, null, 'en millilitres : aucune unité'],
      ['1/2 bar (40 g)', 40, null, 'fraction : aucune unité']]) pb.push(egal(attendu, m.unite(texte, q), quoi));
    return pb;
  },
  async nutritionUnites(nav, db) {
    const pb = [];
    const U = db.profils[0].id, norm = t => t.replace(/\s+/g, ' ').trim();
    const COMPLET = { sexe: 'homme', naissance: '1986-03-15', poids: 70, taille: 175, activite: 'peu' };
    const ID = n => '00000000-0000-0000-0003-00000000000' + n;
    const base = () => {
      const d = JSON.parse(JSON.stringify(db)); Object.assign(d.profils[0], COMPLET);
      Object.assign(d.courses.find(c => c.course === 'Trail du Lac'), { prepa_semaines: 12, role: 'objectif' });
      d.aliments = [
        { id: ID(1), utilisateur: U, nom: 'Fruit test', portion: '100 g', kcal: 50, proteines: 1, glucides: 12, lipides: 0, favori: true, dernier_usage: '2026-10-19T08:00:00Z', unites: [{ nom: 'pièce', g: 80 }] },
        { id: ID(2), utilisateur: U, nom: 'Six unités', portion: '100 g', kcal: 10, proteines: 0, glucides: 0, lipides: 0, favori: false, dernier_usage: '2026-10-18T08:00:00Z', unites: ['a', 'b', 'c', 'd', 'e', 'f'].map(n => ({ nom: n, g: 10 })) },
        { id: ID(3), utilisateur: U, nom: 'Banane', portion: '1 pièce', kcal: 90, proteines: 1, glucides: 20, lipides: 0.3, favori: false, dernier_usage: '2026-10-17T08:00:00Z' }];
      d.repas_lignes = []; d.ecritures = []; return d;
    };
    const sansId = e => { const c = { ...e.corps }; delete c.id; return c; };
    const ecr = d => d.ecritures.map(e => [e.methode, e.table, e.corps ? sansId(e) : undefined]);
    const lignes = p => p.evaluate(() => [...document.querySelectorAll('.nu-ligne-nom')].map(x => x.textContent.replace(/\s+/g, ' ')));
    const pastilles = p => p.evaluate(() => [...document.querySelectorAll('.nu-choix .nu-unites .mrt-pastille')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')));
    // La quantité et l'unité choisie (la pastille enfoncée).
    const etat = async p => [norm(await p.inputValue('.nu-qte')), norm(await p.locator('.nu-choix .nu-unites [aria-pressed="true"]').textContent())];
    const equiv = async p => ((await p.locator('.nu-equiv').count()) ? norm(await p.locator('.nu-equiv').textContent()) : '');
    const bouton = async p => norm(await p.locator('.nu-ajouter').textContent());
    const ouvrirFeuille = async p => { await p.click('.nu-tuile[data-act="ajout-repas"]'); await p.waitForSelector('.nu-feuille .nu-sources'); };
    const choisir = async (p, nom) => { await p.locator('.nu-source .nu-aliment', { hasText: nom }).click(); await p.waitForSelector('.nu-choix'); };
    const msg = async p => norm(await p.locator('.nu-feuille .nu-msg').textContent());

    // ----- Aliment à unités : pastilles, équivalent, ajout, journal, modification -----
    let d = base(), { p, ctx } = await ouvrir(nav, 'nutrition.html', 390, d, {}, {});
    await p.waitForSelector('.nu-jauge');
    await ouvrirFeuille(p); await choisir(p, 'Fruit test');
    pb.push(egal([['g', 'pièce*'], ['1', 'pièce'], '1 pièce = 80 g', 'Ajouter · 40 kcal', 1], [await pastilles(p), await etat(p), await equiv(p), await bouton(p), await p.locator('.nu-unite-plus').count()],
      'aliment à unités : pastilles « g » et « pièce » (ouverte d\'office), 1, « 1 pièce = 80 g », total dans le bouton, « + » à la fin'));
    await p.fill('.nu-qte', '2');
    pb.push(egal(['1 pièce = 80 g', 'Ajouter · 80 kcal'], [await equiv(p), await bouton(p)], '2 pièces : total recalculé à la frappe, l\'équivalence ne bouge pas'));
    await p.click('[data-act="plus"]');
    pb.push(egal(['2,5', 'pièce'], await etat(p), 'le « + » : pas de 0,5'));
    await p.fill('.nu-qte', '2');
    d.ecritures.length = 0;
    await p.click('[data-act="ajouter"]'); await p.waitForSelector('.nu-choix', { state: 'detached' });
    pb.push(egal({ date: '2026-10-20', repas: 'midi', aliment: ID(1), nom: 'Fruit test', quantite: 1.6, kcal: 80, proteines: 1.6, glucides: 19.2, lipides: 0, saisie_quantite: 2, saisie_unite: 'pièce' }, sansId(d.ecritures[0]), '2 pièces : 1,6 portion de 100 g, et ce qui a été saisi'),
      egal(['Fruit test · 2 pièces'], await lignes(p), 'journal : « Fruit test · 2 pièces »'));
    // En grammes.
    await choisir(p, 'Fruit test').catch(async () => { await p.click('[data-source="recents"]'); await choisir(p, 'Fruit test'); });
    await p.click('.nu-unites [data-u=""]');
    pb.push(egal([['g*', 'pièce'], ['100', 'g'], ''], [await pastilles(p), await etat(p), await equiv(p)], 'pastille « g » : 100 g, pas d\'équivalence'));
    await p.fill('.nu-qte', '150'); d.ecritures.length = 0;
    await p.click('[data-act="ajouter"]'); await p.waitForSelector('.nu-choix', { state: 'detached' });
    pb.push(egal({ quantite: 1.5, kcal: 75 }, (({ quantite, kcal }) => ({ quantite, kcal }))(sansId(d.ecritures[0])), '150 g'),
      egal(false, 'saisie_unite' in sansId(d.ecritures[0]), '150 g : aucune unité rangée'),
      egal(['Fruit test · 2 pièces', 'Fruit test · 150 g'], await lignes(p), 'journal : « 150 g »'));
    await p.click('.nu-feuille [data-act="fermer"]'); await p.waitForSelector('.nu-feuille', { state: 'detached' });
    // Modifier la ligne « 2 pièces » : l'unité saisie, 3, puis les valeurs figées à la nouvelle quantité.
    await p.click('.nu-ligne >> text=2 pièces'); await p.waitForSelector('.nu-modifier');
    pb.push(egal(['2', 'pièces', ['g', 'pièce*']], [norm(await p.inputValue('.nu-modifier .nu-qte')), norm(await p.locator('.nu-modifier .nu-u').textContent()), await p.evaluate(() => [...document.querySelectorAll('.nu-modifier .nu-unites .mrt-pastille')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')))],
      'Modifier : l\'unité saisie, sa quantité, les pastilles'));
    await p.fill('.nu-modifier .nu-qte', '3'); d.ecritures.length = 0;
    await p.click('.nu-modifier [type="submit"]'); await p.waitForSelector('.nu-feuille', { state: 'detached' });
    pb.push(egal(['PATCH', 'repas_lignes', { repas: 'midi', quantite: 2.4, kcal: 120, proteines: 2.4, glucides: 28.8, lipides: 0, saisie_quantite: 3, saisie_unite: 'pièce' }], ecr(d)[0], 'Modifier : 3 pièces, valeurs figées recalculées'),
      egal(['Fruit test · 3 pièces', 'Fruit test · 150 g'], await lignes(p), 'journal : « 3 pièces »'));
    // Passer au gramme dans Modifier efface l'unité rangée.
    await p.click('.nu-ligne >> text=3 pièces'); await p.waitForSelector('.nu-modifier');
    await p.click('.nu-modifier [data-uni=""]');
    pb.push(egal(['100', 'g'], [norm(await p.inputValue('.nu-modifier .nu-qte')), norm(await p.locator('.nu-modifier .nu-u').textContent())], 'Modifier : « g » remet 100 g'));
    await p.fill('.nu-modifier .nu-qte', '240'); d.ecritures.length = 0;
    await p.click('.nu-modifier [type="submit"]'); await p.waitForSelector('.nu-feuille', { state: 'detached' });
    pb.push(egal({ saisie_quantite: null, saisie_unite: null, quantite: 2.4, kcal: 120 }, (({ saisie_quantite, saisie_unite, quantite, kcal }) => ({ saisie_quantite, saisie_unite, quantite, kcal }))(sansId(d.ecritures[0])), 'Modifier en grammes : unité effacée, mêmes valeurs'),
      egal(['Fruit test · 240 g', 'Fruit test · 150 g'], await lignes(p), 'journal : « 240 g »'));
    await ctx.close();

    // ----- Créer, modifier, supprimer une unité en ligne ; six au plus -----
    d = base(); ({ p, ctx } = await ouvrir(nav, 'nutrition.html', 390, d, {}, {}));
    await p.waitForSelector('.nu-jauge'); await ouvrirFeuille(p); await choisir(p, 'Fruit test');
    await p.click('[data-act="unite-creer"]'); await p.waitForSelector('.nu-unite-form');
    pb.push(egal(['Ajouter un aliment', 0, true, true, true, 'nom', ''], [norm(await p.locator('#nu-feuille-titre').textContent()), await p.locator('.nu-choix .nu-unites').count(), await p.locator('.nu-ajouter').isDisabled(),
      await p.locator('.nu-repas-choix .mrt-pastille >> nth=0').isDisabled(), await p.evaluate(() => document.querySelector('.nu-dose').classList.contains('nu-estompe')), await p.evaluate(() => document.activeElement.name), await equiv(p)],
      '« + » : la rangée des unités devient nom, g, ✓, ✕ ; le reste estompé et inactif ; le curseur dans le nom'));
    const enreg = async (nom, poids) => { await p.fill('.nu-unite-form [name="nom"]', nom); await p.fill('.nu-unite-form [name="poids"]', poids); await p.click('.nu-unite-ok'); };
    d.ecritures.length = 0;
    await p.click('.nu-unite-ok'); pb.push(egal('Écris le nom de l\'unité.', await msg(p), 'unité sans nom'));
    await enreg('c. à café', '0'); pb.push(egal('Le poids doit être compris entre 0,5 et 5 000 g.', await msg(p), 'poids « 0 »'));
    await enreg('Pièce', '80'); pb.push(egal(['Cette unité existe déjà.', 0, 'Pièce'], [await msg(p), d.ecritures.length, await p.inputValue('.nu-unite-form [name="nom"]')], 'même nom (sans tenir compte des majuscules) : refusé, rien d\'écrit, la saisie reste'));
    await p.fill('.nu-unite-form [name="nom"]', 'c. à café'); await p.fill('.nu-unite-form [name="poids"]', '5'); await p.press('.nu-unite-form [name="poids"]', 'Enter');
    await p.waitForSelector('.nu-unite-form', { state: 'detached' });
    pb.push(egal([['PATCH', 'aliments', { unites: [{ nom: 'pièce', g: 80 }, { nom: 'c. à café', g: 5 }] }]], ecr(d), 'Entrée vaut ✓ : unité enregistrée avec l\'aliment'),
      egal([['g', 'pièce', 'c. à café*'], ['1', 'c. à café'], '1 c. à café = 5 g', ''], [await pastilles(p), await etat(p), await equiv(p), await msg(p)], 'l\'unité créée est choisie, 1 c. à café'));
    await p.fill('.nu-qte', '2'); await p.click('[data-act="ajouter"]'); await p.waitForSelector('.nu-choix', { state: 'detached' });
    pb.push(egal(['Fruit test · 2 c. à café'], await lignes(p), 'journal : « c. à café » ne prend pas de « s »'));
    // ✎ : la ligne préremplie ; le poids change, la quantité saisie reste.
    await choisir(p, 'Fruit test').catch(async () => { await p.click('[data-source="recents"]'); await choisir(p, 'Fruit test'); });
    await p.fill('.nu-qte', '3'); await p.click('[data-act="unite-modifier"]'); await p.waitForSelector('.nu-unite-form');
    pb.push(egal(['pièce', '80', 'poids', 1], [await p.inputValue('.nu-unite-form [name="nom"]'), await p.inputValue('.nu-unite-form [name="poids"]'), await p.evaluate(() => document.activeElement.name), await p.locator('.nu-unite-suppr').count()],
      '✎ : nom et poids préremplis, le curseur dans le poids, « Supprimer l\'unité » proposé'));
    d.ecritures.length = 0; await enreg('pièce', '85'); await p.waitForSelector('.nu-unite-form', { state: 'detached' });
    pb.push(egal([['PATCH', 'aliments', { unites: [{ nom: 'pièce', g: 85 }, { nom: 'c. à café', g: 5 }] }]], ecr(d), 'unité modifiée : rangée à sa place'),
      egal([['3', 'pièce'], '1 pièce = 85 g'], [await etat(p), await equiv(p)], 'unité modifiée : la quantité saisie reste'));
    // ✕ : rien d'écrit.
    d.ecritures.length = 0; await p.click('[data-act="unite-creer"]'); await p.fill('.nu-unite-form [name="nom"]', 'bol'); await p.click('[data-act="unite-annuler"]');
    pb.push(egal([0, ['g', 'pièce*', 'c. à café'], false], [d.ecritures.length, await pastilles(p), await p.locator('.nu-ajouter').isDisabled()], '✕ : retour aux pastilles, rien d\'écrit'));
    // Supprimer l'unité choisie : l'aliment s'ouvre dans la suivante.
    await p.click('.nu-unites [data-u="c. à café"]'); await p.click('[data-act="unite-modifier"]'); await p.click('.nu-unite-suppr'); await p.waitForSelector('.nu-unite-form', { state: 'detached' });
    pb.push(egal([['PATCH', 'aliments', { unites: [{ nom: 'pièce', g: 85 }] }]], ecr(d), 'unité supprimée'),
      egal([['g', 'pièce*'], ['1', 'pièce']], [await pastilles(p), await etat(p)], 'après suppression : l\'unité restante, choisie'));
    await p.click('.nu-feuille [data-act="fermer"]'); await p.waitForSelector('.nu-feuille', { state: 'detached' });
    // Une unité supprimée : la ligne la garde au journal ; Modifier ouvre en grammes.
    await p.click('.nu-ligne >> text=2 c. à café'); await p.waitForSelector('.nu-modifier');
    pb.push(egal(['10', 'g', 'g*'], [norm(await p.inputValue('.nu-modifier .nu-qte')), norm(await p.locator('.nu-modifier .nu-u').textContent()), (await p.evaluate(() => [...document.querySelectorAll('.nu-modifier .nu-unites .mrt-pastille')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : ''))))[0]],
      'unité supprimée : Modifier ouvre en grammes (2 × 5 g)'));
    await p.click('.nu-feuille [data-act="fermer"]');
    await ctx.close();
    d = base(); ({ p, ctx } = await ouvrir(nav, 'nutrition.html', 390, d, {}, {}));
    await p.waitForSelector('.nu-jauge'); await ouvrirFeuille(p); await choisir(p, 'Six unités');
    await p.click('[data-act="unite-creer"]'); await p.waitForSelector('.nu-unite-form'); d.ecritures.length = 0;
    await enreg('g7', '5');
    pb.push(egal(['Six unités au plus.', 0], [await msg(p), d.ecritures.length], 'septième unité : refusée'));
    await ctx.close();

    // ----- Poids de référence (USDA) en pastilles : ouverts d'office, rangés avec l'aliment à l'ajout seulement -----
    d = base();
    for (const [i, nom] of ['Œufs frais', 'Pommes de terre', 'Jus d\'orange', 'Huile d\'olive', 'Pomme', 'Riz', 'Kiwi test'].entries()) d.aliments.push({ id: ID(5 + i), utilisateur: U, nom, portion: '100 g', kcal: nom === 'Kiwi test' ? 60 : 100, proteines: 1, glucides: nom === 'Kiwi test' ? 14 : 1, lipides: nom === 'Kiwi test' ? 0.5 : 1, favori: false, dernier_usage: '2026-10-20T0' + i + ':00:00Z' });
    ({ p, ctx } = await ouvrir(nav, 'nutrition.html', 390, d, {}, {}));
    await ctx.route('https://world.openfoodfacts.org/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ products: [] }) }));
    await p.waitForSelector('.nu-jauge');
    const refs = async nom => {
      await p.click('.nu-tuile[data-act="ajout-repas"]'); await p.waitForSelector('.nu-feuille .nu-sources, .nu-feuille .nu-choix');
      if (await p.locator('.nu-feuille .nu-choix').count()) await p.click('[data-act="retour"]');
      await p.waitForSelector('.nu-feuille .nu-sources');
      await p.locator('.nu-source .nu-aliment', { has: p.locator('span', { hasText: new RegExp('^' + nom + '$') }) }).click(); await p.waitForSelector('.nu-choix');
      return [await pastilles(p), await equiv(p)];
    };
    const fermer = async () => { await p.click('.nu-feuille [data-act="fermer"]'); await p.waitForSelector('.nu-feuille', { state: 'detached' }); };
    d.ecritures.length = 0;
    pb.push(egal([['g', 'pièce*'], '1 pièce = 50 g'], await refs('Œufs frais'), 'référence : œuf, pièce de 50 g, ouverte d\'office'),
      egal(0, d.ecritures.length, 'référence : rien d\'écrit à l\'ouverture'));
    await fermer();
    pb.push(egal([['g', 'pièce*'], '1 pièce = 213 g'], await refs('Pommes de terre'), 'référence : « pomme de terre » l\'emporte sur « pomme »'));
    await fermer();
    pb.push(egal([['g*'], ''], await refs('Jus d\'orange'), 'référence : pas de poids de pièce pour un jus'));
    await fermer();
    pb.push(egal([['g', 'c. à café*', 'c. à soupe'], '1 c. à café = 4,5 g'], await refs('Huile d\'olive'), 'référence : huile d\'olive, deux cuillères'));
    await p.click('.nu-unites [data-u="c. à soupe"]'); await p.fill('.nu-qte', '2'); d.ecritures.length = 0;
    await p.click('[data-act="ajouter"]'); await p.waitForSelector('.nu-choix', { state: 'detached' });
    pb.push(egal(['PATCH', 'aliments', { unites: [{ nom: 'c. à soupe', g: 13.5 }] }], ecr(d)[0], 'une référence ajoutée : l\'unité est rangée avec l\'aliment'),
      egal({ quantite: 0.27, saisie_quantite: 2, saisie_unite: 'c. à soupe' }, (({ quantite, saisie_quantite, saisie_unite }) => ({ quantite, saisie_quantite, saisie_unite }))(sansId(d.ecritures[1])), '2 c. à soupe : 27 g'));
    await fermer();
    pb.push(egal([['g', 'c. à soupe*', 'c. à café'], '1 c. à soupe = 13,5 g'], await refs('Huile d\'olive'), 'l\'unité rangée d\'abord, puis la référence restante'));
    await fermer();
    pb.push(egal([['g', 'pièce*'], '1 pièce = 182 g'], await refs('Pomme'), 'référence : pomme'));
    await fermer();
    pb.push(egal([['g*'], '', 1], (await refs('Riz')).concat([await p.locator('.nu-unite-plus').count()]), 'aliment inconnu : le gramme et « + » seulement'));
    await fermer();
    pb.push(egal([['g', 'pièce*'], '1 pièce = 69 g', 'Ajouter · 41 kcal'], (await refs('Kiwi test')).concat([await bouton(p)]), 'kiwi : 1 pièce de 69 g, 41 kcal'));
    // ✎ sur une référence : la modifier la range aussitôt, sans « Supprimer l'unité ».
    await p.click('[data-act="unite-modifier"]'); await p.waitForSelector('.nu-unite-form');
    pb.push(egal(['pièce', '69', 0], [await p.inputValue('.nu-unite-form [name="nom"]'), await p.inputValue('.nu-unite-form [name="poids"]'), await p.locator('.nu-unite-suppr').count()], '✎ sur une référence : préremplie, rien à supprimer'));
    d.ecritures.length = 0; await enreg('pièce', '75'); await p.waitForSelector('.nu-unite-form', { state: 'detached' });
    pb.push(egal([['PATCH', 'aliments', { unites: [{ nom: 'pièce', g: 75 }] }]], ecr(d), 'référence modifiée : rangée avec l\'aliment'),
      egal([['g', 'pièce*'], '1 pièce = 75 g'], [await pastilles(p), await equiv(p)], 'référence modifiée : 75 g'));
    await ctx.close();

    // ----- Aliment libre « pour 100 g », avec une unité -----
    d = base(); ({ p, ctx } = await ouvrir(nav, 'nutrition.html', 390, d, {}, {}));
    await p.waitForSelector('.nu-jauge'); await ouvrirFeuille(p); await p.click('[data-source="libre"]');
    pb.push(egal(['portion', true, true], [await p.inputValue('.nu-libre [name="pour"]'), await p.locator('.nu-bloc-portion').isVisible(), await p.locator('.nu-bloc-cent').isHidden()], 'aliment libre : « 1 portion » d\'office, comme avant'));
    await p.click('[data-pour="100g"]');
    pb.push(egal([false, true], [await p.locator('.nu-bloc-portion').isVisible(), await p.locator('.nu-bloc-cent').isVisible()], '« 100 g » : la portion s\'efface, l\'unité apparaît'));
    await p.fill('.nu-libre [name="nom"]', 'Poire'); await p.click('.nu-feuille [form="nu-libre"]');
    pb.push(egal('Indique les calories pour 100 g.', await msg(p), '100 g : calories manquantes'));
    await p.fill('.nu-libre [name="kcal"]', '55'); await p.fill('.nu-libre [name="unite_nom"]', 'pièce'); await p.fill('.nu-libre [name="unite_poids"]', '0');
    await p.click('.nu-feuille [form="nu-libre"]');
    pb.push(egal('Le poids doit être compris entre 0,5 et 5 000 g.', await msg(p), 'unité du formulaire : poids « 0 »'));
    await p.fill('.nu-libre [name="unite_poids"]', '150'); d.ecritures.length = 0;
    await p.click('.nu-feuille [form="nu-libre"]'); await p.waitForSelector('.nu-choix');
    pb.push(egal([['POST', 'aliments', { nom: 'Poire', portion: '100 g', favori: false, dernier_usage: null, kcal: 55, proteines: 0, glucides: 0, lipides: 0, unites: [{ nom: 'pièce', g: 150 }] }]], ecr(d), 'aliment libre pour 100 g : créé avec son unité'),
      egal([['g', 'pièce*'], ['1', 'pièce'], '1 pièce = 150 g'], [await pastilles(p), await etat(p), await equiv(p)], 'prêt à ajouter : 1 pièce'));
    await ctx.close();

    // ----- Produit d'Open Food Facts avec unité (ancien moteur simulé : serving_size lu par la page) -----
    d = base(); ({ p, ctx } = await ouvrir(nav, 'nutrition.html', 390, d, {}, {}));
    await ctx.route('https://world.openfoodfacts.org/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ products: [
      { code: '9', product_name: 'Barre croquante', brands: 'Marque Z', serving_size: '42 g (2 barres)', serving_quantity: 42, nutriments: { 'energy-kcal_100g': 400, proteins_100g: 5, carbohydrates_100g: 60, fat_100g: 10 } }] }) }));
    await p.waitForSelector('.nu-jauge'); await ouvrirFeuille(p);
    await p.fill('.nu-recherche [name="q"]', 'barre'); await p.press('.nu-recherche [name="q"]', 'Enter');
    await p.waitForSelector('.nu-off .nu-aliment'); await p.click('.nu-off .nu-aliment >> nth=0');
    pb.push(egal([['g', 'barre*'], ['1', 'barre'], '1 barre = 21 g'], [await pastilles(p), await etat(p), await equiv(p)], 'produit : l\'unité « barre » (42 g pour 2) ouverte d\'office'));
    await p.fill('.nu-qte', '2'); d.ecritures.length = 0;
    await p.click('[data-act="ajouter"]'); await p.waitForSelector('.nu-choix', { state: 'detached' });
    const w = d.ecritures;
    pb.push(egal([['POST', 'POST', 'PATCH'], { nom: 'Barre croquante · Marque Z', portion: '100 g', kcal: 400, proteines: 5, glucides: 60, lipides: 10, favori: false, dernier_usage: null, unites: [{ nom: 'barre', g: 21 }] }],
      [w.map(e => (e.table === 'repas_lignes' ? 'POST' : e.methode)), sansId(w[0])], 'produit ajouté : l\'aliment garde l\'unité'),
      egal({ date: '2026-10-20', repas: 'midi', aliment: w[0].corps.id, nom: 'Barre croquante · Marque Z', quantite: 0.42, kcal: 168, proteines: 2.1, glucides: 25.2, lipides: 4.2, saisie_quantite: 2, saisie_unite: 'barre' }, sansId(w[1]), 'produit ajouté : la ligne garde ce qui a été saisi'));
    await ctx.close();
    // ----- Unité d'office d'un aliment existant (ancien moteur simulé : une tentative, même nom, même marque, mêmes calories) -----
    d = base(); d.aliments.push({ id: ID(4), utilisateur: U, nom: 'Pain test · Marque Q', portion: '100 g', kcal: 250, proteines: 8, glucides: 45, lipides: 3, favori: false, dernier_usage: '2026-10-20T08:00:00Z' });
    ({ p, ctx } = await ouvrir(nav, 'nutrition.html', 390, d, {}, {}));
    const appels = [];
    await ctx.route('https://world.openfoodfacts.org/**', r => { appels.push(1); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ products: [
      { code: '7', product_name: 'Pain test', brands: 'Marque R', serving_size: '1 tranche (30 g)', serving_quantity: 30, nutriments: { 'energy-kcal_100g': 250 } },
      { code: '8', product_name: 'Pain test', brands: 'Marque Q', serving_size: '1 slice (40 g)', serving_quantity: 40, nutriments: { 'energy-kcal_100g': 250 } }] }) }); });
    await p.waitForSelector('.nu-jauge'); await ouvrirFeuille(p); d.ecritures.length = 0;
    await choisir(p, 'Pain test');
    await p.waitForSelector('.nu-unites [data-u="tranche"]');
    pb.push(egal([['g', 'tranche*'], ['1', 'tranche'], '1 tranche = 40 g'], [await pastilles(p), await etat(p), await equiv(p)], 'aliment existant sans unité : l\'unité d\'Open Food Facts s\'ouvre d\'office (même produit, mêmes calories)'),
      egal([['PATCH', 'aliments', { unites: [{ nom: 'tranche', g: 40 }] }]], ecr(d), 'l\'unité est rangée avec l\'aliment'));
    await p.click('[data-act="retour"]'); const avant = appels.length; await choisir(p, 'Pain test');
    pb.push(egal(avant, appels.length, 'une seule recherche par aliment'));
    await ctx.close();
    return pb;
  }
};
