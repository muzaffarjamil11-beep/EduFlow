'use client';
import { useState } from 'react';
import { Av, Badge, Head, Ic, In, Seg, Sel, Stats, Tbl } from '@/components/ui';
import { Cl, classStudents, clsName, ctxFor, isAdmin, isPres, logAct, myClass, role, S, sendWA, Te } from '@/lib/core';
import { DB, save, setUI, toast, UI } from '@/lib/store';
import type { AttRec, AttStatus, Student } from '@/lib/types';
import { addDays, fill, fmtTime, nowHM, plural, TODAY } from '@/lib/util';

const BTN: [AttStatus, string, string][] = [['P', 'P', 'bg-emerald-600 !text-white'], ['A', 'A', 'bg-rose-600 !text-white'], ['L', 'L', 'bg-amber-500 !text-slate-900 [html.light_&]:!text-white'], ['Lv', 'Leave', 'bg-sky-600 !text-white']];
const FULL: Record<string, string> = { P: 'Present', A: 'Absent', L: 'Late', Lv: 'Leave' };
const isLate = (t: string) => t > DB.school.lateAfter;
const alertOne = (s: Student, a: AttRec) => { if (!sendWA(s.father, s.phone, fill(DB.templates.absent, ctxFor(s)), 'Absent Alert')) return false; a.alerted = true; return true; };

