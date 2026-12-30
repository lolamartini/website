// Physics document, part 4: optics, headsets and risk. Text with $formulas$. See tex.js for what is understood.
const r = String.raw;
export default {
lens: r`
Solderbird reads a finished lens and works out what it does. For designing one, use PolarTrace, which does far more.

### Bending at a surface

Light slows down in glass by its index $n$. Along a boundary the wave crests must match on both sides, which gives Snell’s law:

$$ n_1 \sin \theta_1 = n_2 \sin \theta_2 $$

For rays in space it is handier with vectors. Take the ray direction $\vec{d}$ and the surface normal $\vec{N}$, both of length 1, with $c_1 = \vec{d} \cdot \vec{N}$ and $\mu = n_1 / n_2$. Only the part along the surface is scaled by $\mu$, and the part along $\vec{N}$ makes the length 1 again:

$$ \vec{d}_2 = \mu \vec{d} + \left( \sqrt{1 - \mu^2 (1 - c_1^2)} - \mu c_1 \right) \vec{N} $$

If the root is of a negative number, the ray cannot leave and is reflected inside.

### Hitting a curved surface

A surface has curvature $c$ (one over its radius), a conic constant $\kappa$ and extra terms $a_i$. At distance $\rho$ from the axis it lies at

$$ z = \frac{c \rho^2}{1 + \sqrt{1 - (1 + \kappa) c^2 \rho^2}} + \sum_i a_i \rho^{2i} $$

The app finds where a ray meets it with Newton’s method. No small-angle shortcuts are taken, so all the blur of a real lens shows.

### Focal length

For rays close to the axis, sines become angles. Following height $y$ and slope $u$ through each surface,

$$ n_2 u_2 = n_1 u_1 - y c (n_2 - n_1), \quad y_{\text{next}} = y + t u_2 $$

A ray that enters level at height $y$ leaves with slope $u$, and $f = -y/u$. For one thin lens this gives the lensmaker’s formula $1/f = (n - 1)(c_1 - c_2)$.

### Why a simple lens blurs

A thin lens with shape $q = (c_1 + c_2)/(c_1 - c_2)$ and distant light focuses its outer rays too short. Third-order theory gives, for height $h$,

$$ \Delta z = \frac{h^2}{8 f n (n-1)} \cdot \left( \frac{n + 2}{n - 1} q^2 - 4 (n + 1) q + (3n + 2)(n - 1) + \frac{n^3}{n - 1} \right) $$

For $n = 1.5$ the flat side facing the light is almost four times worse than the curved side: 4.5 against 1.17 times $h^2/f$. The minimum is at $q = 2 (n^2 - 1)/(n + 2)$. The app’s ray trace finds all three.

### Colour

Glass bends blue more than red. The app uses a two-term curve $n(\lambda) = A + B/\lambda^2$ through the catalogue’s index and Abbe number $V$:

$$ B = \frac{(n_d - 1)/V}{1/\lambda_F^2 - 1/\lambda_C^2} $$

This is right to about 0.0005 in visible light. It is not good enough for the infrared or for the finest colour correction.

### Blur spot

Many rays from one point are traced, and the root mean square distance from their centre is the spot size. Diffraction adds a floor of $1.22 \lambda N$ for f-number $N$.`,

eye: r`
### Field of view

A display at the focus of a lens appears far away. A point at height $\rho$ on the panel is seen at the angle $\theta$ with

$$ \rho = f \tan \theta \, ( 1 + k_1 \tan^2 \theta ) $$

$f \tan \theta$ is a perfect lens, and $k_1$ is its distortion. The app solves this backwards for the edge of the panel. The field is that angle or the edge of the lens seen from the eye, $\tan \theta = (D/2 - \delta)/z$, whichever is smaller. $z$ is the distance from eye to lens and $\delta$ how far the eye sits off its axis.

### Pixels for each degree

Differentiate. One degree covers $\pi/180$ of $d\rho/d\theta$, and with pixels of size $p$:

$$ \text{ppd} = \frac{\pi}{180} \cdot \frac{f (1 + 3 k_1 \tan^2 \theta)}{p \cos^2 \theta} $$

Sharp eyes separate one minute of arc, which is 60 pixels per degree. Most headsets reach 20 to 40. With the same panel, a wider view always means coarser pixels.

### Fixing distortion and colour

Software bends the picture the opposite way before it is shown. Red, green and blue have slightly different focal lengths, so each is bent on its own.

### Eye box

The pupil must stay where the lens still works. The app takes the lens width and subtracts what is lost when you look sideways by $\alpha$, a 4 mm pupil, and the pupil’s own movement on an eye of 10 mm radius:

$$ b = D - 2 z \tan \alpha - 4 - 20 \sin \frac{\alpha}{2} $$

in millimetres. This is a sketch of the geometry, not a measurement of comfort.

### Tired eyes

Your two eyes turn inwards for an object at distance $d$, while the lenses keep the focus at a fixed $d_f$. The conflict in dioptres is $|1/d - 1/d_f|$. How much is comfortable was {{vergence|measured with volunteers}}, who gave two straight lines. With focus $D_f = 1/d_f$ and aim $D_v = 1/d$, both in dioptres, the eyes are comfortable between

$$ D_f = 1.129 \, D_v + 0.442 \quad \text{and} \quad D_f = 1.035 \, D_v - 0.626 $$

The first is the far limit and the second the near one. With the focus at 1.3 m, that is from about 0.7 to 3.5 m. People differ, and the authors set the width of the zone partly by judgement, so treat it as a guide.`,

"head-motion": r`
Turn your head, and the picture must follow before you notice.

### The chain

Each stage adds its delay: the motion sensor, drawing the frame, waiting for the panel to scan, and half of the light pulse, because the eye judges its middle.

$$ t_{\text{mtp}} = t_{\text{sensor}} + t_{\text{render}} + t_{\text{scan}} + \frac{t_{\text{pulse}}}{2} $$

A frame that takes longer than one refresh waits for the next one, so rendering counts in whole frames. With late correction the finished frame is shifted at the last moment to the newest head position, and rendering drops out of the sum.

### How far the world slips

Without prediction, a head turning at $V$ degrees per second leaves the picture behind by $V t_{\text{mtp}}$. At 100°/s, 20 ms is 2 degrees.

Prediction assumes the speed stays the same. What remains comes from acceleration. By Taylor’s series

$$ \theta(t) = \theta_0 + V t + \frac{1}{2} \frac{dV}{dt} t^2 + \text{…} $$

Head motion is taken as swinging at 0.8 times a second, so $dV/dt \approx 2 \pi \times 0.8\, V$, and the error is

$$ e = \frac{1}{2} (2\pi \times 0.8) V t_{\text{mtp}}^2 + 0.0004\, V $$

The last term is an allowance for sensor and timing error. The error grows with the **square** of the delay, so halving the delay cuts it to a quarter.

### Smear

While a frame is lit it moves with your head, although your eye tracks the world. The smear is $V t_{\text{pulse}} \times \text{ppd}$ pixels. A 2 ms pulse at 100°/s and 25 pixels per degree smears by 5 pixels, which is why headsets flash their screens.`,

"head-light": r`
### Brightness that reaches the eye

Brightness is measured in nits, candela per square metre. A perfect lens cannot change it: it makes the picture larger, but takes in light from a proportionally wider cone. Losses are all that count:

$$ L_{\text{eye}} = L_{\text{panel}} \times \text{level} \times \text{duty} \times \text{lens transmission} $$

Duty is the pulse length times the refresh rate. A pancake lens passes about 10% and a waveguide well under 1%, which is why AR displays need a million nits.

### The room behind it

A matt surface with reflectance $\rho$ in light of $E_v$ lux scatters equally in all directions. Adding up what leaves over the half sphere, each direction weighted by the cosine of its angle, gives a factor $\pi$:

$$ L = \frac{\rho E_v}{\pi} $$

A white wall in 1000 lux has about 250 nits. The app assumes $\rho = 0.8$.

### Contrast through the glasses

The display adds light and cannot take any away, so black means transparent. Through glass with transmission $\tau$:

$$ \text{contrast} = \frac{L_{\text{eye}} + \tau L}{\tau L} = 1 + \frac{L_{\text{eye}}}{\tau L} $$

Text needs about 3:1. Tinted covers lower $\tau$ and leave the picture alone, so sunglasses make the picture stand out more. The room gets darker too: do not drive at night with them.

### What is assumed

Brightness of the Micro-LED displays and the waveguide’s efficiency are assumptions, not datasheet values. Contrast is only as good as they are.`,

"head-body": r`
### Heat on the face

The power that reaches the front leaves through its surface area $A$:

$$ T_{\text{skin}} = 25 + c \frac{P}{h A + G_{\text{fan}}} $$

$h$ is 9 to 11 W/m²·K, which covers still air and [[heat|radiation]] together. $c$ says how much of the warmth reaches the outer surface at the point you touch, 0.55 for glasses and 0.75 for headsets. The fan adds 0.62 W/K at full speed. These three numbers are estimates.

The limit used is 43 °C. NASA lets bare skin stay {{skin|below 43 °C}} without a time limit. From there to 49 °C it hurts, and 49 °C does damage.

### Weight and balance

Each part has a weight $m_i$ and a distance $x_i$ in front of the neck. What you feel is less the weight than its turning effect:

$$ Q = \left| \sum_i m_i g x_i \right| $$

A battery at the back has a negative $x$ and cancels some of the front. The headset gets heavier and still feels lighter.

### Running time

$$ t = \frac{0.9 E}{P} $$

for energy $E$ in Wh. The 0.9 covers the converters and the last bit of charge that cannot be used. The battery is taken at 5.4 g for each Wh, or 185 Wh/kg. Power is the sum of processor, displays, cameras, boards and fan. The displays’ share grows with brightness and duty.`,

faults: r`
The *What if* page breaks every part in turn, once as a short and once as an open circuit, and follows the damage along the supplies and signals. That is logic, not physics. The rate printed at the top is statistics.

### Failure rates

During its useful life a part fails at a steady rate $\lambda$, whatever its age. The chance to survive for a time $t$ then falls like the charge on a [[basics|discharging capacitor]]:

$$ \frac{dR}{dt} = - \lambda R \quad \text{so} \quad R(t) = e^{-\lambda t} $$

Rates are given in FIT, failures in a billion hours. If any one of several parts can end the flight, their rates add:

$$ \lambda = \sum_i \lambda_i, \quad \text{mean time} = \frac{10^9}{\lambda_{\text{FIT}}} \text{ hours} $$

A part’s rate is split evenly between short and open.

### Why it is only for comparing

The rates (0.5 for a resistor, 12 for a MOSFET, 25 for a connector and so on) are rough figures. They are close to {{fit|a parts list from Fermilab}}, which starts from 2 for a ceramic capacitor, 12 for a MOSFET and 7 to 46 for connectors before it corrects for stress. Texas Instruments gives 14 for one of its converter chips, where the app uses 15. Real drones are lost to vibration, bad solder joints, water, software and pilots, and none of these are in the sum. Use it to see which part to protect first. **It is not a safety figure.**`,

trust: r`
A simulation is a set of assumptions worked through carefully. The mathematics here is tested against exact answers. The assumptions are usually the larger error.

| Figure | Expect to be within | What limits it |
| Voltages and currents in a simple circuit | A few percent | Part tolerances |
| Capacitors under voltage | 20 to 30% | A general curve instead of the maker’s |
| MOSFET edges and overshoot | 30% | Fixed capacitances, estimated inductance |
| Voltage drop in copper | 10 to 20% | True copper thickness |
| Board temperature rise | 20 to 30% | Air flow |
| Chip temperature | Good where the datasheet gives a board figure, otherwise usually too warm, by 10 °C or more | Resistance from chip to board |
| Trace impedance | 5 to 10% | The factory |
| Radio noise | 10 dB either way | Cables and the ground plane |
| Hover power and time | 20% | The propeller and motor efficiency |
| Top speed and range | 20 to 30% | Drag area, which you enter |
| Arm vibration | 10 to 20% | Stiffness of the joint |
| Radio range | Half to twice | Surroundings |
| Lens blur | A few percent of the design | How precisely it is made |
| Headset brightness | Half to twice | Assumed displays |
| Skin temperature | 5 °C | Air flow and contact |

Apart from hover power, which follows from the propeller comparison, these ranges are judgement and not measurement.

### How to use this

- **Compare designs.** Most errors are the same for both, so differences are more reliable than totals.
- **Leave room.** If something works only when every number is right, it does not work.
- **Measure early.** Put one motor and propeller on a kitchen scale, or one board under a thermal camera. A single measurement beats any amount of modelling.

### Three kinds of comparison

- **Exact:** the answer follows from mathematics. A miss would be a fault in the program.
- **Published:** a table, formula or standard by someone else.
- **Measured:** real hardware on a test stand. These are the most valuable, and there are only a few: 28 propellers and a wind tunnel test from Illinois, one motor and one battery cell.

Nothing designed in Solderbird has been built and measured yet.`,

sources: ''
};
