'use client';
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { IC } from '@/lib/icons';
import { childIds, first, meS, S, upcoming, NTC } from '@/lib/core';
import { closeModal, DB, openModal, setUI } from '@/lib/store';
import { BR } from '@/lib/theme';
import type { Tone } from '@/lib/types';
import { MON, WEEK7 } from '@/lib/util';

/** Full class names per colour, so Tailwind can see every one of them. */
export const T: Record<Tone, { badge: string; t2: string; t3: string; t4: string; soft: string; glow: string; grad: string; bar: string; cell: string }> = {
  emerald: { badge: 'bg-emerald-500/20 text-emerald-300', t2: 'text-emerald-200', t3: 'text-emerald-300', t4: 'text-emerald-400', soft: 'bg-emerald-500/10 text-emerald-400', glow: 'bg-emerald-500/20', grad: 'from-emerald-500 to-emerald-600 shadow-emerald-500/30', bar: 'bg-emerald-500', cell: 'bg-emerald-500/15 border-emerald-500/25' },
  amber: { badge: 'bg-amber-500/20 text-amber-300', t2: 'text-amber-200', t3: 'text-amber-300', t4: 'text-amber-400', soft: 'bg-amber-500/10 text-amber-400', glow: 'bg-amber-500/20', grad: 'from-amber-500 to-amber-600 shadow-amber-500/30', bar: 'bg-amber-500', cell: 'bg-amber-500/15 border-amber-500/25' },
  rose: { badge: 'bg-rose-500/20 text-rose-300', t2: 'text-rose-200', t3: 'text-rose-300', t4: 'text-rose-400', soft: 'bg-rose-500/10 text-rose-400', glow: 'bg-rose-500/20', grad: 'from-rose-500 to-rose-600 shadow-rose-500/30', bar: 'bg-rose-500', cell: 'bg-rose-500/15 border-rose-500/25' },
  indigo: { badge: 'bg-indigo-500/20 text-indigo-300', t2: 'text-indigo-200', t3: 'text-indigo-300', t4: 'text-indigo-400', soft: 'bg-indigo-500/10 text-indigo-400', glow: 'bg-indigo-500/20', grad: 'from-indigo-500 to-indigo-600 shadow-indigo-500/30', bar: 'bg-indigo-500', cell: 'bg-indigo-500/15 border-indigo-500/25' },
  sky: { badge: 'bg-sky-500/20 text-sky-300', t2: 'text-sky-200', t3: 'text-sky-300', t4: 'text-sky-400', soft: 'bg-sky-500/10 text-sky-400', glow: 'bg-sky-500/20', grad: 'from-sky-500 to-sky-600 shadow-sky-500/30', bar: 'bg-sky-500', cell: 'bg-sky-500/15 border-sky-500/25' },
  violet: { badge: 'bg-violet-500/20 text-violet-300', t2: 'text-violet-200', t3: 'text-violet-300', t4: 'text-violet-400', soft: 'bg-violet-500/10 text-violet-400', glow: 'bg-violet-500/20', grad: 'from-violet-500 to-violet-600 shadow-violet-500/30', bar: 'bg-violet-500', cell: 'bg-violet-500/15 border-violet-500/25' },
  slate: { badge: 'bg-slate-700/60 text-slate-300', t2: 'text-slate-200', t3: 'text-slate-300', t4: 'text-slate-400', soft: 'bg-slate-800 text-slate-300', glow: 'bg-slate-500/20', grad: 'from-slate-500 to-slate-600 shadow-slate-500/30', bar: 'bg-slate-500', cell: 'bg-slate-800 border-slate-700' },
  teal: { badge: 'bg-teal-500/20 text-teal-300', t2: 'text-teal-200', t3: 'text-teal-300', t4: 'text-teal-400', soft: 'bg-teal-500/10 text-teal-400', glow: 'bg-teal-500/20', grad: 'from-teal-500 to-teal-600 shadow-teal-500/30', bar: 'bg-teal-500', cell: 'bg-teal-500/15 border-teal-500/25' },
};

