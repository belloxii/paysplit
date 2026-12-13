# Phase 5 — Frontend, Figma and accessibility acceptance

## Implemented in this change

- Added shared responsive safeguards for narrow content, long financial references, cards, form controls and data tables.
- Added a consistent high-visibility keyboard focus indicator.
- Added reduced-motion support for users who request less animation.
- Raised touch-target sizing for coarse-pointer controls and navigation.
- Added Chromium browser acceptance tests for the public landing, login, registration and password-recovery screens at 320, 360, 390, 768, 1024 and 1440 CSS-pixel widths.
- Added automated checks for page-level horizontal overflow, labelled form inputs, the main landmark, keyboard focus visibility and the login password-visibility control.
- Added the browser suite to frontend CI after the production build.

## Automated acceptance

Run from the repository root:

```bash
pnpm install
pnpm --filter @paysplit/web build
pnpm --filter @paysplit/web exec playwright install chromium
pnpm --filter @paysplit/web test:e2e
```

The Playwright suite starts the built Next.js application on port 3000. Set `CI=1` in CI environments to enable CI reporting and retry behavior.

## Still requires manual / environment acceptance

- Compare actual desktop and mobile screenshots with the supplied Figma PDF pages. Automated viewport tests do not prove pixel parity.
- Exercise authenticated user and admin screens using representative test accounts and API responses at desktop, tablet and mobile widths.
- Verify data tables, modal focus containment, keyboard-only workflows, screen-reader announcements, contrast and touch targets on actual devices.
- Test Dojah and Flutterwave sandbox workflows; browser UI tests do not replace provider round-trip and financial-ledger acceptance.
- Confirm the deployed environment, SMTP delivery, migrations and API response states.

No provider, KYC, salary-allocation or ledger behavior is changed by Phase 5.
