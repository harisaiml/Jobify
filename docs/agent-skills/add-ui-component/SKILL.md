---
name: add-ui-component
description: Add or change a UI component in Jobify's neo-brutalist design system. Use for any new component, variant, or page section.
---

# Add a UI component

1. Check `src/components/` for an existing component or variant first. Extend before creating.
2. Style only with tokens (`--lime`, `--pink`, `--purple`, `--ink`, `--paper`, `--white`) and the shared `shadow-hard` utilities. No hardcoded hex, no gradients, no blur, no border-radius (except carousel dots and timeline bullets).
3. Fonts: Archivo Black for headings, Space Mono for everything else. Nothing else.
4. Every interactive element: keyboard reachable, visible focus state, hover lifts, active presses, honors `prefers-reduced-motion`. Disabled and loading states included.
5. Typed props, variants via a single `variant` prop, no business logic inside the component.
6. Copy: plain language, active voice, CTAs say exactly what happens ("Upload resume", not "Submit"). Errors say what went wrong and how to fix it. Empty states invite an action.
7. Check contrast: black text on lime and pink, white on purple.
8. Verify at 375px and 1440px. Add a unit/RTL test for behavior and variants; add to e2e if it is part of a core flow.
9. Before finishing, apply the `frontend-design` skill's self-critique: remove one decorative thing that isn't earning its place.
