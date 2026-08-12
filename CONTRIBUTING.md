# Contribuição

## Fluxo de branches

- Nunca desenvolva diretamente em `main`.
- Use `feat/`, `fix/`, `content/` ou `chore/` seguido de um nome curto.
- Abra pull request pequeno, com contexto, risco, evidência de teste e migration quando aplicável.
- Exija ao menos uma aprovação e todos os checks verdes antes do merge.
- Use squash merge e apague a branch depois do merge.

No GitHub, proteja `main`: pull request obrigatório, uma aprovação, conversas resolvidas, branch atualizada e check `quality` obrigatório. A configuração de proteção é administrativa e não pode ser imposta apenas por arquivos do repositório.

## Critérios de revisão

- A interface não promete conteúdo ou métricas inexistentes.
- Autorização e validação estão no servidor.
- Alteração de schema possui migration versionada e plano de rollback.
- Regras novas possuem teste unitário; fluxos críticos possuem teste E2E.
- Teclado, foco, nomes acessíveis e contraste foram verificados.
- Nenhuma chave, e-mail real, transcrição ou outro dado pessoal foi adicionado ao Git.
