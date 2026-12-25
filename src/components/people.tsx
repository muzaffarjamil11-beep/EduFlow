'use client';
import { useState } from 'react';
import {
  ATT, attCol, attOn, canViewProfile, Cl, clsName, clsShort, createLogin, credMsg, credPhone, inchargeOf, isAdmin, isFin, latestTerm, logAct, logMsg, makeVoucher, myClass,
  nextRoll, portalLink, ranks, resultOf, role, ROLES, S, seatsLeft, sendWA, ST_COL, stuAttPct, stuFeeState, stuOutstanding, stuVouchers, Te, testsFor, userOf, vBal, vFine, vStatus, vTotal, meName,
} from '@/lib/core';
import { credSlip, dmcHTML, idCardHTML, printHTML, slcHTML, voucherHTML } from '@/lib/print';
import { closeModal, currentUser, DB, nextId, openModal, save, toast } from '@/lib/store';
import type { AttRec, Teacher, User } from '@/lib/types';
import { addDays, curMonth, fmtDate, fmtTime, monthCells, monthLabel, normPhone, ordinal, pd, pkr, smsLink, TODAY, waLink } from '@/lib/util';
import { addDocs, type NewDoc } from '@/lib/files';
import { PickDocs, StudentDocs } from './docs';
import { openCollect, openCollectFor, openJurmana } from './money';
import { roomFor } from './upgrade';
import { Av, Badge, Box, Cancel, Chart, Check, confirmBox, Empty, F, Ic, In, Modal, Seg, Sel, Tbl, useForm, WeekHead } from './ui';

export const copy = (t: string, msg: string) => { const no = () => toast('Copy not allowed here', 'warn'); try { navigator.clipboard.writeText(t).then(() => toast(msg), no); } catch { no(); } };

/* ---------- login card ---------- */
function Creds({ u }: { u: User }) {
  const [show, setShow] = useState(true);
  const to = u.role === 'parent' ? S(u.ref)?.father || u.name : u.name, ph = credPhone(u);
  const send = () => { if (!ph) return toast('No phone number on file', 'warn'); logMsg(to, ph, credMsg(u), 'Portal Login', 'WhatsApp'); save(); window.open(waLink(ph, credMsg(u)), '_blank', 'noopener'); };
  return (
    <Modal t="Portal login ready" i="key" size="max-w-md" foot={<><button className="btn btn-s" onClick={() => copy(credMsg(u), 'Login details copied')}><Ic n="copy" c="w-3.5 h-3.5" /> Copy</button><button className="btn btn-s" onClick={() => printHTML(credSlip(u.id))}><Ic n="print" c="w-3.5 h-3.5" /> Print slip</button><button className="btn btn-g" onClick={send}><Ic n="chat" c="w-3.5 h-3.5" /> Send on WhatsApp</button>{ph && <a className="btn btn-s" href={smsLink(ph, credMsg(u))} onClick={() => { logMsg(to, ph, credMsg(u), 'Portal Login', 'SMS'); save(); }}><Ic n="phone" c="w-3.5 h-3.5" /> SMS</a>}</>}>
      <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2"><p className="text-[11px] text-slate-400">{ROLES[u.role].label} · {u.name}</p>
        <div className="grid grid-cols-2 gap-3">{[['School code', DB.school.code, 'text-white'], ['Username', u.username, 'text-white'], ['Temporary password', u.pass, 'text-amber-300']].map((x) => <div key={x[0]}><p className="text-slate-500">{x[0]}</p><p data-notr className={`font-mono text-base font-bold break-all ${x[2]}`}>{x[0] === 'Temporary password' ? <>{show ? x[1] : '••••••'} <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="align-middle p-1.5 text-slate-400"><Ic n={show ? 'eyeoff' : 'eye'} /></button></> : x[1]}</p></div>)}</div>
        <p className="text-[11px] text-slate-500 break-all">Sign-in link: {portalLink(DB.school.code)}</p></div>
      <p className="text-slate-400">The user must choose a new password at first sign-in. Send these details to {to}{ph ? ` on ${ph}` : ''}.</p>
    </Modal>
  );
}
export const showCreds = (u: User) => openModal(<Creds u={u} />);

