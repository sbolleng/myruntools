// ===== Mes outils : allure selon la chaleur, zones cardiaques, VO2 max =====
//
// docs/module-outils-specification.md. Un seul cadre, une ligne repliable par outil (celle de Mes stats, stats.css), préremplie par Mon profil,
// les séances et le Palmarès. Tout est calculé ici, sans IA. Un essai ne change jamais Mon profil ; aucune écriture en base.
//   mrtOutils.corriger(allure, { temp, rosee | humidite })   l'allure pour le même effort (§ 3.1) : { indice, vite, lente, extreme }
//   mrtOutils.vo2Effort(km, s), vo2Seance(allure, fc, max, repos)   VO2 max (§ 3.3) ; vo2Seance : null pour une séance trop facile
//   mrtOutils.page(el, ctx)      la page ; ctx : { id, courses, mesures, lectureSeule }
// Un outil de plus : une ligne dans OUTILS, son corps et sa mise à jour.
// À charger après temps-estimes.js (efforts, VMA, zones), logistique.js (liste de propositions), meteo.js (villes, moments) et profil.js.
(function () {
  const { esc, autocompletion } = window.mrtLogistique.outils;
  const { estimer, valeurs, vmaProfil, zones } = window.mrtTempsEstimes;
  const F = () => window.mrtFormat;
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const allure = s => Math.floor(s / 60) + ':' + pad(s % 60);
  const signe = n => String(n).replace('-', '−').replace('.', ',');

  // ----- Allure selon la chaleur (§ 3.1) : WBGT simplifié (température et vapeur d'eau), puis 0,3 à 0,6 % par degré au-dessus de 15.
  const vapeur = t => 6.105 * Math.exp(17.27 * t / (237.7 + t)); // hPa : pression de vapeur au point de rosée (à la température : la saturante)
  const SEUIL = 15, EXTREME = 28, RAPIDE = 0.003, LENTE = 0.006;
  function corriger(base, air) {
    const e = air.rosee != null ? vapeur(air.rosee) : air.humidite / 100 * vapeur(air.temp);
    const indice = 0.567 * air.temp + 0.393 * e + 3.94, trop = Math.max(0, indice - SEUIL);
    return { indice, vite: Math.round(base * (1 + RAPIDE * trop)), lente: Math.round(base * (1 + LENTE * trop)), extreme: indice > EXTREME };
  }

  // ----- VO2 max (§ 3.3) : coût en oxygène d'une allure (Daniels et Gilbert, v en m/min), rapporté à la part tenue.
  const cout = v => -4.6 + 0.182258 * v + 0.000104 * v * v;
  function vo2Effort(km, s) {
    const t = s / 60;
    return cout(km * 1000 / t) / (0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t));
  }
  const PART_MIN = 0.55; // de la réserve cardiaque : en dessous, la séance ne dit rien de fiable
  function vo2Seance(base, fc, max, repos) {
    const r = (fc - repos) / (max - repos);
    return r < PART_MIN ? null : (cout(60000 / base) - 3.5) / r + 3.5;
  }

  // Séances proposées : course sur route faite des 3 derniers mois, avec sa FC moyenne, assez longue et presque plate ; dix au plus, la plus récente d'abord.
  function seancesUtiles(seances, activites, jour, fcMax, fcRepos) {
    const parSeance = {}, fin = iso(jour), debut = iso(new Date(jour.getFullYear(), jour.getMonth() - 3, jour.getDate()));
    activites.forEach(a => { if (a.seance) parSeance[a.seance] = a; });
    return seances.filter(s => s.type === 'run' && s.faite && s.date >= debut && s.date <= fin).map(s => valeurs(s, parSeance[s.id]))
      .filter(v => v.pratique === 'course' && v.dist > 0 && v.duree >= 20 && v.dplus / v.dist <= 10 && v.fc > (fcRepos || 0) && v.fc <= (fcMax || 250))
      .map(v => Object.assign(v, { allure: Math.round(v.duree * 60 / v.dist) })).filter(v => v.allure >= 150 && v.allure <= 900)
      .sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 10);
  }

  // ----- Sur l'appareil : la ville, l'outil ouvert, la méthode des zones (§ 5) ; jamais une allure ni une fréquence cardiaque. À un seul compte.
  const CLE = 'mrt-outils';
  const lire = id => { try { const g = JSON.parse(localStorage.getItem(CLE)); return g && g.compte === id ? g : {}; } catch (e) { return {}; } };
  const ecrire = (id, maj) => { try { localStorage.setItem(CLE, JSON.stringify(Object.assign({}, lire(id), maj, { compte: id }))); } catch (e) { /* stockage indisponible */ } };

  const OUTILS = [['chaleur', 'Allure selon la chaleur'], ['zones', 'Zones cardiaques'], ['vo2max', 'VO2 max']];
  const MOMENTS = [7, 12, 18, 21];
  const RACCOURCIS = [['Endurance', 0.65], ['Seuil', 0.85], ['VMA', 1]]; // parts de la VMA
  const METHODES = [['karvonen', 'Karvonen'], ['max', '% de FC max']], SOURCES = [['effort', 'Meilleur effort'], ['seance', 'Une séance']];
  const AIDES = {
    chaleur: 'Une estimation, tirée d\'études sur des courses. Plus tu es entraîné, plus tu restes près de la première allure. Sur marathon, compte plus.',
    karvonen: 'D\'après ta FC max et ta FC de repos : les zones de Mes stats.', max: 'Plus simple, mais plus bas : ne mélange pas les deux méthodes.',
    effort: 'D\'après ton temps, sans ta fréquence cardiaque : l\'estimation la plus sûre.',
    seance: 'Une estimation : 5 bpm de plus ou de moins la changent d\'environ 2 points. Choisis une sortie régulière, pas du fractionné.'
  };

  // ----- Champs : une allure en m:ss, ou les chiffres seuls (530 : 5:30, le clavier du téléphone n'a pas de « : »), sinon un nombre.
  const lireAllure = t => { const m = /^(\d{1,2})\D?([0-5]\d)$/.exec(t.trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
  const lireNombre = t => { const v = t.trim().replace(',', '.').replace('−', '-'); return v === '' ? NaN : Number(v); };
  // nom : [libellé, exemple, minimum, maximum]
  const CHAMPS = { allure: ['Mon allure (par km)', '6:00', 150, 900], temp: ['Température (°C)', '28', -20, 50], humidite: ['Humidité (%)', '50', 0, 100],
    fc: ['FC moyenne (bpm)', '145', 30, 250], fc_max: ['FC max (bpm)', '185', 100, 230], fc_repos: ['FC de repos (bpm)', '52', 30, 120] };
  const lireChamp = (k, t) => (k === 'allure' ? lireAllure(t) : lireNombre(t));
  const ecrireChamp = (k, v) => (v == null ? '' : k === 'allure' ? allure(v) : signe(v));
  // Bornes d'un champ : les siennes, resserrées par les autres (FC de repos < FC moyenne ≤ FC max).
  function bornes(k, vals) {
    let [, , a, b] = CHAMPS[k];
    if (k === 'fc_max') a = Math.max(a, (vals.fc_repos || 0) + 1, vals.fc || 0);
    if (k === 'fc_repos') b = Math.min(b, (vals.fc || vals.fc_max || 999) - 1);
    if (k === 'fc') { a = Math.max(a, (vals.fc_repos || 0) + 1); b = Math.min(b, vals.fc_max || b); }
    return [a, b];
  }
  const champ = (outil, k, vals) => { const id = 'ou-' + outil + '-' + k, d = CHAMPS[k];
    return '<div class="cal-champ ou-champ-' + k + '"><label for="' + id + '"><span>' + d[0] + '</span></label><input class="mrt-champ" id="' + id + '" data-outil="' + outil + '" data-k="' + k + '" inputmode="' +
      (k === 'temp' ? 'decimal' : 'numeric') + '" autocomplete="off" maxlength="6" placeholder="ex. ' + d[1] + '" aria-describedby="' + id + '-e" value="' + esc(ecrireChamp(k, vals[k])) + '"><p class="st-msg" id="' + id + '-e" role="alert"></p></div>'; };
  const pastilles = (attr, l, choisi, nom) => '<div class="ou-pastilles" role="group" aria-label="' + nom + '">' +
    l.map(([v, t]) => '<button type="button" class="mrt-pastille" data-' + attr + '="' + v + '" aria-pressed="' + (v === choisi) + '">' + t + '</button>').join('') + '</div>';
  const lienProfil = t => '<p class="st-vide">' + t + ' dans <button type="button" class="mrt-lien" data-profil>Mon profil</button>.</p>';
  const grand = t => '<p class="st-grand ou-grand">' + t.replace(/ /g, '\u00a0') + '</p>';
  const aide = t => '<p class="st-aide">' + t + '</p>';
  const revenir = o => '<p class="ou-lien" data-revenir-p hidden><button type="button" class="mrt-lien" data-revenir="' + o + '">Revenir à mon profil</button></p>';

  async function lireTout() {
    const db = window.mrtSupabase, moi = await window.mrtIdentifiant();
    const [s, a, e] = await Promise.all([db.from('seances').select('*').eq('utilisateur', moi).order('date'),
      db.from('activites').select('id, seance, pratique, cadence, meilleurs, date, provenance, importe_le'), db.from('profil_entrainement').select('*')]);
    return { seances: s.data || [], activites: a.data || [], entrainement: (e.data && e.data[0]) || {} };
  }

  async function page(el, ctx) {
    if (ctx.lectureSeule) { el.innerHTML = '<div class="card"><p class="st-vide">Les outils ne sont pas partagés.</p></div>'; return; }
    let donnees = await lireTout(), mesures = ctx.mesures || {};
    const garde = lire(ctx.id), demande = () => (OUTILS.some(o => '#' + o[0] === location.hash) ? location.hash.slice(1) : null);
    const ouvertes = new Set([demande() || (OUTILS.some(o => o[0] === garde.outil) ? garde.outil : 'chaleur')]);
    // L'état de chaque outil : vals, les dernières valeurs justes de ses champs ; depart, celles de Mon profil (et de la séance choisie).
    const C = { vals: {}, raccourci: null, ville: garde.ville || null, manuel: false, meteo: null, moments: [], moment: null };
    const Z = { vals: {}, methode: METHODES.some(m => m[0] === garde.methode) ? garde.methode : 'karvonen' };
    const V = { vals: {}, source: 'effort', seances: [], seance: null };
    const PAR = { chaleur: C, zones: Z, vo2max: V };
    let vma = null, estimes = null;

    function partir() { // ce que le site sait : au premier dessin, et après un passage dans Mon profil
      const en = donnees.entrainement, auj = new Date(), parSeance = {};
      const fc = { fc_max: Number(en.fc_max) || null, fc_repos: Number(mesures.fc_repos) || null };
      donnees.activites.forEach(a => { if (a.seance) parSeance[a.seance] = a; });
      vma = vmaProfil(en);
      estimes = estimer({ courses: ctx.courses || [], entrainement: en }, auj, donnees.seances.filter(s => s.faite && s.date).map(s => valeurs(s, parSeance[s.id])));
      if (vma && (C.raccourci || !C.vals.allure)) prendre(C.raccourci || 'Endurance'); // la VMA a pu changer dans Mon profil
      Z.depart = fc; Z.vals = Object.assign({}, fc);
      V.seances = seancesUtiles(donnees.seances, donnees.activites, auj, fc.fc_max, fc.fc_repos);
      choisirSeance(V.seances[0] || null, fc);
    }
    function prendre(nom) { C.raccourci = nom; C.vals.allure = Math.round(3600 / (vma * RACCOURCIS.find(r => r[0] === nom)[1])); }
    function choisirSeance(s, fc) {
      V.seance = s;
      V.depart = Object.assign({ allure: s ? s.allure : null, fc: s ? s.fc : null }, fc || Z.depart);
      V.vals = Object.assign({}, V.depart);
    }

    const court = () => (C.ville ? C.ville.nom.split(',')[0] : ''); // dans le champ : « Lyon » ; le nom entier dans les propositions

    // ----- Les réponses : { html, resume } ; html, le haut de l'outil déplié ; resume, sous le titre replié.
    const phrase = t => ({ html: '<p class="st-vide">' + t + '</p>', resume: t });
    const plage = r => (r.vite === r.lente ? allure(r.vite) : allure(r.vite) + ' à ' + allure(r.lente));
    function reponseChaleur() {
      const v = C.vals, m = C.moments.find(x => x.cle === C.moment), air = C.manuel ? (v.temp != null && v.humidite != null ? { temp: v.temp, humidite: v.humidite } : null) : m;
      if (!air) return C.manuel ? phrase('Écris la température et l\'humidité.') : !C.ville ? phrase('Choisis ta ville pour avoir la météo du jour.')
        : C.meteo === 'panne' ? phrase('Météo indisponible pour l\'instant.') : { html: '', resume: window.mrtPatience('Chargement de la météo…', 'ligne') };
      if (!v.allure) return phrase('Écris ton allure pour voir la correction.');
      const r = corriger(v.allure, air), a = r.vite - v.allure, b = r.lente - v.allure;
      const quand = C.manuel ? signe(v.temp) + '\u00a0°C' : (m.demain ? 'demain' : 'aujourd\'hui') + ' à ' + F().heure(m.h + ':00');
      const ecart = !b ? 'Assez frais : garde ton allure.' : (a === b ? '+' + b : a ? '+' + a + ' à +' + b : 'jusqu\'à +' + b) + '\u00a0s par km · ' + quand;
      return { html: grand(plage(r) + ' /km') + '<p class="ou-ecart">' + ecart + '</p>' + (r.extreme ? '<p class="ou-extreme">Chaleur extrême : mieux vaut courir à un autre moment.</p>' : ''),
        resume: b ? plage(r) + ' /km · ' + quand : ecart };
    }
    const manque = (v, l) => { const n = l.filter(k => !v[k]).map(k => (k === 'fc_max' ? 'ta FC max' : 'ta FC de repos')).join(' et '); return n && { html: lienProfil('Renseigne ' + n), resume: 'Renseigne ' + n + ' dans Mon profil.' }; };
    function reponseZones() {
      const v = Z.vals, karvonen = Z.methode === 'karvonen', rien = manque(v, karvonen ? ['fc_max', 'fc_repos'] : ['fc_max']);
      if (rien) return rien;
      const l = zones(karvonen ? v.fc_repos : 0, v.fc_max);
      return { html: '<table class="st-table ou-table"><thead><tr><th>Zone</th><th>Plage</th></tr></thead><tbody>' + l.map(z => '<tr><td>' + z.z + ' · ' + z.nom + '</td><td>' + z.de + ' – ' + z.a + ' bpm</td></tr>').join('') + '</tbody></table>',
        resume: 'Z2 ' + l[1].de + ' à ' + l[1].a + ' bpm' };
    }
    const essai = (o, l) => l.some(k => (o.vals[k] || null) !== (o.depart[k] || null));
    function reponseVo2() {
      if (V.source === 'effort') {
        if (!estimes) return { html: lienProfil('Renseigne ta VMA'), resume: 'Renseigne ta VMA dans Mon profil.' };
        const n = Math.round(vo2Effort(10, estimes.ref));
        return { html: grand(n + ' ml/kg/min') + '<p class="ou-ecart">' + esc(estimes.origine) + '.</p>', resume: n + ', ' + esc(estimes.origine.replace(/^D/, 'd').replace(/ \([^)]*\)$|, \d\d:\d\d:\d\d(?=, )/, '')) };
      }
      const v = V.vals, rien = manque(v, ['fc_max', 'fc_repos']);
      if (rien) return rien;
      if (!v.allure || !v.fc) return phrase(V.seances.length ? 'Écris l\'allure et la FC moyenne de ta séance.' : 'Aucune séance de course avec fréquence cardiaque ces 3 derniers mois.');
      const n = vo2Seance(v.allure, v.fc, v.fc_max, v.fc_repos);
      if (n == null) return phrase('Séance trop facile pour une estimation juste : choisis-en une plus soutenue.');
      return { html: grand(Math.round(n) + ' ml/kg/min'), resume: Math.round(n) + (V.seance && !essai(V, ['allure', 'fc', 'fc_max', 'fc_repos']) ? ', d\'après ta séance du ' + F().date(V.seance.date) : ' ml/kg/min') };
    }
    const REPONSES = { chaleur: reponseChaleur, zones: reponseZones, vo2max: reponseVo2 };

    // Tableau des moments (8) : le premier choisi d'office ; toute la ligne se touche, la case ronde pour le clavier.
    function htmlMoments() {
      if (C.manuel || !C.ville || C.meteo === 'panne') return '';
      if (!C.moments.length) return window.mrtPatience('Chargement de la météo…', 'bloc');
      return '<div class="table-scroll"><table class="st-table ou-table ou-moments"><thead><tr><th>Moment</th><th title="Température">Temp.</th><th title="Point de rosée">Rosée</th><th>Allure</th></tr></thead><tbody>' + C.moments.map(m =>
        '<tr data-moment="' + m.cle + '"' + (m.cle === C.moment ? ' class="is-ref"' : '') + '><td><label><input type="radio" name="ou-moment" value="' + m.cle + '"' + (m.cle === C.moment ? ' checked' : '') + '>' + (m.demain ? 'demain ' : '') + F().heure(m.h + ':00') +
        '</label></td><td>' + signe(Math.round(m.temp)) + '\u00a0°C</td><td>' + signe(Math.round(m.rosee)) + '\u00a0°C</td><td>' + (C.vals.allure ? plage(corriger(C.vals.allure, m)) : '–') + '</td></tr>').join('') + '</tbody></table></div>';
    }
    const nomSeance = s => F().date(s.date, { annee: false }) + ' · ' + F().nombre(Math.round(s.dist * 10) / 10) + '\u00a0km';
    const menuSeances = () => (V.seances.length ? '<div class="cal-champ"><span>Séance</span><div class="ou-menu"><button type="button" class="mrt-btn" data-seances aria-expanded="false" aria-controls="ou-seances" aria-label="Séance : ' + (V.seance ? nomSeance(V.seance) : '') + '">' +
      (V.seance ? nomSeance(V.seance) : 'Choisir') + window.mrtIcone.chevronBas + '</button><div class="mrt-menu" id="ou-seances" role="menu" hidden>' + V.seances.map((s, i) =>
        '<button type="button" class="mrt-menu-l' + (s === V.seance ? ' is-on' : '') + '" role="menuitemradio" aria-checked="' + (s === V.seance) + '" data-seance="' + i + '">' + nomSeance(s) + ' · ' + allure(s.allure) + '\u00a0/km</button>').join('') + '</div></div></div>' : '');

    // ----- Dessin : la page une fois, puis seulement les réponses ; les champs en cours de saisie ne sont jamais redessinés.
    const CORPS = {
      chaleur: () => '<div class="ou-rep" aria-live="polite"></div><div class="ou-champs">' + champ('chaleur', 'allure', C.vals) +
        '<div class="cal-champ ou-champ-ville"' + (C.manuel ? ' hidden' : '') + '><label for="ou-ville"><span>Ville</span></label><div class="lg-auto"><input class="mrt-champ" id="ou-ville" type="text" maxlength="80" placeholder="ex. Lyon" aria-describedby="ou-ville-e" value="' + esc(court()) + '"></div><p class="st-msg" id="ou-ville-e" role="alert"></p></div></div>' +
        (vma ? pastilles('raccourci', RACCOURCIS.map(r => [r[0], r[0]]), C.raccourci, 'Allures de Mon profil') : '') +
        '<div class="ou-moments-z"></div><div class="ou-champs ou-air"' + (C.manuel ? '' : ' hidden') + '>' + champ('chaleur', 'temp', C.vals) + champ('chaleur', 'humidite', C.vals) + '</div>' +
        '<p class="ou-lien"><button type="button" class="mrt-lien" data-manuel>' + (C.manuel ? 'Revenir à la météo' : 'Saisir la température') + '</button></p>' + aide(AIDES.chaleur),
      zones: () => pastilles('methode', METHODES, Z.methode, 'Méthode') + '<div class="ou-rep" aria-live="polite"></div><div class="ou-champs">' + champ('zones', 'fc_max', Z.vals) + (Z.methode === 'karvonen' ? champ('zones', 'fc_repos', Z.vals) : '') + '</div>' +
        aide(AIDES[Z.methode]) + revenir('zones'),
      vo2max: () => '<div class="ou-rep" aria-live="polite"></div>' + pastilles('source', SOURCES, V.source, 'D\'après') + (V.source === 'seance' ? menuSeances() + '<div class="ou-champs">' + ['allure', 'fc', 'fc_max', 'fc_repos'].map(k => champ('vo2max', k, V.vals)).join('') + '</div>' : '') +
        aide(AIDES[V.source]) + revenir('vo2max')
    };
    const zone = o => el.querySelector('#' + o);
    function maj(o) {
      const z = zone(o), r = REPONSES[o](), rep = z.querySelector('.ou-rep');
      if (rep.innerHTML !== r.html) rep.innerHTML = r.html;
      z.querySelector('.st-resume').innerHTML = r.resume;
      if (o === 'chaleur') {
        const t = z.querySelector('.ou-moments-z'), focus = t.contains(document.activeElement);
        t.innerHTML = htmlMoments();
        t.querySelectorAll('.table-scroll').forEach(s => window.mrtSuite(s));
        if (focus) { const i = t.querySelector('input:checked'); if (i) i.focus(); }
        z.querySelectorAll('[data-raccourci]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.raccourci === C.raccourci)));
      } else {
        const l = [...z.querySelectorAll('input[data-k]')].map(i => i.dataset.k);
        z.querySelector('[data-revenir-p]').hidden = !essai(PAR[o], l);
      }
    }
    // Le corps d'un outil, redessiné (méthode, source, séance, retour au profil).
    function corps(o) { zone(o).querySelector('.ou-corps').innerHTML = CORPS[o](); if (o === 'chaleur') brancherVille(); maj(o); }
    function dessiner() {
      el.innerHTML = '<section class="card ou-cadre">' + OUTILS.map(([o, titre]) => '<details class="st-ligne mrt-deroule" id="' + o + '"' + (ouvertes.has(o) ? ' open' : '') + '><summary>' + window.mrtIcone.chevron +
        '<span class="st-ligne-t">' + titre + '<small class="st-resume"></small></span></summary><div class="ou-corps"></div></details>').join('') + '</section>';
      OUTILS.forEach(o => corps(o[0]));
    }

    // ----- La météo de la ville (§ 5) : rien ne part avant qu'une ville soit choisie.
    async function lireMeteo() {
      const v = C.ville;
      if (!v) return;
      if (!C.moments.length) { C.meteo = 'attente'; maj('chaleur'); }
      const l = await window.mrtMeteo.moments(v).then(x => x.filter(m => MOMENTS.includes(m.h)).slice(0, 4), () => []);
      if (C.ville !== v || (!l.length && C.moments.length)) return; // une autre ville entre-temps ; page rouverte sans réseau : la météo déjà lue reste
      C.moments = l; C.meteo = l.length ? 'ok' : 'panne';
      if (!l.some(m => m.cle === C.moment)) C.moment = l.length ? l[0].cle : null;
      maj('chaleur');
    }
    function poserVille(v) {
      C.ville = v; C.moments = []; C.moment = null; C.meteo = null;
      ecrire(ctx.id, { ville: v });
      maj('chaleur');
      return lireMeteo();
    }
    function brancherVille() {
      const i = el.querySelector('#ou-ville'), err = el.querySelector('#ou-ville-e');
      const dire = t => { err.textContent = t; i.setAttribute('aria-invalid', String(!!t)); };
      autocompletion(i.closest('.lg-auto'), async (q, signal) => {
        dire('');
        if (q.length < 2) return [];
        try { const l = await window.mrtMeteo.villes(q, signal); if (!l.length) dire('Aucune ville trouvée.'); return l.map(v => ({ texte: v.nom, valeur: v })); }
        catch (e) { if (e.name === 'AbortError') return undefined; dire('Recherche indisponible pour l\'instant.'); return null; }
      }, x => { dire(''); poserVille(x.valeur); i.value = court(); }, 300);
      // En quittant le champ : vidé, la ville est oubliée ; un texte sans choix rend la ville d'avant.
      i.addEventListener('blur', () => setTimeout(() => {
        const t = i.value.trim();
        if (!i.isConnected || document.activeElement === i || t === court()) return;
        if (!t) { dire(''); poserVille(null); } else if (C.ville) { i.value = court(); dire(''); } else if (!err.textContent) dire('Choisis une ville dans la liste.');
      }, 200));
    }

    // ----- Saisie : la réponse suit chaque frappe juste ; une valeur fausse ou vidée ne se dit qu'en quittant le champ, la dernière réponse reste.
    const juste = (o, k, t) => { const v = lireChamp(k, t), [a, b] = bornes(k, o.vals); return v >= a && v <= b ? v : null; };
    const erreur = (i, t) => { i.setAttribute('aria-invalid', String(!!t)); document.getElementById(i.id + '-e').textContent = t; };
    el.addEventListener('input', ev => {
      const i = ev.target, k = i.dataset.k, nom = i.dataset.outil;
      if (!k) return;
      const o = PAR[nom], v = juste(o, k, i.value);
      if (o === C && k === 'allure') C.raccourci = null;
      if (v != null) { o.vals[k] = v; erreur(i, ''); }
      maj(nom);
    });
    el.addEventListener('change', ev => {
      const i = ev.target, k = i.dataset.k;
      if (i.name === 'ou-moment') { C.moment = i.value; maj('chaleur'); return; }
      if (!k) return;
      const o = PAR[i.dataset.outil], v = juste(o, k, i.value), [a, b] = bornes(k, o.vals);
      if (v != null) i.value = ecrireChamp(k, v);
      else if (i.value.trim() || o.vals[k] != null) erreur(i, 'Entre ' + ecrireChamp(k, a) + ' et ' + ecrireChamp(k, b) + '.');
    });
    el.addEventListener('focusin', ev => { const i = ev.target; if (i.matches('.mrt-champ')) setTimeout(() => { if (document.activeElement === i) i.select(); }, 0); }); // prérempli : on tape par-dessus
    el.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.dataset.k) ev.target.blur(); }); // « OK » du clavier : il se range

    const menu = ouvrir => { const m = el.querySelector('#ou-seances'); if (!m) return; m.hidden = !ouvrir; el.querySelector('[data-seances]').setAttribute('aria-expanded', String(ouvrir)); };
    document.addEventListener('click', ev => { if (!ev.target.closest('.ou-menu')) menu(false); });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && el.querySelector('#ou-seances:not([hidden])')) { menu(false); el.querySelector('[data-seances]').focus(); } });
    // Redessiner l'outil retire le bouton touché : le focus revient à celui qui le remplace.
    const refaire = (o, sel) => { corps(o); const b = zone(o).querySelector(sel); if (b) b.focus({ preventScroll: true }); };
    el.addEventListener('click', ev => {
      const sur = s => ev.target.closest(s);
      let b;
      if ((b = sur('[data-raccourci]'))) { prendre(b.dataset.raccourci); const i = el.querySelector('#ou-chaleur-allure'); i.value = allure(C.vals.allure); erreur(i, ''); maj('chaleur'); }
      else if ((b = sur('[data-moment]'))) { if (!sur('label')) { C.moment = b.dataset.moment; maj('chaleur'); } }
      else if (sur('[data-manuel]')) {
        C.manuel = !C.manuel;
        const m = C.moments.find(x => x.cle === C.moment);
        if (C.manuel && m && C.vals.temp == null) { C.vals.temp = Math.round(m.temp); C.vals.humidite = Math.min(100, Math.round(100 * vapeur(m.rosee) / vapeur(m.temp))); } // on part de la météo affichée
        refaire('chaleur', '[data-manuel]');
      }
      else if ((b = sur('[data-methode]'))) { Z.methode = b.dataset.methode; ecrire(ctx.id, { methode: Z.methode }); refaire('zones', '[data-methode="' + Z.methode + '"]'); }
      else if ((b = sur('[data-source]'))) { V.source = b.dataset.source; refaire('vo2max', '[data-source="' + V.source + '"]'); }
      else if (sur('[data-seances]')) menu(el.querySelector('#ou-seances').hidden);
      else if ((b = sur('[data-seance]'))) { choisirSeance(V.seances[Number(b.dataset.seance)]); refaire('vo2max', '[data-seances]'); }
      else if ((b = sur('[data-revenir]'))) { const o = PAR[b.dataset.revenir]; o.vals = Object.assign({}, o.depart); refaire(b.dataset.revenir, 'input'); }
      else if (sur('[data-profil]')) {
        const etat = { id: ctx.id, mesures, courses: ctx.courses };
        window.mrtProfil.feuille({ etat, surFermer: async () => { donnees = await lireTout(); mesures = etat.mesures || mesures; partir(); dessiner(); } });
      }
    });
    el.addEventListener('toggle', ev => { const o = ev.target.id; if (!OUTILS.some(x => x[0] === o)) return; ouvertes[ev.target.open ? 'add' : 'delete'](o); if (ev.target.open) ecrire(ctx.id, { outil: o }); }, true);
    // Lien direct (#zones) : l'outil s'ouvre, en haut de l'écran.
    const viser = () => { const o = demande(); if (o) { zone(o).open = true; zone(o).scrollIntoView(); } };
    window.addEventListener('hashchange', viser);
    // Page rouverte plus tard (téléphone) : les moments passés laissent la place aux suivants.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) lireMeteo(); });

    partir();
    dessiner();
    viser();
    lireMeteo(); // la page n'attend pas la météo
  }

  window.mrtOutils = { corriger, vo2Effort, vo2Seance, seancesUtiles, page };
})();
