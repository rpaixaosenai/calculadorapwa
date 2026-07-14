const displayEl = document.getElementById("display");
const historyEl = document.getElementById("history");
const keysEl = document.querySelector(".keys");
const installBtn = document.getElementById("install-btn");
const installHintEl = document.getElementById("install-hint");

const state = {
  current: "0",
  previous: null,
  operator: null,
  overwrite: false,
};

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
      backspace();
      break;
    default:
      break;
  }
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
evaluateInstallAvailability();
