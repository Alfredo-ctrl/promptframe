const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const storageKey = "promptframe:drafts";
const els = {
  form: $("#promptForm"),
  idea: $("#idea"),
  audience: $("#audience"),
  context: $("#context"),
  limits: $("#limits"),
  format: $("#format"),
  output: $("#promptOutput"),
  score: $("#scoreOutput"),
  status: $("#statusDot"),
  coach: $("#coachList"),
  drafts: $("#draftList"),
  toast: $("#toast"),
  copy: $("#copyButton"),
  save: $("#saveButton"),
  export: $("#exportButton"),
  clear: $("#clearButton"),
  clearDrafts: $("#clearDraftsButton"),
  lang: $("#languageSwitch"),
  sound: $("#soundToggle"),
  canvas: $("#motionField")
};

const translations = {
  es: {
    eyebrow: "Idea suelta -> prompt claro",
    headline: "Convierte una idea borrosa en una instruccion lista para usar.",
    subhead: "Escribe lo que quieres lograr y PromptFrame ordena objetivo, contexto, limites y formato.",
    builderEyebrow: "Builder",
    builderTitle: "Dale forma a tu prompt",
    ideaLabel: "Que quieres lograr?",
    ideaPlaceholder: "Ejemplo: quiero que una IA me ayude a crear una rutina para aprender JavaScript sin aburrirme.",
    audienceLabel: "Para quien es?",
    audiencePlaceholder: "Estudiantes, clientes, yo mismo...",
    formatLabel: "Formato esperado",
    contextLabel: "Contexto util",
    contextPlaceholder: "Datos, herramientas, nivel, estilo, problema real, restricciones de tiempo...",
    limitsLabel: "Limites o reglas",
    limitsPlaceholder: "Sin tecnicismos, maximo 10 pasos, lenguaje casual...",
    toneLegend: "Tono",
    toneClear: "Claro",
    toneFriendly: "Amigable",
    tonePro: "Pro",
    toneCreative: "Creativo",
    generateButton: "Generar prompt",
    clearButton: "Limpiar",
    outputEyebrow: "Salida",
    outputTitle: "Prompt listo",
    copyButton: "Copiar",
    saveButton: "Guardar draft",
    exportButton: "Exportar .md",
    coachEyebrow: "Coach",
    coachTitle: "Preguntas para hacerlo mas fuerte",
    draftsEyebrow: "Drafts",
    draftsTitle: "Guardados en este navegador",
    clearDrafts: "Borrar",
    emptyOutput: "Completa el formulario y genera tu primer prompt.",
    emptyDrafts: "Todavia no hay drafts guardados.",
    copied: "Copiado",
    saved: "Draft guardado",
    exported: "Archivo exportado",
    cleared: "Listo, limpio",
    noPrompt: "Primero genera un prompt",
    soundOn: "sound",
    soundOff: "mute"
  },
  en: {
    eyebrow: "Loose idea -> clear prompt",
    headline: "Turn a blurry idea into an instruction ready to use.",
    subhead: "Write what you want to achieve and PromptFrame arranges goal, context, limits, and format.",
    builderEyebrow: "Builder",
    builderTitle: "Shape your prompt",
    ideaLabel: "What do you want to achieve?",
    ideaPlaceholder: "Example: I want AI to help me build a study routine for JavaScript without getting bored.",
    audienceLabel: "Who is it for?",
    audiencePlaceholder: "Students, clients, myself...",
    formatLabel: "Expected format",
    contextLabel: "Useful context",
    contextPlaceholder: "Data, tools, skill level, style, real problem, time limits...",
    limitsLabel: "Limits or rules",
    limitsPlaceholder: "No jargon, max 10 steps, casual language...",
    toneLegend: "Tone",
    toneClear: "Clear",
    toneFriendly: "Friendly",
    tonePro: "Pro",
    toneCreative: "Creative",
    generateButton: "Generate prompt",
    clearButton: "Clear",
    outputEyebrow: "Output",
    outputTitle: "Ready prompt",
    copyButton: "Copy",
    saveButton: "Save draft",
    exportButton: "Export .md",
    coachEyebrow: "Coach",
    coachTitle: "Questions to make it stronger",
    draftsEyebrow: "Drafts",
    draftsTitle: "Saved in this browser",
    clearDrafts: "Clear",
    emptyOutput: "Complete the form and generate your first prompt.",
    emptyDrafts: "No saved drafts yet.",
    copied: "Copied",
    saved: "Draft saved",
    exported: "File exported",
    cleared: "Clean slate",
    noPrompt: "Generate a prompt first",
    soundOn: "sound",
    soundOff: "mute"
  }
};

