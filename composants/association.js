// ===== Associer une séance hors plan importée à une séance du plan (Mes stats, § 6.1) =====
//
// docs/module-stats-specification.md. Une activité importée (export Strava, puis connexion) devient une séance hors plan
// (origine « import »). Le coureur l'associe à la séance du plan (le site le lui propose dans le cas évident) : la séance du plan devient
// faite et reçoit le réalisé (sauf un réalisé saisi), le retour saisi la suit, l'activité lui est rattachée, la séance hors
// plan est supprimée, et l'effort se note aussitôt. « Dissocier » fait l'inverse.
//   mrtAssociation.aCocher(ctx, plan)         séances Strava proposées quand on coche la séance du plan (feuille « Effort et sensations »)
//   mrtAssociation.agir(ctx, id, avec)        toucher la proposition : associe « avec », sinon ouvre la feuille
//   mrtAssociation.feuille(ctx, plan)         petite feuille « Associer une séance »
//   mrtAssociation.fenetre(conteneur, ctx, s, fermer)   liens de la fenêtre d'une séance (Associer, Dissocier, Voir sur Strava)
//   mrtAssociation.realise(a)                 réalisé d'une séance tiré d'une activité (aussi pour l'import)
//   mrtAssociation.proposer(ctx)              cas évident : « Est-ce cette séance Strava ? », dans la feuille de l'effort ; rien n'est associé d'office
//   mrtAssociation.enAttente(seances)         les paires [séance prévue, séance Strava] qui attendent une réponse
//   mrtAssociation.pourPlan(seances)          les séances vues par le plan : sans les séances prévues en attente
//   mrtAssociation.garderHorsPlan(hors)       « Non » : gardée hors plan, la question ne revient plus
//   mrtAssociation.suivreSynchro(ctx)         redessine la page et pose la question quand la synchronisation discrète de Strava finit
//   mrtAssociation.lignes(titre, h)           une séance Strava en deux lignes, sous un libellé (encart, feuille de l'effort)
(function () {
  const sb = () => window.mrtSupabase;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const REALISE = ['duree_reelle_s', 'distance_reelle_km', 'denivele_reel_m', 'fc_moyenne', 'fc_max'];
  const RETOUR = ['ressenti', 'sensations', 'douleur', 'douleur_ou', 'commentaire'];
  const JOURS = 7; // séances hors plan proposées : 7 jours avant et après la séance du plan
  const aUnRealise = s => REALISE.some(k => s[k] != null);
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));

  // Réalisé d'une séance, tiré d'une activité (bornes de la table seances).
  const realise = a => {
    const km = a.distance_m ? Math.round(a.distance_m / 100) / 10 : null, sec = a.duree_s ? Math.max(1, Math.round(a.duree_s)) : null;
    return { duree_reelle_s: sec && sec <= 86400 ? sec : null, distance_reelle_km: km > 0 && km < 1000 ? km : null, denivele_reel_m: a.denivele_m >= 1 && a.denivele_m < 10000 ? a.denivele_m : null,
      fc_moyenne: a.fc_moyenne >= 30 && a.fc_moyenne <= 250 ? a.fc_moyenne : null, fc_max: a.fc_max >= 30 && a.fc_max <= 250 ? a.fc_max : null };
  };

  const jourNum = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
  const importee = s => s && s.origine === 'import';
  const duPlan = s => s && !importee(s) && s.etat !== 'proposee';
  const seances = ctx => (ctx && ctx.seances) || [];
  const duJour = (ctx, s) => seances(ctx).filter(x => importee(x) && x.date === s.date);
  // Seulement une séance du même groupe de sports (Connexion Strava, § 4 bis : Vélo avec Sortie gravel ; jamais la course à pied avec un autre sport).
  const SP = window.mrtSports;
  const memeGroupe = (a, b) => (SP ? SP.memeGroupe(a.type, b.type) : a.type === b.type);
  const candidats = (ctx, s) => seances(ctx).filter(x => importee(x) && memeGroupe(x, s) && Math.abs(jourNum(x.date) - jourNum(s.date)) <= JOURS)
    .sort((x, y) => Math.abs(jourNum(x.date) - jourNum(s.date)) - Math.abs(jourNum(y.date) - jourNum(s.date)) || (x.date < y.date ? -1 : 1));
  const km = s => { const v = s.distance_reelle_km != null ? s.distance_reelle_km : s.distance_km; return Number(v) > 0 ? String(v).replace('.', ',') + ' km' : ''; };
  const duree = s => { const v = s.duree_reelle_s != null ? s.duree_reelle_s : s.duree_s; return Number(v) > 0 ? window.mrtFormat.duree(Number(v)) : ''; };
  const mesure = s => km(s) || duree(s);
  const DATE = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

  // Séances Strava proposées quand on coche une séance du plan (Mes stats, § 6.1, 52 et 53) : les séances hors plan importées,
  // pas gardées hors plan, à 3 jours au plus ; la plus proche en date d'abord, puis la distance la plus proche du prévu.
  // Sans la liste des séances (ctx.seances), elles sont lues.
  const PROCHE = 3;
  const kmDe = s => Number(s.distance_reelle_km != null ? s.distance_reelle_km : s.distance_km) || 0;
  async function aCocher(ctx, plan) {
    let liste = ctx && Array.isArray(ctx.seances) ? ctx.seances : null;
    if (!liste) try { const { data } = await sb().from('seances').select('*').eq('origine', 'import'); liste = data || []; } catch (e) { liste = []; }
    const ecart = h => Math.abs(jourNum(h.date) - jourNum(plan.date));
    return liste.filter(h => importee(h) && !h.hors_plan_garde && h.id !== plan.id && memeGroupe(h, plan) && ecart(h) <= PROCHE)
      .sort((x, y) => ecart(x) - ecart(y) || Math.abs(kmDe(x) - kmDe(plan)) - Math.abs(kmDe(y) - kmDe(plan)) || (x.date < y.date ? -1 : 1));
  }
  // Ligne sous une carte : plus rien depuis la version 0.7 (l'association se fait en cochant la séance) ; gardée pour les pages qui l'appellent.
  const ligneHtml = () => '';

  // Associer : la séance du plan prend le réalisé (sauf un réalisé saisi) et le retour de la séance hors plan, puis celle-ci disparaît.
  // Elle garde son type et son libellé ; le réalisé suit ses propres mesures (sans distance pour une séance de durée seule…). Rend la séance à jour, ou false.
  const horsMesures = (type, k) => SP && ((k === 'distance_reelle_km' && SP.sansDistance(type)) || (k === 'denivele_reel_m' && SP.sansDenivele(type)));
  async function associer(plan, hors) {
    const maj = { faite: true };
    if (!aUnRealise(plan) && aUnRealise(hors)) { REALISE.forEach(k => { if (hors[k] != null && !horsMesures(plan.type, k)) maj[k] = hors[k]; }); maj.realise_provenance = hors.realise_provenance || 'export'; }
    RETOUR.forEach(k => { if (plan[k] == null && hors[k] != null) maj[k] = hors[k]; });
    let r = await sb().from('activites').update({ seance: plan.id }).eq('seance', hors.id);
    if (!r.error) r = await sb().from('seances').update(maj).eq('id', plan.id);
    if (!r.error) r = await sb().from('seances').delete().eq('id', hors.id);
    if (r.error) { console.warn('Association impossible', r.error); return false; }
    return Object.assign({}, plan, maj);
  }

  // Le cas évident (Mes stats, § 6.1) : une activité de course à pied importée, pas gardée hors plan, seule activité de course de son jour, le
  // jour d'une seule séance de course du plan pas faite. Rien n'est associé d'office : la question se pose, la séance prévue est « en attente ».
  // Rend les paires [séance prévue, séance Strava] ; retenues par liste de séances (le plan les redemande pour chaque séance).
  const course = x => (SP ? SP.memeGroupe(x.type, 'run') : x.type === 'run');
  const paires = new WeakMap();
  function enAttente(liste) {
    if (!liste) return [];
    if (!paires.has(liste)) {
      const jours = new Map();
      liste.filter(x => course(x) && ((importee(x) && x.faite && !x.hors_plan_garde) || (duPlan(x) && !x.faite))).forEach(x => {
        const j = jours.get(x.date) || { hors: [], plans: [] };
        (importee(x) ? j.hors : j.plans).push(x); jours.set(x.date, j);
      });
      paires.set(liste, [...jours.values()].filter(j => j.hors.length === 1 && j.plans.length === 1).map(j => [j.plans[0], j.hors[0]]));
    }
    return paires.get(liste);
  }
  // Les séances vues par le plan (graphique, ce qui part à l'IA) : sans les séances prévues en attente. La course reçue compte une fois,
  // la séance prévue n'est ni faite ni manquée.
  function pourPlan(liste) {
    const att = new Set(enAttente(liste).map(p => p[0].id));
    return att.size ? liste.filter(x => !att.has(x.id)) : liste || [];
  }
  // La question (feuille « Effort et sensations ») : « Est-ce cette séance Strava ? », pour la plus récente des 7 derniers jours, une par visite.
  // Fermée sans répondre, elle ne se repose pas d'elle-même (retenu sur l'appareil) ; l'encart de la séance prévue reste. Rien par-dessus une
  // fenêtre ouverte : ce sera à la visite suivante.
  const DEMANDEES = 'mrt-strava-demandees';
  const demandees = () => { try { return JSON.parse(localStorage.getItem(DEMANDEES)) || []; } catch (e) { return []; } };
  const retenir = id => { try { localStorage.setItem(DEMANDEES, JSON.stringify(demandees().concat(id).slice(-50))); } catch (e) { /* stockage indisponible : la question revient */ } };
  const fenetreOuverte = () => document.documentElement.classList.contains('mc-ouvert') || !!document.querySelector('.cal-voile, .mrt-dialogue');
  function proposer(ctx) {
    if (fenetreOuverte()) return;
    const vues = demandees(), a = new Date(), auj = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) / 864e5;
    const p = enAttente(seances(ctx)).filter(x => !vues.includes(x[1].id) && auj - jourNum(x[1].date) <= JOURS).sort((x, y) => (x[0].date < y[0].date ? 1 : -1))[0];
    if (p) window.mrtPreparation.feuilleRetour(ctx, p[0], () => retenir(p[1].id), { proposee: p[1] });
  }
  // « Non » : la séance Strava est gardée hors plan, la question ne revient plus. Rend vrai si c'est écrit.
  async function garderHorsPlan(hors) {
    const { error } = await sb().from('seances').update({ hors_plan_garde: true }).eq('id', hors.id);
    if (error) console.warn(error);
    return !error;
  }
  // Une séance vient d'être associée par « Associer une séance » : son effort se note aussitôt (feuille « Effort et sensations ») ; déjà noté sur la séance Strava, son analyse se propose.
  function noter(ctx, s, hors) {
    const P = window.mrtPreparation;
    if (!s.ressenti) P.feuilleRetour(ctx, s, null, { strava: hors });
    else if (!s.analyse_ia && P.analysable({}, s)) P.feuilleAnalyse(ctx, s);
  }
  // La synchronisation discrète finit après l'ouverture de la page : ce qu'elle a ajouté s'y affiche, sans attendre la visite suivante. Pas pendant
  // un calcul du plan ni une saisie de Mon plan (parcours, profil), que la page redessinée interromprait.
  function suivreSynchro(ctx) {
    window.addEventListener('mrt-strava', async e => {
      if (!e.detail || !e.detail.bilan || (ctx.ia && ctx.ia.encours) || ctx.parcours || ctx.profilOuvert) return;
      await ctx.actualiser();
      proposer(ctx);
    });
  }

  // Dissocier : la séance hors plan revient (valeurs de l'activité, retour compris) ; la séance du plan perd ce qui venait d'elle.
  async function dissocier(plan) {
    const { data, error } = await sb().from('activites').select('*').eq('seance', plan.id);
    const a = !error && data && data[0];
    if (!a) return false;
    const re = realise(a), id = uuid(), retour = {};
    RETOUR.forEach(k => { retour[k] = plan[k] != null ? plan[k] : null; });
    // Type et libellé de la séance hors plan : ceux de l'import (sport de l'activité, sinon sa pratique ; nom générique remplacé).
    const PRAT = { course: 'run', trail: 'run', tapis: 'run', marche: 'marche', randonnee: 'randonnee' };
    const def = SP ? (a.sport && SP.parCode(a.sport)) || SP.type(PRAT[a.pratique]) || SP.type(plan.type) : null;
    if (def) { if (SP.sansDistance(def.type)) re.distance_reelle_km = null; if (SP.sansDenivele(def.type)) re.denivele_reel_m = null; }
    // Gardée hors plan : la question ne se repose pas ; « Associer » reste possible.
    const hors = Object.assign({ id, hors_plan_garde: true, date: a.date || plan.date, type: def ? def.type : 'run', libelle: def ? SP.libelle(a, def) : String(a.nom || 'Course à pied').slice(0, 100), faite: true, origine: 'import',
      duree_s: re.duree_reelle_s, distance_km: re.distance_reelle_km, denivele_m: re.denivele_reel_m, realise_provenance: a.provenance === 'connexion' ? 'connexion' : 'export' }, re, retour);
    const maj = { faite: false, realise_provenance: 'saisie' };
    REALISE.forEach(k => { if (plan[k] != null && plan[k] === re[k]) maj[k] = null; }); // un réalisé saisi (autre valeur) reste
    RETOUR.forEach(k => { if (plan[k] != null) maj[k] = null; });
    let r = await sb().from('seances').insert(hors);
    if (!r.error) r = await sb().from('activites').update({ seance: id }).eq('id', a.id);
    if (!r.error) r = await sb().from('seances').update(maj).eq('id', plan.id);
    if (r.error) { console.warn('Dissociation impossible', r.error); return false; }
    return true;
  }

  // Une séance Strava en deux lignes, sous un libellé : son jour et son nom, puis ses chiffres.
  const lignes = (titre, h) => {
    const det = [km(h), duree(h), h.denivele_reel_m ? window.mrtFormat.nombre(h.denivele_reel_m) + ' m D+' : ''].filter(Boolean).join(' · ');
    return '<p class="fc-libelle">' + titre + '</p><p class="as-encart-l1">' + esc(DATE(h.date) + ' · ' + h.libelle) + '</p>' + (det ? '<p class="as-encart-l2">' + esc(det) + '</p>' : '');
  };
  const heure = iso => (iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '');

  // Petite feuille « Associer une séance » (41) : rappel (42), séances hors plan des 7 jours autour (43), « Associer » (44).
  async function feuille(ctx, plan) {
    const liste = candidats(ctx, plan);
    let debuts = {};
    if (liste.length) try {
      const { data } = await sb().from('activites').select('seance, debut').in('seance', liste.map(x => x.id));
      (data || []).forEach(a => { debuts[a.seance] = a.debut; });
    } catch (e) { /* sans l'heure */ }
    const voile = document.createElement('div');
    voile.className = 'mc-voile';
    voile.innerHTML = '<div class="mc-panneau mc-etroit mc-court as-feuille" role="dialog" aria-modal="true" aria-labelledby="as-t" tabindex="-1"><div class="mc-corps">' +
      '<div class="pc-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div>' +
      '<p class="fc-libelle" id="as-t">Associer une séance</p>' +
      '<p class="as-rappel">' + esc(window.mrtPreparation.lireLibelle(plan.libelle).nom) + ' · ' + esc(DATE(plan.date)) + '</p>' +
      (liste.length ? '<div class="ps-groupe-l" role="radiogroup" aria-labelledby="as-t">' + liste.map(x => {
        const h = heure(debuts[x.id]), det = [km(x), duree(x)].filter(Boolean).join(' · ');
        return '<button type="button" class="ps-choix" role="radio" aria-checked="false" data-id="' + esc(x.id) + '"><span class="ps-choix-t">' + esc(DATE(x.date) + (h ? ' ' + h : '') + ' · ' + x.libelle) +
          (det ? '<small>' + esc(det) + '</small>' : '') + '</span><i aria-hidden="true">✓</i></button>';
      }).join('') + '</div>' : '<p class="as-vide">Aucune séance hors plan importée dans les 7 jours autour.</p>') +
      '<div class="mc-pied"><p class="cal-msg" role="alert"></p><button type="button" class="mrt-btn is-principal" data-associer-ok disabled>Associer</button></div></div>';
    document.body.appendChild(voile);
    document.documentElement.classList.add('mc-ouvert');
    const $ = q => voile.querySelector(q);
    const fermer = () => { voile.remove(); retour.retirer(); document.documentElement.classList.remove('mc-ouvert'); document.removeEventListener('keydown', clavier); };
    const retour = window.mrtRetour(() => fermer()); // retour du navigateur : comme la croix (B30)
    const clavier = e => { if (e.key === 'Escape') fermer(); };
    document.addEventListener('keydown', clavier);
    voile.addEventListener('mousedown', e => { if (e.target === voile) fermer(); });
    voile.querySelectorAll('[data-fermer]').forEach(b => b.addEventListener('click', fermer));
    let choisi = null;
    voile.querySelectorAll('.ps-choix').forEach(b => b.addEventListener('click', () => {
      choisi = b.dataset.id;
      voile.querySelectorAll('.ps-choix').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', String(x === b)); });
      $('[data-associer-ok]').disabled = false;
    }));
    $('[data-associer-ok]').addEventListener('click', async ev => {
      const hors = seances(ctx).find(x => x.id === choisi);
      if (!hors) return;
      const b = ev.currentTarget;
      b.disabled = true;
      $('.cal-msg').innerHTML = window.mrtPatience('Association en cours…', 'ligne');
      const liee = await associer(plan, hors);
      if (!liee) { $('.cal-msg').textContent = 'Association impossible pour l\'instant.'; b.disabled = false; return; }
      fermer();
      if (ctx.actualiser) await ctx.actualiser();
      noter(ctx, liee, hors);
    });
    (voile.querySelector('.ps-choix') || voile.querySelector('[data-fermer]')).focus();
  }

  // Toucher la proposition : une seule séance hors plan ce jour-là, elle est associée aussitôt ; sinon la feuille.
  async function agir(ctx, id, avec) {
    const plan = seances(ctx).find(x => x.id === id), hors = avec && seances(ctx).find(x => x.id === avec);
    if (!plan) return;
    if (!hors) return feuille(ctx, plan);
    if (await associer(plan, hors)) { if (ctx.actualiser) await ctx.actualiser(); }
    else if (window.mrtConfirmer) window.mrtConfirmer({ texte: 'Association impossible pour l\'instant.', action: 'Fermer', seul: true });
  }

  // Fenêtre d'une séance : « Associer une séance » (séance du plan pas faite, une séance hors plan dans les 7 jours),
  // « Dissocier » (séance du plan associée), « Voir sur Strava ↗ » (séance hors plan importée).
  async function fenetre(conteneur, ctx, s, fermer) {
    if (!conteneur || !s || (ctx && ctx.lectureSeule)) return;
    const zone = document.createElement('div');
    zone.className = 'as-fenetre';
    const bas = conteneur.querySelector('.cal-bas');
    if (bas) bas.parentNode.insertBefore(zone, bas); else conteneur.appendChild(zone);
    let a = null;
    try { const { data } = await sb().from('activites').select('id, strava_id').eq('seance', s.id); a = data && data[0]; } catch (e) { /* sans lien */ }
    if (importee(s)) {
      if (a && /^\d+$/.test(String(a.strava_id))) zone.innerHTML = '<a class="mrt-lien" href="https://www.strava.com/activities/' + esc(a.strava_id) + '" target="_blank" rel="noopener">Voir sur Strava ↗</a>';
      return;
    }
    if (!duPlan(s)) return;
    if (a) {
      zone.innerHTML = '<button type="button" class="mrt-lien" data-dissocier>Dissocier</button>';
      zone.querySelector('[data-dissocier]').addEventListener('click', async e => {
        e.preventDefault(); e.stopPropagation();
        if (!(await window.mrtConfirmer({ texte: 'Dissocier cette séance ?', action: 'Dissocier' }))) return;
        const b = zone.querySelector('[data-dissocier]');
        b.disabled = true;
        b.insertAdjacentHTML('afterend', window.mrtPatience('Dissociation en cours…'));
        const fait = await dissocier(s);
        b.disabled = false; zone.querySelector('.mrt-patience').remove();
        if (!fait) return void window.mrtConfirmer({ texte: 'Dissociation impossible pour l\'instant.', action: 'Fermer', seul: true });
        if (fermer) fermer();
        if (ctx.actualiser) await ctx.actualiser();
      });
    } else if (!s.faite) {
      // Encart « Ta séance sur Strava » (Préparation, § 5.5, 25) : la séance que la feuille « Effort et sensations » choisira (3 jours au plus) ;
      // le bouton du bas « Marquer comme faite » devient « Associer et noter ».
      // Plus loin (7 jours au plus) : le lien « Associer une séance ».
      const proches = await aCocher(ctx, s), marquer = conteneur.querySelector('[data-act="marquer"]');
      if (proches.length) {
        zone.classList.add('as-encart');
        zone.innerHTML = lignes('Ta séance sur Strava', proches[0]);
        if (marquer) marquer.textContent = 'Associer et noter';
      } else if (candidats(ctx, s).length) zone.innerHTML = '<button type="button" class="mrt-lien" data-associer-f>Associer une séance</button>';
      const b = zone.querySelector('[data-associer-f]');
      if (b) b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (fermer) fermer(); feuille(ctx, s); });
    }
  }

  window.mrtAssociation = { proposer, enAttente, pourPlan, garderHorsPlan, suivreSynchro, lignes, ligneHtml, agir, aCocher, km, duree, DATE, feuille, fenetre, associer, dissocier, candidats, realise, aUnRealise, REALISE, RETOUR };
})();
