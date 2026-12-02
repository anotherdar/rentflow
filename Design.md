---
name: "RentFlow — Ultra-Minimalist Dark"
description: "High-contrast dark design system for RentFlow mobile car rental, built on flat surfaces, crisp Space Grotesk & Geist typography, zero drop shadows, and #FFAA00 primary action accents."
---

## Overview

RentFlow is an ultra-minimalist mobile car rental service engineered for speed and clarity. The interface strips away decorative clutter so drivers can authenticate, browse vehicles, lock in dates, and sign a digital contract in seconds. Every screen relies on stark dark-mode contrast, flat tonal surfaces, crisp geometric typography, and unmistakable amber-gold (`#FFAA00`) primary actions.

## Colors

The palette preserves RentFlow's exact dark-mode foundation (`#121212` canvas, `#1E1E1E` flat cards, `#FFFFFF` primary text, and `#FFAA00` primary action buttons) paired with neutral tonal steps for hierarchy and high-contrast semantic status tokens.

- **Primary (`#FFAA00`):** High-visibility amber-gold reserved strictly for primary actions ("Sign In", "Rent", "Confirm Reservation", "Sign & Accept Contract") and active category states. Paired with `#121212` (`on-primary`) for maximum legibility.
- **Surfaces (`#121212`, `#1E1E1E`):** Flat, shadowless dark surfaces. `#121212` (`surface`) forms the app canvas; `#1E1E1E` (`surface-container`) defines flat cards, inputs, and breakdown boxes.
- **Signature Canvas (`#FFFFFF`):** Crisp white rectangular touch surface dedicated exclusively to handwritten contract signatures, paired with `#121212` ink.

```yaml
colors:
  primary: "#FFAA00"
  on-primary: "#121212"
  primary-hover: "#FFB952"
  primary-container: "#452B00"
  on-primary-container: "#FFDDB4"
  surface: "#121212"
  on-surface: "#FFFFFF"
  surface-container: "#1E1E1E"
  on-surface-container: "#FFFFFF"
  surface-container-high: "#2A2A2A"
  on-surface-variant: "#ADABAA"
  outline: "#5F5E5E"
  outline-variant: "#313030"
  signature-canvas: "#FFFFFF"
  on-signature-canvas: "#121212"
  success: "#21C45D"
  on-success: "#002109"
  success-container: "#003915"
  on-success-container: "#6BFF8F"
  error: "#FF5451"
  on-error: "#410004"
```

## Typography

**Space Grotesk** delivers sharp, geometric precision for headings, vehicle titles, and pricing figures, while **Geist** keeps body copy, form labels, and rental terms effortless to scan on mobile screens. **Space Mono** is reserved for tabular numbers, license IDs, and itemized cost breakdowns.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Space Grotesk"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Geist"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Space Grotesk"
    fontSize: 15px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Geist"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Geist"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Space Mono"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile-first single-column fluid layout sized for `390px` viewports with `20px` horizontal page padding and a strict `4px` / `8px` spacing grid. Cards, inputs, and action buttons align to full-width tracks with `12px`–`16px` vertical gaps and generous breathing room between distinct functional sections.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

RentFlow is strictly flat: **zero drop shadows** (`shadow-none`) across all cards, buttons, inputs, and overlays. Hierarchy is achieved exclusively through tonal surface stepping (`#121212` canvas to `#1E1E1E` flat cards and `#2A2A2A` secondary controls) and subtle `1px` `outline-variant` (`#313030`) hairline borders where interactive boundaries need definition.

## Shapes

Crisp, modern geometry with controlled corner radii: `8px` for inputs and compact pills, `12px` for cards, buttons, and the signature canvas, and `9999px` (`full`) for category filter pills and status badges.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are immediate and mechanical. Button presses and filter pill switches respond within `100ms` with crisp color transitions; no decorative loops, bounce curves, or layout-shifting animations.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Direct, concise, action-oriented copy in sentence case (except proper nouns and vehicle trims). Buttons name the exact outcome ("Sign In", "Rent", "Confirm Reservation", "Sign & Accept Contract"). Dates use `MMM DD, YYYY` (e.g., `Dec 04, 2026`), currency uses `$XX/day` and `$XXX.00`, and all numeric figures use `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`

## Do's and Don'ts

- **Do** keep every card, button, input, and badge completely flat (`shadow-none`).
- **Do** use `#FFAA00` (`bg-primary`) exclusively for primary CTA buttons, active filter pills, and key brand accents, always paired with `#121212` (`text-on-primary`).
- **Don't** add drop shadows, gradients, glassmorphism, `backdrop-blur`, or decorative glow effects.
- **Don't** use arbitrary hex codes or generic Tailwind palette colors in screen HTML.
