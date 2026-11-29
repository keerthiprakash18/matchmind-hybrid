# MatchMind engineering audit and release candidate

Reviewed November 29, 2026. Baseline: `dd22e4a6c4903613b38d9f065ce9412a9ba04df1`. Candidate branch: `fix/competition-readiness-audit`. This is the implementation follow-up to [PR 9](https://github.com/keerthiprakash18/matchmind-hybrid/pull/9); its documentation-only diff was not treated as the audit scope.

MatchMind has a credible, working Firebase hybrid architecture and a coherent coaching notebook. The audit found reproducible data-clearing, data-integrity, accessibility and recovery defects, and fixes them without replacing the application or adding runtime dependencies. No P0 or P1 vulnerability was established. Production promotion remains a separate owner decision, with fresh supported-device verification required for the changed inference adapter.

## Coverage and evidence boundaries

Reviewed all runtime modules, React interactions, styles, HTML entry point, configuration, package lock, scripts, tests, workflows, license, privacy/security notices and competition/runbook documentation. Reviewed the complete coaching journey: fictional demo or blank match, logging/editing/deleting/undo, filtering, tab save/restore, JSON import/export, CSV and briefing export, inference mode/consent, report rendering and source receipts.

The local baseline passed 40 unit tests and 23 Chromium browser checks, with one real-inference test deliberately skipped. The new regressions exposed defects those checks did not cover. Four targeted regressions failed against an archived baseline: clearing an unsubmitted draft, editing an empty minute, edit focus, and navigation location. Before/after screenshots use the same dependency tree, no Firebase configuration, fictional observations and identical viewports.

Request-state tests use explicitly synthetic deferred SDK fixtures. They test UI lifecycle and cancellation, not Firebase routing, latency, model quality or local-model availability. Real inference evidence is recorded separately below.

## Findings and implemented changes

| ID | Severity | Reproduction and impact | Correction and regression evidence |
| --- | --- | --- | --- |
| MM01 | P2 | Type an unsubmitted observation, then Clear notes. Logged/saved notes disappear but the private draft remains. Restore/import can also carry a previous match's draft into a replacement session. | Clear the add-observation draft during clear, restore and import. Browser tests verify logged, saved, edit and unsubmitted notes are removed or replaced consistently. |
| MM02 | P2 | Save, change current notes, then Restore. Current work is replaced immediately, unlike the guarded import/demo operations. | Ask before restoring; cancellation preserves current notes and drafts. Tests cover both decisions. |
| MM03 | P2 | Edit a recorded minute, delete the number, then save. `Number('')` becomes zero, creating an observation at a minute the coach did not enter. | Use `valueAsNumber`; retain an empty numeric draft and reject it. Tests verify minute 8 remains minute 8 after the rejected edit. |
| MM04 | P2 | Start a pending analysis, then edit evidence or uncheck cloud acknowledgment. The previous request is not cancelled; revocation alone does not invalidate its result. Native model initialization also has no application wait bound. | Pass an AbortSignal to SDK requests and device creation, retain the existing generation-version protection, abort on invalidation/revocation, add Stop waiting and a three-minute deadline. Deferred SDK and promise tests cover abort, timeout, retry and late responses. Already transmitted notes cannot be recalled, and cancellation does not guarantee backend/native computation or billing stops. |
| MM05 | P2 | Text such as “press at 8 players” can count as an event citation; an explicit minute above 120 is silently ignored. | Require a minute marker, recognize ordinal minutes, and warn about explicit out-of-range references. Unit tests distinguish player counts/formations from timestamps. This remains timestamp matching, not semantic fact checking. |
| MM06 | P2 | At 320px, the baseline edit event select measured only 29px wide and extended beyond its compact form. Mobile inputs also used 12–13px text. | Expand the editing form across the notebook, stack its controls, use 16px mobile input text and 44px action targets. The event select now measures 228px in the matched capture. Tests check expanded-form accessibility, width and page reflow. Physical iOS zoom behavior remains untested. |
| MM07 | P2 | Opening an edit does not move keyboard focus to the draft; saving/cancelling can lose focus as controls disappear. WebKit's default keyboard setting skips the implicit skip link. Animated blank/demo replacement also leaves the first observation button moving during immediate input. | Focus the edit textarea, restore focus after save/cancel, explicitly include the skip link in the tab sequence, and jump directly to the notebook on session replacement. Keyboard paths and three repeated WebKit chart/notebook regressions pass. |
| MM08 | P3 | The navigation always marks Overview, even after choosing another section or using browser history. | Derive the location indicator from the URL fragment and expose it with `aria-current` in desktop/mobile navigation. |
| MM09 | P3 | Custom/imported notes remain labeled as synthetic demo data; a previously saved status can remain visible after additional input. Local-only download copy incorrectly suggests cloud may be used. | Distinguish the unchanged fictional demo from edited/imported notes; mark fixture/log changes as unsaved; make download copy specific to the chosen mode. |
| MM10 | P3 | Model text `__proto__` or `constructor:` can match inherited properties in the report-label lookup, discarding unknown text as a section marker. | Accept only own alias properties. A regression verifies those lines remain inert, visible model text. |

Relevant implementation: [workspace](../src/main.tsx), [Firebase adapter](../src/firebaseAI.ts), [bounded waiting](../src/inferenceRequest.mjs), [timestamp checks](../src/evidence.mjs), [report parser](../src/reportFormat.mjs), [styles](../src/style.css), [browser regressions](../tests/regressions.spec.mjs).

## Engineering and security assessment

- **Hybrid inference:** all three modes map to Firebase's `PREFER_ON_DEVICE`, `ONLY_ON_DEVICE` and `ONLY_IN_CLOUD`. Initialization still starts inside the user-triggered call before the first await. Actual route labels still come exclusively from `response.inferenceSource`. The cloud model remains unchanged. Cancellation uses the installed Firebase SDK's supported request/device-creation signal interfaces.
- **Privacy:** observations remain in memory until explicit tab save/export or an acknowledged Cloud/Hybrid analysis. There is no Firestore database, authentication requirement or application analytics. Mode selection alone does not invoke inference. Clear cannot remove already downloaded files, clipboard contents, previously uploaded notes or third-party service records.
- **Untrusted input:** React escapes notes/model output; there is no raw-HTML rendering. Imports enforce size, schema, event count, minute/type/team and unique ID constraints. CSV formula prefixes are neutralized. Prompt instructions treat notes as data, but this is not a proof against prompt injection or hallucination.
- **Performance:** the notebook is capped at 50 items; memoized calculations and deterministic summaries remain bounded. Matched local production builds measured about 110.43KB to 111.40KB gzip for the application JavaScript before/after the main fixes. These are bundle sizes, not speed measurements. No field Web Vitals or physical low-end-device benchmark was performed. Fonts still use Google Fonts; a cold offline reload is not supported by a service worker.
- **Compatibility/accessibility:** Chromium, Firefox and WebKit are included in the browser matrix. Axe WCAG 2.1 AA checks cover 320, 360, 390, 570, 768, 1024 and 1440px, plus expanded editing and synthetic generated-report states. Automated scans do not replace screen-reader, physical touch-device or real Safari/Chrome hardware testing.
- **Deployment:** Vercel still builds through `release:verify`. Browser runners and axe are now locked development dependencies instead of mutable temporary CI installs. The primary PR browser gate includes the new regressions and all three engines. The separate production-inference workflow is still opt-in. No merge, production deployment, Firebase account/security-policy change, credential change, billing change or submission was performed.

## Real production verification

On November 29, Vercel confirmed that production still served `dd22e4a6c4903613b38d9f065ce9412a9ba04df1`. The public HTTPS deployment loaded without an application exception. Read-only checks verified enforced CSP, HSTS, `nosniff`, anti-framing, referrer and permissions headers. `/.env`, `/.git/config` and `/package-lock.json` each returned 404.

One normal headless Chromium attempt was rejected by App Check. A separate legitimate request through the connected browser succeeded with the default fictional notebook: App Check HTTP 200, Firebase inference HTTP 200, requested **Hybrid**, SDK-reported **CLOUD**, and a rendered report/evidence receipt. The UI reported 7.8 seconds and timestamp linkage of 3/6. This is one observed request on the existing deployment, not a benchmark or verification of the candidate deployment.

The same browser reported no available local model. An On-device-only attempt returned the explicit unavailable-model error; no cloud generation response was observed. A successful Nano response, Hybrid to on-device inference, and network-disconnected inference were not independently reproduced in this environment. Historical owner screenshots are not substituted for a fresh candidate hardware test.

The automatic [candidate preview](https://matchmind-hybrid-git-fix-competition-readiness-audit-luciferkp.vercel.app) was READY at `d1838378c39ec43c549aed7d2f793cf9093dedc9`. Its protected HTTPS UI was tested with an existing Vercel login and a short-lived origin-scoped OIDC header, without disabling protection or forwarding that credential to Google. The preview returned HTTP 200 with enforced CSP, rendered without uncaught exceptions, and cleared both draft and logged notes correctly. One real Hybrid attempt was rejected by App Check (Firebase HTTP 401) with a safe recovery message; candidate cloud inference therefore remains unverified. No Firebase domain, credential or enforcement configuration was changed to force success.

## Verification record

The accompanying evidence bundle contains `baseline-unit.log`, `baseline-build.log`, `baseline-audit.json`, `baseline-defects.log`, `release-verify.log`, browser matrix logs, `live-readonly.log`, the rejected headless attempt, `real-inference.json`, `ui-evidence.json` and matched screenshots. CI check runs on the final PR head are the authoritative clean-install record.

| Check | Result |
| --- | --- |
| Baseline clean `npm ci`, unit tests, strict TypeScript/Vite build | Passed; 40 unit tests |
| Baseline Chromium browser suite | 23 passed; 1 intentional real-inference skip |
| New defect tests against untouched baseline | Four failures reproduced as described above |
| Candidate unit suite | 46 passed |
| Candidate `release:verify` | Passed: unit/source checks, production dependency audit and build |
| Full dependency audit including development dependencies | No known advisories at the audit snapshot |
| Three-engine browser matrix on runtime commit `9b10a53` | Passed in [clean-install CI](https://github.com/keerthiprakash18/matchmind-hybrid/actions/runs/46234445377); final PR checks and accompanying logs identify the complete candidate head |
| Real existing-production Hybrid response | Verified CLOUD through normal App Check in the connected browser |
| Real candidate Nano/offline execution | Not verified |

Browser tests now wait for React content and font layout before pointer/keyboard assertions. The initial cross-browser runs exposed an actual WebKit skip-link problem as well as premature keyboard actions and intermittent early clicks in the harness; failed runs were investigated, not reported as passes. Fresh request-state and generated-report tests are clearly synthetic. No mock response or route badge was inserted into the application.

The capacity stress test additionally waits for every visible observation and cleared draft before the next submission, with reduced motion for that stress test. Three repeated WebKit capacity runs pass. Ordinary coach journeys retain normal-motion coverage.

## Design direction and evidence

The reference target is MatchMind's existing product: navy/cobalt, DM Sans interface copy, Fraunces display type, a compact observation timeline and explicit provenance panels. Refero's live research endpoint returned `NO_SUBSCRIPTION`; the installed skill's typography, focus, form and touch-target craft references supplemented the existing design. The implementation stays within that identity.

| Decision | Evidence or constraint | Implementation |
| --- | --- | --- |
| Preserve palette/type/surfaces | User requires MatchMind identity | No rebrand or replacement hero; existing tokens/typefaces retained |
| Full-width mobile editing | Matched 320px capture showed a 29px select | Editing form spans the timeline and stacks its fields |
| Readable mobile input and touch controls | Small text/compact actions in baseline | 16px text, 44px control targets |
| Clear selected section and keyboard return | Reproduced navigation/focus tests | `aria-current`, focus entry/return and explicit skip-link tab order |
| Honest loading/recovery | Stalled native/SDK operation tests | Bounded wait, stop control, safe error copy; no fabricated progress or latency |

Local before/after files are `before-desktop.png`, `after-desktop.png`, `before-mobile.png`, `after-mobile.png`, `before-edit-mobile.png`, `after-edit-mobile.png`, and clear-notes captures. The expanded-form select grew from 29px to 228px in the matched 320px screenshots. UI evidence uses fictional data; the separate real-cloud receipt is labeled as existing-production evidence.

## Competition assessment

These are independent engineering judgments on a 1–5 scale, not predicted official scores. The four criteria come from the [official competition page](https://firebasehybridaihackathon.devpost.com/).

| Criterion | Assessment | Evidence and limiting factor |
| --- | --- | --- |
| Technological Implementation | 3.5/5 | Real Firebase runtime calls, three inference modes, production App Check and a new real Hybrid/CLOUD receipt; stronger cancellation/testing. Fresh candidate Nano/offline and account-level abuse controls remain unverified. |
| Design | 4/5 | Complete notebook-to-export journey, recognizable identity, improved narrow editing/focus, broad automated accessibility coverage. Physical-device and screen-reader testing remain necessary. |
| Potential Impact | 3/5 | Specific workflow for grassroots coaches using their own observations without tracking equipment. No coach study, adoption evidence or measured decision-quality improvement is available. |
| Quality of the Idea | 3.5/5 | Useful combination of a deterministic evidence layer, local/cloud choice and honest provenance. Sparse subjective notes and timestamp overlap cannot validate tactical reasoning; domain evaluation would strengthen differentiation. |

Prioritize a genuine final-device demonstration and a short coach walkthrough over additional features. Demonstrate a custom observation changing the briefing, the actual device and cloud route receipts, and an export that a coach can review. Do not describe this as live tracking, measured possession, validated tactical prediction or universally offline AI.

## Remaining release conditions

1. Review the PR and its final CI results before approving merge or production promotion. Retest the exact deployed candidate with normal production App Check after any approved release.
2. Verify On-device-only and Hybrid to ON DEVICE on compatible Chrome with an installed Nano model. Test disconnected inference separately before using offline claims. SDK cancellation may stop waiting without stopping every native/backend operation.
3. GitHub reported `main` as unprotected, with no repository rulesets, on November 29. Require reviewed passing checks before promotion; this audit did not alter policy settings. Owner verification is still needed for Firebase App Check enforcement/allowed domains, API restrictions, quotas, budget controls, previously exposed debug-token revocation and Vercel required deployment checks. A successful attested request does not certify those settings.
4. The public English/subtitled YouTube demonstration, eligibility and final submission remain entrant-owned. No public final video URL was established in the inspected repository. Historical submission drafts contain superseded status text; use this audit and the actual deployed commit as the current engineering record.

The [official rules](https://firebasehybridaihackathon.devpost.com/rules) require a public open-source project with working Firebase AI Logic and a real demonstration video. The deadline is November 30, 2026 at 2:00pm PST, or December 1 at 03:30 IST. No entry or submission setting was changed.

The candidate is ready for engineering review when its PR gates pass. An unconditional production or competition sign-off would be premature until the hardware and submission conditions above are satisfied.

## Additional competition hardening

A follow-up challenge identified three further issues and strengthens the candidate without changing the Firebase model or routing policy:

- **Markdown export boundary:** React escaping did not carry into a downloaded briefing. Notes or model output could become images, links or raw HTML in a Markdown viewer. The export now emits the same structured report using escaped text and a narrow emphasis format. The CommonMark reference parser is a test-only dependency. A controlled synthetic payload produced one raw-HTML, one link and one image node before the fix, and none after. This is an export-format result, not a claim about all third-party viewers.
- **Portable evidence and honest coverage:** downloaded reports now retain the requested route, actual SDK source, observed duration and timestamp warnings when generation exists. The main receipt counts distinct matched minutes; notes sharing a minute cannot inflate that count. The history describes notes at cited minutes rather than treating them as semantically verified citations. No request time or route is invented for an ungenerated brief.
- **Stalled capability checks:** the installed Chrome 158.0.8127.38 exposed the native LanguageModel API, but default, English text and English multimodal availability checks each exceeded a five-second observation window in a fresh isolated profile. The app now bounds this advisory check and reports that support could not be checked, while leaving notebook use and explicit AI mode selection available. No model was created or downloaded by the probe; no successful Nano inference is claimed.

The new CommonMark security/provenance tests bring the unit suite to 49 cases. Browser regressions cover the portable receipt and an unresponsive capability API. Final totals and CI are recorded on the current PR head; the earlier verification rows above retain their commit scope.

[The competition demonstration guide](COMPETITION_DEMO_GUIDE.md) supplies a concrete sub-three-minute recording sequence and a genuine feedback exercise. It connects the coaching workflow to primary FA/IFAB guidance without inventing coach interviews, adoption, outcomes or scores. A real final-device/video demonstration still requires the owner's participation and an approved production release.
