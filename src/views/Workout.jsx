import { useEffect, useRef, useState } from 'react';
import { exById, gymById } from '../data.js';
import { act, lastEntry, prFlags, useNow, useStore } from '../store.js';
import { clock, fmtW, md, mins, setCount, volume } from '../utils.js';

export function SetRows({ sets }) {
  return sets.map((s, n) => (
    <div key={n} className="setrow">
      <span className="n">第 {n + 1} 組</span>
      <span className="v">{fmtW(s.w)} kg × {s.r} 下 {s.pr && <span className="tag gold">新紀錄</span>}</span>
    </div>
  ));
}

// 可直接輸入的數字格。輸入中的文字留在本地（才打得出「62.」這種中間狀態），合法的數字才寫進 store。
function NumCell({ value, decimal, label, onValue }) {
  const [text, setText] = useState(fmtW(value));
  useEffect(() => { setText((t) => (parseFloat(t.replace(',', '.')) === value ? t : fmtW(value))); }, [value]);
  return (
    <input
      className="num" type="text" inputMode={decimal ? 'decimal' : 'numeric'} autoComplete="off" aria-label={label}
      value={text}
      onChange={(ev) => { setText(ev.target.value); onValue(parseFloat(ev.target.value.replace(',', '.'))); }}
      onBlur={() => setText(fmtW(value))}
      onFocus={(ev) => { const t = ev.target; setTimeout(() => { if (document.activeElement === t) t.setSelectionRange(0, t.value.length); }, 0); }}
    />
  );
}

function Entry({ entry, index }) {
  const x = exById[entry.ex];
  const l = lastEntry(entry.ex);
  const pr = prFlags(entry);
  const last = entry.sets[entry.sets.length - 1];
  return (
    <div className="card entry" data-entry={index}>
      <div className="row">
        <h3>{x.name} <span className="tag">{x.part}</span></h3>
        {!entry.sets.some((s) => s.done) && <button className="tiny lnk" onClick={() => act.removeEntry(index)}>移除動作</button>}
      </div>
      <div className="last">{l ? `上次 ${md(l.date)} 的紀錄已帶入，照做的話每組點 ✓ 就好。` : '第一次記錄這個動作，先從輕的重量開始。'}</div>
      <div className="srow shead" aria-hidden="true"><span>組</span><span>上次</span><span>公斤</span><span>次數</span><span>✓</span></div>
      {entry.sets.map((s, n) => {
        const p = l && l.sets[n];
        return (
          <div key={n} className={`srow ${s.done ? 'done' : ''}`}>
            <span className={`sn ${pr[n] ? 'pr' : ''}`} title={pr[n] ? '新紀錄' : undefined}>{n + 1}</span>
            {p
              ? <button className="sprev" onClick={() => act.usePrev(index, n)} aria-label={`帶入上次的 ${fmtW(p.w)} 公斤 ${p.r} 下`}>{fmtW(p.w)} kg × {p.r}</button>
              : <span className="sprev">—</span>}
            <NumCell value={s.w} decimal label={`第 ${n + 1} 組重量（公斤）`} onValue={(v) => act.setVal(index, n, 'w', v)} />
            <NumCell value={s.r} label={`第 ${n + 1} 組次數`} onValue={(v) => act.setVal(index, n, 'r', v)} />
            <button className="chk" onClick={() => act.toggleSet(index, n)} aria-pressed={!!s.done} aria-label={`第 ${n + 1} 組${s.done ? '已完成，點一下取消' : '完成'}`}>✓</button>
          </div>
        );
      })}
      <div className="setbtns">
        <button className="addset" onClick={() => act.addSet(index)}>＋ 新增一組</button>
        {entry.sets.length > 1 && !last.done && <button className="addset del" onClick={() => act.removeSet(index)} aria-label="移除最後一組">－</button>}
      </div>
    </div>
  );
}

export function Workout() {
  const { S, UI } = useStore();
  const A = S.active;
  const now = useNow(!!A);
  const body = useRef(null);
  const restLeft = A && A.restUntil ? A.restUntil - now : 0;
  useEffect(() => { if (A && A.restUntil && restLeft <= 0) act.restOver(); }, [A, restLeft]);
  // 新加入（或再次選到）的動作捲到畫面上
  useEffect(() => {
    if (UI.reveal == null) return;
    const el = body.current && body.current.querySelector(`[data-entry="${UI.reveal}"]`);
    if (el) el.scrollIntoView({ block: 'start' });
    act.revealed();
  });
  if (!A) return null;
  return (
    <div className="view">
      <div className="vhead">
        <button className="back" onClick={act.closeView} aria-label="返回">‹</button>
        <div className="title"><b>{clock(now - A.start)}</b><small>{gymById[A.gym].name} · {A.auto ? '入場刷卡自動開始' : '手動開始'}</small></div>
        <button className="btn sm white" onClick={act.finish}>結束訓練</button>
      </div>
      <div className="vbody" ref={body}>
        {restLeft > 0 && (
          <div className="rest"><div><small>組間休息</small><br /><b>{clock(restLeft)}</b></div><button onClick={act.skipRest}>略過休息</button></div>
        )}
        {A.entries.length
          ? A.entries.map((e, i) => <Entry key={e.ex} entry={e} index={i} />)
          : <div className="card empty"><b>加入第一個動作</b>點「＋ 新增動作」，掃器材上的 QR Code 或從動作清單挑選。<br />系統會自動帶出你上次的重量和次數。</div>}
        <button className="btn soft block" onClick={() => act.openSheet('picker')}>＋ 新增動作</button>
        <button className="btn block cancel" onClick={act.cancelWorkout}>取消訓練</button>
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
