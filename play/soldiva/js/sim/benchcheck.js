// Runs every bench circuit of a board quietly and reports the measurements that miss their limit.
import { decks } from './decks.js'; import { job } from '../core/store.js';
const seen = new Map();
export async function benchFaults(b, project, ev) {
  const D = decks(b, { ...project, ev }), out = []; for (const d of D) { const key = d.deck; let r = seen.get(key); if (!r) { try { const q = await job('proof-' + b.id + d.id, 'spice', { deck: d.deck, params: {}, mode: d.ac ? 'ac' : undefined }), res = q.tran || q.ac || q.op; res.meta = q.meta || []; d.expand?.(res); r = d.measure(res).filter(m => m.ok === false).map(m => ({ deck: d.id, title: d.title, name: m.name, v: m.v, unit: m.unit })); } catch (e) { if (e.message === 'superseded') return null; r = [{ deck: d.id, title: d.title, name: 'could not be simulated', v: null }]; } if (seen.size > 80) seen.clear(); seen.set(key, r); } out.push(...r); } return out;
}
