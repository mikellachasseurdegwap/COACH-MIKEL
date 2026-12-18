"use client";
// =====================================================================
// Le terrain dessiné (canvas) qui s'adapte à la largeur de l'écran.
// Il transforme les appuis du doigt en positions en mètres et les donne
// à l'éditeur (onAppui, onGlisse, onLache).
// =====================================================================
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { dessinerPlay, pixelsVersMetres, tailleCanvas, type OptionsDessin } from "@/lib/dessin-plays";
import { dimensions, type Point } from "@/lib/regles-plays";

/** Part maximale de la hauteur de l'écran prise par le terrain (pour voir les outils en dessous). */
const PART_ECRAN = 0.62;

type Props = {
  options: OptionsDessin;
  onAppui?: (p: Point) => void;
  onGlisse?: (p: Point) => void;
  onLache?: (p: Point) => void;
  /** Texte lu par les lecteurs d'écran. */
  description: string;
};

export function TerrainPlay({ options, onAppui, onGlisse, onLache, description }: Props) {
  const boite = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [largeur, setLargeur] = useState(0);
  const appuye = useRef(false);

  // Suit la largeur disponible (rotation du téléphone, fenêtre redimensionnée).
  // Le terrain complet est haut : on le réduit pour qu'il tienne dans l'écran avec les outils.
  useEffect(() => {
    const el = boite.current;
    if (!el) return;
    const calculer = () => {
      const d = dimensions(options.terrain);
      const maxParHauteur = (window.innerHeight * PART_ECRAN * d.largeur) / d.hauteur;
      setLargeur(Math.floor(Math.min(el.clientWidth - 8, Math.max(240, maxParHauteur))));
    };
    calculer();
    const obs = new ResizeObserver(calculer);
    obs.observe(el);
    window.addEventListener("resize", calculer);
    return () => {
      obs.disconnect();
      window.removeEventListener("resize", calculer);
    };
  }, [options.terrain]);

  // Redessine à chaque changement. Sur écran Retina, on dessine en plus fin.
  useEffect(() => {
    const c = canvas.current;
    if (!c || largeur === 0) return;
    const { largeur: l, hauteur: h } = tailleCanvas(options.terrain, largeur);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (c.width !== Math.round(l * dpr)) c.width = Math.round(l * dpr);
    if (c.height !== Math.round(h * dpr)) c.height = Math.round(h * dpr);
    c.style.width = `${l}px`;
    c.style.height = `${h}px`;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dessinerPlay(ctx, l, options);
  }, [options, largeur]);

  function point(e: PointerEvent<HTMLCanvasElement>): Point {
    // On enlève la bordure du canvas pour tomber pile sur le terrain.
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    return pixelsVersMetres(options.terrain, c.clientWidth, {
      x: e.clientX - r.left - c.clientLeft,
      y: e.clientY - r.top - c.clientTop,
    });
  }

  return (
    <div ref={boite} className="flex w-full justify-center">
      <canvas
        ref={canvas}
        role="img"
        aria-label={description}
        className="block touch-none select-none overflow-hidden rounded-2xl border-4 border-nuit shadow-sm"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          appuye.current = true;
          onAppui?.(point(e));
        }}
        onPointerMove={(e) => {
          if (appuye.current) onGlisse?.(point(e));
        }}
        onPointerUp={(e) => {
          if (!appuye.current) return;
          appuye.current = false;
          onLache?.(point(e));
        }}
        onPointerCancel={() => (appuye.current = false)}
      />
    </div>
  );
}
