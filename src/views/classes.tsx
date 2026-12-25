'use client';
import { openProfile } from '@/components/people';
import { Badge, Bar, Box, Cancel, Check, confirmBox, F, Head, Ic, In, Modal, Sel, Tbl, useForm } from '@/components/ui';
import { Cl, classStudents, clsAttPct, logAct, promote, seatsLeft, ST_COL, stuAttPct, stuFeeState, Te } from '@/lib/core';
import { go } from '@/lib/session';
import { closeModal, DB, openModal, save, setUI, toast, UI } from '@/lib/store';
import type { ClassRoom } from '@/lib/types';
import { DAYS, pkr } from '@/lib/util';
import { gotoAtt } from './dashboards';

function ClassForm({ c }: { c?: ClassRoom }) {
  const f = useForm({ name: c?.name || '', id: c?.id || '', room: c?.room || '', teacher: c?.teacher || '', cap: String(c?.cap || 45), fee: String(c?.fee ?? 7000), subs: c?.subjects.join(', ') || '', diary: !!c?.diary });
  function submit() {
    const code = c?.id || f.s('id').replace(/[|\s]/g, '-'), subjects = [...new Set(f.v.subs.split(',').map((x) => x.trim().replace(/\|/g, '/')).filter(Boolean))];
    if (!f.s('name') || !code || !subjects.length) return toast('Name, section code and at least one subject are required', 'err');
    if (!c && Cl(code)) return toast('Section code already exists', 'err');
    const d = { name: f.s('name'), room: f.s('room'), teacher: f.v.teacher, cap: Math.max(1, f.n('cap')) || 45, fee: Math.max(0, f.n('fee')), subjects, diary: f.v.diary };
    if (d.teacher) DB.classes.forEach((x) => { if (x !== c && x.teacher === d.teacher) x.teacher = ''; }); // one class per incharge
    if (c) Object.assign(c, d);
    else { DB.classes.push({ id: code, rollBase: Math.max(0, ...DB.classes.map((x) => x.rollBase)) + 100, ...d }); DB.timetable[code] = Object.fromEntries(DAYS.map((x) => [x, Array(7).fill(null)])); }
    logAct(`${c ? 'Updated' : 'Created'} class ${d.name}`, 'layers'); save(); closeModal(); toast(c ? 'Class updated' : 'Class created');
  }
  return (
    <Modal t={c ? 'Edit Class Section' : 'Add New Class Section'} i="layers" foot={<><Cancel /><button form="cf" className="btn btn-p">{c ? 'Save Changes' : 'Create Class'}</button></>}>
      <form id="cf" className="space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Class Name"><In {...f.r('name')} placeholder="Class 10th (Science)" /></F><F l="Section Code"><In {...f.r('id')} disabled={!!c} placeholder="10th-B" /></F><F l="Room"><In {...f.r('room')} /></F><F l="Class Teacher"><Sel {...f.r('teacher')} o={[['', 'Not assigned yet'], ...DB.teachers.map((t): [string, string] => [t.id, t.name])]} /></F><F l="Capacity"><In type="number" min="1" {...f.r('cap')} /></F><F l="Monthly Tuition Fee (PKR)"><In type="number" min="0" {...f.r('fee')} /></F></div><F l="Subjects (comma separated)"><In {...f.r('subs')} placeholder="English, Urdu, Mathematics" /></F><Check {...f.ck('diary')}>Daily diary for parents <span className="text-slate-500">(recommended for Play Group to Class 5)</span></Check></form>
    </Modal>
  );
}
function Detail({ c }: { c: ClassRoom }) {
  const list = classStudents(c.id);
  const del = () => list.length ? toast('Move or promote the students first', 'err') : confirmBox('Delete class', 'This will remove the class and its timetable.', () => { DB.classes = DB.classes.filter((x) => x !== c); delete DB.timetable[c.id]; DB.teachers.forEach((t) => { t.assign = (t.assign || []).filter((a) => a.cid !== c.id); }); save(); toast('Class deleted'); }, 'Delete', true);
  return (
    <Modal t={c.name} i="layers" size="max-w-2xl" foot={<><button className="btn btn-s" onClick={() => gotoAtt(c.id)}><Ic n="clipcheck" /> <span>Mark Attendance</span></button><button className="btn btn-s" onClick={() => { setUI({ ttView: 'C:' + c.id }); go('timetable'); }}><Ic n="grid" /> <span>Timetable</span></button><button className="btn btn-s" onClick={() => { setUI({ exam: { ...UI.exam, cls: c.id } }); go('exams'); }}><Ic n="award" /> <span>Results</span></button><button className="btn btn-i" onClick={() => openModal(<ClassForm c={c} />)}><Ic n="edit" /> <span>Edit</span></button><button aria-label="Delete class" className="btn btn-r" onClick={del}><Ic n="trash" /></button></>}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3"><Box l="Class Teacher" v={Te(c.teacher)?.name || '—'} /><Box l="Room" v={c.room || '—'} /><Box l="Strength" v={`${list.length} / ${c.cap}`} /><Box l="Avg Attendance" v={`${clsAttPct(c.id) ?? '—'}%`} /></div>
      <div><p className="text-[11px] text-slate-400 mb-2">Subjects</p><div className="flex flex-wrap gap-1.5">{c.subjects.map((s) => <Badge key={s} c="indigo">{s}</Badge>)}</div></div>
      <Tbl pad="p-2.5" stack={false} empty="No students yet" cols={['Roll', 'Student', 'Att. 30d', 'Fee']} rows={list.map((s) => ({ k: s.id, on: () => openProfile(s.id), c: [<span key="r" className="font-mono text-slate-400">{s.id}</span>, <b key="n" className="text-slate-200">{s.name}</b>, `${stuAttPct(s.id) ?? '—'}%`, <Badge key="f" c={ST_COL[stuFeeState(s.id)]}>{stuFeeState(s.id)}</Badge>] }))} />
    </Modal>
  );
}
function Promote() {
  const f = useForm({ from: DB.classes[0]?.id || '', to: DB.classes[1]?.id || '' });
  return <Modal t="Year-End Promotion" i="trend" foot={<><Cancel /><button className="btn btn-p" onClick={() => { if (promote(f.v.from, f.v.to)) closeModal(); }}>Promote</button></>}><p className="text-slate-400">Move every active student of one class to another. Roll numbers are re-issued in the new class and fee vouchers use the new class fee from next generation.</p><p className="text-amber-300">Promote the highest class first, so the next class is empty before new students arrive. Parent logins move with the student and use the new roll number.</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="From"><Sel {...f.r('from')} o={DB.classes.map((c) => [c.id, `${c.name} (${classStudents(c.id).length})`])} /></F><F l="To"><Sel {...f.r('to')} o={DB.classes.map((c) => [c.id, `${c.name} (${Math.max(0, seatsLeft(c))} seats left)`])} /></F></div></Modal>;
}

