/** Brand themes. Every colour in the app comes from the CSS variables set here. */
export const THEMES: Record<string, { name: string; h: number; s: number; lo: number; h2: number; hn: number; classic?: boolean }> = {
  indigo: { name: 'Indigo', h: 243, s: 75, lo: 0, h2: 262, hn: 222, classic: true },
  navy: { name: 'Navy Blue', h: 222, s: 74, lo: 0, h2: 262, hn: 222 },
  emerald: { name: 'Emerald', h: 156, s: 74, lo: -13, h2: 200, hn: 160 },
  crimson: { name: 'Crimson', h: 348, s: 72, lo: 0, h2: 28, hn: 350 },
  purple: { name: 'Purple', h: 268, s: 62, lo: 0, h2: 316, hn: 266 },
  teal: { name: 'Teal', h: 184, s: 78, lo: -12, h2: 222, hn: 190 },
  orange: { name: 'Orange', h: 22, s: 88, lo: -5, h2: 340, hn: 24 },
};
const CLASSIC: Record<string, Record<number, string>> = {
  n: { 50: '248 250 252', 100: '241 245 249', 200: '226 232 240', 300: '203 213 225', 400: '148 163 184', 500: '100 116 139', 600: '71 85 105', 700: '51 65 85', 800: '30 41 59', 900: '15 23 42', 950: '2 6 23' },
  p: { 50: '238 242 255', 100: '224 231 255', 200: '199 210 254', 300: '165 180 252', 400: '129 140 248', 500: '99 102 241', 600: '79 70 229', 700: '67 56 202', 800: '55 48 163', 900: '49 46 129', 950: '30 27 75' },
  s: { 50: '245 243 255', 100: '237 233 254', 200: '221 214 254', 300: '196 181 253', 400: '167 139 250', 500: '139 92 246', 600: '124 58 237', 700: '109 40 217', 800: '91 33 182', 900: '76 29 149', 950: '46 16 101' },
};
const SEM: Record<string, Record<string, string[]>> = {
  dark: { e: ['167 243 208', '110 231 183', '52 211 153'], a: ['253 230 138', '252 211 77', '251 191 36'], r: ['254 205 211', '253 164 175', '251 113 133'], k: ['186 230 253', '125 211 252', '56 189 248'] },
  light: { e: ['6 95 70', '4 120 87', '5 150 105'], a: ['120 53 15', '146 64 14', '180 83 9'], r: ['159 18 57', '190 18 60', '225 29 72'], k: ['7 89 133', '3 105 161', '2 132 199'] },
};
const P_L: Record<number, number> = { 50: 96, 100: 92, 200: 30, 300: 34, 400: 40, 500: 46, 600: 41, 700: 34, 800: 27, 900: 19, 950: 13 };
const P_D: Record<number, number> = { 50: 96, 100: 91, 200: 82, 300: 70, 400: 57, 500: 44, 600: 34, 700: 28, 800: 22, 900: 17, 950: 10 };
const N_L: Record<number, number> = { 50: 7, 100: 11, 200: 18, 300: 26, 400: 36, 500: 46, 600: 78, 700: 85, 800: 91, 900: 96.5, 950: 94 };
const N_D: Record<number, number> = { 50: 97, 100: 93, 200: 85, 300: 72, 400: 60, 500: 50, 600: 30, 700: 21, 800: 15, 900: 10.5, 950: 6.5 };

function hsl(h: number, s: number, l: number) {
  s /= 100; l /= 100;
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))));
}
export const themeColor = (k: string) => { const t = THEMES[k]; return `rgb(${hsl(t.h, t.s, 44 + t.lo).join(' ')})`; };

export type Mode = 'light' | 'dark';
const MODE_KEY = 'eduflow_next_mode', THEME_KEY = 'eduflow_next_theme', VARS_KEY = 'eduflow_next_vars', LANG_KEY = 'eduflow_next_lang';
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
export const curMode = (): Mode => (get(MODE_KEY) === 'light' ? 'light' : 'dark');
export const curTheme = () => { const t = get(THEME_KEY); return t && THEMES[t] ? t : 'indigo'; };
export const curLang = (): 'en' | 'ur' => (get(LANG_KEY) === 'ur' ? 'ur' : 'en');
export const storeLang = (l: 'en' | 'ur') => put(LANG_KEY, l);

/** Colours for the charts, which cannot read CSS variables. */
export const BR = { p: '#6366f1', p2: '#818cf8', pa: 'rgba(99,102,241,.14)', txt: '#94a3b8', grid: 'rgba(255,255,255,.06)' };

export function themeVars(key: string, mode: Mode) {
  const t = THEMES[key] || THEMES.indigo, L = mode === 'light', v: Record<string, string> = {};
  const PL = L ? P_L : P_D, NL = L ? N_L : N_D;
  Object.keys(PL).map(Number).forEach((k) => {
    if (t.classic && !L) { (['n', 'p', 's'] as const).forEach((f) => { v[`--${f}-${k}`] = CLASSIC[f][k]; }); return; }
    const l = L ? (k >= 300 && k <= 800 ? PL[k] + t.lo : PL[k]) : k === 600 ? PL[k] + t.lo / 2 : PL[k];
    v[`--p-${k}`] = hsl(t.h, t.s, l).join(' ');
    v[`--s-${k}`] = hsl(t.h2, 64, PL[k]).join(' ');
    v[`--n-${k}`] = hsl(t.hn, L ? 18 : k >= 600 ? 42 : 14, NL[k]).join(' ');
  });
  Object.entries(SEM[mode]).forEach(([c, a]) => a.forEach((x, i) => { v[`--${c}-${(i + 2) * 100}`] = x; }));
  v['--bg'] = t.classic && !L ? '11 17 32' : v['--n-950'];
  v['--hero-bg'] = t.classic
    ? 'linear-gradient(135deg,#0a1230 0%,#12236a 46%,#1f3a9e 100%)'
    : `linear-gradient(135deg,rgb(${v['--p-950']}) 0%,rgb(${v['--p-800']}) 100%)`;
  return v;
}
export function applyTheme(key: string, mode: Mode) {
  const root = document.documentElement, v = themeVars(key, mode), L = mode === 'light';
  const css = Object.entries(v).map(([k, x]) => `${k}:${x}`).join(';');
  root.style.cssText = css;
  root.classList.remove('light', 'dark');
  root.classList.add(mode);
  const c = (k: string, a?: string) => `rgba(${v[k].split(' ').join(',')},${a || 1})`;
  Object.assign(BR, { p: c('--p-500'), p2: c('--p-400'), pa: c('--p-500', '.14'), txt: L ? '#5A6578' : '#94a3b8', grid: L ? 'rgba(15,23,42,.08)' : 'rgba(255,255,255,.06)' });
  put(MODE_KEY, mode); put(THEME_KEY, key); put(VARS_KEY, css);
}
/** Runs before first paint so the saved colours never flash. */
export const THEME_SCRIPT = `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__install=e});try{var d=document.documentElement,v=localStorage.getItem('${VARS_KEY}'),m=localStorage.getItem('${MODE_KEY}');if(v)d.style.cssText=v;if(m==='light'){d.classList.remove('dark');d.classList.add('light')}if(localStorage.getItem('${LANG_KEY}')==='ur')d.lang='ur'}catch(e){}`;
