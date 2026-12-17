import { checkAdmin, CORS_HEADERS, csvEscape, handleOptions, jsonResp } from './_utils.js';

export async function onRequestOptions() {
  return handleOptions();
}

export async function onRequestGet({ request, env }) {
  const auth = checkAdmin(request, env);
  if (!auth.ok) return jsonResp({ ok: false, error: auth.error }, auth.status);
  if (!env.DB) return jsonResp({ ok: false, error: 'D1 binding DB missing.' }, 500);

  const url = new URL(request.url);
  const format = (url.searchParams.get('format') || 'csv').toLowerCase();

  const subsRes = await env.DB.prepare(
    `SELECT submission_id, created_at, rater_id, rater_name, prolific_pid,
            english_level, headphone, lang, set_id, duration_sec,
            repeat_diff_n, repeat_diff_s, qc_flag, ip_hash
     FROM submissions
     ORDER BY created_at ASC`
  ).all();

  const ratingsRes = await env.DB.prepare(
    `SELECT r.submission_id, s.created_at, s.rater_id, s.rater_name, s.prolific_pid,
            s.english_level, s.headphone, s.lang, r.set_id, s.duration_sec,
            s.repeat_diff_n, s.repeat_diff_s, s.qc_flag,
            r.benchmark, r.item_id, r.tier, r.system_id, r.is_repeat,
            r.display_order, r.n_mos, r.s_mos, r.sim_mos, r.play_count, r.played_sec
     FROM ratings r
     JOIN submissions s ON r.submission_id = s.submission_id
     ORDER BY s.created_at ASC, r.id ASC`
  ).all();

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === 'json') {
    return jsonResp(
      {
        exported_at: new Date().toISOString(),
        submissions: subsRes.results || [],
        ratings: ratingsRes.results || [],
      },
      200,
      { 'Content-Disposition': `attachment; filename="mos_results_${stamp}.json"` }
    );
  }

  const cols = [
    'submission_id', 'created_at', 'rater_id', 'rater_name', 'prolific_pid',
    'english_level', 'headphone', 'lang', 'set_id', 'duration_sec',
    'repeat_diff_n', 'repeat_diff_s', 'qc_flag',
    'benchmark', 'item_id', 'tier', 'system_id', 'is_repeat',
    'display_order', 'n_mos', 's_mos', 'sim_mos', 'play_count', 'played_sec',
  ];
  const lines = [cols.join(',')];
  for (const row of ratingsRes.results || []) {
    lines.push(cols.map((c) => csvEscape(row[c])).join(','));
  }

  return new Response('\uFEFF' + lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="mos_ratings_${stamp}.csv"`,
      ...CORS_HEADERS,
    },
  });
}
