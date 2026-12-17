/**
 * ============================================================
 * RENDERIZAÇÃO
 * ------------------------------------------------------------
 * Este arquivo desenha o estado na tela. E só isso.
 *
 * REGRA DE OURO: aqui não se DECIDE nada.
 * Não se filtra, não se ordena, não se calcula regra de negócio.
 * Ele recebe o que deve aparecer e coloca na tela.
 *
 * Um bom `render` é burro de propósito. Toda a inteligência
 * mora no estado.
 * ============================================================
 */

/* ------------------------------------------------------------
   SEGURANÇA - por que escapar o texto?
   ------------------------------------------------------------
   Vamos montar HTML com `innerHTML`. Se o nome de um paciente
   fosse `<img src=x onerror="alert(1)">`, o navegador executaria
   esse código. Isso se chama XSS.
   Escapar significa: transformar caractere de marcação em texto.
   Voltaremos a isso com calma em OWASP Top 10.
   ------------------------------------------------------------ */
function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** 1991-03-14  ->  14/03/1991 */
function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

/** 2026-08-24T09:30  ->  24/08/2026 09:30  (um split e um template string bastam) */
function formatDateTime(isoDateTime) {
  const [date, time] = isoDateTime.split("T");
  return `${formatDate(date)} ${time}`;
}

/** Monta o HTML de UM cartão de paciente. */
function patientCardTemplate(patient) {
  const cardModifier = patient.active ? "" : " patient-card--inactive";
  const badgeModifier = patient.active ? "status-badge--active" : "status-badge--inactive";
  const badgeLabel = patient.active ? "Ativo" : "Inativo";

  return `
    <li class="patient-card${cardModifier}">
      <div class="d-flex justify-content-between align-items-start gap-2">
        <h2 class="patient-card__name">
          <a class="patient-card__link" href="#/patients/${patient.id}">${escapeHtml(patient.name)}</a>
        </h2>
        <span class="status-badge ${badgeModifier}">${badgeLabel}</span>
      </div>
      <p class="patient-card__meta">
        Nascimento: ${formatDate(patient.birthDate)}
      </p>
      <p class="patient-card__meta patient-card__id">
        CNS ${escapeHtml(patient.nationalId)} · #${patient.id}
      </p>
      <p class="patient-card__counter">${patient.encounterCount} atendimento(s)</p>
    </li>
  `;
}

/** Tela de "nada encontrado". */
function emptyStateTemplate(searchTerm) {
  const complement = searchTerm
    ? `Nenhum paciente corresponde a “${escapeHtml(searchTerm)}”.`
    : "Nenhum paciente cadastrado ainda.";

  return `
    <li>
      <div class="empty-state">
        <p class="empty-state__title">Nada por aqui</p>
        <p class="m-0">${complement}</p>
      </div>
    </li>
  `;
}

/**
 * TODO RENDER-1 (Encontro 1, Prática 1)
 * Desenhe a lista de pacientes dentro do elemento `container`.
 *
 * Passos:
 *   1. se `patients` estiver vazio, use emptyStateTemplate(searchTerm)
 *   2. senão, transforme cada paciente em HTML com patientCardTemplate
 *      e junte tudo numa única string
 *   3. coloque o resultado em container.innerHTML
 *
 * Dica: `patients.map(...).join("")`
 *
 * Repare que redesenhamos a lista INTEIRA a cada mudança. Para
 * oito pacientes isso é instantâneo e o código fica trivial.
 * Para dez mil linhas com foco e rolagem, não seria — e é
 * exatamente esse problema que o React resolve. Você vai
 * entender o React muito melhor depois de ter vivido isso.
 */
export function renderPatientList(patients, searchTerm, container) {
  if (patients.length === 0) {
    container.innerHTML = emptyStateTemplate(searchTerm);
    return;
  }
  container.innerHTML = patients.map(patientCardTemplate).join("");
}

/** Atualiza o contador de resultados. */
export function renderCounter(visibleCount, totalCount, container) {
  container.textContent =
    visibleCount === totalCount
      ? `${totalCount} paciente(s) no prontuário`
      : `${visibleCount} de ${totalCount} paciente(s)`;
}

/** Mensagem enquanto os dados não chegaram. */
export function renderLoading(container) {
  container.innerHTML = `
    <li>
      <div class="empty-state">
        <p class="empty-state__title">Carregando…</p>
        <p class="m-0">Buscando os pacientes.</p>
      </div>
    </li>
  `;
}

