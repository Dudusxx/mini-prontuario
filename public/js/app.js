/**
 * ============================================================
 * ORQUESTRAÇÃO
 * ------------------------------------------------------------
 * Este arquivo é o maestro. Ele não guarda estado e não desenha
 * nada sozinho. Ele apenas:
 *
 *   1. liga eventos do usuário às AÇÕES do estado
 *   2. manda a tela ser redesenhada quando o estado muda
 *   3. dispara as cargas de dados (via api.js)
 *
 * O fluxo é sempre o mesmo, e sempre em um sentido só:
 *
 *   evento  ->  ação  ->  estado  ->  render  ->  tela
 *
 * Nunca o contrário. A tela nunca é a fonte da verdade.
 * ============================================================
 */
import { listPatients, getPatient, listEncounters, createEncounter } from "./api.js";
import {
  subscribe, getState,
  setPatients, setSearchTerm, setOnlyActive, setError,
  showList, openDetail, setDetail, setDetailNotFound, setDetailError, setEncounters,
  setSubmitting, setFormError,
} from "./state.js";
import {
  renderPatientList, renderCounter, renderLoading, renderError,
  renderView, renderDetail,
} from "./render.js";

/* --- Os elementos que existem na página. Buscamos UMA vez. --- */
const searchInput = document.querySelector("#search-input");
const onlyActiveInput = document.querySelector("#only-active-input");
const patientListElement = document.querySelector("#patient-list");
const resultCounterElement = document.querySelector("#result-counter");

const listViewElement = document.querySelector("#list-view");
const detailViewElement = document.querySelector("#detail-view");
const encounterForm = document.querySelector("#encounter-form");
const startedAtInput = document.querySelector("#started-at-input");

const detailElements = {
  header: document.querySelector("#detail-header"),
  status: document.querySelector("#detail-status"),
  content: document.querySelector("#detail-content"),
  counter: document.querySelector("#encounter-counter"),
  list: document.querySelector("#encounter-list"),
  formError: document.querySelector("#form-error"),
  submitButton: document.querySelector("#submit-button"),
};

/** Tela de lista. Carregando e erro são casos separados. */
function renderListView(state) {
  if (state.errorMessage) {
    renderError(state.errorMessage, patientListElement);
    resultCounterElement.textContent = "";
    return;
  }

  if (state.isLoading) {
    renderLoading(patientListElement);
    resultCounterElement.textContent = "";
    return;
  }

  renderPatientList(state.visiblePatients, state.searchTerm, patientListElement);
  renderCounter(state.visiblePatients.length, state.patients.length, resultCounterElement);
}

/**
 * A ÚNICA função que desenha a tela inteira.
 * Ela é chamada toda vez que o estado muda — e apenas por isso.
 */
function renderApp(state) {
  renderView(state.view, listViewElement, detailViewElement);

  if (state.view === "detail") {
    renderDetail(state, detailElements);
  } else {
    renderListView(state);
  }
}

/* --- Eventos do usuário viram AÇÕES, nunca alterações de DOM --- */
searchInput.addEventListener("input", (event) => {
  setSearchTerm(event.target.value);
});

onlyActiveInput.addEventListener("change", (event) => {
  setOnlyActive(event.target.checked);
});

encounterForm.addEventListener("submit", async (event) => {
  event.preventDefault(); // sem isto o navegador recarregaria a página
  const patientId = getState().selectedPatientId;
  const data = new FormData(encounterForm);

  setFormError(null);
  setSubmitting(true);

  try {
    await createEncounter(patientId, {
      startedAt: data.get("startedAt"),
      chiefComplaint: data.get("chiefComplaint"),
      notes: data.get("notes"),
    });
    // Recarregamos a lista: a ORDEM é decidida pelo servidor (SQL),
    // então a fonte da verdade continua sendo uma só.
    const encounters = await listEncounters(patientId);
    if (getState().selectedPatientId === patientId) {
      setEncounters(encounters);
      resetEncounterForm();
    }
  } catch (error) {
    setFormError(error.message); // a mensagem que veio do backend
  } finally {
    setSubmitting(false);
  }
});

/* --- Sempre que o estado mudar, a tela é redesenhada --- */
subscribe(renderApp);

/* ------------------------------------------------------------
   CARGAS DE DADOS
   ------------------------------------------------------------ */
async function loadPatients() {
  try {
    setPatients(await listPatients());
  } catch (error) {
    setError(error.message);
  }
}

async function loadDetail(patientId) {
  openDetail(patientId);
  resetEncounterForm();

  try {
    const [patient, encounters] = await Promise.all([
      getPatient(patientId),
      listEncounters(patientId),
    ]);
    // Se a pessoa já navegou para outro paciente, descarta esta resposta.
    if (getState().selectedPatientId !== patientId) return;
    setDetail(patient, encounters);
  } catch (error) {
    if (getState().selectedPatientId !== patientId) return;
    if (error.status === 404) {
      setDetailNotFound(); // mensagem amigável, não uma tela quebrada
    } else {
      setDetailError(error.message);
    }
  }
}

/** Limpa o formulário e sugere "agora" como data/hora (AAAA-MM-DDTHH:MM, hora local). */
function resetEncounterForm() {
  encounterForm.reset();
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  startedAtInput.value = local.toISOString().slice(0, 16);
}

/* ------------------------------------------------------------
   ROTAS pelo hash da URL (sem biblioteca):
     #/                  -> lista
     #/patients/3        -> detalhe do paciente 3
   ------------------------------------------------------------ */
function route() {
  const match = /^#\/patients\/(\d+)$/.exec(window.location.hash);

  if (match) {
    loadDetail(Number(match[1]));
  } else {
    showList();
    loadPatients(); // recarrega: os contadores podem ter mudado
  }
}

window.addEventListener("hashchange", route);

/* --- Carga inicial --- */
renderApp(getState());
route();
