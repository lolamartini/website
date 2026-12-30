# Optimal Hidden-Shift Measurements and a Polynomial-Time Quantum Algorithm for Shifted Quadratic Characters in Characteristic Three

- Author: Lola Rosa Martinez
- Published: 27 November 2026 (v2 with a note added, 29 Nov 2026), preprint on Zenodo, 23 pages
- DOI: https://doi.org/10.5281/zenodo.24577607
- PDF (the version of record): https://lola.art/papers/optimal-hidden-shift-measurements.pdf
- Web page: https://lola.art/papers/optimal-hidden-shift-measurements/
- Topics: Quantum information, Quantum algorithms, Number theory
- License: CC BY 4.0

In one line: The exact limits of measuring a hidden shift, and a one-query polynomial-time quantum algorithm whose key ingredient is counting points on elliptic curves.

Cite as: Martinez, Lola Rosa (2026). Optimal Hidden-Shift Measurements and a Polynomial-Time Quantum Algorithm for Shifted Quadratic Characters in Characteristic Three. Zenodo. https://doi.org/10.5281/zenodo.24577607

This is the full text, converted from the LaTeX source. Formulas are LaTeX between dollar signs.

## Abstract

We study the hidden shift problem for unimodular functions on finite abelian groups: given a known $f$ and a phase oracle for $f(x + s)$, find $s$.

**Query optimality.** For $k$ parallel queries on the uniform superposition, the optimal success probability is $(\sum _\chi \sqrt{p^{*k}(\chi )})^{2}/|G| = 2^{H_{1/2}(p^{*k})}/|G|$, where $p$ is the Fourier power spectrum of $f$. This extends the pretty-good-measurement analysis of Childs, Kothari, Ozols and Rötteler to all finite abelian groups and proves optimality. For one query, $\Vert \hat{f}\Vert _{1}^{2}/|G|$ is optimal over all algorithms. For Boolean functions with a bit oracle we give the exact optimum, which beats the pretty good measurement for about 79% of random functions. The optimal failure probability is asymptotically a quarter of the 2k-th moment of the autocorrelation of $f$.

**Computational cost.** The optimal measurement consists of efficient Fourier transforms and one “junk erasure” step. No unimodular function has a Sidon-set Fourier support.

**Main result.** For $f(x) = \chi (x^{2} + a)$, with $\chi$ the quadratic character, the Fourier coefficients are Kloosterman sums. Over $F_{3^{n}}$ these are elliptic-curve point counts, which are computable in polynomial time. This gives a one-query quantum algorithm with $O(n^{3+\varepsilon })$ gates that succeeds with probability at least $q/(2\sqrt{q} + 2)^{2} \to 1/4$, and about 0.72 in experiments, where $q = 3^{n}$. Classically, $\Theta (n)$ queries are necessary and sufficient, and for $-a$ a square the problem is at least as hard as the shifted Legendre symbol problem; superpolynomial classical hardness remains a conjecture. The success guarantee and the optimality theorems are formally verified in Lean 4 with Mathlib, without Weil’s theorem.

## 1. Introduction

The hidden shift problem sits beside the hidden subgroup problem as a main source of quantum speedups [vDHI06, CvD10]. We are given a known function $f$ on a finite abelian group $G$ and oracle access to $g(x) = f(x + s)$, and we must find $s$. Two cases are well understood:

- **Flat spectrum.** When $f$ is bent (all Fourier coefficients of equal magnitude), or is the Legendre symbol on $F_p$, one query and two Fourier transforms find $s$ with probability close to 1 [Röt10, vDHI06].

- **Injective functions.** When $f$ is injective on a cyclic group, the problem is equivalent to the dihedral hidden subgroup problem. The best known algorithm is Kuperberg’s subexponential sieve [Kup05].

The ground in between is less mapped. Gavinsky, Rötteler and Roland [GRR11] and Childs, Kothari, Ozols and Rötteler [CKOR13] studied Boolean functions on $Z_2^n$. In particular, CKOR13 computed the success probability of the pretty good measurement (PGM) on $k$ copies. They left open whether the PGM is optimal, and what the time complexity of the problem is. Stokvis [Sto25] treats complex-valued functions with an amplitude register.

This paper does two things.

1.  **A complete query-optimality theory** for unimodular $f$ on every finite abelian group, with parallel queries. It identifies exactly where the computational difficulty lies.

2.  **A new efficient algorithm.** We use that identification to obtain a polynomial-time algorithm for a hidden shift of nonlinear algebraic type over $F_{3^{n}}$, a problem whose classical complexity is open.

### 1.1 Main result

Let $q$ be an odd prime power, $\chi$ the quadratic character of $F_q$, and $a \in F_q^\times$. Define $f_a(x) = \chi (x^{2} + a)$, with the value at the (at most two) zeros of $x^{2} + a$ replaced by 1. The **shifted quadratic character of a quadratic** problem asks for $s$, given a phase oracle for $x \mapsto f_a(x + s)$.

**Theorem 1.1.** Let $q = 3^{n}$. There is a quantum algorithm that makes one query to the oracle, runs in time $\mathrm{poly}(n)$, and outputs $s$ with probability at least

$$\frac{q}{(2\sqrt q+2)^2} \;\xrightarrow[q\to\infty]{}\; \frac14$$

With classical verification of the output, an expected $O(1)$ queries suffice to find $s$ with certainty. Under Sato–Tate equidistribution of the relevant Kloosterman sums, the one-query success probability tends to $64/(9\pi ^{2}) \approx 0.7205$. We do not prove that the problem is classically hard. Section 6 shows that, when $-a$ is a square, it is at least as hard as the shifted Legendre symbol problem, whose classical hardness is a standing conjecture [vDHI06]. So Theorem 1.1 is a candidate for a superpolynomial quantum advantage, not a proven one.

The algorithm is an instance of a general template. The optimal one-query measurement (Theorem 3.4) needs the phases of the Fourier coefficients of $f$. For $f_a$, these coefficients are Kloosterman sums (Proposition 6.1). Over prime fields, no efficient method is known for computing or approximating Kloosterman sums [Bru18]. Over $F_{3^{n}}$, $K(b) = \#E_b(F_q) - q - 1$ for the elliptic curve $E_b : y^{2} = x^{3} + x^{2} - b$ (Lemma 6.5, proved here via Gauss sums; compare [Lis08, AG14]), and $\#E_b$ can be computed in polynomial time by p-adic point counting [Ked01, GR06].

### 1.2 Contributions

1.  **Theorem 3.2 (k-query law).** For every finite abelian $G$ and unimodular $f$, the optimal success probability with $k$ parallel uniform queries is $P_k = (\sum _\chi \sqrt{p^{*k}(\chi )})^{2}/|G|$. It is attained by an explicit measurement.

2.  **Theorem 3.4 (one-query optimality).** With a phase oracle, the $k = 1$ value $\Vert \hat{f}\Vert _{1}^{2}/|G|$ is optimal over all one-query algorithms, including arbitrary input states and ancillas. With a bit oracle for Boolean $f$, the optimum is $(1 + \beta ^{2})/|G|$ whenever this exceeds the PGM value, for an explicit spectral quantity $\beta$. This answers a question left open in [CKOR13].

3.  **Theorem 4.1 (failure law).** $1 - P_k \le 2M_k$, and 1 $- P_k = M_k/4 + o(M_k)$ under a mild condition, where $M_k = \sum _{u\neq 0} |c(u)|^{2k}$ and $c$ is the autocorrelation of $f$. For random unimodular functions on $Z_p$, the expected failure is at most $2k!/p^{k-1}$.

4.  **Section 5 (computational cost).** The optimal measurement is QFTs plus one junk-erasure step (Proposition 5.1). Junk erasure always costs $O(|G|^{1/2})$ state preparations (Proposition 5.2). No unimodular function has Sidon Fourier support (Theorem 5.3).

5.  **Section 6 (main theorem).** We identify the spectrum of $f_a$ with Kloosterman sums and prove Theorem 1.1.

### 1.3 Related work

- **Russell and Shparlinski** [RS04] reconstruct a hidden square-free monic polynomial $F$ over $F_p$ from the values $\chi (F(x))$. They use $O(d)$ quantum queries but do not analyze running time. Our problem is the special case $F(x) = (x + s)^{2} + a$ with a known, but over $F_{3^{n}}$, which they do not treat, and with polynomial running time.

- **Childs, Schulman and Vazirani** [CSV07] introduced hidden nonlinear structures over finite fields, and Montanaro [Mon09] studied shifted subset problems. Van Dam gave quantum algorithms for problems on quadratic residues [vD02], and Bourgain, Garaev, Konyagin and Shparlinski studied the classical complexity of the hidden shifted power problem [BGKS12]. In the CSV hidden radius problem in even dimension, the measurement statistics depend on untwisted Kloosterman sums, which have no closed form, and CSV work with their limiting Sato–Tate distribution instead. Over $F_{3^{n}}$, Lemma 6.5 makes those sums exactly computable, which may simplify that analysis; we do not pursue this here.

- **Bruin** [Bru18] gives quantum algorithms that prepare states whose amplitudes are Kloosterman sums, and that estimate a single sum in time about $\sqrt{q}$. He notes that efficient approximation of Kloosterman sums would benefit hidden-nonlinear-structure algorithms.

To our knowledge, the use of elliptic-curve point counting to compute the phase table of an optimal hidden-shift measurement is new.

## 2. Preliminaries

Let $G$ be a finite abelian group, written additively, with $N = |G|$, and let $\hat{G}$ be its group of characters $\chi : G \to U(1)$. We use the orthogonality relation $\sum _{x\in G} \chi (x) \operatorname{conj}(\psi (x)) = N\cdot \delta _{\chi \psi }$. The quantum Fourier transform is

$$F\lvert x\rangle = \frac{1}{\sqrt N}\sum_{\chi\in\hat G}\chi(x)\lvert\chi\rangle$$

It can be implemented with $\mathrm{poly}(\log N)$ gates when $G$ is given as a product of cyclic groups [Kit95].

**Spectrum and autocorrelation.** A function $f : G \to U(1)$ is *unimodular*. Write $|\psi _f\rangle = N^{-1/2} \sum _x f(x)|x\rangle$, and define

$$a_\chi = \langle\chi\rvert F\lvert\psi_f\rangle = \frac1N\sum_x f(x)\chi(x), \qquad p(\chi) = |a_\chi|^2, \qquad c(u) = \frac1N\sum_x \overline{f(x)}\,f(x+u)$$

By unitarity, $p$ is a probability distribution on $\hat{G}$, and $c(0) = 1$. We write $\chi _{0}$ for the trivial character. We write $\Vert a\Vert _{1} = \sum _\chi |a_\chi |$, and $p^{*k}$ for the k-fold convolution of $p$ on $\hat{G}$.

**Oracle models.**

- A *phase oracle* for $g$ acts as $|x\rangle \mapsto g(x)|x\rangle$, possibly tensored with the identity on an ancilla.

