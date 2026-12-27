// IA simulée du banc d'essai (groupes de controles/preparation-fil.js et preparation-propose.js) : elle bâtit le bloc à partir du contexte envoyé,
// comme la vraie, et y glisse au besoin une faute vue en vrai ; relais(d, moi) la branche sur une base simulée (d.appels : les appels reçus ; d.fautes : une par appel).
const jour = (j, n) => { const d = new Date(j + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const lundiDe = j => { const d = new Date(j + 'T12:00:00Z'); return jour(j, -((d.getUTCDay() + 6) % 7)); };
const NUM = { lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6, dimanche: 0 };
const numJour = j => new Date(j + 'T12:00:00Z').getUTCDay();
const km = v => Math.round(v * 10) / 10;

// Le bloc tel qu'une IA sage le bâtirait : jours possibles, sortie longue le jour préféré, trajectoire suivie, qualité, test, renforcement.
function construire(cx) {
  const pr = cx.profil, nbRun = pr.sorties_course_par_semaine || 3, nbRenfo = pr.renforcements_par_semaine || 0;
  const jLong = NUM[String(pr.jour_sortie_longue || '').split(' ')[0]];
  const courses = new Set(cx.semaines.flatMap(w => w.jours.filter(j => j.course).map(j => j.date)));
  const seances = [];
  cx.semaines.forEach(w => {
    const t = w.trajectoire || {}, recup = j => (j.reperes || []).some(r => /récupération/.test(r));
    const libres = w.jours.filter(j => j.possible.includes('course') && !j.course && !courses.has(jour(j.date, -1)) && !(j.reperes || []).some(r => /repos/.test(r)) && !(j.seances_gardees || []).some(x => x.type === 'run'));
    const runs = libres.slice(-nbRun);
    // La course de la semaine tient lieu de sortie longue, sauf l'Objectif de la saison (sa semaine est celle de l'affûtage final).
    const avecCourse = w.jours.some(j => j.course && j.date !== (cx.objectif_de_saison || {}).date);
    const slJ = avecCourse || t.sortie_longue === 'aucune' ? null : (runs.filter(j => !recup(j)).find(j => numJour(j.date) === jLong) || runs.filter(j => !recup(j)).slice(-1)[0] || null);
    const autres = runs.filter(j => j !== slJ);
    const slKm = slJ ? (Number(t.sortie_longue_km) || 15) : 0;
    const vol = Number(t.volume_km) || 0;
    const kmAutre = !vol || t.semaine_entamee || avecCourse ? 8 : km(Math.max(5, (vol - slKm) / Math.max(1, autres.length)));
    const qualJ = (w.test || t.seances_de_qualite) ? autres.find(j => !recup(j)) : null;
    autres.forEach(j => {
      const q = j === qualJ;
      seances.push({ date: j.date, type: 'run', libelle: q ? (w.test ? w.test.seance : 'Côtes : 8 x 1 min') : 'Endurance', duree_min: Math.max(q ? 40 : 30, Math.round(kmAutre * 6.5)),
        distance_km: kmAutre, denivele_m: 0, intensite: q ? (w.test ? 'intense' : 'moderee') : 'facile' });
    });
    if (slJ) seances.push({ date: slJ.date, type: 'run', libelle: 'Sortie longue', duree_min: Number(t.sortie_longue_min) || Math.max(30, Math.round(slKm * 6.5)),
      distance_km: slKm, denivele_m: Number(t.sortie_longue_dplus_m) || 0, intensite: 'facile' });
    w.jours.filter(j => j.possible.includes('renforcement') && !j.course).slice(0, nbRenfo)
      .forEach(j => seances.push({ date: j.date, type: 'renfo', libelle: 'Renforcement : Gainage', duree_min: 30, distance_km: 0, intensite: 'facile' }));
  });
  return { recommandation: 'Bloc simulé.', seances: seances.sort((a, b) => (a.date < b.date ? -1 : 1)) };
}

// Fautes de l'essai 1, vues sur les comptes pilotes (bilan du 24 décembre 2026) ; l'essai 2 rend le bloc sage.
function fauter(r, cx, faute) {
  const s = r.seances, endu = s.find(x => x.libelle === 'Endurance') || s[0];
  const jc = cx.semaines.flatMap(w => w.jours).find(j => j.course);
  if (faute === 'course' && jc) s.push({ date: jc.date, type: 'run', libelle: 'Endurance : course préparatoire (course recopiée)', duree_min: 150, distance_km: jc.course[0].distance_km || 20, denivele_m: 0, intensite: 'facile' });
  else if (faute === 'passe' && jour(cx.aujourd_hui, -1) >= cx.bloc.debut) s.push(Object.assign({}, endu, { date: jour(cx.aujourd_hui, -1) }));
  else if (faute === 'pris') { const jp = cx.semaines.flatMap(w => w.jours).find(j => (j.seances_gardees || []).some(x => x.type === 'run')); if (jp) s.push(Object.assign({}, endu, { date: jp.date })); }
  else if (faute === 'allege') { const ja = cx.semaines.flatMap(w => w.jours).filter(j => (j.reperes || []).some(r => /allégé/.test(r))).map(j => j.date); const x = s.find(y => y.type === 'run' && ja.includes(y.date)); if (x) Object.assign(x, { libelle: 'Seuil : 3 x 10 min', duree_min: 55, intensite: 'moderee' }); }
  else if (faute === 'jourlong') { const w = cx.semaines.find(z => z.trajectoire && z.trajectoire.volume_km && !z.jours.some(j => j.course || j.reperes)); const sl = w && s.find(y => y.libelle === 'Sortie longue' && y.date >= w.jours[0].date && y.date <= w.jours[6].date);
    const autre = sl && s.filter(y => y.type === 'run' && y !== sl && y.date >= w.jours[0].date && y.date <= w.jours[6].date).sort((a, b) => (a.date < b.date ? -1 : 1))[0]; if (autre) { const d = sl.date; sl.date = autre.date; autre.date = d; } }
  else if (faute === 'annee') s.forEach(x => { if (x.libelle === 'Sortie longue') x.date = '2012' + x.date.slice(4); });
  else if (faute === 'volume' || faute === 'volume-bas') s.filter(x => x.libelle === 'Endurance').forEach(x => { x.distance_km = km(x.distance_km * (faute === 'volume' ? 1.5 : 0.6)); x.duree_min = Math.round(x.distance_km * 6.5); });
  else if (faute === 'longue' || faute === 'longue-bas') s.filter(x => x.libelle === 'Sortie longue').forEach(x => { x.distance_km = km(x.distance_km * (faute === 'longue' ? 1.4 : 0.6)); x.duree_min = Math.round(x.distance_km * 6.5); x.denivele_m = 0; });
  else s.push(Object.assign({}, endu)); // 'doublon', et le repli des autres : deux séances le même jour
  return r;
}

// Base simulée : le relais range chaque appel dans « propositions » (statut « brute »), comme la vraie fonction, à l'heure de la visite.
function relais(d, moi) {
  d.appels = []; d.horloge = '2026-10-20T08:00:00.000Z';
  return corps => {
    if (corps.mode === 'analyse') return { status: 200, body: { analyse: 'Séance bien menée.', adapter: false } };
    d.appels.push(corps);
    const n = d.appels.length, faute = (d.fautes || [])[(n - 1) % ((d.fautes || []).length || 1)] || null;
    if (corps.essai === 1 && faute === 'coupee') return { status: 502, body: { message: 'Réponse coupée' } };
    let r = construire(corps.contexte);
    if (faute && (corps.essai === 1 || faute === 'deux')) r = fauter(r, corps.contexte, faute === 'deux' ? 'course' : faute);
    const id = 'prop-' + n, cree = new Date(Date.parse(d.horloge) + n * 1000).toISOString();
    d.propositions.push({ id, utilisateur: moi, cree, bloc: corps.bloc, essai: corps.essai, statut: 'brute', motif: corps.motif || 'proposer', reponse: JSON.parse(JSON.stringify(r)) });
    return Object.assign({ status: 200, body: { id, reponse: r } }, d.attente && n === d.attente.appel ? { attente: d.attente.ms } : d.lent ? { attente: d.lent } : {});
  };
}

module.exports = { jour, relais };
