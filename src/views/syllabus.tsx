'use client';
import { useState } from 'react';
import { Head, Ic, KidSwitch, Panel, Sel } from '@/components/ui';
import { Cl, clsShort, first, isAdmin, logAct, meS, meT, myAssign, myClass, sylGet, sylKey, sylWeek, teacherFor } from '@/lib/core';
import { DB, save, setUI, toast, UI } from '@/lib/store';
import type { ClassRoom, Teacher } from '@/lib/types';
import { addDays, fmtDate, TODAY, wkMon } from '@/lib/util';

function WeekBar() {
  const wk = sylWeek(), cur = wkMon(TODAY()), set = (sylWk: string) => setUI({ sylWk });
  return <div className="glass-panel p-3 sm:p-4 rounded-2xl border border-slate-800 grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-between gap-3"><button onClick={() => set(addDays(wk, -7))} className="btn btn-s"><Ic n="left" /> <span>Previous week</span></button><div className="text-center col-span-2 order-first sm:order-none"><p className="text-base font-bold text-white">{`${fmtDate(wk)} to ${fmtDate(addDays(wk, 5))}`}</p><p className="text-xs text-slate-400">{wk === cur ? 'This week' : wk > cur ? 'Coming week' : 'Past week'}</p></div><div className="flex gap-2">{wk !== cur && <button onClick={() => set(cur)} className="btn btn-s hidden sm:inline-flex">This week</button>}<button onClick={() => set(addDays(wk, 7))} className="btn btn-s flex-1"><span>Next week</span> <Ic n="arrow" /></button></div>{wk !== cur && <button onClick={() => set(cur)} className="btn btn-s col-span-2 sm:hidden">This week</button>}</div>;
}
const Cards = ({ c }: { c: ClassRoom }) => <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{c.subjects.map((sub) => { const e = sylGet(sylWeek(), c.id, sub), t = teacherFor(c.id, sub); return <div key={sub} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800"><div className="flex items-center justify-between gap-3 mb-2 flex-wrap"><span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 text-xs font-bold">{sub}</span>{t && <span className="text-xs text-slate-500">{t.name}</span>}</div>{e?.text ? <p className="text-sm text-slate-200 whitespace-pre-line">{e.text}</p> : <p className="text-sm text-slate-500">Not added yet.</p>}</div>; })}</div>;

function Mine({ t, wk }: { t: Teacher; wk: string }) {
  const as = [...myAssign()].sort((a, b) => (a.cid + a.sub).localeCompare(b.cid + b.sub)), [v, set] = useState<Record<string, string>>(() => Object.fromEntries(as.map((a) => [sylKey(wk, a.cid, a.sub), sylGet(wk, a.cid, a.sub)?.text || ''])));
  function submit() {
    let n = 0;
    as.forEach((a) => { const k = sylKey(wk, a.cid, a.sub), text = (v[k] || '').trim(), old = DB.syllabus[k]; if ((old?.text || '') === text) return; n++; if (text) DB.syllabus[k] = { text, by: t.id, ts: new Date().toISOString() }; else delete DB.syllabus[k]; });
    if (!n) return toast('No changes to save', 'warn');
    logAct(`Weekly syllabus updated: ${t.name} (week of ${fmtDate(wk)})`, 'calcheck'); save(); toast('Syllabus saved. Parents can see it now.');
  }
  return <form className="glass-panel p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}><h3 className="font-bold text-white text-base">What I will cover this week</h3>{as.map((a, i) => { const k = sylKey(wk, a.cid, a.sub), e = DB.syllabus[k]; return <div key={k} className="p-3 sm:p-4 rounded-xl bg-slate-900/60 border border-slate-800"><div className="flex items-center justify-between gap-2 flex-wrap mb-2"><label htmlFor={'sy' + i} className="text-sm font-bold text-slate-100"><span>{a.sub}</span> <span className="font-normal text-slate-400">· {clsShort(a.cid)}</span></label>{e && <span className="text-[11px] text-slate-500">Saved {fmtDate(e.ts.slice(0, 10))}</span>}</div><textarea id={'sy' + i} rows={3} className="inp !text-sm" placeholder="Chapters and topics for this week. One line for each topic." value={v[k] || ''} onChange={(x) => set({ ...v, [k]: x.target.value })} /></div>; })}<button className="btn btn-p !py-3 !text-sm"><Ic n="check" /> <span>Save syllabus</span></button><p className="text-xs text-slate-500">Parents and students see this in their portal. They cannot change it.</p></form>;
}
export function Syllabus() {
  if (isAdmin()) {
    const c = Cl(UI.sylCls) || DB.classes[0];
    return c ? <><Head t="Weekly Syllabus" s="What each subject teacher plans to cover this week. View only. Teachers add it from their own portal."><Sel aria-label="Class" className="!w-56" value={c.id} onChange={(e) => setUI({ sylCls: e.target.value })} o={DB.classes.map((x) => [x.id, x.name])} /></Head><WeekBar /><Cards c={c} /></> : <Head t="Weekly Syllabus" s="Add a class first." />;
  }
  const t = meT(), inc = myClass(), has = myAssign().length > 0;
  if (!t || (!has && !inc)) return <Head t="Weekly Syllabus" s="No classes or subjects are assigned to you yet. Please ask the school admin." />;
  return <><Head t="Weekly Syllabus" s="Write what you will teach this week for each of your subjects." /><WeekBar />{has && <Mine key={sylWeek()} t={t} wk={sylWeek()} />}{inc && <Panel t={`Whole class this week · ${clsShort(inc.id)}`}><Cards c={inc} /></Panel>}</>;
}
export function ChildSyllabus() {
  const s = meS(), c = s && Cl(s.classId);
  if (!s || !c) return <Head t="Weekly Syllabus" s="No child is linked to this login." />;
  return <><Head t="Weekly Syllabus" s={`What ${first(s.name)}'s teachers plan to cover this week. View only.`}><KidSwitch /></Head><WeekBar /><Cards c={c} /></>;
}
