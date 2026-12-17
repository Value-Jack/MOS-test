(() => {
  const STORAGE_KEY = 'manitts_mos_state_v1';
  const I18N = {
    zh: {
      brand: '🎧 指令语音合成盲测平台 (MOS Test)',
      switchLang: 'English',
      wTitle: '指令可控语音合成主观盲测（MOS）',
      wDesc: '请佩戴耳机并在安静环境中完成盲测。每一页对应 1 句话，你将听到多个匿名语音合成系统的输出（随机乱序），请根据「朗读文本」和「风格指令」逐条试听并打 1–5 分。系统会自动保存进度。',
      rubrics: [
        ['N-MOS（自然度与音质）', '语音是否自然流畅、清晰、像真人说话，有无机械杂音、吞字、错读或怪异停顿。'],
        ['S-MOS（风格指令符合度）', '是否准确、生动地表现出「风格指令」要求的情绪、性别、音高、语速、音量或角色语气。'],
        ['Sim-MOS（音色相似度，部分题目）', '仅在带「参考原声」的题目中出现：合成语音的说话人音色与顶部中性参考原声是否像同一个人（忽略情绪变化）。'],
      ],
      legend: '评分刻度：1 = 很差 (Bad) · 2 = 较差 (Poor) · 3 = 一般 (Fair) · 4 = 较好 (Good) · 5 = 极好 (Excellent)',
      lblName: '用户名（必填）',
      namePh: '请输入用户名（如姓名、学号或昵称）',
      nameRequiredErr: '请先输入用户名再开始测听。',
      lblEng: '英语听力水平',
      lblHp: '当前播放设备（推荐耳机）',
      startNew: '开始盲测 →',
      startResume: '继续上次进度 →',
      resetBtn: '清空重测',
      setInfo: (setLabel, nItems, nClips) => `当前分配：${setLabel}（共 ${nItems} 句，${nClips} 条短音频，预计 8–10 分钟）`,
      resumeBanner: (done, total) => `检测到上次未完成的进度（已完成 ${done}/${total} 条音频），点击「继续上次进度」可无缝恢复。`,
      stepPill: (i, n) => `第 ${i} / ${n} 句`,
      lblJump: '跳转至',
      jumpOpt: (i, tag, done, total) => `第 ${i} 句 · ${tag} (${done}/${total})`,
      bmTextrol: 'Part A · TextrolSpeech（单句属性控制）',
      bmInstruct: (tier) => `Part B · InstructTTSEval（${tier === 'DSD' ? '直接风格描述 DSD' : '角色扮演 RP'}）`,
      clipCount: (done, total) => `本句已完成 ${done} / ${total} 条`,
      lblTargetText: '朗读文本 (Target Text)',
      lblStylePrompt: '风格指令 (Style Instruction)',
      lblRefTitle: '参考说话人原声（中性朗读 Neutral Reference）',
      lblRefHint: '请先听一遍参考原声。下方标有「Sim-MOS」的音频需额外评价音色是否与该参考说话人一致（不看情绪，只看声线）。',
      refNeed: '请先试听参考原声',
      refDone: '✓ 已试听参考原声',
      audioLabel: (k) => `候选音频 #${k}`,
      playNeed: '请先播放音频以解锁打分',
      playDone: '✓ 已试听',
      nLabel: 'N-MOS（自然度与音质）',
      sLabel: 'S-MOS（风格指令符合度）',
      simLabel: 'Sim-MOS（与参考原声的音色相似度）',
      simNeedRef: '需先试听顶部参考原声',
      prevBtn: '← 上一句',
      nextBtn: '下一句 →',
      submitBtn: '提交全部打分 ✓',
      submitting: '正在提交...',
      noRatingsErr: '请至少完成 1 条音频的打分后再提交。',
      partialConfirm: (done, total) => `当前已完成 ${done} / ${total} 条音频，还有 ${total - done} 条未打分。确定直接提交已完成的打分吗？`,
      footerOk: '本句已全部完成，可继续。',
      footerTodo: (n) => `本句剩余 ${n} 条待评`,
      dTitle: '感谢测听，辛苦您了！',
      dDescOk: '你的全部打分已安全存入服务器，请保留下方完成码（如需报酬/核验可发送给实验组织者）：',
      dDescFail: '服务器暂时未能接收（可能尚未绑定 D1 或网络受限），但你的全部打分已完整保存在浏览器中！请点击下方「下载本地评分备份 (JSON)」发送给实验组织者，或稍后点击重试。',
      tmTitle: '感谢测听，辛苦您了！',
      tmSub: (name) => `${name ? name + '，' : ''}你的评分已成功提交，非常感谢你的耐心与支持！`,
      tmBtn: '收下比心 💗',
      downloadBtn: '下载本地评分备份 (JSON)',
      retryBtn: '重新提交到服务器',
      topWelcome: '准备开始',
      topDone: '已完成',
      topProgress: (done, total) => `总进度 ${done} / ${total}`,
    },
    en: {
      brand: '🎧 Instruction-Following TTS Listening Test (MOS)',
      switchLang: '中文',
      wTitle: 'Blind Listening Evaluation for Instruction-Following TTS',
      wDesc: 'Please wear headphones in a quiet environment. Each page presents 1 sentence synthesized by multiple anonymous TTS systems in randomized order. Listen carefully and rate each clip from 1 to 5 based on the Target Text and Style Instruction. Progress is auto-saved locally.',
      rubrics: [
        ['N-MOS (Naturalness & Quality)', 'How natural, fluent, clear, and human-like the speech sounds, free of robotic artifacts, glitches, or mispronunciations.'],
        ['S-MOS (Style Instruction Adherence)', 'How accurately and vividly the speech follows the requested emotion, gender, pitch, speed, energy, or role/persona in the Style Instruction.'],
        ['Sim-MOS (Speaker Similarity, selected clips)', 'Shown on neutral-reference items: how closely the speaker identity matches the Neutral Reference clip at the top (ignoring emotion/style differences).'],
      ],
      legend: 'Scale: 1 = Bad · 2 = Poor · 3 = Fair · 4 = Good · 5 = Excellent',
      lblName: 'Username (required)',
      namePh: 'Enter your username (name or ID)',
      nameRequiredErr: 'Please enter your username before starting.',
      lblEng: 'English Listening Proficiency',
      lblHp: 'Playback Device (Headphones recommended)',
      startNew: 'Start Test →',
      startResume: 'Resume Progress →',
      resetBtn: 'Reset',
      setInfo: (setLabel, nItems, nClips) => `Assigned: ${setLabel} (${nItems} sentences, ${nClips} short clips, ~8–10 min)`,
      resumeBanner: (done, total) => `Saved progress found (${done}/${total} clips rated). Click "Resume Progress" to continue.`,
      stepPill: (i, n) => `Sentence ${i} / ${n}`,
      lblJump: 'Jump to',
      jumpOpt: (i, tag, done, total) => `#${i} · ${tag} (${done}/${total})`,
      bmTextrol: 'Part A · TextrolSpeech (Attribute Control)',
      bmInstruct: (tier) => `Part B · InstructTTSEval (${tier === 'DSD' ? 'Direct Style Description' : 'Role-Play'})`,
      clipCount: (done, total) => `Rated ${done} / ${total} on this page`,
      lblTargetText: 'Target Text',
      lblStylePrompt: 'Style Instruction',
      lblRefTitle: 'Neutral Reference Speaker Audio',
      lblRefHint: 'Play this neutral reference first. For clips asking Sim-MOS below, rate whether the voice sounds like the same speaker (ignoring emotional style changes).',
      refNeed: 'Play reference first',
      refDone: '✓ Reference played',
      audioLabel: (k) => `Audio Sample #${k}`,
      playNeed: 'Play audio to unlock rating',
      playDone: '✓ Listened',
      nLabel: 'N-MOS (Naturalness & Quality)',
      sLabel: 'S-MOS (Style Instruction Match)',
      simLabel: 'Sim-MOS (Speaker Similarity to Ref)',
      simNeedRef: 'Play top reference audio first',
      prevBtn: '← Previous',
      nextBtn: 'Next Sentence →',
      submitBtn: 'Submit All Ratings ✓',
      submitting: 'Submitting...',
      noRatingsErr: 'Please complete at least 1 audio rating before submitting.',
      partialConfirm: (done, total) => `You have rated ${done} / ${total} clips (${total - done} remaining). Submit the completed ratings anyway?`,
      footerOk: 'Page complete!',
      footerTodo: (n) => `${n} clip(s) remaining on this page`,
      dTitle: 'Thank You for Listening!',
      dDescOk: 'All ratings have been recorded on the server. Keep your completion code below if needed for verification:',
      dDescFail: 'Could not reach the server right now, but all your ratings are safely preserved! Click "Download Backup JSON" below and send it to the researcher, or retry submitting.',
      tmTitle: 'Thank You for Listening!',
      tmSub: (name) => `${name ? name + ', your ' : 'Your '}ratings have been submitted. We truly appreciate your time and effort!`,
      tmBtn: 'Awesome 💗',
      downloadBtn: 'Download Backup JSON',
      retryBtn: 'Retry Server Submit',
      topWelcome: 'Ready',
      topDone: 'Completed',
      topProgress: (done, total) => `Progress ${done} / ${total}`,
    },
  };

  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  let config = null;
  let state = null;
  let currentAudio = null;
  let lastPayload = null;

  function seededRng(seedStr) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return () => {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleSeeded(arr, seedStr) {
    const out = arr.slice();
    const rnd = seededRng(seedStr);
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function genId() {
    if (crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'r-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function buildPagesForSet(setId, seed) {
    let itemKeys;
    if (setId === 0) {
      itemKeys = config.sets.flatMap((s) => s.item_keys);
    } else {
      const found = config.sets.find((s) => s.set_id === setId) || config.sets[0];
      itemKeys = found.item_keys.slice();
    }

    // Keep Textrol first, then InstructTTSEval, randomized within each benchmark
    const tKeys = shuffleSeeded(itemKeys.filter((k) => k.startsWith('textrol:')), seed + ':t');
    const iKeys = shuffleSeeded(itemKeys.filter((k) => k.startsWith('instructttseval:')), seed + ':i');
    const orderedKeys = [...tKeys, ...iKeys];

    return orderedKeys.map((itemKey) => {
      const item = config.items[itemKey];
      const baseClips = item.clips.map((c) => ({ ...c, is_repeat: false, slot_id: `${itemKey}::${c.sys}::0` }));
      const shuffled = shuffleSeeded(baseClips, `${seed}:${itemKey}`);
      return {
        item_key: itemKey,
        clips: shuffled.map((c, idx) => ({ ...c, display_order: idx + 1 })),
      };
    });
  }

  function totalClipsCount() {
    return state.pages.reduce((sum, p) => sum + p.clips.length, 0);
  }

  function isSlotComplete(page, clip) {
    const r = state.ratings[clip.slot_id];
    if (!r) return false;
    if (!r.n_mos || !r.s_mos) return false;
    if (clip.rate_sim && !r.sim_mos) return false;
    return true;
  }

  function totalDoneCount() {
    let n = 0;
    for (const p of state.pages) {
      for (const c of p.clips) {
        if (isSlotComplete(p, c)) n++;
      }
    }
    return n;
  }

  function T() {
    return I18N[state.lang] || I18N.zh;
  }

  function renderWelcome() {
    const t = T();
    $('brand-title').textContent = t.brand;
    $('lang-btn').textContent = t.switchLang;
    $('w-title').textContent = t.wTitle;
    $('w-desc').textContent = t.wDesc;
    $('w-legend').textContent = t.legend;
    $('lbl-name').textContent = t.lblName;
    $('rater-name').placeholder = t.namePh;
    $('lbl-eng').textContent = t.lblEng;
    $('lbl-hp').textContent = t.lblHp;
    $('reset-btn').textContent = t.resetBtn;

    $('w-rubric').innerHTML = t.rubrics
      .map(([title, desc]) => `<div class="rubric-item"><h3>${title}</h3><p class="small muted">${desc}</p></div>`)
      .join('');

    $('rater-name').value = state.rater_name || '';
    $('english-level').value = state.english_level || 'intermediate';
    $('headphone').value = state.headphone || 'headphones';

    const done = totalDoneCount();
    const total = totalClipsCount();
    const setLabel = state.set_id === 0 ? 'Full (All 20)' : `Set ${state.set_id} / 5`;
    $('w-set-info').textContent = t.setInfo(setLabel, state.pages.length, total);

    if (done > 0) {
      $('resume-banner').textContent = t.resumeBanner(done, total);
      $('resume-banner').classList.remove('hidden');
      $('start-btn').textContent = t.startResume;
      $('reset-btn').classList.remove('hidden');
    } else {
      $('resume-banner').classList.add('hidden');
      $('start-btn').textContent = t.startNew;
      $('reset-btn').classList.add('hidden');
    }
    $('start-btn').disabled = false;
    $('top-progress').textContent = done > 0 ? t.topProgress(done, total) : t.topWelcome;
  }

  function stopCurrentAudio(exceptEl) {
    if (currentAudio && currentAudio !== exceptEl && !currentAudio.paused) {
      currentAudio.pause();
    }
    currentAudio = exceptEl || null;
  }

  function renderTask() {
    const t = T();
    $('brand-title').textContent = t.brand;
    $('lang-btn').textContent = t.switchLang;
    $('t-legend').textContent = t.legend;
    $('lbl-target-text').textContent = t.lblTargetText;
    $('lbl-style-prompt').textContent = t.lblStylePrompt;
    $('lbl-ref-title').textContent = t.lblRefTitle;
    $('lbl-ref-hint').textContent = t.lblRefHint;
    $('t-error').classList.add('hidden');

    const page = state.pages[state.page_idx];
    const item = config.items[page.item_key];
    const isLast = state.page_idx === state.pages.length - 1;

    $('t-step-pill').textContent = t.stepPill(state.page_idx + 1, state.pages.length);
    $('t-bm-pill').textContent = item.benchmark === 'textrol' ? t.bmTextrol : t.bmInstruct(item.tier);
    $('lbl-jump').textContent = t.lblJump;
    $('t-target-text').textContent = item.text;
    $('t-style-prompt').textContent = item.style_prompt;
    $('prev-btn').textContent = t.prevBtn;
    $('prev-btn').disabled = state.page_idx === 0;
    $('next-btn').textContent = isLast ? t.submitBtn : t.nextBtn;

    // Reference audio box (InstructTTSEval only)
    const refBox = $('t-ref-box');
    const refAudio = $('t-ref-audio');
    if (item.ref_url) {
      refBox.classList.remove('hidden');
      refAudio.src = item.ref_url;
      const updateRefStatus = () => {
        const played = !!state.ref_played[page.item_key];
        $('t-ref-status').textContent = played ? t.refDone : t.refNeed;
        $('t-ref-status').className = played ? 'pill ok' : 'pill warn';
      };
      updateRefStatus();
      refAudio.onplay = () => stopCurrentAudio(refAudio);
      refAudio.ontimeupdate = () => {
        const threshold = Math.min(1.0, (refAudio.duration || 2) * 0.45);
        if (!state.ref_played[page.item_key] && refAudio.currentTime >= threshold) {
          state.ref_played[page.item_key] = true;
          saveState();
          updateRefStatus();
          refreshClipLocks();
        }
      };
      refAudio.onended = () => {
        if (!state.ref_played[page.item_key]) {
          state.ref_played[page.item_key] = true;
          saveState();
          updateRefStatus();
          refreshClipLocks();
        }
      };
    } else {
      refBox.classList.add('hidden');
      refAudio.removeAttribute('src');
    }

    const listEl = $('clip-list');
    listEl.innerHTML = '';

    page.clips.forEach((clip, idx) => {
      const rec = state.ratings[clip.slot_id] || {
        n_mos: null,
        s_mos: null,
        sim_mos: null,
        unlocked: false,
        play_count: 0,
        played_sec: 0,
      };
      state.ratings[clip.slot_id] = rec;

      const card = document.createElement('div');
      card.className = 'clip-card' + (isSlotComplete(page, clip) ? ' done' : '');
      card.dataset.slotId = clip.slot_id;

      const head = document.createElement('div');
      head.className = 'clip-head';
      head.innerHTML = `<span class="clip-title">${t.audioLabel(idx + 1)}</span>`;
      const badge = document.createElement('span');
      badge.className = rec.unlocked ? 'pill ok' : 'pill warn';
      badge.textContent = rec.unlocked ? t.playDone : t.playNeed;
      head.appendChild(badge);
      card.appendChild(head);

      const audio = document.createElement('audio');
      audio.controls = true;
      audio.preload = 'metadata';
      audio.src = clip.url;
      let lastTime = 0;
      audio.addEventListener('play', () => {
        stopCurrentAudio(audio);
        rec.play_count = (rec.play_count || 0) + 1;
        lastTime = audio.currentTime || 0;
        saveState();
      });
      audio.addEventListener('timeupdate', () => {
        const dt = audio.currentTime - lastTime;
        if (dt > 0 && dt < 1.5) {
          rec.played_sec = Number(((rec.played_sec || 0) + dt).toFixed(2));
        }
        lastTime = audio.currentTime;
        const threshold = Math.min(1.0, (audio.duration || clip.dur || 2) * 0.45);
        if (!rec.unlocked && audio.currentTime >= threshold) {
          rec.unlocked = true;
          badge.className = 'pill ok';
          badge.textContent = t.playDone;
          saveState();
          refreshClipLocks();
        }
      });
      audio.addEventListener('ended', () => {
        if (!rec.unlocked) {
          rec.unlocked = true;
          badge.className = 'pill ok';
          badge.textContent = t.playDone;
          saveState();
          refreshClipLocks();
        }
      });
      card.appendChild(audio);

      const rowsWrap = document.createElement('div');
      rowsWrap.className = 'rate-rows';

      const dims = [
        ['n_mos', t.nLabel, false],
        ['s_mos', t.sLabel, false],
      ];
      if (clip.rate_sim) {
        dims.push(['sim_mos', t.simLabel, true]);
      }

      for (const [dimKey, label, needsRef] of dims) {
        const row = document.createElement('div');
        row.className = 'rate-row';
        row.dataset.slotId = clip.slot_id;
        row.dataset.needsRef = needsRef ? '1' : '0';

        const lbl = document.createElement('span');
        lbl.className = 'rate-label';
        lbl.textContent = label;
        row.appendChild(lbl);

        const btns = document.createElement('div');
        btns.className = 'rate-btns';
        for (let val = 1; val <= 5; val++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'score-btn' + (rec[dimKey] === val ? ' selected' : '');
          b.textContent = String(val);
          b.addEventListener('click', () => {
            rec[dimKey] = val;
            for (const sib of btns.querySelectorAll('.score-btn')) {
              sib.classList.toggle('selected', Number(sib.textContent) === val);
            }
            card.classList.toggle('done', isSlotComplete(page, clip));
            card.classList.remove('missing-flash');
            saveState();
            updatePageProgress();
          });
          btns.appendChild(b);
        }
        row.appendChild(btns);
        rowsWrap.appendChild(row);
      }

      card.appendChild(rowsWrap);
      listEl.appendChild(card);
    });

    refreshClipLocks();
    updatePageProgress();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function refreshClipLocks() {
    const page = state.pages[state.page_idx];
    const refPlayed = !config.items[page.item_key].ref_url || !!state.ref_played[page.item_key];
    for (const row of $('clip-list').querySelectorAll('.rate-row')) {
      const rec = state.ratings[row.dataset.slotId];
      const needsRef = row.dataset.needsRef === '1';
      const unlocked = !!(rec && rec.unlocked) && (!needsRef || refPlayed);
      row.classList.toggle('locked', !unlocked);
      for (const b of row.querySelectorAll('.score-btn')) {
        b.disabled = !unlocked;
      }
    }
  }

  function jumpToPage(targetIdx) {
    const nextIdx = Math.max(0, Math.min(state.pages.length - 1, Number(targetIdx)));
    if (nextIdx === state.page_idx) return;
    stopCurrentAudio(null);
    state.page_idx = nextIdx;
    saveState();
    renderTask();
  }

  function renderJumpNav() {
    const t = T();
    const sel = $('jump-select');
    const pillsEl = $('jump-pills');
    sel.innerHTML = '';
    pillsEl.innerHTML = '';

    state.pages.forEach((pg, i) => {
      const it = config.items[pg.item_key];
      const tag = it.benchmark === 'textrol' ? 'Textrol' : it.tier;
      const done = pg.clips.filter((c) => isSlotComplete(pg, c)).length;
      const total = pg.clips.length;

      const opt = new Option(t.jumpOpt(i + 1, tag, done, total), String(i));
      if (i === state.page_idx) opt.selected = true;
      sel.add(opt);

      const b = document.createElement('button');
      b.type = 'button';
      let cls = 'jump-pill';
      if (i === state.page_idx) cls += ' active';
      else if (done === total && total > 0) cls += ' done';
      else if (done > 0) cls += ' partial';
      b.className = cls;
      b.textContent = done === total && total > 0 && i !== state.page_idx ? `${i + 1}✓` : String(i + 1);
      b.title = t.jumpOpt(i + 1, tag, done, total);
      b.addEventListener('click', () => jumpToPage(i));
      pillsEl.appendChild(b);
    });
  }

  function updatePageProgress() {
    const t = T();
    const page = state.pages[state.page_idx];
    const pageDone = page.clips.filter((c) => isSlotComplete(page, c)).length;
    const pageTotal = page.clips.length;
    const allDone = totalDoneCount();
    const allTotal = totalClipsCount();

    $('t-clip-count').textContent = t.clipCount(pageDone, pageTotal);
    $('t-progress-fill').style.width = `${Math.round((allDone / allTotal) * 100)}%`;
    $('top-progress').textContent = t.topProgress(allDone, allTotal);

    const rem = pageTotal - pageDone;
    $('footer-status').textContent = rem === 0 ? t.footerOk : t.footerTodo(rem);
    renderJumpNav();
  }

  function buildSubmissionPayload() {
    const durationSec = Math.round((Date.now() - state.started_at) / 1000);
    const ratings = [];
    for (const page of state.pages) {
      const item = config.items[page.item_key];
      for (const clip of page.clips) {
        if (!isSlotComplete(page, clip)) continue;
        const rec = state.ratings[clip.slot_id];
        ratings.push({
          benchmark: item.benchmark,
          item_id: item.id,
          tier: item.tier,
          system_id: clip.sys,
          is_repeat: !!clip.is_repeat,
          display_order: clip.display_order,
          n_mos: rec.n_mos,
          s_mos: rec.s_mos,
          sim_mos: clip.rate_sim ? rec.sim_mos : null,
          play_count: rec.play_count || 0,
          played_sec: rec.played_sec || 0,
        });
      }
    }
    return {
      version: config.version,
      rater_id: state.rater_id,
      rater_name: state.rater_name,
      prolific_pid: state.prolific_pid,
      english_level: state.english_level,
      headphone: state.headphone,
      lang: state.lang,
      set_id: state.set_id,
      duration_sec: durationSec,
      ratings,
    };
  }

  async function submitToServer() {
    const t = T();
    lastPayload = buildSubmissionPayload();
    $('next-btn').disabled = true;
    $('next-btn').textContent = t.submitting;
    $('retry-submit-btn').disabled = true;

    let ok = false;
    let resData = null;
    let errMsg = '';
    try {
      const resp = await fetch('./api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lastPayload),
      });
      resData = await resp.json().catch(() => ({}));
      if (resp.ok && resData.ok) {
        ok = true;
      } else {
        errMsg = resData.error || `HTTP ${resp.status}`;
      }
    } catch (e) {
      errMsg = e.message || 'Network error';
    }

    $('screen-task').classList.add('hidden');
    $('screen-done').classList.remove('hidden');
    $('d-title').textContent = t.dTitle;
    $('download-json-btn').textContent = t.downloadBtn;
    $('retry-submit-btn').textContent = t.retryBtn;
    $('top-progress').textContent = t.topDone;

    if (ok) {
      state.submitted = true;
      state.completion_code = resData.completion_code;
      saveState();
      $('d-desc').textContent = t.dDescOk;
      $('d-code').textContent = resData.completion_code;
      $('d-code').classList.remove('hidden');
      $('d-status-banner').className = 'banner ok';
      $('d-status-banner').textContent = `Submission ID: ${resData.submission_id} | Set ${resData.set_id} | QC: ${resData.qc_flag}`;
      $('retry-submit-btn').classList.add('hidden');

      // Show animated heart thank-you modal
      $('tm-title').textContent = t.tmTitle;
      $('tm-sub').textContent = t.tmSub(state.rater_name);
      $('tm-code').textContent = resData.completion_code;
      $('tm-code').classList.remove('hidden');
      $('tm-close-btn').textContent = t.tmBtn;
      $('thanks-modal').classList.remove('hidden');
    } else {
      $('d-desc').textContent = t.dDescFail;
      $('d-code').classList.add('hidden');
      $('d-status-banner').className = 'banner err';
      $('d-status-banner').textContent = `Server message: ${errMsg}`;
      $('retry-submit-btn').classList.remove('hidden');
      $('retry-submit-btn').disabled = false;
    }
  }

  function downloadBackup() {
    const payload = lastPayload || buildSubmissionPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mos_backup_set${payload.set_id}_${payload.rater_id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function initNewState() {
    const qSet = params.get('set');
    let setId = null;
    if (qSet === 'all') {
      setId = 0;
    } else if (qSet && /^[1-5]$/.test(qSet)) {
      setId = Number(qSet);
    } else {
      try {
        const r = await fetch('./api/assign');
        if (r.ok) {
          const d = await r.json();
          if (d.set_id >= 1 && d.set_id <= 5) setId = d.set_id;
        }
      } catch {
        // local/offline fallback
      }
      if (setId === null) setId = 1 + Math.floor(Math.random() * 5);
    }

    const raterId = genId();
    const qLang = params.get('lang');
    const lang = qLang === 'en' || qLang === 'zh'
      ? qLang
      : (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
    const pid = params.get('PROLIFIC_PID') || params.get('pid') || '';

    state = {
      version: config.version,
      rater_id: raterId,
      rater_name: pid,
      prolific_pid: pid,
      english_level: 'intermediate',
      headphone: 'headphones',
      lang,
      set_id: setId,
      page_idx: 0,
      started_at: Date.now(),
      submitted: false,
      ref_played: {},
      ratings: {},
      pages: buildPagesForSet(setId, raterId),
    };
    saveState();
  }

  async function boot() {
    const resp = await fetch('./test_config.json');
    config = await resp.json();

    const saved = loadSavedState();
    const qSet = params.get('set');
    const reqSet = qSet === 'all' ? 0 : (qSet && /^[1-5]$/.test(qSet) ? Number(qSet) : null);

    if (
      saved &&
      saved.version === config.version &&
      !saved.submitted &&
      (reqSet === null || saved.set_id === reqSet)
    ) {
      state = saved;
      // Strip legacy hidden repeat clip if restored from an older localStorage session
      let stripped = false;
      for (const pg of state.pages || []) {
        const before = pg.clips.length;
        pg.clips = pg.clips.filter((c) => !c.is_repeat);
        if (pg.clips.length !== before) stripped = true;
      }
      if (stripped) saveState();
      const qLang = params.get('lang');
      if (qLang === 'en' || qLang === 'zh') state.lang = qLang;
    } else {
      await initNewState();
    }

    const qPage = Number(params.get('page'));
    if (Number.isInteger(qPage) && qPage >= 1 && qPage <= state.pages.length) {
      state.page_idx = qPage - 1;
      saveState();
    }

    renderWelcome();

    $('lang-btn').addEventListener('click', () => {
      state.lang = state.lang === 'zh' ? 'en' : 'zh';
      saveState();
      if (!$('screen-welcome').classList.contains('hidden')) renderWelcome();
      else if (!$('screen-task').classList.contains('hidden')) renderTask();
    });

    $('reset-btn').addEventListener('click', async () => {
      localStorage.removeItem(STORAGE_KEY);
      await initNewState();
      renderWelcome();
    });

    $('rater-name').addEventListener('input', () => {
      $('welcome-err').classList.add('hidden');
    });
    $('rater-name').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !$('start-btn').disabled) $('start-btn').click();
    });

    $('start-btn').addEventListener('click', () => {
      const name = $('rater-name').value.trim();
      if (!name) {
        $('welcome-err').textContent = T().nameRequiredErr;
        $('welcome-err').classList.remove('hidden');
        $('rater-name').focus();
        return;
      }
      $('welcome-err').classList.add('hidden');
      state.rater_name = name;
      state.english_level = $('english-level').value;
      state.headphone = $('headphone').value;
      if (!state.started_at) state.started_at = Date.now();
      saveState();
      $('screen-welcome').classList.add('hidden');
      $('screen-task').classList.remove('hidden');
      renderTask();
    });

    $('jump-select').addEventListener('change', (e) => {
      jumpToPage(Number(e.target.value));
    });

    $('prev-btn').addEventListener('click', () => {
      stopCurrentAudio(null);
      if (state.page_idx > 0) {
        state.page_idx--;
        saveState();
        renderTask();
      }
    });

    $('next-btn').addEventListener('click', () => {
      stopCurrentAudio(null);
      $('t-error').classList.add('hidden');

      if (state.page_idx < state.pages.length - 1) {
        state.page_idx++;
        saveState();
        renderTask();
        return;
      }

      const done = totalDoneCount();
      const total = totalClipsCount();
      if (done === 0) {
        $('t-error').textContent = T().noRatingsErr;
        $('t-error').classList.remove('hidden');
        $('t-error').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (done < total && !window.confirm(T().partialConfirm(done, total))) {
        return;
      }
      submitToServer();
    });

    $('download-json-btn').addEventListener('click', downloadBackup);
    $('retry-submit-btn').addEventListener('click', submitToServer);
    const closeThanksModal = () => $('thanks-modal').classList.add('hidden');
    $('tm-close-btn').addEventListener('click', closeThanksModal);
    $('thanks-modal').addEventListener('click', (e) => {
      if (e.target === $('thanks-modal')) closeThanksModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('thanks-modal').classList.contains('hidden')) closeThanksModal();
    });
  }

  boot().catch((err) => {
    $('w-desc').textContent = 'Failed to load test_config.json: ' + err.message;
  });
})();
