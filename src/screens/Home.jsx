import { Icon } from '../components/ui.jsx';
import { VIDEOS, exById, gymById } from '../data.js';
import { act, nextBooked, sorted, useNow, useStore, weekMinutes } from '../store.js';
import { clock, crowdOf, md } from '../utils.js';

export default function Home() {
  const { S } = useStore();
  const A = S.active;
  const now = useNow(!!A);
  const g = gymById[S.gym];
  const cr = crowdOf(g.crowd);
  const nb = nextBooked();
  const last = sorted()[0];
  return (
    <>
      <div className="h-top">
        <button className="ico" onClick={act.na} aria-label="信箱，6 則未讀"><Icon name="mail" /><i className="badge">6</i></button>
        <div className="wordmark" aria-label="World Gym">WORLD GYM</div>
        <button className="ico" onClick={() => act.tab('classes')} aria-label="我的行事曆"><Icon name="calok" /></button>
      </div>
      <div className="h-sheet">
        <div className="h-member">
          <div className="avatar" aria-hidden="true">凱</div>
          <div className="grow"><b className="welcome">Welcome</b><div className="muted">阿凱 · 會籍至 2027/06/30</div></div>
          <button className="wg" onClick={act.na}><b>WG▶</b><small>影音</small></button>
          <button className="bc" onClick={() => act.openScan('entry')}><Icon name="barcode" /><small>{A ? '離場' : '入場'}</small></button>
        </div>

        {A && (
          <div className="h-live">
            <div><small>訓練進行中 · {gymById[A.gym].short}</small><b>{clock(now - A.start)}</b></div>
            <button className="btn white" onClick={act.openWorkout}>繼續記錄</button>
          </div>
        )}

        <div className="h-quick">
          <button className="q" onClick={() => act.tab('classes')}>
            <small>下一堂課</small>
            {nb
              ? <><b>{nb.o === 0 ? '今天' : nb.o === 1 ? '明天' : md(nb.start)} {nb.from}</b><span>{nb.name} · {nb.gym.short}</span></>
              : <><b>尚未預約</b><span>看課表</span></>}
          </button>
          <button className="q" onClick={() => act.tab('gyms')}>
            <small>{g.short}現在人流</small>
            <b className={`c-${cr.c}`}>{cr.t}</b><span>約 {g.crowd}% 滿</span>
          </button>
          <button className="q wide" onClick={() => (A ? act.openWorkout() : act.tab('health'))}>
            <small>訓練紀錄</small>
            <b>本週 {weekMinutes()} / 150 分鐘</b>
            <span>{last ? `上次 ${md(last.start)}：${last.entries.map((e) => exById[e.ex].name).slice(0, 2).join('、')}` : '還沒有紀錄'}</span>
          </button>
        </div>

        <button className="banner" onClick={act.na} aria-label="活動：歲末感恩回饋月">
          <span className="yr">2026</span>
          <b>歲末感恩<br /><em>回饋月！</em></b>
          <span className="sub">教練課單日滿額送電子鍋</span>
          <span className="dots" aria-hidden="true"><i /><i className="on" /><i /><i /></span>
        </button>

        <div className="sec"><h2>免費影音</h2><button onClick={act.na}>查看更多 ›</button></div>
        <div className="hscroll">
          {VIDEOS.map((v) => (
            <button key={v.title} className="video" onClick={act.na}>
              <span className="wgmark">WG▶</span><span className="free">FREE</span>
              <b>{v.title}</b><span>{v.len} ｜ {v.level}</span>
            </button>
          ))}
        </div>

        <div className="sec"><h2>最新活動</h2></div>
        <div className="hscroll">
          <button className="act a1" onClick={act.na}>室內體能挑戰賽</button>
          <button className="act a2" onClick={act.na}>夏季會員日</button>
        </div>
      </div>
    </>
  );
}
