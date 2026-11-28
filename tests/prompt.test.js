// Test de promptframe: conteo honesto de campos, preguntas según formato y
// que el prompt armado incluya lo que se escribió.
import test from "node:test";
import assert from "node:assert/strict";
import { countCompleted, buildQuestions, buildPrompt } from "../src/prompt-core.js";

const empty = { idea: "", audience: "", context: "", limits: "", format: "plan", tone: "claro y directo" };
const full = {
  idea: "quiero una rutina para aprender JavaScript sin aburrirme",
  audience: "yo mismo",
  context: "nivel básico, 30 minutos al día",
  limits: "sin tecnicismos, máximo 10 pasos",
  format: "plan",
  tone: "claro y directo"
};

test("countCompleted con todo vacío es 0/5", () => {
  const result = countCompleted(empty, false);
  assert.equal(result.done, 0);
  assert.equal(result.total, 5);
  assert.equal(result.items.length, 5);
});

test("countCompleted con todo lleno y formato tocado es 5/5", () => {
  assert.equal(countCompleted(full, true).done, 5);
});

test("countCompleted con solo la idea es 1/5 y el formato sin tocar no cuenta", () => {
  const result = countCompleted({ ...empty, idea: "aprender JavaScript" }, false);
  assert.equal(result.done, 1);
  assert.equal(result.items.find((item) => item.key === "idea").done, true);
  assert.equal(result.items.find((item) => item.key === "format").done, false);
});

test("countCompleted ignora campos con solo espacios", () => {
  const result = countCompleted({ ...empty, idea: "   " }, false);
  assert.equal(result.done, 0);
});

test("countCompleted con formato tocado y resto vacío es 1/5", () => {
  const result = countCompleted(empty, true);
  assert.equal(result.done, 1);
  assert.equal(result.items.find((item) => item.key === "format").done, true);
});

test("buildPrompt incluye la idea y el formato elegido", () => {
  const prompt = buildPrompt(full, "es");
  assert.ok(prompt.includes("quiero una rutina para aprender JavaScript"));
  assert.ok(prompt.includes("Formato de salida"));
  assert.ok(prompt.includes("Plan paso a paso"));
});

test("buildPrompt con campos vacíos deja el hueco claro en vez de inventar", () => {
  const prompt = buildPrompt(empty, "es");
  assert.ok(prompt.includes("Ayudame a aclarar esta idea."));
});

test("buildPrompt en inglés usa las etiquetas en inglés", () => {
  const prompt = buildPrompt(full, "en");
  assert.ok(prompt.includes("Goal:"));
  assert.ok(prompt.includes("Step-by-step plan"));
});

test("buildQuestions para formato código pregunta por el lenguaje", () => {
  const questions = buildQuestions({ ...empty, format: "code" }, "es");
  assert.ok(questions.some((q) => q.includes("lenguaje")));
});

test("buildQuestions para formato plan pregunta por el orden de los pasos", () => {
  const questions = buildQuestions({ ...empty, format: "plan" }, "es");
  assert.ok(questions.some((q) => q.includes("orden")));
});

test("buildQuestions pregunta distinto según el formato", () => {
  assert.ok(buildQuestions({ ...empty, format: "checklist" }, "es").some((q) => q.includes("comprueba")));
  assert.ok(buildQuestions({ ...empty, format: "table" }, "es").some((q) => q.includes("columnas")));
  assert.ok(buildQuestions({ ...empty, format: "creative" }, "es").some((q) => q.includes("tono")));
});

test("buildQuestions en inglés pregunta por el lenguaje para formato código", () => {
  const questions = buildQuestions({ ...empty, format: "code" }, "en");
  assert.ok(questions.some((q) => q.includes("language")));
});

test("buildQuestions pide precisión cuando la idea o el contexto son cortos", () => {
  const questions = buildQuestions({ ...empty, idea: "aprender JS", context: "nivel básico" }, "es");
  assert.ok(questions.some((q) => q.includes("resultado exacto")));
  assert.ok(questions.some((q) => q.includes("Que datos")));
});

test("buildQuestions con todo completo solo sugiere agregar un ejemplo", () => {
  const questions = buildQuestions(full, "es");
  assert.equal(questions.length, 1);
  assert.ok(questions[0].includes("ejemplo de respuesta ideal"));
});
