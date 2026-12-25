'use client';
import { openEnroll, openProfile } from '@/components/people';
import { MarkBox } from '@/components/marks';
import { Badge, Bar, BigCard, Cancel, Chip, Events, F, Head, Ic, In, Modal, Panel, Person, TaskCard, Tbl, useForm } from '@/components/ui';
import { barCol, classStudents, clsShort, Ex, examPct, examsOfClass, logAct, markOf, meName, meT, myAssign, myClass, overallPct, payCalc, pctCol, pctTxt, pendingMarks, setMark, statWord, subjPct, sylGet, tAttMonth, Te, teacherFor, todayName, ttCells } from '@/lib/core';
import { printHTML, slipHTML } from '@/lib/print';
import { go } from '@/lib/session';
import { closeModal, currentUser, DB, nextId, openModal, save, setUI, toast, UI } from '@/lib/store';
import type { Assign, Student } from '@/lib/types';
import { addMonths, ago, curMonth, fmtDate, lastMonths, monthLabel, pkr, plural, shortDate, sum, TODAY, wkMon } from '@/lib/util';

/* ---------- today ---------- */
export function TeacherDashboard() {
  const t = meT();
  if (!t) return <Head t="My Dashboard" s="No teacher profile is linked to this login." />;
  const cm = curMonth(), d = TODAY(), inc = myClass(), as = t.assign || [], pend = pendingMarks(t).length, day = todayName(), per = day ? ttCells('T:' + t.id, day).filter(Boolean).length : 0, subs = [...new Set(as.map((a) => a.sub))];
  const syl = as.every((a) => sylGet(wkMon(d), a.cid, a.sub)), att = inc && DB.attSub[d + '|' + inc.id], diary = inc && DB.diary[d + '|' + inc.id];
  return (
    <>
      <div className="glass-panel p-5 sm:p-6 rounded-2xl border border-indigo-500/20"><h2 className="text-2xl font-bold text-white">Assalamu Alaikum, {meName()}</h2><p className="text-sm text-slate-400 mt-1">{fmtDate(d)}</p><div className="flex flex-wrap gap-1.5 mt-3">{inc && <Badge c="indigo">{`Class Incharge · ${clsShort(inc.id)}`}</Badge>}{subs.map((x) => <Badge key={x} c="violet">{x}</Badge>)}{!inc && !subs.length && <Badge>No classes assigned yet</Badge>}</div></div>
      <div><h3 className="font-bold text-white text-base mb-3">What to do today</h3><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><TaskCard i="award" t="Enter marks" s={pend ? `${pend} test(s) waiting for marks` : 'Everything is up to date'} c={pend ? 'amber' : 'emerald'} on={() => go('tmarks')} />{as.length > 0 && <TaskCard i="calcheck" t="Weekly syllabus" s={syl ? 'Added for this week' : 'Not added for this week yet'} c={syl ? 'emerald' : 'amber'} on={() => go('syllabus')} />}{inc && <TaskCard i="clipcheck" t="Take attendance" s={att ? 'Done for today' : 'Not done yet today'} c={att ? 'emerald' : 'amber'} on={() => go('attendance')} />}{inc?.diary && <TaskCard i="bookopen" t="Write today's diary" s={diary ? 'Posted for parents' : 'Not posted yet'} c={diary ? 'emerald' : 'amber'} on={() => go('diary')} />}<TaskCard i="grid" t="Today's classes" s={`${plural(per, 'period')} today`} c="sky" on={() => go('timetable')} /></div></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[cm, addMonths(cm, -1)].map((m) => { const a = tAttMonth(t.id, m), w = statWord(a.pct); return <BigCard key={m} i="check" t={`My attendance · ${monthLabel(m)}`} v={a.pct === null ? '—' : a.pct + '%'} s={a.t ? `${a.p} days present, ${a.a} absent. ${w[0]}.` : 'No records yet'} c={a.pct === null ? 'sky' : w[1]} />; })}</div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6"><Panel t="My salary"><div className="space-y-3">{lastMonths(3).reverse().map((m) => { const c = payCalc(t, m); return <div key={m} className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-900/60 border border-slate-800"><div><p className="text-base font-bold text-slate-100">{monthLabel(m)}</p><p className="text-sm text-slate-400">{pkr(c.net)}{c.ded > 0 && ` · includes ${pkr(c.ded)} cut for absence`}</p></div><div className="flex items-center gap-2"><Badge c={c.paid ? 'emerald' : 'amber'}>{c.paid ? `Paid ${shortDate(c.paidOn)}` : 'Not paid yet'}</Badge>{c.paid && <button onClick={() => printHTML(slipHTML(t.id, m))} className="btn btn-s btn-sm"><Ic n="print" c="w-3 h-3" /> <span>Slip</span></button>}</div></div>; })}</div></Panel><Panel t="Coming up"><Events n={4} /></Panel></div>
    </>
  );
}