/* ---------- student profile ---------- */
export const AttCal = ({ m, get, c = 'max-w-md' }: { m: string; get: (d: string) => AttRec | undefined; c?: string }) => {
  const col = { P: 'bg-emerald-500/30 text-emerald-200', A: 'bg-rose-500/40 text-rose-200', L: 'bg-amber-500/30 text-amber-200', Lv: 'bg-sky-500/30 text-sky-200' };
  return <><div className={`grid grid-cols-7 gap-1.5 ${c}`}><WeekHead />{monthCells(m).map((d, i) => { if (!d) return <div key={i} />; const a = get(d); return <div key={i} title={a ? ATT[a.s][0] + (a.in ? ' · in ' + fmtTime(a.in) : '') : undefined} className={`aspect-square rounded-lg flex items-center justify-center text-[11px] font-bold ${a ? col[a.s] : pd(d).getDay() === 0 ? 'text-slate-600' : 'bg-slate-900 text-slate-500'}`}>{+d.slice(8)}</div>; })}</div><div className="flex flex-wrap gap-1.5 mt-3">{Object.values(ATT).map(([l, t]) => <Badge key={l} c={t}>{l}</Badge>)}</div></>;
};
function Profile({ sid }: { sid: string }) {
  const s = S(sid)!, acc = role() === 'accountant', fin = isFin(), [tab, setTab] = useState('overview');
  const tabs: [string, string][] = [['overview', 'Overview'], ...(fin ? [['fees', 'Fees'] as [string, string]] : []), ...(acc ? [] : [['attendance', 'Attendance'], ['results', 'Results'], ['docs', 'Documents']] as [string, string][])];
  const ex = latestTerm(sid), r = ex ? resultOf(ex.id, sid) : null, o = stuOutstanding(sid), fee = stuFeeState(sid), p = stuAttPct(sid), exs = tab === 'results' ? testsFor(sid) : [];
  const strike = () => {
    if (o > 0) return toast(`Clear dues of ${pkr(o)} before issuing SLC`, 'err');
    confirmBox('Strike off & issue SLC', <>Mark <b>{s.name}</b> as left and generate the School Leaving Certificate? The student will be removed from active rosters and the portal login will be switched off.</>, () => {
      s.status = 'Left'; s.leaveDate = TODAY();
      const u = userOf('parent', sid);
      if (u) { const sib = DB.students.find((x) => x.status === 'Active' && x.phone === s.phone && !userOf('parent', x.id)); if (sib) u.ref = sib.id; else u.active = false; }
      logAct(`SLC issued: ${s.name}`, 'file'); save(); printHTML(slcHTML(sid));
    }, 'Issue SLC', true);
  };
  return (
    <Modal t={s.name} i="grad" size="max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><Av name={s.name} c="w-11 h-11 text-sm" /><div><p className="text-slate-200 font-semibold">Roll No {s.id} · {clsName(s.classId)}</p><p className="text-slate-400">{s.gender === 'M' ? 'S/o' : 'D/o'} {s.father} · {s.phone}</p></div></div>
        <div className="flex flex-wrap gap-1.5">{isAdmin() && <><button className="btn btn-s btn-sm" onClick={() => openEnroll({ edit: sid })}><Ic n="edit" c="w-3 h-3" /> Edit</button><button className="btn btn-a btn-sm" onClick={() => openJurmana(sid)}><Ic n="alert" c="w-3 h-3" /> Jurmana</button></>}<button className="btn btn-s btn-sm" onClick={() => printHTML(idCardHTML(sid))}><Ic n="idcard" c="w-3 h-3" /> ID Card</button><a className="btn btn-g btn-sm" target="_blank" rel="noopener" href={waLink(s.phone, `Assalamu Alaikum ${s.father},`)}><Ic n="chat" c="w-3 h-3" /> WhatsApp</a>{isAdmin() && <button className="btn btn-r btn-sm" onClick={strike}>SLC / Strike off</button>}</div></div>
      <Seg items={tabs} v={tab} on={setTab} />
      {tab === 'overview' && <><div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{!acc && <Box l="Attendance (30 days)" v={p === null ? '—' : p + '%'} c={`font-extrabold text-lg ${attCol(p)}`} />}{fin && <Box l="Outstanding Dues" v={o > 0 ? pkr(o) : fee === 'Paid' ? 'Cleared' : 'Unpaid · no voucher yet'} c={`font-extrabold text-lg ${fee !== 'Paid' ? 'text-rose-400' : 'text-emerald-400'}`} />}{!acc && <Box l="Latest Result" v={r?.complete ? `${r.pct.toFixed(1)}% (${r.grade[0]})` : '—'} c="font-extrabold text-lg text-indigo-300" />}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{[['B-Form / CNIC', s.bform || '—'], ['Date of Birth', fmtDate(s.dob)], ['Admission Date', fmtDate(s.admDate)], ['Address', s.address || '—'], ...(fin ? [['Monthly Tuition', pkr(Cl(s.classId)?.fee || 0)], ['Concession', s.concession ? `${pkr(s.concession)} (${s.concNote || '—'})` : 'None']] : [])].map((x) => <Box key={x[0]} l={x[0]} v={x[1]} c="text-slate-200" />)}</div></>}
      {tab === 'fees' && fin && fee !== 'Paid' && !o && <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-amber-500/30 bg-amber-500/5"><p className="text-slate-300">The fee of this month is unpaid and its voucher is not made yet.</p><button className="btn btn-g btn-sm" onClick={() => openCollectFor(sid)}>Collect fee</button></div>}
      {tab === 'docs' && <StudentDocs sid={sid} />}
      {tab === 'fees' && <Tbl pad="p-2.5" empty="No vouchers" cols={[{ l: 'Voucher', h: true }, { l: 'Month', m: true, c: 'font-bold text-slate-200' }, 'Total', 'Paid', 'Balance', 'Status', { l: '', a: true }]} rows={stuVouchers(sid).map((v) => { const st = vStatus(v); return { k: v.id, c: [<span key="i" className="font-mono text-slate-400">{v.id}</span>, monthLabel(v.month), <>{pkr(vTotal(v))}{vFine(v) > 0 && <span className="block text-rose-400 text-[10px]">(+{pkr(vFine(v))} fine)</span>}</>, <span key="p" className="text-emerald-400">{pkr(v.paid)}</span>, vBal(v) ? <span className="text-rose-400">{pkr(vBal(v))}</span> : '—', <Badge key="s" c={ST_COL[st]}>{st}</Badge>, <>{st !== 'Paid' && <button className="btn btn-g btn-sm" onClick={() => openCollect(v.id)}>Collect</button>}<button className="btn btn-s btn-sm" aria-label="Print voucher" onClick={() => printHTML(voucherHTML(v.id), true)}><Ic n="print" c="w-3 h-3" /></button></>] }; })} />}
      {tab === 'attendance' && <><div className="flex flex-wrap gap-3 items-center"><p className="font-bold text-slate-200">{monthLabel(curMonth())}</p><span className="text-slate-500">30-day attendance: <b className={attCol(p)}>{p ?? '—'}%</b></span></div><AttCal m={curMonth()} get={(d) => attOn(d, sid)} /></>}
      {tab === 'results' && (exs.length ? <><Chart alt="Marks in each exam" type="line" c="h-40" legend={false} min={0} max={100} labels={exs.map((e) => e.name)} series={[{ label: 'Marks %', color: '#10b981', fill: 'rgba(16,185,129,.1)', data: exs.map((e) => +resultOf(e.id, sid).pct.toFixed(1)) }]} />
        <Tbl pad="p-2.5" cols={[{ l: 'Exam', m: true, c: 'font-semibold text-slate-200' }, 'Marks', '%', 'Grade', 'Position', { l: '', a: true }]} rows={exs.map((e) => { const x = resultOf(e.id, sid), rk = ranks(e.id, s.classId)[sid]; return { k: e.id, c: [e.name, `${x.tot}/${x.max}`, x.pct.toFixed(1) + '%', <Badge key="g" c={x.grade[1]}>{x.grade[0]}</Badge>, rk ? ordinal(rk) : '—', <button key="p" className="btn btn-s btn-sm" onClick={() => printHTML(dmcHTML(e.id, sid))}><Ic n="print" c="w-3 h-3" /> DMC</button>] }; })} /></> : <Empty>No exam results yet.</Empty>)}
    </Modal>
  );
}
export function openProfile(sid: string) {
  if (!S(sid)) return;
  if (!canViewProfile(sid)) return toast('Only the class incharge can open this profile', 'warn');
  openModal(<Profile sid={sid} />);
}

/* ---------- enrol / edit a student (admin, and class incharge for the own class) ---------- */
function Enroll({ edit, inq, own }: { edit?: string; inq?: string; own?: boolean }) {
  const e = edit ? S(edit) : null, q = inq ? DB.inquiries.find((i) => i.id === inq) : null;
  const f = useForm(() => ({ name: e?.name || q?.name || '', father: e?.father || q?.father || '', phone: e?.phone || q?.phone || '', classId: e?.classId || q?.classId || (own ? myClass()!.id : DB.classes[0].id), gender: e?.gender || 'M', dob: e?.dob || '', bform: e?.bform || '', address: e?.address || '', concession: String(e?.concession || 0), concNote: e?.concNote || '', voucher: true, login: true })), [docs, setDocs] = useState<NewDoc[]>([]);
  function submit() {
    const { voucher, login, classId } = f.v;
    if (!f.s('name') || !f.s('father') || !f.s('phone')) return toast('Student name, guardian and phone are required', 'err');
    const base = { name: f.s('name'), father: f.s('father'), phone: normPhone(f.v.phone), gender: f.v.gender, dob: f.v.dob, bform: f.s('bform'), address: f.s('address'), ...(own ? {} : { concession: Math.max(0, f.n('concession')), concNote: f.s('concNote') }) };
    if (e) {
      Object.assign(e, base);
      DB.vouchers.forEach((v) => { if (v.sid === e.id && !v.settled && v.items.some((i) => i.label === 'Tuition Fee')) v.concession = e.concession; });
      const u = userOf('parent', e.id); if (u) u.name = e.father;
      logAct(`Profile updated: ${e.name}`, 'edit'); save(); closeModal(); return toast('Student profile updated');
    }
    const c = Cl(classId)!;
    if (seatsLeft(c) <= 0) return toast(own ? `${c.name} is full. Ask the admin to increase the capacity.` : `${c.name} is full. Increase capacity first.`, 'err');
    const s = { concession: 0, concNote: '', ...base, id: nextRoll(classId), classId, admDate: TODAY(), status: 'Active' as const, ...(own ? { addedBy: currentUser()!.ref } : {}) };
    DB.students.push(s);
    const items = [{ label: 'Admission Fee', amt: DB.feeHeads.admission }, { label: 'Tuition Fee', amt: c.fee }].filter((i) => i.amt > 0);
    if (!own && voucher && items.length) makeVoucher(s, curMonth(), items, addDays(TODAY(), 7));
    if (q) { q.stage = 'Enrolled'; q.rollNo = s.id; }
    const cr = login ? createLogin('parent', s.id, s.father, s.phone) : null;
    sendWA(s.father, s.phone, `Assalamu Alaikum ${s.father}, welcome to ${DB.school.short}! ${s.name} is enrolled in ${c.name}, Roll No ${s.id}. - ${DB.school.short}`, 'Admission');
    logAct(own ? `${meName()} added a new student: ${s.name} (Roll ${s.id}, ${clsShort(classId)})` : `New admission: ${s.name} (Roll ${s.id}, ${clsShort(classId)})`, 'userplus');
    save(); closeModal(); toast(`${s.name} enrolled with Roll No ${s.id}`);
    if (docs.length) addDocs(s.id, docs).then(() => toast(docs.length > 1 ? `${docs.length} documents saved` : 'Document saved'), () => toast('Documents could not be saved in this browser', 'err'));
    if (!own && voucher && !c.fee) toast(`No monthly fee is set for ${c.name}. Set it in Fee Structure, then make the voucher.`, 'warn');
    if (cr) showCreds(cr);
  }
  const left = own ? seatsLeft(myClass()!) : 0;
  return (
    <Modal t={e ? 'Edit Student Profile' : own ? `Add a student to ${myClass()!.name}` : 'Enroll New Student'} i="userplus" size="max-w-2xl" foot={<><Cancel /><button form="enForm" className="btn btn-p">{e ? 'Save Changes' : own ? 'Add student' : 'Enroll Student'}</button></>}>
      <form id="enForm" className="space-y-3" onSubmit={(ev) => { ev.preventDefault(); submit(); }}>
        {own && <p className="text-slate-400">{left > 0 ? `${left} seat${left === 1 ? '' : 's'} left in this class.` : 'This class is full. Ask the admin to increase the capacity.'}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Student full name *"><In {...f.r('name')} /></F><F l="Father / guardian name *"><In {...f.r('father')} /></F>
          {!own && <F l="Class"><Sel {...f.r('classId')} disabled={!!e} o={DB.classes.map((c) => [c.id, `${c.name} (${Math.max(0, seatsLeft(c))} seats left)`])} /></F>}
          <F l="Gender"><Sel {...f.r('gender')} o={[['M', 'Male'], ['F', 'Female']]} /></F><F l="Guardian WhatsApp / mobile *"><In type="tel" {...f.r('phone')} placeholder="0300 1234567" /></F><F l="B-Form / CNIC"><In {...f.r('bform')} inputMode="numeric" placeholder="35202-1234567-1" /></F><F l="Date of Birth"><In type="date" max={TODAY()} {...f.r('dob')} /></F>
          {!own && <><F l="Monthly Concession (PKR)"><In type="number" min="0" {...f.r('concession')} /></F><F l="Concession Reason"><In {...f.r('concNote')} placeholder="Sibling / Merit / Orphan" /></F></>}<F l="Address" c={own ? 'sm:col-span-2' : ''}><In {...f.r('address')} /></F></div>
        {!e && <PickDocs list={docs} set={setDocs} />}
        {!e && !own && <Check {...f.ck('voucher')}>Generate admission voucher <span className="text-slate-500">(Admission fee {pkr(DB.feeHeads.admission)} + current month tuition)</span></Check>}
        {!e && <Check {...f.ck('login')}>Create parent / student portal login <span className="text-slate-500">(roll number is the username. The guardian gets the password on WhatsApp)</span></Check>}
        {own && <p className="text-slate-500">Fees are set by the accountant. The admin can see that you added this student.</p>}
      </form>
    </Modal>
  );
}
export function openEnroll(p: { edit?: string; inq?: string; own?: boolean } = {}) {
  if (!DB.classes.length) return toast('Add classes first', 'warn');
  if (!p.edit && !roomFor('students')) return;
  openModal(<Enroll {...p} />);
}

/* ---------- teachers ---------- */
function FacultyForm({ t }: { t?: Teacher }) {
  const f = useForm({ name: t?.name || '', dept: t?.dept || '', subs: t?.subjects.join(', ') || '', salary: String(t?.salary || ''), phone: t?.phone || '', joined: t?.joined || TODAY(), login: true });
  function submit() {
    if (!f.s('name') || f.n('salary') <= 0) return toast('Name and salary are required', 'err');
    const d = { name: f.s('name'), dept: f.s('dept'), subjects: f.v.subs.split(',').map((x) => x.trim()).filter(Boolean), salary: f.n('salary'), phone: normPhone(f.v.phone), joined: f.v.joined };
    let nt: Teacher | undefined, cr: User | undefined;
    if (t) { Object.assign(t, d); const u = userOf('teacher', t.id); if (u) u.name = d.name; } else { nt = { id: 'T' + nextId('T'), advance: 0, rating: '—', assign: [], ...d }; DB.teachers.push(nt); if (f.v.login) cr = createLogin('teacher', nt.id, nt.name, nt.phone); }
    logAct(`${t ? 'Updated' : 'Added'} faculty: ${d.name}`, 'brief'); save(); closeModal(); toast(t ? 'Faculty updated' : 'Faculty member added');
    if (nt) openModal(<AssignForm t={nt} next cr={cr} />);
  }
  return (
    <Modal t={t ? 'Edit Faculty Member' : 'Add Faculty Member'} i="brief" foot={<><Cancel /><button form="fcForm" className="btn btn-p">{t ? 'Save Changes' : 'Add Faculty'}</button></>}>
      <form id="fcForm" className="space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Full Name"><In {...f.r('name')} placeholder="Prof. / Maam / Sir ..." /></F><F l="Department"><In {...f.r('dept')} /></F><F l="Subjects (comma separated)"><In {...f.r('subs')} /></F><F l="Base Salary (PKR)"><In type="number" min="0" {...f.r('salary')} /></F><F l="Mobile"><In type="tel" {...f.r('phone')} /></F><F l="Joining Date"><In type="date" {...f.r('joined')} /></F></div>
        {!t && <Check {...f.ck('login')}>Create teacher portal login <span className="text-slate-500">(next step: choose class incharge and subjects)</span></Check>}</form>
    </Modal>
  );
}
export const openFaculty = (t?: Teacher) => { if (t || roomFor('teachers')) openModal(<FacultyForm t={t} />); };

function AssignForm({ t, next, cr }: { t: Teacher; next?: boolean; cr?: User }) {
  const [inc, setInc] = useState(inchargeOf(t.id)?.id || ''), [on, setOn] = useState(() => new Set((t.assign || []).map((a) => a.cid + '|' + a.sub)));
  const done = () => { closeModal(); if (cr) showCreds(cr); };
  function submit() {
    DB.classes.forEach((c) => { if (c.id === inc) c.teacher = t.id; else if (c.teacher === t.id) c.teacher = ''; });
    const picked = DB.classes.flatMap((c) => c.subjects.filter((s) => on.has(c.id + '|' + s)).map((sub) => ({ cid: c.id, sub })));
    DB.teachers.forEach((x) => { if (x !== t) x.assign = (x.assign || []).filter((a) => !on.has(a.cid + '|' + a.sub)); });
    t.assign = picked;
    t.subjects = [...new Set([...t.subjects, ...picked.map((p) => p.sub)])];
    logAct(`Assignments updated: ${t.name}`, 'bookopen'); save(); toast('Assignments saved'); done();
  }
  return (
    <Modal t={`${next ? 'Step 2 · ' : ''}Assign classes for ${t.name}`} i="bookopen" size="max-w-2xl" foot={<><button className="btn btn-s" onClick={done}>{next ? 'Skip' : 'Cancel'}</button><button className="btn btn-p" onClick={submit}>Save assignments</button></>}>
      {next && <p className="text-slate-400">Choose where this teacher works. You can change this later.</p>}
      <F l="Class incharge of"><Sel value={inc} onChange={(e) => setInc(e.target.value)} o={[['', 'Not a class incharge'], ...DB.classes.map((c): [string, string] => [c.id, c.name + (c.teacher && c.teacher !== t.id ? ` (now ${Te(c.teacher)?.name || 'unassigned'})` : '')])]} /></F>
      <p className="text-[11px] text-slate-400">Subjects this teacher teaches (tick each class and subject)</p>
      {DB.classes.map((c) => <div key={c.id} className="p-3 rounded-xl bg-slate-900/50 border border-slate-800"><p className="font-bold text-slate-200 mb-2">{c.name}</p><div className="flex flex-wrap gap-x-4 gap-y-2">{c.subjects.map((s) => { const k = c.id + '|' + s; return <label key={s} className="flex items-center gap-1.5 text-slate-300"><input type="checkbox" className="accent-indigo-600" checked={on.has(k)} onChange={() => setOn((o) => { const n = new Set(o); if (!n.delete(k)) n.add(k); return n; })} /> <span>{s}</span></label>; })}</div></div>)}
    </Modal>
  );
}
export const openAssign = (t: Teacher) => openModal(<AssignForm t={t} />);