/** Mensagem quando a comunicação falhou. */
export function renderError(message, container) {
  container.innerHTML = `
    <li>
      <div class="empty-state">
        <p class="empty-state__title">Algo deu errado</p>
        <p class="m-0">${escapeHtml(message)}</p>
      </div>
    </li>
  `;
}

/* ============================================================
   TELA DE DETALHE DO PACIENTE (Atividade 01)
   ============================================================ */

/** Alterna qual das duas telas está visível. */
export function renderView(view, listViewElement, detailViewElement) {
  listViewElement.hidden = view !== "list";
  detailViewElement.hidden = view !== "detail";
}

/** Monta o HTML de UM atendimento (componente .encounter-item). */
function encounterItemTemplate(encounter) {
  const notesHtml = encounter.notes
    ? `<p class="encounter-item__notes">${escapeHtml(encounter.notes)}</p>`
    : `<p class="encounter-item__notes encounter-item__notes--empty">Conduta ainda não registrada.</p>`;

  return `
    <li class="encounter-item">
      <div class="encounter-item__header">
        <time class="encounter-item__date" datetime="${escapeHtml(encounter.startedAt)}">
          ${escapeHtml(formatDateTime(encounter.startedAt))}
        </time>
        <span class="encounter-item__id">#${encounter.id}</span>
      </div>
      <p class="encounter-item__complaint">${escapeHtml(encounter.chiefComplaint)}</p>
      ${notesHtml}
    </li>
  `;
}

/** Lista de atendimentos, ou o aviso de que ainda não há nenhum. */
export function renderEncounterList(encounters, container) {
  if (encounters.length === 0) {
    container.innerHTML = `
      <li>
        <div class="empty-state">
          <p class="empty-state__title">Nenhum atendimento ainda</p>
          <p class="m-0">Use o formulário acima para registrar o primeiro.</p>
        </div>
      </li>
    `;
    return;
  }
  container.innerHTML = encounters.map(encounterItemTemplate).join("");
}

/**
 * Desenha a tela de detalhe inteira a partir do estado.
 * Os QUATRO casos são mutuamente exclusivos: carregando, 404, erro, ok.
 * O formulário NÃO é redesenhado (senão o que a pessoa digitou se perderia):
 * ele só é mostrado/escondido e tem a mensagem de erro e o botão atualizados.
 */
export function renderDetail(state, els) {
  const { detail, form } = state;

  els.status.hidden = true;
  els.content.hidden = true;
  els.header.innerHTML = "";

  if (detail.isLoading) {
    els.status.hidden = false;
    els.status.innerHTML = `
      <div class="empty-state">
        <p class="empty-state__title">Carregando…</p>
        <p class="m-0">Buscando o paciente e seus atendimentos.</p>
      </div>`;
    return;
  }

  if (detail.notFound) {
    els.status.hidden = false;
    els.status.innerHTML = `
      <div class="empty-state">
        <p class="empty-state__title">Paciente não encontrado</p>
        <p class="m-0">Esse paciente não existe ou foi removido.
          <a href="#/">Voltar para a lista</a>.</p>
      </div>`;
    return;
  }

  if (detail.errorMessage) {
    els.status.hidden = false;
    els.status.innerHTML = `
      <div class="empty-state">
        <p class="empty-state__title">Algo deu errado</p>
        <p class="m-0">${escapeHtml(detail.errorMessage)}</p>
      </div>`;
    return;
  }

  // --- caso feliz ---
  const { patient, encounters } = detail;
  els.content.hidden = false;

  els.header.innerHTML = `
    <h2 class="detail-header__name">${escapeHtml(patient.name)}</h2>
    <p class="detail-header__meta">
      Nascimento: ${formatDate(patient.birthDate)} ·
      CNS ${escapeHtml(patient.nationalId)} · #${patient.id}
    </p>`;

  els.counter.textContent = `(${state.encounterCount})`;
  renderEncounterList(encounters, els.list);

  els.formError.hidden = !form.errorMessage;
  els.formError.textContent = form.errorMessage ?? "";
  els.submitButton.disabled = form.isSubmitting;
  els.submitButton.textContent = form.isSubmitting ? "Salvando…" : "Registrar atendimento";
}
