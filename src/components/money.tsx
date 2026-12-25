'use client';
import { useState } from 'react';
import { activeStudents, applyPayment, Cl, clsShort, ctxFor, daysLate, defaulters, dueDate, hasTuition, logAct, makeVoucher, monthlyFee, openVouchers, payCalc, S, stuFeeState, stuOutstanding, Te, vBal, vFine, Vo, vStatus, vTotal } from '@/lib/core';
import { printHTML, receiptHTML, slipHTML } from '@/lib/print';
import { closeModal, DB, nextId, openModal, save, setUI, toast, useStore } from '@/lib/store';
import type { Student } from '@/lib/types';
import { addDays, addMonths, curMonth, fill, monthLabel, num, pkr, plural, sum, TODAY } from '@/lib/util';
import { openSender, type Outgoing } from './send';
import { allow } from './upgrade';
import { Av, Cancel, Check, clsOpts, confirmBox, F, Ic, In, Line, Modal, Sel, Stats, Tbl, useForm } from './ui';

/* ---------- reminders ---------- */
const remind = (s: Student): Outgoing => ({ to: s.father, phone: s.phone, about: s.name, type: 'Fee Reminder', text: fill(DB.templates.fee, ctxFor(s)) });
export const remindStudent = (sid: string) => openSender('Fee reminder', [remind(S(sid)!)]);
function remindMany(list: Student[], what: string) {
  if (!allow('bulk')) return;
  if (!list.length) return toast('No unpaid vouchers', 'warn');
  openSender(what, list.map(remind));
}
export const broadcastReminders = () => remindMany(activeStudents().filter((s) => stuOutstanding(s.id) > 0), 'Fee reminders');
export const noticeOverdue = () => remindMany(defaulters().map((x) => x.s), 'Overdue notices');

