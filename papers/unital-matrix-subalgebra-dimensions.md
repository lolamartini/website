# The Dimensions of Unital Matrix Subalgebras: A Complete Self-Similar Description

- Author: Lola Rosa Martinez
- Published: 13 December 2026, preprint on Zenodo, 18 pages
- DOI: https://doi.org/10.5281/zenodo.25140396
- PDF (the version of record): https://lola.art/papers/unital-matrix-subalgebra-dimensions.pdf
- Web page: https://lola.art/papers/unital-matrix-subalgebra-dimensions/
- Topics: Mathematics, Algebra, Quantum dynamics
- License: CC BY 4.0

In one line: Which numbers can be the dimension of a subalgebra of n×n matrices? A complete answer through a self-similar recursion, which also turns out to be exactly the set of Kraus ranks of Markovian quantum channels.

Cite as: Martinez, Lola Rosa (2026). The Dimensions of Unital Matrix Subalgebras: A Complete Self-Similar Description. Zenodo. https://doi.org/10.5281/zenodo.25140396

This is the full text, converted from the LaTeX source. Formulas are LaTeX between dollar signs.

## Abstract

Let $\mathcal D(n)$ be the set of dimensions of unital subalgebras of $M_n(\mathbb F)$, $\mathbb F$ algebraically closed. We determine $\mathcal D(n)$ for every $n$. For $n\ge9$ it is given by the self-similar recursion $$\mathcal D(n)=\{n^2\}\cup[1,n]\cup\bigcup_{k=1}^{n-1}\Bigl(n^2-kn+\bigl(\mathcal D(k)\cap[1,n]\bigr)\Bigr),$$ and for $n\le8$, where this truncated recursion fails (only at $n=8$, by the single value $48$), it is listed explicitly. Thus the window $(n^2-kn,\,n^2-(k-1)n]$ is a translate of an initial segment of $\mathcal D(k)$. The top windows recover the theorem of Agore that the largest proper dimension is $n^2-n+1$, and give a second gap $\{n^2-2n+5,\dots,n^2-n\}$ and, from $n=9$ on, further gaps. Without truncating the windows, the single recursion $\mathcal D(n)=[1,1+\binom n2]\cup\{n^2\}\cup\bigcup_{1\le k<n}(n^2-kn+\mathcal D(k))$ holds for *every* $n\ge1$. There are $\tfrac23n^{3/2}+O(n^{5/4})$ integers in $[1,n^2]$ that are not dimensions. The proof combines structural algebra, analytic bounds for large $n$ and a verified computation for small and intermediate $n$:

- a collapse theorem: an algebra with a composition factor of size $N>n/2$ has the same dimension as an algebra obtained by shrinking that factor;

- a flag bound, which forces such a factor in the top windows;

- a combinatorial closure property of the recursion, proved by explicit inequalities for $n\ge400$;

- a finite computer verification, by two independent programs: the exact recursion for $n\le56$, and the closure property for $9\le n\le399$.

Burnside’s theorem, the maximal-dimension bound, the second gap for all $n\ge3$ and the constructive half of the recursion are machine-checked in Lean 4 with Mathlib. The Kraus operators of a quantum dynamical semigroup span a translate $e^{tK}\mathcal A$ of a unital algebra, so $\mathcal D(n)$ contains every Kraus rank of a Markovian quantum channel on an $n$-level system. We show that every element is attained by a *trace-preserving* GKSL semigroup, so $\mathcal D(n)$ is exactly the set of Kraus ranks of Markovian CPTP channels. For unital Markovian channels, and more generally whenever there is a faithful invariant state, the algebra is semisimple and the ranks are exactly the dimensions of unital $*$-subalgebras. A Kraus rank outside this set therefore certifies a transient subspace.

**Keywords:** matrix algebras; unital subalgebras; dimension spectrum; self-similar recursion; quantum dynamical semigroups; Kraus rank; formal verification.  
**MSC 2020:** 16S50, 15A30, 16P10, 81S22.

## 1. Introduction

Which integers are dimensions of unital subalgebras of the matrix algebra $M_n=M_n(\mathbb F)$? Small dimensions are easy: $\mathbb F1$ plus a nilpotent pattern algebra realizes every value up to $1+\binom n2$. At the top, Agore [1] proved that a proper unital subalgebra has dimension at most $n^2-n+1$, attained by the maximal parabolic subalgebras (in characteristic zero); Iovanov and Sistko [2] computed the maximal dimension of a proper subalgebra of any finite-dimensional algebra over an algebraically closed field. Eggers, Evans and Van Veen [3] classified the largest subalgebras properly contained in such a parabolic. Heikoop and Ó Catháin studied the dimensions of *semisimple* subalgebras and showed that their density in $[0,n^2]$ tends to $1$ [4, 5] (OEIS A309838); the dimensions of unital $*$-subalgebras are OEIS A215905 [8]. For incidence algebras of preorders the dimension is the number of related pairs, and Swartz and Werner [11] determined the set $W(n)$ of preorder sizes by a self-similar recursion of the same shape as ours, with the same cascade asymptotics for its gap-free prefix. So $W(n)\subseteq\mathcal D(n)$. The inclusion is strict: $\mathcal D(n)$ also contains every value below $n$ and, from $n=7$ on, values that no preorder realizes, such as $36\in\mathcal D(7)\setminus W(7)$, coming from linked diagonal blocks. As far as we know, the set $\mathcal D(n)$ of dimensions of all unital subalgebras has not been determined. Throughout, $n$ is the matrix size and $\mathbb F$ an algebraically closed field; in Sections 6 to 8, $\mathbb F=\mathbb C$.

Our interest comes from quantum dynamics. The Kraus operators of a quantum dynamical semigroup $e^{t\mathcal L}$ on $M_n$ span $e^{tK}\mathcal A$, where $\mathcal A$ is the unital algebra generated by the jump operators and their iterated commutators with $K$ (Theorem 17). Hence every Kraus rank of a Markovian channel on an $n$-level system (a map $e^{t\mathcal L}$, $t>0$, of a time-homogeneous GKSL semigroup) lies in $\mathcal D(n)$, and the gaps of $\mathcal D(n)$ are ranks that certify non-Markovianity. Conversely, every unital subalgebra occurs in this way for some generator, and every element of $\mathcal D(n)$ occurs as the Kraus rank of a trace-preserving one (Theorem 19), so $\mathcal D(n)$ is exactly the set of Markovian Kraus ranks. (We do not claim that every unital subalgebra is the algebra of a trace-preserving generator; only that every dimension is attained.)

**Results.**

1.  **Main theorem** (Theorem 11): the self-similar recursion above holds for every $n\ge9$; Table 1 lists $n\le20$. The proof is computer-assisted. Structural algebra (collapse theorem, flag bound) and explicit analytic inequalities cover all $n\ge400$. A finite verification, by two independent programs, covers the exact recursion for $n\le56$ and the closure property for $9\le n\le399$ (Remark 14).

2.  **Collapse theorem** (Theorem 9): shrinking a composition factor of size $N>n/2$ preserves the algebra structure. This is the structural heart of the proof.

3.  **Universal recursion and trace preservation** (Theorems 18 and 19): one recursion for all $n$, and every dimension is the Kraus rank of a Markovian CPTP channel. So the Kraus-rank witnesses of non-Markovianity given by the gaps of $\mathcal D(n)$ are sharp.

4.  **Faithful stationary states** (Theorems 22 and 27): for unital channels, and whenever there is a faithful invariant state, the algebra is semisimple, and the ranks are exactly the semisimple dimensions $\mathcal D_{\mathrm{ss}}(n)$. In general the algebra is semisimple on the recurrent subspace, so a rank outside $\mathcal D_{\mathrm{ss}}(n)$ certifies a transient subspace.

5.  **Asymptotics** (Corollary 15): $n^2-|\mathcal D(n)|=\tfrac23n^{3/2}+O(n^{5/4})$.

6.  **Formal verification** (Section 9): Burnside’s theorem, Agore’s bound, the second gap (Theorem 6, all $n\ge3$) and the constructive inclusion (Theorem 7) are proved in Lean, as is the linear-algebra half of the collapse theorem.

## 2. Structure: a recursion that is provably complete

Fix a unital $A\subsetneq\operatorname{End}V$, $\dim V=n$. Let $U$ be a minimal nonzero $A$-invariant subspace, $k=\dim U$, $Q=V/U$, $b=n-k$. Let $A_2\subseteq\operatorname{End}Q$ be the induced algebra and $a_2=\dim A_2$.

**Lemma 1.**

1.  $A|_U=\operatorname{End}U$ (Burnside).

2.  The image $\bar A$ of $A$ in $\operatorname{End}U\times A_2$ is either all of it ($\dim\bar A=k^2+a_2$) or the graph of a surjective homomorphism $A_2\to M_k$ ($\dim\bar A=a_2$).

3.  The kernel $R=\{a\in A:a|_U=0,\ aV\subseteq U\}$ has the form $U\otimes W$, with $W\subseteq Q^*$ a subspace closed under precomposition by $A_2$. Thus $\dim A=\dim\bar A+kw$ with $w=\dim W$.

4.  The annihilator $W^\circ\subseteq Q$ is $A_2$-invariant, of dimension $j=b-w$. If $0<j<b$, then $a_2\le b^2-j(b-j)$. Moreover, $A_2$ has a minimal invariant subspace of dimension $\le j$, and $A_2^{\mathsf T}\subseteq\operatorname{End}Q^*$ has one of dimension $\le b-j=w$ (inside $W\ne0$).

5.  In the graph case, $Q$ has a composition factor of dimension $k$, and $a_2\ge k^2$; if $A_2=\operatorname{End}Q$ then $b=k$.

6.  The composition factors of $V$ are $U$ together with those of $Q$.

*Proof.* (1) $U$ is minimal, so $A|_U$ is irreducible, and hence $A|_U=\operatorname{End}U$ by Burnside’s theorem, since $\mathbb F$ is algebraically closed. (2) Let $\pi_1:\bar A\to\operatorname{End}U$ and $\pi_2:\bar A\to A_2$ be the two projections; both are surjective, by (1) and by definition of $A_2$. Then $\pi_1(\ker\pi_2)$ is a two-sided ideal of the simple algebra $\operatorname{End}U$, so it is $0$ or $\operatorname{End}U$. If it is $\operatorname{End}U$, then $\bar A\supseteq\operatorname{End}U\times0$, and surjectivity of $\pi_2$ gives $\bar A=\operatorname{End}U\times A_2$. If it is $0$, then $\pi_2$ is injective: an element of $\ker\pi_2$ has the form $(y,0)\in\bar A$, and $y\in\pi_1(\ker\pi_2)=0$. So $\pi_2$ is an isomorphism $\bar A\to A_2$, and $\varphi=\pi_1\circ\pi_2^{-1}$ is a surjective homomorphism $A_2\to\operatorname{End}U\cong M_k$ whose graph is $\bar A$. (3) An element $a\in R$ kills $U$ and maps $V$ into $U$, so it factors as $V\to Q\xrightarrow{\ \bar a\ }U$; this identifies $R$ with a subspace of $\mathrm{Hom}(Q,U)\cong U\otimes Q^*$. For $b\in A$ with images $b|_U\in\operatorname{End}U$ and $b_2\in A_2$, one has $\overline{ba}=b|_U\circ\bar a$ and $\overline{ab}=\bar a\circ b_2$. So $R$ is a left $\operatorname{End}U$-submodule (by (1), $A|_U=\operatorname{End}U$) and is closed under precomposition by $A_2$. A left $\operatorname{End}U$-submodule of $U\otimes Q^*$ has the form $U\otimes W$ for a subspace $W\subseteq Q^*$, and closure under precomposition by $A_2$ means exactly that $W$ is invariant under the transposed action $\gamma\mapsto\gamma\circ b_2$, i.e. under $A_2^{\mathsf T}$. (4) By (3), $W$ is invariant under $A_2^{\mathsf T}$, so its annihilator $W^\circ=\{v\in Q:\gamma(v)=0\ \forall\gamma\in W\}$ is invariant under $A_2$, and $\dim W^\circ=b-w$. The bound is the dimension of the stabilizer of a $j$-dimensional subspace. A nonzero invariant subspace contains a minimal one. (5) A surjection $A_2\to M_k$ gives a simple $A_2$-module of dimension $k$. Every simple module is a composition factor of the faithful module $Q$, because $A_2$ embeds into $Q^{\oplus b}$. (6) Jordan–Hölder. $\square$

