import { translations } from "./i18n.js";
import { countCompleted, buildQuestions, buildPrompt } from "./prompt-core.js";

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
  fieldsCount: $("#fieldsCount"),
  fieldsList: $("#fieldsList"),
  status: $("#statusDot"),
  coach: $("#coachList"),
  drafts: $("#draftList"),
  toast: $("#toast"),
  copy: $("#copyButton"),
  save: $("#saveButton"),
  export: $("#exportButton"),
  clear: $("#clearButton"),
  clearDrafts: $("#clearDraftsButton"),
  lang: $("#languageSwitch")
};

let language = "es";
// Solo contamos el formato si el usuario lo cambia, porque el select ya trae uno por defecto.
let formatTouched = false;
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

function renderFields(data, formatTouched) {
  const result = countCompleted(data, formatTouched);
  els.fieldsCount.textContent = language === "es"
    ? `${result.done}/5 campos`
    : `${result.done}/5 fields`;
  els.fieldsList.innerHTML = result.items.map((item) => {
    const label = t("field" + item.key[0].toUpperCase() + item.key.slice(1));
    return `<li class="${item.done ? "done" : ""}">${escapeHtml(label)}</li>`;
  }).join("");
  return result;
}

function updatePreview(generate = false) {
  const data = getFormData();
  const result = renderFields(data, formatTouched);
  els.status.classList.toggle("ready", result.done === 5);
  els.coach.innerHTML = buildQuestions(data, language)
    .map((item) => `<li>${escapeHtml(item)}</li>`).join("");

  if (generate) {
    currentPrompt = buildPrompt(data, language);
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
        <p class="draft-meta">${escapeHtml(draft.date)}${typeof draft.completed === "number" ? ` - ${draft.completed}/5` : ""}</p>
      </div>
      <button type="button" data-load-draft="${index}">Open</button>
    </div>
  `).join("");
}

function saveDraft() {
  if (!currentPrompt) {
    showToast(t("noPrompt"));
    return;
  }

  const data = getFormData();
  const completed = countCompleted(data, formatTouched).done;
  const drafts = getDrafts();
  const title = data.idea ? data.idea.slice(0, 58) : "Untitled prompt";
  drafts.unshift({
    title,
    completed,
    prompt: currentPrompt,
    data,
    date: new Date().toLocaleString()
  });
  setDrafts(drafts.slice(0, 6));
  renderDrafts();
  showToast(t("saved"));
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
  formatTouched = true;
  currentPrompt = draft.prompt;
  els.output.textContent = currentPrompt;
  updatePreview(false);
}

async function copyPrompt() {
  if (!currentPrompt) {
    showToast(t("noPrompt"));
    return;
  }

  await navigator.clipboard.writeText(currentPrompt);
  showToast(t("copied"));
}

function exportPrompt() {
  if (!currentPrompt) {
    showToast(t("noPrompt"));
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
}

function clearForm() {
  els.form.reset();
  currentPrompt = "";
  formatTouched = false;
  els.output.textContent = t("emptyOutput");
  updatePreview(false);
  showToast(t("cleared"));
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.toast.classList.remove("show"), 1500);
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

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  updatePreview(true);
});

["input", "change"].forEach((eventName) => {
  els.form.addEventListener(eventName, () => updatePreview(false));
});

els.format.addEventListener("change", () => {
  formatTouched = true;
  updatePreview(false);
});

els.copy.addEventListener("click", copyPrompt);
els.save.addEventListener("click", saveDraft);
els.export.addEventListener("click", exportPrompt);
els.clear.addEventListener("click", clearForm);
els.clearDrafts.addEventListener("click", () => {
  setDrafts([]);
  renderDrafts();
});
els.drafts.addEventListener("click", (event) => {
  const button = event.target.closest("[data-load-draft]");
  if (button) loadDraft(Number(button.dataset.loadDraft));
});
els.lang.addEventListener("click", () => {
  setLanguage(language === "es" ? "en" : "es");
});

setLanguage("es");
renderDrafts();
updatePreview(false);
initReveal();
