// Sondage « Un nouveau nom » (sondage-nom.html) : spécification générale, § 11 quinquies et § 13.
const { fs, path, RACINE, PROJET, DOSSIER, egal } = require('../commun');
const SITE = path.resolve(DOSSIER, '../..'), lire = f => fs.readFileSync(path.join(SITE, f), 'utf8');
const NOMS = ['WEPLANYOURUN', 'WEPLYORUN', 'WETHINKYOURUN', 'WETHYORUN', 'WEGOTITRUN', 'GOTURUN', 'GOTCHURUN', 'ONITRUN', 'TYBOARD', 'TOBORUN', 'OFFNRUN', 'NOFUSSRUN'].sort();
// La page, comme la voit un visiteur ; statut : la réponse de la base ; connecte : un compte est connecté sur l'appareil.
async function visiter(nav, { largeur = 390, statut = 201, connecte = false } = {}) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: 800 }, isMobile: largeur < 600, hasTouch: largeur < 600 }), appels = [], erreurs = [], base = { statut };
  await ctx.route(/^https?:/, r => {
    const q = r.request(), ouvert = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 200, headers: ouvert });
    appels.push({ adresse: q.url(), methode: q.method(), entetes: q.headers(), corps: q.postData() ? q.postDataJSON() : null });
    return r.fulfill({ status: base.statut, headers: ouvert, body: '' });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => erreurs.push(e.message));
  if (connecte) { await p.goto(RACINE + 'robots.txt'); await p.evaluate(() => localStorage.setItem('sb-gifrpodrwesuhtgkxbuc-auth-token', '{"access_token":"jeton-du-compte"}')); }
  await p.goto(RACINE + 'sondage-nom.html'); await p.waitForSelector('[data-carte]');
  return { p, ctx, appels, erreurs, base };
}
const carte = (p, nom) => p.locator('[data-carte="' + nom + '"]');
const noter = (p, nom, n) => carte(p, nom).locator('.mrt-pastille:has([value="' + n + '"])').click();
const aimer = (p, nom) => carte(p, nom).locator('[data-coeur]').click();
const trier = l => l.slice().sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

