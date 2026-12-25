'use client';
import { Badge, Cancel, Chip, confirmBox, F, Head, Ic, In, Modal, Sel, Stats, Tbl, useForm } from '@/components/ui';
import { MarkBox } from '@/components/marks';
import { Cl, classStudents, ctxFor, examHasMarks, examsOfClass, logAct, markOf, ranks, resultOf, S, sendWA, setMark, first } from '@/lib/core';
import { dmcHTML, printHTML, sheetHTML } from '@/lib/print';
import { closeModal, DB, DEMO_CODE, nextId, openModal, save, setUI, toast, UI } from '@/lib/store';
import type { Exam, Tone } from '@/lib/types';
import { addDays, fill, fmtDate, ordinal, sum, TODAY } from '@/lib/util';

const status = (e: Exam): [string, Tone] => (examHasMarks(e.id) ? ['Marks entered', 'emerald'] : e.date > TODAY() ? ['Upcoming', 'sky'] : ['Pending entry', 'amber']);
function ExamForm() {
  const f = useForm({ name: '', date: addDays(TODAY(), 14), total: '100' });
  function submit() {
    if (!f.s('name') || f.n('total') <= 0) return toast('Name and total marks are required', 'err');
    const id = 'EX' + nextId('X');
    DB.exams.push({ id, name: f.s('name'), date: f.v.date || TODAY(), total: Math.round(f.n('total')) }); UI.exam.id = id;
    logAct(`Exam created: ${f.s('name')}`, 'award'); save(); closeModal(); toast('Exam created');
  }
  return <Modal t="Create Exam" i="award" size="max-w-md" foot={<><Cancel /><button form="xf" className="btn btn-p">Create</button></>}><form id="xf" className="space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}><F l="Exam Name"><In {...f.r('name')} placeholder="Annual Examination 2027" /></F><div className="grid grid-cols-2 gap-3"><F l="Start Date"><In type="date" {...f.r('date')} /></F><F l="Total Marks per Subject"><In type="number" min="1" {...f.r('total')} /></F></div></form></Modal>;
}
export function Exams() {
  const create = <button onClick={() => openModal(<ExamForm />)} className="btn btn-p"><Ic n="plus" /> <span>Create Exam</span></button>, c = Cl(UI.exam.cls) || DB.classes[0];
  if (!c) return <Head t="Exams & Results" s="Add classes first" />;
  const exs = examsOfClass(c.id), ex = exs.find((e) => e.id === UI.exam.id) || exs.find((e) => !e.scope) || exs[0];
  if (!ex) return <Head t="Exams & Results" s="Create your first exam to begin entering marks.">{create}</Head>;
  const list = classStudents(c.id), subs = ex.scope ? [ex.scope.sub] : c.subjects, rk = ranks(ex.id, c.id), res = list.map((s) => ({ s, r: resultOf(ex.id, s.id) })), done = res.filter((x) => x.r.complete);
  const top = Object.entries(rk).filter(([, v]) => v <= 3).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([id, v]) => `${ordinal(v)} ${first(S(id)!.name)}`).join(' · ');
  function demo() { list.forEach((s) => { const ab = 50 + Math.random() * 38; subs.forEach((sb) => { if (markOf(ex.id, s.id, sb) === null) setMark(ex.id, s.id, sb, Math.round(Math.max(0, Math.min(ex.total, ((ab + (Math.random() - 0.5) * 28) * ex.total) / 100)))); }); }); save(); toast('Empty cells filled with demo marks'); }
  const send = () => { if (!done.length) return toast('No complete results to send yet', 'warn'); confirmBox('Send results', <>Send the result of <b>{ex.name}</b> to <b>{done.length}</b> guardians of {c.name}?</>, () => { let n = 0; for (const { s, r } of done) { if (!sendWA(s.father, s.phone, fill(DB.templates.result, { ...ctxFor(s), exam: ex.name, percent: r.pct.toFixed(1), grade: r.grade[0], position: ordinal(rk[s.id]) }), 'Result')) break; n++; } if (n) { logAct(`Results sent to ${n} guardians (${ex.name})`, 'award'); save(); toast(`Results sent to ${n} guardians via WhatsApp`); } }, 'Send'); };
  return (
    <>
      <Head t="Exams & Results" s="Create exams, enter subject-wise marks, auto-grade (BISE scale), rank and print DMCs.">{create}</Head>
      <div className="flex gap-2 overflow-x-auto md:flex-wrap pb-1 -mx-3 px-3 sm:mx-0 sm:px-0">{exs.map((e) => <Chip key={e.id} on={e === ex} set={() => setUI({ exam: { id: e.id, cls: c.id } })} c="shrink-0">{e.name} <span className="opacity-70 font-normal">· {fmtDate(e.date)}</span> <Badge c={status(e)[1]}>{status(e)[0]}</Badge></Chip>)}</div>
      <div className="glass-panel p-3 sm:p-4 rounded-2xl flex flex-col xl:flex-row xl:items-center justify-between gap-3"><label className="flex items-center gap-2"><span className="text-sm text-slate-400">Class</span><Sel className="sm:!w-60" value={c.id} onChange={(e) => setUI({ exam: { id: ex.id, cls: e.target.value } })} o={DB.classes.map((k) => [k.id, k.name])} /></label>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">{DB.school.code === DEMO_CODE && <button onClick={demo} className="btn btn-s"><Ic n="refresh" /> <span>Fill Demo Marks</span></button>}<button onClick={() => printHTML(sheetHTML(ex.id, c.id), true)} className="btn btn-s"><Ic n="print" /> <span>Result Sheet</span></button><button onClick={send} className="btn btn-g"><Ic n="chat" /> <span>Send Results</span></button><button aria-label="Delete exam" title="Delete exam" onClick={() => confirmBox('Delete exam', <>All marks entered for <b>{ex.name}</b> will be removed.</>, () => { DB.exams = DB.exams.filter((e) => e !== ex); delete DB.marks[ex.id]; save(); toast('Exam deleted'); }, 'Delete', true)} className="btn btn-r"><Ic n="trash" /></button></div></div>
      <Stats cols="grid-cols-2 lg:grid-cols-4" items={[['Class Average', done.length ? (sum(done, (x) => x.r.pct) / done.length).toFixed(1) + '%' : '—', 'indigo'], ['Pass Rate', done.length ? Math.round((done.filter((x) => x.r.pass).length / done.length) * 100) + '%' : '—', 'emerald'], ['Highest', done.length ? Math.max(...done.map((x) => x.r.pct)).toFixed(1) + '%' : '—', 'amber'], ['Toppers', top || '—', 'violet']]} />
      <Tbl key={ex.id + c.id} stack={false} pad="py-2 px-2 sm:px-3" empty="No students in this class" cols={[{ l: 'Student', c: 'sticky-l' }, ...subs.map((s) => ({ l: <span title={s}>{s.length > 9 ? s.slice(0, 8) + '…' : s}<br /><span className="normal-case text-slate-500">/{ex.total}</span></span> })), 'Total', '%', 'Grade', 'Pos.', { l: '', a: true }]} rows={res.map(({ s, r }) => ({ k: s.id, c: [
        <span key="n" className="block font-bold text-slate-200 whitespace-nowrap max-w-[8rem] sm:max-w-none truncate">{s.name}<span className="block font-mono font-normal text-[10px] text-slate-500">{s.id}</span></span>,
        ...subs.map((sb) => <MarkBox key={sb} label={`${s.name}, ${sb}`} v={markOf(ex.id, s.id, sb)} max={ex.total} on={(v) => { setMark(ex.id, s.id, sb, v); save(); }} />),
        <b key="t" className="text-slate-200 whitespace-nowrap">{r.entered ? <>{r.tot}<span className="text-slate-500 font-normal">/{r.max}</span></> : '—'}</b>, r.entered ? r.pct.toFixed(1) + '%' : '—', r.complete ? <Badge key="g" c={r.pass ? r.grade[1] : 'rose'}>{r.grade[0] + (r.pass ? '' : ' · FAIL')}</Badge> : '—', <b key="r" className="text-amber-300">{rk[s.id] ? ordinal(rk[s.id]) : '—'}</b>,
        <button key="p" className="btn btn-s btn-sm" onClick={() => printHTML(dmcHTML(ex.id, s.id))} title="Print DMC" aria-label="Print DMC"><Ic n="print" c="w-3 h-3" /></button>] }))} />
      <p className="text-[11px] text-slate-500">Grading: A1 ≥ 80% · A ≥ 70% · B ≥ 60% · C ≥ 50% · D ≥ 40% · E ≥ 33% · F below 33%. A student must score 33% in every subject to pass.</p>
    </>
  );
}