Lemma 1 turns into a recursion once we record, besides the dimensions, which composition-factor sizes and which sizes of minimal invariant subspaces they can come with.

**Definition 2 (Upper recursion).** We define sets $\mathcal U(n)\subseteq[1,n^2]$ and, for $1\le s\le n$, sets $\mathcal F_n(s),\mathcal B_n(s)\subseteq\mathcal U(n)$, by recursion on $n$. Put $\mathcal U(1)=\mathcal F_1(1)=\mathcal B_1(1)=\{1\}$. For $n\ge2$, the element $n^2$ belongs to $\mathcal U(n)$, $\mathcal F_n(n)$ and $\mathcal B_n(n)$, and further elements arise as follows. Let $1\le k\le n-1$, $b=n-k$ and $a\in\mathcal U(b)$.

- Call $w\in[0,b]$ *admissible* if, with $j=b-w$, either $j\in\{0,b\}$, or $0<j<b$ and $$a\le b^2-j(b-j),\qquad a\in\textstyle\bigcup_{s\le j}\mathcal B_b(s),\qquad a\in\textstyle\bigcup_{s\le b-j}\mathcal B_b(s).$$

- Call $(k,a)$ *graph-admissible* if $k\le b$, $a\in\mathcal F_b(k)$, $a\ge k^2$, and $b=k$ in case $a=b^2$.

For every admissible $w$, the value $x=k^2+a+kw$, and also $x=a+kw$ if $(k,a)$ is graph-admissible, belongs to $\mathcal U(n)$, to $\mathcal B_n(k)$, to $\mathcal F_n(k)$, and to $\mathcal F_n(s)$ for every $s$ with $a\in\mathcal F_b(s)$.

**Lemma 3.** Let $A\subseteq\operatorname{End}V$ be unital, $\dim V=n$. Then $\dim A\in\mathcal U(n)$. Moreover $\dim A\in\mathcal F_n(s)$ whenever $A$ has a composition factor of dimension $s$, and $\dim A\in\mathcal B_n(s)$ whenever $A$ has a minimal invariant subspace of dimension $s$.

*Proof.* Induction on $n$. If $A=\operatorname{End}V$, the claims hold since $n^2\in\mathcal U(n),\mathcal F_n(n),\mathcal B_n(n)$. Otherwise $A$ is reducible (Burnside), so every minimal invariant subspace $U$ has dimension $k<n$. Fix one and use the notation of Lemma 1. By induction $a=a_2\in\mathcal U(b)$; also $a\in\mathcal B_b(s)$ for the size $s$ of every minimal invariant subspace of $A_2$, and, applying the induction hypothesis to the unital algebra $A_2^{\mathsf T}\subseteq\operatorname{End}Q^*$ of the same dimension, also for the size of every minimal invariant subspace of $A_2^{\mathsf T}$. By (4), $w=\dim W$ is admissible. In the graph case, (5) and the induction hypothesis show that $(k,a)$ is graph-admissible. By (2) and (3), $\dim A=k^2+a+kw$ or $\dim A=a+kw$. Finally $U$ is a minimal invariant subspace of dimension $k$, and by (6) the composition factors of $V$ are $U$ and those of $Q$, each of which puts $a$ into the corresponding $\mathcal F_b(s)$ by induction. $\square$

**Constructions.** A lower set $\mathcal L(n)\subseteq\mathcal D(n)$ comes from explicit algebras.

**Definition 4 (Constructions).** Put $\mathcal L(1)=\{1\}$. For $n\ge2$, $\mathcal L(n)$ consists of the following integers.

1.  Every $t\in[1,1+\binom n2]$ and $n^2$.

2.  Let $n=n_1+\dots+n_m$ with $2\le m\le4$ and $n_i\ge1$, let $\prec$ be a transitive relation on $[m]$ contained in $<$, and put $o(\prec)=\sum_{p\prec q}n_pn_q$. Then $o(\prec)+\sum_ix_i\in\mathcal L(n)$ for all $x_i\in\mathcal L(n_i)$.

3.  In the situation of (2), let $I'\subseteq[m]$ with $|I'|\ge2$ and $n_i=s$ for all $i\in I'$. Then $o(\prec)+s^2+\sum_{i\notin I'}x_i\in\mathcal L(n)$ for all $x_i\in\mathcal L(n_i)$.

These are dimensions of unital subalgebras. In (1), take the span of $1$, of all matrix units $E_{ij}$ with $j-i>d$, and of any set of those with $j-i=d$, for suitable $d\ge1$; a product of two such matrix units has $j-i\ge2d>d$, so this is an algebra, and its dimensions fill $[1,1+\binom n2]$. In (2) and (3), let $P_\prec$ be the algebra of block matrices (block sizes $n_i$) whose $(p,q)$ block may be nonzero only if $p=q$ or $p\prec q$; it is an algebra because $\prec$ is transitive. Taking diagonal blocks is a homomorphism $P_\prec\to\prod_iM_{n_i}$, and the preimage of a unital subalgebra $S\subseteq\prod_iM_{n_i}$ is a unital subalgebra of dimension $o(\prec)+\dim S$. Take $S=\prod_iB_i$ with $\dim B_i=x_i$ for (2), and for (3) take $S$ to consist of the tuples whose blocks in $I'$ are equal (and arbitrary in $M_s$) and whose other blocks lie in $B_i$. The bound $m\le4$ only keeps the computation finite.

**Theorem 5 (Exact spectrum).** For every $n\le56$, $\mathcal L(n)=\mathcal U(n)$; hence $\mathcal D(n)=\mathcal U(n)$. The values for $n\le20$ are listed in Table 1.

*Proof (computational).* $\mathcal L(n)\subseteq\mathcal D(n)$ by the constructions after Definition 4, and $\mathcal D(n)\subseteq\mathcal U(n)$ by Lemma 3. Both sets are computed exactly from Definitions 2 and 4. Equality $\mathcal L(n)=\mathcal U(n)$ for $n\le56$ was checked by `spectrum_big6.py` and, independently, by `verify.cpp`. For $n\le13$ it is also kernel-checked in Lean (`SpectrumBits.agree`). $\square$

| $n$ | $|\mathcal D(n)|$ | integers in $[1,n^2]$ that are *not* dimensions of unital subalgebras of $M_n$ |
|----:|------------------:|:-------------------------------------------------------------------------------|
|   3 |                 8 | 8                                                                              |
|   4 |                14 | 14–15                                                                          |
|   5 |                21 | 20, 22–24                                                                      |
|   6 |                30 | 29–30, 32–35                                                                   |
|   7 |                41 | 40–42, 44–48                                                                   |
|   8 |                54 | 53–56, 58–63                                                                   |
|   9 |                68 | 62, 68–72, 74–80                                                               |
|  10 |                84 | 78, 80, 85–90, 92–99                                                           |
|  11 |               102 | 96, 98–99, 104–110, 112–120                                                    |
|  12 |               122 | 116, 118–120, 125–132, 134–143                                                 |
|  13 |               144 | 138, 140–143, 148–156, 158–168                                                 |
|  14 |               167 | 154, 162, 164–168, 173–182, 184–195                                            |
|  15 |               192 | 179–180, 188, 190–195, 200–210, 212–224                                        |
|  16 |               220 | 206–207, 216, 218–224, 229–240, 242–255                                        |
|  17 |               249 | 235–236, 238, 246, 248–255, 260–272, 274–288                                   |
|  18 |               280 | 266–267, 269–270, 278, 280–288, 293–306, 308–323                               |
|  19 |               313 | 299–300, 302–304, 312, 314–323, 328–342, 344–360                               |
|  20 |               347 | 320, 334–335, 337–340, 348, 350–360, 365–380, 382–399                          |

**Table 1.** The integers in $[1,n^2]$ that are not dimensions of unital subalgebras of $M_n$ (exact; Theorem 5). The last range in each row is Agore’s gap, and the one before it is the second gap (Theorem 6).

## 3. The top two windows

**Theorem 6 (Second gap).** For $n\ge3$, a proper unital subalgebra of $M_n$ of dimension greater than $n^2-2n+4$ has dimension exactly $n^2-n+1$.

*Proof sketch; the complete argument is formalized in `SecondGap.lean`.* For $n\ge4$, an invariant subspace of dimension $2\le j\le n-2$ gives $\dim A\le n^2-j(n-j)\le n^2-2n+4$, since $A$ lies in the stabilizer of that subspace, a block upper-triangular algebra of dimension $n^2-j(n-j)$ (Lemma 1(4); Lean: `FullRank.lean`). (For $n=3$ there is no such $j$; every proper invariant subspace is a line or a plane.) An invariant hyperplane becomes an invariant line after transposition, so suppose $A$ preserves a line $U=\mathbb Fu$. In the notation of Lemma 1 with $k=1$, $\dim A=\dim A_2+\dim G$, where $G=\{\gamma\in V^*:\gamma(\cdot)u\in A\}$. If $A_2\ne\operatorname{End}Q$, Agore’s bound on $Q$ gives $\dim A\le n^2-2n+3$. If $A_2=\operatorname{End}Q$, some $\gamma\in G$ has $\gamma(u)\ne0$. Indeed, every $a\in A$ acts on $u$ by a scalar $\lambda(a)$, and $\lambda:A\to\mathbb F$ is a unital algebra homomorphism. If $a,a'\in A$ induce the same map on $Q$, then $d=a-a'$ maps $V$ into $U$, so $d=\gamma(\cdot)u$ with $\gamma\in G$ and $\lambda(d)=\gamma(u)$. So if $\gamma(u)=0$ for all $\gamma\in G$, then $\lambda$ factors through $A\to A_2=\operatorname{End}Q\cong M_{n-1}$ and gives a unital homomorphism $M_{n-1}\to\mathbb F$. Its kernel would be a two-sided ideal of codimension $1$, which does not exist in the simple algebra $M_{n-1}$ for $n-1\ge2$. Transitivity of $\operatorname{End}Q$ on $Q^*\setminus0$ shows that $G\cap u^\perp$ is $0$ or $u^\perp$. Hence $\dim G\in\{1,n\}$ and $\dim A\in\{n^2-2n+2,\ n^2-n+1\}$. $\square$

