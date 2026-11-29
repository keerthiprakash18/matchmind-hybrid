# Codex Independent Final Review — #BuildHybridAI 2026

**Role:** Act as an independent principal engineer, adversarial QA tester, security reviewer, accessibility lead, and hackathon judge. Your goal is a prize-competitive, genuinely reliable product, **not a cosmetic green checklist**. Be skeptical of previous "complete" claims. **Do not promise bug-free software or a contest win.**

**Repository:** https://github.com/keerthiprakash18/matchmind-hybrid
**Baseline:** `main` at `dd22e4a6c4903613b38d9f065ce9412a9ba04df1` (2026-11-29).
**Live:** https://matchmind-hybrid.vercel.app/
**Competition:** https://firebasehybridaihackathon.devpost.com/rules
**Official deadline:** November 30, 2026, 2:00 PM PST (December 1, 2026, 03:30 IST).
**Owner constraints:** Full application engineering review and worthwhile fixes; **do not edit Devpost, generate fake demonstrations, merge to main, change Firebase credentials/billing/security-policy settings, or deploy to production**. Work only on a separate branch/PR. Avoid scope creep and preserve the working Firebase hybrid integration.

## Competition standard
The official judging criteria are equally weighted:
1. **Technological Implementation:** real Firebase AI Logic hybrid inference, on-device Gemini Nano where supported, honest cloud fallback, App Check, evidence.
2. **Design:** complete/coherent, polished desktop and mobile product—not a proof-of-concept.
3. **Potential Impact:** credible specific benefit for football coaches/players, grounded in the user's logged observations.
4. **Quality of the Idea:** clear inventive non-obvious use of hybrid AI; honest limitations.

Baseline viability also requires publicly accessible working app, source repository and open-source license, functional run instructions, English description, and real demo video (public YouTube <=3 minutes). Do not claim features not implemented or on-device support on unsupported devices.

## Audit from the actual code and runtime — inch by inch
1. **Build/run/test:** clean `npm ci`, `npm test`, `npm run release:verify`, `npm audit --audit-level=high`, TypeScript strictness, Vite build, npm lock integrity; lint if appropriate. Run Playwright Chromium 320/360/390/570/768/1024/1440px, keyboard and axe accessibility. Determine which tests use synthetic data and which perform **real inference**. Do not treat CI green as a proof of production correctness.
2. **AI architecture:** inspect `src/firebaseAI.ts`, prompt construction, local model initialization, Chrome compatibility/activation, `ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `ONLY_IN_CLOUD`, actual `inferenceSource`, stale request race/cancellation, network timeouts, quota/App Check failures, consent revocation, no mock production results. Verify the exact source of fallback claims. Explicitly distinguish model-generated reasoning from timestamp-match heuristics.
3. **Security/ethical testing (non-destructive only):** prompt injection in user note; XSS/inert rendering, CSV formula injection, JSON import validation, escaping, local session privacy and accidental persistence, leaked tokens, CSP origin restrictions, Google recaptcha/App Check behavior, dependencies, unintended public files. Check unsafe self-XSS and PII capture. Do **not** brute force, load test, bypass auth or break the public service.
4. **Functional deep QA:** create/edit/delete/undo/sort 50 observations, reset/import/export/save/restore, filters never affect model/metrics, empty/zero-bars, evidence mismatch warnings, last request result invalidation, Markdown output fidelity and accessibility, focus handling, toast/error states, duplicate event IDs.
5. **UI/UX/performance:** actual screenshots 320/390/1440, high zoom, contrast/readability/touch targets, desktop whitespace, cards, tactical data density, mobile navigation, skeleton/error/loading states, animation/reduced motion, network slow/failure UX. Check for scrolling overflow and clipped selects, design-token consistency, avoid extra decorative features.
6. **Judge walkthrough:** from landing → log custom observation → compare on-device/cloud route receipts → actionable tactics → offline-vs-cloud clarity → export. Can judges understand impact in 30 seconds? Evaluate real offline behavior separately from merely selecting On-device. Compare with four official criteria (score 1–5 **with evidence**, no inflated 5s).
7. **Release & operations:** fail-closed `release:verify`, GitHub checks, branch protection absent from baseline, deploy timing, rollback, monitoring, Firebase billing/quota/App Check and API restrictions unverified without Console. **Never imply account-level security is verified without evidence.**
8. **Devpost readiness:** verify README public source, MIT license, complete quickstart, truthful "built during contest period" disclosure, public live URL, English description, no secrets. Demo video is separate human-owned deliverable. Do not perform submission.

## Expected implementation & deliverables
- **First:** Identify P0/P1 bugs supported by reproducible steps, code paths and tests. Fix these on a **new branch in an independent PR** with regression coverage. Rank P2 design polish by impact and time; only implement low-risk improvements with measurable benefit. Preserve working on-device & cloud branches.
- **Second:** Run all tests on the exact candidate SHA; screenshot functional desktop/mobile UI; when feasible do legitimate real HTTPS Hybrid → Cloud and real desktop Nano test, labelling untested routes precisely. Never fake model responses or tests.
- **Third:** Report before/after evidence, new tests, remaining risks, Firebase Console actions only the owner can verify, and an exact go/no-go for hackathon submission. Ask for approval before any production merge/deploy.
- If a critical issue cannot be proven in the environment, mark **unverified**; never silently downgrade a red check.
- Keep work self-contained and traceable. Do not add a needless new subsystem, cloud cost, data collection or third-party dependency.

**Priority:** Safety and correctness > real hybrid AI demo > honest evidence > UX clarity > aesthetic micro-polish. The user wants an aggressive independent assessment, not praise.
