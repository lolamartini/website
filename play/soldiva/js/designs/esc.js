// Single-motor speed controller: power stage on top, control logic underneath. One per arm.
export function speedController() {
  const comps = [], blocks = []; let blk;
  const block = (id, title, x, y, w, h, note) => { blk = { id, title, x, y, w, h, note }; blocks.push(blk); };
  const add = (ref, part, value, sx, sy, srot, nets, pcb = {}) => comps.push({ ref, part, value, sx: blk.x + sx, sy: blk.y + sy, srot, nets, block: blk.id, side: 'B', ...pcb });
  const N = (...a) => Object.fromEntries(a.map((n, i) => [String(i + 1), n]));
  const C = (ref, val, net, sx, sy, near, pkg = 'C0402', o) => add(ref, pkg, val, sx, sy, 0, N(net, 'GND'), { near, ...o });
  const F = o => ({ side: 'F', ...o });

  block('stage', 'Power stage', 0, 0, 58, 30, 'Six MOSFETs switching at 48 kHz');
  const cx = [9.6, 0, -9.6]; // mirrored so the driver underneath meets each phase without crossing
  ['A', 'B', 'C'].forEach((ph, i) => {
    const x = 9 + i * 16, n = i * 2;
    add('Q' + (n + 1), 'CSD18510', '', x, 7, 0, { G: 'GH_' + ph, S: 'PH_' + ph, D: 'VBAT' }, F({ x: cx[i], y: 5.2, rot: 90 }));
    add('Q' + (n + 2), 'CSD18510', '', x, 17, 0, { G: 'GL_' + ph, S: 'PGND', D: 'PH_' + ph }, F({ x: cx[i], y: -8.2, rot: 90 }));
    add('R' + (n + 1), 'R0402', '4R7', x - 5, 7, 90, N('GH_' + ph, 'HO_' + ph), F({ near: `Q${n + 1}:4` })); add('R' + (n + 2), 'R0402', '4R7', x - 5, 17, 90, N('GL_' + ph, 'LO_' + ph), F({ near: `Q${n + 2}:4` }));
    add('P' + (i + 1), 'PADM', 'Motor ' + ph, x + 4, 12, 0, N('PH_' + ph), F({ x: cx[i], y: -1.4, rot: 90 }));
  });
  for (let i = 0; i < 6; i++) add('C' + (i + 1), 'C1210', '10u/50V', 8 + i * 4, 26, 0, N('VBAT', 'GND'), F({ x: -11.5 + i * 4.6, y: 12.0, rot: 90 }));
  add('RS1', 'R2512K', '0.0002', 54, 21, 0, { ...N('PGND', 'GND'), S1: 'ISNS_P', S2: 'ISNS_N' }, F({ x: 4.8, y: -15.2, rot: 180 }));
  add('P4', 'PADL', 'Battery +', 54, 5, 0, N('VBAT'), F({ x: 0, y: 17.0 })); add('P5', 'PADL', 'Battery −', 54, 26, 0, N('GND'), F({ x: -6.6, y: -15.2 }));

  block('supply', 'Logic supplies', 60, 0, 34, 12, '10 V for the gates, 3.3 V for logic');
  add('U3', 'L78L10', '10V', 9, 5, 0, { VIN: 'VBAT', GND: 'GND', VOUT: '+10V' }, { x: -10.0, y: 12.6, rot: 90 }); C('C7', '1u/50V', 'VBAT', 3, 6, 'U3:3', 'C0805'); C('C8', '4u7/25V', '+10V', 15, 6, 'U3:1', 'C0805');
  add('U4', 'MCP1703', '3.3V', 22, 5, 0, { VIN: '+10V', GND: 'GND', VOUT: '+3V3' }, { near: 'U3:1' }); C('C9', '1u/25V', '+10V', 17, 6, 'U4:3', 'C0603'); C('C10', '4u7/10V', '+3V3', 28, 6, 'U4:2'); C('C11', '100n/16V', '+3V3', 31, 6, 'U4:2');

  block('drive', 'Gate driver', 60, 14, 34, 20, 'Level-shifts logic to each MOSFET gate');
  add('U2', 'FD6288', '', 11, 9, 0, { VCC: '+10V', HIN1: 'HIN_A', HIN2: 'HIN_B', HIN3: 'HIN_C', LIN1: 'LIN_A', LIN2: 'LIN_B', LIN3: 'LIN_C', COM: 'GND', VB1: 'BST_A', HO1: 'HO_A', VS1: 'PH_A', LO1: 'LO_A', VB2: 'BST_B', HO2: 'HO_B', VS2: 'PH_B', LO2: 'LO_B', VB3: 'BST_C', HO3: 'HO_C', VS3: 'PH_C', LO3: 'LO_C' }, { x: 0, y: -5.8, rot: 90 });
  C('C12', '1u/25V', '+10V', 3, 8, 'U2:7', 'C0603'); C('C13', '100n/50V', '+10V', 3, 14, 'U2:7');
  ['A', 'B', 'C'].forEach((ph, i) => { add('C' + (14 + i), 'C0603', '1u/25V', 24, 3 + i * 5, 0, N('BST_' + ph, 'PH_' + ph), { near: `U2:${[20, 17, 14][i]}` }); add('D' + (1 + i), 'ES1B', '', 29, 3 + i * 5, 0, { K: 'BST_' + ph, A: '+10V' }, { x: cx[i] , y: -14.6 + (i === 1 ? 0 : 0), rot: 0 }); });

  block('brain', 'Motor controller', 0, 32, 40, 24, 'Commutation, throttle input, telemetry');
  add('U1', 'STM32F051', '', 20, 12, 0, { VDD: '+3V3', VDDA: '+3V3', NRST: 'NRST', BOOT0: 'GND', PA0: 'BEMF_A', PA1: 'BEMF_N', PA4: 'BEMF_B', PA5: 'BEMF_C', PA3: 'CURR', PA6: 'VBAT_SENSE', PA7: 'LIN_C', PB0: 'LIN_B', PB1: 'LIN_A', PA8: 'HIN_C', PA9: 'HIN_B', PA10: 'HIN_A', PA13: 'SWDIO', PA14: 'SWCLK', PB4: 'THROTTLE', PB6: 'TELEM', PB5: 'LED', VSS: 'GND' }, { x: 0.6, y: 7.2, rot: 180 });
  C('C17', '100n/16V', '+3V3', 3, 5, 'U1:1', 'C0402', { x: -6.2, y: 10.6, rot: 0 }); C('C18', '100n/16V', '+3V3', 5, 5, 'U1:17', 'C0402', { x: 8.6, y: 10.8, rot: 90 }); C('C19', '1u/16V', '+3V3', 7, 5, 'U1:5', 'C0402', { x: -6.7, y: 7.3, rot: 0 }); C('C20', '100n/16V', 'NRST', 9, 5, 'TP3:1');
  add('R7', 'R0402', '330R', 32, 5, 90, N('SIG_IN', 'THROTTLE'), { near: 'U1:27' }); add('R8', 'R0402', '10k', 35, 7, 0, N('SIG_IN', 'GND'), { near: 'R7:1' });
  add('R9', 'R0402', '1k', 33, 13, 0, N('LED', 'LED_A'), { near: 'U1:28' }); add('D4', 'LED', 'green', 33, 17, 180, { K: 'GND', A: 'LED_A' }, { near: 'R9:2' });

  block('fb', 'Rotor sensing', 42, 36, 30, 20, 'Reads back-EMF to find rotor position');
  ['A', 'B', 'C'].forEach((ph, i) => { const x = 5 + i * 9; add('R' + (10 + i * 3), 'R0402', '10k', x, 4, 0, N('PH_' + ph, 'BEMF_' + ph), { x: -9.2, y: 5.9 - i * 1.9, rot: 180 }); add('R' + (11 + i * 3), 'R0402', '1k', x, 9, 0, N('BEMF_' + ph, 'GND'), { x: -9.2, y: 4.95 - i * 1.9, rot: 0 }); add('R' + (12 + i * 3), 'R0402', '4k7', x + 3, 9, 0, N('BEMF_' + ph, 'BEMF_N'), { x: -6.7, y: 5.9 - i * 1.9, rot: 180 }); });
  add('R19', 'R0402', '100k', 23, 15, 0, N('VBAT', 'VBAT_SENSE'), { near: 'U1:9' }); add('R20', 'R0402', '10k', 26, 15, 0, N('VBAT_SENSE', 'GND'), { near: 'U1:9' }); C('C21', '100n/16V', 'VBAT_SENSE', 28, 15, 'U1:9');

  block('cur', 'Current sensing', 74, 36, 20, 9, '4 mV per amp');
  add('U5', 'INA180', 'x20', 8, 4, 0, { VS: '+3V3', 'IN+': 'ISNS_P', 'IN-': 'ISNS_N', GND: 'GND', OUT: 'CURR' }, { x: 9.6, y: -8.6, rot: 0 }); C('C22', '100n/16V', '+3V3', 15, 5, 'U5:5'); C('C23', '1n/50V', 'CURR', 17, 5, 'U1:9'); add('R21', 'R0402', '1k', 12, 7, 0, N('CURR', 'CURR_OUT'), { near: 'P9:1' });

  block('pads', 'Signal wires', 74, 46, 20, 10, 'To the flight controller');
  add('P6', 'PADS', 'Signal', 4, 3, 0, N('SIG_IN'), { x: 12.4, y: 16.0 }); add('P7', 'PADS', 'GND', 4, 5, 0, N('GND'), { x: 10.2, y: 16.0 }); add('P8', 'PADS', 'Telem', 4, 7, 0, N('TELEM'), { x: 8.0, y: 16.0 }); add('P9', 'PADS', 'Current', 12, 3, 0, N('CURR_OUT'), { x: 5.8, y: 16.0 });
  add('TP1', 'TP', 'SWDIO', 12, 5, 0, N('SWDIO'), { x: 2.8, y: 17.6 }); add('TP2', 'TP', 'SWCLK', 12, 7, 0, N('SWCLK'), { x: 1.0, y: 17.6 }); add('TP3', 'TP', 'NRST', 16, 3, 0, N('NRST'), { x: -0.8, y: 17.6 }); add('TP4', 'TP', '10 V', 16, 5, 0, N('+10V'), { x: -2.6, y: 17.6 }); add('TP5', 'TP', '3.3 V', 16, 7, 0, N('+3V3'), { x: -4.4, y: 17.6 });
  for (const c of comps) if (c.x != null) c.lock = true;
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const tee = x => [[-x, 3.6], [x, 3.6], [x, 11.6], [4.6, 11.6], [4.6, 18.6], [-4.6, 18.6], [-4.6, 11.6], [-x, 11.6]];
  const zones = []; ['A', 'B', 'C'].forEach((ph, i) => { zones.push({ net: 'PH_' + ph, layer: 'F', poly: rect(cx[i] - 4.3, -7.3, cx[i] + 4.3, 3.1), solid: true }); });
  zones.push({ net: 'VBAT', layer: 'F', poly: tee(14.6), solid: true });
  zones.push({ net: 'PGND', layer: 'F', poly: [[-14.6, -12.8], [6.2, -12.8], [6.2, -17.6], [14.6, -17.6], [14.6, -7.9], [-14.6, -7.9]], solid: true });
  zones.push({ net: 'VBAT', layer: 'In2', poly: tee(15.4), solid: true });
  for (const layer of ['In2', 'B']) zones.push({ net: 'PGND', layer, poly: [[-14.6, -12.8], [6.6, -12.8], [6.6, -16.4], [9.6, -16.4], [9.6, -12.8], [14.6, -12.8], [14.6, -9.7], [-14.6, -9.7]], solid: true });
  return {
    id: 'esc', name: 'Motor controller', w: 32, h: 38, r: 1.5, blocks, comps, tracks: [], vias: [], zones: [...zones, { net: 'GND', layer: 'F', pour: true, solid: true }, { net: 'GND', layer: 'In1', pour: true }, { net: 'GND', layer: 'In2', pour: true }, { net: 'GND', layer: 'B', pour: true }], qty: 4, placeGap: 0.24,
    planes: { In1: 'GND' }, routeLayers: ['F', 'In2', 'B'], rules: { track: 0.16, clear: 0.16, via: 0.5, drill: 0.25, edge: 0.3, annular: 0.1, hole: 0.25 }, classes: [{ match: '^(\\+10V|\\+3V3)$', w: 0.25 }, { match: '^(G[HL]|[HL]O|BST|PH)_', w: 0.35 }],
    stitch: [['VBAT', 1.3], ['PGND', 1.3], ['GND', 1.6]],
    stack: [{ t: 'mask', h: 0.015, er: 3.8 }, { t: 'cu', n: 'F', h: 0.07 }, { t: 'pre', h: 0.2, er: 4.4 }, { t: 'cu', n: 'In1', h: 0.035 }, { t: 'core', h: 1.0, er: 4.6 }, { t: 'cu', n: 'In2', h: 0.035 }, { t: 'pre', h: 0.2, er: 4.4 }, { t: 'cu', n: 'B', h: 0.07 }, { t: 'mask', h: 0.015, er: 3.8 }], mask: 'violet'
  };
}
