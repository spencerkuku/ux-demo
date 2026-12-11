export const DAY = 86400000;
export const WD = ['日', '一', '二', '三', '四', '五', '六'];

export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`; };
export const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const md = (t) => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
export const fmtW = (w) => (Number.isInteger(w) ? String(w) : w.toFixed(1));
export const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  return `${h ? h + ':' : ''}${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};
export const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

export const mins = (w) => Math.max(1, Math.round((w.end - w.start) / 60000));
export const volume = (w) => w.entries.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.w * s.r, 0), 0);
export const setCount = (w) => w.entries.reduce((a, e) => a + e.sets.length, 0);
export const crowdOf = (p) => (p < 40 ? { t: '舒適', c: 'green' } : p < 70 ? { t: '適中', c: 'amber' } : { t: '擁擠', c: 'red' });
