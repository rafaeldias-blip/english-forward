# English Forward

Plataforma beta de estudos de inglês construída com Next.js 16, Clerk e Postgres/Neon.

## Escopo publicado

- Imersão: 12 aulas, com duração derivada do catálogo.
- Carreira: 10 aulas, com duração derivada do catálogo.
- Quiz de cada aula: vocabulário e contexto, corrigido e salvo no servidor.
- Fala: correspondência entre a transcrição e a frase-modelo; não é avaliação fonética.
- Listening: voz sintetizada pelo navegador. Áudio humano licenciado ainda não foi publicado.

As antigas promessas de 20/112 aulas, 144/320 horas e avaliações semanais completas foram removidas. A expansão pedagógica permanece um trabalho editorial futuro e não é simulada pela interface.

## Requisitos

- Node.js 24+
- pnpm 11.9+
- Projeto Clerk
- Banco Postgres compatível com Neon

## Instalação

1. Copie `.env.example` para `.env.local` e preencha todas as variáveis.
2. Instale as dependências com `pnpm install --frozen-lockfile`.
3. Aplique, em ordem, os arquivos de `db/migrations` usando o SQL Editor da Neon ou `psql`.
4. Execute `pnpm dev` e abra `http://localhost:3000`.

O servidor não cria ou altera tabelas durante requisições. Um deploy com código novo só deve ser promovido depois que a migration correspondente tiver sido aplicada.

## Variáveis de ambiente

| Variável | Obrigatória | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | sim | frontend do Clerk |
| `CLERK_SECRET_KEY` | sim | autenticação no servidor |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | sim | rota de entrada, normalmente `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | sim | rota de cadastro, normalmente `/sign-up` |
| `ADMIN_EMAIL` | sim | único administrador autorizado |
| `INITIAL_ALLOWED_EMAILS` | não | até quatro alunos iniciais, separados por vírgula |
| `DATABASE_URL` | sim | conexão Postgres/Neon |

Nunca coloque e-mails reais ou chaves no repositório. Configure-os por ambiente na Vercel.

## Comandos de qualidade

- `pnpm lint`: ESLint.
- `pnpm typecheck`: TypeScript sem emissão.
- `pnpm test`: testes unitários com Vitest.
- `pnpm test:coverage`: cobertura e limites mínimos.
- `pnpm test:e2e`: Playwright e axe.
- `pnpm check`: lint, tipos, unitários e build.

Os testes autenticados de Playwright usam estados Clerk externos:

- `E2E_STUDENT_STORAGE`: arquivo `storageState` de um aluno.
- `E2E_ADMIN_STORAGE`: arquivo `storageState` do administrador.

Sem esses arquivos, os cenários autenticados são ignorados; a navegação pública e a acessibilidade continuam obrigatórias.

## Arquitetura

- `content`: catálogo pedagógico validado com Zod no build.
- `src/components/dashboard`: menu e telas do painel, separados do controlador de estado.
- `src/app/api`: progresso, quizzes, fala, materiais protegidos e health check.
- `private/course-materials`: PDFs fora da árvore pública.
- `db/migrations`: histórico versionado do banco.
- `src/lib`: regras de domínio, acesso a dados, rate limiting e logs estruturados.

Leia [OPERATIONS.md](OPERATIONS.md) antes de publicar e [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir uma mudança.
