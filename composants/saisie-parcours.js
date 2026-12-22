// ===== Saisie du parcours d'une course (Objectif, § 3.4, n° 87 à 93 ; § 3.10, F57) =====
// Les ravitaillements, une ligne chacun (km, lieu, Eau, Solide), dans la fiche comme sur la page ; sur la page, un crayon ouvre la saisie sur place
// (ravitaillements, stratégie), avec « Annuler · Enregistrer », rangée aussitôt.
//   mrtSaisieParcours.ravitaillements(zone, { kms, details, lieux, premiere, change })   les lignes dans zone ; lieux : false sans la colonne
//        (évolution 070) ; premiere : une ligne vide d'emblée ; change() à chaque frappe. Rend { lire(distance), saisis(), etat(), poser(km), profil(oui) } :
//        lire → { message } ou { champs } à ranger ; saisis → ce qui est déjà lisible (repères de la carte) ; etat → pour savoir si on a modifié ;
//        poser → un ravitaillement au km touché sur le profil (n° 93), rend le mot à montrer ; profil → dire que le profil sert aussi
//   mrtSaisieParcours.texte(zone, valeur)      la stratégie, en texte libre ; rend { lire(), etat() }
//   mrtSaisieParcours.ouvrir(hote, { titre, course, corps(zone), fin(range) })   la saisie à la place de hote ; corps rend { lire, etat } ;
//        « Enregistrer » range les champs dans la course (base et objet) ; fin(true) une fois rangé, fin(false) à « Annuler »
//   mrtSaisieParcours.modifiee(el)             une saisie ouverte dans el, et modifiée (question avant de quitter)
// Style : composants/saisie-parcours.css.
(function () {
  const MAX = 50; // limite de la base (évolution 044)
  const esc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmt = k => String(k).replace('.', ',');
  // « 12 », « 12,5 », « 12.5 km » : au dixième ; null si ce n'est pas un nombre.
  const lireKm = t => { const m = /^(\d{1,4}(?:[.,]\d+)?)(?:\s*km)?$/i.exec(String(t).trim()); return m ? Math.round(Number(m[1].replace(',', '.')) * 10) / 10 : null; };

  function ravitaillements(zone, o) {
    const avecLieux = o.lieux !== false, services = avecLieux ? window.mrtLectureParcours.SERVICES : [];
    const details = Array.isArray(o.details) ? o.details : [];
    const ligne = d => '<li class="sp-ligne" role="group"><span class="sp-km"><input type="text" class="mrt-champ" data-rv="km" inputmode="decimal" maxlength="8" value="' + (d ? fmt(d.km) : '') + '" placeholder="ex. 12" aria-label="Kilomètre" autocomplete="off"><span>km</span></span>' +
      (avecLieux ? '<input type="text" class="mrt-champ sp-lieu" data-rv="nom" maxlength="60" value="' + esc(d && d.nom) + '" placeholder="Lieu" aria-label="Lieu" autocomplete="off">' +
        '<span class="sp-services">' + services.map(([cle, lib]) => '<label class="mrt-pastille"><input type="checkbox" data-rv="' + cle + '"' + (d && d[cle] === true ? ' checked' : '') + '>' + lib + '</label>').join('') + '</span>' : '') +
      '<button type="button" class="mrt-rond is-petit is-fermer" data-rv-act="retirer" aria-label="Retirer ce ravitaillement" title="Retirer ce ravitaillement">' + window.mrtIcone.fermer + '</button></li>';
    const depart = (Array.isArray(o.kms) ? o.kms : []).map(Number).filter(k => k > 0).map(k => Object.assign({ km: k }, details.find(x => x && Math.abs(Number(x.km) - k) < 0.05), { km: k }));
    zone.innerHTML = '<ul class="sp-lignes' + (avecLieux ? '' : ' is-km') + '">' + depart.map(ligne).join('') + (!depart.length && o.premiere ? ligne() : '') + '</ul>' +
      '<p class="sp-ajout"><button type="button" class="mrt-btn" data-rv-act="ajouter">Ajouter un ravitaillement</button><span class="sp-ou" hidden>ou directement sur le profil</span></p>';
    const liste = zone.firstChild, ajouter = zone.querySelector('[data-rv-act="ajouter"]');
    const champ = (l, k) => l.querySelector('[data-rv="' + k + '"]');
    const lire1 = l => { const d = { brut: champ(l, 'km').value.trim(), nom: avecLieux ? champ(l, 'nom').value.trim() : '' }; services.forEach(([cle]) => { d[cle] = champ(l, cle).checked; });
      return Object.assign(d, { km: lireKm(d.brut), rempli: !!d.nom || services.some(([cle]) => d[cle]) }); };
    const lignes = () => [...liste.children];
    const champs = l => {
      const r = { ravitaillements_km: l.length ? l.map(d => d.km) : null };
      if (avecLieux) {
        const dits = l.filter(d => d.rempli).map(d => Object.assign({ km: d.km, nom: d.nom || null }, Object.fromEntries(services.map(([cle]) => [cle, d[cle]]))));
        r.ravitaillements_details = dits.length ? dits : null;
      }
      return r;
    };
    const parKm = (a, b) => a.km - b.km;

    function maj() {
      lignes().forEach(l => { const k = lireKm(champ(l, 'km').value); l.setAttribute('aria-label', 'Ravitaillement' + (k == null ? '' : ', km ' + fmt(k))); });
      ajouter.parentNode.hidden = liste.children.length >= MAX;
      if (o.change) o.change();
    }
    // Les lignes se rangent par km, les lignes sans km en dernier ; la ligne où l'on écrit ne quitte pas la page (elle garde le curseur).
    function ranger() {
      const avant = lignes(), cle = l => { const k = lireKm(champ(l, 'km').value); return k == null ? 1e9 : k; };
      const tri = avant.map((l, i) => [cle(l), i, l]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
      if (tri.every((l, i) => l === avant[i])) return;
      const fixe = avant.find(l => l.contains(document.activeElement)), i = fixe ? tri.indexOf(fixe) : 0;
      tri.slice(0, i).forEach(l => liste.insertBefore(l, fixe));
      tri.slice(fixe ? i + 1 : 0).forEach(l => liste.appendChild(l));
    }
    // Pas pendant qu'on remplit une ligne : une fois qu'on en sort, et jamais entre l'appui et le clic (le bouton visé bougerait sous le doigt).
    let aRanger = null, appui = false;
    const suivre = e => {
      if (!zone.isConnected) { SUIVIS.forEach(t => document.removeEventListener(t, suivre, true)); return; }
      if (e.type === 'pointerdown') { appui = true; return; }
      if (e.type === 'pointerup' || e.type === 'pointercancel') { setTimeout(() => { appui = false; }, 0); return; }
      if (e.type === 'focusin' && appui) return;
      if (aRanger && !aRanger.contains(e.target)) { aRanger = null; setTimeout(() => { if (!aRanger) ranger(); }, 0); } // déjà en train d'en écrire une autre : plus tard
    };
    const SUIVIS = ['pointerdown', 'pointerup', 'pointercancel', 'focusin', 'click'];
    SUIVIS.forEach(t => document.addEventListener(t, suivre, true));

    zone.addEventListener('input', e => {
      if (e.target.dataset.rv === 'km') { aRanger = e.target.closest('.sp-ligne'); e.target.removeAttribute('aria-invalid'); }
      maj();
    });
    zone.addEventListener('click', e => {
      const b = e.target.closest('[data-rv-act]');
      if (!b) return;
      if (b.dataset.rvAct === 'ajouter') {
        ranger();
        liste.insertAdjacentHTML('beforeend', ligne());
        maj();
        champ(liste.lastElementChild, 'km').focus();
        return;
      }
      const l = b.closest('.sp-ligne'), voisine = l.nextElementSibling || l.previousElementSibling;
      l.remove();
      maj();
      (voisine ? voisine.querySelector('[data-rv-act="retirer"]') : ajouter).focus({ preventScroll: true });
    });
    maj();

    return {
      // Une ligne toute vide est ignorée ; le premier défaut fait le message, chaque km fautif est signalé.
      lire(distance) {
        const vus = new Set(), bons = [];
        let message = '';
        lignes().forEach(l => {
          const d = lire1(l);
          let m = '';
          if (!d.brut) m = d.rempli ? 'Indique le km de chaque ravitaillement.' : '';
          else if (d.km == null) m = 'Km illisible (ex. 12,5).';
          else if (d.km <= 0 || (distance > 0 && d.km >= distance)) m = 'Un ravitaillement se place entre le départ et l\'arrivée.';
          else if (vus.has(d.km)) m = 'Deux ravitaillements au même km.';
          else { vus.add(d.km); bons.push(d); }
          champ(l, 'km').setAttribute('aria-invalid', String(!!m));
          message = message || m;
        });
        return message ? { message } : { champs: champs(bons.sort(parKm)) };
      },
      // La ligne vide, s'il y en a une, sert d'abord. Le curseur ne bouge pas : on peut en poser plusieurs de suite.
      poser(k) {
        if (lignes().some(l => lireKm(champ(l, 'km').value) === k)) return 'Déjà un ravitaillement au km ' + fmt(k);
        let l = lignes().find(x => { const d = lire1(x); return !d.brut && !d.rempli; });
        if (!l) {
          if (liste.children.length >= MAX) return MAX + ' ravitaillements au plus';
          liste.insertAdjacentHTML('beforeend', ligne());
          l = liste.lastElementChild;
        }
        champ(l, 'km').value = fmt(k);
        champ(l, 'km').removeAttribute('aria-invalid');
        ranger();
        l.classList.add('is-neuve');
        maj();
        return 'Ajouté au km ' + fmt(k);
      },
      profil(oui) { zone.querySelector('.sp-ou').hidden = !oui; },
      saisis() {
        const vus = new Set();
        return champs(lignes().map(lire1).filter(d => d.km > 0 && !vus.has(d.km) && vus.add(d.km)).sort(parKm));
      },
      etat: () => JSON.stringify(lignes().map(lire1).filter(d => d.brut || d.rempli).sort((a, b) => (a.km || 0) - (b.km || 0)))
    };
  }

  function texte(zone, valeur) {
    zone.innerHTML = '<textarea class="mrt-champ sp-texte" rows="8" aria-label="Stratégie de course" placeholder="Allures, passages, boire et manger…">' + esc(valeur) + '</textarea>';
    const t = zone.firstChild;
    // Le champ suit son texte : pas de défilement dans le défilement.
    const grandir = () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
    t.addEventListener('input', grandir);
    grandir();
    return { lire: () => ({ champs: { strategie: t.value.trim() || null } }), etat: () => t.value.trim() };
  }

  function ouvrir(hote, o) {
    hote.innerHTML = '<form class="sp" novalidate><p class="pc-sous-titre">' + esc(o.titre) + '</p><div class="sp-corps"></div><p class="sp-msg" aria-live="polite"></p>' +
      '<p class="sp-pied"><button type="button" class="mrt-btn" data-sp="annuler">Annuler</button><button type="submit" class="mrt-btn is-principal">Enregistrer</button></p></form>';
    const form = hote.firstChild, msg = form.querySelector('.sp-msg'), valider = form.querySelector('[type="submit"]');
    const s = o.corps(form.querySelector('.sp-corps')), depart = s.etat();
    form.mrtModifiee = () => s.etat() !== depart;
    form.querySelector('[data-sp="annuler"]').addEventListener('click', () => o.fin(false));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (valider.disabled) return;
      const r = s.lire();
      msg.textContent = r.message || '';
      if (r.message) { const faux = form.querySelector('[aria-invalid="true"]'); if (faux) faux.focus(); return; }
      valider.disabled = true;
      const { error } = await window.mrtSupabase.from('courses').update(r.champs).eq('id', o.course.id);
      valider.disabled = false;
      if (error) { console.warn(error); msg.textContent = 'Enregistrement impossible pour l\'instant.'; return; }
      Object.assign(o.course, r.champs);
      o.fin(true);
    });
    const premier = form.querySelector('.sp-corps input, .sp-corps textarea');
    if (premier) premier.focus({ preventScroll: true });
    form.scrollIntoView({ block: 'nearest' });
  }

  const modifiee = el => !!el && [...el.querySelectorAll('form.sp')].some(f => f.mrtModifiee && f.mrtModifiee());

  window.mrtSaisieParcours = { ravitaillements, texte, ouvrir, modifiee };
})();
