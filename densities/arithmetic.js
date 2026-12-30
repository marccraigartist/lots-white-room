// Finite models of operations in Challenge.lean at the commit in catalog.js.
// Input parameters are constructed for the artwork. No claim of automorphy.
const scorebook=[
['Partial Weyl reversal',943,'Fix the first m positions and reverse the remaining strand indices. The resulting crossings lace adjacent rows.'],
['Euler factor polynomial',4081,'The 12 LOTS supply nonzero complex values a. Stones sit at the zeros 1/a of P(X) = ∏ (1 − aX). The wire follows sampled contours of equal |P|.'],
['Weil tensor decomposition',388,'The two positive weights contribute their sum and absolute difference. They set the two strokes of a ligature above each sign.'],
['Hecke diagonal',7844,'Scale the first j axes by a common factor, leaving the rest fixed. The diagonal stretches the shape of each bite into the clay.'],
['Tensor multiset',4083,'Multiply two lists of complex phases in pairs. Every product sends a filament in its own direction.'],
['Direct imports',0,'Each of the 105 direct import lines in Results/Main.lean contributes a strut. Its dotted path sets the height.'],
['Hodge multiplicities',23423,'Repeat each integer according to its count. Here the counts come from dotted name depths and replace Hodge numbers. The repeated weights press ridges into successive layers.'],
['Hecke diagonal',7844,'The first j heights in each ordered block are stretched together. j and the scale change across blocks.'],
['Translated pairs',32914,'Each point z gives the pair z and z+1. The local unit is a short distance along the torn edge. Two stitches share each repair.'],
['Tensor square',17820,'Pairwise products of diagonal entries of a complex matrix give the diagonal of its tensor square. Their phases drive the four-dimensional loops.'],
['Duality',394,'Negating the second coordinate of a real Weil parameter produces a reflected pair. Each rib gains a partner on the other side.'],
['Tensor Satake',9133,'All pairwise products of two multisets become a table of phases. The warp and weft read this table along different axes.'],
['Contravariant transform',32908,'At exponent zero, each nonzero parameter becomes its reciprocal. Each blind route has a second path drawn with reciprocal steps.'],
['Prime number main term',25350,'The sum of x exp(i u log x)/(1+i u) over a multiset of real frequencies adds a changing current. The frequencies are constructed from the run.'],
['Name hierarchy',0,'Each LOTS follows the dotted names it encountered. Every segment contributes a radial stroke. Lines join makers that exchanged messages.'],
['The correspondence',4081,'Each of the 3,858 comparator entries is a stitch. Shared dotted prefixes group them. A strand follows a 3D curve shaped by the twelve programs. Euler factor values bend the cross sections. The fine bridges record 105 direct imports. These are name groups, not logical dependencies.']
]
const productPhases=(a,b)=>a.flatMap(x=>b.map(y=>x+y))
const weyl=(i,n,m)=>i<m?i:n+m-1-i
const diagonal=(i,j,q)=>i<j?q:1
function euler(a,x,y){
 let u=1,v=0
 for(let [r,s] of a){let c=1-r*x+s*y,d=-r*y-s*x;[u,v]=[u*c-v*d,v*c+u*d]}
 return [u,v]
}
function mainTerm(freq,x){
 let u=0,v=0
 for(let f of freq){
 let t=f*Math.log(x),a=Math.cos(t),b=Math.sin(t),k=x/(1+f*f)
 u+=k*(a+f*b);v+=k*(b-f*a)
 }
 return [u,v]
}
