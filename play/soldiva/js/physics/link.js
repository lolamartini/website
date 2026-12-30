// The link from any part of the app to the physics behind it. The text loads only when it is opened.
import { h, dialog, toast, clear } from '../core/ui.js'; import { titleOf } from './index.js';
/** Which sections belong to which place in the app. The self-checks compare this with the document. */
export const LINKS = {
  'bench.own': ['circuits', 'solver'], 'bench.hotplug': ['ringing'], 'bench.usb': ['ringing'], 'bench.startup': ['power'], 'bench.backlight': ['power'], 'bench.loop': ['loop'], 'bench.edge': ['switching'], 'bench.pdn': ['decoupling'], 'bench.line': ['impedance'], 'bench.sense': ['basics'],
  'board.heat': ['heat'], 'board.current': ['copper'], 'board.return': ['noise'], 'board.noise': ['noise'], 'board.net': ['impedance', 'copper'],
  'part.R': ['basics'], 'part.C': ['decoupling', 'basics'], 'part.L': ['power'], 'part.D': ['circuits'], 'part.DS': ['power'], 'part.DZ': ['ringing'], 'part.LED': ['basics'], 'part.NMOS': ['switching', 'circuits'], 'part.IC': ['basics'], 'schematic.power': ['power'],
  'vehicle.propulsion': ['propeller', 'motor'], 'vehicle.energy': ['battery'], 'vehicle.frame': ['frame', 'moving-air'], 'vehicle.payload': ['pictures', 'battery'], 'vehicle.range': ['range', 'moving-air'],
  'flight.mission': ['flight', 'moving-air'], 'flight.motor': ['motor'], 'flight.pictures': ['pictures'],
  'headset.optics': ['eye', 'lens'], 'headset.motion': ['head-motion'], 'headset.light': ['head-light'], 'headset.body': ['head-body'], 'lens': ['lens'], 'faults': ['faults'], 'levitate.figures': ['levitation'], 'glasses': ['head-body', 'head-light'], 'make.flex': ['flex']
};
export async function openPhysics(id) {
  try {
    const { section } = await import('./view.js'), box = h('div'), full = h('a', { target: '_blank' }, 'Open the full document in a new tab'); let d; const show = i => { const s = section(i); clear(box).append(s.body, h('p', { style: { marginTop: '18px' } }, full)); full.href = 'physics.html#' + i; if (d) { d.querySelector('h2').textContent = titleOf(i); d.querySelector('.dbody').scrollTop = 0; } s.run(); };
    show(id); box.addEventListener('click', e => { const a = e.target.closest('a[data-sec]'); if (a) { e.preventDefault(); show(a.dataset.sec); } else { const s = e.target.closest('a[data-src]'); if (s) s.target = '_blank'; } }); d = dialog(titleOf(id), box); d.classList.add('physd');
  } catch (e) { console.error(e); toast('The physics document could not be loaded. Reload the page and try again.', 'bad'); }
}
/** Small text buttons to the physics behind the figures next to them. Nothing for a place without a section. */
export const why = place => { const l = LINKS[place]; return l ? h('p.whys', l.map(id => h('button.why', { type: 'button', 'data-physics': id, onclick: e => { e.preventDefault(); e.stopPropagation(); openPhysics(id); } }, l.length > 1 ? `Physics: ${titleOf(id)[0].toLowerCase()}${titleOf(id).slice(1)}` : 'How this is worked out'))) : null; };
