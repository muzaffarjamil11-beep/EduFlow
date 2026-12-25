'use client';
import { useState } from 'react';
import { Cancel, F, Head, Ic, KidSwitch, Modal, Sel, T, useForm, type Opt } from '@/components/ui';
import { Cl, clsShort, isAdmin, meS, meT, myClass, PERIODS, role, Te, teacherFor, todayName, ttCells } from '@/lib/core';
import { printHTML, top } from '@/lib/print';
import { closeModal, DB, openModal, save, setUI, toast, UI } from '@/lib/store';
import type { Tone } from '@/lib/types';
import { DAYS, esc } from '@/lib/util';

const SUBC: Tone[] = ['indigo', 'emerald', 'violet', 'sky', 'amber', 'rose', 'teal'];
const subCol = (s: string) => T[SUBC[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % SUBC.length]];
const canEdit = (cid: string) => isAdmin() || myClass()?.id === cid;

function CellForm({ cid, day, p }: { cid: string; day: string; p: number }) {
  const c = Cl(cid)!, cur = DB.timetable[cid]?.[day]?.[p], f = useForm({ sub: cur?.sub || '', tid: cur?.tid || DB.teachers[0]?.id || '' });
  function submit() {
    const { sub, tid } = f.v;
    if (sub && !tid) return toast('Add teachers first', 'err');
    const clash = sub && DB.classes.find((x) => x.id !== cid && DB.timetable[x.id]?.[day]?.[p]?.tid === tid);
    if (clash) return toast(`Clash: ${Te(tid)!.name} is already teaching ${clsShort(clash.id)} in this period`, 'err');
    ((DB.timetable[cid] ||= {})[day] ||= Array(7).fill(null))[p] = sub ? { sub, tid } : null;
    save(); closeModal(); toast('Timetable updated');
  }
  return <Modal t={`${clsShort(cid)} · ${day} · Period ${p + 1}`} i="grid" size="max-w-sm" foot={<><Cancel /><button className="btn btn-p" onClick={submit}>Save</button></>}><p className="text-slate-400">{PERIODS[p]}</p><F l="Subject"><Sel value={f.v.sub} onChange={(e) => { const sub = e.target.value, t = teacherFor(cid, sub) || DB.teachers.find((x) => x.subjects.includes(sub)); f.up({ sub, ...(t ? { tid: t.id } : {}) }); }} o={[['', '— Free period —'], ...c.subjects]} /></F><F l="Teacher"><Sel {...f.r('tid')} o={DB.teachers.map((t) => [t.id, `${t.name} (${t.subjects.join('/')})`])} /></F></Modal>;
}
function printTT(view: string, title: string) {
  const td = 'border:1px solid #000;padding:6px;text-align:center', br = `<td style="${td};background:#eee;width:16px"></td>`;
  printHTML(`<div class="paper" data-doc="${esc(title)}">${top(54, `<h2 style="text-align:center;margin:0">${esc(DB.school.name)}</h2>`)}<p style="text-align:center;margin:4px 0 12px"><b>${esc(title)}</b></p><table style="width:100%;border-collapse:collapse;font-size:11px"><tr style="background:#eee"><th style="${td}">Day</th>${PERIODS.map((x, i) => (i === 4 ? `<th style="${td};font-size:9px">Break</th>` : '') + `<th style="${td}">P${i + 1}<br><span style="font-weight:normal">${x}</span></th>`).join('')}</tr>${DAYS.map((d) => `<tr><td style="${td}"><b>${d}</b></td>${ttCells(view, d).map((c, i) => (i === 4 ? br : '') + `<td style="${td}">${c ? `<b>${esc(c.sub)}</b><br>${esc(c.who)}` : ''}</td>`).join('')}</tr>`).join('')}</table></div>`, true);
}

