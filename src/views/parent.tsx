'use client';
import { useState } from 'react';
import { Av, Badge, Bar, BigCard, Cancel, Chart, Events, F, Head, Ic, In, KidSwitch, Modal, Panel, Sel, useForm } from '@/components/ui';
import { applyPayment, attOn, barCol, Cl, classStudents, clsShort, examPct, first, latestTerm, logAct, meS, openVouchers, pctCol, ranks, resultOf, S, sendWA, ST_COL, statWord, stuAttPct, stuFeeState, stuOutstanding, stuVouchers, stuWeeks, subjPct, Te, testsFor, vBal, vFine, Vo, vStatus } from '@/lib/core';
import { printHTML, receiptHTML, voucherHTML } from '@/lib/print';
import { fullAccess } from '@/lib/plans';
import { go } from '@/lib/session';
import { CLOUD, closeModal, DB, openModal, save, toast } from '@/lib/store';
import { BR } from '@/lib/theme';
import { fmtDate, monthLabel, num, ordinal, pkr, plural, sum, TODAY } from '@/lib/util';

const DAY: Record<string, string> = { P: 'Present today', L: 'Late today', A: 'Absent today', Lv: 'On leave today' };
export function ChildDashboard() {
  const s = meS();
  if (!s) return <Head t="My Child" s="No child is linked to this login." />;
  const c = Cl(s.classId)!, t = TODAY(), td = attOn(t, s.id), p = stuAttPct(s.id), o = stuOutstanding(s.id), paid = stuFeeState(s.id) === 'Paid', ex = latestTerm(s.id), r = ex && resultOf(ex.id, s.id), rk = ex && ranks(ex.id, s.classId)[s.id], aw = statWord(p), dk = DB.diary[t + '|' + c.id], dn = DB.diaryDone[t + '|' + s.id];
  const wk = stuWeeks(s.id), tests = testsFor(s.id), mates = classStudents(s.classId), avg = (eid: string) => { const v = mates.map((m) => examPct(eid, m.id)).filter((x) => x !== null) as number[]; return v.length ? +(sum(v, (x) => x) / v.length).toFixed(1) : null; };
  return (
    <>
      <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-indigo-500/20 flex flex-wrap items-center gap-4"><Av name={s.name} c="w-14 h-14 sm:w-16 sm:h-16 text-lg" /><div className="flex-1 min-w-[180px]"><p className="text-sm text-slate-400">Assalamu Alaikum, {s.father}</p><h2 className="text-xl sm:text-2xl font-bold text-white">{s.name}</h2><p className="text-sm text-slate-400">Roll {s.id} · {c.name} · Class incharge: {Te(c.teacher)?.name || 'not assigned yet'}</p></div><div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-2"><KidSwitch /><Badge c={!td ? 'slate' : td.s === 'A' ? 'rose' : td.s === 'L' ? 'amber' : 'emerald'}>{td ? DAY[td.s] : 'Not marked yet today'}</Badge></div></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"><BigCard i="check" t="Attendance" v={p === null ? '—' : p + '%'} s={p === null ? 'No records yet' : `${aw[0]} · last 30 days`} c={p === null ? 'sky' : aw[1]} /><BigCard i="wallet" t="Fees" v={o > 0 ? pkr(o) : paid ? 'All paid' : 'Unpaid'} s={o > 0 ? 'Still to pay' : paid ? 'Nothing is due' : 'Voucher for this month is not made yet'} c={!paid ? 'amber' : 'emerald'}>{o > 0 && <button onClick={() => go('sfees')} className="btn btn-g mt-2 !py-2 !text-sm">{fullAccess() && !CLOUD ? 'Pay now' : 'Open fees'}</button>}</BigCard><BigCard i="award" t="Latest result" v={r?.complete ? r.pct.toFixed(0) + '%' : '—'} s={ex ? ex.name + (rk ? ` · position ${ordinal(rk)}` : '') : 'No exam yet'} c="indigo" />{c.diary ? <BigCard i="bookopen" t="Today's diary" v={dk ? (dn ? 'Done' : 'To do') : 'Not posted'} s={dk ? 'Tap below to read' : 'Teacher has not posted yet'} c={dk && !dn ? 'amber' : 'emerald'}><button onClick={() => go('sdiary')} className="btn btn-s mt-2 !py-2 !text-sm">Open diary</button></BigCard> : <BigCard i="star" t="Class position" v={rk ? ordinal(rk) : '—'} s={ex ? 'Among classmates' : 'No exam yet'} c="violet" />}</div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6"><Panel t="Attendance, week by week"><Chart alt="Attendance percentage in the last three weeks" type="line" c="h-56" legend={false} min={0} max={100} labels={wk.map((w) => w.label)} series={[{ label: 'Attendance %', data: wk.map((w) => w.pct), color: BR.p, fill: BR.pa }]} /></Panel><Panel t="Marks in each test">{tests.length ? <><Chart alt="Marks of the child compared with the class average" type="line" c="h-56" min={0} max={100} labels={tests.map((e) => (e.name.length > 18 ? e.name.slice(0, 17) + '…' : e.name))} series={[{ label: 'My child %', color: BR.p, fill: BR.pa, data: tests.map((e) => +(examPct(e.id, s.id) || 0).toFixed(1)) }, { label: 'Class average %', color: '#F5B83D', dash: true, data: tests.map((e) => avg(e.id)) }]} /><p className="text-sm text-slate-500 mt-2">The solid line is your child. Gold dashes are the class average.</p></> : <p className="text-sm text-slate-500 py-10 text-center">No exam yet</p>}</Panel></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6"><Panel t="Result by subject"><div className="space-y-3">{c.subjects.map((sb) => { const q = subjPct(s.id, sb); return <div key={sb} className="flex items-center gap-3 text-sm"><span className="w-28 shrink-0 text-slate-300 truncate">{sb}</span><Bar h="h-2.5" p={q || 0} c={barCol(q)} /><b className={`w-12 text-right ${pctCol(q)}`}>{q === null ? '—' : Math.round(q) + '%'}</b></div>; })}</div></Panel><Panel t="Coming up"><Events n={5} /></Panel></div>
    </>
  );
}