module.exports = {
  async sondageNom(nav) {
    const pb = [];
    // Un compte est connecté sur l'appareil : la page ne s'en sert pas.
    let o = await visiter(nav, { connecte: true }), p = o.p;
    const depart = await p.evaluate(() => JSON.stringify([Object.keys(localStorage), Object.keys(sessionStorage)]));
    pb.push(egal([NOMS, [2, 2], [5], 13, 'noindex', 0, 0, 'Mentions légales · Confidentialité'], await p.evaluate(() => { const c = [...document.querySelectorAll('[data-carte]')], n = s => [...new Set(c.map(x => x.querySelectorAll(s).length))];
      return [c.map(x => x.dataset.carte).sort(), [...c[0].querySelectorAll('ul')].map(u => u.children.length), n('input[type="radio"]'), document.querySelectorAll('textarea').length, document.querySelector('meta[name="robots"]').content,
        document.querySelectorAll('.mrt-beta, [data-avis]').length, document.querySelectorAll('.mrt-header, .mrt-nav').length, document.querySelector('.mrt-pied').textContent]; }),
    'douze noms, leurs plus et leurs moins, une note sur 5 et un commentaire chacun, une autre idée ; ni e-mail, ni menu'));
    // Rien de rempli : un message, aucun envoi.
    await p.click('[type="submit"]');
    pb.push(egal(['Donne au moins une note, un coup de cœur ou un commentaire.', 0], [await p.textContent('.sn-msg'), o.appels.length], 'rien de rempli : aucun envoi'));
    // Un seul coup de cœur ; retoucher une note ou le coup de cœur l'enlève.
    await noter(p, 'WEPLANYOURUN', 5); await noter(p, 'TYBOARD', 2); await noter(p, 'TYBOARD', 3); await noter(p, 'GOTURUN', 4); await noter(p, 'GOTURUN', 4);
    await aimer(p, 'TYBOARD'); await aimer(p, 'NOFUSSRUN'); await aimer(p, 'WEPLANYOURUN');
    pb.push(egal(['WEPLANYOURUN'], await p.evaluate(() => [...document.querySelectorAll('[data-coeur][aria-pressed="true"]')].map(b => b.closest('[data-carte]').dataset.carte)), 'un seul coup de cœur'));
    await carte(p, 'ONITRUN').locator('textarea').fill('  Trop court  '); await p.fill('[data-nom="Autre idée"]', 'Le Labo');
    // Le commentaire : une ligne, qui grandit avec le texte puis revient.
    const haut = () => carte(p, 'WEPLYORUN').locator('textarea').evaluate(t => [t.offsetHeight, t.scrollHeight - t.clientHeight]), vide = await haut();
    await carte(p, 'WEPLYORUN').locator('textarea').fill('Un avis assez long pour tenir sur plusieurs lignes. '.repeat(5)); const plein = await haut(); await carte(p, 'WEPLYORUN').locator('textarea').fill('');
    pb.push(egal([44, true, 0, 44], [vide[0], plein[0] > 100, plein[1], (await haut())[0]], 'le commentaire : une ligne, grandit avec le texte'));
    // La base ne répond pas : un message, les réponses restent.
    o.base.statut = 500; await p.click('[type="submit"]'); await p.waitForSelector('.sn-msg.is-erreur');
    pb.push(egal([true, false, '  Trop court  '], [/n.a pas marché/.test(await p.textContent('.sn-msg')), await p.isDisabled('[type="submit"]'), await carte(p, 'ONITRUN').locator('textarea').inputValue()], 'envoi en échec : le message, les réponses gardées'));
    o.base.statut = 201; await p.click('[type="submit"]'); await p.waitForSelector('#sondage', { state: 'detached' });
    const e = o.appels[1];
    pb.push(egal(trier([{ nom: 'Autre idée', note: null, coup_de_coeur: false, commentaire: 'Le Labo' }, { nom: 'TYBOARD', note: 3, coup_de_coeur: false, commentaire: null },
      { nom: 'WEPLANYOURUN', note: 5, coup_de_coeur: true, commentaire: null }, { nom: 'ONITRUN', note: null, coup_de_coeur: false, commentaire: 'Trop court' }]), trier(e.corps), 'l\'envoi : une ligne par nom rempli, rien d\'autre'));
    // Anonyme : la clé publique seulement, jamais la session ; rien n'est relu ni retenu sur l'appareil ; aucun nombre de réponses à l'écran.
    pb.push(egal([PROJET + '/rest/v1/avis_noms', 'POST', undefined, undefined, true, 'return=minimal', 2], [e.adresse, e.methode, e.entetes.authorization, e.entetes.referer, /^sb_publishable_/.test(e.entetes.apikey), e.entetes.prefer, o.appels.length], 'anonyme : ni session ni page d\'origine, rien n\'est relu'));
    pb.push(egal([true, 'Merci !', 'Tes réponses sont bien envoyées. Tu peux fermer cette page.'], [depart === await p.evaluate(() => JSON.stringify([Object.keys(localStorage), Object.keys(sessionStorage)])), await p.textContent('h1'), await p.textContent('main .card')], 'après l\'envoi : merci, rien n\'est retenu sur l\'appareil'));
    pb.push(egal([], o.erreurs, 'erreurs JavaScript')); await o.ctx.close();
    // Les bleus de la présentation, quel que soit le thème retenu sur l'appareil.
    o = await visiter(nav, { connecte: true }); await o.p.evaluate(() => localStorage.setItem('mrt-theme', 'blanc-orange')); await o.p.reload(); await o.p.waitForSelector('[data-carte]');
    pb.push(egal(['rgb(10, 22, 38)', 'rgb(18, 42, 74)', 'rgb(244, 246, 250)', 1], await o.p.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('.card')).backgroundColor, getComputedStyle(document.body).color, document.querySelectorAll('.sn-relief').length]), 'toujours en bleu, même avec le thème blanc')); await o.ctx.close();
    // Petits écrans : rien ne déborde, tout fait 44 px à toucher ; l'ordre des noms change d'une ouverture à l'autre.
    const ordres = new Set();
    for (const w of [320, 390, 1200]) {
      o = await visiter(nav, { largeur: w }); p = o.p;
      pb.push(egal([0, []], await p.evaluate(tel => [document.documentElement.scrollWidth - document.documentElement.clientWidth, !tel ? [] : [...document.querySelectorAll('.mrt-pastille, .mrt-btn')].filter(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after');
        return r.width < 43.5 || r.height - parseFloat(a.top) - parseFloat(a.bottom) < 43.5 || r.right > innerWidth; }).map(e => e.textContent)], w < 600), 'sondage (' + w + ' px) : rien ne déborde, 44 px à toucher'));
      for (let i = 0; i < 4; i++) { ordres.add(await p.evaluate(() => [...document.querySelectorAll('[data-carte]')].map(x => x.dataset.carte).join())); await p.reload(); await p.waitForSelector('[data-carte]'); }
      await o.ctx.close();
    }
    pb.push(egal(true, ordres.size > 1, 'l\'ordre des noms change'));
    // La base : tout nom de 1 à 40 caractères (évolution 083), on ajoute et rien d'autre ; aucun compte ni aucune date dans la table ; les résultats ne disent pas le nombre de réponses.
    const sql = ['082-avis-noms', '083-avis-noms-libres'].map(f => lire('supabase/evolutions/' + f + '.sql')).join('\n').replace(/--.*$/gm, ''), schema = lire('supabase/schema.sql');
    pb.push(egal([true, true, ['insert (nom, note, coup_de_coeur, commentaire)'], ['for insert'], false], [/char_length\(nom\) between 1 and 40/.test(sql) && NOMS.every(n => n.length <= 40), sql.includes('revoke all on avis_noms from public, anon, authenticated;'),
      [...sql.matchAll(/grant ([^;]+?) on avis_noms/g)].map(m => m[1]), [...sql.matchAll(/on avis_noms (for \w+)/g)].map(m => m[1]), /timestamp|now\(\)|\bdate\b|utilisateur|auth\.uid/.test(sql)], 'table avis_noms : dépôt seulement, sans compte ni date'));
    pb.push(egal(true, sql.split('\n').map(l => l.trim()).filter(l => l && !/^nom text|^alter table avis_noms (drop|add)/.test(l)).concat('nom text not null check (char_length(nom) between 1 and 40),').every(l => schema.includes(l)), 'schema.sql reprend les évolutions 082 et 083'));
    // Page isolée : aucune autre page du site n'y mène.
    pb.push(egal([], fs.readdirSync(SITE).filter(f => /\.html$/.test(f) && f !== 'sondage-nom.html' && lire(f).includes('sondage-nom')), 'aucune page du site ne mène au sondage'));
    return pb;
  }
};
