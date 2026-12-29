// Réglages (l'ancienne page Préférences), seconde partie de Mon profil (audit, lot 4c) : en rubriques repliables (lot 5b), groupées en
// Apparence (thème, ton des textes), Mon site (Objectif principal, modules à activer), Compte et partage. Spécification : docs/module-preferences-specification.md ; style : reglages.css.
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


  const nomComplet = p => [p.prenom, p.nom].filter(Boolean).join(' ');
  async function afficherPartages(page) {
    const [mes, avec] = await Promise.all([db().rpc('mes_partages'), db().rpc('partages_avec_moi')]);
    const ul1 = document.getElementById('mes-partages'), ul2 = document.getElementById('partages-avec-moi');
    ul1.innerHTML = (mes.data || []).length ? '' : '<li class="pref-vide">Personne pour l\'instant.</li>';
    const n = (mes.data || []).length;
    valeur('partage', n ? 'Avec ' + n + (n > 1 ? ' personnes' : ' personne') : 'Avec personne');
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
  // Les rubriques (audit, lot 5b) : trois groupes, une ligne par rubrique (nom, valeur actuelle, chevron), dépliée sur place, une seule à la fois.
  const rubrique = (id, nom, corps) => '<section class="pref-rub" id="' + id + '">' +
    '<button type="button" class="pref-tete" aria-expanded="false" aria-controls="' + id + '-corps">' + mrtIcone.chevron + '<span class="pref-nom">' + nom + '</span><span class="pref-valeur"></span></button>' +
    '<div class="pref-ouvert" id="' + id + '-corps" hidden>' + corps + '</div></section>';
  const SIMPLE = '<div class="pref-corps"></div><p class="pref-msg" aria-live="polite"></p>';
  const SECTIONS = () => '<div class="pref-groupe">Apparence</div>' +
    rubrique('bloc-theme', 'Thème', SIMPLE) + rubrique('bloc-ton', 'Ton des textes', SIMPLE) +
    '<div class="pref-groupe">Mon espace</div>' +
    rubrique('bloc-cap', 'Objectif principal', SIMPLE) + rubrique('bloc-modules', 'Modules', SIMPLE) +
    '<div class="pref-groupe">Compte et partage</div>' +
    rubrique('bloc-compte', 'Compte', `
    <p id="compte" class="muted">${window.mrtPatience('Chargement…', 'ligne')}</p>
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
    <div id="suppr-zone" class="pref-suppr" hidden>
      <button type="button" class="mrt-btn is-danger" id="suppr-ouvrir" aria-expanded="false" aria-controls="form-suppr">${mrtIcone.poubelle}Supprimer mon compte</button>
      <form id="form-suppr" class="pref-mdp" hidden>
        <p id="suppr-texte" tabindex="-1">Tout est effacé, tout de suite et pour de bon : courses, plan, séances, repas, tracés, carte de licence. Strava est déconnecté.</p>
        <a href="#donnees" class="mrt-lien" id="suppr-export">Exporter mes données d'abord${mrtIcone.droite}</a>
        <label for="suppr-mdp">Mot de passe</label>
        <input class="mrt-champ" type="password" id="suppr-mdp" required autocomplete="current-password">
        <div id="suppr-captcha"></div>
        <div class="pref-ligne pref-actions">
          <button type="button" class="mrt-btn" id="suppr-annuler">Annuler</button>
          <button type="submit" class="mrt-btn is-danger" disabled>${mrtIcone.poubelle}Supprimer mon compte</button>
        </div>
      </form>
      <p class="pref-msg" id="suppr-msg" aria-live="polite"></p>
    </div>`) +
    rubrique('partage', 'Partage', `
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
    <ul class="pref-liste" id="partages-avec-moi"></ul>`) +
    // Cachée tant que la jauge n'est pas lue, ou sans budget réglé (utilisation-ia.js) ; en dernier : son arrivée ne déplace rien.
    rubrique('bloc-ia', window.mrtUtilisationIA.TITRE, '<div class="pref-corps"></div>').replace('<section ', '<section hidden ');
  const valeur = (id, texte) => { const v = document.querySelector('#' + id + ' .pref-valeur'); if (v) v.textContent = texte || ''; };
  // Déplie une rubrique (et replie les autres) ; ouvrir(null) replie tout.
  function ouvrir(id) {
    document.querySelectorAll('.pref-rub').forEach(r => {
      const on = r.id === id, t = r.querySelector('.pref-tete');
      t.setAttribute('aria-expanded', String(on));
      r.querySelector('.pref-ouvert').hidden = !on;
    });
  }

  // Supprimer mon compte (§ 6) : le bouton laisse la place à ce qui part et au mot de passe, seule confirmation demandée ; c'est toujours le
  // compte de l'utilisateur connecté, même sur un espace partagé (sans le lien vers l'export : Le coureur n'y est pas).
  function brancherSuppression(email, lectureSeule) {
    const el = id => document.getElementById(id), form = el('form-suppr'), ouvrir = el('suppr-ouvrir'), mdp = el('suppr-mdp'), msg = el('suppr-msg');
    const bouton = form.querySelector('button[type="submit"]'), annuler = el('suppr-annuler'), lien = el('suppr-export');
    let captcha = null;
    const dire = (texte, erreur) => { msg.className = 'pref-msg' + (erreur ? ' erreur' : ''); msg.textContent = texte; };
    // Un mot de passe rempli d'avance par le navigateur ne compte pas : il se saisit une fois la zone ouverte.
    const basculer = on => { form.reset(); bouton.disabled = true; form.hidden = !on; ouvrir.hidden = on; ouvrir.setAttribute('aria-expanded', String(on)); dire(''); };
    mrtOeil(mdp);
    lien.hidden = !!lectureSeule;
    el('suppr-zone').hidden = false;
    ouvrir.addEventListener('click', () => { basculer(true); if (!captcha) captcha = mrtCaptcha(el('suppr-captcha')); el('suppr-texte').focus(); });
    annuler.addEventListener('click', () => { basculer(false); ouvrir.focus(); });
    mdp.addEventListener('input', () => { bouton.disabled = !mdp.value; });
    lien.addEventListener('click', e => {
      const d = document.querySelector('#donnees details');
      if (!d) return;
      e.preventDefault();
      d.open = true;
      d.scrollIntoView();
      d.querySelector('[data-exporter]').focus({ preventScroll: true });
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      bouton.disabled = annuler.disabled = true;
      msg.className = 'pref-msg';
      msg.innerHTML = window.mrtPatience('Suppression en cours…', 'ligne');
      try {
        await mrtSupprimerCompte(email, mdp.value, await captcha.jeton());
        location.replace('connexion.html?supprime=1');
        return;
      } catch (err) {
        console.warn(err);
        const nature = mrtNatureErreur(err);
        dire(nature === 'identifiants' ? 'Mot de passe incorrect.' : nature === 'captcha' ? mrtMessageCaptcha
          : nature === 'limite' ? 'Trop de tentatives, réessaie dans quelques minutes.' : 'Suppression impossible pour l\'instant, réessaie plus tard.', true);
      }
      captcha.reinitialiser();
      bouton.disabled = annuler.disabled = false;
    });
  }

  // Compte (déconnexion, mot de passe, suppression) et formulaire du partage.
  function brancherCompte(page) {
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
        valeur('bloc-compte', 'Non connecté');
        compte.innerHTML = 'Non connecté. <a href="connexion.html' + location.search + '">Se connecter</a>';
        return;
      }
      const p = s.profil || {};
      valeur('bloc-compte', s.email);
      compte.innerHTML = 'Connecté : <b>' + esc([p.prenom, p.nom].filter(Boolean).join(' ') || 'profil à créer') + '</b> · ' + esc(s.email) +
        '<br><a href="#" id="deconnexion" class="mrt-lien">Se déconnecter</a>';
      document.getElementById('deconnexion').addEventListener('click', async e => {
        e.preventDefault();
        await mrtDeconnecter();
        location.href = 'connexion.html';
      });
      brancherSuppression(s.email, page && page.lectureSeule);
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
    const blocs = ['bloc-theme', 'bloc-modules', 'bloc-cap', 'bloc-ton'].map(id => document.getElementById(id));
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
    const nomTheme = id => THEMES.find(t => t.id === id).nom;
    marquer(blocTheme); valeur('bloc-theme', nomTheme(themeActuel()));
    blocTheme.addEventListener('change', e => {
      const avant = themeActuel();
      marquer(blocTheme); valeur('bloc-theme', nomTheme(e.target.value));
      enregistrer(blocTheme, { theme: e.target.value }, () => { blocTheme.querySelector('input[value="' + avant + '"]').checked = true; marquer(blocTheme); valeur('bloc-theme', nomTheme(avant)); });
    });

    // ----- Ton des textes : trois choix, un exemple dessous ; lu par les textes générés par l'IA (fonctions Supabase).
    const blocTon = blocs[3], tonActuel = () => (TONS.find(t => t.id === prefs.ton_textes) || TONS[1]).id;
    const exempleTon = id => esc(TONS.find(t => t.id === id).exemple);
    blocTon.querySelector('.pref-corps').innerHTML = '<p class="pref-intro">Le ton des analyses, des conseils et des séances proposées ; les chiffres restent les mêmes.</p>' +
      '<div class="ps-groupe-l" role="radiogroup" aria-label="Ton des textes">' + TONS.map(t =>
        '<label class="ps-choix pref-tuile"><input class="mrt-sr" type="radio" name="ton" value="' + t.id + '"' + (t.id === tonActuel() ? ' checked' : '') + '><span>' + esc(t.nom) + '</span><i aria-hidden="true">✓</i></label>').join('') + '</div>' +
      '<p class="pref-exemple" id="ton-exemple" aria-live="polite">' + exempleTon(tonActuel()) + '</p>';
    const nomTon = id => TONS.find(t => t.id === id).nom;
    marquer(blocTon); valeur('bloc-ton', nomTon(tonActuel()));
    blocTon.addEventListener('change', e => {
      const avant = tonActuel(), exemple = document.getElementById('ton-exemple');
      exemple.innerHTML = exempleTon(e.target.value);
      marquer(blocTon); valeur('bloc-ton', nomTon(e.target.value));
      enregistrer(blocTon, { ton_textes: e.target.value }, () => { blocTon.querySelector('input[value="' + avant + '"]').checked = true; exemple.innerHTML = exempleTon(avant); marquer(blocTon); valeur('bloc-ton', nomTon(avant)); });
    });

    // ----- Modules (audit, lot 5b) : les options à activer (Mon plan, Ma nutrition, Mes stats, Mes outils) ; le socle est toujours au menu,
    // dans l'ordre du catalogue ; plus de choix de l'ordre, ni des blocs d'En un coup d'œil.
    const blocMod = blocs[1];
    const options = mrtModules.filter(m => m.page && m.defaut === false), socle = mrtModules.filter(m => m.page && m.defaut !== false);
    const libelle = m => m.libelle || m.nom;
    const actives = () => mrtModulesAffiches(prefs).filter(m => m.defaut === false);
    const resumer = () => { const a = actives(); valeur('bloc-modules', a.length ? a.map(libelle).join(' · ') : 'Aucun'); };
    blocMod.querySelector('.pref-corps').innerHTML = '<ul class="pref-liste pref-modules">' + options.map(m =>
      '<li><label><span class="mrt-coche"><input type="checkbox" data-nom="' + esc(m.nom) + '"' + (actives().includes(m) ? ' checked' : '') + '></span>' +
      '<span class="pref-mod"><b>' + esc(libelle(m)) + '</b><span>' + esc(m.aide || '') + '</span></span></label></li>').join('') + '</ul>' +
      '<p class="pref-intro pref-socle">Toujours au menu : ' + socle.map(libelle).join(', ') + '.</p>';
    resumer();
    blocMod.addEventListener('change', e => {
      const nom = e.target.dataset.nom;
      if (!nom) return;
      const avant = prefs.modules;
      const liste = e.target.checked ? mrtModulesAvec(prefs, nom) : mrtModulesSans(prefs, nom);
      prefs.modules = liste; resumer();
      enregistrer(blocMod, { modules: liste }, () => { prefs.modules = avant; e.target.checked = !e.target.checked; resumer(); });
    });
    // « Refaire les Premiers pas » : la visite (premiers-pas.js), avec les pages et les réponses d'aujourd'hui ; rien n'est remis à zéro.
    const refaire = document.createElement('a');
    refaire.className = 'mrt-btn pref-revoir'; refaire.href = 'index.html?premiers-pas'; refaire.textContent = 'Refaire les Premiers pas';
    blocMod.querySelector('.pref-msg').before(refaire);

    // ----- Cap : course du titre de l'en-tête et course principale de Saison ; toute course à venir (Saison s'utilise sans Mon plan) ;
    // par défaut, le dernier Objectif s'il y a un plan, sinon la course à venir la plus lointaine.
    const blocCap = blocs[2], candidates = mrtCoursesCap(page.courses), objectifs = mrtObjectifsCap(page.courses);
    if (!candidates.length) {
      blocCap.querySelector('.pref-corps').innerHTML = '<p class="pref-vide">Aucune course à venir.</p>';
      valeur('bloc-cap', 'Aucune course à venir');
    } else {
      const plusLointaine = objectifs.length ? objectifs[objectifs.length - 1] : candidates[candidates.length - 1];
      const capActuel = () => (candidates.some(c => c.id === prefs.course_cap) ? prefs.course_cap : '');
      blocCap.querySelector('.pref-corps').innerHTML = '<p class="pref-intro">Course affichée dans l\'en-tête (« Cap sur … ») et mise en avant dans Ma saison.</p>' +
        '<select class="mrt-champ pref-select" aria-label="Objectif principal"><option value="">Par défaut : ' + (objectifs.length ? 'le dernier Objectif' : 'la plus lointaine') + ' (' + esc(mrtNomCourse(plusLointaine)) + ')</option>' +
        candidates.map(c => '<option value="' + esc(c.id) + '">' + esc(mrtNomCourse(c)) + ' · ' + esc(dateCourte(c)) + '</option>').join('') + '</select>';
      const select = blocCap.querySelector('select');
      select.value = capActuel();
      const resumerCap = () => valeur('bloc-cap', mrtNomCourse(candidates.find(c => c.id === select.value) || plusLointaine));
      resumerCap();
      select.addEventListener('change', () => {
        const avant = capActuel();
        resumerCap();
        enregistrer(blocCap, { course_cap: select.value || null }, () => { select.value = avant; resumerCap(); });
      });
    }
  }

  // Rend une promesse tenue une fois les listes du partage lues (la page attend pour s'afficher d'un coup).
  // L'adresse d'une rubrique (#bloc-theme, #partage…) la déplie ; #bloc-menu (ancien lien « Ajouter des modules ») mène à Modules.
  const ALIAS = { 'bloc-menu': 'bloc-modules', 'bloc-accueil': 'bloc-modules' };
  window.mrtReglagesOuvrir = id => { id = ALIAS[id] || id; if (document.getElementById(id) && document.getElementById(id).classList.contains('pref-rub')) { ouvrir(id); return document.getElementById(id); } return null; };
  window.mrtReglages = function (cible, page) {
    cible.innerHTML = SECTIONS();
    cible.addEventListener('click', e => {
      const t = e.target.closest('.pref-tete');
      if (t) ouvrir(t.getAttribute('aria-expanded') === 'true' ? null : t.parentNode.id);
    });
    brancherCompte(page);
    brancherReglages(page);
    // La jauge du compte connecté, même en regardant l'espace d'un autre ; arrivé par son adresse, la page y descend une fois la rubrique là.
    const ia = document.getElementById('bloc-ia');
    window.mrtUtilisationIA.rubrique(ia).then(e => { if (e && location.hash === '#bloc-ia') { ouvrir('bloc-ia'); ia.scrollIntoView(); } });
    return afficherPartages(page).catch(e => console.warn(e));
  };
})();
