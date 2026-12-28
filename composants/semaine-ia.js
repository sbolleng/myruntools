// ===== « Adapter ma semaine » (docs/module-preparation-specification.md, § 5.6) =====
//
// Le coureur dit ce qui change dans sa semaine (« Pas dispo jeudi »), l'IA propose une décision par séance à venir, le site la vérifie
// (seances-ia.js) et la montre ; rien ne s'écrit avant « Remplacer ». Numéros du plan de page : 44 semaine, 45 phrase, 46 pastilles,
// 47 bouton, 48 aperçu, 49 « Garder l'actuelle · Remplacer ».
//   mrtSemaineIA.lien(ctx, lundi)      le lien, pour la semaine en cours et la prochaine, s'il y a une séance de l'IA à venir ; sinon rien
//   mrtSemaineIA.brancher(root, ctx)   le lien touché ouvre la fenêtre
//   mrtSemaineIA.ouvrir(ctx, lundi)
// Style : composants/preparation.css (cal-adapter-*) et la carte d'une séance (calendrier.css).
(function () {
  const P = window.mrtPreparation, { esc, iso, parse, addDays, lundiDe, lireLibelle } = P, F = window.mrtFormat, IA = () => window.mrtSeancesIA;
  const MAX = 200;
  // (46) Un début de phrase par pastille ; « suite » : il reste à compléter.
  const DEBUTS = [['Un jour pris', 'Pas dispo ', true], ['Fatigue', 'Grosse fatigue', false], ['En déplacement', 'En déplacement ', true], ['Moins de temps', 'Moins de temps : ', true]];
  const semaines = () => { const l = lundiDe(iso(new Date())); return [[l, 'Cette semaine'], [addDays(l, 7), 'Semaine prochaine']]; };
  const possible = (ctx, l) => !!(!ctx.lectureSeule && IA() && ctx.seances && semaines().some(x => x[0] === l) && IA().aAdapter(ctx, l).length);
  const lien = (ctx, l) => (possible(ctx, l) ? '<button type="button" class="mrt-lien" data-adapter-semaine="' + l + '">Adapter ma semaine</button>' : '');
  // Une proposition payée et pas encore choisie (fenêtre fermée) : retrouvée telle quelle, tant que la semaine n'a pas changé.
  let gardee = null;
  const vaut = (ctx, p) => { const l = IA().aAdapter(ctx, p.lundi); return l.length === p.lignes.length && l.every((s, k) => s.id === p.lignes[k].s.id && s.date === p.lignes[k].s.date && s.duree_s === p.lignes[k].s.duree_s); };

  // ----- (48) L'aperçu : toutes les séances de la semaine, avant et après -----
  const jourMois = d => F.date(d, { semaine: true, annee: false });
  const detail = s => { const r = P.reel(s); return [r.duree_s ? F.duree(r.duree_s) : '', Number(r.distance_km) > 0 ? F.nombre(Number(r.distance_km)) + '\u00a0km' : ''].filter(Boolean).join('\u00a0· '); };
  const RANG = { facile: 1, moderee: 2, intense: 3 };
  // Ce qui arrive à une séance, en un mot, et ce qui l'explique dessous.
  function verdict(ctx, p, { s, action, apres: x }) {
    if (action === 'retirer') return { mot: 'Retirée', cls: 'is-retiree' };
    if (action !== 'changer') return { mot: 'Inchangée', cls: 'is-meme' };
    const plusDouce = lireLibelle(x.libelle).nom !== lireLibelle(s.libelle).nom || RANG[x.intensite] < RANG[s.intensite], deplacee = x.date !== s.date;
    const notes = (deplacee ? ['prévue ' + jourMois(s.date)] : []).concat(plusDouce ? ['au lieu de ' + lireLibelle(s.libelle).nom] : [], p.ouverts.includes(x.date) ? ['jour ouvert pour cette semaine'] : []);
    return { mot: deplacee ? 'Déplacée' : plusDouce ? 'Allégée' : x.duree_s < s.duree_s || (x.distance_km || 0) < (Number(s.distance_km) || 0) ? 'Raccourcie' : 'Modifiée', cls: '', notes, avant: x.duree_s < s.duree_s ? s.duree_s : null };
  }
  const ligneHtml = ({ s, v }) => '<li class="cal-adapter-l"><span class="cal-s-date"><b>' + parse(s.date).getDate() + '</b><small>' + P.JOURS[parse(s.date).getDay()] + '</small></span>' +
    '<div class="cal-carte ' + P.lisere(s) + ' ' + v.cls + '"><span class="cal-carte-txt"><span class="cal-carte-nom">' + P.traits(s.intensite) + '<span>' + esc(lireLibelle(s.libelle).nom) + '</span></span>' +
    '<span class="cal-carte-det">' + (v.avant ? '<s>' + F.duree(v.avant) + '</s> → ' : '') + esc(detail(s)) + '</span>' + (v.notes && v.notes.length ? '<span class="cal-carte-det">' + esc(v.notes.join(' · ')) + '</span>' : '') +
    '</span><span class="cal-adapter-etat">' + v.mot + '</span></div></li>';
  function apercuHtml(ctx, p) {
    const auj = iso(new Date()), adaptees = new Set(p.lignes.map(x => x.s.id));
    const restent = ctx.seances.filter(s => lundiDe(s.date) === p.lundi && !adaptees.has(s.id) && (s.faite || s.date >= auj));
    const l = p.lignes.map(x => ({ s: x.apres || x.s, v: verdict(ctx, p, x) })).concat(restent.map(s => ({ s, v: { mot: s.faite ? 'Faite' : 'Inchangée', cls: 'is-meme' } }))).sort((a, b) => (a.s.date < b.s.date ? -1 : a.s.date > b.s.date ? 1 : 0));
    // Distance de course de la semaine, avant et après (à défaut de distance, rien).
    const km = xs => xs.filter(s => s.type === 'run').reduce((t, s) => t + (Number(P.reel(s).distance_km) || 0), 0), rond = v => F.nombre(Math.round(v * 10) / 10);
    const avant = km(restent.concat(p.lignes.map(x => x.s))), apres = km(restent.concat(p.lignes.filter(x => x.action !== 'retirer').map(x => x.apres || x.s))), change = p.lignes.some(x => x.action !== 'garder');
    return '<h2 class="cal-retour-nom" id="cal-adapter-titre">Ta semaine adaptée</h2>' +
      '<p class="cal-adapter-demande"><span>« ' + esc(p.demande) + ' »</span><button type="button" class="mrt-lien" data-adapter-modifier>Modifier</button></p>' +
      (p.explication ? '<p class="cal-adapter-txt">' + esc(p.explication) + '</p>' : '') +
      '<ul class="cal-adapter-liste">' + l.map(ligneHtml).join('') + '</ul>' +
      (avant > 0 ? '<p class="cal-adapter-total">' + (rond(apres) === rond(avant) ? rond(avant) + '\u00a0km, comme prévu' : rond(apres) + '\u00a0km au lieu de ' + rond(avant)) + '</p>' : '') +
      '<div class="mc-pied"><p class="cal-msg" role="alert"></p>' + (change ? '<div class="cal-adapter-pied"><button type="button" class="mrt-btn" data-adapter-garder>Garder l\'actuelle</button><button type="button" class="mrt-btn is-principal" data-adapter-ok>Remplacer</button></div>'
        : '<button type="button" class="mrt-btn" data-adapter-garder>Fermer</button>') + '</div>';
  }

  // ----- La fenêtre -----
  function ouvrir(ctx, lundi) {
    if (!possible(ctx, lundi)) return;
    const choix = semaines().filter(x => possible(ctx, x[0])), voile = document.createElement('div');
    let l = lundi, saisie = '', ferme = false;
    voile.className = 'mc-voile';
    voile.innerHTML = '<div class="mc-panneau mc-etroit mc-court cal-adapter" role="dialog" aria-modal="true" aria-labelledby="cal-adapter-titre" tabindex="-1"><div class="mc-corps">' +
      '<div class="pc-barre"><span></span><button type="button" class="mrt-rond is-fermer" data-fermer aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button></div><div class="cal-adapter-zone" aria-live="polite"></div></div></div>';
    const zone = voile.querySelector('.cal-adapter-zone'), panneau = voile.querySelector('.mc-panneau');
    const demandable = () => { const t = saisie.trim(); return t.length > 2 && !DEBUTS.some(d => d[2] && t === d[1].trim()); };
    // (44 à 47) La saisie.
    function formulaire(message) {
      const avant = (ctx.adaptees || []).find(x => x.lundi === l);
      zone.innerHTML = '<h2 class="cal-retour-nom" id="cal-adapter-titre">Adapter ma semaine</h2>' +
        (choix.length > 1 ? '<div class="cal-pastilles cal-adapter-semaines" role="group" aria-label="Semaine">' + choix.map(([x, nom]) => '<button type="button" class="mrt-pastille" data-adapter-l="' + x + '" aria-pressed="' + (x === l) + '">' + nom + '</button>').join('') + '</div>' : '') +
        '<p class="cal-adapter-dates">Semaine ' + F.semaine(l) + (avant ? ' · déjà adaptée : « ' + esc(avant.demande) + ' »' : '') + '</p>' +
        '<label class="cal-champ"><span>Qu\'est-ce qui change ?</span><textarea class="mrt-champ" rows="3" maxlength="' + MAX + '" placeholder="Ex. pas dispo jeudi, je peux courir samedi"></textarea><small class="cal-compteur"></small></label>' +
        '<div class="cal-adapter-debuts" role="group" aria-label="Pour commencer">' + DEBUTS.map((d, k) => '<button type="button" class="mrt-pastille" data-adapter-debut="' + k + '">' + d[0] + '</button>').join('') + '</div>' +
        '<p class="cal-adapter-aide">Tes séances faites, saisies ou déplacées restent. Tu verras le résultat avant de choisir.</p>' +
        '<div class="mc-pied"><p class="cal-msg" role="alert">' + esc(message || '') + '</p>' + window.mrtBoutonIA('Adapter ma semaine', 'data-semaine-ia', { principal: true }) + '</div>';
      suivre();
    }
    function suivre() {
      const t = zone.querySelector('textarea'); if (!t) return;
      if (t.value !== saisie) t.value = saisie;
      zone.querySelector('.cal-compteur').textContent = saisie.length + '/' + MAX;
      zone.querySelector('[data-semaine-ia]').disabled = !demandable();
    }
    const montrer = p => { gardee = p; l = p.lundi; saisie = p.demande; zone.innerHTML = apercuHtml(ctx, p); panneau.focus({ preventScroll: true }); };
    async function demander() {
      if (!demandable()) return;
      zone.innerHTML = '<h2 class="cal-retour-nom" id="cal-adapter-titre">Adapter ma semaine</h2>' + window.mrtPatience('Adaptation de ta semaine avec l\'IA…', 'bloc');
      panneau.focus({ preventScroll: true }); // le bouton touché a disparu : la fenêtre garde la main
      const p = await IA().proposerSemaine(ctx, l, saisie.trim());
      if (ferme) { if (!p.message) gardee = p; return; }
      if (p.message) formulaire(p.message); else montrer(p);
    }
    async function remplacer() {
      const p = gardee, boutons = zone.querySelectorAll('.cal-adapter-pied button');
      boutons.forEach(b => { b.disabled = true; });
      const r = await IA().ecrireSemaine(ctx, p);
      if (r.message) { boutons.forEach(b => { b.disabled = false; }); zone.querySelector('.cal-msg').textContent = r.message; return; }
      gardee = null; fermer();
      if (ctx.actualiser) await ctx.actualiser();
    }
    const fermer = () => { ferme = true; voile.remove(); document.documentElement.classList.remove('mc-ouvert'); document.removeEventListener('keydown', echap); };
    const echap = e => { if (e.key === 'Escape' && !document.querySelector('.mrt-dialogue')) fermer(); };
    document.addEventListener('keydown', echap);
    voile.addEventListener('mousedown', e => { if (e.target === voile) fermer(); });
    voile.addEventListener('input', e => { if (e.target.matches('textarea')) { saisie = e.target.value; suivre(); } });
    voile.addEventListener('click', e => {
      const de = sel => e.target.closest(sel);
      if (de('[data-fermer]')) return fermer();
      if (de('[data-adapter-garder]')) { gardee = null; return fermer(); }
      if (de('[data-adapter-ok]')) return remplacer();
      if (de('[data-semaine-ia]')) return demander();
      if (de('[data-adapter-modifier]')) { formulaire(); return zone.querySelector('textarea').focus(); }
      const s = de('[data-adapter-l]'), d = de('[data-adapter-debut]');
      if (s) { l = s.dataset.adapterL; formulaire(); zone.querySelector('[data-adapter-l="' + l + '"]').focus(); }
      if (d) { // le début s'ajoute à ce qui est déjà écrit ; la suite se tape aussitôt
        const t = DEBUTS[Number(d.dataset.adapterDebut)][1], deja = saisie.trim();
        saisie = (deja ? deja + ', ' + t.charAt(0).toLowerCase() + t.slice(1) : t).slice(0, MAX);
        suivre();
        const c = zone.querySelector('textarea'); c.focus(); c.setSelectionRange(saisie.length, saisie.length);
      }
    });
    document.body.appendChild(voile);
    document.documentElement.classList.add('mc-ouvert');
    if (gardee && gardee.lundi === l && vaut(ctx, gardee)) montrer(gardee); else formulaire();
    panneau.focus({ preventScroll: true });
  }
  const brancher = (root, ctx) => root.addEventListener('click', e => { const b = e.target.closest('[data-adapter-semaine]'); if (b) ouvrir(ctx, b.dataset.adapterSemaine); });

  window.mrtSemaineIA = { lien, ouvrir, brancher };
})();
