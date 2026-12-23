// ===== Palmarès : les courses courues, triables et filtrables =====
//
// Composant partagé, en prototype. renderPalmares(élément, config) dessine le
// tableau décrit par docs/module-palmares-specification.md, partie consultation :
// tri en touchant l'en-tête d'une colonne, panneau de filtres repliable,
// regroupement par type, colonnes facultatives (bouton « + ») et records 🥇
// calculés. L'édition viendra avec la base de données.
//
// config.races : une course = { date: 'AAAA-MM-JJ', course, type, sub } avec,
//   quand on les connaît : dist (km), dplus (m), time (temps réalisé, 'h:mm:ss'
//   ou 'mm:ss'), pace (allure, 'm:ss'), speed (vitesse, km/h), rank, rankCat,
//   rankSex (places aux classements général, catégorie, sexe) avec leurs
//   effectifs facultatifs rankTotal, rankCatTotal, rankSexTotal, et les données
//   montre wDist, wDplus, wTime, wPace, wSpeed, hr ; dnf: true pour une course
//   non terminée (« DNF » dans Temps, hors records, en fin de tri).
//   Allure et vitesse : si une seule est donnée, l'autre est calculée.
// config.feminin : true pour une coureuse (première place « 1re »).
//   type et sub viennent de la liste de référence ci-dessous.
(function () {
  // Liste de référence des types et sous-catégories, commune à l'application.
  const TYPES = {
    'Course sur route': ['5 km', '10 km', '20 km', 'Semi-marathon', 'Marathon', 'Ultra-marathon', '100 km', 'Course en heure'],
    'Trail': ['Trail découverte', 'Trail court', 'Trail long', 'Ultra-trail'],
    'Marche': ['Marche découverte', 'Marche longue', 'Marche ultra'],
    'Fast hiking': ['Ultra-randonnée', 'Randonnée rapide'],
    'Triathlon': ['Triathlon XS', 'Triathlon S', 'Triathlon M', 'Triathlon L', 'Ironman 70.3', 'Triathlon XL', 'Ironman']
  };
  // Formats à distance fixe : les seuls qui ont un record (donnees.js, commun avec les courses passées de Ma saison).
  const RECORD_SUBS = window.mrtFormatsRecord;
  // Téléphone (audit n° 2, lot 5) : la date, le nom avec sa distance dessous, le temps avec son allure ; le reste à droite.
  const TEL = window.matchMedia('(max-width: 600px)');
  const nfDist = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
  // Les choix des filtres suivent l'ordre de la liste, pas l'alphabet.
  const CHOICE_ORDER = Object.keys(TYPES).concat(...Object.values(TYPES));

  const COLUMNS = [
    { key: 'date', label: 'Date', kind: 'date' },
    { key: 'course', label: 'Course', kind: 'text' },
    { key: 'type', label: 'Type', kind: 'choice' },
    { key: 'sub', label: 'Format', kind: 'choice' },
    { key: 'dist', label: 'Distance', kind: 'number', fmt: 'km' },
    { key: 'dplus', label: 'D+', kind: 'number', fmt: 'm' },
    { key: 'time', label: 'Temps', kind: 'duration', fmt: 'time' },
    { key: 'pace', label: 'Allure moyenne', kind: 'duration', fmt: 'pace' },
    { key: 'speed', label: 'Vitesse', kind: 'number', fmt: 'kmh', optional: true },
    { key: 'rank', label: 'Classement', kind: 'number', fmt: 'rank', optional: true },
    { key: 'rankCat', label: 'Classement catégorie', kind: 'number', fmt: 'rank', optional: true },
    { key: 'rankSex', label: 'Classement sexe', kind: 'number', fmt: 'rank', optional: true },
    { key: 'wDist', label: 'Distance montre', kind: 'number', fmt: 'km', optional: true },
    { key: 'wDplus', label: 'D+ montre', kind: 'number', fmt: 'm', optional: true },
    { key: 'wTime', label: 'Temps montre', kind: 'duration', fmt: 'time', optional: true },
    { key: 'wPace', label: 'Allure moyenne montre', kind: 'duration', fmt: 'pace', optional: true },
    { key: 'wSpeed', label: 'Vitesse montre', kind: 'number', fmt: 'kmh', optional: true },
    { key: 'hr', label: 'FC moyenne', kind: 'number', fmt: 'bpm', optional: true }
  ];
  // Colonnes toujours affichées : pas de case pour les masquer.
  const FIXED = new Set(['date', 'course']);
  // Paires allure / vitesse : quand une seule est saisie, l'autre est calculée.
  const PACE_SPEED = [['pace', 'speed'], ['wPace', 'wSpeed']];
  // Ordre de tri au premier appui sur un en-tête ; le second appui l'inverse.
  const FIRST_DIR = { date: 'desc', text: 'asc', choice: 'asc', number: 'asc', duration: 'asc' };
  const UNIT = { km: 'km', m: 'm', bpm: 'bpm', kmh: 'km/h', rank: 'place' };
  const HINT = { time: '00:00:00', pace: 'ex. 5:30' };
  // Pas d'entonnoir parmi les emojis : on le dessine, comme les flèches, plus
  // lisibles en icônes qu'en caractères.
  // Boutons ronds (regroupement, ajout) et crayon : icônes dessinées, dans les nuances des flèches de tri.
  // Réduire un panneau (filtres, colonnes) : un chevron vers le haut, le panneau se replie au-dessus du tableau.
  const REDUIRE = '<svg class="pv2-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const LAYERS = '<svg class="pv2-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2l6 3-6 3-6-3z M2 8l6 3 6-3 M2 11l6 3 6-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const PLUS = '<svg class="pv2-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  // Filtres : trois traits de plus en plus courts, l'usage courant.
  const COLONNES = '<svg class="pv2-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.5h11v9h-11z M6.2 3.5v9 M9.8 3.5v9" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const FILTRE = '<svg class="pv2-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5h11M4.75 8h6.5M7 11.5h2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  // Chevron des titres repliables et flèches de tri : les éléments communs (en-tete.js et en-tete.css).
  const CHEVRON = window.mrtIcone.chevron;
  const SORT_ICON = window.mrtIcone.tri;
  const pad = n => String(n).padStart(2, '0');
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fold = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  // Alphabétique sans majuscules ni accents ; les nombres par valeur (5 km avant 10 km).
  const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });
  const nf1 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

  // Durées en secondes. Données : '1:59:39', '49:18', '5:30'. Au filtre d'une allure, on
  // accepte aussi 49'18 ; au filtre d'un temps : hh:mm:ss seulement (en-tete.js).
  function parseDuration(str) {
    const s = String(str == null ? '' : str).trim().toLowerCase().replace(/\s+/g, '');
    if (!s) return null;
    let m = s.match(/^(\d+)h(?:(\d{1,2})(?:['m:]?(\d{1,2})["s]?)?)?$/);
    if (m) return +m[1] * 3600 + +(m[2] || 0) * 60 + +(m[3] || 0);
    m = s.match(/^(\d+)[:'](\d{1,2})(?:[:'](\d{1,2}))?"?$/);
    if (m) return m[3] !== undefined ? +m[1] * 3600 + +m[2] * 60 + +m[3] : +m[1] * 60 + +m[2];
    m = s.match(/^(\d+)(?:min|mn|')?$/);
    if (m) return +m[1] * 60;
    return null;
  }
  const parseNumber = str => {
    const s = String(str == null ? '' : str).trim().replace(',', '.');
    return s === '' || isNaN(s) ? null : Number(s);
  };

  // Temps et dates : les formats communs (en-tete.js).
  const fmtTime = sec => window.mrtFormat.duree(sec);
  const fmtDate = iso => window.mrtFormat.date(iso);
  function fmtCell(col, val, r) {
    if (val == null) return col.key === 'time' && r && r.dnf ? 'DNF' : '<span class="muted">—</span>';
    const out = fmtValue(col, val, r);
    return r && r.calc.has(col.key) ? '<em title="calculée">' + out + '</em>' : out;
  }
  // Première place : « 1re » pour une coureuse (config.feminin), « 1er » sinon.
  let firstPlace = '1er';
  function fmtValue(col, val, r) {
    switch (col.fmt || col.kind) {
      case 'date': return fmtDate(val);
      case 'km': return nf1.format(val) + ' km';
      case 'm': return nf0.format(val) + ' m';
      case 'bpm': return nf0.format(val) + ' bpm';
      case 'kmh': return nf1.format(val) + ' km/h';
      case 'rank': {
        const of = r && r.totals[col.key];
        return (val === 1 ? firstPlace : nf0.format(val) + 'e') + (of != null ? ' / ' + nf0.format(of) : '');
      }
      case 'time': return fmtTime(val);
      case 'pace': return window.mrtFormat.allure(val);
      default: return esc(val);
    }
  }

  // Valeurs comparables : texte, nombre, secondes ; date 'AAAA-MM-JJ' (comparable
  // comme du texte). Une valeur absente vaut null.
  function prepare(race) {
    const v = {};
    COLUMNS.forEach(c => {
      const raw = race[c.key];
      if (raw == null || raw === '') { v[c.key] = null; return; }
      v[c.key] = c.kind === 'duration' ? parseDuration(raw) : c.kind === 'number' ? Number(raw) : String(raw);
      if (v[c.key] == null || (typeof v[c.key] === 'number' && isNaN(v[c.key]))) {
        console.warn('Palmarès : valeur illisible', c.key, raw, race);
        v[c.key] = null;
      }
    });
    if (!TYPES[v.type] || TYPES[v.type].indexOf(v.sub) === -1) {
      console.warn('Palmarès : type ou sous-catégorie hors de la liste de référence', race);
    }
    // Allure (s/km) et vitesse (km/h) : vitesse = 3600 / allure. Allure arrondie
    // à la seconde, vitesse au dixième ; la valeur calculée est notée dans calc.
    const calc = new Set();
    PACE_SPEED.forEach(([p, s]) => {
      if (v[p] == null && v[s] > 0) { v[p] = Math.round(3600 / v[s]); calc.add(p); }
      else if (v[s] == null && v[p] > 0) { v[s] = Math.round(36000 / v[p]) / 10; calc.add(s); }
    });
    // Effectifs des classements, facultatifs : le tri reste sur la place.
    const totals = {};
    ['rank', 'rankCat', 'rankSex'].forEach(k => {
      const n = race[k + 'Total'];
      totals[k] = n == null || n === '' || isNaN(n) ? null : Number(n);
    });
    // Non terminée : pas de temps, donc ni record ni place au tri par temps.
    if (race.dnf) v.time = null;
    return { id: race.id, v, calc, totals, dnf: !!race.dnf, record: false };
  }

  // Record 🥇, recalculé à chaque affichage : on écarte les courses sans temps
  // et les sous-catégories sans record, on groupe par sous-catégorie, on garde
  // le temps le plus court ; en cas d'égalité, toutes l'ont.
  function markRecords(rows) {
    const best = {};
    rows.forEach(r => {
      const sub = r.v.sub, t = r.v.time;
      if (t == null || !RECORD_SUBS.has(sub)) return;
      if (!(sub in best) || t < best[sub]) best[sub] = t;
    });
    rows.forEach(r => { r.record = r.v.time != null && best[r.v.sub] === r.v.time; });
  }

  function isActive(col, f) {
    if (!f) return false;
    if (col.kind === 'date') return !!(f.year || f.from || f.to);
    if (col.kind === 'text') return !!(f.q && f.q.trim());
    if (col.kind === 'choice') return !!(f.set && f.set.size);
    return f.min != null || f.max != null;
  }
  function passes(col, f, val) {
    if (!isActive(col, f)) return true;
    if (val == null) return false; // sans valeur dans une colonne filtrée : écartée
    if (col.kind === 'date') return (!f.year || val.slice(0, 4) === f.year) && (!f.from || val >= f.from) && (!f.to || val <= f.to);
    if (col.kind === 'text') return fold(val).indexOf(fold(f.q.trim())) !== -1;
    if (col.kind === 'choice') return f.set.has(val);
    return (f.min == null || val >= f.min) && (f.max == null || val <= f.max);
  }

  // Dernier choix de regroupement, gardé sur l'appareil en attendant la base.
  const GROUP_KEY = 'mrt-palmares-groupe';
  // Groupé par défaut : seul un « non » explicitement retenu donne la vue globale.
  function readGroup() { try { return localStorage.getItem(GROUP_KEY) !== '0'; } catch (e) { return true; } }
  function saveGroup(on) { try { localStorage.setItem(GROUP_KEY, on ? '1' : '0'); } catch (e) { /* stockage indisponible */ } }


  window.renderPalmares = function (root, cfg) {
    const uid = root.id || 'pv2';
    firstPlace = cfg.feminin ? '1re' : '1er';
    let rows = (cfg.races || []).map(prepare);
    markRecords(rows);
    let total = rows.length;

    const state = {
      shown: new Set(COLUMNS.filter(c => !c.optional).map(c => c.key)),
      sort: { key: 'date', dir: 'desc' },
      filters: {},
      group: readGroup(), // regroupement par type, retenu d'une visite à l'autre
      folded: new Set()   // groupes repliés
    };
    const shownCols = () => COLUMNS.filter(c => state.shown.has(c.key));
    // Colonnes du tableau : groupé, la colonne Type est redondante avec les
    // intertitres ; elle reste filtrable.
    // Téléphone : Distance et D+ passent sous le nom, l'allure sous le temps ; le temps suit le nom.
    const tableCols = () => {
      const l = shownCols().filter(c => !(state.group && c.key === 'type'));
      if (!TEL.matches) return l;
      const temps = state.shown.has('time'), tete = ['date', 'course', 'time'], fondues = ['dist', 'dplus'].concat(temps ? 'pace' : []);
      return tete.map(k => l.find(c => c.key === k)).filter(Boolean).concat(l.filter(c => !tete.includes(c.key) && !fondues.includes(c.key)));
    };
    const sous = html => (html ? '<span class="mrt-sous">' + html + '</span>' : '');
    // Une cellule sur téléphone ; les autres colonnes gardent leur cellule ordinaire.
    function celluleTel(c, r, rec) {
      const vu = k => state.shown.has(k) && r.v[k] != null, txt = fmtCell(c, r.v[c.key], r);
      if (c.key === 'date') return '<td class="pv2-n">' + window.mrtDateTel(txt) + '</td>';
      if (c.key === 'course') return '<td class="is-nom"><div class="mrt-nom">' + txt + sous([vu('dist') ? nfDist.format(r.v.dist) + ' km' : '', vu('dplus') ? nf0.format(r.v.dplus) + ' m D+' : ''].filter(Boolean).join(' · ')) + '</div></td>';
      if (c.key === 'time') return '<td class="pv2-n pv2-temps">' + txt + rec + sous(vu('pace') ? fmtCell(colOf('pace'), r.v.pace, r) : '') + '</td>';
      return null;
    }
    const colOf = key => COLUMNS.find(c => c.key === key);

    function compare(a, b) {
      const col = colOf(state.sort.key);
      const va = a.v[col.key], vb = b.v[col.key];
      const byDate = () => (a.v.date < b.v.date ? 1 : a.v.date > b.v.date ? -1 : 0);
      if (va == null && vb == null) return byDate();
      if (va == null) return 1; // valeurs vides en fin de liste, dans les deux ordres
      if (vb == null) return -1;
      let c;
      if (col.kind === 'text' || col.kind === 'choice') c = collator.compare(va, vb);
      else if (col.kind === 'date') c = va < vb ? -1 : va > vb ? 1 : 0;
      else c = va - vb;
      if (c === 0) return byDate(); // égalité : la plus récente d'abord
      return state.sort.dir === 'asc' ? c : -c;
    }

    function visibleRows() {
      const cols = shownCols();
      return rows.filter(r => cols.every(c => passes(c, state.filters[c.key], r.v[c.key]))).sort(compare);
    }

    function choicesFor(col) {
      const vals = Array.from(new Set(rows.map(r => r.v[col.key]).filter(v => v != null)));
      const rank = v => { const i = CHOICE_ORDER.indexOf(v); return i === -1 ? Infinity : i; };
      return vals.sort((a, b) => rank(a) - rank(b) || collator.compare(a, b));
    }

    // ----- Squelette -----
    root.innerHTML =
      '<div class="pv2-bar">' +
        '<button type="button" class="pv2-btn mrt-rond" data-act="filters" aria-expanded="false" aria-controls="' + uid + '-filters" aria-label="Filtres" title="Filtres">' +
          FILTRE + '<span class="pv2-badge" hidden></span></button>' +
        '<button type="button" class="pv2-rond mrt-rond pv2-toggle" data-act="group" aria-pressed="false" aria-label="Grouper par type" title="Grouper par type">' + LAYERS + '</button>' +
        '<button type="button" class="pv2-rond mrt-rond pv2-cols-btn" data-act="cols" aria-expanded="false" aria-controls="' + uid + '-cols" aria-label="Ajouter ou retirer des colonnes" title="Ajouter ou retirer des colonnes">' + COLONNES + '</button>' +
        '<span class="pv2-count" aria-live="polite" hidden></span>' +
        '<button type="button" class="pv2-clear mrt-lien" data-act="clear" hidden>Réinitialiser les filtres</button>' + // panneau ouvert : au pied du panneau
        (cfg.editable ? '<button type="button" class="pv2-add mrt-btn is-principal" data-act="add" title="Ajouter une course" aria-label="Ajouter une course">' + PLUS + 'Course</button>' : '') +
      '</div>' +
      '<div class="pv2-panel mrt-cadre" id="' + uid + '-filters" hidden></div>' +
      '<div class="pv2-panel pv2-cols mrt-cadre" id="' + uid + '-cols" hidden>' +
        '<button type="button" class="pv2-close mrt-rond" data-act="cols-close" aria-label="Réduire les colonnes" title="Réduire">' + REDUIRE + '</button>' +
        '<div class="pv2-field"><div class="pv2-legend">Colonnes</div><div class="pv2-row">' +
          COLUMNS.filter(c => !FIXED.has(c.key)).map(c =>
            '<label class="pv2-check mrt-pastille"><input type="checkbox" data-col="' + c.key + '"' + (c.optional ? '' : ' checked') + '> ' + esc(c.label) + '</label>').join('') +
        '</div></div>' +
      '</div>' +
      '<div class="card pv2-card"><h2 class="mg-titre is-fixe pv2-titre">Résultats</h2><div class="table-scroll"><table class="pv2-table' + (cfg.editable ? ' pv2-editable' : '') + '"><thead></thead><tbody></tbody></table></div></div>' +
      // Téléphone tenu en hauteur, tableau plus large que l'écran (audit, lot 3) : une ligne discrète sous le tableau ; au bord droit, un dégradé et une flèche.
      '<p class="pv2-paysage"><svg class="pv2-paysage-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 16.5a8 8 0 0 0 4.5 4M20 12.5a8 8 0 0 0-4.5-4M8.5 20.5l-.2-2.6M8.5 20.5l2.5-.4M15.5 8.5l.2 2.6M15.5 8.5l-2.5.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Fais glisser le tableau ou tourne ton téléphone pour voir les autres colonnes.</p>' +
      '<div class="pv2-graphe"></div>' +
      // Aucune course courue : la page vide commune (design, § 1) remplace tout le reste (pv2-vide, plus bas).
      window.mrtVide('Aucune course courue pour l\'instant.' + (cfg.editable ? ' Ajoute ton premier résultat.' : ''),
        cfg.editable ? '<button type="button" class="mrt-btn is-principal" data-act="add" title="Ajouter une course" aria-label="Ajouter une course">' + PLUS + 'Course</button>' : '');

    const $ = sel => root.querySelector(sel);
    const panel = $('#' + uid + '-filters'), colsPanel = $('#' + uid + '-cols');

    function renderPanel() {
      panel.innerHTML =
        '<button type="button" class="pv2-close mrt-rond" data-act="filters-close" aria-label="Réduire les filtres" title="Réduire">' + REDUIRE + '</button>' +
        '<fieldset class="pv2-field pv2-large"><legend class="pv2-legend">Trier par</legend><div class="pv2-row">' +
          shownCols().map(c => '<button type="button" class="pv2-check mrt-pastille pv2-tri" data-sort="' + c.key + '" aria-pressed="false">' + esc(c.label) + '<span class="pv2-sens"></span></button>').join('') +
        '</div></fieldset>' + shownCols().map(c => {
        const f = state.filters[c.key] || {};
        const id = uid + '-f-' + c.key;
        let body;
        if (c.kind === 'date') {
          const years = Array.from(new Set(rows.map(r => r.v.date && r.v.date.slice(0, 4)).filter(Boolean))).sort().reverse();
          body =
            '<div class="pv2-row">' + [''].concat(years).map(y =>
              '<label class="pv2-check mrt-pastille"><input type="radio" name="' + uid + '-annee" data-f="' + c.key + '" data-part="year" value="' + y + '"' +
                ((f.year || '') === y ? ' checked' : '') + '> ' + (y || 'Toutes') + '</label>').join('') + '</div>' +
            '<div class="pv2-row"><span class="pv2-paire"><span>du</span><input class="mrt-champ" type="date" data-f="' + c.key + '" data-part="from" value="' + esc(f.from || '') + '" aria-label="Du"></span>' +
            '<span class="pv2-paire"><span>au</span><input class="mrt-champ" type="date" data-f="' + c.key + '" data-part="to" value="' + esc(f.to || '') + '" aria-label="Au"></span></div>';
        } else if (c.kind === 'text') {
          body = '<input class="mrt-champ" type="search" id="' + id + '" data-f="' + c.key + '" data-part="q" value="' + esc(f.q || '') + '" placeholder="contient…" autocomplete="off">';
        } else if (c.kind === 'choice') {
          const vals = choicesFor(c);
          body = vals.length ? vals.map(v =>
            '<label class="pv2-check mrt-pastille"><input type="checkbox" data-f="' + c.key + '" data-part="set" value="' + esc(v) + '"' +
              (f.set && f.set.has(v) ? ' checked' : '') + '> ' + esc(v) + '</label>').join('') : '<span>Aucune valeur</span>';
        } else {
          const hms = c.kind === 'duration' && c.fmt === 'time', hint = c.kind === 'duration' ? HINT[c.fmt] : (UNIT[c.fmt] || '');
          const attr = hms ? ' ' + window.mrtFormat.ATTR_DUREE : ' placeholder="' + hint + '" inputmode="' + (c.kind === 'number' ? 'decimal' : 'text') + '"';
          body =
            '<span>min</span><input type="text" class="mrt-champ pv2-num" data-f="' + c.key + '" data-part="min" value="' + esc(f.minRaw || '') + '"' + attr + ' aria-label="' + esc(c.label) + ' minimum">' +
            '<span>max</span><input type="text" class="mrt-champ pv2-num" data-f="' + c.key + '" data-part="max" value="' + esc(f.maxRaw || '') + '"' + attr + ' aria-label="' + esc(c.label) + ' maximum">';
        }
        const content = c.kind === 'date' ? body : '<div class="pv2-row">' + body + '</div>';
        return '<fieldset class="pv2-field"><legend class="pv2-legend">' + esc(c.label) + '</legend>' + content + '</fieldset>';
      }).join('') +
        // Collé en bas de l'écran tant que le panneau est plus haut que lui : le nombre suit les choix, un toucher ferme (audit n° 2, lot 5).
        '<div class="mrt-pied-panneau"><button type="button" class="mrt-lien" data-act="raz" title="Réinitialiser les filtres" hidden>Réinitialiser</button><button type="button" class="mrt-btn" data-act="voir"></button></div>';
    }

    function renderTable() {
      const cols = tableCols(), tel = TEL.matches;
      const list = visibleRows();
      $('table').classList.toggle('mrt-tab-tel', tel);
      const actif = document.activeElement;
      const focused = actif && actif.dataset && actif.dataset.sort && !actif.classList.contains('pv2-tri') ? actif.dataset.sort : null;

      $('thead').innerHTML = '<tr>' + cols.map(c => {
        const on = state.sort.key === c.key;
        const aria = on ? (state.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';
        // L'icône reste collée au dernier mot quand le titre passe à la ligne
        // (coupure possible après une espace ou un trait d'union).
        const cut = Math.max(c.label.lastIndexOf(' '), c.label.lastIndexOf('-')) + 1;
        const label = esc(c.label.slice(0, cut)) + '<span class="pv2-nw">' + esc(c.label.slice(cut)) + SORT_ICON + '</span>';
        return '<th' + (tel && c.key === 'course' ? ' class="is-nom"' : '') + ' aria-sort="' + aria + '"><button type="button" class="mrt-tri pv2-sort" data-sort="' + c.key + '">' + label + '</button></th>';
      }).join('') +
        '<th class="pv2-pad-cell"></th></tr>';

      const line = r => '<tr' + (cfg.onOpen && r.id ? ' data-id="' + esc(r.id) + '"' : '') + '>' + cols.map(c => {
        const rec = c.key === 'time' && r.record ? ' <span class="pv2-rec" role="img" aria-label="record" title="Record · ' + esc(r.v.sub) + '">🥇</span>' : '';
        const cls = c.kind === 'text' ? ' class="pv2-t"' : c.kind === 'choice' ? '' : ' class="pv2-n"';
        return (tel && celluleTel(c, r, rec)) || '<td' + cls + '>' + fmtCell(c, r.v[c.key], r) + rec + '</td>';
      }).join('') + '<td class="pv2-pad">' + (cfg.editable && r.id ? '<button type="button" class="mrt-rond pv2-edit" data-edit="' + esc(r.id) + '" aria-label="Modifier la course" title="Modifier la course">' + window.mrtIcone.crayon + '</button>' : '') + '</td></tr>';
      let body;
      if (!list.length) body = '<tr><td class="pv2-none" colspan="' + (cols.length + 1) + '">' + 'Aucune course ne correspond aux filtres.' + '</td></tr>';
      else if (!state.group) body = list.map(line).join('');
      else {
        // Un groupe par type présent, dans l'ordre de la liste de référence ;
        // le tri s'applique à l'intérieur de chaque groupe.
        const types = Array.from(new Set(list.map(r => r.v.type)));
        const rank = t => { const i = Object.keys(TYPES).indexOf(t); return i === -1 ? Infinity : i; };
        types.sort((a, b) => rank(a) - rank(b) || collator.compare(String(a), String(b)));
        body = types.map(t => {
          const items = list.filter(r => r.v.type === t), open = !state.folded.has(String(t));
          return '<tr class="pv2-group-row mrt-groupe-ligne"><th colspan="' + (cols.length + 1) + '"><button type="button" class="pv2-group mrt-groupe" data-group="' + esc(t) + '" aria-expanded="' + open + '">' +
            CHEVRON + esc(t == null ? 'Sans type' : t) + '<span class="pv2-group-n mrt-groupe-n">· ' + items.length + (items.length > 1 ? ' courses' : ' course') + '</span></button></th></tr>' +
            (open ? items.map(line).join('') : '');
        }).join('');
      }
      $('tbody').innerHTML = body;
      // Aucune course courue : la page vide seule.
      root.classList.toggle('pv2-vide', !rows.length);
      $('[data-act="group"]').setAttribute('aria-pressed', String(state.group));

      const n = shownCols().filter(c => isActive(c, state.filters[c.key])).length;
      // Le compteur n'apparaît que lorsqu'un filtre est actif.
      const compteur = $('.pv2-count');
      compteur.hidden = n === 0;
      compteur.textContent = n ? list.length + (list.length > 1 ? ' courses' : ' course') + ' sur ' + total : '';
      const badge = $('.pv2-badge');
      badge.hidden = n === 0; badge.textContent = n;
      $('.pv2-btn').setAttribute('aria-label', n ? 'Filtres · ' + n + ' actif' + (n > 1 ? 's' : '') : 'Filtres');
      $('.pv2-btn').classList.toggle('is-on', n > 0);
      // Pastilles de tri : celle du tri en cours est pleine, avec le sens.
      panel.querySelectorAll('.pv2-tri').forEach(b => {
        const on = b.dataset.sort === state.sort.key;
        b.setAttribute('aria-pressed', String(on));
        b.hidden = state.group && b.dataset.sort === 'type'; // groupé : pas de colonne Type, pas de tri par type
        b.querySelector('.pv2-sens').innerHTML = on ? window.mrtIcone[state.sort.dir === 'asc' ? 'haut' : 'bas'] : '';
      });
      $('[data-act="clear"]').hidden = $('[data-act="raz"]').hidden = n === 0;
      const voir = $('[data-act="voir"]');
      voir.disabled = !list.length;
      voir.textContent = list.length ? 'Voir ' + list.length + (list.length > 1 ? ' courses' : ' course') : 'Aucune course';

      if (focused) { const b = root.querySelector('th [data-sort="' + focused + '"]'); if (b) b.focus(); }
      fitTable();
      renderGraphe(list);
    }

    // ----- Graphique de progression (§ 12) : allure-effort de chaque course du tableau, filtres compris -----
    const grapheEl = $('.pv2-graphe');
    let graphe = null;
    const jour = iso => { const d = iso.split('-').map(Number); return new Date(d[0], d[1] - 1, d[2]).getTime(); };
    const mmss = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + pad(s % 60); };
    const AN = 365.25 * 864e5;
    // Mesure du graphique (§ 12, n° 13) : allure moyenne (par défaut), temps ou allure-effort ; retenue sur l'appareil.
    const MESURE_KEY = 'mrt-progression-mesure';
    const MESURES = {
      allure: { nom: 'Allure moyenne', axe: 'min / km', unite: ' /km', val: r => (r.v.pace != null ? r.v.pace : r.v.time != null && r.v.dist ? r.v.time / r.v.dist : null) },
      temps: { nom: 'Temps', axe: 'temps', unite: '', val: r => r.v.time },
      effort: { nom: 'Allure-effort', axe: 'min / km-effort', unite: ' /km-effort', val: r => (r.v.time != null && r.v.dist ? r.v.time / window.mrtKmEffort(r.v.dist, r.v.dplus) : null) }
    };
    let mesure = (() => { try { const m = localStorage.getItem(MESURE_KEY); return MESURES[m] ? m : 'allure'; } catch (e) { return 'allure'; } })();
    const hmin = s => { s = Math.round(s / 60); return Math.floor(s / 60) + ':' + pad(s % 60); };
    const duree = s => { s = Math.round(s); return s >= 60 ? Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : '') : s + ' s'; };
    function renderGraphe(list) {
      if (!window.mrtGraphique) return;
      const M = MESURES[mesure];
      const places = list.filter(r => r.v.date && M.val(r) != null).sort((a, b) => (a.v.date < b.v.date ? -1 : 1));
      const haut = Object.keys(MESURES).map(k => '<button type="button" class="mrt-pastille' + (k === mesure ? ' is-on' : '') + '" data-mesure="' + k + '" aria-pressed="' + (k === mesure) + '">' + MESURES[k].nom + '</button>').join('');
      let cfg = { titre: 'Progression', fixe: true, haut };
      if (places.length < 2) cfg.vide = 'Pas assez de courses pour un graphique';
      else {
        const valeur = v => (mesure === 'temps' ? fmtTime(Math.round(v)) : mmss(v) + M.unite);
        const points = places.map(r => {
          const a = M.val(r);
          return {
            id: r.id || r.v.date + r.v.course, t: jour(r.v.date), y: a, forme: 'plein', marque: r.record ? '🥇' : '',
            // Étiquette : la mesure affichée (allure ou allure-effort en m:ss, temps en hh:mm:ss).
            etiquette: places.length > 20 ? '' : mesure === 'temps' ? fmtTime(Math.round(a)) : mmss(a),
            aria: r.v.course + ', ' + (mesure === 'temps' ? fmtTime(Math.round(a)) : mmss(a) + ' par ' + M.unite.replace(' /', '')),
            bulle: { valeur: valeur(a), nom: r.v.course, lien: r.id ? 'course.html?id=' + encodeURIComponent(r.id) : null,
              details: [fmtDate(r.v.date), r.v.time != null ? fmtTime(r.v.time) : '', r.v.dist != null ? nf1.format(r.v.dist) + ' km' : '', r.v.dplus != null ? nf0.format(r.v.dplus) + ' m D+' : 'D+ non renseigné'].filter(Boolean).join(' · ') }
          };
        });
        const ys = points.map(p => p.y);
        // Graduations : 30 s pour une allure ; pour un temps, le plus petit pas (5 min à 2 h) qui donne 6 intervalles au plus.
        let pas = 30;
        if (mesure === 'temps') pas = [300, 600, 900, 1800, 3600, 7200].find(q => (Math.ceil(Math.max(...ys) / q) - Math.floor(Math.min(...ys) / q)) <= 6) || 7200;
        let min = Math.floor(Math.min(...ys) / pas) * pas, max = Math.ceil(Math.max(...ys) / pas) * pas;
        if (max === min) max += pas;
        const debut = points[0].t, fin = points[points.length - 1].t;
        cfg = Object.assign(cfg, { axeY: { libelle: M.axe, min, max, pas, fmt: mesure === 'temps' ? hmin : mmss, inverse: true }, debut, fin, points, ligne: points.map(p => p.id), ligneDiscrete: true, etiquettesDessous: true });
        // Tendance : moindres carrés, seulement sur un seul format et à partir de 3 points (la mesure dépend de la distance).
        if (points.length >= 3 && new Set(places.map(r => r.v.sub)).size === 1) {
          const xs = points.map(p => (p.t - debut) / AN), n = xs.length;
          const sx = xs.reduce((a, b) => a + b, 0), sy = ys.reduce((a, b) => a + b, 0);
          const sxy = xs.reduce((a, x, k) => a + x * ys[k], 0), sxx = xs.reduce((a, x) => a + x * x, 0);
          const den = n * sxx - sx * sx;
          if (den) {
            const pente = (n * sxy - sx * sy) / den, b0 = (sy - pente * sx) / n;
            cfg.tendance = { y0: b0, y1: b0 + pente * (fin - debut) / AN };
            const v = Math.round(Math.abs(pente)), txt = '<b>' + duree(v) + '</b>' + M.unite;
            cfg.droite = v < 1 ? 'Tendance stable' : pente < 0
              ? '<span class="is-mieux">↗ ' + txt + ' plus rapide par an</span>'
              : '↘ ' + txt + ' plus lent par an';
          }
        }
      }
      if (graphe) graphe.maj(cfg); else graphe = window.mrtGraphique(grapheEl, cfg);
    }
    grapheEl.addEventListener('click', e => {
      const b = e.target.closest('[data-mesure]');
      if (!b || b.dataset.mesure === mesure) return;
      mesure = b.dataset.mesure;
      try { localStorage.setItem(MESURE_KEY, mesure); } catch (er) { /* stockage indisponible */ }
      renderGraphe(visibleRows());
    });

    // Tableau trop large pour l'écran : plutôt que d'écraser les colonnes, on le
    // laisse à sa largeur naturelle, une ligne par cellule, et il défile.
    function fitTable() {
      const scroll = $('.table-scroll'), table = $('table');
      table.classList.remove('pv2-wide');
      if (TEL.matches) window.mrtColonneNom(scroll, state.shown.has('time') ? 'suivante' : 24); // le temps, toujours en vue
      else if (scroll.scrollWidth > scroll.clientWidth + 1) table.classList.add('pv2-wide');
      suite();
    }
    // Le tableau continue à droite : l'indice commun (en-tete.js) ; la ligne d'invitation n'apparaît que s'il déborde.
    const suite = () => window.mrtSuite($('.table-scroll'), d => root.classList.toggle('pv2-deborde', d));
    // Revérifié dès que la largeur disponible change : onglet affiché (le tableau
    // est dessiné onglet caché), écran tourné, fenêtre redimensionnée.
    if (window.ResizeObserver) {
      let lastWidth = -1;
      new ResizeObserver(entries => {
        const w = Math.round(entries[0].contentRect.width);
        if (w !== lastWidth) { lastWidth = w; fitTable(); }
      }).observe($('.table-scroll'));
    } else {
      window.addEventListener('resize', fitTable);
    }

    // Ouverture et fermeture en déroulé (design § 1).
    const derouler = (el, open) => (window.mrtDeroule ? window.mrtDeroule(el, open) : (el.hidden = !open));
    function setPanel(open) {
      derouler(panel, open);
      root.classList.toggle('pv2-filtre-ouvert', open);
      $('.pv2-btn').setAttribute('aria-expanded', String(open));
    }
    function setCols(open) {
      derouler(colsPanel, open);
      $('.pv2-cols-btn').setAttribute('aria-expanded', String(open));
    }

    root.addEventListener('click', e => {
      const sortBtn = e.target.closest('[data-sort]');
      if (sortBtn) {
        const col = colOf(sortBtn.dataset.sort);
        state.sort = state.sort.key === col.key
          ? { key: col.key, dir: state.sort.dir === 'asc' ? 'desc' : 'asc' }
          : { key: col.key, dir: FIRST_DIR[col.kind] };
        renderTable();
        return;
      }
      const edit = e.target.closest('[data-edit]');
      if (edit) { if (cfg.onEdit) cfg.onEdit(edit.dataset.edit); return; }
      // Toucher ou cliquer une ligne : la consultation de la course (le crayon, lui, ouvre la fiche).
      const ligne = e.target.closest('tbody tr[data-id]');
      if (ligne && cfg.onOpen && !e.target.closest('a, button')) { cfg.onOpen(ligne.dataset.id); return; }
      const grp = e.target.closest('[data-group]');
      if (grp) {
        const t = grp.dataset.group;
        if (state.folded.has(t)) state.folded.delete(t); else state.folded.add(t);
        renderTable();
        root.querySelector('[data-group="' + CSS.escape(t) + '"]').focus();
        return;
      }
      const act = e.target.closest('[data-act]');
      if (!act) return;
      if (act.dataset.act === 'filters') setPanel($('.pv2-btn').getAttribute('aria-expanded') !== 'true');
      if (act.dataset.act === 'filters-close') { setPanel(false); $('.pv2-btn').focus(); }
      if (act.dataset.act === 'cols-close') { setCols(false); $('.pv2-cols-btn').focus(); }
      if (act.dataset.act === 'cols') setCols($('.pv2-cols-btn').getAttribute('aria-expanded') !== 'true');
      if (act.dataset.act === 'voir') { setPanel(false); $('.pv2-btn').focus({ preventScroll: true }); window.mrtRemonter(root); }
      if (act.dataset.act === 'clear' || act.dataset.act === 'raz') { state.filters = {}; renderPanel(); renderTable(); }
      if (act.dataset.act === 'add' && cfg.onAdd) cfg.onAdd();
      if (act.dataset.act === 'group') {
        state.group = !state.group;
        if (state.group && state.sort.key === 'type') state.sort = { key: 'date', dir: 'desc' };
        saveGroup(state.group);
        renderTable();
      }
    });

    function onFilter(e) {
      const el = e.target;
      if (el.dataset.col) { // colonne affichée ou masquée
        const key = el.dataset.col;
        if (el.checked) state.shown.add(key);
        else {
          state.shown.delete(key);
          delete state.filters[key]; // masquer retire le filtre
          if (state.sort.key === key) state.sort = { key: 'date', dir: 'desc' }; // et ramène le tri par date
        }
        renderPanel(); renderTable();
        return;
      }
      const key = el.dataset.f;
      if (!key) return;
      const col = colOf(key);
      const f = state.filters[key] || (state.filters[key] = {});
      const part = el.dataset.part;
      if (part === 'set') {
        f.set = f.set || new Set();
        if (el.checked) f.set.add(el.value); else f.set.delete(el.value);
      } else if (part === 'min' || part === 'max') {
        const hms = col.kind === 'duration' && col.fmt === 'time', brut = hms ? window.mrtFormat.parseDuree(el.value) : null;
        const val = hms ? (Number.isNaN(brut) ? null : brut) : col.kind === 'duration' ? parseDuration(el.value) : parseNumber(el.value);
        const bad = el.value.trim() !== '' && val == null;
        el.setAttribute('aria-invalid', String(bad));
        f[part] = bad ? null : val;
        f[part + 'Raw'] = el.value;
      } else {
        f[part] = el.value;
      }
      renderTable();
    }
    root.addEventListener('input', onFilter);
    root.addEventListener('change', e => { if (e.target.tagName === 'SELECT' || e.target.type === 'date') onFilter(e); });

    renderPanel();
    renderTable();
    TEL.addEventListener('change', () => renderTable());
    // Remplace les courses (après un ajout, une modification ou une
    // suppression) en gardant tri, filtres, colonnes et groupes repliés.
    return {
      // Identifiants des courses visibles, dans l'ordre du tableau (tri, filtres et groupes repliés compris).
      ordre() { return [...root.querySelectorAll('tbody tr[data-id]')].map(tr => tr.dataset.id); },
      setRaces(list) {
        rows = (list || []).map(prepare);
        markRecords(rows);
        total = rows.length;
        renderPanel();
        renderTable();
      }
    };
  };
})();
