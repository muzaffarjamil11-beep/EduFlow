'use client';
import { useState } from 'react';
import { openSender } from '@/components/send';
import { allow } from '@/components/upgrade';
import { Bar, Check, Head, Ic, In, KidSwitch, Panel, Sel } from '@/components/ui';
import { Cl, classStudents, first, logAct, meS, myClass, role } from '@/lib/core';
import { currentUser, DB, save, setUI, toast, UI } from '@/lib/store';
import type { ClassRoom, Student } from '@/lib/types';
import { addDays, fmtDate, pd, TODAY } from '@/lib/util';

function Editor({ c, date }: { c: ClassRoom; date: string }) {
  const key = date + '|' + c.id, e = DB.diary[key], [t, setT] = useState<Record<string, string>>(() => Object.fromEntries(c.subjects.map((s) => [s, e?.items.find((x) => x.sub === s)?.text || '']))), [note, setNote] = useState(e?.note || ''), [wa, setWa] = useState(false);
  function submit() {
    const items = c.subjects.map((sub) => ({ sub, text: (t[sub] || '').trim() })).filter((x) => x.text), nt = note.trim();
    if (!items.length && !nt) return toast('Write at least one line first', 'err');
    DB.diary[key] = { items, note: nt, by: currentUser()!.ref || 'admin', ts: new Date().toISOString() };
    const text = (s: Student) => `Assalamu Alaikum ${s.father}, diary for ${s.name} (${fmtDate(date)}): ${items.map((x) => x.sub + ': ' + x.text).join(' | ')}${nt ? ' | ' + nt : ''} - ${DB.school.short}`;
    logAct(`Diary posted: ${c.name} (${fmtDate(date)})`, 'bookopen'); save(); toast('Diary posted. Parents can see it now.');
    if (wa) openSender('Send diary', classStudents(c.id).map((s) => ({ to: s.father, phone: s.phone, about: s.name, type: 'Diary', text: text(s) })));
  }
  return (
    <form className="lg:col-span-2 glass-panel p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-3" onSubmit={(x) => { x.preventDefault(); submit(); }}><h3 className="font-bold text-white text-base">Diary for {fmtDate(date)}</h3>
      {c.subjects.map((sb, i) => <div key={sb} className="p-3 sm:p-4 rounded-xl bg-slate-900/60 border border-slate-800"><div className="flex items-center gap-2.5 mb-2"><span className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center"><Ic n="bookopen" /></span><label htmlFor={'dy' + i} className="text-sm font-bold text-slate-100">{sb}</label></div><textarea id={'dy' + i} rows={2} className="inp !text-sm" placeholder={`Homework for ${sb} (leave empty if none)`} value={t[sb] || ''} onChange={(x) => setT({ ...t, [sb]: x.target.value })} /></div>)}
      <div className="p-3 sm:p-4 rounded-xl border border-amber-500/30 bg-amber-500/5"><div className="flex items-center gap-2.5 mb-2"><span className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center"><Ic n="chat" /></span><label htmlFor="dyNote" className="text-sm font-bold text-slate-100"><span>Note for parents</span> <span className="font-normal text-slate-400">(optional)</span></label></div><textarea id="dyNote" rows={2} className="inp !text-sm" placeholder="Bring colours tomorrow, test on Monday..." value={note} onChange={(x) => setNote(x.target.value)} /></div>
      <Check box={false} checked={wa} onChange={(x) => setWa(x.target.checked && allow('bulk'))}><span className="text-sm">Also send on WhatsApp or SMS</span></Check><button className="btn btn-p !py-3 !text-sm"><Ic n="check" /> <span>{e ? 'Update diary' : 'Post diary'}</span></button></form>
  );
}
export function DiaryEditor() {
  const mc = myClass(), cl = role() === 'teacher' ? (mc?.diary ? [mc] : []) : DB.classes.filter((c) => c.diary), c = cl.find((x) => x.id === UI.dy.cid) || cl[0], { date } = UI.dy;
  if (!c) return <Head t="Daily Diary" s="No class has the daily diary switched on. Open Classes and edit a class to turn it on." />;
  const e = DB.diary[date + '|' + c.id], studs = classStudents(c.id), open = studs.filter((s) => !DB.diaryDone[date + '|' + s.id]), dn = studs.length - open.length;
  return (
    <>
      <Head t="Daily Diary" s="Write what the class must do at home. Parents see it in their portal and tick it when the child has finished." />
      <div className="glass-panel p-3 sm:p-4 rounded-2xl flex flex-wrap items-center gap-3">{cl.length > 1 ? <Sel aria-label="Class" className="sm:!w-52" value={c.id} onChange={(x) => setUI({ dy: { cid: x.target.value, date } })} o={cl.map((x) => [x.id, x.name])} /> : <b className="text-slate-100">{c.name}</b>}<In aria-label="Date" type="date" value={date} max={TODAY()} onChange={(x) => setUI({ dy: { cid: c.id, date: x.target.value || TODAY() } })} className="!w-44" /><span className={`text-sm ${e ? 'text-emerald-400' : 'text-amber-400'}`}>{e ? 'Posted for parents' : 'Not posted yet'}</span></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6"><Editor key={c.id + date} c={c} date={date} />
        <Panel t={'Parents who ticked "done"'} c="h-fit"><p className="font-display text-3xl font-extrabold text-white">{dn} <span className="text-lg text-slate-500">of {studs.length}</span></p><div className="mt-2 mb-4"><Bar p={studs.length ? (dn / studs.length) * 100 : 0} c="bg-emerald-500" /></div>{!e ? <p className="text-sm text-slate-500">Post the diary to start tracking.</p> : open.length ? <><p className="text-sm text-slate-400 mb-2">Not yet done:</p><div className="space-y-1.5">{open.slice(0, 8).map((s) => <p key={s.id} className="text-sm text-slate-300">{s.name}</p>)}{open.length > 8 && <p className="text-xs text-slate-500">and {open.length - 8} more</p>}</div></> : <p className="text-sm text-emerald-300">Everyone is done.</p>}</Panel></div>
    </>
  );
}
function Day({ s, date }: { s: Student; date: string }) {
  const e = DB.diary[date + '|' + s.classId], k = date + '|' + s.id, done = !!DB.diaryDone[k], label = date === TODAY() ? 'Today' : fmtDate(date);
  if (!e) return <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800"><p className="text-base font-bold text-slate-200">{label}</p><p className="text-sm text-slate-500">No diary posted.</p></div>;
  return <div className={`p-4 rounded-xl bg-slate-900/60 border ${done ? 'border-emerald-500/30' : 'border-slate-800'}`}><div className="flex items-center justify-between gap-3 mb-3"><p className="text-base font-bold text-slate-100">{label}</p><button aria-pressed={done} onClick={() => { if (done) delete DB.diaryDone[k]; else DB.diaryDone[k] = true; save(); }} className={`btn ${done ? 'btn-g' : 'btn-s'}`}><Ic n="check" /> <span>{done ? 'Done' : 'Mark as done'}</span></button></div><div className="space-y-2">{e.items.map((x) => <div key={x.sub} className="flex flex-col sm:flex-row gap-2 sm:gap-3 items-start p-3 rounded-lg bg-slate-900/60 border border-slate-800"><span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 text-xs font-bold shrink-0 mt-0.5">{x.sub}</span><p className="text-sm text-slate-200 whitespace-pre-line">{x.text}</p></div>)}{e.note && <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5"><p className="text-[11px] font-bold text-amber-400 mb-0.5">Note from teacher</p><p className="text-sm text-slate-200 whitespace-pre-line">{e.note}</p></div>}</div></div>;
}
export function ChildDiary() {
  const s = meS();
  if (!s) return <Head t="Daily Diary" s="No child is linked to this login." />;
  if (!Cl(s.classId)?.diary) return <Head t="Daily Diary" s={`${s.name}'s class does not use the diary.`}><KidSwitch /></Head>;
  const days: string[] = [];
  for (let i = 0; days.length < 7 && i < 14; i++) { const d = addDays(TODAY(), -i); if (pd(d).getDay()) days.push(d); }
  return <><Head t="Daily Diary" s={`What ${first(s.name)} has to do at home. Tick "Mark as done" when it is finished.`}><KidSwitch /></Head><div className="space-y-4">{days.map((d) => <Day key={d} s={s} date={d} />)}</div></>;
}
