# MatchMind competition demonstration guide

The demonstration should establish a working coach workflow, genuine hybrid inference and honest evidence boundaries. Use actual app footage and returned SDK routes. This guide is a recording plan, not a completed video or proof of user impact.

## The case for the product

MatchMind helps a grassroots coach turn a few manually recorded observations into a short, reviewable briefing. It keeps the notebook and rule-based review questions useful without a generative response, prefers local inference where supported, and offers a clearly acknowledged cloud path for reach.

The football context supports a concise workflow: IFAB limits the standard half-time interval to 15 minutes, subject to competition rules. The FA's guidance for Foundation Phase coaches recommends specific feedback without information overload. MatchMind's short report and two suggested adjustments reflect that communication constraint; neither source validates this application's tactical accuracy or establishes adoption. [IFAB Law 7](https://www.theifab.com/laws/latest/the-duration-of-the-match/), [The FA half-time coaching guide](https://www.thefa.com/bootroom/resources/coaching/matchday-experience-half-time).

The differentiator to demonstrate is accountability across inference routes: coach-entered evidence, separate deterministic counts/questions, actual SDK provenance, timestamp limits and a portable brief carrying the same warnings. There is no live sports feed, video analysis or player tracking.

## Recording sequence under three minutes

| Time | Real screen action | Point to establish |
| --- | --- | --- |
| 0:00–0:20 | Show the notebook and its fictional-data label. | A specific coaching task, without login or expensive tracking hardware. |
| 0:20–0:45 | Log a custom fictional observation; show changed counts and review questions. | User evidence drives the workspace. The questions are deterministic, not model predictions. |
| 0:45–1:15 | On prepared Chrome, choose On-device and generate. Keep the actual ON DEVICE receipt visible. | Genuine Firebase AI Logic device execution. Record only after this succeeds on hardware. |
| 1:15–1:45 | On an unsupported-model browser, acknowledge cloud transfer and request Hybrid. Show the actual CLOUD receipt. | Hybrid's cloud route is available when local inference cannot run. Cloud-only success alone does not establish fallback. |
| 1:45–2:15 | Read one actual suggestion and compare its minute with the notebook; show a limitation. | A timestamp match is not semantic verification, and the coach retains judgment. |
| 2:15–2:40 | Download the briefing; show the route, measured time and timestamp warning if present. Show mobile editing briefly. | The result remains reviewable after leaving the screen. Multiple notes at one minute do not inflate unique-minute coverage. |
| 2:40–2:55 | Finish on the product and public source/live links. | Explain local privacy and cloud reach, plus the main tested limitation. |

If device inference is unavailable, do not simulate its result or insert another model's output. Keep that section unrecorded until hardware is ready, or explicitly disclose the missing proof. Do not turn test fixtures into demonstration footage. If a wait is accelerated in editing, label the acceleration and keep the actual receipt time visible.

## Suggested English opening

“A coach at half-time needs a few clear decisions, not another dashboard of unexplained numbers. MatchMind starts with the observations they actually recorded. It turns those notes into reviewable coaching suggestions through Firebase AI Logic, running locally when the device supports it and using the cloud when needed. The coach can see which route answered, what minutes were referenced, and what remains unknown.”

Only describe supported-device execution as demonstrated after recording a genuine ON DEVICE response. A single observed duration is not a speed or cost benchmark.

## Genuine feedback exercise

Invite a coach or player to try a fictional notebook and the exported brief. Ask:

1. Which part of the briefing would you use, and why?
2. Can you locate the notes behind a suggestion?
3. What did the app assume that your notes did not establish?
4. Is it clear when your notes could leave the device?
5. What would stop you using this workflow during a match?

Record their actual words and consent to attribution separately. Do not claim a participant count, time saving or improved decisions before the exercise happens. One useful interview is qualitative feedback, not a representative study.

## Release and submission conditions

- Review the final [PR 10](https://github.com/keerthiprakash18/matchmind-hybrid/pull/10), exact head and CI before any approved production release. This guide does not authorize a merge or deployment.
- Retest the exact approved production build with normal App Check, then record the required local/cloud footage. Preview App Check rejection is not a successful candidate inference result.
- Remove notifications, personal identifiers, developer tokens and private tabs from the recording. Use fictional teams and notes.
- Produce an English or English-subtitled public YouTube demonstration under three minutes. No final video URL has been established by this audit.
- The four [official criteria](https://firebasehybridaihackathon.devpost.com/) are technological implementation, design, potential impact and quality of the idea. Demonstrate evidence for each; do not assign the project guaranteed scores or predict a prize.

The engineering audit and real inference receipts are in [the current audit](ENGINEERING_AUDIT_2026-11-29.md). The final submission remains the entrant's action.
