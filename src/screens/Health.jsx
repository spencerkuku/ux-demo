import { useEffect, useRef, useState } from 'react';
import { Chips, Icon, LineChart } from '../components/ui.jsx';
import { INBODY, exById, gymById } from '../data.js';
import { act, exercisesWithHistory, hRange, sorted, useStore } from '../store.js';
import { DAY, WD, fmtW, md, mins, setCount, today0, volume, ymd } from '../utils.js';

function Dial({ title, icon, rows, unit }) {
  return (
    <div className="dial-slide">
      <h2>{title}</h2>
      <div className="dial">
        <div>
          <Icon name={icon} className="d-ico" />
          <div className="d-grid">
            <span>{rows[0][0]}</span><b>{rows[0][1]}</b>
            <span>{rows[1][0]}</span><b className="sm">{rows[1][1]}</b>
          </div>
          <em>{unit}</em>
        </div>
      </div>
    </div>
  );
}

function Progress({ history }) {
  const { UI } = useStore();
  const withHist = exercisesWithHistory();
  if (!withHist.length) return <p className="dmuted">完成第一次訓練後，這裡會出現進步曲線。</p>;
  const exId = withHist.find((e) => e.id === UI.progEx) ? UI.progEx : withHist[0].id;
  const pts = [...history].sort((x, y) => x.start - y.start).flatMap((w) => {
    const e = w.entries.find((x) => x.ex === exId);
    return e ? [{ x: md(w.start), y: Math.max(...e.sets.map((s) => s.w)) }] : [];
  });
  const first = pts[0], last = pts[pts.length - 1];
  return (
    <>
      <Chips items={withHist.map((e) => [e.id, e.name])} value={exId} onPick={act.progEx} label="選擇動作" />
      <LineChart pts={pts} unit="公斤" />
      <div className="stat3">
        <div><b>{fmtW(first.y)} kg</b><small>第一次 {first.x}</small></div>
        <div><b>{fmtW(last.y)} kg</b><small>最近 {last.x}</small></div>
        <div><b className="lime">{last.y >= first.y ? '+' : ''}{fmtW(last.y - first.y)} kg</b><small>{pts.length} 次訓練</small></div>
      </div>
    </>
  );
}

