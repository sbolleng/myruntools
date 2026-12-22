// ===== Session : connexion à Supabase par adresse e-mail et mot de passe =====
//
// À charger après la bibliothèque Supabase (supabase-js) et donnees/supabase.js.
// mrtSession() rend une promesse : null sans connexion, sinon
// { email, profil, preferences } lus dans la base (règles par ligne : chacun ne
// reçoit que ses propres lignes). Le retour du lien de réinitialisation est
// traité tout seul à l'ouverture de la page.
(function () {
  const cfg = window.MRT_SUPABASE;
  const client = window.supabase && cfg ? window.supabase.createClient(cfg.url, cfg.cle) : null;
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
