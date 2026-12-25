'use client';
import { openEnroll } from '@/components/people';
import { Badge, Cancel, clsOpts, confirmBox, F, Head, Ic, In, Kpi, Modal, Sel, T, useForm } from '@/components/ui';
import { openSender } from '@/components/send';
import { clsName, clsShort, logAct } from '@/lib/core';
import { closeModal, DB, nextId, openModal, save, toast } from '@/lib/store';
import type { Inquiry, Tone } from '@/lib/types';
import { addDays, fmtDate, normPhone, TODAY, waLink } from '@/lib/util';

const STAGES: [Inquiry['stage'], Tone][] = [['Inquiry', 'sky'], ['Test Scheduled', 'amber'], ['Approved', 'violet'], ['Enrolled', 'emerald']];
const notify = (i: Inquiry, text: string) => openSender('Message to guardian', [{ to: i.father, phone: i.phone, about: i.name, type: 'Admission', text: `Assalamu Alaikum ${i.father}, ${text} - ${DB.school.short}` }]);

function InquiryForm() {
  const f = useForm({ name: '', father: '', phone: '', classId: DB.classes[0].id, note: '' });
  function submit() {
    if (!f.s('name') || !f.s('father') || !f.s('phone')) return toast('Name, guardian and phone are required', 'err');
    DB.inquiries.push({ id: 'Q-' + nextId('Q'), name: f.s('name'), father: f.s('father'), phone: normPhone(f.v.phone), classId: f.v.classId, stage: 'Inquiry', note: f.s('note'), date: TODAY(), test: '', rollNo: '' });
    logAct(`New inquiry: ${f.s('name')} (${clsShort(f.v.classId)})`, 'userplus'); save(); closeModal(); toast('Inquiry added to pipeline');
  }
  return <Modal t="New Admission Inquiry" i="userplus" foot={<><Cancel /><button form="iq" className="btn btn-p">Save Inquiry</button></>}><form id="iq" className="space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Student Name"><In {...f.r('name')} /></F><F l="Father / Guardian Name"><In {...f.r('father')} /></F><F l="WhatsApp / Mobile"><In type="tel" {...f.r('phone')} placeholder="0300 1234567" /></F><F l="Applying For"><Sel {...f.r('classId')} o={clsOpts()} /></F></div><F l="Notes"><In {...f.r('note')} placeholder="Source, previous school, etc." /></F></form></Modal>;
}
function TestForm({ i }: { i: Inquiry }) {
  const f = useForm({ d: addDays(TODAY(), 3) });
  function submit() {
    if (!f.v.d) return toast('Pick a date', 'err');
    i.test = f.v.d; i.stage = 'Test Scheduled';
    const text = `admission test for ${i.name} (${clsName(i.classId)}) is scheduled on ${fmtDate(f.v.d)} at ${DB.school.short}. Please arrive 15 minutes early.`;
    logAct(`Admission test scheduled: ${i.name}`, 'cal'); save(); closeModal(); toast('Test scheduled'); notify(i, text);
  }
  return <Modal t="Schedule Admission Test" i="cal" size="max-w-md" foot={<><Cancel /><button className="btn btn-p" onClick={submit}>Schedule & Notify</button></>}><p className="text-slate-300">Test for <b>{i.name}</b> ({clsName(i.classId)}). Next, send the invitation to {i.father} on WhatsApp or SMS.</p><F l="Test Date"><In type="date" min={TODAY()} {...f.r('d')} /></F></Modal>;
}
function approve(i: Inquiry) {
  i.stage = 'Approved';
  notify(i, `congratulations! ${i.name} has been approved for admission to ${clsName(i.classId)}. Please visit the office to complete enrollment.`);
  logAct(`Admission approved: ${i.name}`, 'check'); save(); toast('Marked approved');
}

export function Admissions() {
  const all = DB.inquiries, count = (s: string) => all.filter((i) => i.stage === s).length, enr = count('Enrolled');
  return (
    <>
      <Head t="Admissions Pipeline" s="Track every inquiry from first call to enrolled student."><button onClick={() => (DB.classes.length ? openModal(<InquiryForm />) : toast('Add classes first', 'warn'))} className="btn btn-p"><Ic n="plus" /> <span>New Inquiry</span></button><button onClick={() => openEnroll()} className="btn btn-s"><Ic n="userplus" /> <span>Direct Enrollment</span></button></Head>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"><Kpi l="Total Inquiries" v={all.length} s="This session" i="userplus" c="indigo" /><Kpi l="Tests Scheduled" v={count('Test Scheduled')} s="Awaiting result" i="clock" c="amber" /><Kpi l="Approved" v={count('Approved')} s="Ready to enroll" i="check" c="violet" /><Kpi l="Conversion" v={`${all.length ? Math.round((enr / all.length) * 100) : 0}%`} s={`${enr} enrolled`} i="trend" c="emerald" /></div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">{STAGES.map(([st, col]) => { const items = all.filter((i) => i.stage === st); return (
        <section key={st} className="glass-panel rounded-2xl border border-slate-800 p-3 flex flex-col gap-3 md:min-h-[200px]"><div className="flex items-center justify-between px-1"><h3 className={`text-xs font-bold ${T[col].t3}`}>{st}</h3><Badge c={col}>{items.length}</Badge></div>
          {items.map((i) => <div key={i.id} className="glass-card rounded-xl p-3 text-xs space-y-1.5"><div className="flex items-start justify-between gap-2"><p className="font-bold text-slate-100">{i.name}</p><button aria-label="Remove inquiry" onClick={() => confirmBox('Remove inquiry', 'Remove this inquiry from the pipeline?', () => { DB.inquiries = DB.inquiries.filter((x) => x !== i); save(); }, 'Remove', true)} className="text-slate-500 hover:text-rose-400 p-1 -m-1"><Ic n="x" c="w-3.5 h-3.5" /></button></div><p className="text-slate-400">{clsName(i.classId)}</p><p className="text-slate-500">S/o D/o {i.father} · {i.phone}</p>{i.note && <p className="text-slate-500 italic">{i.note}</p>}{i.test && <p className="text-amber-300 flex items-center gap-1"><Ic n="cal" c="w-3 h-3" /> Test: {fmtDate(i.test)}</p>}{i.rollNo && <p className="text-emerald-300">Roll No: {i.rollNo}</p>}
            <div className="flex gap-1.5 pt-1.5">{st === 'Inquiry' && <button onClick={() => openModal(<TestForm i={i} />)} className="btn btn-a btn-sm flex-1">Schedule Test</button>}{st === 'Test Scheduled' && <button onClick={() => approve(i)} className="btn btn-i btn-sm flex-1">Mark Approved</button>}{st === 'Approved' && <button onClick={() => openEnroll({ inq: i.id })} className="btn btn-g btn-sm flex-1">Enroll Now</button>}<a aria-label="Open WhatsApp" href={waLink(i.phone, `Assalamu Alaikum ${i.father}, regarding admission of ${i.name} at ${DB.school.short}`)} target="_blank" rel="noopener" className="btn btn-s btn-sm"><Ic n="chat" c="w-3 h-3" /></a></div></div>)}
          {!items.length && <p className="text-[11px] text-slate-500 text-center py-4 md:py-6">Empty</p>}</section>); })}</div>
    </>
  );
}
