# Keyed Watermarks in Quantum Noise: Undetectable under LPN, Unforgeable without Quantum Memory

- Author: Lola Rosa Martinez
- Published: 13 December 2026, preprint on Zenodo, 9 pages
- DOI: https://doi.org/10.5281/zenodo.25167255
- PDF (the version of record): https://lola.art/papers/keyed-watermarks-quantum-noise.pdf
- Web page: https://lola.art/papers/keyed-watermarks-quantum-noise/
- Topics: Quantum information, Quantum cloud, Cryptography
- License: CC BY 4.0

In one line: A secret signature a provider can hide in its quantum processor's noise. It is invisible without the key, and it can't be forged by anyone without a quantum memory.

Cite as: Martinez, Lola Rosa (2026). Keyed Watermarks in Quantum Noise: Undetectable under LPN, Unforgeable without Quantum Memory. Zenodo. https://doi.org/10.5281/zenodo.25167255

This is the full text, converted from the LaTeX source. Formulas are LaTeX between dollar signs.

## Abstract

Cloud users cannot see which quantum processor ran their job, and existing noise fingerprints can be learned and therefore imitated. We propose a keyed watermark that a provider embeds in the twirled noise of its own device, entirely in software, by injecting Pauli errors drawn from Learning-Parity-with-Noise (LPN) samples during Pauli twirling. A key holder verifies the mark with three ancilla-free Pauli-fidelity estimates per watermarked layer. The mark has five properties. (i) It costs the same fidelity as adding depolarizing noise of the same strength. (ii) Under the quantum hardness of LPN, no efficient algorithm can tell a watermarked device from an unmarked one, even with unlimited entanglement. (iii) A forger without the key passes each layer with probability at most about $1/(1+\beta L)$ in the limit of tight verification windows, where $\beta$ is the LPN bias and $L$ the device’s fidelity at the secret Pauli, and this bound multiplies across independently keyed layers. A forger with $k$ ancilla qubits must, in addition, use $2^{\Omega(n-k)}$ channel queries before its view depends on the key. (iv) Conversely, a forger with an $n$-qubit quantum memory forges the mark by recording Bell samples and replaying them. Unforgeability is therefore governed exactly by quantum memory. (v) Replay is traceable: with per-customer keys, a replayed forgery identifies the leaking customers, and a device built without an innocent customer’s sessions frames them only with probability exponentially small in the number of marked layers. In Pauli-frame simulations on $20$ to $60$ qubits, the genuine device passed in every trial and a depolarized control in none, the best key-less forgery we found passed half the time, record-and-replay succeeded in every trial, and replayed forgeries were traced to their sources in every trial. The combinatorial core of the soundness proof is machine-checked in Lean 4.

## 1. Introduction

Quantum computers are increasingly reached through cloud services, and a user cannot directly see which device executed a circuit. Existing proposals verify provenance by *fingerprinting*, comparing observed noise statistics with a device profile [3, 4], or by quantum physical unclonable functions [5, 6]. Their security is heuristic. A natural noise fingerprint is a property of the device that anyone with access can learn, and a learned fingerprint can be reproduced on other hardware.

We ask for a stronger primitive: a *keyed* watermark that the provider plants deliberately. It should be cheap to verify with the key, invisible without it, and impossible to transplant onto other hardware. Our construction comes from a companion paper on certifying Markovian Pauli noise [1]. There we showed that a Pauli channel with a single hidden eigenvalue spike, built from LPN samples, cannot be distinguished efficiently from a depolarized channel. We also showed that without quantum memory it cannot even be distinguished statistically from few uses. Here we turn that obstruction into a tool.

**Results.** Theorem 2 gives completeness and cost, Theorem 3 undetectability, Theorems 4 and 5 unforgeability against key-less and memory-bounded forgers, Theorem 6 tightness, and Proposition 7 shows that replayed marks reveal, and cannot frame, the customers they came from. Section 6 reports simulations. The Lean formalization covers the counting argument behind Theorem 4 for arbitrary forged channels, for secrets uniform on any coset invariant under the public check direction, and its amplification over layers.

