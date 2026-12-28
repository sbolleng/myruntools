// ===== Utilisation de l'IA : la jauge du mois =====
//
// docs/module-preferences-specification.md, § 6 bis. Une seule jauge pour tout ce que fait l'IA : la part du budget du mois, rendue par la fonction
// « proposer-seances » (mode « utilisation », sans appel à l'IA), jamais un montant. Sans budget réglé (secret BUDGET_IA), rien ne s'affiche.
//   mrtUtilisationIA.lire()          → { total, lignes: [{ usage, nom, part }], mois, prochaine, pilote, epuise, plan } ou null ; une seule lecture par page
//   mrtUtilisationIA.epuisee(iso)    « Ton IA du mois est épuisée, elle revient le 1er nov. » : la réponse des fonctions au-delà du budget
//   mrtUtilisationIA.retour(iso)     « 1er nov. » : le jour où elle revient
//   mrtUtilisationIA.rubrique(el)    la rubrique des Réglages, cachée tant qu'il n'y a pas de jauge
//   mrtUtilisationIA.carte(el)       la carte d'En un coup d'œil, à la place de el
//   surBouton(), apres(nom, corps)   appelés par mrtBoutonIA (en-tete.js) et par chaque appel à une fonction (session.js) : les rappels sous les boutons
(function () {
  const NOMS = { plan: 'Mon plan', strategie: 'Stratégies de course', analyse: 'Analyses et bilans', stats: 'Mes stats', lecture: 'Fiches remplies' };
  const FONCTIONS = ['proposer-seances', 'proposer-strategie', 'lire-page-course', 'analyser-stats'];
  const RAPPEL = 80; // à partir de 80 % : la barre en Alerte, le rappel sous les boutons
  const F = () => window.mrtFormat;
  const jour = iso => F().date(iso, { annee: false });
  const moisSuivant = () => { const n = new Date(), d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1)); return d.toISOString().slice(0, 10); };
  const retour = prochaine => jour(prochaine || moisSuivant());
  const epuisee = prochaine => ('Ton IA du mois est épuisée, elle revient le ' + retour(prochaine) + '.').replace(/\.\.$/, '.');

  // Parts entières dont la somme fait le total affiché (plus forts restes) ; le total est arrondi au-dessous : 100 % seulement une fois épuisée.
  function resumer(d) {
    const total = Math.floor(d.part * 100 + 1e-6), affiche = d.pilote ? total : Math.min(100, total);
    const k = affiche < total ? affiche / d.part : 100; // montré à 100 % au plus : le détail aussi
    const l = (d.detail || []).filter(x => x.part > 0 && NOMS[x.usage]).map(x => ({ usage: x.usage, nom: NOMS[x.usage], brut: x.part * k, part: Math.floor(x.part * k + 1e-6) })).sort((a, b) => b.brut - a.brut);
    let reste = affiche - l.reduce((t, x) => t + x.part, 0);
    l.slice().sort((a, b) => (b.brut - b.part) - (a.brut - a.part)).forEach(x => { if (reste > 0) { x.part++; reste--; } });
    return { total: affiche, lignes: l, mois: F().MOIS_LONG[(Number(d.prochaine.slice(5, 7)) + 10) % 12], prochaine: d.prochaine, pilote: !!d.pilote, epuise: !!d.epuise, plan: d.plan !== false };
  }

  let etat = null, lecture = null, minuterie = null, veille = null;
  // Une lecture à la fois ; une panne ou une fonction pas encore à jour : pas de jauge, sans rien dire.
  function lire() {
    if (!lecture) lecture = (async () => {
      try {
        const { data, error } = await window.mrtSupabase.functions.invoke('proposer-seances', { body: { mode: 'utilisation' } });
        etat = !error && data && data.budget === true && /^\d{4}-\d\d-\d\d$/.test(data.prochaine) ? resumer(data) : null;
      } catch (e) { etat = null; }
      return etat;
    })();
    return lecture;
  }

  const barre = e => '<span class="mrt-jauge" aria-hidden="true"><span' + (e.total >= RAPPEL ? ' class="is-alerte"' : '') + ' style="width:' + Math.min(100, e.total) + '%"></span></span>';

  // Rappel sous un bouton de l'IA : la part utilisée dès 80 % ; épuisée, le bouton est grisé et le rappel dit quand elle revient (jamais pour un pilote).
  // « Construire mon plan », « Adapter mon plan », « Adapter ma semaine » et les propositions de Mon plan restent ouverts avec une blessure en cours.
  const RANGEES = '.st-act, .fc-rp-actions, .mc-pied, .bc-act, .pp-pied, .st-analyse-bas, .ps-propose-act';
  function rappels() {
    document.querySelectorAll('.mrt-ia-rappel').forEach(x => x.remove());
    document.querySelectorAll('.mrt-btn.mrt-ia').forEach(b => {
      const arret = !!etat && etat.epuise && !(etat.plan && b.matches('[data-pp="construire"], [data-adapter], [data-plan-ia], [data-semaine-ia]'));
      if (arret) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      b.dataset.rappel = '';
      if (!etat || etat.total < RAPPEL) return;
      const p = document.createElement('p');
      p.className = 'mrt-ia-rappel';
      p.textContent = arret ? epuisee(etat.prochaine) : etat.total + ' % de ton IA du mois utilisés';
      (b.closest(RANGEES) || b.parentNode).appendChild(p);
    });
    // Un bouton posé plus tard (fiche ou feuille ouverte, page redessinée) reçoit le sien ; surveillé seulement s'il y a quelque chose à dire.
    if (etat && etat.total >= RAPPEL && !veille) {
      veille = new MutationObserver(() => { if (document.querySelector('.mrt-btn.mrt-ia:not([data-rappel])')) rappels(); });
      veille.observe(document.body, { childList: true, subtree: true });
    }
  }
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('.mrt-ia[aria-disabled="true"]')) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  const passer = ms => { clearTimeout(minuterie); minuterie = setTimeout(() => lire().then(rappels), ms); };

  // Ce que montrent les Réglages : une seule barre, un segment par usage à sa couleur (reglages.css, is-<usage>), du plus gros au plus petit ;
  // sa légende (pastille, nom, part), dans le même ordre ; la phrase du mois. Au-delà de 100 % (pilote), la barre est pleine : chacun sa part du tout.
  const segments = e => '<span class="mrt-jauge pref-ia-barre" aria-hidden="true">' +
    e.lignes.map(x => '<span class="is-' + x.usage + '" style="width:' + (x.brut * Math.min(1, 100 / e.total || 1)).toFixed(2) + '%"></span>').join('') + '</span>';
  const phrase = e => (e.epuise ? epuisee(e.prochaine) : e.total + ' % en ' + e.mois + ' · remise à zéro le ' + jour(e.prochaine));
  function rubrique(el) {
    return lire().then(e => {
      if (!e || !el.isConnected) return null;
      const v = el.querySelector('.pref-valeur');
      v.textContent = e.total + ' %'; v.classList.toggle('is-alerte', e.total >= RAPPEL);
      el.querySelector('.pref-corps').innerHTML = segments(e) + (e.lignes.length ? '<ul class="pref-ia">' +
        e.lignes.map(x => '<li><i class="is-' + x.usage + '" aria-hidden="true"></i>' + x.nom + ' <b>' + (x.part || '&lt; 1') + ' %</b></li>').join('') + '</ul>' : '') + '<p class="pref-ia-phrase">' + phrase(e) + '</p>';
      el.hidden = false;
      return e;
    });
  }
  // Carte d'En un coup d'œil : une ligne, toute la largeur ; elle mène à la rubrique. Déjà lue : posée tout de suite (la page se redessine souvent).
  function carte(el) {
    const poser = e => {
      if (!e || !el.isConnected) return;
      el.outerHTML = '<section class="ac-bloc ac-ia" data-bloc="ia"><a class="ac-ia-l" href="profil.html#bloc-ia"><h2 class="ac-titre">' + TITRE + '</h2>' + barre(e) +
        '<span class="ac-ia-v' + (e.total >= RAPPEL ? ' is-alerte' : '') + '">' + e.total + ' %' + window.mrtIcone.droite + '</span>' + (e.epuise ? '<span class="ac-ia-fin">' + epuisee(e.prochaine) + '</span>' : '') + '</a></section>';
    };
    if (etat) poser(etat); else lire().then(poser);
  }
  const TITRE = 'Utilisation de l\'<span class="mrt-ia-mot">IA</span>';

  window.mrtUtilisationIA = { TITRE, lire, epuisee, retour, rubrique, carte, surBouton: () => passer(0),
    // Après un appel à l'IA, la jauge se relit (une fois, même pour plusieurs appels de suite).
    apres: (nom, corps) => { if (FONCTIONS.includes(nom) && !(corps && corps.mode === 'utilisation')) { lecture = null; if (document.querySelector('.mrt-ia')) passer(1000); } } };
})();