function Pay({ vid }: { vid: string }) {
  const v = Vo(vid)!, s = S(v.sid)!, amt = vBal(v), f = useForm({ m: 'JazzCash', acc: '' }), [busy, setBusy] = useState(false);
  function pay() {
    if (f.v.acc.replace(/\D/g, '').length < 10) return toast('Enter a valid mobile / account number', 'err');
    setBusy(true);
    setTimeout(() => {
      const now = Vo(vid);
      if (!now || vStatus(now) === 'Paid') { closeModal(); return; }
      const p = applyPayment(now, vBal(now), f.v.m, 'TEST' + Math.floor(Math.random() * 9e8 + 1e8));
      sendWA(s.father, s.phone, `Assalamu Alaikum ${s.father}, we received PKR ${num(p.amt)} for ${s.name} (${monthLabel(v.month)}) via ${f.v.m}. Receipt No: ${p.receipt}. JazakAllah. - ${DB.school.short}`, 'Payment Receipt');
      logAct(`Online payment: ${s.name} - ${pkr(p.amt)} (${f.v.m})`, 'wallet'); save(); closeModal(); toast(`Payment successful · Receipt ${p.receipt}`);
    }, 900);
  }
  return <Modal t="Pay Fee Online" i="wallet" size="max-w-md" foot={<><Cancel /><button className="btn btn-p" disabled={busy} onClick={pay}>{busy ? <><span className="loader" /> <span>Processing...</span></> : `Pay ${pkr(amt)}`}</button></>}><div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between gap-3"><span className="text-slate-400">{s.name} · {monthLabel(v.month)}</span><b className="text-amber-300">{pkr(amt)}</b></div><F l="Payment Method"><Sel {...f.r('m')} o={['JazzCash', 'EasyPaisa', 'Bank Transfer']} /></F><F l="Mobile / Account No."><In type="tel" {...f.r('acc')} placeholder="0300 1234567" /></F><p className="text-slate-500">Prototype only: no real payment is made. The receipt will appear in the accountant&apos;s day book.</p></Modal>;
}
const openPay = (vid: string) => openModal(<Pay vid={vid} />);
export function ChildFees() {
  const s = meS();
  if (!s) return <Head t="Fees" s="No child is linked to this login." />;
  const vs = stuVouchers(s.id), pays = DB.payments.filter((p) => p.sid === s.id), o = stuOutstanding(s.id), paid = stuFeeState(s.id) === 'Paid', nxt = openVouchers(s.id)[0], online = fullAccess() && !CLOUD; // online: only a real payment gateway may mark a fee as paid
  return (
    <>
      <Head t={`Fees for ${first(s.name)}`} s="Your monthly fee, what is paid and what is still pending."><KidSwitch /></Head>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><BigCard i="card" t="Monthly fee" v={pkr(Math.max(0, (Cl(s.classId)?.fee || 0) - (s.concession || 0)))} s={s.concession ? `After ${pkr(s.concession)} concession` : `${clsShort(s.classId)} tuition`} c="indigo" /><BigCard i="check" t="Paid so far" v={pkr(sum(pays, (p) => p.amt))} s={plural(pays.length, 'payment')} c="emerald" /><BigCard i="wallet" t="Still to pay" v={o > 0 ? pkr(o) : paid ? 'Nothing' : 'Unpaid'} s={nxt ? `Next due ${fmtDate(nxt.due)}` : paid ? 'All fees are paid' : 'Voucher for this month is not made yet'} c={!paid ? 'amber' : 'emerald'}>{nxt && online && <button onClick={() => openPay(nxt.id)} className="btn btn-g mt-2 !py-2 !text-sm">Pay {monthLabel(nxt.month)}</button>}</BigCard></div>
      {!paid && DB.school.bank && <div className="p-4 rounded-xl border border-indigo-500/40 bg-indigo-500/10 space-y-1"><p className="text-sm text-slate-300">Pay the fee to this school account</p><p data-notr className="text-base font-bold text-white break-words">{DB.school.bank}</p><p className="text-sm text-slate-400">Then send the payment receipt to the school office. The office marks the fee as paid.</p></div>}
      <div className="space-y-3">{vs.map((v) => { const st = vStatus(v), pay = pays.filter((x) => x.vid === v.id).sort((a, b) => a.date.localeCompare(b.date)).pop(), fine = vFine(v); return <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-900/60 border border-slate-800"><div><p className="text-base font-bold text-slate-100">{monthLabel(v.month)}</p><p className="text-sm text-slate-400">{st === 'Paid' ? `Paid ${pkr(v.paid)}${pay ? ` on ${fmtDate(pay.date)}` : ''}` : `${pkr(vBal(v))} to pay · due ${fmtDate(v.due)}`}{fine > 0 && st !== 'Paid' && ` · includes ${pkr(fine)} late fine`}</p></div><div className="flex items-center gap-2"><Badge c={ST_COL[st]}>{st}</Badge>{st !== 'Paid' && online && <button onClick={() => openPay(v.id)} className="btn btn-g">Pay now</button>}<button onClick={() => printHTML(voucherHTML(v.id), true)} className="btn btn-s btn-sm" title="Voucher" aria-label="Print voucher"><Ic n="print" c="w-3.5 h-3.5" /></button>{pay && <button onClick={() => printHTML(receiptHTML(pay.id))} className="btn btn-s btn-sm" title="Receipt" aria-label="Print receipt"><Ic n="receipt" c="w-3.5 h-3.5" /></button>}</div></div>; })}{!vs.length && <p className="text-sm text-slate-500">No fee vouchers yet.</p>}</div>
    </>
  );
}
