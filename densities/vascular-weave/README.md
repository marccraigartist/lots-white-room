# WHITE ROOM — Alien Botany: Vascular Weave

Twelve distinct organisms, a common material, twelve compulsory grafts, one growing tissue graph.
No image assets, paid APIs, runtime network calls or generated textures are required.

## Development
- The unchanged native 47-glyph interpreter receives eight observation bytes from each LOT encounter; the seventh byte is a distinct Langlands-inspired channel for each LOT.
- Twelve independent seed namespaces occupy an FCC nearest-neighbour reference lattice. Each growth operation adds an actual new ring and triangle strip; projected physical coordinates can deform continuously. Tissue width, thickness, curvature, folding, branch choice, duration and colour vary, using LOTS output and founder seed.
- Native output determines the cyclic order of mandatory grafts. Each connection joins two existing tissue rings via further same-material rings. No LOT can decline growth or its binding. The twelve bodies converge over twelve rounds; growth proceeds after binding, including new axial links on another LOT's lineage.
- Hosts provide geometry, growth constraints, finite rounds, compulsory connectivity, environmental mappings and rendering. This is artificial life artwork, not a scientific vascular-flow model. The underlying graph is connected; the surface is a joined ring-strip mesh and may have branches, overlaps and non-manifold junctions rather than a watertight tissue simulation.
- Langlands off zeroes the channel byte while retaining native LOTS encounters. Every ordinary visit uses fresh 128-bit seed bytes; repeat geometry cannot be ruled out mathematically. For replay use #<32 hex digits> or #<32 hex digits>-off.

## Twelve mathematical channels

Pinned source: https://github.com/constantterm/gln/blob/2e2c0bfdd88ec0fd0bc137d3b503558aeb2d7474/Challenge.lean

The following numerical artistic analogues are mapped to native observations. None is a claim of executing a Lean theorem or proof:

| LOT | definition | line | analogue |
|---:|---|---:|---|
|1|dualP|335|negation|
|2|parameterDim|337|dimension sum|
|3|shift|339|additive shift|
|4|sup|341|shifted exponent spread|
|5|RI.realWeilTensorDecomposition|388|paired weights|
|6|detSign|402|parity sign|
|7|restrictRealParameterToComplex|825|signed weights|
|8|pz|830|positive offset|
|9|antiholomorphicExponents|832|negative offset|
|10|eulerFactorPolynomial|4081|two-factor product|
|11|ten|4083|phase product real part|
|12|qs|4085|power scaling|

## Reproducible checks
Run `node audit.cjs`. Sixteen deterministic runs and sixteen replays exercise eight independent seeds across mathematical on/off modes, at 72/100 rounds. Checks cover compulsory growth, distinct channels, correct lattice parity and adjacency, all twelve grafts and a single final component, post-graft growth, cross-lineage links and differing mathematical-on/off shapes. See audit.json. 


## GLB export

Use **Save GLB** at any point on the timeline. It pauses growth and writes a glTF 2.0 binary model with baked, world-space geometry and vertex colours. The living membrane and raised 3D fibre mesh are separate editable objects. The export uses the same ring and graft geometry generator as the canvas, including partial grafts and the selected LOT if isolated. The model contains no animation, camera, lighting or external assets. In Blender, use File → Import → glTF 2.0. The triangulated membrane is not guaranteed to be watertight; the fibres are raised geometry intended for visual use. 
Run `node glb-audit.cjs` to test container headers, indices, buffer bounds, finite positions and normals, and exported geometry against the development state. 
