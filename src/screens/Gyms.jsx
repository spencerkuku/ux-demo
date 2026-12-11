import { CrowdBar, Icon } from '../components/ui.jsx';
import { AREAS } from '../data.js';
import { act, gymList, useStore } from '../store.js';
import { crowdOf } from '../utils.js';

function Select({ value, onChange, label, options }) {
  return (
    <label>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  );
}

export default function Gyms() {
  const { S, UI } = useStore();
  const list = gymList();
  const g = list.find((x) => x.id === (UI.gymSel || S.gym)) || list[0];
  const cr = g && crowdOf(g.crowd);
  return (
    <div className="g-map">
      <div className="g-shape s1" /><div className="g-shape s2" /><div className="g-shape s3" />
      <div className="g-ctl">
        <div className="g-bar">
          <Select value={UI.gymArea} onChange={act.gymArea} label="地區" options={[['全部', '全部地區'], ...AREAS.map((a) => [a, a])]} />
          <Select value={g ? g.id : ''} onChange={act.gymSel} label="分店" options={list.length ? list.map((x) => [x.id, x.short]) : [['', '無符合分店']]} />
        </div>
        <button className="g-round" onClick={() => act.openSheet('gyms')} aria-label="列表檢視"><Icon name="menu" /></button>
      </div>
      <div className="g-pills">
        <Select value={UI.gymKind} onChange={act.gymKind} label="場館類別" options={[['全部', '場館類別'], ['一般', '一般'], ['Elite', 'Elite']]} />
        <Select value={UI.gymPark} onChange={act.gymPark} label="有無停車位" options={[['不限', '有無停車位'], ['汽車', '有汽車位'], ['機車', '有機車位']]} />
      </div>
      {g && <div className="g-pin" aria-hidden="true">WORLD<br />GYM</div>}
      <button className="g-round g-loc" onClick={act.nearest} aria-label="找離我最近的分店"><Icon name="target" /></button>
      {g ? (
        <div className="g-card">
          <div className="g-photo" aria-hidden="true">場館照片</div>
          <div className="grow">
            <div className="row">
              <b className="g-name">{g.name}</b>
              {g.kind === 'Elite' && <span className="g-elite">WORLD GYM<br /><i>Elite</i></span>}
            </div>
            <div className="g-l"><span className="open">營業中</span> {g.hours}</div>
            <div className="g-l">{g.addr}</div>
            <div className="g-new"><span>距離 <b>{g.dist} 公里</b></span><span>人流 <b className={`c-${cr.c}`}>{cr.t} {g.crowd}%</b></span></div>
            <CrowdBar crowd={g.crowd} color={cr.c} />
            <div className="g-park">汽車：{g.car || '無'}<br />機車：{g.moto || '無'}</div>
            {g.id === S.gym
              ? <span className="tag red">常去據點</span>
              : <button className="pill add" onClick={() => act.setGym(g.id)}>設為常去據點</button>}
          </div>
        </div>
      ) : <div className="g-card"><div className="empty">沒有符合條件的分店，請調整篩選。</div></div>}
    </div>
  );
}
