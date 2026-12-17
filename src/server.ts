/**
 * ============================================================
 * Mini-Prontuario - Servidor HTTP
 * ============================================================
 * Esta semana o servidor e PROPOSITALMENTE simples:
 * um unico arquivo, sem camadas, sem arquitetura.
 * O objetivo e enxergar o HTTP acontecendo.
 *
 * A separacao em camadas chega na Semana 03. Ate la, o que
 * queremos e que voce saiba exatamente o que cada linha faz.
 */
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { db } from "./database";

const app = express();
const PORT = 3000;

// ------------------------------------------------------------
// MIDDLEWARES - executam ANTES das rotas, em ordem
// ------------------------------------------------------------

// Le o corpo da requisicao quando o Content-Type e application/json
// e coloca o resultado em req.body.
// SEM ESTA LINHA, req.body vem `undefined`. Erro numero 1 da turma.
app.use(express.json());

// Serve os arquivos de public/ como conteudo estatico.
// Por isso o frontend e a API vivem na MESMA origem (localhost:3000)
// e nao precisamos falar de CORS ainda.
app.use(express.static("public"));

// ------------------------------------------------------------
// ROTAS
// ------------------------------------------------------------

/** Rota de saude: serve para saber se o servidor esta de pe. */
app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

// ------------------------------------------------------------
// TIPOS E TRADUTORES
// O banco fala snake_case e guarda booleano como 0/1. A API fala
// camelCase e boolean. A traducao acontece AQUI, num lugar so:
// o formato do banco nao vaza para quem consome a API.
// ------------------------------------------------------------
type PatientRow = {
  id: number;
  name: string;
  birth_date: string;
  national_id: string;
  active: number;
  encounter_count: number;
};

type EncounterRow = {
  id: number;
  patient_id: number;
  started_at: string;
  chief_complaint: string;
  notes: string | null;
};

function toPatient(row: PatientRow) {
  return {
    id: row.id,
    name: row.name,
    birthDate: row.birth_date,
    nationalId: row.national_id,
    active: row.active === 1,
    // DERIVADO: contado na hora da consulta, nunca guardado numa coluna.
    encounterCount: row.encounter_count,
  };
}

function toEncounter(row: EncounterRow) {
  return {
    id: row.id,
    patientId: row.patient_id,
    startedAt: row.started_at,
    chiefComplaint: row.chief_complaint,
    notes: row.notes, // string ou null - nunca ""
  };
}

// ------------------------------------------------------------
// VALIDACAO - funcoes puras: texto entra, resposta sai
// ------------------------------------------------------------

/** O dia existe de verdade? (rejeita 2026-02-31, mes 13, etc.) */
function isRealDate(year: number, month: number, day: number): boolean {
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** AAAA-MM-DD */
function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  return isRealDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

/** AAAA-MM-DDTHH:MM */
function isValidIsoDateTime(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  return (
    isRealDate(Number(match[1]), Number(match[2]), Number(match[3])) &&
    hour <= 23 &&
    minute <= 59
  );
}

/** Texto obrigatorio: precisa ser string e ter algo alem de espacos. */
function isFilledText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/**
 * Le o :id da URL. Devolve null se nao for um inteiro positivo.
 * "abc", "-1", "1.5" e "0" viram null -> tratados como "nao existe".
 */
function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return id > 0 ? id : null;
}

// ------------------------------------------------------------
// CONSULTAS (todas parametrizadas: o valor vai em `?`, nunca
// concatenado na string do SQL)
// ------------------------------------------------------------
const PATIENT_SELECT = `
  SELECT p.id, p.name, p.birth_date, p.national_id, p.active,
         (SELECT COUNT(*) FROM encounters e WHERE e.patient_id = p.id)
           AS encounter_count
    FROM patients p
`;

function findPatientById(id: number): PatientRow | undefined {
  return db.prepare(`${PATIENT_SELECT} WHERE p.id = ?`).get(id) as PatientRow | undefined;
}

// ============================================================
// PACIENTES
// ============================================================

/** GET /api/patients -> 200 [ Patient ] */
app.get("/api/patients", (_request, response) => {
  const rows = db.prepare(`${PATIENT_SELECT} ORDER BY p.name`).all() as PatientRow[];
  response.json(rows.map(toPatient));
});

/** GET /api/patients/:id -> 200 Patient | 404 */
app.get("/api/patients/:id", (request, response) => {
  const id = parseId(request.params.id);
  const row = id === null ? undefined : findPatientById(id);

  if (!row) {
    response.status(404).json({ error: "Paciente não encontrado." });
    return;
  }
  response.json(toPatient(row));
});

