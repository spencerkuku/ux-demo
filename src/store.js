// 全 App 的狀態與動作。S 會存進 localStorage，UI 只在這次開啟期間有效。
import { useEffect, useState, useSyncExternalStore } from 'react';
import { CLASSES, EX, GYMS, exById, gymById } from './data.js';
import { DAY, fmtW, hash, iso, today0 } from './utils.js';

const KEY = 'wg-demo-v3';
const REST_SEC = 90;

function seedHistory() {
  const t0 = today0().getTime();
  const plan = [[30, 'chest'], [27, 'back'], [25, 'legs'], [22, 'chest'], [19, 'back'], [16, 'legs'], [13, 'chest'], [10, 'back'], [7, 'legs'], [5, 'chest'], [2, 'back']];
  const tpl = {
    chest: [['bench', 52.5, 2.5], ['incline', 20, 2], ['fly', 40, 5], ['pushdown', 25, 2.5]],
    back: [['latpull', 50, 2.5], ['row', 45, 2.5], ['deadlift', 90, 5], ['curl', 12, 1]],
    legs: [['squat', 80, 5], ['legpress', 140, 10], ['legcurl', 35, 2.5]],
  };
  const count = { chest: 0, back: 0, legs: 0 };
  return plan.map(([ago, type], i) => {
    const k = count[type]++;
    const start = t0 - ago * DAY + 19 * 3600000 + (i % 3) * 600000;
    const entries = tpl[type].map(([ex, base, inc]) => {
      const w = base + inc * k;
      // 臥推固定 4 組 8 下，最近一次是 60 kg，對應行動腳本「上次 60kg × 8 下 × 4 組」
      if (ex === 'bench') return { ex, sets: Array.from({ length: 4 }, () => ({ w, r: 8 })) };
      return { ex, sets: [{ w, r: 8 }, { w, r: 8 }, { w, r: k % 2 ? 7 : 6 }] };
    });
    return { id: 's' + i, start, end: start + (55 + ((i * 7) % 20)) * 60000, gym: 'douliu', entries };
  });
}
const fresh = () => ({ v: 3, gym: 'douliu', history: seedHistory(), active: null, booked: { [`${iso(today0())}|douliu|6`]: true } });
function load() {
  try {
    const j = JSON.parse(localStorage.getItem(KEY));
    if (j && j.v === 3) {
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
const UI = {
  tab: 'home', view: null, sheet: null, scanMode: 'entry',
  classType: '有氧', day: 0, week: 0, classGym: null, onlyMine: false,
  gymArea: '全部', gymSel: null, gymKind: '全部', gymPark: '不限', gymSort: 'dist',
  hTab: 'overview', hPer: 'w', hOff: 0, detailId: null, progEx: 'bench', summary: null, allHist: false,
  toast: null, scrollTo: null, reveal: null,
};

let version = 0;
const subs = new Set();
function emit() {
  version++;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  subs.forEach((f) => f());
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };

/** 訂閱狀態；任何動作執行後元件會重新渲染。 */
export function useStore() {
  useSyncExternalStore(subscribe, () => version);
  return { S, UI };
}
/** 每秒更新一次的現在時間，給計時器用。 */
export function useNow(on = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!on) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [on]);
  return now;
}

let toastTimer;
export function toast(msg) {
  UI.toast = { msg, id: Date.now() };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { UI.toast = null; emit(); }, 2600);
  emit();
}