- For $f : G \to \{\pm 1\}$, a *bit oracle* acts as $|x, b\rangle \mapsto |x, b \oplus [f(x) = -1]\rangle$. In the $|\pm \rangle$ basis of $b$, it acts as the identity on $|x, +\rangle$ and as multiplication by f(x) on $|x, -\rangle$.

**The problem.** The hidden shift problem for $f$: given $f$, and an oracle for $g_s(x) = f(x + s)$ with $s$ uniform on $G$, output $s$. A *parallel k-query uniform algorithm* prepares $|\Psi _s\rangle = |\psi _{g_s}\rangle ^{\otimes k}$ and then measures.

**Key identity.** Substituting $y = x + s$ gives

$$F\lvert\psi_{g_s}\rangle = \sum_{\chi}\overline{\chi(s)}\,a_\chi\lvert\chi\rangle, \qquad \langle\psi_{g_s}\vert\psi_{g_t}\rangle = \sum_\chi p(\chi)\,\overline{\chi(t-s)} = c(t-s)$$

## 3. Optimal query algorithms

### 3.1 Discriminating symmetric pure states

**Lemma 3.1.** Let $U$ be a unitary representation of $G$, and let $|\phi _s\rangle = U_s|\phi _0\rangle$ for $s \in G$, each with prior 1/N. The Gram matrix $\Gamma _{st} = \langle \phi _s|\phi _t\rangle$ depends only on $t - s$, so $\Gamma ^{1/2}$ has a constant diagonal entry $g_{0}$. The maximum probability of identifying $s$ is exactly $g_{0}^{2}$, and the square-root measurement attains it.

This is the known optimality of the square-root measurement for geometrically uniform states [BKMH97, EF01]. We include a short proof.

*Proof.* Let $\Phi$ have columns $|\phi _s\rangle$. Then $\Gamma = \Phi ^{\dagger} \Phi$ and $S = \Phi \Phi ^{\dagger} = \sum _s |\phi _s\rangle \langle \phi _s|$. The singular value decomposition $\Phi = W\Sigma V^{\dagger}$ gives $\Phi ^{\dagger} S^{-1/2} \Phi = \Gamma ^{1/2}$, with the inverse taken on the support of $S$. Hence $\langle \phi _s|S^{-1/2}|\phi _s\rangle = g_{0}$ for all $s$.

*Achievability.* Set $E_s = S^{-1/2}|\phi _s\rangle \langle \phi _s|S^{-1/2}$, and add the projector onto ker $S$ to $E_0$. This is a POVM, and its success probability is $N^{-1} \sum _s g_{0}^{2} = g_{0}^{2}$.

*Converse.* Let $Y = (g_{0}/N) S^{1/2}$. Because $|\phi _s\rangle$ lies in the range of $S$ and, with inverses taken on the support of $S$ as above, $\langle \phi _s|Y^{-1}|\phi _s\rangle = (N/g_{0})\langle \phi _s|S^{-1/2}|\phi _s\rangle = N$, we have $Y \ge N^{-1}|\phi _s\rangle \langle \phi _s|$ for every $s$. So for any POVM $\{E_s\}$,

$$\frac1N\sum_s\langle\phi_s|E_s|\phi_s\rangle\le\sum_s\operatorname{Tr}(E_sY)=\operatorname{Tr}Y=\frac{g_0}{N}\operatorname{Tr}\Gamma^{1/2}=g_0^2$$

∎

### 3.2 The k-query law

**Theorem 3.2.** For every finite abelian $G$, unimodular $f$ and $k \ge 1$, the optimal success probability of a parallel k-query uniform algorithm is

$$P_k(f)=\frac1N\Big(\sum_{\chi\in\hat G}\sqrt{p^{*k}(\chi)}\Big)^{2}=\frac{2^{H_{1/2}(p^{*k})}}{N}$$

*Proof.* By Section 2, $\langle \Psi _s|\Psi _t\rangle = c(t - s)^k$, and the states are symmetric under the shift representation, so Lemma 3.1 applies. Since $c(u) = \sum _\chi p(\chi ) \operatorname{conj}(\chi (u))$ and products of characters are characters,

$$c(u)^k=\sum_\chi p^{*k}(\chi)\,\overline{\chi(u)}$$

For each $\chi$, the vector $v_\chi (s) = \chi (s)$ satisfies $\sum _t c(t - s)^k \chi (t) = N p^{*k}(\chi ) \chi (s)$. So the Gram matrix has orthonormal eigenvectors $v_\chi /\sqrt{N}$ with eigenvalues $N p^{*k}(\chi )$. Then $g_{0} = N^{-1} \sum _\chi \sqrt{N p^{*k}(\chi )}$, and the claim follows. The second form is the definition of the Rényi entropy $H_{1/2}$. ∎

**Corollary 3.3.** Write $q_k = p^{*k}$.

1.  $P_1(f) = \Vert a\Vert _{1}^{2}/N$. It is attained by $F$, then the diagonal phase $|\chi \rangle \mapsto \operatorname{conj}(a_\chi )/|a_\chi | \cdot |\chi \rangle$, then $F^{-1}$, and negating the outcome. Moreover $P_1(f) = 1$ if and only if $f$ is bent, and $P_1(f) \ge 1/(N \max _\chi p(\chi ))$.

2.  $P_{k+1} \ge P_k$.

3.  Let $K = \{s : f(\cdot + s) = \lambda f \text{ for some } \lambda \in U(1)\}$. Then $P_k \le 1/|K|$ for all $k$.

4.  $P_k \ge 1/(1 + \sum _{u\neq 0} |c(u)|^k)$.

*Proof.*

- **(i)** Theorem 3.2 with $k = 1$. The circuit’s output amplitude on $-s$ is $N^{-1/2} \sum _\chi |a_\chi |$. Cauchy–Schwarz gives $\Vert a\Vert _{1}^{2} \le N$, with equality exactly when $|a_\chi |$ is constant. The lower bound follows from $1 = \sum p \le \Vert a\Vert _\infty \Vert a\Vert _{1}$.

- **(ii)** $q_{k+1} = \sum _\psi p(\psi )\cdot (q_k$ translated by $\psi$) is a convex combination of permutations of $q_k$, so $q_{k+1}$ is majorized by $q_k$. Rényi entropies are Schur-concave.

- **(iii)** $s \in K$ exactly when $\chi (s)$ is constant on supp $p$. Hence supp $q_k$ lies in one coset of $K^\perp$, which has $N/|K|$ elements. Cauchy–Schwarz gives $(\sum \sqrt{q}_k)^{2} \le N/|K|$.

- **(iv)** Fourier inversion gives $q_k(\chi ) \le N^{-1}(1 + \sum _{u\neq 0} |c(u)|^k)$, and $(\sum \sqrt{q})^{2} \ge 1/\max q$. ∎

### 3.3 One query: optimality over all algorithms

**Theorem 3.4.** (a) With a phase oracle, every one-query algorithm, with arbitrary input state and ancilla, succeeds with probability at most $\Vert a\Vert _{1}^{2}/N$.

1.  With a bit oracle for $f : G \to \{\pm 1\}$, let $p_{0} = p(\chi _{0})$, $B = \sum _{\chi \neq \chi _{0}} |a_\chi |$ and $\beta ^{2} = B^{2}/(1 - p_{0})$. The optimal one-query success probability is

$$P^{\mathrm{bit}}_1=\begin{cases}(1+\beta^2)/N & p_0\le 1/(1+\beta^2)\\ \|a\|_1^2/N & \text{otherwise}\end{cases}$$

*Proof.*

*Only the weights matter.* A one-query algorithm prepares $\sum _x |x\rangle |\eta _x\rangle$, queries, and measures. The Gram matrix of the resulting states is $\sum _x w_x \operatorname{conj}(f(x + s)) f(x + t)$, where $w_x = \Vert \eta _x\Vert ^{2}$. Pure-state families with equal Gram matrices are related by an isometry, so the success probability is a function P(w) of the weights alone.

*Twirling.* Given an algorithm with weights $w$, build a new one:

1.  Prepare $N^{-1/2} \sum _t |t\rangle \otimes \sum _x |x + t\rangle |\eta _x\rangle$.

2.  Query.

3.  Measure $t$ and translate the $x$ register by $-t$. This leaves the original post-query state for the shift $s + t$.

4.  Run the original measurement and subtract $t$.

It succeeds with probability P(w), and its weights are the averages of $w$ over all translates, which equal 1/N everywhere. Hence $P(w) \le P(\mathrm{uniform}) = \Vert a\Vert_1^2/N$, which proves (a). A direct proof, used in the Lean formalization, avoids twirling: the post-query states are $\sum _\chi \operatorname{conj}(\chi (s)) v_\chi$ with $\Vert v_\chi \Vert = |a_\chi |$, and $Y = \Vert a\Vert _{1} \sum _\chi |v_\chi \rangle \langle v_\chi |/\Vert v_\chi \Vert$ dominates every $|\phi _s\rangle \langle \phi _s|$ by Cauchy–Schwarz and has trace $\Vert a\Vert _{1}^{2}$. The $v_\chi$ need not be orthogonal.

*Bit oracle.* The same twirl, acting on $x$ only, reduces any algorithm to weights r/N on the $|x, +\rangle$ branch and $(1 - r)/N$ on the $|x, -\rangle$ branch. The Gram matrix becomes $rJ + (1 - r)\Gamma _{1}$, which is still translation-invariant. Its eigenvalues are $N(r + (1 - r)p_{0})$ at the trivial character and $N(1 - r)p(\chi )$ elsewhere. By Lemma 3.1, setting $\alpha = r + (1 - r)p_{0} \in [p_{0}, 1]$:

$$P(r)=\frac1N\Big(\sqrt{\alpha}+\beta\sqrt{1-\alpha}\Big)^{2}$$

Cauchy–Schwarz bounds this by $(1 + \beta ^{2})/N$, with equality at $\alpha = 1/(1 + \beta ^{2})$. That point is feasible if and only if $p_{0} \le 1/(1 + \beta ^{2})$. Otherwise the concave function decreases on $[p_0, 1]$, so the maximum is at $r = 0$. ∎

**Remarks.**

- *Bent functions.* For bent $f$, Theorem 3.4(b) gives $P = 1$, recovering the bent characterization of [CKOR13].

- *Delta functions.* For $f$ with a single $-1$ (unstructured search), it gives $(3 - 4/N)^{2}/N$, which is Grover’s one-query success probability.

- *Random Boolean functions.* Over $Z_2^n$, $a_{\chi _{0}}$ is approximately Gaussian with variance 1/N and $\beta ^{2} \approx 2N/\pi$. So the PGM is optimal only with probability about $2(1 - \Phi (\sqrt{\pi /2})) \approx 0.21$, though its loss is only $O(1/N)$.

- *Adaptive queries.* For $k \ge 2$ the twirl gives only invariance under simultaneous translation, and adaptive algorithms can beat Theorem 3.2. For $N = 8$, two Grover iterations on a delta function succeed with probability 0.945, against $P_{2} = 0.931$.

## 4. Failure probability and random functions

Inverting the identity $c(u)^k = \sum _\chi q_k(\chi ) \operatorname{conj}(\chi (u))$ gives

