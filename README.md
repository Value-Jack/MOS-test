# Pocket Instruct TTS (ManiTTS) · MOS 盲测网站（Cloudflare Pages + D1）

本目录是一套开箱即用的 **Cloudflare Pages + Pages Functions + D1** 盲测打分平台，用于收集论文 Table 1（TextrolSpeech-600 v2：`N-MOS` / `S-MOS`）与 Table 2（InstructTTSEval：`N-MOS` / `S-MOS` / `Sim-MOS`）的人工主观评分。

## 核心特性
- **音频预处理完成**：250 条音频已按系统完成响度对齐（保留句间强弱动态，同时解决 `EmoVoice` 等系统原始录音偏小声的问题）并转为 128 kbps MP3（总计 **18.47 MB**），国内/手机端秒加载。
- **5 套均衡分卷（自动负载均衡）**：20 句拆分为 `Set 1 ~ Set 5`，每套卷固定包含 **2 句 Textrol + 1 句 Instruct DSD + 1 句 Instruct RP（共 4 句、49 条短音频，耗时约 8–10 分钟）**。访问根网址时，`/api/assign` 会查询 D1 自动分配给当前有效提交最少的卷号；也可通过 `?set=1` ~ `?set=5` 手动指定，或 `?set=all` 浏览全量 20 句。
- **严格盲测与质控**：
  - 每位听众按独立随机种子打乱系统顺序，全程隐藏系统名；
  - 强制试听音频后才解锁该条打分按钮（InstructTTSEval 的 `Sim-MOS` 需先试听顶部 `Neutral Reference`）；
  - 首句自动混入 1 条隐藏重复音频用于一致性核验（`repeat_diff_n/s`），结合耗时与零方差检测自动标记 `qc_flag`；
  - `localStorage` 自动保存进度（刷新不丢），提交失败自动支持下载本地 JSON 备份。
- **中英双语 & 兼容 Prolific**：右上角一键切换中文/English，支持 `?lang=en` 与 `?PROLIFIC_PID=xxx`。
- **可选飞书实时提醒**：设置 `FEISHU_WEBHOOK` 后，每收到一份提交立即推送通知。

---

## 五分钟上线步骤（GitHub → Cloudflare Pages + D1）

### 第 1 步：推送代码到 GitHub 仓库 `MOS-test`
> `.gitignore` 已自动排除原始大体积 WAV（`audio/`），仅推送 `public/audio_mp3/` 与代码（总计约 19 MB）。

```bash
cd /home/zjli/work/demo_page_1217_instruct
git init
git add .
git commit -m "Initial MOS listening test site (Cloudflare Pages + D1)"
git branch -M main
git remote add origin https://github.com/Value-Jack/MOS-test.git
git push -u origin main
```

### 第 2 步：在 Cloudflare 创建 D1 数据库并建表
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → 左侧 **Workers & Pages** → **D1 SQL Database** → **Create**，名称填 `mos-test-db`（免费额度每天 500 万次读、10 万次写，完全够用）。
2. 进入 `mos-test-db` → **Console** 标签页，把本目录 [schema.sql](./schema.sql) 里的全部 SQL 粘贴进去执行，创建 `submissions` 和 `ratings` 两张表。

### 第 3 步：在 Cloudflare Pages 关联 GitHub 仓库部署
1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → 选择 `Value-Jack/MOS-test`。
2. 构建配置（无需任何构建命令！）：
   - **Framework preset**：`None`
   - **Build command**：留空
   - **Build output directory**：填 `public`
3. 点击 **Save and Deploy**（约 20 秒部署完毕，获得 `https://mos-test.pages.dev` 或自定义域名）。

### 第 4 步：绑定 D1 与环境变量（关键！）
进入刚建好的 Pages 项目 → **Settings**：
1. **Bindings** → **Add** → 选择 **D1 database**：
   - Variable name 必须填：`DB`
   - D1 database 选择：`mos-test-db`
   - Production 和 Preview 都绑定上。
2. **Variables and Secrets** → **Add**：
   - `ADMIN_TOKEN`（Type 选 Secret）：设置一个你自己的管理员密码（用于打开 `/admin.html` 查看实时分数和导出数据）。
   - `FEISHU_WEBHOOK`（可选，Type 选 Secret）：填入飞书群自定义机器人 Webhook URL，即可在每次有人提交打分时收到飞书推送。
3. 回到 **Deployments** 点一次 **Retry deployment** 让绑定生效。

---

## 使用与回收结果

- **发给听众的测听链接**：`https://你的域名/`（自动按 D1 均衡分配 Set 1–5；如面向海外听众可发 `https://你的域名/?lang=en`）。
- **实时看分与一键导出后台**：打开 `https://你的域名/admin.html`，输入 `ADMIN_TOKEN` 即可看到 5 套卷的回收进度、实时 `Mean ± 95% CI` 表格，以及一键下载 `CSV` / `JSON`。
- **本地生成论文 LaTeX 表格与精确 Student-t 95% CI**：
  ```bash
  python3 scripts/analyze_results.py mos_results_2026-12-xx.json
  ```

## 本地预览（测试前端交互）
```bash
cd /home/zjli/work/demo_page_1217_instruct/public
python3 -m http.server 8088
# 浏览器打开 http://localhost:8088/ （静态预览下无 D1 后端，提交时会自动触发本地 JSON 备份下载）
```
