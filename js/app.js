const displayEl = document.getElementById("display");
const historyEl = document.getElementById("history");
const historyListEl = document.getElementById("history-list");
const historyPanelEl = document.getElementById("history-panel");
const toggleHistoryBtn = document.getElementById("toggle-history-btn");
const clearHistoryBtn = document.getElementById("clear-history-btn");
const keysEl = document.querySelector(".keys");
const installBtn = document.getElementById("install-btn");
const installHintEl = document.getElementById("install-hint");

const HISTORY_STORAGE_KEY = "calculadora-pwa-history";
const MAX_HISTORY_ITEMS = 20;

const operatorLabels = {
  "+": "+",
  "-": "-",
  "*": "x",
  "/": "÷",
};

const state = {
  current: "0",
  previous: null,
  operator: null,
  overwrite: false,
  history: loadHistory(),
  historyVisible: false,
};

function loadHistory() {
  try {
    const savedHistory = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!savedHistory) {
      return [];
    }

    const parsedHistory = JSON.parse(savedHistory);
    return Array.isArray(parsedHistory) ? parsedHistory : [];
  } catch (error) {
    console.warn("Não foi possível carregar o histórico", error);
    return [];
  }
}

function saveHistory() {
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(state.history));
  } catch (error) {
    console.warn("Não foi possível salvar o histórico", error);
  }
}

function renderHistory() {
  if (!historyListEl) {
    return;
  }

  historyListEl.innerHTML = "";

  if (state.history.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "history-empty";
    emptyItem.textContent = "Nenhuma conta guardada ainda.";
    historyListEl.appendChild(emptyItem);
    return;
  }

  state.history.forEach((entry) => {
    const item = document.createElement("li");
    item.className = "history-item";

    const expression = document.createElement("span");
    expression.className = "history-expression";
    expression.textContent = entry.expression;

    const result = document.createElement("strong");
    result.className = "history-result";
    result.textContent = `= ${entry.result}`;

    item.append(expression, result);
    historyListEl.appendChild(item);
  });
}

function renderHistoryVisibility() {
  if (!historyPanelEl || !toggleHistoryBtn) {
    return;
  }

  historyPanelEl.classList.toggle("is-hidden", !state.historyVisible);
  toggleHistoryBtn.textContent = state.historyVisible ? "Ocultar histórico" : "Mostrar histórico";
  toggleHistoryBtn.setAttribute("aria-expanded", String(state.historyVisible));
}

function addHistoryEntry(expression, result) {
  state.history = [
    {
      expression,
      result,
    },
    ...state.history,
  ].slice(0, MAX_HISTORY_ITEMS);

  saveHistory();
  renderHistory();
}

function clearHistory() {
  state.history = [];
  saveHistory();
  renderHistory();
}

const formatNumber = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return "Erro";
  }

  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 10,
  }).format(number);
};

const updateScreen = () => {
  displayEl.textContent = state.current === "Erro" ? state.current : formatNumber(state.current);

  if (state.previous !== null && state.operator) {
    historyEl.textContent = `${formatNumber(state.previous)} ${state.operator.replace("*", "x").replace("/", "÷")}`;
  } else {
    historyEl.textContent = "";
  }
};

const clearAll = () => {
  state.current = "0";
  state.previous = null;
  state.operator = null;
  state.overwrite = false;
  updateScreen();
};

const inputNumber = (digit) => {
  if (state.current === "Erro") {
    state.current = "0";
  }

  if (state.overwrite) {
    state.current = digit;
    state.overwrite = false;
    updateScreen();
    return;
  }

  state.current = state.current === "0" ? digit : state.current + digit;
  updateScreen();
};

const inputDecimal = () => {
  if (state.current === "Erro") {
    state.current = "0";
  }

  if (state.overwrite) {
    state.current = "0.";
    state.overwrite = false;
    updateScreen();
    return;
  }

  if (!state.current.includes(".")) {
    state.current += ".";
    updateScreen();
  }
};

