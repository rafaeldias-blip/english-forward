# Operação e segurança

## Deploy

1. Crie backup ou branch da Neon.
2. Aplique as migrations pendentes em ordem.
3. Confirme as chaves Supabase Auth e os endereços de retorno autorizados.
4. Execute `pnpm check`.
5. Publique e confirme `/api/health` com status 200.

Rollback de código não desfaz schema. Migrations devem ser retrocompatíveis durante ao menos um deploy. Para mudanças destrutivas, use expansão, migração de dados e contração em releases separados.

## Observabilidade

Erros conhecidos e não tratados geram uma linha JSON com `timestamp`, `level`, `event` e contexto sem chaves ou conteúdo pedagógico. Configure na Vercel:

- Log Drain ou integração de erros para eventos com `level=error`.
- alerta quando `/api/health` retornar 503 em duas verificações consecutivas;
- alerta para aumento de respostas 429, 401, 403 e 5xx;
- alerta de falha das funções de progresso, quiz e materiais.

As ações administrativas são persistidas em `access_audit_log`.

## Backup e restauração

- Habilite Point-in-Time Restore na Neon conforme o plano contratado.
- Faça snapshot antes de migrations e exportação lógica semanal.
- Mantenha os backups em conta/projeto separado e teste restauração trimestralmente.
- Registre responsável, data, duração e resultado de cada teste de restauração.

## Retenção e privacidade

Política inicial recomendada, a ser validada com o responsável legal:

- progresso, matrículas e tentativas: durante a conta ativa e por 12 meses após o último acesso;
- sessões detalhadas e rate limits: 90 dias;
- auditoria administrativa: 24 meses;
- áudio: nunca armazenado;
- transcrição de fala: 12 meses, com exclusão junto ao histórico do aluno.

Uma rotina agendada externa deve apagar `rate_limit_counters` expirados e dados além da retenção. Antes de ativá-la, valide requisitos legais e de suporte; este repositório não agenda exclusões automaticamente.

## Resposta a incidentes

1. Restrinja o acesso ou reverta o deploy.
2. Preserve logs e auditoria.
3. Revogue chaves afetadas no Supabase, Neon e Vercel.
4. Restaure a partir do ponto conhecido, se necessário.
5. Documente impacto, causa, correção e prevenção.
