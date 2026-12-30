// Build guide, shopping list and firmware tables for the Wisp levitator.
import { page } from './guide.js'; import { bomLines } from './exports.js'; import { bringUp } from '../sim/bringup.js'; import { channelMap, FLAT, POST } from '../designs/wisp.js'; import { BEADS, SHAPES, lap, quietAt } from '../sim/levitate.js';
const bead = c => (BEADS[c.bead] || BEADS.eps).name.toLowerCase(), cableLen = gap => Math.ceil((gap * 1000 + 46) / 50) * 50;
export function wispList(pj, ev) {
  const c = pj.levitator, L = [], gap = c.gap * 1000, add = (group, name, spec, qty, cost = null) => L.push({ group, name, spec, qty, cost }); for (const b of pj.boards) add('Boards', b.name, `${b.w} mm round, four layers, ${bomLines(b).length} different parts on it, 37 transducers included`, 1, ev.boards[b.id].cost);
  add('Machine', 'Threaded rod or tube, M3', `about ${Math.ceil((gap + 14.2 + 3.2 + 26) / 5) * 5} mm long`, 3, 3); add('Machine', 'Spacer tube on each rod', `${(gap + 14.2).toFixed(1)} mm between the plates. All three must match to about 0.2 mm`, 3, 2); add('Machine', 'M3 nut and washer', '', 12, 1); add('Machine', 'Flat cable, 16-way, 0.5 mm pitch', `${cableLen(c.gap)} mm, contacts on the same side at both ends`, 1, 2); add('Machine', 'Wire, 0.5 mm² or thicker', `red and black, ${cableLen(c.gap)} mm each`, 2, 1); add('Machine', `Beads: ${bead(c)}`, `${c.dia.toFixed(1)} mm across. Buy a bag, they get lost`, 1);
  add('Workshop', 'Bench supply, 12 V, with a current limit', `it needs about ${ev.levitator.watts.toFixed(0)} W`, 1); add('Workshop', 'Oscilloscope with two channels', 'to check which way round each transducer is', 1); add('Workshop', 'Fine tweezers or a piece of see-through mesh', 'to put the beads in', 1); return L;
}
export function wispSteps(pj, ev) {
  const c = pj.levitator, S = [], step = (title, text, need = [], svg = '') => S.push({ title, text, need, svg }), e = ev.levitator, base = pj.boards.find(b => b.id === 'base'), up = base ? bringUp(base) : [];
  step('Measure one transducer first', ['The land pattern comes from the maker’s sizes: 9.9 mm across, legs 5 mm apart. Transducers sold as equal can differ, so buy one and hold it against a paper print of the board before you order.'], ['1 transducer']);
  step('Mark which way round each transducer is', ['One leg is plus, but the mark on cheap parts is often wrong or missing. A transducer the wrong way round weakens the trap.', 'Hold each one in front of a transducer that is running at 40 kHz and look at both on the oscilloscope. Turn it until its wave rises together with the first one you tested, then mark that leg.'], ['oscilloscope', '74 transducers']);
  step('Have everything except the transducers fitted', ['The small parts sit on the back of both plates. Let the factory fit them and fit the transducers yourself, after the plates have passed the next two steps.'], pj.boards.map(b => b.name));
  step('Power the base on its own', ['No crown and no transducers yet. The Assembly view has the complete plan with every probe point.', ...up.slice(0, 4).map(s => `${s.t}. ${s.d}`)], ['bench supply', 'multimeter']);
  step('Load the firmware', ['The export holds wisp_frames.h: which data line and bit serves each transducer, and one complete lap of the pattern on screen as 16 phase steps.', 'The registers need 16 × 8 bits in every 25 µs, so a clock of 5.12 MHz on ten data lines. The LCD or I2S block of the ESP32-S3 can send that from memory by itself.', 'The firmware itself is not written yet. Begin with every transducer in step and check a few driver outputs for a clean 40 kHz square wave.', 'Raise ARM only when the clock is running. A driver stuck high puts a steady 12 V on its transducer.'], ['USB-C cable']);
  step('Fit the transducers', ['Push each one flat against the board, marked leg in the square pad. They stand almost edge to edge, so begin in the middle.', 'A transducer that leans by a degree already points off by a wavelength at the far end of a big plate, so look along the rows before you solder.'], ['74 transducers', 'soldering iron']);
  step('Join the plates', [`Hang the crown face down over the base with ${(c.gap * 1000 + 14.2).toFixed(1)} mm between the boards. That leaves ${(c.gap * 1000).toFixed(0)} mm between the transducers.`, 'Plug in the flat cable with the power off. Its contacts are on the same side at both ends, so contact 1 meets contact 16, and the crown is numbered to match.', `Before you add power, check that ${FLAT[1]} on the base reaches ${FLAT[1]} on the crown and not ground. Then solder the red wire from P1 to P3 and the black one from P2 to P4.`], ['3 rods with spacers', 'flat cable', '2 wires']);
  step('Tune the height', ['Run the standing pattern with one bead and measure the current while you turn the nuts on all three posts by the same small amount. The real plates never sit exactly where the drawing says.', 'Or leave the posts alone and correct the distance in the firmware.']);
  step('Float a bead', [`Lay a bead on a piece of thin mesh, lift it to the middle and lower the mesh away. ${bead(c)[0].toUpperCase()}${bead(c).slice(1)} is held with ${e.hold.toFixed(0)} times its weight on paper. Real machines hold less.`, 'Begin with one bead standing still. Add speed first and more beads later.', `The sound is outside your hearing but strong: about ${e.loud.toFixed(0)} dB half a metre away, and far more between the plates. The limit advised for the public is 100 dB, reached about ${quietAt(e.loud).toFixed(1)} m away. Keep your ears further off than that, and keep pets out of the room.`, 'Feel the transducers after a minute. If they are more than hand warm, switch off and let them cool. Long runs without moving air can overheat them.'], [`${bead(c)}`, 'mesh or tweezers']);
  return S;
}
export const wispGuide = (pj, ev) => page(pj.name, `From parts to a bead floating in mid-air. Sizes come from the design itself, so make a new copy if the design changes. The posts stand ${POST} mm from the middle.`, 'for both plates and the posts, without the workshop tools and postage', wispList(pj, ev), [['12 V supply', 'Wisp base, P1 and P2', 2, 18, 500, 1], ['Wisp base, P1 and P2', 'Wisp crown, P3 and P4', 2, 20, cableLen(pj.levitator.gap), 1], ['Wisp base, J2', 'Wisp crown, J2, flat cable', 16, 28, cableLen(pj.levitator.gap), 1]].map(([from, to, w, awg, len, n]) => ({ from, to, w, awg, len, n })), wispSteps(pj, ev));
/** C header with the wiring of every transducer and one lap of the pattern. */
export function wispFrames(pj) {
  const c = pj.levitator, l = lap(c), m = channelMap(), rows = l.frames.map(f => `  {${f.join(',')}}`).join(',\n'); return `// ${pj.name}: which bit drives each transducer, and one lap of the pattern "${SHAPES[c.shape].name}". Generated by Solderbird. Do not edit by hand.
// Never run on hardware. Try it with one bead first.
#pragma once
#include <stdint.h>

#define WISP_CHANNELS 74          // LS1 to LS37 on the base, then LS1 to LS37 on the crown
#define WISP_STEPS ${l.steps}             // phase steps in one 25 us period
#define WISP_FRAMES ${l.frames.length}
#define WISP_FRAMES_PER_SECOND ${l.rate.toFixed(1)}f  // for beads moving at ${(c.speed * 100).toFixed(0)} cm/s

// Output of a transducer in step s of a period: high while ((s - phase) & 15) < 8.
// Each data line fills one 8-bit register. Bit 0 is output QA, which is shifted in last.
typedef struct { uint8_t line, bit; } wisp_channel_t;
static const wisp_channel_t wisp_channel[WISP_CHANNELS] = {
  ${m.map(q => `{${q.line},${q.bit}}`).join(',')},
  ${m.map(q => `{${q.line + 5},${q.bit}}`).join(',')}
};

static const uint8_t wisp_phase[WISP_FRAMES][WISP_CHANNELS] = {
${rows}
};
`; }
