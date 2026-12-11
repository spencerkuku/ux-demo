import { act } from '../store.js';
import { fmtW } from '../utils.js';

const PATHS = {
  home: <path d="M4 11l8-7 8 7v9H4z" />,
  cls: <><circle cx="8" cy="4.5" r="1.8" /><circle cx="16" cy="4.5" r="1.8" /><path d="M4 10l4-2 3 3-2 4 2 5M8 8l-1 6-3 5M20 10l-4-2-3 3 2 4-2 5M16 8l1 6 3 5" /></>,
  scan: <path d="M5 9V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2M5 15v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2M8 12h8" />,
  flag: <path d="M6 21V4h12l-2.5 4 2.5 4H6" />,
  clip: <><rect x="5" y="5" width="14" height="16" rx="2" /><path d="M9 5V3h6v2M9 11h6M9 15h4" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M4 7l8 6 8-6" /></>,
  calok: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4" /></>,
  barcode: <path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 8v8M11 8v8M13.5 8v8M16 8v8" />,
  down: <path d="M6 9l6 6 6-6" />,
  left: <path d="M15 5l-7 7 7 7" />,
  right: <path d="M9 5l7 7-7 7" />,
  mine: <><rect x="4" y="4" width="14" height="16" rx="2" /><path d="M8 9h6M8 13h3" /><circle cx="17" cy="17" r="4" fill="currentColor" stroke="none" /></>,
  menu: <path d="M5 7h14M5 12h14M5 17h14" />,
  target: <><circle cx="12" cy="12" r="6" /><path d="M12 3v5M12 16v5M3 12h5M16 12h5" /></>,
  body: <><circle cx="12" cy="5" r="2" /><path d="M8 9h8v6h-2v6h-4v-6H8z" /></>,
  ai: <><circle cx="8" cy="6" r="2" /><circle cx="16" cy="18" r="2" /><path d="M6 19L18 5" /></>,
  watch: <><rect x="7" y="6" width="10" height="12" rx="3" /><path d="M9 6V3h6v3M9 18v3h6v-3M9 12h2l1-2 1 4 1-2h1" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></>,
};

export function Icon({ name, className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

export function CrowdBar({ crowd, color }) {
  return <div className="crowd-bar"><i className={`b-${color}`} style={{ width: `${crowd}%` }} /></div>;
}

export function Chips({ items, value, onPick, label, style }) {
  return (
    <div className="chips" role="group" aria-label={label} style={style}>
      {items.map((it) => {
        const [v, text] = Array.isArray(it) ? it : [it, it];
        return <button key={v} className={`chip ${v === value ? 'on' : ''}`} onClick={() => onPick(v)}>{text}</button>;
      })}
    </div>
  );
}

export function Sheet({ title, children }) {
  return (
    <div className="scrim" onClick={act.closeSheet}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head"><h2>{title}</h2><button className="x" onClick={act.closeSheet} aria-label="關閉">✕</button></div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

/** 深色底用的折線圖。pts: [{ x: 標籤, y: 數值 }] */
export function LineChart({ pts, unit }) {
  const W = 340, H = 150, L = 34, R = 12, T = 14, B = 26;
  const ink = '#b4f03c', grid = '#45474b', txt = '#b9bfcb';
  const ys = pts.map((p) => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi === lo) { hi += 1; lo -= 1; }
  const padY = (hi - lo) * 0.15; lo -= padY; hi += padY;
  const x = (i) => (pts.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1));
  const y = (v) => T + ((hi - v) * (H - T - B)) / (hi - lo);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ');
  const last = pts.length - 1;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`折線圖，最新 ${fmtW(pts[last].y)} ${unit}`}>
      {[0, 0.5, 1].map((f) => {
        const v = lo + padY + (hi - lo - 2 * padY) * f;
        return (
          <g key={f}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={grid} />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill={txt}>{fmtW(Math.round(v * 10) / 10)}</text>
          </g>
        );
      })}
      <path d={path} fill="none" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" />
      {pts.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.y)} r={i === last ? 5 : 3.5} fill={i === last ? ink : '#2f3033'} stroke={ink} strokeWidth="2" />)}
      {pts.map((p, i) => (pts.length <= 6 || i === 0 || i === last) && (
        <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'} fontSize="10" fill={txt}>{p.x}</text>
      ))}
    </svg>
  );
}
