// =====================================================================
// Exports d'un play : image (PNG), fiche PDF, GIF animé et vidéo.
// Tout se fait dans le navigateur (rien n'est envoyé à un serveur).
// Les bibliothèques lourdes (PDF, GIF) ne sont chargées qu'au moment de l'export.
// =====================================================================
import { canvasDuPlay, dessinerPlay, tailleCanvas } from "./dessin-plays";
import { dureeAnimation, momentAnimation, type ContenuPlay, type Terrain } from "./regles-plays";

export type PlayAExporter = { titre: string; terrain: Terrain; contenu: ContenuPlay; notes?: string };

/** Nom de fichier propre à partir du titre (sans accents ni caractères bizarres). */
export function nomFichier(titre: string, extension: string): string {
  const base = titre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 50);
  return `${base || "play"}.${extension}`;
}

/** Fait télécharger un fichier au navigateur. */
export function telecharger(contenu: Blob, nom: string) {
  const url = URL.createObjectURL(contenu);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nom;
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// --------------------------------------------------------------- Image

/** Image PNG de l'étape affichée (avec ses flèches). */
export async function exporterImage(p: PlayAExporter, etape: number) {
  const canvas = canvasDuPlay(1200, { terrain: p.terrain, contenu: p.contenu, etape, titre: p.titre });
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
  if (blob) telecharger(blob, nomFichier(`${p.titre}-etape-${etape + 1}`, "png"));
}

// ----------------------------------------------------------------- PDF

/**
 * Fiche PDF (A4) : le titre, les notes, puis chaque étape avec son schéma
 * et son commentaire. Deux étapes par page en demi-terrain.
 */
export async function exporterPdf(p: PlayAExporter) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const largeurPage = 210;
  const marge = 15;
  const largeurUtile = largeurPage - 2 * marge;
  const ratio = tailleCanvas(p.terrain, 1000);
  // Demi-terrain : deux étapes par page. Terrain complet (debout) : une étape par page.
  const hMax = p.terrain === "demi" ? 105 : 215;
  const hImage = Math.min(hMax, (largeurUtile * ratio.hauteur) / ratio.largeur);
  const largeurImage = (hImage * ratio.largeur) / ratio.hauteur;

  let y = marge;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(p.titre, marge, y + 6);
  y += 12;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`Coach Mikel · ${p.contenu.etapes.length} étape(s) · ${new Date().toLocaleDateString("fr-FR")}`, marge, y);
  doc.setTextColor(0);
  y += 6;
  if (p.notes?.trim()) {
    doc.setFontSize(11);
    const lignes = doc.splitTextToSize(p.notes.trim(), largeurUtile);
    doc.text(lignes, marge, y + 4);
    y += lignes.length * 5 + 4;
  }

  p.contenu.etapes.forEach((e, i) => {
    const note = e.note.trim() ? doc.splitTextToSize(e.note.trim(), largeurUtile) : [];
    const besoin = 8 + hImage + note.length * 5 + 6;
    if (y + besoin > 297 - marge) {
      doc.addPage();
      y = marge;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(`Étape ${i + 1}`, marge, y + 5);
    y += 8;
    const canvas = canvasDuPlay(900, { terrain: p.terrain, contenu: p.contenu, etape: i });
    // JPEG : fichier bien plus léger qu'en PNG, et assez net pour imprimer.
    doc.addImage(canvas.toDataURL("image/jpeg", 0.85), "JPEG", marge + (largeurUtile - largeurImage) / 2, y, largeurImage, hImage);
    y += hImage + 4;
    if (note.length) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(note, marge, y + 3);
      y += note.length * 5;
    }
    y += 6;
  });

  doc.save(nomFichier(p.titre, "pdf"));
}

// ----------------------------------------------------------------- GIF

