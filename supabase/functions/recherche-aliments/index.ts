// ===== Relais de recherche d'aliments (Supabase Edge Function « recherche-aliments ») =====
//
// docs/module-nutrition-specification.md, § 4.6. Le téléphone ne peut pas interroger directement le moteur de recherche
// d'Open Food Facts (search.openfoodfacts.org n'autorise pas les appels venant d'un autre site) ; l'ancien moteur
// (cgi/search.pl) est souvent saturé. Ce relais interroge le nouveau moteur, puis l'ancien en cas d'échec, et rend
// au plus huit produits, valeurs pour 100 g. Le moteur ne complète pas un mot commencé (« yaourt na » cherche « na »,
// qui ramène des marques « NA ») : on ne garde que les produits dont le nom ou la marque contient tous les mots tapés,
// même commencés ; s'il en reste moins de trois, on recommence sans le dernier mot.
// Unité du produit (nutrition, § 4.6) : lue dans serving_size (texte) et serving_quantity (grammes), sans rien inventer
// (« 1 bar (40 g) » : barre, 40 g ; « 42 g (2 barres) » : barre, 21 g ; « 110g » : portion, 110 g) ; sinon aucune.
//   POST { q: 'riz basmati' }  →  { produits: [{ nom, marque, kcal, proteines, glucides, lipides, portionG, unite }], source }
//   unite : { nom, g } ou null
// Réservé aux utilisateurs connectés (vérification du jeton par Supabase, réglage par défaut). Aucune donnée rangée.
// Écrit en JavaScript (valide en TypeScript) : le banc d'essai le rejoue aussi dans Node.

const ENTETES = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json'
};
// Open Food Facts demande un nom d'application et un contact dans chaque appel.
const AGENT = 'MyRunTools/1.0 (contact@myruntools.fr)';
const CHAMPS = 'code,product_name,product_name_fr,brands,nutriments,serving_quantity,serving_size';

const arrondi = x => Math.round(x * 10) / 10;

// Noms d'unités d'Open Food Facts (souvent en anglais) → le mot français ; un mot inconnu reste tel que lu.
export const TRADUCTIONS = {
  bar: 'barre', slice: 'tranche', piece: 'pièce', serving: 'portion', portion: 'portion', cookie: 'biscuit', biscuit: 'biscuit',
  can: 'boîte', box: 'boîte', bottle: 'bouteille', glass: 'verre', cup: 'tasse', jar: 'pot', pot: 'pot', pack: 'paquet', packet: 'paquet',
  bag: 'sachet', sachet: 'sachet', egg: 'œuf', tablespoon: 'c. à soupe', tbsp: 'c. à soupe', teaspoon: 'c. à café', tsp: 'c. à café'
};
const PAS_UN_MOT = new Set(['g', 'gr', 'gramme', 'gram', 'kg', 'ml', 'cl', 'l', 'oz', 'environ', 'about', 'soit', 'approx']);
const singulier = m => (m.length > 3 && /s$/.test(m) && !/ss$/.test(m) ? m.slice(0, -1) : m);
const nomUnite = m => { const x = singulier(m.toLowerCase()); return TRADUCTIONS[x] || x; };

// serving_size (texte) et serving_quantity (grammes) → { nom, g } ou null.
//   « 1 mot (N g) », « N g (1 mot) » : mot, N g ; « N g (k mots) », « k mots (N g) », k entier de 2 à 12 : mot, N ÷ k g ;
//   un poids sans mot reconnu (« 110g », « 1 serving (100 g) » : portion) : « portion », N g ; en millilitres, ou sans
//   poids de 5 à 1 000 g : aucune unité.
export function unite(serving_size, serving_quantity) {
  const q = Number(serving_quantity), t = String(serving_size || '').toLowerCase().replace(/,/g, '.').trim();
  if (!t || !(q >= 5 && q <= 1000) || /\b\d+(\.\d+)?\s*(ml|cl|l)\b/.test(t)) return null;
  const MOT = '([a-zà-ÿœ]+)';
  if (/^\d+\s*\/\s*\d/.test(t)) return null; // une fraction (« 1/2 barre ») : pas d'unité
  let m = t.match(new RegExp('^\\d+(?:\\.\\d+)?\\s*(?:g|gr|gramme|grammes|gram|grams)\\b\\s*\\(\\s*(?:(\\d+(?:\\.\\d+)?)\\s*)?' + MOT));  // N g (k mots)
  let k = 1, mot = null;
  if (m && !PAS_UN_MOT.has(m[2])) { k = m[1] ? Number(m[1]) : 1; mot = m[2]; }
  else {
    m = t.match(new RegExp('^(?:(\\d+(?:\\.\\d+)?)\\s*)?' + MOT + '\\s*\\('));                                              // k mots (N g)
    if (m && !PAS_UN_MOT.has(m[2])) { k = m[1] ? Number(m[1]) : 1; mot = m[2]; }
  }
  if (!mot) return { nom: 'portion', g: arrondi(q) };
  if (!Number.isInteger(k) || k < 1 || k > 12) return null;
  const nom = nomUnite(mot), g = arrondi(q / k);
  return g >= 0.5 && nom.length <= 30 ? { nom, g } : null;
}

