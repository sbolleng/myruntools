// ===== Page d'une course, en modale : consultation et édition dans la même feuille =====
//
// Décrite par docs/module-objectif-specification.md (§ 3.4 et 3.8) ; style : composants/modale-course.css.
// « Modifier la course » liste ce qui se modifie (Objectif, § 3.4, n° 113 et 121) : une zone ouvre ses champs à sa place (n° 107) ; « Tout modifier » et
// « Marquer comme courue », tous les champs sous les mêmes onglets. On ne quitte jamais la page : les deux par fiche-course.js, sans nouvelle couche.
// La page d'une course s'ouvre au-dessus de la page d'origine (feuille de route, Calendrier, En un coup d'œil, Palmarès) :
// fermer ramène exactement là où on était. Tout lien `course.html?id=…` de la page ouvre la modale ; la même
// adresse, ouverte directement, affiche la feuille de route avec la modale par-dessus.
// Une course courue s'affiche avec son résultat (§ 3.8), d'où qu'elle soit ouverte ; les autres comme sur la feuille de route.
//   mrtModaleCourse(page, { courses, surMaj })   branche la page ; rend { ouvrir(id, ancre, opts), fermer }
//     courses()      liste de courses à jour de la page
//     surMaj(liste)  la page se redessine avec la liste relue après un enregistrement
//     courue         vrai (Palmarès) : une course introuvable s'annonce comme une course courue
//     feminin        « 1re » plutôt que « 1er » aux classements (par défaut : le sexe du profil affiché)
//     ordre()        identifiants des courses courues dans l'ordre du tableau (Palmarès) : précédente et suivante
//   window.mrtOuvrirCourse(id, ancre)   ouvre une course (pour le code qui n'a pas de lien : cases du Calendrier)
(function () {
  window.mrtModaleCourse = function (page, opts) {
    const fichier = () => location.pathname.split('/').pop();
    // Classements au féminin pour une coureuse : le profil du site affiché (le sien, ou celui du site partagé).
    const feminin = () => { const p = page.lectureSeule ? page.proprietaire : page.session && page.session.profil; return !!(p && p.sexe === 'femme'); };
    let voile = null, panneau = null, corps = null, el = null;
    let ctx = null, edition = null, id = null;
    // Présentation de la course ouverte, choisie à son affichage et gardée ensuite : une course qui devient courue
    // (« Marquer comme courue ») quitte la feuille de route et ferme la feuille.
    let courue = false;
    let saisie = null; // saisie en cours, fiche entière ou zone de la page ({ annuler }), sinon null
    let poussee = false, origineUrl = '', titreAvant = '', focusAvant = null;

    const url = (i, ancre) => 'course.html?id=' + encodeURIComponent(i) + (ancre || '');
    // L'adresse suit la course ouverte ; un navigateur qui refuse (file://) garde l'adresse de la page.
    const historique = (methode, i, ancre) => {
      const etat = { mrtCourse: i };
      try { history[methode](etat, '', url(i, ancre)); return true; } catch (e) { /* adresse refusée */ }
      try { history[methode](etat, ''); return true; } catch (e) { return false; }
    };

    function retirer() {
      if (!voile) return;
      voile.remove();
      voile = panneau = corps = el = ctx = edition = saisie = null;
      document.documentElement.classList.remove('mc-ouvert');
      document.removeEventListener('keydown', clavier);
      document.title = titreAvant;
      if (focusAvant && focusAvant.focus) focusAvant.focus();
    }

    // Fermer : retour d'une entrée d'historique si la modale en a ajouté une, sinon l'adresse de la page d'origine.
    function fermer() {
      if (!voile) return;
      retirer();
      if (poussee) { poussee = false; history.back(); return; }
      try { history.replaceState(null, '', origineUrl); } catch (e) { /* adresse inchangée */ }
    }

    // Saisie ouverte sur la page (ravitaillements, stratégie : saisie-parcours.js) et modifiée : on demande avant de la quitter.
    const enSaisie = () => !!(window.mrtSaisieParcours && window.mrtSaisieParcours.modifiee(el));
    const libre = async () => !enSaisie() || window.mrtConfirmer(window.mrtAbandon);
    // La croix pendant la saisie d'une zone : retour à la lecture, comme pour la fiche entière.
    async function quitter() { if (saisie) saisie.annuler(); else if (await libre()) fermer(); }

    function clavier(e) {
      // Un formulaire ou une fenêtre ouverts par-dessus gardent la touche Échap pour eux.
      if (e.key !== 'Escape' || document.querySelector('.cal-voile')) return;
      if (window.mrtFermerMenuCourse()) return; // la liste de « Modifier la course » d'abord
      quitter();
    }

    const groupesConnus = () => [...new Set(ctx.courses.filter(x => x.statut === 'option' && x.groupe_options).map(x => x.groupe_options))];

    // La page relue après un enregistrement ; réseau coupé entre-temps : la lecture revient quand même, et on le dit.
    async function relue() {
      try { await ctx.actualiser(); }
      catch (e) { console.warn(e); window.mrtConfirmer({ texte: 'C\'est enregistré, mais la page n\'a pas pu se mettre à jour. Recharge-la quand tu auras du réseau.', action: 'Fermer', seul: true }); }
    }

    // Une zone de la page (n° 107) : ses champs prennent sa place ; le reste pâlit et ne répond plus. Annuler remet la lecture telle quelle ;
    // Enregistrer relit la course, la page est redessinée au même endroit, et « Modifier la course » reprend la main (ou le « + … » d'une case encore vide).
    async function editerZone(z, champ) {
      const c = ctx.courses.find(x => x.id === id);
      if (!c || saisie || !(await libre())) return;
      const references = await window.mrtReferences();
      if (!ctx || saisie) return;
      if (el.querySelector('form.sp')) dessiner(false); // une autre saisie, abandonnée : la page revient à la lecture
      const page = el, hote = el.querySelector('[data-zone="' + z + '"]');
      if (!hote) return;
      // Parcours et Logistique sont un volet entier ; les autres zones, dans la tête et dans Course.
      const entier = hote.classList.contains('pc-volet'), repere = () => page.querySelector(entier ? '.pc-onglets' : '[data-zone="' + z + '"]');
      window.mrtVoletCourse(page, entier ? z : 'course', entier);
      const lecture = [...hote.childNodes], autres = []; // tout ce qui n'est pas la zone, à chaque étage de la page
      for (let x = hote; x !== page; x = x.parentElement) autres.push(...[...x.parentElement.children].filter(y => y !== x && !y.classList.contains('pc-barre')));
      const pose = oui => { page.classList.toggle('is-saisie', oui); hote.classList.toggle('is-saisie', oui); autres.forEach(x => { x.inert = oui; }); };
      const retour = () => { const b = page.querySelector('[data-zone="' + z + '"] [data-ob="zone"]') || page.querySelector('[data-ob="ajuster"]'); if (b) b.focus({ preventScroll: true }); placer(repere()); };
      pose(true);
      saisie = window.mrtFicheCourse({ course: c, references, groupes: groupesConnus(), dans: hote, zone: z, champ, mode: courue ? 'courue' : 'a_venir',
        preparation: courue ? null : { semaines: ctx.semaines },
        fin: async r => {
          if (r !== 'annule') await relue(); // la saisie reste affichée jusqu'à la page relue
          saisie = null;
          if (!ctx || page !== el) return;
          if (hote.isConnected) hote.replaceChildren(...lecture);
          pose(false);
          if (entier && r === 'annule') window.mrtVoletCourse(page, z); // la carte de la lecture, si elle n'est pas encore dessinée
          retour();
        } });
      placer(repere());
    }
    // Zone hors de vue ou tout en bas : la feuille défile juste ce qu'il faut pour la voir depuis son début. Un volet entier : ses onglets restent à l'écran.
    function placer(z) {
      if (!z || !panneau) return;
      const haut = panneau.getBoundingClientRect(), r = z.getBoundingClientRect(), barre = el.querySelector('.pc-barre').offsetHeight;
      if (r.top >= haut.top + barre && r.bottom <= haut.bottom) return;
      const debut = r.top - haut.top - barre;
      panneau.scrollBy({ top: debut < 0 ? debut : Math.min(debut, r.bottom - haut.bottom + 16), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }

    // « Tout modifier », « Marquer comme courue » : tous les champs à la place de la lecture, sous les mêmes onglets, qui passent de l'un à l'autre sans
    // rien perdre ; la tête pâlit, la barre du haut dit ce qu'on fait. À la fin, la lecture revient sur le volet regardé, relue après un
    // enregistrement (une course qui quitte la feuille de route ferme la feuille) ; un tracé rangé ramène sur Parcours, où il se voit.
    async function editer(extra) {
      const c = ctx.courses.find(x => x.id === id);
      if (!c || saisie || !(await libre())) return;
      const references = await window.mrtReferences();
      if (!ctx || saisie) return;
      if (el.querySelector('form.sp')) dessiner(false); // une autre saisie, abandonnée : la page revient à la lecture
      const page = el, tete = page.querySelector('.pc-tete'), hote = document.createElement('div'), mode = document.createElement('p');
      hote.className = 'pc-edition';
      page.querySelector('.pc-onglets').after(hote);
      mode.className = 'pc-mode'; mode.id = 'fc-titre'; mode.textContent = extra.marquer ? 'Marquer comme courue' : 'Modifier la course';
      page.querySelector('.pc-barre').prepend(mode);
      page.style.setProperty('--pc-barre', page.querySelector('.pc-barre').offsetHeight + 'px'); // les onglets se collent juste dessous
      page.classList.add('is-saisie', 'is-edition');
      tete.inert = true;
      if (extra.marquer) page.dataset.pcVolet = 'course'; // le résultat d'abord
      saisie = window.mrtFicheCourse(Object.assign({ course: c, references, groupes: groupesConnus(), dans: hote, onglets: page,
        preparation: extra.mode === 'a_venir' ? { semaines: ctx.semaines } : null,
        fin: async (r, _, suite) => {
          const garde = ctx; // une course courue quitte la feuille de route et ferme la feuille : la suite garde son contexte
          if (!ctx) return;
          if (suite && suite.trace) page.dataset.pcVolet = 'parcours';
          if (r !== 'annule') await relue(); // la saisie reste affichée jusqu'à la page relue
          saisie = null;
          if (ctx && page === el) {
            if (hote.isConnected) { hote.remove(); mode.remove(); tete.inert = false; page.classList.remove('is-saisie', 'is-edition'); window.mrtVoletCourse(page, page.dataset.pcVolet); }
            const b = page.querySelector('[data-ob="ajuster"]');
            if (b) b.focus({ preventScroll: true });
            placer(page.querySelector('.pc-onglets'));
          }
          // « Marquer comme courue » : le ressenti, puis le bilan proposé (§ 3.8, C37 et C38).
          if (r === 'enregistre' && extra.marquer && window.mrtBilanCourse) window.mrtBilanCourse.apres(garde, garde.courses.find(x => x.id === c.id));
        } }, extra));
    }

    // Dessine la course, ou la ferme si elle n'est plus sur la feuille de route (supprimée, courue).
    function dessiner(debut) {
      el.classList.remove('is-saisie', 'is-edition'); // une saisie rangée : la page est redessinée en lecture
      const c = courue ? window.renderPageCourseCourue(el, ctx.courses, id, edition, ctx) : window.renderPageCourse(el, ctx.courses, id, edition, ctx);
      if (c) document.title = window.mrtNomCourse(c) + ' · MyRunTools';
      else if (!debut) fermer();
      return c;
    }

    function afficher(i, ancre, volet) {
      id = i;
      const c = ctx.courses.find(x => x.id === i);
      courue = c ? c.etat === 'courue' : !!opts.courue;
      ctx.ancre = ancre || '';
      ctx.ancreFaite = false;
      el = document.createElement('div');
      if (volet) el.dataset.pcVolet = volet;
      corps.replaceChildren(el);
      panneau.scrollTop = 0;
      dessiner(true);
    }

    async function ouvrir(i, ancre, o) {
      o = o || {};
      // Après un ajout : seulement si la course est sur la feuille de route.
      if (o.siPresente && !opts.courue && !window.mrtCoursesRoute(opts.courses()).some(x => x.id === i)) return;
      if (voile) {
        // Déjà ouverte (précédente, suivante, autre candidate) : l'entrée d'historique est remplacée, pas ajoutée.
        if (ctx && i !== id) { if (!(await libre())) return; if (poussee) historique('replaceState', i, ancre); afficher(i, ancre); }
        else if (ctx && ancre === '#ouverture' && edition && !saisie) edition.zone('inscription', 'ouverture_inscriptions');
        return;
      }
      titreAvant = document.title;
      focusAvant = document.activeElement;
      // Course ouverte directement par son adresse : fermer ramène à la feuille de route.
      origineUrl = fichier() === 'course.html' ? 'objectif.html' : fichier() + location.search + location.hash;
      voile = document.createElement('div');
      voile.className = 'mc-voile mc-course';
      voile.innerHTML = '<div class="mc-panneau" role="dialog" aria-modal="true" aria-label="Course" tabindex="-1"><div class="mc-corps">' + window.mrtPatience('Chargement…', 'bloc') + '</div></div>';
      panneau = voile.firstChild;
      corps = panneau.firstChild;
      document.body.appendChild(voile);
      document.documentElement.classList.add('mc-ouvert');
      document.addEventListener('keydown', clavier);
      voile.addEventListener('click', e => { if (e.target === voile) quitter(); });
      panneau.focus({ preventScroll: true });
      if (!o.direct && !o.deja) poussee = historique('pushState', i, ancre);
      else poussee = !!o.deja;
      const plan = await page.relirePlan();
      if (!voile) return; // fermée pendant la lecture
      ctx = { courses: opts.courses(), seances: plan.seances, semaines: plan.semaines, lectureSeule: page.lectureSeule, modale: { fermer: quitter, libre }, ordre: opts.ordre,
        feminin: opts.feminin != null ? opts.feminin : feminin() };
      ctx.relire = async () => {
        const [courses, p] = await Promise.all([page.relire(), page.relirePlan()]);
        return { courses, seances: p.seances, semaines: p.semaines };
      };
      // La page d'origine seule, sans redessiner la course (le plan adapté depuis son bilan).
      const origine = ctx; ctx.actualiserPage = async () => opts.surMaj(origine.courses);
      // Après un enregistrement : relire, redessiner la page d'origine puis la course.
      ctx.actualiser = async () => {
        if (!ctx) return;
        const frais = await ctx.relire();
        if (!ctx) return;
        Object.assign(ctx, frais);
        opts.surMaj(ctx.courses);
        dessiner(false);
      };
      // Retenir : celui d'Objectif (mrtEdition) ; modifier et marquer : tous les champs, sous les onglets de la page ; zone : une seule zone, à sa place.
      // Rien en lecture seule.
      const saisieObjectif = window.mrtEdition(page, () => (ctx ? ctx.courses : opts.courses()), () => ctx && ctx.actualiser());
      edition = saisieObjectif && { retenir: saisieObjectif.retenir, modifier: (_, extra) => editer(Object.assign({ mode: courue ? 'courue' : 'a_venir' }, extra)), marquer: () => editer({ mode: 'courue', marquer: true }), zone: editerZone,
        // Supprimée : la page d'origine se redessine et la feuille se ferme (dessiner).
        supprimer: async () => { if (await window.mrtSupprimerCourse(id)) await ctx.actualiser(); } };
      afficher(i, ancre, o.volet); // volet : Parcours, pour une course ajoutée avec son tracé
      // Ouverte depuis la case « Aujourd'hui » de l'accueil : directement la fiche du résultat.
      if (o.marquer && edition && edition.marquer) edition.marquer();
    }

    // Liens vers une course : la modale, sauf clic modifié (nouvel onglet) ou autre bouton que le principal.
    document.addEventListener('click', e => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a[href^="course.html?id="]');
      if (!a) return;
      const u = new URL(a.getAttribute('href'), location.href);
      e.preventDefault();
      ouvrir(u.searchParams.get('id'), u.hash);
    });

    // Retour du navigateur ou du téléphone : ferme la modale ; en avant, la rouvre.
    window.addEventListener('popstate', e => {
      // Une petite feuille (logistique.js) est ouverte, ou vient de retirer son entrée d'historique : ce retour est le sien.
      if (window.mrtFeuilleOuverte || window.mrtRetourAvale) { window.mrtRetourAvale = false; return; }
      const etat = e.state;
      // En édition, le retour fait comme « Annuler » : la feuille reste, son entrée d'historique est remise.
      if (voile && saisie) { if (poussee) historique('pushState', id, ''); saisie.annuler(); return; }
      if (voile && enSaisie()) { if (poussee) historique('pushState', id, ''); quitter(); return; }
      if (voile && !(etat && etat.mrtCourse)) { poussee = false; retirer(); }
      else if (voile && etat.mrtCourse !== id) afficher(etat.mrtCourse, '');
      else if (!voile && etat && etat.mrtCourse) ouvrir(etat.mrtCourse, '', { deja: true });
    });

    const api = { ouvrir, fermer };
    window.mrtOuvrirCourse = (i, ancre, o) => ouvrir(i, ancre, o);
    return api;
  };
})();
