// Flight controller: 38 mm square, 4 layers, 30.5 mm mounting pattern.
export function flightController() {
  const comps = []; let blk = null; const blocks = [];
  const block = (id, title, x, y, w, h, note) => { blk = { id, title, x, y, w, h, note }; blocks.push(blk); };
  const add = (ref, part, value, sx, sy, srot, nets, pcb = {}) => comps.push({ ref, part, value, sx: blk.x + sx, sy: blk.y + sy, srot, nets, block: blk.id, side: 'F', ...pcb });
  const N = (...a) => Object.fromEntries(a.map((n, i) => [String(i + 1), n]));
  const C = (ref, val, net, sx, sy, near, pkg = 'C0402', side = 'F', o) => add(ref, pkg, val, sx, sy, 0, N(net, 'GND'), { near, side, ...o });

  block('pwr', 'Battery to 5 V', 0, 0, 40, 17, 'Buck converter, 600 kHz, rated 60 V');
  add('D1', 'SMBJ26A', '26V', 3, 6, 0, { K: 'VBAT', A: 'GND' }, { x: 12.2, y: 5.6, rot: 90, side: 'B' });
  C('C1', '10u/50V', 'VBAT', 6, 6, 'U4:2', 'C1206', 'B'); C('C2', '10u/50V', 'VBAT', 9, 6, 'U4:2', 'C1206', 'B'); C('C3', '100n/50V', 'VBAT', 12, 6, 'U4:2', 'C0402', 'B');
  add('U4', 'TPS54360', '5V', 21, 6, 0, { VIN: 'VBAT', EN: 'BUCK_EN', RT: 'BUCK_RT', GND: 'GND', BOOT: 'BUCK_BST', SW: 'BUCK_SW', FB: 'BUCK_FB', COMP: 'BUCK_COMP' }, { x: 6.2, y: -5.6, rot: 0, side: 'B' });
  add('R1', 'R0402', '523k', 14, 4, 0, N('VBAT', 'BUCK_EN'), { near: 'U4:3', side: 'B' }); add('R2', 'R0402', '84k5', 14, 7, 0, N('BUCK_EN', 'GND'), { near: 'U4:3', side: 'B' });
  add('R18', 'R0402', '162k', 16, 9, 0, N('BUCK_RT', 'GND'), { near: 'U4:4', side: 'B' }); add('C5', 'C0402', '100n/16V', 28, 4, 90, N('BUCK_SW', 'BUCK_BST'), { near: 'U4:1', side: 'B' });
  add('D2', 'B360A', '', 30, 8, 0, { K: 'BUCK_SW', A: 'GND' }, { near: 'U4:8', side: 'B' });
  add('L1', 'L6030', '10u', 33, 5, 90, N('+5V', 'BUCK_SW'), { x: -3.6, y: -8.2, rot: 180, side: 'B' });
  C('C6', '22u/16V', '+5V', 36, 6, 'L1:1', 'C1206', 'B'); C('C7', '22u/16V', '+5V', 38, 6, 'L1:1', 'C1206', 'B');
  add('R3', 'R0402', '52k3', 34, 10, 0, N('+5V', 'BUCK_FB'), { near: 'U4:5', side: 'B' }); add('R4', 'R0402', '10k', 34, 13, 0, N('BUCK_FB', 'GND'), { near: 'U4:5', side: 'B' });
  add('R5', 'R0402', '8k66', 26, 10, 0, N('BUCK_COMP', 'BUCK_CZ'), { near: 'U4:6', side: 'B' }); C('C8', '10n/50V', 'BUCK_CZ', 26, 13, 'U4:6', 'C0402', 'B'); C('C9', '100p/50V', 'BUCK_COMP', 29, 12, 'U4:6', 'C0402', 'B');

  block('ldo', '5 V to 3.3 V', 42, 0, 20, 8, 'Low-noise supply for logic');
  add('U5', 'AP2112', '3.3V', 9, 4, 0, { VIN: '+5V', EN: '+5V', GND: 'GND', VOUT: '+3V3' }, { x: -12.0, y: -9.6, rot: 90, side: 'B' });
  C('C10', '1u/16V', '+5V', 3, 4, 'U5:1', 'C0402', 'B'); C('C11', '10u/10V', '+3V3', 15, 4, 'U5:5', 'C0603', 'B'); C('C12', '100n/16V', '+3V3', 18, 4, 'U5:5', 'C0402', 'B');

  block('usb', 'USB-C', 0, 19, 24, 15, 'Configuration and firmware');
  add('J1', 'USBC', 'USB', 4, 6, 0, { VBUS: 'VBUS', CC1: 'CC1', CC2: 'CC2', DP1: 'USB_CP', DP2: 'USB_CP', DM1: 'USB_CM', DM2: 'USB_CM', GND: 'GND', SHIELD: 'GND' }, { x: -15.35, y: -1.2, rot: 90 });
  add('R6', 'R0402', '5k1', 10, 10, 0, N('CC1', 'GND'), { near: 'J1:A5' }); add('R7', 'R0402', '5k1', 12, 10, 0, N('CC2', 'GND'), { near: 'J1:B5' });
  add('U6', 'USBLC6', '', 15, 5, 0, { A1: 'USB_CP', B1: 'USB_CM', GND: 'GND', A2: 'USB_DP', B2: 'USB_DM', VBUS: 'VBUS' }, { near: 'J1:A6' });
  add('D3', 'B340A', '', 21, 8, 180, { K: '+5V', A: 'VBUS' }, { near: 'J1:A4', side: 'B' });

  C('C34', '1u/16V', 'VBUS', 18, 10, 'J1:A9');

  block('mcu', 'Flight processor', 0, 36, 40, 42, 'Runs the control loop at 8 kHz');
  add('U1', 'STM32F405', '', 21, 21, 0, { VDD: '+3V3', VBAT: '+3V3', VDDA: '+3V3A', VCAP1: 'VCAP1', VCAP2: 'VCAP2', NRST: 'NRST', BOOT0: 'BOOT0', PH0: 'XIN', PH1: 'XOUT', PA1: 'ESC_TELEM', PA2: 'GPS_RX', PA3: 'GPS_TX', PA4: 'IMU_CS', PA5: 'IMU_SCK', PA6: 'IMU_MISO', PA7: 'IMU_MOSI', PC4: 'IMU_INT', PA9: 'RC_TX', PA10: 'RC_RX', PA11: 'USB_DM', PA12: 'USB_DP', PA13: 'SWDIO', PA14: 'SWCLK', VSS: 'GND', VSSA: 'GND', PB3: 'LED_ARM', PB4: 'LED_FIX', PB5: 'CAN_RX', PB6: 'CAN_TX', PB8: 'SCL', PB9: 'SDA', PB12: 'FLASH_CS', PB13: 'FLASH_SCK', PB14: 'FLASH_MISO', PB15: 'FLASH_MOSI', PC0: 'VBAT_SENSE', PC1: 'CURR_SENSE', PC2: 'BUZZ', PC6: 'M1', PC7: 'M2', PC8: 'M3', PC9: 'M4', PC10: 'CAM_RX', PC11: 'CAM_TX', PC12: 'CAM_TRIG', PD2: 'CAM_SYNC' }, { x: 1.4, y: 1.4, rot: 0 });
  C('C13', '100n/16V', '+3V3', 2, 4, 'U1:19'); C('C14', '100n/16V', '+3V3', 4, 4, 'U1:32'); C('C15', '100n/16V', '+3V3', 6, 4, 'U1:48'); C('C16', '100n/16V', '+3V3', 8, 4, 'U1:64'); C('C17', '4u7/10V', '+3V3', 10, 4, 'U1:64', 'C0603');
  add('FB1', 'FB0603', '600R', 2, 9, 90, N('+3V3', '+3V3A'), { near: 'U1:13' }); C('C18', '1u/16V', '+3V3A', 5, 10, 'U1:13'); C('C19', '100n/16V', '+3V3A', 7, 10, 'U1:13');
  C('C20', '2u2/10V', 'VCAP1', 2, 15, 'U1:31'); C('C21', '2u2/10V', 'VCAP2', 4, 15, 'U1:47'); C('C22', '100n/16V', 'NRST', 6, 15, 'U1:7');
  add('Y1', 'XTAL', '8MHz', 5, 21, 0, { 1: 'XIN', 2: 'XOUT', GND: 'GND' }, { near: 'U1:5' }); C('C23', '12p/50V', 'XIN', 3, 24, 'Y1:1'); C('C24', '12p/50V', 'XOUT', 8, 24, 'Y1:3');
  add('R8', 'R0402', '10k', 3, 31, 0, N('BOOT0', 'GND'), { near: 'U1:60' }); add('SW1', 'BTN', 'BOOT', 6, 29, 0, N('+3V3', 'BOOT0'), { x: 9.0, y: -9.2, rot: 0 });
  add('R9', 'R0402', '1k', 33, 5, 0, N('LED_ARM', 'LED_A1'), { near: 'U1:55' }); add('D4', 'LED', 'red', 33, 8, 180, { K: 'GND', A: 'LED_A1' }, { near: 'R9:2' });
  add('R10', 'R0402', '1k', 36, 5, 0, N('LED_FIX', 'LED_A2'), { near: 'U1:56' }); add('D5', 'LED', 'blue', 36, 8, 180, { K: 'GND', A: 'LED_A2' }, { near: 'R10:2' });

  block('sense', 'Motion and altitude', 42, 10, 34, 20, 'Vibration-isolated corner of the board');
  add('U2', 'ICM42688', '', 11, 7, 0, { VDD: '+3V3', VDDIO: '+3V3', CS: 'IMU_CS', SCLK: 'IMU_SCK', SDI: 'IMU_MOSI', SDO: 'IMU_MISO', INT1: 'IMU_INT', GND: 'GND', RES7: 'GND', FSYNC: 'GND' }, { x: -8.8, y: 8.6, rot: 0 });
  C('C25', '2u2/10V', '+3V3', 19, 6, 'U2:8'); C('C26', '100n/16V', '+3V3', 21, 6, 'U2:8'); C('C27', '10n/50V', '+3V3', 23, 6, 'U2:5');
  add('U3', 'BMP388', '', 11, 16, 0, { VDD: '+3V3', VDDIO: '+3V3', SCK: 'SCL', SDI: 'SDA', SDO: 'GND', CSB: '+3V3', VSS: 'GND' }, { x: -9.4, y: -10.2, rot: 0 });
  C('C28', '100n/16V', '+3V3', 19, 15, 'U3:10'); C('C29', '100n/16V', '+3V3', 21, 15, 'U3:1'); add('R11', 'R0402', '2k2', 25, 15, 0, N('+3V3', 'SCL'), { near: 'U3:2' }); add('R12', 'R0402', '2k2', 28, 15, 0, N('+3V3', 'SDA'), { near: 'U3:4' });

  block('log', 'Flight recorder', 42, 32, 34, 10, '16 MB of flight data');
  add('U8', 'W25Q128', '', 12, 5, 0, { VCC: '+3V3', CS: 'FLASH_CS', CLK: 'FLASH_SCK', DI: 'FLASH_MOSI', GND: 'GND', DO: 'FLASH_MISO', WP: '+3V3', HOLD: '+3V3' }, { x: 4.6, y: 9.4, rot: 90, side: 'B' }); C('C30', '100n/16V', '+3V3', 23, 5, 'U8:8', 'C0402', 'B');

  block('can', 'CAN bus', 42, 44, 34, 11, 'Smart peripherals');
  add('U7', 'SN65HVD230', '', 10, 5, 0, { VCC: '+3V3', D: 'CAN_TX', R: 'CAN_RX', RS: 'GND', GND: 'GND', CANH: 'CANH', CANL: 'CANL' }, { x: -8.4, y: 6.8, rot: 0, side: 'B' }); C('C31', '100n/16V', '+3V3', 3, 5, 'U7:3', 'C0402', 'B'); add('R13', 'R0402', '120R', 19, 5, 0, N('CANH', 'CANL'), { near: 'U7:7', side: 'B' });
  add('J4', 'SH4', 'CAN', 25, 5, 0, { ...N('+5V', 'CANH', 'CANL', 'GND'), MP: 'GND' }, { x: -7.6, y: 15.9, rot: 0 });

  block('io', 'Vehicle connections', 42, 57, 58, 21, 'Every wire that leaves the board');
  add('J2', 'SH8', 'ESC', 4, 7, 0, { ...N('VBAT', 'GND', 'CURR_IN', 'ESC_TELEM', 'M1', 'M2', 'M3', 'M4'), MP: 'GND' }, { x: 15.9, y: 4.6, rot: 270 });
  add('R14', 'R0402', '100k', 13, 4, 0, N('VBAT', 'VBAT_SENSE'), { near: 'U1:8' }); add('R15', 'R0402', '10k', 13, 7, 0, N('VBAT_SENSE', 'GND'), { near: 'U1:8' }); C('C32', '100n/16V', 'VBAT_SENSE', 15, 7, 'U1:8');
  add('R16', 'R0402', '1k', 18, 4, 0, N('CURR_IN', 'CURR_SENSE'), { near: 'U1:9' }); C('C33', '100n/16V', 'CURR_SENSE', 18, 7, 'U1:9');
  add('J3', 'SH6', 'GPS', 24, 7, 0, { ...N('+5V', 'GPS_RX', 'GPS_TX', 'SCL', 'SDA', 'GND'), MP: 'GND' }, { x: -4.9, y: -15.9, rot: 180 });
  add('J5', 'SH6', 'Camera', 33, 7, 0, { ...N('+5V', 'CAM_RX', 'CAM_TX', 'CAM_TRIG', 'CAM_SYNC', 'GND'), MP: 'GND' }, { x: 5.0, y: -15.9, rot: 180 });
  add('J6', 'SH4', 'Radio', 42, 7, 0, { ...N('+5V', 'GND', 'RC_TX', 'RC_RX'), MP: 'GND' }, { x: 4.6, y: 15.9, rot: 0 });
  add('J7', 'SH5', 'Debug', 51, 7, 0, { ...N('+3V3', 'SWDIO', 'SWCLK', 'NRST', 'GND'), MP: 'GND' }, { x: 15.9, y: -6.0, rot: 270 });
  add('Q1', 'AO3400A', '', 8, 16, 0, { G: 'BUZZ', S: 'GND', D: 'BUZZ_N' }, { near: 'U1:10', side: 'B' }); add('R17', 'R0402', '10k', 4, 17, 0, N('BUZZ', 'GND'), { near: 'Q1:1', side: 'B' });
  add('D6', 'B5819W', '', 18, 13, 0, { K: '+5V', A: 'BUZZ_N' }, { near: 'P2:1', side: 'B' }); add('P1', 'PADS', 'Buzz +', 14, 14, 0, N('+5V'), { x: -16.6, y: 7.0, rot: 0, side: 'B' }); add('P2', 'PADS', 'Buzz −', 14, 16, 0, N('BUZZ_N'), { x: -14.2, y: 7.0, rot: 0, side: 'B' });
  add('TP1', 'TP', '5 V', 20, 14, 0, N('+5V'), { x: -17.7, y: -1.2, side: 'B' }); add('TP2', 'TP', '3.3 V', 20, 16, 0, N('+3V3'), { x: -17.7, y: 0.6, side: 'B' }); add('TP3', 'TP', 'GND', 20, 18, 0, N('GND'), { x: -17.7, y: -3.0, side: 'B' });
  for (const [i, [x, y]] of [[-15.25, -15.25], [15.25, -15.25], [15.25, 15.25], [-15.25, 15.25]].entries()) add('H' + (i + 1), 'HOLE', 'M3', 28 + i * 5, 16, 0, { 1: 'GND' }, { x, y, lock: true });
  add('FD1', 'FID', '', 50, 14, 0, {}, { x: -17.4, y: -9.5 }); add('FD2', 'FID', '', 50, 16, 0, {}, { x: 17.6, y: 11.35 }); add('FD3', 'FID', '', 52, 14, 0, {}, { x: 17.6, y: -11.3 });
  for (const c of comps) if (c.x != null) c.lock = true;
  return {
    id: 'fc', name: 'Flight controller', w: 38, h: 38, r: 3.6, blocks, comps, tracks: [], vias: [], qty: 1,
    planes: { In1: 'GND', In2: '+3V3' }, rules: { track: 0.13, clear: 0.127, via: 0.45, drill: 0.2, edge: 0.3, annular: 0.1, hole: 0.25 },
    classes: [{ match: '^(\\+5V|VBAT|VBUS|BUCK_SW)$', w: 0.5 }, { match: '^(\\+3V3A|VCAP)', w: 0.25 }],
    zones: [{ net: 'GND', layer: 'F', pour: true }, { net: 'GND', layer: 'In1', pour: true }, { net: '+3V3', layer: 'In2', pour: true }, { net: 'GND', layer: 'B', pour: true }],
    stack: [{ t: 'mask', h: 0.015, er: 3.8 }, { t: 'cu', n: 'F', h: 0.035 }, { t: 'pre', h: 0.21, er: 4.4 }, { t: 'cu', n: 'In1', h: 0.0152 }, { t: 'core', h: 1.065, er: 4.6 }, { t: 'cu', n: 'In2', h: 0.0152 }, { t: 'pre', h: 0.21, er: 4.4 }, { t: 'cu', n: 'B', h: 0.035 }, { t: 'mask', h: 0.015, er: 3.8 }],
    mask: 'violet'
  };
}
