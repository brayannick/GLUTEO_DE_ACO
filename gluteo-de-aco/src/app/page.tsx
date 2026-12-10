import { ConnectionStatus } from "@/components/connection-status";

// Página provisória da Fase 1: confirma que o deploy e a conexão com o
// Supabase estão funcionando. Será substituída pela tela de login.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
      <div>
        <h1 className="text-2xl font-semibold">Desafio Glúteo de Aço</h1>
        <p className="mt-1 text-neutral-600 dark:text-neutral-400">
          Segunda Edição — ambiente em preparação.
        </p>
      </div>
      <ConnectionStatus />
    </main>
  );
}
