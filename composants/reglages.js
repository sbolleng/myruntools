// Réglages (l'ancienne page Préférences), seconde partie de Mon profil (audit, lot 4c) : compte et déconnexion, thème, ton des textes,
// Objectif principal, menu, En un coup d'œil, partage. Spécification : docs/module-preferences-specification.md ; style : reglages.css.
// mrtReglages(cible, page) : dessine les sections dans cible et les branche (page : ce que rend mrtPage).
(function () {
  const db = () => mrtSupabase;
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // Trois thèmes sombres en couleurs, deux pour la lecture (fond blanc, fond noir) ; « Automatique » prend l'un ou l'autre
  // selon le réglage clair ou sombre de l'appareil.
  const THEMES = [
    { id: 'bleu-orange', nom: 'Bleu et orange' },
    { id: 'vert-rose', nom: 'Vert et rose' },
    { id: 'violet-turquoise', nom: 'Violet et turquoise' },
    { id: 'blanc-orange', nom: 'Blanc et orange' },
    { id: 'noir-orange', nom: 'Noir et orange' },
    { id: 'auto', nom: 'Automatique', note: 'blanc ou noir selon le réglage de l\'appareil' }
  ];
  // Ton des textes : proposé à tous, sans effet sur les chiffres (seulement la façon de les dire) ; par défaut, neutre.
  // Deux phrases par exemple : le constat, puis ce que MyRunTools en tire (analyse, conseil). Textes écrits en dur.
  const TONS = [
    { id: 'proche', nom: 'Coach proche, encourageant', exemple: 'Belle séance ! 12 km à 5:10/km, soit 4 km de plus que d\'habitude et à bonne allure. Cette charge est un vrai pas en avant : garde la prochaine séance facile pour bien l\'absorber.' },
    { id: 'neutre', nom: 'Coach neutre, factuel', exemple: '12 km à 5:10/km, contre 8 km d\'habitude. La charge dépasse ta moyenne des 30 derniers jours : une séance facile est recommandée ensuite.' },
    { id: 'exigeant', nom: 'Coach exigeant, direct', exemple: '12 km à 5:10/km, 4 km de plus que d\'habitude. La charge est nettement au-dessus de ta moyenne : prochaine séance facile, pas d\'exception.' }
  ];
  // « 15 nov. 2026 », ou « août 2029 » si le jour n'est pas connu (formats communs, en-tete.js).
  const dateCourte = c => mrtFormat.date(c.date_approx ? c.date.slice(0, 7) : c.date);


  // Liste ordonnée : une case « affiché » et deux flèches dessinées par ligne (Menu, En un coup d'œil), puis la ligne « bientôt ».
  // reorg : les flèches et « Réinitialiser l'ordre » n'apparaissent qu'après « Réorganiser » (réglage rare, cases à cocher d'abord).
  function listeOrdonnee(liste, classe, bientot, reorg, texteDefaut) {
    return '<ul class="pref-liste ' + classe + (reorg ? ' is-reorg' : '') + '">' + liste.map((m, i) =>
      '<li><label><span class="mrt-coche"><input type="checkbox" data-i="' + i + '"' + (m.affiche ? ' checked' : '') + (m.seul ? ' disabled title="Au moins un module reste affiché"' : '') + '></span>' + esc(m.nom) +
      (m.ouverture ? ' <span class="pref-fixe pref-ouverture">à l\'ouverture</span>' : '') + '</label>' +
      (reorg ? '<span class="pref-fleches"><button type="button" class="pref-rond mrt-rond" data-monter="' + i + '" aria-label="Monter ' + esc(m.nom) + '"' + (i === 0 ? ' disabled' : '') + '>' + mrtIcone.haut + '</button>' +
      '<button type="button" class="pref-rond mrt-rond" data-descendre="' + i + '" aria-label="Descendre ' + esc(m.nom) + '"' + (i === liste.length - 1 ? ' disabled' : '') + '>' + mrtIcone.bas + '</button></span>' : '') + '</li>').join('') +
      '</ul>' + (bientot ? '<p class="pref-bientot">' + esc(bientot) + '</p>' : '') +
      '<div class="pref-outils"><button type="button" class="pref-lien mrt-lien pref-reorg" aria-pressed="' + !!reorg + '">' + (reorg ? 'Terminé' : 'Réorganiser') + '</button>' +
      (reorg ? '<button type="button" class="pref-lien mrt-lien pref-defaut">' + esc(texteDefaut || 'Réinitialiser l\'ordre') + '</button>' : '') + '</div>';
  }

  // Blocs de la page En un coup d'œil (spécification des Préférences, § 4 bis) ; la page de démarrage se choisit dans le Menu.
  // Comme le Menu : les blocs construits se cochent et se rangent, les blocs « bientôt » sont sur une ligne.
  function reglagesAccueil(page, prefs, enregistrer) {
    const blocAcc = document.getElementById('bloc-accueil');
    const construits = mrtBlocsAccueil.filter(b => !b.bientot), aVenir = mrtBlocsAccueil.filter(b => b.bientot);
    // Blocs affichés dans l'ordre choisi, puis les autres.
    const parDefaut = () => construits.map(b => ({ id: b.id, nom: b.nom, affiche: !b.masque }));
    const depuisPrefs = () => {
      if (!prefs.accueil_blocs) return parDefaut();
      const choisis = prefs.accueil_blocs.filter(id => construits.some(b => b.id === id));
      return choisis.map(id => ({ id, nom: construits.find(b => b.id === id).nom, affiche: true }))
        .concat(construits.filter(b => !choisis.includes(b.id)).map(b => ({ id: b.id, nom: b.nom, affiche: false })));
    };
    let liste = depuisPrefs(), reorg = false;
    const dessiner = () => {
      blocAcc.querySelector('.pref-corps').innerHTML = '<p class="pref-intro">Coche les blocs à afficher (« Réorganiser » change leur ordre).</p>' +
        listeOrdonnee(liste, 'pref-blocs', aVenir.length ? 'Bientôt : ' + aVenir.map(b => b.nom).join(', ') + '.' : '', reorg, 'Revenir à l\'ordre proposé');
    };
    const changer = (nouvelle, valeur) => {
      const avant = liste;
      liste = nouvelle;
      dessiner();
      enregistrer(blocAcc, { accueil_blocs: valeur !== undefined ? valeur : liste.filter(m => m.affiche).map(m => m.id).concat(aVenir.map(b => b.id)) }, () => { liste = avant; dessiner(); });
    };
    dessiner();
    // « Revoir la découverte » : le bloc Découvrir MyRunTools revient sur En un coup d'œil (après « J'ai compris »).
    if (prefs.decouverte_vue === true) {
      const revoir = document.createElement('button');
      revoir.type = 'button'; revoir.className = 'mrt-btn pref-revoir'; revoir.textContent = 'Revoir la découverte';
      blocAcc.querySelector('.pref-msg').before(revoir);
      revoir.addEventListener('click', () => { revoir.hidden = true; enregistrer(blocAcc, { decouverte_vue: false }, () => { revoir.hidden = false; }); });
    }
    blocAcc.addEventListener('change', e => {
      const i = Number(e.target.dataset.i);
      changer(liste.map((m, j) => (j === i ? Object.assign({}, m, { affiche: e.target.checked }) : m)));
    });
    blocAcc.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.classList.contains('pref-revoir')) return;
      if (b.classList.contains('pref-reorg')) { reorg = !reorg; return dessiner(); }
      if (b.classList.contains('pref-defaut')) return changer(parDefaut(), null);
      const i = Number(b.dataset.monter != null ? b.dataset.monter : b.dataset.descendre), j = b.dataset.monter != null ? i - 1 : i + 1;
      const nouvelle = liste.slice();
      [nouvelle[i], nouvelle[j]] = [nouvelle[j], nouvelle[i]];
      changer(nouvelle);
    });
  }

  const nomComplet = p => [p.prenom, p.nom].filter(Boolean).join(' ');
  async function afficherPartages(page) {
    const [mes, avec] = await Promise.all([db().rpc('mes_partages'), db().rpc('partages_avec_moi')]);
    const ul1 = document.getElementById('mes-partages'), ul2 = document.getElementById('partages-avec-moi');
    ul1.innerHTML = (mes.data || []).length ? '' : '<li class="pref-vide">Personne pour l\'instant.</li>';
    (mes.data || []).forEach(p => {
      const li = document.createElement('li');
      li.innerHTML = '<span></span><button class="pref-lien mrt-lien" type="button">Retirer</button>';
      li.querySelector('span').textContent = nomComplet(p);
      li.querySelector('button').addEventListener('click', async () => {
        await db().from('partages').delete().eq('invite', p.id);
        afficherPartages(page);
      });
      ul1.appendChild(li);
    });
    ul2.innerHTML = (avec.data || []).length ? '' : '<li class="pref-vide">Aucun espace partagé avec moi.</li>';
    (avec.data || []).forEach(p => {
      const li = document.createElement('li');
      const regarde = page && page.proprietaire && page.proprietaire.id === p.id;
      li.innerHTML = '<span></span><button class="pref-lien mrt-lien" type="button"></button>';
      li.querySelector('span').textContent = nomComplet(p);
      const b = li.querySelector('button');
      b.textContent = regarde ? 'Revenir à mon espace' : 'Voir son espace';
      b.addEventListener('click', () => (regarde ? mrtRevenir() : mrtVoirSite(p.id)));
      ul2.appendChild(li);
    });
  }
  // Les sections, dans l'ordre : Compte en haut (la déconnexion se trouve sans chercher).
  const SECTIONS = `
  <section class="mrt-section" id="bloc-compte"><!-- en haut : la déconnexion se trouve sans chercher -->
    <h2 class="mrt-section-titre">Compte</h2>
    <p id="compte" class="muted">Chargement…</p>
    <div id="mdp-zone" hidden>
      <button type="button" class="mrt-btn" id="mdp-ouvrir" aria-expanded="false" aria-controls="form-mdp">Changer le mot de passe</button>
      <form id="form-mdp" class="pref-mdp" hidden>
        <label for="mdp-actuel">Mot de passe actuel</label>
        <input class="mrt-champ" type="password" id="mdp-actuel" required autocomplete="current-password">
        <label for="mdp-nouveau">Nouveau mot de passe</label>
        <input class="mrt-champ" type="password" id="mdp-nouveau" required autocomplete="new-password" placeholder="14 caractères au moins">
        <label for="mdp-confirmation">Confirmation</label>
        <input class="mrt-champ" type="password" id="mdp-confirmation" required autocomplete="new-password">
        <div id="mdp-captcha"></div>
        <div class="pref-ligne pref-actions">
          <button type="button" class="mrt-btn" id="mdp-annuler">Annuler</button>
          <button type="submit" class="mrt-btn is-principal">Enregistrer</button>
        </div>
      </form>
      <p class="pref-msg" id="mdp-msg" aria-live="polite"></p>
    </div>
  </section>
  <section class="mrt-section" id="bloc-theme">
    <h2 class="mrt-section-titre">Thème</h2>
    <div class="pref-corps"></div>
    <p class="pref-msg" aria-live="polite"></p>
  </section>
  <section class="mrt-section" id="bloc-ton">
    <h2 class="mrt-section-titre">Ton des textes</h2>
    <div class="pref-corps"></div>
    <p class="pref-msg" aria-live="polite"></p>
  </section>
  <section class="mrt-section" id="bloc-cap">
    <h2 class="mrt-section-titre">Objectif principal</h2>
    <div class="pref-corps"></div>
    <p class="pref-msg" aria-live="polite"></p>
  </section>
  <section class="mrt-section" id="bloc-menu">
    <h2 class="mrt-section-titre">Menu</h2>
    <div class="pref-corps"></div>
    <p class="pref-msg" aria-live="polite"></p>
  </section>
  <section class="mrt-section" id="bloc-accueil">
    <h2 class="mrt-section-titre">En un coup d'œil</h2>
    <div class="pref-corps"></div>
    <p class="pref-msg" aria-live="polite"></p>
  </section>
  <section class="mrt-section" id="partage">
    <h2 class="mrt-section-titre">Partage</h2>
    <p class="pref-intro">Donne à un autre compte l'accès en lecture seule à ton espace (courses et réglages, jamais les données de santé), retirable à tout moment.</p>
    <div class="pref-legende">Partager mon espace avec</div>
    <form class="pref-ligne" id="form-partage">
      <input class="mrt-champ" type="email" id="partage-email" required autocomplete="off" placeholder="adresse e-mail de son compte" aria-label="Adresse e-mail">
      <button class="pref-btn mrt-btn is-principal" type="submit">Partager</button>
    </form>
    <p class="pref-msg" id="partage-msg" aria-live="polite"></p>
    <div class="pref-legende">Je partage avec</div>
    <ul class="pref-liste" id="mes-partages"></ul>
    <div class="pref-legende">Espaces partagés avec moi</div>
    <ul class="pref-liste" id="partages-avec-moi"></ul>
  </section>
`;

  // Compte (déconnexion, mot de passe) et formulaire du partage.
  function brancherCompte() {
    document.getElementById('form-partage').addEventListener('submit', async e => {
      e.preventDefault();
      const msg = document.getElementById('partage-msg'), champ = document.getElementById('partage-email');
      msg.className = 'pref-msg';
      msg.textContent = 'Partage en cours…';
      const { error } = await db().rpc('partager', { adresse: champ.value });
      if (error) {
        msg.className = 'pref-msg erreur';
        msg.textContent = /Aucun compte/.test(error.message) ? 'Aucun compte avec cette adresse.'
          : /propre compte/.test(error.message) ? 'C\'est ton propre compte.' : 'Partage impossible pour l\'instant.';
        return;
      }
      msg.textContent = 'Site partagé.';
      champ.value = '';
      afficherPartages(null);
    });
    const compte = document.getElementById('compte');
    mrtSession().then(s => {
      if (!s) {
        compte.innerHTML = 'Non connecté. <a href="connexion.html' + location.search + '">Se connecter</a>';
        return;
      }
      const p = s.profil || {};
      compte.innerHTML = 'Connecté : <b>' + esc([p.prenom, p.nom].filter(Boolean).join(' ') || 'profil à créer') + '</b> · ' + esc(s.email) +
        '<br><a href="#" id="deconnexion" class="mrt-lien">Se déconnecter</a>';
      document.getElementById('deconnexion').addEventListener('click', async e => {
        e.preventDefault();
        await mrtDeconnecter();
        location.href = 'connexion.html';
      });
      // Changer le mot de passe : l'actuel est vérifié d'abord ; le compte est celui de l'utilisateur connecté, même sur un site partagé.
      const zone = document.getElementById('mdp-zone'), formMdp = document.getElementById('form-mdp'), ouvrir = document.getElementById('mdp-ouvrir');
      const mdpMsg = document.getElementById('mdp-msg');
      const champs = ['mdp-actuel', 'mdp-nouveau', 'mdp-confirmation'].map(i => document.getElementById(i));
      champs.forEach(mrtOeil);
      const captcha = mrtCaptcha(document.getElementById('mdp-captcha'));
      const dire = (texte, erreur) => { mdpMsg.className = 'pref-msg' + (erreur ? ' erreur' : ''); mdpMsg.textContent = texte; };
      const fermer = () => { formMdp.hidden = true; formMdp.reset(); ouvrir.setAttribute('aria-expanded', 'false'); };
      zone.hidden = false;
      ouvrir.addEventListener('click', () => {
        formMdp.hidden = !formMdp.hidden;
        ouvrir.setAttribute('aria-expanded', String(!formMdp.hidden));
        dire('');
        if (!formMdp.hidden) champs[0].focus();
      });
      document.getElementById('mdp-annuler').addEventListener('click', () => { fermer(); dire(''); });
      formMdp.addEventListener('submit', async e => {
        e.preventDefault();
        const [actuel, nouveau, confirmation] = champs.map(c => c.value);
        const regle = mrtRegleMotDePasse(nouveau, s.email);
        if (regle) return dire(regle, true);
        if (nouveau !== confirmation) return dire('Les deux saisies sont différentes.', true);
        const btn = formMdp.querySelector('button[type="submit"]');
        btn.disabled = true;
        dire('Enregistrement…');
        try {
          await mrtChangerMotDePasse(s.email, actuel, nouveau, await captcha.jeton());
          fermer();
          dire('Mot de passe modifié.');
        } catch (err) {
          const nature = mrtNatureErreur(err);
          dire(nature === 'identifiants' ? 'Mot de passe actuel incorrect.'
            : nature === 'captcha' ? mrtMessageCaptcha : nature === 'limite' ? 'Trop de tentatives, réessaie dans quelques minutes.'
            : err && (err.code === 'same_password' || /different from the old/i.test(err.message || '')) ? 'Choisis un mot de passe différent de l\'actuel.'
            : 'Changement impossible pour l\'instant.', true);
        }
        captcha.reinitialiser();
        btn.disabled = false;
      });
    });
  }

  function brancherReglages(page) {
    const blocs = ['bloc-theme', 'bloc-menu', 'bloc-cap', 'bloc-accueil', 'bloc-ton'].map(id => document.getElementById(id));
    if (page.lectureSeule) {
      blocs.forEach(b => { b.querySelector('.pref-corps').innerHTML = '<p class="pref-vide">Reviens à ton espace pour modifier tes réglages.</p>'; });
      return;
    }
    const prefs = Object.assign({}, page.session.preferences);

    // Enregistre un réglage ; l'en-tête et le menu suivent. En cas d'échec, annuler() remet le bloc en l'état.
    let attente = {};
    async function enregistrer(bloc, champs, annuler) {
      const msg = bloc.querySelector('.pref-msg');
      clearTimeout(attente[bloc.id]);
      msg.className = 'pref-msg';
      msg.textContent = 'Enregistrement…';
      const { error } = await db().from('preferences').upsert(Object.assign({ utilisateur: page.session.id }, champs));
      if (error) {
        msg.className = 'pref-msg erreur';
        msg.textContent = 'Enregistrement impossible pour l\'instant.';
        annuler();
        return;
      }
      Object.assign(prefs, champs);
      page.redessiner(prefs);
      msg.textContent = 'Enregistré.';
      attente[bloc.id] = setTimeout(() => { msg.textContent = ''; }, 3000);
    }

    // ----- Thème
    const blocTheme = blocs[0], themeActuel = () => (THEMES.find(t => t.id === prefs.theme) || THEMES[0]).id;
    blocTheme.querySelector('.pref-corps').innerHTML = '<div class="pref-themes ps-groupe-l" role="radiogroup" aria-label="Thème">' + THEMES.map(t =>
      '<label class="ps-choix pref-tuile"><input class="mrt-sr" type="radio" name="theme" value="' + t.id + '"' + (t.id === themeActuel() ? ' checked' : '') + '>' +
      // Aperçu : le fond et l'accent du thème ; pour Automatique, les deux fonds, blanc et noir.
      (t.id === 'auto' ? '<span class="pref-apercu"><span class="t-blanc-orange" style="background:var(--bg)"></span><span class="t-noir-orange" style="background:var(--bg)"></span></span>'
        : '<span class="pref-apercu t-' + t.id + '"><span style="background:var(--bg)"></span><span style="background:var(--accent)"></span></span>') +
      '<span>' + esc(t.nom) + (t.note ? ' <span class="pref-fixe">· ' + esc(t.note) + '</span>' : '') + '</span><i aria-hidden="true">✓</i></label>').join('') + '</div>';
    // La tuile du choix coché en Accent, avec sa coche (comme Mon profil).
    const marquer = bloc => bloc.querySelectorAll('.pref-tuile').forEach(l => l.classList.toggle('is-on', l.querySelector('input').checked));
    marquer(blocTheme);
    blocTheme.addEventListener('change', e => {
      const avant = themeActuel();
      marquer(blocTheme);
      enregistrer(blocTheme, { theme: e.target.value }, () => { blocTheme.querySelector('input[value="' + avant + '"]').checked = true; marquer(blocTheme); });
    });

    // ----- Ton des textes : trois choix, un exemple dessous ; lu par les textes générés par l'IA (fonctions Supabase).
    const blocTon = blocs[4], tonActuel = () => (TONS.find(t => t.id === prefs.ton_textes) || TONS[1]).id;
    const exempleTon = id => esc(TONS.find(t => t.id === id).exemple);
    blocTon.querySelector('.pref-corps').innerHTML = '<p class="pref-intro">Le ton des analyses, des conseils et des séances proposées ; les chiffres restent les mêmes.</p>' +
      '<div class="ps-groupe-l" role="radiogroup" aria-label="Ton des textes">' + TONS.map(t =>
        '<label class="ps-choix pref-tuile"><input class="mrt-sr" type="radio" name="ton" value="' + t.id + '"' + (t.id === tonActuel() ? ' checked' : '') + '><span>' + esc(t.nom) + '</span><i aria-hidden="true">✓</i></label>').join('') + '</div>' +
      '<p class="pref-exemple" id="ton-exemple" aria-live="polite">' + exempleTon(tonActuel()) + '</p>';
    marquer(blocTon);
    blocTon.addEventListener('change', e => {
      const avant = tonActuel(), exemple = document.getElementById('ton-exemple');
      exemple.innerHTML = exempleTon(e.target.value);
      marquer(blocTon);
      enregistrer(blocTon, { ton_textes: e.target.value }, () => { blocTon.querySelector('input[value="' + avant + '"]').checked = true; exemple.innerHTML = exempleTon(avant); marquer(blocTon); });
    });

    // ----- Menu : les modules construits, dans l'ordre choisi, puis les autres ; les modules « bientôt » sur une ligne,
    // sans case ni flèches : ils entreront à la fin du menu une fois construits (ils restent dans la liste enregistrée).
    const blocMenu = blocs[1];
    // Libellé affiché d'un module (« Saison ») ; la clé rangée reste son nom.
    const libelle = n => ((mrtModules.find(m => m.nom === n) || {}).libelle || n);
    const construits = mrtModules.filter(m => m.page), aVenir = mrtModules.filter(m => !m.page).map(m => m.nom);
    const parDefaut = () => construits.map(m => ({ nom: m.nom, affiche: m.defaut !== false })); // un module « à cocher » (Nutrition) reste décoché
    const depuisPrefs = () => {
      if (!prefs.modules || !prefs.modules.length) return parDefaut();
      const choisis = prefs.modules.filter(n => construits.some(m => m.nom === n));
      return choisis.map(nom => ({ nom, affiche: true }))
        .concat(construits.filter(m => !choisis.includes(m.nom)).map(m => ({ nom: m.nom, affiche: false })));
    };
    let liste = depuisPrefs(), reorgMenu = false;
    function dessinerMenu() {
      // Au moins un module reste affiché ; le premier coché s'ouvre en arrivant sur le site (rien à choisir, seulement à rappeler).
      const nbAffiches = liste.filter(m => m.affiche).length, premier = liste.find(m => m.affiche);
      blocMenu.querySelector('.pref-corps').innerHTML = '<p class="pref-intro">Coche les modules à afficher (« Réorganiser » change leur ordre) ; le premier s\'ouvre en arrivant sur le site.</p>' +
        listeOrdonnee(liste.map(m => ({ nom: libelle(m.nom), affiche: m.affiche, ouverture: m === premier, seul: m.affiche && nbAffiches === 1 })), 'pref-modules',
          aVenir.length ? 'Bientôt dans le menu : ' + aVenir.map(libelle).join(', ') + '.' : '', reorgMenu);
    }
    function changerMenu(nouvelle, valeur) {
      const avant = liste;
      liste = nouvelle;
      const champs = { modules: valeur !== undefined ? valeur : liste.filter(m => m.affiche).map(m => m.nom).concat(aVenir) };
      dessinerMenu();
      enregistrer(blocMenu, champs, () => { liste = avant; dessinerMenu(); });
    }
    dessinerMenu();
    blocMenu.addEventListener('change', e => {
      const i = Number(e.target.dataset.i);
      changerMenu(liste.map((m, j) => (j === i ? { nom: m.nom, affiche: e.target.checked } : m)));
    });
    blocMenu.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.classList.contains('pref-reorg')) { reorgMenu = !reorgMenu; return dessinerMenu(); }
      if (b.classList.contains('pref-defaut')) return changerMenu(parDefaut(), null);
      const i = Number(b.dataset.monter != null ? b.dataset.monter : b.dataset.descendre), j = b.dataset.monter != null ? i - 1 : i + 1;
      const nouvelle = liste.slice();
      [nouvelle[i], nouvelle[j]] = [nouvelle[j], nouvelle[i]];
      changerMenu(nouvelle);
    });

    reglagesAccueil(page, prefs, enregistrer);

    // ----- Cap : course du titre de l'en-tête et course principale de Saison ; toute course à venir (Saison s'utilise sans Mon plan) ;
    // par défaut, le dernier Objectif s'il y a un plan, sinon la course à venir la plus lointaine.
    const blocCap = blocs[2], candidates = mrtCoursesCap(page.courses), objectifs = mrtObjectifsCap(page.courses);
    if (!candidates.length) {
      blocCap.querySelector('.pref-corps').innerHTML = '<p class="pref-vide">Aucune course à venir.</p>';
    } else {
      const plusLointaine = objectifs.length ? objectifs[objectifs.length - 1] : candidates[candidates.length - 1];
      const capActuel = () => (candidates.some(c => c.id === prefs.course_cap) ? prefs.course_cap : '');
      blocCap.querySelector('.pref-corps').innerHTML = '<p class="pref-intro">Course affichée dans l\'en-tête (« Cap sur … ») et mise en avant dans Ma saison.</p>' +
        '<select class="mrt-champ pref-select" aria-label="Objectif principal"><option value="">Par défaut : ' + (objectifs.length ? 'le dernier Objectif' : 'la plus lointaine') + ' (' + esc(mrtNomCourse(plusLointaine)) + ')</option>' +
        candidates.map(c => '<option value="' + esc(c.id) + '">' + esc(mrtNomCourse(c)) + ' · ' + esc(dateCourte(c)) + '</option>').join('') + '</select>';
      const select = blocCap.querySelector('select');
      select.value = capActuel();
      select.addEventListener('change', () => {
        const avant = capActuel();
        enregistrer(blocCap, { course_cap: select.value || null }, () => { select.value = avant; });
      });
    }
  }

  // Rend une promesse tenue une fois les listes du partage lues (la page attend pour s'afficher d'un coup).
  window.mrtReglages = function (cible, page) {
    cible.innerHTML = SECTIONS;
    brancherCompte();
    brancherReglages(page);
    return afficherPartages(page).catch(e => console.warn(e));
  };
})();
