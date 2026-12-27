// ===== Premiers pas : la visite d'un compte neuf =====
//
// Spécification générale, § 5 bis (« Premiers pas »). En plein écran, par-dessus En un coup d'œil : huit écrans qui expliquent, avec des extraits du
// site, ce qu'on y trouve ; le coureur ajoute les pages qui lui servent (elles seules sont au menu), sa première course, puis
// répond aux questions de ce qu'il a choisi. En bas, le profil de la saison sert d'avancement : un écran, un pas ; une page ajoutée, un sommet.
// Chargé à la demande par accueil.js (mrtVisiteDue, mrtVisite), avec les feuilles de Mon plan et de Mes stats, dont viennent les extraits.
//   mrtPremiersPas.ouvrir(o)          dessine la visite, reprise à l'écran retenu ; rend { coursesChangees() }
// o : { etat (id, mesures, entrainement ; partagé avec Mon profil), strava, courses(), prefs(), edition, basculer(nom, on), fermer(adresse), refaire }
//   basculer : ajoute ou retire une page du menu (promesse : vrai si c'est enregistré) ; fermer : la visite est finie, puis va à l'adresse, s'il y en a une.
// Les questions sont celles du site : Mon plan (plan-parcours.js, mrtParcours.visite), Mon profil (profil.js, feuille avec `hote`), Strava (strava.js).
// Rien ne part à l'IA d'ici : Mon plan s'ouvre sur son récapitulatif, où « Construire mon plan avec l'IA » se propose.
(function () {
  const CLE = 'mrt-premiers-pas'; // l'écran en cours, sur l'appareil (accueil.js le lit) ; dans l'onglet seulement quand on refait la visite
  const F = window.mrtFormat, I = window.mrtIcone, P = window.mrtPreparation;
  const { esc, iso, parse, addDays, lundiDe } = P;
  const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dessin = k => { const d = window.mrtDessinsVisite[k]; return '<svg class="vi-dessin" viewBox="0 0 ' + d.l + ' ' + d.h + '" aria-hidden="true"><path class="t" d="' + d.texte + '"/><path class="a" d="' + d.accent + '"/></svg>'; };

  // ----- Les pages au choix : leur nom dans les préférences, leur nom au menu, leur sommet sur le relief -----
  const PAGES = { stats: ['Stats', 'Mes stats'], plan: ['Préparation', 'Mon plan'], nutrition: ['Nutrition', 'Ma nutrition'] };
  const CLES = Object.keys(PAGES);

  // ===== Les extraits : des morceaux du site, avec des courses, des chiffres et un coureur fictifs ; les dates partent d'aujourd'hui =====
  const auj = () => iso(new Date()), dimanche = n => addDays(lundiDe(auj()), 7 * n + 6);
  // Jours pleins jusqu'au départ (minuit si l'heure est inconnue), comme le compte à rebours des cartes et de l'en-tête.
  const joursAvant = (j, heure) => Math.floor((new Date(j + 'T' + (heure ? String(heure).slice(0, 5) : '00:00') + ':00') - Date.now()) / 864e5);
  const exemple = o => '<div class="ob-et' + (o.role === 'Objectif' ? ' is-obj' : '') + '"><div class="ob-rail"><span class="ob-pt"></span></div><article class="ob-carte">' +
    '<span class="ob-role' + (o.role === 'Objectif' ? ' is-obj' : '') + '">Confirmée\u00a0· ' + o.role + '</span><div class="ob-cpt is-court"><span class="ob-cpt-case"><b>' + joursAvant(o.date) + '</b>j</span></div>' +
    '<h3 class="ob-nom">' + o.nom + '</h3><span class="ob-date">' + F.date(o.date) + '</span><p class="ob-info">' + o.lieu + '</p><div class="ob-lignes">' +
    '<div class="ob-ligne"><span class="ob-lib">Distance</span><span class="ob-val">' + o.distance + '</span></div><div class="ob-ligne"><span class="ob-lib">Objectif</span><span class="ob-cible">' + o.but + '</span></div>' +
    '<div class="ob-ligne"><span class="ob-lib">Inscription</span><span><span class="ob-ins is-inscrit"><i></i>Inscrit</span></span></div></div></article></div>';
  const saison = () => exemple({ nom: 'Trail des Gorges', lieu: 'Mont-Clair\u00a0· Trail court', role: 'Préparatoire', date: dimanche(8), distance: '28 km · 1\u00a0250 m D+', but: '03:55:00' }) +
    exemple({ nom: 'Trail des Crêtes', lieu: 'Haut-Val\u00a0· Trail long', role: 'Objectif', date: dimanche(17), distance: '45 km · 2\u00a0100 m D+', but: 'Finisher' });

  // Un parcours de 28 km : le profil coloré selon la pente (Tracé), puis deux ravitaillements et le matériel.
  function profilParcours() {
    const pts = [[0, 445], [2.2, 445], [6.5, 905], [9, 612], [11, 630], [15.5, 1115], [17.6, 890], [20.5, 905], [22.5, 1035], [25.8, 500], [28, 425]], L = 600, H = 120, bas = 420, haut = 1115;
    const alt = k => { let i = 0; while (i < pts.length - 2 && k > pts[i + 1][0]) i++; const [a, u] = pts[i], [b, v] = pts[i + 1]; return u + (v - u) * (1 - Math.cos(Math.PI * (k - a) / (b - a))) / 2 + 9 * Math.sin(k * 5.1) + 5 * Math.sin(k * 9.7); };
    const x = k => (k / 28 * L).toFixed(1), y = a => (H - 6 - (Math.max(bas, Math.min(haut, a)) - bas) / (haut - bas) * (H - 12)).toFixed(1);
    const trait = (de, a) => { let d = ''; for (let k = de; k < a; k += 0.2) d += 'L' + x(k) + ' ' + y(alt(k)); return d + 'L' + x(a) + ' ' + y(alt(a)); };
    const courbe = 'M' + trait(0, 28).slice(1);
    const raides = [[2.6, 5.6, 1], [6.9, 7.9, 1], [7.9, 8.3, 2], [11.8, 15, 1], [16, 17, 1], [23, 24, 1], [24, 25.2, 2]].map(([a, b, c]) => '<path class="tr-raide is-' + c + '" d="M' + x(a) + ' ' + H + trait(a, b) + 'L' + x(b) + ' ' + H + 'Z"/>').join('');
    return '<div class="tr-profil"><div class="tr-alt"><span>1\u00a0115 m</span>' + [600, 800].map(v => '<i style="top:' + (y(v) / H * 100).toFixed(1) + '%">' + v + '</i>').join('') + '<span>420 m</span></div>' +
      '<div class="tr-trace"><svg viewBox="0 0 ' + L + ' ' + H + '" preserveAspectRatio="none">' + [600, 800, 1000].map(v => '<line class="tr-ligne" x1="0" x2="' + L + '" y1="' + y(v) + '" y2="' + y(v) + '" vector-effect="non-scaling-stroke"/>').join('') +
      '<path class="tr-aire" d="' + courbe + 'L' + L + ' ' + H + 'L0 ' + H + 'Z"/>' + raides + '<path class="tr-courbe" d="' + courbe + '" vector-effect="non-scaling-stroke"/></svg></div><div class="tr-km"><span>0 km</span><span>28 km</span></div></div>';
  }
  const passage = (nom, km, ...v) => '<li class="lp-ligne"><span class="lp-lieu"><span class="lp-h">' + nom + '</span><span class="lp-b">' + km + '</span></span>' + v.map((t, i) => '<span class="lp-n"><span class="lp-h' + (i ? '' : ' is-acc') + '">' + t + '</span></span>').join('') + '</li>';
  const article = (nom, impose, pris) => '<div class="lg-art"><span class="lg-art-case"><span class="mrt-coche"><input type="checkbox"' + (pris ? ' checked' : '') + '></span></span><span class="lg-art-ouvrir"><span class="lg-art-nom">' + nom + '</span>' + (impose ? '<span class="lg-impose">Imposé</span>' : '') + '<span class="lg-art-chev">' + I.droite + '</span></span></div>';
  const jourJ = () => profilParcours() + '<div class="lp-tete"><span>Ravitaillement</span><span>Passage</span><span>Barrière</span><span>Météo</span></div><ol class="lp-liste">' + passage('La Bergerie', 'km 9', '9 h 50', '10 h 45', '23°') + passage('Le Col', 'km 18', '11 h 14', '12 h 45', '22°') + '</ol>' +
    '<div class="vi-filet"><p class="vi-h">Matériel</p>' + article('Veste imperméable', true, true) + article('Couverture de survie', true, true) + article('Sifflet', true, false) + '</div>';

  const tuile = (nom, v, allure, ecart) => '<div class="st-tuile"><span class="st-tuile-l">' + nom + '</span><span class="st-grand">' + v + '</span><span class="st-tuile-s">' + allure + ' /km</span><span class="st-tuile-s st-evol">' + ecart + '</span></div>';
  function stats() {
    const d = new Date(), fin = F.date(iso(new Date(d.getFullYear(), d.getMonth(), 0)), { annee: false });
    return '<p class="st-phrase">Tu progresses : 10 km estimé en 00:50:20, 1\u00a0min\u00a005\u00a0s de mieux qu\'au ' + fin + (fin.endsWith('.') ? '' : '.') + '</p><div class="vi-filet"><p class="vi-h">Temps estimés</p><div class="st-tuiles">' +
      tuile('VMA', '14,3 km/h', '4:11', '+0,3 km/h') + tuile('Seuil', '11,7 km/h', '5:07', '+0,2 km/h') + tuile('5 km', '00:23:34', '4:43', '−0:30') + tuile('10 km', '00:50:20', '5:02', '−1:05') + tuile('Semi', '01:53:58', '5:24', '−2:27') + tuile('Marathon', '04:03:23', '5:46', '−5:14') + '</div></div>';
  }

  // Les semaines d'un plan, en % de la plus chargée : phase, sortie longue, puis les autres séances (f : faite).
  const PHASE = { b: 'base', a: 'deload', d: 'developpement', r: 'recuperation', x: 'affutage' };
  const SEMAINES = 'b 41f 16f 19f-seuil|b 41f 16f 19f-cotes 20f|b 30 13f 18|a 26 13 15|b 34 14 20|b 35 25|b 37 25|a 26 20|b 40 24|d 43 27|d 71 16|r 0 43|d 48 29|d 50 29|d 52 29|a 36 20|d 55 28|d 57 29|x 28 19|x 0 26'.split('|').map(s => s.split(' '));
  function plan() {
    const lundi = lundiDe(auj());
    return '<div class="ps-g-tete"><p class="ps-libelle">Volume</p><span class="ps-g-max">max. 56 km-effort</span></div><div class="ps-g-cols">' + SEMAINES.map(([ph, ...b], i) => '<span class="ps-g-col ph-' + PHASE[ph] + (i === 2 ? ' is-courante is-choisie' : '') + '" style="--i:' + i + '"><span class="ps-g-zone">' +
      b.map((v, k) => { const [n, l] = v.split('-'); return parseInt(n, 10) ? '<span class="ps-g-b l-' + (l || (k ? 'neutre' : 'sl')) + (n.endsWith('f') ? ' is-faite' : '') + '" style="height:' + parseInt(n, 10) + '%"></span>' : ''; }).join('') + '</span><span class="ps-g-ph"></span><span class="ps-g-rep">' +
      (i === 10 || i === 19 ? '<span class="ps-g-c r-' + (i === 19 ? 'objectif' : 'preparatoire') + '">' + I.repere + '</span>' : '') + '</span></span>').join('') + '</div><div class="ps-g-bornes"><span>' + F.date(addDays(lundi, -14), { annee: false }) + '</span><span>Jour J</span></div>' +
      '<div class="vi-filet"><p class="vi-h">Semaine 3 · du ' + F.date(lundi, { annee: false }) + ' · <span class="vi-base">Base</span></p><p class="vi-note">L\'endurance d\'abord : du volume facile et une séance courte d\'intensité modérée.</p></div>';
  }

  const C = 2 * Math.PI * 42, arc = (a, b) => 'stroke-dasharray="' + ((b - a) * C).toFixed(2) + ' ' + C.toFixed(2) + '" transform="rotate(' + (a * 360).toFixed(1) + ' 50 50)"';
  const anneau = (nom, v, min, max) => { const f = x => x / (max * 1.15); return '<div class="nu-jauge"><p class="nu-jauge-nom">' + nom + '</p><div class="nu-anneau"><svg viewBox="0 0 100 100"><circle class="nu-anneau-fond" cx="50" cy="50" r="42"/><circle class="nu-anneau-zone" cx="50" cy="50" r="42" ' + arc(f(min), f(max)) + '/><circle class="nu-anneau-rempli" cx="50" cy="50" r="42" ' + arc(0, f(v)) + '/></svg><span class="nu-anneau-v">' + v + ' g</span></div><p class="nu-jauge-reste">Reste ' + (min - v) + ' g</p></div>'; };
  const nutrition = () => '<div class="vi-besoin"><b>2\u00a0265</b> <span>kcal</span><p>Jour d\'entraînement</p><p>Calculé pour F · 60 kg · 168 cm · peu actif</p></div><div class="vi-filet"><p class="nu-ac-bilan"><span class="nu-ac-kcal">1\u00a0310</span> / 2\u00a0265 kcal</p>' +
    '<span class="nu-ac-barre"><span style="width:58%"></span></span><div class="nu-ac-anneaux">' + anneau('Protéines', 59, 84, 120) + anneau('Glucides', 186, 283, 340) + anneau('Lipides', 33, 63, 88) + '</div></div>';

  // ===== Les questions de Mon profil et de Mon plan : le titre et une phrase ; la question elle-même vient du site =====
  const QUESTIONS = {
    strava: ['Connecte Strava, gagne en efficacité', 'Tes 12 derniers mois de séances arrivent, puis les suivantes, toutes seules.'],
    niveau: ['Ton niveau', ''], blessures: ['Tes blessures', 'L\'IA prend des précautions.'], volume: ['Ton volume actuel', 'Le plan part de là.'], allure: ['Repère d\'allure', ''], semaine: ['Ta semaine', ''], but: ['Ton but', ''], debut: ['Début', ''],
    sexe: ['Sexe', 'Il entre dans le calcul de ton besoin.'], naissance: ['Date de naissance', 'Ton besoin change avec l\'âge.'], poids: ['Poids', 'Ton besoin et la dépense de tes séances en dépendent.'],
    taille: ['Taille', 'La dernière mesure pour ton besoin.'], activite: ['Activité hors sport', 'Tes séances comptent à part.']
  };
  // Ce que chaque question demande, pour l'annonce de l'écran « Toi » (les autres vont sans dire).
  const DEMANDE = { niveau: 'ton niveau', volume: 'ton volume', semaine: 'tes jours', but: 'ton but', sexe: 'sexe', naissance: 'âge', poids: 'poids', taille: 'taille', activite: 'activité' };
  const PROFIL = ['sexe', 'naissance', 'poids', 'taille', 'activite']; // Ma nutrition

  function ouvrir(o) {
    const V = window.mrtParcours.visite, garde = o.refaire ? sessionStorage : localStorage;
    const choix = new Set(CLES.filter(k => window.mrtModulesAffiches(o.prefs()).some(m => m.nom === PAGES[k][0])));
    const ctx = { id: o.etat.id, etat: o.etat, get mesures() { return o.etat.mesures; }, profil: o.etat.entrainement || null, courses: o.courses(), seances: [], semaines: [], edition: null, redessiner: surReponse };
    let recu = false; // séances arrivées de Strava pendant la visite : la page se relit à la fin
    let ajoutee = null, avant = null, ici = 'bienvenue', enregistrement = Promise.resolve(), retourStrava = null, occupe = 0;
    V.ouvrir(ctx);

    // ----- Ce qui reste à demander : décidé à l'ouverture (une réponse donnée ici garde son écran, pour y revenir) -----
    const aPoser = { stats: o.strava && o.strava.etat === 'connecte' ? [] : ['strava'], plan: V.manquent(ctx), nutrition: PROFIL.filter(k => !window.mrtProfil.faiteDe(k, o.etat.mesures, o.etat.entrainement)) };
    // La course du plan : celle qu'on vient d'ajouter, sinon la prochaine confirmée ; aucune s'il y a déjà un Objectif, ou si seul le mois est connu.
    const aVenir = () => window.mrtCoursesRoute(o.courses()).filter(c => window.mrtDernierJour(c) >= auj());
    function courseDuPlan() {
      const l = aVenir().filter(c => c.statut === 'confirmee');
      if (l.some(c => P.roleDe(c) === 'objectif') || P.enMaintien(ctx.profil)) return null;
      const c = l.find(x => x.id === ajoutee) || l[0];
      return c && c.date && !c.date_approx ? c : null;
    }
    const deLaPage = k => aPoser[k].concat(k === 'plan' && courseDuPlan() ? ['but', 'debut'] : []);
    const questions = () => CLES.filter(k => choix.has(k)).flatMap(k => deLaPage(k).map((q, i, l) => ({ q, k, i, n: l.length })));
    const etapes = () => ['bienvenue', 'saison', 'jourj', 'stats', 'plan', 'nutrition', 'course'].concat(questions().length ? ['toi'].concat(questions().map(x => 'q:' + x.q)) : [], ['pret']);
    const question = e => (e.startsWith('q:') ? e.slice(2) : null);

    // ----- Les écrans : le numéro de la station sur le relief, le contenu, le bouton -----
    const tete = (etiq, titre, texte) => '<div class="vi-tete">' + (etiq ? '<p class="vi-etiq">' + etiq + '</p>' : '') + '<h2 tabindex="-1">' + titre + '</h2>' + (texte ? '<p class="vi-p">' + texte + '</p>' : '') + '</div>';
    const extrait = (html, nu) => '<div class="vi-extrait' + (nu ? '' : ' is-cadre') + '" inert aria-hidden="true">' + html + '</div>';
    const lignes = (...l) => '<ul class="vi-lignes">' + l.filter(Boolean).map(([t, s]) => '<li><b>' + t + '</b><span>' + s + '</span></li>').join('') + '</ul>';
    const auChoix = k => PAGES[k][1] + ' <small>· au choix</small>';
    const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);
    // Ma première course : à ajouter, ajoutée (sa carte), ou ajoutée mais déjà courue (la prochaine reste à ajouter).
    const laCourse = () => { const l = aVenir(); return l.find(c => c.id === ajoutee) || l.find(c => c.statut === 'confirmee') || l[0] || o.courses().find(c => c.id === ajoutee) || null; };
    const passee = c => !aVenir().some(x => x.id === c.id) && (c.etat === 'courue' || (!!c.date && window.mrtDernierJour(c) < auj()));
    function ecranCourse() {
      const c = laCourse(), nom = c && esc(window.mrtNomCourse(c)), etiq = o.courses().length > (ajoutee ? 1 : 0) ? 'Ta prochaine course' : 'Ta première course';
      if (!c) return tete(etiq, 'Ajoute ta prochaine course', 'Celle qui te fait envie, même si c\'est dans un an.') + dessin('course') + lignes(['Son nom, sa date, son type et sa distance', 'Tu complètes le reste quand tu veux.']);
      if (passee(c)) return tete(etiq, nom + ' est dans ton palmarès', 'Ajoute aussi la prochaine, celle qui te fait envie.') + dessin('course');
      const n = c.date && !c.date_approx ? joursAvant(c.date, c.heure) : null, liste = c.statut === 'a_surveiller';
      return tete(etiq, nom + (liste ? ' est dans ta liste' : ' est dans ta saison'),
        liste ? 'Repérée : tu décideras plus tard.' : n > 1 ? 'Plus que ' + n + ' jours : le compte à rebours est lancé.' : n !== null ? 'C\'est tout proche : le compte à rebours est lancé.' : 'Précise sa date dès que tu la connais.') +
        extrait('<div class="ob-et">' + '<div class="ob-rail"><span class="ob-pt"></span></div>' + window.mrtCartes.carteCourse(c) + '</div>', true) + dessin('course');
    }
    const annonce = k => { const l = deLaPage(k); if (!l.length) return null;
      const t = l.map(q => DEMANDE[q]).filter(Boolean).join(', '); return [PAGES[k][1], k === 'stats' ? 'Strava, en une touche' : t ? majuscule(t) : l.map(q => QUESTIONS[q][0]).join(', ')]; };
    const ECRANS = {
      bienvenue: { n: 0, html: () => '<img class="vi-logo" src="composants/images/logo-myruntools.webp" width="720" height="709" alt="MyRunTools">' +
        tete('', 'Toutes tes courses. Un\u00a0seul endroit.', 'Ta saison, ton plan, tes repas et ton jour J dans une seule appli. Sur route, en trail, ou les deux.') + '<p class="vi-p"><b>Tu gardes ce qui te sert, rien de plus.</b></p>', ok: 'Découvrir' },
      saison: { n: 1, html: () => tete('Ma saison', 'Vois toute ta saison d\'un coup d\'œil', 'Chaque course a son rôle : Objectif, Préparatoire ou Plaisir. Tu sais ce qui arrive, et dans combien de jours.') + extrait(saison(), true) + lignes(['Une hésitation entre deux courses ?', 'Garde-les en option, décide plus tard.']) },
      jourj: { n: 2, html: () => tete('Le jour J', 'Tu connais déjà le parcours', 'Les montées, l\'heure à chaque ravitaillement, la barrière, la météo. Et ton matériel, à cocher.') + extrait(jourJ()) },
      stats: { n: 3, page: true, html: () => tete(auChoix('stats'), 'Tu progresses ? Réponse en une phrase', 'D\'abord la réponse, puis le détail si tu veux creuser.') + extrait(stats()) + lignes(['Connecte Strava, gagne en efficacité', 'Tes séances arrivent toutes seules.']) },
      plan: { n: 4, page: true, html: () => tete(auChoix('plan'), 'Ajoute ta course, ton\u00a0plan se construit', 'Un seul plan pour toutes tes courses, semaine après semaine, jusqu\'à l\'affûtage.') + extrait(plan()) + lignes(['Il part de toi', 'Ton niveau, tes jours, le temps que tu as.'], ['Des séances proposées par l\'IA', 'Tu les déplaces ou les supprimes quand tu veux.']) },
      nutrition: { n: 5, page: true, html: () => tete(auChoix('nutrition'), 'Mange selon ta\u00a0séance du jour', 'Jour de côtes ou jour de repos, ton besoin change : MyRunTools le calcule.') + extrait(nutrition()) + lignes(['Un repas noté en quelques touches', 'Tes favoris et tes derniers aliments d\'abord.']) },
      course: { n: 6, html: ecranCourse },
      toi: { n: 7, html: () => tete('Toi', 'Réponds à quelques questions', 'Seulement celles qui servent à ce que tu as choisi. Tu changes tes réponses quand tu veux, dans Mon profil.') + dessin('toi') + lignes(...CLES.filter(k => choix.has(k)).map(annonce)), ok: 'Commencer' },
      pret: { n: 8, html: () => tete('C\'est prêt', 'Concentre-toi sur ta course. Le reste est géré.') + dessin('pret') +
        lignes(planPret() && ['Ton plan', 'Tes réponses sont prêtes : relis-les dans Mon plan, puis construis-le.'], ['Ton menu', window.mrtModulesAffiches(menuChoisi()).map(m => esc(m.libelle || m.nom).replace(/ /g, '\u00a0')).join(' · ')],
          choix.size < 3 ? ['Envie d\'autre chose plus tard ?', 'Ajoute une page dans Mon profil, quand tu veux.'] : ['Une page de trop ?', 'Retire-la dans Mon profil, quand tu veux.']) }
    };
    // Le menu tel qu'il sera, choix en cours d'enregistrement compris.
    const menuChoisi = () => CLES.reduce((p, k) => ({ modules: (choix.has(k) ? window.mrtModulesAvec : window.mrtModulesSans)(p, PAGES[k][0]) }), Object.assign({}, o.prefs()));
    // Mon plan peut s'ouvrir sur son récapitulatif : la page est choisie, la course connue, toutes les questions ont leur réponse.
    const planPret = () => choix.has('plan') && !!courseDuPlan() && !V.manquent(ctx).length && V.faite(ctx);

    // ===== La page =====
    const el = document.createElement('section');
    el.className = 'vi'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Premiers pas');
    el.innerHTML = '<div class="vi-haut"><button type="button" class="mrt-rond mrt-zone is-etroit" data-vi="retour" aria-label="Écran précédent" title="Retour">' + I.gauche + '</button>' +
      '<button type="button" class="mrt-lien mrt-zone is-etroit" data-vi="passer">Passer</button></div><div class="vi-corps"></div><div class="vi-relief" role="img"></div><div class="vi-boutons"></div>';
    const $ = s => el.querySelector(s), corps = $('.vi-corps'), relief = $('.vi-relief');

    // ----- Le relief (le même dessin que le profil de la saison, en-tete.js) : le coureur avance d'une station par écran ; le drapeau, à « C'est prêt » -----
    const X = n => 0.05 + n * 0.108, vue = { x: X(0), stats: 0, plan: 0, nutrition: 0 };
    let anime = 0;
    function dessinerRelief() {
      const c = laCourse(), jours = c && c.date && !c.date_approx && !passee(c) ? joursAvant(c.date, c.heure) : 0;
      const pics = CLES.map((k, i) => ({ x: X(3 + i), h: vue[k], w: 0.024 })).concat({ x: X(8), h: 0.5, w: 0.036, cap: true });
      const f = x => Math.min(0.96, 0.1 + 0.03 * Math.sin(2 * Math.PI * x * 5.3 + 0.7) + 0.018 * Math.sin(2 * Math.PI * x * 13.1 + 2) + pics.reduce((s, p) => s + p.h * Math.exp(-(((x - p.x) / p.w) ** 2)), 0));
      const xa = vue.x, N = 300, pts = [...Array(N + 1)].map((_, i) => [i / N, f(i / N)]), pt = ([x, y]) => (x * 1000).toFixed(1) + ',' + ((1 - y) * 100).toFixed(2);
      const fait = pts.filter(p => p[0] < xa).concat([[xa, f(xa)]]), reste = [[xa, f(xa)]].concat(pts.filter(p => p[0] > xa)), trait = a => 'M' + a.map(pt).join(' L');
      const at = x => 'left:' + (x * 100).toFixed(2) + '%;bottom:' + (f(x) * 100).toFixed(2) + '%';
      relief.innerHTML = '<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0,101 L' + pts.map(pt).join(' L') + ' L1000,101 Z" fill="var(--surface)"/>' +
        '<path d="' + trait(reste) + '" fill="none" stroke="var(--border)" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="' + trait(fait) + '" fill="none" stroke="var(--accent)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>' +
        pics.map(p => (p.cap ? '<span class="mrt-pf-drapeau' + (xa > 0.913 ? ' is-tenu' : '') + '" style="' + at(p.x) + '">' + window.mrtProfilSaison.drapeau + '</span>' + (jours > 0 ? '<span class="mrt-pf-lab is-cap" style="' + at(p.x) + '"><b>' + jours + '\u00a0j</b></span>' : '')
          : p.h > 0.06 ? '<span class="mrt-pf-mk is-obj" style="' + at(p.x) + '"></span>' : '')).join('') + '<span class="mrt-pf-avatar" style="' + at(xa) + '">' + window.mrtProfilSaison.coureur + '</span>';
    }
    function avancer(net) {
      const qs = etapes().filter(question), n = question(ici) ? 7 + 0.55 * (qs.indexOf(ici) + 1) / (qs.length + 1) : ECRANS[ici].n;
      const but = { x: X(n) }, de = Object.assign({}, vue), t0 = performance.now();
      CLES.forEach(k => { but[k] = choix.has(k) ? 0.3 : 0; });
      relief.setAttribute('aria-label', 'Étape ' + (Math.floor(n) + 1) + ' sur 9');
      cancelAnimationFrame(anime);
      const pas = t => {
        const p = net || calme() ? 1 : Math.min(1, Math.max(0, (t - t0) / 750)), q = 1 - Math.pow(1 - p, 3);
        Object.keys(but).forEach(k => { vue[k] = de[k] + (but[k] - de[k]) * q; });
        dessinerRelief();
        if (p < 1 && el.isConnected) anime = requestAnimationFrame(pas);
      };
      pas(t0);
    }

    // ----- Les boutons : un seul principal ; pendant une question, « Continuer » relaie celui de l'écran du site (masqué, premiers-pas.css) -----
    const btn = (va, texte, principal, off) => '<button type="button" class="mrt-btn' + (principal ? ' is-principal' : '') + '" data-vi="' + va + '"' + (off ? ' disabled' : '') + '>' + texte + '</button>';
    const interne = () => corps.querySelector('.vi-q [data-pp="continuer"], .vi-q form [type="submit"]');
    function boutons() {
      const q = question(ici), E = ECRANS[ici]; let h = '';
      if (q === 'strava') h = retourStrava === true ? '' : connecte() ? btn('suite', 'Continuer', true) : btn('suite', 'Pas maintenant');
      else if (q) { const b = interne(); h = b ? btn('relais', 'Continuer', true, b.disabled) : corps.querySelector('.vi-q .ps-choix.is-on') ? btn('suite', 'Continuer', true) : ''; }
      else if (E.page) h = choix.has(ici) ? btn('non', 'Retirer') + btn('oui', 'Garder ' + PAGES[ici][1], true) : btn('non', 'Pas besoin') + btn('oui', 'Ajouter ' + PAGES[ici][1], true);
      else if (ici === 'course') { const c = laCourse(); h = c && !passee(c) ? btn('suite', 'Continuer', true) : btn('suite', c ? 'Continuer' : 'Plus tard') + btn('ajouter', I.plus + 'Course', true); }
      else if (ici === 'pret') h = planPret() ? btn('ouvrir', 'Ouvrir MyRunTools') + btn('plan', 'Ouvrir Mon plan', true) : btn('ouvrir', 'Ouvrir MyRunTools', true);
      else h = btn('suite', E.ok || 'Continuer', true);
      $('.vi-boutons').innerHTML = h;
    }

    // ----- Une question : la page qui la pose, son titre, puis l'écran du site -----
    const connecte = () => { const s = window.mrtStrava.etat(); return !!s && s.etat === 'connecte'; };
    function poser(q) {
      const zone = corps.querySelector('.vi-q'), c = courseDuPlan();
      if (q === 'strava') {
        zone.innerHTML = retourStrava === true ? '<p>' + window.mrtPatience('Connexion à Strava…', 'ligne') + '</p>'
          : (retourStrava ? '<p class="vi-strava-msg" role="status">' + (connecte() ? 'Strava est connecté. ' : '') + esc(retourStrava) + '</p>' : '') + (connecte() ? window.mrtStrava.mentionHtml() : window.mrtStrava.boutonConnecter());
        window.mrtStrava.secours(zone);
      } else if (PROFIL.includes(q)) {
        let finie = false; // un second toucher sur la même réponse ne saute pas l'écran suivant
        zone.innerHTML = '';
        window.mrtProfil.feuille({ etat: o.etat, question: q, hote: zone, surFermer: () => { if (finie) return; finie = true; suite(); } });
      } else V.dessiner(zone, ctx, q, c ? c.id : null);
    }
    // Après une réponse du parcours de Mon plan : l'écran suivant quand il est fini, sinon le même, redessiné (une pastille touchée, un message).
    function surReponse() {
      occupe = 0; o.etat.entrainement = ctx.profil;
      const q = question(ici), fini = V.passee(ctx);
      V.garder(ctx);
      if (!q) return;
      if (fini) return void suite();
      const y = corps.scrollTop; corps.classList.remove('is-entre'); poser(q); corps.scrollTop = y; boutons(); couper();
    }

    // ----- Afficher un écran -----
    function dessinerCorps() {
      const q = question(ici), x = q && questions().find(y => y.q === q), c = q === 'but' || q === 'debut' ? courseDuPlan() : null;
      ctx.courses = o.courses();
      corps.innerHTML = q ? tete(PAGES[x.k][1] + (x.n > 1 ? ' <small>· ' + (x.i + 1) + ' sur ' + x.n + '</small>' : ''), QUESTIONS[q][0], c ? 'Pour ' + esc(window.mrtNomCourse(c)) + ', le ' + F.date(c.date) + '.' : QUESTIONS[q][1]) + '<div class="vi-q"></div>' : ECRANS[ici].html();
      corps.classList.toggle('is-question', !!q); corps.classList.toggle('a-vue', !q && !!corps.querySelector('.vi-extrait, .vi-dessin')); corps.classList.toggle('a-extrait', !!corps.querySelector('.vi-extrait')); corps.classList.toggle('is-bienvenue', ici === 'bienvenue');
      if (q) poser(q);
      if (corps.querySelector('.ob-cpt[data-depart]')) window.mrtCartes.lancerCompteurs();
    }
    // Un extrait plus long que la place se fond vers le bas ; une question aussi, tant qu'il reste à lire.
    function couper() {
      const x = corps.querySelector('.vi-extrait');
      if (x) { x.classList.remove('is-coupe'); x.classList.toggle('is-coupe', x.scrollHeight > x.clientHeight + 2); }
      reste();
    }
    const reste = () => corps.classList.toggle('is-suite', corps.scrollHeight - corps.clientHeight - corps.scrollTop > 12);
    function aller(e, net) {
      const l = etapes(); ici = l.includes(e) ? e : l[l.length - 1];
      try { garde.setItem(CLE, JSON.stringify({ id: ctx.id, ecran: ici, course: ajoutee })); } catch (err) { /* la visite reprendra au début */ }
      $('[data-vi="retour"]').style.visibility = l.indexOf(ici) ? '' : 'hidden';
      const p = $('[data-vi="passer"]'); p.style.visibility = ici === 'course' || ici === 'pret' ? 'hidden' : ''; p.textContent = ici === 'toi' || question(ici) ? 'Plus tard' : 'Passer';
      dessinerCorps(); boutons(); corps.scrollTop = 0;
      corps.classList.remove('is-entre'); void corps.offsetWidth; corps.classList.add('is-entre');
      couper(); avancer(net); empiler();
      if (!net && !corps.contains(document.activeElement)) corps.querySelector('h2').focus({ preventScroll: true });
    }
    const voisin = n => { const l = etapes(); return l[Math.max(0, Math.min(l.length - 1, l.indexOf(ici) + n))]; };
    const suite = () => aller(voisin(1));

    // ----- Retour du navigateur ou du téléphone : l'écran précédent ; au premier, il quitte la page. La fiche d'une course garde sa propre entrée. -----
    let empile = false;
    const empiler = () => { if (empile || ici === 'bienvenue') return; try { history.pushState({ mrtVisite: true }, ''); empile = true; } catch (e) { /* le retour quittera la page */ } };
    function surRetour() {
      if (history.state && history.state.mrtVisite) return; // c'est la fiche, par-dessus, qui vient de se fermer
      empile = false;
      if (ici !== 'bienvenue') aller(voisin(-1));
    }

    // Une page ajoutée ou retirée : la visite avance aussitôt, l'enregistrement suit, dans l'ordre ; refusé, le choix est repris et on le dit.
    function basculer(k, on) {
      if (choix.has(k) === on) return;
      if (on) choix.add(k); else choix.delete(k);
      enregistrement = enregistrement.then(() => o.basculer(PAGES[k][0], on)).then(ok => {
        if (ok) return;
        if (on) choix.delete(k); else choix.add(k);
        if (el.isConnected) avancer(); // le sommet repart
        return window.mrtConfirmer({ texte: 'Enregistrement impossible pour l\'instant.', action: 'Fermer', seul: true });
      });
    }
    async function finir(adresse) {
      await enregistrement;
      window.removeEventListener('popstate', surRetour);
      try { sessionStorage.removeItem(CLE); localStorage.removeItem(CLE); } catch (e) { /* stockage indisponible */ }
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', caler);
      await o.fermer(adresse);
      if (adresse) return;
      cancelAnimationFrame(anime);
      if (empile && history.state && history.state.mrtVisite) history.back();
      document.documentElement.classList.remove('vi-ouverte'); el.remove();
      window.scrollTo(0, 0);
    }

    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-vi]');
      if (ev.target.closest('[data-strava-connecter]')) return void window.mrtStrava.connecter('index.html');
      // Double toucher : l'écran a déjà changé, le second ne répond pas à sa place.
      if (!b || (ev.detail > 1 && b.closest('.vi-boutons'))) return;
      const va = b.dataset.vi;
      if (va === 'retour') aller(voisin(-1));
      else if (va === 'passer') aller(ici === 'toi' || question(ici) ? 'pret' : 'course');
      else if (va === 'oui' || va === 'non') { basculer(ici, va === 'oui'); suite(); }
      else if (va === 'ajouter') { avant = o.courses().map(c => c.id); o.edition.ajouter({ defauts: { statut: 'confirmee' }, rester: true }); }
      else if (va === 'relais') { const i = interne(); if (i) i.click(); }
      else if (va === 'ouvrir' || va === 'plan') { b.disabled = true; finir(va === 'plan' ? 'preparation.html' : recu ? 'index.html' : ''); }
      else suite();
    });
    // Mon plan range chaque réponse avant de passer à la suite : d'ici là, un second toucher ne compte pas.
    corps.addEventListener('click', ev => {
      if (!ev.target.closest('.pp button')) return;
      if (Date.now() - occupe < 6000) { ev.stopPropagation(); return; }
      occupe = Date.now();
    }, true);
    // Clavier du téléphone ouvert : la visite se cale au-dessus, les boutons restent en vue ; le relief laisse sa place.
    const vv = window.visualViewport;
    const caler = () => { const ouvert = window.innerHeight - vv.height > 120; el.classList.toggle('is-clavier', ouvert); el.style.height = ouvert ? vv.height + 'px' : ''; el.style.top = ouvert ? vv.offsetTop + 'px' : ''; couper(); };
    if (vv) vv.addEventListener('resize', caler);
    corps.addEventListener('scroll', reste, { passive: true });
    window.addEventListener('popstate', surRetour);

    // ----- Reprise : l'écran retenu (une question déjà répondue est passée) ; retour de Strava : sa question, le temps de la connexion -----
    let repris = null;
    try { repris = JSON.parse(sessionStorage.getItem(CLE) || localStorage.getItem(CLE)); } catch (e) { /* début */ }
    if (repris && repris.id !== ctx.id) repris = null;
    if (repris) ajoutee = repris.course || null;
    if (/[?&]state=/.test(location.search) && !connecte()) {
      retourStrava = true; repris = { ecran: 'q:strava' };
      window.mrtStrava.retour().then(m => { retourStrava = m || ''; recu = connecte(); if (ici === 'q:strava') { dessinerCorps(); boutons(); couper(); } });
    }
    document.body.appendChild(el);
    document.documentElement.classList.add('vi-ouverte');
    const l = etapes(), e = repris && repris.ecran;
    aller(l.includes(e) ? e : e && question(e) ? questions().length ? 'q:' + questions()[0].q : 'pret' : 'bienvenue', true);
    new ResizeObserver(couper).observe(corps);
    if (document.fonts) document.fonts.ready.then(couper);

    return {
      // Une course ajoutée depuis la visite : son écran se redessine, avec sa carte et son compte à rebours.
      coursesChangees() {
        const c = avant && o.courses().find(x => !avant.includes(x.id));
        if (c) ajoutee = c.id;
        avant = null;
        if (ici === 'course') aller('course');
      }
    };
  }

  window.mrtPremiersPas = { ouvrir };
})();
