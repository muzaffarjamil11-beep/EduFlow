export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const pad = (n: number | string) => String(n).padStart(2, '0');
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEK7 = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/* ---- dates are plain "YYYY-MM-DD" strings, months are "YYYY-MM" ---- */
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const TODAY = () => iso(new Date());
export const pd = (s: string) => new Date(s + 'T00:00:00');
export const addDays = (s: string, n: number) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a: string, b: string) => Math.round((pd(b).getTime() - pd(a).getTime()) / 864e5);
export const monthKey = (s: string) => s.slice(0, 7);
export const curMonth = () => monthKey(TODAY());
export const addMonths = (k: string, n: number) => {
  let [y, m] = k.split('-').map(Number);
  m += n - 1; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  return `${y}-${pad(m + 1)}`;
};
export const lastMonths = (n: number) => Array.from({ length: n }, (_, i) => addMonths(curMonth(), i - n + 1));
export const monthLabel = (k: string) => { const [y, m] = k.split('-'); return `${MON[+m - 1]} ${y}`; };
export const fmtDate = (s?: string) => { if (!s) return '—'; const [y, m, d] = s.split('-'); return `${+d} ${MON[+m - 1]} ${y}`; };
export const shortDate = (s?: string) => fmtDate(s).replace(/ \d{4}$/, '');
export const fmtTime = (t: string) => {
  if (!t) return '--:--';
  const [h, m] = t.split(':').map(Number);
  return `${pad(h % 12 || 12)}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
};
export const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const wkMon = (d: string) => { const x = pd(d).getDay(); return addDays(d, x === 0 ? 1 : 1 - x); };
/** Day cells for a month grid that starts on Monday; null = empty leading cell. */
export const monthCells = (m: string): (string | null)[] => {
  const [y, mo] = m.split('-').map(Number);
  const n = new Date(y, mo, 0).getDate(), off = (new Date(y, mo - 1, 1).getDay() + 6) % 7;
  return [...Array(off).fill(null), ...Array.from({ length: n }, (_, i) => `${m}-${pad(i + 1)}`)];
};
export const ago = (ts: string) => {
  const m = Math.floor((Date.now() - new Date(ts).getTime()) / 6e4);
  if (m < 1) return 'just now';
  if (m < 60) return m + 'm ago';
  const h = Math.floor(m / 60);
  return h < 24 ? h + 'h ago' : Math.floor(h / 24) + 'd ago';
};

export const num = (n: number) => Math.round(n || 0).toLocaleString('en-US');
export const pkr = (n: number) => 'PKR\u00a0' + num(n);
export const sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((t, x) => t + f(x), 0);
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const ordinal = (n: number) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
export const shuffle = <T,>(src: T[]) => {
  const a = [...src];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export const normPhone = (p: string) => {
  let d = (p || '').replace(/\D/g, '');
  if (d.startsWith('92')) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  return d.length === 10 ? `+92 ${d.slice(0, 3)} ${d.slice(3)}` : (p || '').trim();
};
const waNum = (p: string) => { const n = (p || '').replace(/\D/g, ''); return n.startsWith('0') ? '92' + n.slice(1) : n; };
export const waLink = (p: string, t: string) => `https://wa.me/${waNum(p)}?text=${encodeURIComponent(t)}`;
/** `?&body=` is understood by both Android and iPhone. */
export const smsLink = (p: string, t: string) => `sms:+${waNum(p)}?&body=${encodeURIComponent(t)}`;
export const fill = (tpl: string, ctx: Record<string, any>) => tpl.replace(/\{(\w+)\}/g, (m, k) => (ctx[k] !== undefined ? ctx[k] : m));

export function download(name: string, text: string, mime = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
/** Quotes a CSV value and stops spreadsheet apps from running it as a formula. */
export const csvCell = (x: unknown) => {
  let s = String(x ?? '');
  if (/^[=@\t\r]|^[+-](?![\d\s]*$)/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};
