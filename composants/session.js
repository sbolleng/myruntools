// ===== Session : connexion à Supabase par adresse e-mail et mot de passe =====
//
// À charger après la bibliothèque Supabase (supabase-js) et donnees/supabase.js.
// mrtSession() rend une promesse : null sans connexion, sinon
// { email, profil, preferences } lus dans la base (règles par ligne : chacun ne
// reçoit que ses propres lignes). Le retour du lien de réinitialisation est
// traité tout seul à l'ouverture de la page.
(function () {
  const cfg = window.MRT_SUPABASE;
  // ----- Lectures de la base à l'ouverture d'une page (spécification générale, § 5 bis, « Vite d'une page à l'autre ») -----
  // Tant que la page s'ouvre (une seconde après son affichage au plus, avant tout geste et toute écriture) :
  //  1. d'une page du site à l'autre, ce que l'onglet a déjà lu sert tout de suite (copie, sessionStorage, 30 min au plus) et la base est relue
  //     derrière ; si elle a changé (autre appareil), la page se recharge une fois, sauf si on s'en sert déjà ;
  //  2. les lectures de la dernière ouverture de cette page partent toutes ensemble, sans attendre qu'elle les demande une à une ;
  //  3. la même lecture demandée plusieurs fois ne part qu'une fois.
  // Ensuite, tout passe par la base. Une écriture efface les copies de sa table ; une suppression, une course ou une fonction, toutes les copies.
  const COPIE = 'mrt-copie ', RELUE = 'mrt-relue', HABITUDE = 'mrt-lectures ' + (location.pathname.split('/').pop() || 'index.html'), DUREE = 30 * 60e3;
  const prendre = (magasin, cle) => { try { return window[magasin].getItem(cle); } catch (e) { return null; } };
  // Rend false si rien n'est gardé (stockage plein ou indisponible) : l'ancienne valeur ne reste pas, la base répondra.
  const ranger = (magasin, cle, v) => { try { window[magasin].setItem(cle, v); return true; } catch (e) { try { window[magasin].removeItem(cle); } catch (x) { /* indisponible */ } return false; } };
  const oublier = table => { try {
    Object.keys(sessionStorage).filter(k => k.startsWith(COPIE) && (!table || k.includes(' /rest/v1/' + table + '?'))).forEach(k => sessionStorage.removeItem(k));
  } catch (e) { /* stockage indisponible */ } };
  const relue = prendre('sessionStorage', RELUE); // rechargée après une base changée : les copies viennent d'être relues
  try { sessionStorage.removeItem(RELUE); } catch (e) { /* stockage indisponible */ }
  const dossier = u => u.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
  const navigation = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const suite = !!relue || (!!document.referrer && dossier(document.referrer) === dossier(location.href) && !(navigation && navigation.type === 'reload') &&
    !/(connexion|creer-compte|nouveau-mot-de-passe)\.html/.test(document.referrer));
  const etat = { ouverte: true, affichee: false, geste: false, change: false, ecritures: 0, enCours: 0, relectures: 0, lues: new Map(), demandees: new Set() };
  const jour = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  // Même contenu, lignes dans un autre ordre : pas un changement.
  const trier = t => { try { const j = JSON.parse(t); return Array.isArray(j) ? j.map(x => JSON.stringify(x)).sort().join('\n') : t; } catch (e) { return t; } };
  // Page affichée, relectures finies : si la base a changé, la page se recharge avec les nouvelles copies.
  const conclure = () => { if (etat.change && !etat.relectures && etat.affichee && !etat.geste && !etat.ecritures) { etat.change = false; if (ranger('sessionStorage', RELUE, '1')) location.reload(); } };
  const reseau = (cle, url, init) => {
    const n = etat.ecritures, calme = !etat.enCours;
    return fetch(url, init).then(async r => {
      const texte = await r.text();
      if (r.status === 200 && calme && n === etat.ecritures && texte.length < 5e5) ranger('sessionStorage', COPIE + cle, Date.now() + ' ' + texte);
      return { statut: r.status, entetes: r.headers, texte };
    });
  };
  const demander = (cle, url, init) => {
    const copie = suite ? prendre('sessionStorage', COPIE + cle) : null, i = copie ? copie.indexOf(' ') : 0;
    if (!copie || !(Math.abs(Date.now() - Number(copie.slice(0, i))) < DUREE)) return reseau(cle, url, init);
    const texte = copie.slice(i + 1);
    if (!relue) {
      etat.relectures++;
      reseau(cle, url, init).then(r => { if (r.statut === 200 && r.texte !== texte && trier(r.texte) !== trier(texte)) etat.change = true; }, () => { /* hors ligne : la copie suffit */ })
        .then(() => { etat.relectures--; conclure(); });
    }
    return Promise.resolve({ statut: 200, entetes: { 'content-type': 'application/json' }, texte });
  };
  const reponse = r => new Response([204, 205, 304].includes(r.statut) ? null : r.texte, { status: r.statut, headers: r.entetes });
  // Les lectures de la dernière ouverture : l'identifiant et le jour y sont écrits {moi} et {jour}, « adresse accept » sur une ligne.
  const anticiper = (id, init) => {
    let liste = []; try { liste = JSON.parse(prendre('localStorage', HABITUDE)) || []; } catch (e) { /* liste illisible */ }
    liste.slice(0, 20).forEach(x => {
      const l = String(x).replace(/\{moi\}/g, id).replace(/\{jour\}/g, jour()), cle = id + ' ' + l;
      if (etat.lues.has(cle)) return;
      const entetes = new Headers(init && init.headers); entetes.set('Accept', l.slice(l.indexOf(' ') + 1));
      const p = demander(cle, cfg.url + l.slice(0, l.indexOf(' ')), Object.assign({}, init, { headers: entetes }));
      p.catch(() => { /* rendue à la page si elle la demande */ });
      etat.lues.set(cle, p);
    });
  };
  const fermer = garder => {
    if (!etat.ouverte) return;
    etat.ouverte = false; etat.lues.clear();
    if ((garder || (etat.affichee && !prendre('localStorage', HABITUDE))) && etat.demandees.size) ranger('localStorage', HABITUDE, JSON.stringify([...etat.demandees].filter(x => !/[0-9a-f]{8}-[0-9a-f]{4}-/.test(x))));
  };
  ['pointerdown', 'keydown', 'wheel'].forEach(t => window.addEventListener(t, () => { etat.geste = true; fermer(false); }, { capture: true, passive: true }));
  async function acceder(url, init) {
    const chemin = String(url).slice(cfg.url.length), methode = ((init && init.method) || 'GET').toUpperCase();
    const lecture = methode === 'GET' || methode === 'HEAD' || /^\/rest\/v1\/rpc\/(mes_partages|partages_avec_moi)\b|^\/functions\/v1\/recherche-aliments\b/.test(chemin);
    if (!/^\/(rest|functions)\/v1\//.test(chemin) || (lecture && methode !== 'GET')) return fetch(url, init);
    if (!lecture) {
      const table = (chemin.match(/^\/rest\/v1\/(\w+)/) || [])[1], toutes = methode === 'DELETE' || !table || table === 'rpc' || table === 'courses';
      etat.ecritures++; etat.enCours++; fermer(false); oublier(toutes ? null : table);
      try { return await fetch(url, init); } finally { etat.ecritures++; etat.enCours--; oublier(toutes ? null : table); }
    }
    const id = await window.mrtIdentifiant();
    if (!id) return fetch(url, init);
    const l = chemin + ' ' + (new Headers(init && init.headers).get('Accept') || '*/*'), cle = id + ' ' + l;
    if (!etat.ouverte) return reponse(await reseau(cle, url, init));
    etat.demandees.add(l.split(id).join('{moi}').split(jour()).join('{jour}'));
    if (!etat.lues.has(cle)) { const premiere = !etat.lues.size; etat.lues.set(cle, demander(cle, url, init)); if (premiere) anticiper(id, init); }
    return reponse(await etat.lues.get(cle));
  }

  const client = window.supabase && cfg ? window.supabase.createClient(cfg.url, cfg.cle, { global: { fetch: acceder } }) : null;
  window.mrtSupabase = client;

  // Fonction Supabase collée sous le mauvais nom (le code d'une autre à la place) : chaque fonction joint son nom
  // à sa réponse (« fonction ») ; s'il diffère du nom appelé, l'appel échoue et un bandeau dit laquelle recoller.
  // Une fonction pas encore recollée (réponse sans nom) passe sans contrôle.
  if (client) {
    // client.functions crée un nouvel objet à chaque lecture : on en garde un, dont invoke est enveloppé.
    const fonctions = client.functions, invoquer = fonctions.invoke.bind(fonctions);
    Object.defineProperty(client, 'functions', { value: fonctions });
    const signaler = (nom, recu) => {
      const texte = 'La fonction « ' + nom + ' » contient le code de « ' + recu + ' » : recolle son code dans Supabase.';
      console.error(texte);
      if (document.querySelector('.mrt-bandeau[data-fonction="' + nom + '"]')) return;
      const div = document.createElement('div');
      div.className = 'mrt-bandeau'; div.setAttribute('role', 'alert'); div.dataset.fonction = nom;
      div.textContent = texte;
      document.body.prepend(div);
    };
    fonctions.invoke = async function (nom, options) {
      const r = await invoquer(nom, options);
      if (window.mrtUtilisationIA) window.mrtUtilisationIA.apres(nom, options && options.body); // la jauge de l'IA se relit après chaque appel
      let recu = r.data && typeof r.data === 'object' ? r.data.fonction : null;
      if (!recu && r.error && r.error.context && typeof r.error.context.clone === 'function') {
        try { recu = (await r.error.context.clone().json()).fonction; } catch (e) { /* réponse sans corps lisible */ }
      }
      if (!recu || recu === nom) return r;
      signaler(nom, recu);
      return { data: null, error: Object.assign(new Error('fonction collée sous le mauvais nom'), { context: null }) };
    };
  }

  // Identifiant de l'utilisateur connecté, lu dans la session gardée par le navigateur (sans attendre la base) :
  // donnees.js s'en sert pour lancer la lecture des courses en même temps que celle du profil.
  let ident = null;
  window.mrtIdentifiant = function () {
    if (!ident) ident = (async () => {
      if (!client) return null;
      const { data } = await client.auth.getSession();
      return data && data.session ? data.session : null;
    })().catch(() => null);
    return ident.then(s => (s ? s.user.id : null));
  };

  let promise = null;
  window.mrtSession = function () {
    if (promise) return promise;
    promise = (async () => {
      if (!client) return null;
      await window.mrtIdentifiant();
      const session = await ident;
      if (!session) return null;
      // Ses propres lignes seulement : un site partagé rend lisibles d'autres préférences.
      const id = session.user.id;
      const [profil, preferences] = await Promise.all([
        client.from('profils').select('*').eq('id', id).maybeSingle(),
        client.from('preferences').select('*').eq('utilisateur', id).maybeSingle()
      ]);
      return { id, email: session.user.email, profil: profil.data, preferences: preferences.data };
    })().catch(err => {
      console.warn('Session : lecture impossible', err);
      return null;
    });
    return promise;
  };

  // ----- Connexion par adresse e-mail et mot de passe (spécification générale, § 3) -----
  // Inscription par la page « Créer un compte » (ouverte par MRT_SUPABASE.inscription), ou compte créé à la main. Le mot de passe est haché par Supabase, jamais gardé ici.
  const LONGUEUR = 14;
  // Règles du mot de passe : 14 caractères au moins, sans règle de composition, différent de l'adresse. Rend le message d'erreur, ou null.
  window.mrtRegleMotDePasse = (mdp, email) => {
    if ((mdp || '').length < LONGUEUR) return 'Au moins ' + LONGUEUR + ' caractères.';
    if (email && mdp.trim().toLowerCase() === String(email).trim().toLowerCase()) return 'Différent de l\'adresse e-mail.';
    return null;
  };
  // Erreur de Supabase : « captcha » (contrôle anti-robot refusé), « limite » (trop de demandes), « identifiants », ou autre.
  const natureErreur = err => (err && /captcha/i.test((err.code || '') + ' ' + (err.message || '')) ? 'captcha'
    : err && (err.status === 429 || /rate|limit|too many/i.test(err.message || '')) ? 'limite'
    : err && (err.code === 'invalid_credentials' || /invalid login|invalid credentials/i.test(err.message || '')) ? 'identifiants' : 'autre');
  window.mrtNatureErreur = natureErreur;
  window.mrtMessageCaptcha = 'Contrôle anti-robot non validé : réessaie.';

  window.mrtConnecter = async function (email, motDePasse, captchaToken) {
    if (!client) throw new Error('Connexion indisponible');
    const { error } = await client.auth.signInWithPassword({ email, password: motDePasse, options: captchaToken ? { captchaToken } : {} });
    if (error) throw error;
  };

  // Création d'un compte : prénom et nom vont dans les métadonnées, d'où la base tire le profil (évolution 015).
  // Supabase répond de même pour une adresse déjà inscrite (pas d'erreur) : la réponse reste neutre.
  // Erreurs rendues : « fermee » (inscriptions désactivées dans Supabase), « limite », ou l'erreur de Supabase.
  // accords : dates des accords donnés (politique de confidentialité, données de santé), gardées avec le compte.
  window.mrtCreerCompte = async function (prenom, nom, email, motDePasse, retour, captchaToken, accords) {
    if (!client) throw new Error('Connexion indisponible');
    const options = { data: Object.assign({ prenom, nom }, accords || {}), emailRedirectTo: retour };
    if (captchaToken) options.captchaToken = captchaToken;
    const { error } = await client.auth.signUp({ email, password: motDePasse, options });
    if (!error) return;
    if (error.code === 'signup_disabled' || /signups? not allowed/i.test(error.message || '')) { error.nature = 'fermee'; throw error; }
    throw error;
  };

  // Lien de réinitialisation, envoyé si le compte existe ; la réponse ne dit jamais si l'adresse existe (erreur de limite exceptée).
  window.mrtMotDePasseOublie = async function (email, retour, captchaToken) {
    if (!client) throw new Error('Connexion indisponible');
    const { error } = await client.auth.resetPasswordForEmail(email, captchaToken ? { redirectTo: retour, captchaToken } : { redirectTo: retour });
    if (error && ['limite', 'captcha'].includes(natureErreur(error))) throw error;
  };

  // Nouveau mot de passe (lien reçu, ou page Préférences) ; les autres appareils sont déconnectés.
  window.mrtNouveauMotDePasse = async function (motDePasse) {
    if (!client) throw new Error('Connexion indisponible');
    const { error } = await client.auth.updateUser({ password: motDePasse });
    if (error) throw error;
    await client.auth.signOut({ scope: 'others' });
  };

  // Préférences : l'ancien mot de passe est vérifié d'abord (« identifiants » : actuel incorrect), puis remplacé.
  window.mrtChangerMotDePasse = async function (email, actuel, nouveau, captchaToken) {
    await window.mrtConnecter(email, actuel, captchaToken);
    await window.mrtNouveauMotDePasse(nouveau);
  };

  // Réglages, « Supprimer mon compte » (Préférences, § 6) : le mot de passe est vérifié d'abord (« identifiants » : incorrect), puis la fonction
  // « supprimer-compte » efface tout ; elle lit dans la session, neuve, la date de cette saisie. Rien ne reste sur l'appareil.
  window.mrtSupprimerCompte = async function (email, motDePasse, captchaToken) {
    await window.mrtConnecter(email, motDePasse, captchaToken);
    const { error } = await client.functions.invoke('supprimer-compte', { body: {} });
    if (error) throw error;
    try { await client.auth.signOut({ scope: 'local' }); } catch (e) { /* le compte n'existe plus : la session non plus */ }
    try { localStorage.clear(); sessionStorage.clear(); } catch (e) { /* stockage indisponible */ }
  };

  // Contrôle anti-robot (Cloudflare Turnstile), seulement si MRT_SUPABASE.captcha (clé du site, publique) est renseignée.
  // mrtCaptcha(élément) rend { jeton(), reinitialiser() } ; jeton() rend undefined sans clé, sinon le jeton du contrôle réussi.
  window.mrtCaptcha = function (conteneur) {
    const cle = cfg && cfg.captcha;
    if (!cle) return { jeton: async () => undefined, reinitialiser: () => {} };
    let id = null, jeton = null, attente = null;
    const pret = new Promise(ok => {
      const lancer = () => { id = window.turnstile.render(conteneur, { sitekey: cle, theme: 'dark', callback: t => { jeton = t; if (attente) attente(t); }, 'expired-callback': () => { jeton = null; } }); ok(); };
      if (window.turnstile) return lancer();
      const sc = document.createElement('script');
      sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      sc.async = true;
      sc.onload = lancer;
      document.head.appendChild(sc);
    });
    return {
      jeton: async () => { await pret; return jeton || new Promise(ok => { attente = ok; }); },
      reinitialiser: () => { jeton = null; if (id !== null && window.turnstile) window.turnstile.reset(id); }
    };
  };

  // Œil d'un champ mot de passe : affiche ou masque la saisie.
  window.mrtOeil = function (champ) {
    const enveloppe = document.createElement('div');
    enveloppe.className = 'mrt-mdp';
    champ.parentNode.insertBefore(enveloppe, champ);
    enveloppe.appendChild(champ);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mrt-oeil';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', 'Afficher le mot de passe');
    b.title = 'Afficher le mot de passe';
    b.innerHTML = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M1.5 10S4.5 4.5 10 4.5 18.5 10 18.5 10 15.5 15.5 10 15.5 1.5 10 1.5 10z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="10" cy="10" r="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
    b.addEventListener('click', () => {
      const voir = champ.type === 'password';
      champ.type = voir ? 'text' : 'password';
      b.setAttribute('aria-pressed', String(voir));
      const t = voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe';
      b.setAttribute('aria-label', t);
      b.title = t;
    });
    enveloppe.appendChild(b);
  };

  window.mrtDeconnecter = async function () {
    if (client) await client.auth.signOut();
    oublier(); // les copies des lectures partent avec la session
  };

  // Site privé : hors page de connexion, une page reste masquée (classe
  // mrt-attente posée dans son <head>) jusqu'à ce que tout soit prêt : session
  // vérifiée, en-tête et contenu dessinés (mrtPage appelle mrtAfficher). Elle
  // s'affiche ainsi d'un seul coup, sans saut. Sans session, direction la page
  // de connexion.
  window.mrtAfficher = () => {
    const h = document.documentElement;
    if (h.classList.contains('mrt-attente-contenu')) h.classList.add('mrt-fondu');
    h.classList.remove('mrt-attente', 'mrt-attente-contenu');
    document.querySelectorAll('.mrt-ouverture').forEach(o => o.remove()); // l'attente de l'ouverture (en-tete.js)
    if (!etat.affichee) { etat.affichee = true; setTimeout(() => fermer(true), 1000); conclure(); }
  };
  // Pages publiques : connexion, création d'un compte, nouveau mot de passe, mentions légales.
  const surConnexion = /(connexion|creer-compte|nouveau-mot-de-passe|mentions-legales|confidentialite)\.html$/.test(location.pathname);
  window.mrtSession().then(s => {
    if (!s && !surConnexion) {
      location.replace('connexion.html' + location.search);
      return;
    }
    // Le thème des préférences s'applique.
    // Pas sur un site partagé : c'est alors le thème du propriétaire qui compte (donnees.js).
    let vue = null;
    try { vue = localStorage.getItem('mrt-vue'); } catch (e) { /* stockage indisponible */ }
    if (s && vue && vue !== s.id) return;
    if (s && s.preferences && s.preferences.theme && window.appliquerTheme) window.appliquerTheme(s.preferences.theme);
  });
  // Filet : une page ne reste jamais masquée si un chargement échoue.
  setTimeout(() => { if (!surConnexion) window.mrtAfficher(); }, 6000);
})();