export const Ic = ({ n, c = 'w-4 h-4' }: { n: string; c?: string }) => (
  <svg className={`${c} shrink-0`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: IC[n] || '' }} />
);
export const Logo = ({ c = 'w-10 h-10' }: { c?: string }) => (
  <span className={`${c} rounded-xl flex items-center justify-center shrink-0`} style={{ color: '#fff', background: 'linear-gradient(to top right,rgb(var(--p-600)),rgb(var(--s-500)))', boxShadow: '0 8px 16px -6px rgb(var(--p-500) / .55)' }}><Ic n="grad" c="w-1/2 h-1/2" /></span>
);
export const Brand = ({ c = 'text-xl', logo = 'w-10 h-10' }: { c?: string; logo?: string }) => (
  <div className="flex items-center gap-3"><Logo c={logo} /><span className={`${c} font-extrabold text-white`}>EduFlow<span className="text-indigo-400">.pk</span></span></div>
);
export const Badge = ({ c = 'slate', children }: { c?: Tone; children: ReactNode }) => <span className={`badge inline-block px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${T[c].badge}`}>{children}</span>;

const AVC: Tone[] = ['indigo', 'emerald', 'violet', 'sky', 'amber', 'rose'];
export function Av({ name, c = 'w-8 h-8 text-[11px]' }: { name: string; c?: string }) {
  const i = name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^(Prof|Dr|Sir|Maam|Mr|Qari)\.?$/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 97;
  return <span data-notr className={`${c} rounded-full ${T[AVC[h % AVC.length]].badge} flex items-center justify-center font-bold shrink-0`}>{i}</span>;
}
/** Avatar with a name and a small line under it. Used in almost every table. */
export const Person = ({ name, sub, big, av = true }: { name: string; sub?: ReactNode; big?: boolean; av?: boolean }) => (
  <div className="flex items-center gap-2.5 min-w-0">{av && <Av name={name} />}<div className="min-w-0"><p className={`font-bold text-slate-200 md:whitespace-nowrap ${big ? 'text-sm' : ''}`}>{name}</p>{sub && <p className="text-[10px] text-slate-500">{sub}</p>}</div></div>
);

