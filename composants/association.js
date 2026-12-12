// ===== Associer une séance hors plan importée à une séance du plan (Mes stats, § 6.1) =====
//
// docs/module-stats-specification.md. Une activité importée (export Strava, puis connexion) devient une séance hors plan
// (origine « import ») ; rien n'est rempli tout seul. Le coureur l'associe à la séance du plan : la séance du plan devient
// faite et reçoit le réalisé (sauf un réalisé saisi), le retour saisi la suit, l'activité lui est rattachée, la séance hors
// plan est supprimée. « Dissocier » fait l'inverse.
//   mrtAssociation.ligneHtml(ctx, s)          question sous la carte d'une séance du plan pas faite ou d'une séance hors plan importée
//   mrtAssociation.refuser(ctx, id)           « Non » : la séance hors plan reste hors plan
//   mrtAssociation.agir(ctx, id, avec)        toucher la proposition : associe « avec », sinon ouvre la feuille
//   mrtAssociation.feuille(ctx, plan)         petite feuille « Associer une séance »
//   mrtAssociation.fenetre(conteneur, ctx, s, fermer)   liens de la fenêtre d'une séance (Associer, Dissocier, Voir sur Strava)
//   mrtAssociation.realise(a)                 réalisé d'une séance tiré d'une activité (aussi pour l'import)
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
  const candidats = (ctx, s) => seances(ctx).filter(x => importee(x) && Math.abs(jourNum(x.date) - jourNum(s.date)) <= JOURS)
    .sort((x, y) => Math.abs(jourNum(x.date) - jourNum(s.date)) - Math.abs(jourNum(y.date) - jourNum(s.date)) || (x.date < y.date ? -1 : 1));
  const km = s => { const v = s.distance_reelle_km != null ? s.distance_reelle_km : s.distance_km; return Number(v) > 0 ? String(v).replace('.', ',') + ' km' : ''; };
  const duree = s => { const v = s.duree_reelle_s != null ? s.duree_reelle_s : s.duree_s; return Number(v) > 0 ? window.mrtFormat.duree(Number(v)) : ''; };
  const mesure = s => km(s) || duree(s);
  const DATE = d => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

  // Séance du plan la plus probable pour une séance hors plan importée (pas gardée hors plan) : une séance du plan à pied, pas faite,
  // à 3 jours au plus ; le même jour d'abord, puis la plus proche en date, puis la distance prévue la plus proche du réalisé.
  const PROCHE = 3;
  const kmDe = s => Number(s.distance_reelle_km != null ? s.distance_reelle_km : s.distance_km) || 0;
  const meilleur = (ctx, hors) => {
    if (!importee(hors) || hors.hors_plan_garde) return null;
    const ecart = p => Math.abs(jourNum(p.date) - jourNum(hors.date));
    return seances(ctx).filter(p => duPlan(p) && !p.faite && p.type === 'run' && ecart(p) <= PROCHE)
      .sort((x, y) => ecart(x) - ecart(y) || Math.abs(kmDe(x) - kmDe(hors)) - Math.abs(kmDe(y) - kmDe(hors)) || (x.date < y.date ? -1 : 1))[0] || null;
  };
  // Séance hors plan proposée sous une séance du plan : celles dont c'est la meilleure séance du plan, la plus proche en date.
  const pourPlan = (ctx, p) => seances(ctx).filter(h => importee(h) && meilleur(ctx, h) === p)
    .sort((x, y) => Math.abs(jourNum(x.date) - jourNum(p.date)) - Math.abs(jourNum(y.date) - jourNum(p.date)))[0] || null;
  const boutons = (plan, hors) => ' <button type="button" class="mrt-lien" data-associer="' + esc(plan.id) + '" data-avec="' + esc(hors.id) + '">Associer</button>' +
    ' <button type="button" class="mrt-lien" data-refuser="' + esc(hors.id) + '">Non</button>';

  // Question (40 et 45) : sous une séance du plan pas faite, « Faite le ven. 11 déc. ? 6,4 km sur Strava · Associer · Non » ;
  // sous une séance hors plan importée, « C'est ta séance Endurance du mer. 9 déc. ? · Associer · Non ». Un toucher associe ; « Non » la garde hors plan.
  function ligneHtml(ctx, s) {
    if (!ctx || ctx.lectureSeule || !s) return '';
    if (duPlan(s) && !s.faite) {
      const h = pourPlan(ctx, s);
      if (!h) return '';
      const txt = (h.date === s.date ? 'Faite ce jour-là ?' : 'Faite le ' + DATE(h.date) + ' ?') + (mesure(h) ? ' ' + mesure(h) + ' sur Strava' : ' Séance sur Strava');
      return '<p class="as-prop">' + esc(txt) + boutons(s, h) + '</p>';
    }
    const p = meilleur(ctx, s);
    if (!p) return '';
    return '<p class="as-prop">' + esc('C\'est ta séance ' + window.mrtPreparation.lireLibelle(p.libelle).nom + ' du ' + DATE(p.date) + ' ?') + boutons(p, s) + '</p>';
  }

  // « Non » : la séance hors plan reste hors plan, la question ne revient plus (évolution 063) ; « Associer une séance » reste possible.
  async function refuser(ctx, id) {
    const { error } = await sb().from('seances').update({ hors_plan_garde: true }).eq('id', id);
    if (error) { console.warn('Refus non enregistré', error); if (window.mrtConfirmer) window.mrtConfirmer({ texte: 'Enregistrement impossible pour l\'instant.', action: 'Fermer', seul: true }); return; }
    if (ctx.actualiser) await ctx.actualiser();
  }

  // Associer : la séance du plan prend le réalisé (sauf un réalisé saisi) et le retour de la séance hors plan, puis celle-ci disparaît.
  async function associer(plan, hors) {
    const maj = { faite: true };
    if (!aUnRealise(plan) && aUnRealise(hors)) { REALISE.forEach(k => { if (hors[k] != null) maj[k] = hors[k]; }); maj.realise_provenance = hors.realise_provenance || 'export'; }
    RETOUR.forEach(k => { if (plan[k] == null && hors[k] != null) maj[k] = hors[k]; });
    let r = await sb().from('activites').update({ seance: plan.id }).eq('seance', hors.id);
    if (!r.error) r = await sb().from('seances').update(maj).eq('id', plan.id);
    if (!r.error) r = await sb().from('seances').delete().eq('id', hors.id);
    if (r.error) { console.warn('Association impossible', r.error); return false; }
    return true;
  }

  // Dissocier : la séance hors plan revient (valeurs de l'activité, retour compris) ; la séance du plan perd ce qui venait d'elle.
  async function dissocier(plan) {
    const { data, error } = await sb().from('activites').select('*').eq('seance', plan.id);
    const a = !error && data && data[0];
    if (!a) return false;
    const re = realise(a), id = uuid(), retour = {};
    RETOUR.forEach(k => { retour[k] = plan[k] != null ? plan[k] : null; });
    const hors = Object.assign({ id, date: a.date || plan.date, type: 'run', libelle: String(a.nom || 'Course à pied').slice(0, 100), faite: true, origine: 'import',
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
      '<p class="as-msg" role="alert"></p></div>' +
      '<div class="mc-pied"><button type="button" class="mrt-btn is-principal" data-associer-ok disabled>Associer</button></div></div>';
    document.body.appendChild(voile);
    document.documentElement.classList.add('mc-ouvert');
    const $ = q => voile.querySelector(q);
    const fermer = () => { voile.remove(); document.documentElement.classList.remove('mc-ouvert'); document.removeEventListener('keydown', clavier); };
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
      ev.currentTarget.disabled = true;
      if (!await associer(plan, hors)) { $('.as-msg').textContent = 'Association impossible pour l\'instant.'; ev.currentTarget.disabled = false; return; }
      fermer();
      if (ctx.actualiser) await ctx.actualiser();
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
        if (!await dissocier(s)) return void window.mrtConfirmer({ texte: 'Dissociation impossible pour l\'instant.', action: 'Fermer', seul: true });
        if (fermer) fermer();
        if (ctx.actualiser) await ctx.actualiser();
      });
    } else if (!s.faite && candidats(ctx, s).length) {
      zone.innerHTML = '<button type="button" class="mrt-btn" data-associer-f>Associer une séance</button>';
      zone.querySelector('[data-associer-f]').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (fermer) fermer(); feuille(ctx, s); });
    }
  }

  window.mrtAssociation = { ligneHtml, agir, refuser, meilleur, feuille, fenetre, associer, dissocier, candidats, realise, aUnRealise, REALISE, RETOUR };
})();
