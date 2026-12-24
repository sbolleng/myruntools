// Contrôles du banc d'essai (voir ../essais.js) : un groupe par fonction, tiré du jeu d'essai de la spécification.
const { chromium, fs, path, RACINE, PROJET, AUJOURDHUI, LIB, CAPTURES, TUILE, GPX, boucle, GPX_DEUX, GPX_SEGMENTS, SEULS, LARGEURS, reglagesSite, SANS_CAPTCHA, simulerBase, ouvrir, reglage, sansSaut, PARIS, dateTrois, jeuObjectif, ouvrirBloc, repondre, surDialogue, toucher, navigateur, pause, sansInsecable, egal, DOSSIER } = require('../commun');

module.exports = {
  // Spécification générale, en-tête : contenu, profil de la saison et disposition (§ 4 ; jeu d'essai, 12 déc. 2026).
  async enTete(nav, db0) {
    const pb = [];
    const lire = p => p.evaluate(() => {
      const q = s => document.querySelector(s), box = s => q(s).getBoundingClientRect(), vu = e => !!e && !!e.offsetParent;
      const pf = q('.mrt-profil'), nav = q('.mrt-nav');
      const labs = [...document.querySelectorAll('.mrt-pf-lab')];
      const visible = e => vu(e) && getComputedStyle(e).visibility !== 'hidden';
      return {
        titre: q('h1 em').textContent,
        stats: [...document.querySelectorAll('.mrt-stat')].filter(vu).map(s => s.querySelector('.mrt-stat-val').innerText.replace(/[\u00a0\u202f]/g, ' ') + ' | ' + s.querySelector('.mrt-stat-label').textContent),
        jours: labs.map(l => l.querySelector('b')).filter(Boolean).map(b => b.textContent.replace(/[\u00a0\u202f]/g, ' ')),
        noms: labs.map(l => l.querySelector(':scope > span')).filter(visible).map(e => e.textContent.replace(/[\u00a0\u202f]/g, ' ')),
        ancres: [...document.querySelectorAll('.mrt-pf-mk')].length,
        drapeau: q('.mrt-pf-drapeau') ? Math.round(parseFloat(q('.mrt-pf-drapeau').style.left) * 100) / 100 : null,
        avatar: q('.mrt-pf-avatar') ? Math.round(parseFloat(q('.mrt-pf-avatar').style.left) * 100) / 100 : null,
        aria: pf ? pf.getAttribute('aria-label').replace(/[\u00a0\u202f]/g, ' ') : null,
        lien: pf ? pf.getAttribute('href') : null,
        chrono: document.querySelectorAll('.mrt-header .mrt-hms, .mrt-header .mrt-days, .mrt-header .mrt-next').length,
        profilPleineLargeur: pf ? Math.round(box('.mrt-profil').left) === 0 && Math.round(box('.mrt-profil').right) === innerWidth : false,
        profilToucheMenu: pf ? Math.round(nav.getBoundingClientRect().top - box('.mrt-profil').bottom) : null,
        marque: vu(q('.mrt-header .mrt-brand')), marqueVsTitre: vu(q('.mrt-header .mrt-brand')) ? Math.round(box('.mrt-brand').top - box('h1').top) : null,
        ajoutEnTete: !!q('.mrt-header .ac-barre'),
        ajoutAvantAujourdhui: vu(q('.ac-barre')) && q('.ac-aujourdhui') ? box('.ac-barre').top > nav.getBoundingClientRect().bottom && box('.ac-barre').bottom < box('.ac-aujourdhui').top && Math.abs(box('.ac-barre').right - box('.ac-aujourdhui').right) < 2 : null,
        onglets: [...document.querySelectorAll('.mrt-tab')].filter(vu).length,
        menuTel: vu(q('.mrt-nav-menu')) && vu(q('.mrt-nav .mrt-gear')),
        debordement: document.documentElement.scrollWidth > innerWidth
      };
    });
    // Courses Confirmées à venir avant le cap (le 20 oct. 2026), dans le profil ; les options n'y sont jamais.
    const aVenir = db0.courses.filter(c => c.statut === 'confirmee' && c.etat === 'a_venir' && c.date >= '2026-10-20' && c.course !== 'Trail des Crêtes').length;
    for (const [nom, w] of Object.entries(LARGEURS)) {
      const { p, ctx, erreurs } = await ouvrir(nav, 'index.html', w, db0);
      const r = await lire(p);
      const tel = w <= 600;
      pb.push(
        egal('Trail des Crêtes', r.titre, nom + ', titre'),
        egal(tel ? ['60 km | Distance', '3 500 m | D+', 'août 2029 | Date', 'Finisher | Objectif'] : ['60 km / 3 500 m D+ | Distance', 'août 2029 | Date', 'Finisher | Objectif'], r.stats, nom + ', indicateurs (plus de D\'ici là)'),
        egal({ jours: ['25 j', '1 015 j'], noms: tel ? [] : ['Trail du Lac · 15 nov.', 'Trail des Crêtes · août 2029'], ancres: aVenir, drapeau: 93, avatar: 2.67, chrono: 0, lien: 'objectif.html' },
          { jours: r.jours, noms: r.noms.filter(n => /Lac|Crêtes/.test(n)), ancres: r.ancres, drapeau: r.drapeau, avatar: r.avatar, chrono: r.chrono, lien: r.lien },
          nom + ', profil de la saison : « 25 j » sur le Trail du Lac (minuit, heure inconnue), « 1 015 j » près du drapeau (à 93 %), l\'avatar à aujourd\'hui (bord gauche au 20 sept.), un anneau par course confirmée, noms sur ordinateur seulement, aucun chrono, vers Ma saison'),
        egal([true, true], [/^Ma saison : Trail du Lac dans 25 jours, /.test(r.aria || ''), /, Trail des Crêtes dans 1 015 jours\.$/.test(r.aria || '')], nom + ', profil lu par un lecteur d\'écran : « Ma saison : Trail du Lac dans 25 jours, … Trail des Crêtes dans 1 015 jours. »'),
        egal({ pleine: true, touche: 0 }, { pleine: r.profilPleineLargeur, touche: r.profilToucheMenu }, nom + ', profil d\'un bord à l\'autre, il touche le menu'),
        ...(tel ? [egal({ marque: false, onglets: 0, menuTel: true, ajout: false }, { marque: r.marque, onglets: r.onglets, menuTel: r.menuTel, ajout: r.ajoutEnTete }, nom + ', ni nom ni engrenage dans l\'en-tête ; le bouton du menu et l\'engrenage sous le profil ; aucune rangée d\'onglets')]
                : [egal({ marqueVsTitre: 0, ajoutEnTete: false, ajoutAvantAujourdhui: true, menuTel: false }, { marqueVsTitre: r.marqueVsTitre, ajoutEnTete: r.ajoutEnTete, ajoutAvantAujourdhui: r.ajoutAvantAujourdhui, menuTel: r.menuTel }, nom + ', MyRunTools à la hauteur de « Cap sur » ; barre d\'ajout hors de l\'en-tête, en tête du contenu, sous le menu, avant Aujourd\'hui, alignée à droite')]),
        egal(false, r.debordement, nom + ', débordement horizontal'),
        egal([], erreurs, nom + ', erreurs JavaScript'));
      if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'en-tete-' + nom + '.png'), clip: { x: 0, y: 0, width: w, height: await p.evaluate(() => document.querySelector('.mrt-nav').getBoundingClientRect().bottom + 10) } });
      await ctx.close();
    }
    // Le jour de la prochaine course : « Aujourd'hui » au-dessus de son sommet.
    {
      const o = await ouvrir(nav, 'index.html', 1200, db0, {}, { maintenant: new Date('2026-11-15T08:00:00+01:00') });
      pb.push(egal('Aujourd\'hui', (await lire(o.p)).jours[0], 'le 15 nov. : « Aujourd\'hui » au-dessus du Trail du Lac (heure inconnue : toute la journée)'));
      await o.ctx.close();
    }
    // Départ connu (9 h) : « Demain » la veille au soir, « Aujourd'hui » tout le jour même, départ donné ou non (audit n° 2, lot 3).
    {
      const neuf = JSON.parse(JSON.stringify(db0));
      neuf.courses.find(c => c.course === 'Trail du Lac').heure = '09:00:00';
      const vu = [];
      for (const t of ['2026-11-14T20:00:00+01:00', '2026-11-15T08:00:00+01:00', '2026-11-15T09:30:00+01:00']) {
        const o = await ouvrir(nav, 'index.html', 1200, neuf, {}, { fuseau: 'Europe/Paris', maintenant: new Date(t) });
        vu.push((await lire(o.p)).jours[0]);
        await o.ctx.close();
      }
      pb.push(egal(['Demain', 'Aujourd\'hui', 'Aujourd\'hui'], vu, 'départ à 9 h : « Demain » la veille à 20 h, « Aujourd\'hui » à 8 h et encore à 9 h 30 : on court'));
    }
    // Sans D+ : la distance seule, pas d'indicateur D+ sur téléphone ; date connue au jour près (30 août 2029), départ à 5 h : « 1 044 j » (jusqu'à l'heure de départ, comme les cartes).
    const sansDplus = JSON.parse(JSON.stringify(db0));
    Object.assign(sansDplus.courses.find(c => c.course === 'Trail des Crêtes'), { dplus: null, distance: 42.195, date: '2029-08-30', date_approx: false, heure: '05:00:00' });
    for (const w of [1200, 390]) {
      const { p, ctx } = await ouvrir(nav, 'index.html', w, sansDplus);
      const r = await lire(p);
      pb.push(egal([['42,195 km | Distance', '30 août 2029 | Date', 'Finisher | Objectif'], '1 044 j'], [r.stats, r.jours[1]], w + ' px, sans D+ : la distance seule ; date au jour près, départ à 5 h : « 1 044 j »'));
      await ctx.close();
    }
    // Aucune course avant l'objectif : le profil n'a que le sommet du cap.
    {
      const seul = JSON.parse(JSON.stringify(db0));
      seul.courses = seul.courses.filter(c => c.course === 'Trail des Crêtes' || c.etat === 'courue');
      const { p, ctx } = await ouvrir(nav, 'index.html', 1200, seul);
      const r = await lire(p);
      pb.push(egal([0, ['1 015 j'], true], [r.ancres, r.jours, r.drapeau === 93], 'aucune course avant l\'objectif : le sommet du cap seul'));
      await ctx.close();
    }
    // Le grand en-tête sur la page de démarrage (par défaut l'Accueil) ; ailleurs une barre fine : « Cap sur … » (vers l'Accueil) et l'engrenage.
    for (const [page, entete] of [['index.html', true], ['objectif.html', false], ['palmares.html', false], ['calendrier.html', false], ['profil.html#reglages', false], ['course.html?id=00000000-0000-0000-0001-000000000020', false]]) {
      const o = await ouvrir(nav, page, 390, db0);
      // Téléphone : la barre fine se fond dans la barre du menu (le nom de la page, « Cap sur … », la pastille) ; l'engrenage n'est plus dans l'en-tête.
      pb.push(egal({ entete, barre: entete ? null : 'Cap sur Trail des Crêtes', engrenage: true, actif: page === 'profil.html#reglages', dansLeMenu: true }, await o.p.evaluate(() => {
        const vu = e => !!e && !!e.offsetParent, g = [...document.querySelectorAll('.mrt-gear')].find(vu), b = [...document.querySelectorAll('.mrt-barre-cap')].find(vu);
        return { entete: !!document.querySelector('.mrt-header'), barre: b ? b.textContent : null, engrenage: !!g && g.getAttribute('href').endsWith('profil.html') && g.classList.contains('mrt-moi'),
          actif: !!g && g.classList.contains('is-on'), dansLeMenu: !!g && !!g.closest('.mrt-nav') && (!b || !!b.closest('.mrt-nav')) };
      }), page.replace(/\?.*/, '') + ' : en-tête, barre fine et engrenage, dans la barre du menu sur téléphone'));
      await o.ctx.close();
    }
    return pb;
  },

  // La page dit son nom (design, § 1 ; audit n° 2, C01) : sur téléphone, le bouton du menu porte le nom de la page ouverte, en entier, sur une ligne ;
  // « Cap sur … » se coupe à sa place ; compte neuf compris.
  async nomPage(nav, db0) {
    const pb = [], long = JSON.parse(JSON.stringify(db0));
    long.preferences[0].modules = ['Préparation', 'Nutrition', 'Stats'];
    const cap = long.courses.find(c => c.course === 'Trail des Crêtes'); cap.course = 'Grand Trail des Crêtes et des Volcans d\'Auvergne'; cap.parcours = null;
    const neuf = JSON.parse(JSON.stringify(db0)); neuf.courses = [];
    const lire = q => q.evaluate(() => {
      const b = document.querySelector('.mrt-nav-menu'), c = document.querySelector('.mrt-nav-tel .mrt-barre-cap'), g = document.querySelector('.mrt-nav-tel .mrt-gear').getBoundingClientRect(), r = b.getBoundingClientRect();
      return { nom: b.textContent.trim(), lu: b.getAttribute('aria-label'), chevron: b.querySelectorAll('.mrt-ico-bas').length, icones: b.querySelectorAll('svg').length, coupe: b.scrollWidth > b.clientWidth + 1 || r.height > 40,
        cap: !c || (c.getBoundingClientRect().width > 90 && c.getBoundingClientRect().left >= r.right && c.getBoundingClientRect().right <= g.left), deborde: document.documentElement.scrollWidth > innerWidth };
    });
    const PAGES = [['index.html', 'En un coup d\'œil'], ['objectif.html', 'Ma saison'], ['course.html?id=00000000-0000-0000-0001-000000000020', 'Ma saison'], ['calendrier.html', 'Mon calendrier'], ['preparation.html', 'Mon plan'], ['nutrition.html', 'Ma nutrition'],
      ['palmares.html', 'Mon palmarès'], ['stats.html', 'Mes stats'], ['profil.html', 'Mon profil'], ['guide.html', 'Guide']];
    for (const w of [390, 360]) for (const [page, nom] of PAGES) {
      const o = await ouvrir(nav, page, w, long, {}, PARIS);
      pb.push(egal({ nom, lu: nom + ', ouvrir le menu', chevron: 0, icones: 1, coupe: false, cap: true, deborde: false }, await lire(o.p), page.replace(/\?.*/, '') + ' à ' + w + ' px : le bouton du menu dit « ' + nom + ' »'));
      await o.ctx.close();
    }
    const o = await ouvrir(nav, 'objectif.html', 390, neuf, {}, PARIS);
    pb.push(egal(['Ma saison', true], [(await lire(o.p)).nom, /^Bienvenue/.test(await o.p.textContent('.mrt-nav-tel .mrt-barre-cap'))], 'compte neuf : « Ma saison », puis « Bienvenue »'));
    await o.ctx.close();
    return pb;
  },

  // Préférences : thème, menu, cap, lecture seule (module-preferences-specification.md).
  // Accueil, page de démarrage et passage entre le grand en-tête et la barre fine (spécification générale, § 6).
  // Premiers pas d'un compte neuf (spécification générale, § 5 bis) : en-tête « Bienvenue », blocs sans course masqués,
  // profil express (une question après l'autre), fiche d'ajout d'une course ; le bloc disparaît quand les deux étapes sont faites.
  async premiers(nav, db0) {
    const pb = [];
    const neuf = () => {
      const d = JSON.parse(JSON.stringify(db0)), moi = d.profils[0];
      d.profils = [{ id: moi.id, prenom: 'Essai', nom: 'Fictif', sexe: null, naissance: null, poids: null, taille: null, activite: null }];
      d.preferences = [{ utilisateur: moi.id, theme: null, modules: null, course_cap: null, palmares_colonnes: null, palmares_groupe: true, page_demarrage: null, accueil_blocs: null }];
      d.courses = []; d.courses_circuits = []; d.profil_entrainement = []; d.ecritures = [];
      return d;
    };
    const blocs = p => p.evaluate(() => [...document.querySelectorAll('.ac-bloc')].map(b => b.dataset.bloc));
    const pas = p => p.evaluate(() => [...document.querySelectorAll('.ac-pas')].map(l => l.dataset.pas + (l.classList.contains('is-fait') ? ' fait' : ' ' + l.querySelector('button, a').textContent)));
    const titreFeuille = p => p.evaluate(() => document.getElementById('ps-titre').textContent);
    // Compte neuf : « Bienvenue, prénom », sans indicateurs ni compte à rebours ; Premiers pas en tête ; pas de bloc qui montre une course.
    let d = neuf();
    let { p, ctx, erreurs } = await ouvrir(nav, 'index.html', 390, d, {}, PARIS);
    await p.waitForSelector('.ac-premiers');
    pb.push(egal({ titre: 'Bienvenue,Essai', phrase: 'Ajoute une course pour fixer ton cap.', stats: 0, compte: 0, blocs: ['premiers'], pas: ['profil Compléter', 'course Course', 'strava Connecter Strava'] },
      { titre: await p.textContent('.mrt-header h1'), phrase: await p.textContent('.mrt-bienvenue'), stats: await p.locator('.mrt-stats').count(), compte: await p.locator('.mrt-profil').count() + (await p.locator('.mrt-header .mrt-bar').count() ? 0 : 1), blocs: await blocs(p), pas: await pas(p) },
      'compte neuf : « Bienvenue, prénom », les Premiers pas seuls'));
    // Profil express : quatre questions, l'une après l'autre ; enregistrées, la feuille se ferme et l'étape est cochée
    // (le repère d'allure se demande dans le parcours de Mon plan depuis le 17 nov. 2026).
    await p.click('[data-premier="profil"]');
    await p.waitForSelector('.ps-profil');
    const titres = [await titreFeuille(p)];
    await p.click('.ps-choix[data-val="femme"]');
    await p.waitForFunction(() => /2 sur 4/.test(document.getElementById('ps-titre').textContent)); titres.push(await titreFeuille(p));
    pb.push(egal([3, 0], await p.evaluate(() => [document.querySelectorAll('.ps-valeur .mrt-date3 .mrt-champ').length, document.querySelectorAll('.ps-valeur [type="date"]').length]), 'profil express : date de naissance en trois champs (Jour, Mois, Année), sans calendrier'));
    pb.push(egal(['Continuer', 'flex-end'], await p.evaluate(() => { const b = document.querySelector('.ps-valeur button[type="submit"]'); const r = b.getBoundingClientRect(), pr = b.parentElement.getBoundingClientRect(); return [b.textContent, Math.abs(pr.right - r.right) <= 1 ? 'flex-end' : 'ailleurs']; }), 'profil express : « Continuer » en bas à droite (pas « Enregistrer »)'));
    await dateTrois(p, '.ps-valeur', 'valeur', '1990-05-12'); await p.click('.ps-valeur button[type="submit"]');
    await p.waitForFunction(() => /3 sur 4/.test(document.getElementById('ps-titre').textContent)); titres.push(await titreFeuille(p));
    await p.fill('.ps-valeur [name="valeur"]', '62'); await p.click('.ps-valeur button[type="submit"]');
    await p.waitForFunction(() => /4 sur 4/.test(document.getElementById('ps-titre').textContent)); titres.push(await titreFeuille(p));
    const retour = await p.locator('.ps-profil [data-q="liste"]').count();
    await p.fill('.ps-valeur [name="valeur"]', '168'); await p.click('.ps-valeur button[type="submit"]');
    await p.waitForFunction(() => !document.querySelector('.ps-profil'));
    pb.push(egal([['Sexe · 1 sur 4', 'Date de naissance · 2 sur 4', 'Poids · 3 sur 4', 'Taille · 4 sur 4'], 0, ['profil fait', 'course Course', 'strava Connecter Strava']],
      [titres, retour, await pas(p)], 'profil express : quatre questions dans l\'ordre, sans retour à la liste ; la feuille se ferme, l\'étape est cochée'));
    const ecr = d.ecritures.filter(x => ['profils', 'profil_entrainement'].includes(x.table)).map(x => x.table + ' ' + Object.keys(x.corps || {}).filter(k => !['maj', 'utilisateur', 'id'].includes(k)).join(','));
    pb.push(egal(['profils sexe', 'profils naissance', 'profils poids', 'profils taille'], ecr, 'profil express : chaque réponse enregistrée à sa place'));
    // Ma première course : la fiche d'ajout s'ouvre.
    await p.click('[data-premier="course"]');
    await p.waitForSelector('.fc-barre');
    pb.push(egal(true, await p.locator('.fc-barre').isVisible(), 'ma première course : la fiche d\'ajout s\'ouvre'));
    pb.push(egal([], erreurs, 'Premiers pas, erreurs JavaScript'));
    await ctx.close();
    // Essai réel du 13 nov. : prénom vide, sexe seul connu ; « Compléter » s'ouvre, enchaîne, se rouvre après la croix.
    d = neuf(); Object.assign(d.profils[0], { prenom: '', nom: '', sexe: 'homme' });
    ({ p, ctx, erreurs } = await ouvrir(nav, 'index.html', 1200, d, {}, PARIS));
    await p.click('[data-premier="profil"]'); await p.waitForSelector('.ps-profil');
    const reel1 = await titreFeuille(p);
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'premiers-naissance.png') });
    await dateTrois(p, '.ps-valeur', 'valeur', '1980-01-02'); await p.click('.ps-valeur button[type="submit"]');
    await p.waitForFunction(() => /3 sur 4/.test(document.getElementById('ps-titre').textContent));
    await p.click('.ps-profil [data-fermer]');
    await p.click('[data-premier="profil"]'); await p.waitForSelector('.ps-profil');
    pb.push(egal(['Date de naissance · 2 sur 4', 'Poids · 3 sur 4', []], [reel1, await titreFeuille(p), erreurs], 'prénom vide, sexe connu : naissance, puis poids ; la croix ferme, « Compléter » rouvre'));
    await ctx.close();
    // Découvrir MyRunTools (compte neuf, decouverte_vue faux) : sous les Premiers pas ; un module par ligne, dans l'ordre où il sert ;
    // « Au menu » ajoute ou retire le module ; « J'ai compris » range le bloc.
    d = neuf(); d.preferences[0].decouverte_vue = false;
    ({ p, ctx, erreurs } = await ouvrir(nav, 'index.html', 390, d, {}, PARIS));
    await p.waitForSelector('.ac-decouverte');
    const lignesDec = () => p.evaluate(() => [...document.querySelectorAll('.ac-decouverte li')].map(l => l.querySelector('b').textContent + (!l.querySelector('input') ? '' : l.querySelector('input').checked ? ' ✓' : ' ☐')));
    pb.push(egal([['premiers', 'decouverte'], ['Ma saison', 'Mon calendrier', 'Mon palmarès', 'Mon plan ☐', 'Ma nutrition ☐', 'Mes stats ☐'], 'Options'],
      [await blocs(p), await lignesDec(), await p.textContent('.ac-options')], 'découverte : sous les Premiers pas, le socle sans case, puis les options et leur case « Au menu » (audit, lot 5b)'));
    const onglets = () => p.evaluate(() => [...document.querySelectorAll('.mrt-tab')].map(t => (t.getAttribute('aria-label') || t.textContent).trim()));
    await p.check('[data-menu="Nutrition"]');
    await p.waitForFunction(() => [...document.querySelectorAll('.mrt-tab')].some(t => t.textContent.trim() === 'Ma nutrition'));
    pb.push(egal([['En un coup d\'œil', 'Ma saison', 'Mon calendrier', 'Ma nutrition', 'Mon palmarès'], ['Ma saison', 'Mon calendrier', 'Mon palmarès', 'Mon plan ☐', 'Ma nutrition ✓', 'Mes stats ☐']],
      [await onglets(), await lignesDec()], 'découverte : Ma nutrition activée, au menu à sa place'));
    await p.click('[data-compris]');
    await p.waitForFunction(() => !document.querySelector('.ac-decouverte'));
    pb.push(egal([true, ['premiers']], [d.preferences[0].decouverte_vue, await blocs(p)], '« J\'ai compris » : enregistré, le bloc disparaît'));
    pb.push(egal([], erreurs, 'découverte, erreurs JavaScript'));
    // Réglages, rubrique Modules : « Revoir la découverte » le ramène.
    await p.goto(RACINE + 'profil.html#bloc-modules'); await p.waitForSelector('.pref-revoir', { state: 'visible' });
    await p.click('.pref-revoir');
    await p.waitForFunction(() => /Enregistré/.test(document.querySelector('#bloc-modules .pref-msg').textContent));
    pb.push(egal(false, d.preferences[0].decouverte_vue, 'Préférences : « Revoir la découverte » le ramène'));
    await ctx.close();
    // Profil commencé (sexe, naissance) : le profil express reprend à la première question qui manque ; la croix le ferme, l'étape reste à faire.
    d = neuf(); Object.assign(d.profils[0], { sexe: 'homme', naissance: '1985-03-15' });
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, d, {}, PARIS));
    await p.click('[data-premier="profil"]');
    await p.waitForSelector('.ps-profil');
    const debut = await titreFeuille(p);
    await p.click('.ps-profil [data-fermer]');
    pb.push(egal(['Poids · 3 sur 4', ['profil Compléter', 'course Course', 'strava Connecter Strava']], [debut, await pas(p)], 'profil commencé : reprise à la première question qui manque ; la croix ferme, l\'étape reste à faire'));
    // Profil absent de la base (aucune ligne touchée) : l'échec se dit, la question reste ouverte.
    d.profilAbsent = true;
    await p.click('[data-premier="profil"]'); await p.waitForSelector('.ps-profil [name="valeur"]');
    await p.fill('.ps-profil [name="valeur"]', '70'); await p.click('.ps-profil .ps-valeur [type="submit"]');
    await p.waitForFunction(() => /impossible/.test((document.querySelector('.ps-profil .ps-msg') || {}).textContent || ''));
    pb.push(egal(['Enregistrement impossible pour l\'instant.', 'Poids · 3 sur 4'], [await p.textContent('.ps-profil .ps-msg'), await titreFeuille(p)], 'profil absent de la base : « Enregistrement impossible », la question reste'));
    await p.click('.ps-profil [data-fermer]');
    // Barre fine d'une autre page : « Bienvenue, prénom ».
    await p.goto(RACINE + 'palmares.html'); await p.waitForSelector('.mrt-barre-cap');
    pb.push(egal('Bienvenue, Essai', (await p.textContent('.mrt-barre-cap')).replace(/\s+/g, ' ').trim(), 'compte neuf, barre fine : « Bienvenue » et le prénom'));
    await ctx.close();
    // Une course, profil express rempli : plus de Premiers pas ; les blocs des courses reviennent ; « Cap sur » si la course est à venir.
    const { db } = jeuObjectif(db0);
    d = JSON.parse(JSON.stringify(db)); Object.assign(d.profils[0], { sexe: 'homme', naissance: '1985-03-15', poids: 70, taille: 175 });
    d.profil_entrainement = [{ utilisateur: d.profils[0].id, allure_type: 'inconnu' }];
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, d, {}, PARIS));
    pb.push(egal([0, true, true], [await p.locator('.ac-premiers').count(), await p.locator('[data-bloc="prochaine"]').count() === 1, /^Cap sur/.test(await p.textContent('.mrt-header h1'))],
      'des courses et le profil express rempli : plus de Premiers pas, blocs des courses, « Cap sur »'));
    pb.push(egal(['activite'], await p.evaluate(() => [...document.querySelectorAll('.ac-barre .is-principal')].map(b => b.dataset.rapide)), 'plus de Premiers pas : « + Séance » en principal (Nutrition absent du menu)'));
    await ctx.close();
    // Des courses, profil incomplet, Strava connecté : les étapes de la course et de Strava sont cochées, celle du profil reste ;
    // le lien de l'étape Strava (non connecté) mène à la section Strava de Mon profil.
    d = JSON.parse(JSON.stringify(db));
    d.connexions_strava = [{ utilisateur: d.profils[0].id, etat: 'connecte', derniere_synchro: '2026-10-20T05:00:00Z', permissions: 'read,activity:read_all' }];
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, d, {}, PARIS));
    await p.waitForSelector('.ac-premiers');
    pb.push(egal(['profil Compléter', 'course fait', 'strava fait'], await pas(p), 'des courses, profil incomplet, Strava connecté : seule l\'étape du profil reste'));
    await ctx.close();
    d = neuf();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, d, {}, PARIS));
    await p.waitForSelector('.ac-premiers [data-pas="strava"] a');
    pb.push(egal('profil.html#connexions', await p.getAttribute('.ac-premiers [data-pas="strava"] a', 'href'), 'étape Strava : un lien vers la section Strava de Mon profil'));
    await ctx.close();
    return pb;
  },

  async accueil(nav, db0) {
    const { db, id } = jeuObjectif(db0);
    const pb = [];
    // Premiers pas (profil express du compte fictif incomplet) : contrôlés à part, groupe « premiers ».
    const blocs = p => p.evaluate(() => [...document.querySelectorAll('.ac-bloc:not([data-bloc="premiers"])')].map(b => b.dataset.bloc + (b.classList.contains('is-bientot') ? ' (bientôt)' : '')));
    // Par défaut : l'Accueil est la page de démarrage, avec le grand en-tête ; blocs par défaut.
    let { p, ctx, erreurs } = await ouvrir(nav, 'index.html', 1200, db, {}, PARIS);
    pb.push(egal([true, 'En un coup d\'œil'], [await p.evaluate(() => !!document.querySelector('.mrt-header')), await p.getAttribute('.mrt-tab.is-on', 'aria-label')], 'En un coup d\'œil : grand en-tête, onglet actif'));
    pb.push(egal(['aujourdhui', 'prochaine'], await blocs(p), 'ordre proposé : « Aujourd\'hui » en tête, Prochaine course (Nutrition absent du menu) ; plus de bloc Demain, D\'ici là ni « Pour aller plus loin » ; aucun bloc « bientôt »'));
    pb.push(egal({ large: true, dessous: true, seule: true, rien: 'Rien de prévu aujourd\'hui ni demain', demain: 0, compteur: 0, liens: 1 }, await p.evaluate(() => {
      const a = document.querySelector('[data-bloc="aujourdhui"]').getBoundingClientRect(), b = document.querySelector('[data-bloc="prochaine"]').getBoundingClientRect();
      return { large: Math.abs(a.width - document.querySelector('.ac-grille').getBoundingClientRect().width) < 2, dessous: b.top > a.bottom, seule: Math.abs(a.width - b.width) < 2,
        rien: document.querySelector('[data-bloc="aujourdhui"] > .ac-vide').innerText.trim(), demain: document.querySelectorAll('.ac-demain').length,
        compteur: document.querySelectorAll('.ac-compte, .ac-7j').length, liens: document.querySelectorAll('.ac-aujourdhui a[href="calendrier.html"]').length };
    }), 'ordinateur : Aujourd\'hui sur toute la largeur, Prochaine course dessous (seule carte : toute la largeur) ; rien ni aujourd\'hui ni demain : une seule ligne ; ni compteur ni « 7 jours », un seul lien vers le calendrier'));
    pb.push(egal([['activite'], 'Aujourd\'hui · mar. 20 oct.'], [await p.evaluate(() => [...document.querySelectorAll('.ac-barre [data-rapide]')].map(b => b.dataset.rapide)),
      (await p.textContent('.ac-titre-t')).replace(/[\u00a0\u202f]/g, ' ')], 'barre d\'ajout : sans Nutrition, « Ajouter une séance » seul ; date du jour dans le titre'));
    pb.push(egal([], await p.evaluate(() => [...document.querySelectorAll('.ac-barre .is-principal')].map(b => b.dataset.rapide)), 'Premiers pas là (profil incomplet) : les boutons de la barre en secondaire'));
    pb.push(egal(['Ajouter des modules', 'profil.html#bloc-modules', 'Mon calendrier', 0], [(await p.innerText('.ac-liens')).replace(/\s+/g, ' ').trim(), await p.getAttribute('.ac-plus-modules', 'href'),
      (await p.textContent('.ac-aujourdhui .ac-titre a')).trim(), await p.locator('[data-bloc="dicila"], [data-bloc="decouvrir"]').count()],
      'bas de page : « Ajouter des modules › » seul (section Menu des Préférences) ; « Mon calendrier › » dans le titre d\'Aujourd\'hui ; ni D\'ici là ni « Pour aller plus loin »'));
    pb.push(egal(['Prochaine course', true, 'Trail du Lac · Le Tour du Lac', 'Mont-Clair · Trail court', ['Date dim. 15 nov. · 9 h', 'Distance 24 km · 650 m D+', 'Objectif 02:45:00'], '02:45:00', 'Space Grotesk', 0],
      await p.evaluate(() => { const t = e => e.textContent.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim(), q = s => document.querySelector(s);
        return [t(q('.ac-course .ac-titre')), !!q('.ac-course .ac-titre > .mrt-ico'), t(q('.ac-course-nom')), t(q('.ac-course-l2')),
          [...document.querySelectorAll('.ac-course .ob-ligne')].map(l => t(l.querySelector('.ob-lib')) + ' ' + t(l.lastElementChild)), t(q('.ac-course .ob-cible')),
          getComputedStyle(q('.ac-course .ob-lib')).fontFamily.split(',')[0].replace(/"/g, ''),
          document.querySelectorAll('.ac-course .ob-cpt, .ac-puis, .ac-course-sous, .ac-chiffres, .ac-course .ob-role, .ac-course .mt-meteo').length]; }),
      'carte Prochaine course, comme celles de Ma saison : titre et chevron, nom, lieu · format, lignes à libellé Date, Distance, Objectif (en Accent) ; ni chrono, ni rôle, ni « Puis » ; pas d\'inscription (inscrit) ; pas de météo à 26 jours'));
    pb.push(egal(['S\'inscrire Ultra du Plateau · Le 55', 'À régler', true, 1], [(await p.innerText('.ac-jour-ligne:has([data-inscrit])')).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim(), await p.textContent('.ac-regler h3'), /^https?:/.test(await p.getAttribute('.ac-regler .ac-jour-nom a', 'href')), await p.locator('.ac-regler .ac-jour-meta a[href*="course"]').count()],
      'À régler : l\'option ouverte depuis le 1er sept. ; « S\'inscrire » mène au site d\'inscription, le nom de la course à sa page'));
    pb.push(egal([], erreurs, 'Accueil : erreurs JavaScript'));
    await ctx.close();
    // Blocs d'En un coup d'œil (audit, lot 5b) : l'ordre proposé, toujours ; un ancien choix enregistré est ignoré ; Nutrition avec le module.
    const choix = JSON.parse(JSON.stringify(db)); choix.preferences[0].accueil_blocs = ['derniere', 'prochaine', 'dicila']; choix.preferences[0].modules = ['Nutrition'];
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, choix, {}, PARIS));
    pb.push(egal({ rangee: true, memeHaut: true, memeHauteur: true, moitie: true }, await p.evaluate(() => {
      const a = document.querySelector('[data-bloc="prochaine"]').getBoundingClientRect(), b = document.querySelector('[data-bloc="nutrition"]').getBoundingClientRect(),
        j = document.querySelector('[data-bloc="aujourdhui"]').getBoundingClientRect();
      return { rangee: a.top > j.bottom && a.right < b.left, memeHaut: Math.abs(a.top - b.top) < 2, memeHauteur: Math.abs(a.height - b.height) < 2, moitie: Math.abs(a.width - b.width) < 2 && a.width < j.width / 2 };
    }), 'ordinateur : les blocs en une rangée sous Aujourd\'hui, de même hauteur et même largeur'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, choix, {}, PARIS));
    pb.push(egal(['aujourdhui', 'prochaine', 'nutrition'], await blocs(p), 'blocs dans l\'ordre proposé, l\'ancien choix enregistré ignoré (téléphone : une colonne)'));
    pb.push(egal([0, false], [await p.locator('.ac-liens a:not(.ac-plus-modules)').count(), await p.isVisible('.ac-plus-modules')], 'pas de lien « Dernière course › » en bas de page (Mon palmarès le montre) ; téléphone : « Ajouter des modules » est dans le menu, pas en bas de page'));
    pb.push(egal(['fixed', true], await p.evaluate(() => { const b = document.querySelector('.ac-barre').getBoundingClientRect(); return [getComputedStyle(document.querySelector('.ac-barre')).position, Math.abs(b.bottom - innerHeight) < 2]; }),
      'téléphone : la barre d\'ajout est collée en bas de l\'écran'));
    await ctx.close();
    // Aujourd'hui : les séances du jour (20 octobre 2026), la case « faite », deux saisies rapides (repas, activité) avec Nutrition au menu.
    const jourJ = JSON.parse(JSON.stringify(db)); jourJ.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Nutrition'];
    jourJ.seances = [['se-a', '2026-10-20', 'run', '8×400 m', false], ['se-b', '2026-10-21', 'run', 'Footing 45 min', false]].map(([i, date, type, libelle, faite]) => ({ id: i, utilisateur: jourJ.profils[0].id, date, type, libelle, faite, course: null }));
    jourJ.ecritures = [];
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, jourJ, {}, PARIS));
    await p.waitForSelector('.ac-jour-ligne');
    pb.push(egal([['8×400 m Course à pied'], ['repas', 'activite'], 'aujourdhui'], [await p.evaluate(() => [...document.querySelectorAll('.ac-jour-ligne:has([data-faite])')].map(l => l.innerText.replace(/\s+/g, ' ').trim())),
      await p.evaluate(() => [...document.querySelectorAll('.ac-barre [data-rapide]')].map(b => b.dataset.rapide)), (await blocs(p))[0]],
      'Aujourd\'hui : la séance du jour seulement, bloc en tête ; barre : « + Repas » et « + Séance »'));
    // Audit, lot 2a puis 2b : les boutons de Ma nutrition (« + Repas » à gauche, « + Séance » à droite, picto), le nom complet en infobulle.
    // (Ici, les Premiers pas sont affichés : les deux passent en secondaire, le seul principal est celui des Premiers pas.)
    pb.push(egal([['Repas', false, 'Ajouter un repas', 2, true], ['Séance', false, 'Ajouter une séance', 2, true]], await p.evaluate(() => [...document.querySelectorAll('.ac-barre [data-rapide]')]
      .map(b => [b.textContent.trim(), b.classList.contains('is-principal'), b.getAttribute('aria-label'), b.querySelectorAll('svg').length, b.classList.contains('nu-tuile')])), 'barre d\'ajout : les boutons de Ma nutrition, « + Repas » puis « + Séance », « + » et picto, nom complet pour les lecteurs d\'écran'));
    pb.push(egal([['aujourdhui', 'prochaine', 'nutrition'], 'Footing 45 min', true], [(await blocs(p)).slice(0, 3), (await p.textContent('.ac-demain-v')).trim(), await p.evaluate(() => { const h = s => document.querySelector(s).getBoundingClientRect().top; return h('[data-faite]') < h('.ac-demain') && h('.ac-demain') < h('.ac-regler'); })],
      'Nutrition au menu : son bloc après Prochaine course ; séance du jour, puis Demain (la séance du lendemain), puis À régler'));
    await p.check('[data-faite="se-a"]'); await p.waitForTimeout(300);
    pb.push(egal(1, await p.locator('.cal-feuille-retour').count(), 'Aujourd\'hui : cocher « faite » ouvre la feuille « Effort et sensations »'));
    pb.push(egal(true, jourJ.ecritures.length > 0 && jourJ.ecritures[0].corps && jourJ.ecritures[0].corps.faite === true, 'Aujourd\'hui : la case « faite » est rangée'));
    await p.click('.cal-feuille-retour [data-fermer]'); await p.waitForFunction(() => !document.querySelector('[data-faite="se-a"]').checked);
    pb.push(egal({ faite: false }, (jourJ.ecritures[jourJ.ecritures.length - 1] || {}).corps, 'Aujourd\'hui : la croix sans effort noté décoche la séance'));
    await p.click('.ac-barre [data-rapide="activite"]'); await p.waitForSelector('.cal-seance');
    pb.push(egal(['true', '2026-10-20'], [await p.getAttribute('.cal-seance [data-quand="passee"]', 'aria-pressed'), await p.inputValue('.cal-seance [name="date"]')], '« Ajouter une séance » : le formulaire du Calendrier, sur « Faite », à la date du jour'));
    await ctx.close();
    // Inscriptions à faire : la veille de l'ouverture, puis ouverte ; cocher suffit (Confirmée : inscrite ; option d'un groupe : confirmée, après la question).
    const ins = JSON.parse(JSON.stringify(db)); ins.ecritures = [];
    const lignesIns = p => p.evaluate(() => [...document.querySelectorAll('.ac-jour-ligne:has([data-inscrit])')].map(l => l.innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim()));
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, ins, {}, { fuseau: 'Europe/Paris', maintenant: new Date('2026-10-31T10:00:00+01:00') }));
    pb.push(egal(true, (await lignesIns(p)).some(l => /^S'inscrire Corrida de Noël · ouvre demain$/.test(l)), 'la veille de l\'ouverture : « Corrida de Noël · ouvre demain »'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, ins, {}, { fuseau: 'Europe/Paris', maintenant: new Date('2026-11-01T10:00:00+01:00') }));
    pb.push(egal([true, false], [(await lignesIns(p)).some(l => /^S'inscrire Corrida de Noël$/.test(l)), (await lignesIns(p)).some(l => /Cimes/.test(l))], 'le jour de l\'ouverture : « S\'inscrire » sans heure ; Trail des Cimes (janvier) absent'));
    await p.check('[data-inscrit="' + id(2) + '"]'); await p.waitForSelector('.ac-jour-ligne.is-fait [data-inscrit]');
    pb.push(egal({ inscrit: true }, (ins.ecritures.find(e => e.table === 'courses') || {}).corps, 'Corrida (Confirmée) cochée : inscrite, sans fiche, la ligne passe en faite'));
    ins.ecritures.length = 0;
    await p.check('[data-inscrit="' + id(5) + '"]'); await p.waitForSelector('.mrt-dialogue-cadre');
    await p.click('.mrt-dialogue-cadre [data-r="oui"]'); await p.waitForTimeout(800); // la base simulée ignore le filtre « neq » : on contrôle les écritures, pas la ligne
    pb.push(egal([{ statut: 'a_surveiller', groupe_options: null }, { inscrit: true, statut: 'confirmee', groupe_options: null }], ins.ecritures.filter(e => e.table === 'courses').map(e => e.corps),
      'Ultra du Plateau (option d\'un groupe) cochée : les autres options passent Repérée, elle Confirmée et inscrite'));
    await ctx.close();
    // Jour J (audit n° 2, C14) : une course s'annonce une seule fois, « Demain » la veille, « Jour J » le jour même ; sa page s'ouvre d'office
    // une fois par jour, de la veille à 12 h au jour de la course (Trail du Lac, 15 nov. à 9 h).
    const annonce = q => q.evaluate(() => { const t = e => e.textContent.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim(), a = document.querySelector('.ac-aujourdhui');
      return [[...a.querySelectorAll('.ac-jourj')].map(t).join('|'), t(a.querySelector('.ac-demain-v') || document.createElement('i')), (a.textContent.match(/Trail du Lac/g) || []).length, t(document.querySelector('.ac-course .ac-titre'))]; });
    const NOM = 'Trail du Lac · Le Tour du Lac', le = t => ({ fuseau: 'Europe/Paris', maintenant: new Date('2026-11-' + t + ':00+01:00') });
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, db, {}, le('14T11:59')));
    pb.push(egal([['', NOM, 1, 'Ta course approche'], 0], [await annonce(p), await p.locator('.mc-voile').count()], 'la veille à 11 h 59 : la course dans « Demain », une seule fois ; sa page ne s\'ouvre pas'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, db, {}, le('14T12:00')));
    await p.waitForSelector('.mc-voile .pc-titre');
    const vuJ = await p.evaluate(() => localStorage.getItem('mrt-jourj'));
    pb.push(egal([true, id(1) + '|2026-11-14'], [/Trail du Lac/.test(await p.textContent('.mc-voile .pc-titre')), vuJ], 'la veille à 12 h : la page de la course s\'ouvre d\'office, retenue sur l\'appareil'));
    pb.push(egal([true, false], [await p.locator('.mc-panneau #course').isVisible(), await p.locator('.mc-panneau #parcours').isVisible()], 'la page ouverte d\'office montre le volet Course, comme à chaque arrivée'));
    await p.click('.mc-voile [data-ob="fermer"]'); await p.waitForSelector('.mc-voile', { state: 'detached' });
    pb.push(egal(['', NOM, 1, 'Ta course approche'], await annonce(p), 'la croix ramène à la page ; la veille après 12 h : toujours « Demain » seul, pas de ligne « Jour J »'));
    await p.click('.ac-demain-course'); await p.waitForSelector('.mc-voile .pc-titre');
    pb.push(egal(1, await p.locator('.mc-voile').count(), 'la course de « Demain » rouvre sa page'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, db, { 'mrt-jourj': vuJ }, le('14T15:00')));
    await p.waitForTimeout(300);
    pb.push(egal(0, await p.locator('.mc-voile').count(), 'second passage le même jour : pas d\'ouverture d\'office'));
    await ctx.close();
    // Le jour même, avec un nom long : une seule ligne « Jour J », son libellé jamais coupé ; la carte « C'est aujourd'hui », même sans stratégie.
    const nomLong = JSON.parse(JSON.stringify(db)); nomLong.courses.find(c => c.id === id(1)).course = 'Trail du Lac et des Hauts Plateaux du Mont-Clair';
    for (const w of [390, 360]) {
      ({ p, ctx } = await ouvrir(nav, 'index.html', w, nomLong, { 'mrt-jourj': id(1) + '|2026-11-15' }, le('15T08:00')));
      pb.push(egal([['Jour JTrail du Lac et des Hauts Plateaux du Mont-Clair · Le Tour du Lac', 'Rien de prévu', 1, 'C\'est aujourd\'hui'], 1, false], [await annonce(p),
        await p.evaluate(() => { const e = document.querySelector('.ac-jourj .ac-jour-type'); return Math.round(e.offsetHeight / parseFloat(getComputedStyle(e).lineHeight)); }), await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)],
        'jour J à ' + w + ' px : la course une seule fois, « Jour J » sur une ligne, « C\'est aujourd\'hui »'));
      await ctx.close();
    }
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, db, { 'mrt-jourj': id(1) + '|2026-11-15' }, le('15T08:00')));
    await p.click('.ac-jourj a'); await p.waitForSelector('.mc-voile .pc-titre');
    pb.push(egal(1, await p.locator('.mc-voile').count(), 'la ligne « Jour J » rouvre la course'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, db, {}, le('16T09:00')));
    pb.push(egal(0, await p.locator('.ac-jourj').count(), 'le lendemain de la course : plus de ligne Jour J'));
    await ctx.close();
    // Course avec un résumé de stratégie : pas d'ouverture d'office (le mode course est dans la carte), la ligne de la course reste.
    const avecResume = JSON.parse(JSON.stringify(db)); avecResume.courses.find(c => c.id === id(1)).strategie_course = { source: 'x', passages: [{ km: 6, nom: 'Ravito 1', temps: '0:42' }], eau_ml_h: null, glucides: '', consigne: '' };
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, avecResume, {}, le('14T12:00')));
    await p.waitForSelector('.ac-demain-course'); await p.waitForTimeout(300);
    pb.push(egal([0, 1, null], [await p.locator('.mc-voile').count(), await p.locator('.ac-demain-course').count(), await p.evaluate(() => localStorage.getItem('mrt-jourj'))], 'avec un résumé de stratégie : pas d\'ouverture d\'office, la ligne de la course reste'));
    await ctx.close();
    // Course passée non saisie : à faire dans « Aujourd'hui » tant que le résultat n'est pas enregistré ; plus « Prochaine course ».
    const retard = JSON.parse(JSON.stringify(db)); retard.courses.find(c => c.id === id(1)).date = '2026-10-10';
    retard.ecritures = [];
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, retard, {}, PARIS));
    await p.waitForSelector('.ac-jour-ligne');
    pb.push(egal(['Saisir ton résultat Trail du Lac · Le Tour du Lac · 10 oct. 2026'], await p.evaluate(() => [...document.querySelectorAll('.ac-regler .ac-jour-ligne:has([data-course-faite])')].map(l => l.innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim())), 'À régler : la course passée à saisir, avec sa date'));
    pb.push(egal('Corrida de Noël', (await p.textContent('.ac-course-nom')).replace(/[\u00a0\u202f]/g, ' ').trim(), 'Prochaine course : la suivante, sans la course passée'));
    await p.click('[data-course-faite]'); await p.waitForSelector('.fc-fiche');
    pb.push(egal([false, 'Marquer comme courue'], [await p.isChecked('[data-course-faite]'), (await p.textContent('#fc-titre')).trim()], 'cocher : la fiche du résultat s\'ouvre, la case reste vide'));
    await ctx.close();
    ({ p, ctx } = await ouvrir(nav, 'index.html', 390, retard, {}, PARIS));
    await p.click('[data-resultat]'); await p.waitForSelector('.fc-fiche');
    pb.push(egal('Marquer comme courue', (await p.textContent('#fc-titre')).trim(), '« Saisir ton résultat » ouvre la même fiche'));
    await ctx.close();
    // Menu (audit, lot 5b) : un ancien menu enregistré (ordre, modules retirés) ne compte plus ; le socle dans l'ordre du catalogue,
    // les options activées seulement ; En un coup d'œil est toujours la page de démarrage, avec le grand en-tête.
    const ancien = JSON.parse(JSON.stringify(db)); ancien.preferences[0].modules = ['Objectif', 'Palmarès', 'Préparation', 'Profil'];
    ({ p, ctx } = await ouvrir(nav, 'index.html', 1200, ancien, {}, PARIS));
    pb.push(egal([['En un coup d\'œil', 'Ma saison', 'Mon calendrier', 'Mon plan', 'Mon palmarès'], true, true], [await p.evaluate(() => [...document.querySelectorAll('.mrt-tab')].map(t => (t.getAttribute('aria-label') || t.textContent).trim())),
      /index\.html$/.test(p.url()), await p.evaluate(() => !!document.querySelector('.mrt-header'))], 'ancien menu enregistré : le socle, dans l\'ordre, et Mon plan activé ; on arrive sur En un coup d\'œil, grand en-tête'));
    await ctx.close();
    // Réglages : trois groupes, une ligne par rubrique (nom, valeur), une seule dépliée à la fois ; Modules active Mon plan, Ma nutrition, Mes stats.
    ({ p, ctx } = await ouvrir(nav, 'profil.html#reglages', 1200, db, {}, PARIS));
    await p.waitForFunction(() => (document.querySelector('#partage .pref-valeur') || {}).textContent);
    const lignes = () => p.evaluate(() => [...document.querySelectorAll('.pref-groupe, .pref-tete')].filter(e => !e.closest('[hidden]')).map(e => e.classList.contains('pref-groupe') ? e.textContent.toUpperCase()
      : e.querySelector('.pref-nom').textContent + ' · ' + e.querySelector('.pref-valeur').textContent + (e.getAttribute('aria-expanded') === 'true' ? ' ▾' : '')));
    pb.push(egal(['APPARENCE', 'Thème · Bleu et orange', 'Ton des textes · Coach neutre, factuel', 'MON ESPACE', 'Objectif principal · Trail des Crêtes', 'Modules · Aucun',
      'COMPTE ET PARTAGE', 'Compte · essai@exemple.fr', 'Partage · Avec personne'], await lignes(), 'Réglages : trois groupes, une ligne par rubrique avec sa valeur, toutes repliées'));
    pb.push(egal([0, 0, 0], [await p.locator('#bloc-menu, #bloc-accueil').count(), await p.locator('.pref-reorg, [data-monter]').count(), await p.locator('.pref-ouvert:not([hidden])').count()],
      'plus de rubriques Menu ni En un coup d\'œil, plus de « Réorganiser »'));
    await p.click('#bloc-theme .pref-tete'); await p.click('#bloc-modules .pref-tete');
    pb.push(egal([['bloc-modules'], ['Mon plan', 'Ma nutrition', 'Mes stats'], 'Toujours au menu : En un coup d\'œil, Ma saison, Mon calendrier, Mon palmarès.'],
      [await p.evaluate(() => [...document.querySelectorAll('.pref-ouvert:not([hidden])')].map(e => e.parentNode.id)), await p.evaluate(() => [...document.querySelectorAll('.pref-mod b')].map(b => b.textContent)),
        (await p.textContent('.pref-socle')).trim()], 'une seule rubrique dépliée ; Modules : les trois options, le socle rappelé'));
    await p.check('.pref-modules [data-nom="Préparation"]');
    await p.waitForSelector('#bloc-modules .pref-msg:has-text("Enregistré")');
    pb.push(egal([['En un coup d\'œil', 'Objectif', 'Calendrier', 'Préparation', 'Palmarès'], 'Mon plan', true], [db.preferences[0].modules, (await p.textContent('#bloc-modules .pref-valeur')).trim(),
      await p.evaluate(() => [...document.querySelectorAll('.mrt-tab')].some(t => t.textContent.trim() === 'Mon plan'))], 'Mon plan activé : enregistré, la valeur et le menu suivent'));
    await p.uncheck('.pref-modules [data-nom="Préparation"]');
    await p.waitForFunction(() => ![...document.querySelectorAll('.mrt-tab')].some(t => t.textContent.trim() === 'Mon plan'));
    await p.click('#bloc-modules .pref-tete');
    pb.push(egal(0, await p.locator('.pref-ouvert:not([hidden])').count(), 'toucher la ligne ouverte la replie'));
    await ctx.close();
    // Ajouter des modules (spécification générale, § 5 ; 12 déc. 2026) : plus de bloc « Pour aller plus loin » ; sur téléphone, la dernière ligne
    // du menu, sur ordinateur un lien en bas de page (groupe accueil) : il ouvre la section Menu des Préférences.
    {
      const menuTel = q => q.evaluate(() => [...document.querySelectorAll('.mrt-nav-liste .mrt-menu-l')].map(a => a.textContent.trim() + (a.classList.contains('is-on') ? ' *' : '')));
      const o = await ouvrir(nav, 'index.html', 390, jeuObjectif(db0).db, {}, PARIS);
      await o.p.click('.mrt-nav-menu');
      pb.push(egal([['En un coup d\'œil *', 'Ma saison', 'Mon calendrier', 'Mon palmarès', 'Mon profil et réglages', 'Guide', 'Ajouter des modules', 'Se déconnecter'], 'true', 0], [await menuTel(o.p),
        await o.p.getAttribute('.mrt-nav-menu', 'aria-expanded'), await o.p.locator('.ac-decouvrir').count()],
        'téléphone : le bouton du menu ouvre la liste (la page ouverte en Accent), sous un filet Mon profil et réglages, Guide, « Ajouter des modules », Se déconnecter ; plus de « Pour aller plus loin »'));
      await o.p.mouse.click(200, 700);
      pb.push(egal([true, 'false'], [await o.p.locator('.mrt-nav-liste').isHidden(), await o.p.getAttribute('.mrt-nav-menu', 'aria-expanded')], 'un toucher à côté ferme la liste'));
      await o.p.click('.mrt-nav-menu');
      await o.p.click('.mrt-menu-plus');
      await o.p.waitForURL(/profil\.html#bloc-modules$/); await o.p.waitForSelector('#bloc-modules .pref-ouvert:not([hidden])');
      pb.push(egal([], o.erreurs, 'Ajouter des modules : erreurs JavaScript'));
      await o.ctx.close();
      // Tous les modules à cocher au menu : ni ligne ni lien.
      const plein = jeuObjectif(db0).db;
      plein.preferences[0].modules = ['En un coup d\'œil', 'Courses à surveiller', 'Objectif', 'Préparation', 'Calendrier', 'Nutrition', 'Palmarès', 'Stats', 'Profil', 'Guide'];
      for (const w of [390, 1200]) {
        const q = await ouvrir(nav, 'index.html', w, plein, {}, PARIS);
        pb.push(egal(0, await q.p.locator('.mrt-menu-plus, .ac-plus-modules').count(), w + ' px, tous les modules au menu : pas d\'« Ajouter des modules »'));
        await q.ctx.close();
      }
      // Mon plan ouvert sans être au menu : au bout de la liste du téléphone, en Accent.
      const q = await ouvrir(nav, 'preparation.html', 390, jeuObjectif(db0).db, {}, PARIS);
      await q.p.click('.mrt-nav-menu');
      pb.push(egal(['Mon plan *', 'Mon profil et réglages'], (await menuTel(q.p)).slice(-5, -3), 'téléphone : Mon plan hors du menu, au bout des modules, en Accent'));
      await q.ctx.close();
      // N2 : depuis la page Préparation, le nom d'une course s'ouvre en modale au-dessus ; l'onglet de la page reste actif
      {
        const d = jeuObjectif(db0).db;
        d.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Préparation', 'Calendrier', 'Courses à surveiller', 'Palmarès'];
        const q = await ouvrir(nav, 'preparation.html', 1200, d, {}, PARIS);
        await q.p.waitForSelector('.ps-objectif .ps-titre a'); await q.p.click('.ps-objectif .ps-titre a');
        await q.p.waitForSelector('.mc-panneau .pc-titre');
        pb.push(egal(['Mon plan', 1], await q.p.evaluate(() => [document.querySelector('.mrt-tab.is-on').textContent.trim(), document.querySelectorAll('.mc-panneau').length]), 'Mon plan : une course s\'ouvre en modale, l\'onglet reste Mon plan'));
        await q.p.click('.mc-panneau .pc-fermer');
        await q.p.waitForSelector('.mc-panneau', { state: 'detached' });
        pb.push(egal([0, 'Mon plan'], [await q.p.locator('.mc-panneau').count(), (await q.p.textContent('.mrt-tab.is-on')).trim()], 'fermer la course : retour à Mon plan, onglet inchangé'));
        await q.ctx.close();
      }
      // Site d'un autre : pas d'invitation
      const autre = '00000000-0000-0000-0000-00000000000b', partage = jeuObjectif(db0).db;
      partage.courses = partage.courses.map(c => Object.assign({}, c, { utilisateur: autre }));
      partage.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
      partage.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false });
      for (const w of [390, 1200]) {
        const l = await ouvrir(nav, 'index.html', w, partage, { 'mrt-vue': autre }, PARIS);
        pb.push(egal(0, await l.p.locator('.mrt-menu-plus, .ac-plus-modules').count(), w + ' px, site d\'un autre : pas d\'« Ajouter des modules »'));
        await l.ctx.close();
      }
    }
    return pb;
  },
  // Licence ou PPS sur En un coup d'œil (spécification générale, § 5 bis, n° 49 et 50) : à renouveler dès 30 jours avant la fin, dans
  // « À régler » ; « Mon PPS › » en bas de page, le numéro en lecture, à copier ; jamais sur un espace partagé.
  // Carte de la licence ou du PPS, en image (Mon profil, n° 25 à 29) : ajouter, voir, remplacer, retirer, supprimer.
  async carteLicence(nav, db0) {
    const { db } = jeuObjectif(db0), moi = db.profils[0].id;
    const pb = [], t = s => String(s).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
    const avec = f => { const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.fichiers = {}; d.profil_entrainement = [{ utilisateur: moi, licence_type: 'pps', licence_numero: 'P1234567', licence_fin: '2027-09-30' }]; if (f) f(d); return d; };
    // Images d'essai dessinées par le navigateur : une capture de téléphone (PNG, 1179 × 2556) et une petite image (300 × 420), jamais agrandie.
    const atelier = await nav.newContext(), g = await atelier.newPage();
    const image = (nom, w, h, couleur) => g.evaluate(([a, b, c]) => { const x = document.createElement('canvas'); x.width = a; x.height = b; const y = x.getContext('2d'); y.fillStyle = c; y.fillRect(0, 0, a, b); return x.toDataURL('image/png').split(',')[1]; }, [w, h, couleur])
      .then(b => ({ name: nom, mimeType: 'image/png', buffer: Buffer.from(b, 'base64') }));
    const [capture, petite] = [await image('capture.png', 1179, 2556, '#1b3f8f'), await image('petite.png', 300, 420, '#8f1b3f')];
    await atelier.close();
    const champ = '.ps-profil input[type="file"]', fichiers = d => Object.keys(d.fichiers), profil = d => { const c = d.ecritures.filter(e => e.table === 'profil_entrainement').pop().corps; return [c.licence_type, c.licence_numero, c.licence_fin, c.licence_carte || null]; };
    const ouvrirPps = async (d, w = 390) => { const o = await ouvrir(nav, 'index.html', w, d, {}, PARIS); await o.p.waitForSelector('.ac-licence'); await o.p.click('.ac-licence'); await o.p.waitForSelector('.ps-licence'); return o; };
    const crayon = async p => { await p.click('.ps-profil [data-q="licence"]'); await p.waitForSelector('.ps-carte-l [data-carte-choisir]'); };
    const repondre = async (p, r) => { await p.waitForSelector('.mrt-dialogue-cadre'); const q = t(await p.textContent('#mrt-dialogue-q')); await p.click('.mrt-dialogue [data-r="' + r + '"]'); return q; };
    const enregistrer = p => p.click('.ps-profil [type="submit"]');

    // Ajouter : réduite à 1 600 px, en JPEG, dans son dossier ; montrée aussitôt, sur toute la largeur ; la date et le numéro ne bougent pas.
    let d = avec(), o = await ouvrirPps(d), p = o.p;
    pb.push(egal(['Copier le numéro', 'Ajouter ma carte'], await p.$$eval('.ps-licence .mrt-btn', l => l.map(b => b.textContent)), 'sans carte : « Ajouter ma carte » sous « Copier le numéro »'));
    await p.setInputFiles(champ, { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('bonjour') }); await p.waitForFunction(() => document.querySelector('.ps-licence .ps-msg').textContent);
    pb.push(egal(['Ce fichier ne s\'ouvre pas comme une image : fais une capture d\'écran de ta carte, puis choisis-la.', 0, false], [t(await p.textContent('.ps-licence .ps-msg')), fichiers(d).length, await p.isDisabled('[data-carte-choisir]')], 'un fichier texte : refusé, rien d\'envoyé'));
    await p.setInputFiles(champ, capture); await p.waitForSelector('.ps-carte img');
    const premiere = fichiers(d)[0];
    pb.push(egal([1, true, [738, 1600], ['pps', 'P1234567', '2027-09-30', premiere.replace(/^licences\//, '')], 0], [fichiers(d).length, new RegExp('^licences/' + moi + '/\\d+\\.jpg$').test(premiere),
      await p.$eval('.ps-carte img', async i => { await i.decode(); return [i.naturalWidth, i.naturalHeight]; }), profil(d), await p.locator('[data-carte-choisir]').count()], 'carte ajoutée : rangée dans son dossier, réduite, notée dans le profil'));
    pb.push(egal([true, false], await p.evaluate(() => { const c = document.querySelector('.ps-carte').getBoundingClientRect(), l = document.querySelector('.ps-licence').getBoundingClientRect(); return [Math.abs(c.width - l.width) < 1, document.documentElement.scrollWidth > innerWidth]; }), 'téléphone : la carte sur toute la largeur, sans débordement'));
    // Plein écran : par le rond ou par la carte, fond blanc ; Échap ou le retour du navigateur ne ferment que lui.
    await p.click('.ps-licence-act [data-carte-plein]'); await p.waitForSelector('.ps-plein img');
    pb.push(egal(['rgb(255, 255, 255)', 'Fermer', 'Fermer'], await p.evaluate(() => [getComputedStyle(document.querySelector('.ps-plein')).backgroundColor, document.querySelector('.ps-plein button').title, document.activeElement.title]), 'plein écran : fond blanc, une croix'));
    await p.keyboard.press('Escape'); const apresEchap = [await p.locator('.ps-plein').count(), await p.locator('.ps-licence').count()];
    await p.waitForTimeout(150); await p.click('.ps-carte'); await p.waitForSelector('.ps-plein'); await p.evaluate(() => history.back()); await p.waitForSelector('.ps-plein', { state: 'detached' });
    await p.waitForTimeout(150); pb.push(egal([[0, 1], 1], [apresEchap, await p.locator('.ps-licence').count()], 'Échap, puis retour du navigateur : le plein écran seul se ferme'));
    // Le crayon : vignette, Remplacer, Télécharger, Supprimer en dernier.
    await crayon(p); await p.waitForSelector('.ps-carte.is-vignette');
    pb.push(egal(['Remplacer', 'Télécharger', 'Enregistrer', 'Supprimer la carte'], (await p.$$eval('.ps-profil .mrt-btn, .ps-profil .mrt-lien', l => l.map(b => b.textContent))).map(t), 'crayon : la carte se remplace, se télécharge, se supprime'));
    const [tele] = await Promise.all([p.waitForEvent('download'), p.click('.ps-carte-l a')]);
    pb.push(egal('mon-pps.jpg', tele.suggestedFilename(), 'Télécharger : mon-pps.jpg'));
    // Remplacer avec un nouveau numéro : pas de question ; l'ancienne image est effacée. Rien ne part avant « Enregistrer ».
    await p.setInputFiles(champ, petite); await p.waitForFunction(() => !document.querySelector('.ps-carte-l a'));
    const avantEnr = fichiers(d).join();
    await p.fill('.ps-profil [name="valeur"]', 'P7654321'); await p.waitForTimeout(5); await enregistrer(p); await p.waitForSelector('.ps-licence .ps-carte img');
    pb.push(egal([premiere, 1, false, 'P7654321', [300, 420]], [avantEnr, fichiers(d).length, fichiers(d)[0] === premiere, await p.textContent('.ps-licence-n'), await p.$eval('.ps-carte img', async i => { await i.decode(); return [i.naturalWidth, i.naturalHeight]; })],
      'Remplacer : rangée à « Enregistrer », l\'ancienne effacée, une petite image jamais agrandie'));
    // Numéro ou date changés sans nouvelle image : « Garder » la laisse, « Retirer » l'efface.
    const seconde = fichiers(d)[0];
    await crayon(p); await p.fill('.ps-profil [name="valeur"]', 'P1111111'); await enregistrer(p);
    const question = await repondre(p, 'non'); await p.waitForSelector('.ps-licence .ps-carte img');
    pb.push(egal(['Ta carte date d\'avant ce changement. Retirer l\'ancienne carte ?', [seconde], ['pps', 'P1111111', '2027-09-30', seconde.replace(/^licences\//, '')]], [question, fichiers(d), profil(d)], 'nouveau numéro, « Garder » : la carte reste'));
    await crayon(p); await enregistrer(p); await p.waitForSelector('.ps-licence .ps-carte img');
    await crayon(p); await dateTrois(p, '.ps-profil', 'fin', '2028-09-30'); await enregistrer(p); await repondre(p, 'oui'); await p.waitForSelector('.ps-licence [data-carte-choisir]');
    pb.push(egal([[], ['pps', 'P1111111', '2028-09-30', null]], [fichiers(d), profil(d)], 'rien de changé : pas de question ; nouvelle date, « Retirer » : l\'image est effacée'), egal([], o.erreurs, 'carte : erreurs JavaScript'));
    // Supprimer : confirmé ; un refus du stockage est dit et la carte reste.
    await p.setInputFiles(champ, petite); await p.waitForSelector('.ps-licence .ps-carte img');
    await crayon(p); d.panneStockage = true; await p.click('[data-carte-supprimer]'); await repondre(p, 'oui'); await p.waitForFunction(() => document.querySelector('[data-carte-msg]').textContent);
    pb.push(egal(['Suppression de la carte impossible pour l\'instant.', 1, true], [t(await p.textContent('[data-carte-msg]')), fichiers(d).length, !!profil(d)[3]], 'suppression refusée : c\'est dit, la carte reste'));
    d.panneStockage = false; await p.click('[data-carte-supprimer]'); const qs = await repondre(p, 'oui'); await p.waitForSelector('.ps-licence [data-carte-choisir]');
    pb.push(egal(['Supprimer la carte ? Le numéro et la date restent.', 0, ['pps', 'P1111111', '2028-09-30', null]], [qs, fichiers(d).length, profil(d)], 'Supprimer la carte : l\'image seule'));
    // « Aucun » avec une carte : demandé d'abord ; « Annuler » ne touche à rien.
    await p.setInputFiles(champ, petite); await p.waitForSelector('.ps-licence .ps-carte img'); await crayon(p);
    await p.click('.ps-profil [data-licence="aucun"]'); const qa = await repondre(p, 'non'); const restees = [fichiers(d).length, profil(d)[0]];
    await p.click('.ps-profil [data-licence="aucun"]'); await repondre(p, 'oui'); await p.waitForSelector('.ps-profil', { state: 'detached' });
    pb.push(egal(['Supprimer aussi la carte ? Le numéro et la date sont effacés avec elle.', [1, 'pps'], 0, ['aucun', null, null, null]], [qa, restees, fichiers(d).length, profil(d)], '« Aucun » : tout est effacé, carte comprise, après confirmation'));
    await o.ctx.close();

    // En un coup d'œil (n° 51) : le QR code n'est là qu'avec une image ; il l'ouvre en plein écran sans passer par la fenêtre. Image introuvable : c'est dit.
    d = avec(); o = await ouvrirPps(d); p = o.p; const nbQr = () => p.locator('[data-licence-carte]').count(), qr = [await nbQr()];
    await p.setInputFiles(champ, petite); await p.waitForSelector('.ps-licence .ps-carte img'); qr.push(await nbQr());
    await p.click('.ps-profil [data-fermer]'); await p.waitForSelector('.ps-profil', { state: 'detached' });
    await p.click('[data-licence-carte]'); await p.waitForSelector('.ps-plein img'); const seul = await p.locator('.ps-profil').count();
    await p.keyboard.press('Escape'); await p.waitForSelector('.ps-plein', { state: 'detached' });
    pb.push(egal([[0, 1], 0, 0, 'Carte en plein écran'], [qr, seul, await p.locator('.ps-profil').count(), await p.evaluate(() => document.activeElement.title)], 'En un coup d\'œil : le QR code paraît avec l\'image et l\'ouvre en plein écran, sans la fenêtre'), egal([], o.erreurs, 'QR code : erreurs JavaScript'));
    await o.ctx.close();
    d = avec(x => { x.profil_entrainement[0].licence_carte = moi + '/1.jpg'; }); o = await ouvrir(nav, 'index.html', 390, d, {}, PARIS); p = o.p; await p.waitForSelector('[data-licence-carte]'); await p.click('[data-licence-carte]');
    pb.push(egal(['Carte illisible pour l\'instant.', 0, false], [await repondre(p, 'oui'), await p.locator('.ps-plein').count(), await p.isDisabled('[data-licence-carte]')], 'QR code, image introuvable : c\'est dit'));
    await o.ctx.close();

    // Évolution 073 pas encore passée : le numéro est rangé, la carte non, et c'est dit ; la saisie reste ouverte.
    d = avec(x => { x.espacesAbsents = ['licences']; }); o = await ouvrirPps(d, 1200); p = o.p;
    await p.setInputFiles(champ, petite); await p.waitForFunction(() => document.querySelector('.ps-licence .ps-msg').textContent);
    const pasAJour = 'Carte non enregistrée : la base n\'est pas à jour (une évolution SQL reste à passer).', dit = t(await p.textContent('.ps-licence .ps-msg'));
    await crayon(p); await p.setInputFiles(champ, petite); await p.waitForSelector('.ps-carte.is-vignette'); await p.fill('.ps-profil [name="valeur"]', 'P2222222'); await enregistrer(p); await p.waitForFunction(() => document.querySelector('[data-carte-msg]').textContent);
    pb.push(egal([pasAJour, pasAJour, ['pps', 'P2222222', '2027-09-30', null], false], [dit, t(await p.textContent('[data-carte-msg]')), profil(d), await p.isDisabled('.ps-profil [type="submit"]')], 'base sans l\'évolution 073 : le numéro est rangé, pas la carte, c\'est dit'));
    await o.ctx.close();
    // Mon profil : la carte s'ajoute aussi depuis la question ; image rangée introuvable : dit, et remplaçable. Ordinateur : la carte tient dans la fenêtre.
    d = avec(x => { x.profil_entrainement[0].licence_carte = moi + '/1.jpg'; }); o = await ouvrir(nav, 'profil.html#licence', 1200, d, {}, PARIS); p = o.p;
    await p.waitForSelector('#licence .ps-ligne-q'); await p.click('#licence .ps-ligne-q'); await p.waitForFunction(() => { const m = document.querySelector('[data-carte-msg]'); return m && m.textContent; });
    const illisible = [t(await p.textContent('[data-carte-msg]')), await p.textContent('[data-carte-choisir]')];
    await p.setInputFiles(champ, capture); await p.waitForSelector('.ps-carte.is-vignette'); await enregistrer(p); await p.waitForSelector('.ps-profil', { state: 'detached' });
    pb.push(egal([['Carte illisible pour l\'instant.', 'Remplacer'], 1, true], [illisible, fichiers(d).length, profil(d)[3] === fichiers(d)[0].replace(/^licences\//, '')], 'Mon profil : carte introuvable, remplacée'), egal([], o.erreurs, 'Mon profil, carte : erreurs JavaScript'));
    await o.ctx.close();
    return pb;
  },
  async licence(nav, db0) {
    const { db, id } = jeuObjectif(db0);
    const pb = [], t = s => String(s).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
    const avec = (l, f) => { const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.profil_entrainement = l ? [Object.assign({ utilisateur: d.profils[0].id }, l)] : []; if (f) f(d); return d; };
    const pps = (fin, num = 'P1234567') => ({ licence_type: 'pps', licence_numero: num, licence_fin: fin });
    const releve = p => p.evaluate(() => { const l = document.querySelector('.ac-jour-ligne:has([data-licence-refaite])'), a = document.querySelector('.ac-licence');
      return [l ? l.innerText : null, a && a.getClientRects().length ? a.querySelector('.ac-titre').textContent : null]; }).then(r => r.map(x => (x == null ? x : t(x))));
    const page = async (d, w = 1200, quand = PARIS) => { const o = await ouvrir(nav, 'index.html', w, d, {}, quand); await o.p.waitForSelector('.ac-aujourdhui'); await o.p.waitForTimeout(250); return o; };
    // L'alerte, le 20 oct. 2026 : à 31 jours rien, à 30 jours elle paraît ; la première course confirmée après la fin est nommée (Trail du Lac, 15 nov.).
    for (const [l, attendu, quoi] of [
      [null, [null, null], 'rien de saisi : ni alerte ni carte'],
      [{ licence_type: 'aucun' }, [null, null], '« Aucun » : ni alerte ni carte'],
      [pps(null), [null, 'Mon PPS'], 'PPS sans date : la carte, pas d\'alerte'],
      [pps('2026-11-20'), [null, 'Mon PPS'], 'fin dans 31 jours : pas d\'alerte'],
      [pps('2026-11-19'), ['Renouveler ton PPS expire le 19 nov. 2026 · avant Corrida de Noël', 'Mon PPS'], 'fin dans 30 jours : l\'alerte, avec la première course après la fin'],
      [pps('2026-10-30'), ['Renouveler ton PPS expire le 30 oct. 2026 · avant Trail du Lac', 'Mon PPS'], 'fin dans 10 jours : avant Trail du Lac'],
      [pps('2026-10-20'), ['Renouveler ton PPS expire le 20 oct. 2026 · avant Trail du Lac', 'Mon PPS'], 'dernier jour : encore valable'],
      [pps('2026-09-30'), ['Renouveler ton PPS expiré depuis le 30 sept. 2026 · à refaire avant Trail du Lac', 'Mon PPS'], 'date passée : expiré'],
      [{ licence_type: 'ffa', licence_numero: '1234567', licence_fin: '2026-08-31' }, ['Renouveler ta licence expirée depuis le 31 août 2026 · à refaire avant Trail du Lac', 'Ma licence'], 'licence : « Ma licence », accordée']]) {
      const o = await page(avec(l));
      pb.push(egal(attendu, await releve(o.p), quoi), egal([], o.erreurs, quoi + ' : erreurs JavaScript'));
      await o.ctx.close();
    }
    // L'anneau : le temps qui reste, en mois (un an : plein), puis en jours dans le dernier mois, en Alerte ; numéro et validité dessous.
    const anneau = p => p.evaluate(() => { const q = s => document.querySelector('.ac-licence ' + s), arc = q('.nu-anneau-rempli'), tour = 2 * Math.PI * 42;
      return [q('.nu-anneau-v').textContent, q('.nu-anneau').getAttribute('aria-label'), arc ? Math.round(parseFloat(arc.getAttribute('stroke-dasharray')) / tour * 100) : 0, q('.ac-licence-n').textContent, q('.ac-licence-v').textContent,
        document.querySelector('.ac-licence').matches('.is-alerte'), document.querySelectorAll('[data-licence-carte]').length]; }).then(r => r.map(x => (typeof x === 'string' ? t(x) : x)));
    const ROUGE = 'rgb(239, 107, 107)';
    for (const [l, attendu, quoi] of [
      [pps('2027-09-30'), ['11mois', 'Encore 11 mois', 95, 'P1234567', 'Valable jusqu\'au 30 sept. 2027', false, 0], 'onze mois'],
      [pps('2028-01-10'), ['14mois', 'Encore 14 mois', 100, 'P1234567', 'Valable jusqu\'au 10 janv. 2028', false, 0], 'plus d\'un an : anneau plein'],
      [pps('2026-11-20'), ['1mois', 'Encore 1 mois', 8, 'P1234567', 'Valable jusqu\'au 20 nov. 2026', false, 0], '31 jours : un mois'],
      [pps('2026-10-30'), ['10jours', 'Encore 10 jours', 3, 'P1234567', 'Expire le 30 oct. 2026', true, 0], '10 jours : en jours, en Alerte'],
      [pps('2026-10-21'), ['1jour', 'Encore 1 jour', 0, 'P1234567', 'Expire le 21 oct. 2026', true, 0], 'la veille'],
      [pps('2026-09-30'), ['0jour', 'Plus valable', 0, 'P1234567', 'Expiré depuis le 30 sept. 2026', true, 0], 'expiré : anneau vide'],
      [pps(null, null), ['—', null, 0, 'Numéro non renseigné', 'Date de validité non renseignée', false, 0], 'ni numéro ni date']]) {
      const o = await page(avec(l));
      pb.push(egal(attendu, await anneau(o.p), 'carte Mon PPS, ' + quoi), egal(attendu[5], await o.p.evaluate(r => getComputedStyle(document.querySelector('.ac-licence-v')).color === r, ROUGE), 'carte Mon PPS, ' + quoi + ' : validité en Alerte'), egal([], o.erreurs, 'carte Mon PPS, ' + quoi + ' : erreurs JavaScript'));
      await o.ctx.close();
    }
    // La dernière carte de la rangée : à côté des autres, de même hauteur, l'anneau au-dessus dans une colonne étroite ; en ligne sur téléphone et sur toute la largeur d'une tablette.
    for (const [w, enLigne, rang] of [[1200, false, true], [800, true, false], [390, true, false]]) {
      const o = await page(avec(pps('2027-09-30'), x => { x.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Calendrier', 'Nutrition', 'Palmarès', 'Profil']; Object.assign(x.profils[0], { sexe: 'homme', naissance: '1986-03-15', poids: 70, taille: 175, activite: 'peu' }); }), w);
      pb.push(egal([true, enLigne, rang, false], await o.p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), l = r('.ac-licence'), a = r('.ac-licence .nu-anneau'), x = r('.ac-licence-l1'), c = document.querySelector('.ac-rangee').firstElementChild.getBoundingClientRect();
        return [document.querySelector('.ac-rangee').lastElementChild.matches('.ac-licence'), a.right <= x.left, Math.abs(l.top - c.top) < 1 && Math.abs(l.height - c.height) < 1, document.documentElement.scrollWidth > innerWidth]; }), 'carte Mon PPS à ' + w + ' px : dernière de la rangée, ' + (enLigne ? 'en ligne' : 'en colonne') + ', sans débordement'));
      await o.ctx.close();
    }
    // Téléphone : la carte reste, sans « Ajouter des modules » ; la page ne déborde pas ; la carte n'est pas sous la barre d'ajout.
    let d = avec(pps('2026-09-30')), o = await page(d, 390), p = o.p;
    pb.push(egal([true, false, false, true], [await p.isVisible('.ac-licence'), await p.isVisible('.ac-plus-modules'), await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      await p.evaluate(() => { scrollTo(0, document.body.scrollHeight); return document.querySelector('.ac-licence').getBoundingClientRect().bottom <= document.querySelector('.ac-barre').getBoundingClientRect().top; })],
      'téléphone : la carte Mon PPS visible au-dessus de la barre d\'ajout, sans débordement'));
    // L'action mène au site du PPS, la course à sa page ; cocher ouvre la saisie, la case reste vide ; une nouvelle date : l'alerte disparaît.
    pb.push(egal(['https://pps.athle.fr/', '_blank', true, 1], [await p.getAttribute('.ac-regler .ac-jour-nom a[href*="pps"]', 'href'), await p.getAttribute('.ac-regler .ac-jour-nom a[href*="pps"]', 'target'),
      (await p.getAttribute('.ac-jour-ligne:has([data-licence-refaite]) .ac-jour-meta a', 'href')).includes(id(1)), await p.locator('.ac-jour-ligne:has([data-licence-refaite]) .ac-retard').count()], 'à renouveler : le site du PPS, la page de la course, « expiré » en Alerte'));
    await p.click('[data-licence-refaite]'); await p.waitForSelector('.ps-profil [name="fin_j"]');
    pb.push(egal([false, 'P1234567'], [await p.isChecked('[data-licence-refaite]'), await p.inputValue('.ps-profil [name="valeur"]')], 'cocher : la saisie s\'ouvre, la case reste vide'));
    await p.fill('.ps-profil [name="valeur"]', 'P7654321'); await dateTrois(p, '.ps-profil', 'fin', '2027-10-19'); await p.click('.ps-profil [type="submit"]');
    await p.waitForSelector('.ps-profil', { state: 'detached' });
    pb.push(egal([[null, 'Mon PPS'], ['pps', 'P7654321', '2027-10-19']], [await releve(p), (c => [c.licence_type, c.licence_numero, c.licence_fin])(d.ecritures.filter(e => e.table === 'profil_entrainement').pop().corps)], 'nouvelle date rangée : plus d\'alerte'));
    // La carte Mon PPS : en lecture d'abord (numéro, validité, « Copier le numéro »), sans quitter la page ; le crayon ouvre la question, « ‹ » revient.
    const carte = () => p.evaluate(() => { const q = s => { const e = document.querySelector('.ps-profil ' + s); return e ? e.textContent : null; };
      return [q('.fc-libelle'), q('.ps-licence-n'), q('.ps-licence-v'), q('[data-copier]'), document.querySelectorAll('.ps-profil input:not([type="file"])').length, [...document.querySelectorAll('.ps-profil .pc-barre .mrt-rond')].map(b => b.title).join(' ')]; }).then(r => r.map(x => (typeof x === 'string' ? t(x) : x)));
    await p.click('.ac-licence'); await p.waitForSelector('.ps-licence');
    pb.push(egal([['Mon PPS', 'P7654321', 'Valable jusqu\'au 19 oct. 2027', 'Copier le numéro', 0, 'Modifier Fermer'], true], [await carte(), /index\.html/.test(p.url())], 'carte Mon PPS touchée : le numéro en lecture, le crayon à gauche de la croix'));
    await p.evaluate(() => { window.copie = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async x => { window.copie = x; } } }); });
    await p.click('[data-copier]'); await p.waitForFunction(() => document.querySelector('[data-copier]').textContent === 'Numéro copié');
    pb.push(egal('P7654321', await p.evaluate(() => window.copie), '« Copier le numéro » : dans le presse-papiers'));
    await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('refus'); } } }));
    await p.click('[data-copier]'); await p.waitForFunction(() => document.querySelector('.ps-licence .ps-msg').textContent);
    pb.push(egal('Copie impossible : sélectionne le numéro.', t(await p.textContent('.ps-licence .ps-msg')), 'copie refusée par l\'appareil : c\'est dit'));
    await p.click('.ps-profil [data-q="licence"]'); await p.waitForSelector('.ps-profil [name="fin_j"]'); await p.click('.ps-profil [data-q="liste"]'); await p.waitForSelector('.ps-licence');
    await p.click('.ps-profil [data-q="licence"]'); await p.waitForSelector('.ps-profil [name="fin_j"]'); await dateTrois(p, '.ps-profil', 'fin', '2026-10-25'); await p.click('.ps-profil [type="submit"]'); await p.waitForSelector('.ps-licence');
    pb.push(egal(['Expire le 25 oct. 2026', 1], [(await carte())[2], await p.locator('.ps-licence-v.is-alerte').count()], 'crayon, « ‹ », puis une date proche : retour à la lecture, « Expire le… » en Alerte'));
    await p.click('.ps-profil [data-q="licence"]'); await p.click('.ps-profil [data-licence="aucun"]'); await p.waitForSelector('.ps-profil', { state: 'detached' });
    pb.push(egal([null, null], await releve(p), '« Aucun » : la fenêtre se ferme, plus de carte ni d\'alerte'), egal([], o.erreurs, 'Mon PPS : erreurs JavaScript'));
    await o.ctx.close();
    // Évolution 072 pas encore passée : le numéro est rangé sans la date, et c'est dit.
    d = avec({ licence_type: 'pps', licence_numero: null }, x => { x.colonnesAbsentes = ['licence_fin']; }); o = await page(d); p = o.p;
    await p.click('.ac-licence'); await p.waitForSelector('.ps-licence');
    pb.push(egal(['Mon PPS', 'Numéro non renseigné', 'Date de validité non renseignée', null, 0, 'Modifier Fermer'], await carte(), 'PPS sans numéro ni date : c\'est dit, rien à copier'));
    await p.click('.ps-profil [data-q="licence"]'); await p.fill('.ps-profil [name="valeur"]', 'P1234567'); await dateTrois(p, '.ps-profil', 'fin', '2027-10-19'); await p.click('.ps-profil [type="submit"]'); await p.waitForSelector('.mrt-dialogue-cadre');
    pb.push(egal('Numéro enregistré, mais pas la date de validité : la base n\'est pas à jour (une évolution SQL reste à passer).', t(await p.textContent('#mrt-dialogue-q')), 'base sans l\'évolution 072 : la date n\'est pas rangée, c\'est dit'));
    await p.click('.mrt-dialogue [data-r="oui"]'); await p.waitForFunction(() => document.querySelector('.ps-licence-n') && document.querySelector('.ps-licence-n').textContent === 'P1234567');
    pb.push(egal('Date de validité non renseignée', (await carte())[2], 'base sans l\'évolution 072 : le numéro seul'));
    await o.ctx.close();
    // Espace d'un autre : ni alerte ni carte, même si sa licence (ou la sienne) est à renouveler.
    const autre = '00000000-0000-0000-0000-00000000000b';
    d = avec(pps('2026-09-30'), x => { x.courses.forEach(c => { c.utilisateur = autre; }); x.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
      x.preferences.push({ utilisateur: autre, theme: 'bleu-orange', course_cap: null, modules: null, palmares_groupe: false }); });
    o = await ouvrir(nav, 'index.html', 1200, d, { 'mrt-vue': autre }, PARIS); await o.p.waitForSelector('.ac-aujourdhui'); await o.p.waitForTimeout(250);
    pb.push(egal([1, null, null], [await o.p.locator('.ac-course').count(), ...(await releve(o.p))], 'espace partagé : ni alerte ni « Mon PPS »'));
    await o.ctx.close();
    return pb;
  },
  async preferences(nav, db0) {
    // Jeu d'essai : Trail du Lac, Course A (option), Trail des Crêtes à venir ; Course B à surveiller ; les courues.
    const db = JSON.parse(JSON.stringify(db0));
    const renomme = { '21': ['Course A', 'option'], '23': ['Course B', 'a_surveiller'] };
    db.courses = db.courses.filter(c => c.etat !== 'a_venir' || /(20|21|23|40)$/.test(c.id));
    db.courses.forEach(c => { const r = renomme[c.id.slice(-2)]; if (r) [c.course, c.statut] = r; });
    const pb = [];
    let { p, ctx, erreurs } = await ouvrir(nav, 'profil.html#reglages', 1200, db);
    // Les rubriques sont repliées (audit, lot 5b, contrôlé dans le groupe accueil) : on les déplie toutes pour en lire le contenu.
    const deplier = async () => { await p.waitForSelector('#bloc-modules .pref-modules', { state: 'attached' }); await p.evaluate(() => document.querySelectorAll('.pref-ouvert').forEach(e => { e.hidden = false; })); };
    await deplier();
    const q = (sel, f) => p.evaluate(([s, fn]) => new Function('x', 'return ' + fn)(document.querySelector(s)), [sel, f]);
    // Les modules du menu, après l'Accueil (toujours en premier, contrôlé à part).
    const menu = () => p.evaluate(() => [...document.querySelectorAll('.mrt-tab')].map(t => t.getAttribute('aria-label') || t.textContent));
    // Attend la réponse de la base (vraie attente : la date du jour est figée).
    const attendre = async () => {
      for (let i = 0; i < 80; i++) {
        await p.waitForTimeout(25);
        if (!(await p.evaluate(() => [...document.querySelectorAll('.pref-msg')].some(m => m.textContent === 'Enregistrement…')))) return;
      }
    };
    const recharger = async () => { await p.reload(); await p.waitForSelector('html[data-mrt-donnees]'); await p.clock.runFor(1500); await deplier(); };
    // Le cap se lit dans l'en-tête de l'Accueil (les Préférences n'ont pas d'en-tête).
    // L'en-tête s'affiche d'abord depuis la copie gardée de la visite : on lit après la lecture des données (data-mrt-donnees), sinon l'ancien cap.
    const capEnTete = async () => {
      await p.goto(RACINE + 'index.html'); await p.waitForSelector('.mrt-header'); await p.waitForSelector('html[data-mrt-donnees]'); await p.clock.runFor(1500);
      const cap = await q('h1 em', 'x.textContent');
      await p.goto(RACINE + 'profil.html#reglages'); await p.waitForSelector('html[data-mrt-donnees]'); await p.clock.runFor(1500); await deplier();
      return cap;
    };
    pb.push(egal([true, true, false, true], await p.evaluate(() => { const g = document.querySelector('.mrt-barre .mrt-gear');
      return [g.getAttribute('href').endsWith('profil.html'), g.classList.contains('is-on'), !!document.querySelector('.mrt-header'), !!document.querySelector('.mrt-barre')]; }), 'pastille dans la barre fine, page sans en-tête'));
    pb.push(egal(false, (await menu()).some(t => /Préférences/.test(t)), 'Préférences hors des modules du menu'));
    pb.push(egal(['Le coureur', 'Strava', 'Réglages', 'Thème', 'Ton des textes', 'Objectif principal', 'Modules', 'Compte', 'Partage'], await p.evaluate(() => [...document.querySelectorAll('main h2, .pref-nom')].filter(h => !h.closest('[hidden]')).map(h => h.textContent)), 'Mon profil : Le coureur, puis Réglages ; ordre des blocs'));
    pb.push(egal(['Bleu et orange', 'Vert et rose', 'Violet et turquoise', 'Blanc et orange', 'Noir et orange', 'Automatique · blanc ou noir selon le réglage de l\'appareil'],
      await p.evaluate(() => [...document.querySelectorAll('#bloc-theme .pref-tuile')].map(l => l.textContent.replace('✓', ''))), 'thèmes : trois en couleurs, blanc, noir, Automatique'));

    // Thème
    pb.push(egal('bleu-orange', await q('input[name=theme]:checked', 'x.value'), 'thème coché à l\'ouverture'));
    await p.click('.pref-tuile:has(input[value="vert-rose"])'); await attendre();
    pb.push(egal(true, await q('html', 'x.classList.contains("t-vert-rose")'), 'vert et rose appliqué aussitôt'));
    pb.push(egal('Enregistré.', await q('#bloc-theme .pref-msg', 'x.textContent'), 'thème, message'));
    await recharger();
    pb.push(egal('vert-rose', await q('input[name=theme]:checked', 'x.value'), 'thème après rechargement'));
    await p.goto(RACINE + 'index.html'); await p.waitForSelector('.mrt-header'); await p.waitForSelector('html[data-mrt-donnees]'); await p.clock.runFor(1500);
    pb.push(egal(true, await q('html', 'x.classList.contains("t-vert-rose")'), 'accueil en vert et rose'));
    await p.goto(RACINE + 'profil.html?t=violet-turquoise#reglages'); await p.waitForSelector('html[data-mrt-donnees]'); await p.clock.runFor(1500); await deplier();
    pb.push(egal(true, await q('html', 'x.classList.contains("t-vert-rose")'), '?t=… sans effet'));

    // Ton des textes : neutre par défaut, un exemple de deux phrases dessous, enregistré, conservé, jamais de « vous ».
    pb.push(egal(['Coach proche, encourageant', 'Coach neutre, factuel', 'Coach exigeant, direct'], await p.evaluate(() => [...document.querySelectorAll('#bloc-ton .pref-tuile')].map(l => l.textContent.replace('✓', ''))), 'ton : trois choix'));
    pb.push(egal('neutre', await q('input[name=ton]:checked', 'x.value'), 'ton coché à l\'ouverture : neutre'));
    const exemple = () => q('#ton-exemple', 'x.textContent');
    pb.push(egal(true, /^12 km à 5:10\/km, contre 8 km/.test(await exemple()), 'ton neutre : exemple'));
    await p.click('.pref-tuile:has(input[name=ton][value="proche"])'); await attendre();
    pb.push(egal(true, /^Belle séance/.test(await exemple()), 'ton proche : exemple aussitôt'));
    pb.push(egal(['proche', 'Enregistré.'], [db.preferences[0].ton_textes, await q('#bloc-ton .pref-msg', 'x.textContent')], 'ton : rangé, message'));
    await recharger();
    pb.push(egal('proche', await q('input[name=ton]:checked', 'x.value'), 'ton après rechargement'));
    await p.click('.pref-tuile:has(input[name=ton][value="exigeant"])'); await attendre();
    pb.push(egal(true, /pas d'exception\.$/.test(await exemple()) && !/\bvous\b|\bvotre\b/i.test(await exemple()), 'ton exigeant : exemple, au tutoiement'));

    // Menu
    pb.push(egal(["En un coup d'", true], await p.evaluate(() => [document.querySelector('.mrt-tab').textContent, !!document.querySelector('.mrt-tab .mrt-picto')]), 'menu : En un coup d\'œil en premier, « œil » en picto'));
    // Menu par défaut : le socle ; Modules : les options, décochées.
    const construits = ['En un coup d\'œil', 'Ma saison', 'Mon calendrier', 'Mon palmarès'];
    pb.push(egal(construits, await menu(), 'menu par défaut : le socle'));
    pb.push(egal(0, await p.locator('.pref-modules input[type="checkbox"]:checked').count(), 'Modules : Mon plan, Ma nutrition, Mes stats décochés par défaut'));
    await p.check('.pref-modules [data-nom="Stats"]'); await attendre();
    await recharger();
    pb.push(egal([construits.concat('Mes stats'), true], [await menu(), await p.isChecked('.pref-modules [data-nom="Stats"]')], 'Mes stats activée : au bout du menu, gardée après rechargement'));
    await p.uncheck('.pref-modules [data-nom="Stats"]'); await attendre();
    pb.push(egal(construits, await menu(), 'Mes stats retirée'));

    // Cap (Préparation, § 5.0) : seuls les Objectifs à venir se choisissent ; par défaut, le dernier. Le Trail du Lac devient un Objectif.
    db.courses.find(c => c.course === 'Trail du Lac').role = 'objectif';
    await recharger();
    const options = await p.evaluate(() => [...document.querySelectorAll('#bloc-cap option')].map(o => o.textContent));
    pb.push(egal('Par défaut : le dernier Objectif (Trail des Crêtes)', options[0], 'cap, premier choix'));
    pb.push(egal(['Trail du Lac', 'Course A', 'Trail des Crêtes'], options.slice(1).map(o => o.split(' · ')[0]), 'cap : toutes les courses à venir (Saison s\'utilise sans Mon plan) ; par défaut le dernier Objectif'));
    await p.selectOption('#bloc-cap select', { label: options[1] }); await attendre();
    pb.push(egal('Trail du Lac', await capEnTete(), 'cap Trail du Lac dans l\'en-tête'));
    pb.push(egal(options[1], await q('#bloc-cap select', 'x.selectedOptions[0].textContent'), 'cap après rechargement'));
    db.courses.find(c => c.course === 'Trail du Lac').etat = 'abandonnee';
    pb.push(egal('Trail des Crêtes', await capEnTete(), 'cap abandonné : retour au défaut'));
    pb.push(egal('', await q('#bloc-cap select', 'x.value'), 'cap abandonné : liste sur « Par défaut »'));
    db.courses.find(c => c.course === 'Trail du Lac').etat = 'a_venir';
    await recharger();
    await p.selectOption('#bloc-cap select', ''); await attendre();
    pb.push(egal('Trail des Crêtes', await capEnTete(), 'cap par défaut'));
    db.courses.find(c => c.course === 'Trail du Lac').role = 'preparatoire';

    // Échec d'enregistrement
    db.panne = true;
    await p.click('.pref-tuile:has(input[value="bleu-orange"])'); await attendre();
    pb.push(egal('Enregistrement impossible pour l\'instant.', await q('#bloc-theme .pref-msg', 'x.textContent'), 'panne, message'));
    pb.push(egal('vert-rose', await q('input[name=theme]:checked', 'x.value'), 'panne, thème inchangé'));
    db.panne = false;
    pb.push(egal([], erreurs, 'erreurs JavaScript'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'preferences.png'), fullPage: true });
    await ctx.close();

    // Site partagé en lecture seule
    const autre = '00000000-0000-0000-0000-00000000000b';
    db.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
    ({ p, ctx, erreurs } = await ouvrir(nav, 'profil.html#partage', 1200, db, { 'mrt-vue': autre }));
    const corps = await p.evaluate(() => ['bloc-theme', 'bloc-modules', 'bloc-cap', 'bloc-ton'].map(id => document.querySelector('#' + id + ' .pref-corps').textContent));
    pb.push(egal(Array(4).fill('Reviens à ton espace pour modifier tes réglages.'), corps, 'lecture seule'));
    pb.push(egal(true, await p.locator('#form-partage input').isEditable(), 'lecture seule, partage utilisable'));
    await ctx.close();

    // Téléphone
    ({ p, ctx, erreurs } = await ouvrir(nav, 'profil.html#reglages', 390, db));
    pb.push(egal(false, await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), 'téléphone, débordement horizontal'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'preferences-telephone.png'), fullPage: true });
    await ctx.close();
    return pb;
  },

  async connexion(nav, db0) {
    const pb = [];
    const ADRESSE = 'essai@exemple.fr', MDP = 'phrase-de-passe-essai', NEUF = 'une-autre-phrase-de-passe';
    const neuve = (extra = {}) => { const d = JSON.parse(JSON.stringify(db0)); d.ecritures = []; d.auth = Object.assign({ mdp: { [ADRESSE]: MDP }, appels: [], maintenant: AUJOURDHUI }, extra); return d; };
    // Visiteur sans session : la page est ouverte directement, sans le jeton posé par ouvrir().
    const visiteur = async (page, d, largeur = 1200) => {
      const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, timezoneId: PARIS.fuseau });
      await ctx.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: LIB, contentType: 'application/javascript' }));
      await simulerBase(ctx, d);
      const p = await ctx.newPage();
      const erreurs = [];
      p.on('pageerror', e => erreurs.push(e.message));
      await p.goto(RACINE + page);
      return { p, ctx, erreurs };
    };
    const message = p => p.locator('#message').textContent();
    const qui = d => d.auth.appels.map(a => a.methode + ' ' + a.chemin);

    // Sans connexion : renvoi vers la page de connexion ; page sans en-tête ni menu.
    let d = neuve({ maintenant: null });
    let { p, ctx, erreurs } = await visiteur('index.html', d);
    await p.waitForURL(/connexion\.html/);
    pb.push(egal({ champs: ['email', 'password'], bouton: 'Se connecter', oubli: 'Mot de passe oublié ?', entete: 0, menu: 0, captcha: 0, ancien: false },
      { champs: await p.evaluate(() => [document.getElementById('email').type, document.getElementById('mdp').type]), bouton: await p.locator('button[type="submit"]').textContent(),
        oubli: await p.locator('#oubli').textContent(), entete: await p.locator('.mrt-header').count(), menu: await p.locator('.mrt-nav').count(),
        captcha: await p.locator('#captcha > *').count(), ancien: /lien de connexion|Pas de mot de passe/.test(await p.locator('main').textContent()) }, 'connexion : adresse, mot de passe, bouton, sans en-tête ni menu ni lien magique'));
    // Œil : affiche puis masque.
    await p.fill('#mdp', 'secret');
    await p.click('.mrt-oeil');
    const vu = await p.evaluate(() => [document.getElementById('mdp').type, document.querySelector('.mrt-oeil').getAttribute('aria-pressed')]);
    await p.click('.mrt-oeil');
    pb.push(egal([['text', 'true'], 'password'], [vu, await p.evaluate(() => document.getElementById('mdp').type)], 'œil : affiche puis masque le mot de passe'));
    // Mauvais mot de passe et adresse inconnue : exactement le même message.
    await p.fill('#email', ADRESSE); await p.fill('#mdp', 'mauvais-mot-de-passe');
    await p.click('button[type="submit"]');
    await p.waitForFunction(() => /incorrect/.test(document.getElementById('message').textContent));
    const mauvais = await message(p);
    await p.fill('#email', 'inconnu@exemple.fr');
    await p.click('button[type="submit"]');
    await p.waitForFunction(() => /incorrect/.test(document.getElementById('message').textContent) && !document.querySelector('button[type="submit"]').disabled);
    pb.push(egal(['Adresse ou mot de passe incorrect.', 'Adresse ou mot de passe incorrect.'], [mauvais, await message(p)], 'mauvais mot de passe et adresse inconnue : même message'));
    // Mot mal retiré par le navigateur ? Non : le champ garde sa saisie, le bon mot de passe connecte et mène à l'accueil.
    await p.fill('#email', ADRESSE); await p.fill('#mdp', MDP);
    await p.click('button[type="submit"]');
    await p.waitForURL(/index\.html/);
    await p.waitForSelector('html[data-mrt-donnees]');
    pb.push(egal([true, 'password token'], [/index\.html/.test(p.url()), qui(d).filter(x => /token/.test(x)).length === 3 ? 'password token' : qui(d).join()], 'bon mot de passe : connecté, direction l\'accueil'));
    pb.push(egal([], erreurs, 'connexion, erreurs JavaScript'));
    await ctx.close();

    // Mot de passe oublié : champ vide refusé ; même réponse pour une adresse connue ou inconnue ; lien de retour sur la page « nouveau mot de passe ».
    d = neuve({ maintenant: null });
    ({ p, ctx, erreurs } = await visiteur('connexion.html', d));
    await p.click('#oubli');
    pb.push(egal('Saisis ton adresse e-mail.', await message(p), 'mot de passe oublié : adresse vide refusée'));
    const envoi = async adresse => { await p.fill('#email', adresse); await p.click('#oubli'); await p.waitForFunction(() => /e-mail vient/.test(document.getElementById('message').textContent)); return message(p); };
    const connu = await envoi(ADRESSE), inconnu = await envoi('inconnu@exemple.fr');
    pb.push(egal(['Si un compte existe pour cette adresse, un e-mail vient d\'être envoyé.', true], [connu, connu === inconnu], 'mot de passe oublié : même réponse pour une adresse connue ou inconnue'));
    const recup = d.auth.appels.filter(a => a.chemin === 'recover');
    pb.push(egal([2, true], [recup.length, recup.every(a => /redirect_to=[^&]*nouveau-mot-de-passe\.html/.test(a.requete))], 'mot de passe oublié : deux demandes, lien de retour vers la page du nouveau mot de passe'));
    pb.push(egal([], erreurs, 'mot de passe oublié, erreurs JavaScript'));
    await ctx.close();

    // Contrôle anti-robot refusé par Supabase : dit tel quel, à la connexion comme pour « Mot de passe oublié ? ».
    d = neuve({ maintenant: null, captchaRefuse: true });
    ({ p, ctx } = await visiteur('connexion.html', d));
    await p.fill('#email', ADRESSE); await p.click('#oubli');
    await p.waitForFunction(() => /anti-robot/.test(document.getElementById('message').textContent));
    const refusOubli = await message(p);
    await p.fill('#mdp', MDP); await p.click('button[type="submit"]');
    await p.waitForFunction(() => /anti-robot/.test(document.getElementById('message').textContent) && !document.querySelector('button[type="submit"]').disabled);
    pb.push(egal(['Contrôle anti-robot non validé : réessaie.', 'Contrôle anti-robot non validé : réessaie.'], [refusOubli, await message(p)], 'anti-robot refusé : dit pour « Mot de passe oublié ? » et pour la connexion'));
    await ctx.close();

    // Lien reçu : nouveau mot de passe (14 caractères au moins, deux saisies identiques) ; autres appareils déconnectés ; accueil.
    d = neuve({ maintenant: null });
    const lien = '#access_token=essai&refresh_token=essai&expires_in=3600&token_type=bearer&type=recovery';
    ({ p, ctx, erreurs } = await visiteur('nouveau-mot-de-passe.html' + lien, d));
    await p.waitForSelector('#form-mdp:not([hidden])');
    await p.fill('#mdp', 'treize-caract'); await p.fill('#mdp2', 'treize-caract');
    await p.click('button[type="submit"]');
    pb.push(egal('Au moins 14 caractères.', await message(p), 'nouveau mot de passe : 13 caractères refusés'));
    await p.fill('#mdp', NEUF); await p.fill('#mdp2', NEUF + 'x');
    await p.click('button[type="submit"]');
    pb.push(egal('Les deux saisies sont différentes.', await message(p), 'nouveau mot de passe : confirmation différente refusée'));
    pb.push(egal(false, qui(d).includes('PUT user'), 'nouveau mot de passe : rien d\'enregistré tant qu\'une erreur demeure'));
    await p.fill('#mdp2', NEUF);
    await p.click('button[type="submit"]');
    await p.waitForURL(/index\.html/);
    pb.push(egal([NEUF, true, true], [d.auth.mdp[ADRESSE], d.auth.appels.some(a => a.chemin === 'logout' && /scope=others/.test(a.requete)), /index\.html/.test(p.url())],
      'nouveau mot de passe : enregistré, autres appareils déconnectés, direction l\'accueil'));
    pb.push(egal([], erreurs, 'nouveau mot de passe, erreurs JavaScript'));
    await ctx.close();
    // Lien périmé ou déjà utilisé.
    d = neuve({ maintenant: null });
    ({ p, ctx } = await visiteur('nouveau-mot-de-passe.html#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired', d));
    await p.waitForFunction(() => /expiré/.test(document.getElementById('message').textContent));
    pb.push(egal([ 'Lien expiré : demande-en un nouveau.', true], [await message(p), await p.locator('#form-mdp').isHidden()], 'lien périmé : « Lien expiré », pas de formulaire'));
    await ctx.close();

    // Créer un compte (spécification générale, § 3, C1 à C15). Réglages du site remplacés au chargement : inscription ouverte ou non, politique de confidentialité.
    const reglages = reglagesSite;
    const inscrit = async (page, d, r) => {
      const ctx = await nav.newContext({ viewport: { width: 390, height: 900 }, timezoneId: PARIS.fuseau });
      await ctx.route('https://cdn.jsdelivr.net/**', x => x.fulfill({ body: LIB, contentType: 'application/javascript' }));
      await ctx.addInitScript(reglages(r));
      await simulerBase(ctx, d);
      const p = await ctx.newPage();
      const erreurs = [];
      p.on('pageerror', e => erreurs.push(e.message));
      await p.goto(RACINE + page);
      return { p, ctx, erreurs };
    };
    // Inscription fermée (réglage du site) : pas de lien sur la connexion ; la page dit que ce n'est pas ouvert, sans formulaire.
    d = neuve({ maintenant: null });
    ({ p, ctx } = await inscrit('connexion.html', d, { inscription: false }));
    pb.push(egal(false, await p.locator('#inscription').isVisible(), 'inscription fermée : pas de « Créer un compte » sur la connexion'));
    await p.goto(RACINE + 'creer-compte.html');
    await p.waitForFunction(() => /pas encore ouvertes/.test(document.getElementById('message').textContent));
    pb.push(egal(['Les inscriptions ne sont pas encore ouvertes.', true], [await message(p), await p.locator('#form-compte').isHidden()], 'inscription fermée : message, pas de formulaire'));
    await ctx.close();
    // Inscription ouverte : lien sur la connexion ; champs, étoiles, case de confidentialité absente sans politique.
    d = neuve({ maintenant: null });
    ({ p, ctx, erreurs } = await inscrit('connexion.html', d, { inscription: true, confidentialite: '' }));
    pb.push(egal([true, 'creer-compte.html'], [await p.locator('#inscription').isVisible(), await p.getAttribute('#inscription', 'href')], 'inscription ouverte : « Créer un compte » sur la connexion'));
    await p.click('#inscription');
    await p.waitForSelector('#form-compte:not([hidden])');
    pb.push(egal({ libelles: ['Prénom*', 'Nom*', 'Adresse e-mail*', 'Mot de passe*', 'Confirmation*'], cote: true, oeils: 2, accord: false, bouton: 'Créer mon compte', retour: 'Déjà un compte ? Se connecter', entete: 0 },
      await p.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(); return {
        libelles: [...document.querySelectorAll('#form-compte > label:not(.cc-accord), .cc-ligne label')].map(l => l.textContent).sort((a, b) => ['Prénom*', 'Nom*', 'Adresse e-mail*', 'Mot de passe*', 'Confirmation*'].indexOf(a) - ['Prénom*', 'Nom*', 'Adresse e-mail*', 'Mot de passe*', 'Confirmation*'].indexOf(b)),
        cote: Math.abs(r('prenom').top - r('nom').top) < 1 && r('prenom').right < r('nom').left, oeils: document.querySelectorAll('#form-compte .mrt-oeil').length,
        accord: !document.getElementById('accord').hidden, bouton: document.querySelector('#form-compte button[type="submit"]').textContent,
        retour: document.getElementById('retour').textContent, entete: document.querySelectorAll('.mrt-header').length }; }),
      'créer un compte : cinq champs obligatoires, prénom et nom côte à côte à 390 px, deux yeux, pas de case sans politique'));
    const creer = async (v) => { for (const [k, x] of Object.entries(v)) await p.fill('#' + k, x); await p.click('#form-compte button[type="submit"]'); return message(p); };
    const base = { prenom: 'Camille', nom: 'Essai', email: 'nouveau@exemple.fr', mdp: NEUF, mdp2: NEUF };
    pb.push(egal(['Remplis les champs obligatoires.', 'Au moins 14 caractères.', 'Les deux saisies sont différentes.', 'Différent de l\'adresse e-mail.', false],
      [await creer(Object.assign({}, base, { nom: ' ' })), await creer(Object.assign({}, base, { mdp: 'treize-caract', mdp2: 'treize-caract' })),
        await creer(Object.assign({}, base, { mdp2: NEUF + 'x' })), await creer(Object.assign({}, base, { email: 'adresse-longue@exemple.fr', mdp: 'adresse-longue@exemple.fr', mdp2: 'adresse-longue@exemple.fr' })),
        qui(d).includes('POST signup')],
      'créer un compte : champ vide, 13 caractères, saisies différentes, mot de passe égal à l\'adresse refusés ; rien d\'envoyé'));
    await creer(base);
    await p.waitForFunction(() => /confirmation vient/.test(document.getElementById('message').textContent));
    const insc = d.auth.appels.filter(a => a.chemin === 'signup');
    pb.push(egal([1, { prenom: 'Camille', nom: 'Essai' }, 'nouveau@exemple.fr', true, 'Si l\'adresse est valide, un e-mail de confirmation vient d\'être envoyé. Ouvre le lien pour accéder à ton espace.', true],
      [insc.length, insc[0] && insc[0].corps.data, insc[0] && insc[0].corps.email, !!insc[0] && /redirect_to=[^&]*connexion\.html%3Fconfirme%3D1/.test(insc[0].requete), await message(p), await p.locator('#form-compte').isHidden()],
      'créer un compte : prénom et nom envoyés, retour vers la connexion, message neutre, formulaire masqué'));
    pb.push(egal([], erreurs, 'créer un compte, erreurs JavaScript'));
    await ctx.close();
    // Politique de confidentialité renseignée : la case s'affiche et doit être cochée.
    d = neuve({ maintenant: null });
    ({ p, ctx } = await inscrit('creer-compte.html', d, { inscription: true, confidentialite: 'confidentialite.html' }));
    await p.waitForSelector('#form-compte:not([hidden])');
    const refus = await creer(base);
    await p.check('#accepte');
    await p.click('#form-compte button[type="submit"]');
    const refusSante = await message(p);
    await p.check('#accepte-sante');
    await p.click('#form-compte button[type="submit"]');
    await p.waitForFunction(() => /confirmation vient/.test(document.getElementById('message').textContent));
    const envoiAccords = d.auth.appels.filter(a => a.chemin === 'signup');
    pb.push(egal([[true, true], 'confidentialite.html', 'Accepte la politique de confidentialité.', 'Accepte l\'enregistrement de tes données de santé : le plan et la nutrition en dépendent.', 1, true],
      [await p.evaluate(() => [!document.getElementById('accord').hidden, !document.getElementById('accord-sante').hidden]), await p.getAttribute('#lien-confidentialite', 'href'), refus, refusSante, envoiAccords.length,
        !!envoiAccords[0] && !!envoiAccords[0].corps.data.accord_confidentialite && !!envoiAccords[0].corps.data.accord_sante],
      'créer un compte : politique et données de santé, deux cases, refus tant que l\'une manque ; dates des accords gardées avec le compte'));
    await ctx.close();
    // Inscriptions désactivées dans Supabase alors que le site les ouvre : message clair, pas de plantage.
    d = neuve({ maintenant: null, fermee: true });
    ({ p, ctx } = await inscrit('creer-compte.html', d, { inscription: true, confidentialite: '' }));
    await p.waitForSelector('#form-compte:not([hidden])');
    await creer(base);
    await p.waitForFunction(() => /pas encore ouvertes/.test(document.getElementById('message').textContent));
    pb.push(egal(['Les inscriptions ne sont pas encore ouvertes.', false], [await message(p), await p.locator('button[type="submit"]').isDisabled()], 'créer un compte : refusé par Supabase, « pas encore ouvertes »'));
    await ctx.close();
    // Lien de confirmation : la session ouverte par Supabase est refermée ; adresse préremplie, message, on reste sur la connexion.
    d = neuve({ maintenant: null });
    ({ p, ctx, erreurs } = await visiteur('connexion.html?confirme=1#access_token=essai&refresh_token=essai&expires_in=3600&token_type=bearer&type=signup', d));
    await p.waitForFunction(() => /Adresse confirmée/.test(document.getElementById('message').textContent));
    await p.waitForTimeout(300);
    pb.push(egal(['Adresse confirmée, tu peux te connecter.', 'essai@exemple.fr', true, true], [await message(p), await p.inputValue('#email'), qui(d).includes('POST logout'), /connexion\.html$/.test(p.url())],
      'lien de confirmation : déconnecté, adresse préremplie, « Adresse confirmée », on reste sur la connexion'));
    pb.push(egal([], erreurs, 'lien de confirmation, erreurs JavaScript'));
    await ctx.close();
    d = neuve({ maintenant: null });
    ({ p, ctx } = await visiteur('connexion.html?confirme=1#error=access_denied&error_code=otp_expired', d));
    await p.waitForFunction(() => /expiré/.test(document.getElementById('message').textContent));
    pb.push(egal('Lien expiré : crée de nouveau ton compte avec la même adresse pour en recevoir un autre.', await message(p), 'lien de confirmation périmé : message'));
    await ctx.close();

    // Préférences : changer le mot de passe.
    d = neuve();
    ({ p, ctx, erreurs } = await ouvrir(nav, 'profil.html#bloc-compte', 1200, d, {}, PARIS));
    const msgPref = () => p.locator('#mdp-msg').textContent();
    const saisir = async (actuel, nouveau, confirmation) => { await p.fill('#mdp-actuel', actuel); await p.fill('#mdp-nouveau', nouveau); await p.fill('#mdp-confirmation', confirmation); await p.click('#form-mdp button[type="submit"]'); };
    pb.push(egal([true, true], [await p.locator('#mdp-ouvrir').isVisible(), await p.locator('#form-mdp').isHidden()], 'Préférences : « Changer le mot de passe », formulaire replié'));
    await p.click('#mdp-ouvrir');
    pb.push(egal(['Mot de passe actuel', 'Nouveau mot de passe', 'Confirmation'], await p.evaluate(() => [...document.querySelectorAll('#form-mdp label')].map(l => l.textContent)), 'Préférences : trois champs'));
    await saisir(MDP, 'treize-caract', 'treize-caract');
    pb.push(egal('Au moins 14 caractères.', await msgPref(), 'Préférences : 13 caractères refusés'));
    await saisir(MDP, NEUF, NEUF + 'x');
    pb.push(egal('Les deux saisies sont différentes.', await msgPref(), 'Préférences : confirmation différente refusée'));
    await saisir('pas-le-bon-mot-de-passe', NEUF, NEUF);
    await p.waitForFunction(() => /actuel incorrect/.test(document.getElementById('mdp-msg').textContent));
    pb.push(egal([MDP, false], [d.auth.mdp[ADRESSE], qui(d).includes('PUT user')], 'Préférences : mot de passe actuel incorrect, rien de modifié'));
    await saisir(MDP, MDP, MDP);
    await p.waitForFunction(() => /différent de l'actuel/.test(document.getElementById('mdp-msg').textContent));
    pb.push(egal('Choisis un mot de passe différent de l\'actuel.', await msgPref(), 'Préférences : nouveau identique à l\'actuel refusé'));
    await saisir(MDP, NEUF, NEUF);
    await p.waitForFunction(() => /Mot de passe modifié/.test(document.getElementById('mdp-msg').textContent));
    pb.push(egal([NEUF, true, true, 'Mot de passe modifié.'], [d.auth.mdp[ADRESSE], await p.locator('#form-mdp').isHidden(), d.auth.appels.some(a => a.chemin === 'logout' && /scope=others/.test(a.requete)), await msgPref()],
      'Préférences : mot de passe modifié, formulaire replié, autres appareils déconnectés'));
    pb.push(egal([], erreurs, 'Préférences, mot de passe, erreurs JavaScript'));
    await ctx.close();
    return pb;
  },
  // Logo (design, § 5) : à la place du nom sur les trois pages publiques, sans déborder ni chasser « Se connecter » du premier écran ; icône du site et aperçu d'un lien sur chaque page ;
  // le coureur dans l'en-tête et la barre fine (§ 4 et 8) et en tête des e-mails (§ 13).
  async logo(nav, db0) {
    const pb = [], SITE = path.resolve(DOSSIER, '../..'), lire = f => fs.readFileSync(path.join(SITE, f));
    for (const [largeur, hauteur, attendu] of [[320, 568, 176], [390, 664, 176], [1200, 800, 208]]) {
      await Promise.all(['connexion.html', 'creer-compte.html', 'nouveau-mot-de-passe.html'].map(async page => {
        const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur } }), d = JSON.parse(JSON.stringify(db0)); d.ecritures = []; d.auth = { mdp: {}, appels: [], maintenant: null };
        await ctx.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: LIB, contentType: 'application/javascript' }));
        await simulerBase(ctx, d);
        const p = await ctx.newPage(); await p.goto(RACINE + page); await p.waitForFunction(() => document.querySelector('h1 img').complete);
        pb.push(egal({ nom: 'MyRunTools', charge: true, largeur: attendu, deforme: false, centre: true, deborde: false }, await p.evaluate(() => { const i = document.querySelector('h1 img'), r = i.getBoundingClientRect(), m = document.querySelector('main').getBoundingClientRect();
          return { nom: i.alt, charge: i.naturalWidth > 0, largeur: Math.round(r.width), deforme: Math.abs(r.width / r.height - i.naturalWidth / i.naturalHeight) > 0.02, centre: Math.abs((r.left + r.right) - (m.left + m.right)) < 2,
            deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth }; }), page + ' (' + largeur + ' px) : le logo'));
        // Le contrôle anti-robot (65 px, absent du banc) : sa place est simulée.
        if (page === 'connexion.html' && largeur === 390) pb.push(egal(true, await p.evaluate(() => { document.getElementById('captcha').style.height = '65px'; return document.querySelector('button[type="submit"]').getBoundingClientRect().bottom <= innerHeight; }), 'connexion (390 × 664 px) : « Se connecter » visible sans défiler, anti-robot compris'));
        await ctx.close();
      }));
    }
    pb.push(egal(true, lire('composants/images/logo-myruntools.webp').length < 80 * 1024, 'logo : moins de 80 Ko'));
    const LIENS = ['<link rel="icon" href="favicon.ico" sizes="48x48">', '<link rel="icon" href="composants/images/icone-192.png" type="image/png" sizes="192x192">', '<link rel="apple-touch-icon" href="composants/images/icone-180.png">', '<meta name="apple-mobile-web-app-title" content="MyRunTools">'];
    pb.push(egal([], fs.readdirSync(SITE).filter(f => f.endsWith('.html') && !LIENS.every(l => lire(f).includes(l))), 'chaque page porte les icônes du site'));
    pb.push(egal([192, 192, 180, 180], ['icone-192.png', 'icone-180.png'].flatMap(f => { const b = lire('composants/images/' + f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }), 'icônes : tailles annoncées'));
    const ico = lire('favicon.ico');
    pb.push(egal([1, [16, 32, 48]], [ico.readUInt16LE(2), Array.from({ length: ico.readUInt16LE(4) }, (_, n) => ico[6 + 16 * n]).sort((x, y) => x - y)], 'favicon.ico : 16, 32 et 48 px'));
    // Le coureur dans l'en-tête et la barre fine : ordinateur seulement, en Texte (lisible sur le thème blanc), sans agrandir la barre ; il mène à la page de démarrage.
    for (const [theme, largeur] of [['bleu-orange', 1200], ['blanc-orange', 1200], ['bleu-orange', 390]]) {
      const d = JSON.parse(JSON.stringify(db0)); d.preferences[0].theme = theme;
      await Promise.all([['index.html', '.mrt-header .mrt-nom', 24], ['palmares.html', '.mrt-barre .mrt-barre-cap', 20]].map(async ([page, ou, cote]) => {
        const o = await ouvrir(nav, page, largeur, d);
        const vu = await o.p.evaluate(ou => { const a = document.querySelector(ou), s = a.querySelector('.mrt-coureur'), r = s.getBoundingClientRect(), b = document.querySelector('.mrt-barre-in');
          return { cotes: [r.width, r.height].map(Math.round), texte: getComputedStyle(s).color === getComputedStyle(document.body).color, avant: a.firstElementChild === s, lien: a.getAttribute('href'), barre: b ? Math.round(b.getBoundingClientRect().height) : 32, muet: s.getAttribute('aria-hidden'),
            autres: [...document.querySelectorAll('.mrt-coureur')].filter(x => x.getClientRects().length).length, deborde: document.documentElement.scrollWidth > innerWidth }; }, ou);
        const tel = largeur <= 600;
        pb.push(egal({ cotes: tel ? [0, 0] : [cote, cote], texte: true, avant: true, lien: 'index.html', barre: tel && page !== 'index.html' ? 0 : 32, muet: 'true', autres: tel ? 0 : 1, deborde: false }, vu, page + ' (' + largeur + ' px, ' + theme + ') : le coureur'));
        pb.push(egal([], o.erreurs, page + ' (' + largeur + ' px, ' + theme + ') : erreurs JavaScript'));
        await o.ctx.close();
      }));
    }
    // E-mails (design, § 13) : le coureur vient du site, le nom reste écrit quand les images sont bloquées.
    for (const f of fs.readdirSync(path.join(SITE, 'supabase/emails')).filter(f => f.endsWith('.html'))) {
      const t = String(lire('supabase/emails/' + f)), images = [...t.matchAll(/<img src="https:\/\/myruntools\.fr\/([^"]+)"/g)].map(m => m[1]);
      pb.push(egal([['composants/images/icone-180.png'], true, true, 1], [images, images.every(i => fs.existsSync(path.join(SITE, i))), t.includes('>MyRun<span style="color:#ffb700;">Tools</span></td>'), t.split('{{ .ConfirmationURL }}').length - 1], f + ' : le coureur, le nom écrit, un seul lien'));
    }
    // Aperçu d'un lien partagé : le même sur chaque page, une image de 1200 × 630 px, assez légère pour les messageries.
    const APERCU = [...String(lire('connexion.html')).matchAll(/<meta (?:property="og:|name="twitter:)[^>]+>/g)].map(m => m[0]), image = lire('composants/images/apercu-lien.png');
    pb.push(egal([8, true, []], [APERCU.length, APERCU.includes('<meta property="og:image" content="https://myruntools.fr/composants/images/apercu-lien.png">'), fs.readdirSync(SITE).filter(f => f.endsWith('.html') && !APERCU.every(l => lire(f).includes(l)))], 'aperçu d\'un lien : les mêmes balises sur chaque page'));
    pb.push(egal([1200, 630, true], [image.readUInt32BE(16), image.readUInt32BE(20), image.length < 300 * 1024], 'aperçu d\'un lien : l\'image'));
    return pb;
  },

  async themes(nav, db0) {
    const pb = [];
    const db = JSON.parse(JSON.stringify(db0));
    db.preferences[0].theme = 'vert-rose';
    for (const [page, sel] of [['index.html', '.ac-bloc'], ['calendrier.html#annee', '.cal-cadre'], ['calendrier.html', '.cal-cadre'], ['palmares.html', '.pv2-card'], ['objectif.html', '.ob-carte']]) {
      const { p, ctx } = await ouvrir(nav, page, 1200, db, {}, PARIS);
      await p.waitForSelector(sel).catch(() => {});
      const r = await p.evaluate(s => {
        const e = document.querySelector(s);
        return { classe: document.documentElement.className.split(' ').filter(c => c.startsWith('t-')), fond: getComputedStyle(document.body).backgroundColor, cadre: e ? getComputedStyle(e).backgroundColor : null };
      }, sel);
      pb.push(egal({ classe: ['t-vert-rose'], fond: 'rgb(14, 29, 25)', cadre: 'rgb(24, 51, 46)' }, r, page + ' : thème Vert et rose'));
      await ctx.close();
    }
    // Fond blanc et fond noir (lecture claire ou sombre) : fond, cadres, contrôles du navigateur ; encre fixe sur la couleur
    // d'une course ; phases plus foncées sur fond blanc.
    for (const [theme, fond, cadre, schema] of [['blanc-orange', 'rgb(255, 255, 255)', 'rgb(243, 245, 248)', 'light'], ['noir-orange', 'rgb(0, 0, 0)', 'rgb(18, 18, 18)', 'dark']]) {
      const d = jeuObjectif(db0).db; // Trail du Lac le 15 novembre : le mois de novembre, case « Phases » cochée
      d.preferences[0].theme = theme;
      const { p, ctx } = await ouvrir(nav, 'calendrier.html#mois=2026-11', 1200, d, { 'mrt-calendrier-phases': '1' }, PARIS);
      pb.push(egal({ classe: ['t-' + theme], fond, cadre, schema, encre: 'rgb(11, 18, 32)', retenu: theme }, await p.evaluate(() => ({
        classe: document.documentElement.className.split(' ').filter(c => c.startsWith('t-')), fond: getComputedStyle(document.body).backgroundColor,
        cadre: getComputedStyle(document.querySelector('.cal-cadre')).backgroundColor, schema: getComputedStyle(document.documentElement).colorScheme,
        encre: getComputedStyle(document.querySelector('.cal-m2-course.c-trail-v')).color, retenu: localStorage.getItem('mrt-theme') })), theme + ' : fond, cadre, contrôles, encre sur la couleur d\'une course, thème retenu'));
      if (theme === 'blanc-orange') pb.push(egal('rgb(148, 98, 0)', await p.evaluate(() => getComputedStyle(document.querySelector('.cal-legende .cal-k.ph-developpement')).backgroundColor),
        'fond blanc : Développement plus foncé (légende des phases)'));
      await ctx.close();
    }
    // Automatique : noir-orange quand l'appareil est en mode sombre, blanc-orange en mode clair, et il suit le changement sans recharger.
    {
      const d = JSON.parse(JSON.stringify(db0));
      d.preferences[0].theme = 'auto';
      const { p, ctx } = await ouvrir(nav, 'index.html', 1200, d, {}, PARIS);
      const classe = () => p.evaluate(() => document.documentElement.className.split(' ').filter(c => c.startsWith('t-')));
      await p.emulateMedia({ colorScheme: 'dark' }); await pause();
      const nuit = await classe();
      await p.emulateMedia({ colorScheme: 'light' }); await pause();
      pb.push(egal([['t-noir-orange'], ['t-blanc-orange']], [nuit, await classe()], 'Automatique : noir en mode sombre, blanc en mode clair, sans recharger'));
      // Page suivante : le thème retenu est posé dès le chargement, avant la lecture des préférences (pas d'éclair d'un autre fond).
      await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { window.__theme = document.documentElement.className.split(' ').filter(c => c.startsWith('t-')); }));
      await p.emulateMedia({ colorScheme: 'dark' });
      await p.goto(RACINE + 'objectif.html'); await p.waitForSelector('html[data-mrt-donnees]');
      pb.push(egal(['t-noir-orange'], await p.evaluate(() => window.__theme), 'page suivante : le thème (Automatique, appareil sombre) posé dès le chargement'));
      await ctx.close();
    }
    // Site partagé : le thème du propriétaire (Vert et rose), pas celui du visiteur (Bleu et orange), même en passant
    // d'une page à l'autre (en-tête gardé pour la visite) ; pas d'engrenage vers les Préférences.
    const autre = '00000000-0000-0000-0000-00000000000b';
    const partage = JSON.parse(JSON.stringify(db0));
    partage.preferences[0].theme = 'bleu-orange';
    partage.courses = partage.courses.map(c => Object.assign({}, c, { utilisateur: autre }));
    partage.rpc = { partages_avec_moi: [{ id: autre, prenom: 'Autre', nom: 'Essai' }] };
    partage.preferences.push({ utilisateur: autre, theme: 'vert-rose', course_cap: null, modules: null, palmares_groupe: false });
    const { p, ctx } = await ouvrir(nav, 'objectif.html', 1200, partage, { 'mrt-vue': autre }, PARIS);
    for (const page of ['objectif.html', 'index.html', 'calendrier.html', 'objectif.html']) {
      await p.goto(RACINE + page); await p.waitForSelector('.mrt-nav'); await pause();
      pb.push(egal({ classe: ['t-vert-rose'], engrenage: 0 }, await p.evaluate(() => ({ classe: document.documentElement.className.split(' ').filter(c => c.startsWith('t-')),
        engrenage: document.querySelectorAll('.mrt-gear').length })), 'site partagé, ' + page + ' : thème du propriétaire, sans engrenage'));
    }
    await ctx.close();
    return pb;
  },

  // Spécification générale : la page s'affiche d'un seul coup, en-tête compris.
  // Mentions légales (spécification générale § 11 bis) : page publique, contact, retour, pied de page partout.
  async mentions(nav, db0) {
    const pb = [];
    const contexte = async (connecte, largeur = 1200) => {
      const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 } });
      await ctx.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: LIB, contentType: 'application/javascript' }));
      await simulerBase(ctx, JSON.parse(JSON.stringify(db0)));
      const p = await ctx.newPage();
      const erreurs = [];
      p.on('pageerror', e => erreurs.push(e.message));
      if (connecte) {
        await p.goto(RACINE + 'robots.txt');
        const t = Math.floor(Date.now() / 1000);
        await p.evaluate(s => localStorage.setItem('sb-gifrpodrwesuhtgkxbuc-auth-token', s), JSON.stringify({
          access_token: 'essai', token_type: 'bearer', expires_in: 3600, expires_at: t + 3600, refresh_token: 'essai', user: { id: db0.profils[0].id, email: 'essai@exemple.fr' } }));
      }
      return { p, ctx, erreurs };
    };
    const lire = p => p.evaluate(() => ({
      titre: document.querySelector('h1').textContent,
      rubriques: [...document.querySelectorAll('.mrt-section-titre')].map(h => h.textContent),
      contact: [document.getElementById('contact').textContent, document.getElementById('contact').getAttribute('href')],
      enClair: /contact@myruntools/.test(document.documentElement.innerHTML.replace(document.getElementById('contact').outerHTML, '')),
      robots: document.querySelector('meta[name="robots"]').content,
      retour: document.getElementById('m11').getAttribute('href'),
      entete: document.querySelectorAll('.mrt-header, .mrt-nav').length,
      pied: document.querySelector('.mrt-pied') && document.querySelector('.mrt-pied').textContent,
      lienPied: document.querySelectorAll('.mrt-pied a').length,
      large: document.documentElement.scrollWidth > window.innerWidth }));
    // Thème : sans session, celui de la page de connexion même si un thème est retenu sur l'appareil ; connecté, celui de l'utilisateur.
    const themes = [];
    for (const [connecte, page] of [[false, 'mentions-legales.html'], [false, 'confidentialite.html'], [true, 'mentions-legales.html'], [true, 'confidentialite.html']]) {
      const c = await contexte(connecte);
      if (!connecte) await c.p.goto(RACINE + 'robots.txt');
      await c.p.evaluate(() => localStorage.setItem('mrt-theme', 'blanc-orange'));
      await c.p.goto(RACINE + page); await c.p.waitForTimeout(600);
      themes.push(await c.p.evaluate(() => [...document.documentElement.classList].filter(x => x.startsWith('t-')).join(' ')));
      await c.ctx.close();
    }
    const pref = 't-' + db0.preferences[0].theme;
    pb.push(egal(['', '', pref, pref], themes, 'mentions et confidentialité : sans session, le thème de la page de connexion (même avec un thème retenu sur l\'appareil) ; connecté, le thème des préférences de l\'utilisateur'));
    // Visiteur sans connexion : la page s'ouvre (pas de renvoi), retour vers la connexion.
    let { p, ctx, erreurs } = await contexte(false);
    await p.goto(RACINE + 'mentions-legales.html');
    await p.waitForTimeout(800);
    const v = await lire(p);
    pb.push(egal(true, /mentions-legales\.html$/.test(p.url()), 'mentions, visiteur : la page reste ouverte'));
    pb.push(egal({ titre: 'Mentions légales', rubriques: ['Version bêta', 'Éditeur', 'Directeur de la publication', 'Contact', 'Hébergement du site', 'Hébergement des données', 'Propriété intellectuelle', 'Crédits', 'Données personnelles'],
      contact: ['contact@myruntools.fr', 'mailto:contact@myruntools.fr'], enClair: false, robots: 'noindex', retour: 'connexion.html', entete: 0, pied: 'Version bêta · Donner mon avis · Mentions légales · Confidentialité', lienPied: 2, large: false },
      v, 'mentions, visiteur : rubriques Version bêta et M2 à M9, contact assemblé par le script, noindex, retour vers la connexion, sans en-tête'));
    pb.push(egal([], erreurs, 'mentions : aucune erreur'));
    await ctx.close();
    // Téléphone : rien ne déborde.
    ({ p, ctx } = await contexte(false, 390));
    await p.goto(RACINE + 'mentions-legales.html');
    await p.waitForTimeout(500);
    pb.push(egal(false, (await lire(p)).large, 'mentions, téléphone : pas de défilement en largeur'));
    await ctx.close();
    // Connecté : retour vers l'accueil.
    ({ p, ctx } = await contexte(true));
    await p.goto(RACINE + 'mentions-legales.html');
    await p.waitForFunction(() => document.getElementById('m11').getAttribute('href') === 'index.html', null, { timeout: 4000 }).catch(() => {});
    pb.push(egal('index.html', (await lire(p)).retour, 'mentions, connecté : retour vers l\'accueil'));
    await ctx.close();
    // Pied de page : sur toutes les pages, page de connexion comprise, un seul, avec le lien vers les mentions.
    const pages = fs.readdirSync(path.resolve(DOSSIER, '../..')).filter(f => f.endsWith('.html') && !['mentions-legales.html', 'confidentialite.html'].includes(f));
    const vus = [];
    for (const page of pages) {
      ({ p, ctx } = await contexte(!/connexion|creer-compte|mot-de-passe|confidentialite/.test(page)));
      await p.goto(RACINE + page);
      await p.waitForSelector('.mrt-pied', { timeout: 4000 }).catch(() => {});
      vus.push([page, await p.evaluate(() => [document.querySelectorAll('.mrt-pied').length, [...document.querySelectorAll('.mrt-pied a')].map(a => (a.hasAttribute('data-avis') ? 'avis' : a.href)).join(' ')])]);
      await ctx.close();
    }
    pb.push(egal(pages.map(f => [f, [1, RACINE + 'mentions-legales.html#beta avis ' + RACINE + 'mentions-legales.html ' + RACINE + 'confidentialite.html']]), vus, 'pied de page « Version bêta · Donner mon avis · Mentions légales · Confidentialité » sur chaque page'));
    // Version bêta (§ 11 quater) : le lien du pied mène à la rubrique ; « Donner mon avis » prépare l'e-mail, l'adresse absente avant le toucher ; pied sur deux lignes au téléphone.
    ({ p, ctx } = await contexte(false, 390));
    for (const page of ['connexion.html', 'creer-compte.html']) {
      await p.goto(RACINE + page); await p.waitForSelector('.mrt-pied');
      // Audit n° 2, lot 8 : ce que le site fait, en une phrase ; un second bouton vers l'autre page ; « Version bêta » dans le pied seulement.
      pb.push(egal(['Ajoute ta course : MyRunTools construit ton plan semaine par semaine et calcule tes besoins en nutrition.', 1, page === 'connexion.html' ? 'mrt-btn inscription Créer un compte' : null, true], await p.evaluate(() => { const l = document.querySelectorAll('.mrt-pied-l'), i = document.querySelector('a.mrt-btn[href^="creer-compte"]');
        return [document.querySelector('.accroche').textContent, document.body.innerText.split('Version bêta').length - 1, i && [...i.classList].sort().reverse().filter(c => c !== 'is-principal').join(' ') + ' ' + i.textContent.trim(), l[1].getBoundingClientRect().top >= l[0].getBoundingClientRect().bottom]; }), page + ' : accroche, « Créer un compte » en bouton, « Version bêta » dans le pied seulement, sur deux lignes'));
    }
    await p.click('.mrt-pied a[href$="#beta"]'); await p.waitForSelector('#beta');
    const avis = await p.evaluate(() => { const a = document.querySelector('.mrt-pied [data-avis]'), avant = a.getAttribute('href'); addEventListener('click', e => e.preventDefault()); a.click(); return [avant, decodeURIComponent(a.href)]; });
    pb.push(egal(['#', true, true, true], [avis[0], avis[1].startsWith('mailto:contact@myruntools.fr?subject=Mon avis sur MyRunTools'), avis[1].includes('Page : mentions-legales.html'), avis[1].includes('Version du site : ')], 'Donner mon avis : e-mail préparé, page et version notées'));
    await ctx.close();
    // Languette BÊTA : au bord droit, un menu de trois lignes ; Échap et un toucher ailleurs le ferment ; bug : questions, page, appareil ; cachée sous une fenêtre ; un seul fondu par visite.
    for (const l of [390, 1200]) {
      ({ p, ctx, erreurs } = await contexte(true, l));
      await p.goto(RACINE + 'objectif.html'); await p.waitForSelector('.ob-et');
      const nomL = 'languette, ' + l + ' px : ';
      pb.push(egal(true, await p.evaluate(() => !!document.querySelector('.mrt-beta.is-arrivee')), nomL + 'fondu à l\'arrivée'));
      await p.waitForSelector('.mrt-beta:not(.is-arrivee)');
      pb.push(egal([0, true, false], await p.evaluate(() => { const r = document.querySelector('.mrt-beta-b').getBoundingClientRect(); return [Math.round(document.documentElement.clientWidth - r.right), r.width <= 21 && r.width >= 17 && r.height >= 50, document.documentElement.scrollWidth > document.documentElement.clientWidth]; }), nomL + 'collée au bord, dans la marge'));
      pb.push(egal([true, 'horizontal-tb'], await p.evaluate(() => { const b = document.querySelector('.mrt-beta-b'), r = b.getBoundingClientRect(), t = b.querySelector('span').getBoundingClientRect(); return [t.left >= r.left && t.right <= r.right && t.top >= r.top && t.bottom <= r.bottom, getComputedStyle(b).writingMode]; }), nomL + 'le mot tient en entier dans la languette (sans écriture verticale : Safari)'));
      await p.click('.mrt-beta-b');
      pb.push(egal([['Donner mon avis', 'Signaler un bug', 'En savoir plus'], true, 'true'], await p.evaluate(() => { const m = document.querySelector('#mrt-beta-m'), r = m.getBoundingClientRect(); return [[...m.querySelectorAll('a')].map(a => a.textContent.trim()), r.left >= 0 && r.top >= 0, document.querySelector('.mrt-beta-b').getAttribute('aria-expanded')]; }), nomL + 'menu'));
      await p.keyboard.press('Escape');
      pb.push(egal([true, true], await p.evaluate(() => [document.querySelector('#mrt-beta-m').hidden, document.activeElement.className === 'mrt-beta-b']), nomL + 'Échap ferme et rend la main'));
      await p.click('.mrt-beta-b'); await p.mouse.click(5, 700);
      pb.push(egal(true, await p.locator('#mrt-beta-m').isHidden(), nomL + 'un toucher ailleurs ferme'));
      const mel = await p.evaluate(() => { const a = document.querySelector('[data-avis="bug"]'); addEventListener('click', e => e.preventDefault(), { once: true }); a.click(); return decodeURIComponent(a.href); });
      pb.push(egal([true, true, true, true], [mel.includes('?subject=Bug sur MyRunTools&body=Ce que je faisais :'), mel.includes('Page : objectif.html\r\nVersion du site : '), mel.includes('Écran : ' + l + ' × '), mel.includes('Appareil : Mozilla')], nomL + 'e-mail de bug'));
      await p.click('[data-cs="ajouter"]'); await p.waitForSelector('.fc-fiche');
      pb.push(egal(true, await p.locator('.mrt-beta-b').isHidden(), nomL + 'cachée quand une fenêtre est ouverte'));
      await p.goto(RACINE + 'palmares.html'); await p.waitForSelector('.mrt-beta', { state: 'attached' });
      pb.push(egal(0, await p.locator('.mrt-beta.is-arrivee').count(), nomL + 'pas de second fondu'));
      pb.push(egal([], erreurs, nomL + 'erreurs JavaScript'));
      await ctx.close();
    }
    // Confidentialité (§ 11 ter) : page publique, rubriques P2 à P10, contact assemblé par le script, prestataires, retour ; lien depuis les mentions.
    ({ p, ctx } = await contexte(false));
    await p.goto(RACINE + 'confidentialite.html'); await p.waitForSelector('.mrt-pied');
    pb.push(egal({ titre: 'Confidentialité', rubriques: ['En bref', 'Responsable', 'Données recueillies', 'Pourquoi', 'Qui y accède', 'Prestataires', 'Durée de conservation', 'Tes droits', 'Sur ton appareil'],
      contact: 'contact@myruntools.fr', enClair: false, prestataires: 12, pied: 'Version bêta · Donner mon avis · Mentions légales · Confidentialité', retour: 'connexion.html', entete: 0 },
      await p.evaluate(() => ({ titre: document.querySelector('h1').textContent, rubriques: [...document.querySelectorAll('.mrt-section-titre')].map(h => h.textContent),
        contact: document.querySelector('.contact').textContent, enClair: document.documentElement.outerHTML.split('<script')[0].includes('contact@myruntools.fr'),
        prestataires: document.querySelectorAll('#p7 tbody tr').length, pied: document.querySelector('.mrt-pied').textContent, retour: document.getElementById('p12').getAttribute('href'),
        entete: document.querySelectorAll('.mrt-header').length })), 'confidentialité, visiteur : rubriques P2 à P10, contact assemblé, douze prestataires, pied, retour vers la connexion'));
    await p.goto(RACINE + 'mentions-legales.html'); await p.waitForSelector('#m9');
    pb.push(egal('confidentialite.html', await p.getAttribute('#m9 a', 'href'), 'mentions : M9 mène à la politique de confidentialité'));
    await ctx.close();
    // Chaque page porte noindex.
    const sans = fs.readdirSync(path.resolve(DOSSIER, '../..')).filter(f => f.endsWith('.html'))
      .filter(f => !/<meta name="robots" content="noindex">/.test(fs.readFileSync(path.resolve(DOSSIER, '../..', f), 'utf8')));
    pb.push(egal([], sans, 'chaque page porte noindex'));
    return pb;
  },
  // Guide (module-guide-specification.md, § 4) : l'article de lecture, module facultatif en toute fin du menu, connexion requise.
  async guide(nav, db0) {
    const pb = [];
    // Coché (menu enregistré) : le dernier onglet, actif sur sa page.
    const db = JSON.parse(JSON.stringify(db0)); db.preferences[0].modules = ['En un coup d\'œil', 'Objectif', 'Calendrier', 'Palmarès', 'Guide'];
    for (const w of [1200, 375]) {
      const { p, ctx, erreurs } = await ouvrir(nav, 'guide.html', w, db, {}, PARIS);
      const r = await p.evaluate(() => {
        const h1 = [...document.querySelectorAll('h1')];
        return {
          masquee: document.documentElement.classList.contains('mrt-attente'),
          titre: document.title, robots: (document.querySelector('meta[name="robots"]') || {}).content,
          h1: h1.map(h => h.textContent.trim()), h1Invisible: h1.every(h => h.classList.contains('mrt-sr') && h.getBoundingClientRect().width <= 1),
          visible: (document.querySelector('.gd-titre') || {}).textContent,
          parties: [...document.querySelectorAll('.gd-partie-titre')].map(h => h.textContent.trim()),
          menu: !!document.querySelector('.mrt-nav'), onglet: [...document.querySelectorAll('.mrt-tab')].filter(t => /guide/i.test(t.textContent + (t.getAttribute('href') || ''))).length,
          ongletActif: document.querySelectorAll('.mrt-tab.is-on').length, dernier: ([...document.querySelectorAll('.mrt-tab')].pop() || {}).textContent,
          frises: [...document.querySelectorAll('.gd-frise')].map(f => f.children.length), jours: [...document.querySelectorAll('.gd-jours')].map(f => f.children.length),
          deroules: document.querySelectorAll('.gd-partie details.mrt-deroule').length, ouverts: document.querySelectorAll('.gd-partie details[open]').length,
          tuVous: /(?<![\p{L}-])(tu|toi|ton|ta|tes|vous|votre|vos)(?![\p{L}-])/iu.test(document.querySelector('main').textContent),
          sources: [...document.querySelectorAll('#sources a[href^="http"]')].every(a => a.target === '_blank' && /noopener/.test(a.rel)),
          debordement: document.documentElement.scrollWidth > innerWidth
        };
      });
      pb.push(egal({ masquee: false, titre: 'Guide · MyRunTools', robots: 'noindex', h1: ['Guide'], h1Invisible: true, visible: 'Du plan à l\'assiette',
        parties: ['Construire le plan', 'Bien manger pour courir', 'Nos sources et leurs limites'], menu: true, onglet: 0, ongletActif: 0, dernier: 'Mon palmarès',
        frises: [27, 16], jours: [9, 41], deroules: 3, ouverts: 0, tuVous: false, sources: true, debordement: false }, r, 'guide (' + w + ' px)'));
      pb.push(egal([], erreurs, 'guide (' + w + ' px) : erreurs JavaScript'));
      if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'guide-' + w + '.png'), fullPage: true });
      // Quel temps viser ? : à sa place ; les écarts et l'exemple sont ceux du calcul (proposer-objectif.js, chargé ici pour comparer).
      if (w === 1200) {
        for (const f of ['temps-estimes', 'proposer-objectif']) await p.addScriptTag({ url: RACINE + 'composants/' + f + '.js' });
        const t = await p.evaluate(() => {
          const h = [...document.querySelectorAll('#saison .gd-inter')].map(x => x.textContent.trim().replace(/\s/g, ' ')), i = h.indexOf('Quel temps viser ?');
          const cel = [...document.querySelectorAll('#temps-niveaux tbody tr')].map(l => [...l.children].slice(1).map(c => c.textContent.replace(/\s/g, '')));
          window.mrtStrategie = { comparables: () => [] };
          const c = (type, distance, dplus) => window.mrtProposerObjectif.calculer({ course: { type, distance, dplus }, courses: [], seances: [], activites: [], entrainement: { allure_type: '10km', temps_10km_s: 3000 }, aujourdhui: new Date() });
          // Sur une distance assez longue, l'arrondi du temps ne change pas l'écart en %.
          const r = c('route', 1000), g = c('trail', 1000), pct = (x, k) => { const e = Math.round((x.temps[k] / x.brut - 1) * 100); return (e < 0 ? '−' : '+') + Math.abs(e) + '%'; };
          const ex = c('trail', 45, 2100);
          return { voisins: [h[i - 1], h[i + 1]], cel: [cel[0], cel[2]], calc: ['assure', 'ambitieux'].map(k => [pct(r, k), pct(g, k)]),
            exemple: [...document.querySelectorAll('#temps-niveaux + .gd-exemple b')].map(b => b.textContent), temps: ['assure', 'realiste', 'ambitieux'].map(k => window.mrtFormat.duree(ex.temps[k])) };
        });
        pb.push(egal(['Les alertes', 'Les séances de qualité'], t.voisins, 'guide : « Quel temps viser ? » entre les alertes et les séances de qualité'),
          egal(t.calc, t.cel, 'guide : écarts des niveaux, ceux du calcul'), egal(t.temps, t.exemple, 'guide : exemple, temps du calcul'));
      }
      if (w === 375) {
        // Un déroulé ouvert (tableau de la Préparatoire conseillée) : rien ne dépasse non plus.
        const d2 = p.locator('.gd-partie details.mrt-deroule').nth(1);
        await p.evaluate(() => { document.querySelectorAll('.gd-partie details.mrt-deroule')[1].closest('.gd-pli').open = true; });
        await d2.locator('> summary').click();
        await p.clock.runFor(600);
        pb.push(egal([true, false], await p.evaluate(() => [document.querySelectorAll('.gd-partie details.mrt-deroule')[1].open, document.documentElement.scrollWidth > innerWidth]),
          'guide (375 px) : déroulé ouvert, sans débordement'));
      }
      await ctx.close();
    }
    // Menu par défaut (rien d'enregistré) : facultatif, pas d'onglet ; « Ajouter des modules » le propose.
    {
      const o = await ouvrir(nav, 'calendrier.html', 1200, db0, {}, PARIS);
      pb.push(egal(0, await o.p.evaluate(() => [...document.querySelectorAll('.mrt-tab')].filter(t => /guide/i.test(t.getAttribute('href') || '')).length), 'guide : facultatif, absent du menu par défaut'));
      await o.ctx.close();
    }
    // Sans session : renvoi vers la connexion.
    const ctx = await nav.newContext();
    await ctx.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: LIB, contentType: 'application/javascript' }));
    await simulerBase(ctx, db0);
    const p = await ctx.newPage();
    await p.goto(RACINE + 'guide.html');
    pb.push(egal(true, await p.waitForURL(/connexion\.html/, { timeout: 5000 }).then(() => true, () => false), 'guide sans session : renvoi vers la connexion'));
    await ctx.close();
    return pb;
  },
};