const formatLabels = {
  plan: { es: "Plan paso a paso", en: "Step-by-step plan" },
  checklist: { es: "Checklist", en: "Checklist" },
  table: { es: "Tabla comparativa", en: "Comparison table" },
  code: { es: "Codigo o estructura tecnica", en: "Code or technical structure" },
  creative: { es: "Idea creativa", en: "Creative idea" }
};

let language = "es";
let soundEnabled = true;
let audioContext;
let currentPrompt = "";

function t(key) {
  return translations[language][key] || translations.es[key] || key;
}

function getTone() {
  return document.querySelector("input[name='tone']:checked").value;
}

function getFormData() {
  return {
    idea: els.idea.value.trim(),
    audience: els.audience.value.trim(),
    context: els.context.value.trim(),
    limits: els.limits.value.trim(),
    format: els.format.value,
    tone: getTone()
  };
}

function scorePrompt(data) {
  const weights = [
    data.idea.length > 24 ? 34 : data.idea.length > 8 ? 18 : 0,
    data.audience.length > 3 ? 16 : 0,
    data.context.length > 18 ? 24 : data.context.length > 4 ? 12 : 0,
    data.limits.length > 4 ? 14 : 0,
    data.format ? 12 : 0
  ];
  return Math.min(100, weights.reduce((sum, item) => sum + item, 0));
}

function buildCoach(data) {
  const prompts = [];

  if (!data.idea || data.idea.length < 24) {
    prompts.push(language === "es" ? "Que resultado exacto quieres al final?" : "What exact result do you want at the end?");
  }

  if (!data.audience) {
    prompts.push(language === "es" ? "Quien va a usar o leer la respuesta?" : "Who will use or read the answer?");
  }

  if (!data.context || data.context.length < 18) {
    prompts.push(language === "es" ? "Que datos, nivel, herramientas o ejemplos debe conocer la IA?" : "What data, skill level, tools, or examples should the AI know?");
  }

  if (!data.limits) {
    prompts.push(language === "es" ? "Que debe evitar la respuesta?" : "What should the answer avoid?");
  }

  if (prompts.length === 0) {
    prompts.push(language === "es" ? "Buen prompt. Si quieres mas precision, agrega un ejemplo de respuesta ideal." : "Good prompt. For extra precision, add an example of the ideal answer.");
  }

  els.coach.innerHTML = prompts.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

function buildPrompt(data) {
  const formatText = formatLabels[data.format]?.[language] || data.format;

  if (language === "en") {
    return [
      "Act as a helpful specialist.",
      "",
      `Goal: ${data.idea || "Help me clarify this idea."}`,
      `Audience: ${data.audience || "A general user."}`,
      `Context: ${data.context || "Ask me for missing context before giving a final answer."}`,
      `Output format: ${formatText}.`,
      `Tone: ${data.tone}.`,
      `Rules: ${data.limits || "Be clear, practical, and avoid invented facts."}`,
      "",
      "Before answering, briefly check if the request is missing key information. If it is, ask up to 3 focused questions. If it is enough, give the final answer directly."
    ].join("\n");
  }

  return [
    "Actua como un especialista util.",
    "",
    `Objetivo: ${data.idea || "Ayudame a aclarar esta idea."}`,
    `Audiencia: ${data.audience || "Un usuario general."}`,
    `Contexto: ${data.context || "Preguntame lo que falte antes de dar una respuesta final."}`,
    `Formato de salida: ${formatText}.`,
    `Tono: ${data.tone}.`,
    `Reglas: ${data.limits || "Se claro, practico y no inventes datos."}`,
    "",
    "Antes de responder, revisa brevemente si falta informacion clave. Si falta, haz maximo 3 preguntas enfocadas. Si ya es suficiente, responde directo."
  ].join("\n");
}

function updatePreview(generate = false) {
  const data = getFormData();
  const score = scorePrompt(data);
  els.score.value = `${score}%`;
  els.status.classList.toggle("ready", score >= 70);
  buildCoach(data);

  if (generate) {
    currentPrompt = buildPrompt(data);
    els.output.textContent = currentPrompt;
    pulse(els.output);
  }
}

function getDrafts() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || [];
  } catch {
    return [];
  }
}

