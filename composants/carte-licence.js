// ===== Carte de la licence ou du PPS, en image =====
//
// docs/module-profil-specification.md, § 1 et 3, n° 25 à 29. L'image choisie sur l'appareil est réduite ici même (1 600 px au plus, JPEG),
// puis rangée dans l'espace privé « licences » de Supabase, dossier du coureur (évolution 073) ; profil_entrainement.licence_carte garde son chemin.
// Jamais lue sur un espace partagé : aucune règle de partage dans la base.
//   mrtCarteLicence.preparer(fichier)       { blob, url } ; lève une erreur dont le message se montre tel quel
//   mrtCarteLicence.envoyer(blob, noter)    range l'image et la note : null, ou le message à montrer
//   mrtCarteLicence.supprimer(chemin, noter) efface l'image et sa note : null, ou le message à montrer
//   mrtCarteLicence.lire(chemin)            l'adresse locale de l'image, null si elle ne se lit pas
//   mrtCarteLicence.pleinEcran(url)         la carte seule, fond blanc, écran gardé allumé (croix, Échap ou retour pour fermer)
// noter(chemin ou null) : enregistre le chemin dans le profil ; rend vrai si c'est fait (profil.js).
(function () {
  const ESPACE = 'licences', COTE = 1600, MAX = 2 * 1024 * 1024;
  const stockage = () => window.mrtSupabase.storage.from(ESPACE);
  const memoire = new Map(); // chemin → adresse locale, déjà lue

  async function preparer(fichier) {
    const adresse = URL.createObjectURL(fichier), img = new Image();
    try {
      img.src = adresse;
      await img.decode(); // une photo prise de travers est redressée par le navigateur
      const L = img.naturalWidth, H = img.naturalHeight;
      if (!L || !H) throw new Error('image vide');
      const r = Math.min(1, COTE / Math.max(L, H)), toile = document.createElement('canvas');
      toile.width = Math.round(L * r); toile.height = Math.round(H * r);
      const c = toile.getContext('2d');
      c.fillStyle = '#fff'; c.fillRect(0, 0, toile.width, toile.height); // fond d'une image transparente
      c.imageSmoothingQuality = 'high';
      c.drawImage(img, 0, 0, toile.width, toile.height);
      const jpeg = q => new Promise(fin => toile.toBlob(fin, 'image/jpeg', q));
      let blob = await jpeg(0.9);
      if (blob && blob.size > MAX) blob = await jpeg(0.7);
      if (!blob || blob.size > MAX) throw new Error('image trop lourde');
      return { blob, url: URL.createObjectURL(blob) };
    } catch (e) {
      console.warn(e);
      throw new Error('Ce fichier ne s\'ouvre pas comme une image : fais une capture d\'écran de ta carte, puis choisis-la.');
    } finally { URL.revokeObjectURL(adresse); }
  }

  // Une carte par coureur : l'ancienne image, ou celle d'un envoi interrompu, est effacée une fois la nouvelle notée.
  async function menage(id, garde) {
    const { data, error } = await stockage().list(id);
    const anciennes = (data || []).map(f => id + '/' + f.name).filter(c => c !== garde);
    const r = error || !anciennes.length ? { error } : await stockage().remove(anciennes);
    if (r.error) console.warn(r.error);
  }
  async function envoyer(blob, noter) {
    const id = await window.mrtIdentifiant();
    if (!id) return 'Carte non enregistrée : reconnecte-toi.';
    const chemin = id + '/' + Date.now() + '.jpg';
    // Chaque image a son adresse ; rien ne reste dans la mémoire du navigateur après coup (cacheControl 0).
    const r = await stockage().upload(chemin, blob, { contentType: 'image/jpeg', cacheControl: '0' });
    if (r.error) {
      console.warn(r.error);
      return /bucket not found/i.test(String(r.error.message)) ? 'Carte non enregistrée : la base n\'est pas à jour (une évolution SQL reste à passer).' : 'Carte non enregistrée : envoi impossible pour l\'instant.';
    }
    if (!(await noter(chemin))) { await stockage().remove([chemin]); return 'Carte non enregistrée : envoi impossible pour l\'instant.'; }
    memoire.set(chemin, URL.createObjectURL(blob));
    await menage(id, chemin);
    return null;
  }
  // L'image d'abord : si elle ne s'efface pas, le profil la montre encore et on peut recommencer.
  async function supprimer(chemin, noter) {
    const r = await stockage().remove([chemin]);
    if (r.error) console.warn(r.error);
    if (r.error || !(await noter(null))) return 'Suppression de la carte impossible pour l\'instant.';
    if (memoire.has(chemin)) { URL.revokeObjectURL(memoire.get(chemin)); memoire.delete(chemin); }
    return null;
  }
  async function lire(chemin) {
    if (memoire.has(chemin)) return memoire.get(chemin);
    const r = await stockage().download(chemin);
    if (r.error || !r.data) { console.warn(r.error || 'Carte vide'); return null; }
    if (!memoire.has(chemin)) memoire.set(chemin, URL.createObjectURL(r.data));
    return memoire.get(chemin);
  }

  function pleinEcran(url) {
    const v = document.createElement('div');
    v.className = 'ps-plein t-blanc-orange'; // toujours sur fond blanc, quel que soit le thème : le QR code se lit mieux
    v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Carte en plein écran');
    v.innerHTML = '<img src="' + url + '" alt="Carte"><button type="button" class="mrt-rond is-fermer" aria-label="Fermer" title="Fermer">' + window.mrtIcone.fermer + '</button>';
    const avant = document.activeElement;
    let verrou = null, ferme = false;
    const lacher = () => { if (verrou) { verrou.release().catch(() => { /* déjà lâché */ }); verrou = null; } };
    const allumer = async () => {
      try { if ('wakeLock' in navigator && document.visibilityState === 'visible') { verrou = await navigator.wakeLock.request('screen'); if (ferme) lacher(); } } catch (e) { /* refusé : l'écran suit ses réglages */ }
    };
    const clavier = e => {
      if (e.key === 'Tab') return e.preventDefault(); // un seul bouton : il garde la main
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fermer(); }
    };
    function fermer() {
      if (ferme) return;
      ferme = true;
      window.removeEventListener('keydown', clavier, true); document.removeEventListener('visibilitychange', allumer);
      lacher(); v.remove(); retour.retirer();
      if (avant && avant.isConnected && avant.focus) avant.focus({ preventScroll: true });
    }
    const retour = window.mrtRetour(fermer);
    window.addEventListener('keydown', clavier, true); document.addEventListener('visibilitychange', allumer);
    v.querySelector('button').addEventListener('click', fermer);
    document.body.appendChild(v);
    v.querySelector('button').focus({ preventScroll: true });
    allumer();
  }

  window.mrtCarteLicence = { preparer, envoyer, supprimer, lire, pleinEcran };
})();
