import { checkAdmin, handleOptions, jsonResp } from './_utils.js';

export async function onRequestOptions() {
  return handleOptions();
}

export async function onRequestGet({ request, env }) {
  const auth = checkAdmin(request, env);
  if (!auth.ok) return jsonResp({ ok: false, error: auth.error }, auth.status);
  if (!env.DB) return jsonResp({ ok: false, error: 'D1 binding DB missing.' }, 500);

  const url = new URL(request.url);
  const onlyQcOk = url.searchParams.get('qc') !== 'all';

  const setCountsRes = await env.DB.prepare(
    `SELECT set_id,
            COUNT(*) AS total,
            SUM(CASE WHEN qc_flag = 'ok' THEN 1 ELSE 0 END) AS ok_cnt
     FROM submissions
     GROUP BY set_id
     ORDER BY set_id`
  ).all();

  const recentRes = await env.DB.prepare(
    `SELECT submission_id, created_at, rater_id, rater_name, prolific_pid,
            english_level, headphone, lang, set_id, duration_sec,
            repeat_diff_n, repeat_diff_s, qc_flag
     FROM submissions
     ORDER BY created_at DESC
     LIMIT 100`
  ).all();

  const qcWhere = onlyQcOk ? "AND s.qc_flag = 'ok'" : '';
  const ratingsRes = await env.DB.prepare(
    `SELECT r.benchmark, r.system_id, r.n_mos, r.s_mos, r.sim_mos
     FROM ratings r
     JOIN submissions s ON r.submission_id = s.submission_id
     WHERE r.is_repeat = 0 ${qcWhere}`
  ).all();

  // Compute Mean and 95% CI (1.96 * sd / sqrt(n)) in JS for clean display
  const agg = {};
  for (const row of ratingsRes.results || []) {
    const k = `${row.benchmark}::${row.system_id}`;
    if (!agg[k]) {
      agg[k] = { benchmark: row.benchmark, system_id: row.system_id, n: [], s: [], sim: [] };
    }
    agg[k].n.push(Number(row.n_mos));
    agg[k].s.push(Number(row.s_mos));
    if (row.sim_mos !== null && row.sim_mos !== undefined) {
      agg[k].sim.push(Number(row.sim_mos));
    }
  }

  function summarize(arr) {
    const n = arr.length;
    if (!n) return null;
    const mean = arr.reduce((a, b) => a + b, 0) / n;
    const variance = n > 1 ? arr.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) : 0;
    const sd = Math.sqrt(variance);
    const ci95 = n > 1 ? 1.96 * sd / Math.sqrt(n) : 0;
    return {
      n,
      mean: Number(mean.toFixed(3)),
      ci95: Number(ci95.toFixed(3)),
    };
  }

  const metrics = Object.values(agg).map((g) => ({
    benchmark: g.benchmark,
    system_id: g.system_id,
    n_mos: summarize(g.n),
    s_mos: summarize(g.s),
    sim_mos: summarize(g.sim),
  }));

  return jsonResp({
    ok: true,
    qc_filter: onlyQcOk ? 'ok_only' : 'all',
    set_counts: setCountsRes.results || [],
    recent_submissions: recentRes.results || [],
    metrics,
  });
}
