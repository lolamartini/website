/*
 * Everything the site knows about the papers lives in this file.
 *
 * To add a paper:
 *   1. Put the PDF in /papers.
 *   2. Copy one entry below to the top of PAPERS and fill it in (newest first).
 *      Abstracts use LaTeX between \( ... \) and \[ ... \].
 *   3. Run:  node tools/build.mjs
 *      That rewrites the papers on the home page, the page of each paper,
 *      the sitemap and the search-engine data. Nothing else needs editing.
 *
 * "field" is one of the keys of FIELDS. A new field (say "climate") is one new
 * line in FIELDS; the home page then lists it, offers it as a filter and adds
 * its "about" words to the sentence under the name.
 */
export const AUTHOR = { name: "Lola Rosa Martinez", family: "Martinez", given: "Lola Rosa" };

export const FIELDS = {
  quantum: { label: "Quantum information", about: ["quantum noise", "quantum algorithms"] },
  mathematics: { label: "Mathematics", about: ["the algebra underneath them"] },
  // climate: { label: "Climate dynamics", about: ["tipping points in the ocean’s circulation"] },
};

export const PAPERS = [
  {
    slug: "keyed-watermarks-quantum-noise",
    field: "quantum",
    title: "Keyed Watermarks in Quantum Noise",
    subtitle: "Undetectable under LPN, Unforgeable without Quantum Memory",
    date: "2026-12-13",
    pages: 9,
    zenodo: "25167255",
    doi: "10.5281/zenodo.25167255",
    pdf: "papers/keyed-watermarks-quantum-noise.pdf",
    tags: ["Quantum cloud", "Cryptography", "Lean 4"],
    teaser:
      "A secret signature a provider can hide in its quantum processor's noise. It is invisible without the key, and it can't be forged by anyone without a quantum memory.",
    abstract: String.raw`
<p>Cloud users cannot see which quantum processor ran their job, and existing noise fingerprints can be learned and therefore imitated. We propose a keyed watermark that a provider embeds in the twirled noise of its own device, entirely in software, by injecting Pauli errors drawn from Learning-Parity-with-Noise (LPN) samples during Pauli twirling. A key holder verifies the mark with three ancilla-free Pauli-fidelity estimates per watermarked layer.</p>
<p>The mark has five properties. <strong>(i)</strong> It costs the same fidelity as adding depolarizing noise of the same strength. <strong>(ii)</strong> Under the quantum hardness of LPN, no efficient algorithm can tell a watermarked device from an unmarked one, even with unlimited entanglement. <strong>(iii)</strong> A forger without the key passes each layer with probability at most about \(1/(1+\beta L)\) in the limit of tight verification windows, where \(\beta\) is the LPN bias and \(L\) the device’s fidelity at the secret Pauli, and this bound multiplies across independently keyed layers. A forger with \(k\) ancilla qubits must, in addition, use \(2^{\Omega(n-k)}\) channel queries before its view depends on the key. <strong>(iv)</strong> Conversely, a forger with an \(n\)-qubit quantum memory forges the mark by recording Bell samples and replaying them. Unforgeability is therefore governed exactly by quantum memory. <strong>(v)</strong> Replay is traceable: with per-customer keys, a replayed forgery identifies the leaking customers, and a device built without an innocent customer’s sessions frames them only with probability exponentially small in the number of marked layers.</p>
<p>In Pauli-frame simulations on 20 to 60 qubits, the genuine device passed in every trial and a depolarized control in none, the best key-less forgery we found passed half the time, record-and-replay succeeded in every trial, and replayed forgeries were traced to their sources in every trial. The combinatorial core of the soundness proof is machine-checked in Lean 4.</p>`,
  },
  {
    slug: "certifying-markovian-pauli-noise",
    field: "quantum",
    title: "Certifying Markovian Pauli Noise",
    subtitle: "An Exponential Memory Advantage and an LPN Barrier",
    date: "2026-12-13",
    pages: 17,
    zenodo: "25162914",
    doi: "10.5281/zenodo.25162914",
    pdf: "papers/certifying-markovian-pauli-noise.pdf",
    tags: ["Quantum noise", "Complexity", "Lean 4"],
    teaser:
      "How hard is it to check that a device's noise is Markovian? Quantum memory makes it exponentially cheaper in samples, but a Learning-Parity-with-Noise barrier blocks efficient testing.",
    abstract: String.raw`
<p>Pauli–Lindblad models with nonnegative rates underpin probabilistic error cancellation and amplification, yet twirled noise frequently violates them. We study the complexity of <em>testing</em> whether an unknown \(n\)-qubit Pauli channel is Pauli–Lindblad Markovian or \(\varepsilon\)-far from every such channel. With an entangled ancilla, \(\Theta(n/\varepsilon^2)\) channel uses are necessary and sufficient, and no other strategy does better. Without quantum memory, \(\Omega(2^n/\varepsilon^2)\) measurements are needed, even with adaptivity and concatenation. With \(k\) ancilla qubits and no concatenation the cost is \(\tilde\Theta(2^{n-k}/\varepsilon^2)\), for which we give a short self-contained lower-bound proof.</p>
<p>The sample-efficient entangled tester is, however, unlikely to be efficient: any polynomial-time tester, quantum or classical, with any form of access, would solve decision Learning Parity with Noise with secrets of length \(2n-1\) at constant noise. This barrier persists for gates within diamond distance \(O(\tau)\) of the identity, assuming LPN at noise rate \(\tau\), but disappears under a sparse-generator promise. For approximately sparse noise, certification is efficient when the model residual is \(O(\varepsilon/n)\) and LPN-hard once it reaches \(O(\varepsilon)\). Hence there exist “pseudo-non-Markovian” Pauli channels, a constant distance from Markovian, that no efficient experiment can tell apart from a Markovian one under the LPN assumption.</p>
<p>Along the way we show that Markovian Pauli eigenvalues are supermultiplicative, \(\lambda_{b+c} \ge \lambda_b\lambda_c\), which is also sufficient for one qubit but not for two. We also show that the error support of a Markovian Pauli channel is a subgroup, so its Kraus rank is a power of two. Near the identity, non-Markovianity is second order in the infidelity \(t\), and repeating the channel \(\Theta(1/t)\) times amplifies it linearly, which cuts the memoryless cost by a factor \(1/t\). We illustrate this on a twirled cross-resonance gate. Verifying a violation at a <em>known</em> triple of Paulis costs only \(O(1/\varepsilon^2)\) uses, even without an ancilla: the hardness lies entirely in finding the violation. The finite and algebraic steps are machine-checked in Lean 4.</p>`,
  },
  {
    slug: "unital-matrix-subalgebra-dimensions",
    field: "mathematics",
    title: "The Dimensions of Unital Matrix Subalgebras",
    subtitle: "A Complete Self-Similar Description",
    date: "2026-12-13",
    pages: 18,
    zenodo: "25140396",
    doi: "10.5281/zenodo.25140396",
    pdf: "papers/unital-matrix-subalgebra-dimensions.pdf",
    tags: ["Algebra", "Quantum dynamics", "Lean 4"],
    teaser:
      "Which numbers can be the dimension of a subalgebra of n×n matrices? A complete answer through a self-similar recursion, which also turns out to be exactly the set of Kraus ranks of Markovian quantum channels.",
    abstract: String.raw`
<p>Let \(\mathcal{D}(n)\) be the set of dimensions of unital subalgebras of \(M_n(\mathbb{F})\), \(\mathbb{F}\) algebraically closed. We determine \(\mathcal{D}(n)\) for every \(n\). For \(n \ge 9\) it is given by the self-similar recursion</p>
<p class="display">\[\mathcal{D}(n) = \{n^2\} \cup [1,n] \cup \bigcup_{k=1}^{n-1} \Big( n^2 - kn + \big(\mathcal{D}(k) \cap [1,n]\big) \Big),\]</p>
<p>and for \(n \le 8\), where this truncated recursion fails (only at \(n = 8\), by the single value 48), it is listed explicitly. Thus the window \((n^2-kn,\, n^2-(k-1)n]\) is a translate of an initial segment of \(\mathcal{D}(k)\). The top windows recover the theorem of Agore that the largest proper dimension is \(n^2-n+1\), and give a second gap \(\{n^2-2n+5, \dots, n^2-n\}\) and, from \(n = 9\) on, further gaps. Without truncating the windows, the single recursion \(\mathcal{D}(n) = [1, 1+\binom{n}{2}] \cup \{n^2\} \cup \bigcup_{1\le k &lt; n} (n^2-kn+\mathcal{D}(k))\) holds for <em>every</em> \(n \ge 1\). There are \(\tfrac{2}{3}n^{3/2} + O(n^{5/4})\) integers in \([1,n^2]\) that are not dimensions.</p>
<p>The proof combines structural algebra, analytic bounds for large \(n\) and a verified computation for small and intermediate \(n\):</p>
<ul>
<li>a collapse theorem: an algebra with a composition factor of size \(N > n/2\) has the same dimension as an algebra obtained by shrinking that factor;</li>
<li>a flag bound, which forces such a factor in the top windows;</li>
<li>a combinatorial closure property of the recursion, proved by explicit inequalities for \(n \ge 400\);</li>
<li>a finite computer verification, by two independent programs: the exact recursion for \(n \le 56\), and the closure property for \(9 \le n \le 399\).</li>
</ul>
<p>Burnside’s theorem, the maximal-dimension bound, the second gap for all \(n \ge 3\) and the constructive half of the recursion are machine-checked in Lean 4 with Mathlib. The Kraus operators of a quantum dynamical semigroup span a translate \(e^{tK}\mathcal{A}\) of a unital algebra, so \(\mathcal{D}(n)\) contains every Kraus rank of a Markovian quantum channel on an \(n\)-level system. We show that every element is attained by a <em>trace-preserving</em> GKSL semigroup, so \(\mathcal{D}(n)\) is exactly the set of Kraus ranks of Markovian CPTP channels. For unital Markovian channels, and more generally whenever there is a faithful invariant state, the algebra is semisimple and the ranks are exactly the dimensions of unital \(*\)-subalgebras. A Kraus rank outside this set therefore certifies a transient subspace.</p>`,
  },
  {
    slug: "optimal-hidden-shift-measurements",
    field: "quantum",
    title: "Optimal Hidden-Shift Measurements",
    subtitle:
      "and a Polynomial-Time Quantum Algorithm for Shifted Quadratic Characters in Characteristic Three",
    date: "2026-11-27",
    dateNote: "v2 with a note added, 29 Nov 2026",
    pages: 23,
    zenodo: "24577607",
    doi: "10.5281/zenodo.24577607",
    pdf: "papers/optimal-hidden-shift-measurements.pdf",
    tags: ["Quantum algorithms", "Number theory", "Lean 4"],
    teaser:
      "The exact limits of measuring a hidden shift, and a one-query polynomial-time quantum algorithm whose key ingredient is counting points on elliptic curves.",
    abstract: String.raw`
<p>We study the hidden shift problem for unimodular functions on finite abelian groups: given a known \(f\) and a phase oracle for \(f(x+s)\), find \(s\).</p>
<p><strong>Query optimality.</strong> For \(k\) parallel queries on the uniform superposition, the optimal success probability is \(\big(\sum_\chi \sqrt{p^{*k}(\chi)}\big)^2/|G| = 2^{H_{1/2}(p^{*k})}/|G|\), where \(p\) is the Fourier power spectrum of \(f\). This extends the pretty-good-measurement analysis of Childs, Kothari, Ozols and Rötteler to all finite abelian groups and proves optimality. For one query, \(\|\hat f\|_1^2/|G|\) is optimal over all algorithms. For Boolean functions with a bit oracle we give the exact optimum, which beats the pretty good measurement for about 79% of random functions. The optimal failure probability is asymptotically a quarter of the \(2k\)-th moment of the autocorrelation of \(f\).</p>
<p><strong>Computational cost.</strong> The optimal measurement consists of efficient Fourier transforms and one “junk erasure” step. No unimodular function has a Sidon-set Fourier support.</p>
<p><strong>Main result.</strong> For \(f(x) = \chi(x^2+a)\), with \(\chi\) the quadratic character, the Fourier coefficients are Kloosterman sums. Over \(\mathbb{F}_{3^n}\) these are elliptic-curve point counts, which are computable in polynomial time. This gives a one-query quantum algorithm with \(O(n^{3+\varepsilon})\) gates that succeeds with probability at least \(q/(2\sqrt{q}+2)^2 \to 1/4\), and about 0.72 in experiments, where \(q = 3^n\). Classically, \(\Theta(n)\) queries are necessary and sufficient, and for \(-a\) a square the problem is at least as hard as the shifted Legendre symbol problem; superpolynomial classical hardness remains a conjecture. The success guarantee and the optimality theorems are formally verified in Lean 4 with Mathlib, without Weil’s theorem.</p>`,
  },
];
