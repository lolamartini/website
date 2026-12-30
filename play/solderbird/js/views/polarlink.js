// Linking PolarTrace, a separate lens design program, by its folder. Used by the lens dialog and "Connect an AI app".
import { h, clear, toast } from '../core/ui.js'; import { polarStatus, linkPolar } from '../sim/optics.js';
const FOUND = { linked: 'Linked folder', beside: 'Found next to Solderbird', installed: 'Installed in Python', file: 'Set in mcp-servers.json' };
/** A short panel that says whether PolarTrace can run and lets the user link its folder. done runs after every change. */
export function polarLink(done) {
  const box = h('div.polarlink'), draw = s => {
    const err = h('p.bad', { role: 'alert' }), inp = h('input', { type: 'text', spellcheck: false, value: s.how === 'linked' ? s.folder : '', placeholder: navigator.platform?.startsWith('Win') ? 'C:\\Users\\you\\polartrace' : '/home/you/polartrace', 'aria-label': 'PolarTrace folder', style: { flex: '1 1 220px', minWidth: 0 }, onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); set(inp.value.trim()); } } });
    const set = async v => { err.textContent = ''; if (v === '' && s.how !== 'linked' && s.how !== 'beside' && s.how !== 'installed') { err.textContent = 'Paste the folder first.'; return; } try { const n = await linkPolar(v); draw(n); toast(n.message); done?.(n); } catch (e) { err.textContent = e.message; } };
    const row = { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', margin: '8px 0' }, copy = t => h('button', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Select the text and copy it by hand.', 'bad'); } } }, 'Copy');
    clear(box).append(h('p', { class: s.state === 'ready' ? 'ok' : '' }, s.message), s.folder ? h('p.note', { style: { overflowWrap: 'anywhere' } }, `${FOUND[s.how]}: ${s.folder}`) : null, s.command ? h('div', { style: row }, h('code', s.command), copy(s.command), h('button', { type: 'button', onclick: refresh }, 'Check again')) : null,
      s.state === 'none' ? h('p.note', 'PolarTrace is separate, free software for lens design. Clone it next to the Solderbird folder and it is found by itself, or paste its folder here. ', h('a', { href: s.repository, target: '_blank', rel: 'noopener' }, 'PolarTrace on GitHub')) : null,
      s.how === 'file' ? null : h('div', { style: row }, inp, h('button', { type: 'button', onclick: () => set(inp.value.trim()) }, 'Link folder'), s.state === 'ready' || s.how === 'linked' ? h('button.ghost', { type: 'button', onclick: () => set('') }, 'Unlink') : null, s.how === 'off' || s.how === 'linked' ? h('button.ghost', { type: 'button', onclick: () => set(null) }, 'Look for it') : null), err);
  };
  async function refresh() { try { const s = await polarStatus(); draw(s); done?.(s); } catch (e) { clear(box).append(h('p.note', e.message)); } } refresh(); return box;
}