/* ---------- collect a fee ---------- */
function Collect({ vid }: { vid: string }) {
  const v = Vo(vid)!, s = S(v.sid)!, d = daysLate(v), bal = vBal(v), fine = vFine(v), sc = DB.school, others = openVouchers(v.sid).filter((x) => x.id !== vid);
  const f = useForm({ amt: String(Math.round(bal)), method: 'Cash', ref: '', date: TODAY(), wa: true });
  function pay(print: boolean) {
    const amt = f.n('amt');
    if (amt <= 0) return toast('Enter an amount', 'err');
    if (amt > bal + 0.5) return toast(`Amount exceeds balance of ${pkr(bal)}`, 'err');
    const p = applyPayment(v, amt, f.v.method, f.s('ref'), f.v.date && f.v.date <= TODAY() ? f.v.date : TODAY());
    const text = `Assalamu Alaikum ${s.father}, we received PKR ${num(amt)} for ${s.name} (${monthLabel(v.month)}) via ${f.v.method}. Receipt No: ${p.receipt}. Balance: PKR ${num(vBal(v))}. JazakAllah. - ${sc.short}`;
    logAct(`Fee collected: ${s.name} - ${pkr(amt)} (${f.v.method})`, 'wallet'); save(); closeModal(); toast(`${pkr(amt)} received · Receipt ${p.receipt}`);
    if (f.v.wa) openSender('Send receipt', [{ to: s.father, phone: s.phone, about: s.name, type: 'Payment Receipt', text }]);
    if (print) printHTML(receiptHTML(p.id));
  }
  return (
    <Modal t="Collect Fee" i="wallet" foot={<><Cancel /><button className="btn btn-i" onClick={() => pay(false)}>Collect</button><button className="btn btn-p" onClick={() => pay(true)}><Ic n="print" /> Collect & Print Receipt</button></>}>
      <div className="flex items-center gap-3"><Av name={s.name} c="w-10 h-10 text-xs" /><div><p className="font-bold text-slate-100 text-sm">{s.name}</p><p className="text-slate-400">Roll {s.id} · {clsShort(s.classId)} · {v.id} · {monthLabel(v.month)}</p></div></div>
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">{v.items.map((i, k) => <Line key={k} a={i.label} b={pkr(i.amt)} />)}{v.concession > 0 && <Line a="Concession" b={'- ' + pkr(v.concession)} c="text-emerald-300" />}{fine > 0 && <Line a={`Late fine (${plural(d, 'day')} × PKR ${sc.finePerDay}${sc.fineCap && d * sc.finePerDay > sc.fineCap ? ', capped' : ''})`} b={pkr(fine)} c="text-rose-300" />}<Line a={<b className="text-slate-200">Total payable</b>} b={<b>{pkr(vTotal(v))}</b>} />{v.paid > 0 && <Line a="Already paid" b={pkr(v.paid)} c="text-emerald-300" />}<Line a={<b className="text-slate-200">Balance due</b>} b={<b className="text-amber-300">{pkr(bal)}</b>} /></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Amount Received (PKR)"><In type="number" min="1" inputMode="numeric" {...f.r('amt')} /></F><F l="Payment Method"><Sel {...f.r('method')} o={['Cash', 'JazzCash', 'EasyPaisa', 'Bank Deposit', 'Cheque']} /></F><F l="Reference / TID (optional)"><In {...f.r('ref')} /></F><F l="Payment Date"><In type="date" max={TODAY()} {...f.r('date')} /></F></div>
      <Check box={false} {...f.ck('wa')}>Send WhatsApp payment confirmation</Check>
      {others.length > 0 && <p className="text-amber-300">{others.length} more unpaid voucher{others.length > 1 ? 's' : ''} for this student: {others.map((o) => <button key={o.id} className="underline mr-2" onClick={() => openCollect(o.id)}>{monthLabel(o.month)}</button>)}</p>}
    </Modal>
  );
}
export const openCollect = (vid: string) => openModal(<Collect vid={vid} />);
/** Opens the oldest unpaid voucher. When this month was not billed yet, its voucher is made first. */
export function openCollectFor(sid: string) {
  const s = S(sid)!, cm = curMonth(), due = dueDate(cm), week = addDays(TODAY(), 7);
  let v = openVouchers(sid)[0];
  if (!v) {
    if (stuFeeState(sid) === 'Paid') return toast('No pending vouchers for this student', 'warn');
    const fee = Cl(s.classId)?.fee || 0;
    if (!fee) return toast(`Set the monthly fee of ${clsShort(s.classId)} first (Fee Structure)`, 'err');
    v = makeVoucher(s, cm, [{ label: 'Tuition Fee', amt: fee }], due > week ? due : week);
    save();
  }
  openCollect(v.id);
}
function Picker() {
  const [q, setQ] = useState(''), s = q.trim().toLowerCase();
  const list = activeStudents().filter((x) => stuFeeState(x.id) !== 'Paid').map((x) => ({ s: x, o: stuOutstanding(x.id) || monthlyFee(x) })).filter((x) => x.o > 0 && (!s || x.s.name.toLowerCase().includes(s) || x.s.id.includes(s) || x.s.father.toLowerCase().includes(s))).sort((a, b) => b.o - a.o);
  return <Modal t="Collect Fee" i="wallet" size="max-w-md"><In autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, roll no, guardian..." aria-label="Search" /><p className="text-slate-500">Oldest unpaid voucher opens first.</p><div className="divide-y divide-slate-800">{list.slice(0, 25).map((x) => <button key={x.s.id} onClick={() => openCollectFor(x.s.id)} className="w-full flex items-center gap-3 py-2.5 text-left hover:bg-slate-800/50 rounded-lg px-2"><Av name={x.s.name} /><span className="flex-1 min-w-0"><span className="block font-bold text-slate-200 truncate">{x.s.name}</span><span className="text-slate-500">Roll {x.s.id} · {clsShort(x.s.classId)}</span></span><b className="text-rose-400">{pkr(x.o)}</b></button>)}{!list.length && <p className="py-6 text-center text-slate-500">No students match</p>}{list.length > 25 && <p className="py-3 text-center text-slate-500">Type a name to narrow the list ({list.length} students).</p>}</div></Modal>;
}
export function openCollectPicker() { if (!activeStudents().some((s) => stuFeeState(s.id) !== 'Paid' && (stuOutstanding(s.id) || monthlyFee(s)) > 0)) return toast('No dues to collect', 'warn'); openModal(<Picker />); }

