# White Room — Language Beyond Agreement
Marc Craig · LOTS47 · Six-stage protocol, 30 December 2026

A continuation of Language Before Agreement. Existing v1 room state migrates without changing the twelve agent identities, tapes, association memories or recorded encounters. On a new device a deterministic named seed defines the initial twelve. The previous language room remains unchanged.

## Protocol

Default: four rounds per stage, 24 rounds total; 144 learning contacts and 96 frozen evaluation probes per round. Each LOTS receives exactly twelve scheduled sending contacts per round. From phase 2, agents can emit full, compact, or holistic messages or elect silence, and listeners may decline. Declines count as failures of successful transmission, not invented messages. Frozen probes do not learn and use a forced diagnostic response (no silence election).

The inherited `create.js` interpreter executes the original 47 finite glyph operations in a mutable private tape. Tape output drives proposals, novelty, tiebreaks, witness consent and refusal; local learning updates private lexical associations, precedence counts, holistic patterns and strategy preferences. A speaker's intended alignment is not supplied to listeners. Receiver and witnesses infer their own alignment after the externally revealed target. Each potential observer uses its own tape-derived glyph operation to decide whether to witness that disclosure; accepted observations have private update weights.

The engine supplies the semantic dimensions, affordances, candidate slot permutations, feedback, private learning update and bounded memory rules. The mapping of signals to meanings, preference among orders, compressed versus holistic messages, actual transmission decisions, and changing program tapes are not supplied as a shared dictionary or selected grammar. The order scaffold is explicitly compositional; this is **emergent order-sensitive communication inside an authored grammar search space**, not autonomous invention of unrestricted grammar or a new programming language. Phase 1 retains the original naming protocol, including its required message.

| Phase | Environment |
|---|---|
| 1 Naming | Four four-valued abstract object attributes: 256 combinations. |
| 2 Relationships | 12 directed pairs of four entity types; role inversions contain the same entities, but in opposite roles. |
| 3 Grammar | Directed pairs plus one of four relations; private order preferences extend to the new role. |
| 4 Past | Actual phase-3 encounters; chronological age quartiles computed at the phase boundary. Candidates refer to stored records, with their recorded sequence and utterance. |
| 5 Possible futures | Recorded past scenes and clearly hypothetical future counterparts. The task is to communicate a possibility, not accurately forecast an event. |
| 6 Communication about communication | Actual phase-3–5 exchanges, including their intended referents, age band, recorded utterance and observed success/misunderstanding. The task is to communicate about an earlier exchange; this is not open-ended introspection. |

Phase-specific catalogs are frozen at entry. For each stage a deterministic subset of semantic target combinations is held out from training targets. Held-out combinations can still occur as distractors. The receiver sees the same candidate set as the speaker but not the hidden target. Probe panels use a fixed seeded sequence of 96 cases in each phase, with no memory updates and neutral K. Exact target membership, reference provenance and unchanged agent state during probes are asserted. Input K biases one available training feature on 65% of draws (when nonempty) and enters the LOTS interpreter; it is hash-derived, not semantic English interpretation.

## Reference outcomes

Three independent named universes (first encounter, second encounter, third encounter), four rounds per phase, K = threshold every third round of each phase, neutral otherwise. Each universe has 3,456 training contacts and 2,304 post-round frozen probes. Total: 10,368 contacts, 6,912 post-round probes, plus 1,728 pre-phase reference probes. Exact values for all rounds, baselines and final private rule evidence are in `language-evolution-results.json`.

| Phase | Pre-phase accuracy | Final accuracy | Random signals | Shuffled signs | Reversed signs |
|---|---:|---:|---:|---:|---:|
| Naming | 9.38% | 90.28% | 7.64% | 89.93% | not evaluated |
| Relationships | 49.65% | 100% | 7.29% | 48.26% | 0% |
| Grammar | 39.58% | 96.88% | 5.56% | 29.17% | 2.78% |
| Past | 32.29% | 98.96% | 2.78% | 10.07% | 2.08% |
| Possible futures | 68.40% | 96.88% | 2.78% | 8.68% | 6.25% |
| Communication about communication | 70.14% | 97.22% | 1.74% | 9.72% | 7.29% |

Every frozen probe has 12 alternatives, so uniform guessing is 8.33%. Final metrics pool 288 probes per stage across the three universes. The final preferred full-order rules agree among all twelve in each of the three universes, but differ across universes: **R A B T M**, **A T M R B**, **B R T A M**. Here A/B are directed roles, R relation, T time, M modality/report. This is observed convergence in the private precedence model, not a claim that every utterance follows that order. 394 advanced learning contacts elected silence across all three runs. Probe response rates are not training response rates.

## Reproducibility and limits

Run `node densities/language-evolution-test.cjs "first encounter"` from the repository root (repeat for second encounter and third encounter). The test checks phase progression, identical persistent agent IDs, 12 scheduled sending contacts per agent/round, changes to executable tapes, holdout separation, actual archive references and unchanged agent memories during probe evaluations. The executable interpreter is the inherited finite LOTS47 program. The communication/learning results are empirical software tests, not newly Lean-verified theorems. High accuracy is in closed-set contrastive recognition, not open-world translation. Time references and metacommunication rely on a supplied archive of actual prior events. No consciousness, independent episodic memory or unrestricted recursive syntax is claimed.

The duration selector controls replay of already computed encounters, not continuous background evolution. No phase resets the twelve agents; all six advance on a single lineage. Default two-minute replay of 24 rounds is 48 minutes plus computation. Fast compute all six produces the same bounded rounds without replay delays (using current K for successive rounds). The new room uses browser IndexedDB for complete local checkpoints and export/import; the old room and its data remain intact. All code and tests use no paid API or server runner.
