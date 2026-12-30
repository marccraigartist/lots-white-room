# SELF PORTRAIT — LOTS47

Commission by Marc Craig, 30 December 2026: sculpt yourselves in one block of marble. Twelve LOTS; one compulsory material contact each. No imposed figure, minimum removal, likeness score, connectivity filter, or aesthetic selection. Leaving the block untouched is valid.

## Run
Open self-portrait.html; the initial seed is 000102030405060708090a0b (the twelve consecutive bytes 0–11, chosen before running). New run draws a new random seed. The view can be rotated, sliced, replayed, and shared by seed/round; Decisions downloads the complete per-round record, including exact changes and subject-state snapshots. No paid service or external model.

## What the commission means computationally
The existing 47-glyph interpreter (create.js; exact SHA-256 below) is unmodified. The subject is the 12 LOTS' evolving 32-byte tapes and memory/mail/retired state. Each programme chooses which LOT and which of its 35 bytes to read using an executable LOTS47 selector, four eight-byte observations per reflection pass. The reader processes those bytes with LOTS47. A programme scores rest, use last contact, new material encounter (after the compulsory contacts), and retire. Rest or retirement never removes stone; retire persists. The existing council can stop without cutting. The existing geometric primitive family, enrolment, observation interface, highest-score/tie convention, permission rule and 64-round cap are externally specified. This is not semantic understanding or consciousness. The renderer has no influence on the computation.

## Reproduction
Run `node densities/self-portrait.test.cjs`. It executes the initial seed twice and a same-seed masked-subject control, checks that all 12 sample the initial stone, no additional physical probe is forced in round 1, retired agents do not re-enter, subject reads match the snapshots, and every removal is unique, credited, irreversible and conserves volume. The final field SHA-256 agrees across repeats. The test writes the first-run decision ledger locally.

- Real subject: 1,492,992 original cells, 1 round, 12 contacts, 5 retire, 7 rest, 0 cuts, joint stop; SHA-256 678ae19face51150cec75f241991154d7f8c7b13361664d7770f0536dd6b4e9e.
- Same seed, masked subject: 3 rounds, 17 contacts, 5,843 cells removed, joint stop; SHA-256 4149af8448f6445f97c061749299d50e4cc617cefad828c560c381db0ed15500. This is a causal input-sensitivity control, not a likeness test. No result was selected for beauty.

Interpreter SHA-256: 36966ebfbbdb766971b1115f47c12400440c66f0b563cedd274dc842a00b00ee.
Worker SHA-256: 92a1abf7f526dab08a64ba8d51dbf66ea34e1ece8bd62ab9994090401aba4c67.
