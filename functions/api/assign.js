import { handleOptions, jsonResp } from './_utils.js';

export async function onRequestOptions() {
  return handleOptions();
}

export async function onRequestGet({ env }) {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  if (env.DB) {
    try {
      const { results } = await env.DB.prepare(
        "SELECT set_id, COUNT(*) AS cnt FROM submissions WHERE set_id BETWEEN 1 AND 5 AND qc_flag = 'ok' GROUP BY set_id"
      ).all();
      for (const r of results || []) {
        if (counts[r.set_id] !== undefined) counts[r.set_id] = Number(r.cnt || 0);
      }
    } catch {
      // Fallback to uniform random if schema not initialized yet
    }
  }
  const minCount = Math.min(...Object.values(counts));
  const candidates = Object.keys(counts)
    .map(Number)
    .filter((k) => counts[k] === minCount);
  const setId = candidates[Math.floor(Math.random() * candidates.length)];
  return jsonResp({ set_id: setId, counts });
}
