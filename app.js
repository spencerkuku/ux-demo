/* World Gym App 訓練紀錄原型 — UX 專題 Demo（無後端，資料存在 localStorage） */
(() => {
  'use strict';

  // ---------- helpers ----------
  const KEY = 'wg-demo-v1';
  const DAY = 86400000;
  const REST_SEC = 90;
  const WD = ['日', '一', '二', '三', '四', '五', '六'];
  const $ = (s, r = document) => r.querySelector(s);
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const md = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const fmtW = (w) => (Number.isInteger(w) ? String(w) : w.toFixed(1));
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

  const GYMS = [
    { id: 'nanjing', name: '南京店', area: '台北', dist: 0.6, crowd: 62, park: '特約停車場，會員每次免費 2 小時', hours: '06:00–24:00', tags: ['停車', '泳池'], x: 38, y: 58 },
    { id: 'zhongshan', name: '中山店', area: '台北', dist: 1.8, crowd: 34, park: '無附設停車場，鄰近公有停車場', hours: '24 小時', tags: ['24H'], x: 20, y: 34 },
    { id: 'xinyi', name: '信義店', area: '台北', dist: 2.4, crowd: 81, park: '大樓地下停車場，會員每次免費 2 小時', hours: '06:00–24:00', tags: ['停車', '泳池', '三溫暖'], x: 72, y: 76 },
    { id: 'neihu', name: '內湖店', area: '台北', dist: 4.1, crowd: 45, park: '附設平面停車場，會員免費', hours: '06:00–24:00', tags: ['停車'], x: 84, y: 30 },
    { id: 'banqiao', name: '板橋店', area: '新北', dist: 7.3, crowd: 28, park: '特約停車場，會員每次免費 3 小時', hours: '24 小時', tags: ['24H', '停車'], x: 10, y: 84 },
  ];
  const gymById = Object.fromEntries(GYMS.map((g) => [g.id, g]));
  const crowdOf = (p) => (p < 40 ? { t: '舒適', c: 'green' } : p < 70 ? { t: '適中', c: 'amber' } : { t: '擁擠', c: 'red' });

  // [開始, 分鐘, 課名, 類型, 教練, 教室, 名額]
  const CLASSES = [
    ['07:30', 60, '晨間流動瑜珈', '身心', 'Yuki', '身心教室', 24],
    ['08:30', 60, '槓鈴有氧', '有氧', 'Kevin', '有氧教室 A', 30],
    ['09:40', 50, '拉丁有氧', '舞蹈', 'Nana', '有氧教室 A', 30],
    ['12:15', 45, '核心雕塑', '有氧', 'Leo', '有氧教室 B', 20],
    ['18:30', 50, '飛輪耐力', '飛輪', 'Ian', '飛輪教室', 22],
    ['19:30', 60, '拳擊有氧', '有氧', 'Mia', '有氧教室 A', 30],
    ['19:40', 60, '皮拉提斯', '身心', 'Yuki', '身心教室', 18],
    ['20:40', 60, '流行舞蹈', '舞蹈', 'Nana', '有氧教室 A', 30],
    ['21:00', 45, '飛輪衝刺', '飛輪', 'Ian', '飛輪教室', 22],
  ];
  const CLASS_TYPES = ['全部', '有氧', '舞蹈', '身心', '飛輪'];

  const INBODY = [
    { m: '9 月', muscle: 32.1, fat: 18.5 },
    { m: '10 月', muscle: 32.4, fat: 17.9 },
    { m: '11 月', muscle: 32.8, fat: 17.2 },
    { m: '12 月', muscle: 33.1, fat: 16.8 },
  ];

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
    return { v: 1, gym: 'nanjing', history: seedHistory(), active: null, booked: { [`${iso(today0())}|nanjing|5`]: true } };
  }
  function load() {
    try {
      const j = JSON.parse(localStorage.getItem(KEY));
      if (j && j.v === 1) return j;
    } catch (e) { /* ignore */ }
    return fresh();
  }
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };

  const UI = { tab: 'home', view: null, sheet: null, scanMode: 'entry', part: '全部', q: '', classType: '全部', day: 0, classGym: null, detailId: null, progEx: 'bench', summary: null, gymFilter: '全部', gymSort: 'dist', allHist: false };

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
    return CLASSES.map((c, i) => {
      const key = `${iso(d)}|${gymId}|${i}`;
      const h = hash(key);
      const [hh, mm] = c[0].split(':').map(Number);
      const start = new Date(d); start.setHours(hh, mm);
      const booked = !!S.booked[key];
      const taken = Math.min(c[6], (h % (c[6] + 6)) + (booked ? 1 : 0));
      const left = booked ? Math.max(0, c[6] - taken) : c[6] - Math.min(c[6], h % (c[6] + 6));
      return { key, i, time: c[0], dur: c[1], name: c[2], type: c[3], coach: c[4], room: c[5], cap: c[6], left, booked, sub: h % 7 === 0, ended: start < now, start };
    });
  }
  function nextBooked() {
    const out = [];
    for (let o = 0; o < 7; o++) {
      for (const g of GYMS) out.push(...classesFor(o, g.id).filter((c) => c.booked && !c.ended).map((c) => ({ ...c, gym: g, o })));
    }
    return out.sort((a, b) => a.start - b.start)[0] || null;
  }

  // ---------- icons ----------
  const I = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 9v6M12 9v6M16 9v6"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    heart: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

  // ---------- charts ----------
  function lineChart(pts, unit) {
    const W = 340, H = 150, L = 34, R = 12, T = 14, B = 26;
    const ys = pts.map((p) => p.y);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi === lo) { hi += 1; lo -= 1; }
    const padY = (hi - lo) * 0.15; lo -= padY; hi += padY;
    const x = (i) => (pts.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1));
    const y = (v) => T + ((hi - v) * (H - T - B)) / (hi - lo);
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
    const grid = [0, 0.5, 1].map((f) => {
      const v = lo + padY + (hi - lo - 2 * padY) * f;
      return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#e5e7eb"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="#5b6270">${fmtW(Math.round(v * 10) / 10)}</text>`;
    }).join('');
    const dots = pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.y)}" r="${i === pts.length - 1 ? 5 : 3.5}" fill="${i === pts.length - 1 ? '#e4002b' : '#fff'}" stroke="#e4002b" stroke-width="2"/>`).join('');
    const labels = pts.map((p, i) => (pts.length <= 6 || i === 0 || i === pts.length - 1 ? `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}" font-size="10" fill="#5b6270">${p.x}</text>` : '')).join('');
    const last = pts[pts.length - 1];
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="折線圖，最新 ${fmtW(last.y)} ${unit}">${grid}<path d="${path}" fill="none" stroke="#e4002b" stroke-width="2.5" stroke-linejoin="round"/>${dots}${labels}</svg>`;
  }

  // ---------- tabs ----------
  function tHome() {
    const A = S.active;
    const g = gymById[S.gym];
    const cr = crowdOf(g.crowd);
    const nb = nextBooked();
    const last = sorted()[0];
    const wm = weekMinutes();
    return `
    <div class="topbar"><div><small>歡迎回來</small><h1>阿凱</h1></div><span class="brand">WORLD GYM</span></div>
    <div class="pad">
      ${A ? `<div class="card live"><div class="row"><div><div class="muted">訓練進行中 · ${gymById[A.gym].name}</div><div class="timer" data-timer></div></div><button class="btn" data-a="openWorkout">繼續記錄</button></div></div>` : ''}
      <div class="card member">
        <div class="row"><div><div class="name">阿凱</div><div class="muted">尊榮會籍 · 到期日 2027/06/30</div></div><span class="tag green">會籍有效</span></div>
        <div style="margin-top:14px" class="grid2">
          <button class="btn" data-a="openScan" data-mode="entry">${A ? '離場刷卡' : '入場條碼'}</button>
          <button class="btn ghost" data-a="${A ? 'openWorkout' : 'startWorkout'}">${A ? '查看訓練' : '直接開始訓練'}</button>
        </div>
        <div class="muted" style="margin-top:10px;font-size:12px">${A ? '離場刷卡時會自動結束並儲存這次訓練。' : '入場刷卡後會自動開始計時，不用再手動填運動時間。'}</div>
      </div>

      <div class="card">
        <h2>今日預約<button class="link" data-a="tab" data-tab="classes">看課表</button></h2>
        ${nb ? `<div class="cls"><div class="time"><b>${nb.time}</b><span class="tiny">${nb.o === 0 ? '今天' : nb.o === 1 ? '明天' : md(nb.start)}</span></div><div class="grow"><div class="name">${nb.name}</div><div class="muted">${nb.gym.name} · ${nb.room} · ${nb.coach}</div></div><span class="tag green">已預約</span></div>`
          : '<div class="muted">目前沒有預約的課程。</div>'}
      </div>

      <div class="card">
        <h2>${g.name}現在人流<button class="link" data-a="tab" data-tab="gyms">其他據點</button></h2>
        <div class="row"><div><span class="big-num c-${cr.c}">${cr.t}</span> <span class="muted">約 ${g.crowd}% 滿</span></div><span class="tiny">1 分鐘前更新</span></div>
        <div class="crowd-bar"><i class="b-${cr.c}" style="width:${g.crowd}%"></i></div>
      </div>

      <div class="card">
        <h2>訓練紀錄<button class="link" data-a="tab" data-tab="health">看進步</button></h2>
        <div class="row"><div class="grow"><div class="muted">本週運動時長</div><div><b style="font-size:20px">${wm}</b> <span class="muted">/ 150 分鐘</span></div></div>
        ${last ? `<div class="grow"><div class="muted">上次訓練 ${md(last.start)}</div><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${last.entries.map((e) => exById[e.ex].name).slice(0, 2).join('、')}</div></div>` : ''}</div>
      </div>

      <div class="card promo"><div class="row"><div><span class="tag">活動</span> <b>冬季會員日</b><div class="muted">帶朋友體驗，雙方各得一堂教練課</div></div><button class="btn sm ghost" data-a="na">了解</button></div></div>
    </div>`;
  }

  function tClasses() {
    const gymId = UI.classGym || S.gym;
    const t0 = today0().getTime();
    const list = classesFor(UI.day, gymId).filter((c) => UI.classType === '全部' || c.type === UI.classType);
    const btn = (c) => {
      if (c.ended) return '<span class="tag">已結束</span>';
      if (c.booked) return `<button class="btn sm ghost" data-a="book" data-key="${c.key}">取消預約</button>`;
      if (c.left <= 0) return '<button class="btn sm" disabled>已額滿</button>';
      return `<button class="btn sm" data-a="book" data-key="${c.key}">預約</button>`;
    };
    return `
    <div class="topbar"><div><small>團體課程</small><h1>課表</h1></div></div>
    <div class="pad">
      <div class="chips" role="group" aria-label="選擇分店">${GYMS.map((g) => `<button class="chip ${g.id === gymId ? 'on' : ''}" data-a="classGym" data-id="${g.id}">${g.name}</button>`).join('')}</div>
      <div class="days">${[0, 1, 2, 3, 4, 5, 6].map((o) => { const d = new Date(t0 + o * DAY); return `<button class="day ${o === UI.day ? 'on' : ''}" data-a="day" data-o="${o}"><small>${o === 0 ? '今天' : '週' + WD[d.getDay()]}</small><b>${d.getDate()}</b></button>`; }).join('')}</div>
      <div class="chips" role="group" aria-label="課程類型">${CLASS_TYPES.map((t) => `<button class="chip ${t === UI.classType ? 'on' : ''}" data-a="classType" data-t="${t}">${t}</button>`).join('')}</div>
      <div class="legend" style="margin-top:8px"><span><span class="tag amber">代課</span> 本堂由代課教練上課</span><span>名額即時更新，預約後才保留位置</span></div>
      ${list.map((c) => `
        <div class="card cls ${c.ended ? 'ended' : ''}">
          <div class="time"><b>${c.time}</b><span class="tiny">${c.dur} 分</span></div>
          <div class="grow">
            <div class="name">${c.name} ${c.sub ? '<span class="tag amber">代課</span>' : ''}</div>
            <div class="muted">${c.coach} · ${c.room}</div>
            <div class="tiny">${c.ended ? '課程已結束' : c.booked ? '<span class="c-green" style="font-weight:700">已預約</span> · 剩 ' + c.left + ' 位' : c.left <= 0 ? '名額已滿' : `<span class="${c.left <= 5 ? 'c-red' : ''}" style="font-weight:600">剩 ${c.left} 位</span> / ${c.cap}`}</div>
          </div>
          ${btn(c)}
        </div>`).join('') || '<div class="empty">這天沒有這類課程。</div>'}
    </div>`;
  }

  function tGyms() {
    const filters = ['全部', '停車', '24H', '泳池'];
    let list = GYMS.filter((g) => UI.gymFilter === '全部' || g.tags.includes(UI.gymFilter));
    list = [...list].sort((a, b) => (UI.gymSort === 'dist' ? a.dist - b.dist : a.crowd - b.crowd));
    return `
    <div class="topbar"><div><small>找一間現在好練的</small><h1>據點</h1></div></div>
    <div class="pad">
      <div class="map" aria-hidden="true"><span class="pin me" style="left:46%;top:50%">你</span>${list.map((g) => `<span class="pin ${g.id === S.gym ? 'fav' : ''}" style="left:${g.x}%;top:${g.y}%">${g.name}</span>`).join('')}</div>
      <div class="chips" role="group" aria-label="設施篩選">${filters.map((f) => `<button class="chip ${f === UI.gymFilter ? 'on' : ''}" data-a="gymFilter" data-f="${f}">${f}</button>`).join('')}</div>
      <div class="row" style="margin:8px 4px"><span class="muted">${list.length} 間據點</span><div class="chips"><button class="chip ${UI.gymSort === 'dist' ? 'on' : ''}" data-a="gymSort" data-s="dist">離我最近</button><button class="chip ${UI.gymSort === 'crowd' ? 'on' : ''}" data-a="gymSort" data-s="crowd">人最少</button></div></div>
      ${list.map((g) => { const cr = crowdOf(g.crowd); return `
        <div class="card">
          <div class="row"><div><b style="font-size:16px">${g.name}</b> ${g.id === S.gym ? '<span class="tag red">常去</span>' : ''}<div class="muted">${g.area} · 距離 ${g.dist} 公里 · ${g.hours}</div></div>
          <div style="text-align:right"><b class="c-${cr.c}">${cr.t}</b><div class="tiny">${g.crowd}% 滿</div></div></div>
          <div class="crowd-bar"><i class="b-${cr.c}" style="width:${g.crowd}%"></i></div>
          <div class="muted" style="margin-top:10px">停車：${g.park}</div>
          <div class="row" style="margin-top:10px"><div>${g.tags.map((t) => `<span class="tag">${t}</span>`).join(' ')}</div>${g.id === S.gym ? '' : `<button class="btn sm ghost" data-a="setGym" data-id="${g.id}">設為常去</button>`}</div>
        </div>`; }).join('') || '<div class="empty">沒有符合條件的據點。</div>'}
    </div>`;
  }

  function tHealth() {
    const wm = weekMinutes();
    const pct = Math.min(1, wm / 150);
    const C = 2 * Math.PI * 38;
    const t0 = today0().getTime();
    const days = [6, 5, 4, 3, 2, 1, 0].map((ago) => {
      const from = t0 - ago * DAY;
      const v = S.history.filter((w) => w.start >= from && w.start < from + DAY).reduce((a, w) => a + volume(w), 0);
      return { ago, v, wd: WD[new Date(from).getDay()] };
    });
    const maxV = Math.max(1, ...days.map((d) => d.v));
    const withHist = EX.filter((e) => lastEntry(e.id));
    if (!withHist.find((e) => e.id === UI.progEx) && withHist[0]) UI.progEx = withHist[0].id;
    const pts = [...S.history].sort((a, b) => a.start - b.start).flatMap((w) => {
      const e = w.entries.find((x) => x.ex === UI.progEx);
      return e ? [{ x: md(w.start), y: Math.max(...e.sets.map((s) => s.w)) }] : [];
    });
    const hist = sorted();
    const shown = UI.allHist ? hist : hist.slice(0, 4);
    const monthVol = INBODY.map((_, i) => 14 + i * 2.6);
    return `
    <div class="topbar"><div><small>訓練與身體數據</small><h1>健康</h1></div>${S.active ? '<button class="btn sm" data-a="openWorkout">訓練進行中</button>' : '<button class="btn sm" data-a="startWorkout">開始訓練</button>'}</div>
    <div class="pad">
      <div class="card ring-wrap">
        <svg class="ring" viewBox="0 0 92 92" role="img" aria-label="本週運動 ${wm} 分鐘，目標 150 分鐘"><circle cx="46" cy="46" r="38" fill="none" stroke="#eef0f3" stroke-width="10"/><circle cx="46" cy="46" r="38" fill="none" stroke="#e4002b" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(C * pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 46 46)"/><text x="46" y="51" text-anchor="middle" font-size="16" font-weight="800" fill="#16181d">${Math.round(pct * 100)}%</text></svg>
        <div><div class="muted">本週運動時長</div><div><span class="big-num">${wm}</span> <span class="muted">/ 150 分鐘</span></div><div class="tiny">入場刷卡自動計入，不需手動填寫</div></div>
      </div>

      <div class="card">
        <h2>近 7 天訓練量<span class="tiny">重量 × 次數（公斤）</span></h2>
        <div class="bars">${days.map((d) => `<div class="bar ${d.ago === 0 ? 'today' : ''}"><small>${d.v ? (d.v / 1000).toFixed(1) + 'k' : ''}</small><i class="${d.v ? '' : 'zero'}" style="height:${d.v ? Math.max(6, (d.v / maxV) * 70) : 3}px"></i><span>${d.ago === 0 ? '今天' : d.wd}</span></div>`).join('')}</div>
      </div>

      <div class="card">
        <h2>動作進步曲線<span class="tiny">每次訓練的最高重量</span></h2>
        ${withHist.length ? `
        <div class="chips" style="margin-bottom:8px">${withHist.map((e) => `<button class="chip ${e.id === UI.progEx ? 'on' : ''}" data-a="progEx" data-id="${e.id}">${e.name}</button>`).join('')}</div>
        ${lineChart(pts, '公斤')}
        <div class="stat3"><div><b>${fmtW(pts[0].y)} kg</b><small>第一次 ${pts[0].x}</small></div><div><b>${fmtW(pts[pts.length - 1].y)} kg</b><small>最近 ${pts[pts.length - 1].x}</small></div><div><b class="${pts[pts.length - 1].y >= pts[0].y ? 'c-green' : 'c-red'}">${pts[pts.length - 1].y >= pts[0].y ? '+' : ''}${fmtW(pts[pts.length - 1].y - pts[0].y)} kg</b><small>${pts.length} 次訓練</small></div></div>`
        : '<div class="muted">完成第一次訓練後，這裡會出現進步曲線。</div>'}
      </div>

      <div class="card">
        <h2>InBody × 訓練量<span class="tiny">示範資料</span></h2>
        <div class="muted" style="margin-bottom:6px">骨骼肌量（公斤）</div>
        ${lineChart(INBODY.map((r) => ({ x: r.m, y: r.muscle })), '公斤')}
        <div class="muted" style="margin:10px 0 6px">每月訓練量（公噸）</div>
        ${lineChart(INBODY.map((r, i) => ({ x: r.m, y: Math.round(monthVol[i] * 10) / 10 })), '公噸')}
        <div class="tiny" style="margin-top:8px">體脂率 ${INBODY[0].fat}% → ${INBODY[INBODY.length - 1].fat}%。把體組成和訓練量放在一起，看得出練的有沒有反映在身體上。</div>
      </div>

      <div class="card">
        <h2>訓練紀錄<span class="tiny">共 ${hist.length} 次</span></h2>
        ${shown.map((w) => `<button class="hist" data-a="detail" data-id="${w.id}"><div class="grow"><b>${md(w.start)}（${WD[new Date(w.start).getDay()]}）${gymById[w.gym].name}</b><div class="muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${w.entries.map((e) => exById[e.ex].name).join('、')}</div></div><div style="text-align:right;flex:none"><b>${mins(w)} 分</b><div class="tiny">${setCount(w)} 組</div></div></button>`).join('') || '<div class="muted">還沒有訓練紀錄。</div>'}
        ${hist.length > 4 ? `<button class="btn ghost block sm" style="margin-top:8px" data-a="allHist">${UI.allHist ? '收合' : '顯示全部'}</button>` : ''}
      </div>

      <div class="card"><h2>其他工具</h2><div class="tools"><button data-a="na">InBody 量測</button><button data-a="na">AI 體態檢測</button><button data-a="na">MYZONE 心率</button></div></div>
      <button class="btn ghost block sm" data-a="reset">重設示範資料</button>
    </div>`;
  }

  // ---------- views ----------
  function entryCard(e, i) {
    const A = S.active;
    const x = exById[e.ex];
    const lt = lastText(e.ex);
    const l = lastEntry(e.ex);
    const rows = e.sets.map((s, n) => `<div class="setrow"><span class="n">第 ${n + 1} 組</span><span class="v">${fmtW(s.w)} kg × ${s.r} 下 ${s.pr ? '<span class="tag gold">新紀錄</span>' : ''}</span>${n === e.sets.length - 1 && i === A.cur ? `<button class="undo" data-a="undoSet">取消</button>` : ''}<span class="ok" aria-label="已完成">✓</span></div>`).join('');
    if (i !== A.cur) {
      return `<div class="card entry collapsed"><button class="head" data-a="focus" data-i="${i}"><div><b>${x.name}</b><div class="muted">${e.sets.length ? `已完成 ${e.sets.length} 組 · 最高 ${fmtW(Math.max(...e.sets.map((s) => s.w)))} kg` : '尚未記錄'}</div></div><span class="tag">展開</span></button></div>`;
    }
    return `
    <div class="card entry">
      <div class="row"><h3>${x.name} <span class="tag">${x.part}</span></h3>${e.sets.length ? '' : `<button class="tiny" style="min-height:36px;text-decoration:underline" data-a="removeEntry" data-i="${i}">移除</button>`}</div>
      <div class="last">${lt ? `上次 ${md(l.date)}：<b>${lt}</b>` : '第一次記錄這個動作，先從輕的重量開始。'}</div>
      ${rows}
      <div class="steppers">
        <div class="stepper"><small>重量（公斤）</small><div class="ctl"><button data-a="adj" data-f="w" data-d="-${x.step}" aria-label="減少重量">−</button><b>${fmtW(e.draft.w)}</b><button data-a="adj" data-f="w" data-d="${x.step}" aria-label="增加重量">＋</button></div></div>
        <div class="stepper"><small>次數</small><div class="ctl"><button data-a="adj" data-f="r" data-d="-1" aria-label="減少次數">−</button><b>${e.draft.r}</b><button data-a="adj" data-f="r" data-d="1" aria-label="增加次數">＋</button></div></div>
      </div>
      <button class="btn big block" data-a="doneSet">✓ 完成第 ${e.sets.length + 1} 組</button>
    </div>`;
  }

  function vWorkout() {
    const A = S.active;
    if (!A) return '';
    const resting = A.restUntil && A.restUntil > Date.now();
    return `
    <div class="view">
      <div class="vhead"><button class="back" data-a="closeView" aria-label="返回">‹</button><div class="title"><b data-timer></b><small>${gymById[A.gym].name} · ${A.auto ? '入場刷卡自動開始' : '手動開始'}</small></div><button class="btn sm" data-a="finish">結束訓練</button></div>
      <div class="vbody">
        ${resting ? `<div class="rest"><div><small>組間休息</small><br><b data-rest></b></div><button data-a="skipRest">略過休息</button></div>` : ''}
        ${A.entries.length ? A.entries.map(entryCard).join('') : '<div class="card empty"><b>加入第一個動作</b>掃器材上的 QR Code，或從動作庫挑選。<br>系統會自動帶出你上次的重量和次數。</div>'}
        <div class="grid2"><button class="btn dark" data-a="openScan" data-mode="equip">掃器材 QR</button><button class="btn ghost" data-a="openPicker">＋ 動作庫</button></div>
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
        <div class="sum-hero"><h2>辛苦了，阿凱</h2><div class="muted" style="color:#b9bfcb">紀錄已儲存，時長已計入本週目標</div>${heroStats(w)}</div>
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
  function shScan() {
    const A = S.active;
    const bars = Array.from({ length: 46 }, (_, i) => `<i style="width:${1 + (hash('wg' + i) % 4)}px"></i>`).join('');
    const equip = EX.filter((e) => e.equip);
    return `
    <div class="scrim" data-a="closeSheet"><div class="sheet" data-stop role="dialog" aria-label="掃描">
      <div class="sheet-head"><h2>掃描</h2><button class="x" data-a="closeSheet" aria-label="關閉">✕</button></div>
      <div class="sheet-body">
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
          ${equip.map((e) => { const lt = lastText(e.id); return `<button class="li" data-a="scanEquip" data-id="${e.id}"><div><b>${e.equip}</b><span class="muted">${e.name}${lt ? ' · 上次 ' + lt : ''}</span></div><span class="tag red">掃描</span></button>`; }).join('')}`}
      </div>
    </div></div>`;
  }

  function pickList() {
    const q = UI.q.trim().toLowerCase();
    const list = EX.filter((e) => (UI.part === '全部' || e.part === UI.part) && (!q || e.name.toLowerCase().includes(q) || e.part.includes(q)));
    const inSession = new Set((S.active ? S.active.entries : []).map((e) => e.ex));
    return list.map((e) => { const lt = lastText(e.id); return `<button class="li" data-a="addEx" data-id="${e.id}"><div><b>${e.name} <span class="tag">${e.part}</span></b><span class="muted">${lt ? '上次 ' + lt : '尚無紀錄'}</span></div><span class="tag ${inSession.has(e.id) ? '' : 'red'}">${inSession.has(e.id) ? '已加入' : '加入'}</span></button>`; }).join('') || '<div class="empty">找不到符合的動作。</div>';
  }
  function shPicker() {
    return `
    <div class="scrim" data-a="closeSheet"><div class="sheet" data-stop role="dialog" aria-label="動作庫">
      <div class="sheet-head"><h2>動作庫</h2><button class="x" data-a="closeSheet" aria-label="關閉">✕</button></div>
      <div class="sheet-body">
        <input class="search" type="search" placeholder="搜尋動作，例如：臥推" aria-label="搜尋動作" data-q value="">
        <div class="chips" style="margin-bottom:6px">${PARTS.map((p) => `<button class="chip ${p === UI.part ? 'on' : ''}" data-a="part" data-p="${p}">${p}</button>`).join('')}</div>
        <div id="pickList">${pickList()}</div>
      </div>
    </div></div>`;
  }

  // ---------- render ----------
  const app = $('#app');
  const TABS = { home: tHome, classes: tClasses, gyms: tGyms, health: tHealth };
  const VIEWS = { workout: vWorkout, summary: vSummary, detail: vDetail };
  const SHEETS = { scan: shScan, picker: shPicker };
  let lastKey = '';

  function tabbar() {
    const t = (id, label, ic) => `<button class="tab ${UI.tab === id ? 'on' : ''}" data-a="tab" data-tab="${id}" ${UI.tab === id ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></button>`;
    return `<nav class="tabbar" aria-label="主要導覽">${t('home', '首頁', 'home')}${t('classes', '課表', 'cal')}<button class="tab scan" data-a="openScan" data-mode="${S.active ? 'equip' : 'entry'}" aria-label="掃描"><div class="fab">${icon('scan')}</div><span>掃描</span></button>${t('gyms', '據點', 'pin')}${t('health', '健康', 'heart')}</nav>`;
  }

  function render() {
    const key = `${UI.tab}|${UI.view}|${UI.sheet}`;
    const keep = key === lastKey ? ['.screen', '.vbody', '.sheet-body'].map((s) => { const el = $(s, app); return el ? el.scrollTop : 0; }) : null;
    const toast = $('.toast', app);
    app.innerHTML = `<main class="screen">${TABS[UI.tab]()}</main>${tabbar()}${UI.view ? VIEWS[UI.view]() : ''}${UI.sheet ? SHEETS[UI.sheet]() : ''}`;
    if (toast) app.appendChild(toast);
    if (keep) ['.screen', '.vbody', '.sheet-body'].forEach((s, i) => { const el = $(s, app); if (el) el.scrollTop = keep[i]; });
    // 只在開啟時播放進場動畫，同一畫面重繪時不重播
    if (key === lastKey) app.querySelectorAll('.view, .scrim, .sheet').forEach((el) => { el.style.animation = 'none'; });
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
    if (restShown && !resting && el) { restShown = false; render(); toast('休息結束，開始下一組'); }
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

  // ---------- actions ----------
  function begin(auto) {
    if (!S.active) S.active = { start: Date.now(), gym: S.gym, auto, entries: [], cur: 0, restUntil: 0 };
  }
  function addExercise(id) {
    begin(false);
    const A = S.active;
    let i = A.entries.findIndex((e) => e.ex === id);
    if (i < 0) {
      const l = lastEntry(id);
      A.entries.push({ ex: id, sets: [], draft: l ? { w: l.sets[0].w, r: l.sets[0].r } : { w: 20, r: 10 } });
      i = A.entries.length - 1;
    }
    A.cur = i;
  }
  function finish() {
    const A = S.active;
    if (!A) return;
    const entries = A.entries.filter((e) => e.sets.length).map((e) => ({ ex: e.ex, sets: e.sets }));
    if (!entries.length) {
      if (!confirm('這次訓練還沒有記錄任何一組，要直接結束嗎？')) return;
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
    na: () => toast('示範原型未包含此功能'),
    openScan: (d) => { UI.scanMode = d.mode || 'entry'; UI.sheet = 'scan'; },
    scanMode: (d) => { UI.scanMode = d.mode; },
    closeSheet: () => { UI.sheet = null; },
    closeView: () => { if (UI.view === 'summary') UI.tab = 'home'; UI.view = null; },
    openWorkout: () => { UI.view = 'workout'; },
    startWorkout: () => { begin(false); UI.view = 'workout'; },
    checkin: () => { begin(true); UI.sheet = null; UI.view = 'workout'; setTimeout(() => toast('入場成功，已自動開始訓練計時'), 0); },
    finish,
    scanEquip: (d) => { addExercise(d.id); UI.sheet = null; UI.view = 'workout'; const l = lastText(d.id); setTimeout(() => toast(l ? `已帶入上次紀錄：${l}` : `已加入 ${exById[d.id].name}`), 0); },
    openPicker: () => { UI.q = ''; UI.part = '全部'; UI.sheet = 'picker'; },
    part: (d) => { UI.part = d.p; $('#pickList').innerHTML = pickList(); app.querySelectorAll('[data-a="part"]').forEach((b) => b.classList.toggle('on', b.dataset.p === d.p)); return false; },
    addEx: (d) => { addExercise(d.id); UI.sheet = null; UI.view = 'workout'; },
    focus: (d) => { S.active.cur = +d.i; },
    removeEntry: (d) => { const A = S.active; A.entries.splice(+d.i, 1); A.cur = Math.max(0, A.entries.length - 1); },
    adj: (d) => {
      const e = S.active.entries[S.active.cur];
      if (d.f === 'w') e.draft.w = Math.max(0, Math.round((e.draft.w + +d.d) * 10) / 10);
      else e.draft.r = Math.max(1, e.draft.r + +d.d);
    },
    doneSet: () => {
      const A = S.active;
      const e = A.entries[A.cur];
      const { w, r } = e.draft;
      const prev = best(e.ex);
      const pr = prev > 0 && w > prev && w > Math.max(0, ...e.sets.map((s) => s.w));
      e.sets.push(pr ? { w, r, pr: true } : { w, r });
      const l = lastEntry(e.ex);
      const nxt = l && l.sets[e.sets.length];
      e.draft = { w, r: nxt ? nxt.r : r };
      A.restUntil = Date.now() + REST_SEC * 1000;
      restShown = true;
      setTimeout(() => toast(pr ? `新紀錄！${exById[e.ex].name} ${fmtW(w)} kg` : `第 ${e.sets.length} 組已記錄`), 0);
    },
    undoSet: () => { const e = S.active.entries[S.active.cur]; const s = e.sets.pop(); if (s) e.draft = { w: s.w, r: s.r }; S.active.restUntil = 0; },
    skipRest: () => { S.active.restUntil = 0; restShown = false; },
    seeProgress: (d) => { UI.progEx = d.id; UI.view = null; UI.tab = 'health'; },
    progEx: (d) => { UI.progEx = d.id; },
    detail: (d) => { UI.detailId = d.id; UI.view = 'detail'; },
    allHist: () => { UI.allHist = !UI.allHist; },
    day: (d) => { UI.day = +d.o; },
    classGym: (d) => { UI.classGym = d.id; },
    classType: (d) => { UI.classType = d.t; },
    book: (d) => {
      if (S.booked[d.key]) { delete S.booked[d.key]; setTimeout(() => toast('已取消預約'), 0); }
      else { S.booked[d.key] = true; setTimeout(() => toast('預約成功，已加入今日預約'), 0); }
    },
    gymFilter: (d) => { UI.gymFilter = d.f; },
    gymSort: (d) => { UI.gymSort = d.s; },
    setGym: (d) => { S.gym = d.id; setTimeout(() => toast(`已將${gymById[d.id].name}設為常去據點`), 0); },
    reset: () => {
      if (!confirm('要清除你在原型裡的操作，回到示範資料嗎？')) return false;
      S = fresh(); UI.tab = 'home'; UI.view = null;
      setTimeout(() => toast('已重設示範資料'), 0);
    },
  };

  app.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-a], [data-stop]');
    if (!el || !el.dataset.a) return;
    const fn = ACT[el.dataset.a];
    if (!fn) return;
    if (fn(el.dataset) === false) return;
    if (fn !== finish) { save(); render(); }
  });
  app.addEventListener('input', (ev) => {
    if (ev.target.matches('[data-q]')) { UI.q = ev.target.value; $('#pickList').innerHTML = pickList(); }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (UI.sheet) UI.sheet = null; else if (UI.view) ACT.closeView(); else return;
    render();
  });

  render();
})();