export function Classes() {
  return (
    <>
      <Head t="Class & Section Directory" s="Manage rooms, class teachers, strength limits and year-end promotion."><button onClick={() => (DB.classes.length > 1 ? openModal(<Promote />) : toast('Add classes first', 'warn'))} className="btn btn-s"><Ic n="trend" /> <span>Promote Students</span></button><button onClick={() => openModal(<ClassForm />)} className="btn btn-p"><Ic n="plus" /> <span>Add New Class Section</span></button></Head>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5">{DB.classes.map((c) => { const n = classStudents(c.id).length, p = clsAttPct(c.id), full = Math.min(100, Math.round((n / c.cap) * 100)); return (
        <button key={c.id} onClick={() => openModal(<Detail c={c} />)} className="glass-card p-5 rounded-2xl text-left"><span className="flex items-center justify-between mb-3"><span className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 text-xs font-bold">{c.room || c.id}</span><span className="text-xs text-emerald-400 font-semibold flex items-center gap-1"><Ic n="chart" c="w-3.5 h-3.5" /> {p === null ? '—' : p + '%'} Avg</span></span><span className="block font-extrabold text-white text-base">{c.name}</span><span className="text-xs text-slate-400 mt-1 flex items-center gap-1"><Ic n="user" c="w-3.5 h-3.5 text-indigo-400" /> Class Teacher: {Te(c.teacher)?.name || 'Unassigned'}</span>
          <span className="block mt-4"><span className="flex justify-between text-[11px] text-slate-400 mb-1"><span>Strength</span><span><b className="text-slate-200">{n}</b> / {c.cap}</span></span><Bar h="h-1.5" p={full} c={full > 90 ? 'bg-rose-500' : 'bg-indigo-500'} /></span><span className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400"><span>Fee: <b className="text-slate-200">{pkr(c.fee)}</b>/mo</span><span className="text-indigo-400 font-semibold">View class →</span></span></button>); })}</div>
      {!DB.classes.length && <p className="text-sm text-slate-500 text-center py-10">Add classes first</p>}
    </>
  );
}
