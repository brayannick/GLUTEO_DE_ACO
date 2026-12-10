import { hasSupabaseEnv, getSupabaseEnv } from "@/lib/supabase/env";

// GET /api/health — confirma que as variáveis de ambiente existem e que o
// projeto Supabase responde com a chave configurada.
export async function GET() {
  if (!hasSupabaseEnv()) {
    return Response.json(
      { ok: false, env: false, supabase: false, message: "Variáveis de ambiente do Supabase não definidas." },
      { status: 500 },
    );
  }

  const { url, anonKey } = getSupabaseEnv();

  try {
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: anonKey },
      cache: "no-store",
    });

    if (!res.ok) {
      return Response.json(
        { ok: false, env: true, supabase: false, message: `Supabase respondeu ${res.status}. Confira a URL e a chave.` },
        { status: 502 },
      );
    }

    return Response.json({ ok: true, env: true, supabase: true, message: "Conexão com o Supabase funcionando." });
  } catch {
    return Response.json(
      { ok: false, env: true, supabase: false, message: "Não foi possível alcançar o Supabase. Confira a URL do projeto." },
      { status: 502 },
    );
  }
}
