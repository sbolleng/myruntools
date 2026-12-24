// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { chromium, fs, path, RACINE, PROJET, AUJOURDHUI, LIB, CAPTURES, TUILE, GPX, boucle, GPX_DEUX, GPX_SEGMENTS, SEULS, LARGEURS, reglagesSite, SANS_CAPTCHA, simulerBase, ouvrir, reglage, sansSaut, PARIS, dateTrois, jeuObjectif, ouvrirBloc, repondre, surDialogue, toucher, navigateur, pause, sansInsecable, egal, DOSSIER, toutModifier } = require('../commun');

module.exports = {
  // Module Courses (module-courses-a-surveiller-specification.md, § 8) : filtres, cartes, tableau, année, ouverture des inscriptions.
  async courses(nav, db0) {
    const { db, id } = jeuObjectif(db0);
    const base = db.courses.find(c => c.id === id(9));
    const ajout = (n, o) => db.courses.push(Object.assign({}, base, { id: id(n), lien: null, lieu: null, format: 'route_10km', distance: null, dplus: null }, o));
    ajout(10, { course: 'Marathon de la Baie', date: '2027-04-11', distance: 42.195, format: 'route_marathon', ouverture_inscriptions: '2026-11-03', ouverture_heure: '12:00:00', lien: 'https://example.org/baie', lieu: 'La Baie' });
    ajout(11, { course: 'Ultra des Lacs', date: null, ouverture_inscriptions: '2027-01-01', ouverture_approx: true });
    const pb = [];
    const PAGE = 'objectif.html?vue=toutes';
    const neuve = async (largeur, page = PAGE, d = db, stockage = {}) => {
      const copie = JSON.parse(JSON.stringify(d)); copie.ecritures = [];
      const o = await ouvrir(nav, page, largeur, copie, stockage, PARIS);
      await o.p.waitForSelector('.cs-barre');
      o.copie = copie;
      return o;
    };
    const t = async (p, sel) => ((await p.textContent(sel)) || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
    const cartes = p => p.evaluate(() => [...document.querySelectorAll('.cs-liste .cs-carte')].map(c => {
      const tx = x => (x ? x.textContent.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim() : null);
      return { nom: tx(c.querySelector('.ob-nom')), statut: tx(c.querySelector('.ob-role')), date: tx(c.querySelector('.ob-date')), info: tx(c.querySelector('.ob-info')),
        lignes: [...c.querySelectorAll('.ob-ligne')].map(l => tx(l.children[0]) + ' | ' + tx(l.children[1])),
        site: !!c.querySelector('.cs-site, .ob-ext'), compteur: !!c.querySelector('.ob-cpt'), pt: c.className.replace('ob-carte cs-carte', '').trim() };
    }));
    // Courses passées : une ligne par course (jour, nom et distance, temps et allure), par année.
    const passees = p => p.evaluate(() => [...document.querySelectorAll('.cs-passee')].map(l => {
      const tx = x => (x ? x.textContent.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim() : null), n = l.querySelector('.cs-passee-nom'), v = l.querySelector('.cs-passee-temps');
      return { nom: tx(l.querySelector('.cs-passee-lib')), jour: tx(l.children[0]), distance: tx(n.querySelector('.mrt-sous')), allure: tx(v.querySelector('.mrt-sous')), temps: tx(v).replace(tx(v.querySelector('.mrt-sous')) || '', '').trim(), hauteur: l.offsetHeight }; }));
    const total = async p => (await cartes(p)).length + (await passees(p)).length;
    // Filtres : le panneau s'ouvre au premier choix ; « vue » reproduit les anciennes vues (aucun filtre, ou un choix de statuts, ou Ouvertes).
    const vue = async (p, v) => {
      if (await p.locator('[data-cs="raz"]').count()) { if (await p.locator('#cs-filtres[hidden]').count()) await p.click('[data-cs="filtres"]'); await p.click('[data-cs="raz"]'); }
      if (v === 'tout') return;
      if (await p.locator('#cs-filtres[hidden]').count()) await p.click('[data-cs="filtres"]');
      if (v === 'ouvertes') await p.click('[data-ouvertes]');
      else for (const k of { surveiller: ['a_surveiller'], venir: ['confirmee', 'option'], courue: ['courue'] }[v]) await p.click('[data-cat="' + k + '"]');
    };
    const affiche = async (p, m) => { await p.click('[data-mode="' + m + '"]'); };
    const barre = p => p.evaluate(() => ({ vues: [...document.querySelectorAll('[data-cat], [data-ouvertes]')].map(b => b.textContent.replace(/\s+/g, ' ').trim() + (b.getAttribute('aria-pressed') === 'true' ? ' *' : '')),
      compte: document.querySelectorAll('.cs-carte, .cs-ligne, .cs-passee').length + ' courses', groupes: [...document.querySelectorAll('[data-groupe]')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? ' *' : '')), tris: [...document.querySelectorAll('[data-tri]')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? ' *' : '')),
      annees: [...document.querySelectorAll('[data-annee]')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? ' *' : '')),
      reperes: [...document.querySelectorAll('.cs-annee')].map(x => x.textContent.replace(/\u00a0/g, ' ')) }));

    // Ouverture : toutes les courses, sans filtre, panneau replié ; le bouton Filtres ouvre les statuts avec leurs compteurs.
    let { p, ctx, erreurs } = await neuve(1200);
    let b = await barre(p), k = await cartes(p);
    pb.push(egal([17, 0, 0, 0, 'false', 'Filtres'], [await total(p), await p.locator('.cs-compte').count(), await p.locator('.cs-badge').count(), await p.locator('.cs-raz').count(), await p.getAttribute('[data-cs="filtres"]', 'aria-expanded'), await p.getAttribute('[data-cs="filtres"]', 'aria-label')],
      'ouverture : les 17 courses, aucun filtre, ni compteur ni « Réinitialiser », panneau replié'));
    // Audit, lot 2a : « + Course » sur ordinateur comme sur téléphone ; Finishers n'est plus dans la barre, mais dans la fiche d'ajout.
    pb.push(egal(['Course', 'Ajouter une course', 0], await p.evaluate(() => { const a = document.querySelector('[data-cs="ajouter"]');
      return [a.textContent.trim(), a.getAttribute('aria-label'), document.querySelectorAll('#courses [href*="finishers"]').length]; }), 'ordinateur : « + Course » (nom complet pour les lecteurs d\'écran) ; plus de Finishers dans la barre'));
    pb.push(egal([10, 'Trail du Lac · Le Tour du Lac', 'Semi de San Sebastián', false, 'Courses passées · 7'], [k.length, k[0].nom, (await passees(p))[0].nom, await p.evaluate(() => document.querySelector('.cs-passees').open), await t(p, '.cs-passees summary')], 'ouverture : les cartes de ce qui est à venir, puis « Courses passées », replié'));
    pb.push(egal(true, await p.locator('#cs-filtres').isHidden(), 'ouverture : panneau de filtres caché'));
    await p.click('[data-cs="filtres"]');
    b = await barre(p);
    pb.push(egal(['Repérée 3', 'Courue 7', 'Ouvertes 1'], b.vues.filter(x => /^(Repérée|Courue|Ouvertes) /.test(x)), 'panneau : statuts et Ouvertes avec leurs compteurs'));
    pb.push(egal(4, b.vues.filter(x => /^(Confirmée|Option|Repérée|Courue) \d/.test(x)).length, 'panneau : quatre statuts'));
    await p.click('[data-cs="fermer"]');
    pb.push(egal(true, await p.evaluate(() => { const h = document.querySelector('#cs-filtres'); return h.hidden || !!h.__deroule; }), 'la flèche replie le panneau en déroulé'));
    await p.waitForFunction(() => document.querySelector('#cs-filtres').hidden);
    pb.push(egal([[32, 32], [15]], await p.evaluate(() => { const r = document.querySelector('[data-cs="filtres"]').getBoundingClientRect(), i = document.querySelector('[data-cs="filtres"] svg').getBoundingClientRect(); return [[Math.round(r.width), Math.round(r.height)], [Math.round(i.width)]]; }), 'rond Filtres : 32 px, picto 15 px (comme le Palmarès)'));
    // Ordinateur, une ligne : les pastilles de vue, Filtres et la bascule Cartes / Tableau groupés, puis « + Course » au bord droit.
    pb.push(egal([['Saison', 'Toutes *'], 'Afficher en tableau', true, true], await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), f = r('[data-cs="filtres"]'), m = r('[data-mode]');
      return [[...document.querySelectorAll('.cs-barre [data-vue]')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? ' *' : '')), document.querySelector('[data-mode]').getAttribute('aria-label'),
        f.left > r('[data-vue="toutes"]').right && m.left - r('[data-vue="toutes"]').right < 100, m.left > f.right && m.left - f.right < 16 && Math.abs(m.top - f.top) < 1 && Math.abs(r('.cs-barre').right - r('[data-cs="ajouter"]').right) <= 1]; }), 'barre, ordinateur : une ligne, les outils groupés après Saison et Toutes, « + Course » au bord droit'));
    // La bascule ne bouge pas quand le rond Colonnes apparaît ; téléphone : deuxième ligne, Filtres à gauche, l'affichage au bord droit.
    const placeMode = () => p.evaluate(() => Math.round(document.querySelector('[data-mode]').getBoundingClientRect().left)), placeAvant = await placeMode();
    await p.click('[data-mode="tableau"]'); await p.waitForSelector('[data-cs="colonnes"]');
    pb.push(egal(placeAvant, await placeMode(), 'bascule : à la même place en cartes et en tableau'));
    await p.setViewportSize({ width: 390, height: 844 });
    pb.push(egal([true, true, true], await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), f = r('[data-cs="filtres"]'), m = r('[data-mode]'), c = r('[data-cs="colonnes"]'), b = r('.cs-barre');
      return [f.top >= r('[data-vue="toutes"]').bottom && Math.abs(f.left - b.left) <= 1, Math.abs(b.right - m.right) <= 1 && c.right < m.left, Math.abs(b.right - r('[data-cs="ajouter"]').right) <= 1 && r('[data-cs="ajouter"]').bottom <= f.top]; }), 'barre, téléphone : deux lignes, Filtres à gauche, l\'affichage au bord droit'));
    await p.setViewportSize({ width: 1200, height: 900 });
    await p.click('[data-mode="cartes"]'); await p.waitForSelector('.cs-liste');
    pb.push(egal([true, true], await p.evaluate(() => { const st = getComputedStyle(document.querySelector('[data-vue="toutes"]')), a = getComputedStyle(document.querySelector('[data-cs="ajouter"]')).backgroundColor;
      return [st.color === a && st.borderTopColor === a, st.backgroundColor === 'rgba(0, 0, 0, 0)']; }), 'pastille de vue choisie : contour et texte Accent, jamais pleine'));
    await vue(p, 'surveiller');
    b = await barre(p); k = await cartes(p);
    pb.push(egal([0, [], 'Filtres · 1 actif', '3 sur 17 courses'], [await p.locator('[data-groupe], [data-tri]').count(), b.reperes, await p.getAttribute('[data-cs="filtres"]', 'aria-label'), await t(p, '.cs-compte')], 'Repérée : ni titre ni pli, un filtre actif, compte « 3 sur 17 courses »'));
    pb.push(egal(['Marathon de la Baie', 'Trail des Sommets', 'Ultra des Lacs'], k.map(x => x.nom), 'Repérée : ordre chronologique, sans date à la fin'));
    pb.push(egal({ nom: 'Marathon de la Baie', statut: 'Repérée · Préparatoire', date: '11 avr. 2027', info: 'La Baie · Marathon', lignes: ['Distance | 42,195 km', 'Inscription | Ouvre le 3 nov. 2026 à 12 h'], site: false, compteur: false, pt: 'is-opt sans-cpt' },
      k[0], 'carte d\'une course repérée : statut et rôle, pas de compteur, inscription avec l\'heure, ni « Site officiel »'));
    pb.push(egal(['Ouverture : janvier 2027', 'Ouverture à venir'], [k[2].lignes[0].split(' | ')[1] || k[2].lignes[0], k[1].lignes[1].split(' | ')[1]].map(x => x.replace(/^Inscription \| /, '')), 'dossard : mois seul, puis ouverture inconnue'));
    pb.push(egal('À définir', k[2].date, 'sans date : « À définir »'));

    // Inscriptions ouvertes : à venir, pas inscrit, ouverture atteinte.
    await vue(p, 'ouvertes');
    k = await cartes(p);
    pb.push(egal([['Ultra du Plateau · Le 55'], 'Inscription | Inscription ouverte'], [k.map(x => x.nom), k[0].lignes.slice(-1)[0]], 'Inscriptions ouvertes : seulement les courses dont l\'ouverture est atteinte'));
    await vue(p, 'venir');
    pb.push(egal(['Trail du Lac · Le Tour du Lac', 'Corrida de Noël', 'Trail des Gorges', 'Trail des Cimes', 'Ultra du Plateau · Le 55', 'Trail de la Forêt', 'Trail des Crêtes'], (await cartes(p)).map(x => x.nom), 'À venir : la feuille de route'));

    // Courues : par année, du plus récent au plus ancien ; un filtre ouvre le pli tout seul ; une ligne par course.
    await vue(p, 'courue');
    const f = await passees(p); b = await barre(p);
    pb.push(egal([true, 0, ['Semi de San Sebastián', '10 km de Montauban'], 7], [await p.evaluate(() => document.querySelector('.cs-passees').open), (await cartes(p)).length, f.slice(0, 2).map(x => x.nom), f.length], 'Courue : « Courses passées » ouvert d\'office, les plus récentes d\'abord'));
    pb.push(egal([['2026 · 3 courses', '2025 · 4 courses'], [true, true, true], true], [b.reperes, [/^\d+(er)? \S+$/.test(f[0].jour), /^\d\d:\d\d:\d\d/.test(f[0].temps), /\/km$/.test(f[0].allure || '')], f.every(x => x.distance == null || / km/.test(x.distance))], 'courses passées : par année ; le jour, le temps, l\'allure et la distance'));
    pb.push(egal([['Toutes *', '2028', '2027', '2026', '2025'], '7 courses'], [b.annees, b.compte], 'Courue : année dans le panneau, 7 courses'));
    // Pied du panneau : le nombre suit les choix ; « Voir 4 courses » ferme le panneau ; rien ne correspond : bouton inactif.
    await p.click('[data-annee="2025"]');
    pb.push(egal([4, 'Voir 4 courses', false], [await total(p), await t(p, '[data-cs="voir"]'), await p.isDisabled('[data-cs="voir"]')], 'année 2025 : 4 courses, « Voir 4 courses »'));
    await p.click('[data-annee="2028"]');
    pb.push(egal([0, 'Aucune course', true], [await total(p), await t(p, '[data-cs="voir"]'), await p.isDisabled('[data-cs="voir"]')], 'aucune course ne correspond : bouton inactif'));
    await p.click('[data-annee="2025"]'); await p.click('[data-cs="voir"]');
    await p.waitForFunction(() => document.querySelector('#cs-filtres').hidden);
    pb.push(egal([4, 'false', true], [await total(p), await p.getAttribute('[data-cs="filtres"]', 'aria-expanded'), await p.evaluate(() => document.activeElement === document.querySelector('[data-cs="filtres"]'))], '« Voir 4 courses » : panneau fermé, filtres gardés'));

    // Tout : ce qui reste à faire, puis les courues.
    await vue(p, 'tout');
    pb.push(egal([17, false], [await total(p), await p.evaluate(() => document.querySelector('.cs-passees').open)], 'sans filtre : 17 courses, « Courses passées » de nouveau replié'));
    pb.push(egal([], erreurs, 'erreurs JavaScript'));

    // Tableau : les colonnes de la veille, une ligne par course, sans regroupement ; choix gardé sur l'appareil.
    await vue(p, 'surveiller');
    const lignes = () => p.evaluate(() => ({ en: [...document.querySelectorAll('.cs-tableau thead th')].map(x => x.textContent),
      l: [...document.querySelectorAll('.cs-ligne')].map(r => [...r.children].map(x => x.innerText.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim())),
      lien: [...document.querySelectorAll('.cs-ligne .cs-lien-nom')].map(x => x.getAttribute('href')) }));
    pb.push(egal([0, 'Toutes *'], [await p.locator('.cs-tableau').count(), (await p.evaluate(() => [...document.querySelectorAll('[data-vue]')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? ' *' : '')))).find(x => x.endsWith('*'))], 'affichage par défaut : les cartes (Toutes)'));
    await affiche(p, 'tableau');
    let tb = await lignes();
    pb.push(egal(['Date', 'Événement', 'Épreuve', 'Distance · D+', 'Inscription'], tb.en, 'tableau : les colonnes par défaut'));
    pb.push(egal([0, 0], [await p.locator('.mrt-groupe').count(), await p.locator('[data-groupe]').count()], 'tableau, rien de passé : pas de titre de groupe'));
    pb.push(egal([['11 avr. 2027', 'Marathon de la Baie La Baie', '—', '42,195 km', 'Ouvre le 3 nov. 2026 à 12 h'], ['10 sept. 2028', 'Trail des Sommets Haut-Val', '—', '80 km · 5 000 m D+', 'Ouverture à venir'],
      ['À définir', 'Ultra des Lacs', '—', '—', 'Ouverture : janvier 2027']], tb.l, 'tableau : une ligne par course'));
    // Colonnes triables : toucher une colonne trie (croissant, décroissant, puis retour à l'ordre d'origine) ; plus de choix « Tri ».
    const ordre = () => p.evaluate(() => ({ noms: [...document.querySelectorAll('.cs-ligne td.is-nom strong')].map(x => x.textContent),
      sens: [...document.querySelectorAll('.cs-tableau thead th')].map(t => t.getAttribute('aria-sort')[0]).join('') }));
    pb.push(egal(0, await p.locator('[data-tri]').count(), 'tableau : pas de choix Tri'));
    pb.push(egal('annnn', (await ordre()).sens, 'tableau : par défaut Date croissante'));
    await p.click('[data-col="distance"]');
    let o2 = await ordre();
    pb.push(egal([['Marathon de la Baie', 'Trail des Sommets', 'Ultra des Lacs'], 'nnnan'], [o2.noms, o2.sens], 'colonne Distance : croissante, sans distance en dernier'));
    await p.click('[data-col="distance"]');
    o2 = await ordre();
    pb.push(egal(['Trail des Sommets', 'Marathon de la Baie', 'Ultra des Lacs'], o2.noms, 'colonne Distance : décroissante'));
    await p.click('[data-col="ouverture"]');
    pb.push(egal(['Marathon de la Baie', 'Ultra des Lacs', 'Trail des Sommets'], (await ordre()).noms, 'colonne Ouverture : les plus proches d\'abord, date inconnue en dernier'));
    await p.click('[data-col="evenement"]');
    pb.push(egal(['Marathon de la Baie', 'Trail des Sommets', 'Ultra des Lacs'], (await ordre()).noms, 'colonne Événement : alphabétique'));
    await p.click('[data-col="evenement"]'); await p.click('[data-col="evenement"]');
    o2 = await ordre();
    pb.push(egal('annnn', o2.sens, 'troisième toucher : retour à l\'ordre d\'origine'));
    // Colonnes au choix : rond « Colonnes » (tableau seulement), toutes les rubriques d'une page de course, choix gardé sur l'appareil.
    pb.push(egal([1, 1], [await p.locator('[data-cs="colonnes"]').count(), await p.locator('#cs-colonnes[hidden]').count()], 'tableau : rond « Colonnes », panneau replié'));
    await p.click('[data-cs="colonnes"]');
    pb.push(egal([true, true, true, true], [await p.locator('[data-colonne="statut"]').count() === 1, await p.locator('[data-colonne="lieu"]').count() === 1, await p.locator('[data-colonne="strategie"]').count() === 1, await p.locator('[data-colonne="fc_moyenne"]').count() === 1], 'colonnes proposées : statut, lieu, stratégie, FC moyenne…'));
    pb.push(egal([0, 0], [await p.locator('[data-colonne="evenement"], [data-colonne="date"]').count(), await p.locator('[data-colonne="pourquoi"]').count()], 'Date et Événement : toujours là, sans case ; plus de « Pourquoi cette course »'));
    await p.click('[data-colonne="lieu"]'); await p.click('[data-colonne="statut"]');
    tb = await lignes();
    pb.push(egal(['Date', 'Événement', 'Épreuve', 'Statut', 'Distance · D+', 'Lieu', 'Inscription'], tb.en, 'colonnes ajoutées : à leur place dans l\'ordre de la page de course'));
    pb.push(egal(['Repérée', 'Haut-Val'], [tb.l[1][3], tb.l[1][5]], 'colonnes Statut et Lieu : valeurs'));
    await p.click('[data-col="lieu"]');
    pb.push(egal('Haut-Val', (await lignes()).l[0][5], 'colonne ajoutée : triable (Haut-Val avant La Baie)'));
    await p.reload(); await p.waitForSelector('.cs-barre'); await vue(p, 'surveiller');
    pb.push(egal(['Statut', 'Lieu'], (await lignes()).en.filter(x => ['Statut', 'Lieu'].includes(x)), 'colonnes choisies : gardées après rechargement'));
    await p.click('[data-cs="colonnes"]'); await p.waitForSelector('#cs-colonnes:not([hidden])');
    await p.click('[data-colonne="lieu"]'); await p.click('[data-colonne="statut"]');
    pb.push(egal(['Date', 'Événement', 'Épreuve', 'Distance · D+', 'Inscription'], (await lignes()).en, 'colonnes retirées : retour aux colonnes par défaut'));
    await vue(p, 'venir');
    pb.push(egal('15 nov. 2026 9 h', (await lignes()).l[0][0], 'tableau : l\'heure de départ sous la date'));
    await vue(p, 'courue');
    pb.push(egal([7, '—'], [(await lignes()).l.length, (await lignes()).l[0][4]], 'tableau, Courues : une ligne par course, pas de dossard'));
    await vue(p, 'surveiller');
    await p.locator('.cs-ligne').nth(2).click(); await p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal(['Ultra des Lacs', 0], [await t(p, '.pc-titre'), await p.locator('.fc-fiche').count()], 'tableau : toucher une ligne ouvre la page de la course'));
    await p.click('[data-ob="fermer"]'); await pause();
    await p.reload(); await p.waitForSelector('.cs-barre');
    pb.push(egal([10, ['À venir · 10 courses true', 'Courses passées · 7 courses false']], [await p.locator('.cs-ligne').count(), await p.evaluate(() => [...document.querySelectorAll('.mrt-groupe')].map(g => g.textContent.replace(/\s+/g, ' ').trim().replace(/(\S)·/, '$1 ·') + ' ' + g.getAttribute('aria-expanded')))],
      'tableau : l\'affichage choisi est gardé après rechargement (les filtres, eux, repartent à zéro) ; deux groupes, les courses passées repliées'));
    await p.click('[data-pli="passees"]'); await p.click('[data-pli="venir"]');
    pb.push(egal([7, 'passees', '2026'], [await p.locator('.cs-ligne').count(), await p.evaluate(() => document.querySelector('.mrt-groupe[aria-expanded="true"]').dataset.pli), (await lignes()).l[0][0].slice(-4)], 'tableau : chaque groupe se plie et se déplie'));
    await affiche(p, 'cartes');
    pb.push(egal([0, 10], [await p.locator('.cs-tableau').count(), await p.locator('.cs-carte').count()], 'retour aux cartes'));

    // Toucher une carte : la fiche de modification (course à venir, sans date, courue).
    await vue(p, 'surveiller');
    await p.locator('.cs-carte').nth(0).click(); await p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal(['Marathon de la Baie', 0], [await t(p, '.pc-titre'), await p.locator('.fc-fiche').count()], 'toucher la carte : la page de la course, pas la fiche'));
    pb.push(egal([['course'], true], await p.evaluate(() => [[...document.querySelectorAll('.pc-volet:not([hidden])')].map(v => v.id), [...document.querySelectorAll('#course .pc-vide')].length > 0]), 'page ouverte depuis Courses : le volet Course, ce qui manque s\'y lit « Non renseigné »'));
    // « Ajouter à l'agenda », dans le menu « ⋯ » : un fichier .ics.
    await p.click('[data-ob="plus"]');
    const [tel] = await Promise.all([p.waitForEvent('download'), p.click('[data-ob="agenda"]')]);
    const ics = require('fs').readFileSync(await tel.path(), 'utf8');
    pb.push(egal([true, true, true], [/SUMMARY:Marathon de la Baie/.test(ics), /DTSTART;VALUE=DATE:20270411/.test(ics), /DTEND;VALUE=DATE:20270412/.test(ics)], 'agenda : un événement d\'une journée à la date de la course'));
    await p.click('[data-ob="fermer"]'); await pause();
    await p.locator('.cs-carte').nth(2).click(); await p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal('Ultra des Lacs', await t(p, '.pc-titre'), 'course sans date : sa page'));
    await p.click('[data-ob="fermer"]'); await pause();
    await vue(p, 'courue');
    await p.locator('.cs-passee').nth(0).click(); await p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal(['Semi de San Sebastián', true], [await t(p, '.pc-titre'), await p.locator('[data-zone="resultat"] .pc-obj').isVisible()], 'course courue : sa page, le résultat visible'));
    await p.click('[data-ob="fermer"]'); await pause();
    // Le crayon de la page ouvre la fiche de modification.
    await vue(p, 'surveiller');
    await p.locator('.cs-carte').nth(0).click(); await p.waitForSelector('.mc-panneau .pc-titre');
    await toutModifier(p); await p.waitForSelector('.fc-fiche');
    pb.push(egal(['Marathon de la Baie', 'Modifier la course'], [await p.locator('#fc-course').inputValue(), await t(p, '#fc-titre')], 'crayon : la fiche de modification'));
    await p.click('[data-fc="annuler"]'); await pause();
    await p.click('[data-ob="fermer"]'); await pause();
    pb.push(egal([], erreurs, 'erreurs JavaScript (fiche)'));
    await ctx.close();

    // Ajouter : le statut Repérée est préchoisi quand ce statut est seul filtré ; sinon Confirmée.
    let o = await neuve(1200);
    await vue(o.p, 'surveiller');
    await o.p.click('[data-cs="ajouter"]'); await o.p.waitForSelector('.fc-fiche');
    pb.push(egal('a_surveiller', await o.p.locator('#fc-statut').inputValue(), '+ Course (Repérée seule) : statut préchoisi'));
    await o.p.click('[data-fc="annuler"]'); await pause();
    await vue(o.p, 'venir');
    await o.p.click('[data-cs="ajouter"]'); await o.p.waitForSelector('.fc-fiche');
    pb.push(egal('confirmee', await o.p.locator('#fc-statut').inputValue(), '+ Course (autres filtres) : statut Confirmée'));
    await o.ctx.close();

    // Fiche : heure d'ouverture et mois seul.
    o = await neuve(1200); await vue(o.p, 'surveiller');
    await o.p.locator('.cs-carte').nth(0).click(); await o.p.waitForSelector('.mc-panneau .pc-titre'); await toutModifier(o.p); await o.p.waitForSelector('.fc-fiche');
    await o.p.evaluate(() => document.querySelectorAll('.fc-bloc-titre[aria-expanded="false"]').forEach(x => x.click()));
    pb.push(egal(['2026-11-03', '12:00', false, false], [await o.p.locator('#fc-ouverture_inscriptions').inputValue(), await o.p.locator('#fc-ouverture_heure').inputValue(),
      await o.p.locator('#fc-ouverture_approx').isChecked(), await o.p.locator('#fc-ouverture_heure').isDisabled()], 'fiche : date et heure d\'ouverture relues'));
    await ouvrirBloc(o.p, 'dossard');
    await o.p.check('#fc-ouverture_approx');
    pb.push(egal(['month', '2026-11', '', true], [await o.p.locator('#fc-ouverture_inscriptions').getAttribute('type'), await o.p.locator('#fc-ouverture_inscriptions').inputValue(),
      await o.p.locator('#fc-ouverture_heure').inputValue(), await o.p.locator('#fc-ouverture_heure').isDisabled()], 'mois seul : la date devient un mois, l\'heure se vide'));
    await o.p.fill('#fc-ouverture_inscriptions', '2027-02');
    await o.p.click('.fc-plein'); await o.p.waitForSelector('.fc-fiche', { state: 'detached' });
    const w = o.copie.ecritures[0].corps;
    pb.push(egal(['PATCH', '2027-02-01', true, null], [o.copie.ecritures[0].methode, w.ouverture_inscriptions, w.ouverture_approx, w.ouverture_heure], 'enregistrement : mois seul rangé au 1er, sans heure'));
    await o.ctx.close();
    o = await neuve(1200); await vue(o.p, 'surveiller');
    await o.p.locator('.cs-carte').nth(0).click(); await o.p.waitForSelector('.mc-panneau .pc-titre'); await toutModifier(o.p); await o.p.waitForSelector('.fc-fiche');
    await o.p.evaluate(() => document.querySelectorAll('.fc-bloc-titre[aria-expanded="false"]').forEach(x => x.click()));
    await o.p.fill('#fc-ouverture_inscriptions', ''); 
    await o.p.fill('#fc-ouverture_heure', '9h');
    await o.p.click('.fc-plein'); await o.p.waitForSelector('.fc-fiche', { state: 'detached' });
    const w2 = o.copie.ecritures[0].corps;
    pb.push(egal([null, false, null], [w2.ouverture_inscriptions, w2.ouverture_approx, w2.ouverture_heure], 'sans date d\'ouverture : ni mois seul ni heure rangés'));
    await o.ctx.close();

    // Dossard le jour même : l'heure décide (20 octobre 2026, 10 h).
    const jour = JSON.parse(JSON.stringify(db));
    jour.courses.find(c => c.id === id(10)).ouverture_inscriptions = '2026-10-20'; jour.courses.find(c => c.id === id(10)).ouverture_heure = '14:00:00';
    jour.courses.find(c => c.id === id(11)).date = '2027-05-01'; jour.courses.find(c => c.id === id(11)).ouverture_inscriptions = '2026-10-20'; jour.courses.find(c => c.id === id(11)).ouverture_approx = false; jour.courses.find(c => c.id === id(11)).ouverture_heure = '08:00:00';
    o = await neuve(1200, PAGE, jour);
    k = await cartes(o.p);
    pb.push(egal(['Inscription | Ouvre le 20 oct. 2026 à 14 h', 'Inscription | Inscription ouverte'], [k.find(x => x.nom === 'Marathon de la Baie').lignes.slice(-1)[0], k.find(x => x.nom === 'Ultra des Lacs').lignes.slice(-1)[0]], 'ouverture le jour même : avant l\'heure « Ouvre le… », après « Inscription ouverte »'));
    await vue(o.p, 'ouvertes');
    pb.push(egal(['Ultra des Lacs', 'Ultra du Plateau · Le 55'], (await cartes(o.p)).map(x => x.nom), 'Inscriptions ouvertes : l\'heure d\'ouverture atteinte le jour même compte, pas avant ; par date de course'));
    await o.ctx.close();

    // Ordinateur : trois cartes côte à côte, de la même hauteur dans une rangée ; le compteur et le rôle comme dans Saison.
    o = await neuve(1200);
    pb.push(egal([3, 1, true, true, 'Confirmée · Préparatoire'], await o.p.evaluate(() => { const c = [...document.querySelectorAll('.cs-carte')].map(x => [x, x.getBoundingClientRect()]), rang = c.filter(x => Math.abs(x[1].top - c[0][1].top) < 2);
      const r = s => c[0][0].querySelector(s).getBoundingClientRect();
      return [rang.length, new Set(rang.map(x => Math.round(x[1].height))).size, Math.abs(r('.ob-role').top - r('.ob-cpt').top) <= 2, r('.ob-date').top >= r('.ob-cpt').bottom, c[0][0].querySelector('.ob-role').textContent.replace(/\u00a0/g, ' ')]; }), 'ordinateur : trois cartes par rangée, de la même hauteur ; le compteur en haut à droite, la date dessous'));
    await o.ctx.close();

    // Téléphone : rien ne dépasse, les vues défilent, statut et date sur une ligne.
    o = await neuve(390, PAGE, db, {});
    pb.push(egal({ deborde: false, surLaPage: true }, await o.p.evaluate(() => ({ deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      surLaPage: !!document.querySelector('[data-cs="filtres"]') })), 'téléphone : rien ne dépasse, bouton Filtres présent'));
    pb.push(egal([true, true, false], await o.p.evaluate(() => { const c = document.querySelector('.cs-carte'), r = x => c.querySelector(x).getBoundingClientRect(), n = [...document.querySelectorAll('.cs-carte .ob-nom')];
      return [Math.abs(r('.ob-role').top - r('.ob-cpt').top) <= 2, r('.ob-nom').top >= r('.ob-date').bottom, n.some(x => x.scrollHeight > x.clientHeight + 1)]; }), 'téléphone : statut et compteur sur la même ligne, la date et le nom entier dessous'));
    pb.push(egal(1, await o.p.evaluate(() => new Set([...document.querySelectorAll('.cs-carte')].map(c => c.getBoundingClientRect().left)).size), 'téléphone : une seule colonne'));
    await affiche(o.p, 'tableau');
    pb.push(egal(false, await o.p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'téléphone, tableau : rien ne dépasse de la page (le tableau défile dans son cadre)'));
    // Audit n° 2, lot 5 : la date et le nom (sa distance dessous) d'abord ; le nom reste en place quand le reste glisse ; l'indice commun au bord droit.
    await o.p.waitForTimeout(200);
    const glisse = x => o.p.evaluate(x => { const s = document.querySelector('.cs-tableau .table-scroll'); s.scrollLeft = x; const c = s.getBoundingClientRect(), r = q => s.querySelector('.cs-ligne ' + q).getBoundingClientRect();
      return { nom: Math.round(r('.is-nom').left - c.left), entier: r('.mrt-nom').right <= c.right, inscription: r('.cs-ins > *').right <= c.right + 1 }; }, x);
    pb.push(egal(['Date', 'Événement', 'Inscription', 'Lieu'], await o.p.evaluate(() => [...document.querySelectorAll('.cs-tableau thead th')].map(x => x.textContent)), 'téléphone, tableau : Date, Événement, Inscription, Lieu'));
    pb.push(egal(['15 nov.2026', '24 km · 650 m D+', true], await o.p.evaluate(() => { const l = document.querySelector('.cs-ligne'), n = x => x.textContent.replace(/[\u00a0\u202f]/g, ' '); return [n(l.children[0]), n(l.querySelector('.is-nom .mrt-sous')), !document.querySelector('.cs-tableau .mrt-suite').hidden]; }), 'téléphone, tableau : l\'année sous le jour, la distance sous le nom, l\'indice au bord droit'));
    const avant = await glisse(0), apres = await glisse(999);
    pb.push(egal([true, true, true, 0, true], [avant.nom > 30, avant.entier, avant.inscription, apres.nom, apres.entier], 'téléphone, tableau : le nom entier et l\'inscription en vue ; en glissant, le nom reste au bord gauche'));
    pb.push(egal([], o.erreurs, 'téléphone : erreurs JavaScript'));
    await o.ctx.close();

    // Ma saison : la vue Saison d'office (feuille de route, pastilles et « + Course » seuls) ; Toutes cache la feuille de route et reprend
    // le dernier affichage ; « + Course » ne bouge pas d'une vue à l'autre, sur téléphone comme sur ordinateur.
    const CHOISIE = '[data-vue][aria-pressed="true"]';
    for (const l of [375, 1200]) {
      o = await neuve(l, 'objectif.html');
      const place = () => o.p.evaluate(() => ['[data-vue="saison"]', '[data-vue="toutes"]', '[data-cs="ajouter"]'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top + scrollY)]; }));
      const p1 = await place(); await o.p.click('[data-vue="toutes"]'); const p2 = await place(); await o.p.click('[data-mode="tableau"]'); const p3 = await place();
      pb.push(egal([p1, p1], [p2, p3], l + ' px : la première ligne ne bouge pas de Saison à Toutes, cartes ou tableau'));
      await o.p.click('[data-vue="saison"]'); await o.p.click('[data-vue="toutes"]');
      pb.push(egal(1, await o.p.locator('.cs-tableau').count(), l + ' px : Toutes reprend le tableau, dernier affichage choisi'));
      await o.ctx.close();
    }
    o = await neuve(1200, 'objectif.html');
    const saison = () => o.p.evaluate(sel => ({ vue: document.querySelector(sel).textContent.trim(), feuille: !document.getElementById('feuille-de-route').hidden,
      etapes: document.querySelectorAll('.ob-et').length > 0, outils: document.querySelectorAll('.cs-outils button, .ob-haut').length,
      ajout: document.querySelectorAll('.cs-barre [data-cs="ajouter"]').length, cartes: document.querySelectorAll('.cs-carte').length }), CHOISIE);
    pb.push(egal({ vue: 'Saison', feuille: true, etapes: true, outils: 0, ajout: 1, cartes: 0 }, await saison(), 'Ma saison : vue Saison d\'office, la feuille de route, les pastilles et « + Course » seuls'));
    await o.p.click('[data-vue="toutes"]');
    const vt = await saison();
    pb.push(egal(['Toutes', false, 2, true], [vt.vue, vt.feuille, vt.outils, vt.cartes > 0], 'Ma saison, Toutes : les cartes, Filtres et la bascule ; la feuille de route cachée'));
    pb.push(egal([], o.erreurs, 'Ma saison : erreurs JavaScript'));
    await o.ctx.close();
    o = await neuve(1200, 'courses-a-surveiller.html?vue=courue');
    await o.p.waitForURL(/objectif\.html\?vue=courue/); await o.p.waitForSelector('.cs-passee');
    pb.push(egal([7, 'Toutes'], [await total(o.p), (await o.p.textContent(CHOISIE)).trim()], 'ancienne adresse Les courses : Ma saison, Toutes, préfiltrée sur Courue'));
    await o.ctx.close();
    // Repérées dont la date est passée : après ce qui est à venir, mêlées aux courues, sans inscription ni « Ouvertes » ; un mois seul en cours n'est pas passé.
    const vieux = JSON.parse(JSON.stringify(db)), rep = (n, x) => vieux.courses.push(Object.assign({}, base, { id: id(n), lien: null, lieu: null, ouverture_inscriptions: '2026-01-01' }, x));
    rep(20, { course: 'Trail Passé', date: '2026-10-19' }); rep(21, { course: 'Trail du Mois', date: '2026-10-01', date_approx: true });
    o = await neuve(1200, PAGE, vieux);
    const pv = await passees(o.p);
    pb.push(egal(['Trail du Mois', 'Trail Passé', 'Repérée', 8], [(await cartes(o.p))[0].nom, pv[0].nom, pv[0].temps, pv.length], 'repérée passée : dans « Courses passées », « Repérée » à la place du temps ; mois en cours : encore à venir'));
    await vue(o.p, 'ouvertes');
    pb.push(egal(false, (await cartes(o.p)).some(x => x.nom === 'Trail Passé'), 'repérée passée : jamais dans Ouvertes'));
    await o.p.click('[data-cs="ajouter"]'); await o.p.waitForSelector('.fc-fiche');
    pb.push(egal(['https://www.finishers.com/', '_blank', true], await o.p.evaluate(() => { const a = document.querySelector('.fc-remplir .fc-finishers'); return [a.getAttribute('href'), a.target, a.classList.contains('mrt-lien')]; }), 'fiche « + Course » : le lien « Chercher sur Finishers »'));
    pb.push(egal([], o.erreurs, 'repérées passées : erreurs JavaScript'));
    await o.ctx.close();
    // Adresse : ?vue=courue ouvre la vue demandée ; site partagé : lecture seule, pas de bouton d'ajout.
    o = await neuve(1200, 'objectif.html?vue=courue');
    pb.push(egal([7, 'Filtres · 1 actif'], [await total(o.p), await o.p.getAttribute('[data-cs="filtres"]', 'aria-label')], '?vue=courue : préfiltre sur Courue (7 courses)'));
    await o.ctx.close();
    const autre = '00000000-0000-0000-0000-00000000000b';
    const partage = JSON.parse(JSON.stringify(db));
    partage.courses = partage.courses.map(c => Object.assign({}, c, { utilisateur: autre }));
    partage.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
    partage.preferences.push({ utilisateur: autre, theme: 'vert-rose', course_cap: null, modules: null, palmares_groupe: false });
    o = await neuve(1200, PAGE, partage, { 'mrt-vue': autre });
    pb.push(egal([0, 18], [await o.p.locator('[data-cs="ajouter"]').count(), await total(o.p)], 'site partagé : lecture seule, sans ajout'));
    await vue(o.p, 'surveiller');
    await o.p.locator('.cs-carte').nth(0).click(); await o.p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal(['Marathon de la Baie', 0], [await t(o.p, '.pc-titre'), await o.p.locator('.fc-fiche').count()], 'site partagé : toucher une carte ouvre la page de la course, pas la fiche'));
    await o.ctx.close();
    return pb;
  },

  // Audit n° 2, lot 5 (design, § 1) : au téléphone, une liste de courses montre d'emblée la date, le nom entier et le résultat ; le reste
  // glisse, le nom reste en place. Pied du panneau de filtres toujours en vue ; une course au mois seul est à venir jusqu'à la fin du mois.
  async saisonPalmares(nav, db0) {
    const { db, id } = jeuObjectif(db0), pb = [], txt = "x => x.textContent.replace(/[\\u00a0\\u202f]/g, ' ').replace(/\\s+/g, ' ').trim()";
    const long = db.courses.find(c => c.etat === 'courue'); long.course = 'Trail de la Vallée des Merveilles et des Lacs d\'Altitude'; long.parcours = 'Le Petit Tour (boucle nord, départ différé)';
    for (const l of [360, 390]) {
      const o = await ouvrir(nav, 'palmares.html', l, db, {}, { hauteur: 800 }); await o.p.waitForTimeout(200);
      const vu = x => o.p.evaluate(([x, f]) => { const tx = eval(f), s = document.querySelector('.pv2-card .table-scroll'); s.scrollLeft = x; const c = s.getBoundingClientRect(), L = [...s.querySelectorAll('tbody tr[data-id]')], r = e => e.getBoundingClientRect();
        return { colonnes: [...s.querySelectorAll('thead th')].slice(0, 4).map(tx), noms: L.every(k => { const n = k.querySelector('.is-nom'), b = r(n); return b.left >= c.left - 1 && r(n.querySelector('.mrt-nom')).right <= c.right + 1 && n.querySelector('.mrt-nom').scrollWidth <= n.querySelector('.mrt-nom').clientWidth + 1; }),
          temps: L.every(k => r(k.querySelector('.pv2-temps')).right <= c.right + 1), distance: L.filter(k => / km/.test((k.querySelector('.is-nom .mrt-sous') || {}).textContent || '')).length > 0, allure: L.filter(k => /\/km/.test((k.querySelector('.pv2-temps .mrt-sous') || {}).textContent || '')).length > 0,
          annee: tx(L[0].querySelector('.mrt-sous')), deborde: document.documentElement.scrollWidth > innerWidth }; }, [x, txt]);
      const a = await vu(0), b = await vu(999);
      pb.push(egal([['Date', 'Course', 'Temps', 'Type'], true, true, true, true, '2026', false], [a.colonnes, a.noms, a.temps, a.distance, a.allure, a.annee, a.deborde], l + ' px, Mon palmarès : la date, le nom entier avec sa distance et le temps avec son allure, sans glisser'));
      pb.push(egal(true, b.noms, l + ' px, Mon palmarès : en glissant, le nom reste en place'));
      // Panneau plus haut que l'écran : son pied reste en vue ; « Voir 7 courses » le ferme et ramène au début de la liste.
      await vu(0); await o.p.click('.pv2-btn'); await o.p.waitForFunction(() => !document.querySelector('.pv2-panel:not(.pv2-cols)').__deroule);
      const pied = () => o.p.evaluate(() => { const v = document.querySelector('[data-act="voir"]').getBoundingClientRect(); return v.top > 0 && v.bottom <= innerHeight; });
      const p0 = await pied(); await o.p.evaluate(() => scrollTo(0, 300)); const p1 = await pied();
      pb.push(egal([true, true, true], [p0, p1, await o.p.evaluate(() => document.querySelector('.pv2-panel:not(.pv2-cols)').offsetHeight > innerHeight)], l + ' px : le pied du panneau, toujours en vue'));
      await o.p.click('[data-act="voir"]'); await o.p.waitForFunction(() => document.querySelector('.pv2-panel:not(.pv2-cols)').hidden);
      pb.push(egal(true, await o.p.evaluate(() => { const t = document.querySelector('.pv2-table').getBoundingClientRect().top; return t > 0 && t < innerHeight; }), l + ' px : « Voir 7 courses » ferme le panneau, la liste est en vue'));
      const medailles = await o.p.evaluate(() => [...document.querySelectorAll('.pv2-rec')].map(x => x.closest('tr').dataset.id).sort());
      pb.push(egal([], o.erreurs, l + ' px, Mon palmarès : erreurs JavaScript')); await o.ctx.close();
      // Ma saison, courses passées : mêmes courses en 🥇 ; rien ne dépasse, le nom long entier.
      const s = await ouvrir(nav, 'objectif.html?vue=toutes', l, db); await s.p.waitForSelector('.cs-passees'); await s.p.click('.cs-passees summary'); await s.p.waitForTimeout(350);
      pb.push(egal([medailles, false, true], await s.p.evaluate(() => [[...document.querySelectorAll('.cs-passee [role="img"]')].map(x => x.closest('a').dataset.id).sort(), document.documentElement.scrollWidth > innerWidth,
        [...document.querySelectorAll('.cs-passee')].every(k => k.scrollWidth <= k.clientWidth + 1 && k.querySelector('.cs-passee-lib').getBoundingClientRect().right <= k.querySelector('.cs-passee-temps').getBoundingClientRect().left)]), l + ' px, courses passées : les records du Palmarès, noms entiers, rien ne dépasse'));
      pb.push(egal([], s.erreurs, l + ' px, Ma saison : erreurs JavaScript')); await s.ctx.close();
    }
    // Course confirmée connue au mois seulement (octobre 2026, on est le 20) : « Ce mois-ci » ; ni « Course courue », ni « Saisis ton résultat ».
    const m = JSON.parse(JSON.stringify(db)), c = m.courses.find(x => x.id === id(1) || (x.etat === 'a_venir' && x.statut === 'confirmee')); Object.assign(c, { date: '2026-10-01', date_approx: true, heure: null, statut: 'confirmee', etat: 'a_venir' });
    let o = await ouvrir(nav, 'objectif.html', 390, m); await o.p.waitForSelector('.ob-carte');
    pb.push(egal(['Ce mois-ci', 'octobre 2026'], await o.p.evaluate(i => { const k = document.querySelector('.ob-carte[data-id="' + i + '"]'), tx = q => k.querySelector(q).textContent.replace(/\u00a0/g, ' ').trim(); return [tx('.ob-cpt'), tx('.ob-date').toLowerCase()]; }, c.id), 'mois seul, mois en cours : « Ce mois-ci » sur la carte'));
    await o.p.click('.ob-carte[data-id="' + c.id + '"] .ob-nom a'); await o.p.waitForSelector('.mc-panneau .pc-titre');
    pb.push(egal([true, false], await o.p.evaluate(() => { const x = document.querySelector('.mc-panneau').textContent; return [/Ce mois-ci/.test(x), /Course courue|la course a eu lieu/.test(x)]; }), 'mois seul, mois en cours : la page de la course'));
    await o.ctx.close();
    o = await ouvrir(nav, 'index.html', 390, m); await o.p.waitForSelector('.ac-bloc');
    pb.push(egal(false, /Saisir ton résultat/.test(await o.p.textContent('body')), 'mois seul, mois en cours : pas de « Saisir ton résultat » à l\'accueil'));
    await o.ctx.close();
    return pb;
  },
};