export function Timetable() {
  const r = role(), kid = meS(), t = meT(), mc = myClass(), today = todayName(), [day, setDay] = useState(today || DAYS[0]);
  const opts: Opt[] = r === 'teacher' ? [['T:' + t?.id, 'My timetable'], ...(mc ? [['C:' + mc.id, 'Class: ' + mc.name] as Opt] : [])] : [...DB.classes.map((c): Opt => ['C:' + c.id, 'Class: ' + c.name]), ...DB.teachers.map((x): Opt => ['T:' + x.id, 'Teacher: ' + x.name])];
  if (r === 'parent' && !kid) return <Head t="Weekly Timetable" s="No child is linked to this login." />;
  const view = r === 'parent' ? 'C:' + kid!.classId : opts.some((o) => (o as string[])[0] === UI.ttView) ? UI.ttView : (opts[0] as string[])?.[0];
  if (!view) return <Head t="Weekly Timetable" s="Add classes first" />;
  const id = view.slice(2), edit = r !== 'parent' && view[0] === 'C' && canEdit(id), title = 'Weekly Timetable · ' + (view[0] === 'C' ? Cl(id)?.name : Te(id)?.name);
  const open = (d: string, p: number) => openModal(<CellForm cid={id} day={d} p={p} />);
  const Cell = ({ c, d, p }: { c: { sub: string; who: string } | null; d: string; p: number }) => {
    const body = c ? <span className={`block rounded-lg border p-2 h-full ${subCol(c.sub).cell} ${edit ? 'hover:brightness-125' : ''}`}><span className={`block font-bold text-xs md:text-[11px] ${subCol(c.sub).t2}`}>{c.sub}</span><span className="block text-[11px] md:text-[10px] text-slate-400">{c.who}</span></span> : <span className="rounded-lg border border-dashed border-slate-800 h-full min-h-[44px] flex items-center justify-center text-slate-500 text-[10px]">{edit ? '+ Assign' : 'Free'}</span>;
    return edit ? <button onClick={() => open(d, p)} aria-label={`${d} period ${p + 1}: ${c ? c.sub : 'free'}`} className="w-full h-full text-left">{body}</button> : body;
  };
  return (
    <>
      <Head t="Weekly Timetable" s={r === 'parent' ? 'Which teacher takes which subject, and when. Break is 10:40 to 11:00. It updates by itself when the school changes it. View only.' : edit ? 'Click any slot to assign a subject and teacher. Teacher clashes are blocked automatically.' : 'Read-only view.'}>{r === 'parent' ? <KidSwitch /> : <Sel aria-label="Timetable" className="!w-60 max-w-full" value={view} onChange={(e) => setUI({ ttView: e.target.value })} o={opts} />}<button onClick={() => printTT(view, title)} className="btn btn-s"><Ic n="print" /> <span>Print</span></button></Head>
      {/* phones: one day at a time */}
      <div className="md:hidden space-y-3"><div className="grid grid-cols-6 gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800">{DAYS.map((d) => <button key={d} aria-pressed={d === day} onClick={() => setDay(d)} className={`py-2 rounded-lg text-xs font-bold ${d === day ? 'bg-indigo-600 !text-white' : d === today ? 'text-indigo-300' : 'text-slate-400'}`}>{d}</button>)}</div>
        <div className="glass-panel rounded-2xl p-3 space-y-2">{ttCells(view, day).map((c, p) => <div key={p}>{p === 4 && <p className="text-center text-[11px] text-slate-500 py-1 mb-2 rounded-lg bg-slate-900/60">Break</p>}<div className="grid grid-cols-[5.5rem_1fr] gap-3 items-center"><div><p className="text-xs font-bold text-slate-200">P{p + 1}</p><p className="text-[10px] text-slate-500">{PERIODS[p]}</p></div><Cell c={c} d={day} p={p} /></div></div>)}</div></div>
      <div className="hidden md:block glass-panel rounded-2xl border border-slate-800 overflow-x-auto"><table className="w-full min-w-[760px] border-collapse text-xs table-fixed"><thead><tr className="bg-slate-900/40"><th className="p-2.5 text-left text-[11px] text-slate-400 w-16 sticky-l">Day</th>{PERIODS.map((x, i) => [i === 4 && <th key="b" className="w-8 p-0"><span className="block text-[9px] text-slate-500 uppercase [writing-mode:vertical-rl] rotate-180 mx-auto">Break</span></th>, <th key={i} className="p-2.5 text-[11px] text-slate-400 font-semibold"><span className="block text-slate-200">P{i + 1}</span><span className="font-normal text-[10px] block">{x}</span></th>])}</tr></thead>
        <tbody>{DAYS.map((d) => <tr key={d} className={`border-t border-slate-800/60 ${d === today ? 'bg-indigo-500/5' : ''}`}><td className={`p-2.5 font-bold sticky-l ${d === today ? 'text-indigo-300' : 'text-slate-300'}`}>{d}{d === today && <span className="block text-[9px] font-normal text-indigo-300">Today</span>}</td>{ttCells(view, d).map((c, p) => [p === 4 && <td key="b" className="bg-slate-900/60" />, <td key={p} className="p-1.5 h-16 align-top"><Cell c={c} d={d} p={p} /></td>])}</tr>)}</tbody></table></div>
    </>
  );
}
