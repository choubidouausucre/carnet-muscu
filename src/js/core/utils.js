/* Petits outils sans état : dates au format AAAA-MM-JJ, nombres, textes. */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const pad = (n) => String(n).padStart(2, '0');

const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const today = () => isoOf(new Date());

export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (s, n) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};

export const monthKey = (s) => s.slice(0, 7);

export const mondayOf = (s) => {
  const d = parseISO(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return isoOf(d);
};

export const dowOf = (s) => parseISO(s).getDay();

export const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const num = (v) => {
  if (v === '' || v == null) return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

export const clone = (o) => JSON.parse(JSON.stringify(o));

export const fmt = (n, dec = 1) =>
  n == null || !Number.isFinite(n) ? '—' : (Math.round(n * 10 ** dec) / 10 ** dec).toLocaleString('fr-FR');

export const fmtInt = (n) => fmt(n, 0);

export const fmtDate = (s, o) =>
  parseISO(s).toLocaleDateString('fr-FR', o || { weekday: 'long', day: 'numeric', month: 'long' });

export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const clock = (sec) => {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(sec % 60)}` : `${m}:${pad(sec % 60)}`;
};

export const hm = (min) => {
  min = Math.round(min);
  const h = Math.floor(min / 60);
  return h ? `${h}\u00a0h\u00a0${pad(min % 60)}` : `${min}\u00a0min`;
};

export const repsMax = (r) => {
  const m = String(r || '').match(/(\d+)\s*$/);
  return m ? +m[1] : null;
};

export const repsMin = (r) => {
  const m = String(r || '').match(/^\s*(\d+)/);
  return m ? +m[1] : null;
};

export const e1rm = (w, r) => (!w || !r ? 0 : r === 1 ? w : w * (1 + r / 30));

export const shortEx = (name) =>
  String(name || '')
    .split(/\s*[(:/·]\s*/)[0]
    .trim();

export const lc = (s) => {
  const t = shortEx(s);
  return t.charAt(0).toLowerCase() + t.slice(1);
};

export const listFr = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} et ${a[a.length - 1]}`);
