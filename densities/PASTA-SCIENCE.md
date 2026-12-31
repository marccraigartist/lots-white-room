# PASTA IMPOSSIBILE — Scientific Experiment v1
Marc Craig / WHITE ROOM / LOTS47

## Question and scope
Does the LOTS47 interpreter with 12 distinct Langlands-derived numerical inputs and direct outcome feedback improve a bounded pasta design's simulated retention versus matched alternatives? This is exploratory computational design, not a validated food-process model.

## Frozen comparison
- A: native LOTS47, twelve distinct K inputs, programme inheritance, direct outcome feedback.
- B: same except K is neutral (127; no Langlands pulse).
- C: same K and programme inheritance, but direct score, feedback and decision registers neutralized. Archive/selection still uses objective values. This isolates direct outcome feedback, not all learning or inheritance.
- D: conventional stochastic archive-based evolutionary search, deterministic PRNG.
- All start at the same sheet, use the same 12-dimensional byte parameterization, 12 curl/twist morphology cells, mutation operator, geometric constraints and 48 evaluations per generation. Agent refusals consume a slot by reevaluating the parent. Actual changed proposals are disclosed separately.
- Primary outcome: fine-mesh validation score of the final training-selected champion. Training: 18 cases (six directions, three hypothetical rheologies). Validation: eight seeded directions with perturbed fluid parameters, separate from training and never used by agents or selectors. Validation is inspectable, not externally blinded. For confirmatory study, preregister seed count, generation count, statistic, parameter distributions, and independent externally generated held-out conditions before seeing results.
- Numerical sensitivity: same validation cases at 14×10/1 s, 14×10/0.5 s and 28×20/0.5 s; no claim of mesh convergence. Consider rank differences against numerical sensitivity before interpreting winners.

## Physical model
Given film depth h, projected gravitational body force per volume G=rho*g*sin(theta), Bingham viscosity mu and yield stress tau, yielded thickness a=max(0,h-tau/G), flux per width q=G*a²*(3h-a)/(6mu). Exact Newtonian and unyielded limits are tested. The curved sheet uses a triangular vertex-control-volume graph. Adjacent edges use a median-dual width approximation; strictly downhill transport is solved in height order with a local implicit mass balance. Open rim edges extrapolate the outward downhill direction. Volume is conserved to floating-point tolerance; nonnegativity and local root residuals are monitored. Duration 6 s. Initial area 1800 mm² and film depth equal for each shape in each scenario. Three hypothetical rheologies, not measured pesto properties: (rho kg/m³, mu Pa·s, tau Pa, h mm): (1030,.10,.1,.8), (1050,.35,.8,.8), (1080,1,2,1). Objective 500×(mean retained fraction + worst retained fraction), rounded, 0–1000.

This is gravity-only lubrication-inspired graph transport, NOT calibrated multiphase CFD; hydrostatic depth gradients, contact angle/adhesion, capillary pressure, wetting, substrate curvature effects on film pressure, detachment, shear thinning, particles and temperature are omitted. High local film depth warns about thin-film validity. Nominal sheet thickness 1 mm. Geometry has an analytically injective mid-surface plus sampled bend/rim/envelope constraints; no solid-shell or manufacturability certification. A constant-diffusivity Fickian slab uptake sensitivity is recorded, with hypothetical diffusivities, but is identical for constant thickness and not used to rank candidates. Water absorption, matrix relaxation and starch gelatinization are coupled in real cooking. No physical measurement is fabricated.

## Running
Open scientific-pasta.html in GitHub Pages; 12/100/1000 generations run locally in the browser (large batches may take hours, device must remain active). Reopen the same seed URL to resume its local checkpoint; New lineage generates new seed. JSON record holds all generation summaries, current programmes, last 12 generations of detailed events from current visit. Same code and seed can replay events.
- node science-test.cjs — checks native state inheritance, matched budgets, reproducibility, ablations, analytic limits, validation and mass conservation.
- node science-study.cjs 12 12 > study.json — paired study of 12 seeds for 12 generations; large runs take time. Outputs all outcomes, not only wins.
- All code runs without paid compute/services. Rendering uses actual selected geometry and simulated film-thickness frames, not a decorative sauce bath.

## Kitchen/lab verification (required before physical superiority claim)
Preregister primary endpoint retained sauce mass/dry pasta mass, and secondary endpoints cooking loss % (solids lost / dry mass), water absorption %, firmness and blind sensory acceptance. Compare A/B/C/D candidates plus matched conventional reference. Use standardized semolina recipe, matched dry mass/thickness, randomized coded samples and independently replicated batches. Determine optimum cooking time per shape; cook to equivalent doneness. Fix water ratio, temperature, sauce recipe, temperature, coating procedure, drain orientation/time and scale protocol. Measure pre-coating wet mass and post-drain coated mass; blank drain control for water loss. Record uncertainties and failures. Instrumental firmness and blind tasting require physical setup. Calibrate rheology with measured flow curves at use temperature and measure wetting/contact angle before using those in a more complete solver.

## Sources
- N.J. Balmforth, review of viscoplastic free-surface flow: https://personal.math.ubc.ca/~njb/Research/njbrev.pdf
- Cafieri et al., pasta hydration, Journal of Cereal Science 48 (2008), doi:10.1016/j.jcs.2008.06.010.
- Physicochemical and Sensorial Characterization of Artisanal Pasta, https://pmc.ncbi.nlm.nih.gov/articles/PMC9601503/