**Notation.** A Pauli label is $a=(x,z)\in\mathbb F_2^{2n}$ with $x,z\in\mathbb F_2^n$, and $P_a=\bigotimes_jX^{x_j}Z^{z_j}$ is the corresponding Pauli operator (up to phase). Labels carry the symplectic form $\langle a,b\rangle=x\cdot z'+z\cdot x'\pmod2$ for $b=(x',z')$, so $P_a$ and $P_b$ anticommute iff $\langle a,b\rangle=1$, and $\chi_b(a)=(-1)^{\langle a,b\rangle}$. Sums of labels are taken in $\mathbb F_2^{2n}$, so $P_{a+b}\propto P_aP_b$. Let $J(x,z)=(z,x)$; then $\langle a,J(u)\rangle=a\cdot u$ for all $a,u\in\mathbb F_2^{2n}$, where $\cdot$ is the standard dot product. A Pauli channel has error law $q$ and eigenvalues (Pauli fidelities) $\lambda_b=\sum_aq_a\chi_b(a)$. For an arbitrary channel $F$, the fidelities $2^{-n}\operatorname{tr}[P_bF(P_b)]$ are those of its Pauli twirl, and all statements below apply to the twirl. Write $N=4^n$.

## 2. The scheme

Fix the number of qubits $n$, a strength $\theta\in(0,1)$, an LPN noise rate $\tau\in(0,\frac12)$ with bias $\beta=1-2\tau$, and a public weight-one Pauli $c$.

**Definition 1 (Watermark).** **KeyGen.** For each of $K$ marked layers, draw an LPN secret $s_i\in\mathbb F_2^{2n-1}$ and set $b^\ast_i=J(s_i,1)$. The public Pauli is $c=J(v,0)$ for a fixed $v\in\mathbb F_2^{2n-1}$, so $c$ never equals a secret. The secrets range over the coset $S=\{J(s,1):s\in\mathbb F_2^{2n-1}\}$, and $S+c=S$ because $J$ is linear: $J(s,1)+J(v,0)=J(s+v,1)$. **Embed.** In layer $i$, with probability $\theta$ insert the Pauli $P_a$ with $a=(a',a'\!\cdot s_i+e)$ read as a label, where $a'$ is uniform and $e\sim\mathrm{Bern}(\tau)$; otherwise insert nothing. This implements $$W_i=(1-\theta)\,\mathrm{id}+\theta\,\Lambda_{b_i^\ast},\qquad \lambda_b(\Lambda_{b^\ast})=\beta\,[b=b^\ast]\ (b\ne0),$$ and it fits into the random Pauli insertions that Pauli twirling already performs. **Verify.** With key $b^\ast_i$, estimate the layer’s Pauli fidelities at $c$, $b_i^\ast$ and $b_i^\ast+c$ by preparing an eigenstate of each Pauli, running the layer, and measuring the same Pauli. Accept iff, for every layer, all three are within $w$ of the genuine values $z_i=\lambda^{\rm dev}_c(1-\theta)$, $y_i=\lambda^{\rm dev}_{b^\ast_i}(1-\theta+\theta\beta)$ and $x_i=\lambda^{\rm dev}_{b^\ast_i+c}(1-\theta)$. These are the expected twirled fidelities of the marked layer $\Phi_{\rm dev}\circ W_i$, since the device is twirled and Pauli fidelities multiply under composition of Pauli channels.

The control against which the mark should be invisible is the same device with plain depolarizing noise of the same strength, $\mathrm{Dep}_{1-\theta}=(1-\theta)\mathrm{id}+\theta\mathcal D$.