/* ---------- jurmana ---------- */
function Jurmana({ sid }: { sid?: string }) {
  const list = activeStudents(), f = useForm({ sid: sid || list[0].id, reason: 'Uniform / Grooming Violation', amt: '500', wa: true });
  function submit() {
    const s = S(f.v.sid)!, amt = f.n('amt'), reason = f.v.reason;
    if (amt <= 0) return toast('Enter a valid amount', 'err');
    const item = { label: 'Jurmana: ' + reason, amt, kind: 'jurmana' }, v = openVouchers(s.id).pop();
    if (v) v.items.push(item); else makeVoucher(s, curMonth(), [item], addDays(TODAY(), 7)).concession = 0;
    const text = fill(DB.templates.fine, { ...ctxFor(s), amount: num(amt), reason });
    logAct(`Jurmana PKR ${num(amt)} applied: ${s.name} (${reason})`, 'alert'); save(); closeModal(); toast(`Jurmana of ${pkr(amt)} applied on ${s.name}`);
    if (f.v.wa) openSender('Send fine notice', [{ to: s.father, phone: s.phone, about: s.name, type: 'Jurmana', text }]);
  }
  return <Modal t="Apply Student Jurmana (Fine)" i="alert" size="max-w-md" foot={<><Cancel /><button className="btn btn-a" onClick={submit}>Apply Jurmana</button></>}><F l="Student"><Sel {...f.r('sid')} o={list.map((s) => [s.id, `${s.name} (Roll ${s.id})`])} /></F><F l="Reason"><Sel {...f.r('reason')} o={['Uniform / Grooming Violation', 'Uninformed Absence', 'Late Arrival (repeated)', 'Library Book Damaged', 'Misconduct']} /></F><F l="Fine Amount (PKR)"><In type="number" min="1" {...f.r('amt')} /></F><Check box={false} {...f.ck('wa')}>Notify guardian on WhatsApp or SMS</Check><p className="text-slate-500">The fine is added to the student&apos;s open voucher so it is collected with the monthly fee.</p></Modal>;
}
export function openJurmana(sid?: string) { if (!activeStudents().length) return toast('Enroll students first', 'warn'); openModal(<Jurmana sid={sid} />); }

