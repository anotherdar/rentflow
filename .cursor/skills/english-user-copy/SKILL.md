---
name: english-user-copy
description: >-
  Ensures user-facing English is correct, consistent, and concise (UI, toasts,
  alerts, empty states, a11y labels, form/schema validation messages). Use when
  adding or editing English strings, reviewing copy in components or locale
  files, or when the user asks for wording, tone, or proofreading.
---

# English user copy

## When

Any **user-visible** English: screens, components, placeholders, toasts, alerts, accessibility strings, **validation messages** (inline, schema, or i18n files).

**Out of scope**: commit messages, code comments, internal docs, server/API logs (leave as-is unless product localizes them).

**Project overrides**: If the repo has conventions (e.g. `AGENTS.md`, `CONTRIBUTING.md`, locale/style guide), follow those first — especially short error copy and **never** surfacing raw API strings to users.

## Rules (non-negotiable)

1. **English only** in UI — no mixed other-language labels unless a brand term is intentional and documented.
2. **Short** — one idea per sentence; cut filler (“Please”, “kindly”, “simply”) unless politeness/clarity needs it in a critical step.
3. **One term per concept** — e.g. stick to “email” _or_ “email address”; same verb for the same action product-wide (“Sign in” _or_ “Log in”).
4. **Correct** — spelling, agreement, apostrophes, and **?** on questions.
5. **Parallel tone** — tighten one screen → match sibling screens (settings, lists, errors).

## Orthography & punctuation

- Full questions to the user end with **?** — `Forgot your password?`
- **Sentence case** for buttons/short labels unless the design system says otherwise for a component.
- **Ellipsis** `…` (Unicode) only where design already uses “loading / more”; don’t overuse.
- **Numbers/units**: match **target locale** (e.g. en-US vs en-GB) and **existing** product copy.
- No double spaces, mixed quotes, or typography that fights readability — match the file/style around you.
- **Contractions**: pick one register per flow and match existing screens (“can’t” _or_ “cannot”).

## Concision (order)

1. Drop redundancy — if context = error, don’t prefix “Error:” twice.
2. Buttons = **imperative** — “Save”, “Continue”, “Delete”.
3. Toasts / inline errors: **one sentence** unless cause + fix need two short clauses.
4. Lists/menus: **parallel grammar** across siblings.

## Tone

- Direct, calm, helpful — no blame (“Your mistake”).
- On failure: **action** when true (“Try again”, “Check your connection”).
- No unexplained jargon — “OTP” only if explained nearby.

## Surfaces

| Surface         | Rule                                         |
| --------------- | -------------------------------------------- |
| Button          | Imperative, 1–3 words when possible          |
| Screen title    | Noun or short action; no period              |
| Toast / alert   | Short; no stack traces; no raw API payloads  |
| Form validation | Same voice; name the field + what to fix     |
| Empty state     | One line of value + optional short secondary |

## Workflow (when you change copy)

1. **Search** the codebase for the same concept (`grep`): “sign in”, “password”, “email”, etc.
2. **Reuse** the phrase if it fits; if you rename a concept, update **all** obvious hits in the same change set.
3. **Align** empty states, headers, and errors for one feature so the product feels unified.

## Anti-patterns

- Verbose legalese or doubled nouns (“Select the selection option…”).
- Mixed register in one flow — casual and stiff side by side; match existing screens.
- Calques from another language — rephrase to natural English.
- User sees `undefined`, JSON, HTTP codes, or dev strings.

## Done checklist

- [ ] Spelling, grammar, and ? correct
- [ ] Matches neighbors + search for the same feature
- [ ] Buttons imperative and trimmed; errors human, English (per project conventions)
