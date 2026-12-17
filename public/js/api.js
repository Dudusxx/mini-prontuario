/**
 * ============================================================
 * CAMADA DE COMUNICAÇÃO
 * ------------------------------------------------------------
 * Este é o ÚNICO arquivo do frontend autorizado a chamar `fetch`.
 *
 * Por quê? Porque no dia em que a URL mudar, o servidor exigir
 * um cabeçalho de autenticação, ou o formato do erro mudar, você
 * quer abrir UM arquivo — não caçar `fetch` espalhado em cinco.
 *
 * Ninguém aqui fora precisa saber que existe HTTP. Quem chama
 * `listPatients()` recebe uma lista de pacientes. Ponto.
 * ============================================================
 */

/**
 * A fonte dos dados.
 *
 * ENCONTRO 1: apontava para um arquivo JSON estático (mock/patients.json).
 * ENCONTRO 2: agora aponta para a API real — e nada mais no
 * frontend precisou mudar. Promessa cumprida.
 */
const PATIENTS_URL = "/api/patients";

/**
 * Erro de comunicação com a API. Carrega o status HTTP para que a
 * interface possa distinguir "não existe" (404) de "deu defeito".
 */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * Faz a requisição e devolve o JSON, ou lança ApiError.
 *
 * Por que centralizar aqui?
 *   - `fetch` só lança erro se a REDE falhar. 404/400/500 chegam como
 *     resposta "normal": é preciso olhar `response.ok`.
 *   - Quando o servidor recusa (400, 404, 409), ele manda no corpo
 *     { "error": "mensagem útil" }. Repassamos ESSA mensagem em vez
 *     de inventar um texto genérico.
 */
async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new ApiError("Não foi possível conectar ao servidor. Verifique sua conexão.", 0);
  }

  if (!response.ok) {
    let message = `Falha na requisição (HTTP ${response.status}).`;
    try {
      const body = await response.json();
      if (body && typeof body.error === "string") message = body.error;
    } catch {
      // corpo vazio ou não-JSON: fica a mensagem genérica
    }
    throw new ApiError(message, response.status);
  }

  return response.json();
}

/** Opções comuns de um POST com corpo JSON. */
function jsonPost(payload) {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  };
}

/**
 * Busca a lista de pacientes.
 * @returns {Promise<Array<{id:number,name:string,birthDate:string,nationalId:string,active:boolean,encounterCount:number}>>}
 */
export function listPatients() {
  return request(PATIENTS_URL);
}

/**
 * Busca um paciente específico. Lança ApiError (status 404) se não existir.
 * @param {number} id
 */
export function getPatient(id) {
  return request(`${PATIENTS_URL}/${id}`);
}

/**
 * TODO API-1 (Encontro 2, Prática 2) — cadastra um paciente.
 * @param {{name:string,birthDate:string,nationalId:string}} patient
 */
export function createPatient(patient) {
  return request(PATIENTS_URL, jsonPost(patient));
}

/**
 * Lista os atendimentos de um paciente (mais recentes primeiro —
 * a ordem vem pronta do servidor).
 * @param {number} patientId
 * @returns {Promise<Array<{id:number,patientId:number,startedAt:string,chiefComplaint:string,notes:string|null}>>}
 */
export function listEncounters(patientId) {
  return request(`${PATIENTS_URL}/${patientId}/encounters`);
}

/**
 * Registra um atendimento. Em 400, a mensagem do backend sobe no ApiError.
 * @param {number} patientId
 * @param {{startedAt:string,chiefComplaint:string,notes?:string}} encounter
 */
export function createEncounter(patientId, encounter) {
  return request(`${PATIENTS_URL}/${patientId}/encounters`, jsonPost(encounter));
}
