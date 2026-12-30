// Physics document, part 3: the drone. Text with $formulas$. See tex.js for what is understood.
const r = String.raw;
export default {
propeller: r`
A propeller flies by throwing air down. Newton’s laws say how much power that takes at the very least.

### The ideal rotor

A disc of area $A$ takes still air, density $\rho$, and gives it the speed $v$ at the disc and $w$ far below. The mass passing each second is $\rho A v$. Then

- force is momentum given each second: $T = \rho A v w$;
- power is energy given each second: $T v = \frac{1}{2} \rho A v w^2$.

Divide the second by the first: $w = 2 v$. The air reaches half its final speed at the disc. So $T = 2 \rho A v^2$, and

$$ v_h = \sqrt{\frac{T}{2 \rho A}}, \quad P_{\text{ideal}} = T v_h = \frac{T^{3/2}}{\sqrt{2 \rho A}} $$

Two lessons: double the thrust costs 2.8 times the power, and a larger disc is always cheaper. That is why slow, wide propellers fly longest.

### Coefficients

Real blades also drag through the air. At normal speeds the flow pattern is nearly the same at any speed $n$ (in turns per second), so forces scale with $\rho n^2 D^4$:

$$ T = C_T \rho n^2 D^4, \quad P = C_P \rho n^3 D^5, \quad Q = \frac{P}{2\pi n} $$

The **figure of merit** compares the propeller with the ideal rotor:

$$ M = \frac{P_{\text{ideal}}}{P} = \sqrt{\frac{2}{\pi}} \cdot \frac{C_T^{3/2}}{C_P} $$

Small propellers reach about 0.5 to 0.7. Nothing beats 1.

### Coefficients from size alone

You choose a diameter, pitch, and blade count, and the app must guess $C_T$ and $C_P$. It uses straight lines in pitch over diameter, with $B$ blades:

$$ C_T = \left( 0.072 + 0.08 \frac{p}{D} \right) \left( \frac{B}{2} \right)^{0.75}, \quad C_P = \left( 0.002 + 0.09 \frac{p}{D} \right) \left( \frac{B}{2} \right)^{1.05} $$

The numbers are fitted to 28 propellers measured at the University of Illinois. This replaced an older guess in December 2026 that asked for about 18% too much power on average.

A particular propeller typically differs by 13% in thrust and 19% in power, because blade shape matters and the size does not tell it. The three-bladed ones in the set need more power than the formula says. **If you have measured data for your propeller, trust that instead.**`,

motor: r`
A brushless motor turns current into torque and speed into voltage, with the same constant for both.

### One constant, two uses

The magnets’ field pushes on the current: $Q = K_t I$. The turning coils also generate a voltage: $E = K_e \omega$. Energy is conserved in the conversion, so $E I = Q \omega$, and therefore $K_e = K_t$. Hobby motors quote speed for each volt in rpm, so

$$ K_t = \frac{60}{2 \pi K_V} $$

A low KV motor gives more torque for each amp, but needs more volts for the same speed.

### From thrust to battery current

The app works backwards from the thrust needed:

- speed from the [[propeller|propeller]]: $n = \sqrt{T / (C_T \rho D^4)}$, and its torque $Q$;
- current: $I = Q / K_t + I_0$, where $I_0$ covers friction and iron losses;
- voltage: $V_m = I R + 60 n / K_V$;
- controller loss, then battery current: $I_{\text{bat}} = (V_m I + P_{\text{esc}}) / V_{\text{bat}}$.

The controller loses heat in two transistors in series and in [[switching|its switching edges]]:

$$ P_{\text{esc}} = 2 I^2 R_{\text{on}} + V I t_{sw} f_{sw} + 0.35 \text{ W} $$

### Resistance from the size

The heat for a given torque is $I^2 R = Q^2 R / K_t^2$. The combination $K_m^2 = K_t^2 / R$ does not depend on the winding: more turns raise both in step. It depends on how much copper and magnet there is, so on the stator volume. The app uses

$$ K_m^2 = 5.96 \times 10^{-4} x^{1.6}, \quad m = 33 \text{ g} \times x^{0.85}, \quad x = \frac{d^2 h}{22^2 \times 7} $$

with $d$ and $h$ the stator’s diameter and height in millimeters, so $x = 1$ is a 2207 motor. These powers are fitted to typical hobby motors, not derived.

### Heat

The winding is one lump of heat capacity $C$ with loss $hA$ to the propeller’s wind:

$$ C \frac{dT}{dt} = I^2 R ( 1 + 0.0039 (T - 25) ) + P_{\text{iron}} - h A (T - 25) $$

Hotter copper makes more heat, so an overloaded motor can run away.

### Checked against one motor

Only one motor’s bench data could be read, so the comparison below shows one point of many. It lands within about 8% in speed and 14% in power. No winding resistance has been compared.`,

battery: r`
### Voltage under load

A cell is a voltage that depends on its charge, behind a resistance:

$$ V = V_{oc}(s) - I r $$

$s$ is the state of charge from 0 to 1. The curve $V_{oc}(s)$ is a table of 11 points for each type. The resistance scales as $r = n_s r_5 \times 5 / Q$ for $n_s$ cells in series of capacity $Q$ in Ah, because a bigger cell is like more small ones side by side. Another 4 mΩ covers leads and plug.

Constant power makes sag worse. Motors that need a fixed $P$ draw $I = P/V$, so when the voltage drops the current rises. Solving $V = V_{oc} - P r / V$ gives

$$ V = \frac{V_{oc} + \sqrt{V_{oc}^2 - 4 P r}}{2} $$

The root vanishes above $P = V_{oc}^2 / 4r$. No battery can deliver more than that, whatever its label says.

### Hover time

Roughly, time is usable energy over power. The app steps the battery down five seconds at a time, solving the sag at each step, and stops with 15% left or when the voltage reaches its floor:

$$ \frac{ds}{dt} = - \frac{I}{3600\, Q} $$

### Why a bigger battery stops helping

Hover power grows with weight as $m^{3/2}$, while energy grows with battery weight $m_b$. With everything else weighing $m_0$:

$$ t \propto \frac{m_b}{(m_0 + m_b)^{3/2}} $$

Set the derivative to zero and the best battery weighs $m_b = 2 m_0$. Well before that point each extra gram brings very little, and the aircraft gets sluggish.

### Limits

- Resistance is for a warm, healthy cell. In the cold it can double.
- Capacity shrinks with age and at high current, which is left out.
- Energy per weight: 185 Wh/kg for LiPo packs, 235 for high-power 21700 cells, and 245 for ordinary ones.`,

frame: r`
An arm is a beam fixed at one end with a motor pulling up at the other.

### Stiffness

A beam of stiffness $E I$ curves in proportion to the bending moment. For a force $F$ at the tip, the moment at distance $x$ from the root is $F (L - x)$:

$$ E I \frac{d^2 y}{dx^2} = F (L - x) $$

Integrate twice, starting level and at zero:

$$ y(L) = \frac{F L^3}{3 E I} \quad \text{so} \quad k = \frac{3 E I}{L^3}, \quad I = \frac{w t^3}{12} $$

Thickness counts three times over. An arm twice as thick is eight times as stiff.

### Stress

The largest moment is at the root, $F L$. The outer fibers carry

$$ \sigma = \frac{F L}{I} \cdot \frac{t}{2} = \frac{6 F L}{w t^2} $$

Carbon plate breaks at several hundred MPa, so arms are nearly always limited by vibration, not strength.

### Ringing

A mass $m$ on a spring $k$ rings at $f = \sqrt{k/m} / 2\pi$. The arm’s own mass takes part too. Weight each piece by the square of how much it moves, with the shape above, and 33/140, about 0.24, of its mass counts at the tip (Rayleigh’s method):

$$ f_1 = \frac{1}{2\pi} \sqrt{\frac{3 E I / L^3}{m_{\text{tip}} + 0.24\, m_{\text{arm}}}} $$

For a bare arm the exact answer from the beam equation is $(1.8751^2 / 2\pi) \sqrt{E I / m_{\text{arm}} L^3}$. The test below shows that Rayleigh’s shortcut is within 1% of it.

### Why it matters

A propeller that is slightly out of balance shakes once per turn. If that rate is close to $f_1$, the arm amplifies it, and the motion sensor reads nonsense. Keep the two at least 20% apart. *Size it from a mission* does this for you.

**Assumed:** carbon plate with $E = 62$ GPa and 1600 kg/m³. The clamp at the root is taken as perfectly stiff. A real joint gives a little, so expect a lower frequency.`,

"moving-air": r`
Moving forward is at first cheaper than hovering. The rotor meets fresh air all the time instead of its own downwash.

### Glauert’s equation

Let the air come at speed $V$ and the rotor lean forward, so that $V_s$ flows across the disc and $V_a$ through it. Momentum works as in [[propeller|hover]], except that the mass flow uses the total speed at the disc:

$$ T = 2 \rho A v_i \sqrt{ V_s^2 + (V_a + v_i)^2 } $$

With the hover value $v_h^2 = T / 2 \rho A$ this becomes

$$ v_i = \frac{v_h^2}{\sqrt{ V_s^2 + (V_a + v_i)^2 }} $$

$v_i$ is on both sides, so the app repeats the formula until it settles. When fast, $v_i \approx v_h^2 / V$: the cost of lift fades with speed.

### Power

$$ P = 1.15\, T v_i + T V_a + P_0 ( 1 + 4.65 \mu^2 ), \quad \mu = \frac{V_s}{\pi n D} $$

- The first part makes lift. The 15% is for uneven inflow.
- The second pushes the aircraft through the air or uphill.
- The third is blade drag. The side moving forward meets faster air, which adds more than the other side saves. $P_0$ is what hover leaves after the first part.

Drag on the body tilts the aircraft: $\tan \theta = D/W$ with $D = \frac{1}{2} \rho C_d A V^2$. The thrust becomes $\sqrt{W^2 + D^2}$.

Lift gets cheaper with speed while drag grows as $V^3$, so there is a speed of least power. That is the *Longest in the air* point on the range page.

### Top speed

The aircraft cannot go faster than any of three limits: enough thrust at the tilt it needs, enough shaft power, and at most 49° of tilt. Thrust fades as air rushes in, and the app takes it to reach zero when the inflow is 1.2 times pitch × speed.

### Limits

Against a wind tunnel test of a 10 × 4.7 propeller, in climb, the model reads 3 to 9% low in power, and more beyond an advance ratio of about 0.36. Descending into your own downwash, the vortex ring state, is not modeled at all. **Avoid fast vertical descents in real life.**`,

range: r`
### How far the battery reaches

With power $P(V)$ from [[moving-air|power in forward flight]], energy $E$, and wind $W$, flying out against the wind and back with it costs, for each meter of distance:

$$ e = P(V) \left( \frac{1}{V - W} + \frac{1}{V + W} \right) $$

The app tries every speed and takes the smallest $e$. The radius is $E/e$. In still air this picks the point where a line from the origin just touches the power curve.

### How far the radio reaches

A transmitter spreads its power $P_t$ over a sphere. An antenna of gain $G$ collects from an area of $G \lambda^2 / 4\pi$. Together that is Friis’s formula:

$$ P_r = P_t G_t G_r \left( \frac{\lambda}{4 \pi d} \right)^2 $$

In decibels the loss is $20 \log d + 20 \log f + 92.45$, with $d$ in km and $f$ in GHz. Twice the distance costs 6 dB.

### The ground gets in the way

A second ray bounces off the ground and arrives turned upside down. Its path is longer by $\Delta = 2 h_1 h_2 / d$, found by expanding $\sqrt{d^2 + (h_1 \pm h_2)^2}$. The two nearly cancel, and what is left is the free-space field times $2 \sin(\pi \Delta / \lambda)$. For large $d$ the sine is its argument, and the wavelength drops out:

$$ P_r = P_t G_t G_r \frac{h_1^2 h_2^2}{d^4} $$

Now twice the distance costs 12 dB, but twice the height gains 6. The app uses the worse of the two formulas. They meet at $d = 4 \pi h_1 h_2 / \lambda$.

### The horizon

The earth drops away by $d^2 / 2R$. Radio bends slightly downward, which is the same as an earth 4/3 as large. Setting the drop equal to the height:

$$ d = \sqrt{2 \cdot \frac{4}{3} R\, h_1} + \sqrt{2 \cdot \frac{4}{3} R\, h_2} $$

With heights in meters this is $4.12 ( \sqrt{h_1} + \sqrt{h_2} )$ km. The first part reaches the horizon from one end, the second from the other.

### What is taken off

Every link must keep 12 dB in hand for fading and 3 dB for the aircraft’s body. Sensitivities are typical figures for each kind of radio. Trees, buildings, and interference are not included and often decide the matter. Local law may also require you to keep the aircraft in sight.`,

flight: r`
The simulator moves a rigid body through time, 500 steps each second, with the same motors, battery, and air as the sizing pages.

### Motion

For position $\vec{p}$, speed $\vec{v}$, mass $m$ and the rotor direction $\vec{u}$:

$$ m \frac{d \vec{v}}{dt} = T \vec{u} - m g \vec{y} + \frac{1}{2} \rho C_d A |\vec{v}_{\text{air}}| \vec{v}_{\text{air}} $$

Turning follows Euler’s equation in the body’s own axes, with moments of inertia $J$ from the masses of motors, arms, and battery:

$$ J \frac{d \vec{\omega}}{dt} = \vec{\tau} - \vec{\omega} \times J \vec{\omega} $$

### Which way is up

The attitude is a quaternion, four numbers of total length 1. Angles such as roll and pitch break down when pointing straight up, and a quaternion does not. Its rate is half its product with the turn rate:

$$ \frac{dq}{dt} = \frac{1}{2} q \omega $$

After every step it is scaled back to length 1.

### Motors take time

The propeller’s inertia $J_r$ must be spun up. Near a working point torque balance is a first-order lag with

$$ \tau = \frac{J_r}{K_t^2 / R + dQ/d\omega} $$

The app takes at least 12 ms. This lag decides how sharp the controller may be.

### The controller

It is a chain of three. Position error asks for a speed, speed error asks for a thrust direction, tilt error asks for a turn rate, and turn-rate error asks for torque. Each inner loop is about three times as fast as the one around it: $k_{\text{rate}} = 1 / 2.6 \tau$ and $k_{\text{tilt}} = k_{\text{rate}} / 3.2$. A slow motor therefore gives a sluggish but stable aircraft.

Torque is shared among the motors by their position, and yaw by the difference between those turning left and right.

### Wind

Steady wind plus a random part with a memory of about 1.7 s, so gusts swell and fade. The same seed gives the same flight, so you can compare two designs fairly.

### Limits

- The body is rigid. Arm vibration is only checked on its own, in [[frame|arms and vibration]].
- Rotors do not disturb each other, and ground effect is left out.
- The controller is a simple one, not Betaflight or ArduPilot. Do not copy its gains to a real aircraft.`,

pictures: r`
### Exposure

Exposure value ties the opening $N$ (the f-number) and the time $t$ to the light: $2^{EV} = N^2 / t$ at ISO 100. Double the ISO, halve the time:

$$ t = \frac{N^2}{2^{EV}} \cdot \frac{100}{\text{ISO}} $$

Full sun is EV 15, overcast 12.5 and just after sunset 7.

### Size of a pixel on the ground

Similar triangles. A pixel of size $p$ behind a lens of focal length $f$, seen from height $H$, covers

$$ g = \frac{H p}{f} $$

### Smear

While the shutter is open the ground moves by $V t$, which is $V t / g$ pixels. Turning matters too. If the aircraft rotates at $\omega$, the picture moves by $\omega f / p$ pixels each second, whatever the height. The app takes both from the recorded flight, at the moment of each picture. A gimbal removes the second.

### What detail is left

The lens’s own blur, diffraction ($1.22 \lambda N$) and smear are independent, so their squares add:

$$ g_{\text{real}} = g \sqrt{1 + b_{\text{smear}}^2 + b_{\text{lens}}^2} $$

with both blurs in pixels.

### Overlap

One picture covers $2 H \tan(\alpha / 2)$. With a spacing $s$ between pictures the overlap is $1 - s / (2 H \tan(\alpha/2))$. Mapping software needs to see each point from several sides, {{overlap|at least 75% along the row and 60% between rows}}. More is better over forest, fields, and sand, where pictures look alike.

### Rolling shutter

Most small sensors read row by row over 5 to 70 ms. The ground moves meanwhile and straight lines lean. The app shows by how many pixels. Only one of these read times is a published figure, and the others are estimates.`
};
