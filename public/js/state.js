/**
 * ============================================================
 * ESTADO
 * ------------------------------------------------------------
 * Este arquivo guarda a resposta para: "o que a tela precisa
 * mostrar agora?"
 *
 * REGRA DE OURO: este arquivo NÃO conhece o DOM.
 * Se você escrever `document` aqui, algo saiu do lugar.
 * Teste mental: se eu apagasse o index.html inteiro, este
 * arquivo ainda faria sentido? Tem que fazer.
 * ============================================================
 */

/**
 * O estado. Uma única fonte da verdade.
 *
 * Repare no que NÃO está aqui: a lista filtrada.
 * A lista filtrada é CONSEQUÊNCIA de `patients` + `searchTerm`.
 * Guardar consequência no estado é criar duas verdades que
 * um dia vão discordar entre si.
 */
const state = {
  // --- tela de lista ---
  patients: [],
  searchTerm: "",
  onlyActive: false,
  isLoading: true,
  errorMessage: null,

  // --- navegação: qual tela está aberta? ---
  view: "list", // "list" | "detail"
  selectedPatientId: null,

  // --- tela de detalhe do paciente ---
  // Carregando, erro e "não existe" são três coisas DIFERENTES, cada
  // uma com seu campo. Misturá-las num só "status" esconde bugs.
  detail: {
    patient: null,
    encounters: [],
    isLoading: false,
    errorMessage: null,
    notFound: false,
  },

  // --- formulário de novo atendimento ---
  form: {
    isSubmitting: false,
    errorMessage: null,
  },
};

/** Quem quer ser avisado quando o estado mudar. */
const listeners = [];

/**
 * Registra um interessado nas mudanças de estado.
 * @param {(state: object) => void} listener
 */
export function subscribe(listener) {
  listeners.push(listener);
}

/** Avisa todo mundo que o estado mudou. */
function notify() {
  const snapshot = getState();
  listeners.forEach((listener) => listener(snapshot));
}

/**
 * Devolve uma FOTOGRAFIA do estado, já com os dados derivados.
 * Devolvemos uma cópia para que ninguém de fora consiga alterar
 * o estado por acidente.
 */
export function getState() {
  return {
    ...state,
    visiblePatients: getVisiblePatients(),
    // DERIVADO: o número de atendimentos é o tamanho da lista, não um
    // campo guardado. Uma verdade só: a lista.
    encounterCount: state.detail.encounters.length,
  };
}

/* ------------------------------------------------------------
   DADOS DERIVADOS
   ------------------------------------------------------------ */

/**
 * Calcula quais pacientes devem aparecer, combinando os filtros.
 * Isto é uma função pura: mesma entrada, mesma saída, sem efeito
 * colateral. Fácil de testar, fácil de confiar.
 */
export function getVisiblePatients() {
  const term = state.searchTerm.trim().toLowerCase();

  return state.patients.filter((patient) => {
    const matchesTerm = patient.name.toLowerCase().includes(term);
    const matchesStatus = state.onlyActive ? patient.active : true;
    return matchesTerm && matchesStatus;
  });
}

/* ------------------------------------------------------------
   AÇÕES - as únicas autorizadas a mudar o estado
   ------------------------------------------------------------ */

/**
 * TODO STATE-1 (Encontro 1, Prática 1)
 * Guarde a lista recebida no estado, marque que o carregamento
 * terminou, limpe qualquer mensagem de erro anterior — e avise
 * os interessados.
 *
 * Três linhas de atribuição e uma chamada de notify().
 */
export function setPatients(patients) {
  state.patients = patients;
  state.isLoading = false;
  state.errorMessage = null;
  notify();
}

/**
 * TODO STATE-2 (Encontro 1, Prática 2)
 * Guarde o termo de busca e avise os interessados.
 */
export function setSearchTerm(term) {
  state.searchTerm = term;
  notify();
}

/** Liga/desliga o filtro de pacientes ativos. */
export function setOnlyActive(onlyActive) {
  state.onlyActive = onlyActive;
  notify();
}

/** Registra uma falha para a tela poder mostrar. */
export function setError(message) {
  state.errorMessage = message;
  state.isLoading = false;
  notify();
}

/* ------------------------------------------------------------
   AÇÕES DE NAVEGAÇÃO E DETALHE (Atividade 01 — Encounter)
   ------------------------------------------------------------ */

/** Volta para a lista de pacientes. */
export function showList() {
  state.view = "list";
  state.selectedPatientId = null;
  notify();
}

/** Abre a tela de detalhe de um paciente, no estado "carregando". */
export function openDetail(patientId) {
  state.view = "detail";
  state.selectedPatientId = patientId;
  state.detail = {
    patient: null,
    encounters: [],
    isLoading: true,
    errorMessage: null,
    notFound: false,
  };
  state.form = { isSubmitting: false, errorMessage: null };
  notify();
}

/** Os dados do detalhe chegaram. */
export function setDetail(patient, encounters) {
  state.detail = { patient, encounters, isLoading: false, errorMessage: null, notFound: false };
  notify();
}

/** O paciente não existe (404). Não é "erro técnico": tem mensagem própria. */
export function setDetailNotFound() {
  state.detail = { patient: null, encounters: [], isLoading: false, errorMessage: null, notFound: true };
  notify();
}

/** Falha técnica ao carregar o detalhe (rede, 500...). */
export function setDetailError(message) {
  state.detail = { patient: null, encounters: [], isLoading: false, errorMessage: message, notFound: false };
  notify();
}

/** Substitui só a lista de atendimentos (após registrar um novo). */
export function setEncounters(encounters) {
  state.detail = { ...state.detail, encounters };
  notify();
}

/** Formulário: envio em andamento (desabilita o botão). */
export function setSubmitting(isSubmitting) {
  state.form = { ...state.form, isSubmitting };
  notify();
}

/** Formulário: mostra a mensagem que veio do backend (ou limpa com null). */
export function setFormError(message) {
  state.form = { ...state.form, errorMessage: message };
  notify();
}