/* ---------- generate vouchers ---------- */
const EXTRA: Record<string, string> = { annual: 'Annual Charges', exam: 'Exam Fee', transport: 'Transport Fee' };
function GenVouchers() {
  const cm = curMonth(), f = useForm({ m: cm, cls: 'ALL', due: dueDate(cm), ex: '', lbl: '', amt: '' });
  function submit() {
    const { m, cls, due, ex } = f.v, amt = f.n('amt'), lbl = EXTRA[ex] || f.s('lbl') || 'Other Charges';
    let n = 0, sk = 0;
    const noFee = DB.classes.filter((c) => (cls === 'ALL' || c.id === cls) && !c.fee && activeStudents().some((s) => s.classId === c.id));
    if (noFee.length) return toast(`Set the monthly fee first (Fee Structure): ${noFee.map((c) => clsShort(c.id)).join(', ')}`, 'err');
    activeStudents().filter((s) => cls === 'ALL' || s.classId === cls).forEach((s) => {
      if (hasTuition(s.id, m)) { sk++; return; }
      makeVoucher(s, m, [{ label: 'Tuition Fee', amt: Cl(s.classId)?.fee || 0 }, ...(ex && amt > 0 ? [{ label: lbl, amt }] : [])], due); n++;
    });
    if (n) logAct(`${n} fee vouchers generated for ${monthLabel(m)}`, 'file');
    save(); closeModal(); setUI({ fee: { q: '', month: m, cls, status: 'ALL' } }); toast(`${plural(n, 'voucher')} generated${sk ? ` · ${sk} skipped (already exist)` : ''}`, n ? 'ok' : 'warn');
  }
  return <Modal t="Generate Fee Vouchers" i="plus" foot={<><Cancel /><button className="btn btn-p" onClick={submit}>Generate</button></>}><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Month"><Sel value={f.v.m} onChange={(e) => f.up({ m: e.target.value, due: dueDate(e.target.value) })} o={[cm, addMonths(cm, 1)].map((m) => [m, monthLabel(m)])} /></F><F l="Class"><Sel {...f.r('cls')} o={clsOpts(true)} /></F><F l="Due Date"><In type="date" {...f.r('due')} /></F><F l="Additional Charge"><Sel value={f.v.ex} onChange={(e) => f.up({ ex: e.target.value, amt: String(DB.feeHeads[e.target.value] || '') })} o={[['', 'None'], ['annual', 'Annual Charges'], ['exam', 'Exam Fee'], ['transport', 'Transport'], ['custom', 'Custom']]} /></F>{f.v.ex === 'custom' && <F l="Charge Label (custom)"><In {...f.r('lbl')} /></F>}{f.v.ex && <F l="Charge Amount (PKR)"><In type="number" min="0" {...f.r('amt')} /></F>}</div><p className="text-slate-500">Tuition is taken from each class&apos;s fee structure with the student&apos;s concession applied. Students who already have a voucher for the month are skipped.</p></Modal>;
}
export const openGenVouchers = () => openModal(<GenVouchers />);

/* ---------- late fine engine ---------- */
function FineEngine() {
  useStore();
  const sc = DB.school, od = DB.vouchers.filter((v) => vStatus(v) !== 'Paid' && daysLate(v) > 0 && S(v.sid)?.status === 'Active').sort((a, b) => vFine(b) - vFine(a));
  return (
    <Modal t="Late-Fee Auto-Fine Engine" i="alert" size="max-w-xl" foot={<><Cancel>Close</Cancel><button className="btn btn-g" onClick={noticeOverdue}><Ic n="chat" /> Send Overdue Notices</button></>}>
      <Check checked={sc.autoFine} onChange={(e) => { sc.autoFine = e.target.checked; save(); toast('Auto-fine ' + (sc.autoFine ? 'enabled' : 'disabled')); }}><b className="text-slate-200">Auto PKR {sc.finePerDay}/Day Late Fee Scheduler</b><br /><span className="text-slate-400">Adds PKR {sc.finePerDay} per day after the due date{sc.fineCap ? ` (max ${pkr(sc.fineCap)} per voucher)` : ''}</span></Check>
      <Stats cols="grid-cols-1 sm:grid-cols-3" items={[['Overdue vouchers', od.length, 'amber'], ['Fines accrued', pkr(sum(od, vFine)), 'rose'], ['Total recoverable', pkr(sum(od, vBal)), 'emerald']]} />
      <Tbl pad="p-2.5" stack={false} empty="No overdue vouchers" cols={['Student', 'Month', 'Days', 'Fine']} rows={od.slice(0, 15).map((v) => ({ k: v.id, c: [<span key="n" className="text-slate-200">{S(v.sid)!.name}</span>, monthLabel(v.month), daysLate(v), <span key="f" className="text-rose-300">{pkr(vFine(v))}</span>] }))} />
      <p className="text-slate-500">Fines are calculated live every day from each voucher&apos;s due date, so nothing needs to be run manually.</p>
    </Modal>
  );
}
export const openFineEngine = () => openModal(<FineEngine />);

