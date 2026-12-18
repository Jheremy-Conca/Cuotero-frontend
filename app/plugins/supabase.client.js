// Supabase Auth (sesión en el navegador) + cliente de la API con el access token.
import { createClient } from '@supabase/supabase-js';

export default defineNuxtPlugin(() => {
  const cfg = useRuntimeConfig().public;
  const configurado = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);
  const supabase = configurado
    ? createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } })
    : null;

  const api = crearClienteApi({
    baseUrl: cfg.apiUrl.replace(/\/$/, ''),
    storage: window.localStorage,
    obtenerToken: async () => (supabase ? (await supabase.auth.getSession()).data.session?.access_token : null),
    onNoAutorizado: () => {
      if (useRoute().path !== '/login') navigateTo('/login');
    },
  });

  return { provide: { supabase, api, supabaseConfigurado: configurado } };
});
