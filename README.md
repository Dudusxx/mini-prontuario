# Mini-Prontuário

## Atividade 01 — Registrando o Atendimento

**Nível alcançado: 1, 2 e 3** (Essencial, Proficiente e os quatro itens do Avançado).

> Carlos Eduardo Coutinho Barbosa

### Como rodar

```bash
npm install
npm run db:reset   # recria o banco com 8 pacientes e 4 atendimentos fictícios
npm run dev        # http://localhost:3000
npm run check      # tsc --noEmit (tipos)
```

Para testar a API sem o navegador, abra `requests.http` (extensão REST Client). Os casos 10 a 21 cobrem a atividade; cada um diz o status esperado.

### O que foi feito, por nível

**Nível 1 — Essencial**

- `database/schema.sql`: tabela `encounters` com `FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE` e um índice em `(patient_id, started_at)`.
- `GET /api/patients/:id/encounters` → `200 [Encounter]` ou `404`.
- `POST /api/patients/:id/encounters` → `201`, `400` ou `404`. Valida `chiefComplaint` (obrigatório, não pode ser só espaços) e `startedAt` (`AAAA-MM-DDTHH:MM`, e a data precisa **existir**: `2026-02-31` e hora `25` são recusadas).
- `notes` ausente, `null`, `""` ou só espaços é salvo como `NULL` (nunca como string vazia).
- Todo SQL é parametrizado (`?`); nenhuma concatenação de valores do usuário. Um `:id` como `1 OR 1=1` vira 404.
- Para o 404 ser possível, também foram implementadas as rotas de pacientes do Encontro 2 (`GET /api/patients`, `GET /api/patients/:id`, `POST /api/patients`).
- `requests.http` com sucesso e erro para cada rota.

**Nível 2 — Proficiente**

- Tela de detalhe do paciente (`#/patients/:id`) com a lista de atendimentos, feita com estado + render. `fetch` só existe em `api.js`.
- Formulário de novo atendimento: o `<form>` tem `novalidate` de propósito, para que a mensagem exibida seja a **do backend**.
- 404 tratado no frontend com mensagem amigável e link de volta (`ApiError.status === 404`).
- Componente `.encounter-item` em BEM, só com tokens (`var(--...)`), testado em 375px: sem rolagem horizontal, texto longo quebra (`overflow-wrap: anywhere`) e a data quebra de linha se faltar espaço.
- Também foram fechadas as lacunas do Encontro 1 (`STATE-1`, `STATE-2`, `RENDER-1`, `CSS-1`, `CSS-2`) e `API-1`.

**Nível 3 — Avançado**

- **Carregando × erro × não encontrado**: três campos separados em `state.detail` (`isLoading`, `errorMessage`, `notFound`), cada um com sua tela. A lista de pacientes também separa `isLoading` de `errorMessage`.
- **Ordenação — decidida no SQL** (`ORDER BY started_at DESC, id DESC`). Justificativa:
  1. `startedAt` em ISO 8601 ordena corretamente como texto, então o SQL resolve sem conversão.
  2. Uma única fonte da ordem: o frontend só exibe o que chega. Se a ordenação estivesse no JS, cada cliente (tela, app, relatório) teria de reimplementá-la e poderia divergir.
  3. O índice `(patient_id, started_at)` já entrega os dados quase ordenados.
  4. `id DESC` desempata dois atendimentos no mesmo minuto, para a ordem ser determinística.
     Custo: após criar um atendimento, o frontend recarrega a lista em vez de inserir localmente, para não duplicar a regra de ordem.
- **Contador derivado, nunca guardado**: no cartão do paciente, `encounterCount` vem de `SELECT COUNT(*)` na própria consulta (não existe coluna); na tela de detalhe, o contador é `encounters.length` (`getState().encounterCount`).
- **Diagrama do fluxo** abaixo.

### Fluxo: evento → ação → estado → render → API

```
  usuário envia o formulário
        │
        ▼
  app.js  ── setSubmitting(true) ─────────────► state.js ──notify()──► render.js (botão "Salvando…")
     │
     ├── createEncounter(id, dados) ──► api.js ──POST──► servidor
     │                                                      │  400 → { "error": "..." }
     │          ◄──────── ApiError(mensagem do backend) ◄───┘
     │                │
     │                └─► setFormError(msg) ─► state.js ──notify()──► render.js (caixa de erro)
     │
     └── (201) listEncounters(id) ──► api.js ──GET──► servidor (já ordenado pelo SQL)
                    │
                    └─► setEncounters(lista) ─► state.js ──notify()──► render.js ─► DOM
```

### Estrutura das rotas

| Método | Rota                           | Respostas                    |
| ------ | ------------------------------ | ---------------------------- |
| GET    | `/api/patients`                | 200 (com `encounterCount`)   |
| GET    | `/api/patients/:id`            | 200, 404                     |
| POST   | `/api/patients`                | 201, 400, 409 (CNS repetido) |
| GET    | `/api/patients/:id/encounters` | 200, 404                     |
| POST   | `/api/patients/:id/encounters` | 201, 400, 404                |

Erros sempre no formato `{ "error": "mensagem" }`, inclusive JSON malformado.

### Decisões que valem registrar

- **404 antes de 400** no POST: não faz sentido validar o corpo para um paciente que não existe.
- **Tradução na borda**: o banco fala `snake_case` e `0/1`; a API fala `camelCase` e `boolean`. A conversão (`toPatient`, `toEncounter`) fica num lugar só.
- **Rotas por hash** (`#/patients/3`) em vez de biblioteca: o escopo é fechado, e o hash dispensa configuração no servidor.

### Autoavaliação (5 linhas)