$$N q_k(\chi)=1+\varepsilon_\chi,\qquad \varepsilon_\chi=\sum_{u\ne0}c(u)^k\chi(u)$$

The $\varepsilon _\chi$ are real. Their average over $\chi$ is 0, and by Parseval their mean square is $M_k := \sum _{u\neq 0} |c(u)|^{2k}$.

**Theorem 4.1.** For every finite abelian $G$, unimodular $f$ and $k \ge 1$:

1.  $1 - P_k \le 2M_k$.

2.  If $\max _\chi |\varepsilon _\chi | \le \eta \le 1/2$, then $|1 - P_k - M_k/4| \le 0.71\eta M_k + (0.48M_k)^{2}$.

*Proof.* By Theorem 3.2, $P_k = (N^{-1} \sum _\chi \sqrt{1 + \varepsilon _\chi })^{2}$.

**(a)** We claim $\sqrt{1 + \varepsilon } \ge 1 + \varepsilon /2 - \varepsilon ^{2}$ for all $\varepsilon \ge -1$. Let $h$ be the difference of the two sides. Then $h(0) = h'(0) = 0$, and $h''(\varepsilon ) = 2 - \tfrac{1}{4} (1 + \varepsilon )^{-3/2} \ge 0$ for $\varepsilon \ge -3/4$, so $h \ge 0$ there. On $[-1, -3/4]$ the right-hand side is increasing. It is non-positive up to its root near $-0.781$ and at most 1/16 after that, where $\sqrt{1 + \varepsilon } \ge 0.46$. Averaging the claim over $\chi$ gives $N^{-1} \sum \sqrt{1 + \varepsilon _\chi } \ge 1 - M_k$. Hence $P_k \ge (1 - M_k)^{2} \ge 1 - 2M_k$ when $M_k \le 1$, and (a) is trivial otherwise.

**(b)** By Taylor’s theorem, $\sqrt{1 + \varepsilon } = 1 + \varepsilon /2 - \varepsilon ^{2}/8 + R(\varepsilon )$. For $|\varepsilon | \le 1/2$, the Lagrange form of the remainder gives $|R(\varepsilon )| \le (1/16)\cdot 2^{5/2}|\varepsilon |^{3} \le 0.354\eta \varepsilon ^{2}$. Averaging, the mean of $\sqrt{1 + \varepsilon _\chi }$ is $1 - M_k/8 + \rho$ with $|\rho | \le 0.354\eta M_k$. Squaring this mean gives the stated bound. ∎

**Corollary 4.2 (random functions).** Let $G = Z_p$ with $p > 2k$ prime, and let f(x) be independent and uniform on U(1). Then for every $u \neq 0$,

$$\mathbb E\,|c(u)|^{2k}\le\frac{k!}{p^k},\qquad\text{hence}\qquad \mathbb E[1-P_k]\le\frac{2(p-1)\,k!}{p^k}<\frac{2\,k!}{p^{k-1}}$$

Moreover $E[M_k] = (p - 1)k!/p^k \cdot (1 - O(k^{2}/p))$.

*Proof.* Write $z(x) = \operatorname{conj}(f(x)) f(x + u)$. Then $|c(u)|^{2k}$ is $p^{-2k}$ times a sum, over all $(x_{1}, \ldots , x_k, y_{1}, \ldots , y_k) \in Z_p^{2k}$, of $z(x_{1})\cdots z(x_k)\cdot \operatorname{conj}(z(y_{1})\cdots z(y_k))$. For each tuple, let $m = \sum _{i} \delta (x_{i}) - \sum _{j} \delta (y_{j})$. The value f(y) appears with exponent $m(y - u) - m(y)$. So a term has expectation 1 if $m$ is invariant under translation by $u$, and 0 otherwise.

Since $p$ is prime and $u \neq 0$, translation by $u$ is transitive, so an invariant $m$ is constant. Because $\sum m = 0$, it is identically zero. That means $(y_{j})$ is a rearrangement of $(x_{i})$. There are at most $k!\cdot p^k$ such tuples, and at least $k!\cdot p(p - 1)\cdots (p - k + 1)$. ∎

Combining Corollary 4.2 with Theorem 4.1(b) predicts $1 - P_k \approx k!/(4p^{k-1})$, for example 1/(2p) for two queries. Section 7 confirms this to within 0.1% at large $p$.

For random $\pm 1$ functions the prediction changes, for two reasons:

- The moment computation admits extra terms with $m = \pm 2$.

- $\varepsilon _{\chi _{0}}$ at the trivial character $\chi _{0}$ equals $\sum _{u\neq 0} c(u)^{2} \approx 1$, so Theorem 4.1(b) does not apply to that single term.

Treating that term exactly gives the heuristic $1 - P_{2} \approx (7/2 - 2\sqrt{2})/p \approx$ 0.672/p, which matches simulation.

## 5. The cost of the optimal measurement

**Proposition 5.1 (the measurement as a circuit).** The optimal measurement of Theorem 3.2 is implemented by the following circuit:

1.  Apply $F$ to each of the $k$ registers.

2.  Compute $\chi = \chi _{1}\cdots \chi _k$ into a new register, and uncompute $\chi _k$ from $\chi$ and $\chi _{1}, \ldots , \chi _{k-1}$.

3.  **Junk erasure:** controlled on $\chi$, map the normalized state $|J_\chi \rangle \propto \sum a_{\chi _{1}}\cdots a_{\chi _{k-1}} a_{\chi (\chi _{1}\cdots \chi _{k-1})^{-1}} |\chi _{1}, \ldots , \chi _{k-1}\rangle$ to $|0\rangle$.

4.  Apply $F^{-1}$ to the $\chi$ register, measure, and negate the outcome.

Steps 1, 2 and 4 use $\mathrm{poly}(\log N)$ gates.

*Proof.* By Section 2, after step 1 the amplitude of $|\chi _{1}, \ldots , \chi _k\rangle$ is $\operatorname{conj}((\chi _{1}\cdots \chi _k)(s)) \prod _{i} a_{\chi _{i}}$. After steps 2 and 3, the state is $\sum _\chi \operatorname{conj}(\chi (s)) \sqrt{q_k(\chi )} |\chi \rangle |0\rangle$. Applying $F^{-1}$ puts amplitude $N^{-1/2} \sum _\chi \sqrt{q_k(\chi )}$ on $|-s\rangle$, which achieves $P_k$. ∎

The time complexity of query-optimal hidden-shift algorithms therefore reduces to step 3. For $k = 1$ there is no junk, and the only cost is computing the phase table $\chi \mapsto \arg a_\chi$. That is the step Section 6 makes efficient.

**Proposition 5.2 (generic erasure).** Suppose $f$ can be computed in $\mathrm{poly}(\log N)$ time, and let $q_{\mathrm{min}} > 0$ be the smallest nonzero value of $q_{2}$. Then step 3 for $k = 2$ can be carried out to accuracy $\delta$ using $O(\log(1/\delta)/\sqrt{q_{\min}})$ preparations of an efficiently preparable state $|\Omega \rangle$.

*Proof.* Preparing $|\psi _f\rangle$ and applying $F$ gives $\sum _c a_c|c\rangle$. Two copies, followed by $(c, d) \mapsto (c, c + d)$, give

$$\lvert\Omega\rangle=\sum_\chi\sqrt{q_2(\chi)}\,\lvert\chi\rangle\lvert J_\chi\rangle$$

Controlled on a target $\chi _{0}$, the component of $|\Omega \rangle$ with first register $\chi _{0}$ has amplitude at least $\sqrt{q_{\min}}$. Fixed-point amplitude amplification [YLC14] extracts it to accuracy $\delta$ with the stated number of reflections. Uncomputing the duplicated $\chi$ register then prepares $|J_{\chi _{0}}\rangle$, and running the procedure in reverse erases it. ∎

For random $f$, $q_{\mathrm{min}}$ is of order 1/N, so Proposition 5.2 gives only a Grover-type cost of about $\sqrt{N}$. Exponential savings need structure. The simplest structure would be a Sidon Fourier support, where each junk state has at most two terms. The next theorem rules this out.

**Theorem 5.3.** If $f$ is unimodular with Fourier support $S$, then every nonzero difference $c - d$ with $c$, $d \in S$ has at least two representations in $S$. In particular, $S$ is a Sidon set only if $|S| = 1$.

*Proof.* Since $|f|^{2} \equiv 1$, its Fourier transform is supported on the trivial character. This transform is the correlation of a with itself. Therefore, for every $\delta \neq 0$,

$$\sum_{c-d=\delta}a_c\overline{a_d}=0$$

Every term is nonzero, so there are at least two. Being Sidon for sums is equivalent to being Sidon for differences, because $c + d' = c' + d$ if and only if $c - d = c' - d'$. ∎

Theorem 5.3 does not exclude supports in which each sum has a bounded number of representations that can be decoded efficiently. Such supports remain a possible route to efficient erasure for $k \ge 2$.

**An approximate example.** In $G = F_p^{2}$, take $S = \{(t, t^{2})\}$. The normalized Gauss-sum function $F(x) = p^{-1/2} \sum _t \operatorname{conj}(\chi _{(t,t^{2})}(x))$ is unimodular off the line $x_{2} = 0$. Patching that line moves only $O(1/p)$ of the spectral weight off $S$. Decoding the pair $\{t, u\}$ from $(t + u, t^{2} + u^{2})$ then makes erasure efficient. In simulation, two queries succeed with probability approaching 1/2, while one query succeeds with probability of order 1/p (Section 7). This function is classically easy, so the example illustrates the mechanism only.

## 6. Shifted quadratic characters of quadratics

Let $q$ be an odd prime power, $\psi (x) = \zeta _p^{\mathrm{Tr}(x)}$ the canonical additive character of $F_q$, and $\chi$ the quadratic character. Identify the characters of ($F_q$, +) with $\psi _k(x) = \psi (kx)$ for $k \in F_q$, and write $a_k$ for $a_{\psi _k}$, so that $k = 0$ is the trivial character. In characteristic three, $\psi = \zeta _{3}^{\mathrm{Tr}}$ takes values in the cube roots of unity. Define the Kloosterman sum

$$K(b)=\sum_{u\in\mathbb F_q^\times}\psi\!\left(u+\frac{b}{u}\right)$$

Let $a \in F_q^\times$, and let $f_a(x) = \chi (x^{2} + a)$, with $f_a(r) = 1$ at the roots $r$ of $x^{2} = -a$.

**Proposition 6.1.** For $k \neq 0$,

$$q\,a_k=K\!\left(-\frac{a k^2}{4}\right)+\sum_{r^2=-a}\psi(kr)$$

*Proof.* Since $\#\{y : y^{2} = t\} = 1 + \chi (t)$ and $\sum _x \psi (kx) = 0$ for $k \neq 0$, the sum $\sum _x \chi (x^{2} + a)\psi (kx)$ equals the sum of $\psi (kx)$ over the affine conic $x^{2} - y^{2} = -a$.

