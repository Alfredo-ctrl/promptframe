// Lógica pura de promptframe: conteo de campos, preguntas y plantilla del prompt.
import { formatLabels } from "./i18n.js";

const fieldKeys = ["idea", "audience", "context", "limits"];

const fieldQuestions = {
  es: {
    idea: "Que resultado exacto quieres al final?",
    audience: "Quien va a usar o leer la respuesta?",
    context: "Que datos, nivel, herramientas o ejemplos debe conocer la IA?",
    limits: "Que debe evitar la respuesta?",
    complete: "Buen prompt. Si quieres mas precision, agrega un ejemplo de respuesta ideal."
  },
  en: {
    idea: "What exact result do you want at the end?",
    audience: "Who will use or read the answer?",
    context: "What data, skill level, tools, or examples should the AI know?",
    limits: "What should the answer avoid?",
    complete: "Good prompt. For extra precision, add an example of the ideal answer."
  }
};

const formatQuestions = {
  plan: {
    es: "¿En qué orden van los pasos y qué se logra en cada uno?",
    en: "In what order do the steps go, and what does each one achieve?"
  },
  checklist: {
    es: "¿Cómo se comprueba que cada punto está hecho?",
    en: "How do you check that each item is done?"
  },
  table: {
    es: "¿Qué columnas se comparan y con qué criterio se decide?",
    en: "Which columns are compared, and what decides between them?"
  },
  code: {
    es: "¿En qué lenguaje y con qué herramientas o librerías?",
    en: "In which language, and with which tools or libraries?"
  },
  creative: {
    es: "¿Qué tono y qué referencias debe seguir la respuesta?",
    en: "What tone and references should the answer follow?"
  }
};

export function countCompleted(data, formatTouched) {
  const items = fieldKeys.map((key) => ({
    key,
    done: Boolean((data?.[key] || "").trim())
  }));
  // El select ya trae valor por defecto, así que solo cuenta si el usuario lo tocó.
  items.push({ key: "format", done: Boolean(formatTouched) });

  const done = items.filter((item) => item.done).length;
  return { done, total: items.length, items };
}

export function buildQuestions(data, lang) {
  const locale = lang === "en" ? "en" : "es";
  const text = fieldQuestions[locale];
  const questions = [];

  const idea = (data?.idea || "").trim();
  const audience = (data?.audience || "").trim();
  const context = (data?.context || "").trim();
  const limits = (data?.limits || "").trim();

  if (!idea || idea.length < 24) questions.push(text.idea);
  if (!audience) questions.push(text.audience);
  if (!context || context.length < 18) questions.push(text.context);
  if (!limits) questions.push(text.limits);

  if (questions.length === 0) {
    return [text.complete];
  }

  const formatQuestion = formatQuestions[data?.format]?.[locale];
  if (formatQuestion) questions.push(formatQuestion);

  return questions;
}

export function buildPrompt(data, lang) {
  const locale = lang === "en" ? "en" : "es";
  const formatText = formatLabels[data.format]?.[locale] || data.format;

  if (locale === "en") {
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
