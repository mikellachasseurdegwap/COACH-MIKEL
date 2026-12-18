// =====================================================================
// Connexion à Supabase (côté navigateur).
// L'appli parle à Supabase depuis le téléphone/ordinateur du coach.
// La sécurité est assurée par la base (Row Level Security) : chaque coach
// ne voit que ses données. Ce choix prépare aussi le mode hors ligne (étape 6).
// =====================================================================
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Les variables NEXT_PUBLIC_* sont lues au moment de la construction de l'appli.
// Elles doivent être écrites en entier ici (pas de process.env[nom]).
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const cle =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** true si le fichier .env.local est bien rempli. */
export const supabaseConfigure = Boolean(url && cle);

let client: SupabaseClient | null = null;

/** Renvoie le client Supabase (créé une seule fois). */
export function supabase(): SupabaseClient {
  if (!supabaseConfigure) {
    throw new Error("Supabase n'est pas configuré : remplis .env.local (voir README).");
  }
  if (!client) {
    client = createClient(url!, cle!, {
      auth: {
        persistSession: true, // le coach reste connecté
        autoRefreshToken: true,
        detectSessionInUrl: true, // pour le lien magique reçu par mail
      },
    });
  }
  return client;
}
