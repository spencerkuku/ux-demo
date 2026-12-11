/* World Gym App 訓練紀錄原型 — UX 專題 Demo（無後端，資料存在 localStorage）
   四個主頁的版面依現有 App 的畫面重繪，只在現況分析列出的問題處做改動。 */
import './style.css';

(() => {

  // ---------- helpers ----------
  const KEY = 'wg-demo-v2';
  const DAY = 86400000;
  const REST_SEC = 90;
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const $ = (s, r = document) => r.querySelector(s);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`; };
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const md = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const fmtW = (w) => String(Math.round(w * 100) / 100);
  const clock = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    return `${h ? h + ':' : ''}${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  };
  const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const mins = (w) => Math.max(1, Math.round((w.end - w.start) / 60000));
  const volume = (w) => w.entries.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.w * s.r, 0), 0);
  const setCount = (w) => w.entries.reduce((a, e) => a + e.sets.length, 0);

  // ---------- static demo data ----------
  const EX = [
    { id: 'bench', name: '槓鈴臥推', part: '胸', equip: '臥推架 A3', step: 2.5 },
    { id: 'incline', name: '上斜啞鈴臥推', part: '胸', step: 2 },
    { id: 'fly', name: '蝴蝶機夾胸', part: '胸', equip: '蝴蝶機 C2', step: 5 },
    { id: 'latpull', name: '滑輪下拉', part: '背', equip: '滑輪下拉機 B1', step: 2.5 },
    { id: 'row', name: '坐姿划船', part: '背', equip: '坐姿划船機 B4', step: 2.5 },
    { id: 'deadlift', name: '硬舉', part: '背', step: 5 },
    { id: 'squat', name: '槓鈴深蹲', part: '腿', equip: '深蹲架 A1', step: 5 },
    { id: 'legpress', name: '腿推', part: '腿', equip: '腿推機 D2', step: 10 },
    { id: 'legcurl', name: '腿後勾', part: '腿', equip: '腿後勾機 D5', step: 2.5 },
    { id: 'ohp', name: '啞鈴肩推', part: '肩', step: 2 },
    { id: 'lateral', name: '啞鈴側平舉', part: '肩', step: 1 },
    { id: 'curl', name: '啞鈴二頭彎舉', part: '手臂', step: 1 },
    { id: 'pushdown', name: '滑輪三頭下壓', part: '手臂', equip: '滑輪機 C5', step: 2.5 },
    { id: 'crunch', name: '滑輪捲腹', part: '核心', step: 2.5 },
  ];
  const exById = Object.fromEntries(EX.map((e) => [e.id, e]));
  const PARTS = ['全部', '胸', '背', '腿', '肩', '手臂', '核心'];

  // 除 101 店的營業時間與地址取自現有 App 畫面外，其餘為示範資料
  const GYMS = [
    { id: 't101', name: '台北101店', short: '101店', area: '台北', kind: 'Elite', dist: 2.4, crowd: 81, hours: '平假日 06:00-24:00', addr: '110 台北市信義區市府路 45 號 6F', car: '', moto: '' },
    { id: 'nanjing', name: '台北南京店', short: '南京店', area: '台北', kind: '一般', dist: 0.6, crowd: 62, hours: '平假日 06:00-24:00', addr: '台北市松山區（示範資料）', car: '特約停車場，會員每次免費 2 小時', moto: '大樓機車格' },
    { id: 'zhongshan', name: '台北中山店', short: '中山店', area: '台北', kind: '一般', dist: 1.8, crowd: 34, hours: '24 小時營業', addr: '台北市中山區（示範資料）', car: '', moto: '門口機車格' },
    { id: 'neihu', name: '台北內湖店', short: '內湖店', area: '台北', kind: 'Elite', dist: 4.1, crowd: 45, hours: '平假日 06:00-24:00', addr: '台北市內湖區（示範資料）', car: '附設平面停車場，會員免費', moto: '附設機車格' },
    { id: 'banqiao', name: '新北板橋店', short: '板橋店', area: '新北', kind: '一般', dist: 7.3, crowd: 28, hours: '24 小時營業', addr: '新北市板橋區（示範資料）', car: '特約停車場，會員每次免費 3 小時', moto: '附設機車格' },
  ];
  const gymById = Object.fromEntries(GYMS.map((g) => [g.id, g]));
  const crowdOf = (p) => (p < 40 ? { t: '舒適', c: 'green' } : p < 70 ? { t: '適中', c: 'amber' } : { t: '擁擠', c: 'red' });

  // [開始, 結束, 課名, 類型, 教練, 教室, 名額, 需預約, 獨家]
  const CLASSES = [
    ['07:30', '08:30', '活力有氧', '有氧', 'Amy', '團體有氧教室', 30, false],
    ['09:50', '10:50', 'Body Pump', '有氧', 'Kevin', '團體有氧教室', 30, false],
    ['12:10', '13:00', '燃脂訓練', '飛輪', 'Kevin', '飛輪教室', 22, true],
    ['12:10', '13:10', 'Zumba', '舞蹈', 'Nana', '團體有氧教室', 30, false],
    ['14:30', '15:30', 'CENTERGY', '身心', 'Yuki', '團體有氧教室', 30, false, true],
    ['18:30', '19:20', '飛輪耐力', '飛輪', 'Ian', '飛輪教室', 22, true],
    ['19:30', '20:30', 'Body Combat', '有氧', 'Mia', '團體有氧教室', 30, true],
    ['19:40', '20:40', '皮拉提斯', '身心', 'Yuki', '身心教室', 18, true],
    ['20:40', '21:40', '流行舞蹈', '舞蹈', 'Nana', '團體有氧教室', 30, false],
  ];
  const CLASS_TYPES = ['全部', '有氧', '舞蹈', '身心', '飛輪'];

  const INBODY = [
    { m: '9 月', muscle: 32.1, fat: 18.5 },
    { m: '10 月', muscle: 32.4, fat: 17.9 },
    { m: '11 月', muscle: 32.8, fat: 17.2 },
    { m: '12 月', muscle: 33.1, fat: 16.8 },
  ];
  const VIDEOS = [['10 分鐘養生能量調息', '09:56', '初級'], ['10 分鐘核心啟動', '10:47', '初級'], ['15 分鐘肩頸伸展', '15:02', '初級']];

  // ---------- state ----------
  function seedHistory() {
    const t0 = today0().getTime();
    const plan = [[30, 'chest'], [27, 'back'], [25, 'legs'], [22, 'chest'], [19, 'back'], [16, 'legs'], [13, 'chest'], [10, 'back'], [7, 'legs'], [5, 'chest'], [2, 'back']];
    const tpl = {
      chest: [['bench', 55, 2.5], ['incline', 20, 2], ['fly', 40, 5], ['pushdown', 25, 2.5]],
      back: [['latpull', 50, 2.5], ['row', 45, 2.5], ['deadlift', 90, 5], ['curl', 12, 1]],
      legs: [['squat', 80, 5], ['legpress', 140, 10], ['legcurl', 35, 2.5]],
    };
    const count = { chest: 0, back: 0, legs: 0 };
    return plan.map(([ago, type], i) => {
      const k = count[type]++;
      const start = t0 - ago * DAY + 19 * 3600000 + (i % 3) * 600000;
      const entries = tpl[type].map(([ex, base, inc]) => {
        const w = base + inc * k;
        return { ex, sets: [{ w, r: 8 }, { w, r: 8 }, { w, r: k % 2 ? 7 : 6 }] };
      });
      return { id: 's' + i, start, end: start + (55 + ((i * 7) % 20)) * 60000, gym: 'nanjing', entries };
    });
  }
  function fresh() {
    return { v: 2, gym: 'nanjing', history: seedHistory(), active: null, booked: { [`${iso(today0())}|nanjing|6`]: true } };
  }
  function load() {
    try {
      const j = JSON.parse(localStorage.getItem(KEY));
      if (j && j.v === 2) {
        // 舊版進行中的訓練（sets + draft）轉成逐列格式
        if (j.active) {
          j.active.entries.forEach((e) => {
            if (!e.draft) return;
            e.sets = [...e.sets.map((x) => ({ w: x.w, r: x.r, done: true })), { ...e.draft, done: false }];
            delete e.draft;
          });
        }
        return j;
      }
    } catch (e) { /* ignore */ }
    return fresh();
  }
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };

  const UI = {
    tab: 'home', view: null, sheet: null, scanMode: 'entry', part: '全部', q: '',
    classType: '有氧', day: 0, week: 0, classGym: null, onlyMine: false,
    gymArea: '全部', gymSel: null, gymKind: '全部', gymPark: '不限', gymSort: 'dist',
    hPer: 'w', hOff: 0, dial: 0, detailId: null, progEx: 'bench', summary: null, allHist: false,
  };

  // ---------- derived ----------
  const sorted = () => [...S.history].sort((a, b) => b.start - a.start);
  function lastEntry(exId) {
    for (const w of sorted()) {
      const e = w.entries.find((x) => x.ex === exId);
      if (e) return { date: w.start, sets: e.sets };
    }
    return null;
  }
  const best = (exId) => Math.max(0, ...S.history.flatMap((w) => w.entries.filter((e) => e.ex === exId).flatMap((e) => e.sets.map((s) => s.w))));
  const lastText = (exId) => {
    const l = lastEntry(exId);
    if (!l) return null;
    const same = l.sets.every((s) => s.w === l.sets[0].w);
    return same
      ? `${fmtW(l.sets[0].w)} kg × ${l.sets.map((s) => s.r).join('、')}`
      : l.sets.map((s) => `${fmtW(s.w)}×${s.r}`).join('、');
  };
  function weekStart() { const d = today0(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  const weekMinutes = () => S.history.filter((w) => w.start >= weekStart()).reduce((a, w) => a + mins(w), 0);

  function classesFor(dayOffset, gymId) {
    const d = new Date(today0().getTime() + dayOffset * DAY);
    const now = new Date();
    const at = (hm) => { const [h, m] = hm.split(':').map(Number); const t = new Date(d); t.setHours(h, m); return t; };
    return CLASSES.map((c, i) => {
      const key = `${iso(d)}|${gymId}|${i}`;
      const h = hash(key);
      const booked = !!S.booked[key];
      const left = Math.max(0, c[6] - (h % (c[6] + 6)) - (booked ? 1 : 0));
      const start = at(c[0]), end = at(c[1]);
      return { key, i, from: c[0], to: c[1], name: c[2], type: c[3], coach: c[4], room: c[5], cap: c[6], need: c[7], excl: !!c[8], left, booked, sub: h % 7 === 0, started: start < now, ended: end < now, start };
    });
  }
  function nextBooked() {
    const out = [];
    for (let o = 0; o < 14; o++) {
      for (const g of GYMS) out.push(...classesFor(o, g.id).filter((c) => c.booked && !c.started).map((c) => ({ ...c, gym: g, o })));
    }
    return out.sort((a, b) => a.start - b.start)[0] || null;
  }
  const hasMine = (o, gymId) => { const p = `${iso(new Date(today0().getTime() + o * DAY))}|${gymId}|`; return Object.keys(S.booked).some((k) => k.startsWith(p)); };

  function hRange() {
    const d = today0(), o = UI.hOff;
    let a, b, goal;
    if (UI.hPer === 'w') { a = new Date(weekStart() + o * 7 * DAY); b = new Date(a.getTime() + 7 * DAY); goal = [150, 3]; }
    else if (UI.hPer === 'm') { a = new Date(d.getFullYear(), d.getMonth() + o, 1); b = new Date(d.getFullYear(), d.getMonth() + o + 1, 1); goal = [600, 12]; }
    else { a = new Date(d.getFullYear() + o, 0, 1); b = new Date(d.getFullYear() + o + 1, 0, 1); goal = [7800, 150]; }
    return { a: a.getTime(), b: b.getTime(), goal };
  }

  // ---------- icons ----------
  const I = {
    home: '<path d="M4 11l8-7 8 7v9H4z"/>',
    cls: '<circle cx="8" cy="4.5" r="1.8"/><circle cx="16" cy="4.5" r="1.8"/><path d="M4 10l4-2 3 3-2 4 2 5M8 8l-1 6-3 5M20 10l-4-2-3 3 2 4-2 5M16 8l1 6 3 5"/>',
    scan: '<path d="M5 9V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M5 15v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2M8 12h8"/>',
    flag: '<path d="M6 21V4h12l-2.5 4 2.5 4H6"/>',
    clip: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 11h6M9 15h4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 7l8 6 8-6"/>',
    calok: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    barcode: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 8v8M11 8v8M13.5 8v8M16 8v8"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    mine: '<rect x="4" y="4" width="14" height="16" rx="2"/><path d="M8 9h6M8 13h3"/><circle cx="17" cy="17" r="4" fill="currentColor" stroke="none"/>',
    menu: '<path d="M5 7h14M5 12h14M5 17h14"/>',
    target: '<circle cx="12" cy="12" r="6"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
    car: '<path d="M4 16v-3l2-5h12l2 5v3M4 16h16v2H4zM4 13h16"/>',
    body: '<circle cx="12" cy="5" r="2"/><path d="M8 9h8v6h-2v6h-4v-6H8z"/>',
    ai: '<circle cx="8" cy="6" r="2"/><circle cx="16" cy="18" r="2"/><path d="M6 19L18 5"/>',
    watch: '<rect x="7" y="6" width="10" height="12" rx="3"/><path d="M9 6V3h6v3M9 18v3h6v-3M9 12h2l1-2 1 4 1-2h1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  };
  const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

  // ---------- charts ----------
  function lineChart(pts, unit) {
    const W = 340, H = 150, L = 34, R = 12, T = 14, B = 26;
    const ink = '#b4f03c', grid = '#45474b', txt = '#b9bfcb';
    const ys = pts.map((p) => p.y);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi === lo) { hi += 1; lo -= 1; }
    const padY = (hi - lo) * 0.15; lo -= padY; hi += padY;
    const x = (i) => (pts.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1));
    const y = (v) => T + ((hi - v) * (H - T - B)) / (hi - lo);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
    const lines = [0, 0.5, 1].map((f) => {
      const v = lo + padY + (hi - lo - 2 * padY) * f;
      return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="${txt}">${fmtW(Math.round(v * 10) / 10)}</text>`;
    }).join('');
    const dots = pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.y)}" r="${i === pts.length - 1 ? 5 : 3.5}" fill="${i === pts.length - 1 ? ink : '#2f3033'}" stroke="${ink}" stroke-width="2"/>`).join('');
    const labels = pts.map((p, i) => (pts.length <= 6 || i === 0 || i === pts.length - 1 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}" font-size="10" fill="${txt}">${p.x}</text>` : '')).join('');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="折線圖，最新 ${fmtW(pts[pts.length - 1].y)} ${unit}">${lines}<path d="${path}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round"/>${dots}${labels}</svg>`;
  }

  // ---------- 首頁 ----------
  function tHome() {
    const A = S.active;
    const g = gymById[S.gym];
    const cr = crowdOf(g.crowd);
    const nb = nextBooked();
    const last = sorted()[0];
    const wm = weekMinutes();
    return `
    <div class="h-top">
      <button class="ico" data-a="na" aria-label="信箱，6 則未讀">${icon('mail')}<i class="badge">6</i></button>
      <div class="wordmark" aria-label="World Gym">WORLD GYM</div>
      <button class="ico" data-a="tab" data-tab="classes" aria-label="我的行事曆">${icon('calok')}</button>
    </div>
    <div class="h-sheet">
      <div class="h-member">
        <div class="avatar" aria-hidden="true">凱</div>
        <div class="grow"><b class="welcome">Welcome</b><div class="muted">阿凱 · 會籍至 2027/06/30</div></div>
        <button class="wg" data-a="na"><b>WG▶</b><small>影音</small></button>
        <button class="bc" data-a="openScan" data-mode="entry">${icon('barcode')}<small>${A ? '離場' : '入場'}</small></button>
      </div>

      ${A ? `<div class="h-live"><div><small>訓練進行中 · ${gymById[A.gym].short}</small><b data-timer></b></div><button class="btn white" data-a="openWorkout">繼續記錄</button></div>` : ''}

      <div class="h-quick">
        <button class="q" data-a="tab" data-tab="classes">
          <small>下一堂課</small>
          ${nb ? `<b>${nb.o === 0 ? '今天' : nb.o === 1 ? '明天' : md(nb.start)} ${nb.from}</b><span>${nb.name} · ${nb.gym.short}</span>` : '<b>尚未預約</b><span>看課表</span>'}
        </button>
        <button class="q" data-a="tab" data-tab="gyms">
          <small>${g.short}現在人流</small>
          <b class="c-${cr.c}">${cr.t}</b><span>約 ${g.crowd}% 滿</span>
        </button>
        <button class="q wide" data-a="${A ? 'openWorkout' : 'tab'}" data-tab="health">
          <small>訓練紀錄</small>
          <b>本週 ${wm} / 150 分鐘</b><span>${last ? `上次 ${md(last.start)}：${last.entries.map((e) => exById[e.ex].name).slice(0, 2).join('、')}` : '還沒有紀錄'}</span>
        </button>
      </div>

      <button class="banner" data-a="na" aria-label="活動：歲末感恩回饋月">
        <span class="yr">2026</span><b>歲末感恩<br><em>回饋月！</em></b><span class="sub">教練課單日滿額送電子鍋</span>
        <span class="dots" aria-hidden="true"><i></i><i class="on"></i><i></i><i></i></span>
      </button>

      <div class="sec"><h2>免費影音</h2><button data-a="na">查看更多 ›</button></div>
      <div class="hscroll">${VIDEOS.map((v) => `<button class="video" data-a="na"><span class="wgmark">WG▶</span><span class="free">FREE</span><b>${v[0]}</b><span>${v[1]} ｜ ${v[2]}</span></button>`).join('')}</div>

      <div class="sec"><h2>最新活動</h2></div>
      <div class="hscroll"><button class="act a1" data-a="na">室內體能挑戰賽</button><button class="act a2" data-a="na">夏季會員日</button></div>
    </div>`;
  }

  // ---------- 課表 ----------
  function tClasses() {
    const gymId = UI.classGym || S.gym;
    const t0 = today0().getTime();
    const mon = -((today0().getDay() + 6) % 7) + UI.week * 7;
    const sel = new Date(t0 + UI.day * DAY);
    let list = classesFor(UI.day, gymId).filter((c) => UI.classType === '全部' || c.type === UI.classType);
    if (UI.onlyMine) list = classesFor(UI.day, gymId).filter((c) => c.booked);
    const cta = (c) => {
      if (c.ended) return '<span class="state">已結束</span>';
      if (c.started) return '<span class="state">進行中</span>';
      if (c.booked) return `<button class="pill done" data-a="book" data-key="${c.key}">${c.need ? '已預約 ✓' : '已加入 ✓'}</button>`;
      if (c.need) return c.left > 0 ? `<button class="pill book" data-a="book" data-key="${c.key}">預約</button>` : '<span class="state">已額滿</span>';
      return `<button class="pill add" data-a="book" data-key="${c.key}">＋ 行事曆</button>`;
    };
    const note = (c) => {
      if (c.ended || c.started) return '';
      if (!c.need) return '<span class="seat">免預約，直接進教室</span>';
      return `<span class="seat ${c.left <= 5 ? 'low' : ''}">${c.left > 0 ? `需預約 · 剩 ${c.left} / ${c.cap} 位` : '需預約 · 名額已滿'}</span>`;
    };
    return `
    <div class="c-top">
      <label class="branch">${icon('down')}<select data-sel="classGym" aria-label="選擇分店">${GYMS.map((g) => `<option value="${g.id}" ${g.id === gymId ? 'selected' : ''}>${g.name}</option>`).join('')}</select></label>
      <button class="mine ${UI.onlyMine ? 'on' : ''}" data-a="onlyMine" aria-pressed="${UI.onlyMine}">${icon('mine')}<small>我的課</small></button>
    </div>
    <div class="c-month"><span><b>${UI.onlyMine ? '我的課' : UI.classType === '全部' ? '全部課表' : UI.classType + '課表'}</b> ｜ ${sel.getMonth() + 1}月</span>
      <span><button class="ico" data-a="week" data-d="-1" aria-label="上一週" ${UI.week <= -1 ? 'disabled' : ''}>${icon('left')}</button><button class="ico" data-a="week" data-d="1" aria-label="下一週" ${UI.week >= 3 ? 'disabled' : ''}>${icon('right')}</button></span></div>
    <div class="c-week">${[0, 1, 2, 3, 4, 5, 6].map((i) => { const o = mon + i; const d = new Date(t0 + o * DAY); return `<button class="${o === UI.day ? 'on' : ''}" data-a="day" data-o="${o}" aria-label="${d.getMonth() + 1} 月 ${d.getDate()} 日${o === 0 ? '，今天' : ''}"><small>${WD[d.getDay()]}</small><b>${d.getDate()}</b>${hasMine(o, gymId) ? '<i></i>' : ''}</button>`; }).join('')}</div>
    <div class="c-filter">
      <div class="chips" role="group" aria-label="課程類型">${CLASS_TYPES.map((t) => `<button class="chip ${!UI.onlyMine && t === UI.classType ? 'on' : ''}" data-a="classType" data-t="${t}">${t}</button>`).join('')}</div>
      <div class="legend"><span><i class="dot"></i>有你預約或加入的課</span><span><em class="excl">獨家</em>World Gym 自有課程</span><span><em class="sub">代</em>代課教練</span></div>
    </div>
    <div class="c-list">
      ${list.map((c) => `
        <div class="c-row ${c.started ? 'past' : ''}">
          <div class="l1"><b>${c.name}</b>${c.excl ? '<em class="excl">獨家</em>' : ''}${c.sub ? '<em class="sub">代</em>' : ''}<span class="grow"></span>${cta(c)}</div>
          <div class="l2">${c.from}-${c.to}</div>
          <div class="l3"><span>${c.coach}</span>${note(c)}<span class="room">${c.room}</span></div>
        </div>`).join('') || `<div class="empty">${UI.onlyMine ? '這天沒有你預約或加入的課。' : '這天沒有這類課程。'}</div>`}
    </div>`;
  }

  // ---------- 據點 ----------
  function gymList() {
    let list = GYMS.filter((g) => (UI.gymArea === '全部' || g.area === UI.gymArea) && (UI.gymKind === '全部' || g.kind === UI.gymKind)
      && (UI.gymPark === '不限' || (UI.gymPark === '汽車' ? g.car : g.moto)));
    return list.sort((a, b) => (UI.gymSort === 'dist' ? a.dist - b.dist : a.crowd - b.crowd));
  }
  const opt = (v, cur, label) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${label || v}</option>`;
  function tGyms() {
    const list = gymList();
    const g = list.find((x) => x.id === (UI.gymSel || S.gym)) || list[0];
    const cr = g && crowdOf(g.crowd);
    return `
    <div class="g-map">
      <div class="g-shape s1"></div><div class="g-shape s2"></div><div class="g-shape s3"></div>
      <div class="g-ctl">
        <div class="g-bar">
          <label><select data-sel="gymArea" aria-label="地區">${['全部', '台北', '新北'].map((a) => opt(a, UI.gymArea, a === '全部' ? '全部地區' : a)).join('')}</select></label>
          <label><select data-sel="gymSel" aria-label="分店">${list.map((x) => opt(x.id, g && g.id, x.short)).join('') || '<option>無符合分店</option>'}</select></label>
        </div>
        <button class="g-round" data-a="openGymList" aria-label="列表檢視">${icon('menu')}</button>
      </div>
      <div class="g-pills">
        <label><select data-sel="gymKind" aria-label="場館類別">${['全部', '一般', 'Elite'].map((k) => opt(k, UI.gymKind, k === '全部' ? '場館類別' : k)).join('')}</select></label>
        <label><select data-sel="gymPark" aria-label="有無停車位">${['不限', '汽車', '機車'].map((k) => opt(k, UI.gymPark, k === '不限' ? '有無停車位' : '有' + k + '位')).join('')}</select></label>
      </div>
      ${g ? '<div class="g-pin" aria-hidden="true">WORLD<br>GYM</div>' : ''}
      <button class="g-round g-loc" data-a="nearest" aria-label="找離我最近的分店">${icon('target')}</button>
      ${g ? `
      <div class="g-card">
        <div class="g-photo" aria-hidden="true">場館照片</div>
        <div class="grow">
          <div class="row"><b class="g-name">${g.name}</b>${g.kind === 'Elite' ? '<span class="g-elite">WORLD GYM<br><i>Elite</i></span>' : ''}</div>
          <div class="g-l"><span class="open">營業中</span> ${g.hours}</div>
          <div class="g-l">${g.addr}</div>
          <div class="g-new"><span>距離 <b>${g.dist} 公里</b></span><span>人流 <b class="c-${cr.c}">${cr.t} ${g.crowd}%</b></span></div>
          <div class="crowd-bar"><i class="b-${cr.c}" style="width:${g.crowd}%"></i></div>
          <div class="g-park">汽車：${g.car || '無'}<br>機車：${g.moto || '無'}</div>
          ${g.id === S.gym ? '<span class="tag red">常去據點</span>' : `<button class="pill add" data-a="setGym" data-id="${g.id}">設為常去據點</button>`}
        </div>
      </div>` : '<div class="g-card"><div class="empty">沒有符合條件的分店，請調整篩選。</div></div>'}
    </div>`;
  }

  // ---------- 健康 ----------
  function tHealth() {
    const { a, b, goal } = hRange();
    const inR = S.history.filter((w) => w.start >= a && w.start < b);
    const tMin = inR.reduce((x, w) => x + mins(w), 0);
    const tVol = Math.round(inR.reduce((x, w) => x + volume(w), 0));
    const tSets = inR.reduce((x, w) => x + setCount(w), 0);
    const dial = (title, ic, l1, v1, l2, v2, unit) => `<div class="dial-slide"><h2>${title}</h2><div class="dial"><div>${icon(ic, 'd-ico')}<div class="d-grid"><span>${l1}</span><b>${v1}</b><span>${l2}</span><b class="sm">${v2}</b></div><em>${unit}</em></div></div></div>`;
    const t0 = today0().getTime();
    const days = [6, 5, 4, 3, 2, 1, 0].map((ago) => {
      const from = t0 - ago * DAY;
      const v = S.history.filter((w) => w.start >= from && w.start < from + DAY).reduce((x, w) => x + volume(w), 0);
      return { ago, v, wd: WD[new Date(from).getDay()] };
    });
    const maxV = Math.max(1, ...days.map((d) => d.v));
    const withHist = EX.filter((e) => lastEntry(e.id));
    if (!withHist.find((e) => e.id === UI.progEx) && withHist[0]) UI.progEx = withHist[0].id;
    const pts = [...S.history].sort((x, y) => x.start - y.start).flatMap((w) => {
      const e = w.entries.find((x) => x.ex === UI.progEx);
      return e ? [{ x: md(w.start), y: Math.max(...e.sets.map((s) => s.w)) }] : [];
    });
    const hist = sorted();
    const shown = UI.allHist ? hist : hist.slice(0, 4);
    const tile = (ic, label, act, hi) => `<button class="tile ${hi ? 'hi' : ''}" data-a="${act}">${icon(ic)}<span>${label}</span></button>`;
    return `
    <div class="hl">
      <div class="hl-top"><h1>健康總覽</h1><button data-a="toHist">運動紀錄</button></div>
      <div class="hl-goal"><button data-a="na">變更運動目標 ›</button></div>
      <div class="hl-seg" role="group" aria-label="期間">${[['w', '週'], ['m', '月'], ['y', '年']].map(([k, t]) => `<button class="${UI.hPer === k ? 'on' : ''}" data-a="hPer" data-p="${k}">${t}</button>`).join('')}</div>
      <div class="hl-range"><button class="ico" data-a="hOff" data-d="-1" aria-label="上一期">${icon('left')}</button><span>${ymd(a)} - ${ymd(b - DAY)}</span><button class="ico" data-a="hOff" data-d="1" aria-label="下一期" ${UI.hOff >= 0 ? 'disabled' : ''}>${icon('right')}</button></div>

      <div class="dials">
        ${dial('運動時長', 'clock', '累計', tMin, '目標', goal[0], '分鐘')}
        ${dial('訓練量', 'plus', '累計', tVol.toLocaleString(), '組數', tSets, '公斤')}
        ${dial('訓練次數', 'calok', '累計', inR.length, '目標', goal[1], '次')}
      </div>
      <div class="dial-dots" aria-hidden="true"><i class="${UI.dial === 0 ? 'on' : ''}"></i><i class="${UI.dial === 1 ? 'on' : ''}"></i><i class="${UI.dial === 2 ? 'on' : ''}"></i></div>
      <p class="hl-note">入場刷卡會自動計入運動時長，不用再手動輸入。</p>

      <div class="tiles">
        ${tile('body', 'INBODY', 'na')}${tile('ai', 'AI 檢測', 'na')}${tile('watch', 'MYZONE', 'na')}
        ${tile('plus', S.active ? '繼續訓練' : '記錄訓練', S.active ? 'openWorkout' : 'startWorkout', true)}
      </div>

      <div class="dcard">
        <h3>動作進步曲線<small>每次訓練的最高重量</small></h3>
        ${withHist.length ? `
        <div class="chips">${withHist.map((e) => `<button class="chip ${e.id === UI.progEx ? 'on' : ''}" data-a="progEx" data-id="${e.id}">${e.name}</button>`).join('')}</div>
        ${lineChart(pts, '公斤')}
        <div class="stat3"><div><b>${fmtW(pts[0].y)} kg</b><small>第一次 ${pts[0].x}</small></div><div><b>${fmtW(pts[pts.length - 1].y)} kg</b><small>最近 ${pts[pts.length - 1].x}</small></div><div><b class="lime">${pts[pts.length - 1].y >= pts[0].y ? '+' : ''}${fmtW(pts[pts.length - 1].y - pts[0].y)} kg</b><small>${pts.length} 次訓練</small></div></div>`
        : '<p class="dmuted">完成第一次訓練後，這裡會出現進步曲線。</p>'}
      </div>

      <div class="dcard">
        <h3>近 7 天訓練量<small>重量 × 次數（公斤）</small></h3>
        <div class="bars">${days.map((d) => `<div class="bar ${d.ago === 0 ? 'today' : ''}"><small>${d.v ? (d.v / 1000).toFixed(1) + 'k' : ''}</small><i class="${d.v ? '' : 'zero'}" style="height:${d.v ? Math.max(6, (d.v / maxV) * 70) : 3}px"></i><span>${d.ago === 0 ? '今天' : d.wd}</span></div>`).join('')}</div>
      </div>

      <div class="dcard">
        <h3>InBody × 訓練量<small>示範資料</small></h3>
        <p class="dmuted">骨骼肌量（公斤）</p>
        ${lineChart(INBODY.map((r) => ({ x: r.m, y: r.muscle })), '公斤')}
        <p class="dmuted" style="margin-top:10px">每月訓練量（公噸）</p>
        ${lineChart(INBODY.map((r, i) => ({ x: r.m, y: Math.round((14 + i * 2.6) * 10) / 10 })), '公噸')}
        <p class="dmuted" style="margin-top:8px">體脂率 ${INBODY[0].fat}% → ${INBODY[INBODY.length - 1].fat}%。體組成和訓練量放在一起看，確認練的有沒有反映在身體上。</p>
      </div>

      <div class="dcard" id="hist">
        <h3>運動紀錄<small>共 ${hist.length} 次</small></h3>
        ${shown.map((w) => `<button class="hist" data-a="detail" data-id="${w.id}"><div class="grow"><b>${md(w.start)}（${WD[new Date(w.start).getDay()]}）${gymById[w.gym].short}</b><div class="dmuted ell">${w.entries.map((e) => exById[e.ex].name).join('、')}</div></div><div class="r"><b>${mins(w)} 分</b><div class="dmuted">${setCount(w)} 組</div></div></button>`).join('') || '<p class="dmuted">還沒有訓練紀錄。</p>'}
        ${hist.length > 4 ? `<button class="dbtn" data-a="allHist">${UI.allHist ? '收合' : '顯示全部'}</button>` : ''}
      </div>
      <button class="dbtn" data-a="reset">重設示範資料</button>
    </div>`;
  }

  // ---------- 訓練中 / 摘要 / 明細 ----------
  // 進行中的動作：sets 是逐列的 { w, r, done }，打勾才算完成
  function prFlags(e) {
    const prev = best(e.ex);
    let mx = prev;
    return e.sets.map((s) => {
      if (!s.done) return false;
      const p = prev > 0 && s.w > mx;
      if (s.w > mx) mx = s.w;
      return p;
    });
  }
  function entryCard(e, i) {
    const x = exById[e.ex];
    const l = lastEntry(e.ex);
    const pr = prFlags(e);
    const last = e.sets[e.sets.length - 1];
    const rows = e.sets.map((s, n) => {
      const p = l && l.sets[n];
      const at = `data-i="${i}" data-n="${n}"`;
      return `<div class="srow ${s.done ? 'done' : ''}">
        <span class="sn ${pr[n] ? 'pr' : ''}" data-sn="${i}-${n}">${n + 1}</span>
        ${p ? `<button class="sprev" data-a="usePrev" ${at} aria-label="帶入上次的 ${fmtW(p.w)} 公斤 ${p.r} 下">${fmtW(p.w)} kg × ${p.r}</button>` : '<span class="sprev">—</span>'}
        <input class="num" type="text" inputmode="decimal" autocomplete="off" data-set="w" ${at} value="${fmtW(s.w)}" aria-label="第 ${n + 1} 組重量（公斤）">
        <input class="num" type="text" inputmode="numeric" autocomplete="off" data-set="r" ${at} value="${s.r}" aria-label="第 ${n + 1} 組次數">
        <button class="chk" data-a="toggleSet" ${at} aria-pressed="${!!s.done}" aria-label="第 ${n + 1} 組${s.done ? '已完成，點一下取消' : '完成'}">✓</button>
      </div>`;
    }).join('');
    return `
    <div class="card entry" data-entry="${i}">
      <div class="row"><h3>${x.name} <span class="tag">${x.part}</span></h3>${e.sets.some((s) => s.done) ? '' : `<button class="tiny lnk" data-a="removeEntry" data-i="${i}">移除動作</button>`}</div>
      <div class="last">${l ? `上次 ${md(l.date)} 的紀錄已帶入，照做的話每組點 ✓ 就好。` : '第一次記錄這個動作，先從輕的重量開始。'}</div>
      <div class="srow shead" aria-hidden="true"><span>組</span><span>上次</span><span>公斤</span><span>次數</span><span>✓</span></div>
      ${rows}
      <div class="setbtns"><button class="addset" data-a="addSet" data-i="${i}">＋ 新增一組</button>${e.sets.length > 1 && !last.done ? `<button class="addset del" data-a="removeSet" data-i="${i}" aria-label="移除最後一組">－</button>` : ''}</div>
    </div>`;
  }

  function vWorkout() {
    const A = S.active;
    if (!A) return '';
    const resting = A.restUntil && A.restUntil > Date.now();
    return `
    <div class="view">
      <div class="vhead"><button class="back" data-a="closeView" aria-label="返回">‹</button><div class="title"><b data-timer></b><small>${gymById[A.gym].name} · ${A.auto ? '入場刷卡自動開始' : '手動開始'}</small></div><button class="btn sm white" data-a="finish">結束訓練</button></div>
      <div class="vbody">
        ${resting ? `<div class="rest"><div><small>組間休息</small><br><b data-rest></b></div><button data-a="skipRest">略過休息</button></div>` : ''}
        ${A.entries.length ? A.entries.map(entryCard).join('') : '<div class="card empty"><b>加入第一個動作</b>掃器材上的 QR Code，或從動作庫挑選。<br>系統會自動帶出你上次的重量和次數。</div>'}
        <div class="grid2"><button class="btn dark" data-a="openScan" data-mode="equip">掃器材 QR</button><button class="btn soft" data-a="openPicker">＋ 新增動作</button></div>
        <button class="btn block cancel" data-a="cancelWorkout">取消訓練</button>
      </div>
    </div>`;
  }

  function workoutBody(w) {
    return w.entries.map((e) => `<div class="card"><h2>${exById[e.ex].name}<span class="tiny">${e.sets.length} 組</span></h2>${e.sets.map((s, n) => `<div class="setrow"><span class="n">第 ${n + 1} 組</span><span class="v">${fmtW(s.w)} kg × ${s.r} 下 ${s.pr ? '<span class="tag gold">新紀錄</span>' : ''}</span></div>`).join('')}</div>`).join('');
  }
  const heroStats = (w) => `<div class="stat3"><div><b>${mins(w)} 分</b><small>運動時長</small></div><div><b>${setCount(w)} 組</b><small>${w.entries.length} 個動作</small></div><div><b>${Math.round(volume(w)).toLocaleString()}</b><small>訓練量（公斤）</small></div></div>`;

  function vSummary() {
    const w = UI.summary;
    if (!w) return '';
    const prs = w.entries.flatMap((e) => e.sets.filter((s) => s.pr).map((s) => `${exById[e.ex].name} ${fmtW(s.w)} kg`));
    return `
    <div class="view">
      <div class="vhead"><button class="back" data-a="closeView" aria-label="關閉">‹</button><div class="title"><b>訓練完成</b><small>${md(w.start)} · ${gymById[w.gym].name}</small></div></div>
      <div class="vbody">
        <div class="sum-hero"><h2>辛苦了，阿凱</h2><div class="sub">紀錄已儲存，時長已計入本週目標</div>${heroStats(w)}</div>
        ${prs.length ? `<div class="card"><h2>突破個人紀錄</h2>${[...new Set(prs)].map((p) => `<div style="padding:4px 0"><span class="tag gold">新紀錄</span> <b>${p}</b></div>`).join('')}</div>` : ''}
        ${workoutBody(w)}
        <div class="grid2"><button class="btn ghost" data-a="closeView">回首頁</button><button class="btn" data-a="seeProgress" data-id="${w.entries[0].ex}">看進步曲線</button></div>
      </div>
    </div>`;
  }

  function vDetail() {
    const w = S.history.find((x) => x.id === UI.detailId);
    if (!w) return '';
    return `
    <div class="view">
      <div class="vhead"><button class="back" data-a="closeView" aria-label="返回">‹</button><div class="title"><b>${md(w.start)}（${WD[new Date(w.start).getDay()]}）</b><small>${gymById[w.gym].name}</small></div></div>
      <div class="vbody"><div class="sum-hero">${heroStats(w)}</div>${workoutBody(w)}</div>
    </div>`;
  }

  // ---------- sheets ----------
  const sheet = (title, body) => `<div class="scrim" data-a="closeSheet"><div class="sheet" data-stop role="dialog" aria-label="${title}"><div class="sheet-head"><h2>${title}</h2><button class="x" data-a="closeSheet" aria-label="關閉">✕</button></div><div class="sheet-body">${body}</div></div></div>`;

  function shScan() {
    const A = S.active;
    const bars = Array.from({ length: 46 }, (_, i) => `<i style="width:${1 + (hash('wg' + i) % 4)}px"></i>`).join('');
    const equip = EX.filter((e) => e.equip);
    return sheet('掃描', `
      <div class="seg"><button class="${UI.scanMode === 'entry' ? 'on' : ''}" data-a="scanMode" data-mode="entry">入場條碼</button><button class="${UI.scanMode === 'equip' ? 'on' : ''}" data-a="scanMode" data-mode="equip">掃器材 QR</button></div>
      ${UI.scanMode === 'entry' ? `
        <div style="text-align:center">
          <div class="muted">${A ? '離場時將條碼對準櫃檯讀取機' : '入場時將條碼對準櫃檯讀取機'}</div>
          <div class="barcode">${bars}</div>
          <div class="tiny" style="letter-spacing:.2em;margin-bottom:16px">WG 2041 8876 · 阿凱</div>
          ${A ? '<button class="btn big block dark" data-a="finish">模擬離場刷卡（結束並儲存訓練）</button>'
            : '<button class="btn big block" data-a="checkin">模擬入場刷卡</button>'}
          <div class="tiny" style="margin-top:10px">原型以按鈕模擬櫃檯讀取條碼的動作。${A ? '' : '刷卡成功後會自動開始訓練計時。'}</div>
        </div>` : `
        <div class="finder"><span>將器材上的 QR Code 對準框線</span></div>
        <div class="sec-title">原型模擬：點一台器材，代表掃到它的 QR Code</div>
        ${equip.map((e) => { const lt = lastText(e.id); return `<button class="li" data-a="scanEquip" data-id="${e.id}"><div><b>${e.equip}</b><span class="muted">${e.name}${lt ? ' · 上次 ' + lt : ''}</span></div><span class="tag red">掃描</span></button>`; }).join('')}`}`);
  }

  function pickList() {
    const q = UI.q.trim().toLowerCase();
    const list = EX.filter((e) => (UI.part === '全部' || e.part === UI.part) && (!q || e.name.toLowerCase().includes(q) || e.part.includes(q)));
    const inSession = new Set((S.active ? S.active.entries : []).map((e) => e.ex));
    return list.map((e) => { const lt = lastText(e.id); return `<button class="li" data-a="addEx" data-id="${e.id}"><div><b>${e.name} <span class="tag">${e.part}</span></b><span class="muted">${lt ? '上次 ' + lt : '尚無紀錄'}</span></div><span class="tag ${inSession.has(e.id) ? '' : 'red'}">${inSession.has(e.id) ? '已加入' : '加入'}</span></button>`; }).join('') || '<div class="empty">找不到符合的動作。</div>';
  }
  function shPicker() {
    return sheet('動作庫', `
      <input class="search" type="search" placeholder="搜尋動作，例如：臥推" aria-label="搜尋動作" data-q value="">
      <div class="chips" style="margin-bottom:6px">${PARTS.map((p) => `<button class="chip ${p === UI.part ? 'on' : ''}" data-a="part" data-p="${p}">${p}</button>`).join('')}</div>
      <div id="pickList">${pickList()}</div>`);
  }
  function shGyms() {
    const list = gymList();
    return sheet('分店列表', `
      <div class="seg"><button class="${UI.gymSort === 'dist' ? 'on' : ''}" data-a="gymSort" data-s="dist">離我最近</button><button class="${UI.gymSort === 'crowd' ? 'on' : ''}" data-a="gymSort" data-s="crowd">人最少</button></div>
      ${list.map((g) => { const cr = crowdOf(g.crowd); return `<button class="li" data-a="pickGym" data-id="${g.id}"><div><b>${g.name} ${g.id === S.gym ? '<span class="tag red">常去</span>' : ''}</b><span class="muted">${g.dist} 公里 · ${g.hours}</span></div><div style="text-align:right;flex:none"><b class="c-${cr.c}">${cr.t}</b><div class="tiny">${g.crowd}% 滿</div></div></button>`; }).join('') || '<div class="empty">沒有符合條件的分店。</div>'}`);
  }

  // ---------- render ----------
  const app = $('#app');
  const TABS = { home: tHome, classes: tClasses, gyms: tGyms, health: tHealth };
  const VIEWS = { workout: vWorkout, summary: vSummary, detail: vDetail };
  const SHEETS = { scan: shScan, picker: shPicker, gyms: shGyms };
  let lastKey = '';

  function tabbar() {
    const t = (id, label, ic) => `<button class="tab ${UI.tab === id ? 'on' : ''}" data-a="tab" data-tab="${id}" ${UI.tab === id ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></button>`;
    return `<nav class="tabbar" aria-label="主要導覽">${t('home', '首頁', 'home')}${t('classes', '課表', 'cls')}<button class="tab scan" data-a="openScan" data-mode="${S.active ? 'equip' : 'entry'}" aria-label="掃描：入場條碼與器材 QR"><div class="fab">${icon('scan')}</div></button>${t('gyms', '據點', 'flag')}${t('health', '健康', 'clip')}</nav>`;
  }

  function render() {
    const key = `${UI.tab}|${UI.view}|${UI.sheet}`;
    const same = key === lastKey;
    const sel = ['.screen', '.vbody', '.sheet-body'];
    const keep = same ? sel.map((s) => { const el = $(s, app); return el ? el.scrollTop : 0; }) : null;
    const dl = $('.dials', app);
    const dialX = same && dl ? dl.scrollLeft : null;
    const toastEl = $('.toast', app);
    app.className = `app t-${UI.tab}`;
    app.innerHTML = `<main class="screen">${TABS[UI.tab]()}</main>${tabbar()}${UI.view ? VIEWS[UI.view]() : ''}${UI.sheet ? SHEETS[UI.sheet]() : ''}`;
    if (toastEl) app.appendChild(toastEl);
    if (keep) sel.forEach((s, i) => { const el = $(s, app); if (el) el.scrollTop = keep[i]; });
    // 只在開啟時播放進場動畫，同一畫面重繪時不重播
    if (same) app.querySelectorAll('.view, .scrim, .sheet').forEach((el) => { el.style.animation = 'none'; });
    const nd = $('.dials', app);
    if (nd) {
      if (dialX != null) nd.scrollLeft = dialX; else { UI.dial = 0; nd.scrollLeft = 0; }
      nd.addEventListener('scroll', () => {
        const i = Math.round(nd.scrollLeft / (nd.scrollWidth / 3 || 1));
        if (i !== UI.dial) { UI.dial = i; app.querySelectorAll('.dial-dots i').forEach((d, n) => d.classList.toggle('on', n === i)); }
      }, { passive: true });
    }
    lastKey = key;
    tick();
  }

  let restShown = false;
  function tick() {
    const A = S.active;
    if (!A) return;
    app.querySelectorAll('[data-timer]').forEach((el) => { el.textContent = clock(Date.now() - A.start); });
    const resting = A.restUntil && A.restUntil > Date.now();
    const el = $('[data-rest]', app);
    if (el && resting) el.textContent = clock(A.restUntil - Date.now());
    if (restShown && !resting && el) { restShown = false; el.closest('.rest').remove(); toast('休息結束，開始下一組'); }
    else restShown = !!resting;
  }
  setInterval(tick, 1000);

  let toastTimer;
  function toast(msg) {
    const old = $('.toast', app);
    if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    app.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 2600);
  }
  const later = (msg) => setTimeout(() => toast(msg), 0);

  // ---------- actions ----------
  function begin(auto) {
    if (!S.active) S.active = { start: Date.now(), gym: S.gym, auto, entries: [], restUntil: 0 };
  }
  function addExercise(id) {
    begin(false);
    const A = S.active;
    let i = A.entries.findIndex((e) => e.ex === id);
    if (i < 0) {
      const l = lastEntry(id);
      A.entries.push({ ex: id, sets: l ? l.sets.map((s) => ({ w: s.w, r: s.r, done: false })) : [{ w: 20, r: 10, done: false }] });
      i = A.entries.length - 1;
    }
    setTimeout(() => { const el = $(`[data-entry="${i}"]`, app); if (el) el.scrollIntoView({ block: 'start' }); }, 0);
  }
  const setRow = (d) => S.active && S.active.entries[+d.i] && S.active.entries[+d.i].sets[+d.n];
  function refreshPr() {
    if (!S.active) return;
    S.active.entries.forEach((e, i) => prFlags(e).forEach((p, n) => {
      const el = $(`[data-sn="${i}-${n}"]`, app);
      if (el) el.classList.toggle('pr', p);
    }));
  }
  function finish() {
    const A = S.active;
    if (!A) return;
    const entries = A.entries.map((e) => {
      const pr = prFlags(e);
      return { ex: e.ex, sets: e.sets.flatMap((s, n) => (s.done ? [pr[n] ? { w: s.w, r: s.r, pr: true } : { w: s.w, r: s.r }] : [])) };
    }).filter((e) => e.sets.length);
    if (!entries.length) {
      if (!confirm('這次訓練還沒有完成任何一組，要直接結束嗎？')) return;
      S.active = null; UI.view = null; UI.sheet = null;
      save(); render(); toast('已結束，未儲存紀錄');
      return;
    }
    const w = { id: 'w' + Date.now(), start: A.start, end: Date.now(), gym: A.gym, entries };
    S.history.push(w);
    S.active = null;
    UI.summary = w; UI.view = 'summary'; UI.sheet = null;
    save(); render();
  }

  const ACT = {
    tab: (d) => { UI.tab = d.tab; UI.view = null; },
    na: () => { toast('示範原型未包含此功能'); return false; },
    openScan: (d) => { UI.scanMode = d.mode || 'entry'; UI.sheet = 'scan'; },
    scanMode: (d) => { UI.scanMode = d.mode; },
    closeSheet: () => { UI.sheet = null; },
    closeView: () => { if (UI.view === 'summary') UI.tab = 'home'; UI.view = null; },
    openWorkout: () => { UI.view = 'workout'; },
    startWorkout: () => { begin(false); UI.view = 'workout'; },
    checkin: () => { begin(true); UI.sheet = null; UI.view = 'workout'; later('入場成功，已自動開始訓練計時'); },
    finish,
    scanEquip: (d) => { addExercise(d.id); UI.sheet = null; UI.view = 'workout'; const l = lastText(d.id); later(l ? `已帶入上次紀錄：${l}` : `已加入 ${exById[d.id].name}`); },
    openPicker: () => { UI.q = ''; UI.part = '全部'; UI.sheet = 'picker'; },
    part: (d) => { UI.part = d.p; $('#pickList').innerHTML = pickList(); app.querySelectorAll('[data-a="part"]').forEach((b) => b.classList.toggle('on', b.dataset.p === d.p)); return false; },
    addEx: (d) => { addExercise(d.id); UI.sheet = null; UI.view = 'workout'; },
    removeEntry: (d) => { S.active.entries.splice(+d.i, 1); },
    cancelWorkout: () => {
      if (!confirm('要取消這次訓練嗎？已輸入的內容不會儲存。')) return false;
      S.active = null; UI.view = null;
      later('已取消訓練，未儲存紀錄');
    },
    toggleSet: (d) => {
      const A = S.active;
      const row = setRow(d);
      if (!row) return false;
      row.done = !row.done;
      if (!row.done) { A.restUntil = 0; restShown = false; return; }
      const e = A.entries[+d.i];
      A.restUntil = Date.now() + REST_SEC * 1000;
      restShown = true;
      later(prFlags(e)[+d.n] ? `新紀錄！${exById[e.ex].name} ${fmtW(row.w)} kg` : `第 ${+d.n + 1} 組已記錄`);
    },
    usePrev: (d) => {
      const row = setRow(d);
      const l = lastEntry(S.active.entries[+d.i].ex);
      const p = l && l.sets[+d.n];
      if (row && p) { row.w = p.w; row.r = p.r; }
    },
    addSet: (d) => {
      const e = S.active.entries[+d.i];
      const up = e.sets[e.sets.length - 1];
      const l = lastEntry(e.ex);
      const p = l && l.sets[e.sets.length];
      e.sets.push({ w: up ? up.w : p ? p.w : 20, r: p ? p.r : up ? up.r : 10, done: false });
    },
    removeSet: (d) => { const e = S.active.entries[+d.i]; if (e.sets.length > 1 && !e.sets[e.sets.length - 1].done) e.sets.pop(); },
    skipRest: () => { S.active.restUntil = 0; restShown = false; },
    seeProgress: (d) => { UI.progEx = d.id; UI.view = null; UI.tab = 'health'; setTimeout(() => { const el = $('.dcard', app); if (el) el.scrollIntoView(); }, 0); },
    progEx: (d) => { UI.progEx = d.id; },
    detail: (d) => { UI.detailId = d.id; UI.view = 'detail'; },
    allHist: () => { UI.allHist = !UI.allHist; },
    toHist: () => { $('#hist').scrollIntoView({ behavior: 'smooth' }); return false; },
    hPer: (d) => { UI.hPer = d.p; UI.hOff = 0; },
    hOff: (d) => { UI.hOff = Math.min(0, UI.hOff + +d.d); },
    day: (d) => { UI.day = +d.o; },
    week: (d) => { UI.week = Math.max(-1, Math.min(3, UI.week + +d.d)); UI.day = UI.week === 0 ? 0 : -((today0().getDay() + 6) % 7) + UI.week * 7; },
    onlyMine: () => { UI.onlyMine = !UI.onlyMine; },
    classType: (d) => { UI.classType = d.t; UI.onlyMine = false; },
    book: (d) => {
      const need = CLASSES[+d.key.split('|')[2]][7];
      if (S.booked[d.key]) { delete S.booked[d.key]; later(need ? '已取消預約' : '已從行事曆移除'); }
      else { S.booked[d.key] = true; later(need ? '預約成功，首頁會顯示下一堂課' : '已加入行事曆'); }
    },
    openGymList: () => { UI.sheet = 'gyms'; },
    gymSort: (d) => { UI.gymSort = d.s; },
    pickGym: (d) => { UI.gymSel = d.id; UI.sheet = null; },
    nearest: () => { UI.gymSort = 'dist'; const l = gymList(); if (l[0]) { UI.gymSel = l[0].id; later(`離你最近：${l[0].name}（${l[0].dist} 公里）`); } },
    setGym: (d) => { S.gym = d.id; later(`已將${gymById[d.id].name}設為常去據點`); },
    reset: () => {
      if (!confirm('要清除你在原型裡的操作，回到示範資料嗎？')) return false;
      S = fresh(); UI.tab = 'home'; UI.view = null;
      later('已重設示範資料');
    },
  };
  const SEL = {
    classGym: (v) => { UI.classGym = v; },
    gymArea: (v) => { UI.gymArea = v; UI.gymSel = null; },
    gymSel: (v) => { UI.gymSel = v; },
    gymKind: (v) => { UI.gymKind = v; },
    gymPark: (v) => { UI.gymPark = v; },
  };

  app.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a], [data-stop]');
    if (!el || !el.dataset.a || el.disabled) return;
    const fn = ACT[el.dataset.a];
    if (!fn) return;
    if (fn(el.dataset) === false) return;
    if (fn !== finish) { save(); render(); }
  });
  app.addEventListener('change', (ev) => {
    const fn = SEL[ev.target.dataset.sel];
    if (fn) { fn(ev.target.value); render(); }
    // 離開輸入框時把顯示值對齊實際存下的數字（不重繪，免得搶走下一格的焦點）
    if (ev.target.matches('[data-set]')) { const row = setRow(ev.target.dataset); if (row) ev.target.value = fmtW(row[ev.target.dataset.set]); }
  });
  app.addEventListener('focusin', (ev) => {
    // 點進格子就全選，直接打新數字；延後一拍，免得被同一次點擊的 mouseup 取消選取
    const t = ev.target;
    if (t.matches('[data-set]')) setTimeout(() => { if (document.activeElement === t) t.setSelectionRange(0, t.value.length); }, 0);
  });
  app.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.matches('[data-q]')) { UI.q = t.value; $('#pickList').innerHTML = pickList(); }
    if (t.matches('[data-set]')) {
      // 直接寫進狀態並存檔，不重繪整頁，輸入中才不會失焦
      const row = setRow(t.dataset);
      const v = parseFloat(t.value.replace(',', '.'));
      if (!row || !Number.isFinite(v) || v < 0) return;
      if (t.dataset.set === 'w') row.w = Math.min(999, Math.round(v * 100) / 100);
      else row.r = Math.min(999, Math.max(1, Math.round(v)));
      save(); refreshPr();
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (UI.sheet) UI.sheet = null; else if (UI.view) ACT.closeView(); else return;
    render();
  });

  render();
})();