The map $u = x + y$ is a bijection from the conic to $F_q^\times$, with inverse $x = (u -$ a/u)/2. This step uses that $q$ is odd. So the sum is $\sum _{u\neq 0} \psi ((ku -$ ak/u)/2). Substituting $u \mapsto 2u/k$ turns it into $K(-ak^{2}/4)$. The patch at the roots adds the last term. ∎

In particular, when $-a$ is a non-square, every $a_k$ with $k \neq 0$ is real. The optimal one-query phase table of Corollary 3.3(i) is then the sign of a Kloosterman sum.

**Corollary 6.2.** By Weil’s bound $|K(b)| \le 2\sqrt{q}$ for $b \neq 0$, we have $|a_k| \le (2\sqrt{q} + 2)/q$ for all $k$. Hence

$$P_1(f_a)\ge\frac{q}{(2\sqrt q+2)^2}$$

If the normalized sums $K(-ak^{2}/4)/\sqrt{q}$, for $k \in F_q^\times$, are asymptotically Sato–Tate distributed, then

$$P_1(f_a)\to\Big(\int_0^\pi|2\cos\theta|\,\tfrac{2}{\pi}\sin^2\theta\,d\theta\Big)^{2}=\Big(\frac{8}{3\pi}\Big)^{2}=\frac{64}{9\pi^{2}}$$

*Proof.* The bound is Corollary 3.3(i) combined with Weil’s bound. The limit uses $\Vert a\Vert _{1}^{2}/q$, with the second moment of a equal to 1 by unitarity. ∎

Katz [Kat88] proved Sato–Tate equidistribution for $\{K(b)/\sqrt{q} : b \in F_q^\times \}$ as $q \to \infty$. Our family runs over a single square class of arguments, and we use the limit only as a heuristic that is supported by the numerics in Section 7. [*Added in v2:* the single-coset equidistribution needed here, and hence the limit $64/(9\pi^2)$ uniformly in $a\ne0$ over all odd $q$, is proved in [Mar26b], Theorem 6.1(b), from Katz’s monodromy computation and the Grothendieck–Ogg–Shafarevich formula.]

**A bound without Weil.** The lower bound in Corollary 6.2 does not need Weil’s theorem. Kloosterman’s own fourth-moment method [Klo26] suffices: in 1926 he computed $\sum _b K(b)^{4}$ over prime fields by elementary means and deduced $|K(b)| \le 2p^{3/4}$, two decades before Weil. Lemma 6.3 is that classical identity, stated for every odd prime power $q$. We include a self-contained proof because it is short and because we formalize it in Lean. The only new point is its use: the moment bounds the success probability directly, with no pointwise bound on any K(b).

**Lemma 6.3 (fourth moment; Kloosterman [Klo26]).** For every odd prime power $q$,

$$\sum_{b\in\mathbb F_q^\times}K(b)^4 = 2q^3-3q^2-3q-1$$

*Proof.* Since $\psi (-x) = \operatorname{conj}(\psi (x))$, K(b) is real, so $K(b)^{4} = K(b)^{2}\cdot \operatorname{conj}(K(b))^{2}$. Expanding and summing over all $b \in F_q$ gives $q$ times the sum of $\psi (u_{1} + u_{2} - u_{3} - u_{4})$ over nonzero $u_i$ with $1/u_{1} + 1/u_{2} = 1/u_{3} + 1/u_{4}$. Put $v_i = 1/u_i$ and group by $s = v_{1} + v_{2}$. The sum becomes $\sum _s |T(s)|^{2}$, where $T(s) = \sum _{v_{1}+v_{2}=s, v_i\neq 0} \psi (1/v_{1} + 1/v_{2})$.

First, $T(0) = q - 1$. For $s \neq 0$, substitute $v_{1} = s\cdot w$. Each $t \neq 0$ arises from $1 + \chi (1 - 4t)$ values of $w$ with $w(1 - w) = t$, so $T(s) = \sum _{y\neq 0} g(y)\psi (y/s)$ with $g(y) = 1 + \chi (1 - 4/y)$.

By Parseval in the variable 1/s, $\sum _{s\neq 0} |T(s)|^{2} = q\Sigma _{y\neq 0} g(y)^{2} - (\sum _y g(y))^{2}$. Since $1 - 4/y$ ranges over $F_q \setminus \{1\}$, we have $\sum g = q - 2$ and $\sum g^{2} = 2q - 5$. Hence $\sum _s |T(s)|^{2} = (q - 1)^{2} + q(2q - 5) - (q - 2)^{2} = 2q^{2} - 3q - 3$. So $\sum _{b\in F_q} K(b)^{4} = 2q^{3} - 3q^{2} - 3q$. Removing $K(0)^{4} = 1$ gives the claim. ∎

**Corollary 6.4 (Weil-free success bound).** For every odd prime power $q$ and $a \in F_q^\times$,

$$P_1(f_a)\ \ge\ \frac{q^3}{\big(\sqrt2\,q^{3/4}+2q^{1/4}\big)^4}\ \xrightarrow[q\to\infty]{}\ \frac14$$

*Proof.* For nonnegative reals, $(\sum x^{2})^{3} \le (\sum x)^{2}(\sum x^{4})$, by applying Cauchy–Schwarz twice. With $\sum |a_k|^{2} = 1$, Corollary 3.3(i) gives $P_{1} = \Vert a\Vert _{1}^{2}/q \ge 1/(q\Sigma _k|a_k|^{4})$.

By Proposition 6.1, for every $k$ (including $k = 0$), $q\cdot a_k = K(-ak^{2}/4) + P_k$, where $P_k$ is a sum over the at most two roots of $x^{2} + a$, so $|P_k| \le 2$. As $k$ runs over $F_q^\times$, the argument $-ak^{2}/4$ hits each element of one square class at most twice, and $K(0)^{4} = 1$. So $\sum _k K(-ak^{2}/4)^{4} \le 1 + 2\sum _{b\neq 0} K(b)^{4} \le 4q^{3}$ by Lemma 6.3.

Minkowski’s inequality in $\ell ^{4}$ over all $k$, $\Vert K + P\Vert _{4} \le \Vert K\Vert _{4} + \Vert P\Vert _{4}$ with $\Vert P\Vert _{4}^{4} \le 16q$, then gives $(q^{4}\sum _k|a_k|^{4})^{1/4} \le (4q^{3})^{1/4} + (16q)^{1/4} = \sqrt{2}\cdot q^{3/4} + 2q^{1/4}$. Minkowski matters here: the cruder bound $(x + y)^{4} \le 8(x^{4} + y^{4})$ gives only $(32q^{3} + 128q)^{1/4}$, which is a constant factor weaker and yields 1/32 in the limit instead of 1/4. ∎

Lemma 6.3 and Corollary 6.4 are formally verified in Lean, end to end (Section 7.1). Lemma 6.3 also matched exact computation for $q = 9$, 27, 81, 243, 729, 101, 103 and 1,009.

**Prime fields.** Over $F_p$, Proposition 6.1 shows that implementing the optimal one-query algorithm (Theorem 3.4) reduces to computing the signs of Kloosterman sums, coherently and in $\mathrm{poly}(\log p)$ time. No such method is known. Bruin’s quantum algorithm estimates a single sum in time about $\sqrt{p}$ [Bru18].

**Characteristic three.** For $q = 3^{n}$ we have $4 = 1$, so the argument in Proposition 6.1 is $-ak^{2}$. Kloosterman sums in characteristic three are determined by group orders of elliptic curves [Lis08, AG14]. In the normalization above, we use the following form, which we also verified exhaustively for all $b \in F_{3^{n}}^\times$ with $3 \le n \le 7$.

**Lemma 6.5.** For $q = 3^{n}$, $b \in F_q^\times$, and $E_b$ the elliptic curve $y^{2} = x^{3} + x^{2} - b$,

$$K(b)=\#E_b(\mathbb F_q)-q-1$$

*Proof.* $E_b$ is nonsingular for $b \neq 0$. In characteristic three, the derivative of $x^{3} + x^{2} - b$ is 2x, so a repeated root would have to be 0, which forces $b = 0$. Counting the points of $E_b$ fiber by fiber over $x$, and including the point at infinity, gives $\#E_b(F_q) = q + 1 + S$ with $S = \sum _x \chi (x^{3} + x^{2} - b)$. It remains to show $S = K(b)$.

Let $G = \sum _t \chi (t)\psi (t)$ be the quadratic Gauss sum. For every $w \in F_q$, including $w = 0$, $\chi (w) = G^{-1} \sum _t \chi (t)\psi (tw)$. Hence

$$S=\frac1G\sum_{t\ne0}\chi(t)\,\psi(-tb)\sum_{x}\psi\big(t x^3+t x^2\big)$$

The Frobenius map preserves the trace, so $\psi (w^{3}) = \psi (w)$. Therefore $\psi (tx^{3}) = \psi (t^{1/3}x)$, where $t^{1/3}$ denotes the unique cube root, and the inner sum is the quadratic Gauss sum $\sum _x \psi (tx^{2} + t^{1/3}x)$. For $A \neq 0$, the standard evaluation is $\sum _x \psi (Ax^{2} + Bx) = \chi (A) G \psi (-B^{2}/(4A))$. Using $4 = 1$ and Frobenius invariance once more:

$$\sum_x\psi\big(tx^2+t^{1/3}x\big)=\chi(t)\,G\,\psi\!\left(-t^{-1/3}\right)=\chi(t)\,G\,\psi\!\left(-t^{-1}\right)$$

Since $\chi (t)^{2} = 1$, we get $S = \sum _{t\neq 0} \psi (-tb - 1/t)$. Substituting $u = -tb$, so that $-1/t = b/u$, gives $S = \sum _{u\neq 0} \psi (u + b/u) = K(b)$. ∎

The identity was also confirmed by exhaustive computation for all $b \in F_{3^{n}}^\times$, $3 \le n \le 7$.

**Theorem 6.6 (Theorem 1.1).** Let $q = 3^{n}$ and $a \in F_q^\times$. The algorithm of Corollary 3.3(i) for $f_a$ runs in time $\mathrm{poly}(n)$, uses one query, and succeeds with probability at least $q/(2\sqrt{q} + 2)^{2}$. Repeating it with classical verification finds $s$ after an expected $O(1)$ queries.

*Proof.*

*Fourier transforms.* ($F_q$, +) is isomorphic to $Z_{3}^{n}$, so $F$ and $F^{-1}$ are tensor products of ternary Fourier transforms. Relabeling $k$ through the trace pairing is an $F_{3}\text{-linear}$ map, so the transforms cost $\mathrm{poly}(n)$.

