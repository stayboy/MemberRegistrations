# Research — USSD → mobile UI: Flutter vs React Native (Expo) for this stack

**Date:** 2026-12-25. **Status:** research note, not a spec. Nothing here is settled until it
survives the grill + spec review + owner approval the repo requires (AGENTS §1–2). Primary
sources only for external claims; UNVERIFIED marks whatever no primary source settled.

## Verdict

**React Native via Expo (managed workflow, pinned SDK, New Architecture only), using Fluent 2
_tokens_ ported into thin RN primitives — not `@fluentui/react-components` (web DOM), and not
`@fluentui/react-native` as a load-bearing kit.** Neither Flutter nor RN has official Microsoft
Fluent components on mobile, so on Fluent both score 1/3 and the decision is made elsewhere:
RN keeps the TypeScript/Zod→OpenAPI contract, TanStack Query, and the Playwright screenshot
habit; Flutter's only Fluent route is a third-party, single-maintainer, Windows-desktop Dart
package on top of a full language rewrite. Capacitor/PWA (actual Fluent web in a WebView) is
the honest runner-up contingency — scored below — if Fluent-component fidelity ever outweighs
native behaviour.

Local version context (verified): RN 0.84 (Feb 2026, Hermes V1 default, React 19.2.3)
[reactnative.dev/blog/2026/02/11/react-native-0.84](https://reactnative.dev/blog/2026/02/11/react-native-0.84);
RN 0.82 made New Architecture the only architecture
[reactnative.dev/blog/2025/10/08/react-native-0.82](https://reactnative.dev/blog/2025/10/08/react-native-0.82);
Flutter docs reflect Flutter 3.50
[docs.flutter.dev/testing/overview](https://docs.flutter.dev/testing/overview);
`fluent_ui` 4.18.2+1, 17 Dec 2026 [pub.dev/packages/fluent_ui](https://pub.dev/packages/fluent_ui).
This repo: React 19.3.1, `@fluentui/react-components ^9.75.1`, TanStack Query 5, TS 5.9.3
(`ui/package.json`). Note the skew: local React 19.3.1 vs RN 0.84's React 19.2.3 — pin the
Expo SDK/RN pair at round preflight, never assume parity (exact current SDK↔RN pairing is
UNVERIFIED).

## Scoring (criteria and weights fixed before scores, from this repo's constraints)

Weights: TS/code reuse 20% (small TS team; Zod→OpenAPI is the contract; TanStack Query in
`ui/`), team skill/longevity 15%, distribution/OTA 15% (expensive data, low-end Android —
update size is a product feature), Fluent fidelity 15% (AGENTS §16; capped because no
candidate offers official Fluent mobile components, so it can only discriminate on tokens),
mock/screenshot workflow 10% and testing 10% (signed-mock approval + zero-tolerance baselines
are this repo's visual contract), low-end perf/size 10%, licence cleanliness 5% (§16 SPDX
gate). Scale 0–3 (0 = absent/blocking, 3 = first-party and proven).

| Criterion (weight)    | Flutter                                                         | React Native/Expo                                                     | Capacitor/PWA (sanity)                                                     |
| --------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Fluent fidelity (15)  | **1** — third-party `fluent_ui`, WinUI-inspired, accent theming | **1** — alpha `@fluentui/react-native`, or Fluent-token primitives    | **3** — actual Fluent web DOM                                              |
| TS/code reuse (20)    | **0** — generated Dart client only                              | **3** — TS types, hooks, TanStack Query transfer                      | **2** — web UI transfers, but it is a desktop operator UI needing redesign |
| Mock workflow (10)    | **2** — official goldens, font caveats                          | **2** — Expo-web Playwright + Maestro; native pixel parity UNVERIFIED | **3** — existing Playwright path unchanged                                 |
| Testing (10)          | **2** — unit/widget/integration official                        | **2** — RNTL 14.x, Detox, Maestro                                     | **2** — Playwright + Maestro                                               |
| Low-end perf/size(10) | **2** — AOT native, engine "a few megabytes"                    | **2** — Hermes V1 default; Legacy removal shrinks size                | **1** — WebView rendering; min-platform exclusions                         |
| Distribution/OTA (15) | **1** — no built-in code push                                   | **3** — Expo Updates for JS/styling/images                            | **1** — store binary; OTA mechanism UNVERIFIED                             |
| Team skill (15)       | **0** — Dart rewrite; single-primary-maintainer Fluent pkg      | **2** — same language/skills; mechanical minor-version churn          | **2** — same web skills; yearly Capacitor majors                           |
| Licence (5)           | **2** — BSD-3-Clause, subtree scan needed                       | **3** — MIT/Apache-2.0 throughout                                     | **3** — MIT                                                                |
| **Weighted total**    | **≈33/100**                                                     | **≈75/100**                                                           | **≈68/100**                                                                |

## Evidence

### Fluent on mobile (both platforms fail the letter of §16 — differently)

- Fluent 2's platform list is exactly five: React (v9), Web Components, iOS (native Swift),
  Android (native Kotlin), Windows (WinUI) — **no React Native, no Flutter**
  [fluent2.microsoft.design/get-started/develop](https://fluent2.microsoft.design/get-started/develop).
  The same page: Fluent React v9 "uses Griffel to render styles and insert CSS into the DOM"
  — `@fluentui/react-components` cannot render on RN primitives.
- `microsoft/fluentui-react-native` says on its own README it is "still in the alpha stages…
  Windows/macOS/iOS/Android — Alpha (in progress)"
  [github.com/microsoft/fluentui-react-native](https://github.com/microsoft/fluentui-react-native);
  its npm peer range tops out at RN ^0.81.6 against RN 0.84 current. Its XAML sibling was
  archived 28 Oct 2026, "Deprecated – no longer maintained"
  [github.com/microsoft/react-native-xaml](https://github.com/microsoft/react-native-xaml).
- Flutter's `fluent_ui` is **not Microsoft**: publisher `bdlukaa.dev`, "Implements Microsoft's
  Windows User Interface in Flutter", README: "I'm currently the primary maintainer, so reviews
  and releases may take some time" [pub.dev/packages/fluent_ui](https://pub.dev/packages/fluent_ui);
  theming is `FluentThemeData(accentColor, brightness)`, not Fluent 2 token parity. Microsoft:
  "Flutter for Windows uses its own rendering engine, not WinUI 3"
  [learn.microsoft.com cross-framework](https://learn.microsoft.com/en-us/windows/apps/develop/ai-assisted/migrate/cross-framework).
  Flutter's built-in systems are Material and Cupertino, and it renders its own widgets rather
  than OS widgets [docs.flutter.dev/ui/design/material](https://docs.flutter.dev/ui/design/material),
  [docs.flutter.dev/resources/faq](https://docs.flutter.dev/resources/faq).
- What "Fluent-looking" means on RN: port Fluent 2 token values (neutral/brand/status) into an
  RN theme — this repo already owns portable token data: the brand ramps in
  `ui/src/theme/brand.ts` are plain hex `BrandVariants`, consumed generically by
  `createLightTheme`/`createDarkTheme`. Tokens port; DOM components do not. Third-party kits
  don't close the gap: React Native Paper "by default follows Google's Material Design
  guidelines" [github.com/callstack/react-native-paper](https://github.com/callstack/react-native-paper)
  — Material ring, and a second library under §16's one-library rule.
- **§16 consequence:** whichever stack is chosen, the round doc must record the §16 rewrite
  argument — name the Fluent component tried (`@fluentui/react-components` DOM-only;
  `@fluentui/react-native` alpha + peer-stale, or `fluent_ui` third-party/single-maintainer)
  and cite the limitation. Fluent-first becomes **token-first** on mobile; that is a spec
  decision for the grill, not an implementation detail.

### Code reuse from this stack

- **RN/Expo:** TanStack Query "is designed to work out of the box with React Native", with
  documented `onlineManager`/`focusManager` wiring via NetInfo/`AppState`
  [tanstack.com/query React Native](https://tanstack.com/query/latest/docs/react/react-native).
  `openapi-typescript` (MIT, pure Node) turns the existing `openapi.json` into TS types —
  the same hand-mirrored pattern `ui/src/api/*.ts` already uses, now generated
  [github.com/openapi-ts/openapi-typescript](https://github.com/openapi-ts/openapi-typescript).
  Does **not** transfer: DOM components, Fluent web components, `react-router-dom`, Vite
  (Metro replaces it; `expo-router` is the navigation analogue).
- **Flutter:** reuse is a generated Dart client from the community OpenAPI Generator — its
  `dart` generator is STABLE but lacks Authorization support and limits schema support
  (Uuid ✗, Xor ✗) [github.com/OpenAPITools/openapi-generator dart.md](https://github.com/OpenAPITools/openapi-generator/blob/master/docs/generators/dart.md).
  All state/validation/hooks logic is rewritten in Dart; the generator would itself be a §16
  introduction (Lane B at best, with the three confinement lines recorded).

### Testing and screenshot/mocks parity

- Flutter goldens are first-party (`matchesGoldenFile`, `flutter test --update-goldens`)
  [api.flutter.dev](https://api.flutter.dev/flutter/flutter_test/matchesGoldenFile.html) — but
  the same page warns custom fonts "may render differently across different platforms", the
  default test font is 'Ahem' squares, and real fonts need `FontLoader`. Golden baselines are
  therefore per-platform and brittle across Flutter versions. Flutter integration tests also
  "can't interact with native platform UI, such as permission dialogs" [docs.flutter.dev/testing/overview](https://docs.flutter.dev/testing/overview).
- RN: React Native Testing Library 14.x (Jest-based, officially supporting the RN Jest preset)
  [callstack.github.io RNTL](https://callstack.github.io/react-native-testing-library/docs/start/intro)
  — behaviour tests, not pixels. Detox is MIT and states RN 0.77–0.84 "Fully compatible with
  React Native's New Architecture" [github.com/wix/Detox](https://github.com/wix/Detox).
  Maestro is Apache-2.0, framework-agnostic; Expo documents Maestro flows in Expo Workflows
  (job type itself alpha) [github.com/mobile-dev-inc/Maestro](https://github.com/mobile-dev-inc/Maestro),
  [docs.expo.dev/tutorial/cicd/e2e-tests](https://docs.expo.dev/tutorial/cicd/e2e-tests).
- Best fit to this repo's habit: **Expo web** — react-native-web wraps react-dom primitives and
  Expo recommends it "when building across platforms as it maximizes code reuse"; `npx expo
export --platform web` [docs.expo.dev/workflow/web](https://docs.expo.dev/workflow/web) lets
  the existing Playwright capture screenshot the _same component tree_ at a phone viewport.
  Caveat, recorded not buried: web pixels ≠ native pixels. Treat Expo-web captures as the
  signed-mock/baseline surface and Maestro device screenshots as the native smoke check;
  parity is UNVERIFIED until prototyped.

### Performance, size, updates, distribution

- RN 0.84: Hermes V1 default ("improved execution speed and reduced memory usage"); Legacy
  Architecture code removed by default, "reducing both build time and app size"
  [reactnative.dev/blog/2026/02/11/react-native-0.84](https://reactnative.dev/blog/2026/02/11/react-native-0.84).
- Flutter: Dart AOT to native; engine adds "a small baseline footprint (a few megabytes
  compressed)"; store-split download size is the honest measure
  [docs.flutter.dev/resources/faq](https://docs.flutter.dev/resources/faq),
  [docs.flutter.dev/perf/app-size](https://docs.flutter.dev/perf/app-size).
  No primary benchmark exists for this app class on Ghanaian low-end devices — any number
  before prototyping is UNVERIFIED.
- OTA: Expo Updates pushes "non-native pieces (such as JS, styling, and images) over-the-air";
  native/permission/SDK changes need a new binary, and updates must follow store guidelines
  [docs.expo.dev/eas-update/introduction](https://docs.expo.dev/eas-update/introduction).
  Flutter: "Flutter doesn't provide built-in code push functionality. Third-party solutions,
  such as Shorebird…" [docs.flutter.dev/resources/faq](https://docs.flutter.dev/resources/faq)
  — a third-party §16 introduction on the Flutter path.
- Capacitor sanity column: v9 minimums (iOS 16, Android 8/API 26) exclude the oldest low-end
  handsets [capacitorjs.com support policy](https://capacitorjs.com/docs/main/reference/support-policy);
  Expo's PWA guidance warns service-worker caching can trap users and recommends native for
  best offline support [docs.expo.dev/guides/progressive-web-apps](https://docs.expo.dev/guides/progressive-web-apps).

### Auth, payments, distribution constraints (platform law, not preference)

- Google Play restricts SMS/Call Log permissions; broad SMS read for account verification is
  an explicitly **invalid** use case. Recommended OTP alternatives: Digital Credentials API,
  SMS Retriever, SMS User Consent, or manual code entry
  [support.google.com/googleplay/android-developer/10208820](https://support.google.com/googleplay/android-developer/answer/10208820?hl=en).
  **Consequence:** today's gateway-asserted MSISDN (spec: `member-registrations-ussd.md`,
  "Identity and channel authentication" — spoof risk accepted against the aggregator) does not
  transfer to an app. Mobile needs an explicit phone-proof design; manual OTP entry is the
  baseline, SMS Retriever/User Consent the no-permission upgrades.
- Apple: "If your app supports account creation, you must also offer account deletion within
  the app" [developer.apple.com/app-store/review/guidelines](https://developer.apple.com/app-store/review/guidelines)
  — bites the moment anonymous-by-code registration becomes in-app account creation.
- Mobile money: MTN MoMo Developer Portal / Ghana Collection exist as vendor surfaces
  [momodeveloper.mtn.com](https://momodeveloper.mtn.com/api-documentation/introduction),
  [mtn.com.gh developers](https://mtn.com.gh/personal/mobile-money/developers) — but the pages
  would not fetch in this pass: initiation flow (app prompt vs USSD push), fees, KYC,
  webhook/settlement semantics are **UNVERIFIED** and gate the giving spec. This repo's
  payment gateway is still a stub port (`src/payments/gateway.ts`), so no path is chosen yet
  on either platform. Apple Guideline 3.1.x applicability to MoMo-funded donations is likewise
  UNVERIFIED — read the current text at spec time.

### Longevity and licensing

- RN: breaking changes ship in minor versions by policy; deprecated APIs survive at least the
  following release [reactnative.dev/releases/versioning-policy](https://reactnative.dev/releases/versioning-policy).
  0.82→0.84 (architecture-only, Legacy removal, Node 22 minimum) is live evidence — scheduled,
  documented churn in a language the team knows. Flutter protects compatibility by test-registry
  commitment and RFCs [docs.flutter.dev/release/compatibility-policy](https://docs.flutter.dev/release/compatibility-policy)
  — calmer, bought with a new language and (for Fluent look) a one-maintainer package.
- SPDX: React Native MIT, Expo MIT [github.com/expo/expo](https://github.com/expo/expo),
  `@fluentui/react-native` MIT, Maestro Apache-2.0, Detox MIT, Capacitor MIT; Flutter
  framework and `fluent_ui` BSD-3-Clause (subtree scan still owed under §16). Two traps to
  record in the round doc: (1) `@fluentui/react-components` MIT, **but** its fonts/icons carry
  the separate Fluent assets licence
  [microsoft/fluentui README](https://raw.githubusercontent.com/microsoft/fluentui/master/README.md)
  — record before porting icon/font assets to mobile; (2) Tamagui core is MIT but Tamagui Pro
  is a separate paid per-project licence [tamagui.dev/pro-license](https://tamagui.dev/pro-license)
  — exactly the dual/commercial trap §16 exists to catch; no Pro component enters the tree
  unknowingly. No MPL-2.0 anywhere in the recommended RN/Expo path.

## Local inventory this decision rests on

- **USSD surface:** 59 states (`STATES` in `src/ussd/machine.ts`, `render()` at machine.ts:2174),
  ~30 service methods in `src/ussd/services.ts` over the domain repos; mock set of 62 PNGs in
  `mockups/ussd/` captured from `simulator.html` + `capture.mjs` off the shipped renderer,
  catalogue `documents/mock-claims/ussd.json` (signed partial). Journeys: giving with splits,
  pledges + redeem, payments summary, welfare subscribe/services, activities, attendance
  (day/period/code/clocking/headcount/delegate), notifications inbox/mute/block, profile +
  verify, anonymous registration by one-time code — full ACs in
  `documents/specs/member-registrations-ussd.md`.
- **Web stack:** React 19 + Fluent v9 web (`ui/package.json`); hand-written TS types mirroring
  `openapi.json` in `ui/src/api/` (no generated client today); officer auth = session gateway
  (`src/authn/router.ts`, `/auth/*` + `/gateway/v1/*`, bearer held server-side, credential in
  `sessionStorage`); members have **no account system** — USSD identity is the asserted MSISDN.
- **Brand tokens are portable data:** `ui/src/theme/brand.ts` ramps (`fluent/ocean/meadow/plum`,
  stops 10–160) feed `createLightTheme/createDarkTheme` generically — the same hex table can
  seed an RN theme.
- **Gates that must extend, not fork:** AGENTS §8 (test that fails before / passes after; zero
  tests run = failure), §16 (Fluent-first + third-party introduction gate), §10a (mock-claim
  catalogues are protected files), CI lanes (`scripts/ci/classify-lanes.mjs`).

## Conversion shape: journey equivalence, not screen 1:1

USSD states are server-owned, sequential, text-only turns (182-char screens, numbered options).
Mobile equivalence preserves **journeys and invariants** (who acts, what is confirmed, what is
recorded, append-only history, idempotency), not the turn structure. The mobile app does not
call `POST /ussd/session`; it consumes `/v1` contracts, with the same service layer underneath
that `createUssdServices` already wraps. Where a member-facing self-service endpoint does not
exist yet, that is wire-contract work — Tier 2, contract-first per `parallel-ui-api.md`.

| USSD group (states)                                                   | Mobile pattern                                                                                                                                                                                                                            |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Giving: events → amount → select → split → confirm (`offerings.*`)    | Event-first form: offering multi-select list, amount field, live split editor (sum must equal amount), **confirmation sheet** restating the split in lay terms before Pay                                                                 |
| Pledge + redeem (`offerings.pledge_*`, `pledges.*`)                   | Pledge form (amount, expected-date picker); pledges as balance cards with a Redeem sheet tied to the source pledge                                                                                                                        |
| Payments summary (`payments.summary`)                                 | Grouped list: week/quarter/year totals header, last-paid row, top-3 events; pull-to-refresh replaces redialling                                                                                                                           |
| Welfare (`welfare.*`)                                                 | Eligible-only product cards (premium, period, payer, cover); dependents checklist capped per spec; inherited cover labelled read-only                                                                                                     |
| Activities (`activities.*`)                                           | Agenda list grouped by date (today default, §4 UTC rule), event detail with Give/Attendance actions the 182-char screen had to truncate                                                                                                   |
| Attendance (`attendance.*` incl. code, clocking, headcount, delegate) | Day picker + period chips; large paste-friendly one-time-code field; presbyter clocking with member search; headcount stepper (+/−, running total per lane); delegate member picker. **Offline queue is a new decision** — see grill list |
| Notifications (`notifications.*`)                                     | Inbox list with unread state (USSD had no read state beyond pending count); mute/block as row actions + sender sheet; channel settings screens                                                                                            |
| Profile + verify (`profile`, `verify.sent`)                           | Profile screen (full glossary forms); verify-contact becomes the new OTP flow (below)                                                                                                                                                     |
| Anonymous register (`register.*`)                                     | Code entry + name form + reference screen; the code proves officer issuance, phone proof is separate                                                                                                                                      |

New mobile-only states everywhere, with no USSD precedent: loading skeletons, empty states,
inline field errors, offline banner/queue, session-expired re-auth, deep-link landings, and
the push-vs-SMS/WhatsApp delivery choice (cost/reach in Ghana UNVERIFIED — needs a named
gateway source). The display glossary carries over directly: **full forms are the mobile copy
source**; short forms stay USSD-only.

## Mock-approval adaptation (mirrors `mockups/ussd/` + `.opencode/skills/mock-build/SKILL.md`)

- **Set:** `mockups/mobile/` (tracked in the repository under AGENTS §14 since 2026-12-23, linked
  from `documents/mock-links.md`; one live PNG per state, `history.json` versioning in place —
  same discipline, no duplicate states).
- **Phone shell replaces the desktop shell:** fake status bar, app bar (church/series name +
  back), content, 4-tab bottom bar (Home/Give/Activities/Profile) replacing sidebar+topbar.
  A `frame-check` analogue of `shell-check.mjs` asserts tabs, safe-area insets, and tap targets.
- **Viewports:** low-end Android 360×740dp and iPhone 390×844, both signed; the low-end frame
  is the governing one (a screen that only fits the large frame is drift).
- **Capture:** Playwright against `npx expo export --platform web` at the two viewports
  (recorder kept next to the mock, as `capture.mjs` is for USSD); Maestro Android-emulator
  screenshots as the native smoke pass. Baselines: zero-tolerance compare on the web capture
  only, web/native parity caveat recorded in the round doc.
- **Minimum states per screen:** populated default, loading, empty, error, offline (where the
  journey has a queue), confirmation-sheet open, success. Every USSD journey's terminal
  confirmation gets its own signed state — that is the equivalence evidence.
- **Catalogue:** `documents/mock-claims/mobile.json` (a §10a protected file — edits via the
  protected-writer seat + `deepseek-v4-pro`-0813 review, recorded with sha256). Entry shape
  extends the USSD one: `surface: "mobile"`, `viewport`, `capture: "expo-web"|"maestro-android"`,
  existing `coverage: signed|target|auto-signed` semantics unchanged.
- Numbers on mock rows must still describe the rows (totals add up, now in GHS across
  giving/payment screens) — unchanged rule from the mock-build skill.

## Workflow adaptation: spec-first for mobile, exactly as USSD was done

1. **Spec first (AGENTS §1).** New `documents/specs/member-registrations-mobile.md`, shaped like
   `member-registrations-ussd.md`: problem, solution, user stories, implementation decisions,
   vocabulary (mobile shell, tab bar, confirmation sheet), and a **journey-equivalence table**
   mapping every USSD state group → mobile screen → AC ids. Domain invariants are consumed
   from the existing specs, never restated divergently; glossary additions are spec-first keys
   like the USSD glossary maintenance rule.
2. **Grill before building (§2).** The `grill-flash` seat runs the frontier; open questions are
   settled in the spec, including rejected ones. Frontier candidates this research surfaced:
   member auth (manual OTP baseline vs SMS Retriever/User Consent; WhatsApp OTP cost);
   officer-in-app path (reuse `/gateway/v1/*` session unchanged?); offline clocking/headcount
   (queue + idempotency keys? honest "stored on this phone" state?); MoMo initiation path
   (gated on UNVERIFIED vendor research); notification delivery (push vs SMS/WhatsApp cost);
   account deletion surface (Apple); one binary for members+officers or two; minimum OS/device
   floor (the 360×740 low-end frame); store distribution (public vs internal tracks);
   Expo Updates OTA policy. No code until the frontier is empty **and** the owner approves the spec.
3. **Spec review (§2, every tier).** Separate higher-model session (`deepseek-v4-pro` build
   0813 for spec reviews per `documents/agents/orchestrator-policy.md`) reviews the spec before
   any implementer builds against it; author's own reading never counts.
4. **Mocks before code (§14).** `mockups/mobile/` built from the spec's equivalence table with
   fixture data (the USSD precedent: `simulator.html` renders shipped `render()` output with a
   fixture per state) — here the fixture source is the generated TS types + fixed seed data, so
   numbers add up. `coverage: target` → owner sign-off → `signed` in the catalogue; round doc
   carries `## Mock sign-off` + `Mock coverage:` (check-round R6).
5. **Contract seam (§3a, `parallel-ui-api.md`).** Any new member-facing `/v1` endpoints merge
   first (OpenAPI snapshot is the seam); the mobile track branches only after, builds against
   generated TS types (`openapi-typescript` — a §16 Lane-B introduction with recorded purpose
   and licence), and a screen merges only when its endpoint passes conformance on `main`.
6. **Build structure (§15–16).** New `mobile/` workspace beside `ui/`, same component-first
   rules: presentational primitives take props/callbacks; screens/dialogs are feature
   components; extract at the **second** call site. The primitives layer is the Fluent-token
   RN theme (tokens from `ui/src/theme/brand.ts` ramps + Fluent 2 neutral/status tokens) —
   round doc records the §16 exception naming the Fluent components tried and the alpha/DOM
   limitation cited above. Every new package (Expo SDK components, NetInfo, Maestro, …) passes
   the §16 five-part gate individually; Tamagui Pro-class commercial splits are denied by default.
7. **Verification (§7–8).** `verify:mobile` profile beside `verify:fast`: format/lint/typecheck/
   test, `expo export --platform web` build, Expo-web baseline compare (zero tolerance), and
   Maestro smoke on an Android emulator as the native pass. CI: add `mobile/**` to
   `scripts/ci/classify-lanes.mjs` (shared-input list changes need the owner's word); a
   `mobile` required check mirrors `ui`/`ui-e2e` — never a skipped job. Behavioural ACs get
   tests that fail before and pass after; a zero-test run is a failure.
8. **Round mechanics (§9–10).** Tier 2 (auth + wire contract + money paths). Round opens in its
   own worktree from `main`; round doc in `documents/rounds/` with Plan/Verification/Acceptance
   and the Mock sign-off row; worker implements, independent reviewer gates (Standards + Spec),
   parent integrates and runs gates; commit/push/PR/merge each on the owner's word. USSD stays
   live throughout — mobile is an additional channel for the smartphone subset, not a
   replacement (the USSD spec's problem statement: much of the congregation has no smartphone
   or data bundle).

## UNVERIFIED — do not spec against these without a named primary source

1. MTN MoMo Ghana (or aggregator) initiation flow, fees, KYC, settlement/webhooks for in-app giving.
2. Apple Guideline 3.1.x applicability to MoMo-funded donations in-app.
3. SMS/WhatsApp/push notification cost and reach economics in Ghana.
4. Expo-web vs native pixel parity for baselines; current Expo SDK ↔ RN minor pairing.
5. Any app-size/startup benchmark on low-end Android — prototype-measured only.
6. `@fluentui/react-native` behaviour on RN 0.84 (peer range ends at 0.81) — a spike, never a commitment.

## Sources

- Fluent platforms and React v9 DOM rendering: https://fluent2.microsoft.design/get-started/develop
- Fluent RN alpha status: https://github.com/microsoft/fluentui-react-native
- Fluent RN XAML archive: https://github.com/microsoft/react-native-xaml
- `fluent_ui` publisher/maintainer/licence: https://pub.dev/packages/fluent_ui , https://pub.dev/packages/fluent_ui/license
- Flutter rendering model and code-push absence: https://docs.flutter.dev/resources/faq
- Flutter goldens + font caveat: https://api.flutter.dev/flutter/flutter_test/matchesGoldenFile.html
- Flutter integration-test limits: https://docs.flutter.dev/testing/overview
- Flutter app size: https://docs.flutter.dev/perf/app-size
- Flutter compatibility policy: https://docs.flutter.dev/release/compatibility-policy
- RN 0.84 (Hermes V1, Legacy removal): https://reactnative.dev/blog/2026/02/11/react-native-0.84
- RN New Architecture-only (0.82): https://reactnative.dev/blog/2025/10/08/react-native-0.82
- RN versioning policy: https://reactnative.dev/releases/versioning-policy
- TanStack Query on RN: https://tanstack.com/query/latest/docs/react/react-native
- openapi-typescript: https://github.com/openapi-ts/openapi-typescript
- OpenAPI Generator Dart limits: https://github.com/OpenAPITools/openapi-generator/blob/master/docs/generators/dart.md
- RNTL: https://callstack.github.io/react-native-testing-library/docs/start/intro
- Detox: https://github.com/wix/Detox · Maestro: https://github.com/mobile-dev-inc/Maestro
- Expo web export: https://docs.expo.dev/workflow/web · Expo Updates: https://docs.expo.dev/eas-update/introduction
- Expo E2E/Maestro: https://docs.expo.dev/tutorial/cicd/e2e-tests · Expo PWA guidance: https://docs.expo.dev/guides/progressive-web-apps
- Google Play SMS permissions: https://support.google.com/googleplay/android-developer/answer/10208820
- Apple account-deletion guideline: https://developer.apple.com/app-store/review/guidelines
- MTN MoMo surfaces (fetch failed this pass — UNVERIFIED): https://momodeveloper.mtn.com/api-documentation/introduction , https://mtn.com.gh/personal/mobile-money/developers
- Capacitor support policy: https://capacitorjs.com/docs/main/reference/support-policy
- Tamagui Pro licence: https://tamagui.dev/pro-license
- Fluent assets licence gotcha: https://raw.githubusercontent.com/microsoft/fluentui/master/README.md