/* ---------- salaries ---------- */
function paySalary(tid: string, m: string, method: string) {
  const t = Te(tid)!, c = payCalc(t, m);
  (DB.payroll[m] ||= {})[tid] = { ...c, paid: true, paidOn: TODAY(), method };
  t.advance = Math.max(0, t.advance - c.advance);
  return c.net;
}
function Pay({ tid, m }: { tid: string; m: string }) {
  const t = Te(tid)!, c = payCalc(t, m), [method, setMethod] = useState('Bank Transfer');
  const pay = (print: boolean) => { const net = paySalary(tid, m, method); logAct(`Salary paid: ${t.name} - ${pkr(net)}`, 'brief'); save(); closeModal(); toast(`Salary of ${pkr(net)} paid to ${t.name}`); if (print) printHTML(slipHTML(tid, m)); };
  return <Modal t="Disburse Salary" i="wallet" size="max-w-md" foot={<><Cancel /><button className="btn btn-i" onClick={() => pay(false)}>Mark Paid</button><button className="btn btn-p" onClick={() => pay(true)}><Ic n="print" /> Pay & Print Slip</button></>}><div className="flex items-center gap-3"><Av name={t.name} c="w-10 h-10 text-xs" /><div><p className="font-bold text-slate-100 text-sm">{t.name}</p><p className="text-slate-400">{monthLabel(m)} · {t.dept}</p></div></div><div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3"><Line a="Base salary" b={pkr(c.gross)} /><Line a="Advance recovered" b={'- ' + pkr(c.advance)} c="text-rose-300" /><Line a={`Absence deduction (${plural(c.absent, 'day')})`} b={'- ' + pkr(c.ded)} c="text-amber-300" /><Line a={<b className="text-slate-200">Net payable</b>} b={<b className="text-emerald-300">{pkr(c.net)}</b>} /></div><F l="Payment Method"><Sel value={method} onChange={(e) => setMethod(e.target.value)} o={['Bank Transfer', 'Cash', 'JazzCash', 'EasyPaisa', 'Cheque']} /></F></Modal>;
}
export const openPay = (tid: string, m: string) => openModal(<Pay tid={tid} m={m} />);
export function payAll(m: string) {
  const un = DB.teachers.filter((t) => !payCalc(t, m).paid);
  if (!un.length) return toast('All salaries already disbursed', 'warn');
  confirmBox('Pay all pending salaries', <>Disburse <b>{pkr(sum(un, (t) => payCalc(t, m).net))}</b> to <b>{un.length}</b> faculty members for {monthLabel(m)}?</>, () => { un.forEach((t) => paySalary(t.id, m, 'Bank Transfer')); logAct(`Payroll disbursed for ${un.length} faculty (${monthLabel(m)})`, 'brief'); save(); toast(`Payroll disbursed to ${un.length} faculty members`); }, 'Pay All');
}
function Advance({ tid }: { tid: string }) {
  const t = Te(tid)!, f = useForm({ a: '5000' });
  const give = () => { const a = f.n('a'); if (a <= 0) return toast('Enter an amount', 'err'); t.advance += a; DB.expenses.push({ id: 'E-' + nextId('E'), date: TODAY(), cat: 'Other', title: 'Salary advance: ' + t.name, amt: a }); logAct(`Advance ${pkr(a)} given to ${t.name}`, 'wallet'); save(); closeModal(); toast(`Advance of ${pkr(a)} recorded`); };
  return <Modal t="Salary Advance" i="wallet" size="max-w-sm" foot={<><Cancel /><button className="btn btn-p" onClick={give}>Give Advance</button></>}><p className="text-slate-300">Current advance outstanding for <b>{t.name}</b>: <b className="text-rose-300">{pkr(t.advance)}</b>. It will be recovered from the next salary.</p><F l="Advance Amount (PKR)"><In type="number" min="1" {...f.r('a')} /></F></Modal>;
}
export const openAdvance = (tid: string) => openModal(<Advance tid={tid} />);