function setDrafts(drafts) {
  localStorage.setItem(storageKey, JSON.stringify(drafts));
}

function renderDrafts() {
  const drafts = getDrafts();

  if (drafts.length === 0) {
    els.drafts.innerHTML = `<p class="draft-meta">${t("emptyDrafts")}</p>`;
    return;
  }

  els.drafts.innerHTML = drafts.map((draft, index) => `
    <div class="draft-item">
      <div>
        <p class="draft-title">${escapeHtml(draft.title)}</p>
        <p class="draft-meta">${escapeHtml(draft.date)} - ${draft.score}%</p>
      </div>
      <button type="button" data-load-draft="${index}">Open</button>
    </div>
  `).join("");
}

function saveDraft() {
  if (!currentPrompt) {
    showToast(t("noPrompt"));
    playTone("warn");
    return;
  }

  const data = getFormData();
  const score = scorePrompt(data);
  const drafts = getDrafts();
  const title = data.idea ? data.idea.slice(0, 58) : "Untitled prompt";
  drafts.unshift({
    title,
    score,
    prompt: currentPrompt,
    data,
    date: new Date().toLocaleString()
  });
  setDrafts(drafts.slice(0, 6));
  renderDrafts();
  showToast(t("saved"));
  playTone("ok");
}

function loadDraft(index) {
  const draft = getDrafts()[index];
  if (!draft) return;

  els.idea.value = draft.data.idea || "";
  els.audience.value = draft.data.audience || "";
  els.context.value = draft.data.context || "";
  els.limits.value = draft.data.limits || "";
  els.format.value = draft.data.format || "plan";
  const tone = document.querySelector(`input[name='tone'][value="${draft.data.tone}"]`);
  if (tone) tone.checked = true;
  currentPrompt = draft.prompt;
  els.output.textContent = currentPrompt;
  updatePreview(false);
  playTone("tap");
}

async function copyPrompt() {
  if (!currentPrompt) {
    showToast(t("noPrompt"));
    playTone("warn");
    return;
  }

  await navigator.clipboard.writeText(currentPrompt);
  showToast(t("copied"));
  playTone("ok");
}

function exportPrompt() {
  if (!currentPrompt) {
    showToast(t("noPrompt"));
    playTone("warn");
    return;
  }

  const blob = new Blob([`# PromptFrame Export\n\n${currentPrompt}\n`], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `promptframe-${Date.now()}.md`;
  link.click();
  URL.revokeObjectURL(url);
  showToast(t("exported"));
  playTone("ok");
}

function clearForm() {
  els.form.reset();
  currentPrompt = "";
  els.output.textContent = t("emptyOutput");
  updatePreview(false);
  showToast(t("cleared"));
  playTone("tap");
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.toast.classList.remove("show"), 1500);
}