![Figure 1](https://lola.art/papers/keyed-watermarks-quantum-noise/fig-1.webp)

**Figure 1.** The scheme. Only the verifier holds the keys $b_i^\ast$; everything else is public. Embedding changes a single Pauli fidelity of each layer: the spike at $b_i^\ast$ (bottom, for $W_i$ alone; the device multiplies every value by its own fidelity). Verify checks the spike against the two neighbours $c$ and $b_i^\ast+c$, which stay at the control’s value $1-\theta$.

Figure 1 summarizes the scheme.

**Theorem 2 (Completeness and cost).** The genuine device passes all $K$ layers with probability at least $1-\delta$ using $O(w^{-2}\log(3K/\delta))$ ancilla-free shots per fidelity. The mark reduces each layer’s process fidelity by $\theta(1-(1+\beta)/N)$, within $\theta\beta/N$ of the cost of $\mathrm{Dep}_{1-\theta}$, and every Pauli fidelity of the marked layer except the one at $b_i^\ast$ coincides with the control’s.

*Proof.* Each shot returns $\pm1$ with mean equal to the fidelity; apply Hoeffding’s inequality and a union bound over $3K$ estimates. The error law of $W_i$ puts mass $1-\theta+\theta(1+\beta)/N$ on the identity, against $1-\theta+\theta/N$ for $\mathrm{Dep}_{1-\theta}$. Their eigenvalues differ only at $b^\ast_i$. $\square$

## 3. Undetectability

**Theorem 3 (Undetectable under LPN).** Suppose decision $\mathrm{LPN}_{2n-1,\tau}$ is hard for quantum polynomial-time algorithms. Then no such algorithm, given arbitrary (entangled, adaptive, concatenated) access to the device, distinguishes the marked layers $\{\Phi_{\rm dev}\circ W_i\}$ from the control layers $\{\Phi_{\rm dev}\circ\mathrm{Dep}_{1-\theta}\}$ with non-negligible advantage.

*Proof.* By a hybrid argument it suffices to treat one layer. Given samples from either the LPN or the uniform distribution, answer each use of the layer as follows: with probability $1-\theta$ do nothing; otherwise apply $P_a$ for the next sample $a$; then run the device. A Pauli channel is exactly a random Pauli, so this simulates $\Phi_{\rm dev}\circ W$ on LPN samples and $\Phi_{\rm dev}\circ\mathrm{Dep}_{1-\theta}$ on uniform ones [1, Thm. 11]. $\square$

Consequently, no benchmark that probes a fixed polynomial set $B$ of Pauli fidelities can see the mark except with probability $|B|/2^{2n-1}$, by Theorem 2.

## 4. Unforgeability

A *forger* gets some access to the marked device and then outputs a channel $F_i$ for each layer. The verifier runs Verify on the $F_i$. Here $F_i$ is whatever channel the forger’s output implements on layer $i$: it may be any CPTP map, built from any hardware. Relaying the verifier’s queries back to the genuine device is out of scope, as for every fingerprint and PUF scheme.

**Theorem 4 (Key-less forgers).** Let $F$ be any channel chosen independently of the secret $b^\ast$, where $b^\ast$ is uniform on a coset $S$ with $S+c=S$. Put $t=\theta\beta L-\eta-2w$, where $L\le\min_{b\in S}\lambda^{\rm dev}_{b}$ and $\eta\ge|\lambda^{\rm dev}_{b}-\lambda^{\rm dev}_{b+c}|$ for all $b$ (so $\eta\ge0$). Then $$\Pr_{b^\ast}[F\text{ passes}]\ \le\ \frac{1-z+w}{(1-z+w)+t}\ \approx\ \frac{1}{1+\beta L}\quad(w,\eta\ll\theta\beta L,\ 1-\lambda^{\rm dev}_c\ll\theta),$$ and with $K$ independent secrets the probability of passing every layer is at most the $K$-th power.

*Proof.* Write $D(b)=\lambda_b(F)-\lambda_{b+c}(F)$. Passing requires $\lambda_{b^\ast}(F)\ge y-w$, $\lambda_{b^\ast+c}(F)\le x+w$ and $\lambda_c(F)\ge z-w$. Since $y-x=(1-\theta)(\lambda^{\rm dev}_{b^\ast}-\lambda^{\rm dev}_{b^\ast+c})+\theta\beta\lambda^{\rm dev}_{b^\ast}\ge-(1-\theta)\eta+\theta\beta L\ge\theta\beta L-\eta$, the event that $F$ passes is contained in the event that $D(b^\ast)\ge y-x-2w\ge t$ and $\lambda_c(F)\ge z-w$; in particular, on this event $1-\lambda_c(F)\le1-z+w$. (If $\lambda_c(F)<z-w$, then $F$ fails for every secret.) Three facts are machine-checked for an arbitrary error law $q$. First, $\sum_{b\in S}D(b)=0$ because $S$ is invariant under $b\mapsto b+c$ (`shift_sum_zero_set`). Second, $|D(b)|\le1-\lambda_c(F)\le1-z+w$, since $D(b)=\sum_aq_a\chi_b(a)(1-\chi_c(a))$ (`diff_bound`). Third, a mean-zero function bounded below by $-A$ exceeds $t$ on at most an $A/(A+t)$ fraction of points (`null_forger_bound_set`). For independent secrets the passing set is a product (`amplify`). $\square$

The bound is nearly tight. The *flip trick* outputs the mixture of the identity (weight $1-\theta+\theta\beta/2$), $P_{a_0}$ with $a_0$ anticommuting with $c$ (weight $\theta\beta/2$), and complete depolarization (weight $\theta(1-\beta)$), composed with the device. It matches all three target fidelities whenever $\chi_{b^\ast}(a_0)=+1$, so it passes with probability $\frac12$, against the bound $1/(1+\beta L)\approx0.57$ for $\beta=0.8$ and $L\approx0.92$.

**Theorem 5 (Memory-bounded forgers).** Let $\theta\beta\le\frac12$, and let $T$ count the forger’s channel queries. Its probability of passing all $K$ layers is at most $\bigl(\frac{1-z+w}{1-z+w+t}\bigr)^{K}+\mathrm{TV}$, where $\mathrm{TV}$ depends on the threat model:

- (a) $k$ ancilla qubits, adaptive, no concatenation: $\displaystyle\mathrm{TV}\le2\sqrt{\frac{2(\theta\beta)^2\,T\,2^{n+k}}{4^n-1}}+\frac{\theta\beta T}{4^n-1}$, which is small unless $T=\Omega(2^{n-k}/(\theta\beta)^2)$.

- (b) $k$ ancilla qubits, adaptive, with concatenation: $\mathrm{TV}\le\min\bigl\{\theta\beta T,\ O(\theta\beta T)(2^k/(2^n-1))^{1/3}+e^{-\theta\beta T/3}\bigr\}$, so $T=\Omega(2^{(n-k)/3}/(\theta\beta))$ queries are needed.

- (c) No ancilla, adaptive, with concatenation, $T$ counting measurements: $\mathrm{TV}=O(T(\theta\beta)^2/2^n)$, which is small unless $T=\Omega(2^n/(\theta\beta)^2)$.

The bounds in (a)–(c) are stated for secrets uniform on all nonzero labels. LPN secrets are uniform on the coset $S$, which holds half of all labels, so averages over $S$ are at most twice the averages over all labels. The terms that come from averaging over the secret (the square-root and $\theta\beta T/(4^n-1)$ terms in (a), the $O(\cdot)$ term in (b), and (c)) therefore at most double; the terms $\theta\beta T$ and $e^{-\theta\beta T/3}$ in (b) do not involve that average and are unchanged.

*Proof.* The forger’s output is a description (a circuit, or a device with instructions) that defines a channel $F_i$ for each layer; $F_i$ is a fixed channel once the forger’s transcript and internal randomness are fixed. Compare the transcript under the marked device with the transcript under the control. The control does not depend on the secrets, so under the control the transcript, and hence every $F_i$, is independent of $(b^\ast_1,\dots,b^\ast_K)$, and Theorem 4 bounds the passing probability conditional on any control transcript. Under the marked device the passing probability differs by at most the total variation distance between the two transcript distributions. The total variation distance between the two transcript distributions is bounded by the one-sided likelihood-ratio argument of [1, Thm. 10(a)], with spike $\varepsilon=\theta\beta$ and the device absorbed into the measurement. It rests on the per-round inequality $\sum_a\sum_o\Delta_a(o)^2/q_0(o)\le2^{n+k}$, whose core matrix inequality and pure-state form are machine-checked in [1], and on Jensen’s and Markov’s inequalities. Independent secrets in different layers only multiply the likelihood ratios. Case (b) is the spike-dilution argument of [1, Thm. 10(c)]: $W=(1-\theta)\mathrm{id}+\theta(1-\beta)\mathcal D+\theta\beta\Lambda^{(1)}_{b^\ast}$, so only a fraction $\theta\beta$ of queries reach a spike-one oracle, to which [2, Thm. 5] applies; if no query reaches it, the two transcripts have the same law, which gives the bound $\theta\beta T$. Case (c) is [2, Thm. 4] with spike $\theta\beta$. $\square$

**Theorem 6 (Tightness: record and replay).** A forger with an $n$-qubit quantum memory forges the mark with probability at least $1-\delta$ using $O(Kw^{-2}\log(K/\delta))$ queries. It sends half of $|\Phi^+\rangle^{\otimes n}$ through each layer, Bell-measures to record an exact sample of the layer’s error, and lets $F_i$ apply the recorded errors in turn.

*Proof.* Bell sampling returns i.i.d. samples of the composite error law, so the replayed channel’s empirical fidelities concentrate around the genuine ones. $\square$

Theorems 5 and 6 together say the security parameter is quantum memory. With $k$ ancillas a forger needs about $2^{n-k}/(\theta\beta)^2$ queries without concatenation, and $2^{\Omega(n-k)}$ with it; with $n$ it needs only $O(Kw^{-2}\log(K/\delta))$. The mark is a natural certificate that a counterparty does *not* hold large coherent memory, or conversely a reason to keep the marked register free of idle qubits that could serve as one.

## 5. Tracing replayed marks

Record-and-replay is the one forgery that works, but it leaves fingerprints of its own.

**Keys.** Every secret is drawn independently and uniformly: across the $K$ layers of a session, across sessions, and across customers. No key is reused between customers. A key may be used for many runs within one customer’s session, which only gives observers more samples of the same LPN instance. Two customers’ keys coincide with probability at most $(mK)^2/2^{2n-1}$ for $m$ customers. Undetectability (Theorem 3) extends to an observer who sees any polynomial number $S$ of watermarked sessions over time: a hybrid over sessions bounds its advantage by $S$ times the LPN advantage.

**Replayed devices.** A *replayed device* is any per-layer channel $F_\ell$ whose construction depends only on the forger’s own randomness and hardware and on Bell-sampled recordings from the sessions of a colluding set $C$, from any layers. It is otherwise arbitrary: recordings may be mixed, cascaded, reordered or post-processed. To audit a suspect device, the provider measures $D=\lambda_{b^\ast}-\lambda_{b^\ast+c}$ on each forged layer for each customer key, and accuses customer $j$ iff $D\ge t'$ on all $K$ of $j$’s layers. It also measures $\lambda_c$ of each forged layer, which fixes the framing bound below. This accusation is a relaxed version of verification for $j$’s keys. In particular, any device that passes verification for $j$’s keys, that is, any credible impersonation of $j$’s sessions, accuses $j$ whatever its construction. For the natural constructions, write $G_{j\ell}=\Phi_{\rm dev}\circ W_{b^\ast_{j\ell}}$ for colluder $j$’s genuine layer.

- *Mixing* (each shot replays a recording of colluder $j$ with probability $\pi_j$): $\lambda(F)=\sum_j\pi_j\lambda(G_j)$, so $D\ge\pi_j\theta\beta L-\eta$ at $j$’s key, since the other streams carry their spikes at unrelated keys.

- *Cascading* (each shot applies one recorded error from each colluder): eigenvalues multiply, so $D\ge\theta\beta L(1-\theta)\prod_{i\ne j}\lambda^{\rm dev}_{\min,i}-\eta'$. Each colluder keeps its full spike, attenuated only by the other streams’ fidelities.

- *Post-processing* by a Pauli channel $R$ chosen without the keys multiplies $\lambda_{b^\ast}$ and $\lambda_{b^\ast+c}$ by nearly equal factors, up to $R$’s asymmetry under $c$. Blind washing $R=\mathrm{Dep}_{1-\phi}$ scales *every* fidelity, including $\lambda_c$, by $1-\phi$. The normalized statistic $D\cdot z/\lambda_c(F)$ is invariant under such washing, and the washed device fails verification for every key.

- *Layer shuffling* (forged layer $\ell$ built from recordings of layer $\ell'\ne\ell$) defeats layer-matched tests but also fails verification. Testing each forged layer against all $K$ keys of each customer restores tracing, at the price of a factor $K$ in the union bound below.

**Proposition 7 (Traceable, framing-resistant replay).** Let $t'=\pi\theta\beta L/2$, and suppose $\eta$ plus the estimation error is at most $t'/2$. Then every colluder whose recordings enter a mixed replayed device with weight $\pi_j\ge\pi$ is accused, as is every colluder in a cascade, provided $(1-\theta)\prod_{i\ne j}\lambda^{\rm dev}_{\min,i}\ge\pi$. Conversely, *any* device built without access to an innocent customer’s sessions, adversarial or not, accuses that customer with probability at most $\rho_F^K$, where $\rho_F=\frac{A_F}{A_F+t'/2}$ and $A_F=\max_{1\le\ell\le K}\bigl(1-\lambda_c(F_\ell)\bigr)\in[0,2]$. For a device that is as faithful at $c$ as the genuine one, $\lambda_c(F_\ell)\ge z-w$, this gives $\rho_F\le\frac{1-z+w}{(1-z+w)+t'/2}\approx\frac1{1+\pi\beta L/4}$, and always $\rho_F\le\frac{1}{1+t'/4}<1$. Over $m$ innocents, $K\ge\log(m/\delta)/\log(1/\rho_F)$ layers keep the false-accusation probability below $\delta$ (`trace_layers`).

*Proof.* The colluder bounds are the computations above. An innocent customer’s keys are drawn independently of everyone else’s, so, up to the key-collision probability $(mK)^2/2^{2n-1}$ of the Keys paragraph, they are independent of any device built without that customer’s sessions, and the counting argument of Theorem 4 applies layer by layer, with $t'/2$ in place of $t$ (the estimation error is at most $t'/2$) and with $1-\lambda_c(F_\ell)$ in place of $1-z+w$: `null_forger_bound_set` is stated with exactly this quantity, for an arbitrary forged channel, so it covers every replayed device in the class. The resulting bound $A_F/(A_F+t'/2)$ is increasing in $A_F$. Substituting $A_F\le1-z+w$ gives the first form of $\rho_F$, and substituting $A_F\le2$, which holds because $\lambda_c(F_\ell)\ge-1$, gives $\rho_F\le\frac{2}{2+t'/2}=\frac{1}{1+t'/4}$. Independence across layers gives the product (`amplify`), and a union bound covers all innocents. $\square$

Framing is therefore as hard as forging. Removing only the leaker’s spike, as opposed to washing blindly, requires finding it, which is LPN-hard (Theorem 3).

**Sanity checks.** These simulations are small, meant as a check alongside the main experiment of Section 6 (60 secrets per row). With $n=40$, $m=20$ customers, $K=12$ layers each and *8 trials per row*, every colluder was identified and no innocent was accused, for $1$, $2$ and $4$ colluders mixed uniformly. That is $8c$ colluder instances and $8(20-c)$ innocent instances per row, with $2\times10^5$ shots per layer ($6\times10^5$ for four colluders). A second check (*4 trials per construction*, two colluders, Table 1) confirms the constructions above. Mixing gives $D=0.0184$ against the predicted $\theta\beta L/2=0.0183$. Cascading gives $D=0.032$, a full spike attenuated by the other stream. Washing with $\phi=\frac12$ halves the spike, below the fixed threshold. Layer shuffling evades layer-matched tests. In both evasive cases the forged device fails verification, as predicted.

| construction                      | mean $D$, colluders | max $D$, innocents | caught | innoc. accused |
|:----------------------------------|:-------------------:|:------------------:|:------:|:--------------:|
| mixing ($\pi=\frac12$)            |       0.0184        |       0.0041       |  1.00  |      0.00      |
| cascading                         |       0.0323        |       0.0067       |  1.00  |      0.00      |
| mixing + washing ($\phi=\frac12$) |       0.0093        |       0.0078       |  0.00  |      0.00      |
| layer shuffling (matched test)    |       0.0002        |       0.0046       |  0.00  |      0.00      |

**Table 1.** Tracing two colluders under different replay constructions ($n=40$, $m=20$, $K=12$, threshold $t'=\pi\theta\beta L/2=\theta\beta L/4\approx0.009$ for $\pi=\frac12$, 4 trials each). The last two rows are not credible forgeries: they fail verification for every key. Washing is undone by the normalized statistic, and shuffling by testing every key on every layer.

## 6. Simulations

We simulated the scheme with exact Pauli-frame sampling: device noise is single-qubit depolarizing with probability $r$ per qubit and layer, $\theta=0.05$ and $\tau=0.1$, the secret is uniformly random, the window is $w=\theta\beta L/4$, and we used $4\times10^4$ shots per fidelity over $60$ secrets (Table 2). The depolarized control has the same fidelity cost and fails every time, because its fidelity at $b^\ast$ is off by $\theta\beta L\approx4w$. With a tighter window $w=\theta\beta L/10$ and $2.5\times10^5$ shots at $n=40$, the genuine device still passed all $30$ trials, the flip trick passed exactly half, replay passed all, and the proved key-less bound dropped to $0.70$.

| $n$ |  $r$  | genuine | control | flip trick | replay | bound (Theorem 4) |
|:----|:-----:|:-------:|:-------:|:----------:|:------:|:------------------------------:|
| 20  | 0.002 |  1.00   |  0.00   |    0.50    |  1.00  |              0.82              |
| 40  | 0.002 |  1.00   |  0.00   |    0.43    |  1.00  |              0.82              |
| 60  | 0.001 |  1.00   |  0.00   |    0.58    |  1.00  |              0.79              |

**Table 2.** Fraction of secrets for which each device passes verification ($60$ secrets each). The bound uses the loose window $w=\theta\beta L/4$; it approaches $1/(1+\beta L)$ as $w\to0$.

## 7. A SPAM-robust hardware protocol

On hardware, state preparation and measurement errors bias absolute fidelity estimates. Real noise also needs twirling into Pauli form. Our kit (ancillary files) handles both.

- The marked block is a Pauli-twirled CZ echo (a CZ ladder applied twice, ideal identity). Each block draws a fresh random frame and a fresh watermark Pauli.

- For $Q\in\{c,b^\ast,b^\ast+c\}$ we estimate $f_Q(d)=A_Q\lambda_Q^d$, where $d$ counts marked blocks. The form holds exactly for twirled Pauli noise that is the same in every block, and $A_Q$ absorbs state-preparation and measurement errors provided they do not depend on $d$. Any two depths $d_1<d_2$ give $\lambda_Q=(f_Q(d_2)/f_Q(d_1))^{1/(d_2-d_1)}$, in which $A_Q$ cancels. We used $d=2$ and $6$: a gap of four blocks makes the decay large compared with shot noise while keeping $f_Q$ well above zero.

- The test statistic is $r=\lambda_{b^\ast}/\lambda_{b^\ast+c}-1$. It is about $\theta\beta/(1-\theta)$ with the mark and about $0$ for the control, and needs no absolute calibration. The small intrinsic asymmetry is measured with the mark switched off.

![Figure 2](https://lola.art/papers/keyed-watermarks-quantum-noise/fig-2.webp)

**Figure 2.** One fidelity-estimation circuit of the hardware protocol, for a Pauli $Q\in\{c,b^\ast,b^\ast+c\}$. Each block draws a fresh random frame $P$ and a fresh watermark Pauli $P_a$ (inserted with probability $\theta$); the CZ ladder applied twice is ideally the identity, so the second $P$ undoes the frame. Barriers keep the compiler from merging blocks. Each circuit instance is run with few shots, and $\lambda_Q$ is read off from the ratio of two depths.

Figure 2 shows the circuit. This ratio test demonstrates completeness and the separation from the control. It is also sound. Accept iff $r\ge r_0$, $\lambda_{b^\ast+c}\ge\ell$ and $\lambda_c\ge z-w$, where $\ell$ is a loose absolute floor and all three fidelities come from the depth ratio. Then $D=\lambda_{b^\ast}-\lambda_{b^\ast+c}\ge r_0\ell$, so Theorem 4 applies verbatim with $t=r_0\ell$. A forger cannot exploit SPAM either, because the depth ratio cancels whatever preparation and measurement factors its device has.

In a Qiskit Aer simulation with Pauli noise (CZ depolarizing $1\%$, single-qubit $0.1\%$, readout error $2\%$), $n=6$, $\theta=\tau=0.1$, and $2000$ random circuit instances of $10$ shots per setting ($1.2\times10^5$ shots per mode), we obtained the following. For two keys, the watermark gave $r=0.097\pm0.015$ and $0.091\pm0.014$, against the predicted $0.089$. The depolarized control gave $-0.014\pm0.018$ and $-0.030\pm0.017$, and the bare device $-0.005\pm0.006$ and $0.001\pm0.006$. The error scales as $\sigma_r\approx5/\sqrt{N_{\rm mode}}$, where $N_{\rm mode}$ is the total number of shots per mode, over all instances, depths and Paulis ($1.2\times10^5$ above), so a $5\sigma$ separation from the control needs about $10^5$ shots per mode, well within routine cloud budgets. Twirling also makes the protocol robust to noise that is not Pauli to begin with. We added a coherent $ZZ$ over-rotation of $0.06$ rad and $0.5\%$ depolarizing noise to every CZ, amplitude damping and dephasing ($3\times10^{-3}$ each per single-qubit gate) and $2\%$ readout error, and ran a density-matrix simulation with the same $n=6$, $\theta=\tau=0.1$, using $1000$ instances of $10$ shots per setting ($6\times10^4$ shots per mode). The watermark gave $r=0.082\pm0.019$, against $0.092$ predicted from the measured device asymmetry, and the bare device gave $0.003\pm0.007$. Many circuit instances with few shots each are essential. Shots that share a circuit share a watermark draw, and the variance between instances then dominates: with $60$ instances of $200$ shots, $\sigma_r$ was about $0.06$.

## 8. Discussion and limitations

- **Fidelity at the secret.** The secrets are typically of weight about $\frac34 n$, so verification needs the device fidelity $L$ at such Paulis to be non-negligible, roughly $nr\lesssim1$ per layer. Current processors with $n\approx100$ and $r\approx10^{-3}$ satisfy this.

- **Drift.** The windows must absorb calibration drift of the device fidelities. Drift between calibration and verification enters $\eta$ and $w$.

- **Relays and on-device memory.** Relaying is unavoidable for any scheme of this kind. More specific to ours, a cloud user can use spare qubits of the *same* device as quantum memory. The marked layers should therefore act on the whole register, and Theorem 5 applies with $k$ the number of qubits outside the marked register.

- **Soundness per layer.** A forger without the key passes each layer with probability at most about $1/(1+\beta L)\approx0.58$ (Theorem 4; the best forgery we found reaches $\frac12$), so $K\approx50$ marked layers give proved soundness $2^{-40}$ against key-less forgers, at total fidelity cost $K\theta$. Marks can be spread over many sessions.

- **Assumptions.** Undetectability rests on LPN. Unforgeability against forgers without memory is information-theoretic, given the cited lower bounds.

**Formal verification.** `PLMarkov/Watermark.lean` proves `shift_sum_zero`, `diff_bound`, `markov_count`, `null_forger_bound` (uniform secrets), `shift_sum_zero_set` and `null_forger_bound_set` (secrets on any $c$-invariant set, which covers LPN cosets), `amplify` and `trace_layers`. It builds on the Walsh–Hadamard library of [1]. Nothing uses `sorry`, and the axioms are the standard `propext`, `Classical.choice` and `Quot.sound`.

**Code and data availability.** The supplementary archive `noise_watermark_project.zip` is deposited on Zenodo together with this paper ([doi:10.5281/zenodo.25167255](https://doi.org/10.5281/zenodo.25167255)). It contains the LaTeX source; the Lean 4 project `PLMarkov`, shared with [1], with a low-memory build script; the Pauli-frame simulations of Sections 5 and 6 (`sim.py`, `sim_tight.py`, `trace.py`, `trace_modes.py`) with their stored outputs; and the Qiskit hardware kit of Section 7 (`wm_demo.py`, `run_aer.py`, `run_robust.py`) with its Aer results. This paper is released under the Creative Commons Attribution 4.0 International licence (CC BY 4.0); the code and data are released under the MIT License.

**Acknowledgments.** The analysis, simulations and Lean formalization were developed with the assistance of Claude (Anthropic), an AI system. The author has reviewed the manuscript, checked the references, and compiled the Lean formalization, confirming that it builds, contains no `sorry`, and depends only on the standard axioms. The proofs have not yet been independently vetted by a human expert. The statements listed under “Formal verification” are machine-checked; the remaining arguments, including the probabilistic steps and the results imported from [1] and [2], have been checked only by the author and the AI system. The author takes responsibility for the content.

## References

1. L. R. Martinez, Certifying Markovian Pauli noise: an exponential memory advantage and an LPN barrier, Zenodo (2026), [doi:10.5281/zenodo.25162914](https://doi.org/10.5281/zenodo.25162914).

2. S. Chen, W. Gong, Efficient Pauli channel estimation with logarithmic quantum memory, *PRX Quantum* **6**, 020323 (2025); arXiv:2309.14326.

3. S. Martina, L. Buffoni, S. Gherardini, F. Caruso, Learning the noise fingerprint of quantum devices, *Quantum Mach. Intell.* **4**, 8 (2022), doi:10.1007/s42484-022-00066-0; arXiv:2109.11405.

4. J. Wu, T. Hu, Q. Li, Detecting fraudulent services on quantum cloud platforms via dynamic fingerprinting, in *Proceedings of the 43rd IEEE/ACM International Conference on Computer-Aided Design (ICCAD)*, pp. 1–8 (2024), doi:10.1145/3676536.3676811; arXiv:2408.11203.

5. K. Phalak, A. Ash-Saki, M. Alam, R. O. Topaloglu, S. Ghosh, Quantum PUF for security and trust in quantum computing, *IEEE J. Emerg. Sel. Top. Circuits Syst.* **11**, 333–342 (2021).

6. B. Tonekaboni, P. Gokhale, K. N. Smith, Building trust in the quantum cloud with physical unclonable functions, arXiv:2311.07094 (2023).