const compute = () => {
  if (state.previous === null || state.operator === null) {
    return;
  }

  const a = Number(state.previous);
  const b = Number(state.current);

  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    state.current = "Erro";
    state.previous = null;
    state.operator = null;
    state.overwrite = true;
    updateScreen();
    return;
  }

  let result;
  switch (state.operator) {
    case "+":
      result = a + b;
      break;
    case "-":
      result = a - b;
      break;
    case "*":
      result = a * b;
      break;
    case "/":
      result = b === 0 ? NaN : a / b;
      break;
    default:
      return;
  }

  state.current = Number.isFinite(result) ? String(result) : "Erro";

  if (Number.isFinite(result)) {
    addHistoryEntry(
      `${formatNumber(a)} ${operatorLabels[state.operator]} ${formatNumber(b)}`,
      formatNumber(result),
    );
  }

  state.previous = null;
  state.operator = null;
  state.overwrite = true;
  updateScreen();
};

const chooseOperator = (op) => {
  if (state.current === "Erro") {
    return;
  }

  if (state.previous !== null && !state.overwrite) {
    compute();
  }

  state.previous = state.current;
  state.operator = op;
  state.overwrite = true;
  updateScreen();
};

const toggleSign = () => {
  if (state.current === "0" || state.current === "Erro") {
    return;
  }

  state.current = state.current.startsWith("-") ? state.current.slice(1) : `-${state.current}`;
  updateScreen();
};

const toPercent = () => {
  if (state.current === "Erro") {
    return;
  }

  state.current = String(Number(state.current) / 100);
  updateScreen();
};

const backspace = () => {
  if (state.overwrite || state.current === "Erro") {
    state.current = "0";
    state.overwrite = false;
    updateScreen();
    return;
  }

  state.current = state.current.length > 1 ? state.current.slice(0, -1) : "0";
  updateScreen();
};

keysEl.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const value = button.dataset.value;

  switch (action) {
    case "number":
      inputNumber(value);
      break;
    case "decimal":
      inputDecimal();
      break;
    case "operator":
      chooseOperator(value);
      break;
    case "equals":
      compute();
      break;
    case "clear":
      clearAll();
      break;
    case "sign":
      toggleSign();
      break;
    case "percent":
      toPercent();
      break;
    case "delete":
      clearAll();
      break;
    default:
      break;
  }
});

toggleHistoryBtn.addEventListener("click", () => {
  state.historyVisible = !state.historyVisible;
  renderHistoryVisibility();
});

clearHistoryBtn.addEventListener("click", () => {
  clearHistory();
});

document.addEventListener("keydown", (event) => {
  const { key } = event;

  if (/^[0-9]$/.test(key)) {
    inputNumber(key);
    return;
  }

  if (key === "." || key === ",") {
    inputDecimal();
    return;
  }

  if (["+", "-", "*", "/"].includes(key)) {
    chooseOperator(key);
    return;
  }

  if (key === "Enter" || key === "=") {
    event.preventDefault();
    compute();
    return;
  }

  if (key === "Backspace") {
    backspace();
    return;
  }

  if (key === "Delete") {
    clearAll();
    return;
  }

  if (key === "Escape") {
    clearAll();
  }
});

let deferredPrompt;

const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

const setInstallHint = (message, isWarning = false) => {
  installHintEl.textContent = message;
  installHintEl.classList.toggle("is-warning", isWarning);
};

const evaluateInstallAvailability = () => {
  if (isStandalone) {
    installBtn.style.display = "none";
    setInstallHint("Aplicativo já está em modo instalado.");
    return;
  }

  if (!window.isSecureContext) {
    installBtn.style.display = "none";
    setInstallHint("Para instalar no celular, acesse por HTTPS (ou localhost no próprio aparelho).", true);
    return;
  }

  if (isIos) {
    installBtn.style.display = "none";
    setInstallHint("No Safari: Compartilhar > Adicionar à Tela de Início.");
    return;
  }

  setInstallHint("Se disponível, o botão de instalação aparecerá automaticamente.");
};

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredPrompt = event;
  installBtn.style.display = "inline-flex";
  setInstallHint("Pronto para instalar: toque em Instalar app.");
});

installBtn.addEventListener("click", async () => {
  if (!deferredPrompt) {
    setInstallHint("Instalação ainda não disponível neste navegador/contexto.", true);
    return;
  }

  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.style.display = "none";
  setInstallHint("Instalação concluída ou dispensada.");
});

window.addEventListener("appinstalled", () => {
  installBtn.style.display = "none";
  deferredPrompt = null;
  setInstallHint("Aplicativo instalado com sucesso.");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./sw.js");
    } catch (error) {
      console.error("Falha ao registrar service worker", error);
    }
  });
}

updateScreen();
renderHistory();
renderHistoryVisibility();
evaluateInstallAvailability();