export const Head = ({ t, s, children }: { t: ReactNode; s?: ReactNode; children?: ReactNode }) => (
  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3"><div className="min-w-0"><h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">{t}</h2>{s && <p className="text-xs text-slate-400 mt-1">{s}</p>}</div>{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}</div>
);
export const Panel = ({ t, c = '', right, children }: { t?: ReactNode; c?: string; right?: ReactNode; children: ReactNode }) => (
  <div className={`glass-panel p-4 sm:p-5 rounded-2xl border border-slate-800 min-w-0 ${c}`}>{t && <div className="flex items-center justify-between gap-2 mb-3"><h3 className="font-bold text-slate-200 text-sm">{t}</h3>{right}</div>}{children}</div>
);
export function Kpi({ l, v, s, i, c, on }: { l: string; v: ReactNode; s: ReactNode; i: string; c: Tone; on?: () => void }) {
  const Tag = on ? 'button' : 'div';
  return (
    <Tag onClick={on} className={`kpi-card glass-card p-4 sm:p-5 rounded-2xl text-left min-w-0 ${on ? 'cursor-pointer' : ''}`}><span className={`kpi-glow ${T[c].glow}`} />
      <span className="relative flex items-start justify-between gap-2"><span className="min-w-0 block"><span className="block text-xs font-semibold text-slate-400">{l}</span><span className="block font-display text-xl sm:text-2xl 2xl:text-3xl font-extrabold text-white mt-2 leading-none">{v}</span></span><span className={`hidden sm:flex w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br text-white items-center justify-center shadow-lg ${T[c].grad}`}><Ic n={i} c="w-5 h-5" /></span></span>
      <span className="relative block text-[11px] mt-3 text-slate-400">{s}</span></Tag>
  );
}
/** Small label + number tiles. */
export const Stats = ({ items, cols, big }: { items: [string, ReactNode, Tone | 'white'][]; cols: string; big?: boolean }) => (
  <div className={`grid gap-3 ${cols}`}>{items.map(([l, v, c]) => <div key={l} className={`glass-card rounded-xl ${big ? 'p-4' : 'p-3'} min-w-0`}><p className="text-[11px] text-slate-400">{l}</p><p className={`text-base sm:text-lg font-extrabold ${typeof v === 'string' && v.startsWith('PKR') ? 'whitespace-nowrap' : 'break-words'} ${c === 'white' ? 'text-white' : T[c].t3}`}>{v}</p></div>)}</div>
);
export const BigCard = ({ i, t, v, s, c, children }: { i: string; t: string; v: ReactNode; s: ReactNode; c: Tone; children?: ReactNode }) => (
  <div className="glass-card p-5 rounded-2xl flex flex-col gap-1.5"><div className="flex items-center gap-2 text-slate-300 text-sm font-semibold"><span className={`w-9 h-9 rounded-xl flex items-center justify-center ${T[c].soft}`}><Ic n={i} c="w-5 h-5" /></span>{t}</div><p className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">{v}</p><p className="text-sm text-slate-400">{s}</p>{children}</div>
);
export const TaskCard = ({ i, t, s, c, on }: { i: string; t: string; s: string; c: Tone; on: () => void }) => (
  <button onClick={on} className="glass-card p-5 rounded-2xl text-left flex items-center gap-4"><span className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${T[c].soft}`}><Ic n={i} c="w-6 h-6" /></span><span><span className="block text-base font-bold text-white">{t}</span><span className="block text-sm text-slate-400">{s}</span></span></button>
);
export const Bar = ({ p, c, h = 'h-2' }: { p: number; c: string; h?: string }) => <div className={`w-full ${h} rounded-full bg-slate-800 overflow-hidden`}><div className={`h-full rounded-full ${c}`} style={{ width: `${Math.min(100, p)}%` }} /></div>;
export const Seg = ({ items, v, on }: { items: [string, ReactNode][]; v: string; on: (k: string) => void }) => (
  <div className="seg flex p-1 bg-slate-900 rounded-xl border border-slate-800 w-fit">{items.map(([k, l]) => <button key={k} aria-pressed={k === v} className={k === v ? 'on' : ''} onClick={() => on(k)}>{l}</button>)}</div>
);
export const Chip = ({ on, set, children, c = '' }: { on: boolean; set: () => void; children: ReactNode; c?: string }) => (
  <button type="button" aria-pressed={on} onClick={set} className={`px-3.5 py-2 rounded-xl text-xs font-bold border text-left transition ${on ? 'chip-on bg-indigo-600 text-white border-indigo-500' : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'} ${c}`}>{children}</button>
);
export const Empty = ({ children }: { children: ReactNode }) => <p className="text-xs text-slate-500 py-6 text-center">{children}</p>;

/* ---------- table: normal on tablets and desktop, cards on phones ---------- */
/** m = main cell (full width on phones), a = actions, f = full width, h = hidden on phones, c = extra classes */
export type Col = string | { l: ReactNode; t?: string; c?: string; m?: boolean; a?: boolean; f?: boolean; h?: boolean };
export type Row = { k: string; c: ReactNode[]; on?: () => void };
const PAGE = 50;
export function Tbl({ cols, rows, empty = 'No records', stack = true, pad = 'py-3 px-4' }: { cols: Col[]; rows: Row[]; empty?: string; stack?: boolean; pad?: string }) {
  const [n, setN] = useState(PAGE);
  const H = cols.map((c) => (typeof c === 'string' ? { l: c, t: c } : { t: typeof c.l === 'string' ? c.l : '', ...c }));
  return (
    <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
      <div className="overflow-x-auto"><table className={`w-full text-left border-collapse ${stack ? 'stack' : ''}`}>
        <thead><tr className="border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider bg-slate-900/40">{H.map((h, i) => <th key={i} className={`py-3.5 px-4 font-semibold whitespace-nowrap ${h.a ? 'text-right t-act' : ''} ${(h.c || '').replace('font-mono', '')}`}>{h.l}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-800/60 text-xs">
          {rows.slice(0, n).map((r) => <tr key={r.k} onClick={r.on} className={`hover:bg-slate-900/40 transition ${r.on ? 'cursor-pointer' : ''}`}>{r.c.map((x, i) => { const h = H[i]; return <td key={i} data-label={h.m || h.a ? '' : h.t} className={`${pad} ${h.c || ''} ${h.m ? 't-main' : ''} ${h.a ? 't-act' : ''} ${h.f ? 't-full' : ''} ${h.h ? 't-hide' : ''}`}>{h.a ? (x ? <div className="flex flex-wrap md:flex-nowrap items-center justify-end gap-1.5">{x}</div> : null) : x}</td>; })}</tr>)}
        </tbody></table></div>
      {!rows.length && <p className="py-10 text-center text-xs text-slate-500">{empty}</p>}
      {rows.length > n && <div className="p-3 border-t border-slate-800 text-center"><button className="btn btn-s btn-sm" onClick={() => setN(n + PAGE * 2)}>Show more · {rows.length - n} left</button></div>}
    </div>
  );
}

/* ---------- forms ---------- */
export const F = ({ l, c = '', children }: { l: ReactNode; c?: string; children: ReactNode }) => <label className={`block min-w-0 ${c}`}><span className="block text-[11px] text-slate-400 font-medium mb-1">{l}</span>{children}</label>;
export const In = ({ className = '', ...p }: InputHTMLAttributes<HTMLInputElement>) => <input className={`inp ${className}`} {...p} />;
/** Password box with a show / hide eye. Every password in the app uses this one. */
export function Pw({ className = '', ...p }: InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return <span className="relative block"><In {...p} type={show ? 'text' : 'password'} autoCapitalize="none" spellCheck={false} className={`!pr-11 ${className}`} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} title={show ? 'Hide password' : 'Show password'} aria-pressed={show} className={`absolute right-0 inset-y-0 w-11 flex items-center justify-center ${show ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}><Ic n={show ? 'eyeoff' : 'eye'} /></button></span>;
}
export type Opt = string | number | [string | number, string];
export const Sel = ({ o, className = '', ...p }: { o: Opt[] } & SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={`inp ${className}`} {...p}>{o.map((x) => { const [a, b] = Array.isArray(x) ? x : [x, String(x)]; return <option key={a} value={a}>{b}</option>; })}</select>
);
export const Check = ({ children, box = true, ...p }: { children: ReactNode; box?: boolean } & InputHTMLAttributes<HTMLInputElement>) => (
  <label className={`flex items-start gap-2 cursor-pointer text-xs text-slate-300 ${box ? 'p-3 rounded-xl bg-slate-900/60 border border-slate-800' : ''}`}><input type="checkbox" className="accent-indigo-600 mt-0.5 shrink-0" {...p} /><span>{children}</span></label>
);
export function useForm<V extends Record<string, any>>(init: V | (() => V)) {
  const [v, set] = useState<V>(init);
  const up = (p: Partial<V>) => set((o) => ({ ...o, ...p }));
  return {
    v, up,
    r: (k: keyof V) => ({ value: v[k] as string, onChange: (e: { target: { value: string } }) => up({ [k]: e.target.value } as Partial<V>) }),
    ck: (k: keyof V) => ({ checked: !!v[k], onChange: (e: { target: { checked: boolean } }) => up({ [k]: e.target.checked } as Partial<V>) }),
    /** trimmed text */ s: (k: keyof V) => String(v[k] ?? '').trim(),
    /** number, 0 when empty */ n: (k: keyof V) => parseFloat(String(v[k])) || 0,
  };
}
export const Search = ({ v, on, ph }: { v: string; on: (q: string) => void; ph: string }) => (
  <div className="relative flex-1 w-full min-w-0"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"><Ic n="search" /></span><In type="search" value={v} onChange={(e) => on(e.target.value)} placeholder={ph} aria-label={ph} className="!pl-9" /></div>
);

/* ---------- dialogs ---------- */
export function Modal({ t, i, size = 'max-w-lg', foot, lock, children }: { t: ReactNode; i?: string; size?: string; foot?: ReactNode; lock?: boolean; children: ReactNode }) {
  const id = useId(), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null, overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!box.current?.contains(document.activeElement)) box.current?.focus();
    return () => { document.body.style.overflow = overflow; prev?.focus?.(); };
  }, []);
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !lock) closeModal(); }}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className={`glass-panel w-full ${size} !rounded-b-none sm:!rounded-2xl border border-slate-700 flex flex-col max-h-[92dvh] pop outline-none`}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 p-4 shrink-0"><h3 id={id} className="font-bold text-white text-sm flex items-center gap-2 min-w-0">{i && <span className="text-indigo-400"><Ic n={i} /></span>}<span className="truncate">{t}</span></h3>{!lock && <button onClick={closeModal} aria-label="Close" className="text-slate-400 hover:text-white p-1 -m-1"><Ic n="x" c="w-5 h-5" /></button>}</div>
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">{children}</div>
        {foot && <div className="p-4 border-t border-slate-800 flex flex-wrap justify-end gap-2 shrink-0">{foot}</div>}
      </div>
    </div>
  );
}
export const Cancel = ({ children = 'Cancel' }: { children?: ReactNode }) => <button type="button" className="btn btn-s" onClick={closeModal}>{children}</button>;
export function confirmBox(t: string, msg: ReactNode, ok: () => void, label = 'Confirm', danger = false) {
  openModal(<Modal t={t} size="max-w-sm" i="alert" foot={<><Cancel /><button className={`btn ${danger ? 'btn-r' : 'btn-p'}`} onClick={() => { closeModal(); ok(); }}>{label}</button></>}><p className="text-slate-300 text-sm">{msg}</p></Modal>);
}
export const Line = ({ a, b, c = '' }: { a: ReactNode; b: ReactNode; c?: string }) => <div className={`flex justify-between gap-3 py-1.5 border-b border-slate-800/60 last:border-0 ${c}`}><span className="text-slate-400">{a}</span><span className="text-right">{b}</span></div>;
export const Box = ({ l, v, c = 'text-slate-200 font-bold' }: { l: string; v: ReactNode; c?: string }) => <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 min-w-0"><span className="text-[10px] text-slate-400">{l}</span><p className={`mt-1 break-words ${c}`}>{v}</p></div>;

/* ---------- charts ---------- */
export interface Series { label: string; data: (number | null)[]; color: string; fill?: string; dash?: boolean }
export function Chart({ type, labels, series, min, max, legend = true, c = 'h-60', alt }: { type: 'line' | 'bar'; labels: string[]; series: Series[]; min?: number; max?: number; legend?: boolean; c?: string; alt: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cfg = JSON.stringify({ type, labels, series, min, max, legend, txt: BR.txt, grid: BR.grid });
  useEffect(() => {
    let ch: { destroy(): void } | undefined, off = false;
    const o = JSON.parse(cfg) as { type: 'line' | 'bar'; labels: string[]; series: Series[]; min?: number; max?: number; legend: boolean; txt: string; grid: string };
    import('chart.js/auto').then(({ default: C }) => {
      if (off || !ref.current) return;
      ch = new C(ref.current, {
        type: o.type,
        data: { labels: o.labels, datasets: o.series.map((s) => o.type === 'bar' ? { label: s.label, data: s.data, backgroundColor: s.color, borderRadius: 6, maxBarThickness: 48 } : { label: s.label, data: s.data, borderColor: s.color, backgroundColor: s.fill || s.color, fill: !!s.fill, tension: 0.35, pointBackgroundColor: s.color, borderDash: s.dash ? [5, 4] : [], spanGaps: true }) },
        options: {
          responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
          plugins: { legend: { display: o.legend, labels: { color: o.txt, boxWidth: 10 } } },
          scales: { x: { grid: { display: false }, ticks: { color: o.txt } }, y: { min: o.min, max: o.max, beginAtZero: true, grid: { color: o.grid }, ticks: { color: o.txt } } },
        },
      });
    });
    return () => { off = true; ch?.destroy(); };
  }, [cfg]);
  return <div className={`relative ${c}`}><canvas ref={ref} role="img" aria-label={alt} /></div>;
}

/* ---------- shared pieces ---------- */
export const DateChip = ({ d }: { d: string }) => <div className="w-11 h-fit shrink-0 rounded-lg bg-indigo-500/10 text-indigo-300 text-center py-1"><p className="font-extrabold text-sm leading-none">{+d.slice(8)}</p><p className="text-[9px] uppercase">{MON[+d.slice(5, 7) - 1]}</p></div>;
export function Events({ n }: { n: number }) {
  const l = upcoming(n);
  if (!l.length) return <p className="text-xs text-slate-500">No upcoming events.</p>;
  return <div className="space-y-3">{l.map((x) => <div key={x.id} className="flex gap-3 text-xs"><DateChip d={x.date} /><div className="min-w-0"><p className="font-bold text-slate-200">{x.title}</p><p className="text-slate-500 mt-0.5"><Badge c={NTC[x.type]}>{x.type}</Badge> <span className="ml-1">{x.body.length > 70 ? x.body.slice(0, 70) + '…' : x.body}</span></p></div></div>)}</div>;
}
export const WeekHead = () => WEEK7.map((x) => <div key={x} className="text-[10px] text-slate-500 text-center">{x}</div>);
/** Switch between brothers and sisters in the parent portal. */
export function KidSwitch() {
  const ids = childIds(), s = meS();
  return ids.length > 1 && s ? <Seg v={s.id} on={(child) => setUI({ child })} items={ids.map((i) => [i, first(S(i)!.name)])} /> : null;
}
export const clsOpts = (all = false): Opt[] => [...(all ? [['ALL', 'All Classes'] as Opt] : []), ...DB.classes.map((c): Opt => [c.id, c.name])];