/** POST /api/patients -> 201 Patient | 400 | 409 (CNS repetido) */
app.post("/api/patients", (request, response) => {
  // Sem Content-Type: application/json, req.body chega `undefined`.
  const body = request.body ?? {};

  if (!isFilledText(body.name)) {
    response.status(400).json({ error: "O nome é obrigatório." });
    return;
  }
  if (typeof body.birthDate !== "string" || !isValidIsoDate(body.birthDate)) {
    response.status(400).json({ error: "birthDate é obrigatório no formato AAAA-MM-DD (data válida)." });
    return;
  }
  if (!isFilledText(body.nationalId)) {
    response.status(400).json({ error: "O CNS (nationalId) é obrigatório." });
    return;
  }

  try {
    const result = db
      .prepare("INSERT INTO patients (name, birth_date, national_id) VALUES (?, ?, ?)")
      .run(body.name.trim(), body.birthDate, body.nationalId.trim());

    const created = findPatientById(Number(result.lastInsertRowid)) as PatientRow;
    response.status(201).json(toPatient(created));
  } catch (error) {
    // national_id e UNIQUE: o proprio banco recusa CNS repetido.
    if ((error as { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE") {
      response.status(409).json({ error: "Já existe um paciente com este CNS." });
      return;
    }
    throw error;
  }
});

// ============================================================
// ATENDIMENTOS (Encounter) - a rota vive DENTRO do paciente:
// um atendimento sempre pertence a alguem.
// ============================================================

/**
 * GET /api/patients/:id/encounters -> 200 [ Encounter ] | 404
 *
 * Ordem: mais recente primeiro. Decidida no SQL (ver README).
 * `id DESC` desempata dois atendimentos no mesmo minuto.
 */
app.get("/api/patients/:id/encounters", (request, response) => {
  const patientId = parseId(request.params.id);

  if (patientId === null || !findPatientById(patientId)) {
    response.status(404).json({ error: "Paciente não encontrado." });
    return;
  }

  const rows = db
    .prepare(
      `SELECT id, patient_id, started_at, chief_complaint, notes
         FROM encounters
        WHERE patient_id = ?
        ORDER BY started_at DESC, id DESC`,
    )
    .all(patientId) as EncounterRow[];

  response.json(rows.map(toEncounter));
});

/** POST /api/patients/:id/encounters -> 201 Encounter | 400 | 404 */
app.post("/api/patients/:id/encounters", (request, response) => {
  const patientId = parseId(request.params.id);

  // 404 primeiro: nao faz sentido validar o corpo de algo que nao existe.
  if (patientId === null || !findPatientById(patientId)) {
    response.status(404).json({ error: "Paciente não encontrado." });
    return;
  }

  const body = request.body ?? {};

  if (!isFilledText(body.chiefComplaint)) {
    response.status(400).json({ error: "A queixa principal (chiefComplaint) é obrigatória." });
    return;
  }
  if (typeof body.startedAt !== "string" || !isValidIsoDateTime(body.startedAt)) {
    response.status(400).json({
      error: "startedAt é obrigatório no formato AAAA-MM-DDTHH:MM (data e hora válidas).",
    });
    return;
  }

  // notes e opcional. Ausente, null, "" ou "   " -> NULL no banco.
  // NULL = "nao existe"; "" seria "existe, e e nada": coisas diferentes.
  let notes: string | null = null;
  if (body.notes !== undefined && body.notes !== null) {
    if (typeof body.notes !== "string") {
      response.status(400).json({ error: "notes, quando enviado, deve ser texto." });
      return;
    }
    notes = body.notes.trim() === "" ? null : body.notes.trim();
  }

  const result = db
    .prepare(
      `INSERT INTO encounters (patient_id, started_at, chief_complaint, notes)
       VALUES (?, ?, ?, ?)`,
    )
    .run(patientId, body.startedAt, body.chiefComplaint.trim(), notes);

  const created = db
    .prepare(
      `SELECT id, patient_id, started_at, chief_complaint, notes
         FROM encounters WHERE id = ?`,
    )
    .get(Number(result.lastInsertRowid)) as EncounterRow;

  response.status(201).json(toEncounter(created));
});

// ------------------------------------------------------------
// TRATADOR DE ERROS - sempre depois das rotas.
// Garante que ate JSON malformado responda { "error": ... } e
// nao uma pagina HTML de erro.
// ------------------------------------------------------------
app.use((error: any, _request: Request, response: Response, _next: NextFunction) => {
  if (error?.type === "entity.parse.failed") {
    response.status(400).json({ error: "JSON inválido no corpo da requisição." });
    return;
  }
  console.error(error);
  response.status(500).json({ error: "Erro interno do servidor." });
});

// ------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`Mini-Prontuario no ar em http://localhost:${PORT}`);
});