*Phase table.* By Proposition 6.1 and Lemma 6.5, $q\cdot a_k$ is the integer $\#E_{-ak^{2}}(F_q) - q - 1$, plus a sum of at most two values $\psi (kr)$, which are cube roots of unity because $\psi = \zeta _{3}^{\mathrm{Tr}}$. The roots of $x^{2} = -a$ are found by square-root extraction in $F_q$, which takes randomized $\mathrm{poly}(n)$ time. They can be fixed classically in advance, because they do not depend on $k$. Kedlaya’s algorithm [Ked01] counts points deterministically on a curve $y^{2} = Q(x)$ over $F_{p^{n}}$, with $p$ odd and $Q$ squarefree of odd degree, in time $O(n^{3+\varepsilon })$ for fixed $p$ and genus one. $E_b$ has this form by the proof of Lemma 6.5, with the point at infinity as a rational Weierstrass point. The AGM-type method of Gustavsen and Ranestad [GR06] is an alternative in characteristic three; Schoof’s algorithm [Sch85] is stated for characteristic greater than three. The resulting value lies in $Z[\zeta _{3}]$ and is computed exactly. So the phase $\operatorname{conj}(a_k)/|a_k|$ can be applied to precision $2^{-\mathrm{poly}(n)}$ by a reversible circuit of size $\mathrm{poly}(n)$, run in superposition over $k$.

*Success probability.* This is Corollary 6.2, or Corollary 6.4 to avoid Weil’s theorem.

