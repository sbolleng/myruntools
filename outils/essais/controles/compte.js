// Contrôles du banc d'essai (voir ../essais.js) : « Supprimer mon compte » (module-preferences-specification.md, § 6) : la rubrique Compte, puis la fonction « supprimer-compte » rejouée.
const { fs, path, DOSSIER, AUJOURDHUI, PARIS, ouvrir, rejouer, pause, egal } = require('../commun');
const ADRESSE = 'essai@exemple.fr', MDP = 'phrase-de-passe-essai', AUTRE = 'bbbbbbbb-0000-0000-0000-000000000002';

module.exports = {
  // La rubrique : ce qui part, l'export, le mot de passe pour seule confirmation ; rien d'effacé tant qu'il est faux ; puis la connexion le dit.
  async supprimerCompte(nav, db0) {
    const pb = [];
    const neuve = (relais, extra) => { const d = JSON.parse(JSON.stringify(db0)); d.ecritures = []; d.appelees = [];
      d.auth = Object.assign({ mdp: { [ADRESSE]: MDP }, appels: [], maintenant: AUJOURDHUI }, extra); d.relais = (corps, nom) => { d.appelees.push(nom); return relais(); }; return d; };
    const fait = () => ({ status: 200, body: { fonction: 'supprimer-compte', etat: 'supprime' } });
    const vue = p => p.evaluate(() => { const v = i => { const e = document.getElementById(i); return !!e && e.getClientRects().length > 0; }; return [v('suppr-ouvrir'), v('form-suppr'), document.querySelector('#form-suppr button[type="submit"]').disabled]; });
    const message = p => p.locator('#suppr-msg').textContent();
    for (const largeur of [1200, 390]) {
      const d = neuve(fait), ou = 'Supprimer mon compte (' + largeur + ' px) : ';
      const { p, ctx, erreurs } = await ouvrir(nav, 'profil.html#bloc-compte', largeur, d, {}, PARIS);
      pb.push(egal([true, false, true], await vue(p), ou + 'un seul bouton, replié'));
      pb.push(egal(true, await p.evaluate(() => { const b = document.getElementById('suppr-ouvrir').getBoundingClientRect(); return [...document.querySelectorAll('#bloc-compte button, #bloc-compte a')].every(e => !e.getClientRects().length || e.id === 'suppr-ouvrir' || e.getBoundingClientRect().bottom <= b.top); }), ou + 'en fin de rubrique'));
      await p.click('#suppr-ouvrir');
      pb.push(egal([[false, true, true], 'Tout est effacé, tout de suite et pour de bon : courses, plan, séances, repas, tracés, carte de licence. Strava est déconnecté.', 'Exporter mes données d\'abord', ['Annuler', 'Supprimer mon compte'], true],
        [await vue(p), await p.textContent('#suppr-texte'), await p.textContent('#suppr-export'), await p.locator('#form-suppr .pref-actions button').allTextContents(), await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)],
        ou + 'ce qui part, l\'export, « Supprimer » grisé sans mot de passe, sans déborder'));
      // Annuler referme et oublie la saisie.
      await p.fill('#suppr-mdp', MDP);
      pb.push(egal([false, true, false], await vue(p), ou + 'mot de passe saisi, bouton actif'));
      await p.click('#suppr-annuler');
      pb.push(egal([[true, false, true], '', 'suppr-ouvrir'], [await vue(p), await p.inputValue('#suppr-mdp'), await p.evaluate(() => document.activeElement.id)], ou + '« Annuler » referme et oublie la saisie'));
      // « Exporter mes données d'abord » : la section Mes données s'ouvre, rien ne part.
      await p.click('#suppr-ouvrir'); await p.click('#suppr-export');
      pb.push(egal([true, true], await p.evaluate(() => [document.querySelector('#donnees details').open, document.activeElement.hasAttribute('data-exporter')]), ou + 'le lien ouvre « Mes données »'));
      // Mot de passe faux : dit, la fonction n'est pas appelée.
      await p.fill('#suppr-mdp', 'pas-le-bon-mot-de-passe'); await p.click('#form-suppr button[type="submit"]');
      await p.waitForFunction(() => /incorrect/.test(document.getElementById('suppr-msg').textContent));
      pb.push(egal(['Mot de passe incorrect.', [], false], [await message(p), d.appelees, (await vue(p))[2]], ou + 'mot de passe faux, rien d\'effacé, on peut réessayer'));
      // Le bon : la fonction, puis la page de connexion et sa phrase ; plus rien sur l'appareil.
      await p.evaluate(() => { localStorage.setItem('mrt-essai', '1'); sessionStorage.setItem('mrt-essai', '1'); });
      await p.fill('#suppr-mdp', MDP); await p.click('#form-suppr button[type="submit"]');
      await p.waitForURL(/connexion\.html/);
      await p.waitForSelector('.accroche.is-annonce');
      pb.push(egal([['supprimer-compte'], 'Ton compte est supprimé.', true, []], [d.appelees, await p.textContent('.accroche'), /connexion\.html$/.test(p.url()), await p.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter(k => /^sb-|essai|vue|entete|copie/.test(k)))],
        ou + 'supprimé, la connexion le dit, plus rien sur l\'appareil'));
      pb.push(egal([true, true, ''], await p.evaluate(() => { const a = document.querySelector('.accroche'), t = e => parseFloat(getComputedStyle(e).fontSize); return [a.getBoundingClientRect().bottom < document.getElementById('form-connexion').getBoundingClientRect().top, t(a) > t(document.getElementById('message')), document.getElementById('message').textContent]; }),
        ou + '« Ton compte est supprimé. » au-dessus du formulaire, plus grand qu\'un message'));
      pb.push(egal([], erreurs, ou + 'erreurs JavaScript'));
      await ctx.close();
    }
    // La fonction échoue (ou n'est pas encore collée) : le compte reste, connecté, et on le dit.
    for (const [quoi, relais] of [['fonction en panne', () => ({ status: 500, body: { fonction: 'supprimer-compte', code: 'compte' } })], ['fonction absente', () => ({ status: 404, body: { message: 'Function not found' } })]]) {
      const { p, ctx } = await ouvrir(nav, 'profil.html#bloc-compte', 390, neuve(relais), {}, PARIS);
      await p.click('#suppr-ouvrir'); await p.fill('#suppr-mdp', MDP); await p.click('#form-suppr button[type="submit"]');
      await p.waitForFunction(() => /impossible/.test(document.getElementById('suppr-msg').textContent));
      pb.push(egal(['Suppression impossible pour l\'instant, réessaie plus tard.', true, true], [await message(p), /profil\.html/.test(p.url()), await p.evaluate(() => Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)))], quoi + ' : dit, le compte reste connecté'));
      await ctx.close();
    }
    // Espace partagé en lecture seule : c'est toujours son propre compte ; pas de lien vers l'export, qui n'y est pas.
    const d = neuve(fait);
    d.profils.push(Object.assign({}, d.profils[0], { id: AUTRE, prenom: 'Camille', nom: 'Essai' }));
    d.preferences.push(Object.assign({}, d.preferences[0], { utilisateur: AUTRE }));
    d.rpc = Object.assign({}, d.rpc, { partages_avec_moi: [{ id: AUTRE, prenom: 'Camille', nom: 'Essai', sexe: 'femme' }] });
    const { p, ctx } = await ouvrir(nav, 'profil.html#bloc-compte', 390, d, { 'mrt-vue': AUTRE }, PARIS);
    await p.click('#suppr-ouvrir');
    pb.push(egal([true, false, true], [await p.locator('.mrt-bandeau').isVisible(), await p.locator('#suppr-export').isVisible(), (await p.textContent('#compte')).includes(ADRESSE)], 'espace partagé : son propre compte, sans lien vers l\'export'));
    await ctx.close();
    // Page de connexion ouverte avec ?supprime=1 par quelqu'un de connecté : l'accueil, pas la phrase.
    const o = await ouvrir(nav, 'profil.html', 390, neuve(fait), {}, PARIS);
    await o.p.goto(o.p.url().replace(/profil\.html.*/, 'connexion.html?supprime=1'));
    await o.p.waitForURL(/index\.html/); await pause();
    await o.ctx.close();
    return pb;
  },

  // La fonction : le mot de passe vient d'être saisi, les fichiers d'abord, puis le compte, puis Strava ; un échec n'efface jamais le compte à moitié.
  async supprimerFonction() {
    const pb = [], t = () => Math.floor(Date.now() / 1000);
    const jeton = amr => 'a.' + Buffer.from(JSON.stringify({ sub: 'u1', amr, user_metadata: { prenom: 'Zoé' } })).toString('base64url') + '.c';
    const dans = h => new Date(Date.now() + h * 36e5).toISOString();
    const essai = async (o = {}) => {
      const suite = [], fichiers = { traces: Array.from({ length: o.traces == null ? 2 : o.traces }, (_, i) => 'u1/c' + i + '.gpx').concat('u2/c.gpx'), licences: ['u1/1.jpg', 'u2/1.jpg'] };
      const tables = { connexions_strava: (o.strava ? [{ utilisateur: 'u1', access_token: 'ancien', refresh_token: 'r1', expire_le: dans(o.strava) }] : []).concat({ utilisateur: 'u2', access_token: 'autre', refresh_token: 'r2', expire_le: dans(3) }) };
      const stockage = { from: e => ({
        list: async (dossier, { limit }) => (o.panneFichiers ? { data: null, error: { message: 'panne' } } : { data: fichiers[e].filter(f => f.startsWith(dossier + '/')).slice(0, limit).map(f => ({ name: f.slice(dossier.length + 1) })), error: null }),
        remove: async l => { suite.push('fichiers ' + e + ' ' + l.length); if (!o.resistent) fichiers[e] = fichiers[e].filter(f => !l.includes(f)); return { data: [], error: null }; } }) };
      const admin = { deleteUser: async id => { suite.push('compte ' + id); return o.panneCompte ? { error: { message: 'Database error deleting user' } } : { error: null }; } };
      const demander = rejouer('supprimer-compte', tables, async (url, q) => { suite.push(new URL(url).pathname + ' ' + ((q.headers || {}).Authorization || '')); if (o.stravaCoupe) throw new TypeError('réseau coupé'); return new Response(JSON.stringify({ access_token: 'neuf' }), { status: 200 }); },
        null, null, { jeton: o.jeton === undefined ? jeton([{ method: 'password', timestamp: t() - 10 }]) : o.jeton, inconnu: o.inconnu, admin, stockage });
      const [statut, corps] = await demander(o.corps || {});
      return [statut, corps.etat || corps.code || corps.message, suite, [...fichiers.traces, ...fichiers.licences].filter(f => f.startsWith('u2/')).length];
    };
    const erreurs = console.error; console.error = () => {}; // échecs écrits dans les Logs : attendus ici
    try {
      const F = ['fichiers traces 2', 'fichiers licences 1'];
      pb.push(egal([200, 'supprime', [...F, 'compte u1'], 2], await essai(), 'compte sans Strava : ses fichiers, puis le compte ; ceux d\'un autre restent'));
      pb.push(egal([200, 'supprime', [...F, 'compte u1'], 2], await essai({ corps: { utilisateur: 'u2', id: 'u2' } }), 'un autre identifiant dans l\'appel : ignoré, c\'est toujours le compte connecté'));
      pb.push(egal([200, 'supprime', ['fichiers traces 100', 'fichiers traces 100', 'fichiers traces 50', 'fichiers licences 1', 'compte u1'], 2], await essai({ traces: 250 }), '250 tracés : par paquets de 100, jusqu\'au dernier'));
      pb.push(egal([200, 'supprime', [...F, 'compte u1', '/oauth/deauthorize Bearer ancien'], 2], await essai({ strava: 3 }), 'Strava relié : accès retiré, une fois le compte supprimé'));
      pb.push(egal([200, 'supprime', [...F, 'compte u1', '/oauth/token ', '/oauth/deauthorize Bearer neuf'], 2], await essai({ strava: -3 }), 'Strava, jeton expiré : renouvelé, puis accès retiré'));
      pb.push(egal([200, 'supprime', [...F, 'compte u1', '/oauth/deauthorize Bearer ancien'], 2], await essai({ strava: 3, stravaCoupe: true }), 'Strava injoignable : le compte est supprimé quand même'));
      const refus = [403, 'mot_de_passe', [], 2];
      pb.push(egal(refus, await essai({ jeton: jeton([{ method: 'password', timestamp: t() - 301 }]) }), 'mot de passe saisi il y a plus de 5 minutes : refusé, rien d\'effacé'));
      pb.push(egal(refus, await essai({ jeton: jeton([{ method: 'otp', timestamp: t() }]) }), 'session ouverte par un lien : refusé'));
      pb.push(egal(refus, await essai({ jeton: 'illisible' }), 'session illisible : refusé'));
      pb.push(egal([401, 'connexion requise', [], 2], await essai({ inconnu: true }), 'pas connecté : refusé'));
      pb.push(egal([500, 'fichiers', [], 2], await essai({ panneFichiers: true, strava: 3 }), 'stockage en panne : le compte et Strava restent'));
      const r = await essai({ resistent: true });
      pb.push(egal([500, 'fichiers', false], [r[0], r[1], r[2].some(x => /compte/.test(x))], 'fichiers qui ne partent pas : le compte reste, sans boucle sans fin'));
      pb.push(egal([500, 'compte', [...F, 'compte u1'], 2], await essai({ panneCompte: true, strava: 3 }), 'compte refusé par la base : Strava reste relié'));
    } finally { console.error = erreurs; }
    // La base : chaque table qui porte un compte part avec lui, et chaque espace de stockage est vidé par la fonction.
    const lire = f => fs.readFileSync(path.resolve(DOSSIER, '../..', f), 'utf8'), schema = lire('supabase/schema.sql');
    const tables = [...schema.matchAll(/^create table (?:if not exists )?(?:public\.)?(\w+) \(([\s\S]*?)^\);/gm)].filter(m => /^\s+(utilisateur|proprietaire|invite)\s+uuid/m.test(m[2]));
    const reste = tables.filter(m => [...m[2].matchAll(/^\s+(utilisateur|proprietaire|invite)\s+uuid[^\n]*/gm)].some(c => !/on delete cascade/.test(c[0])) && !/foreign key \(utilisateur, \w+\)\s+references \w+ \(utilisateur, id\) on delete cascade/.test(m[2])).map(m => m[1]);
    pb.push(egal([[], true], [reste, tables.length > 20], 'schéma : chaque table qui porte un compte s\'efface avec lui'));
    const espaces = [...schema.matchAll(/insert into storage\.buckets[^;]*?values \('(\w+)'/g)].map(m => m[1]).sort();
    pb.push(egal(espaces, JSON.parse('[' + lire('supabase/functions/supprimer-compte/index.ts').match(/const ESPACES = \[([^\]]*)\]/)[1].replace(/'/g, '"') + ']').sort(), 'chaque espace de stockage est vidé par la fonction'));
    pb.push(egal(true, /function public\.course_change_plan\(\) returns trigger language plpgsql security definer/.test(schema), 'déclencheur des courses : avec les droits de son propriétaire (évolution 081), sinon un compte à course confirmée ne part pas'));
    return pb;
  }
};