/* ---------- class incharge ---------- */
export function MyClass() {
  const c = myClass();
  if (!c) return <Head t="My Class" s="You are not assigned as a class incharge." />;
  const studs = classStudents(c.id), exs = examsOfClass(c.id).filter((e) => studs.some((s) => Object.keys(DB.marks[e.id]?.[s.id] || {}).length)), ex = exs.find((e) => e.id === UI.mc) || exs[exs.length - 1], subs = ex ? (ex.scope ? [ex.scope.sub] : c.subjects) : [];
  const ov = studs.map((s) => ({ s, p: overallPct(s.id) })), ok = ov.filter((x) => x.p !== null), avg = ok.length ? sum(ok, (x) => x.p!) / ok.length : null, weak = ok.filter((x) => x.p! < 50).length;
  const best = (s: Student) => { const q = c.subjects.map((sb) => ({ sb, q: subjPct(s.id, sb) })).filter((x) => x.q !== null).sort((a, b) => b.q! - a.q!); return [q[0]?.sb || '—', q[q.length - 1]?.sb || '—']; };
  const logs = DB.markLog.filter((l) => l.cid === c.id).sort((a, b) => b.ts.localeCompare(a.ts)).slice(0, 4);
  return (
    <>
      <Head t={`My Class · ${c.name}`} s="Tap a student to see their full profile, attendance and results."><button onClick={() => openEnroll({ own: true })} className="btn btn-p"><Ic n="userplus" /> <span>Add student</span></button><button onClick={() => go('attendance')} className="btn btn-s"><Ic n="clipcheck" /> <span>Take attendance</span></button></Head>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><BigCard i="users" t="Students" v={studs.length} s={`In ${clsShort(c.id)}`} c="indigo" /><BigCard i="target" t="Class average" v={pctTxt(avg)} s="All tests together" c="emerald" /><BigCard i="alert" t="Need extra help" v={weak} s="Students below 50%" c={weak ? 'amber' : 'emerald'} /></div>
      <div><h3 className="font-bold text-white text-base mb-3">My students</h3><Tbl empty="No students in this class yet" cols={[{ l: 'Student', m: true }, { l: 'Overall result', f: true }, 'Strongest subject', 'Weakest subject', 'Status']} rows={ov.map(({ s, p }) => { const [hi, lo] = best(s), st = statWord(p); return { k: s.id, on: () => openProfile(s.id), c: [<button key="n" className="text-left" onClick={(e) => { e.stopPropagation(); openProfile(s.id); }}><Person name={s.name} sub={`Roll ${s.id}`} big /></button>, <div key="o" className="flex items-center gap-2"><div className="w-full md:w-24"><Bar p={p || 0} c={barCol(p, 65)} /></div><b className={`${pctCol(p)} text-sm`}>{pctTxt(p)}</b></div>, <span key="h" className="text-sm text-slate-300">{hi}</span>, <span key="l" className="text-sm text-slate-300">{lo}</span>, <Badge key="s" c={st[1]}>{st[0]}</Badge>] }; })} /></div>
      <div><div className="flex flex-wrap items-center justify-between gap-3 mb-3"><h3 className="font-bold text-white text-base"><span>Test marks</span> <span className="text-slate-500 text-sm font-normal">· entered by each subject teacher</span></h3><div className="flex flex-wrap gap-2">{exs.map((e) => <button key={e.id} aria-pressed={e === ex} onClick={() => setUI({ mc: e.id })} className={`px-3 py-1.5 rounded-xl text-sm font-bold ${e === ex ? 'bg-indigo-600 !text-white' : 'bg-slate-900 text-slate-400 hover:bg-slate-800'}`}>{e.name}</button>)}</div></div>
        {ex ? <Tbl key={ex.id} stack={false} pad="py-2.5 px-3" cols={[{ l: 'Student', c: 'sticky-l' }, ...subs.map((sb) => { const n = studs.filter((s) => markOf(ex.id, s.id, sb) !== null).length; return { l: <span><span>{sb}</span><br /><span className="normal-case text-slate-500 font-normal">{teacherFor(c.id, sb)?.name || 'No teacher'}</span><br /><Badge c={n === studs.length ? 'emerald' : n ? 'amber' : 'rose'}>{n === studs.length ? 'Entered' : n ? `${n}/${studs.length}` : 'Pending'}</Badge></span>, c: 'text-center' }; }), 'Total', '%']} rows={studs.map((s) => { const got = subs.map((sb) => markOf(ex.id, s.id, sb)), done = got.filter((x) => x !== null) as number[], p = examPct(ex.id, s.id); return { k: s.id, c: [<span key="n" className="block font-bold text-slate-200 whitespace-nowrap max-w-[8rem] sm:max-w-none truncate">{s.name}<span className="block font-mono font-normal text-[10px] text-slate-500">{s.id}</span></span>, ...got.map((x, i) => <span key={i} className={x === null ? 'text-slate-500' : 'text-slate-200'}>{x ?? '—'}</span>), <b key="t" className="text-slate-200 whitespace-nowrap">{done.length ? <>{sum(done, (x) => x)}<span className="text-slate-500 font-normal">/{done.length * ex.total}</span></> : '—'}</b>, <b key="p" className={pctCol(p)}>{pctTxt(p)}</b>] }; })} /> : <p className="text-sm text-slate-500 p-6 text-center">No test marks have been entered for this class yet.</p>}</div>
      {logs.length > 0 && <Panel t="Latest marks added"><div className="space-y-3">{logs.map((l, i) => <p key={i} className="text-sm text-slate-300"><b>{Te(l.tid)?.name || 'Teacher'}</b> added {l.sub} marks for {l.n} students <span className="text-slate-500">· {Ex(l.eid)?.name} · {ago(l.ts)}</span></p>)}</div></Panel>}
    </>
  );
}