A maior dificuldade do projeto foi manter a separação rígida de responsabilidades entre `api.js`, `state.js` e `render.js`, evitando chamadas de rede ou regras de negócio fora do lugar durante a implementação das rotas por hash e do formulário de atendimento. No backend, o ponto que exigiu mais atenção foi validar datas reais no formato `AAAA-MM-DDTHH:MM` (recusando dias inexistentes como `2026-02-31`), normalizar `notes` vazio para `NULL` e garantir o retorno `404` antes do `400` sem quebrar o padrão `{ "error": "..." }` em JSON malformado. Para destravar, centralizei a conversão `snake_case`/`camelCase` na borda, deixei a ordenação apenas no SQL (`ORDER BY started_at DESC, id DESC`) e separei `isLoading`, `errorMessage` e `notFound` no estado da tela.

---

# Mini-Prontuário (documentação original do projeto-base)

Projeto-fio da **Semana 01** de Programação para Internet II (TEC.1052) — IFPI, Campus Teresina Central.

Um prontuário eletrônico deliberadamente pequeno: **pacientes** e, ao final da semana, **atendimentos**. O vocabulário (`Patient`, `Encounter`) é inspirado no padrão HL7 FHIR — não vamos implementar FHIR, apenas nomear como o mercado nomeia.

---

## Antes da primeira aula

```bash
node -v          # precisa ser 22 ou maior
npm install
npm run db:reset # cria database/prontuario.db com 8 pacientes fictícios
npm run dev      # sobe em http://localhost:3000
```

Abra <http://localhost:3000>. Você deve ver o cabeçalho do Mini-Prontuário, o campo de busca e **uma lista vazia** — isso é esperado: as lacunas de código ainda não foram preenchidas.

Teste também <http://localhost:3000/api/health> — deve responder `{"status":"ok"}`.

### Extensões recomendadas do VS Code

| Extensão                              | Para quê                                        |
| ------------------------------------- | ----------------------------------------------- |
| REST Client (`humao.rest-client`)     | Executar o `requests.http` sem sair do editor   |
| SQLite Viewer (`qwtel.sqlite-viewer`) | Abrir `database/prontuario.db` e ver as tabelas |
| Error Lens (`usernamehw.errorlens`)   | Ver o erro do TypeScript na própria linha       |

---

## Mapa do projeto

```
mini-prontuario/
├── database/
│   ├── schema.sql        estrutura das tabelas
│   ├── seed.sql          dados fictícios
│   └── prontuario.db     gerado por `npm run db:reset` (não versionado)
├── public/               tudo que o navegador recebe
│   ├── index.html        estrutura da página
│   ├── css/
│   │   ├── tokens.css    design tokens — as decisões de design com nome
│   │   ├── base.css      reset, tipografia, esqueleto
│   │   └── components.css componentes de domínio em BEM
│   ├── js/
│   │   ├── api.js        ÚNICO arquivo que fala com a rede
│   │   ├── state.js      o estado e as ações — não conhece o DOM
│   │   ├── render.js     desenha o estado — não decide nada
│   │   └── app.js        orquestra: evento → ação → estado → render
│   └── mock/patients.json  usado no Encontro 1
├── scripts/reset-db.ts
├── src/
│   ├── database.ts       conexão SQLite
│   └── server.ts         rotas HTTP (um arquivo só, sem camadas — por enquanto)
└── requests.http         casos de teste da API
```

## O fluxo do frontend

```
  usuário digita
        │
        ▼
  app.js  ──chama──►  state.js       (a ação muda o estado)
                          │
                          │ notify()
                          ▼
                      render.js      (a tela é redesenhada)
                          │
                          ▼
                         DOM
```

**O estado muda. A tela é consequência.**

## As lacunas

Procure por `TODO` no projeto. Elas estão numeradas na ordem em que serão resolvidas:

| Marca                   | Arquivo                             | Quando                 |
| ----------------------- | ----------------------------------- | ---------------------- |
| `TODO STATE-1`          | `public/js/state.js`                | Encontro 1 — Prática 1 |
| `TODO RENDER-1`         | `public/js/render.js`               | Encontro 1 — Prática 1 |
| `TODO STATE-2`          | `public/js/state.js`                | Encontro 1 — Prática 2 |
| `TODO CSS-1` e `CSS-2`  | `public/css/components.css`         | Encontro 1 — Prática 3 |
| `TODO 1`                | `src/server.ts`                     | Encontro 2 — Prática 1 |
| `TODO 2` / `TODO API-1` | `src/server.ts`, `public/js/api.js` | Encontro 2 — Prática 2 |
| `TODO 3`                | `src/server.ts`                     | Encontro 2 — Prática 3 |
| `TODO ATIVIDADE 1`      | `database/schema.sql`               | Atividade extraclasse  |

## Regra de escopo da semana

Nenhuma biblioteca além destas: `express`, `better-sqlite3`, `tsx`, `typescript` e o Bootstrap por CDN.

Isso vale para você **e para a IA**. Se o assistente sugerir Prisma, Zod, React, `body-parser`, `dotenv` ou `cors`, ele respondeu a uma pergunta que não é a nossa.

## Problemas comuns

| Sintoma                                        | Causa provável                                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `req.body` é `undefined`                       | Falta `app.use(express.json())`, ou o cliente não mandou `Content-Type: application/json`       |
| `SQLITE_ERROR: no such table`                  | Rode `npm run db:reset`                                                                         |
| `npm install` falha em `better-sqlite3`        | Node desatualizado ou faltam ferramentas de build. Veja a seção de plano B no guia do professor |
| A página carrega mas a lista fica vazia        | Esperado antes de resolver `TODO RENDER-1`                                                      |
| `Cannot use import statement outside a module` | Faltou `type="module"` na tag `<script>`                                                        |
