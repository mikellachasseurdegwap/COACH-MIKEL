// Manifeste de l'appli : permet de l'installer sur le téléphone ("Ajouter à l'écran d'accueil").
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Coach Mikel",
    short_name: "Coach Mikel",
    description: "Le bureau du coach de basket : équipes, séances, plays, matchs et stats.",
    lang: "fr",
    start_url: "/equipes",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fbf6ef",
    theme_color: "#14213d",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
