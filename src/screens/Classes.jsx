import { Chips, Icon } from '../components/ui.jsx';
import { CLASS_TYPES, GYMS } from '../data.js';
import { act, classesFor, hasMine, useStore } from '../store.js';
import { DAY, WD, today0 } from '../utils.js';

function Cta({ c }) {
  if (c.ended) return <span className="state">已結束</span>;
  if (c.started) return <span className="state">進行中</span>;
  if (c.booked) return <button className="pill done" onClick={() => act.book(c.key)}>{c.need ? '已預約 ✓' : '已加入 ✓'}</button>;
  if (!c.need) return <button className="pill add" onClick={() => act.book(c.key)}>＋ 行事曆</button>;
  return c.left > 0
    ? <button className="pill book" onClick={() => act.book(c.key)}>預約</button>
    : <span className="state">已額滿</span>;
}

function SeatNote({ c }) {
  if (c.started) return null;
  if (!c.need) return <span className="seat">免預約，直接進教室</span>;
  return <span className={`seat ${c.left <= 5 ? 'low' : ''}`}>{c.left > 0 ? `需預約 · 剩 ${c.left} / ${c.cap} 位` : '需預約 · 名額已滿'}</span>;
}

export default function Classes() {
  const { S, UI } = useStore();
  const gymId = UI.classGym || S.gym;
  const t0 = today0().getTime();
  const mon = -((today0().getDay() + 6) % 7) + UI.week * 7;
  const sel = new Date(t0 + UI.day * DAY);
  const all = classesFor(UI.day, gymId);
  const list = UI.onlyMine ? all.filter((c) => c.booked) : all.filter((c) => UI.classType === '全部' || c.type === UI.classType);
  const title = UI.onlyMine ? '我的課' : UI.classType === '全部' ? '全部課表' : `${UI.classType}課表`;
  return (
    <>
      <div className="c-top">
        <label className="branch">
          <Icon name="down" />
          <select value={gymId} onChange={(e) => act.classGym(e.target.value)} aria-label="選擇分店">
            {GYMS.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </label>
        <button className={`mine ${UI.onlyMine ? 'on' : ''}`} onClick={act.onlyMine} aria-pressed={UI.onlyMine}><Icon name="mine" /><small>我的課</small></button>
      </div>
      <div className="c-month">
        <span><b>{title}</b> ｜ {sel.getMonth() + 1}月</span>
        <span>
          <button className="ico" onClick={() => act.week(-1)} aria-label="上一週" disabled={UI.week <= -1}><Icon name="left" /></button>
          <button className="ico" onClick={() => act.week(1)} aria-label="下一週" disabled={UI.week >= 3}><Icon name="right" /></button>
        </span>
      </div>
      <div className="c-week">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const o = mon + i;
          const d = new Date(t0 + o * DAY);
          return (
            <button key={o} className={o === UI.day ? 'on' : ''} onClick={() => act.day(o)} aria-label={`${d.getMonth() + 1} 月 ${d.getDate()} 日${o === 0 ? '，今天' : ''}`}>
              <small>{WD[d.getDay()]}</small><b>{d.getDate()}</b>{hasMine(o, gymId) && <i />}
            </button>
          );
        })}
      </div>
      <div className="c-filter">
        <Chips items={CLASS_TYPES} value={UI.onlyMine ? null : UI.classType} onPick={act.classType} label="課程類型" />
        <div className="legend">
          <span><i className="dot" />有你預約或加入的課</span>
          <span><em className="excl">獨家</em>World Gym 自有課程</span>
          <span><em className="sub">代</em>代課教練</span>
        </div>
      </div>
      <div className="c-list">
        {list.length ? list.map((c) => (
          <div key={c.key} className={`c-row ${c.started ? 'past' : ''}`}>
            <div className="l1">
              <b>{c.name}</b>
              {c.excl && <em className="excl">獨家</em>}
              {c.sub && <em className="sub">代</em>}
              <span className="grow" />
              <Cta c={c} />
            </div>
            <div className="l2">{c.from}-{c.to}</div>
            <div className="l3"><span>{c.coach}</span><SeatNote c={c} /><span className="room">{c.room}</span></div>
          </div>
        )) : <div className="empty">{UI.onlyMine ? '這天沒有你預約或加入的課。' : '這天沒有這類課程。'}</div>}
      </div>
    </>
  );
}
