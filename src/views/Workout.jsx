import { useEffect } from 'react';
import { exById, gymById } from '../data.js';
import { act, lastEntry, lastText, useNow, useStore } from '../store.js';
import { clock, fmtW, md, mins, setCount, volume } from '../utils.js';

export function SetRows({ sets, onUndo }) {
  return sets.map((s, n) => (
    <div key={n} className="setrow">
      <span className="n">第 {n + 1} 組</span>
      <span className="v">{fmtW(s.w)} kg × {s.r} 下 {s.pr && <span className="tag gold">新紀錄</span>}</span>
      {onUndo && n === sets.length - 1 && <button className="undo" onClick={onUndo}>取消</button>}
      {onUndo !== undefined && <span className="ok" aria-label="已完成">✓</span>}
    </div>
  ));
}

function Stepper({ label, value, field, step }) {
  return (
    <div className="stepper">
      <small>{label}</small>
      <div className="ctl">
        <button onClick={() => act.adj(field, -step)} aria-label={`減少${label}`}>−</button>
        <b>{value}</b>
        <button onClick={() => act.adj(field, step)} aria-label={`增加${label}`}>＋</button>
      </div>
    </div>
  );
}

function Entry({ entry, index, current }) {
  const x = exById[entry.ex];
  if (!current) {
    return (
      <div className="card entry collapsed">
        <button className="head" onClick={() => act.focus(index)}>
          <div>
            <b>{x.name}</b>
            <div className="muted">{entry.sets.length ? `已完成 ${entry.sets.length} 組 · 最高 ${fmtW(Math.max(...entry.sets.map((s) => s.w)))} kg` : '尚未記錄'}</div>
          </div>
          <span className="tag">展開</span>
        </button>
      </div>
    );
  }
  const lt = lastText(entry.ex);
  const l = lastEntry(entry.ex);
  return (
    <div className="card entry">
      <div className="row">
        <h3>{x.name} <span className="tag">{x.part}</span></h3>
        {!entry.sets.length && <button className="tiny" style={{ minHeight: 36, textDecoration: 'underline' }} onClick={() => act.removeEntry(index)}>移除</button>}
      </div>
      <div className="last">{lt ? <>上次 {md(l.date)}：<b>{lt}</b></> : '第一次記錄這個動作，先從輕的重量開始。'}</div>
      <SetRows sets={entry.sets} onUndo={act.undoSet} />
      <div className="steppers">
        <Stepper label="重量（公斤）" value={fmtW(entry.draft.w)} field="w" step={x.step} />
        <Stepper label="次數" value={entry.draft.r} field="r" step={1} />
      </div>
      <button className="btn big block" onClick={act.doneSet}>✓ 完成第 {entry.sets.length + 1} 組</button>
    </div>
  );
}

export function Workout() {
  const { S } = useStore();
  const A = S.active;
  const now = useNow(!!A);
  const restLeft = A && A.restUntil ? A.restUntil - now : 0;
  useEffect(() => { if (A && A.restUntil && restLeft <= 0) act.restOver(); }, [A, restLeft]);
  if (!A) return null;
  return (
    <div className="view">
      <div className="vhead">
        <button className="back" onClick={act.closeView} aria-label="返回">‹</button>
        <div className="title"><b>{clock(now - A.start)}</b><small>{gymById[A.gym].name} · {A.auto ? '入場刷卡自動開始' : '手動開始'}</small></div>
        <button className="btn sm white" onClick={act.finish}>結束訓練</button>
      </div>
      <div className="vbody">
        {restLeft > 0 && (
          <div className="rest"><div><small>組間休息</small><br /><b>{clock(restLeft)}</b></div><button onClick={act.skipRest}>略過休息</button></div>
        )}
        {A.entries.length
          ? A.entries.map((e, i) => <Entry key={e.ex} entry={e} index={i} current={i === A.cur} />)
          : <div className="card empty"><b>加入第一個動作</b>掃器材上的 QR Code，或從動作庫挑選。<br />系統會自動帶出你上次的重量和次數。</div>}
        <div className="grid2">
          <button className="btn dark" onClick={() => act.openScan('equip')}>掃器材 QR</button>
          <button className="btn ghost" onClick={() => act.openSheet('picker')}>＋ 動作庫</button>
        </div>
      </div>
    </div>
  );
}

function HeroStats({ w }) {
  return (
    <div className="stat3">
      <div><b>{mins(w)} 分</b><small>運動時長</small></div>
      <div><b>{setCount(w)} 組</b><small>{w.entries.length} 個動作</small></div>
      <div><b>{Math.round(volume(w)).toLocaleString()}</b><small>訓練量（公斤）</small></div>
    </div>
  );
}
function WorkoutBody({ w }) {
  return w.entries.map((e) => (
    <div key={e.ex} className="card">
      <h2>{exById[e.ex].name}<span className="tiny">{e.sets.length} 組</span></h2>
      <SetRows sets={e.sets} />
    </div>
  ));
}

export function Summary() {
  const { UI } = useStore();
  const w = UI.summary;
  if (!w) return null;
  const prs = [...new Set(w.entries.flatMap((e) => e.sets.filter((s) => s.pr).map((s) => `${exById[e.ex].name} ${fmtW(s.w)} kg`)))];
  return (
    <div className="view">
      <div className="vhead">
        <button className="back" onClick={act.closeView} aria-label="關閉">‹</button>
        <div className="title"><b>訓練完成</b><small>{md(w.start)} · {gymById[w.gym].name}</small></div>
      </div>
      <div className="vbody">
        <div className="sum-hero"><h2>辛苦了，阿凱</h2><div className="sub">紀錄已儲存，時長已計入本週目標</div><HeroStats w={w} /></div>
        {prs.length > 0 && (
          <div className="card"><h2>突破個人紀錄</h2>{prs.map((p) => <div key={p} style={{ padding: '4px 0' }}><span className="tag gold">新紀錄</span> <b>{p}</b></div>)}</div>
        )}
        <WorkoutBody w={w} />
        <div className="grid2">
          <button className="btn ghost" onClick={act.closeView}>回首頁</button>
          <button className="btn" onClick={() => act.seeProgress(w.entries[0].ex)}>看進步曲線</button>
        </div>
      </div>
    </div>
  );
}

export function Detail() {
  const { S, UI } = useStore();
  const w = S.history.find((x) => x.id === UI.detailId);
  if (!w) return null;
  return (
    <div className="view">
      <div className="vhead">
        <button className="back" onClick={act.closeView} aria-label="返回">‹</button>
        <div className="title"><b>{md(w.start)}</b><small>{gymById[w.gym].name}</small></div>
      </div>
      <div className="vbody"><div className="sum-hero"><HeroStats w={w} /></div><WorkoutBody w={w} /></div>
    </div>
  );
}
