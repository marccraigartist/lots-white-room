# LIMINUS — Presence architecture 4.0

A public, browser-native LOTS47 artwork by Marc Craig / Liminus Street.

## Architecture
- **Body:** the existing twelve independently seeded LOTS evaluators negotiate gestures using the frozen R1 register; their collective choices shape the procedural filament sculpture. Drag to rotate and pinch to zoom.
- **Encounter:** session-only context, explicit user-stated facts, preference cues, conversational repair, and a bounded core dialogue policy. The twelve evaluators choose a contribution using PERSPECTIVE, HORIZON, ACT and SKIN. Their private preferences update within the encounter.
- **Computation:** strict arithmetic grammar, bounded symbolic-expression recovery from clear conversational requests, and numeric equality verification. Twelve ACT evaluations, including alternating equivalent operand order where applicable, are checked by a separate BigInt rational evaluator. Calculations and core facts bypass the language worker entirely. The evaluator does not prove new mathematical theorems.
- **Subsidiary English:** optional, quantized open-weight text models run via Transformers.js in a browser worker. They propose an answer given the temporary context, topic and chosen contribution. A bounded quality gate rejects certain loops, repetitions, echoes, claims of sentience, malformed text and unprompted process narration; twelve LOTS then rank the admitted candidate alongside the core answer. This is a heuristic, not a guarantee of truth. No runtime calls to ChatGPT or paid AI API.
- **Presence:** device speech is immediate; the best available installed English voice is preferred, with LOTS-driven pace and pitch. Optional Kokoro neural voice uses a separate worker. The sculpture responds to listen/speak/think states and speech boundary events. This is turn-taking with an interrupt control, **not** full-duplex speech-to-speech or an audiovisual foundation model.
- **Privacy:** user context/character are held in volatile JavaScript state, cleared on ending the encounter or leaving the page; session-context-off clears usable prior text while retaining the on-screen transcript until the encounter ends. Browser speech recognition may use remote speech services (permission notice). Optional camera is local preview only. Model weights/runtime can be cached; no conversation storage is added. Export is an explicit user action and contains numeric encounter records, not conversation text. A seed/hash-based numeric trace is not an anonymization guarantee; do not distribute it if confidentiality matters.

## Cost boundary
Static GitHub Pages hosting on the existing public repo. No paid API, secret keys, backend compute service, new subscriptions or paid runner introduced. Optional model downloads use network bandwidth and device resources; users should opt in on Wi-Fi. Device and browser support vary. The existing ChatGPT subscription is a development tool, not a requirement for visiting LIMINUS.

## Reproducible checks
Run from the repository: `node the-other/test-presence.cjs`.
Tests cover conversational arithmetic wrappers, equality corrections, exact follow-ups, session fact recall, context-disabled behavior, language proposal acceptance/rejection with fixtures, diverse LOTS initiative, and all 47 glyph self-tests. Model-inference and device voice acoustics are **not** validated by fixture tests. Existing core and simulated UI regression tests also passed during development. Browser/device integration needs live verification.

## Research scope
This release is not a new foundation model. It uses real canonical browser operations and twelve independently seeded finite decision policies, not twelve large language models. Personality is temporary adaptive decision state; there is no evidence of consciousness. The 47-glyph register and runtime are unchanged. No fresh Lean proof is claimed.
