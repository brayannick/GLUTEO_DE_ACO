# Desafio Glúteo de Aço — Segunda Edição

Web app do desafio Glúteo de Aço (personal Thalisson Dantas).
Stack: **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4**, **Supabase** (Postgres, Auth, RLS) e deploy na **Vercel**.

> Estado atual: **Fase 1 concluída** (base do projeto + variáveis de ambiente + conexão com o Supabase).
> A página inicial é provisória e mostra se a conexão está funcionando.

## Requisitos

- Node.js **20.9 ou superior** (`node -v`)
- npm

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # no Windows (PowerShell): copy .env.example .env.local
# edite o .env.local com a URL e a chave do seu projeto Supabase
npm run dev
```

Abra http://localhost:3000. Os dois itens devem aparecer com ✅.
Também é possível testar direto em http://localhost:3000/api/health.

### Onde encontrar as chaves no Supabase

Painel do projeto → **Project Settings → API Keys** (ou **API**):

| Variável | Valor |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL (`https://xxxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key (`sb_publishable_...`) **ou** a chave `anon` legada |

Nunca use a `service_role` / secret key em variáveis `NEXT_PUBLIC_`: elas vão para o navegador.

## Enviar para o GitHub

```bash
git init
git add .
git commit -m "Fase 1: base Next.js + Supabase"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git push -u origin main
```

O `.env.local` já está no `.gitignore` e não será enviado.

## Conectar à Vercel

1. Em vercel.com → **Add New → Project** → importe o repositório do GitHub.
2. Framework: **Next.js** (detectado automaticamente). Não altere os comandos de build.
3. Em **Environment Variables**, adicione `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` marcando **Production, Preview e Development**.
4. **Deploy**. Depois, acesse `https://SEU-PROJETO.vercel.app/api/health`.

Variáveis `NEXT_PUBLIC_` são embutidas no build: se você alterar alguma na Vercel, faça um **Redeploy**.

## Estrutura

```
src/
├─ app/
│  ├─ api/health/route.ts       # verifica env + conexão com o Supabase
│  ├─ layout.tsx
│  ├─ page.tsx                  # página provisória (status da conexão)
│  └─ globals.css               # Tailwind (identidade visual na Fase 5)
├─ components/
│  └─ connection-status.tsx
├─ lib/supabase/
│  ├─ env.ts                    # leitura e validação das variáveis
│  ├─ client.ts                 # cliente para Client Components
│  ├─ server.ts                 # cliente para Server Components / Actions / Route Handlers
│  └─ proxy.ts                  # renovação da sessão a cada requisição
└─ proxy.ts                     # "middleware" do Next.js 16
```

## Scripts

| Comando | Ação |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção |
| `npm start` | roda o build |
| `npm run lint` | ESLint |

## Próximas fases

2. Banco e segurança: tabelas, view `challenge_ranking`, RPCs e RLS
3. Login e painel da aluna
4. Painel do personal
5. Identidade visual, testes no navegador do Instagram e publicação
