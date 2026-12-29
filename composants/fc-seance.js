// ===== La fréquence cardiaque d'une séance (docs/module-preparation-specification.md, § 5.7) =====
//
// Le site calcule les battements et les montre à côté de la séance ; l'IA n'en écrit pas, elle reçoit ce que le site affiche.
// Les zones sont celles de Mes stats et de Mes outils (mrtTempsEstimes.zones), d'après la FC max et la FC de repos : l'une manque, aucun battement.
//   mrtFC.lire()             { fc_max, fc_repos } du coureur connecté, lus une fois (à la première séance ouverte) ; null si la lecture échoue
//   mrtFC.oublier()          Mon profil vient de changer : relire la prochaine fois (profil.js)
//   mrtFC.visee(s, fc)       séance à faire : { titre, valeur, note } (72, 73), ou null
//   mrtFC.bilan(s, fc)       séance faite : { resultat, texte } (75), ou null
//   mrtFC.pourSeance(s, fc)  ce que l'IA reçoit d'une séance faite : { zone_visee, resultat }, ou null
//   mrtFC.pourCourse(fc)     ce qu'elle reçoit pour une course (stratégie, bilan) : les cinq zones en mots, ou null
//   mrtFC.montrer(corps, ctx, s)  remplit la fenêtre d'une séance (72 à 75) ; rien dans un espace partagé
(function () {
  const ICI = (document.currentScript && document.currentScript.src) || '';
  const MARGE = 3;    // bpm : l'erreur moyenne d'une montre au poignet
  const MONTEE = 10;  // m de D+ par km : au-delà, la Z3 est acceptée en montée
  const FACILES = ['Endurance', 'Sortie longue', 'Décrassage'];
  const MANQUE = { fc_max: 'ta FC max', fc_repos: 'ta FC de repos' };
  const sb = () => window.mrtSupabase, P = () => window.mrtPreparation;

  let lu = null;
  const lire = () => lu || (lu = (async () => {
    const id = await window.mrtIdentifiant();
    if (!id) return null;
    const [m, e] = await Promise.all([sb().from('profils').select('fc_repos').eq('id', id).maybeSingle(), sb().from('profil_entrainement').select('fc_max').eq('utilisateur', id).maybeSingle()]);
    if (m.error || e.error) throw m.error || e.error;
    return { fc_max: Number((e.data || {}).fc_max) || null, fc_repos: Number((m.data || {}).fc_repos) || null };
  })().catch(err => { console.warn('FC : lecture impossible', err); lu = null; return null; }));
  const oublier = () => { lu = null; };

  const zones = fc => (fc && fc.fc_max && fc.fc_repos && fc.fc_max > fc.fc_repos && window.mrtTempsEstimes ? window.mrtTempsEstimes.zones(fc.fc_repos, fc.fc_max) : null);
  // Le nom d'une séance de course (Endurance, Seuil…), d'où qu'elle vienne ; vide pour un autre sport ou un nom libre.
  const nomDe = s => { if (!s || s.type !== 'run') return ''; const l = P().lireLibelle(s.libelle); return l.def ? l.nom : ''; };
  const blocs = s => nomDe(s) === 'Sortie longue' && !!s.intensite && s.intensite !== 'facile'; // des blocs d'allure
  const monte = s => { const r = P().reel(s), km = Number(r.distance_km); return km > 0 && Number(r.denivele_m) / km > MONTEE; };
  const plage = z => z.de + ' à ' + z.a + ' bpm';

  // (72, 73) Séance à faire : la case et sa précision, d'après le nom.
  function visee(s, fc) {
    const z = zones(fc), nom = nomDe(s);
    if (!z || !nom || s.faite) return null;
    if (nom === 'Décrassage') return { titre: 'FC à viser', valeur: z[0].a + ' bpm au plus', note: '' };
    if (nom === 'Seuil') return { titre: 'FC au seuil', valeur: plage(z[3]), note: 'Elle monte en trois minutes environ : ne force pas au début d\'un bloc.' };
    if (!FACILES.includes(nom)) return null; // Fractionné, Côtes : finis avant que le cœur ait suivi
    return { titre: blocs(s) ? 'FC hors blocs' : 'FC à viser', valeur: plage(z[1]), note: monte(s) ? 'En montée, jusqu\'à ' + z[2].a + ' bpm ; au-delà, marche.' : '' };
  }
  // (75) Séance facile faite, avec une FC moyenne : dans sa zone, au-dessus ou en dessous, à 3 bpm près ; en montée, le haut de Z3 sert de limite.
  function bilan(s, fc) {
    const z = zones(fc), nom = nomDe(s), moy = Number(s && s.fc_moyenne);
    if (!z || !s.faite || !(moy > 0) || !FACILES.includes(nom) || blocs(s)) return null;
    const lent = nom === 'Décrassage', haut = !lent && monte(s), zone = lent ? z[0].a + ' bpm au plus' : plage(z[1]) + (haut ? ', ' + z[2].a + ' en montée' : '');
    const resultat = moy > (lent ? z[0].a : haut ? z[2].a : z[1].a) + MARGE ? 'au-dessus' : !lent && moy < z[1].de - MARGE ? 'en dessous' : 'dans la zone';
    return { zone, resultat, texte: resultat === 'au-dessus' ? 'Au-dessus de ta zone (' + zone + ') : la prochaine fois, ralentis un peu.'
      : resultat === 'en dessous' ? 'En dessous de ta zone (' + zone + ') : une séance très tranquille.' : 'Dans ta zone' + (haut ? ', montées comprises' : '') + ' (' + zone + ').' };
  }
  function pourSeance(s, fc) {
    const b = bilan(s, fc), v = b ? null : visee(Object.assign({}, P().reel(s), { faite: false }), fc);
    return b ? { zone_visee: b.zone, resultat: b.resultat } : v ? { zone_visee: v.valeur + (v.titre === 'FC au seuil' ? ', pendant les blocs' : v.titre === 'FC hors blocs' ? ', hors blocs' : '') } : null;
  }

  const pourCourse = fc => { const z = zones(fc); return z && z.map(x => x.z + ' ' + x.nom + ' : ' + plage(x)); };

  // ----- L'invitation (74) : un jour, puis rien pendant 30 jours ; trois jours en tout. Retenu sur l'appareil, par compte. -----
  const CLE = 'mrt-fc-invite', JOURS = 3, PAUSE = 30;
  function invite(id) {
    let tout = {};
    try { tout = JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { /* jamais vue */ }
    const vus = Array.isArray(tout[id]) ? tout[id] : [], auj = P().iso(new Date()), dernier = vus[vus.length - 1];
    if (dernier === auj) return true;
    if (vus.length >= JOURS || (dernier && P().addDays(dernier, PAUSE) > auj)) return false;
    try { localStorage.setItem(CLE, JSON.stringify(Object.assign(tout, { [id]: vus.concat(auj) }))); } catch (e) { return false; } // sans mémoire, elle reviendrait chaque jour
    return true;
  }
  const manque = fc => ['fc_max', 'fc_repos'].filter(k => !fc[k]);
  // Mon profil, chargé pour elle si la page ne l'a pas (Mon calendrier).
  const profil = () => (window.mrtProfil ? Promise.resolve() : new Promise((ok, ko) => {
    const x = document.createElement('script');
    x.src = ICI.replace(/fc-seance\.js/, 'profil.js'); x.onload = ok; x.onerror = () => ko(new Error('profil.js illisible'));
    document.head.appendChild(x);
  }));
  // « Renseigner » : la ou les questions qui manquent, par-dessus la séance ; fin() à la fermeture.
  async function renseigner(ctx, fc, fin) {
    await profil();
    const etat = { id: await window.mrtIdentifiant(), mesures: { fc_repos: fc.fc_repos } }, cles = manque(fc);
    await window.mrtProfil.lireEntrainement(etat);
    window.mrtProfil.feuille(Object.assign({ etat, dessus: true, surFermer: e => {
      // Ce que la page a déjà lu suit, sans la redessiner.
      const m = (e.entrainement || {}).fc_max, r = (e.mesures || {}).fc_repos;
      if (ctx.profil && m) ctx.profil.fc_max = m;
      if (ctx.mesures && r) ctx.mesures.fc_repos = r;
      fin();
    } }, cles.length > 1 ? { suite: cles } : { question: cles[0] }));
  }

  // La fenêtre d'une séance, déjà à l'écran : la case s'ajoute aux chiffres (.cal-lire-chiffres), la phrase vient dessous.
  async function montrer(corps, ctx, s) {
    if (!corps || !s || ctx.lectureSeule || !nomDe(s)) return;
    const fc = await lire();
    if (!fc || !corps.isConnected) return;
    corps.querySelectorAll('.cal-fc-case, .cal-fc').forEach(x => x.remove());
    const v = visee(s, fc), b = bilan(s, fc), inviter = !v && !s.faite && FACILES.includes(nomDe(s)) && manque(fc).length > 0 && invite(await window.mrtIdentifiant());
    let dl = corps.querySelector('.cal-lire-chiffres');
    if (v) {
      if (!dl) { dl = document.createElement('dl'); dl.className = 'cal-lire-chiffres'; corps.prepend(dl); }
      dl.insertAdjacentHTML('beforeend', '<div class="cal-fc-case"><dt>' + v.titre + '</dt><dd>' + v.valeur + '</dd></div>');
    }
    const phrase = v ? v.note : b ? b.texte : inviter ? 'Ta montre peut te dire si tu cours assez doucement. Il manque juste ' + manque(fc).map(k => MANQUE[k]).join(' et ') + '.' : '';
    if (!phrase) return;
    const p = document.createElement('div');
    p.className = 'cal-fc';
    p.innerHTML = '<p>' + phrase + '</p>' + (inviter ? '<button type="button" class="mrt-lien">Renseigner</button>' : '');
    if (dl) dl.after(p); else corps.prepend(p);
    const lien = p.querySelector('button');
    if (lien) lien.addEventListener('click', async () => {
      lien.disabled = true;
      try { await renseigner(ctx, fc, () => montrer(corps, ctx, s)); } catch (e) { console.warn(e); }
      lien.disabled = false;
    });
  }

  window.mrtFC = { lire, oublier, visee, bilan, pourSeance, pourCourse, montrer };
})();
