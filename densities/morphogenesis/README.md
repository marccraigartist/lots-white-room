# ALIEN MORPHOGENESIS — WHITE ROOM · LOTS47

Marc Craig · 30 December 2026

[Enter Alien Morphogenesis](https://marccraigartist.github.io/lots-white-room/densities/morphogenesis/index.html)

## Commission

Two dormant single-cell founders. Twelve LOTS, one compulsory encounter each; every later encounter, anatomical operation and reproductive decision is optional. Develop executable laws of growth and visible anatomy rather than selecting a predefined plant. Optional Langlands-inspired layer. Zero additional expenditure. The prior Alien Botany and Unwritten Biosphere are unaffected.

## Material and agency

The canonical 47-glyph VM is preserved from the prior experiments, including its evaluator, tape parser, synthesis, bootstrap, scoring and glyph operations. The initial twelve-byte seed supplies twelve independent LOTS programmes. The two initial cells have neutral common geometry and independently assembled founder laws. Each founder starts dormant. An incumbent programme scores its proposed successor; no aesthetic or fertility objective is supplied. The first round gives all twelve their compulsory encounter, with subsequent rest and retirement decided by their native outputs.

An active cell executes its organism's current law or its own explicitly rewritten local tape, with observations of state, nearby tissue, foreign tissue, signals, attachment count, age, generation and radius. Each cell may:
- Hold, edit state, or enter quiescence.
- Propose one or two new tissue sections, attached to a parent centreline or free.
- Reshape the centreline / membrane twist / fold; change thickness, taper and cross-sectional aspect.
- Rewrite its executable local law and optionally pass that law to descendants.
- Erase itself, sever a contact, relocate an unladen detached section, or create/release a material junction with another cell.
- Rest forever. A later LOT-authored law revision may explicitly reactivate quiescent cells.

There is no prescribed stem, leaf, flower, animal organ, growth direction or final target. The substrate supplies a continuous bent swept section as a generic material primitive. The emitted bytes specify the anchor, axial orientation, curve, length, radius, taper, width/height aspect, belly, fold depth, rib number and twist. These are part of the recorded body, not graphical ornaments. Attached descendants follow actual changes to their parent's attachment site; erased parents release descendants. Membrane junctions join recorded positions on existing sections, may cross organism lineages, and follow their endpoints. The physical model is deliberately simple: the host rejects near-occupied advancing tips and out-of-bound proposals but permits contact and overlap. It is not a rigorous mechanical or biological model.

An agent proposes a one- or two-parent reproductive encounter; both selected parental cell laws must accept. The agent's executable programme selects inherited code byte by byte, can edit selected bytes, and emits the offspring's material geometry. Parenthood, source-of-byte inheritance, exact parental tapes, consent, and anatomy are logged.

## Optional Langlands environment

The ON/OFF switch restarts the identical seed, recording the mode in the URL and trace. ON offers the earlier Alien Botany translations: restriction to a finite weight set, tensor products of unit complex phases, and a finite Euler-factor product. A preliminary native execution decides whether to use all three channels. If chosen, quantized channel values alter three observation bytes and the executable law is re-run. The law's final emitted outputs—not the mathematical channel itself—determine growth, contact, reproduction or refusal. These are finite artistic analogues, not actual Langlands correspondence calculations.

## Host constraints

The vocabulary of physical primitives, byte-to-material interpretation, initial two cells, coordinate boundary, tip exclusion, deterministic conflict order, 64-round observation horizon, maximum 360 living cells, 100 material junctions and 80 organism records are externally supplied. The LOTS vary how these primitives combine and can revise their laws, but do not autonomously invent an unbounded physics or redefine the evaluator.

## Viewing

The WebGL surface is built only from each recorded centreline and membrane profile, using a continuous swept elliptical cross-section with emitted folds, taper and twist. Junctions are emitted material, not arbitrary decorative lines. Lighting, color presentation, projection, interpolation of newborn surfaces, and the camera are renderer decisions; they never affect the organism. Skeleton view shows actual centreline geometry. Use Isolate organism to examine a selected lineage without altering its growth. If WebGL is unavailable, a 2D shaded polygon fallback approximates the projected surface. The browser computes all outcomes locally, without paid APIs.

## Verification

Run `node audit.cjs 12` and `node test-render.cjs`. The first script tests two founders, 12 first encounters, capacity, finite continuous coordinates, attachment alignment, live junction endpoints, ancestry, exact inherited code, determinism and no-production witnesses in both modes. The renderer test verifies finite vertices and valid surface indices for multiple frames in each mode. `audit.json` contains the recorded results. No Lean or physical-biological verification is claimed for these experiments.

- [Specimen A · OFF](https://marccraigartist.github.io/lots-white-room/densities/morphogenesis/index.html#56974f55ca84c51d9d492675): 4 generations, 10 births, 360 peak living tissue cells, largest attached component 47 cells; peak 100 junctions.
- [Specimen B · ON](https://marccraigartist.github.io/lots-white-room/densities/morphogenesis/index.html#5609e40557f0715e91b69d5a-langlands): 2 generations, 8 births, 360 peak living tissue cells, largest attached component 49 cells; peak 100 junctions.
- [No production · OFF](https://marccraigartist.github.io/lots-white-room/densities/morphogenesis/index.html#7832fd3b74be5ac8bb1a5433): zero offspring and no new cells, all LOTS retire.
- [No production · ON](https://marccraigartist.github.io/lots-white-room/densities/morphogenesis/index.html#1b0f3de626eb20f2a8acfbe6-langlands): zero offspring and no new cells, despite actual uptake of the optional mathematical channels.

The examples are deliberately selected witnesses, not an estimate of typical outcomes. The successful specimens reached programmed capacities. The observations demonstrate autonomy within the specified substrate only. All random room starts use browser-generated seed bytes; a given seed and mode produce a replayable trace.