/* ---------- subject teacher: marks ---------- */
function NewTest({ a }: { a: Assign }) {
  const f = useForm({ name: '', date: TODAY(), total: '25' });
  function submit() {
    if (!f.s('name') || f.n('total') <= 0) return toast('Enter a test name and total marks', 'err');
    const id = 'TS' + nextId('S');
    DB.exams.push({ id, name: f.s('name'), date: f.v.date || TODAY(), total: Math.round(f.n('total')), scope: { ...a } }); UI.tm.eid = id;
    logAct(`Test created: ${f.s('name')} (${a.sub}, ${clsShort(a.cid)})`, 'award'); save(); closeModal(); toast('Test created. Type the marks below.');
  }
  return <Modal t="New test" i="award" size="max-w-sm" foot={<><Cancel /><button form="nt" className="btn btn-p">Create test</button></>}><form id="nt" className="space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}><p className="text-slate-400">{a.sub} · {clsShort(a.cid)}</p><F l="Test name"><In autoFocus {...f.r('name')} placeholder="Unit Test 2" /></F><div className="grid grid-cols-2 gap-3"><F l="Date"><In type="date" {...f.r('date')} /></F><F l="Total marks"><In type="number" min="1" {...f.r('total')} /></F></div></form></Modal>;
}
function logEntry(eid: string, cid: string, sub: string) {
  const tid = currentUser()!.ref, n = classStudents(cid).filter((s) => markOf(eid, s.id, sub) !== null).length, ts = new Date().toISOString(), f = DB.markLog.find((x) => x.eid === eid && x.cid === cid && x.sub === sub && x.tid === tid && Date.now() - new Date(x.ts).getTime() < 6e5);
  if (f) Object.assign(f, { ts, n }); else DB.markLog = [{ ts, eid, cid, sub, tid, n }, ...DB.markLog].slice(0, 80);
}
export function EnterMarks() {
  const as = myAssign();
  if (!as.length) return <Head t="Enter Marks" s="No classes or subjects are assigned to you yet. Please ask the school admin." />;
  const a = as.find((x) => x.cid + '|' + x.sub === UI.tm.key) || as[0], key = a.cid + '|' + a.sub, studs = classStudents(a.cid), exs = examsOfClass(a.cid).filter((e) => !e.scope || e.scope.sub === a.sub), ex = exs.find((e) => e.id === UI.tm.eid) || exs.filter((e) => e.date <= TODAY()).pop() || exs[0];
  const got = ex ? studs.map((s) => markOf(ex.id, s.id, a.sub)).filter((x) => x !== null) as number[] : [];
  return (
    <>
      <Head t="Enter Marks" s={`Step 1: pick class and subject. Step 2: pick the test. Step 3: type the marks. Only ${a.sub} is shown to you.`}><button onClick={() => openModal(<NewTest a={a} />)} className="btn btn-p"><Ic n="plus" /> <span>New test</span></button></Head>
      <div className="glass-panel p-3 sm:p-4 rounded-2xl space-y-3"><div className="flex flex-wrap items-center gap-2"><span className="text-sm text-slate-400 w-full sm:w-20">Class</span>{as.map((x) => { const k = x.cid + '|' + x.sub; return <Chip key={k} on={k === key} set={() => setUI({ tm: { key: k, eid: '' } })}>{x.sub} · {clsShort(x.cid)}</Chip>; })}</div><div className="flex flex-wrap items-center gap-2"><span className="text-sm text-slate-400 w-full sm:w-20">Test</span>{exs.map((e) => <Chip key={e.id} on={e === ex} set={() => setUI({ tm: { key, eid: e.id } })}>{e.name} <span className="opacity-70 font-normal">· {fmtDate(e.date)}</span></Chip>)}{!exs.length && <span className="text-sm text-slate-500">No tests yet. Press New test.</span>}</div></div>
      {ex ? <><p className="text-sm text-slate-300">Marks entered for <b className="text-white">{got.length} of {studs.length}</b> students{got.length > 0 && <> · class average <b className="text-white">{((sum(got, (x) => x) / got.length / ex.total) * 100).toFixed(1)}%</b></>}</p>
        <Tbl key={ex.id + key} empty="No students in this class yet" cols={[{ l: 'Student', m: true }, `${a.sub} marks`, 'Result']} rows={studs.map((s) => { const v = markOf(ex.id, s.id, a.sub), p = v === null ? null : (v / ex.total) * 100, st = statWord(p); return { k: s.id, c: [<Person key="n" name={s.name} sub={`Roll ${s.id}`} big />, <span key="m" className="flex items-center gap-2"><MarkBox label={`${s.name}, ${a.sub}`} v={v} max={ex.total} c="!w-20 sm:!w-24 !text-base" on={(x) => { setMark(ex.id, s.id, a.sub, x); logEntry(ex.id, a.cid, a.sub); save(); }} /><span className="text-slate-500 text-sm whitespace-nowrap">out of {ex.total}</span></span>, p === null ? <span key="r" className="text-slate-500">—</span> : <span key="r"><Badge c={st[1]}>{st[0]}</Badge> <span className="text-sm text-slate-400 ml-1">{p.toFixed(0)}%</span></span>] }; })} /></> : <p className="text-sm text-slate-500 p-8 text-center glass-panel rounded-2xl">Create a test to begin entering marks.</p>}
      <p className="text-sm text-slate-500">Marks save as you type. The class incharge sees them straight away.</p>
    </>
  );
}
