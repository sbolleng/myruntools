// ===== Listes de matériel (docs/module-logistique-specification.md, § 3.5) =====
// Une liste : un nom et des articles du catalogue ; plusieurs se combinent sur une course. À charger après logistique.js, dont elle reprend la petite feuille.
//   mrtListes.surCourse(ctx)              la feuille « Ajouter des listes » (65), ouverte par « Listes » (64) ; ctx : le matériel de la course (logistique.js)
//   mrtListes.section(zone, surCompte)    les listes de Mon profil, sous les équipements (69) ; surCompte(n) : leur nombre
// Tables materiel_listes et materiel_liste_articles (évolution 079). Une liste ajoutée est une copie : la changer ne change aucune course.
(function () {
  const O = window.mrtLogistique.outils, { esc, sans, uuid, ecrire, feuille } = O;
  const sb = () => window.mrtSupabase;
  const PANNE = 'Enregistrement impossible. Réessaie dans un moment.';
  const articlesTexte = n => n + (n > 1 ? ' articles' : ' article');
  const memeNom = (a, b) => sans(a).trim() === sans(b).trim();
  const ranger = l => l.slice().sort((a, b) => O.GROUPES.findIndex(g => g[0] === O.groupeDe(a)) - O.GROUPES.findIndex(g => g[0] === O.groupeDe(b)) || (a.ordre || 0) - (b.ordre || 0));
  const lien = (act, texte) => '<button type="button" class="mrt-lien" data-lm="' + act + '">' + texte + '</button>';
  const champNom = (id, nom) => '<div class="lg-champ"><label for="' + id + '">Nom</label><input class="mrt-champ" id="' + id + '" name="nom" maxlength="40" autocomplete="off" placeholder="Montagne, Nuit…" value="' + esc(nom) + '"></div>';
  const MSG = '<p class="lg-msg lm-msg" role="alert"></p>';
  // Une ligne à cocher ; suite : ce qui la termine (le chevron vers l'article, dans « Modifier la liste »).
  const ligne = (a, coche, suite) => '<div class="lg-art" data-article="' + esc(a.id) + '"><label class="lg-art-l lm-l"><span class="mrt-coche"><input type="checkbox"' + (coche ? ' checked' : '') + '></span><span class="lg-art-nom">' + esc(a.nom) + '</span></label>' + (suite || '') + '</div>';
  const dire = (f, texte, champ) => { f.el.querySelector('.lm-msg').textContent = texte; if (champ) { champ.setAttribute('aria-invalid', 'true'); champ.focus(); champ.addEventListener('input', () => { champ.removeAttribute('aria-invalid'); f.el.querySelector('.lm-msg').textContent = ''; }, { once: true }); } };

  // ----- Lecture et écriture -----
  // Dans l'ordre de création : [{ id, nom, articles: [identifiants] }] ; null : lecture impossible (ou évolution 079 pas encore passée).
  async function lire() {
    const [l, a] = await Promise.all([sb().from('materiel_listes').select('id, nom, cree_le').order('cree_le'), sb().from('materiel_liste_articles').select('liste, article')]);
    if (l.error || a.error) { console.warn(l.error || a.error); return null; }
    return (l.data || []).map(x => ({ id: x.id, nom: x.nom, articles: (a.data || []).filter(y => y.liste === x.id).map(y => y.article) }));
  }
  // Articles créés d'abord, puis la liste, puis ce qui y entre et en sort ; chaque étape peut être refaite après un échec, sans doublon.
  async function ecrireListe(id, nom, articles, avant, catalogue) {
    const neufs = catalogue.filter(a => a._nouveau && articles.includes(a.id));
    if (neufs.length) {
      if (!await ecrire(sb().from('materiel_catalogue').insert(neufs.map(a => ({ id: a.id, nom: a.nom, groupe: O.groupeDe(a), categorie: 'Autre', ordre: a.ordre }))))) return false;
      neufs.forEach(a => { a._nouveau = false; });
    }
    if (!await ecrire(sb().from('materiel_listes').upsert({ id, nom }))) return false;
    const plus = articles.filter(a => !avant.includes(a)), moins = avant.filter(a => !articles.includes(a));
    if (plus.length && !await ecrire(sb().from('materiel_liste_articles').upsert(plus.map(article => ({ liste: id, article })), { onConflict: 'liste,article', ignoreDuplicates: true }))) return false;
    return !moins.length || ecrire(sb().from('materiel_liste_articles').delete().eq('liste', id).in('article', moins));
  }

  // ===================== Sur une course : « Ajouter des listes » (65 à 68, 72, 74) =====================
  // ctx : { page, articles() : ceux de la course, avec leur fiche ; catalogue() ; ajouter(identifiants) : vrai si c'est fait }.
  function surCourse(ctx) {
    let listes = null;
    const choisies = new Set(), decoches = new Set(); // un article décoché le reste quand on choisit une autre liste
    const f = feuille('Ajouter des listes', window.mrtPatience('Chargement…', 'bloc'), { sansQuestion: true, bouton: '<button type="button" class="mrt-btn is-principal" data-lm="ajouter" disabled>Ajouter</button>' });
    const corps = f.el.querySelector('.lg-feuille-c'), pied = f.el.querySelector('.mc-pied'), bouton = pied.querySelector('button');
    const reunis = () => { const ids = new Set(listes.filter(l => choisies.has(l.id)).flatMap(l => l.articles)); return ranger(ctx.catalogue().filter(a => ids.has(a.id))); };
    const surLaCourse = () => new Set(ctx.articles().map(m => m.article));
    const aAjouter = () => { const la = surLaCourse(); return reunis().filter(a => !la.has(a.id) && !decoches.has(a.id)).map(a => a.id); };
    const compter = () => { const n = aAjouter().length; bouton.disabled = !n; bouton.textContent = n ? 'Ajouter ' + articlesTexte(n) : 'Ajouter'; };
    function articles() {
      const la = surLaCourse(), tous = reunis(), neufs = tous.filter(a => !la.has(a.id)), deja = tous.filter(a => la.has(a.id));
      corps.querySelector('.lm-articles').innerHTML = !choisies.size ? '<p class="lm-note">Choisis une ou plusieurs listes.</p>'
        : !tous.length ? '<p class="lm-note">Aucun article dans cette liste.</p>'
        : !neufs.length ? '<p class="lm-note">Tout est déjà sur la course.</p>'
        : O.parGroupe(neufs.map(a => ({ fiche: a })), x => ligne(x.fiche, !decoches.has(x.fiche.id))) + (deja.length ? '<p class="lm-note">Déjà sur la course : ' + deja.map(a => esc(a.nom)).join(', ') + '</p>' : '');
      compter();
    }
    function dessiner() {
      const matos = ctx.articles().length, gerer = ctx.page ? '<a class="mrt-lien" href="profil.html#materiel">Gérer mes listes' + window.mrtIcone.droite + '</a>' : '';
      if (!listes || !listes.length) {
        corps.innerHTML = '<p class="lm-note">' + (!listes ? 'Tes listes ne sont pas disponibles pour l\'instant. Réessaie dans un moment.' : 'Aucune liste pour l\'instant.' + (matos ? '' : ' Crée la première dans Mon profil, « Mon matériel ».')) + '</p>' + (listes && gerer ? '<div class="lm-liens">' + gerer + '</div>' : '');
        pied.hidden = !listes || !matos;
        bouton.disabled = false; bouton.dataset.lm = 'enregistrer'; bouton.textContent = 'Enregistrer ce matériel comme liste';
        return;
      }
      pied.hidden = false; bouton.dataset.lm = 'ajouter';
      corps.innerHTML = '<div class="lg-pastilles" role="group" aria-label="Listes">' + listes.map(l => '<button type="button" class="mrt-pastille" aria-pressed="' + choisies.has(l.id) + '" data-lm="choisir" data-id="' + esc(l.id) + '">' + esc(l.nom) + '</button>').join('') + '</div>' +
        '<div class="lm-articles"></div>' + MSG + (matos || gerer ? '<div class="lm-liens">' + (matos ? lien('enregistrer', 'Enregistrer ce matériel comme liste') : '') + gerer + '</div>' : '');
      articles();
    }
    f.el.addEventListener('change', e => { const l = e.target.closest('[data-article]'); if (!l) return; if (e.target.checked) decoches.delete(l.dataset.article); else decoches.add(l.dataset.article); compter(); });
    f.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-lm]'); if (!b) return;
      if (b.dataset.lm === 'choisir') { const id = b.dataset.id; if (!choisies.delete(id)) choisies.add(id); b.setAttribute('aria-pressed', String(choisies.has(id))); articles(); }
      else if (b.dataset.lm === 'enregistrer') enregistrerComme(ctx, listes, dessiner);
      else if (b.dataset.lm === 'ajouter') {
        bouton.disabled = true;
        if (await ctx.ajouter(aAjouter())) f.fermer(); else { dire(f, PANNE); bouton.disabled = false; }
      }
    });
    lire().then(l => { listes = l; if (l && l.length === 1) choisies.add(l[0].id); dessiner(); });
  }

  // (72) Le matériel de la course devient une liste, sans « Imposé » ni « Pris » ; un nom déjà pris : la liste est remplacée, après confirmation.
  function enregistrerComme(ctx, listes, ensuite) {
    const fiches = ranger(ctx.articles().map(m => m.fiche));
    const f = feuille('Enregistrer comme liste', '<form class="lg-form" id="lm-form-course" novalidate>' + champNom('lm-nom-course', '') + '<div class="lm-lignes"><p class="lg-cat">Matériel de cette course</p>' + fiches.map(a => ligne(a, true)).join('') + '</div>' +
      '<p class="lm-note">« Imposé » et « Pris » restent sur la course.</p>' + MSG + '</form>', { formulaire: 'lm-form-course' });
    const form = f.el.querySelector('form');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const nom = form.nom.value.trim(), articles = [...form.querySelectorAll('[data-article]')].filter(l => l.querySelector('input').checked).map(l => l.dataset.article);
      if (!nom) return dire(f, 'Donne un nom à la liste.', form.nom);
      if (!articles.length) return dire(f, 'Coche au moins un article.');
      const la = listes.find(l => memeNom(l.nom, nom));
      if (la && !await window.mrtConfirmer({ texte: 'Remplacer la liste « ' + la.nom + ' » ?', action: 'Remplacer' })) return;
      const id = la ? la.id : uuid(), b = f.el.querySelector('.mc-pied button');
      b.disabled = true;
      if (!await ecrireListe(id, nom, articles, la ? la.articles : [], ctx.catalogue())) { b.disabled = false; return dire(f, PANNE); }
      if (la) Object.assign(la, { nom, articles }); else listes.push({ id, nom, articles });
      f.fermer(); ensuite();
    });
    form.nom.focus({ preventScroll: true });
  }

  // ===================== Mon profil : les listes sous les équipements (69), « Modifier la liste » (70, 71, 75 à 77) =====================
  let listes = null, catalogue = []; // gardés : la section se redessine sans attendre
  function section(zone, surCompte) {
    const dessiner = () => {
      if (surCompte) surCompte(listes ? listes.length : 0);
      if (!listes) { zone.innerHTML = ''; return; } // lecture impossible : rien plutôt qu'une liste vide
      const vivants = new Set(catalogue.map(a => a.id));
      zone.innerHTML = '<h3 class="mrt-rub-titre lm-titre">Listes</h3>' + (listes.length ? '<div class="ps-groupe-l">' + listes.map(l => '<div class="st-connexion lg-eq-l" role="button" tabindex="0" data-lm="liste" data-id="' + esc(l.id) + '" aria-label="Modifier la liste ' + esc(l.nom) + '"><span>' + esc(l.nom) + '<small>' +
        articlesTexte(l.articles.filter(a => vivants.has(a)).length) + '</small></span><span class="lg-art-chev">' + window.mrtIcone.droite + '</span></div>').join('') + '</div>' : '<p class="pc-vide lg-vide-eq">Aucune liste.</p>') +
        '<div class="lg-eq-ajout"><button type="button" class="mrt-btn" data-lm="nouvelle" title="Ajouter une liste" aria-label="Ajouter une liste">' + window.mrtIcone.plus + 'Liste</button></div>';
    };
    zone.addEventListener('click', e => { const b = e.target.closest('[data-lm]'); if (b) modifier(b.dataset.lm === 'liste' ? listes.find(l => l.id === b.dataset.id) : null, dessiner); });
    dessiner();
    Promise.all([lire(), sb().from('materiel_catalogue').select('*').order('ordre')]).then(([l, c]) => { listes = c.error ? null : l; catalogue = c.data || []; dessiner(); });
  }

  function modifier(liste, ensuite) {
    let id = liste ? liste.id : null, cat = ranger(catalogue), avant = liste ? liste.articles.filter(a => cat.some(x => x.id === a)) : [];
    const id0 = id, nom0 = liste ? liste.nom : '', coches = new Set(avant), enTete = new Set(avant); // enTete : ceux de la liste à l'ouverture, en premier ; un toucher ne déplace pas la ligne
    const nomDe = () => form.nom.value.trim(), autre = nom => listes.find(l => l.id !== id && memeNom(l.nom, nom));
    const f = feuille(liste ? 'Modifier la liste' : 'Nouvelle liste', '<form class="lg-form" id="lm-form" novalidate>' + champNom('lm-nom', nom0) +
      '<div class="lg-champ"><label for="lm-q">Articles</label><input class="mrt-champ" id="lm-q" type="text" maxlength="80" autocomplete="off" placeholder="Chercher ou créer un article"><div class="lm-creer"></div></div><div class="lm-lignes"></div>' + MSG +
      (liste ? '<div class="lm-fin">' + lien('dupliquer', 'Dupliquer la liste') + '<button type="button" class="mrt-btn is-danger" data-lm="supprimer">' + O.POUBELLE + 'Supprimer la liste</button></div>' : '') + '</form>',
      { formulaire: 'lm-form', modifie: () => id !== id0 || nomDe() !== nom0 || coches.size !== avant.length || avant.some(a => !coches.has(a)) });
    const form = f.el.querySelector('form'), q = form.querySelector('#lm-q');
    const chevron = a => '<span class="lg-art-chev mrt-zone" role="button" tabindex="0" data-lm="article" aria-label="Modifier ' + esc(a.nom) + '">' + window.mrtIcone.droite + '</span>';
    const compter = () => { const n = form.querySelector('[data-lm-n]'); if (n) n.textContent = coches.size; };
    function lignes() {
      const s = sans(q.value).trim(), vus = cat.filter(a => sans(a.nom).includes(s)), dedans = vus.filter(a => enTete.has(a.id)), autres = vus.filter(a => !enTete.has(a.id));
      const bloc = (titre, l) => (l.length ? '<p class="lg-cat">' + titre + '</p>' + l.map(a => ligne(a, coches.has(a.id), chevron(a))).join('') : '');
      form.querySelector('.lm-lignes').innerHTML = bloc('Dans la liste · <span data-lm-n>' + coches.size + '</span>', dedans) + bloc(enTete.size ? 'Autres articles du catalogue' : 'Articles du catalogue', autres);
      form.querySelector('.lm-creer').innerHTML = s && !cat.some(a => memeNom(a.nom, q.value)) ? lien('creer', 'Ajouter « ' + esc(q.value.trim()) + ' » comme nouvel article') : '';
    }
    const cocher = (a, oui) => { if (oui) coches.add(a); else coches.delete(a); compter(); };
    function creer() {
      const a = { id: uuid(), nom: q.value.trim().slice(0, 80), groupe: 'autres', ordre: Math.max(0, ...cat.map(x => x.ordre || 0)) + 1, _nouveau: true };
      cat.push(a); coches.add(a.id); enTete.add(a.id); q.value = ''; lignes(); q.focus();
    }
    q.addEventListener('input', lignes);
    // Entrée dans la recherche : le premier article trouvé est coché, sinon il est créé ; jamais « Enregistrer ».
    q.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (!q.value.trim()) return;
      const l = form.querySelector('.lm-lignes [data-article]');
      if (l) { cocher(l.dataset.article, true); q.value = ''; lignes(); } else creer();
    });
    form.addEventListener('change', e => { const l = e.target.closest('[data-article]'); if (l) cocher(l.dataset.article, e.target.checked); });
    form.addEventListener('keydown', e => { if (e.target.matches('.lg-art-chev') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); } });
    form.addEventListener('click', async e => {
      const b = e.target.closest('[data-lm]'); if (!b) return;
      if (b.dataset.lm === 'creer') creer();
      else if (b.dataset.lm === 'article') article(cat.find(a => a.id === b.closest('[data-article]').dataset.article));
      else if (b.dataset.lm === 'dupliquer') {
        const base = nomDe().slice(0, 30) || nom0.slice(0, 30);
        let nom = base + ' (copie)'; for (let n = 2; listes.some(l => memeNom(l.nom, nom)); n++) nom = base + ' (copie ' + n + ')';
        id = null; form.nom.value = nom; form.querySelector('.lm-fin').remove();
        f.el.querySelector('.lg-feuille-t').textContent = 'Nouvelle liste'; f.el.querySelector('.mc-panneau').setAttribute('aria-label', 'Nouvelle liste');
        form.nom.focus(); form.nom.select();
      } else if (b.dataset.lm === 'supprimer') {
        if (!await window.mrtConfirmer({ texte: 'Supprimer la liste « ' + nom0 + ' » ? Tes courses gardent leur matériel.', action: 'Supprimer', danger: true })) return;
        if (!await ecrire(sb().from('materiel_listes').delete().eq('id', id0))) return dire(f, PANNE);
        listes = listes.filter(l => l.id !== id0); f.fermer(); ensuite();
      }
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const nom = nomDe(), articles = cat.filter(a => coches.has(a.id)).map(a => a.id), b = f.el.querySelector('.mc-pied button');
      if (!nom) return dire(f, 'Donne un nom à la liste.', form.nom);
      if (autre(nom)) return dire(f, 'Tu as déjà une liste « ' + autre(nom).nom + ' ».', form.nom);
      if (!articles.length) return dire(f, 'Coche au moins un article.');
      b.disabled = true;
      const cle = id || uuid();
      if (!await ecrireListe(cle, nom, articles, id ? avant : [], cat)) { b.disabled = false; return dire(f, PANNE); }
      cat.filter(a => !a._nouveau && !catalogue.includes(a)).forEach(a => catalogue.push(a));
      if (id) Object.assign(listes.find(l => l.id === id), { nom, articles }); else listes.push({ id: cle, nom, articles });
      f.fermer(); ensuite();
    });
    // Un article, depuis son chevron : nom, « Ranger dans » (partout où il sert), « Supprimer du catalogue » (77). Enregistré aussitôt, sauf s'il vient d'être créé.
    function article(a) {
      let groupe = O.groupeDe(a);
      const g = feuille('Modifier l\'article', '<form class="lg-form" id="lm-form-article" novalidate><div class="lg-champ"><label for="lm-art-nom">Nom</label><input class="mrt-champ" id="lm-art-nom" name="nom" maxlength="80" value="' + esc(a.nom) + '"></div>' +
        '<div class="lg-champ"><span class="fc-libelle">Ranger dans</span>' + O.pastilles('groupe', Object.entries(O.GROUPES_COURTS), groupe) + '</div>' + MSG +
        (a._nouveau ? '' : '<div class="lg-bas-seul"><button type="button" class="mrt-btn is-danger" data-lm="retirer">' + O.POUBELLE + 'Supprimer du catalogue</button></div>') + '</form>', { formulaire: 'lm-form-article' });
      const fa = g.el.querySelector('form');
      fa.addEventListener('click', async e => {
        const p = e.target.closest('[data-ed="groupe"]');
        if (p) { groupe = p.dataset.v; fa.querySelectorAll('[data-ed="groupe"]').forEach(x => { x.setAttribute('aria-pressed', String(x === p)); x.classList.toggle('is-on', x === p); }); return; }
        if (!e.target.closest('[data-lm="retirer"]')) return;
        if (!await window.mrtConfirmer({ texte: 'Supprimer « ' + a.nom + ' » du catalogue ? L\'article disparaît aussi de tes listes et de tes courses, passées comprises.', action: 'Supprimer', danger: true })) return;
        if (!await ecrire(sb().from('materiel_catalogue').delete().eq('id', a.id))) return dire(g, PANNE);
        const reste = x => x !== a.id;
        cat = cat.filter(x => x !== a); catalogue = catalogue.filter(x => x !== a); avant = avant.filter(reste); coches.delete(a.id); enTete.delete(a.id);
        listes.forEach(l => { l.articles = l.articles.filter(reste); });
        g.fermer(); lignes(); ensuite();
      });
      fa.addEventListener('submit', async e => {
        e.preventDefault();
        const nom = fa.nom.value.trim(), la = cat.find(x => x !== a && memeNom(x.nom, nom));
        if (!nom) return dire(g, 'Donne un nom à l\'article.', fa.nom);
        if (la) return dire(g, 'Tu as déjà un article « ' + la.nom + ' ».', fa.nom);
        if (!a._nouveau && (nom !== a.nom || groupe !== O.groupeDe(a)) && !await ecrire(sb().from('materiel_catalogue').update({ nom, groupe }).eq('id', a.id))) return dire(g, PANNE);
        a.nom = nom; a.groupe = groupe; g.fermer(); lignes();
      });
    }
    lignes();
  }

  window.mrtListes = { surCourse, section };
})();