export default function Health() {
  const { S, UI } = useStore();
  const [dial, setDial] = useState(0);
  const histRef = useRef(null);

  // 按右上角「運動紀錄」時，切到訓練分頁並捲到紀錄列表
  useEffect(() => {
    if (UI.scrollTo === 'hist' && histRef.current) { histRef.current.scrollIntoView(); act.scrolled(); }
  });

  const { a, b, goal } = hRange();
  const inR = S.history.filter((w) => w.start >= a && w.start < b);
  const tMin = inR.reduce((x, w) => x + mins(w), 0);
  const tVol = Math.round(inR.reduce((x, w) => x + volume(w), 0));
  const tSets = inR.reduce((x, w) => x + setCount(w), 0);

  const t0 = today0().getTime();
  const days = [6, 5, 4, 3, 2, 1, 0].map((ago) => {
    const from = t0 - ago * DAY;
    const v = S.history.filter((w) => w.start >= from && w.start < from + DAY).reduce((x, w) => x + volume(w), 0);
    return { ago, v, wd: WD[new Date(from).getDay()] };
  });
  const maxV = Math.max(1, ...days.map((d) => d.v));
  const train = UI.hTab === 'train';
  const hist = sorted();
  const shown = UI.allHist ? hist : hist.slice(0, 4);

  return (
    <div className="hl">
      <div className="hl-top"><h1>健康總覽</h1><button onClick={() => act.toTraining('hist')}>運動紀錄</button></div>
      <div className="hl-tabs" role="tablist" aria-label="健康分頁">
        {[['overview', '總覽'], ['train', '訓練']].map(([k, t]) => <button key={k} role="tab" aria-selected={train === (k === 'train')} className={train === (k === 'train') ? 'on' : ''} onClick={() => act.hTab(k)}>{t}</button>)}
      </div>
      {!train && <>
      <div className="hl-goal"><button onClick={act.na}>變更運動目標 ›</button></div>
      <div className="hl-seg" role="group" aria-label="期間">
        {[['w', '週'], ['m', '月'], ['y', '年']].map(([k, t]) => <button key={k} className={UI.hPer === k ? 'on' : ''} onClick={() => act.hPer(k)}>{t}</button>)}
      </div>
      <div className="hl-range">
        <button className="ico" onClick={() => act.hOff(-1)} aria-label="上一期"><Icon name="left" /></button>
        <span>{ymd(a)} - {ymd(b - DAY)}</span>
        <button className="ico" onClick={() => act.hOff(1)} aria-label="下一期" disabled={UI.hOff >= 0}><Icon name="right" /></button>
      </div>

      <div className="dials" onScroll={(e) => setDial(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.scrollWidth / 3 || 1)))}>
        <Dial title="運動時長" icon="clock" rows={[['累計', tMin], ['目標', goal[0]]]} unit="分鐘" />
        <Dial title="訓練量" icon="plus" rows={[['累計', tVol.toLocaleString()], ['組數', tSets]]} unit="公斤" />
        <Dial title="訓練次數" icon="calok" rows={[['累計', inR.length], ['目標', goal[1]]]} unit="次" />
      </div>
      <div className="dial-dots" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={dial === i ? 'on' : ''} />)}</div>
      <p className="hl-note">入場刷卡會自動計入運動時長，不用再手動輸入。</p>

      <div className="tiles">
        <button className="tile" onClick={act.na}><Icon name="body" /><span>INBODY</span></button>
        <button className="tile" onClick={act.na}><Icon name="ai" /><span>AI 檢測</span></button>
        <button className="tile" onClick={act.na}><Icon name="watch" /><span>MYZONE</span></button>
        <button className="tile hi" onClick={S.active ? act.openWorkout : act.startWorkout}><Icon name="plus" /><span>{S.active ? '繼續訓練' : '記錄訓練'}</span></button>
      </div>

      <button className="dbtn" onClick={() => act.hTab('train')}>看動作進步曲線與運動紀錄 ›</button>
      </>}

      {train && <>
      <div className="dcard">
        <h3>動作進步曲線<small>近一個月，每次訓練的最高重量</small></h3>
        <Progress history={S.history} />
      </div>

      <div className="dcard">
        <h3>近 7 天訓練量<small>重量 × 次數（公斤）</small></h3>
        <div className="bars">
          {days.map((d) => (
            <div key={d.ago} className={`bar ${d.ago === 0 ? 'today' : ''}`}>
              <small>{d.v ? `${(d.v / 1000).toFixed(1)}k` : ''}</small>
              <i className={d.v ? '' : 'zero'} style={{ height: d.v ? Math.max(6, (d.v / maxV) * 70) : 3 }} />
              <span>{d.ago === 0 ? '今天' : d.wd}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="dcard">
        <h3>InBody × 訓練量<small>示範資料</small></h3>
        <p className="dmuted">骨骼肌量（公斤）</p>
        <LineChart pts={INBODY.map((r) => ({ x: r.m, y: r.muscle }))} unit="公斤" />
        <p className="dmuted" style={{ marginTop: 10 }}>每月訓練量（公噸）</p>
        <LineChart pts={INBODY.map((r) => ({ x: r.m, y: r.vol }))} unit="公噸" />
        <p className="dmuted" style={{ marginTop: 8 }}>體脂率 {INBODY[0].fat}% → {INBODY[INBODY.length - 1].fat}%。體組成和訓練量放在一起看，確認練的有沒有反映在身體上。</p>
      </div>

      <div className="dcard" ref={histRef}>
        <h3>運動紀錄<small>共 {hist.length} 次</small></h3>
        {shown.length ? shown.map((w) => (
          <button key={w.id} className="hist" onClick={() => act.detail(w.id)}>
            <div className="grow">
              <b>{md(w.start)}（{WD[new Date(w.start).getDay()]}）{gymById[w.gym].short}</b>
              <div className="dmuted ell">{w.entries.map((e) => exById[e.ex].name).join('、')}</div>
            </div>
            <div className="r"><b>{mins(w)} 分</b><div className="dmuted">{setCount(w)} 組</div></div>
          </button>
        )) : <p className="dmuted">還沒有訓練紀錄。</p>}
        {hist.length > 4 && <button className="dbtn" onClick={act.allHist}>{UI.allHist ? '收合' : '顯示全部'}</button>}
      </div>
      </>}
      <button className="dbtn" onClick={act.reset}>重設示範資料</button>
    </div>
  );
}
