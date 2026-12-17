## Interação 1 — Implementação da Atividade 01 (Encounter, níveis 1 a 3)

- **Ferramenta/modelo:** Claude (chat, claude.ai)
- **Prompt:** enviado o enunciado da Atividade 01 (PDF) e o `01-projeto-base.zip`, com o pedido "como devo começar para realizar esse projeto".
- **O que a IA produziu:** `database/schema.sql` (tabela `encounters`), `src/server.ts`, README.
- **Escopo de bibliotecas respeitado:** nenhuma dependência nova no `package.json`

### V.E.R.M.

- **Verifica**
  - `npx tsc --noEmit` sem erros.
  - Testes de API com `curl`: `GET` 200/404; `POST` 201 (com e sem `notes`, `notes` só com espaços → `null`), 400 (queixa ausente, queixa só com espaços, `startedAt` em formato errado, `2026-02-31`, hora 25, `notes` numérico, JSON quebrado), 404 (paciente 9999, `:id` = `abc` e `1 OR 1=1`).
  - Teste de navegador (Playwright/Chromium) em 375px: lista → detalhe → erro do backend no formulário → sucesso → contador 2→3 → voltar → 404 amigável → falha de rede; sem rolagem horizontal; `<img onerror>` digitado na queixa **não** executou.
  - ✏️ Rodem vocês também no seu computador e cole aqui a saída de `npm run check` = > PS C:\Users\edcou\Downloads\01-projeto-base-atividade01\01-projeto-base> npm run check > mini-prontuario@1.0.0 check > tsc --noEmit > e
    `npm run db:reset` =
    > mini-prontuario@1.0.0 db:reset
    > tsx scripts/reset-db.ts

> Banco recriado em C:\Users\edcou\Downloads\01-projeto-base-atividade01\01-projeto-base\database\prontuario.db Pacientes inseridos: 8.

- **Explica:** ✏️
- **Reduz:** ✏️ não há biblioteca de rotas nem de datas
- **Marca:** ✏️

### O que EU decidi

✏️ Escolher ordenar no SQL (e a justificativa), manter `novalidate` no formulário, manter 404 antes de 400.

### Registro de falhas

- Durante os testes, o primeiro teste de TypeScript acusou erro com `noUncheckedIndexedAccess` ao desestruturar o resultado do `match`; foi corrigido lendo `match[4]`/`match[5]` explicitamente.
