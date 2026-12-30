// Physics document, part 2: boards. Text with $formulas$. See tex.js for what is understood.
const r = String.raw;
export default {
copper: r`
A copper trace is a resistor. A long thin one is a bigger resistor. For a strip of length $\ell$, width $w$ and thickness $t$:

$$ R = \frac{\rho \ell}{w t} = \frac{\rho}{t} \cdot \frac{\ell}{w} $$

The first factor is the **sheet resistance** $R_s = \rho / t$, about 0.49 mΩ for ordinary 35 µm copper. The second is the number of squares along the strip. A square has the same resistance at any size, so you can count squares by eye and multiply.

### Copper areas of any shape

In a copper pour the current spreads out. Let $V(x, y)$ be the voltage on the sheet. The current per width is $\vec{K} = -\nabla V / R_s$, and because charge is conserved, whatever flows into a patch flows out again unless something feeds it:

$$ \nabla \cdot \left( \frac{1}{R_s} \nabla V \right) = - s $$

Here $s$ is the current pushed in for each area, for example at a pad. The app lays a grid over the board. Two neighbouring cells joined by copper have a conductance of $1/R_s$, whatever the cell size, because each link is one square. Charge conservation at every cell gives the matrix equation, which is solved as described in [[solver|how a circuit is solved]].

### Via

A via is a thin tube of plated copper joining the layers. With drill diameter $d$, plating $t_p$ of 20 µm and length $\ell$:

$$ R = \frac{\rho \ell}{\pi (d + t_p) t_p} $$

A 0.3 mm via through 1.6 mm board is about 1.4 mΩ.

### Warm copper

Resistance rises with temperature: $\rho = \rho_{20} ( 1 + 0.00393 (T - 20) )$. At 70 °C it is 20% higher.

### What to expect

- The grid makes sharp corners and small pads slightly coarse. The corner test below shows the size of that error, about 1.5%.
- Real copper thickness can be 10 to 20% below its nominal value. That is a bigger uncertainty than the solver.
- This is direct current. Above roughly 1 MHz current crowds to the surface and the resistance rises, which the map does not show.`,

heat: r`
Power that goes into a board must come out of it. In steady running the temperature rises until the two are equal.

### The equation

Let $T(x, y)$ be the board’s temperature. A board is thin, so the temperature is taken as equal through its thickness. For a small patch, three flows add up:

- sideways conduction, following Fourier: flow is $-k \nabla T$, with $k$ the sum of each layer’s conductivity times thickness;
- loss to the air from both faces, $h_{\text{tot}} (T - T_{\text{air}})$;
- heat put in by parts, $q$.

$$ c \frac{\partial T}{\partial t} = \nabla \cdot (k \nabla T) - h_{\text{tot}} (T - T_{\text{air}}) + q $$

### How far heat spreads

For a board heated along one edge, the steady equation is $k T^{\prime\prime} = h_{\text{tot}} (T - T_{\text{air}})$. Its solutions are $e^{\pm mx}$ with $m = \sqrt{h_{\text{tot}} / k}$. With an insulated far edge at $L$ and a heat flow $Q$ into a board of width $b$:

$$ T - T_{\text{air}} = \frac{Q}{k b m} \cdot \frac{\cosh m (L - x)}{\sinh m L} $$

The length $1/m$ is how far heat travels sideways before the air takes it: about three centimetres with solid copper planes, under one without. This is the exact answer the board solver is tested against below.

### Where the numbers come from

| Quantity | Value | Basis |
| Copper conduction | 390 W/m·K | {{copperk|Published}}: 401 for pure copper |
| FR-4 conduction | 0.8 W/m·K sideways | {{conduct|Published}}: 0.81 and 1.06 along the board. {{laminate|One laminate maker}} gives 0.4, and {{azar|0.29 was measured}} through it |
| Partly covered copper | Multiplied by coverage to the power 0.3 | An assumption: broken copper conducts worse than its area suggests |
| Still air | 5 to 10 W/m²·K for each face | Depends on size and position |
| Radiation | 5.2 W/m²·K for each face | Derived next |

### Radiation

A surface radiates $\epsilon \sigma T^4$ and receives $\epsilon \sigma T_{\text{air}}^4$. For a small difference, take the slope:

$$ \epsilon \sigma (T^4 - T_{\text{air}}^4) \approx 4 \epsilon \sigma T^3 (T - T_{\text{air}}) $$

At 30 °C with $\epsilon = 0.9$ this gives 5.7 W/m²·K. The app uses 5.2, a little careful. Solder mask of any colour is nearly black for heat, so purple boards cool as well as green ones.

### Inside the part

$$ T_{\text{chip}} = T_{\text{board}} + P R_{\theta} $$

Datasheets usually give the resistance from chip to air on a test board, and that figure already includes a board. So the app looks for something better first:

- If the {{chips|chip’s own datasheet}} gives chip to board (ψJB or RθJB) or chip to terminal, that is used as it stands. This covers both buck converters, the 10 V regulator, the charger, the LED driver, the CAN chip and the larger Schottky diodes.
- The two small 3.3 V regulators, AP2112 and MCP1703, publish only chip to case: 96 and 110 K/W. That is used instead and probably reads too warm.
- For any other chip with a chip-to-air figure, the app takes 55% of it, and at most 75 K/W. A value below 5 K/W is read as chip to case and used whole.
- Without any figure it assumes 60 K/W to air. That goes for sensors, memory and the gate driver, which lose little heat. The processor module’s 22 K/W is also an assumption, because its datasheet gives none.

Is 55% fair? Here is the rule beside some {{tithermal|figures from Texas Instruments}}, in K/W:

| Package | Chip to air | Chip to board, app | Chip to board, datasheet |
| VSON, 8 pins | 50.2 | 27.6 | 26 |
| SOIC, 8 pins | 123.2 | 67.8 | 63 |
| SOIC, 8 pins, another chip | 126.5 | 69.6 | 74.9 |
| QFN, 32 pins | 35.9 | 19.7 | 8.6 |
| TSSOP, 28 pins | 77.5 | 42.6 | 35 |
| SOT-23, 5 pins | 200.7 | 75.0 | 45.2 |
| SO-8 with metal pad | 42.5 | 23.4 | 25.4 |
| SOIC, 8 pins, TPS54331 | 116.3 | 64.0 | 56.5 |
| SC70, 5 pins, TPS61169 | 263.8 | 75.0 | 50.7 |

Of all 18 compared, the rule is too high for 14, by up to three times. For the other four it is at most 8% too low. So a chip judged by the rule usually looks warmer than it is. **For a part of your own, look in the datasheet for a figure called ψJB or RθJB, multiply it by the power and add the board’s temperature.** Even that figure was found on the maker’s test board, so treat it as a good estimate. Between {{timetrics|70 and 95% of the heat}} leaves through the board, which is why copper around a chip matters so much.`,

impedance: r`
A signal is a wave travelling along the trace. The voltage it needs for each amp is the trace’s impedance. If that changes along the way, part of the wave turns back.

### The line equations

Give each metre of trace an inductance $L$ and a capacitance $C$ to its plane. Apply both circuit laws to a short piece:

$$ \frac{\partial V}{\partial x} = -L \frac{\partial I}{\partial t}, \quad \frac{\partial I}{\partial x} = -C \frac{\partial V}{\partial t} $$

Differentiate the first by $x$, the second by $t$, and combine:

$$ \frac{\partial^2 V}{\partial x^2} = L C \frac{\partial^2 V}{\partial t^2} $$

This is a wave with speed $v = 1/\sqrt{LC}$. For a wave going one way, $V/I$ is constant:

$$ Z_0 = \sqrt{\frac{L}{C}} $$

### Reflection

At the end of the line a load $Z_L$ forces $V = Z_L I$. The arriving wave alone cannot do that unless $Z_L = Z_0$, so a reflected wave makes up the difference:

$$ \Gamma = \frac{V_{\text{back}}}{V_{\text{in}}} = \frac{Z_L - Z_0}{Z_L + Z_0} $$

An open end returns everything, a short returns it upside down, and a matched end returns nothing. It matters once the trip there and back takes longer than about half the edge of the signal.

### Finding L and C

Between the trace and its plane there is an electric field $\vec{E} = -\nabla \phi$. No charge floats in the insulation, so

$$ \nabla \cdot ( \epsilon_r \nabla \phi ) = 0 $$

The app solves this on a grid across the trace, with 1 V on the trace and 0 V on the plane. The energy in the field equals that of a capacitor, which gives $C$:

$$ \frac{1}{2} C V^2 = \frac{1}{2} \int \epsilon_0 \epsilon_r |\nabla \phi|^2 \, d A $$

Now a neat trick. Insulation does not affect magnetism, so $L$ is the same with the insulation taken away. In air the wave travels at the speed of light $c$, so $L C_{\text{air}} = 1/c^2$. Put this into $Z_0$:

$$ Z_0 = \frac{1}{c \sqrt{C C_{\text{air}}}}, \quad \epsilon_{\text{eff}} = \frac{C}{C_{\text{air}}}, \quad v = \frac{c}{\sqrt{\epsilon_{\text{eff}}}} $$

Two electric solutions are enough.

### Pairs

In a differential pair the two traces swing in opposite directions. The app solves for +1 V and −1 V. The pair impedance is twice that of one trace in this *odd* mode, and lower than two lone traces because the field between them is stronger.

### Limits

- The grid is about 2% accurate for ordinary shapes. The tests below compare it with exact solutions and with lines designed by Polar Instruments.
- Boards vary more than that. The insulation’s $\epsilon_r$ changes with glass weave and frequency, and etching changes the width. Factories usually promise ±10%, and only when you ask for controlled impedance.
- Loss along the trace is left out. It matters above a few gigahertz or half a metre.`,

noise: r`
Every changing current radiates a little. The law limits how much. The app looks for the loops and wires that matter, estimates each, and adds them.

### What frequencies are there

A clock is a row of pulses with height $A$, on-time share $d$, rate $f_0$ and edge time $t_r$. Its Fourier series has harmonics at $n f_0$ with size

$$ |c_n| = 2 A d \left| \frac{\sin \pi n d}{\pi n d} \right| \cdot \left| \frac{\sin \pi n f_0 t_r}{\pi n f_0 t_r} \right| $$

Since $|\sin x / x|$ is never above 1 or $1/x$, an envelope follows. It is flat, then falls 20 dB per decade, then 40 dB per decade above $1/(\pi t_r)$. The app uses the envelope, so it errs on the high side. **Slower edges cut noise more than slower clocks do.**

### A current loop

A small loop of area $A$ carrying $I$ is a magnetic dipole. Its largest far field at distance $r$, with $\eta_0 = 120\pi$ Ω, is

$$ E = \frac{\eta_0 \pi I A}{\lambda^2 r} = 1.316 \times 10^{-14} \frac{f^2 I A}{r} $$

Test sites have a metal floor that can reflect a second copy in step, so the app doubles it, as is {{loop|usual}}. The return current of a trace flows in the plane right below it. The plane acts as a mirror, which makes the loop twice as thick as the insulation: area $2 \ell h$. A break in the plane forces the current around it and enlarges the loop.

### Cables are the better antenna

Return current makes a tiny voltage along the plane. That voltage drives current onto any attached cable, and all of it flows the same way. A short wire of length $\ell$ radiates

$$ E = \frac{\eta_0 I \ell}{2 \lambda r} = 2 \pi \times 10^{-7} \frac{f I \ell}{r} $$

again doubled for the floor. It stops growing when the wire reaches a half wave, where $E = 60 I / r$. Put in numbers: 5 µA on one metre of cable at 50 MHz is enough to fail the home limit. A loop of 1 cm² needs thousands of times as much current.

The voltage on the plane comes from a simplified partial inductance, and the board itself acts as the other half of the antenna with the capacitance of a disc, $8 \epsilon_0 \sqrt{A/\pi}$. These are the roughest steps here.

### Crosstalk

Two neighbouring traces share some electric and magnetic field. Take the pair driven together ($Z_e$) and against each other ($Z_o$). The step that runs back along the quiet trace is

$$ K_b = \frac{1}{2} \cdot \frac{Z_e - Z_o}{Z_e + Z_o} $$

of the active trace’s voltage. For thin wires in air at height $h$ and spacing $d$, the images in the plane give

$$ K_b = \frac{1}{4} \cdot \frac{\ln (1 + 4 h^2 / d^2)}{\ln (5.98 h / (0.8 w + t))} $$

On FR-4 the electric part falls off sooner than the magnetic part. The app divides by $1 + 0.14 d / h$, a factor fitted to its own field solver. The full step appears only if the traces run side by side for longer than half the edge. Shorter runs scale down by $2 \ell / (v t_r)$.

### How to use the result

A real test can easily differ by 10 dB either way. The ranking of the sources is more reliable than the total, so use this page to find what to fix first and to compare two layouts. It cannot tell you that a product will pass.`,

flex: r`
A flex cable is a sandwich: plastic, glue and thin copper. Bend it and the outside stretches while the inside is squeezed. Somewhere between lies a neutral line that keeps its length.

### Strain in a bend

A layer at height $y$ from the neutral line, bent to radius $R$, changes from length $R \theta$ to $(R + y) \theta$. So the strain is

$$ \epsilon = \frac{y}{R} $$

For copper in a cable 0.1 mm thick, $y$ is at most 0.05 mm. Bent to 1.5 mm that is about 3%, which copper survives once, when you assemble it, but not thousands of times. {{flexbend|One maker’s rule}} for a single copper layer is a radius of at least 10 times the thickness for one bend, and 100 times for a cable that keeps moving. That is 1 mm and 10 mm here, or 5% and 0.5% strain. A hinge has no room for 10 mm, which is why the glasses’ arms do not fold.

### Voltage drop

Each line has the resistance of a strip, $R = \rho \ell / (w t)$ with 18 µm copper. The display supply current flows out through one line and returns through all the ground lines together, so

$$ \Delta V = I \left( R_{\text{supply}} + \frac{1}{\sum 1/R_{\text{gnd}}} \right) $$

This is the drop shown on the *Flex cable* page in Make. The current assumes both displays at full power on 3.3 V.

### Length

The cable’s route follows the frame: along the brow, round the corner with a quarter circle ($\pi r / 2$) and into the arm, plus 1.5 mm to spare.

### The connector

{{hirose|Hirose’s catalogue}} confirms what the cable is drawn for: contacts on the bottom, and an end 0.30 ± 0.05 mm thick, which the stiffener provides. Each contact may carry 0.5 A. The catalogue is from 2010, so compare it with the current drawing before you order.`
};
