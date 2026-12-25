'use client';
import { broadcastReminders, openCollectFor, openCollectPicker, openGenVouchers, openJurmana, openPay, payAll, remindStudent } from '@/components/money';
import { openNoticeForm } from '@/components/notice';
import { copy, openEnroll } from '@/components/people';
import { Av, Badge, Bar, Chart, Empty, Events, Ic, Kpi, Panel } from '@/components/ui';
import { activeStudents, attOn, classStudents, clsShort, collectedIn, dayPct, defaulters, expensesIn, isPres, meName, oldestOverdue, payCalc, S, Te, vBal, vFine, vStatus, vTotal } from '@/lib/core';
import { go } from '@/lib/session';
import { backupDue } from '@/lib/sync';
import { DB, setUI } from '@/lib/store';
import { BR } from '@/lib/theme';
import { addDays, ago, curMonth, fmtDate, lastMonths, monthLabel, pd, pkr, sum, TODAY } from '@/lib/util';

export const gotoAtt = (attClass?: string) => { setUI({ attMode: 'student', attDate: TODAY(), ...(attClass ? { attClass } : {}) }); go('attendance'); };
const Quick = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2 max-sm:[&_.btn]:whitespace-normal">{children}</div>;

function StartCard() {
  const steps: [string, boolean, () => void, string][] = [
    ['Your classes are ready', DB.classes.length > 0, () => go('classes'), 'Open classes'],
    ['Set the monthly fee of each class', DB.classes.length > 0 && DB.classes.every((c) => c.fee > 0), () => { setUI({ feeTab: 'structure' }); go('fees'); }, 'Set fees'],
    ['Add your teachers', DB.teachers.length > 0, () => go('teachers'), 'Add teacher'],
    ['Enroll students', DB.students.length > 0, () => go('students'), 'Enroll student'],
    ['Create parent logins', DB.users.some((u) => u.role === 'parent'), () => go('accounts'), 'Open accounts'],
    ['Add your accountant', DB.users.some((u) => u.role === 'accountant'), () => { setUI({ acTab: 'staff' }); go('accounts'); }, 'Add accountant'],
  ];
  const next = steps.findIndex((x) => !x[1]);
  if (next < 0) return null;
  return (
    <div className="glass-panel p-5 rounded-2xl border border-amber-500/30"><h3 className="font-bold text-white text-base mb-1">Getting started</h3><p className="text-sm text-slate-400 mb-4"><span>Follow these steps to set up your school. School code:</span> <button className="font-bold text-white" onClick={() => copy(DB.school.code, 'School code copied')}>{DB.school.code}</button></p>
      <div className="space-y-2">{steps.map((x, i) => <div key={x[0]} className={`flex items-center justify-between gap-3 p-3 rounded-xl ${i === next ? 'bg-slate-800/80 border border-indigo-500/40' : 'bg-slate-900/50 border border-slate-800'}`}><span className={`flex items-center gap-3 text-sm ${x[1] ? 'text-slate-400' : 'text-slate-100 font-semibold'}`}><span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${x[1] ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>{x[1] ? <Ic n="check" c="w-3.5 h-3.5" /> : i + 1}</span><span>{x[0]}</span></span>{!x[1] && <button onClick={x[2]} className={`btn ${i === next ? 'btn-p' : 'btn-s'} btn-sm`}>{x[3]}</button>}</div>)}</div></div>
  );
}

export function Dashboard() {
  const t = TODAY(), cm = curMonth(), act = activeStudents(), att = DB.attendance[t] || {}, marked = act.map((s) => att[s.id]).filter(Boolean), pres = marked.filter(isPres).length;
  const tAt = Object.values(DB.tAttendance[t] || {}), pend = DB.vouchers.filter((v) => S(v.sid)?.status === 'Active' && vStatus(v) !== 'Paid');
  const jur = sum(pend, (v) => sum(v.items.filter((i) => i.kind === 'jurmana'), (i) => i.amt)), defs = defaulters().slice(0, 5);
  const days: string[] = [];
  for (let i = 0; days.length < 7 && i < 25; i++) { const d = addDays(t, -i); if (dayPct(d) !== null) days.unshift(d); }
  const ms = lastMonths(3), inMonth = (m: string) => DB.vouchers.filter((v) => v.month === m), open = DB.inquiries.filter((i) => i.stage !== 'Enrolled').length;
  return (
    <>
      <StartCard />
      {backupDue() && <div className="glass-panel p-4 rounded-2xl border border-amber-500/30 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-300">You have not downloaded a backup on this device for a week.</p><button className="btn btn-a btn-sm" onClick={() => go('settings')}>Open settings</button></div>}
      <div className="glass-panel p-4 sm:p-6 rounded-2xl border border-indigo-500/20 flex flex-col xl:flex-row xl:items-center justify-between gap-4"><div><h2 className="text-xl md:text-2xl font-bold text-white">Assalamu Alaikum, {meName()}</h2><p className="text-xs text-slate-400 mt-1">{fmtDate(t)} · <span>Here is your campus summary for today.</span></p></div>
        <Quick><button onClick={() => gotoAtt()} className="btn btn-p shadow-lg shadow-indigo-600/30"><Ic n="clipcheck" /> <span>Mark Today&apos;s Attendance</span></button><button onClick={openCollectPicker} className="btn btn-g"><Ic n="wallet" /> <span>Collect Fee</span></button><button onClick={() => openJurmana()} className="btn btn-s !text-amber-400"><Ic n="alert" /> <span>Add Jurmana (Fine)</span></button><button onClick={() => openEnroll()} className="btn btn-s"><Ic n="userplus" /> <span>Enroll Student</span></button></Quick></div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Kpi l="Total Enrolled Students" v={act.length} s={<span className="text-emerald-400">{`${open} open admission inquiries`}</span>} i="grad" c="indigo" on={() => go('students')} />
        <Kpi l="Active Faculty & Staff" v={DB.teachers.length} s={tAt.length ? `${tAt.filter(isPres).length} of ${tAt.length} present today` : 'Attendance not marked'} i="brief" c="violet" on={() => go('teachers')} />
        <Kpi l="Fee Collected (This Month)" v={pkr(collectedIn(cm))} s={<span className="text-amber-400">{`${pend.length} vouchers pending · ${pkr(sum(pend, vBal))}`}</span>} i="wallet" c="emerald" on={() => go('fees')} />
        <Kpi l="Today's Student Presence" v={marked.length ? `${((pres / marked.length) * 100).toFixed(1)}%` : 'Not marked'} s={marked.length ? `${pres} Present | ${marked.length - pres} Absent/Leave` : 'Mark attendance to see live numbers'} i="check" c="sky" on={() => go('attendance')} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
        <Panel t="Daily Attendance Trend" c="lg:col-span-2" right={<span className="text-xs text-slate-400 bg-slate-900 px-3 py-1 rounded-lg border border-slate-800">Last 7 school days</span>}>{days.length ? <Chart alt="Attendance percentage by day" type="line" c="h-64" legend={false} min={Math.min(70, ...days.map((d) => Math.floor(dayPct(d)! / 10) * 10))} max={100} labels={days.map((d) => `${pd(d).toLocaleDateString('en-US', { weekday: 'short' })} ${+d.slice(8)}`)} series={[{ label: 'Attendance %', data: days.map(dayPct), color: BR.p, fill: BR.pa }]} /> : <Empty>Attendance not marked</Empty>}</Panel>
        <Panel t="Today's Attendance by Class"><div className="space-y-3 max-h-72 overflow-y-auto pr-1">{DB.classes.map((c) => { const rec = classStudents(c.id).map((s) => attOn(t, s.id)).filter(Boolean), p = rec.length ? Math.round((rec.filter(isPres).length / rec.length) * 100) : 0; return <div key={c.id} className="flex items-center justify-between gap-2 text-xs"><div className="min-w-0"><p className="font-semibold text-slate-200 truncate">{c.name}</p><p className="text-slate-500">{Te(c.teacher)?.name}</p></div>{DB.attSub[t + '|' + c.id] ? <Badge c="emerald">{`Marked · ${p}%`}</Badge> : <button onClick={() => gotoAtt(c.id)} className="btn btn-a btn-sm">Pending · Mark</button>}</div>; })}</div></Panel>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
        <Panel t="Billed vs Collected (PKR)" c="lg:col-span-2"><Chart alt="Fees billed and collected in the last three months" type="bar" labels={ms.map(monthLabel)} series={[{ label: 'Billed', color: BR.p, data: ms.map((m) => sum(inMonth(m), vTotal)) }, { label: 'Collected', color: '#10b981', data: ms.map((m) => sum(inMonth(m), (v) => v.paid)) }]} /></Panel>
        <Panel t={`Fee Recovery by Class (${monthLabel(cm)})`}><div className="space-y-4 max-h-60 overflow-y-auto pr-1">{DB.classes.map((c, i) => { const vs = inMonth(cm).filter((v) => S(v.sid)?.classId === c.id), b = sum(vs, vTotal), pc = b ? Math.round((sum(vs, (v) => v.paid) / b) * 100) : 0; return <div key={c.id}><div className="flex justify-between text-xs mb-1"><span className="text-slate-400">{c.name}</span><b className="text-slate-200">{pc}%</b></div><Bar p={pc} c={['bg-emerald-500', 'bg-indigo-500', 'bg-violet-500', 'bg-sky-500'][i % 4]} /></div>; })}</div>
          <div className="mt-5 pt-4 border-t border-slate-800 space-y-2 text-xs"><div className="flex justify-between gap-2"><span className="text-slate-400">Late fines accrued (PKR {DB.school.finePerDay}/day):</span><b className="text-rose-400">{pkr(sum(pend, vFine))}</b></div><div className="flex justify-between gap-2"><span className="text-slate-400">Pending Jurmana (disciplinary):</span><b className="text-amber-400">{pkr(jur)}</b></div><button onClick={broadcastReminders} className="btn btn-g w-full mt-2 !whitespace-normal"><Ic n="chat" /> <span>Broadcast Reminders to All Unpaid</span></button></div></Panel>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
        <Panel t="Top Overdue Accounts" c="lg:col-span-2" right={<button onClick={() => { setUI({ feeTab: 'defaulters' }); go('fees'); }} className="text-xs text-indigo-400 font-semibold">View all →</button>}><Overdue list={defs} /></Panel>
        <div className="space-y-5 md:space-y-6"><Panel t="Upcoming Events"><Events n={4} /></Panel><Panel t="Recent Activity"><div className="space-y-3">{DB.activity.slice(0, 5).map((a, i) => <div key={i} className="flex gap-3 text-xs"><span className="text-indigo-400 mt-0.5"><Ic n={a.icon} /></span><div><p className="text-slate-300">{a.text}</p><p className="text-[10px] text-slate-500">{ago(a.ts)}</p></div></div>)}{!DB.activity.length && <Empty>No activity yet</Empty>}</div></Panel></div>
      </div>
    </>
  );
}

function Overdue({ list }: { list: ReturnType<typeof defaulters> }) {
  if (!list.length) return <Empty>No overdue accounts.</Empty>;
  return <div className="divide-y divide-slate-800/60">{list.map((x) => <div key={x.s.id} className="flex flex-wrap sm:flex-nowrap items-center justify-between py-2.5 text-xs gap-2"><div className="flex items-center gap-3 min-w-0"><Av name={x.s.name} /><div className="min-w-0"><p className="font-bold text-slate-200 truncate">{x.s.name}</p><p className="text-slate-500">Roll {x.s.id} · {clsShort(x.s.classId)} · {oldestOverdue(x.s.id)} days overdue</p></div></div><div className="flex items-center gap-2 shrink-0 ml-auto"><b className="text-rose-400">{pkr(x.bal)}</b><button aria-label="WhatsApp reminder" title="WhatsApp reminder" onClick={() => remindStudent(x.s.id)} className="btn btn-g btn-sm"><Ic n="chat" c="w-3 h-3" /></button><button onClick={() => openCollectFor(x.s.id)} className="btn btn-i btn-sm">Collect</button></div></div>)}</div>;
}

export function FinanceDashboard() {
  const cm = curMonth(), rows = DB.teachers.map((x) => ({ t: x, c: payCalc(x, cm) })), paid = sum(rows.filter((x) => x.c.paid), (x) => x.c.net), pend = DB.vouchers.filter((v) => S(v.sid)?.status === 'Active' && vStatus(v) !== 'Paid');
  const ms = lastMonths(3), inMonth = (m: string) => DB.vouchers.filter((v) => v.month === m), tab = (feeTab: string) => { setUI({ feeTab }); go('fees'); };
  return (
    <>
      <div className="glass-panel p-4 sm:p-6 rounded-2xl border border-indigo-500/20 flex flex-col xl:flex-row xl:items-center justify-between gap-4"><div><h2 className="text-xl md:text-2xl font-bold text-white">Assalamu Alaikum, {meName()}</h2><p className="text-xs text-slate-400 mt-1">{fmtDate(TODAY())} · <span>Student fees, teacher salaries and school events.</span></p></div>
        <Quick><button onClick={openCollectPicker} className="btn btn-g"><Ic n="wallet" /> <span>Collect fee</span></button><button onClick={openGenVouchers} className="btn btn-s"><Ic n="file" /> <span>Generate vouchers</span></button><button onClick={() => payAll(cm)} className="btn btn-s"><Ic n="brief" /> <span>Pay all salaries</span></button><button onClick={openNoticeForm} className="btn btn-p"><Ic n="plus" /> <span>Add event</span></button></Quick></div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4"><Kpi l="Fees collected" v={pkr(collectedIn(cm))} s={monthLabel(cm)} i="wallet" c="emerald" on={() => tab('receipts')} /><Kpi l="Fees pending" v={pkr(sum(pend, vBal))} s={`${pend.length} vouchers unpaid`} i="alert" c="amber" on={() => tab('vouchers')} /><Kpi l="Salaries paid" v={pkr(paid)} s={`of ${pkr(sum(rows, (x) => x.c.net))} payable`} i="brief" c="violet" on={() => go('teachers')} /><Kpi l="Expenses" v={pkr(expensesIn(cm))} s={monthLabel(cm)} i="receipt" c="rose" on={() => tab('expenses')} /></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6"><Panel t="Billed vs collected (PKR)" c="lg:col-span-2"><Chart alt="Fees billed and collected in the last three months" type="bar" labels={ms.map(monthLabel)} series={[{ label: 'Billed', color: BR.p, data: ms.map((m) => sum(inMonth(m), vTotal)) }, { label: 'Collected', color: '#F5B83D', data: ms.map((m) => sum(inMonth(m), (v) => v.paid)) }]} /></Panel><Panel t="Upcoming events"><Events n={4} /><button onClick={() => go('notices')} className="btn btn-s w-full mt-4">Manage events</button></Panel></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6">
        <Panel t={`Teacher salaries · ${monthLabel(cm)}`}><div className="divide-y divide-slate-800/60 max-h-96 overflow-y-auto">{rows.map(({ t: x, c }) => <div key={x.id} className="flex items-center justify-between py-2.5 text-xs gap-2"><div className="flex items-center gap-3 min-w-0"><Av name={x.name} /><div className="min-w-0"><p className="font-bold text-slate-200 truncate">{x.name}</p><p className="text-slate-500">{pkr(c.net)}{c.ded > 0 && ` · ${pkr(c.ded)} absence cut`}</p></div></div><div className="flex items-center gap-2 shrink-0">{c.paid ? <Badge c="emerald">Paid</Badge> : <><Badge c="amber">Unpaid</Badge><button className="btn btn-g btn-sm" onClick={() => openPay(x.id, cm)}>Pay</button></>}</div></div>)}</div></Panel>
        <Panel t="Top overdue fee accounts"><Overdue list={defaulters().slice(0, 5)} /></Panel></div>
    </>
  );
}
