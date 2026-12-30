// The warning shown in Make, in every package and in the build guides. The README says the same at more length.
export const SAFETY = {
  title: 'Early experiment: build with extreme caution',
  short: 'Nothing designed in Solderbird has been built and tested yet. Passing every check here does not make a design safe. Have a qualified engineer review it before you order or power anything.',
  steps: [
    'Have a qualified electronics engineer review the design before you order it, and build one before you build more.',
    'Power it up for the first time from a current-limited bench supply, not a battery. Stay with it, and cut the power if anything gets hot, smells or draws more current than expected.',
    'Lithium batteries can catch fire. Use protected cells and the right charger, never leave one charging alone, and keep it away from anything that burns.',
    'Drones: take the propellers off for all work on the bench. Make first flights low, far from people, and follow your local rules.',
    'Headsets and glasses: do not wear one until its battery, heat and light output have been measured and found safe.',
    'Never use a design from here for mains voltage, medical equipment or anything else where a fault could injure someone.',
  ],
  risk: 'You build at your own risk. Solderbird comes without any warranty.',
};
export const safetyText = () => [SAFETY.title, '', SAFETY.short, '', ...SAFETY.steps.map(s => '- ' + s), '', SAFETY.risk].join('\r\n') + '\r\n';
export const safetyHtml = () => `<div style="border:2px solid #cf2233;padding:12px 16px;margin:18px 0;break-inside:avoid"><b style="color:#cf2233;font-size:17px">${SAFETY.title}</b><p style="margin:6px 0">${SAFETY.short}</p><ul style="margin:6px 0;padding-left:20px">${SAFETY.steps.map(s => `<li>${s}</li>`).join('')}</ul><p style="margin:6px 0 0">${SAFETY.risk}</p></div>`;
