import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CrowdBar, Icon } from '../components/ui.jsx';
import { AREAS, ME } from '../data.js';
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

// 真的地圖：Leaflet + OpenStreetMap 圖磚。分店是圖釘，點圖釘等於選那間店。
function GymMap({ gyms, selId, home }) {
  const box = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);

  useEffect(() => {
    const m = L.map(box.current, { zoomControl: false, attributionControl: false }).setView([ME.lat, ME.lng], 14);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(m);
    L.marker([ME.lat, ME.lng], { icon: L.divIcon({ className: '', html: '<div class="g-me"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), interactive: false, keyboard: false }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  // 圖釘跟著篩選結果與選取的分店更新
  const ids = gyms.map((g) => g.id).join(',');
  useEffect(() => {
    if (!map.current) return;
    layer.current.clearLayers();
    gyms.forEach((g) => {
      const cr = crowdOf(g.crowd);
      const html = `<div class="g-pin ${g.id === selId ? 'on' : ''}"><b>WG</b><i class="b-${cr.c}"></i></div>`;
      L.marker([g.lat, g.lng], { icon: L.divIcon({ className: '', html, iconSize: [44, 44], iconAnchor: [22, 22] }), title: `${g.name}${g.id === home ? '（常去據點）' : ''}`, alt: g.name, zIndexOffset: g.id === selId ? 1000 : 0 })
        .on('click', () => act.gymSel(g.id))
        .addTo(layer.current);
    });
  }, [ids, selId, home]); // eslint-disable-line react-hooks/exhaustive-deps

  // 把選到的分店移到沒被上方篩選列和下方資訊卡蓋住的區域中間
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    m.invalidateSize();
    const sel = gyms.find((g) => g.id === selId);
    const pts = sel ? [[sel.lat, sel.lng]] : gyms.map((g) => [g.lat, g.lng]);
    if (!pts.length) return;
    m.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [30, 140], paddingBottomRight: [30, 280], maxZoom: 15 });
  }, [ids, selId]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="g-leaflet" ref={box} role="application" aria-label="分店地圖，可拖曳與縮放，點圖釘選擇分店" />;
}

export default function Gyms() {
  const { S, UI } = useStore();
  const list = gymList();
  const g = list.find((x) => x.id === (UI.gymSel || S.gym)) || list[0];
  const cr = g && crowdOf(g.crowd);
  return (
    <div className="g-map">
      <GymMap gyms={list} selId={g ? g.id : null} home={S.gym} />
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
      <div className="g-bottom">
        <div className="g-tools">
          <a className="g-attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap 貢獻者</a>
          <button className="g-round" onClick={act.nearest} aria-label="找離我最近的分店"><Icon name="target" /></button>
        </div>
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
    </div>
  );
}
