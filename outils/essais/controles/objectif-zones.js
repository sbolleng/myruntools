// Page d'une course : « Modifier la course », un crayon par zone, saisie à sa place (Objectif, § 3.4, n° 107 à 113, et § 3.7).
const { CAPTURES, path, ouvrir, ouvrirZone, casesCourse, choisirStatut, surDialogue, jeuObjectif, GPX, egal, pause, PARIS } = require('./../commun');
const DOSSIER = path.join(__dirname, '..');
const COURUE = '00000000-0000-0000-0001-000000000007';
const enregistrer = async p => { await p.click('.fc-zone [type="submit"]'); await p.waitForSelector('.fc-zone', { state: 'detached' }); };
// Champs visibles de la zone ouverte : leur nom.
const noms = p => p.evaluate(() => [...document.querySelectorAll('.fc-zone label:not(.mrt-pastille), .fc-zone .fc-lib-seul')].filter(l => l.offsetParent).map(l => l.textContent.replace(/\s*\*$/, '').trim()));
const texte = (p, s) => p.evaluate(x => { const e = document.querySelector(x); return e && e.innerText.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim(); }, s);

module.exports = {
  async zonesCourse(nav, db0) {
    const pb = [];
    for (const l of [390, 1200]) {
      const { db, id } = jeuObjectif(db0); db.ecritures = []; db.persister = true;
      const { p, ctx, erreurs } = await ouvrir(nav, 'course.html?id=' + id(3), l, db, {}, PARIS);
      await p.waitForSelector('.pc-titre');
      // Lecture : aucun crayon ; « Modifier la course », dans la barre du haut, montre les quatre, et devient « Terminé », qui les range. Le menu « ⋯ » en haut.
      const etatCrayons = () => p.evaluate(() => [[...document.querySelectorAll('.pc-crayon')].filter(b => b.offsetParent).map(b => b.dataset.z), document.querySelector('[data-ob="ajuster"]').textContent]);
      const lecture = await etatCrayons(); await p.click('[data-ob="ajuster"]'); const reglage = await etatCrayons(); await p.click('[data-ob="ajuster"]');
      pb.push(egal([[[], 'Modifier la course'], [['epreuve', 'objectif', 'inscription', 'a-propos'], 'Terminé'], [[], 'Modifier la course']], [lecture, reglage, await etatCrayons()], l + ' px : « Modifier la course » montre un crayon par zone, « Terminé » les range'));
      // Toujours à l'écran dans le volet Course, page défilée jusqu'en bas ; absent des autres volets, dont chaque bloc a son crayon.
      const bouton = p.locator('[data-ob="ajuster"]'), dansEcran = () => p.evaluate(() => { const r = document.querySelector('[data-ob="ajuster"]').getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
      const auDebut = await dansEcran(); await p.setViewportSize({ width: l, height: 420 });
      await p.evaluate(() => { const m = document.querySelector('.mc-panneau'); m.scrollTop = m.scrollHeight; });
      const defile = await p.evaluate(() => document.querySelector('.mc-panneau').scrollTop > 0), enBas = await dansEcran();
      await p.evaluate(() => { document.querySelector('.mc-panneau').scrollTop = 0; }); await p.setViewportSize({ width: l, height: 900 });
      await p.click('[data-volet="logistique"]'); const ailleurs = await bouton.isVisible(); await p.click('[data-volet="course"]');
      pb.push(egal([true, true, true, false], [auDebut, defile, enBas, ailleurs], l + ' px : « Modifier la course » à l\'écran à toute hauteur de page, dans le volet Course seulement'));
      // Changer de volet range aussi les crayons ; les flèches du clavier passent d'un onglet à l'autre.
      await p.click('[data-ob="ajuster"]'); await p.focus('.pc-onglet[aria-selected="true"]'); await p.keyboard.press('ArrowRight');
      const surParcours = await p.evaluate(() => [document.activeElement.dataset.volet, [...document.querySelectorAll('.pc-volet')].filter(v => !v.hidden).map(v => v.id), document.querySelectorAll('.pc-onglet[tabindex="0"]').length]);
      await p.keyboard.press('ArrowLeft');
      pb.push(egal([['parcours', ['parcours'], 1], [[], 'Modifier la course']], [surParcours, await etatCrayons()], l + ' px : onglets au clavier, un seul volet à la fois ; les crayons rangés'));
      pb.push(egal({ menu: ['Ajouter à l\'agenda', 'Tout modifier', 'Supprimer la course'], ferme: true, haut: 2 }, await p.evaluate(() => ({ menu: [...document.querySelectorAll('#pc-menu .mrt-menu-l')].map(b => b.textContent), ferme: document.querySelector('#pc-menu').hidden, haut: document.querySelectorAll('.pc-barre > .mrt-rond, .pc-plus > .mrt-rond').length })), l + ' px : en haut, « ⋯ » et la croix, après « Modifier la course »'));
      // Le menu : Échap et un toucher ailleurs le ferment, pas la page.
      await p.click('[data-ob="plus"]'); await p.keyboard.press('Escape');
      const apresEchap = [await p.locator('#pc-menu').isVisible(), await p.locator('.mc-voile').count()];
      await p.click('[data-ob="plus"]'); await p.click('.pc-date', { position: { x: 5, y: 5 } });
      pb.push(egal([[false, 1], false], [apresEchap, await p.locator('#pc-menu').isVisible()], l + ' px : Échap puis un toucher ailleurs ferment le menu seul'));

      // Épreuve et date : ses champs seulement, à sa place ; le reste pâlit et ne répond plus.
      await ouvrirZone(p, 'epreuve');
      pb.push(egal(['Événement', 'Épreuve', 'Date', 'Seul le mois est connu', 'Heure de départ', 'Lieu', 'Type', 'Format', 'Distance (km)', 'D+ (m)', 'D− (m)'], await noms(p), l + ' px : Épreuve et date, onze champs'));
      pb.push(egal({ titre: 'Épreuve et date', boutons: ['Annuler', 'Enregistrer'], crayons: 0, menu: false, inertes: true, pale: '0.4', deborde: false, curseur: 'fc-course' }, await p.evaluate(() => ({
        titre: document.querySelector('.fc-zone h3').textContent, boutons: [...document.querySelectorAll('.fc-zone .fc-actions button')].map(b => b.textContent),
        crayons: [...document.querySelectorAll('.pc-crayon')].filter(b => getComputedStyle(b).visibility === 'visible').length, menu: getComputedStyle(document.querySelector('.pc-plus')).visibility === 'visible',
        inertes: [...document.querySelectorAll('.pc > *')].filter(x => !x.matches('.pc-barre, .is-saisie')).every(x => x.inert), pale: getComputedStyle(document.querySelector('.pc-onglets')).opacity,
        deborde: document.querySelector('.mc-panneau').scrollWidth > document.querySelector('.mc-panneau').clientWidth, curseur: document.activeElement.id })), l + ' px : saisie d\'une zone, à sa place'));
      if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'course-zone-' + l + '.png') });
      // Lignes d'aide : sous les champs dont le nom ne suffit pas, reliées à eux ; le format, pour un trail seulement.
      pb.push(egal(['Le nom de l\'organisation, celui de l\'affiche.', true, false], await p.evaluate(() => {
        const e = document.getElementById('fc-course'), f = document.getElementById('fc-format-aide'), avant = !f.hidden, t = document.getElementById('fc-type');
        t.value = 'route'; t.dispatchEvent(new Event('change', { bubbles: true }));
        return [document.getElementById(e.getAttribute('aria-describedby')).textContent, avant, !f.hidden]; }), l + ' px : aide sous le champ ; celle du format pour un trail seulement'));
      // Annuler : la lecture revient telle quelle, sans question ni écriture ; le crayon reprend la main.
      const questions = []; let reponse = false;
      await surDialogue(p, q => { questions.push(q); return reponse; });
      await p.fill('#fc-course', 'Autre nom'); await p.click('.fc-zone [data-fc="annuler"]'); await pause();
      pb.push(egal([[], 0, 'Trail des Gorges', 'epreuve', 0, 0], [questions, await p.locator('.fc-zone').count(), await texte(p, '.pc-titre'), await p.evaluate(() => document.activeElement.dataset.z), await p.evaluate(() => document.querySelectorAll('.pc [inert], .pc.is-saisie, .pc-zone.is-saisie').length), db.ecritures.length], l + ' px : « Annuler » rend la lecture'));
      // La croix ou Échap après une saisie : la question ; refusée, la saisie reste ; acceptée, retour à la lecture, la page reste ouverte.
      await ouvrirZone(p, 'epreuve'); await p.fill('#fc-lieu', 'Ailleurs'); await p.keyboard.press('Escape'); await pause();
      const reste = await p.locator('.fc-zone').count(); reponse = true; await p.click('.pc-fermer'); await pause();
      pb.push(egal([1, 0, 1, 2], [reste, await p.locator('.fc-zone').count(), await p.locator('.mc-voile').count(), questions.filter(q => q === 'Tes modifications ne sont pas enregistrées.').length], l + ' px : la croix pendant une saisie : la question, puis la lecture'));

      // Objectif : enregistré seul (deux colonnes), la page se met à jour à sa place.
      await ouvrirZone(p, 'objectif');
      pb.push(egal(['Ce que tu vises', 'Temps', 'Précisions sur l\'objectif'], await noms(p), l + ' px : Objectif, trois champs'));
      await p.selectOption('#fc-objectif_type', 'finisher');
      const sans = await noms(p);
      await p.selectOption('#fc-objectif_type', 'sub'); await p.fill('#fc-objectif', '61500'); await p.click('#fc-objectif_precisions');
      await enregistrer(p);
      pb.push(egal([['Ce que tu vises', 'Précisions sur l\'objectif'], { objectif: 'Sub 06:15:00', objectif_precisions: 'Sous 6 h 45 dans tous les cas.' }, 'Objectif | Sub 06:15:00 | Sous 6 h 45 dans tous les cas.', 'objectif'],
        [sans, db.ecritures[0].corps, (await casesCourse(p, '[data-zone="objectif"]'))[0], await p.evaluate(() => document.activeElement.dataset.z)], l + ' px : Objectif rangé seul ; « Finisher » n\'a pas de temps'));

      // Inscription, au milieu de la grille : la saisie prend toute la largeur, les autres cases pâlissent aussi.
      await ouvrirZone(p, 'inscription');
      pb.push(egal([true, ['0.4', '0.4'], true], await p.evaluate(() => { const g = document.querySelector('#course > .pc-grille'), z = document.querySelector('.pc-zone.is-saisie'), pale = e => getComputedStyle(e).opacity;
        return [Math.abs(z.getBoundingClientRect().width - g.getBoundingClientRect().width) < 1, [pale(document.querySelector('.pc-tete')), pale(document.querySelector('[data-zone="objectif"]'))], [...g.children].filter(x => x !== z).every(x => x.inert)]; }), l + ' px : la case en saisie prend toute la largeur'));
      await p.click('.fc-zone [data-fc="annuler"]'); await pause();
      // Inscription : inscrit, le dossard ; pas inscrit, l'ouverture ; option, le groupe ; une explication par statut.
      await ouvrirZone(p, 'inscription');
      const inscrit = await noms(p);
      await p.uncheck('#fc-inscrit'); const pas = await noms(p);
      await choisirStatut(p, 'option'); const option = await noms(p), aide = await texte(p, '#fc-statut-aide');
      pb.push(egal([['Statut', 'Inscrit', 'Numéro de dossard', 'Prix du dossard (€)', 'Site d\'inscription'], ['Statut', 'Inscrit', 'Ouverture des inscriptions', 'Heure d\'ouverture', 'Seul le mois est connu', 'Prix du dossard (€)', 'Site d\'inscription'], true, 'Tu hésites encore : elle est dans ta saison, en pointillé.'],
        [inscrit, pas, option.includes('Groupe d\'options'), aide], l + ' px : Inscription, les champs utiles seulement'));
      await choisirStatut(p, 'confirmee'); await p.fill('#fc-ouverture_inscriptions', '2026-10-01');
      await enregistrer(p); await p.waitForSelector('[data-zone="inscription"] .pc-a-renseigner'); // PPS : lu dans Mon profil juste après
      const corps = db.ecritures[1].corps;
      pb.push(egal([['dossard', 'groupe_options', 'inscription', 'inscrit', 'ouverture_approx', 'ouverture_heure', 'ouverture_inscriptions', 'prix', 'statut'], null, 'Inscription | Inscription ouverte | Dossard 58 € | S\'inscrire | PPS à renseigner ›', true],
        [Object.keys(corps).sort(), corps.dossard, (await casesCourse(p, '[data-zone="inscription"]'))[0], await p.locator('[data-zone="inscription"] .pc-ext.is-ouvert').count() === 1], l + ' px : Inscription rangée seule ; ouverte, « S\'inscrire » en Alerte'));

      // À propos : description et deux liens.
      await ouvrirZone(p, 'a-propos');
      pb.push(egal(['Description', 'Site officiel', 'Page des résultats'], await noms(p), l + ' px : À propos, trois champs'));
      await p.fill('#fc-lien', 'gorges.fr'); await p.click('.fc-zone [type="submit"]');
      pb.push(egal(['Lien attendu : il commence par http:// ou https://.', 'Corrige les champs signalés.', 2], [await texte(p, '#fc-lien-err'), await texte(p, '.fc-zone .fc-msg'), db.ecritures.length], l + ' px : un champ fautif retient la zone'));
      await p.fill('#fc-lien', ''); await enregistrer(p);
      pb.push(egal(0, await p.locator('.pc-officiel').count(), l + ' px : À propos rangé, plus de site officiel'));
      pb.push(egal([], erreurs, l + ' px : zones, erreurs JavaScript'));
      await ctx.close();
    }

    // « Ouverture à renseigner » : la zone Inscription s'ouvre, le curseur sur la date.
    {
      const { db, id } = jeuObjectif(db0); db.ecritures = []; db.persister = true;
      let o = await ouvrir(nav, 'course.html?id=' + id(6) + '#ouverture', 1200, db, {}, PARIS);
      await o.p.waitForSelector('.fc-zone');
      pb.push(egal(['Inscription', 'fc-ouverture_inscriptions'], await o.p.evaluate(() => [document.querySelector('.fc-zone h3').textContent, document.activeElement.id]), '#ouverture : la zone Inscription, curseur sur l\'ouverture'));
      await o.ctx.close();
      // Une course repérée sans date ne passe pas Confirmée depuis Inscription : le message dit où la donner.
      Object.assign(db.courses.find(c => c.id === id(9)), { date: null });
      o = await ouvrir(nav, 'course.html?id=' + id(9), 1200, db, {}, PARIS);
      await ouvrirZone(o.p, 'inscription'); await choisirStatut(o.p, 'confirmee'); await o.p.click('.fc-zone [type="submit"]');
      pb.push(egal(['Donne d\'abord sa date et sa distance (« Épreuve et date ») : sans elles, la course reste Repérée.', 0], [await texte(o.p, '.fc-zone .fc-msg'), db.ecritures.length], 'repérée sans date : pas de statut Confirmée'));
      await o.ctx.close();
      // Supprimer, depuis le menu : la question, puis la page se ferme.
      o = await ouvrir(nav, 'objectif.html', 1200, db, {}, PARIS);
      await o.p.click('a[href="course.html?id=' + id(2) + '"]'); await o.p.waitForSelector('.pc-titre');
      const q = []; await surDialogue(o.p, x => { q.push(x); return true; });
      await o.p.click('[data-ob="plus"]'); await o.p.click('[data-ob="supprimer"]'); await o.p.waitForSelector('.mc-voile', { state: 'detached' });
      pb.push(egal([['Supprimer cette course ? Cette action est définitive.'], 'DELETE', false], [q, db.ecritures.pop().methode, db.courses.some(c => c.id === id(2))], '« Supprimer la course » dans le menu'));
      pb.push(egal([], o.erreurs, 'suppression, erreurs JavaScript'));
      await o.ctx.close();
    }

    // Nouveau groupe d'options depuis Inscription ; tracé importé depuis « Proposer un objectif », zone Objectif : rangé avec la zone, chiffres repris.
    {
      const { db, id } = jeuObjectif(db0); db.ecritures = []; db.persister = true;
      const o = await ouvrir(nav, 'course.html?id=' + id(3), 1200, db, {}, PARIS), { p } = o;
      await ouvrirZone(p, 'inscription'); await choisirStatut(p, 'option'); await p.selectOption('#fc-groupe_options', { label: 'Nouveau groupe…' });
      await p.click('.fc-zone [type="submit"]');
      const sansNom = await p.$$eval('.fc-zone .fc-erreur', l => l.map(e => e.textContent).filter(Boolean));
      await p.fill('#fc-groupe_nouveau', 'Hiver 2027'); await enregistrer(p);
      pb.push(egal([['Écris le nom du groupe.'], 'option', 'Hiver 2027'], [sansNom, db.ecritures[0].corps.statut, db.ecritures[0].corps.groupe_options], 'Inscription : un nouveau groupe d\'options'));
      await ouvrirZone(p, 'objectif'); await p.click('[data-fc="objectif-proposer"]');
      const [choix] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-po="importer"]')]);
      await choix.setFiles({ name: 'gorges.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(GPX) });
      await p.waitForFunction(() => /^Tracé prêt/.test(document.querySelector('.fc-zone .fc-msg').textContent));
      await p.keyboard.press('Escape'); await pause(); await enregistrer(p);
      await p.click('[data-volet="parcours"]'); await p.waitForSelector('#parcours .tr-carte'); // le tracé rangé se dessine dans son volet
      pb.push(egal([true, ['Distance | 5,4 km | Trail long', 'Dénivelé | 120 m D+ | 120 m D−']], [/\.gpx$/.test(db.courses.find(c => c.id === id(3)).gpx), (await casesCourse(p)).filter(x => /^(Distance|Dénivelé)/.test(x))], 'zone Objectif : le tracé importé est rangé, les chiffres suivent'));
      pb.push(egal([], o.erreurs, 'groupe et tracé, erreurs JavaScript'));
      await o.ctx.close();
    }

    // Course complète, tracé déjà rangé : chaque zone s'ouvre et « Annuler » répond, à venir comme courue ; « Proposer un objectif » va jusqu'au bout.
    for (const [quoi, n, zones] of [['à venir', 3, ['epreuve', 'objectif', 'inscription', 'a-propos']], ['courue', 0, ['epreuve', 'resultat', 'montre', 'a-propos']]]) {
      const { db, id } = jeuObjectif(db0); db.ecritures = []; db.persister = true;
      db.profil_entrainement = [{ utilisateur: db.profils[0].id, niveau: 'intermediaire', allure_type: '10km', temps_10km_s: 2730 }];
      const c = db.courses.find(x => x.id === (n ? id(n) : COURUE));
      Object.assign(c, { gpx: c.utilisateur + '/' + c.id + '.gpx', ravitaillements_km: [2, 4], strategie: 'Partir doucement.', logistique: 'Navette.', description: 'Boucle.' }); db.fichiers = { ['traces/' + c.gpx]: GPX };
      const o = await ouvrir(nav, 'course.html?id=' + c.id, 1200, db, {}, PARIS), { p } = o;
      await p.waitForSelector('.pc-titre');
      const rendues = [];
      for (const z of zones) { await ouvrirZone(p, z); await p.click('.fc-zone [data-fc="annuler"]'); await pause(); rendues.push(await p.locator('.mc-panneau :is(.fc-zone, .is-saisie, [inert])').count()); }
      pb.push(egal([0, 0, 0, 0], rendues, 'tracé déjà rangé, ' + quoi + ' : chaque zone s\'ouvre et se referme'));
      if (n) {
        await ouvrirZone(p, 'objectif'); await p.click('[data-fc="objectif-proposer"]'); await p.waitForSelector('.lg-feuille .po-temps');
        const t = await texte(p, '.lg-feuille .po-temps');
        await p.click('[data-po="ajouter"]'); await p.waitForSelector('.lg-feuille', { state: 'detached' }); await enregistrer(p);
        pb.push(egal([true, 'Objectif | Sub ' + t, 1], [/^\d\d:\d\d:\d\d$/.test(t), (await casesCourse(p, '[data-zone="objectif"]'))[0].split(' | ').slice(0, 2).join(' | '), db.ecritures.filter(e => e.table === 'courses').length], 'tracé déjà rangé : « Proposer un objectif », ajouté puis enregistré'));
      }
      pb.push(egal([], o.erreurs, 'tracé déjà rangé, ' + quoi + ' : erreurs JavaScript'));
      await o.ctx.close();
    }

    // Course courue : quatre zones aussi ; le résultat rangé seul, la vitesse suit l'allure.
    {
      const db = Object.assign(JSON.parse(JSON.stringify(db0)), { ecritures: [], persister: true }), o = await ouvrir(nav, 'course.html?id=' + COURUE, 390, db, {}, PARIS), { p } = o;
      await p.waitForSelector('.pc-titre');
      pb.push(egal([['epreuve', 'resultat', 'montre', 'a-propos'], ['Tout modifier', 'Supprimer la course']], await p.evaluate(() => [[...document.querySelectorAll('.pc-crayon')].map(b => b.dataset.z), [...document.querySelectorAll('#pc-menu .mrt-menu-l')].map(b => b.textContent)]), 'courue : Épreuve et date, Résultat, Montre, À propos'));
      await ouvrirZone(p, 'epreuve');
      pb.push(egal(['Événement', 'Épreuve', 'Date', 'Heure de départ', 'Lieu', 'Type', 'Format', 'Distance (km)', 'D+ (m)', 'D− (m)', 'Numéro de dossard'], await noms(p), 'courue : Épreuve et date, le dossard en plus, sans mois seul'));
      await p.click('.fc-zone [data-fc="annuler"]'); await ouvrirZone(p, 'resultat');
      await p.fill('#fc-allure', '500'); await p.click('#fc-place'); await enregistrer(p);
      const c = db.ecritures[0].corps;
      pb.push(egal([300, 12, false, false], [c.allure, c.vitesse, 'course' in c, 'montre_temps' in c], 'courue : Résultat rangé seul, la vitesse tirée de l\'allure'));
      await ouvrirZone(p, 'montre'); await p.fill('#fc-fc_moyenne', '151'); await enregistrer(p);
      pb.push(egal('Montre FC moyenne 151 bpm', await texte(p, '[data-zone="montre"] .pc-zone-c'), 'courue : la Montre se remplit depuis son crayon'));
      pb.push(egal([], o.erreurs, 'courue, zones, erreurs JavaScript'));
      await o.ctx.close();
    }
    return pb;
  }
};
