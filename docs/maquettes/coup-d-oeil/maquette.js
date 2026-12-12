// ===== Maquettes « En un coup d'œil » repensé : morceaux communs aux trois variantes =====
// Données fictives du banc d'essai (outils/essais, date figée au 20 oct. 2026) ; bloc Nutrition : l'exemple de la spécification Nutrition (§ 4.7).
(() => {
  const ico = d => '<svg class="mrt-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CHEV = ico('M4 6l4 4 4-4'), DROITE = ico('M6 3.5L10.5 8 6 12.5'), PLUS = ico('M8 3.5v9M3.5 8h9'), SORTIE = ico('M5 11l6-6M6 5h5v5');
  const OEIL = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8C3 5 5.3 3.5 8 3.5S13 5 14.5 8C13 11 10.7 12.5 8 12.5S3 11 1.5 8zM8 6.3a1.7 1.7 0 1 1 0 3.4a1.7 1.7 0 1 1 0-3.4z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
  const ROUE = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="2.356 2.356"/><circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="8" r="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
  // Avatar : un coureur dessiné en trait, comme les autres icônes ; drapeau d'arrivée au bout de la frise.
  const COUREUR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="15.5" cy="3.6" r="2.1" fill="currentColor" stroke="none"/><path d="M13.6 7.4l-2.8 6.1"/><path d="M13.6 7.4l3.3 3.1 2.6-1.2"/><path d="M13.6 7.4l-4 .7-2.1 3"/><path d="M10.8 13.5l3.6 2.7-1.2 5"/><path d="M10.8 13.5l-2.9 4.1-3.9.2"/></svg>';
  const DRAPEAU = '<svg viewBox="0 0 20 26" aria-hidden="true"><path d="M3 25V2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3 2.5h13l-3 4.5 3 4.5H3z" fill="currentColor"/></svg>';
  window.MQ = { ico, CHEV, DROITE, PLUS, SORTIE, COUREUR, DRAPEAU };

  // Saison : dernière course courue, aujourd'hui, les courses confirmées jusqu'au cap.
  const jour = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
  const DEBUT = '2026-10-04', AUJ = '2026-10-20';
  const ETAPES = [
    { nom: 'Trail du Lac', date: '2026-11-15', court: '15 nov.', km: 24, cls: 'is-proch' },
    { nom: 'Corrida de Noël', date: '2026-12-13', court: '13 déc.', km: 10, cls: '' },
    { nom: 'Trail des Gorges', date: '2027-03-07', court: '7 mars', km: 45, cls: 'is-obj' },
    { nom: 'Trail des Crêtes', date: '2027-08-28', court: '28 août', km: 60, cls: 'is-cap' }];
  MQ.saison = { DEBUT, AUJ, ETAPES, jour };
  const pos = (d, fin) => (jour(d) - jour(DEBUT)) / ((fin || jour('2027-08-28')) - jour(DEBUT)) * 100;
  MQ.pos = pos;

  // Frise en ligne : le trait fait (Accent) jusqu'à aujourd'hui, l'avatar, un point par course, le drapeau au cap.
  MQ.frise = el => {
    const a = pos(AUJ);
    let h = '<div class="fr-ligne"><span class="fr-fait" style="width:' + a + '%"></span></div><span class="fr-pt is-fait" style="left:0"></span>';
    for (const e of ETAPES) {
      const x = pos(e.date);
      if (e.cls === 'is-cap') h += '<span class="fr-drapeau" style="left:' + x + '%">' + DRAPEAU + '</span>';
      else h += '<span class="fr-pt ' + e.cls + '" style="left:' + x + '%"></span>';
      h += '<span class="fr-date' + (e.cls === 'is-cap' ? ' is-fin' : '') + '" style="left:' + x + '%">' + e.court + '</span>';
      if (e.cls === '' || e.cls === 'is-obj') h += '<span class="fr-nom" style="left:' + x + '%">' + e.nom + '</span>';
    }
    h += '<span class="fr-avatar" style="left:' + a + '%">' + COUREUR + '</span>';
    el.innerHTML = h;
  };

  // Barre du haut.
  MQ.barre = (el, menuPartout) => {
    const ong = ['<a class="is-on" href="#">En un coup d\'' + OEIL + '</a>', 'Les courses', 'Ma saison', 'Calendrier', 'Mon palmarès', 'Mon profil']
      .map(o => o.startsWith('<') ? o : '<a href="#">' + o + '</a>').join('');
    el.innerHTML = '<button class="mrt-btn mq-menu" type="button">Menu ' + CHEV + '</button><span class="mq-app">MyRunTools</span>' +
      (menuPartout ? '' : '<nav class="mq-onglets">' + ong + '</nav>') + '<a class="mrt-gear" href="#" aria-label="Préférences">' + ROUE + '</a>';
    // ?menu=1 : le menu ouvert (planche de détails) ; « Pour aller plus loin » y devient une ligne, en bas.
    if (/menu=1/.test(location.search)) {
      const b = el.querySelector('.mq-menu'); b.classList.add('is-actif'); b.querySelector('.mrt-ico').style.transform = 'rotate(180deg)';
      const l = ['<a class="mrt-menu-l is-on" href="#">En un coup d\'œil</a>', 'Les courses', 'Ma saison', 'Calendrier', 'Mon palmarès', 'Mon profil']
        .map(o => o.startsWith('<') ? o : '<a class="mrt-menu-l" href="#">' + o + '</a>').join('');
      el.insertAdjacentHTML('beforeend', '<div class="mrt-menu mq-liste">' + l + '<hr><a class="mrt-menu-l mq-plus" href="#">' + PLUS + 'Ajouter des modules</a></div>');
      document.body.insertAdjacentHTML('beforeend', '<div class="mq-voile"></div>');
    }
  };

  MQ.ajout = el => { el.innerHTML = '<button class="mrt-btn" type="button">' + PLUS + 'Ajouter une séance</button><button class="mrt-btn is-principal" type="button">' + PLUS + 'Ajouter un repas</button>'; };

  MQ.aujourdhui = el => {
    el.classList.add('ac-bloc');
    el.innerHTML = '<h2 class="ac-titre"><span>Aujourd\'hui · mar. 20 oct.<span class="mq-cpt">0/2</span></span><a class="mrt-lien" href="#">Calendrier' + DROITE + '</a></h2>' +
      '<ul class="mq-jour">' +
      '<li><span class="mq-case"></span><span class="mq-jour-corps"><span class="mq-jour-nom"><a href="#">Ultra du Plateau · Le 55</a></span><span class="mq-jour-sous">Inscription · <a class="mq-alerte" href="#">Inscription ouverte ↗</a></span></span></li>' +
      '<li><span class="mq-case"></span><span class="mq-jour-corps"><span class="mq-jour-nom">8×400 m</span><span class="mq-jour-sous">Course à pied</span></span></li></ul>' +
      '<div class="mq-demain"><span><span class="mq-lib">Demain</span>&nbsp; <b>Rien de prévu</b></span><a class="mrt-lien" href="#">7 jours' + DROITE + '</a></div>';
  };

  const anneau = (nom, val, pct, reste) => {
    const r = 21, c = 2 * Math.PI * r;
    return '<div class="mq-anneau"><span class="mq-lib">' + nom + '</span><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="' + r + '" fill="none" stroke="var(--case)" stroke-width="5"/>' +
      '<circle cx="26" cy="26" r="' + r + '" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (c * pct) + ' ' + c + '" transform="rotate(-90 26 26)"/>' +
      '<text x="26" y="30" text-anchor="middle" font-family="Space Mono" font-size="11" fill="var(--text)">' + val + '</text></svg><small>' + reste + '</small></div>';
  };
  MQ.nutrition = el => {
    el.classList.add('ac-bloc');
    el.innerHTML = '<h2 class="ac-titre"><span>Nutrition</span><a class="mrt-lien" href="#">Détail' + DROITE + '</a></h2>' +
      '<div class="mq-kcal"><span><b>350</b> / 2 117 kcal</span><span class="mq-jauge"><span style="width:16.5%"></span></span></div>' +
      '<div class="mq-anneaux">' + anneau('Protéines', '6 g', 0.06, 'Reste 92 g') + anneau('Glucides', '76 g', 0.29, 'Reste 189 g') + anneau('Lipides', '1 g', 0.02, 'Reste 58 g') + '</div>';
  };

  MQ.pied = el => { el.innerHTML = '<p class="mq-derniere"><a class="mrt-lien" href="#">Dernière course' + DROITE + '</a></p><p class="mq-pied"><a href="#">Mentions légales</a> · <a href="#">Confidentialité</a></p>'; };

  // Remplit les emplacements data-mq="…" de la page.
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-mq]').forEach(el => { const f = MQ[el.dataset.mq]; if (f) f(el, el.dataset.arg === '1'); });
  });
})();
