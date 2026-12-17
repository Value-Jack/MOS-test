import { handleOptions, jsonResp, notifyFeishu, sha256Short } from './_utils.js';

export async function onRequestOptions() {
  return handleOptions();
}

function isValidScore(v) {
  return Number.isInteger(v) && v >= 1 && v <= 5;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.DB) {
    return jsonResp({ ok: false, error: 'D1 database binding (DB) is not configured.' }, 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResp({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }

  const raterName = String(body.rater_name || '').trim().slice(0, 64);
  if (!raterName) {
    return jsonResp({ ok: false, error: 'Username (rater_name) is required.' }, 400);
  }

  const ratings = Array.isArray(body.ratings) ? body.ratings : [];
  if (ratings.length < 1 || ratings.length > 400) {
    return jsonResp({ ok: false, error: `Unexpected rating count: ${ratings.length}` }, 400);
  }

  const setId = Number(body.set_id);
  if (!Number.isInteger(setId) || setId < 0 || setId > 5) {
    return jsonResp({ ok: false, error: 'Invalid set_id.' }, 400);
  }

  for (const r of ratings) {
    if (!r.benchmark || !r.item_id || !r.system_id) {
      return jsonResp({ ok: false, error: 'Missing required rating identifiers.' }, 400);
    }
    if (!isValidScore(r.n_mos) || !isValidScore(r.s_mos)) {
      return jsonResp({ ok: false, error: `Invalid N-MOS or S-MOS on ${r.item_id}/${r.system_id}.` }, 400);
    }
    if (r.sim_mos !== null && r.sim_mos !== undefined && !isValidScore(r.sim_mos)) {
      return jsonResp({ ok: false, error: `Invalid Sim-MOS on ${r.item_id}/${r.system_id}.` }, 400);
    }
  }

  // Quality control metrics
  const durationSec = Math.max(0, Number(body.duration_sec || 0));
  const nonRepeat = ratings.filter((r) => !r.is_repeat);
  const repeats = ratings.filter((r) => r.is_repeat);
  let repeatDiffN = null;
  let repeatDiffS = null;
  if (repeats.length > 0) {
    const diffsN = [];
    const diffsS = [];
    for (const rep of repeats) {
      const orig = nonRepeat.find(
        (x) => x.benchmark === rep.benchmark && x.item_id === rep.item_id && x.system_id === rep.system_id
      );
      if (orig) {
        diffsN.push(Math.abs(orig.n_mos - rep.n_mos));
        diffsS.push(Math.abs(orig.s_mos - rep.s_mos));
      }
    }
    if (diffsN.length > 0) {
      repeatDiffN = diffsN.reduce((a, b) => a + b, 0) / diffsN.length;
      repeatDiffS = diffsS.reduce((a, b) => a + b, 0) / diffsS.length;
    }
  }

  const nSet = new Set(nonRepeat.map((r) => r.n_mos));
  const sSet = new Set(nonRepeat.map((r) => r.s_mos));
  const flags = [];
  if (nonRepeat.length < 40) flags.push('incomplete');
  if (durationSec < 60) flags.push('too_fast');
  if (nonRepeat.length >= 10 && nSet.size <= 1 && sSet.size <= 1) flags.push('flat_scores');
  if ((repeatDiffN !== null && repeatDiffN >= 2) || (repeatDiffS !== null && repeatDiffS >= 2)) {
    flags.push('repeat_mismatch');
  }
  const qcFlag = flags.length ? flags.join(',') : 'ok';

  const submissionId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const raterId = String(body.rater_id || submissionId.slice(0, 8)).slice(0, 64);
  const prolificPid = String(body.prolific_pid || '').slice(0, 64);
  const englishLevel = String(body.english_level || '').slice(0, 32);
  const headphone = String(body.headphone || '').slice(0, 32);
  const lang = String(body.lang || 'zh').slice(0, 12);
  const userAgent = (request.headers.get('User-Agent') || '').slice(0, 200);
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const ipHash = ip ? await sha256Short(ip + ':mos-salt-2026') : '';

  const stmts = [
    env.DB.prepare(
      `INSERT INTO submissions (
        submission_id, created_at, rater_id, rater_name, prolific_pid,
        english_level, headphone, lang, set_id, duration_sec,
        repeat_diff_n, repeat_diff_s, qc_flag, user_agent, ip_hash, raw_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      submissionId, createdAt, raterId, raterName, prolificPid,
      englishLevel, headphone, lang, setId, durationSec,
      repeatDiffN, repeatDiffS, qcFlag, userAgent, ipHash, JSON.stringify(body)
    ),
  ];

  const insertRating = env.DB.prepare(
    `INSERT INTO ratings (
      submission_id, set_id, benchmark, item_id, tier, system_id,
      is_repeat, display_order, n_mos, s_mos, sim_mos, play_count, played_sec
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const r of ratings) {
    stmts.push(
      insertRating.bind(
        submissionId,
        setId,
        String(r.benchmark),
        String(r.item_id),
        String(r.tier || ''),
        String(r.system_id),
        r.is_repeat ? 1 : 0,
        Number(r.display_order || 0),
        Number(r.n_mos),
        Number(r.s_mos),
        r.sim_mos === null || r.sim_mos === undefined ? null : Number(r.sim_mos),
        Number(r.play_count || 0),
        Number(r.played_sec || 0)
      )
    );
  }

  try {
    await env.DB.batch(stmts);
  } catch (err) {
    return jsonResp({ ok: false, error: `DB write failed: ${err.message}` }, 500);
  }

  // Optional Feishu notification (non-blocking)
  context.waitUntil(
    (async () => {
      let total = '?';
      try {
        const row = await env.DB.prepare('SELECT COUNT(*) AS c FROM submissions').first();
        total = row?.c ?? '?';
      } catch {
        // ignore
      }
      await notifyFeishu(env, '🎧 收到一份新的 MOS 盲测打分', [
        `卷号: Set ${setId === 0 ? 'ALL' : setId} | 评分条数: ${ratings.length} | 耗时: ${Math.round(durationSec)}s`,
        `听众: ${raterName || raterId} (${englishLevel || '-'}, ${headphone || '-'}) | QC: ${qcFlag}`,
        `当前累计提交: ${total} 份 | ID: ${submissionId.slice(0, 8)}`,
      ]);
    })()
  );

  const completionCode = `MANITTS-${setId}-${submissionId.slice(0, 6).toUpperCase()}`;
  return jsonResp({
    ok: true,
    submission_id: submissionId,
    set_id: setId,
    qc_flag: qcFlag,
    completion_code: completionCode,
  });
}
