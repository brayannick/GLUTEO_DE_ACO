// As variáveis NEXT_PUBLIC_ são embutidas no bundle durante o build,
// por isso precisam ser lidas com acesso direto a process.env.NOME.
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    // Durante build (prerender), retorna valores dummy para evitar erro
    if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
      return { url: 'http://localhost:54321', anonKey: 'dummy-key-for-build' };
    }
    throw new Error(
      "Variáveis do Supabase ausentes. Defina NEXT_PUBLIC_SUPABASE_URL e " +
        "NEXT_PUBLIC_SUPABASE_ANON_KEY no .env.local (local) ou nas " +
        "Environment Variables da Vercel (deploy).",
    );
  }

  return { url, anonKey };
}

export function hasSupabaseEnv() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