// Un produit d'Open Food Facts → un résultat ; null s'il n'a pas de nom ou pas de calories plausibles.
export function produit(p) {
  const n = p.nutriments || {};
  const nom = String(p.product_name_fr || p.product_name || '').trim();
  const kcal = n['energy-kcal_100g'] != null ? Number(n['energy-kcal_100g']) : n.energy_100g != null ? Number(n.energy_100g) / 4.184 : NaN;
  const marques = Array.isArray(p.brands) ? p.brands : String(p.brands || '').split(',');
  const marque = String(marques[0] || '').trim();
  const v = k => (Number.isFinite(Number(n[k])) ? arrondi(Number(n[k])) : 0);
  const sq = Number(p.serving_quantity);
  if (!nom || !Number.isFinite(kcal) || kcal < 0 || kcal > 1000) return null;
  return { nom, marque, kcal: arrondi(kcal), proteines: v('proteins_100g'), glucides: v('carbohydrates_100g'), lipides: v('fat_100g'),
    portionG: sq >= 5 && sq <= 1000 ? Math.round(sq) : 100, unite: unite(p.serving_size, p.serving_quantity) };
}

// Mots utiles, sans accent ni pluriel (« Œufs » → « oeuf ») ; les petits mots (au, de, la…) ne comptent pas.
const VIDES = new Set(['a', 'au', 'aux', 'de', 'des', 'du', 'd', 'en', 'et', 'la', 'le', 'les', 'l', 'un', 'une', 'avec']);
export const mots = t => String(t).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .split(/[^a-z0-9]+/).filter(m => m && !VIDES.has(m)).map(m => (m.length > 3 ? m.replace(/[sx]$/, '') : m));
// Chaque mot tapé commence un mot du nom ou de la marque.
export const correspond = (r, q) => { const n = mots(r.nom + ' ' + r.marque); return mots(q).every(m => n.some(x => x.startsWith(m))); };

// Huit produits au plus, sans doublon (même nom, même marque), qui répondent à la recherche q.
export function produits(liste, q) {
  const vus = new Set(), sortie = [];
  for (const p of liste || []) {
    const r = produit(p);
    if (!r || (q && !correspond(r, q))) continue;
    const cle = (r.nom + '|' + r.marque).toLowerCase();
    if (vus.has(cle)) continue;
    vus.add(cle); sortie.push(r);
    if (sortie.length === 8) break;
  }
  return sortie;
}

async function nouveauMoteur(envoye, q, f) {
  const u = new URL('https://search.openfoodfacts.org/search');
  u.search = new URLSearchParams({ q: envoye, langs: 'fr', page_size: '60', fields: CHAMPS }).toString();
  const r = await f(u.toString(), { headers: { 'User-Agent': AGENT } });
  if (!r.ok) throw new Error('search.openfoodfacts.org : ' + r.status);
  return produits((await r.json()).hits, q);
}
// Ce qui est tapé ; s'il reste moins de trois produits, sans le dernier mot (sans doute commencé).
async function chercherNouveau(q, f) {
  const premiers = await nouveauMoteur(q, q, f);
  const m = q.trim().split(/\s+/);
  if (premiers.length >= 3 || m.length < 2) return premiers;
  const seconds = await nouveauMoteur(m.slice(0, -1).join(' '), q, f);
  return seconds.length > premiers.length ? seconds : premiers;
}

async function ancienMoteur(q, f) {
  const u = new URL('https://world.openfoodfacts.org/cgi/search.pl');
  u.search = new URLSearchParams({ search_terms: q, search_simple: '1', action: 'process', json: '1', page_size: '24', sort_by: 'unique_scans_n', lc: 'fr', cc: 'fr', fields: CHAMPS }).toString();
  const r = await f(u.toString(), { headers: { 'User-Agent': AGENT } });
  if (!r.ok) throw new Error('world.openfoodfacts.org : ' + r.status);
  return produits((await r.json()).products, q);
}

// La requête d'un téléphone → la réponse. f : la fonction fetch (remplaçable pour les essais).
export async function repondre(req, f = fetch) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: ENTETES });
  // Nom de la fonction, joint à chaque réponse : le site signale une fonction collée sous le mauvais nom (session.js).
  const json = (statut, corps) => new Response(JSON.stringify(Object.assign({ fonction: 'recherche-aliments' }, corps)), { status: statut, headers: ENTETES });
  if (req.method !== 'POST') return json(405, { erreur: 'POST attendu' });
  let q = '';
  try { q = String((await req.json()).q || '').trim(); } catch (e) { /* corps illisible */ }
  if (q.length < 2 || q.length > 100) return json(400, { erreur: 'Recherche de 2 à 100 caractères' });
  try { return json(200, { produits: await chercherNouveau(q, f), source: 'search' }); } catch (e) { console.warn(String(e)); }
  try { return json(200, { produits: await ancienMoteur(q, f), source: 'cgi' }); } catch (e) { console.warn(String(e)); }
  return json(503, { erreur: 'Open Food Facts indisponible' });
}

// Dans Supabase (Deno) : le service. Ailleurs (banc d'essai, Node) : seulement les fonctions exportées.
if (typeof Deno !== 'undefined') Deno.serve(req => repondre(req));
