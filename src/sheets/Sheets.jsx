import { useState } from 'react';
import { Chips, Sheet } from '../components/ui.jsx';
import { EX, PARTS } from '../data.js';
import { act, gymList, lastText, useStore } from '../store.js';
import { crowdOf, hash } from '../utils.js';

const BARS = Array.from({ length: 46 }, (_, i) => 1 + (hash('wg' + i) % 4));

export function ScanSheet() {
  const { S, UI } = useStore();
  const A = S.active;
  return (
    <Sheet title="掃描">
      <div className="seg" hidden={UI.scanMode === 'entered'}>
        <button className={UI.scanMode === 'entry' ? 'on' : ''} onClick={() => act.scanMode('entry')}>入場條碼</button>
        <button className={UI.scanMode === 'equip' ? 'on' : ''} onClick={() => act.scanMode('equip')}>掃器材 QR</button>
      </div>
      {UI.scanMode === 'entered' ? (
        <div className="entered">
          <div className="big-ok" aria-hidden="true">✓</div>
          <h3>入場成功・今日訓練已開始</h3>
          <p className="muted">已開始計時，離場刷卡時會自動結束並計入運動時長。</p>
          <button className="btn big block" onClick={act.startLogging}>開始記錄</button>
          <button className="btn ghost block" style={{ marginTop: 8 }} onClick={act.closeSheet}>稍後再記</button>
        </div>
      ) : UI.scanMode === 'entry' ? (
        <div style={{ textAlign: 'center' }}>
          <div className="muted">{A ? '離場時將條碼對準櫃檯讀取機' : '入場時將條碼對準櫃檯讀取機'}</div>
          <div className="barcode">{BARS.map((w, i) => <i key={i} style={{ width: w }} />)}</div>
          <div className="tiny" style={{ letterSpacing: '.2em', marginBottom: 16 }}>WG 2041 8876 · 阿凱</div>
          {A
            ? <button className="btn big block dark" onClick={act.finish}>模擬離場刷卡（結束並儲存訓練）</button>
            : <button className="btn big block" onClick={act.checkin}>模擬入場刷卡</button>}
          <div className="tiny" style={{ marginTop: 10 }}>原型以按鈕模擬櫃檯讀取條碼的動作。{!A && '刷卡成功後會自動開始訓練計時。'}</div>
        </div>
      ) : (
        <>
          <div className="finder"><span>將器材上的 QR Code 對準框線</span></div>
          <div className="sec-title">原型模擬：點一台器材，代表掃到它的 QR Code</div>
          {EX.filter((e) => e.equip).map((e) => {
            const lt = lastText(e.id);
            return (
              <button key={e.id} className="li" onClick={() => act.scanEquip(e.id)}>
                <div><b>{e.equip}</b><span className="muted">{e.name}{lt && ` · 上次 ${lt}`}</span></div>
                <span className="tag red">掃描</span>
              </button>
            );
          })}
        </>
      )}
    </Sheet>
  );
}

export function PickerSheet() {
  const { S } = useStore();
  const [q, setQ] = useState('');
  const [part, setPart] = useState('全部');
  const k = q.trim().toLowerCase();
  const list = EX.filter((e) => (part === '全部' || e.part === part) && (!k || e.name.toLowerCase().includes(k) || e.part.includes(k)));
  const inSession = new Set((S.active ? S.active.entries : []).map((e) => e.ex));
  return (
    <Sheet title="新增動作">
      <button className="btn dark block" style={{ marginBottom: 12 }} onClick={() => act.openScan('equip')}>掃描器材 QR Code</button>
      <div className="sec-title">或從動作清單選擇</div>
      <input className="search" type="search" placeholder="搜尋動作，例如：啞鈴飛鳥" aria-label="搜尋動作" value={q} onChange={(e) => setQ(e.target.value)} />
      <Chips items={PARTS} value={part} onPick={setPart} label="部位" style={{ marginBottom: 6 }} />
      {list.length ? list.map((e) => {
        const lt = lastText(e.id);
        const added = inSession.has(e.id);
        return (
          <button key={e.id} className="li" onClick={() => act.addEx(e.id)}>
            <div><b>{e.name} <span className="tag">{e.part}</span></b><span className="muted">{lt ? `上次 ${lt}` : '尚無紀錄'}</span></div>
            <span className={`tag ${added ? '' : 'red'}`}>{added ? '已加入' : '加入'}</span>
          </button>
        );
      }) : <div className="empty">找不到符合的動作。</div>}
    </Sheet>
  );
}

export function GymsSheet() {
  const { S, UI } = useStore();
  const list = gymList();
  return (
    <Sheet title="分店列表">
      <div className="seg">
        <button className={UI.gymSort === 'dist' ? 'on' : ''} onClick={() => act.gymSort('dist')}>離我最近</button>
        <button className={UI.gymSort === 'crowd' ? 'on' : ''} onClick={() => act.gymSort('crowd')}>人最少</button>
      </div>
      {list.length ? list.map((g) => {
        const cr = crowdOf(g.crowd);
        return (
          <button key={g.id} className="li" onClick={() => act.pickGym(g.id)}>
            <div><b>{g.name} {g.id === S.gym && <span className="tag red">常去</span>}</b><span className="muted">{g.dist} 公里 · {g.hours}</span></div>
            <div style={{ textAlign: 'right', flex: 'none' }}><b className={`c-${cr.c}`}>{cr.t}</b><div className="tiny">{g.crowd}% 滿</div></div>
          </button>
        );
      }) : <div className="empty">沒有符合條件的分店。</div>}
    </Sheet>
  );
}
