(() => {
  const $ = (id) => document.getElementById(id);
  const OURS = new Set(['mani24', 'mani6', 'mani4']);
  let sysNames = {};

  function fmtCi(stat) {
    if (!stat || !stat.n) return '—';
    return `${stat.mean.toFixed(2)} ± ${stat.ci95.toFixed(2)}`;
  }

  function getToken() {
    return $('token-input').value.trim();
  }

  async function loadStats() {
    const token = getToken();
    if (!token) return;
    sessionStorage.setItem('mos_admin_token', token);
    $('admin-err').classList.add('hidden');

    const qc = $('qc-select').value;
    try {
      const resp = await fetch(`./api/stats?qc=${encodeURIComponent(qc)}`, {
        headers: { Authorization: 'Bearer ' + token },
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${resp.status}`);
      }
      renderDashboard(data);
      $('csv-btn').disabled = false;
      $('json-btn').disabled = false;
    } catch (err) {
      $('admin-err').textContent = err.message;
      $('admin-err').classList.remove('hidden');
      $('dashboard').classList.add('hidden');
    }
  }

  function renderDashboard(data) {
    $('dashboard').classList.remove('hidden');

    // Set progress pills
    const bySet = {};
    for (const r of data.set_counts) bySet[r.set_id] = r;
    const pills = [1, 2, 3, 4, 5].map((id) => {
      const r = bySet[id] || { total: 0, ok_cnt: 0 };
      return `<span class="pill">Set ${id}: 有效 ${r.ok_cnt} / 总计 ${r.total}</span>`;
    });
    if (bySet[0]) {
      pills.push(`<span class="pill">Full (All 20): 有效 ${bySet[0].ok_cnt} / 总计 ${bySet[0].total}</span>`);
    }
    $('set-pills').innerHTML = pills.join('');

    function fillTable(bm, tbodyId, hasSim) {
      const rows = data.metrics
        .filter((m) => m.benchmark === bm)
        .sort((a, b) => (b.s_mos?.mean || 0) - (a.s_mos?.mean || 0));
      const tb = $(tbodyId);
      tb.innerHTML = '';
      if (!rows.length) {
        tb.innerHTML = `<tr><td colspan="${hasSim ? 5 : 4}" class="muted" style="text-align:center;">暂无数据</td></tr>`;
        return;
      }
      for (const m of rows) {
        const tr = document.createElement('tr');
        if (OURS.has(m.system_id)) tr.className = 'ours-row';
        const cells = [
          sysNames[m.system_id] || m.system_id,
          m.n_mos?.n ?? 0,
          fmtCi(m.n_mos),
          fmtCi(m.s_mos),
        ];
        if (hasSim) cells.push(fmtCi(m.sim_mos));
        for (const c of cells) {
          const td = document.createElement('td');
          td.textContent = String(c);
          tr.appendChild(td);
        }
        tb.appendChild(tr);
      }
    }

    fillTable('textrol', 'tb-textrol', false);
    fillTable('instructttseval', 'tb-instruct', false);

    const rtb = $('tb-recent');
    rtb.innerHTML = '';
    for (const s of data.recent_submissions) {
      const tr = document.createElement('tr');
      const rep = s.repeat_diff_n === null ? '—' : `${Number(s.repeat_diff_n).toFixed(1)} / ${Number(s.repeat_diff_s).toFixed(1)}`;
      const vals = [
        s.created_at.replace('T', ' ').slice(0, 19),
        s.rater_name || s.prolific_pid || s.rater_id.slice(0, 8),
        s.set_id === 0 ? 'ALL' : `Set ${s.set_id}`,
        `${Math.round(s.duration_sec)}s`,
        rep,
        `${s.english_level || '-'} / ${s.headphone || '-'}`,
        s.qc_flag,
      ];
      for (const v of vals) {
        const td = document.createElement('td');
        td.textContent = v;
        tr.appendChild(td);
      }
      rtb.appendChild(tr);
    }
  }

  function downloadExport(fmt) {
    const token = getToken();
    if (!token) return;
    location.href = `./api/export?format=${fmt}&token=${encodeURIComponent(token)}`;
  }

  async function boot() {
    try {
      const cfg = await (await fetch('./test_config.json')).json();
      sysNames = cfg.systems || {};
    } catch {
      // ignore
    }
    const savedToken = sessionStorage.getItem('mos_admin_token');
    if (savedToken) {
      $('token-input').value = savedToken;
      loadStats();
    }
    $('load-btn').addEventListener('click', loadStats);
    $('qc-select').addEventListener('change', loadStats);
    $('token-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') loadStats();
    });
    $('csv-btn').addEventListener('click', () => downloadExport('csv'));
    $('json-btn').addEventListener('click', () => downloadExport('json'));
  }

  boot();
})();