// ---------- derived ----------
export const sorted = () => [...S.history].sort((a, b) => b.start - a.start);
export function lastEntry(exId) {
  for (const w of sorted()) {
    const e = w.entries.find((x) => x.ex === exId);
    if (e) return { date: w.start, sets: e.sets };
  }
  return null;
}
export const best = (exId) => Math.max(0, ...S.history.flatMap((w) => w.entries.filter((e) => e.ex === exId).flatMap((e) => e.sets.map((s) => s.w))));
export function lastText(exId) {
  const l = lastEntry(exId);
  if (!l) return null;
  const same = l.sets.every((s) => s.w === l.sets[0].w);
  if (same && l.sets.every((s) => s.r === l.sets[0].r)) return `${fmtW(l.sets[0].w)} kg × ${l.sets[0].r} 下 × ${l.sets.length} 組`;
  return same
    ? `${fmtW(l.sets[0].w)} kg × ${l.sets.map((s) => s.r).join('、')}`
    : l.sets.map((s) => `${fmtW(s.w)}×${s.r}`).join('、');
}
export function weekStart() { const d = today0(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
const minsOf = (w) => Math.max(1, Math.round((w.end - w.start) / 60000));
export const weekMinutes = () => S.history.filter((w) => w.start >= weekStart()).reduce((a, w) => a + minsOf(w), 0);

export function classesFor(dayOffset, gymId) {
  const d = new Date(today0().getTime() + dayOffset * DAY);
  const now = new Date();
  const at = (hm) => { const [h, m] = hm.split(':').map(Number); const t = new Date(d); t.setHours(h, m); return t; };
  return CLASSES.map((c, i) => {
    const key = `${iso(d)}|${gymId}|${i}`;
    const h = hash(key);
    const booked = !!S.booked[key];
    const left = Math.max(0, c.cap - (h % (c.cap + 6)) - (booked ? 1 : 0));
    const start = at(c.from);
    return { ...c, key, left, booked, sub: h % 7 === 0, started: start < now, ended: at(c.to) < now, start };
  });
}
export function nextBooked() {
  const out = [];
  for (let o = 0; o < 14; o++) {
    for (const g of GYMS) out.push(...classesFor(o, g.id).filter((c) => c.booked && !c.started).map((c) => ({ ...c, gym: g, o })));
  }
  return out.sort((a, b) => a.start - b.start)[0] || null;
}
export function hasMine(o, gymId) {
  const p = `${iso(new Date(today0().getTime() + o * DAY))}|${gymId}|`;
  return Object.keys(S.booked).some((k) => k.startsWith(p));
}
export function hRange() {
  const d = today0(), o = UI.hOff;
  let a, b, goal;
  if (UI.hPer === 'w') { a = new Date(weekStart() + o * 7 * DAY); b = new Date(a.getTime() + 7 * DAY); goal = [150, 3]; }
  else if (UI.hPer === 'm') { a = new Date(d.getFullYear(), d.getMonth() + o, 1); b = new Date(d.getFullYear(), d.getMonth() + o + 1, 1); goal = [600, 12]; }
  else { a = new Date(d.getFullYear() + o, 0, 1); b = new Date(d.getFullYear() + o + 1, 0, 1); goal = [7800, 150]; }
  return { a: a.getTime(), b: b.getTime(), goal };
}
export function gymList() {
  return GYMS.filter((g) => (UI.gymArea === '全部' || g.area === UI.gymArea) && (UI.gymKind === '全部' || g.kind === UI.gymKind)
    && (UI.gymPark === '不限' || (UI.gymPark === '汽車' ? g.car : g.moto)))
    .sort((a, b) => (UI.gymSort === 'dist' ? a.dist - b.dist : a.crowd - b.crowd));
}

// ---------- actions ----------
function begin(auto) {
  if (!S.active) S.active = { start: Date.now(), gym: S.gym, auto, entries: [], restUntil: 0 };
}
// 進行中的動作：sets 是逐列的 { w, r, done }，上次的數值預先填好，打勾才算完成
function addExercise(id) {
  begin(false);
  const A = S.active;
  let i = A.entries.findIndex((e) => e.ex === id);
  if (i < 0) {
    const l = lastEntry(id);
    A.entries.push({ ex: id, sets: l ? l.sets.map((s) => ({ w: s.w, r: s.r, done: false })) : [{ w: 20, r: 10, done: false }] });
    i = A.entries.length - 1;
  }
  UI.reveal = i;
}
/** 進行中動作的每一列是不是新紀錄（只看已打勾的列）。 */
export function prFlags(e) {
  const prev = best(e.ex);
  let mx = prev;
  return e.sets.map((s) => {
    if (!s.done) return false;
    const p = prev > 0 && s.w > mx;
    if (s.w > mx) mx = s.w;
    return p;
  });
}
const setRow = (i, n) => S.active && S.active.entries[i] && S.active.entries[i].sets[n];

const raw = {
  tab(tab) { UI.tab = tab; UI.view = null; },
  na() { toast('示範原型未包含此功能'); return false; },
  openScan(mode) { UI.scanMode = mode || (S.active ? 'equip' : 'entry'); UI.sheet = 'scan'; },
  scanMode(mode) { UI.scanMode = mode; },
  openSheet(name) { UI.sheet = name; },
  closeSheet() { UI.sheet = null; },
  closeView() { if (UI.view === 'summary') UI.tab = 'home'; UI.view = null; },
  back() { if (UI.sheet) UI.sheet = null; else if (UI.view) raw.closeView(); else return false; return undefined; },
  openWorkout() { UI.view = 'workout'; },
  startWorkout() { begin(false); UI.view = 'workout'; },
  checkin() { begin(true); UI.scanMode = 'entered'; },
  startLogging() { UI.sheet = null; UI.view = 'workout'; },
  finish() {
    const A = S.active;
    if (!A) return false;
    const entries = A.entries.map((e) => {
      const pr = prFlags(e);
      return { ex: e.ex, sets: e.sets.flatMap((s, n) => (s.done ? [pr[n] ? { w: s.w, r: s.r, pr: true } : { w: s.w, r: s.r }] : [])) };
    }).filter((e) => e.sets.length);
    if (!entries.length) {
      if (!window.confirm('這次訓練還沒有完成任何一組，要直接結束嗎？')) return false;
      S.active = null; UI.view = null; UI.sheet = null;
      toast('已結束，未儲存紀錄');
      return undefined;
    }
    const w = { id: 'w' + Date.now(), start: A.start, end: Date.now(), gym: A.gym, entries };
    S.history.push(w);
    S.active = null;
    UI.summary = w; UI.view = 'summary'; UI.sheet = null;
    return undefined;
  },
  scanEquip(id) {
    addExercise(id); UI.sheet = null; UI.view = 'workout';
    const l = lastText(id);
    toast(l ? `已帶入上次紀錄：${l}` : `已加入 ${exById[id].name}`);
  },
  addEx(id) { addExercise(id); UI.sheet = null; UI.view = 'workout'; },
  revealed() { UI.reveal = null; return false; },
  removeEntry(i) { S.active.entries.splice(i, 1); },
  cancelWorkout() {
    if (!window.confirm('要取消這次訓練嗎？已輸入的內容不會儲存。')) return false;
    S.active = null; UI.view = null;
    toast('已取消訓練，未儲存紀錄');
    return undefined;
  },
  setVal(i, n, field, v) {
    const row = setRow(i, n);
    if (!row || !Number.isFinite(v) || v < 0) return false;
    if (field === 'w') row.w = Math.min(999, Math.round(v * 100) / 100);
    else row.r = Math.min(999, Math.max(1, Math.round(v)));
    return undefined;
  },
  toggleSet(i, n) {
    const A = S.active;
    const row = setRow(i, n);
    if (!row) return false;
    row.done = !row.done;
    if (!row.done) { A.restUntil = 0; return undefined; }
    const e = A.entries[i];
    A.restUntil = Date.now() + REST_SEC * 1000;
    toast(prFlags(e)[n] ? `新紀錄！${exById[e.ex].name} ${fmtW(row.w)} kg` : `第 ${n + 1} 組已記錄`);
    return undefined;
  },
  usePrev(i, n) {
    const row = setRow(i, n);
    const l = row && lastEntry(S.active.entries[i].ex);
    const p = l && l.sets[n];
    if (!p) return false;
    row.w = p.w; row.r = p.r;
    return undefined;
  },
  addSet(i) {
    const e = S.active.entries[i];
    const up = e.sets[e.sets.length - 1];
    const l = lastEntry(e.ex);
    const p = l && l.sets[e.sets.length];
    e.sets.push({ w: up ? up.w : p ? p.w : 20, r: p ? p.r : up ? up.r : 10, done: false });
  },
  removeSet(i) { const e = S.active.entries[i]; if (e.sets.length > 1 && !e.sets[e.sets.length - 1].done) e.sets.pop(); else return false; return undefined; },
  skipRest() { S.active.restUntil = 0; },
  restOver() { if (S.active) S.active.restUntil = 0; toast('休息結束，開始下一組'); },
  seeProgress(id) { UI.progEx = id; UI.view = null; UI.tab = 'health'; UI.hTab = 'train'; },
  toTraining(scrollTo) { UI.tab = 'health'; UI.view = null; UI.hTab = 'train'; UI.scrollTo = scrollTo || null; },
  hTab(t) { UI.hTab = t; },
  scrolled() { UI.scrollTo = null; return false; },
  progEx(id) { UI.progEx = id; },
  detail(id) { UI.detailId = id; UI.view = 'detail'; },
  allHist() { UI.allHist = !UI.allHist; },
  hPer(p) { UI.hPer = p; UI.hOff = 0; },
  hOff(d) { UI.hOff = Math.min(0, UI.hOff + d); },
  day(o) { UI.day = o; },
  week(d) { UI.week = Math.max(-1, Math.min(3, UI.week + d)); UI.day = UI.week === 0 ? 0 : -((today0().getDay() + 6) % 7) + UI.week * 7; },
  onlyMine() { UI.onlyMine = !UI.onlyMine; },
  classType(t) { UI.classType = t; UI.onlyMine = false; },
  classGym(id) { UI.classGym = id; },
  book(key) {
    const need = CLASSES[+key.split('|')[2]].need;
    if (S.booked[key]) { delete S.booked[key]; toast(need ? '已取消預約' : '已從行事曆移除'); }
    else { S.booked[key] = true; toast(need ? '預約成功，首頁會顯示下一堂課' : '已加入行事曆'); }
  },
  gymArea(v) { UI.gymArea = v; UI.gymSel = null; },
  gymSel(v) { UI.gymSel = v; },
  gymKind(v) { UI.gymKind = v; },
  gymPark(v) { UI.gymPark = v; },
  gymSort(s) { UI.gymSort = s; },
  pickGym(id) { UI.gymSel = id; UI.sheet = null; },
  nearest() { UI.gymSort = 'dist'; const l = gymList(); if (l[0]) { UI.gymSel = l[0].id; toast(`離你最近：${l[0].name}（${l[0].dist} 公里）`); } },
  setGym(id) { S.gym = id; toast(`已將${gymById[id].name}設為常去據點`); },
  reset() {
    if (!window.confirm('要清除你在原型裡的操作，回到示範資料嗎？')) return false;
    S = fresh(); UI.tab = 'home'; UI.view = null;
    toast('已重設示範資料');
    return undefined;
  },
};

/** 動作：執行後自動存檔並通知畫面更新（回傳 false 的動作不觸發更新）。 */
export const act = Object.fromEntries(Object.entries(raw).map(([k, f]) => [k, (...a) => { if (f(...a) !== false) emit(); }]));
export const exercisesWithHistory = () => EX.filter((e) => lastEntry(e.id));
