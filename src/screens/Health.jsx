import { Chips, Icon, LineChart } from '../components/ui.jsx';
import { INBODY, exById, gymById } from '../data.js';
import { act, exercisesWithHistory, setsText, sorted, useNow, useStore, weekStart } from '../store.js';
import { DAY, WD, clock, fmtW, md, mins, setCount, today0, volume } from '../utils.js';

const WEEK_GOAL = 150;
/** 用練到的部位當這次訓練的標題，例如「胸・手臂」。 */
const partsOf = (w) => [...new Set(w.entries.map((e) => exById[e.ex].part))].join('・');

// 本週：哪幾天有練、練了多少
function WeekCard({ history }) {
  const ws = weekStart();
  const t0 = today0().getTime();
  const inWeek = history.filter((w) => w.start >= ws && w.start < ws + 7 * DAY);
  const tMin = inWeek.reduce((x, w) => x + mins(w), 0);
  const tVol = Math.round(inWeek.reduce((x, w) => x + volume(w), 0));
  return (
    <div className="dcard">
      <h3>本週<small>{md(ws)} – {md(ws + 6 * DAY)}</small></h3>
      <div className="wk-stats">
        <div><b>{inWeek.length}</b><small>次訓練</small></div>
        <div><b>{tMin}</b><small>分鐘／目標 {WEEK_GOAL}</small></div>
        <div><b>{tVol.toLocaleString()}</b><small>訓練量（公斤）</small></div>
      </div>
      <div className="wk-days">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const from = ws + i * DAY;
          const d = new Date(from);
          const w = inWeek.find((x) => x.start >= from && x.start < from + DAY);
          const cls = `${w ? 'did' : ''} ${from === t0 ? 'today' : ''}`;
          const label = `${d.getMonth() + 1} 月 ${d.getDate()} 日${from === t0 ? '，今天' : ''}`;
          return w
            ? <button key={i} className={cls} onClick={() => act.detail(w.id)} aria-label={`${label}，練了${partsOf(w)}，看明細`}><small>{WD[d.getDay()]}</small><b>{d.getDate()}</b><span>{partsOf(w)}</span></button>
            : <div key={i} className={cls} aria-label={`${label}，沒有訓練`}><small>{WD[d.getDay()]}</small><b>{d.getDate()}</b><span>&nbsp;</span></div>;
        })}
      </div>
      <div className="goal" role="img" aria-label={`本週運動時長 ${tMin} 分鐘，目標 ${WEEK_GOAL} 分鐘`}><i style={{ width: `${Math.min(100, (tMin / WEEK_GOAL) * 100)}%` }} /></div>
    </div>
  );
}

// 一次訓練：做了哪些動作、每個動作幾公斤幾下幾組
function LogCard({ w }) {
  return (
    <button className="log" onClick={() => act.detail(w.id)}>
      <div className="log-head"><b>{partsOf(w)}</b><span>{mins(w)} 分鐘</span></div>
      <div className="log-meta">{md(w.start)}（{WD[new Date(w.start).getDay()]}）・{gymById[w.gym].short}</div>
      {w.entries.map((e) => (
        <div key={e.ex} className="log-ex">
          <span className="ell">{exById[e.ex].name}{e.sets.some((s) => s.pr) && <em className="tag gold">新紀錄</em>}</span>
          <span>{setsText(e.sets)}</span>
        </div>
      ))}
      <div className="log-foot"><span>{setCount(w)} 組・訓練量 {Math.round(volume(w)).toLocaleString()} 公斤</span><span>看明細 ›</span></div>
    </button>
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
        <div><b className="up">{last.y >= first.y ? '+' : ''}{fmtW(last.y - first.y)} kg</b><small>{pts.length} 次訓練</small></div>
      </div>
    </>
  );
}

export default function Health() {
  const { S, UI } = useStore();
  const A = S.active;
  const now = useNow(!!A);
  const prog = UI.hTab === 'prog';
  const hist = sorted();
  const shown = UI.allHist ? hist : hist.slice(0, 5);

  return (
    <div className="hl">
      <div className="hl-top">
        <h1>我的訓練</h1>
        <button className="btn sm" onClick={A ? act.openWorkout : act.startWorkout}>{A ? '繼續訓練' : '＋ 記錄訓練'}</button>
      </div>
      <div className="hl-tabs" role="tablist" aria-label="訓練分頁">
        {[['log', '做了什麼'], ['prog', '進步']].map(([k, t]) => <button key={k} role="tab" aria-selected={prog === (k === 'prog')} className={prog === (k === 'prog') ? 'on' : ''} onClick={() => act.hTab(k)}>{t}</button>)}
      </div>

      {!prog && <>
        {A && (
          <div className="h-live">
            <div><small>訓練進行中・{gymById[A.gym].short}・已完成 {A.entries.reduce((x, e) => x + e.sets.filter((s) => s.done).length, 0)} 組</small><b>{clock(now - A.start)}</b></div>
            <button className="btn white" onClick={act.openWorkout}>繼續記錄</button>
          </div>
        )}
        <WeekCard history={S.history} />
        <h2 className="hl-sec">訓練紀錄<small>共 {hist.length} 次</small></h2>
        {shown.length
          ? shown.map((w) => <LogCard key={w.id} w={w} />)
          : <div className="dcard"><p className="dmuted">還沒有訓練紀錄。點右上角「＋ 記錄訓練」，或入場刷卡後開始記錄。</p></div>}
        {hist.length > 5 && <button className="dbtn" onClick={act.allHist}>{UI.allHist ? '只看最近 5 次' : `顯示全部 ${hist.length} 次`}</button>}
      </>}

      {prog && <>
        <div className="dcard">
          <h3>動作進步曲線<small>每次訓練的最高重量</small></h3>
          <Progress history={S.history} />
        </div>
        <div className="dcard">
          <h3>InBody × 訓練量<small>示範資料</small></h3>
          <p className="dmuted">骨骼肌量（公斤）</p>
          <LineChart pts={INBODY.map((r) => ({ x: r.m, y: r.muscle }))} unit="公斤" />
          <p className="dmuted" style={{ marginTop: 10 }}>每月訓練量（公噸）</p>
          <LineChart pts={INBODY.map((r) => ({ x: r.m, y: r.vol }))} unit="公噸" />
          <p className="dmuted" style={{ marginTop: 8 }}>體脂率 {INBODY[0].fat}% → {INBODY[INBODY.length - 1].fat}%。體組成和訓練量放在一起看，確認練的有沒有反映在身體上。</p>
        </div>
      </>}

      <h2 className="hl-sec">其他健康功能</h2>
      <div className="others">
        <button onClick={act.na}><Icon name="body" />INBODY</button>
        <button onClick={act.na}><Icon name="ai" />AI 檢測</button>
        <button onClick={act.na}><Icon name="watch" />MYZONE</button>
      </div>
      <button className="dbtn" onClick={act.reset}>重設示範資料</button>
    </div>
  );
}