export function Attendance() {
  const [qc, setQc] = useState(''), teacher = role() === 'teacher', classes = teacher ? [myClass()!] : DB.classes, isT = !teacher && UI.attMode === 'teacher', cid = teacher ? myClass()!.id : Cl(UI.attClass) ? UI.attClass : DB.classes[0]?.id || '';
  const date = UI.attDate, today = TODAY(), root = isT ? DB.tAttendance : DB.attendance, rec = root[date] || {}, list: { id: string; name: string }[] = isT ? DB.teachers : classStudents(cid);
  const key = date + '|' + (isT ? 'STAFF' : cid), done = !!DB.attSub[key], n = (s?: string) => list.filter((x) => rec[x.id]?.s === s).length, pc = list.length ? Math.round(((n('P') + n('L')) / list.length) * 100) : 0;
  const store = () => (root[date] ||= {});
  const setDate = (d: string) => { if (d && d <= today) setUI({ attDate: d }); };
  function mark(id: string, st: AttStatus) {
    const old = rec[id], pres = st === 'P' || st === 'L', keep = old && isPres(old) && old.in && (st === 'L') === isLate(old.in);
    // default times always fall on the right side of the school's own "late after" rule
    const late = DB.school.lateAfter, onTime = '07:45' <= late ? '07:45' : late, after = '08:20' > late ? '08:20' : '23:59';
    store()[id] = { s: st, in: pres ? (keep ? old.in : st === 'P' ? onTime : after) : '', out: pres ? old?.out || '' : '', alerted: st === 'A' && old?.alerted };
    save();
  }
  function markAll() { const m = store(); list.forEach((x) => { if (!m[x.id] || !isPres(m[x.id])) m[x.id] = { s: 'P', in: '07:45' <= DB.school.lateAfter ? '07:45' : DB.school.lateAfter, out: '', alerted: false }; }); save(); toast('Everyone marked present. Adjust exceptions, then submit.'); }
  function checkIn() {
    const id = qc.trim().toUpperCase();
    if (!id) return toast(isT ? 'Type a staff ID' : 'Type a roll number', 'warn');
    const st = isT ? undefined : S(id), x = isT ? Te(id) : st;
    if (!x) return toast(`No ${isT ? 'staff' : 'student'} found for "${id}"`, 'err');
    if (st && st.status !== 'Active') return toast('Student has left the school', 'err');
    if (st && teacher && st.classId !== cid) return toast('This student is not in your class', 'err');
    const t = nowHM();
    (root[today] ||= {})[x.id] = { s: isLate(t) ? 'L' : 'P', in: t, out: '', alerted: false };
    setQc(''); setUI({ attDate: today, ...(st ? { attClass: st.classId } : {}) }); save();
    toast(`${x.name} checked in at ${fmtTime(t)}${isLate(t) ? ' (Late)' : ''}`, isLate(t) ? 'warn' : 'ok');
  }
  function alerts(ids: string[]) {
    if (date !== today) return toast('Alerts can only be sent for today', 'warn');
    if (!ids.length) return toast('No pending absent alerts for this class', 'warn');
    const c = ids.filter((id) => alertOne(S(id)!, rec[id])).length; save();
    if (c) toast(c === 1 ? `WhatsApp absent alert sent to ${S(ids[0])!.father}` : `WhatsApp alerts sent to ${c} guardians`);
  }
  const pending = () => list.filter((x) => rec[x.id]?.s === 'A' && !rec[x.id].alerted).map((x) => x.id);
  function submit() {
    const un = list.filter((x) => !rec[x.id]).length;
    if (!list.length) return toast('No students in this class', 'warn');
    if (un) return toast(`${un} not marked yet. Mark everyone before submitting.`, 'warn');
    DB.attSub[key] = true;
    const c = !isT && DB.school.autoAbsentAlert && DB.school.whatsappOn && date === today ? pending().filter((id) => alertOne(S(id)!, rec[id])).length : 0;
    logAct(`Attendance submitted for ${isT ? 'Faculty & Staff' : clsName(cid)}`, 'clipcheck'); save(); toast(`Attendance submitted${c ? ` · ${plural(c, 'WhatsApp absent alert')} sent` : ''}`);
  }
  return (
    <>
      <Head t="Daily Attendance" s="Mark morning attendance with the check-in time and send instant WhatsApp alerts to parents.">{isAdmin() && <Seg v={isT ? 'teacher' : 'student'} on={(attMode) => setUI({ attMode: attMode as 'student' })} items={[['student', 'Students'], ['teacher', 'Faculty & Staff']]} />}</Head>
      <div className="glass-panel p-3 sm:p-4 rounded-2xl flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-3"><div className="flex items-center gap-1 w-full sm:w-auto"><button aria-label="Previous day" onClick={() => setDate(addDays(date, -1))} className="btn btn-s"><Ic n="left" c="w-3.5 h-3.5" /></button><In aria-label="Date" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} className="sm:!w-40" /><button aria-label="Next day" disabled={date >= today} onClick={() => setDate(addDays(date, 1))} className="btn btn-s"><Ic n="right" c="w-3.5 h-3.5" /></button></div>
          {!isT && <Sel aria-label="Class" className="sm:!w-60" value={cid} disabled={teacher} onChange={(e) => setUI({ attClass: e.target.value })} o={classes.map((c) => [c.id, c.name + (DB.attSub[date + '|' + c.id] ? '  ✓ done' : '')])} />}</div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2"><form className="contents" onSubmit={(e) => { e.preventDefault(); checkIn(); }}><In aria-label={isT ? 'Staff ID' : 'Roll no.'} value={qc} onChange={(e) => setQc(e.target.value)} placeholder={isT ? 'Staff ID (T1)' : 'Roll no.'} className="sm:!w-32" /><button className="btn btn-s"><Ic n="clock" /> <span>Check in now</span></button></form><button onClick={markAll} className="btn btn-s"><Ic n="check" /> <span>All Present</span></button>{!isT && <button onClick={() => alerts(pending())} className="btn btn-g"><Ic n="chat" /> <span>Absentee Alerts</span></button>}<button onClick={submit} className="btn btn-p col-span-2"><Ic n="check" /> <span>{done ? 'Re-submit' : 'Submit Sheet'}</span></button></div></div>
      <Stats cols="grid-cols-3 md:grid-cols-6" items={[['Present', n('P'), 'emerald'], ['Late', n('L'), 'amber'], ['Absent', n('A'), 'rose'], ['Leave', n('Lv'), 'sky'], ['Not marked', n(undefined), 'slate'], ['Attendance', <span key="a">{pc}%<span className={`block text-[10px] font-medium ${done ? 'text-emerald-400' : 'text-amber-400'}`}>{done ? 'Submitted' : 'Draft'}</span></span>, 'white']]} />
      <Tbl key={key} cols={[{ l: 'Roll / ID', h: true, c: 'font-mono text-slate-400' }, { l: 'Name', m: true }, { l: 'Status', f: true, c: 'md:text-center' }, 'Check-In (morning)', ...(isT ? [] : [{ l: 'WhatsApp', a: true }])]} rows={list.map((x) => { const a = rec[x.id]; return { k: x.id, c: [x.id,
        <div key="n" className="flex items-center gap-2.5"><Av name={x.name} /><span className="font-bold text-slate-200">{x.name}<span className="md:hidden block text-[10px] font-mono font-normal text-slate-500">{x.id}</span></span></div>,
        <div key="s" role="group" aria-label={`Status of ${x.name}`} className="grid grid-cols-4 md:inline-flex p-1 bg-slate-900 rounded-lg border border-slate-800 gap-1">{BTN.map(([k, l, c]) => <button key={k} title={FULL[k]} aria-label={FULL[k]} aria-pressed={a?.s === k} onClick={() => mark(x.id, k)} className={`px-2.5 py-2 md:py-1 rounded text-xs md:text-[10px] font-bold ${a?.s === k ? c : 'text-slate-400 hover:text-slate-200'}`}>{l}</button>)}</div>,
        isPres(a) ? <span key="t" className="inline-flex items-center gap-2"><In aria-label="Check-in time" type="time" value={a!.in} onChange={(e) => { if (!e.target.value) return; a!.in = e.target.value; a!.s = isLate(a!.in) ? 'L' : 'P'; save(); }} className="!w-32 !py-1" />{isLate(a!.in) && <Badge c="amber">Late</Badge>}</span> : <span key="t" className="text-slate-500">--:--</span>,
        ...(isT ? [] : [a?.s === 'A' ? (a.alerted ? <Badge key="w" c="emerald">Alert sent</Badge> : <button key="w" onClick={() => alerts([x.id])} className="btn btn-g btn-sm"><Ic n="chat" c="w-3 h-3" /> Alert</button>) : null])] }; })} empty="No students in this class" />
    </>
  );
}
