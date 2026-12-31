// ===== Nutrition : la page (besoin du jour, ajout d'un aliment, journal) et le bloc d'En un coup d'œil =====
//
// docs/module-nutrition-specification.md, § 4 et 4.7. À charger après besoin.js et preparation.js (profil.js
// en plus pour la page : profil incomplet, la feuille de Mon profil).
//   renderNutrition(el, { profil, id, courses, semaines, seances })   la page
//   renderNutritionAccueil(el, { profil, id, courses, semaines, lectureSeule })   le bloc d'En un coup d'œil
// Données, dans Supabase : `aliments` (favoris, récents), `repas_lignes` (le journal, jour par jour) ; le sport vient des
// séances du Calendrier. Recherche : les aliments de l'utilisateur (pendant la frappe), puis Open Food Facts (valeurs pour
// 100 g) par le relais Supabase « recherche-aliments ».
(function () {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const decaler = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  // 2 117 : espace insécable comme séparateur de milliers.
  const n0 = x => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const plage = r => n0(r[0]) + '–' + n0(r[1]);
  const virgule = x => String(x).replace('.', ',');
  const arrondi = x => Math.round(x * 10) / 10;
  const nombre = t => parseFloat(String(t == null ? '' : t).trim().replace(',', '.'));
  const ERREUR = 'Enregistrement impossible pour l\'instant.';
  const titreJour = s => window.mrtFormat.date(s, { semaine: true, annee: false }); // « mar. 20 oct. » : la date courte commune (design, § 1, Formats)
  // Tolérance autour du besoin en calories : la jauge est « dans la cible » de 100 à 110 % du besoin.
  const TOLERANCE_KCAL = 1.1;
  const OFF = 'https://world.openfoodfacts.org/cgi/search.pl';

  const REPAS = [['petit_dej', 'Petit-déj'], ['midi', 'Midi'], ['encas', 'Encas'], ['soir', 'Soir']];
  const NOM_REPAS = Object.fromEntries(REPAS);
  const repasDe = d => { const h = d.getHours(); return h < 10 ? 'petit_dej' : h < 15 ? 'midi' : h < 18 ? 'encas' : 'soir'; };
  // Un aliment donné pour 100 g se dose en grammes ; les autres en portions.
  const enGrammes = a => a.portion === '100 g';
  // Unités d'un aliment donné pour 100 g (§ 4.6) : { nom, g }, six au plus ; le gramme est toujours là.
  const unitesDe = a => (a && enGrammes(a) && Array.isArray(a.unites) ? a.unites : []);
  const uniteDe = (a, nom) => unitesDe(a).find(u => u.nom === nom) || null;
  // Poids de référence proposés en pastilles (spécification § 4.6) : source USDA FoodData Central (SR Legacy), partie comestible,
  // pièce moyenne ; rangés avec l'aliment seulement quand l'utilisateur en ajoute une quantité. Mots du nom sans accent ni pluriel.
  const POIDS_REFERENCE = [
    [['kiwi'], [['pièce', 69]]], [['banane'], [['pièce', 118]]], [['pomme'], [['pièce', 182]]], [['pomme', 'terre'], [['pièce', 213]]], [['orange'], [['pièce', 131]]],
    [['poire'], [['pièce', 178]]], [['clementine'], [['pièce', 74]]], [['abricot'], [['pièce', 35]]], [['tomate'], [['pièce', 123]]], [['carotte'], [['pièce', 61]]],
    [['courgette'], [['pièce', 196]]], [['oignon'], [['pièce', 110]]], [['oeuf'], [['pièce', 50]]], [['sucre'], [['c. à café', 4.2]]],
    [['huile', 'olive'], [['c. à café', 4.5], ['c. à soupe', 13.5]]], [['miel'], [['c. à soupe', 21]]], [['beurre'], [['c. à soupe', 14.2]]], [['sel'], [['c. à café', 6], ['c. à soupe', 18]]]];
  // Préparations et produits transformés : pas de poids de pièce (« jus d'orange », « compote de pomme »…).
  const SANS_REFERENCE = ['jus', 'compote', 'confiture', 'puree', 'sauce', 'soupe', 'chips', 'frite', 'biscuit', 'gateau', 'yaourt', 'glace', 'boisson', 'sirop', 'tarte', 'cake', 'salade', 'pate'];
  // Les poids proposés pour un aliment : la référence dont tous les mots sont dans son nom (la plus précise gagne).
  function referencesPour(a) {
    const n = mots(a.nom.split(' · ')[0]);
    if (n.some(m => SANS_REFERENCE.includes(m))) return [];
    let meilleure = null;
    for (const r of POIDS_REFERENCE) if (r[0].every(m => n.includes(m)) && (!meilleure || r[0].length > meilleure[0].length)) meilleure = r;
    return meilleure ? meilleure[1].map(u => ({ nom: u[0], g: u[1] })) : [];
  }
  // « 2 pièces » : le pluriel ajoute « s » sauf après s, x, z ; « c. à café » et « c. à soupe » restent tels quels.
  const nomPluriel = (nom, n) => (n > 1 && !/[sxz]$/.test(nom) && !/^c\. à /.test(nom) ? nom + 's' : nom);

  function uuid() {
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  // ----- Phase d'un jour -----
  // Phase de Nutrition, celle qui règle le calcul : Entraînement ; de J-3 à J-2 avant la prochaine course confirmée,
  // Carbo-loading ; J-1, Veille de course (part des glucides). La phase du plan ne change rien au calcul : elle n'est pas affichée.
  function phaseDuJour(ctx, jour) {
    const B = window.mrtBesoin;
    const prochaine = (ctx.courses || []).filter(c => c.statut === 'confirmee' && c.etat === 'a_venir' && c.date && !c.date_approx && c.date > jour)
      .sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    const jours = prochaine ? Math.round((parse(prochaine.date) - parse(jour)) / 86400000) : null;
    const c = B.phaseDuJour(jours), calc = c === 'carbo' || c === 'veille' ? c : 'train';
    return { calc, libelle: B.PHASES[calc].libelle };
  }


  // ----- Lectures et écritures -----
  const sb = () => window.mrtSupabase;
  // Le journal du jour : les lignes de repas. Le sport vient des séances du Calendrier (les « autres sports » saisis ici sont devenus des séances : évolution 053).
  async function lireJour(id, jour) {
    const l = await sb().from('repas_lignes').select('*').eq('utilisateur', id).eq('date', jour);
    if (l.error) throw l.error;
    return { lignes: l.data || [], sports: [] };
  }
  async function lireAliments(id) {
    const { data, error } = await sb().from('aliments').select('*').eq('utilisateur', id);
    if (error) throw error;
    return data || [];
  }
  // VMA pour la vitesse d'une course sans distance : celle de Mon profil (rangée avec le niveau, `profil_entrainement`).
  async function lireVma(id, profil) {
    try { const { data } = await sb().from('profil_entrainement').select('vma').eq('utilisateur', id).maybeSingle(); return data && Number(data.vma) > 0 ? Number(data.vma) : null; }
    catch (e) { return null; }
  }
  // L'activité qui compte dans le besoin d'un jour : les séances du Calendrier, saisies depuis Nutrition ou le Calendrier
  // (le sport se saisit à un seul endroit : une séance).
  function activiteDuJour(autres, seances, jour, aujourdhui, vma) {
    const B = window.mrtBesoin;
    return B.seancesQuiComptent(seances, jour, aujourdhui).map(x => B.activiteSeance(x, vma)).filter(Boolean).concat(autres);
  }
  // Une ligne du journal (valeurs figées), puis le dernier usage de l'aliment (il remonte dans Récents).
  async function ajouterLigne(aliment, jour, repas, quantite, saisie) {
    const ligne = { id: uuid(), date: jour, repas, aliment: aliment.id, nom: aliment.nom, quantite: Math.round(quantite * 100) / 100,
      kcal: arrondi(quantite * aliment.kcal), proteines: arrondi(quantite * aliment.proteines), glucides: arrondi(quantite * aliment.glucides), lipides: arrondi(quantite * aliment.lipides) };
    if (saisie) { ligne.saisie_quantite = saisie.quantite; ligne.saisie_unite = saisie.unite; } // ce qui a été saisi (évolution 061)
    const r1 = await sb().from('repas_lignes').insert(ligne);
    if (r1.error) throw r1.error;
    const quand = new Date().toISOString();
    const r2 = await sb().from('aliments').update({ dernier_usage: quand }).eq('id', aliment.id);
    if (r2.error) console.warn('Nutrition : dernier usage non rangé', r2.error);
    else aliment.dernier_usage = quand;
    return ligne;
  }
  const recentsDe = aliments => aliments.filter(a => a.dernier_usage).sort((x, y) => (x.dernier_usage < y.dernier_usage ? 1 : -1));
  const favorisDe = aliments => aliments.filter(a => a.favori).sort((x, y) => x.nom.localeCompare(y.nom, 'fr'));
  const total = (lignes, c) => lignes.reduce((t, l) => t + Number(l[c] || 0), 0);

  // ----- Recherche -----
  // Dans les aliments de l'utilisateur : chaque mot utile de la recherche commence un mot du nom, sans accent ni pluriel
  // (« oeufs au plat » trouve « Œuf au plat »).
  const VIDES = new Set(['a', 'au', 'aux', 'de', 'des', 'du', 'd', 'en', 'et', 'la', 'le', 'les', 'l', 'un', 'une', 'avec']);
  const mots = t => String(t).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split(/[^a-z0-9]+/).filter(m => m && !VIDES.has(m)).map(m => (m.length > 3 ? m.replace(/[sx]$/, '') : m));
  function chercherChezMoi(aliments, texte) {
    const q = mots(texte);
    if (!q.length) return [];
    return aliments.filter(a => { const n = mots(a.nom); return q.every(m => n.some(x => x.startsWith(m))); })
      .sort((x, y) => (y.dernier_usage || '').localeCompare(x.dernier_usage || '')).slice(0, 6);
  }
  // Produits d'Open Food Facts, valeurs pour 100 g, par le relais Supabase « recherche-aliments »
  // (supabase/functions/recherche-aliments) ; s'il ne répond pas, l'ancien moteur d'Open Food Facts, directement, avec un
  // nouvel essai. Les recherches déjà faites sont gardées pendant la visite (sessionStorage).
  // Clé liée à la version du site : une nouvelle mise en ligne (relais ou filtre changés) efface les recherches gardées.
  const versionSite = () => { const m = document.querySelector('meta[name="site-version"]'); return m ? m.content : ''; };
  const CLE_RECHERCHES = 'mrt-nutri-recherches-' + versionSite();
  const memoire = () => { try { return JSON.parse(sessionStorage.getItem(CLE_RECHERCHES)) || {}; } catch (e) { return {}; } };
  // Les recherches gardées par une version précédente du site sont retirées.
  try { Object.keys(sessionStorage).filter(k => k.startsWith('mrt-nutri-recherches') && k !== CLE_RECHERCHES).forEach(k => sessionStorage.removeItem(k)); } catch (e) { /* stockage indisponible */ }
  function retenir(q, produits) {
    try {
      const m = memoire(); delete m[q]; m[q] = produits;
      const cles = Object.keys(m); while (cles.length > 30) delete m[cles.shift()];
      sessionStorage.setItem(CLE_RECHERCHES, JSON.stringify(m));
    } catch (e) { /* stockage indisponible */ }
  }
  // Chaque mot tapé, même commencé, commence un mot du nom ou de la marque (« yaourt na » : « Yaourt nature », pas la marque « NA »).
  const repond = (r, q) => { const n = mots(r.nom + ' ' + r.marque); return mots(q).every(m => n.some(x => x.startsWith(m))); };
  // L'unité d'un produit (même règle que le relais, supabase/functions/recherche-aliments) : { nom, g } ou null.
  const TRADUCTIONS = { bar: 'barre', slice: 'tranche', piece: 'pièce', serving: 'portion', portion: 'portion', cookie: 'biscuit', biscuit: 'biscuit', can: 'boîte', box: 'boîte',
    bottle: 'bouteille', glass: 'verre', cup: 'tasse', jar: 'pot', pot: 'pot', pack: 'paquet', packet: 'paquet', bag: 'sachet', sachet: 'sachet', egg: 'œuf',
    tablespoon: 'c. à soupe', tbsp: 'c. à soupe', teaspoon: 'c. à café', tsp: 'c. à café' };
  const PAS_UN_MOT = ['g', 'gr', 'gramme', 'gram', 'kg', 'ml', 'cl', 'l', 'oz', 'environ', 'about', 'soit', 'approx'];
  function uniteOff(texte, quantite) {
    const q = Number(quantite), t = String(texte || '').toLowerCase().replace(/,/g, '.').trim(), MOT = '([a-zà-ÿœ]+)';
    if (/^\d+\s*\/\s*\d/.test(t)) return null; // une fraction (« 1/2 barre ») : pas d'unité
    if (!t || !(q >= 5 && q <= 1000) || /\b\d+(\.\d+)?\s*(ml|cl|l)\b/.test(t)) return null;
    let k = 1, mot = null, m = t.match(new RegExp('^\\d+(?:\\.\\d+)?\\s*(?:g|gr|gramme|grammes|gram|grams)\\b\\s*\\(\\s*(?:(\\d+(?:\\.\\d+)?)\\s*)?' + MOT));
    if (!(m && !PAS_UN_MOT.includes(m[2]))) m = t.match(new RegExp('^(?:(\\d+(?:\\.\\d+)?)\\s*)?' + MOT + '\\s*\\('));
    if (m && !PAS_UN_MOT.includes(m[2])) { k = m[1] ? Number(m[1]) : 1; mot = m[2]; }
    if (!mot) return { nom: 'portion', g: arrondi(q) };
    if (!Number.isInteger(k) || k < 1 || k > 12) return null;
    const x = mot.length > 3 && /s$/.test(mot) && !/ss$/.test(mot) ? mot.slice(0, -1) : mot, nom = TRADUCTIONS[x] || x, g = arrondi(q / k);
    return g >= 0.5 && nom.length <= 30 ? { nom, g } : null;
  }
  function normaliser(liste, q) {
    const vus = new Set(), sortie = [];
    for (const p of liste || []) {
      const n = p.nutriments || {}, nom = String(p.product_name_fr || p.product_name || '').trim();
      const kcal = n['energy-kcal_100g'] != null ? Number(n['energy-kcal_100g']) : n.energy_100g != null ? Number(n.energy_100g) / 4.184 : NaN;
      const marque = String((Array.isArray(p.brands) ? p.brands : String(p.brands || '').split(','))[0] || '').trim();
      const v = k => (Number.isFinite(Number(n[k])) ? arrondi(Number(n[k])) : 0), sq = Number(p.serving_quantity);
      const cle = (nom + '|' + marque).toLowerCase();
      if (!nom || !Number.isFinite(kcal) || kcal < 0 || kcal > 1000 || vus.has(cle)) continue;
      const r = { nom, marque };
      if (q && !repond(r, q)) continue;
      vus.add(cle);
      sortie.push({ nom, marque, kcal: arrondi(kcal), proteines: v('proteins_100g'), glucides: v('carbohydrates_100g'), lipides: v('fat_100g'), portionG: sq >= 5 && sq <= 1000 ? Math.round(sq) : 100, unite: uniteOff(p.serving_size, p.serving_quantity) });
      if (sortie.length === 8) break;
    }
    return sortie;
  }
  async function ancienMoteur(texte) {
    const q = new URLSearchParams({ search_terms: texte, search_simple: '1', action: 'process', json: '1', page_size: '20', sort_by: 'unique_scans_n', lc: 'fr', cc: 'fr',
      fields: 'code,product_name,product_name_fr,brands,nutriments,serving_quantity,serving_size' });
    for (let essai = 0; essai < 2; essai++) {
      if (essai) await new Promise(r => setTimeout(r, 800));
      try {
        const r = await fetch(OFF + '?' + q.toString());
        if (r.ok) return normaliser((await r.json()).products, texte);
      } catch (err) { /* refusé ou saturé : nouvel essai */ }
    }
    throw new Error('Open Food Facts saturé');
  }
  // Pendant la frappe, seul le relais est interrogé (l'ancien moteur limite les recherches) ; s'il ne répond pas, la
  // frappe ne cherche plus que dans mes aliments, et les produits attendent la validation (Entrée ou « Chercher »).
  let relaisOk = true;
  async function chercherProduits(texte, enFrappe) {
    const cle = texte.toLowerCase();
    const garde = memoire()[cle];
    if (garde) return garde;
    let produits = null;
    try {
      const { data, error } = await sb().functions.invoke('recherche-aliments', { body: { q: texte } });
      if (!error && data && Array.isArray(data.produits)) { produits = data.produits; relaisOk = true; }
      else if (error) { console.warn('Nutrition : relais de recherche indisponible', error); relaisOk = false; }
    } catch (err) { console.warn('Nutrition : relais de recherche indisponible', err); relaisOk = false; }
    if (!produits && enFrappe) throw new Error('relais indisponible pendant la frappe');
    if (!produits) produits = await ancienMoteur(texte);
    if (produits.length) retenir(cle, produits); // une recherche vide n'est pas gardée : elle sera refaite
    return produits;
  }

  // ----- Séances du Calendrier : la durée, quand le libellé la donne clairement (« 45 min », « 1 h 30 », « 1h ») -----
  // 1 → « 1 h », 1,5 → « 1 h 30 », 0,5 → « 30 min ».
  function duree(h) { const m = Math.round(h * 60), hh = Math.floor(m / 60), mm = m % 60; return hh ? hh + ' h' + (mm ? ' ' + pad(mm) : '') : mm + ' min'; }


  // Pictos des cases Activité et Repas : dessinés en trait fin, comme les icônes du site.
  const picto = d => '<svg class="nu-tuile-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // Séance : un chronomètre, neutre (course, vélo, renforcement…), au lieu d'un haltère qui ne disait que le renforcement.
  const PICTO_SEANCE = picto('M12 6.5a7 7 0 1 1 0 14a7 7 0 1 1 0-14M12 13.5V10M9.8 3h4.4M12 3v3.5M18 7l1.3-1.3');
  const PICTO_ASSIETTE = picto('M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15M2.5 4v6.5M1.5 4v3.5h2V4M2.5 10.5v9.5M21.5 4c-1.4 1.4-1.6 4.5-1.6 6.5h1.6v9.5');

  // ----- Jauges en anneau -----
  // Sous le minimum : « Reste … » ; entre le minimum et le maximum : « Dans la cible » ; au-delà : « Dépassé de … ».
  const R = 42, C = 2 * Math.PI * R;
  const arc = (a, b) => 'stroke-dasharray="' + (Math.max(0, b - a) * C).toFixed(2) + ' ' + C.toFixed(2) + '" transform="rotate(' + (a * 360).toFixed(2) + ' 50 50)"';
  // besoin : la fourchette écrite sous l'anneau ; null : rien (calories).
  function jauge(cle, nom, mange, min, max, unite, besoin) {
    const echelle = max * 1.15, f = x => Math.max(0, Math.min(1, x / echelle));
    const etat = mange < min ? 'sous' : mange <= max ? 'cible' : 'alerte';
    const u = unite === 'kcal' ? ' kcal' : ' g';
    const reste = etat === 'sous' ? 'Reste ' + n0(min - mange) + u : etat === 'cible' ? 'Dans la cible' : 'Dépassé de ' + n0(mange - max) + u;
    return '<div class="nu-jauge" data-jauge="' + cle + '" data-etat="' + etat + '"><p class="nu-jauge-nom">' + nom + '</p>' +
      '<div class="nu-anneau" role="img" aria-label="' + nom + ' : ' + n0(mange) + u + '"><svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<circle class="nu-anneau-fond" cx="50" cy="50" r="' + R + '"/>' +
      '<circle class="nu-anneau-zone" cx="50" cy="50" r="' + R + '" ' + arc(f(min), f(max)) + '/>' +
      (mange > 0 ? '<circle class="nu-anneau-rempli" cx="50" cy="50" r="' + R + '" ' + arc(0, f(mange)) + '/>' : '') + '</svg>' +
      '<span class="nu-anneau-v">' + n0(mange) + (unite === 'kcal' ? '' : ' g') + '</span></div>' +
      '<p class="nu-jauge-reste">' + reste + '</p>' + (besoin == null ? '' : '<p class="nu-jauge-besoin">Besoin ' + besoin + u + '</p>') + '</div>';
  }

  // ===================== La page =====================
  window.renderNutrition = async function (el, ctx) {
    const B = window.mrtBesoin;
    const aujourdhui = iso(new Date());
    const redessiner = profil => renderNutrition(el, Object.assign({}, ctx, { profil }));
    // Profil incomplet (audit, lot 3) : ce qui manque, en une phrase, et « Compléter mon profil », qui ouvre la feuille commune de
    // Mon profil sur la première question qui manque (les mêmes questions partout) ; la page se redessine à la fermeture.
    const manque = B.manquants(ctx.profil, aujourdhui);
    if (manque.length) {
      const NOMS = { sexe: 'ton sexe', naissance: 'ta date de naissance', poids: 'ton poids', taille: 'ta taille', activite: 'ton activité hors sport' };
      const noms = manque.map(k => NOMS[k]), liste = noms.length > 1 ? noms.slice(0, -1).join(', ') + ' et ' + noms[noms.length - 1] : noms[0];
      el.innerHTML = window.mrtVide('Pour calculer ton besoin, il manque ' + esc(liste) + '.', '<button type="button" class="mrt-btn is-principal" data-act="completer">Compléter mon profil</button>');
      let mesures = ctx.profil;
      el.querySelector('[data-act="completer"]').addEventListener('click', () => window.mrtProfil.feuille({
        etat: { id: ctx.id, mesures, courses: ctx.courses }, suite: manque, surMaj: e => { mesures = e.mesures; }, surFermer: e => redessiner(e.mesures || mesures) }));
      return;
    }
    const S = { jour: aujourdhui, aliments: [], lignes: [], sports: [], source: null, choix: null, edition: null, repas: repasDe(new Date()), msg: '',
      erreurLecture: false, recherche: { texte: '', etat: null, mes: [], resultats: [] } };
    try {
      const [aliments, j, vma] = await Promise.all([lireAliments(ctx.id), lireJour(ctx.id, S.jour), lireVma(ctx.id, ctx.profil)]);
      S.aliments = aliments; S.lignes = j.lignes; S.sports = j.sports; S.vma = vma;
    } catch (err) { console.warn('Nutrition : lecture impossible', err); S.erreurLecture = true; }
    S.source = S.aliments.some(x => x.dernier_usage) ? 'recents' : S.aliments.some(x => x.favori) ? 'favoris' : 'libre';

    S.seances = (ctx.seances || []).slice();
    const sportsDuJour = () => activiteDuJour(S.sports, S.seances, S.jour, aujourdhui, S.vma);
    const besoin = () => B.calculer(ctx.profil, { date: S.jour, sports: sportsDuJour(), phase: phaseDuJour(ctx, S.jour).calc });
    const trouver = id => S.aliments.find(a => a.id === id);
    const choisi = () => S.choix && (S.choix.aliment || trouver(S.choix.id));
    // Séances du jour (sans les propositions de l'IA en attente) ; un jour passé, une séance non faite ne compte pas.
    const seancesDuJour = () => S.seances.filter(x => x.date === S.jour && x.etat !== 'proposee');
    const compte = x => S.jour >= aujourdhui || x.faite;
    const P = window.mrtPreparation;
    const texteSeance = x => [x.libelle, P.TYPES[x.type], x.duree_s ? window.mrtFormat.duree(x.duree_s) : '', x.distance_km ? virgule(Number(x.distance_km)) + ' km' : ''].filter(Boolean).filter((v, i, t) => t.indexOf(v) === i).join(' · ');
    // La fenêtre de séance du Calendrier, ouverte depuis Nutrition ; après un enregistrement, les séances sont relues.
    const calendrier = { get seances() { return S.seances; }, courses: ctx.courses, semaines: ctx.semaines, id: ctx.id, actualiser: async () => {
      try { S.seances = (await window.mrtLirePlan(ctx.id)).seances; } catch (err) { console.warn('Nutrition : séances illisibles', err); }
      chiffres(); dessinerJournal();
    } };

    // ----- Carte du besoin : le jour, le besoin, la phase, le profil du calcul, les jauges, puis Activité et Repas -----
    function htmlProfil() {
      const p = ctx.profil, act = (B.ACTIVITES[p.activite].libelle || '').split(' · ')[0].toLowerCase();
      return [p.sexe === 'femme' ? 'F' : 'H', virgule(Number(p.poids)) + ' kg', p.taille + ' cm', act].join(' · ');
    }

    // Choix du jour : barre de la page, hors cadre (design.md, § 1) : il change tous les blocs.
    function htmlJour() {
      const estAuj = S.jour === aujourdhui;
      // « » » à droite de « › », un autre jour que le jour même ; une cale de même taille à gauche garde le jour centré.
      const AUJ = '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5L8 8l-4.5 4.5M8.5 3.5L13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      return '<span class="nu-jour-cale" aria-hidden="true"></span><button type="button" class="mrt-rond" data-act="veille" aria-label="Jour précédent">' + mrtIcone.gauche + '</button>' +
        '<h2 class="nu-jour-t">' + titreJour(S.jour) + '</h2>' +
        '<button type="button" class="mrt-rond" data-act="lendemain" aria-label="Jour suivant"' + (estAuj ? ' disabled' : '') + '>' + mrtIcone.droite + '</button>' +
        (estAuj ? '<span class="nu-jour-cale" aria-hidden="true"></span>' : '<button type="button" class="mrt-rond" data-act="aujourdhui" aria-label="Aujourd\'hui" title="Aujourd\'hui">' + AUJ + '</button>');
    }
    function htmlBesoin() {
      return '<p class="nu-kcal"><span class="nu-kcal-val"></span> kcal</p><p class="nu-phase"></p><p class="nu-sport" hidden></p>' +
        '<p class="nu-calcule"><button type="button" class="mrt-lien nu-profil-l" data-act="profil">Calculé pour ' + esc(htmlProfil()) + mrtIcone.droite + '</button></p>' +
        '<div class="nu-anneaux"></div>' +
        '<div class="nu-tuiles"><button type="button" class="nu-tuile mrt-btn is-principal" data-act="ajout-repas" title="Ajouter un repas">' + mrtIcone.plus + '<span class="nu-tuile-l">Repas</span>' + PICTO_ASSIETTE + '</button>' +
        '<button type="button" class="nu-tuile mrt-btn" data-act="activite" title="Ajouter une séance">' + mrtIcone.plus + '<span class="nu-tuile-l">Séance</span>' + PICTO_SEANCE + '</button></div>';
    }
    function htmlJauges(r) {
      return jauge('kcal', 'Calories', total(S.lignes, 'kcal'), r.kcal, r.kcal * TOLERANCE_KCAL, 'kcal', null) + // le besoin est au-dessus, en grand
        jauge('p', 'Protéines', total(S.lignes, 'proteines'), r.proteines[0], r.proteines[1], 'g', plage(r.proteines)) +
        jauge('g', 'Glucides', total(S.lignes, 'glucides'), r.glucides[0], r.glucides[1], 'g', plage(r.glucides)) +
        jauge('l', 'Lipides', total(S.lignes, 'lipides'), r.lipides[0], r.lipides[1], 'g', plage(r.lipides));
    }
    // ----- Carte 2 : ajouter un aliment -----
    const detail = a => esc(a.nom) + (a.portion && !enGrammes(a) ? ' · ' + esc(a.portion) : '');
    const kcalDe = a => n0(a.kcal) + ' kcal' + (enGrammes(a) ? ' / 100 g' : '');
    const boutonAliment = a => '<button type="button" class="nu-aliment" data-act="choisir" data-id="' + a.id + '"' + (S.choix && S.choix.id === a.id ? ' aria-pressed="true"' : '') + '>' +
      '<span>' + detail(a) + '</span><span class="nu-aliment-k">' + kcalDe(a) + '</span></button>';
    function htmlMes() {
      const m = S.recherche.mes;
      return m.length ? '<p class="nu-sous-t">Mes aliments</p><div class="nu-liste">' + m.map(boutonAliment).join('') + '</div>' : '';
    }
    function htmlProduits() {
      const R0 = S.recherche;
      if (R0.etat === 'cours') return window.mrtPatience('Recherche…', 'bloc');
      if (R0.etat === 'erreur') return '<p class="nu-vide">Open Food Facts est saturé, réessaie dans un instant.</p>';
      if (R0.etat === 'ok' && !R0.resultats.length) return R0.mes.length ? '' : '<p class="nu-vide">Aucun résultat.</p>';
      if (R0.etat !== 'ok') return '';
      return (R0.mes.length ? '<p class="nu-sous-t">Produits</p>' : '') + '<div class="nu-liste nu-off">' + R0.resultats.map((p, i) => '<button type="button" class="nu-aliment" data-act="resultat" data-i="' + i + '">' +
        '<span>' + esc(p.nom) + (p.marque ? ' <span class="nu-marque">· ' + esc(p.marque) + '</span>' : '') + '</span><span class="nu-aliment-k">' + n0(p.kcal) + ' kcal / 100 g</span></button>').join('') + '</div>';
    }
    function htmlRecherche() {
      return '<form class="nu-recherche" role="search"><input class="mrt-champ" type="search" name="q" placeholder="Rechercher un aliment…" aria-label="Rechercher un aliment" value="' + esc(S.recherche.texte) + '" autocomplete="off" enterkeyhint="search">' +
        '<button type="submit" class="mrt-btn">Chercher</button></form><div class="nu-resultats"><div class="nu-mes">' + htmlMes() + '</div><div class="nu-produits">' + htmlProduits() + '</div></div>';
    }
    // Unités proposées en pastilles (52) : celles de l'aliment, puis les poids de référence qu'il n'a pas encore (rangés à l'ajout).
    const unitesProposees = a => {
      const us = unitesDe(a);
      return enGrammes(a) ? us.concat(referencesPour(a).filter(r => !us.some(x => x.nom.toLowerCase() === r.nom.toLowerCase())).map(r => Object.assign({ ref: true }, r))) : [];
    };
    const uniteChoisie = (a, nom) => (nom ? unitesProposees(a).find(u => u.nom === nom) || null : null);
    // Grammes d'une quantité saisie dans l'unité `unite` (null : le gramme).
    const grammesDe = (a, q0, unite) => { const u = uniteChoisie(a, unite); return u ? q0 * u.g : q0; };
    // Calories et macros d'une quantité saisie, comme elles seront figées à l'ajout.
    function apercu(a, q0, unite) {
      if (!(q0 > 0)) return null;
      const k = enGrammes(a) ? grammesDe(a, q0, unite) / 100 : q0, v = c => Math.round((Number(a[c]) || 0) * k);
      return { kcal: v('kcal'), p: v('proteines'), g: v('glucides'), l: v('lipides') };
    }
    const texteAjouter = x => 'Ajouter' + (x ? ' · ' + n0(x.kcal) + ' kcal' : '');
    function majApercu() {
      const a = choisi(), z = zoneAjout(), b = z && z.querySelector('.nu-ajouter');
      if (a && b) b.textContent = texteAjouter(apercu(a, lireQuantite(), S.choix.unite));
    }
    // Étape 2 (spécification § 4.8) : le nom (55), la quantité (15), l'équivalence (56), l'unité (52, 53), le repas (58), Ajouter (16).
    // Pendant la création ou la modification d'une unité (57), le reste est estompé et inactif.
    function htmlChoix() {
      const a = choisi();
      if (!a) return '';
      const E = S.edition, u = uniteChoisie(a, S.choix.unite), off = E ? ' disabled' : '', estompe = E ? ' nu-estompe' : '';
      const pastille = (nom, texte) => '<button type="button" class="mrt-pastille" data-act="unite" data-u="' + esc(nom) + '" aria-pressed="' + ((S.choix.unite || '') === nom) + '">' + esc(texte) + '</button>';
      const unites = enGrammes(a) ? pastille('', 'g') + unitesProposees(a).map(y => pastille(y.nom, y.nom)).join('') +
        '<button type="button" class="mrt-rond nu-unite-plus" data-act="unite-creer" aria-label="Ajouter une unité" title="Ajouter une unité">' + mrtIcone.plus + '</button>' : pastille('', 'portion');
      return '<div class="nu-choix"><div class="nu-choix-tete"><p class="nu-choix-nom">' + detail(a) + '</p>' +
        '<button type="button" class="mrt-rond nu-fav" data-act="favori" aria-pressed="' + !!a.favori + '" aria-label="Favori" title="Favori"' + off + '>' + (a.favori ? '★' : '☆') + '</button></div>' +
        '<div class="nu-dose' + estompe + '"><div class="nu-quantite"><button type="button" class="mrt-rond" data-act="moins" aria-label="Moins"' + off + '>' + mrtIcone.moins + '</button>' +
        '<input class="mrt-champ nu-qte" name="quantite" type="text" inputmode="decimal" aria-label="Quantité" value="' + virgule(S.choix.quantite) + '"' + off + '>' +
        '<button type="button" class="mrt-rond" data-act="plus" aria-label="Plus"' + off + '>' + mrtIcone.plus + '</button></div>' +
        (u && !E ? '<p class="nu-equiv"><span>1 ' + esc(u.nom) + ' = ' + virgule(u.g) + ' g</span><button type="button" class="mrt-rond" data-act="unite-modifier" aria-label="Modifier l\'unité" title="Modifier l\'unité">' + mrtIcone.crayon + '</button></p>' : '') +
        '</div>' + (E ? htmlEdition(a) : '<div class="nu-unites">' + unites + '</div>') +
        '<div class="nu-repas-choix' + estompe + '">' + REPAS.map(r => '<button type="button" class="mrt-pastille" data-act="repas" data-repas="' + r[0] + '" aria-pressed="' + (S.repas === r[0]) + '"' + off + '>' + r[1] + '</button>').join('') + '</div>' +
        '</div>' +
        '<div class="mc-pied"><p class="nu-msg" role="alert">' + esc(S.msg) + '</p><button type="button" class="mrt-btn is-principal nu-ajouter" data-act="ajouter"' + off + '>' + texteAjouter(apercu(a, S.choix.quantite, S.choix.unite)) + '</button></div>';
    }
    // Créer ou modifier une unité, en ligne (57) : nom, poids en grammes, ✓, ✕ ; « Supprimer l'unité » pour une unité rangée.
    function htmlEdition(a) {
      const u = S.edition.mode === 'modifier' ? uniteChoisie(a, S.edition.nom) : null;
      return '<form class="nu-unite-form" novalidate>' +
        '<input class="mrt-champ nu-unite-nom" name="nom" maxlength="30" placeholder="pièce, c. à soupe…" aria-label="Nom de l\'unité" autocomplete="off" value="' + (u ? esc(u.nom) : '') + '">' +
        '<input class="mrt-champ nu-unite-g" name="poids" type="text" inputmode="decimal" placeholder="g" aria-label="Poids en grammes" autocomplete="off" value="' + (u ? virgule(u.g) : '') + '">' +
        '<button type="submit" class="mrt-rond nu-unite-ok" aria-label="Enregistrer l\'unité" title="Enregistrer l\'unité">' + mrtIcone.valide + '</button>' +
        '<button type="button" class="mrt-rond" data-act="unite-annuler" aria-label="Annuler" title="Annuler">' + mrtIcone.fermer + '</button></form>' +
        (u && !u.ref ? '<button type="button" class="mrt-lien is-danger nu-unite-suppr" data-act="unite-suppr">Supprimer l\'unité</button>' : '');
    }
    function htmlAjout() {
      // Étape 2 : l'aliment choisi (quantité, favori, repas, Ajouter) ; « ‹ » ramène à l'étape 1.
      if (choisi()) return htmlChoix();
      const sources = [['recents', 'Récents'], ['favoris', 'Favoris'], ['libre', mrtIcone.plus + 'Aliment libre']]; // « + » dessiné (audit, lot 2c)
      let corps = '';
      if (S.source === 'libre') {
        corps = '<form class="nu-libre" id="nu-libre" novalidate>' +
          '<div class="nu-champ"><label class="pf-libelle" for="nu-libre-nom">Nom</label><div class="nu-nom-fav"><input class="mrt-champ" id="nu-libre-nom" name="nom" maxlength="100" autocomplete="off">' +
          '<label class="mrt-rond nu-fav nu-favori-case" title="Favori"><input type="checkbox" name="favori" class="mrt-sr" aria-label="Favori"><span class="nu-etoile-v" aria-hidden="true">☆</span><span class="nu-etoile-p" aria-hidden="true">★</span></label></div></div>' +
          '<div class="nu-champ"><span class="pf-libelle">Valeurs pour</span><input type="hidden" name="pour" value="portion"><div class="nu-pour">' +
          '<button type="button" class="mrt-pastille" data-act="pour" data-pour="portion" aria-pressed="true">1 portion</button>' +
          '<button type="button" class="mrt-pastille" data-act="pour" data-pour="100g" aria-pressed="false">100 g</button></div></div>' +
          '<label class="nu-champ nu-bloc-portion"><span class="pf-libelle">Portion</span><input class="mrt-champ" name="portion" maxlength="50" placeholder="1 pièce, 100 g…" autocomplete="off"></label>' +
          '<div class="nu-grille nu-bloc-cent" hidden><label class="nu-champ"><span class="pf-libelle">Unité (facultatif)</span><input class="mrt-champ" name="unite_nom" maxlength="30" placeholder="pièce, c. à café…" autocomplete="off"></label>' +
          '<label class="nu-champ"><span class="pf-libelle">Poids de l\'unité (g)</span><input class="mrt-champ" name="unite_poids" type="text" inputmode="decimal" autocomplete="off"></label></div>' +
          '<div class="nu-grille">' + [['kcal', 'Calories (kcal)'], ['proteines', 'Protéines (g)'], ['glucides', 'Glucides (g)'], ['lipides', 'Lipides (g)']].map(c =>
            '<label class="nu-champ"><span class="pf-libelle">' + c[1] + '</span><input class="mrt-champ" name="' + c[0] + '" type="text" inputmode="decimal" autocomplete="off"></label>').join('') + '</div>' +
          '</form>';
      } else {
        const liste = S.source === 'favoris' ? favorisDe(S.aliments) : recentsDe(S.aliments).slice(0, 8);
        corps = liste.length ? '<div class="nu-liste">' + liste.map(boutonAliment).join('') + '</div>'
          : '<p class="nu-vide">' + (S.source === 'favoris' ? 'Aucun favori.' : 'Aucun aliment récent.') + '</p>';
      }
      const msg = '<p class="nu-msg" role="alert">' + esc(S.msg) + '</p>';
      return htmlRecherche() +
        '<div class="nu-sources">' + sources.map(s => '<button type="button" class="mrt-pastille" data-act="source" data-source="' + s[0] + '" aria-pressed="' + (S.source === s[0]) + '">' + s[1] + '</button>').join('') + '</div>' +
        '<div class="nu-source">' + corps + '</div>' +
        (S.source === 'libre' ? '<div class="mc-pied">' + msg + '<button type="submit" form="nu-libre" class="mrt-btn is-principal">Ajouter l\'aliment</button></div>' : msg);
    }
    // ----- Carte 3 : journal du jour -----
    // Journal : les quatre repas, puis l'activité ; chaque ligne se touche pour la modifier ou la supprimer ; un « + » par section.
    const qteLigne = l => { if (l.saisie_unite) return virgule(Number(l.saisie_quantite)) + ' ' + esc(nomPluriel(l.saisie_unite, Number(l.saisie_quantite))); const a = trouver(l.aliment); return a && enGrammes(a) ? n0(Number(l.quantite) * 100) + ' g' : Number(l.quantite) !== 1 ? virgule(Number(l.quantite)) + ' portions' : ''; };
    function htmlJournal() {
      const tete = (nom, droite, plus) => '<p class="nu-repas-t"><span>' + nom + '</span><span class="nu-repas-d">' + droite + plus + '</span></p>';
      const plus = (act, repas, nom) => '<button type="button" class="mrt-rond is-petit" data-act="' + act + '"' + (repas ? ' data-repas="' + repas + '"' : '') + ' aria-label="Ajouter : ' + nom + '">' + mrtIcone.plus + '</button>';
      const ligne = (attrs, nom, droite) => '<li><button type="button" class="nu-ligne" ' + attrs + '><span class="nu-ligne-nom">' + nom + '</span>' + (droite ? '<span class="nu-ligne-k">' + droite + '</span>' : '') + '</button></li>';
      const repas = REPAS.map(r => {
        const ls = S.lignes.filter(l => l.repas === r[0]);
        return '<div class="nu-repas">' + tete(r[1], ls.length ? '<span>' + n0(ls.reduce((t, l) => t + Number(l.kcal), 0)) + ' kcal</span>' : '', plus('ajout-repas', r[0], r[1])) +
          (ls.length ? '<ul class="nu-lignes">' + ls.map(l => { const q = qteLigne(l); return ligne('data-act="ligne" data-id="' + l.id + '"', esc(l.nom) + (q ? ' · ' + q : ''), n0(l.kcal) + ' kcal'); }).join('') + '</ul>' : '') + '</div>';
      }).join('');
      const ss = seancesDuJour();
      const lignesSeances = ss.map(x => '<li class="nu-seance-l' + (compte(x) ? '' : ' is-non-comptee') + '"><label class="nu-faite mrt-coche"><input type="checkbox" data-faite="' + x.id + '"' + (x.faite ? ' checked' : '') + ' aria-label="Faite : ' + esc(x.libelle) + '"></label>' +
        '<button type="button" class="nu-ligne" data-act="seance" data-id="' + x.id + '"><span class="nu-ligne-nom">' + esc(texteSeance(x)) + '</span>' + (compte(x) ? '' : '<span class="nu-ligne-k">non faite</span>') + '</button></li>').join('');
      const activite = '<div class="nu-repas nu-activites">' + tete('Séances', '', plus('activite', null, 'Séance')) +
        (lignesSeances ? '<ul class="nu-lignes">' + lignesSeances + '</ul>' : '') + '</div>';
      return '<h2 class="nu-titre">Journal du jour</h2>' + (S.erreurLecture ? '<p class="nu-msg" role="alert">Lecture impossible pour l\'instant.</p>' : '') + repas + activite;
    }

    // Les cartes se redessinent chacune à leur tour : une saisie en cours (recherche) garde sa place.
    el.innerHTML = '<div class="nu-jour"></div><section class="card nu-carte nu-besoin"></section><section class="card nu-carte nu-journal"></section>';
    const carte = c => el.querySelector('.nu-' + c);
    // Feuilles « Repas » (ajouter un aliment) et « Activité » : la feuille d'une course (modale-course.css), plein écran sur
    // téléphone, la croix en haut à droite ; la page reste dessous, à jour.
    let feuille = null;
    const ZONE = { repas: 'ajout', activite: 'activite', modifier: 'modif' };
    const zoneAjout = () => (feuille && feuille.type === 'repas' ? feuille.corps : null);
    const zoneActivite = () => (feuille && feuille.type === 'activite' ? feuille.corps : null);
    function chiffres() {
      const r = besoin();
      carte('besoin').querySelector('.nu-kcal-val').textContent = n0(r.kcal);
      carte('besoin').querySelector('.nu-phase').textContent = phaseDuJour(ctx, S.jour).libelle;
      // La part du sport dans le besoin : une séance prévue aujourd'hui y est déjà, la cocher « faite » ne change donc pas le total.
      const n = sportsDuJour().length, part = carte('besoin').querySelector('.nu-sport');
      part.hidden = !(r.sport > 0);
      part.textContent = r.sport > 0 ? 'dont ' + n0(r.sport) + ' kcal pour ' + (n > 1 ? 'tes ' + n + ' séances' : 'ta séance') : '';
      carte('besoin').querySelector('.nu-anneaux').innerHTML = htmlJauges(r);
    }
    const dessinerBesoin = () => { carte('jour').innerHTML = htmlJour(); carte('besoin').innerHTML = htmlBesoin(); chiffres(); };
    // Glissement d'un écran à l'autre de la feuille (ordinateur seulement, modale-course.css).
    const glisser = sens => {
      const c = feuille && feuille.voile.querySelector('.mc-corps');
      if (!c) return;
      c.classList.remove('mc-glisse-avant', 'mc-glisse-retour'); void c.offsetWidth; c.classList.add('mc-glisse-' + sens);
      feuille.voile.querySelector('.mc-panneau').scrollTop = 0;
    };
    const barreFeuille = (titre, retour) => {
      feuille.voile.querySelector('#nu-feuille-titre').textContent = titre;
      feuille.voile.querySelector('.nu-retour').hidden = !retour;
    };
    const dessinerAjout = () => {
      const z = zoneAjout();
      if (!z) return;
      const etape = choisi() ? 2 : 1;
      if (feuille.etape && feuille.etape !== etape) glisser(etape === 2 ? 'avant' : 'retour');
      feuille.etape = etape;
      z.innerHTML = htmlAjout();
      barreFeuille('Ajouter un aliment', etape === 2);
    };
    // Feuille Activité : directement l'écran d'une séance (celui du Calendrier, dans la feuille) : « Ajouter une séance », ou la séance
    // du journal, en lecture. Pas de liste : le journal du jour montre déjà les séances ; enregistrer ou supprimer ferme la feuille.
    function ecranSeance(opts) {
      ouvrirFeuille('activite');
      if (opts.seance) feuille.voile.querySelector('.mc-panneau').setAttribute('aria-labelledby', 'cal-titre'); // elle s'ouvre en lecture : son nom fait le titre
      barreFeuille(opts.seance ? '' : 'Ajouter une séance', false);
      P.ouvrirSeance(calendrier, Object.assign({ dans: zoneActivite(), apres: () => fermerFeuille() }, opts));
    }
    const dessinerJournal = () => { carte('journal').innerHTML = htmlJournal(); };
    function tout() { dessinerBesoin(); dessinerAjout(); dessinerJournal(); }
    function ouvrirFeuille(type) {
      fermerFeuille();
      const voile = document.createElement('div');
      voile.className = 'mc-voile';
      voile.innerHTML = '<div class="mc-panneau mc-ecrans mc-etroit nu-feuille" role="dialog" aria-modal="true" aria-labelledby="nu-feuille-titre" tabindex="-1"><div class="mc-corps">' +
        '<div class="pc-barre"><button type="button" class="mrt-rond nu-retour" data-act="retour" aria-label="Retour" title="Retour" hidden>' + mrtIcone.gauche + '</button>' +
        '<button type="button" class="mrt-rond is-fermer" data-act="fermer" aria-label="Fermer" title="Fermer">' + mrtIcone.fermer + '</button></div>' +
        '<p class="fc-libelle" id="nu-feuille-titre">' + (type === 'repas' ? 'Ajouter un aliment' : type === 'activite' ? 'Ajouter une séance' : '') + '</p>' +
        '<div class="mc-ecran nu-' + ZONE[type] + '"></div></div></div>';
      document.body.appendChild(voile);
      document.documentElement.classList.add('mc-ouvert');
      feuille = { type, voile, corps: voile.querySelector('.nu-' + ZONE[type]), retour: window.mrtRetour(() => demanderFermer()) };
      brancher(voile);
      voile.addEventListener('mousedown', e => { if (e.target === voile) demanderFermer(); });
      voile.addEventListener('input', e => { if (e.target.classList.contains('nu-qte')) majApercu(); });
      if (type === 'repas') dessinerAjout();
      voile.querySelector('.mc-panneau').focus();
    }
    // Fermer sans enregistrer (croix, Échap, clic à côté) : une séance en cours de saisie (garde posée par preparation.js)
    // demande d'abord « Fermer sans enregistrer » (audit, lot 2c).
    async function demanderFermer() {
      const g = feuille && feuille.corps && feuille.corps.garde;
      if (g && g() && !(await window.mrtConfirmer(window.mrtAbandon))) return;
      fermerFeuille();
    }
    function fermerFeuille() {
      if (!feuille) return;
      feuille.voile.remove();
      feuille.retour.retirer();
      document.documentElement.classList.remove('mc-ouvert');
      feuille = null;
      S.msg = ''; S.edition = null;
      chiffres();
    }
    // Échap ferme la feuille (une seule écoute, même quand la page se redessine).
    if (window.__nuEchap) document.removeEventListener('keydown', window.__nuEchap);
    window.__nuEchap = e => { if (e.key === 'Escape' && feuille && !document.querySelector('.pf-voile, .cal-voile, .mrt-dialogue')) demanderFermer(); };
    document.addEventListener('keydown', window.__nuEchap);

    // ----- Actions -----
    const echec = (err, quoi) => { console.warn('Nutrition : ' + quoi, err); S.msg = ERREUR; dessinerAjout(); };
    const refus = m => { S.msg = m; const z = zoneAjout(), n = z && z.querySelector('.nu-msg'); if (n) n.textContent = m; };
    const lireQuantite = () => { const z = zoneAjout(), n = nombre(((z && z.querySelector('.nu-qte')) || {}).value); return Number.isFinite(n) ? n : NaN; };
    async function changerDeJour(jour) {
      if (jour > aujourdhui) return;
      fermerFeuille();
      S.jour = jour; S.choix = null; S.msg = '';
      try { const j = await lireJour(ctx.id, jour); S.lignes = j.lignes; S.sports = j.sports; S.erreurLecture = false; }
      catch (err) { console.warn('Nutrition : lecture impossible', err); S.lignes = []; S.sports = []; S.erreurLecture = true; }
      tout();
    }
    function pas(sens) {
      const a = choisi(), g = enGrammes(a) && !uniteChoisie(a, S.choix.unite), q = lireQuantite(), p = g ? 10 : 0.5;
      const base = Number.isFinite(q) ? q : S.choix.quantite;
      S.choix.quantite = Math.max(p, Math.round((base + sens * p) / p) * p);
      if (!g) S.choix.quantite = Math.round(S.choix.quantite * 10) / 10;
      dessinerAjout();
    }
    async function ajouter() {
      const a = choisi();
      if (!a) return;
      const u = uniteChoisie(a, S.choix.unite), g = enGrammes(a) && !u, q0 = lireQuantite();
      if (u) {
        if (!(q0 >= 0.1 && q0 <= 50)) return refus('La quantité doit être comprise entre 0,1 et 50 ' + nomPluriel(u.nom, 2) + '.');
        if (!(q0 * u.g >= 1 && q0 * u.g <= 5000)) return refus('Le total doit être compris entre 1 et 5 000 g.');
      } else if (!(q0 > 0 && q0 <= (g ? 5000 : 50))) return refus(g ? 'La quantité doit être comprise entre 1 et 5 000 g.' : 'La quantité doit être comprise entre 0,1 et 50 portions.');
      let al = a;
      // Un produit trouvé par la recherche devient un aliment de l'utilisateur (une seule fois) : il revient dans Récents.
      if (S.choix.aliment) {
        al = S.aliments.find(x => x.nom === a.nom && x.portion === '100 g') || null;
        if (!al) {
          al = { id: uuid(), nom: a.nom, portion: '100 g', kcal: a.kcal, proteines: a.proteines, glucides: a.glucides, lipides: a.lipides, favori: !!a.favori, dernier_usage: null };
          const us = unitesDe(a).concat(u && !uniteDe(a, u.nom) ? [{ nom: u.nom, g: u.g }] : []).slice(0, 6);
          if (us.length) al.unites = us;
          const r0 = await sb().from('aliments').insert(al);
          if (r0.error) return echec(r0.error, 'aliment non créé');
          S.aliments.push(al);
        }
      }
      // L'unité choisie que l'aliment n'a pas encore (poids de référence, unité d'un produit déjà connu) est rangée avec lui.
      if (u && !uniteDe(al, u.nom) && unitesDe(al).length < 6) {
        const liste = unitesDe(al).concat([{ nom: u.nom, g: u.g }]), r0 = await sb().from('aliments').update({ unites: liste }).eq('id', al.id);
        if (r0.error) return echec(r0.error, 'unité non rangée');
        al.unites = liste;
      }
      try { S.lignes.push(await ajouterLigne(al, S.jour, S.repas, enGrammes(a) ? (u ? q0 * u.g : q0) / 100 : q0, u ? { quantite: q0, unite: u.nom } : null)); }
      catch (err) { return echec(err, 'ajout impossible'); }
      S.choix = null; S.msg = '';
      chiffres(); dessinerAjout(); dessinerJournal();
    }
    // Ce qu'on ouvre d'office : la première unité de l'aliment (1), sinon son premier poids de référence, sinon des grammes (100) ou une portion.
    const debutChoix = a => { const u = unitesProposees(a)[0]; return u ? { unite: u.nom, quantite: 1 } : { unite: null, quantite: enGrammes(a) ? 100 : 1 }; };
    // Un aliment donné pour 100 g, sans unité : on cherche le même produit dans Open Food Facts (même nom, même marque, mêmes
    // calories à 1 kcal près) ; s'il a une portion lisible, elle devient l'unité de l'aliment (une tentative par aliment et par visite).
    const essayees = new Set();
    async function uniteDOffice(a) {
      if (!enGrammes(a) || unitesDe(a).length || essayees.has(a.id) || S.choix.aliment) return;
      essayees.add(a.id);
      let trouve = null;
      try {
        const produits = await chercherProduits(a.nom.split(' · ')[0], false);
        trouve = produits.find(p => p.unite && p.nom + (p.marque ? ' · ' + p.marque : '') === a.nom && Math.abs(p.kcal - a.kcal) <= 1);
      } catch (err) { return; }
      if (!trouve || unitesDe(a).length) return;
      const liste = [{ nom: trouve.unite.nom, g: Number(trouve.unite.g) }];
      const { error } = await sb().from('aliments').update({ unites: liste }).eq('id', a.id);
      if (error) return console.warn('Nutrition : unité d\'office non rangée', error);
      a.unites = liste;
      // L'aliment est encore ouvert, quantité d'office non touchée : il s'ouvre dans son unité.
      if (S.choix && S.choix.id === a.id && !S.edition && !S.choix.unite && zoneAjout() && lireQuantite() === S.choix.quantite) { S.choix.unite = liste[0].nom; S.choix.quantite = 1; dessinerAjout(); }
    }
    // Une unité saisie (nom, poids en g) → { unite } ou { erreur } ; `existantes` : celles de l'aliment.
    function nouvelleUnite(nom, poids, existantes) {
      nom = String(nom).trim();
      const g = nombre(poids);
      if (!nom) return { erreur: 'Écris le nom de l\'unité.' };
      if (!(g >= 0.5 && g <= 5000)) return { erreur: 'Le poids doit être compris entre 0,5 et 5 000 g.' };
      if (existantes.length >= 6) return { erreur: 'Six unités au plus.' };
      if (existantes.some(x => x.nom.toLowerCase() === nom.toLowerCase())) return { erreur: 'Cette unité existe déjà.' };
      return { unite: { nom, g: arrondi(g) } };
    }
    // Range la liste des unités de l'aliment choisi (un produit pas encore ajouté la garde en mémoire).
    async function rangerUnites(a, liste) {
      if (!S.choix.aliment) {
        const { error } = await sb().from('aliments').update({ unites: liste }).eq('id', a.id);
        if (error) return echec(error, 'unités non rangées');
      }
      a.unites = liste; S.msg = '';
      return true;
    }
    // ✓ de la ligne d'édition (57) : une unité créée est choisie (1) ; une unité modifiée garde la quantité saisie.
    async function validerUnite(form) {
      const a = choisi(), E = S.edition;
      if (!a || !E) return;
      const avant = E.mode === 'modifier' ? uniteChoisie(a, E.nom) : null, rangee = !!avant && !avant.ref;
      const r = nouvelleUnite(form.nom.value, form.poids.value, unitesDe(a).filter(x => !(rangee && x.nom === avant.nom)));
      if (r.erreur) return refus(r.erreur);
      const liste = rangee ? unitesDe(a).map(x => (x.nom === avant.nom ? r.unite : x)) : unitesDe(a).concat([r.unite]);
      if (!(await rangerUnites(a, liste))) return;
      S.edition = null; S.choix.unite = r.unite.nom;
      if (!avant) S.choix.quantite = 1;
      dessinerAjout();
    }
    async function supprimerUnite() {
      const a = choisi(), nom = S.edition && S.edition.nom, liste = unitesDe(a).filter(x => x.nom !== nom);
      if (liste.length === unitesDe(a).length || !(await rangerUnites(a, liste))) return;
      S.edition = null;
      if (S.choix.unite === nom) Object.assign(S.choix, debutChoix(a));
      dessinerAjout();
    }
    // Ouvre la ligne d'édition (57) ; la quantité saisie est gardée pour le retour.
    function editer(edition) {
      const q = lireQuantite();
      if (Number.isFinite(q)) S.choix.quantite = q;
      S.edition = edition; S.msg = '';
      dessinerAjout();
      const z = zoneAjout(), champ = z && z.querySelector('.nu-unite-form [name="' + (edition.mode === 'creer' ? 'nom' : 'poids') + '"]');
      if (champ) champ.focus();
    }
    async function creer(form) {
      const v = n => form[n].value;
      const cent = v('pour') === '100g', nom = v('nom').trim(), portion = cent ? '100 g' : v('portion').trim();
      const val = {}, plafond = { kcal: 5000, proteines: 999, glucides: 999, lipides: 999 };
      const LIB = { kcal: 'calories', proteines: 'protéines', glucides: 'glucides', lipides: 'lipides' };
      if (!nom) return refus('Écris le nom de l\'aliment.');
      if (!portion) return refus('Indique la portion (1 pièce, 100 g…).');
      for (const c of ['kcal', 'proteines', 'glucides', 'lipides']) {
        const brut = v(c).trim();
        if (c === 'kcal' && brut === '') return refus(cent ? 'Indique les calories pour 100 g.' : 'Indique les calories pour une portion.');
        const n = brut === '' ? 0 : nombre(brut);
        if (!(n >= 0 && n <= plafond[c])) return refus('Valeur impossible : ' + LIB[c] + ' (de 0 à ' + plafond[c] + ').');
        val[c] = arrondi(n);
      }
      let unites = [];
      if (cent && (v('unite_nom').trim() || v('unite_poids').trim())) {
        const u = nouvelleUnite(v('unite_nom'), v('unite_poids'), []);
        if (u.erreur) return refus(u.erreur);
        unites = [u.unite];
      }
      const aliment = Object.assign({ id: uuid(), nom, portion, favori: form.favori.checked, dernier_usage: null }, val);
      if (unites.length) aliment.unites = unites;
      const { error } = await sb().from('aliments').insert(aliment);
      if (error) return refus(ERREUR);
      S.aliments.push(aliment);
      S.choix = Object.assign({ id: aliment.id }, debutChoix(aliment)); S.source = aliment.favori ? 'favoris' : 'recents'; S.msg = '';
      dessinerAjout();
    }
    async function basculerFavori() {
      const a = choisi();
      if (!a) return;
      const q = lireQuantite();
      if (Number.isFinite(q)) S.choix.quantite = q;
      if (S.choix.aliment) { a.favori = !a.favori; return dessinerAjout(); } // rangé avec l'aliment, à l'ajout
      const { error } = await sb().from('aliments').update({ favori: !a.favori }).eq('id', a.id);
      if (error) return echec(error, 'favori non rangé');
      a.favori = !a.favori; S.msg = '';
      dessinerAjout();
    }
    const zones = () => {
      const c = zoneAjout();
      if (!c || choisi()) return; // étape 2 : la recherche attend le retour
      if (!c.querySelector('.nu-mes')) return dessinerAjout();
      c.querySelector('.nu-mes').innerHTML = htmlMes();
      c.querySelector('.nu-produits').innerHTML = htmlProduits();
    };
    // Pendant la frappe : mes aliments seulement, sans réseau ; les produits d'une recherche précédente s'effacent.
    let pause = null;
    function taper(texte) {
      const t = texte.trim();
      if (t === S.recherche.texte) return;
      S.recherche = { texte: t, etat: null, mes: t.length >= 2 ? chercherChezMoi(S.aliments, t) : [], resultats: [] };
      zones();
      clearTimeout(pause);
      if (relaisOk && t.length >= 3) pause = setTimeout(() => lancerRecherche(t, true), 500);
    }
    // enFrappe : lancée pendant la frappe ; le champ et l'aliment choisi restent en place.
    async function lancerRecherche(texte, enFrappe) {
      texte = texte.trim();
      clearTimeout(pause);
      if (texte.length < 2) return;
      S.recherche = { texte, etat: 'cours', mes: chercherChezMoi(S.aliments, texte), resultats: [] };
      if (enFrappe) zones();
      else { S.choix = null; S.msg = ''; dessinerAjout(); }
      let resultats = [], etat = 'ok';
      try { resultats = await chercherProduits(texte, enFrappe); }
      catch (err) { if (enFrappe) etat = null; else { console.warn('Nutrition : recherche impossible', err); etat = 'erreur'; } }
      if (S.recherche.texte !== texte) return;
      S.recherche.resultats = resultats; S.recherche.etat = etat;
      zones();
    }

    // ----- Fenêtre « Modifier » d'une ligne du journal (aliment ou activité) -----
    // La fenêtre de saisie du site : « Annuler » à gauche, « Enregistrer » à droite, le titre en libellé, « Supprimer »
    // seul en bas (question du site avant de supprimer).
    const POUBELLE = '<svg class="cal-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v4.5M9.2 6.5v4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    // La fenêtre d'une séance du Calendrier (preparation.js) : même taille, mêmes marges, mêmes boutons.
    // Modifier une ligne du journal : la feuille de saisie rapide (titre = la ligne, « Supprimer » en fin, « Enregistrer » collé en bas).
    function fenetreModifier(titre, corps, enregistrer, supprimer, question) {
      ouvrirFeuille('modifier');
      feuille.voile.querySelector('#nu-feuille-titre').textContent = titre;
      const z = feuille.corps;
      z.innerHTML = '<form class="cal-ecran nu-modifier" novalidate>' + corps +
        '<div class="cal-bas"><button type="button" class="mrt-btn is-danger" data-act="supprimer">' + POUBELLE + 'Supprimer</button></div>' +
        '<div class="mc-pied"><p class="cal-msg" role="alert"></p><button type="submit" class="mrt-btn is-principal">Enregistrer</button></div></form>';
      const form = z.querySelector('form'), msg = z.querySelector('.cal-msg');
      z.querySelector('[data-act="supprimer"]').addEventListener('click', async () => {
        if (!(await window.mrtConfirmer({ texte: question, action: 'Supprimer', danger: true }))) return;
        const err = await supprimer();
        if (err) msg.textContent = err; else fermerFeuille();
      });
      form.addEventListener('submit', async e => {
        e.preventDefault(); e.stopPropagation();
        const err = await enregistrer(form);
        if (err) msg.textContent = err; else fermerFeuille();
      });
      return form;
    }

    const listeRepas = choisi => '<label class="cal-champ"><span>Repas</span><select class="mrt-champ" name="repas">' + REPAS.map(r => '<option value="' + r[0] + '"' + (r[0] === choisi ? ' selected' : '') + '>' + r[1] + '</option>').join('') + '</select></label>';
    function modifierLigne(id) {
      const l = S.lignes.find(x => x.id === id);
      if (!l) return;
      const a = trouver(l.aliment), g0 = !!a && enGrammes(a), us = unitesDe(a);
      // L'unité saisie à l'origine, si l'aliment l'a encore ; sinon le gramme.
      let u = l.saisie_unite && uniteDe(a, l.saisie_unite) ? l.saisie_unite : null;
      const valeur = u ? Number(l.saisie_quantite) : g0 ? Math.round(Number(l.quantite) * 100) : Number(l.quantite);
      const etiquette = n => (u ? esc(nomPluriel(u, n)) : g0 ? 'g' : 'portions');
      const corps = '<div class="cal-champ"><span>Quantité</span><div class="nu-quantite"><button type="button" class="mrt-rond" data-q="-1" aria-label="Moins">' + mrtIcone.moins + '</button>' +
        '<span class="nu-unite"><input class="mrt-champ nu-qte" name="quantite" type="text" inputmode="decimal" aria-label="Quantité" value="' + virgule(valeur) + '"><span class="nu-u">' + etiquette(valeur) + '</span></span>' +
        '<button type="button" class="mrt-rond" data-q="1" aria-label="Plus">' + mrtIcone.plus + '</button></div>' +
        (us.length ? '<div class="nu-unites">' + [{ nom: '' }].concat(us).map(x => '<button type="button" class="mrt-pastille" data-uni="' + esc(x.nom) + '" aria-pressed="' + ((u || '') === x.nom) + '">' + esc(x.nom || 'g') + '</button>').join('') + '</div>' : '') +
        '</div>' + listeRepas(l.repas);
      const pasQ = () => (g0 && !u ? 10 : 0.5);
      const form = fenetreModifier(l.nom, corps, async f => {
        const q0 = nombre(f.quantite.value), uo = uniteDe(a, u), g = g0 && !uo;
        if (uo) {
          if (!(q0 >= 0.1 && q0 <= 50)) return 'La quantité doit être comprise entre 0,1 et 50 ' + nomPluriel(uo.nom, 2) + '.';
          if (!(q0 * uo.g >= 1 && q0 * uo.g <= 5000)) return 'Le total doit être compris entre 1 et 5 000 g.';
        } else if (!(q0 > 0 && q0 <= (g ? 5000 : 50))) return g ? 'La quantité doit être comprise entre 1 et 5 000 g.' : 'La quantité doit être comprise entre 0,1 et 50 portions.';
        const q = g0 ? (uo ? q0 * uo.g : q0) / 100 : q0, k = q / Number(l.quantite);
        // Les valeurs restent celles figées à la saisie, à la nouvelle quantité.
        const champs = { repas: f.repas.value, quantite: Math.round(q * 100) / 100, kcal: arrondi(l.kcal * k), proteines: arrondi(l.proteines * k), glucides: arrondi(l.glucides * k), lipides: arrondi(l.lipides * k),
          };
        if (uo || l.saisie_unite) { champs.saisie_quantite = uo ? q0 : null; champs.saisie_unite = uo ? uo.nom : null; } // ce qui a été saisi (évolution 061)
        const { error } = await sb().from('repas_lignes').update(champs).eq('id', l.id);
        if (error) { console.warn('Nutrition : ligne non modifiée', error); return ERREUR; }
        Object.assign(l, champs);
        chiffres(); dessinerJournal();
      }, async () => {
        const { error } = await sb().from('repas_lignes').delete().eq('id', l.id);
        if (error) { console.warn('Nutrition : suppression impossible', error); return ERREUR; }
        S.lignes = S.lignes.filter(x => x.id !== l.id);
        chiffres(); dessinerJournal();
      }, 'Supprimer cette ligne ?');
      form.addEventListener('click', e => {
        const q = e.target.closest('[data-q]'), p = e.target.closest('[data-uni]');
        if (q) { const v = nombre(form.quantite.value), base = Number.isFinite(v) ? v : valeur, st = pasQ(); form.quantite.value = virgule(Math.max(st, Math.round((base + Number(q.dataset.q) * st) / st) * st)); form.querySelector('.nu-u').innerHTML = etiquette(nombre(form.quantite.value)); }
        if (p) {
          u = p.dataset.uni || null; form.quantite.value = u ? '1' : '100';
          form.querySelectorAll('[data-uni]').forEach(x => x.setAttribute('aria-pressed', String(x === p)));
          form.querySelector('.nu-u').innerHTML = etiquette(1);
        }
      });
    }
    // ----- Branchements -----
    const clic = e => {
      const b = e.target.closest('[data-act]');
      if (!b || !e.currentTarget.contains(b) || b.disabled) return;
      const act = b.dataset.act;
      // Mon profil : la feuille commune (composants/profil.js) ; ses mesures servent au calcul.
      if (act === 'profil') window.mrtProfil.feuille({ etat: { id: ctx.id, mesures: ctx.profil, courses: ctx.courses }, surMaj: e => redessiner(e.mesures) });
      else if (act === 'fermer') demanderFermer();
      else if (act === 'retour') { S.edition = null; S.choix = null; S.msg = ''; dessinerAjout(); }
      else if (act === 'unite') {
        const nom = b.dataset.u || null;
        if (nom === (S.choix.unite || null)) return;
        S.choix.unite = nom; S.choix.quantite = nom ? 1 : enGrammes(choisi()) ? 100 : 1; S.msg = ''; dessinerAjout();
      }
      else if (act === 'unite-creer') editer({ mode: 'creer' });
      else if (act === 'unite-modifier') editer({ mode: 'modifier', nom: S.choix.unite });
      else if (act === 'unite-annuler') { S.edition = null; S.msg = ''; dessinerAjout(); }
      else if (act === 'unite-suppr') supprimerUnite();
      else if (act === 'pour') {
        const f = b.closest('form'), cent = b.dataset.pour === '100g';
        f.pour.value = b.dataset.pour;
        f.querySelectorAll('[data-act="pour"]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        f.querySelector('.nu-bloc-portion').hidden = cent; f.querySelector('.nu-bloc-cent').hidden = !cent;
      }
      else if (act === 'activite') ecranSeance({ date: S.jour, type: 'run' });
      else if (act === 'ajout-repas') { S.repas = b.dataset.repas || repasDe(new Date()); ouvrirFeuille('repas'); }
      else if (act === 'veille') changerDeJour(decaler(S.jour, -1));
      else if (act === 'lendemain') changerDeJour(decaler(S.jour, 1));
      else if (act === 'aujourdhui') changerDeJour(aujourdhui);
      else if (act === 'seance') { const x = S.seances.find(y => y.id === b.dataset.id); if (x) ecranSeance({ seance: x }); }
      else if (act === 'source') { S.source = b.dataset.source; S.msg = ''; dessinerAjout(); }
      else if (act === 'choisir') { const a = trouver(b.dataset.id); S.choix = Object.assign({ id: a.id }, debutChoix(a)); S.edition = null; S.msg = ''; dessinerAjout(); uniteDOffice(a); }
      else if (act === 'resultat') {
        const p = S.recherche.resultats[Number(b.dataset.i)];
        const un = p.unite && p.unite.nom && p.unite.g > 0 ? { nom: String(p.unite.nom), g: Number(p.unite.g) } : null;
        const aliment = { nom: p.nom + (p.marque ? ' · ' + p.marque : ''), portion: '100 g', kcal: p.kcal, proteines: p.proteines, glucides: p.glucides, lipides: p.lipides, favori: false, unites: un ? [un] : [] };
        const u0 = unitesProposees(aliment)[0]; // sa portion, sinon un poids de référence, sinon les grammes de sa portion
        S.choix = { aliment, quantite: u0 ? 1 : p.portionG, unite: u0 ? u0.nom : null };
        S.edition = null; S.msg = ''; dessinerAjout();
      }
      else if (act === 'moins') pas(-1);
      else if (act === 'plus') pas(1);
      else if (act === 'repas') { const q = lireQuantite(); if (Number.isFinite(q)) S.choix.quantite = q; S.repas = b.dataset.repas; dessinerAjout(); }
      else if (act === 'favori') basculerFavori();
      else if (act === 'ajouter') ajouter();
      else if (act === 'ligne') modifierLigne(b.dataset.id);
    };
    const soumettre = e => {
      e.preventDefault();
      if (e.target.classList.contains('nu-libre')) creer(e.target);
      else if (e.target.classList.contains('nu-recherche')) lancerRecherche(e.target.q.value);
      else if (e.target.classList.contains('nu-unite-form')) validerUnite(e.target);
    };
    // Case « faite » d'une séance : rangée dans le Calendrier.
    async function cocher(id, faite) {
      const { error } = await sb().from('seances').update({ faite }).eq('id', id);
      if (error) { console.warn('Nutrition : séance non rangée', error); dessinerJournal(); return; }
      const x = S.seances.find(y => y.id === id); if (x) x.faite = faite;
      chiffres(); dessinerJournal();
      // Cochée « faite » : la feuille « Effort et sensations », la même que dans le Calendrier.
      if (x && faite && window.mrtPreparation && window.mrtPreparation.feuilleRetour) window.mrtPreparation.feuilleRetour(calendrier, Object.assign({}, x, { faite: true }));
    }
    const changer = e => {
      if (e.target.dataset && e.target.dataset.faite) cocher(e.target.dataset.faite, e.target.checked);
    };
    const saisir = e => {
      if (e.target.closest('.nu-recherche') && e.target.name === 'q') taper(e.target.value);
    };
    function brancher(cible) { cible.onclick = clic; cible.onsubmit = soumettre; cible.onchange = changer; cible.oninput = saisir; }
    brancher(el);
    tout();
    // Saisie rapide d'En un coup d'œil : la feuille demandée s'ouvre d'emblée (une seule fois).
    if (ctx.ouvrir) { const type = ctx.ouvrir; ctx.ouvrir = null; if (type === 'activite') ecranSeance({ date: S.jour, type: 'run' }); else ouvrirFeuille(type); }
  };

  // ===================== Le bloc d'En un coup d'œil =====================
  // Le bilan du jour (calories mangées / besoin, avec une barre), puis protéines, glucides et lipides en petits anneaux
  // avec « Reste … », sur une ligne, téléphone compris.
  window.renderNutritionAccueil = async function (el, ctx) {
    const B = window.mrtBesoin;
    const vide = t => '<p class="ac-vide">' + esc(t) + '</p>';
    if (ctx.lectureSeule) { el.innerHTML = vide('Les données de nutrition ne sont pas partagées.'); return; }
    const jour = iso(new Date());
    if (B.manquants(ctx.profil, jour).length) { el.innerHTML = vide('Complète ton profil sur la page Nutrition.'); return; }
    el.innerHTML = window.mrtPatience('Chargement…', 'bloc');
    let j, seances = [], vma = null;
    try {
      const r0 = await Promise.all([lireJour(ctx.id, jour), sb().from('seances').select('*').eq('utilisateur', ctx.id).eq('date', jour), lireVma(ctx.id, ctx.profil)]);
      j = r0[0]; seances = r0[1].error ? [] : r0[1].data || []; vma = r0[2];
    } catch (err) { console.warn('Nutrition : lecture impossible', err); el.innerHTML = vide('Lecture impossible pour l\'instant.'); return; }
    const r = B.calculer(ctx.profil, { date: jour, sports: activiteDuJour(j.sports, seances, jour, jour, vma), phase: phaseDuJour(ctx, jour).calc });
    // Sous le minimum : « sous » ; dans la cible : « cible » ; au-delà du maximum : « alerte » (barre rouge).
    const etat = (v, min, max) => (v < min ? 'sous' : v <= max ? 'cible' : 'alerte');
    const barre = (v, max, e) => '<span class="nu-ac-barre"><span style="width:' + Math.min(100, v / (max * 1.15) * 100).toFixed(1) + '%"' + (e === 'alerte' ? ' class="is-alerte"' : '') + '></span></span>';
    const kcal = total(j.lignes, 'kcal'), eK = etat(kcal, r.kcal, r.kcal * TOLERANCE_KCAL);
    // Les anneaux de la page Nutrition, en plus petit : nom, anneau, « Reste … » (le besoin est sur la page).
    const anneau = (cle, nom, plageR) => jauge(cle, nom, total(j.lignes, cle === 'p' ? 'proteines' : cle === 'g' ? 'glucides' : 'lipides'), plageR[0], plageR[1], 'g', plage(plageR));
    el.innerHTML = '<p class="nu-ac-bilan" data-etat="' + eK + '"><span class="nu-ac-kcal">' + n0(kcal) + '</span> / ' + n0(r.kcal) + ' kcal</p>' + barre(kcal, r.kcal * TOLERANCE_KCAL, eK) +
      '<div class="nu-ac-anneaux">' + anneau('p', 'Protéines', r.proteines) + anneau('g', 'Glucides', r.glucides) + anneau('l', 'Lipides', r.lipides) + '</div>';
  };

  window.mrtNutrition = { phaseDuJour, chercherChezMoi, repasDe, activiteDuJour, PICTO_SEANCE, PICTO_ASSIETTE };
})();
