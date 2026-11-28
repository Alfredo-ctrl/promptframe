# PromptFrame

PromptFrame es una página que me ayuda a armar prompts claros sin pelearme con el texto en blanco. Le escribo la idea suelta y me devuelve un prompt ordenado: objetivo, audiencia, contexto, límites, formato y tono.

No genera nada por sí sola: solo rellena la plantilla con lo que yo escribo. Si un campo está vacío, el prompt sale con un hueco claro en vez de inventar algo.

## Qué hace

- Arma el prompt con los campos que lleno: idea, audiencia, contexto, límites, formato y tono.
- Muestra cuántos campos llevo completados (x/5) con una checklist visible.
- Sugiere preguntas concretas cuando falta contexto, distintas según el formato elegido: plan, checklist, tabla, código o creativo.
- Guarda drafts en el navegador y los deja cargar de nuevo.
- Exporta el prompt a un archivo .md.
- Interfaz en español e inglés.

## Cómo correrlo

Corro:

```bash
npm run check
npm run serve
```

y visito `http://127.0.0.1:5297`.

(La página usa módulos ES, así que hay que servirla por HTTP; abrir
`index.html` directo no funciona.)

## Tests

Están en `tests/` y se corren con:

```bash
npm test
```

## Autor

Alfredo Ramos Olivan