*Verification.* Let $s' \neq s$. Two classical queries at random points $x$ agree with $f_a(x + s')$ with probability at most $(1 + |c(s' - s)|)/2$ each. Weil’s bound for the degree-4 character sum gives $|c(u)| \le 3/\sqrt{q} + O(1/q)$ for $u \neq 0$. So $O(1)$ checks reject $s'$ with constant probability, and the expected total number of queries is $O(1)$. ∎

**Gate count.** The circuit, shown in Figure 1, has three parts.

- *Fourier transforms.* $F$ is $n$ ternary Fourier transforms followed by an $F_{3}\text{-linear}$ relabeling, $k \mapsto$ its coordinates in the trace-dual basis. Each of $F$ and $F^{-1}$ costs $O(n^{2})$ gates.

- *Arithmetic on k.* Computing $b = -ak^{2}$ and the patch term costs a constant number of multiplications and traces in $F_q$, which is $O(n^{2})$ gates with schoolbook arithmetic.

- *The phase.* Compute $q\cdot a_k$ into a register, apply the phase controlled on it, and uncompute. A deterministic multitape Turing machine running in time $T$ has a Boolean circuit of size $O(T\log T)$ [PF79]. Bennett’s compute–copy–uncompute construction turns it into a reversible circuit of the same size up to constants, with as many ancillas [Ben73]; pebbling trades this for $O(T^{1+\varepsilon })$ gates and $O(S\log T)$ space [Ben89]. With Kedlaya’s algorithm, $T = O(n^{3+\varepsilon })$.

When $-a$ is a non-square in $F_q$, for example $a = 1$ with $n$ odd, every $a_k$ is real, the phase is a sign, and the circuit is exact. Otherwise the phase of $q\cdot a_k \in Z[\zeta _{3}]$ is applied to $m$ bits of precision with $\mathrm{poly}(m)$ further gates, which changes the success probability by $O(2^{-m})$. In total, the algorithm uses one query and $O(n^{3+\varepsilon })$ gates and ancillas. The classical implementation in Table 7 runs in time about $n^{2.4}$, within this bound.

**From algorithm to circuit.** Three points make the gate count precise.

- *Field arithmetic.* An element of $F_{3^{n}}$ is a vector of $n$ digits over $F_{3}$, stored in two qubits per digit. Addition costs $O(n)$ gates, and multiplication modulo a fixed irreducible polynomial costs $O(n^{2})$ gates with schoolbook arithmetic.

- *Point counting as a fixed circuit.* Kedlaya’s algorithm is deterministic, and its p-adic working precision and its loop counts depend only on $n$ and the genus, not on $b$. Run as a multitape Turing machine in time $T = O(n^{3+\varepsilon })$ on every input, it has an oblivious Boolean circuit of size $O(T\log T)$ [PF79]: one circuit, the same for every $k$. Bennett’s construction makes it reversible [Ben73], so it acts on a superposition over $k$ with no branching.

- *The phase.* The circuit outputs $q\cdot a_k$ exactly, as an integer or an element of $Z[\zeta _{3}]$, and the phase is computed from that value. If $a_k = 0$, which happens when $K(b) = 0$ [AG14], the wave has zero amplitude and any phase is correct; the circuit applies none.

Faster p-adic methods for small characteristic, such as Satoh’s canonical-lift method [Sat00], which Fouquet, Gaudry and Harley extended to characteristics two and three [FGH00], and quasi-quadratic algorithms [LL03], would lower the exponent. We state Kedlaya’s bound because it is deterministic and covers this family of curves directly.

![Figure 1](https://lola.art/papers/optimal-hidden-shift-measurements/fig-1.webp)

**Figure 1.** The circuit of Theorem 6.6. $F_q$ is the quantum Fourier transform over $F_q$: $n$ ternary Fourier gates and an $F_3$-linear relabeling, $O(n^2)$ gates; applied to $\ket{0}$ it prepares the uniform superposition. $O_s$ is the single query, $\ket{x}\mapsto f_a(x+s)\ket{x}$. $U_K$ computes $q\cdot a_k$ from the wave label $k$: $b=-ak^2$, the point count $\#E_b$ by Kedlaya’s algorithm run reversibly, and the patch term, in $O(n^{3+\varepsilon})$ gates and ancillas. $\Phi$ multiplies by the phase $\overline{a_k}/|a_k|$ of the stored value; when $-a$ is a non-square this is one $Z$ gate on the sign bit. $U_K^{\dagger}$ returns the work register to $\ket{0}$, so it does not disturb the interference. The measurement gives $-s$ with probability $\lVert a\rVert_1^2/q$; the output is negated and checked with $O(1)$ classical queries.

**A worked example: $q = 3^{5} = 243$, a = 1.** Take $F_{3^{5}} = F_{3}[g]/(g^{5} + g^{4} + 2g^{3} + 1)$. Since $n$ is odd, $-1$ is a non-square, so $x^{2} + 1$ has no roots, no patch is needed, and every $a_k$ is real. For $k \neq 0$, Lemma 6.5 gives $q\cdot a_k = \#E_b(F_q) - q - 1$ with $b = -k^{2}$, that is, $E_b$: $y^{2} = x^{3} + x^{2} + k^{2}$. For $k = 0$, $q\cdot a_{0} = \sum _x \chi (x^{2} + 1) = -1$. PARI computes all 242 point counts in 0.04 $s$, and they agree exactly with brute-force Fourier transforms. Some entries:

| $k$                                 | $\#E_b(F_q)$ | $q\cdot a_k = K(b)$ | Phase |
|:------------------------------------|:-------------|:--------------------|:------|
|                                     | 246          | 2                   | +1    |
| 2                                   | 246          | 2                   | +1    |
| $g$                                 | 234          | $-10$               | $-1$  |
| $g^{2} + 1$                         | 234          | $-10$               | $-1$  |
| $g^{4} + 2g^{2} + 1$                | 222          | $-22$               | $-1$  |
| $2g^{4} + 2g^{3} + 2g^{2} + 2g + 2$ | 270          | 26                  | +1    |

Over all 242 nonzero $k$ the largest $|K(b)|$ is 28, below $2\sqrt{q} \approx 31.2$; the table above is a sample and does not include the extremes. Of the 242 nonzero $k$, 132 get phase +1 and 110 get $-1$. Exact simulation of the circuit for each of the 243 hidden shifts gives success probability 0.752059 for every $s$. This equals $\Vert a\Vert _{1}^{2}/q$ from Theorem 3.2 and is well above the Weil bound 0.2208 and the Weil-free bound 0.1766. The largest autocorrelation is $\max _{u\neq 0} |c(u)| = 0.119$, below $3/\sqrt{q} \approx 0.193$, so each classical check in the verification step rejects a wrong candidate with probability at least 0.44. The script is included in the supplementary material.

**Classical hardness.** We cannot prove that no polynomial-time classical algorithm exists, and Theorem 6.7 shows why: the difficulty is computational, not informational, since $O(n)$ classical queries already determine $s$. So a superpolynomial lower bound for classical time would need either an unproven assumption or a breakthrough in lower bounds. We prove four things instead: a tight classical query bound, a reduction from the shifted Legendre symbol problem when $-a$ is a square, an exact reformulation when $-a$ is a non-square, and maximal algebraic degree, which rules out linearization attacks.

**Theorem 6.7 (classical query complexity).** Let $q = 3^{n}$ and $a \in F_q^\times$.

1.  Every classical randomized algorithm that finds $s$ with probability at least $P$ makes at least $n - \log _{3}(1/P)$ queries.

2.  Conversely, $n\cdot \log _{2}3 + \log _{2}(1/\delta ) + o(n)$ uniformly random queries determine $s$ with probability at least $1 - \delta$, given unlimited classical time.

So the classical query complexity is $\Theta (n)$, while Theorem 6.6 uses one quantum query and $O(1)$ classical queries.

*Proof.* (a) By Yao’s principle it suffices to bound deterministic algorithms when $s$ is uniform. A deterministic algorithm with $T$ queries is a decision tree whose answers lie in $\{-1, 0, 1\}$, so it has at most $3^T$ leaves, each outputting one shift. It succeeds on at most $3^T$ of the $q$ shifts, so $P \le 3^T/q$.

1.  Fix the true shift $s$ and a wrong shift $s'$. For uniform $x$, $f_a(x + s)$ and $f_a(x + s')$ are both nonzero except at most 4 values of $x$, and then they agree with probability $(1 + c(s' - s))/2$. With $|c(u)| \le 3/\sqrt{q} + O(1/q)$ (the verification step of Theorem 6.6), $s'$ survives $T$ independent queries with probability at most $(1/2 + O(q^{-1/2}))^T$. A union bound over the $q - 1$ wrong shifts gives the claim. ∎

**Theorem 6.8 (reduction from the shifted Legendre symbol).** Let $a = -r^{2}$ with $r \in F_q^\times$. Suppose a classical algorithm finds $s$ from an oracle for $f_a(x + s)$ using $T$ queries and time $t$, with success probability $P$. Then there is a classical algorithm that finds $s$ from an oracle for $\chi (x + s)$, with 2T queries, time $t + O(Tn)$, and the same success probability.

*Proof.* Since $\chi$ is multiplicative, $f_a(x + s) = \chi ((x + s - r)(x + s + r)) = \chi (x - r + s) \cdot \chi (x + r + s)$. So each query to the oracle for $f_a$ is answered by two queries to the oracle for $\chi$ and one product, and the hidden shift is the same. ∎

The problem of finding $s$ from $\chi (x + s)$ is the shifted Legendre symbol problem over $F_q$. van Dam, Hallgren and Ip solve it quantumly over every finite field and conjecture that it is classically hard over prime fields [vDHI06]. Its classical hardness is also the security assumption of the Legendre pseudorandom function, which has recently been studied over extension fields. The best published classical key-recovery attacks are exponential: for prime fields, $O(p \log ^{2}p/M^{2})$ Legendre-symbol evaluations with $M$ queries [BBUV20]; for extension fields, $O(q/M)$ [Pan26]. So for every a with $-a$ a square, for example $a = -1$, the problem of Theorem 6.6 is at least as hard classically as this well-studied problem, and Theorem 6.6 solves it in quantum polynomial time.

Theorem 6.8 does not make the problem harder than the shifted Legendre symbol, which already has a quantum algorithm [vDHI06]. What it adds is that the classical hardness of the new problem now rests on an established assumption instead of a new one.

**Proposition 6.9 (the case $-a$ a non-square).** Suppose $-a$ is a non-square in $F_q$. Fix $\rho \in F_{q^{2}}$ with $\rho ^{2} = -a$, and let $\chi _{2}(z) = z^{(q^{2}-1)/2}$ be the quadratic character of $F_{q^{2}}$. Then $f_a(x + s) = \chi _{2}(x + s + \rho )$ for all $x$, $s \in F_q$, whichever of the two roots $\pm \rho$ is fixed.

*Proof.* Since $\rho \notin F_q$, its conjugate is $\rho ^q = -\rho$, so the norm of $x + s + \rho$ is $(x + s + \rho )(x + s - \rho ) = (x + s)^{2} + a$. For $z \in F_{q^{2}}$ with norm $N(z) = z\cdot z^q = z^{q+1}$, we have $\chi _{2}(z) = (z^{q+1})^{(q-1)/2} = \chi (N(z))$, so $\chi _{2} = \chi$ ∘ $N$. Hence $\chi _{2}(x + s + \rho ) = \chi ((x + s)^{2} + a) = f_a(x + s)$. Replacing $\rho$ by $-\rho = \rho ^q$ gives the conjugate element, which has the same norm. ∎

So for $-a$ a non-square the problem is the shifted Legendre symbol over $F_{q^{2}}$, with the shift restricted to $F_q$ and the queries restricted to the line $\rho + F_q$. We do not know a reduction from the unrestricted problem, and we conjecture that the restricted problem is equally hard.

**Proposition 6.10 (maximal algebraic degree).** Identify $F_q$ with $F_{3}^{n}$ through a basis, and view $s \mapsto f_a(x + s)$ as a function $F_{3}^{n} \to F_{3}$, with $\pm 1 \in F_{3}$. For every $a \neq 0$ and every $x$:

1.  its polynomial representation has degree exactly 2n, the maximum possible, and the coefficient of the top monomial $s_{1}^{2} \cdots s_n^{2}$ is $(-1)^{n+1}$;

2.  the $q \times q$ matrix $M[x, s] = f_a(x + s)$ has full rank $q$ over $F_{3}$.

*Proof.* (a) For a reduced polynomial $P = \sum _e c_e s^e$ on $F_{3}^{n}$, $\sum _{s\in F_{3}^{n}} P(s) = \sum _e c_e \prod _i \sum _{t\in F_{3}} t^{e_i}$. The inner sum is 0 unless $e_i = 2$, when it is $-1$. So the top coefficient is $(-1)^n \sum _s P(s)$. Here $\sum _s f_a(x + s) = \sum _y \chi (y^{2} + a) = -1$ for $a \neq 0$, which is a classical character-sum identity.

1.  Let $Δ_i$ be the difference operator in direction $e_i$. The span of the translates of $f = f_a(x + \cdot )$ is closed under every $Δ_i$, and $Δ_i$ lowers the exponent of $s_i$ in each monomial and never raises any exponent. So for each $e \in \{0, 1, 2\}^{n}$, $Δ^e f$ equals a nonzero multiple of $\prod _i s_i^{2-e_i}$ plus terms of lower total degree, since only the top monomial reaches that monomial. These $3^{n}$ functions have distinct leading monomials, so they are linearly independent. Hence the translates span all $q$ functions, and $M$ has rank $q$. ∎

Proposition 6.10 rules out linearization attacks unconditionally. Any attack that finds $F_{3}\text{-linear}$ relations among query answers, or that writes $f_a(x + s)$ as a low-degree polynomial in $s$, needs all $q$ monomials. By contrast, the shifted Legendre symbol $\chi (x + s)$ has degree $n$, the base-3 digit sum of $(q - 1)/2$. The bound says nothing about other classical algorithms.

**Experimental evidence.** We tested the two standard algebraic attacks for $n = 3, \ldots , 6$. Write $F_{3}$ values by identifying $\pm 1$ with 1, 2.

- **Linearization.** If the $q \times q$ query matrix $M[x, s] = f_a(x + s)$ had low rank $r$ over $F_{3}$, then about $r$ classical queries would determine a linear image of $s$. The matrix has full rank $q$ in every case tested, as Proposition 6.10 proves for $f_a$. So does the matrix for the plain shifted quadratic character $\chi (x + s)$, which is the problem [vDHI06] conjecture hard.

- **Algebraic degree.** For fixed $x$, the map $s \mapsto f_a(x + s)$, written in $F_{3}\text{-coordinates}$, has the maximum possible degree 2n, as Proposition 6.10 proves.

| $n$ | $q$ | Rank over $F_{3}$ of $M$, for $f_a$ | Rank of $M$, for $\chi (x + s)$ | Degree of $s \mapsto f_a(s)$ (maximum 2n) | Number of monomials |
|:----|:----|:------------------------------------|:--------------------------------|:------------------------------------------|:--------------------|
|     | 27  | 27                                  | 27                              | 6                                         | 8                   |
| 4   | 81  | 81                                  | 81                              | 8                                         | 25                  |
| 5   | 243 | 243                                 | 243                             | 10                                        | 88                  |
| 6   | 729 | 729                                 | 729                             | 12                                        | 237                 |

These tests rule out only the simplest attacks. They show $f_a$ is no weaker than the shifted quadratic character against them, not that the problem is classically hard.

For prime fields, Corrigan-Gibbs and Wu [CW25] recently proved that a generalized Legendre generator is pseudorandom under the quadratic-residuosity assumption. Damgård’s original conjecture remains open [Dam88]. No comparable result is known for extension fields of small characteristic, which is where Theorem 6.6 lives. Settling the classical complexity there is the most important open question this paper leaves.

## 7. Numerical verification

All results were checked by exact state-vector simulation in double precision.

- **SDP optima.** Optimal measurements were computed by semidefinite programming (CVXPY with the Clarabel solver), and by the iterative maximum-likelihood measurement of Ježek, Řeháček and Fiurášek [JRF02].

- **Weight search.** One-query optimality over input weights (Theorem 3.4) was probed by Nelder–Mead search.

- **Large instances.** Large-N values of $P_k$ were computed exactly from Theorem 3.2 using fast Fourier transforms.

**Table 1. Theorem 3.2 against the SDP optimum.**

| Function                 | $k = 1$  | $k = 2$  | $k = 3$  |
|:-------------------------|:---------|:---------|:---------|
| Random unimodular, $Z_7$ | 0.842093 | 0.989531 | 0.999026 |
| Random unimodular, $Z_8$ | 0.714797 | 0.936795 | 0.979694 |
| Random $\pm 1$, $Z_8$    | 0.789817 | 0.966961 | 0.992086 |
| Delta, $Z_8$             | 0.781250 | 0.931343 | 0.979409 |
| Legendre, $p = 7$        | 0.941519 | 0.999405 | 0.999987 |

Formula and SDP agree to all six digits in every entry. The delta-function value at $k = 1$ equals Grover’s 25/32.

**Table 2. Theorem 3.4(b): bit-oracle optimum for Boolean functions.**

| Function                 | PGM      | Direct optimization | Closed form |
|:-------------------------|:---------|:--------------------|:------------|
| Balanced, $Z_8$          | 0.789817 | 0.914812            | 0.914817    |
| Random, $Z_6$ (balanced) | 0.462963 | 0.629630            | 0.629630    |
| Delta, $Z_8$             | 0.781250 | 0.781250            | 0.781250    |

The PGM is exactly optimal in 0.217, 0.193 and 0.215 of 400 random Boolean functions on $Z_2^n$, for $n = 8$, 10 and 12. The prediction is 0.210.

**Table 3. Theorem 4.1: failure probability for random unimodular functions on $Z_p (30$ functions per row).**

| $p$    | $k$ | $1 - P_k$  | $M_k/4$    | $k!/(4p^{k-1})$ |
|:-------|:----|:-----------|:-----------|:----------------|
| ,021   | 2   | $4.99e-4$  | $5.00e-4$  | $4.90e-4$       |
| 16,381 | 2   | $3.041e-5$ | $3.041e-5$ | $3.052e-5$      |
| 4,093  | 3   | $8.579e-8$ | $8.579e-8$ | $8.954e-8$      |
| 16,381 | 3   | $5.596e-9$ | $5.596e-9$ | $5.590e-9$      |

The bound $1 - P_k \le 2M_k$ held in all 2,100 random and structured test cases. For $\pm 1$ functions, $p(1 - P_{2})$ was 0.687 and 0.668 at $p = 1{,}021$ and 16,381, against the heuristic $7/2 - 2\sqrt{2} \approx 0.672$.

**Table 4. The Kloosterman family $f_a$ over $F_p$ (five values of a per row).**

| $p$    | $P_{1}$ | $P_{2}$  |
|:-------|:--------|:---------|
| ,009   | 0.7162  | 0.999582 |
| 10,007 | 0.7202  | 0.999957 |
| 30,011 | 0.7204  | 0.999986 |

Proposition 6.1 matched direct Fourier transforms to $10^{-14}$. At $p = 30{,}011$ the normalized coefficients have mean absolute value 0.8475, against the Sato–Tate value $8/(3\pi ) \approx 0.8488$. The limit $64/(9\pi ^{2}) \approx 0.7205$.

**Table 5. Characteristic three, $f_{1}$ over $F_{3^{n}}$.**

| $n$ | $q$   | $P_{1}$ | $P_{2}$  | Error in Proposition 6.1 |
|:----|:------|:--------|:---------|:-------------------------|
|     | 27    | 0.6955  | 0.978356 | $2e-15$                  |
| 4   | 81    | 0.7350  | 0.993775 | $9e-15$                  |
| 5   | 243   | 0.7521  | 0.998590 | $2e-14$                  |
| 6   | 729   | 0.7224  | 0.999489 | $5e-14$                  |
| 7   | 2,187 | 0.7194  | 0.999798 | $1e-13$                  |

Lemma 6.5 held exactly for every $b \in F_{3^{n}}^\times$, for $3 \le n \le 7$. In these simulations the phase table was computed by brute force. The worked example in Section 6 computes it by point counting, and Table 7 times that step at cryptographic sizes.

**Table 6. Sidon example of Section 5 on $F_p^{2}$.**

| $p$ | Spectral weight on $S$ | $P_{1}$ | Two-query erasure circuit |
|:----|:-----------------------|:--------|:--------------------------|
|     | 0.848                  | 0.488   | 0.388                     |
| 17  | 0.916                  | 0.239   | 0.437                     |
| 31  | 0.949                  | 0.136   | 0.461                     |

**Table 7. Point counting at cryptographic sizes.** The classical phase-table step of Theorem 6.6 was implemented with PARI/GP 2.19 (`ellcard` on $E$: $y^{2} = x^{3} + x^{2} + ak^{2}$ over $F_{3^{n}}$, which is $E_b$ with $b = -ak^{2}$). The table gives the median time over five random (a, $k$) per row, for one entry $q\cdot a_k = K(-ak^{2})$ + patch. With five samples per row, small inversions such as $n = 400$ against $n = 300$ are sampling noise.

| $n$ | Field size (bits) | Seconds per entry |
|:----|:------------------|:------------------|
|     | 80                | 0.005             |
| 100 | 159               | 0.007             |
| 200 | 317               | 0.069             |
| 300 | 476               | 0.177             |
| 400 | 634               | 0.138             |
| 500 | 793               | 0.536             |
| 600 | 951               | 0.861             |

A log-log fit for $n \ge 100$ gives time $\propto n^{2.4}$, consistent with polynomial-time p-adic point counting. Every computed $K$ satisfied $|K| \le 2\sqrt{q}$. Against brute-force Kloosterman sums, the point-count values agreed for all 1,084 values of $b$ with $2 \le n \le 6$.

### 7.1 Formal verification

The following results are machine-checked in Lean 4 (v4.37.0-rc1) against Mathlib. Each proof is complete, with no `sorry`, and depends only on Lean’s standard axioms (`propext`, `Classical.choice`, `Quot.sound`).

| Result                                                         | Status in Lean                                                                                                                                                                                                                                                                                                                                                                                                                           |
|:---------------------------------------------------------------|:-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Success guarantee of Theorems 1.1 and 6.6                      | Fully verified, end to end. For the actual one-query state $v_s(x) = q^{-1/2} f_a(x + s)$, over all POVMs: every measurement succeeds with probability at most $\Vert a\Vert _{1}^{2}/q$, one measurement attains it, and $\Vert a\Vert _{1}^{2}/q \ge q^{3}/((4q^{3})^{1/4} + (16q)^{1/4})^{4}$, in any odd characteristic. This is the bound of Corollary 6.4, since $(4q^{3})^{1/4} + (16q)^{1/4} = \sqrt{2}\cdot q^{3/4} + 2q^{1/4}$ |
| Lemma 3.1 (abelian groups, the case used in this paper)        | Fully verified: for any states with translation-invariant Gram matrix, the optimum over all POVMs is $N^{-1}(\sum _\chi \Vert v_\chi \Vert )^{2} = g_{0}^{2}$, with $\Vert v_\chi \Vert ^{2} = \lambda _\chi /N$, and an explicit measurement attains it                                                                                                                                                                                 |
| Theorem 3.2 (k-query law)                                      | Fully verified, for every finite abelian group, every $f$ and every $k$: upper bound, optimal measurement, and $p^{*k}$ identified as the k-fold convolution power of the power spectrum $p$ of $f$                                                                                                                                                                                                                                      |
| Theorem 3.4(a)                                                 | Fully verified, for arbitrary input states and ancillas. The Lean proof replaces the twirling argument with a direct dual certificate (see the remark after the proof of Theorem 3.4)                                                                                                                                                                                                                                                    |
| Theorem 3.4(b)                                                 | Fully verified: the upper bound over all input states, ancillas and measurements, and its attainment, in both cases of the formula                                                                                                                                                                                                                                                                                                       |
| Theorem 4.1(a)                                                 | Fully verified for the actual k-query success probability: $P_k \ge 1 - 2M_k$ for unimodular $f$                                                                                                                                                                                                                                                                                                                                         |
| Theorem 6.7(a) (classical query bound)                         | Fully verified, with classical algorithms modelled as decision trees: an algorithm making at most $c$ queries on every input recovers the shift for at most $3^c$ shifts                                                                                                                                                                                                                                                                 |
| Theorem 6.8 (reduction from the shifted Legendre symbol)       | Fully verified in the same model: the simulated algorithm gives the same output for every shift and random seed, with exactly twice as many queries                                                                                                                                                                                                                                                                                      |
| Proposition 6.10(a) (maximal algebraic degree)                 | Fully verified, for any identification of $F_{3}^{n}$ with $F_q$: top coefficient $(-1)^{n+1}$ and total degree exactly 2n, including the identity $\sum _y \chi (y^{2} + a) = -1$                                                                                                                                                                                                                                                       |
| Lemma 6.5 ($K(b) = \#E_b - q - 1$ in characteristic 3)         | Fully verified, for the canonical trace character                                                                                                                                                                                                                                                                                                                                                                                        |
| Proposition 6.1 (Kloosterman spectrum, any odd characteristic) | Fully verified                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Lemma 6.3 (fourth moment of Kloosterman sums, any odd $q$)     | Fully verified                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Corollary 6.4 (Weil-free bound)                                | Fully verified                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Theorem 5.3 (no Sidon spectra)                                 | Fully verified, including the step from unimodularity to vanishing correlations                                                                                                                                                                                                                                                                                                                                                          |
| Corollary 3.3(i)                                               | Fully verified                                                                                                                                                                                                                                                                                                                                                                                                                           |

**Conventions in the Lean files.** The Lean statements match the paper’s definitions, written slightly differently. Characters of $G$ are `AddChar G ℂ`, and $\operatorname{conj} \chi (s)$ is written $\chi (-s)$. The Fourier coefficient `fhat f χ` is $N^{-1} \sum_x \chi(x) f(x)$, which is $a_\chi$. The k-query state `qk` is $\prod _j N^{-1/2} f(x_j + s)$ on $G^k$, the autocorrelation `corr` is $c$, and `pk f k χ` is $N^{-1} \sum _u \chi (u) c(u)^k$, which inverts $c(u)^k = \sum _\chi p^{*k}(\chi ) \operatorname{conj} \chi (u)$; `pk_one` and `pk_succ` show that it is the power spectrum and its convolution powers. Over $F_q$ the characters are $k \mapsto \psi (kx)$ with $\psi = \zeta _p^{\mathrm{Tr}}$, as in Section 6. A success probability is $N^{-1} \sum _s \mathrm{Tr}(E_s |\phi _s\rangle \langle \phi _s|)$ for a POVM $\{E_s\}$, where positivity is Mathlib’s `PosSemidef`. The bit oracle acts on $(G \times A) \times \{0, 1\}$ as $|x, a, b\rangle \mapsto |x, a, b \oplus g(x + s)\rangle$ with $f = (-1)^g$, where A is an arbitrary ancilla.

Not formalized:

- the running time of Theorem 6.6: Mathlib has no model of quantum circuits, and Kedlaya’s point-counting algorithm is not formalized (the identity it computes, Lemma 6.5, is);

- Corollary 3.3(ii)–(iv), Theorem 4.1(b) and Corollary 4.2; Theorem 6.7(b), Proposition 6.9 and Proposition 6.10(b), which are checked numerically;

- Lemma 3.1 for non-abelian symmetry groups, which this paper does not use;

- Weil’s bound and Sato–Tate equidistribution, which are not in Mathlib and are not needed for the success guarantee.

### 7.2 Supplementary material

- **Python verification code.** Fifteen simulation scripts, the PARI point-counting script, the worked example of Section 6 and checks of Theorems 6.7–6.8 and Propositions 6.9–6.10, with a README mapping each one to the result it checks and a script that runs them all. Each script asserts the identities it checks.

- **Lean 4 proofs.** The formalizations listed in Section 7.1, with build instructions and the Mathlib commit used. Both are included as ancillary files with the arXiv version of this paper.

## 8. Discussion and open problems

The query side of the hidden shift problem for unimodular functions on abelian groups is now well mapped, at least for parallel queries. The optimum is a Rényi-1/2 entropy of a Fourier random walk, and its failure is a moment of the autocorrelation. The computational side reduces to two questions:

- for $k = 1$, computing the phase table;

- for $k \ge 2$, junk erasure.

Theorem 1.1 shows that number theory can sometimes supply the first. That suggests a general template: look for families of functions whose Fourier coefficients are point counts on varieties with efficient point counting.

Open problems:

1.  **Classical hardness.** Determine the classical complexity of the shifted quadratic character of a quadratic over $F_{3^{n}}$. A classical polynomial-time algorithm would show that the problem offers no quantum advantage. Theorem 6.8 reduces the shifted Legendre symbol to the case where $-a$ is a square. The case where $-a$ is a non-square (Proposition 6.9) remains open.

2.  **Other characteristics and families.** Characteristic two has an analogous elliptic-curve connection [Lis08, AG14], but the quadratic character is trivial there, so a different $f$ is needed. More generally: which $f$ over $F_{p^{n}}$, with $p$ small, have Fourier coefficients given by point counts on curves of bounded genus? Kedlaya-type algorithms then compute the phases in $\mathrm{poly}(n)$ time. [*Added in v2:* see the note at the end; [Mar26b] settles the odd-characteristic case and gives a characteristic-two family.]

3.  **Prime fields.** Is there a $\mathrm{poly}(\log p)$ algorithm that computes the sign of K(b) mod $p$, or even predicts it with advantage? Such an algorithm would give a one-query algorithm for $f_a$ over $F_p$. [*Added in v2:* by the robustness lemma of [Mar26b], a sign predictor with non-negligible $|K|$-weighted advantage already suffices.]

4.  **Adaptive queries.** Characterize when adaptive algorithms beat Theorem 3.2, generalizing Grover’s advantage on delta functions.

5.  **Efficient junk erasure.** Find a classically hard $f$ whose spectrum is concentrated near a set with a bounded number of efficiently decodable sum representations. Theorem 5.3 shows that such a set cannot be exactly Sidon.

6.  **Non-abelian groups.** Is there an analogue of Theorem 3.2 for non-abelian groups, with characters replaced by irreducible representations? A natural guess replaces $|a_\chi |$ by trace norms of the Fourier blocks, weighted by dimension.

### Note added (v2)

Two companion papers continue this work. Each comes with its own Lean 4 files, which build on the formalization of Section 7.1 without changing it.

**Kloosterman hidden shifts in every characteristic** [Mar26b]:

- *Every odd characteristic.* For every odd prime $p$, a Kloosterman sum over $F_{p^n}$, with its correct conjugate in $\mathbb{Q}(\zeta_p)$, is an explicit discrete Fourier transform of the point counts of $p$ twisted Artin–Schreier curves of genus $p-1$. The hidden shift problem for $f_a$ is therefore solvable in quantum time $\mathrm{poly}(p,n)$. This answers the first part of Open Problem 2 for small characteristic.

- *The constant $0.72$.* The limit $P_1(f_a)\to64/(9\pi^2)$ is now a theorem; see the bracketed remark in Section 6.

- *Characteristic two.* The inverse function $f(x)=(-1)^{\mathrm{Tr}(1/x)}$, a component of the AES-type inverse S-box, has spectrum $1+K(k)$ given by the Lachaud–Wolfmann curves $y^2+xy=x^3+k$. It admits a Weil-free bound $P_1\ge q^3/((2q^3)^{1/4}+q^{1/4})^4\to1/2$ and the same Sato–Tate limit, but only conjecturally superpolynomial classical hardness.

**A Boolean Legendre symbol** [Mar26c]. The indicator of the nonzero cubes in $F_{4^m}$ has an exact two-valued spectrum. It is obtained without Gauss sums, with the semiprimitive sign forced by integrality. Its optimal one-query success probability is known in closed form, tends to $64/81$, and is attained by an explicit circuit with $2(m-1)n^2+O(n)$ Toffoli gates. Classical hardness reduces from the shifted cubic residue symbol. The paper extends this to every prime $p\equiv2\pmod3$, to $N$-th powers, and to every field with $3\mid q-1$, including prime fields, where $48/81-o(1)\le P_1\le64/81+o(1)$.

As in this paper, the companion work was carried out by Claude Opus 5.5 in sessions directed by the author.

### Author contributions and use of AI

The research in this paper was carried out by **Claude Opus 5.5**, a large language model developed by Anthropic, in an interactive session directed by the author. That includes the choice of problems, all theorems and proofs, the numerical experiments and code, the literature search, and the drafting of this manuscript. The author initiated, directed and evaluated the work.

In accordance with arXiv policy and the authorship policies of most journals, which do not permit AI systems to be listed as authors because they cannot take responsibility for the work, the model is credited here rather than in the byline. The author takes full responsibility for the content.

**What the author checked.** The author has read the paper, run the Lean formalization of Section 7.1, which compiles, and checked every reference against its publisher, journal or arXiv record. The author has not independently verified the proofs. The results marked as fully verified in Section 7.1 are machine-checked by Lean; the remaining proofs and the numerical code have been checked only by the model.

## References

- 

  [AG14] O. Ahmadi and R. Granger. An efficient deterministic test for Kloosterman sum zeros. *Mathematics of Computation* 83(285):347–363, 2014. [arXiv:1104.3882](https://arxiv.org/abs/1104.3882)

- 

  [BBUV20] W. Beullens, T. Beyne, A. Udovenko and G. Vitto. Cryptanalysis of the Legendre PRF and generalizations. *IACR Transactions on Symmetric Cryptology* 2020(1):313–330, 2020. [doi:10.13154/tosc.v2020.i1.313-330](https://doi.org/10.13154/tosc.v2020.i1.313-330)

- 

  [Ben73] C. H. Bennett. Logical reversibility of computation. *IBM Journal of Research and Development* 17(6):525–532, 1973.

- 

  [Ben89] C. H. Bennett. Time/space trade-offs for reversible computation. *SIAM Journal on Computing* 18(4):766–776, 1989.

- 

  [BGKS12] J. Bourgain, M. Z. Garaev, S. V. Konyagin and I. E. Shparlinski. On the hidden shifted power problem. *SIAM Journal on Computing* 41(6):1524–1557, 2012.

- 

  [BKMH97] M. Ban, K. Kurokawa, R. Momose and O. Hirota. Optimum measurements for discrimination among symmetric quantum states and parameter estimation. *International Journal of Theoretical Physics* 36(6):1269–1288, 1997.

- 

  [Bru18] P. Bruin. On quantum computation of Kloosterman sums. [arXiv:1807.03600](https://arxiv.org/abs/1807.03600), 2018.

- 

  [CKOR13] A. M. Childs, R. Kothari, M. Ozols and M. Rötteler. Easy and hard functions for the Boolean hidden shift problem. *TQC 2013*, LIPIcs 22:50–79, 2013. [arXiv:1304.4642](https://arxiv.org/abs/1304.4642)

- 

  [CSV07] A. M. Childs, L. J. Schulman and U. V. Vazirani. Quantum algorithms for hidden nonlinear structures. *48th Annual IEEE Symposium on Foundations of Computer Science (FOCS 2007)*, pp. 395–404, 2007. [doi:10.1109/FOCS.2007.18](https://doi.org/10.1109/FOCS.2007.18), [arXiv:0705.2784](https://arxiv.org/abs/0705.2784)

- 

  [CvD10] A. M. Childs and W. van Dam. Quantum algorithms for algebraic problems. *Reviews of Modern Physics* 82:1–52, 2010. [doi:10.1103/RevModPhys.82.1](https://doi.org/10.1103/RevModPhys.82.1), [arXiv:0812.0380](https://arxiv.org/abs/0812.0380)

- 

  [CW25] H. Corrigan-Gibbs and D. J. Wu. The pseudorandomness of Legendre symbols under the quadratic-residuosity assumption. *Theory of Cryptography (TCC 2025)*, Springer. Preprint [IACR ePrint 2024/1252](https://eprint.iacr.org/2024/1252)

- 

  [Dam88] I. B. Damgård. On the randomness of Legendre and Jacobi sequences. *CRYPTO ’88*, LNCS 403, Springer, 1990. [doi:10.1007/0-387-34799-2_13](https://doi.org/10.1007/0-387-34799-2_13)

- 

  [EF01] Y. C. Eldar and G. D. Forney Jr. On quantum detection and the square-root measurement. *IEEE Transactions on Information Theory* 47(3):858–872, 2001. [arXiv:quant-ph/0005132](https://arxiv.org/abs/quant-ph/0005132)

- 

  [FGH00] M. Fouquet, P. Gaudry and R. Harley. An extension of Satoh’s algorithm and its implementation. *Journal of the Ramanujan Mathematical Society* 15:281–318, 2000.

- 

  [GR06] T. S. Gustavsen and K. Ranestad. A simple point counting algorithm for Hessian elliptic curves in characteristic three. *Applicable Algebra in Engineering, Communication and Computing* 17:141–150, 2006. [doi:10.1007/s00200-006-0013-x](https://doi.org/10.1007/s00200-006-0013-x); preprint [IACR ePrint 2004/015](https://eprint.iacr.org/2004/015)

- 

  [GRR11] D. Gavinsky, M. Rötteler and J. Roland. Quantum algorithm for the Boolean hidden shift problem. *Computing and Combinatorics (COCOON 2011)*, LNCS 6842:158–167, Springer, 2011. [doi:10.1007/978-3-642-22685-4_14](https://doi.org/10.1007/978-3-642-22685-4_14), [arXiv:1103.3017](https://arxiv.org/abs/1103.3017)

- 

  [JRF02] M. Ježek, J. Řeháček and J. Fiurášek. Finding optimal strategies for minimum-error quantum-state discrimination. *Physical Review A* 65:060301(R), 2002. [doi:10.1103/PhysRevA.65.060301](https://doi.org/10.1103/PhysRevA.65.060301), [arXiv:quant-ph/0201109](https://arxiv.org/abs/quant-ph/0201109)

- 

  [Kat88] N. M. Katz. *Gauss Sums, Kloosterman Sums, and Monodromy Groups*. Annals of Mathematics Studies 116, Princeton University Press, 1988.

- 

  [Ked01] K. S. Kedlaya. Counting points on hyperelliptic curves using Monsky–Washnitzer cohomology. *Journal of the Ramanujan Mathematical Society* 16:323–338, 2001; errata 18:417–418, 2003. [arXiv:math/0105031](https://arxiv.org/abs/math/0105031)

- 

  [Kit95] A. Yu. Kitaev. Quantum measurements and the Abelian stabilizer problem. [arXiv:quant-ph/9511026](https://arxiv.org/abs/quant-ph/9511026), 1995.

- 

  [Klo26] H. D. Kloosterman. On the representation of numbers in the form $ax^{2} + by^{2} + cz^{2} + dt^{2}$. *Acta Mathematica* 49:407–464, 1926. [doi:10.1007/BF02564120](https://doi.org/10.1007/BF02564120)

- 

  [Kup05] G. Kuperberg. A subexponential-time quantum algorithm for the dihedral hidden subgroup problem. *SIAM Journal on Computing* 35(1):170–188, 2005. [doi:10.1137/S0097539703436345](https://doi.org/10.1137/S0097539703436345), [arXiv:quant-ph/0302112](https://arxiv.org/abs/quant-ph/0302112)

- 

  [Lis08] P. Lisoněk. On the connection between Kloosterman sums and elliptic curves. *SETA 2008*, LNCS 5203:182–187, Springer, 2008.

- 

  [LL03] R. Lercier and D. Lubicz. Counting points on elliptic curves over finite fields of small characteristic in quasi quadratic time. *EUROCRYPT 2003*, LNCS 2656:360–373, Springer, 2003.

- 

  [Mar26b] L. R. Martinez. Kloosterman hidden shifts in every characteristic: the inverse function, Boolean instances, and Sato–Tate limits. Preprint, 2026.

- 

  [Mar26c] L. R. Martinez. A Boolean Legendre symbol: exact optimal hidden-shift measurement for cubes and power residues, with a verified circuit and formal proofs. Preprint, 2026.

- 

  [Mon09] A. Montanaro. Quantum algorithms for shifted subset problems. *Quantum Information and Computation* 9(5&6):500–512, 2009. [arXiv:0806.3362](https://arxiv.org/abs/0806.3362)

- 

  [Pan26] D. Pandey. Cryptanalysis of the Legendre pseudorandom function over extension fields. [arXiv:2604.04833](https://arxiv.org/abs/2604.04833), 2026.

- 

  [PF79] N. Pippenger and M. J. Fischer. Relations among complexity measures. *Journal of the ACM* 26(2):361–381, 1979.

- 

  [Röt10] M. Rötteler. Quantum algorithms for highly non-linear Boolean functions. *SODA 2010*, pp. 448–457. [arXiv:0811.3208](https://arxiv.org/abs/0811.3208)

- 

  [RS04] A. Russell and I. E. Shparlinski. Classical and quantum function reconstruction via character evaluation. *Journal of Complexity* 20:404–422, 2004. [doi:10.1016/j.jco.2003.08.019](https://doi.org/10.1016/j.jco.2003.08.019); preprint [arXiv:quant-ph/0212016](https://arxiv.org/abs/quant-ph/0212016)

- 

  [Sat00] T. Satoh. The canonical lift of an ordinary elliptic curve over a finite field and its point counting. *Journal of the Ramanujan Mathematical Society* 15:247–270, 2000.

- 

  [Sch85] R. Schoof. Elliptic curves over finite fields and the computation of square roots mod $p$. *Mathematics of Computation* 44(170):483–494, 1985.

- 

  [Sto25] J. Stokvis. Hidden shift problem for complex functions. [arXiv:2507.19440](https://arxiv.org/abs/2507.19440), 2025.

- 

  [vD02] W. van Dam. Quantum algorithms for weighing matrices and quadratic residues. *Algorithmica* 34:413–428, 2002.

- 

  [vDHI06] W. van Dam, S. Hallgren and L. Ip. Quantum algorithms for some hidden shift problems. *SIAM Journal on Computing* 36(3):763–778, 2006. [doi:10.1137/S009753970343141X](https://doi.org/10.1137/S009753970343141X), [arXiv:quant-ph/0211140](https://arxiv.org/abs/quant-ph/0211140)

- 

  [YLC14] T. J. Yoder, G. H. Low and I. L. Chuang. Fixed-point quantum search with an optimal number of queries. *Physical Review Letters* 113:210501, 2014. [arXiv:1409.3305](https://arxiv.org/abs/1409.3305)