**Theorem 7 (Constructive inclusion).** Let $X\subseteq V$ have dimension $k$, and let $B\subseteq\operatorname{End}X$ be a unital subalgebra. Then $A_B=\{\varphi:\varphi X\subseteq X,\ \varphi|_X\in B\}$ is a unital subalgebra of $\operatorname{End}V$ of dimension $n^2-kn+\dim B$. In particular $n^2-kn+\mathcal D(k)\subseteq\mathcal D(n)$. This holds over any field.

*Proof.* Restriction from the stabilizer of $X$ to $\operatorname{End}X$ is a surjective algebra map, whose kernel has dimension $n^2-k(n-k)-k^2$; and $A_B$ is the preimage of $B$. $\square$

Theorems 6 and 7 together give the windows $k=1$ and $k=2$ of Theorem 11 directly, for every $n\ge3$.

## 4. Collapse, and self-similarity in the top windows

**Lemma 8 (Flag bound).** If $A\subseteq M_n$ is unital and its composition factors (on $\mathbb F^n$) have dimensions $n_1,\dots,n_s$, then $\dim A\le\tfrac12(n^2+\sum_in_i^2)$. Consequently, if $\dim A>n^2-kn$ and $n\ge(k+1)^2$, then $A$ has a composition factor of dimension $N\ge n-k>n/2$.

*Proof.* $A$ lies in the block upper-triangular algebra of a composition series, whose dimension is $\sum_{i\le j}n_in_j$. Let $N=\max n_i$. If $N<n/2$, then $\sum n_i^2\le Nn<n^2/2$, so $\dim A<\tfrac34n^2\le n^2-kn$, using $n\ge4k$. If $n/2\le N\le n-k-1$, then $\sum n_i^2\le N^2+(n-N)^2$, which is convex in $N$. At the endpoints it gives $\dim A\le\max\bigl(\tfrac34n^2,\ n^2-(k+1)n+(k+1)^2\bigr)\le n^2-kn$. $\square$