function playTone(type = "tap") {
  if (!soundEnabled) return;

  audioContext ||= new AudioContext();
  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const frequencies = { tap: 310, ok: 520, warn: 150 };

  osc.frequency.value = frequencies[type] || frequencies.tap;
  osc.type = "sine";
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(gain);
  gain.connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

function pulse(element) {
  element.animate(
    [
      { transform: "scale(1)", filter: "brightness(1)" },
      { transform: "scale(1.015)", filter: "brightness(1.18)" },
      { transform: "scale(1)", filter: "brightness(1)" }
    ],
    { duration: 260, easing: "ease-out" }
  );
}

function setLanguage(nextLanguage) {
  language = nextLanguage;
  document.body.dataset.lang = language;
  document.documentElement.lang = language;
  $$("[data-i18n]").forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  $$("[data-i18n-placeholder]").forEach((node) => {
    node.placeholder = t(node.dataset.i18nPlaceholder);
  });
  els.sound.textContent = soundEnabled ? t("soundOn") : t("soundOff");
  if (!currentPrompt) els.output.textContent = t("emptyOutput");
  updatePreview(Boolean(currentPrompt));
  renderDrafts();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#039;"
  })[char]);
}

function initReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("visible");
    });
  }, { threshold: 0.16 });

  $$(".reveal").forEach((node) => observer.observe(node));
}

function initCanvas() {
  const ctx = els.canvas.getContext("2d");
  const points = Array.from({ length: 34 }, (_, index) => ({
    x: Math.random(),
    y: Math.random(),
    speed: 0.001 + (index % 4) * 0.00035,
    size: 2 + (index % 5),
    hue: index % 3
  }));

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    els.canvas.width = window.innerWidth * ratio;
    els.canvas.height = window.innerHeight * ratio;
    els.canvas.style.width = `${window.innerWidth}px`;
    els.canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function draw() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    points.forEach((point, index) => {
      point.x = (point.x + point.speed) % 1;
      const x = point.x * window.innerWidth;
      const y = (point.y + Math.sin(Date.now() * 0.001 + index) * 0.018) * window.innerHeight;
      const colors = ["rgba(255, 119, 95, 0.38)", "rgba(125, 223, 194, 0.4)", "rgba(123, 183, 255, 0.35)"];

      ctx.beginPath();
      ctx.arc(x, y, point.size, 0, Math.PI * 2);
      ctx.fillStyle = colors[point.hue];
      ctx.fill();

      if (index > 0 && index % 2 === 0) {
        const prev = points[index - 1];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(prev.x * window.innerWidth, prev.y * window.innerHeight);
        ctx.strokeStyle = "rgba(21, 21, 21, 0.08)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });
    requestAnimationFrame(draw);
  }

  resize();
  draw();
  window.addEventListener("resize", resize);
}

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  updatePreview(true);
  playTone("ok");
});

["input", "change"].forEach((eventName) => {
  els.form.addEventListener(eventName, () => updatePreview(false));
});

els.copy.addEventListener("click", copyPrompt);
els.save.addEventListener("click", saveDraft);
els.export.addEventListener("click", exportPrompt);
els.clear.addEventListener("click", clearForm);
els.clearDrafts.addEventListener("click", () => {
  setDrafts([]);
  renderDrafts();
  playTone("tap");
});
els.drafts.addEventListener("click", (event) => {
  const button = event.target.closest("[data-load-draft]");
  if (button) loadDraft(Number(button.dataset.loadDraft));
});
els.lang.addEventListener("click", () => {
  setLanguage(language === "es" ? "en" : "es");
  playTone("tap");
});
els.sound.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  els.sound.textContent = soundEnabled ? t("soundOn") : t("soundOff");
  if (soundEnabled) playTone("ok");
});

setLanguage("es");
renderDrafts();
updatePreview(false);
initReveal();
initCanvas();
