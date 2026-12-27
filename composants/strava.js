// ===== Connexion Strava (docs/module-strava-specification.md) =====
//
// Le coureur relie une fois son compte Strava ; ses activités arrivent ensuite d'elles-mêmes. Les jetons ne sont jamais lus
// ici : les fonctions Supabase « strava-connexion » (échange du code, déconnexion) et « strava-synchro » (lecture chez Strava)
// les gardent. Une activité reçue suit les règles de l'import de l'export (import-strava.js : pratiques, doublons, séance hors
// plan), marquée « connexion » pour pouvoir l'effacer (§ 5 bis). Ce qui part à l'IA passe par mrtPourIA (donnees.js).
//   mrtStrava.ligneHtml({ importer, dernier })  bloc de la section Strava (Mon profil), après mrtStrava.lire() ; importer : « Importer un export »
//                                    au menu Plus ; dernier : date du dernier import de l'export (null : jamais), sous ce choix, après son usage
//   mrtStrava.brancher(el, redessiner)   boutons de la ligne ; traite le retour de Strava (code dans l'adresse)
//   mrtStrava.lire()                 état de la connexion (null : non connecté ; { etat, derniere_synchro })
//   mrtStrava.synchroniser()         → { bilan } | { rien } | { expire } | { panne } | { non } ; completees, reste : meilleurs temps
//                                    complétés sur des séances déjà dans le site (nombre), et s'il en manque encore
//   mrtStrava.auto()                 synchronisation discrète à l'ouverture d'une page, au plus une fois par heure (donnees.js)
//   mrtStrava.effacer(ids)           efface ce qui vient de la connexion (ids : identifiants Strava ; rien : tout)
//   mrtStrava.mentionHtml()          « Powered by Strava » (Mon profil, Mes stats) quand Strava est connecté
//   mrtStrava.boutonConnecter(), connecter(page), retour()   le bouton officiel ; l'adresse de retour (Mon profil d'office) ; le message du retour (Premiers pas)
//   mrtStrava.quand(iso)             « 20 oct. à 18 h 42 » (date et heure de la dernière synchronisation)
(function () {
  const CLIENT_ID = '306518'; // identifiant public de l'application chez Strava (le secret reste dans Supabase)
  const AUTORISATION = 'https://www.strava.com/oauth/authorize';
  const JETON = 'mrt-strava-jeton'; // jeton de contrôle à usage unique (sessionStorage)
  const VU = 'mrt-strava-vu'; // dernier contrôle discret (localStorage), pour ne pas relire l'état à chaque page
  const HEURE = 3600000, JOUR = 864e5, AN = 365 * JOUR; // la première connexion remonte à un an (Mes stats s'ouvre sur 12 mois)
  const ICI = (document.currentScript && document.currentScript.src) || '';
  const sb = () => window.mrtSupabase;
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const REALISE = ['duree_reelle_s', 'distance_reelle_km', 'denivele_reel_m', 'fc_moyenne', 'fc_max'];
  const RETOUR = ['ressenti', 'sensations', 'douleur', 'commentaire'];
  const MSG = {
    annulee: 'Connexion à Strava annulée.',
    permission: 'Sans l\'accès à tes activités, rien ne peut être synchronisé.',
    expire: 'Connexion expirée : reconnecte Strava.',
    panne: 'Synchronisation impossible pour l\'instant.',
    rien: 'Rien de nouveau.',
    efface: 'Les données reçues de Strava sont effacées.',
    connexion: 'Connexion impossible pour l\'instant.'
  };
  let etat = null, message = '', enCours = false, lecture = null; // lecture : l'état déjà demandé par cette page (promesse), repris par auto()

  // import-strava.js (règles de l'import) chargé à la demande sur les pages qui ne l'ont pas.
  const chargerImport = () => (window.mrtImport ? Promise.resolve() : new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = ICI ? ICI.replace(/strava\.js/, 'import-strava.js') : 'composants/import-strava.js';
    s.onload = ok; s.onerror = ko;
    document.head.appendChild(s);
  }));
  // Erreur d'une fonction : son corps ({ code }) quand il se lit.
  async function appeler(nom, corps) {
    try {
      const { data, error } = await sb().functions.invoke(nom, { body: corps });
      if (!error) return data || {};
      let d = null;
      if (error.context && typeof error.context.json === 'function') { try { d = await error.context.json(); } catch (x) { /* corps illisible */ } }
      return Object.assign({ erreur: true }, d || {});
    } catch (e) { return { erreur: true }; }
  }

  function lire() { lecture = lireEtat(); return lecture; }
  async function lireEtat() {
    try {
      let r = await sb().from('connexions_strava').select('utilisateur, etat, derniere_synchro, permissions, cree, rattrapage').maybeSingle();
      // Base sans la colonne du rattrapage (évolution 067 pas encore collée) : l'état seul, sans rattrapage.
      if (r.error) { r = await sb().from('connexions_strava').select('utilisateur, etat, derniere_synchro, permissions').maybeSingle(); if (!r.error && r.data) r.data.rattrapage = 'sans'; }
      etat = r.error ? null : r.data || null;
    } catch (e) { etat = null; }
    return etat;
  }

  // ----- Connexion (§ 3)
  function connecter(page) {
    const a = new Uint8Array(16); crypto.getRandomValues(a);
    const jeton = [...a].map(x => x.toString(16).padStart(2, '0')).join('');
    try { sessionStorage.setItem(JETON, jeton); } catch (e) { /* stockage indisponible */ }
    const retour = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '') + (page || 'profil.html');
    const q = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: retour, response_type: 'code', approval_prompt: 'auto', scope: 'activity:read_all', state: jeton });
    location.assign(AUTORISATION + '?' + q.toString());
  }
  // Retour de Strava sur Mon profil, ou sur En un coup d'œil pendant les Premiers pas : ?state=…&code=…&scope=… (ou &error=access_denied).
  async function retour() {
    const p = new URLSearchParams(location.search);
    if (!p.has('state') || !(p.has('code') || p.has('error'))) return null;
    let attendu = null;
    try { attendu = sessionStorage.getItem(JETON); sessionStorage.removeItem(JETON); } catch (e) { /* stockage indisponible */ }
    history.replaceState(null, '', location.pathname + location.hash);
    if (p.has('error') || !attendu || p.get('state') !== attendu) return MSG.annulee;
    const scope = p.get('scope') || '';
    if (!/(^|,)activity:read(_all)?(,|$)/.test(scope)) return MSG.permission;
    const r = await appeler('strava-connexion', { action: 'echanger', code: p.get('code'), permissions: scope });
    if (r.code === 'permission') return MSG.permission;
    if (r.erreur || r.etat !== 'connecte') return MSG.connexion;
    await lire();
    const s = await synchroniser();
    return texteSynchro(s);
  }

  // ----- Synchronisation (§ 4) ; une seule à la fois (la discrète de l'ouverture et le bouton se rejoignent).
  let course = null;
  function synchroniser() {
    if (!course) course = faireSynchro().catch(e => { console.warn('Strava : synchronisation impossible', e); return { panne: true }; }).finally(() => { course = null; });
    return course;
  }
  // Départ de la dernière séance de l'archive (l'import peut venir bien après : ce qui a été couru entre les deux n'y est pas).
  async function finExport() {
    const { data } = await sb().from('activites').select('debut').eq('provenance', 'export').order('debut', { ascending: false, nullsFirst: false }).limit(1);
    return (data && data[0] && data[0].debut) || null;
  }
  async function faireSynchro() {
    if (!etat) await lire();
    if (!etat) return { non: true };
    if (etat.etat === 'expire') return { expire: true };
    try { await chargerImport(); } catch (e) { return { panne: true }; }
    // Fenêtre : dernière synchronisation moins deux jours ; la première fois, depuis la dernière séance de l'export, sinon 12 mois.
    // Rattrapage des autres sports (§ 4, une fois) : la fenêtre de la première fois, depuis l'export, sinon 30 jours avant la connexion.
    let fenetre = null;
    const rattrapage = !!etat.derniere_synchro && !etat.rattrapage, longue = rattrapage || !etat.derniere_synchro;
    if (!longue) fenetre = new Date(Date.parse(etat.derniere_synchro) - 2 * JOUR);
    else {
      const d = await finExport() || await window.mrtImport.dernierImport();
      fenetre = new Date(d ? Date.parse(d) : rattrapage && etat.cree ? Date.parse(etat.cree) - 30 * JOUR : Date.now() - (rattrapage ? 30 * JOUR : AN));
    }
    // Séances manquantes (§ 4) : la demande remonte toujours à 30 jours, que la fonction lit de toute façon (une heure de marge :
    // au-delà, elle ferait une lecture de plus chez Strava).
    const apres = new Date(Math.min(fenetre.getTime(), Date.now() - 30 * JOUR + HEURE));
    const r = await appeler('strava-synchro', longue ? { apres: apres.toISOString(), rattrapage: true } : { apres: apres.toISOString() });
    if (r.etat === 'non_connecte') { etat = null; return { non: true }; }
    if (r.etat === 'expire') { await effacer(); etat = Object.assign({}, etat, { etat: 'expire' }); return { expire: true }; }
    if (r.erreur || r.etat !== 'connecte' || !Array.isArray(r.activites)) return { panne: true };
    // Les activités du site sur la même période (un jour de marge : date locale) : Supabase en rend 1 000 au plus à la fois.
    const ex = await sb().from('activites').select('id, strava_id, provenance, debut').gte('date', new Date(apres.getTime() - JOUR).toISOString().slice(0, 10));
    if (ex.error) return { panne: true };
    const existantes = ex.data || [];
    // Activités supprimées sur Strava : reçues par la connexion, des 30 derniers jours, absentes de la liste rendue.
    if (r.complet && Array.isArray(r.presentes) && r.depuis) {
      const presentes = new Set(r.presentes.map(String)), borne = Date.parse(r.depuis) + HEURE;
      const parties = existantes.filter(a => a.provenance === 'connexion' && a.debut && Date.parse(a.debut) > borne && !presentes.has(String(a.strava_id))).map(a => String(a.strava_id));
      if (parties.length) await effacer(parties);
    }
    const acts = r.activites.map(a => Object.assign({}, a, { strava_id: String(a.strava_id), debut: a.debut ? new Date(a.debut) : null, cadence: window.mrtImport.cadenceDouble(a.cadence) }))
      .filter(a => a.strava_id && /^\d{4}-\d\d-\d\d$/.test(String(a.date)));
    // Avant la fenêtre, seules les séances manquantes comptent : ni les déjà reçues, ni les sports inconnus ne gonflent le bilan.
    const dans = a => !a.debut || a.debut >= fenetre;
    const manquantes = window.mrtImport.preparer(acts.filter(a => !dans(a)), existantes).nouvelles;
    const prep = window.mrtImport.preparer(manquantes.concat(acts.filter(dans)), existantes);
    if (prep.nouvelles.length && !await window.mrtImport.enregistrer(prep, 'connexion')) return { panne: true };
    const maintenant = new Date().toISOString();
    // Rattrapage enregistré : noté, il ne revient plus (une première synchronisation vaut rattrapage).
    if ((rattrapage || !etat.derniere_synchro) && etat.rattrapage !== 'sans') {
      const n = await sb().from('connexions_strava').update({ rattrapage: maintenant }).eq('utilisateur', etat.utilisateur);
      if (!n.error) etat.rattrapage = maintenant;
    }
    etat = Object.assign({}, etat, { derniere_synchro: maintenant });
    try { localStorage.setItem(VU, String(Date.now())); } catch (e) { /* stockage indisponible */ }
    return Object.assign(prep.bilan.nouvelles ? { bilan: prep.bilan } : { rien: true }, { completees: Number(r.completees) || 0, reste: !!r.reste });
  }
  // Meilleurs temps complétés (§ 4), à la suite du bilan : « Meilleurs temps ajoutés à 23 séances. »
  const texteCompletees = s => (s.completees ? ' Meilleurs temps ajoutés à ' + s.completees + (s.completees > 1 ? ' séances' : ' séance') + (s.reste ? ', la suite à la prochaine synchronisation.' : '.') : '');
  const texteSynchro = s => (s.bilan ? window.mrtImport.bilanTexte(s.bilan) + ' · ' + window.mrtImport.finTexte({ ajoutees: s.bilan.nouvelles }) + texteCompletees(s) :
    s.rien ? MSG.rien + texteCompletees(s) : s.expire ? MSG.expire : s.non ? '' : MSG.panne);

  // À l'ouverture d'une page : au plus une fois par heure, sans rien afficher (une panne reste silencieuse).
  async function auto() {
    if (course || /[?&]state=/.test(location.search)) return;
    try { const vu = Number(localStorage.getItem(VU)); if (vu && Date.now() - vu < HEURE && Date.now() >= vu) return; } catch (e) { /* stockage indisponible */ }
    try { localStorage.setItem(VU, String(Date.now())); } catch (e) { /* stockage indisponible */ }
    // Mon profil, Mes stats et l'accueil viennent de lire l'état : il sert tel quel, sans une deuxième lecture.
    await (lecture || lire());
    const e = etat;
    if (!e || e.etat !== 'connecte' || (e.derniere_synchro && Date.now() - Date.parse(e.derniere_synchro) < HEURE)) return;
    const s = await synchroniser();
    window.dispatchEvent(new CustomEvent('mrt-strava', { detail: s }));
  }

  // ----- Effacement (§ 5 bis) : activités de provenance « connexion » ; séances hors plan créées par elles (sauf un retour saisi :
  // la séance reste, faite, sans réalisé) ; réalisé venu de la connexion sur une séance du plan (un réalisé saisi n'est jamais touché) ;
  // tout effacer : aussi les meilleurs temps complétés par la connexion sur les activités de l'export (marque « strava »).
  async function oublierMeilleurs() {
    const { data, error } = await sb().from('activites').select('id, meilleurs').eq('provenance', 'export');
    if (error) return false;
    const ids = (data || []).filter(a => a.meilleurs && a.meilleurs.strava).map(a => a.id);
    return !(await parLots(ids, l => sb().from('activites').update({ meilleurs: null }).in('id', l))).error;
  }
  // Par lots de 100 : les identifiants passent dans l'adresse, dont la longueur est limitée (un an de séances n'y tient pas).
  async function parLots(ids, requete) {
    let data = [];
    for (let i = 0; i < ids.length; i += 100) {
      const r = await requete(ids.slice(i, i + 100));
      if (r.error) return r;
      data = data.concat(r.data || []);
    }
    return { data, error: null };
  }
  async function effacer(ids) {
    if (!ids && !(await oublierMeilleurs())) return false;
    const { data, error } = await sb().from('activites').select('id, strava_id, seance').eq('provenance', 'connexion');
    if (error) return false;
    const acts = (data || []).filter(a => !ids || ids.includes(String(a.strava_id)));
    if (!acts.length) return true;
    const sids = acts.map(a => a.seance).filter(Boolean);
    let seances = [];
    if (sids.length) {
      const r = await parLots(sids, l => sb().from('seances').select('*').in('id', l));
      if (r.error) return false;
      seances = r.data || [];
    }
    const vides = Object.fromEntries(REALISE.map(k => [k, null]));
    const aSupprimer = seances.filter(s => s.origine === 'import' && RETOUR.every(k => s[k] == null)).map(s => s.id);
    const aVider = seances.filter(s => !aSupprimer.includes(s.id) && s.realise_provenance === 'connexion');
    let r = await parLots(acts.map(a => a.id), l => sb().from('activites').delete().in('id', l));
    if (!r.error && aSupprimer.length) r = await parLots(aSupprimer, l => sb().from('seances').delete().in('id', l));
    for (const s of aVider) {
      if (r.error) break;
      r = await sb().from('seances').update(Object.assign({ realise_provenance: 'saisie' }, vides, s.origine === 'import' ? { duree_s: null, distance_km: null, denivele_m: null } : {})).eq('id', s.id);
    }
    if (r.error) { console.warn('Strava : effacement incomplet', r.error); return false; }
    return true;
  }

  // ----- Déconnexion (§ 5)
  async function deconnecter() {
    if (!(await window.mrtConfirmer({ texte: 'Déconnecter Strava ? Les séances reçues de Strava perdent leur réalisé ; ce que tu as saisi reste.', action: 'Déconnecter' }))) return null;
    const r = await appeler('strava-connexion', { action: 'deconnecter' });
    if (r.erreur) return 'Déconnexion impossible pour l\'instant.';
    etat = null;
    try { localStorage.removeItem(VU); } catch (e) { /* stockage indisponible */ }
    return (await effacer()) ? MSG.efface : 'Effacement incomplet : réessaie plus tard.';
  }

  // ----- Affichage (Mon profil, section Strava : § 2)
  // « 20 oct. à 18 h 42 » : les formats communs (design, § 1).
  const quand = v => { const d = new Date(v), p = n => String(n).padStart(2, '0');
    return window.mrtFormat.date(d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), { annee: false }) + ' à ' + window.mrtFormat.heure(d.getHours() + ':' + p(d.getMinutes())); };
  // L'état en deux lignes : en clair, puis le détail en Texte discret (en Alerte pour une connexion expirée).
  const etatTexte = () => (!etat ? ['Non connecté', 'Connecte Strava : tes séances arrivent d\'elles-mêmes dans Mon calendrier et Mes stats.']
    : etat.etat === 'expire' ? ['Connexion expirée', 'Reconnecte Strava pour recevoir tes séances.']
    : ['Connecté', etat.derniere_synchro ? 'Synchronisé le ' + quand(etat.derniere_synchro) : 'Jamais synchronisé']);
  const boutonConnecter = () => '<button type="button" class="mrt-strava" data-strava-connecter aria-label="Connect with Strava">' +
    '<img src="composants/images/strava/connecter.svg" alt="Connect with Strava" height="48"></button>';
  const mentionHtml = () => (etat && etat.etat === 'connecte' ? '<p class="mrt-strava-mention"><img class="mrt-strava-sombre" src="composants/images/strava/powered-by-blanc.svg" alt="Powered by Strava" height="20">' +
    '<img class="mrt-strava-clair" src="composants/images/strava/powered-by-noir.svg" alt="Powered by Strava" height="20"></p>' : '');
  // Le bloc de la section Strava : l'état (11) ; « Synchroniser » ou le bouton officiel (12) ; le menu « Plus » (13), actions rares :
  // « Importer un export » (o.importer : la page s'en charge, data-import ; o.dernier : la date du dernier import, null s'il n'y en a
  // jamais eu) et « Déconnecter » ; sous « Importer un export », en Texte discret : à quoi il sert, puis cette date ; le bilan ; « Powered by Strava » (14).
  function ligneHtml(o) {
    o = o || {};
    const connecte = etat && etat.etat === 'connecte', [titre, detail] = etatTexte();
    const dernier = o.dernier === undefined ? '' : '<small>' + (o.dernier ? 'Dernier import le ' + window.mrtFormat.date(String(o.dernier).slice(0, 10)) : 'Jamais importé') + '</small>';
    const usage = '<small>' + (etat ? 'Seulement pour remonter à plus de 12 mois' : 'Pour récupérer tes séances sans connecter Strava') + '</small>';
    const items = (o.importer ? '<button type="button" class="mrt-menu-l" role="menuitem" data-import><span>Importer un export' + usage + dernier + '</span></button>' : '') +
      (etat ? '<button type="button" class="mrt-menu-l" role="menuitem" data-strava-deconnecter>Déconnecter</button>' : '');
    return '<div class="st-strava" data-strava><p class="st-strava-etat" data-strava-etat>' + esc(titre) + '<small' + (etat && etat.etat === 'expire' ? ' class="is-alerte"' : '') + '>' + esc(detail) + '</small></p>' +
      '<div class="st-strava-actions">' + (connecte ? '<button type="button" class="mrt-btn" data-strava-synchro' + (enCours ? ' disabled' : '') + '>Synchroniser</button>' : boutonConnecter()) + (enCours ? window.mrtPatience('Synchronisation…') : '') +
      (items ? '<span class="st-plus"><button type="button" class="mrt-btn" data-strava-plus aria-expanded="false" aria-controls="st-strava-menu">Plus' + window.mrtIcone.chevronBas + '</button>' +
        '<span class="mrt-menu" id="st-strava-menu" role="menu" hidden>' + items + '</span></span>' : '') + '</div>' +
      (message ? '<p class="st-strava-bilan" role="status">' + esc(message) + '</p>' : '') + mentionHtml() + '</div>';
  }
  // Image officielle absente : le nom du bouton s'affiche à sa place.
  const secours = el => el.querySelectorAll('.mrt-strava img, .mrt-strava-mention img').forEach(i => {
    const marquer = () => i.closest('.mrt-strava, .mrt-strava-mention').classList.add('is-texte');
    if (i.complete && !i.naturalWidth && i.getAttribute('src')) marquer(); else i.addEventListener('error', marquer, { once: true });
  });

  let branche = null;
  async function brancher(el, redessiner) {
    const maj = () => { redessiner(); secours(el); };
    if (branche !== el) {
      branche = el;
      // Menu « Plus » (design, § 11) : il s'ouvre et se ferme d'un toucher ; un choix, un toucher ailleurs ou Échap le referme.
      const menu = ouvrir => { const b = el.querySelector('[data-strava-plus]'), m = el.querySelector('#st-strava-menu'); if (!b || !m) return; m.hidden = !ouvrir; b.setAttribute('aria-expanded', String(ouvrir)); };
      document.addEventListener('click', ev => { if (!ev.target.closest('.st-plus')) menu(false); });
      document.addEventListener('keydown', ev => { if (ev.key === 'Escape') menu(false); });
      el.addEventListener('click', async ev => {
        if (ev.target.closest('[data-strava-plus]')) { menu(el.querySelector('#st-strava-menu').hidden); return; }
        if (ev.target.closest('#st-strava-menu .mrt-menu-l')) menu(false);
        if (ev.target.closest('[data-strava-connecter]')) { connecter(); return; }
        if (ev.target.closest('[data-strava-synchro]')) {
          enCours = true; message = ''; maj();
          const s = await synchroniser();
          enCours = false; message = texteSynchro(s); maj();
          return;
        }
        if (ev.target.closest('[data-strava-deconnecter]')) {
          const m = await deconnecter();
          if (m == null) return;
          message = m; maj();
        }
      });
    }
    secours(el);
    // Synchronisation discrète finie pendant que la page est ouverte : l'état est redessiné (sans bilan).
    if (!el.__mrtStrava) { el.__mrtStrava = true; window.addEventListener('mrt-strava', () => { if (!enCours) maj(); }); }
    if (/[?&]state=/.test(location.search)) {
      enCours = true; message = ''; maj();
      const m = await retour();
      enCours = false;
      if (m != null) { message = m; maj(); }
    }
  }

  window.mrtStrava = { lire, quand, ligneHtml, brancher, synchroniser, auto, effacer, mentionHtml, connecter, texteSynchro, secours, boutonConnecter, retour, etat: () => etat };
})();
