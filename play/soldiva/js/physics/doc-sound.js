// Physics document, part 5: beads held in the air by sound. Text with $formulas$. See tex.js for what is understood.
const r = String.raw;
export default {
levitation: r`
Two plates of small loudspeakers send 40 kHz sound at each other. Where the waves meet, some places stay quiet while the air close by swings hard. A light bead is pushed into such a quiet place and stays there. Move the quiet place and the bead follows.

### One transducer

Each transducer is treated as a flat round piston of radius $a$ = 5 mm, seen from further away than its own size. At a distance $d$ and an angle $\theta$ from straight ahead, its pressure is

$$ p = \frac{P_0 V}{d} \cdot \frac{2 J_1(k a \sin\theta)}{k a \sin\theta} \cdot e^{i(k d + \varphi)} $$

$V$ is the drive voltage from peak to peak, $\varphi$ the phase it is driven with and $k = 2\pi/\lambda$. At 40 kHz the wavelength $\lambda$ is 8.65 mm. $J_1$ is a Bessel function: it makes the sound strongest straight ahead. The pressures of all 74 transducers are added, with their phases.

$P_0$ says how loud a transducer is. It is not taken from the maker. It is set to 0.262 Pa·m for each volt so that an array {{marrara|built and measured in 2024}} only just lifts its bead at 15.5 to 16 V, as was seen there. With the authors’ own figure of 0.17 the model does not lift the bead at all.

### The push on a bead

Sound pushes to and fro, and most of that cancels. A small steady part is left. For a bead much smaller than the wavelength it can be written as the slope of an energy, named after Gor’kov:

$$ U = K_1 |p|^2 - K_2 |\nabla p|^2 $$

$$ K_1 = \frac{V_b}{4} \left( \frac{1}{\rho_0 c_0^2} - \frac{1}{\rho_b c_b^2} \right) $$

$$ K_2 = \frac{3 V_b}{4} \cdot \frac{\rho_b - \rho_0}{\rho_0 \omega^2 (2\rho_b + \rho_0)} $$

$V_b$ is the volume of the bead, $\rho_b$ and $c_b$ its density and speed of sound, and $\rho_0$ and $c_0$ those of air. The force is $\vec{F} = -\nabla U$. The first term pushes the bead away from loud places, the second pulls it to where the air moves most. In a standing wave both are the same place: the quiet spots, half a wavelength apart.

Between two waves of amplitude $P$ altogether, running against each other, this becomes {{standing|a formula that can be checked exactly}}:

$$ F = \frac{\pi R^3 P^2 k}{3 \rho_0 c_0^2} \left( \frac{5\rho - 2}{2\rho + 1} - \kappa \right) \sin 2kx $$

Here $R$ is the radius of the bead, $\rho$ its density, and $\kappa$ how easily it is squeezed, both compared with air.

Force and weight both grow with the volume of the bead. So its size cancels out and only its density matters, as long as it stays much smaller than the wavelength. The model gives no warning when a bead gets too big. Above about 3 mm do not trust it.

### Choosing the phases

For one bead, every transducer gets the phase $-kd$, so that all waves arrive together at the wanted spot. The upper plate is then turned by half a turn. The two plates cancel there and leave a quiet spot between two loud ones.

For several beads each transducer can only play one sound. It plays the sum of what every bead would ask for, and the shares are adjusted ten times until no bead is held much worse than the others. The boards can only set the phase in 16 steps, and the picture and the figures include that.

### How the beads move

The beads follow Newton’s law in steps of 0.4 ms: sound, weight, buoyancy, and air drag. Drag on a small ball in still air is known well. Beads in a real trap {{marrara|were slowed about six times more}}, probably because the sound stirs the air, so the drag is raised by that factor. A bead that slips more than half a wavelength away counts as lost and falls.

The fastest steady lap is where the sideways grip is used up by the turn and the drag together:

$$ \sqrt{\left( \frac{m v^2}{r} \right)^2 + (D v)^2} = F_{side} $$

For scale: {{levicursor|a published machine}} with two plates 80 mm apart moved its bead at up to 0.8 m/s.

### Turning it down

The push grows with the square of the voltage, so the grip fades faster than the sound does. With six beads in a helix the weakest is held at 11.6 times its weight at 12 V, 2.0 times at 5 V and about once at 3.5 V, where even beads at rest fall. Moving beads fall sooner, because the sound must also carry them round and against the drag: at 10 cm/s five of six fall at 5 V. The real driver chips need at least 4.5 V, so the lowest part of the slider only shows the physics.

### Against measurements

The measured array has 64 transducers of the same type, facing up, and holds a foam bead 2.7 mm across. The bead’s wobble shows how stiff the trap is. The model was set by the lifting voltage alone, so the stiffness is a fair test. Its three values are among the comparisons below.

### How loud it is

You cannot hear 40 kHz, but it can still be too strong. A {{ultralimits|published table}} gives a limit of 115 dB from the US workplace authority. The international guideline allows 110 dB at work and 100 dB for the public. {{code24|Health Canada}} also uses 110 dB. The app shows the loudest level half a meter away, all round, straight from the sum above. At first sight that is over the limit for the public, so the build guide says how far away to stay.

### What is left out

- **Echoes** between the plates and from the room. They shift the traps and can make them stronger or weaker.
- **The wind made by the sound.** It makes real beads shiver, and most often it is what throws them out.
- **Differences between transducers.** Real ones differ in loudness and phase.
- **Heat.** A power of 0.1 W for each transducer at 12 V is an assumption, since no figure was found. {{levicursor|Published machines}} overheat within minutes without moving air.
- **Beads that touch or disturb each other.**

The density and speed of sound of cork, balsa wood, and water are ordinary values that were not looked up. The foam values come from the measured array above.

Machines like this are not science fiction: {{tinylev|an open design with 72 transducers}} holds things up to about 4 mm for hours. This one has never been built.`
};