/** GIF animé de tout le play (en boucle). avancement(0..1) pour la barre de progression. */
export async function exporterGif(p: PlayAExporter, avancement?: (v: number) => void) {
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const largeur = p.terrain === "demi" ? 480 : 360;
  const { hauteur } = tailleCanvas(p.terrain, largeur);
  const canvas = document.createElement("canvas");
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

  const ips = 15; // images par seconde
  const pas = 1000 / ips;
  const total = dureeAnimation(p.contenu.etapes.length);
  const gif = GIFEncoder();
  let palette: ReturnType<typeof quantize> | null = null;

  for (let temps = 0; temps <= total; temps += pas) {
    const m = momentAnimation(p.contenu.etapes.length, temps);
    dessinerPlay(ctx, largeur, {
      terrain: p.terrain,
      contenu: p.contenu,
      etape: m.etape,
      t: m.t,
      fleches: m.fleches,
      titre: p.titre,
    });
    const { data } = ctx.getImageData(0, 0, largeur, hauteur);
    // Couleurs plates : une seule palette (calculée sur la 1re image, qui a toutes les flèches).
    palette ??= quantize(data, 64);
    gif.writeFrame(applyPalette(data, palette), largeur, hauteur, { palette, delay: pas });
    avancement?.(temps / total);
    // On laisse respirer l'écran toutes les 10 images.
    if (Math.round(temps / pas) % 10 === 0) await new Promise((ok) => setTimeout(ok, 0));
  }
  gif.finish();
  telecharger(new Blob([gif.bytes() as BlobPart], { type: "image/gif" }), nomFichier(p.titre, "gif"));
}

// --------------------------------------------------------------- Vidéo

/** Format vidéo que le navigateur sait enregistrer (MP4 si possible, sinon WebM). */
export function formatVideo(): { mime: string; extension: string } | null {
  if (typeof MediaRecorder === "undefined") return null;
  const choix = [
    { mime: "video/mp4;codecs=avc1", extension: "mp4" },
    { mime: "video/mp4", extension: "mp4" },
    { mime: "video/webm;codecs=vp9", extension: "webm" },
    { mime: "video/webm", extension: "webm" },
  ];
  return choix.find((c) => MediaRecorder.isTypeSupported(c.mime)) ?? null;
}

/**
 * Vidéo du play : on joue l'animation dans un canvas caché et on l'enregistre.
 * Ça prend le temps réel de l'animation (quelques secondes).
 */
export async function exporterVideo(p: PlayAExporter, avancement?: (v: number) => void) {
  const format = formatVideo();
  if (!format) throw new Error("VIDEO_IMPOSSIBLE");
  const largeur = p.terrain === "demi" ? 720 : 540;
  const { hauteur } = tailleCanvas(p.terrain, largeur);
  const canvas = document.createElement("canvas");
  // Hauteur et largeur paires : obligatoire pour le MP4.
  canvas.width = largeur - (largeur % 2);
  canvas.height = hauteur - (hauteur % 2);
  // Certains navigateurs n'enregistrent qu'un canvas présent dans la page : on le cache hors écran.
  canvas.style.cssText = "position:fixed;left:-10000px;top:0;";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;

  const flux = canvas.captureStream(30);
  const enregistreur = new MediaRecorder(flux, { mimeType: format.mime, videoBitsPerSecond: 4_000_000 });
  const morceaux: Blob[] = [];
  enregistreur.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
  const fini = new Promise<void>((ok) => (enregistreur.onstop = () => ok()));

  const total = dureeAnimation(p.contenu.etapes.length);
  const dessiner = (temps: number) => {
    const m = momentAnimation(p.contenu.etapes.length, temps);
    dessinerPlay(ctx, largeur, { terrain: p.terrain, contenu: p.contenu, etape: m.etape, t: m.t, fleches: m.fleches, titre: p.titre });
  };

  dessiner(0);
  enregistreur.start();
  const debut = performance.now();
  await new Promise<void>((ok) => {
    const image = () => {
      const temps = performance.now() - debut;
      dessiner(temps);
      avancement?.(Math.min(1, temps / total));
      if (temps >= total) ok();
      else requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  });
  enregistreur.stop();
  await fini;
  flux.getTracks().forEach((t) => t.stop());
  canvas.remove();
  telecharger(new Blob(morceaux, { type: format.mime.split(";")[0] }), nomFichier(p.titre, format.extension));
}
