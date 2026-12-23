---
name: spanish-user-copy
description: >-
  Ensures user-facing Spanish is correct, consistent, and concise (UI, toasts,
  alerts, empty states, a11y labels, form/schema validation messages). Use when
  adding or editing Spanish strings, reviewing copy in components or locale
  files, or when the user asks for wording, tone, or proofreading.
---

# Spanish user copy

## When

Any **user-visible** Spanish: screens, components, placeholders, toasts, alerts, accessibility strings, **validation messages** (inline, schema, or i18n files).

**Out of scope**: commit messages, code comments, internal docs, server/API logs (English OK unless product localizes them).

**Project overrides**: If the repo has conventions (e.g. `AGENTS.md`, `CONTRIBUTING.md`, locale/style guide), follow those first — especially short error copy and **never** surfacing raw API strings to users.

## Rules (non-negotiable)

1. **Spanish only** in UI — no mixed English labels (“Login”, “OK”) unless brand term is intentional and documented.
2. **Short** — one idea per sentence; cut filler (“Por favor”, “a continuación”) unless politeness/clarity needs it in a critical step.
3. **One term per concept** — e.g. stick to “correo” _or_ “correo electrónico”; same verb for same action product-wide.
4. **Correct** — accents (café, también), gender agreement, **¿?** on questions.
5. **Parallel tone** — tighten one screen → match sibling screens (settings, lists, errors).

## Orthography & punctuation

- Full questions to user: opening **¿** — `¿Olvidaste tu contraseña?`
- **Sentence case** for buttons/short labels unless design system says otherwise for a component.
- **Ellipsis** `…` (Unicode) only where design already uses “loading / more”; don’t overuse.
- **Numbers/units**: match **target locale** (e.g. es-419 vs es-ES) and **existing** product copy.
- No double spaces, mixed quotes, or typography that fights readability — match file/style around you.

## Concision (order)

1. Drop redundancy — if context = error, don’t prefix “Error:” twice.
2. Buttons = **imperative** — “Guardar”, “Continuar”, “Eliminar”.
3. Toasts / inline errors: **one sentence** unless cause + fix need two short clauses.
4. Lists/menus: **parallel grammar** across siblings.

## Tone

- Direct, calm, helpful — no blame (“Error tuyo”).
- On failure: **action** when true (“Intenta de nuevo”, “Revisa tu conexión”).
- No unexplained jargon — “OTP” only if explained nearby.

## Surfaces

| Surface         | Rule                                            |
| --------------- | ----------------------------------------------- |
| Button          | Imperative, 1–3 words when possible             |
| Screen title    | Noun or short action; no period                 |
| Toast / alert   | Short; no stack traces; no English API payloads |
| Form validation | Same voice; name field + what to fix            |
| Empty state     | One line value + optional short secondary       |

## Workflow (when you change copy)

1. **Search** codebase for same concept (`grep`): “iniciar sesión”, “contraseña”, “correo”, etc.
2. **Reuse** phrase if it fits; if you rename concept, update **all** obvious hits in same change set.
3. **Align** empty states, headers, errors for one feature so product feels unified.

## Anti-patterns

- Verbose legalese or doubled nouns (“Selecciona la opción de selección…”).
- **tú** vs **usted** mixed in one flow — pick one; match existing screens.
- English calques — rephrase to natural Spanish.
- User sees `undefined`, JSON, HTTP codes, dev strings.

## Done checklist

- [ ] Accents + ¿? correct
- [ ] Matches neighbors + search for same feature
- [ ] Buttons imperative and trimmed; errors human, Spanish (per project conventions)
