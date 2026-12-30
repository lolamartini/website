// Physics document, part 1: circuits. Text with $formulas$. See tex.js for what is understood.
const r = String.raw;
export default {
basics: r`
Voltage is a push, measured in volts. Current is a flow of charge, measured in amps. Two bookkeeping rules carry most of electronics, and both are conservation laws.

- **Charge is conserved.** The currents flowing into any joint add up to zero: $\sum I = 0$.
- **Energy is conserved.** Walk around any closed loop, add up the voltage steps, and you are back at zero: $\sum V = 0$.

### Resistors

In a metal the flow is proportional to the push. That is Ohm’s law, and multiplying voltage by current gives the power turned into heat:

$$ V = I R, \quad P = V I = I^2 R = \frac{V^2}{R} $$

### Voltage divider

Two resistors in a row carry the same current, because the charge has nowhere else to go. So $I = V_{\text{in}} / (R_1 + R_2)$, and the lower one shows

$$ V_{\text{out}} = I R_2 = V_{\text{in}} \frac{R_2}{R_1 + R_2} $$

This holds only while nothing else draws current from the middle. The divider behaves like a source with a resistance of $R_1 R_2 / (R_1 + R_2)$, so a chip input with a small capacitor beside it is a light enough load, but a motor is not.

### Resistor for an LED

An LED holds an almost fixed voltage $V_f$. The resistor takes the rest: $I = (V_{\text{supply}} - V_f)/R$.

### Resistor and capacitor

A capacitor stores charge in proportion to its voltage, $Q = C V$, so its current is $I = C\, dV/dt$. Charge it through a resistor from a fixed supply $V_s$ and the loop rule gives

$$ V_s = R C \frac{dV}{dt} + V $$

Separate the variables, $dV/(V_s - V) = dt/RC$, and integrate from an empty capacitor:

$$ V(t) = V_s ( 1 - e^{-t/RC} ) $$

After one time constant $\tau = RC$ it has covered 63% of the way, after three 95%, after five 99%. For a short pulse the capacitor barely moves and the drop is simply $\Delta V = I t / C$. That is the sum *What it does here* shows for a reservoir capacitor.

### Where the app uses it

The schematic’s explanations, the battery gauge bench, and the LED currents in the power tree all use these formulas with your part values.`,

circuits: r`
Each part is a rule that links its current to its voltage. The simulator uses the following rules.

### Diode

Only charges with enough thermal energy cross the junction, and that number grows exponentially with the applied voltage. The result is Shockley’s equation:

$$ I = I_s ( e^{V / n V_T} - 1 ), \quad V_T = \frac{k T}{q} = 25.85 \text{ mV at 300 K} $$

Take the ratio of two currents. The unknown $I_s$ cancels, leaving $\Delta V = n V_T \ln(I_2/I_1)$. Ten times the current costs 59.5 mV with $n = 1$, whatever the diode. That is a sharp test of the simulator. A surge clamp uses the same exponential mirrored at its breakdown voltage.

### MOSFET

The gate and channel form a capacitor. Its charge per length at a point where the channel sits at voltage $v$ is proportional to $V_{GS} - V_{th} - v$. Current is charge times drift speed, and speed is proportional to $dv/dx$. Integrate from source to drain:

$$ I_D = k_p \left( (V_{GS} - V_{th}) V_{DS} - \frac{V_{DS}^2}{2} \right) $$

This peaks at $V_{DS} = V_{GS} - V_{th}$. Beyond that the channel pinches off and the current stays at

$$ I_D = \frac{k_p}{2} (V_{GS} - V_{th})^2 (1 + \lambda V_{DS}) $$

For small $V_{DS}$ the first formula is a resistor, $R_{DS} = 1 / (k_p (V_{GS} - V_{th}))$. The app runs that backwards: it takes the on-resistance at 10 V from the datasheet and gets $k_p$ from it. The three capacitances between gate, drain, and source also come from the datasheet, as fixed values. A real MOSFET’s capacitances shrink as its voltage rises, so real edges have a different shape near the ends.

### Bipolar transistor

The base-emitter junction is a diode that launches carriers into the collector: $I_C = I_s e^{V_{BE}/V_T}$ and $I_B = I_C / \beta$. The model is Ebers and Moll’s, which also covers saturation. Differentiate for the gain:

$$ g_m = \frac{dI_C}{dV_{BE}} = \frac{I_C}{V_T}, \quad \text{gain} = - g_m R_C $$

### Real capacitors and inductors

Ceramic capacitors lose capacity under voltage, and coil cores fill up with magnetism. Both use smooth curves chosen to resemble datasheets, not derived from physics:

$$ C(V) = \frac{C_0}{1 + |V / V_{50}|^{1.6}}, \quad L(I) = L_0 \left( 0.15 + \frac{0.85}{1 + (|I| / 1.15 I_{\text{sat}})^6} \right) $$

$V_{50}$ is the voltage where half is left. It is estimated from the case size and voltage rating, so expect errors of 20% or more for a particular part.`,

solver: r`
Take a circuit with $n$ joints. Charge conservation at every joint gives one equation for each unknown voltage. Voltage sources and coils add their own current as an extra unknown. In matrix form this is **modified nodal analysis**:

$$ A x = b $$

A resistor of conductance $g = 1/R$ between joints $i$ and $j$ adds $g$ to $A_{ii}$ and $A_{jj}$ and subtracts it from $A_{ij}$ and $A_{ji}$. Most entries stay zero. The solver remembers the order in which it eliminated them once and repeats only that work, which is why a slider can redraw a circuit at once.

### Curved parts: Newton’s method

A diode is not a straight line, so it is replaced by its tangent at the present guess. The straight-line circuit is solved, and the answer becomes the next guess:

$$ i(v) \approx i(v_k) + i^{\prime}(v_k) (v - v_k) $$

Near the answer the number of correct digits doubles with every step. Far from it an exponential overshoots wildly, so the change across a junction is limited in each step. If that still fails, the solver starts with extra conductance everywhere, or with the supplies turned down, and works up.

### Time: the trapezoidal rule

For a capacitor, $C\, dv/dt = i$. Integrate over one step $h$ and replace the area under $i$ by a trapezoid:

$$ v_{1} - v_0 = \frac{h}{2C} (i_1 + i_0) \quad \text{so} \quad i_1 = \frac{2C}{h} v_1 - \left( \frac{2C}{h} v_0 + i_0 \right) $$

The capacitor has turned into a resistor of $h/2C$ with a current source, and the same matrix solves it. A coil works the same way.

Why this rule? For a lossless oscillation $dx/dt = j\omega x$ it gives

$$ x_1 = \frac{1 + j\omega h/2}{1 - j\omega h/2} x_0 $$

The top and bottom have the same size, so the factor is exactly 1. The rule neither adds energy nor loses it, and ringing you see is real ringing. The simpler backward Euler rule damps it: $|x_1| = |x_0| / \sqrt{1 + \omega^2 h^2}$. It is used only for two steps after a sudden edge, where the trapezoid could chatter.

The step size follows the change of slope. If a step departs too far from its prediction, it is thrown away and repeated with a smaller one.

### Frequency sweep

The circuit is first settled and every part replaced by its tangent there. Then each capacitor becomes $j\omega C$ and each coil $j\omega L$, and the complex matrix is solved at every frequency. This is only right for signals small enough that the tangents hold.

### Other large systems

Copper and heat give up to hundreds of thousands of equations with a symmetric positive matrix. Those are solved by conjugate gradients, which walks toward the lowest point of $\frac{1}{2} x^T A x - b^T x$ without ever retracing a direction. Its lowest point is the solution.`,

ringing: r`
Plug a charged battery into a board and the voltage can swing to nearly twice the battery’s. The lead is an inductor, the ceramic capacitors have almost no resistance, and energy sloshes between them.

The loop rule for a source $V_s$, resistance $R$, inductance $L$ and capacitance $C$ gives

$$ L C \frac{d^2 v}{dt^2} + R C \frac{dv}{dt} + v = V_s $$

Try $v = V_s + A e^{st}$. This needs $LCs^2 + RCs + 1 = 0$. With

$$ \alpha = \frac{R}{2L}, \quad \omega_0 = \frac{1}{\sqrt{LC}}, \quad \omega_d = \sqrt{\omega_0^2 - \alpha^2} $$

and starting from rest, the voltage is

$$ v = V_s \left( 1 - e^{-\alpha t} \left( \cos \omega_d t + \frac{\alpha}{\omega_d} \sin \omega_d t \right) \right) $$

The first peak comes after half a cycle, $t = \pi/\omega_d$:

$$ v_{\text{peak}} = V_s ( 1 + e^{-\alpha \pi / \omega_d} ) $$

With no resistance the exponential is 1 and the peak is $2 V_s$. A 25 V battery can briefly put 50 V on the parts.

### How to stop it

The natural resistance of the circuit is $Z = \sqrt{L/C}$. A resistance of about that size in the right place absorbs the ringing. An electrolytic capacitor does it for free: it has a few tens of milliohms inside, and enough capacity to hold the voltage meanwhile.

### Numbers used

- Battery leads: 0.42 µH per meter for each of the two wires. A round-wire estimate gives 0.4 to 0.6 µH, depending on spacing.
- USB cable: 0.55 µH and 0.14 Ω per meter, plus 0.05 Ω of contacts.
- The battery’s own resistance comes from the [[battery|battery model]], and capacitors shrink with voltage as in [[circuits|how each part behaves]]. Shrinking makes the spike higher, so leaving it out would be too hopeful.`,

power: r`
### Linear regulator

All the load current passes through the regulator while the voltage drops across it. So the heat is

$$ P = (V_{\text{in}} - V_{\text{out}}) I + V_{\text{in}} I_q $$

and the best possible efficiency is $V_{\text{out}}/V_{\text{in}}$. A tiny drop from 3.7 to 3.3 V is fine. Going from 22 V to 5 V this way would turn three quarters of the power into heat.

### Step-down (buck) converter

A switch connects a coil to the input for a fraction $D$ of each cycle and lets it coast through a diode for the rest. Across the coil, $V = L\, di/dt$. In steady running its current must end each cycle where it began, so the rise and the fall cancel:

$$ (V_{\text{in}} - V_o) D = (V_o + V_f)(1 - D) $$

Solve this for $D$. The app rounds the denominator from $V_{\text{in}} + V_f$ to $V_{\text{in}}$, which matters little when the input is much higher than a diode drop:

$$ D = \frac{V_o + V_f}{V_{\text{in}} + V_f} \approx \frac{V_o + V_f}{V_{\text{in}}} $$

While the coil coasts, its current falls by the ripple. The output capacitor takes that triangle, and its charge above the average is a triangle of height $\Delta I / 2$ and width half a cycle:

$$ \Delta I = \frac{V_o (1 - D)}{L f}, \quad \Delta V = \frac{\Delta Q}{C} = \frac{1}{C} \cdot \frac{1}{2} \cdot \frac{\Delta I}{2} \cdot \frac{1}{2f} = \frac{\Delta I}{8 f C} $$

The app leaves the diode drop out of $\Delta I$, so the true ripple is about 5 to 10% higher at 5 V.

### Where its heat comes from

A triangle of height $\Delta I$ on top of $I_o$ has the mean square $I_{\text{rms}}^2 = I_o^2 + \Delta I^2/12$. The losses are

| Part | Loss |
| Switch, conducting | $1.3\, R_{\text{on}} I_{\text{rms}}^2 D$. The 1.3 stands for a warm chip |
| Switch, moving | $\frac{1}{2} V_{\text{in}} I_o t f$ with $t = 18$ ns, an assumption |
| Diode | $V_f I_o (1 - D)$ |
| Coil | $I_{\text{rms}}^2 R_L$ plus 40 mW for the core, an assumption |
| Chip itself | $0.8 \text{ mA} \times V_{\text{in}}$ plus 30 mW |

### Step-up drivers and the power tree

The display backlight drivers are taken as 85% efficient. The power tree starts from what each chip draws, adds the loads on every supply, and works back through each converter as $P_{\text{in}} = P_{\text{out}} + P_{\text{lost}}$. A supply that feeds another converter is worked out after it.`,

loop: r`
A converter measures its output, compares it with a reference and corrects the error. The correction takes time. If the loop is still pushing hard when the correction arrives half a cycle late, it pushes the wrong way and the output oscillates.

### Around the loop once

In a current-mode converter the control voltage sets the coil current, $i = g_{ps} v_c$. That current fills the output capacitor, so for a light load

$$ \frac{v_o}{v_c} \approx \frac{g_{ps}}{s C_o} $$

The output is divided down by $V_{\text{ref}}/V_o$. The error amplifier turns it into a current $g_{ea}$ that flows into a resistor and capacitor in series, $R_z + 1/(s C_z)$. Multiply everything:

$$ T(s) = \frac{V_{\text{ref}}}{V_o} g_{ea} \left( R_z + \frac{1}{s C_z} \right) \frac{g_{ps}}{s C_o} $$

At high frequency the $R_z$ part wins. Setting $|T| = 1$ gives the crossover, the highest frequency the loop still corrects:

$$ f_c \approx \frac{V_{\text{ref}}}{V_o} \cdot \frac{g_{ea} R_z g_{ps}}{2 \pi C_o} $$

### Phase margin

Each $1/s$ delays by 90°, so two of them use up the whole 180°. The resistor gives back $\atan(2\pi f_c R_z C_z)$. What is left at the crossover is the phase margin. With margin $\phi$ the closed loop is close to a second-order system with damping $\zeta \approx \phi / 100°$, so 45° overshoots by about a quarter and 60° by about a tenth.

### What the app does

It does not use the short formula. It builds the averaged converter as a circuit, with the capacitors reduced by voltage, a small test signal injected into the feedback path and the ratio of the two sides measured at each frequency. This is how a network analyzer does it.

**Left out:** averaging hides everything near the switching frequency, such as the sampling delay and subharmonic oscillation above 50% duty. Trust it up to about an eighth of the switching frequency, which is why the app flags a crossover above that.`,

decoupling: r`
A chip’s current changes in nanoseconds. The supply must keep its voltage steady while that happens, so what counts is its impedance at every frequency.

### Target

If the current can step by $\Delta I$ and the voltage may move by $\Delta V$, then the impedance must stay below

$$ Z_{\text{target}} = \frac{\Delta V}{\Delta I} $$

The app allows 5% of the supply for half the load, or 10% on a battery rail for the largest load.

### A real capacitor

Its plates have a little resistance and its leads a little inductance, all in series:

$$ |Z| = \sqrt{ R^2 + \left( 2\pi f L - \frac{1}{2\pi f C} \right)^2 }, \quad f_0 = \frac{1}{2\pi \sqrt{LC}} $$

Below $f_0$ it is a capacitor. Above $f_0$ it is an inductor, and its value no longer matters. That is why the distance to the chip matters more than the microfarads.

### Peaks between capacitors

Between two resonances one capacitor is already inductive ($L_1$) while the next is still capacitive ($C_2$). In parallel they form a tuned circuit whose impedance rises to about

$$ Z_{\text{peak}} \approx \frac{L_1}{C_2 (R_1 + R_2)} $$

Capacitors with *too little* resistance make this worse.

### The planes

Two copper planes are a capacitor themselves, $C = \epsilon_0 \epsilon_r A / d$, small but with almost no inductance. For a board of 36 × 36 mm with 0.2 mm between planes it is about 0.18 nF at the 70% coverage assumed.

### Assumptions

- Case inductance from 0.45 nH (0402) to 1.1 nH (1210), plus 0.7 nH for via and trace, which you can change.
- The regulator is a damped coil of 0.8 µH. Real regulators differ, and this sets the curve below about 100 kHz.`,

switching: r`
A motor controller’s transistor heats up mainly while it is neither on nor off.

### Speed of the edge

The gate must first be charged to the plateau voltage where the transistor carries the full motor current. Then the drain starts to move. All the gate current now goes into the gate-to-drain capacitor, whose voltage is changing, so

$$ \frac{dV}{dt} = \frac{I_G}{C_{gd}}, \quad I_G = \frac{V_{\text{drive}} - V_{\text{plateau}}}{R_G} $$

A bigger gate resistor makes the edge slower in proportion.

### Heat for each edge

During the overlap the transistor sees roughly full voltage and full current, each ramping. The area of that triangle is the energy, twice in each cycle:

$$ E = \frac{1}{2} V I t, \quad P = 2 \cdot \frac{1}{2} V I t f $$

The aircraft model uses $t = 28$ ns and 48 kHz. The bench measures the energy from the simulated waveforms instead.

### Overshoot

The loop from the supply capacitor through both transistors has an inductance. When the current is cut off quickly, $V = L\, di/dt$ appears on top of the supply, and it rings with the transistor’s output capacitance as in [[ringing|ringing and surges]]. For current above a plane at height $h$, spread over a width $w$ and length $\ell$,

$$ L \approx \mu_0 \frac{h \ell}{w} $$

which is why a thin layer below the transistors helps so much. The app takes a length-to-width ratio of 2.2, plus the capacitors’ own inductance and 0.9 nH for the transistor packages.

### False turn-on

When the phase rises quickly, current flows through the lower transistor’s $C_{gd}$ into its gate resistor and lifts its gate: $\Delta V \le R_G C_{gd}\, dV/dt$. If it passes the threshold, both transistors conduct at once. The bench shows that bump.

**Left out:** the body diode’s recovery charge, which adds loss and overshoot in real hardware.`
};