**Theorem 9 (Collapse).** Let $\mathbb F$ be algebraically closed (our standing assumption), let $A\subseteq\operatorname{End}V$ be unital, $\dim V=n$, with a composition factor $S$ of dimension $N>n/2$, and put $\kappa =n-N$. Then either $A=\operatorname{End}V$, or $$\dim A=n^2-\kappa'n+x\qquad\text{with }\kappa\le \kappa'\le2\kappa \text{ and }x\in\mathcal D(\kappa').$$

*Proof.* If $N=n$, then $S=V$, so $A$ acts irreducibly on $V$ and $A=\operatorname{End}V$ by Burnside’s theorem. Assume from now on that $A\ne\operatorname{End}V$; then $N<n$, so $\kappa\ge1$ and $\mathcal D(\kappa)$ is defined. Let $J$ be the radical of $A$. Since $N>n/2$ and the dimensions of the composition factors add up to $n$, $S$ occurs exactly once. Because $\mathbb F$ is algebraically closed, the simple quotient of $A$ acting faithfully on $S$ is $\operatorname{End}S\cong M_N(\mathbb F)$ (Wedderburn and Burnside), so $A/J\cong M_N\times A'$. Lift the central idempotent of the factor $M_N$ to an idempotent $e\in A$. Then $e$ acts as $1$ on $S$ and as $0$ on the other composition factors, so $\operatorname{rank}e=\operatorname{tr}e=N$. Put $E=eV$ and $W=(1-e)V$, so $\dim W=\kappa$. (In this section $W$ denotes $(1-e)V$; it is unrelated to the subspace $W\subseteq Q^*$ of Lemma 1.) The algebra $eAe\subseteq\operatorname{End}E$ maps onto $e(A/J)e=M_N$; hence $eAe=\operatorname{End}E$ and $eJe=0$. Consider the Peirce decomposition $$A=eAe\oplus eA(1-e)\oplus(1-e)Ae\oplus(1-e)A(1-e).$$

- $eA(1-e)$ is a left $\operatorname{End}E$-submodule of $\mathrm{Hom}(W,E)$, hence equals $\mathrm{Hom}(W/W_0,E)$ for some subspace $W_0\subseteq W$; let $c_1=\kappa -\dim W_0$.

- $(1-e)Ae$ is a right $\operatorname{End}E$-module, hence equals $\mathrm{Hom}(E,W_1)$; let $c_2=\dim W_1$.

- $A_W:=(1-e)A(1-e)$ is a unital subalgebra of $\operatorname{End}W$, so $a_W:=\dim A_W\in\mathcal D(\kappa )$.

Since $e$ is central modulo $J$, $(1-e)Ae\subseteq J$, so $eA(1-e)\cdot(1-e)Ae\subseteq eJe=0$. Thus every map in $\mathrm{Hom}(W/W_0,E)$ kills $W_1$, i.e. $W_1\subseteq W_0$, and $c:=c_1+c_2\le \kappa$. Closure of $A$ gives three further facts: $W_0$ and $W_1$ are $A_W$-invariant, and $A_W\supseteq(1-e)Ae\cdot eA(1-e)=\mathrm{Hom}(W/W_0,W_1)$; the last equality holds because the products are the compositions $W\to E\to W_1$ that kill $W_0$, and since $E\ne0$ the rank-one compositions $W/W_0\to E\to W_1$ already span $\mathrm{Hom}(W/W_0,W_1)$. Hence $\dim A=N^2+Nc+a_W$.

*Collapse.* For any $N'\ge1$ and $E'=\mathbb F^{N'}$, the space $$A^*(N')=\operatorname{End}E'\oplus\mathrm{Hom}(W/W_0,E')\oplus\mathrm{Hom}(E',W_1)\oplus A_W\subseteq\operatorname{End}(E'\oplus W)$$ is a unital subalgebra. The three facts above are exactly what closure requires, and none of them depends on $N$. Its dimension is $N'^2+N'c+a_W$. If $c=\kappa$, then $\dim A=n^2-\kappa n+a_W$ with $a_W\in\mathcal D(\kappa )$. If $c<\kappa$, put $\delta=\kappa -c\in[1,\kappa]$. On the one hand $\dim A^*(\delta)=\delta^2+\delta c+a_W=\delta^2+\delta(\kappa-\delta)+a_W=\delta\kappa+a_W$. On the other hand, with $N=n-\kappa$ and $c=\kappa-\delta$, $$N^2+Nc+a_W=(n-\kappa)^2+(n-\kappa)(\kappa-\delta)+a_W=n^2-(\kappa+\delta)n+\delta\kappa+a_W.$$ Together, $$\dim A=N^2+Nc+a_W=n^2-(\kappa +\delta)n+\dim A^*(\delta),$$ and $\dim A^*(\delta)\in\mathcal D(\kappa +\delta)$, because $A^*(\delta)$ is a unital subalgebra of $\operatorname{End}(\mathbb F^\delta\oplus W)$ and $\delta+\dim W=\kappa+\delta$. So the statement holds with $\kappa'=\kappa+\delta$; since $0<\delta\le\kappa$, indeed $\kappa\le\kappa'\le2\kappa$ (and $\kappa'=\kappa$, $x=a_W$ in the case $c=\kappa$). $\square$

**Theorem 10 (Top windows).** For $k\ge1$ and $n\ge(k+1)^2$, $$\mathcal D(n)\cap\bigl(n^2-kn,\ n^2-(k-1)n\bigr]=\begin{cases}n^2-kn+\mathcal D(k),&k\ge2,\\ \{n^2-n+1,\ n^2\},&k=1.\end{cases}$$

*Proof.* “$\supseteq$” is Theorem 7 (and $n^2=\dim\operatorname{End}V$). Conversely, let $\dim A$ lie in the window, with $A\ne\operatorname{End}V$. By Lemma 8, $A$ has a composition factor of dimension $N=n-\kappa$ with $\kappa\le k$. By Theorem 9, $\dim A=n^2-\kappa'n+x$ with $\kappa'\le2\kappa\le2k$ and $1\le x\le \kappa'^2$. If $\kappa'\ge k+1$, then $\dim A\le n^2-\kappa'n+\kappa'^2\le n^2-kn$, because $\kappa'^2\le(\kappa'-k)n$ holds at both ends of $\kappa'\in[k+1,2k]$ ($n\ge(k+1)^2$ and $n\ge4k$) and the bound $\kappa'^2/(\kappa'-k)$ is convex in between. This contradicts $\dim A>n^2-kn$, so $\kappa'\le k$. Then $x\le k^2\le n$, so $\dim A$ lies in window $\kappa'$, and hence $\kappa'=k$ and $x\in\mathcal D(k)$. $\square$

For $k=1$ the translate $n^2-n+\mathcal D(1)=\{n^2-n+1\}$ misses $n^2$, which lies in the same window but is the dimension of $\operatorname{End}V$ itself; this is why $k=1$ is stated separately. Theorem 10 contains Agore’s theorem ($k=1$) and Theorem 6 ($k=2$, for $n\ge9$; Theorem 6 itself holds for all $n\ge3$). It also gives the third gap for $n\ge16$, and so on: the forbidden values $n^2-kn+x$ with $x\in(k^2,n]$ or $x\notin\mathcal D(k)$ are excluded for all $k\le\sqrt n-1$.

## 5. The main theorem

**Proof architecture.** The proof of Theorem 11 below combines three kinds of argument, and we keep them separate.

- *Proved by hand:* the recursion lemma, the constructions, the flag bound, the collapse theorem and the window theorem (Lemmas 1 and 8 and Theorems 7, 9, and 10); the prefix lemma (Lemma 12); and the closure property $P(n)$ for $n\ge400$ (Proposition 13), by explicit inequalities. The few numerical values involved are listed and can be checked by hand.

- *Verified by computer*, with two independent programs (the Python scripts `spectrum_big6.py` and `closure_check.py`; the C++ program `verify.cpp`): the exact spectrum for $n\le56$ (Theorem 5), and $P(n)$ for $9\le n\le399$.

- *Checked in Lean*: Burnside, the maximal dimension, the second gap for all $n\ge3$, the constructive inclusion, the recursion data for $n\le13$, and the polynomial inequality of Lemma 12 (Section 9).

Every statement in the paper is marked accordingly: a full proof follows it, or it is labelled “computational”.

The several numerical cutoffs have different roles. The truncated recursion $\mathcal C(n)$ holds for $n\le7$ but fails at $n=8$ (see after Theorem 11), so Theorem 11 is stated for $n\ge9$ and $n\le8$ is listed explicitly. The inductive step of the proof works for every $n\ge43$ (where $1+\binom j2\ge n$ for $j\ge n/4$), given $P(n)$; we start it at $n=57$ because the direct check of Theorem 5 runs up to $n=56$. The closure property $P(n)$ is proved analytically for $n\ge400$, where the bounds $q\le9$ and $5j^*+3\le n$ hold, and checked by computer for $9\le n\le399$. Separately, the Lean kernel checks the recursion data for $n\le13$, and Table 1 lists $n\le20$ for illustration.

**Theorem 11 (Main theorem).** For every $n\ge9$, $\mathcal D(n)=\mathcal C(n)$, where $$\mathcal C(n):=\{n^2\}\cup[1,n]\cup\bigcup_{k=1}^{n-1}\bigl(n^2-kn+(\mathcal D(k)\cap[1,n])\bigr).$$ Equivalently, for $1\le k\le n-1$ the window $(n^2-kn,\,n^2-(k-1)n]$ of $\mathcal D(n)$ equals $n^2-kn+(\mathcal D(k)\cap[1,n])$, together with $n^2$ when $k=1$; that is, the top window is $\{n^2-n+1,n^2\}$.

The inclusion $\mathcal C(n)\subseteq\mathcal D(n)$ is Theorem 7 together with $[1,n]\subseteq\mathcal D(n)$. For $n=8$ the statement fails exactly once: $48=\dim\left(\begin{smallmatrix}M_4&*\\0&M_4\end{smallmatrix}\right)$ lies in the window $(40,48]$, but $8\notin\mathcal D(3)$. Geometrically, the algebras $\left(\begin{smallmatrix}B&*\\0&M_{n-k}\end{smallmatrix}\right)$ with $B\subseteq M_k$ realize every dimension, and every other structure lands on one of their values.

### Proof of the main theorem

Write $g(i)=\max\{g:[1,g]\subseteq\mathcal D(i)\}$ for the gap-free prefix. Recall that $g(i)\ge1+\binom i2$ (nilpotent patterns). Let $j^*(n)$ be the least $j$ with $1+\binom j2\ge n$, so that $[1,n]\subseteq\mathcal D(i)$ whenever $i\ge j^*(n)$.

**Lemma 12 (Prefix bound).** $g(i)\ge\psi(i):=i^2-h(i)\,i$ for all $i\ge1$, where $h(t)=(t^{1/4}+1)^2$.

*Proof.* By Theorem 7, window $j$ of $\mathcal D(i)$ contains $i^2-ji+(\mathcal D(j)\cap[1,i])$, so it is complete as soon as $g(j)\ge i$; moreover $[1,i]\subseteq\mathcal D(i)$. Hence, if $g(j)\ge i$ for every $J\le j<i$, then $g(i)\ge i^2-(J-1)i$. We use strong induction on $i$.

*$i\le16$.* Here $1+\binom i2\ge\psi(i)$, which is a direct check of sixteen values.

*$i\ge17$.* Put $a=i^{1/4}$ and $J=\lceil h(i)\rceil<i$. Writing $b=t^{1/4}$, one has $\psi'(t)=2b^4-(b+1)^2-\tfrac12b(b+1)>0$ for $b\ge\tfrac32$, so $\psi$ is increasing on $[6,\infty)$. By induction, $g(j)\ge\psi(j)\ge\psi(h(i))$ for $J\le j<i$. With $s=h(i)=(a+1)^2$ we have $s^{1/4}=\sqrt{a+1}$, and expanding gives $$\psi(s)-a^4=3a^3+2a^2-a-1-2(a+1)^{5/2}.$$ For $a\ge\tfrac{11}5$ (that is, $i\ge24$) this is nonnegative. Both sides of $3a^3+2a^2-a-1\ge2(a+1)^{5/2}$ are positive, and after squaring and substituting $a=\tfrac{11}5+u$ the difference becomes a polynomial in $u$ whose seven coefficients are all positive (Lean: `PrefixIneq.prefix_step`). For $17\le i\le23$ we check $\psi(J)\ge i$ directly; there $J\in\{10,11\}$. In all cases $g(j)\ge i$ for $J\le j<i$, so $g(i)\ge i^2-(J-1)i\ge\psi(i)$. $\square$

**Proposition 13 (Closure).** Suppose $\mathcal D(m)=\mathcal C(m)$ for $9\le m<n$. Then $P(n)$ holds: $n^2-kn+\mathcal D(k)\subseteq\mathcal C(n)$ for all $1\le k<n$.

*Proof.* For $9\le n\le399$ we verified $P(n)$ by direct computation, with two independent programs (`closure_check.py`, which covers $n\le2000$, and `verify.cpp`). Now let $n\ge400$, and let $k<n$ and $x\in\mathcal D(k)$. If $x\le n$, then $n^2-kn+x$ lies in window $k$ of $\mathcal C(n)$. Otherwise put $q=\lfloor(x-1)/n\rfloor$ and $r=x-qn$. Then $1\le r\le n$, and $q\ge1$ because $x>n$. Then $n^2-kn+x=n^2-in+r$ with $i=k-q$; note $i\ge1$ because $qn<x\le k^2<kn$. It suffices to show that $r\in\mathcal D(i)$. Since $r\le\min(n,\,k^2-qn)$, it is enough that $$\min(n,\ k^2-qn)\le g(k-q).\tag{$*$}$$ Put $j^*=j^*(n)$. Minimality gives $1+\binom{j^*-1}2<n$, hence $j^*<\sqrt{2n}+2$. We distinguish three ranges of $k$.

*Middle range, $2j^*+2<k\le n-2j^*-2$.* Here $i>k-k^2/n=k(n-k)/n\ge\min(k,n-k)/2>j^*$, so $g(i)\ge1+\binom i2\ge n$ and $(*)$ holds.

*Small range, $k\le2j^*+2$.* Then $k<2\sqrt{2n}+6$, so $q<k^2/n<8+(24\sqrt{2n}+36)/n$ (the first inequality because $qn<qn+r=x\le k^2$). The right-hand side decreases in $n$ and equals $9.79$ at $n=400$, so $q\le9$. Put $\kappa_q=\sqrt{(q+1)n}$ and $$R_q(n)=2\kappa_q+h(\kappa_q)\,\kappa_q/q.$$ We claim $R_q(n)\le n$ for $1\le q\le9$ and $n\ge400$. Expanding $h(\kappa)\kappa=\kappa^{3/2}+2\kappa^{5/4}+\kappa$ shows that $R_q(n)/n$ is a positive combination of powers $n^{-1/2},n^{-1/4},n^{-3/8}$, hence decreasing in $n$. At $n=400$ its values for $q=1,\dots,9$ are $0.914,\ 0.681,\ 0.612,\ 0.583,\ 0.570,\ 0.566,\ 0.566,\ 0.568,\ 0.573$. Now there are two cases.

- If $k\le\kappa_q$, we show $k^2-qn\le\psi(i)\le g(i)$. Since $i^2=k^2-2kq+q^2$, this is equivalent to $qn\ge2kq-q^2+h(i)\,i$. Since $i\le k$, $h$ is increasing and $q\ge1$, it is implied by $qn\ge2kq+h(k)k$, i.e. by $n\ge2k+h(k)k/q$. As $k\le\kappa_q$, this in turn is implied by $R_q(n)\le n$.

- If $k>\kappa_q$, put $t=\kappa_q-q$, so $i>t\ge\sqrt{2n}-1>6$. Then $g(i)\ge\psi(i)\ge\psi(t)$, and $\psi(t)\ge n$ is equivalent to $qn+q^2\ge2q\kappa_q+h(t)\,t$, which again follows from $R_q(n)\le n$ since $t\le\kappa_q$.

*Large range, $k>n-2j^*-2$.* Put $m=n-k\le2j^*+1$. If $i\ge j^*$, then $(*)$ holds. Otherwise $q>k-j^*$. Here $k>n-2j^*-2>n-2\sqrt{2n}-6\ge337>j^*$, so in particular $k\ge9$ and $\mathcal D(k)=\mathcal C(k)$ by hypothesis. Hence $x>qn\ge(k-j^*)n\ge k^2-j^*k$, the last step because $(k-j^*)(n-k)\ge0$; also $k^2-j^*k\ge k$. Thus $x$ lies in a window $j\le j^*$ of $\mathcal C(k)$, and not in its part $[1,k]$. That is, $x=k^2-jk+z$ with $z\in\mathcal D(j)\cap[1,k]$ (or $j=0$, $z=0$ if $x=k^2$; then $k'=m$ and $w=m^2$ below). With $k=n-m$, a direct computation gives $$n^2-kn+x=n^2-k'n+w,\qquad k'=m+j,\quad w=k'^2-jk'+z.$$ By Theorem 7 applied inside $M_{k'}$, $w\in\mathcal D(k')$. If $w\le n$, the value lies in window $k'$ of $\mathcal C(n)$. If $w>n$, it is an instance of the previous two ranges, with $(k,x)$ replaced by $(k',w)$, because $k'\le3j^*+1\le n-2j^*-2$. The last inequality uses $5j^*+3<5\sqrt{2n}+13\le n$, valid for $n\ge400$. $\square$

**Remark 14 (Scope of the computer verification).** Apart from the finite verification ($9\le n\le56$ for Theorem 5, and $P(n)$ for $57\le n\le399$), every step of the proof is a hand-checkable inequality: the sixteen plus seven values in Lemma 12, the nine values of $R_q(400)$, and the bounds $q\le9$ and $5j^*+3\le n$ at $n=400$. All of these, and the coefficients of the polynomial in Lemma 12, are recomputed by `analytic400.py`; the polynomial inequality itself is also checked in Lean (`PrefixIneq.prefix_step`). The threshold $400$ is not sharp: $R_q(n)\le n$ already holds for $n\ge311$, but below $400$ the bound $q\le9$ and the separation $5j^*+3\le n$ would need separate checks.

*Proof of Theorem 11.* For $9\le n\le56$, Theorem 5 gives $\mathcal D(n)=\mathcal U(n)$, and $\mathcal U(n)=\mathcal C(n)$ was checked as part of the same finite verification (`verify.cpp`, part (3), and `closedform.py`). Let $n\ge57$ and assume the theorem below $n$. Since $\mathcal C(n)\subseteq\mathcal D(n)$ (see after Theorem 11), it remains to show $\dim A\in\mathcal C(n)$ for every unital $A\subseteq M_n$. If $\dim A=n^2$, then $A=M_n$ and $n^2\in\mathcal C(n)$; if $\dim A\le n$, then $\dim A\in[1,n]\subseteq\mathcal C(n)$. So let $n<\dim A<n^2$.

- If $A$ has a composition factor of size $N>n/2$, then by Theorem 9 $\dim A=n^2-\kappa'n+x$ with $\kappa'<n$ and $x\in\mathcal D(\kappa')$, so $\dim A\in\mathcal C(n)$ by Proposition 13.

- Otherwise $\sum n_i^2\le n^2/2$, and Lemma 8 gives $\dim A\le\tfrac34n^2$. Write $\dim A=n^2-jn+z$ with $1\le z\le n$. Then $j\ge n/4$, so $1+\binom j2\ge n$ for $n\ge43$. Hence $z\in[1,n]\subseteq\mathcal D(j)$ and $\dim A\in\mathcal C(n)$.

$\square$

**Corollary 15.** Let $f(n)=n^2-|\mathcal D(n)|$ be the number of non-dimensions. Then $f(n)=\tfrac23n^{3/2}+O(n^{5/4})$; in particular the density of dimensions tends to $1$. Moreover, by Theorem 11, $f$ satisfies the exact recursion $f(n)+1=\sum_{k=1}^{n-1}\bigl(n-|\mathcal D(k)\cap[1,n]|\bigr)$ for $n\ge9$. The term $1$ accounts for $n^2=n^2-n+n$, which the sum counts in window $1$ because $n\notin\mathcal D(1)$, although $n^2\in\mathcal D(n)$.

*Proof.* *Lower bound.* By Theorem 10, each window $k\le\sqrt n-1$ contains exactly $n-k^2+f(k)\ge n-k^2$ non-dimensions, except window $1$, which contains $n-2$ (it holds $n^2$). Summing gives $f(n)\ge\tfrac23n^{3/2}-O(n)$.

*Upper bound.* By Theorem 7, the non-dimensions in window $k$ are among the $x\in[1,n]\setminus\mathcal D(k)$. For $k\le\sqrt n$ there are at most $n-k^2+f(k)$ of them.

For $k>\sqrt n$, window $k$ contributes nothing if $g(k)\ge n$, and otherwise at most $n-g(k)\le k^2-g(k)$ non-dimensions. By the prefix bound (Lemma 12), $g(k)\ge\psi(k)=k^2-k^{3/2}-2k^{5/4}-k$. If $k\ge2\sqrt n$, then $\psi(k)\ge4n-O(n^{3/4})\ge n$ for large $n$. If $k=\sqrt n+\Delta$ with $0<\Delta<\sqrt n$, then $k^2\ge n+2\sqrt n\,\Delta$, while $k^{3/2}+2k^{5/4}+k\le Cn^{3/4}$ for a constant $C$; so $g(k)\ge n$ as soon as $\Delta\ge\tfrac C2n^{1/4}$. Hence only the $O(n^{1/4})$ windows with $\sqrt n<k<\sqrt n+\tfrac C2n^{1/4}$ can contribute, each at most $k^2-\psi(k)=O(n^{3/4})$. So there is a constant $C_0$ (enlarged, if necessary, to cover the finitely many $n\ge9$ below the thresholds just used), independent of everything below, with $$f(n)\le\sum_{k\le\sqrt n}\bigl(n-k^2+f(k)\bigr)+C_0n\le\tfrac23n^{3/2}+\sum_{k\le\sqrt n}f(k)+(C_0+1)n\qquad(n\ge9),$$ using $\sum_{k\le\sqrt n}(n-k^2)\le n^{3/2}-\tfrac13(\sqrt n-1)^3\le\tfrac23n^{3/2}+n$.

*A crude bound.* We show that $f(n)\le Mn^{3/2}$ for all $n$, for a suitable constant $M\ge2$. Suppose this holds for all $k<n$. Then $\sum_{k\le\sqrt n}f(k)\le M\sum_{k\le\sqrt n}k^{3/2}\le Mn^{5/4}$, so $f(n)\le\tfrac23n^{3/2}+Mn^{5/4}+(C_0+1)n$. For $n\ge n_0:=\max\bigl(256,\,4(C_0+1)^2\bigr)$, which does not depend on $M$, we have $Mn^{5/4}\le\tfrac M4n^{3/2}$ and $(C_0+1)n\le\tfrac12n^{3/2}\le\tfrac M4n^{3/2}$. Then $f(n)\le(\tfrac23+\tfrac M2)n^{3/2}\le Mn^{3/2}$ because $M\ge2$. For $n<n_0$ we have $f(n)\le n^2\le\sqrt{n_0}\,n^{3/2}$, so $M=\max(2,\sqrt{n_0})$ works for all $n$.

*Conclusion.* Inserting the crude bound gives $\sum_{k\le\sqrt n}f(k)\le Mn^{5/4}$, hence $f(n)\le\tfrac23n^{3/2}+O(n^{5/4})$. $\square$

**Remark 16 (Further terms).** Swartz and Werner [11] obtained a cascade expansion for the number of preorder sizes. Since Theorem 11 has the same self-similar shape, we expect $f(n)$ to admit an expansion in the powers $n^{1+2^{-m}}$, $m\ge1$, but we do not pursue it here.

Numerically, $f(n)/n^{3/2}=0.593,\,0.640,\,0.661,\,0.672$ for $n=20,40,60,80$. The sequence $|\mathcal D(n)|$ begins $$1, 4, 8, 14, 21, 30, 41, 54, 68, 84, 102, 122, 144, 167, 192, 220, 249, 280, 313, 347, \dots$$ (by Theorem 11, given for all $n$ by the recursion).

## 6. Kraus spaces of Markovian semigroups

In this section and the next two, $\mathbb F=\mathbb C$. Write a generator of a semigroup of completely positive maps on $M_n$ as $$\mathcal L(X)=KX+XK^\dagger+\sum_{\ell}F_\ell XF_\ell^\dagger,\tag{1}$$ with $K\in M_n$ arbitrary. Throughout, a *Markovian channel* is a map $e^{t\mathcal L}$, $t>0$, in a time-homogeneous quantum dynamical semigroup generated by a trace-preserving GKSL generator $\mathcal L$; time-dependent or merely divisible dynamics are not considered. The GKSL form $\mathcal L(\rho)=-i[H,\rho]+\sum_jL_j\rho L_j^\dagger-\tfrac12\{L_j^\dagger L_j,\rho\}$ is the case $F_j=L_j$, $K=-iH-\tfrac12\sum_jL_j^\dagger L_j$. Let $V\subseteq M_n$ be the smallest $\mathop{\mathrm{ad}}_K$-invariant subspace containing the $F_\ell$, where $\mathop{\mathrm{ad}}_KX=KX-XK$, and let $\mathcal A$ be the unital algebra generated by $V$, i.e. by the $\mathop{\mathrm{ad}}_K^mF_\ell$, $m\ge0$.

**Theorem 17 (Kraus space).** For every $t>0$ and every Kraus representation $e^{t\mathcal L}(X)=\sum_iT_iXT_i^\dagger$, one has $\mathrm{span}\{T_i\}=e^{tK}\mathcal A$. In particular, the Kraus rank of $e^{t\mathcal L}$ is $\dim\mathcal A$ for all $t>0$, and $\mathop{\mathrm{ad}}_K\mathcal A\subseteq\mathcal A$.

*Proof.* Split $\mathcal L=\mathcal L_0+\Psi$ with $\mathcal L_0X=KX+XK^\dagger$ and $\Psi=\sum_\ell F_\ell\cdot F_\ell^\dagger$. Since $e^{s\mathcal L_0}X=e^{sK}Xe^{sK^\dagger}$, the Dyson series reads $$e^{t\mathcal L}=\sum_{m\ge0}\int_{0<s_1<\dots<s_m<t}e^{(t-s_m)\mathcal L_0}\,\Psi\,e^{(s_m-s_{m-1})\mathcal L_0}\cdots\Psi\,e^{s_1\mathcal L_0}\,d^ms.$$ Each integrand is completely positive, with Kraus operators $$e^{(t-s_m)K}F_{\ell_m}e^{(s_m-s_{m-1})K}\cdots F_{\ell_1}e^{s_1K}=e^{tK}\tilde F_{\ell_m}(s_m)\cdots\tilde F_{\ell_1}(s_1),$$ where $\tilde F(s)=e^{-sK}Fe^{sK}=e^{-s\mathop{\mathrm{ad}}_K}F$. So the Choi matrix of $e^{t\mathcal L}$ is a sum over $m$ and over the indices $\ell_1,\dots,\ell_m$ of integrals, over the simplex $0<s_1<\dots<s_m<t$, of rank-one positive semidefinite matrices built from the vectorizations of these operators. Such a continuous positive mixture has as its range the span of the vectorized operators that occur. (For any Kraus representation $\{T_i\}$, the range of the Choi matrix is the span of the vectorized $T_i$; so the span of the Kraus operators does not depend on the representation.) For fixed $m$ the map $(s_1,\dots,s_m)\mapsto\tilde F_{\ell_m}(s_m)\cdots\tilde F_{\ell_1}(s_1)$ is real-analytic, so the $\mathbb C$-linear span of its values on the open simplex equals the $\mathbb C$-linear span of its values on all of $\mathbb R^m$. That span is $V^m=\mathrm{span}\{v_m\cdots v_1:v_i\in V\}$, because the operators $e^{-s\mathop{\mathrm{ad}}_K}F_\ell$, $s\in\mathbb R$, span $V$. Summing over $m\ge0$ (the term $m=0$ gives $1$) yields $e^{tK}\sum_mV^m=e^{tK}\mathcal A$, and $e^{tK}$ is invertible. Finally, $\mathop{\mathrm{ad}}_K$ is a derivation that maps $V$ into $V$ and kills $1$, so it maps every product of elements of $V$ into $\mathcal A$. $\square$

Conversely, every unital subalgebra $B\subseteq M_n$ arises: take $K=0$ and let the $F_\ell$ run through a basis of $B$. So the Kraus ranks of the maps $e^{t\mathcal L}$ are exactly the elements of $\mathcal D(n)$; Theorem 19 below shows that the same holds for trace-preserving generators.

## 7. A universal recursion and trace-preserving realization

The exceptional base $n\le8$ of Theorem 11 disappears if the windows are not truncated.

**Theorem 18 (Universal recursion).** For every $n\ge1$, $$\mathcal D(n)=\Bigl[1,\,1+\tbinom n2\Bigr]\cup\{n^2\}\cup\bigcup_{k=1}^{n-1}\bigl(n^2-kn+\mathcal D(k)\bigr).$$

*Proof.* Call the right-hand side $\mathcal F(n)$, computed recursively. Then $\mathcal F(n)\subseteq\mathcal D(n)$ by the nilpotent construction and Theorem 7. For $n\le8$ (indeed for $n\le13$), $\mathcal F(n)=\mathcal D(n)$ by direct comparison with Theorem 5; the check is kernel-verified in Lean (`SpectrumBits.tp_eq_upper`). For $n\ge9$, assume $\mathcal F(k)=\mathcal D(k)$ for $k<n$. Then $\mathcal D(n)=\mathcal C(n)\subseteq\mathcal F(n)$ by Theorem 11, since $[1,n]\subseteq[1,1+\binom n2]$ and window $k$ of $\mathcal C(n)$ lies in $n^2-kn+\mathcal D(k)$. $\square$

For $n=8$ the value $48=64-4\cdot8+16$ now comes from $16\in\mathcal D(4)$, which lies outside window $4$. Theorem 18 uses only two constructions, and both can be made trace preserving.

**Theorem 19 (Trace-preserving realization).** For every $n$ and every $q\in\mathcal D(n)$ there is a trace-preserving GKSL generator $\mathcal L$ on $M_n(\mathbb C)$ such that $e^{t\mathcal L}$ has Kraus rank $q$ for all $t>0$. Hence $\mathcal D(n)$ is exactly the set of Kraus ranks of Markovian quantum channels (CPTP) on an $n$-level system.

Write $\mathcal L(\rho)=-i[H,\rho]+\sum_jL_j\rho L_j^\dagger-\tfrac12\{L_j^\dagger L_j,\rho\}$ and $K=-iH-\tfrac12\sum_jL_j^\dagger L_j$. By Theorem 17, the Kraus rank of $e^{t\mathcal L}$ is $\dim\mathcal A$, where $\mathcal A=\mathcal A(H,\{L_j\})$ is the unital algebra generated by the $\mathop{\mathrm{ad}}_K^m L_j$ ($m\ge0$). Call such a pair *TP-realizing* for $\mathcal A$. A generator of this form is trace preserving for *any* choice of $H$ and $L_j$, since $\operatorname{tr}\mathcal L(\rho)=0$ identically. No condition on $\sum_jL_j^\dagger L_j$ is needed, and none is claimed. In particular, $\sum L_j^\dagger L_j$ need not be scalar, and the channels constructed below are generally *not* unital (unitality would require $\sum L_jL_j^\dagger=\sum L_j^\dagger L_j$; cf. Section 8). Here $q$ denotes the target Kraus rank.

**Lemma 20.** Let $\mathbb C^n=X\oplus Y$ with $\dim X=k$, $1\le k<n$ (so $Y\ne0$; for $k=n$ one has $A_B=B$ and nothing is to be done), and suppose $(H_X,\{b_j\})$ is TP-realizing for $B\subseteq\operatorname{End}X$. Choose a basis $x_1,\dots,x_k$ of $X$, a unit vector $y_1\in Y$, and jump operators $$\begin{pmatrix}b_j&0\\0&0\end{pmatrix},\qquad
\begin{pmatrix}0&x_iy_1^\dagger\\0&0\end{pmatrix}\ (1\le i\le k),\qquad
\begin{pmatrix}0&0\\0&m_l\end{pmatrix},$$ where the $m_l$ are the off-diagonal matrix units of $\operatorname{End}Y$ (or $m_1=1_Y$ if $\dim Y=1$). Take $H=H_X\oplus H_Y$ with any Hermitian $H_Y$. This pair is TP-realizing for $A_B$, so $\dim\mathcal A=n^2-kn+\dim B$.

*Proof.* Every $L_j^\dagger L_j$ is block diagonal, so $K=K_X\oplus K_Y$, where $K_X=-iH_X-\tfrac12\sum b_j^\dagger b_j$ is exactly the $K$ of the pair realizing $B$. Since $B$ is $\mathop{\mathrm{ad}}_{K_X}$-invariant, $K$ preserves $X$ and $[K|_X,B]\subseteq B$, so $\mathop{\mathrm{ad}}_K$ maps $A_B$ into itself. Explicitly, with respect to $X\oplus Y$ every $\varphi\in A_B$ has the form $\varphi=\left(\begin{smallmatrix}\beta&\gamma\\0&\mu\end{smallmatrix}\right)$ with $\beta\in B$, $\gamma\in\mathrm{Hom}(Y,X)$ and $\mu\in\operatorname{End}Y$; the lower-left block vanishes because $\varphi X\subseteq X$. Then $$[K,\varphi]=\begin{pmatrix}[K_X,\beta]&K_X\gamma-\gamma K_Y\\0&[K_Y,\mu]\end{pmatrix},$$ whose lower-left block is again $0$ and whose upper-left block lies in $B$. So $[K,\varphi]\in A_B$ (Lean: `TPLift.blockAlg_iter_comm_mem`, which needs only $KX\subseteq X$ and $[K|_X,B]\subseteq B$). All jump operators lie in $A_B$, hence $\mathcal A\subseteq A_B$. Conversely, $\mathop{\mathrm{ad}}_K$ acts on the first family as $\mathop{\mathrm{ad}}_{K_X}$ on the $b_j$, so $\mathcal A$ contains $\left(\begin{smallmatrix}w&0\\0&0\end{smallmatrix}\right)$ for every $w$ in the non-unital algebra generated by the $\mathop{\mathrm{ad}}_{K_X}^mb_j$. The $m_l$ generate $0\oplus\operatorname{End}Y$, which contains $0\oplus1_Y$, and so $1-(0\oplus1_Y)=1_X\oplus0$ also lies in $\mathcal A$. Together these give $B\oplus\operatorname{End}Y$. Finally $(B\oplus\operatorname{End}Y)\cdot\left(\begin{smallmatrix}0&x_iy_1^\dagger\\0&0\end{smallmatrix}\right)\cdot(0\oplus\operatorname{End}Y)$ contains every $\left(\begin{smallmatrix}0&x_iy^\dagger\\0&0\end{smallmatrix}\right)$, hence the whole corner $\mathrm{Hom}(Y,X)$. So $\mathcal A=A_B$. $\square$

*Proof of Theorem 19.* By Theorem 17, every Kraus rank of a Markovian channel lies in $\mathcal D(n)$. For the converse, induct along Theorem 18.

- *$q\le1+\binom n2$.* If $q=1$ take $P=\emptyset$: there are no jump operators, $\mathcal L=-i[H,\cdot\,]$, and $\mathcal A=\mathbb C1$. Otherwise $n\ge2$ and $1\le q-1\le\binom n2=\sum_{a=1}^{n-1}(n-a)$. Let $r\in\{1,\dots,n-1\}$ be the largest index with $\sum_{a<r}(n-a)\le q-1$, and put $s=q-1-\sum_{a<r}(n-a)$. Maximality of $r$ gives $0\le s\le n-r$; the upper end $s=n-r$ occurs exactly when row $r$ is full, e.g. $r=n-1$, $s=1$ for $q=1+\binom n2$. Let $P$ consist of all pairs $(a,b)$ with $a<b$ in rows $a<r$, together with the $s$ pairs $(r,b)$ with $b>n-s$. These satisfy $b\ge n-s+1\ge r+1$, so $|P|=q-1$. $P$ is transitive: if $(a,b),(b,c)\in P$, then $b$ is a row of $P$, so $b\le r$, hence $a<r$, and $(a,c)\in P$ because row $a$ is full. Take $L_{ab}=E_{ab}$ for $(a,b)\in P$ and $H$ diagonal. Then $K$ is diagonal, $\mathop{\mathrm{ad}}_KE_{ab}\in\mathbb CE_{ab}$, and $\mathcal A=\mathbb C1+\mathrm{span}\{E_{ab}:(a,b)\in P\}$ has dimension $q$.

- *$q=n^2$.* Take all off-diagonal $E_{ab}$ as jump operators; they generate $M_n$.

- *$q=n^2-kn+q'$ with $q'\in\mathcal D(k)$.* Apply Lemma 20 to a TP-realizing pair for some $B\subseteq M_k$ with $\dim B=q'$, which exists by induction.

$\square$

**Corollary 21.** The rank gaps of $\mathcal D(n)$, i.e. the ranks that by Theorem 17 certify non-Markovianity, are sharp also for trace-preserving channels. A Kraus-rank test cannot detect non-Markovianity of any CPTP channel whose rank lies in $\mathcal D(n)$.

Numerically (`tp_realize.py`), we built the generator of Theorem 19, with random coefficients, for every $q\in\mathcal D(n)$ with $n\le10$ (325 cases). The Choi matrix of $e^{0.3\mathcal L}$ always had rank exactly $q$, and was trace preserving to $10^{-8}$. The smallest retained singular value was $8\times10^{-6}$ (relative), and the largest discarded one $2.5\times10^{-16}$.

## 8. Unital channels, faithful stationary states and transient subspaces

Throughout this section all channels are trace preserving, i.e. $\Phi^*(1)=1$, where $\Phi^*(X)=\sum_iK_i^\dagger XK_i$ is the Hilbert–Schmidt adjoint of $\Phi(\rho)=\sum_iK_i\rho K_i^\dagger$, or $\operatorname{tr}\Phi(\rho)=\operatorname{tr}\rho$ in the Schrödinger picture. *Unital* always means the different condition $\Phi(1)=1$: the maximally mixed state is invariant. For a GKSL generator this reads $\sum_jL_jL_j^\dagger=\sum_jL_j^\dagger L_j$. For channels that are unital, or more generally that have a faithful invariant state, the rank spectrum is the semisimple one.

**Theorem 22 (Faithful invariant states).** Let $\Phi=e^{t\mathcal L}$ be a Markovian quantum channel on $M_n(\mathbb C)$ with a faithful invariant state $\sigma>0$, $\Phi(\sigma)=\sigma$. This includes every unital channel, and every semigroup with a faithful stationary state, such as a thermal (Davies or detailed-balance) generator at finite temperature. Then its algebra $\mathcal A$ is semisimple. Consequently, the Kraus ranks of such channels, and also those of unital Markovian channels, are exactly $$\mathcal D_{\mathrm{ss}}(n)=\Bigl\{\textstyle\sum_ia_i^2:\ \sum_ia_im_i=n,\ a_i,m_i\ge1\Bigr\},$$ the dimensions of unital $*$-subalgebras of $M_n$ (OEIS A215905 [8]).

**Lemma 23.** Let $\Phi(\rho)=\sum_iK_i\rho K_i^\dagger$ be trace preserving ($\sum_iK_i^\dagger K_i=1$) with a faithful invariant state $\sigma>0$ ($\sum_iK_i\sigma K_i^\dagger=\sigma$). For unital $\Phi$ take $\sigma=1/n$. If $W\subseteq\mathbb C^n$ is invariant under every $K_i$, then so is $W^\perp$.

*Proof.* Let $P$ be the orthogonal projection onto $W$ and $Q=1-P$ (here $Q$ is a projection, not the quotient space of Lemma 1). Invariance means $QK_iP=0$, i.e. $QK_i=QK_iQ$, and hence $K_i^\dagger Q=QK_i^\dagger Q$. Therefore $$\sum_i(PK_iQ)^\dagger(PK_iQ)=\sum_iQK_i^\dagger K_iQ-\sum_iQK_i^\dagger QK_iQ=Q-\sum_iK_i^\dagger QK_i=Q-\Phi^*(Q),$$ where the middle step uses $\sum_iK_i^\dagger K_i=1$ and $QK_i^\dagger QK_iQ=K_i^\dagger QK_i$ (both from $QK_i=QK_iQ$). Pairing with $\sigma$, and using $\operatorname{tr}(\sigma\Phi^*(Q))=\operatorname{tr}(\Phi(\sigma)Q)=\operatorname{tr}(\sigma Q)$, gives $$\sum_i\operatorname{tr}\bigl(PK_iQ\,\sigma\,(PK_iQ)^\dagger\bigr)=\operatorname{tr}(\sigma Q)-\operatorname{tr}(\sigma\Phi^*(Q))=0.$$ The right-hand side vanishes for every channel fixing $\sigma$; this is exactly what forces the left-hand side to vanish. Each term on the left is $\ge0$, so each is $0$, and since $\sigma>0$ this gives $PK_iQ=0$ (Lean: `Unital.invariant_compl_of_faithful`; the unital case $\sigma=1/n$ is `Unital.invariant_compl`). $\square$

*Proof of Theorem 22.* Let $S=e^{tK}\mathcal A$ be the Kraus space and $J$ the radical of $\mathcal A$. Since $\mathop{\mathrm{ad}}_K\mathcal A\subseteq\mathcal A$ (Theorem 17), each $\mathrm{Ad}(e^{sK})$ is an automorphism of $\mathcal A$ and preserves $J$. Hence $W=J\mathbb C^n$ satisfies $e^{tK}W=W$ and $\mathcal AW\subseteq W$, so $W$ is invariant under $S$. By Lemma 23, $W^\perp$ is invariant under $S$ as well. Since $e^{tK}\in S$ is invertible, $W^\perp$ is also invariant under $\mathcal A=e^{-tK}S$. Now $J$ maps $\mathbb C^n$ into $W$ and preserves $W^\perp$, so $JW^\perp=0$. Therefore $W=JW=J^2\mathbb C^n$. Since $J$ is nilpotent, this forces $W=0$, i.e. $J=0$. A semisimple unital subalgebra of $M_n$ is $\bigoplus_iM_{a_i}$ acting on $\bigoplus_i\mathbb C^{a_i}\otimes\mathbb C^{m_i}$, so $\dim\mathcal A\in\mathcal D_{\mathrm{ss}}(n)$.

Conversely, let $\mathcal A=\bigoplus_iM_{a_i}\otimes1_{m_i}$ (a $*$-algebra), and take as jump operators a Hermitian basis of $\mathcal A$, with $H=0$. The channel is unital because the jump operators are Hermitian. Moreover $K=-\frac12\sum L_j^2\in\mathcal A$, and the generated algebra is $\mathcal A$. $\square$

**Corollary 24.** $\mathcal D_{\mathrm{ss}}(2)=\{1,2,4\}$, $\mathcal D_{\mathrm{ss}}(3)=\{1,2,3,5,9\}$ and $\mathcal D_{\mathrm{ss}}(4)=\{1,2,3,4,5,6,8,10,16\}$. In particular, a unital qutrit channel of Kraus rank $4,6,7$ or $8$ is not Markovian. In general the largest proper element of $\mathcal D_{\mathrm{ss}}(n)$ is $(n-1)^2+1$, so a unital channel with Kraus rank in $\bigl((n-1)^2+1,\,n^2\bigr)$ is never Markovian. For general channels the corresponding gap is only the open interval $(n^2-n+1,\,n^2)$.

*Proof.* The three sets are enumerated directly from the definition. For the largest proper element: if some $a_i=n$, the algebra is $M_n$. Otherwise either some $a_i=n-1$, which forces the remaining blocks to give $\sum a_im_i=1$, hence $\sum a_i^2=(n-1)^2+1$; or every $a_i\le n-2$, and then $\sum a_i^2\le(n-2)\sum a_im_i=n^2-2n<(n-1)^2+1$. $\square$

The argument does not need trace preservation. It only needs faithful Perron eigenvectors on both sides, which matters for polarization optics, where passive media absorb.

**Proposition 25 (Non-trace-preserving maps).** Let $\Phi=e^{t\mathcal L}$ with $\mathcal L(X)=KX+XK^\dagger+\sum_\ell F_\ell XF_\ell^\dagger$ ($K$ arbitrary), and let $\lambda$ be its spectral radius. Suppose $\Phi(\sigma)=\lambda\sigma$ and $\Phi^*(\tau)=\lambda\tau$ for some $\sigma,\tau>0$. Then $\mathcal A$ is semisimple and $\dim\mathcal A\in\mathcal D_{\mathrm{ss}}(n)$.

*Proof.* The map $\Psi(X)=\lambda^{-1}\tau^{1/2}\Phi(\tau^{-1/2}X\tau^{-1/2})\tau^{1/2}$ satisfies $\Psi^*(1)=1$ and fixes $\tau^{1/2}\sigma\tau^{1/2}>0$. Its Kraus space is $\tau^{1/2}S\tau^{-1/2}$, i.e. $\tau^{1/2}e^{tK}\tau^{-1/2}\cdot\tau^{1/2}\mathcal A\tau^{-1/2}$. The proof of Theorem 22, applied to $\Psi$ and the similar algebra $\tau^{1/2}\mathcal A\tau^{-1/2}$, shows that the latter, hence $\mathcal A$, is semisimple. $\square$

**Corollary 26 (Homogeneous polarizing media).** Let $n=2$, and let $\Phi=e^{\mathcal L}$ with $\mathcal L$ as in Proposition 25, acting on $2\times2$ polarization (coherency) matrices; for instance, $\Phi$ may be the map of a homogeneous medium whose differential Mueller matrix has the form (1). Its Kraus rank is the rank of the Choi matrix of $\Phi$, i.e. the rank of Cloude’s coherency matrix of the Mueller matrix $M$ of $\Phi$ [9]. If the dominant eigen-Stokes vectors of $M$ and of $M^{\mathsf T}$ are both partially polarized (degree of polarization $<1$), then this rank is $1$, $2$ or $4$. Equivalently, such a medium of Cloude rank $3$ has a fully polarized dominant eigenpolarization, either for $M$ or for the adjoint map $M^{\mathsf T}$.

*Proof.* For $n=2$, a positive semidefinite $2\times2$ matrix is faithful iff its Stokes vector has degree of polarization $<1$. So the hypothesis is that of Proposition 25, which gives $\dim\mathcal A\in\mathcal D_{\mathrm{ss}}(2)=\{1,2,4\}$. $\square$

Every Markovian channel has a part on which it is faithful. The argument localizes there.

**Theorem 27 (Recurrent block).** Let $\Phi=e^{t\mathcal L}$ be Markovian, and let $R$ be the support of an invariant state of maximal rank. Then $\mathcal AR\subseteq R$, and the restriction $\mathcal A|_R\subseteq\operatorname{End}R$ is semisimple. In a basis adapted to $R\oplus R^\perp$, $$\mathcal A\subseteq\begin{pmatrix}\mathcal A|_R&*\\0&*\end{pmatrix},\qquad \dim\mathcal A|_R\in\mathcal D_{\mathrm{ss}}(\dim R).$$

*Proof.* If $\Phi(\sigma)=\sigma$, then $K_i\sigma K_i^\dagger\le\sigma$ for every Kraus operator, so $K_iR\subseteq R$. Hence $S R\subseteq R$, and also $\mathcal AR=e^{-tK}SR\subseteq R$. The compressions $K_i|_R$ form a trace-preserving channel on $\operatorname{End}R$, because $\sum PK_i^\dagger K_iP=P$, and $\sigma$ is a faithful invariant state for it. Its Kraus space is $X\,\mathcal A|_R$ with $X=e^{tK}|_R$ invertible, and $X\mathcal A|_RX^{-1}=\mathcal A|_R$ because $e^{tK}\mathcal Ae^{-tK}=\mathcal A$. The proof of Theorem 22 applies verbatim on $R$. $\square$

**Proposition 28 (The recurrent subspace is a socle).** Let $\mathcal B$ be the unital algebra generated by the Kraus space $S=e^{tK}\mathcal A$. Then $R$ is the socle of $\mathbb C^n$ as a $\mathcal B$-module, i.e. the sum of all minimal $\mathcal B$-invariant subspaces. Moreover, $R$ is a semisimple $\mathcal B$-module whose decomposition into simple submodules can be taken orthogonal.

*Proof.* Let $W$ be a minimal $\mathcal B$-invariant subspace. Then $\Phi$ maps states supported on $W$ to states supported on $W$, so it has an invariant state $\rho$ there. Its support is invariant under every Kraus operator, hence under their span $S$ (as in the proof of Theorem 27), hence under the algebra $\mathcal B$ that $S$ generates, so it equals $W$ by minimality. It lies in $R$: if $\sigma$ is an invariant state of maximal rank with support $R$, then $\tfrac12(\rho+\sigma)$ is an invariant state with support $\operatorname{supp}\rho+R$, so maximality of the rank forces $\operatorname{supp}\rho\subseteq R$. Hence every minimal $\mathcal B$-invariant subspace lies in $R$. Conversely, Lemma 23 applied on $R$ shows that every $\mathcal B$-submodule of $R$ has a $\mathcal B$-invariant orthogonal complement in $R$. So $R$ is a semisimple module, hence the sum of minimal $\mathcal B$-invariant subspaces, which gives the socle statement. $\square$

In the language of Baumgartner and Narnhofer [10], the minimal $\mathcal B$-invariant subspaces are the minimal enclosures, and Proposition 28 recovers the decomposition of the recurrent part into them. What is new here is the algebraic conclusion of Theorem 27: the generator algebra $\mathcal A$ itself, which is in general much smaller than $\mathcal B$, restricts to a semisimple algebra on $R$.

**Corollary 29 (Kraus rank certifies a transient subspace).** If a Markovian channel on $M_n$ has Kraus rank outside $\mathcal D_{\mathrm{ss}}(n)$ (for instance $3$ for $n=2$, or $4,6,7,8$ for $n=3$), then every invariant state is singular. So the channel has a nonzero transient subspace, from which population is irreversibly drained. More quantitatively, if $\dim R=r$, then $\mathcal A$ is contained in the parabolic algebra of $R$, with a semisimple corner of dimension in $\mathcal D_{\mathrm{ss}}(r)$.

*Proof.* If some invariant state were faithful, Theorem 22 would give a rank in $\mathcal D_{\mathrm{ss}}(n)$. The quantitative statement is Theorem 27. $\square$

**Example 30 (Leakage into a dephasing qubit).** Take a qutrit $\{|0\rangle,|1\rangle,|2\rangle\}$, for instance a transmon whose third level is a leakage level. Let the leakage level decay into $|0\rangle$ (jump $\sqrt\gamma\,E_{02}$), let the computational qubit dephase (jump $\sqrt\kappa\,\mathrm{diag}(1,-1,0)$), and take $H=\omega\,E_{11}$. The algebra is $\mathcal A=\mathrm{span}\{E_{00},E_{11},E_{22},E_{02}\}$, of dimension $4$, so the Kraus rank is $4\notin\mathcal D_{\mathrm{ss}}(3)=\{1,2,3,5,9\}$. Corollary 29 therefore certifies, from the rank alone, that the channel has no faithful invariant state. Indeed the stationary states are the mixtures of $|0\rangle\langle0|$ and $|1\rangle\langle1|$, the recurrent subspace is $R=\mathrm{span}(|0\rangle,|1\rangle)$, and the leakage level is transient. On $R$ the algebra restricts to the diagonal algebra of dimension $2\in\mathcal D_{\mathrm{ss}}(2)$, the semisimple corner of Theorem 27. (Checked numerically for $\gamma=1$, $\kappa=0.5$, $\omega=0.3$: the Choi rank is $4$, and the stationary space is spanned by $|0\rangle\langle0|$ and $|1\rangle\langle1|$.) In practice, a process-tomography estimate of rank $4$ for a qutrit idle channel, together with a Markovianity check, flags leakage without identifying the leakage level beforehand.

For unital qubit channels of rank $3$ this is consistent with the indivisibility result of Wolf and Cirac [7]. Numerically, every $u\in\mathcal D_{\mathrm{ss}}(n)$ with $n\le7$ was realized by a unital channel (`unital_test.py`). In addition, $4000$ random unital generators ($1000$ for each $n=2,\dots,5$) with non-normal jump operators (matrix units weighted by a random circulation, in a random basis, with random Hamiltonians) produced only ranks in $\mathcal D_{\mathrm{ss}}(n)$; $12$ samples ($2$ for $n=4$, $10$ for $n=5$) were set aside because the numerical Choi rank of $e^{0.7\mathcal L}$ disagreed with the computed $\dim\mathcal A$. This is a floating-point effect, not a counterexample. Directions of $\mathcal A$ that are reached only through long products of jump operators enter the Choi matrix with small weights (roughly of order $(t\|L\|)^m/m!$ for products of length $m$). In these samples this produces a gradually decaying tail of singular values between about $10^{-6}$ and $10^{-13}$ (relative to the largest), with no gap at the rank threshold. The numerical Choi rank then depends on the cutoff: it changes by $4$ to $17$ between the cutoffs $10^{-6}$ and $10^{-12}$. The algebraic dimension $\dim\mathcal A$, computed directly from the generators, lies in $\mathcal D_{\mathrm{ss}}(n)$ in all $12$ cases. In $400$ random Markovian channels with block-triangular or nilpotent jump patterns in random bases, `recurrent_test.py` confirmed Theorem 27: $\mathcal A$ preserved $R$ and $\mathcal A|_R$ had a nondegenerate trace form in every case, while $\mathcal A$ itself was not semisimple in $66$ of them. Here $R$ was computed from the spectral projection of $\Phi$ onto the eigenvalue $1$.

| rank $q$ | $n=3$: observed $\dim R$ | $n=4$: observed $\dim R$ |
|---------:|:-------------------------|:-------------------------|
|        2 | 2, 3                     | 3, 4                     |
|        3 | 1, 2, 3                  | 2, 3, 4                  |
|        4 | 1, 2                     | 1, 2, 3, 4               |
|        5 | 1, 2, 3                  | 1, 2, 3, 4               |
|        6 | 1                        | 1, 2, 3, 4               |
|        7 | 1, 2                     | 1, 2, 3                  |
|        8 | –                        | 1, 2, 3, 4               |
|        9 | 3                        | 1, 2, 3                  |
|       10 |                          | 1, 2, 4                  |
|       11 |                          | 1, 2                     |
|       12 |                          | 2                        |
|       13 |                          | 1, 3                     |
|       16 |                          | 4                        |

**Table 2.** Joint spectrum (Kraus rank, dimension of the recurrent subspace), sampled from $4000$ ($n=3$) and $6000$ ($n=4$) random structured generators (`joint_sample.py`). These are *observed* pairs, a lower bound for the true joint spectrum. A missing pair may simply not have been hit by the sampling distribution; it is impossible only where Theorem 27 rules it out. Every entry obeys Theorem 27: $r=n$ only for $q\in\mathcal D_{\mathrm{ss}}(n)$, and $q\le n^2-r(n-r)$ for $r<n$, because then $\mathcal A$ lies in the stabilizer of the $r$-dimensional subspace $R$. For $n=4$ the sampling missed at least the pair $(2,2)$, which is realized by the single jump $E_{12}+E_{34}$ with $H=0$ (then $\mathcal A=\mathrm{span}\{1,E_{12}+E_{34}\}$ and $R=\mathrm{span}(e_1,e_3)$).

## 9. Formal verification

The Lean 4/Mathlib project `KrausLean` uses no `sorry` and no `native_decide`, and relies only on the standard axioms. It contains:

- Burnside’s theorem (`Burnside.lean`, following the argument of Lomonosov and Rosenthal [6]), which to our knowledge is not yet in Mathlib;

- the stabilizer dimension $n^2-j(n-j)$ and Agore’s bound (`FullRank.lean`);

- Theorem 6 in full (`SecondGap.lean`);

- Theorem 7 (`Construction.lean`);

- the arithmetic cores of Lemma 8 and Theorems 9 and 10 and of the last step of the proof of Theorem 11 (`SubalgExt/Arith.lean`: `flag_window`, from $n\ge(k+1)^2$ and $n^2<\sum n_i^2+2kn$ some factor has dimension $\ge n-k$; `window_kappa`, $m^2\le(m-k)n$ for $k<m\le2k$; `collapse_count`; `low_region`). The algebraic inputs of the flag bound (composition series) are not yet formalized;

- the linear-algebra half of Theorem 9, over an arbitrary field (`SubalgExt/Collapse.lean`): for every $N'$ the space $A^*(N')$ is a unital subalgebra of the stated dimension (`finrank_collapseAlg`); given an idempotent $e$ with $eAe=\operatorname{End}(eV)$, in block form $V=eV\times(1-e)V$, the Peirce description of $eA(1-e)$ and $(1-e)Ae$ holds and $A=A^*(N)$, $\dim A=N^2+Nc_1+Nc_2+\dim A_W$ (`eq_collapseAlg`, `finrank_eq`); and if moreover $eA(1-e)\cdot(1-e)Ae=0$, then $W_1\subseteq W_0$, $c\le\kappa$ and the conclusion of Theorem 9 follows (`collapse`). The existence of the idempotent (Wedderburn–Malcev, idempotent lifting) and the passage from an abstract $V$ to block form are not formalized;

- the subdirect dichotomy of Lemma 1(2) (`Subdirect.lean`);

- the commutator-invariance step of the trace-preserving construction, Lemma 20 (`TPLift.lean`), and the identity $\mathcal F(n)=\mathcal D(n)$ of Theorem 18 for $n\le13$ (`SpectrumBits.tp_eq_upper`);

- Lemma 23, for unital channels and for channels with a faithful invariant state (`Unital.lean`), and the radical-vanishing step in the proof of Theorem 22: a nilpotent family of operators whose joint image has an invariant complement is zero (`Radical.eq_zero_of_compl`). These are assembled, including the existence of the orthogonal projection, into `SemisimpleCore.radical_eq_zero_of_structure`. That theorem shows that $J=0$ whenever the channel is trace preserving with a faithful invariant state, the Kraus operators lie in $X\mathcal A$ with $X$ invertible and $X\mathcal A\subseteq\mathrm{span}\{K_i\}$, and $J\subseteq\mathcal A$ is a nilpotent left ideal stable under $\mathrm{Ad}\,X$. These hypotheses are exactly the inputs from Theorem 17 and the standard properties of the radical;

- the polynomial inequality in the inductive step of Lemma 12 (`PrefixIneq.lean`);

- agreement of a first version of the two recursions for $n\le13$, kernel-checked (`SpectrumBits.lean`).

The remaining parts of Lemma 1 (module structure, composition factors) and the refined recursion used for $14\le n\le56$ are not yet formalized.

## 10. Open problems

1.  A purely analytic or combinatorial proof of Theorem 11, without computer assistance, for example by a uniform treatment of the cases $9\le n\le399$.

2.  Non-closed fields. Theorem 7 holds over any field, but the upper bounds use algebraic closure (Burnside, the structure of $A/J$). Over $\mathbb R$, division algebras and $M_n(\mathbb C)$-blocks change the picture.

3.  A complete Lean formalization of the present proof, including the finite verification. The collapse theorem now reduces in Lean to the existence of an idempotent $e$ of rank $N$ with $eAe=\operatorname{End}(eV)$ and $eA(1-e)Ae=0$, which needs the Jacobson radical and idempotent lifting; the flag bound needs composition series; and the finite verification for $14\le n\le56$ and $9\le n\le399$ would need certified computation.

4.  The joint spectrum: which pairs (Kraus rank, dimension of the recurrent subspace) occur for Markovian channels? Theorem 27 gives necessary conditions, and Table 2 gives sampled data for $n\le4$. The slice $r=n$ is $\mathcal D_{\mathrm{ss}}(n)$, and the union over all $r$ is $\mathcal D(n)$.

**Code and data.** The supplementary archive `subalgebra_dims_supplement.zip`, deposited on Zenodo together with this paper ([doi:10.5281/zenodo.25140396](https://doi.org/10.5281/zenodo.25140396)), contains the LaTeX source, the programs below with their stored outputs, and the Lean project; its README files give the exact commands. `spectrum_big6.py`, with the helpers `spectrum_big.py` and `spectrum_big3.py`: the upper recursion and the constructions (Theorem 5). `verify.cpp`: an independent C++ reimplementation of Theorem 5 and of $P(n)$ for $n\le399$. `closure_check.py`: $P(n)$ for $n\le2000$. `definitions_check.py`: an implementation of Definitions 2 and 4 written directly from the text, which agrees with the two programs above for $n\le22$. `analytic400.py`: the numerical values in Lemma 12 and Proposition 13. `closedform.py`: the sequence $|\mathcal D(n)|$ and $f(n)/n^{3/2}$. `tp_realize.py`: the numerical check of Theorem 19. `unital_spectrum.py`, `unital_test.py`, `recurrent_test.py`, `joint_sample.py`: Theorems 22 and 27 and Table 2. `collapse_test.py`: a numerical check of the collapse construction. The Lean project contains the libraries `KrausLean` and `SubalgExt`. The randomized scripts use fixed seeds (`numpy.random.default_rng`: $1$ in `tp_realize.py`, $7$ in `unital_test.py`, $3$ in `recurrent_test.py`, $0$ in `joint_sample.py` and `collapse_test.py`). Numerical ranks are relative singular-value ranks with threshold $10^{-9}$ for Choi matrices and $10^{-8}$ for spans of matrices; samples whose singular values fall in an ambiguous range are discarded and counted, as stated in the text.

**Acknowledgments.** The author used Claude (Anthropic), a large language model, extensively in this work: to develop and check proofs, to write and run the computations and the Lean formalization, and to draft the manuscript. The author has read the paper, checked the cited sources, and run the Lean formalization and confirmed that it builds. The hand-written proofs have not yet been fully verified by a human reader; the parts checked in Lean are listed in Section 9. The author takes full responsibility for the content.

## References

1. A. L. Agore, “The maximal dimension of unital subalgebras of the matrix algebra,” Forum Math. **29** (2017), 1–5; arXiv:1403.0773.

2. M. Iovanov and A. Sistko, “Maximal subalgebras of finite-dimensional algebras,” arXiv:1705.00762.

3. J. Eggers, R. Evans and M. Van Veen, “Classification of certain types of maximal matrix subalgebras,” arXiv:1704.02437.

4. P. Heikoop and P. Ó Catháin, “Dimensions of semi-simple matrix algebras,” Pi Mu Epsilon J. **15** (2019), 31–38; arXiv:1905.03878.

5. P. T. Heikoop, *Dimensions of Matrix Subalgebras*, B.S. thesis, Worcester Polytechnic Institute (2019).

6. V. Lomonosov and P. Rosenthal, “The simplest proof of Burnside’s theorem on matrix algebras,” Linear Algebra Appl. **383** (2004), 45–47; doi:10.1016/j.laa.2003.08.012.

7. M. M. Wolf and J. I. Cirac, “Dividing quantum channels,” Commun. Math. Phys. **279**, 147 (2008).

8. OEIS Foundation Inc., *The On-Line Encyclopedia of Integer Sequences*, sequence A215905, “Triangle read by rows in which row $n$ contains the possible dimensions of unital $*$-subalgebras of the $n\times n$ complex matrices,” <https://oeis.org/A215905>, accessed December 2026.

9. S. R. Cloude, “Group theory and polarisation algebra,” Optik **75** (1986), 26–36.

10. B. Baumgartner and H. Narnhofer, “The structures of state space concerning quantum dynamical semigroups,” Rev. Math. Phys. **24**(2) (2012), 1250001; doi:10.1142/S0129055X12500018; arXiv:1101.3914.

11. E. Swartz and N. J. Werner, “On the number of reachable pairs in a digraph,” Australas. J. Combin. **77** (2020), 184–223; arXiv:1709.05390.
