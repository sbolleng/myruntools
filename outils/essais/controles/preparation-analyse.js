// Contrôles du banc d'essai (voir ../essais.js) : l'analyse d'une séance se propose, jamais d'office (spécification Préparation, § 5.5, E16 à E18
// et 70, et § 6), « L'avis du coach » avant elle (71), et une course reçue de Strava propose son association et son effort, page ouverte comprise (Mes stats, § 6.1).
const { path, CAPTURES, DOSSIER, PARIS, jeuObjectif, ouvrir, modifier, pause, egal } = require('../commun');

const TEL = Object.assign({ mobile: true }, PARIS);
const RECUE = { strava_id: '951', debut: '2026-10-20T07:00:00Z', date: '2026-10-20', nom: 'Course en extérieur', sport: 'Run', pratique: 'course', duree_s: 9457, distance_m: 25866, denivele_m: 351, fc_moyenne: 148, fc_max: 170, cadence: 84, meilleurs: null };

module.exports = {
  async propositionAnalyse(nav, db0) {
    const pb = [], { db } = jeuObjectif(db0), moi = db.profils[0].id;
    // Une Sortie longue prévue aujourd'hui, Strava connecté, dernière synchronisation il y a trois heures : la page ouverte en lance une.
    const jeu = (o = {}) => {
      const d = JSON.parse(JSON.stringify(db)); d.ecritures = []; d.analyses = []; d.activites = []; d.propositions = [];
      d.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', jours_course: [2, 4, 6], nb_sorties: 3, jour_long: 6 }];
      d.seances = o.seances || [{ id: 'se-l', utilisateur: moi, date: '2026-10-20', type: 'run', libelle: 'Sortie longue', faite: false, origine: 'ia', etat: 'acceptee', course: null, duree_s: 10800, distance_km: 26.5, denivele_m: 50, intensite: 'facile', realise_provenance: 'saisie', analyse_ia: null }];
      d.connexions_strava = o.strava === false ? [] : [{ utilisateur: moi, etat: 'connecte', derniere_synchro: new Date(PARIS.maintenant.getTime() - 3 * 36e5).toISOString(), rattrapage: '2026-10-12T08:00:00Z', cree: '2026-10-12T08:00:00Z', permissions: 'read,activity:read_all' }];
      d.relais = (corps, nom) => {
        if (nom === 'strava-synchro') return { status: 200, body: { etat: 'connecte', depuis: '2026-09-20T08:00:00Z', complet: true, activites: [Object.assign({}, RECUE, o.recue)], presentes: ['951'] } };
        if (corps.mode === 'analyse') { d.analyses.push(corps); return { status: 200, body: { analyse: 'Séance bien menée.', adapter: false, questions: [] } }; }
        return { status: 404, body: { message: 'Function not found' } };
      };
      return d;
    };
    const net = t => String(t || '').replace(/[\u00a0\u202f]/g, ' ').trim();
    const effort = (p, n) => p.evaluate(v => { const r = [...document.querySelectorAll('[name="ressenti"]')].pop(); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }, String(n));
    const synchro = async (p, d) => { await p.clock.runFor(2000); for (let k = 0; k < 40 && !d.activites.length; k++) await pause(); };
    const proposition = p => p.evaluate(() => { const z = document.querySelector('.cal-analyse'), t = e => e.textContent.replace(/[\u00a0\u202f]/g, ' ').trim(); return { textes: [...z.querySelectorAll(':scope > p')].map(t), boutons: [...z.querySelectorAll('.mc-pied .mrt-btn')].map(t) }; });
    const PROPOSEE = { textes: ['Séance enregistrée.', 'Veux-tu l\'analyse de ta séance ? Tu peux aussi la demander plus tard, en rouvrant la séance.'], boutons: ['Analyser avec l\'IA', 'Fermer'] };

    // 1. Calendrier ouvert quand la synchronisation finit : la séance reçue s'y affiche, et la question se pose aussitôt.
    let d = jeu(), { p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 390, d, {}, TEL);
    await p.waitForSelector('[data-carte="se-l"]'); await synchro(p, d); await p.waitForSelector('.cal-feuille-retour .cal-strava:not([hidden])');
    pb.push(egal([['Est-ce cette séance Strava ?', 'mar. 20 oct. · Course en extérieur25,9 km · 02:37:37', 'Non, la garder hors plan'], 'Sortie longue', ['02:37:37', '25,9', '351', '148'], true, true, false, 1, 0], await p.evaluate(() => {
      const f = document.querySelector('.cal-feuille-retour'), t = e => e.textContent.replace(/[\u00a0\u202f]/g, ' ').trim(), v = n => f.querySelector('[name="' + n + '"]');
      return [[...f.querySelectorAll('.cal-strava p, .ps-choix-t')].map(t), t(f.querySelector('.cal-retour-nom')), ['duree_reelle', 'distance_reelle', 'denivele_reel', 'fc_moyenne'].map(n => v(n).value), v('distance_reelle').readOnly, f.querySelector('.ps-choix').classList.contains('is-on'),
        document.querySelector('[data-carte="se-l"] [data-fait]').checked, document.querySelectorAll('.is-hors-plan').length]; }).then(l => l.concat(d.analyses.length)), 'synchronisation finie, Calendrier ouvert : la course reçue s\'affiche, la question s\'ouvre avec le réalisé reçu, en lecture ; rien d\'associé'));
    // Fermée sans répondre : rien n'est associé ; à la visite suivante, la question ne revient pas, « Associer et noter » est dans la fenêtre.
    await p.click('.cal-feuille-retour [data-fermer]'); await p.waitForSelector('.cal-feuille-retour', { state: 'detached' }); await pause();
    pb.push(egal([false, null, 2, []], [d.seances[0].faite, d.seances[0].distance_reelle_km || null, d.seances.length, erreurs], 'feuille fermée sans répondre : rien n\'est associé'));
    const vue = await p.evaluate(() => localStorage.getItem('mrt-strava-demandees')); await ctx.close();
    ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 390, d, { 'mrt-strava-vu': String(PARIS.maintenant.getTime()), 'mrt-strava-demandees': vue }, TEL));
    await p.waitForSelector('[data-carte="se-l"]'); await pause(); await pause();
    pb.push(egal(0, await p.locator('.cal-feuille-retour').count(), 'visite suivante : la question ne revient pas'));
    await p.click('[data-edit="se-l"]'); await p.waitForSelector('.as-encart'); await p.click('[data-act="marquer"]'); await p.waitForSelector('.cal-feuille-retour .ps-choix.is-on'); await effort(p, 6); await p.click('.cal-feuille-retour [type="submit"]'); await p.waitForSelector('[data-analyser]');
    // 2. L'effort noté : l'analyse est proposée ; « Fermer » n'appelle pas l'IA ; rouverte, la séance la propose à la place de l'analyse.
    pb.push(egal([PROPOSEE, 0, 0, 'IA', true], [await proposition(p), d.analyses.length, await p.locator('.cal-analyse .is-principal').count(), await p.textContent('[data-analyser] .mrt-ia-mot'),
      await p.evaluate(() => getComputedStyle(document.querySelector('[data-analyser] .mrt-ia-mot')).color !== getComputedStyle(document.querySelector('[data-analyser]')).color)], 'effort noté : l\'analyse proposée, rien n\'est parti à l\'IA ; le bouton IA commun, « IA » en Accent'));
    await p.click('.cal-analyse [data-fermer]'); await p.waitForSelector('.cal-feuille-retour', { state: 'detached' });
    await p.click('[data-edit="se-l"]'); await p.waitForSelector('.cal-seance .cal-lire');
    pb.push(egal([0, ['Ressenti', 'Analyse de MyRunTools'], 'Analyser avec l\'IA', true], [d.analyses.length, await p.locator('.cal-lire .cal-lire-titre').allTextContents(), net(await p.textContent('[data-act="analyser"]')), !(await p.getAttribute('[data-act="analyser"]', 'class')).includes('is-principal')], '« Fermer » : aucun appel ; séance rouverte : « Analyser avec l\'IA », secondaire'));
    await p.click('[data-act="analyser"]'); await p.waitForSelector('.cal-analyse-texte');
    pb.push(egal([1, 6, 0, 'Séance bien menée.', 'Séance bien menée.'], [d.analyses.length, d.analyses[0].contexte.seance.ressenti_sur_10, await p.locator('[data-analyser], .cal-seance').count(), await p.textContent('.cal-analyse-texte'), d.seances[0].analyse_ia], 'demandée depuis la fenêtre : l\'analyse s\'écrit aussitôt et se range'));
    await p.click('.cal-feuille-retour [data-fermer]'); await p.waitForSelector('.cal-feuille-retour', { state: 'detached' }); await p.click('[data-edit="se-l"]'); await p.waitForSelector('.cal-seance .cal-lire');
    pb.push(egal(0, await p.locator('[data-act="analyser"]').count(), 'séance analysée : plus de bouton'));
    pb.push(egal([], erreurs, 'analyse proposée : erreurs JavaScript')); await ctx.close();

    // 3. Une fenêtre ouverte quand la synchronisation finit : rien ne s'ouvre par-dessus, le rattachement attend la visite suivante.
    // (synchronisation retenue à l'ouverture, puis lancée une fois la fenêtre ouverte)
    d = jeu(); ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 390, d, { 'mrt-strava-vu': String(PARIS.maintenant.getTime()) }, TEL));
    await p.click('[data-edit="se-l"]'); await p.waitForSelector('.cal-seance'); await p.evaluate(() => { localStorage.removeItem('mrt-strava-vu'); window.mrtStrava.auto(); });
    await synchro(p, d); await p.waitForSelector('.is-hors-plan', { state: 'attached' }); await pause();
    pb.push(egal([1, 0, false, []], [await p.locator('.cal-seance').count(), await p.locator('.cal-feuille-retour').count(), d.seances.find(s => s.id === 'se-l').faite, erreurs], 'fenêtre ouverte pendant la synchronisation : elle reste, la course reçue s\'affiche dessous, sans question par-dessus'));
    await ctx.close();
    // Une séance reçue un autre jour : affichée hors plan, sans question.
    d = jeu({ recue: { date: '2026-10-19', debut: '2026-10-19T07:00:00Z' } }); ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 390, d, {}, TEL));
    await p.waitForSelector('[data-carte="se-l"]'); await synchro(p, d); await p.waitForSelector('.is-hors-plan'); await pause();
    pb.push(egal([0, []], [await p.locator('.cal-feuille-retour').count(), erreurs], 'séance reçue un autre jour : elle s\'affiche, hors plan, sans question')); await ctx.close();

    // 4. Séance faite ajoutée à la main : la même proposition ; l'analyse se range sur la séance ajoutée.
    d = jeu({ strava: false, seances: [] }); ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 1200, d, {}, PARIS));
    await p.click('[data-ajout="2026-10-19"]'); await p.waitForSelector('.cal-seance'); await p.fill('.cal-seance [name="duree_reelle"]', '004500'); await p.fill('.cal-seance [name="distance_reelle"]', '8'); await effort(p, 4);
    await p.click('.cal-seance button[type="submit"]'); await p.waitForSelector('[data-analyser]');
    pb.push(egal([PROPOSEE, 0], [await proposition(p), d.analyses.length], 'séance faite ajoutée à la main : l\'analyse proposée'));
    await p.click('[data-analyser]'); await p.waitForSelector('.cal-analyse-texte');
    pb.push(egal([1, ['Séance bien menée.'], []], [d.analyses.length, d.seances.map(s => s.analyse_ia), erreurs], 'analyse demandée : rangée sur la séance ajoutée')); await ctx.close();
    // Ajoutée « À faire » : rien.
    d = jeu({ strava: false, seances: [] }); ({ p, ctx } = await ouvrir(nav, 'calendrier.html', 1200, d, {}, PARIS));
    await p.click('[data-ajout="2026-10-22"]'); await p.waitForSelector('.cal-seance'); await p.click('.cal-seance button[type="submit"]'); await p.waitForSelector('.cal-seance', { state: 'detached' }); await pause(); await pause();
    pb.push(egal([1, 0], [d.seances.length, await p.locator('.cal-feuille-retour').count()], 'séance ajoutée à faire : pas de proposition')); await ctx.close();

    // 5. Jauge à 100 % : « Analyser » grisé et sans effet, le rappel dessous ; « Fermer » ferme.
    d = jeu({ strava: false }); Object.assign(d.seances[0], { faite: true, ressenti: 5, duree_reelle_s: 9000, distance_reelle_km: 25 });
    d.utilisationIA = { budget: true, part: 1.02, detail: [{ usage: 'plan', part: 1.02 }], pilote: false, prochaine: '2026-11-01', epuise: true, plan: false };
    ({ p, ctx, erreurs } = await ouvrir(nav, 'calendrier.html', 390, d, {}, TEL));
    await p.click('[data-edit="se-l"]'); await p.waitForSelector('.cal-seance'); await modifier(p); await effort(p, 7); await p.click('.cal-seance button[type="submit"]'); await p.waitForSelector('.cal-analyse .mrt-ia-rappel');
    await p.click('[data-analyser]', { force: true }); await pause();
    pb.push(egal(['true', 'Ton IA du mois est épuisée, elle revient le 1er nov.', 0], [await p.getAttribute('[data-analyser]', 'aria-disabled'), net(await p.textContent('.cal-analyse .mrt-ia-rappel')), d.analyses.length], 'jauge à 100 % : « Analyser » grisé, sans appel, et le rappel'));
    await p.click('.cal-analyse [data-fermer]'); await p.waitForSelector('.cal-feuille-retour', { state: 'detached' });
    pb.push(egal([7, []], [d.seances[0].ressenti, erreurs], 'jauge à 100 % : l\'effort est enregistré quand même')); await ctx.close();
    return pb;
  },

  // « L'avis du coach » (71) : écrit avec l'analyse, lu avant elle, partout où elle se lit ; rien de cassé sans l'évolution 080 ni avec un texte d'avant.
  async avisSeance(nav, db0) {
    const pb = [], { db } = jeuObjectif(db0), moi = db.profils[0].id, AVIS = 'Franchement, solide ! Tu as tenu l\'allure <b>prévue</b> jusqu\'au bout.';
    const jeu = (o, rendu, quoi) => {
      const d = JSON.parse(JSON.stringify(db)); Object.assign(d, { ecritures: [], analyses: [], activites: [], propositions: [] }, quoi);
      d.profil_entrainement = [{ utilisateur: moi, niveau: 'intermediaire', jours_course: [2, 4, 6], nb_sorties: 3, jour_long: 6 }];
      d.seances = [Object.assign({ id: 'se-a', utilisateur: moi, date: '2026-10-19', type: 'run', libelle: 'Endurance', faite: true, ressenti: 4, origine: 'ia', etat: 'acceptee', course: null, duree_s: 3000, distance_km: 8, denivele_m: 50, intensite: 'facile', realise_provenance: 'saisie', duree_reelle_s: 2880, distance_reelle_km: 8, analyse_ia: null, avis_ia: null }, o)];
      d.relais = corps => { if (corps.mode !== 'analyse') return { status: 404, body: {} }; d.analyses.push(corps); return { status: 200, body: Object.assign({ analyse: 'Séance bien menée.', adapter: false, questions: [] }, rendu) }; };
      return d;
    };
    const ouvre = async d => { const o = await ouvrir(nav, 'calendrier.html', 390, d, {}, TEL); await o.p.click('[data-edit="se-a"]'); await o.p.waitForSelector('.cal-seance .cal-lire'); return o; };
    const titres = p => p.locator('.cal-lire .cal-lire-titre').allTextContents();
    let d = jeu({}, { avis: AVIS }), { p, ctx, erreurs } = await ouvre(d);
    await p.click('[data-act="analyser"]'); await p.waitForSelector('.cal-feuille-retour .cal-analyse-texte'); for (let k = 0; k < 20 && !d.seances[0].avis_ia; k++) await pause();
    pb.push(egal([['H3 L\'avis du coach', 'P ' + AVIS, 'H3 Analyse de MyRunTools', 'P Séance bien menée.'], AVIS, 'Séance bien menée.'],
      [await p.evaluate(() => [...document.querySelector('.cal-analyse').children].map(x => x.tagName + ' ' + x.textContent)), d.seances[0].avis_ia, d.seances[0].analyse_ia], 'l\'avis avant l\'analyse, écrit tel quel ; les deux rangés sur la séance'));
    pb.push(egal([['6\'15"/km', '6\'00"/km'], true], [[d.analyses[0].contexte.seance.allure_moyenne_prevue, d.analyses[0].contexte.seance.realise.allure], await p.evaluate(() => { const x = getComputedStyle(document.querySelector('.cal-avis')), a = document.createElement('i'); a.style.color = 'var(--accent)'; document.body.append(a); return x.borderLeftColor === getComputedStyle(a).color && x.borderLeftWidth === '3px'; })], 'envoi : l\'allure prévue et la réalisée, calculées par le site ; le filet d\'Accent'));
    if (CAPTURES) await p.screenshot({ path: path.join(DOSSIER, 'captures', 'avis-seance.png') });
    await p.click('.cal-feuille-retour [data-fermer]'); await p.waitForSelector('.cal-feuille-retour', { state: 'detached' }); await p.click('[data-edit="se-a"]'); await p.waitForSelector('.cal-seance .cal-lire');
    pb.push(egal([['Ressenti', 'L\'avis du coach', 'Analyse de MyRunTools'], AVIS], [await titres(p), await p.textContent('.cal-lire .cal-avis')], 'séance rouverte : l\'avis, puis l\'analyse'));
    await modifier(p);
    pb.push(egal([['L\'avis du coach', 'Analyse de MyRunTools'], []], [await p.locator('.cal-analyse-lue .cal-zone-t').allTextContents(), erreurs], 'séance modifiée : les deux, à la lecture')); await ctx.close();
    // Un texte d'avant : l'analyse seule. Refaite par une fonction pas encore recollée : l'ancien avis ne reste pas à côté d'une nouvelle analyse.
    d = jeu({ analyse_ia: 'Avant.' }); ({ p, ctx } = await ouvre(d)); pb.push(egal([['Ressenti', 'Analyse de MyRunTools'], 0], [await titres(p), await p.locator('.cal-avis').count()], 'analyse sans avis : rien de plus')); await ctx.close();
    d = jeu({ analyse_ia: 'Avant.', avis_ia: 'Vieil avis.' }); ({ p, ctx } = await ouvre(d)); await modifier(p);
    await p.evaluate(() => { const r = [...document.querySelectorAll('[name="ressenti"]')].pop(); r.value = 7; r.dispatchEvent(new Event('input', { bubbles: true })); }); await p.click('.cal-seance button[type="submit"]'); await p.click('.cal-analyse [data-analyser]'); await p.waitForSelector('.cal-analyse-texte'); await pause();
    pb.push(egal([null, 'Séance bien menée.', 0], [d.seances[0].avis_ia, d.seances[0].analyse_ia, await p.locator('.cal-avis').count()], 'refaite sans avis : l\'ancien s\'efface')); await ctx.close();
    // Évolution 080 pas passée : l'analyse se range, l'avis se lit une fois.
    d = jeu({ avis_ia: undefined }, { avis: AVIS }, { panne080: true }); ({ p, ctx, erreurs } = await ouvre(d)); await p.click('[data-act="analyser"]'); await p.waitForSelector('.cal-feuille-retour .cal-analyse-texte');
    pb.push(egal(['Séance bien menée.', undefined, AVIS, []], [d.seances[0].analyse_ia, d.seances[0].avis_ia, await p.textContent('.cal-avis'), erreurs], 'sans l\'évolution 080 : l\'analyse rangée, l\'avis lu')); await ctx.close();
    return pb;
  }
};
