"use client";

import { useEffect, useState } from "react";

type Health = { ok: boolean; env: boolean; supabase: boolean; message: string };

export function ConnectionStatus() {
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then(setHealth)
      .catch(() =>
        setHealth({ ok: false, env: false, supabase: false, message: "Falha ao consultar /api/health." }),
      );
  }, []);

  if (!health) return <p className="text-neutral-500">Verificando conexão…</p>;

  return (
    <ul className="space-y-2">
      <li>{health.env ? "✅" : "❌"} Variáveis de ambiente</li>
      <li>{health.supabase ? "✅" : "❌"} Conexão com o Supabase</li>
      <li className="pt-2 text-sm text-neutral-600 dark:text-neutral-400">{health.message}</li>
    </ul>
  );
}
