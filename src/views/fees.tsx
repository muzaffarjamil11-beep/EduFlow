'use client';
import { noticeOverdue, openCollect, openCollectFor, openFineEngine, openGenVouchers, remindStudent } from '@/components/money';
import { Badge, Chart, clsOpts, confirmBox, F, Head, Ic, In, Panel, Search, Seg, Sel, Stats, Tbl, useForm } from '@/components/ui';
import { clsShort, collectedIn, defaulters, expensesIn, logAct, payrollPaidIn, S, ST_COL, vBal, vFine, Vo, vStatus, vTotal } from '@/lib/core';
import { printHTML, receiptHTML, voucherHTML } from '@/lib/print';
import { DB, nextId, save, setUI, toast, UI } from '@/lib/store';
import { curMonth, fmtDate, lastMonths, monthKey, monthLabel, pkr, sum, TODAY } from '@/lib/util';

/** Number box that saves when the user leaves it. */
const NumBox = ({ l, v, max, on }: { l: string; v: number; max?: number; on: (n: number) => void }) => <label className="flex items-center justify-between gap-3 text-xs"><span className="text-slate-300">{l}</span><In key={v} type="number" min="0" max={max} defaultValue={v} onBlur={(e) => { const n = Math.min(max ?? Infinity, Math.max(0, +e.target.value || 0)); e.target.value = String(n); if (n !== v) on(n); }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="!w-28 sm:!w-32 text-right shrink-0" /></label>;

function Vouchers() {
  const f = UI.fee, up = (p: Partial<typeof f>) => setUI({ fee: { ...f, ...p } }), m = f.month || curMonth(), q = f.q.toLowerCase().trim();
  const list = DB.vouchers.filter((v) => { const s = S(v.sid); return s?.status === 'Active' && (m === 'ALL' || v.month === m) && (f.cls === 'ALL' || s.classId === f.cls) && (f.status === 'ALL' || vStatus(v) === f.status) && (!q || s.name.toLowerCase().includes(q) || s.id.includes(q) || v.id.toLowerCase().includes(q)); }).sort((a, b) => b.month.localeCompare(a.month) || a.sid.localeCompare(b.sid));
  const months = [...new Set([curMonth(), ...DB.vouchers.map((v) => v.month)])].sort().reverse();
  const printAll = () => { if (!list.length) return toast('No vouchers to print', 'warn'); const go = () => printHTML(list.map((v) => voucherHTML(v.id)).join(''), true); if (list.length > 60) confirmBox('Print vouchers', `Print ${list.length} vouchers? Each one uses a full page.`, go, 'Print'); else go(); };
  return (
    <>
      <div className="glass-panel p-3 sm:p-4 rounded-2xl grid grid-cols-2 xl:flex gap-3 items-center"><div className="col-span-2 xl:flex-1"><Search v={f.q} on={(x) => up({ q: x })} ph="Student, roll no or voucher #" /></div><Sel aria-label="Month" className="xl:!w-36" value={m} onChange={(e) => up({ month: e.target.value })} o={[['ALL', 'All Months'], ...months.map((x): [string, string] => [x, monthLabel(x)])]} /><Sel aria-label="Class" className="xl:!w-48" value={f.cls} onChange={(e) => up({ cls: e.target.value })} o={clsOpts(true)} /><Sel aria-label="Status" className="xl:!w-36" value={f.status} onChange={(e) => up({ status: e.target.value })} o={[['ALL', 'All Statuses'], 'Paid', 'Unpaid', 'Overdue', 'Partial']} /><button onClick={printAll} className="btn btn-s"><Ic n="print" /> <span>Print All</span></button></div>
      <Stats big cols="grid-cols-2 md:grid-cols-3 lg:grid-cols-5" items={[['Total Billed', pkr(sum(list, vTotal)), 'indigo'], ['Collected', pkr(sum(list, (v) => v.paid)), 'emerald'], ['Pending', pkr(sum(list, vBal)), 'amber'], ['Late Fines', pkr(sum(list, vFine)), 'rose'], ['Vouchers', list.length, 'white']]} />
      <Tbl key={m + f.cls + f.status + q} empty='No vouchers match. Try "Generate Vouchers".' cols={[{ l: 'Voucher', c: 'font-mono text-slate-400' }, { l: 'Student', m: true }, 'Month', 'Total', 'Paid', 'Balance', 'Status', { l: 'Actions', a: true }]} rows={list.map((v) => { const s = S(v.sid)!, st = vStatus(v), b = vBal(v), fine = vFine(v); return { k: v.id, c: [v.id, <div key="s"><p className="font-bold text-slate-200">{s.name}</p><p className="text-[10px] text-slate-500">Roll {s.id} · {clsShort(s.classId)}</p></div>, <div key="m" className="text-slate-300">{monthLabel(v.month)}<p className="text-[10px] text-slate-500">Due {fmtDate(v.due)}</p></div>, <div key="t" className="font-bold text-slate-200">{pkr(vTotal(v))}{fine > 0 && <p className="text-[10px] text-rose-400 font-normal">incl. {pkr(fine)} fine</p>}</div>, <span key="p" className="text-emerald-400">{v.paid ? pkr(v.paid) : '—'}</span>, <b key="b" className={b ? 'text-rose-400' : 'text-slate-500'}>{b ? pkr(b) : '—'}</b>, <Badge key="x" c={ST_COL[st]}>{st}</Badge>, <>{st !== 'Paid' && <><button onClick={() => openCollect(v.id)} className="btn btn-g btn-sm">Collect</button><button onClick={() => remindStudent(v.sid)} className="btn btn-s btn-sm" title="WhatsApp reminder" aria-label="WhatsApp reminder"><Ic n="chat" c="w-3 h-3" /></button></>}<button onClick={() => printHTML(voucherHTML(v.id), true)} className="btn btn-s btn-sm" title="Print voucher" aria-label="Print voucher"><Ic n="print" c="w-3 h-3" /></button></>] }; })} />
    </>
  );
}
function Receipts() {
  const from = UI.rcpt.from || curMonth() + '-01', to = UI.rcpt.to || TODAY(), list = DB.payments.filter((p) => p.date >= from && p.date <= to && S(p.sid)).sort((a, b) => b.date.localeCompare(a.date) || b.receipt.localeCompare(a.receipt, undefined, { numeric: true }));
  const by: Record<string, number> = {};
  list.forEach((p) => { by[p.method] = (by[p.method] || 0) + p.amt; });
  return (
    <>
      <div className="glass-panel p-3 sm:p-4 rounded-2xl flex flex-wrap items-end gap-3"><F l="From" c="flex-1 sm:flex-none"><In type="date" value={from} max={to} onChange={(e) => setUI({ rcpt: { from: e.target.value, to } })} /></F><F l="To" c="flex-1 sm:flex-none"><In type="date" value={to} min={from} onChange={(e) => setUI({ rcpt: { from, to: e.target.value } })} /></F><div className="lg:ml-auto flex flex-wrap gap-2 text-xs">{Object.entries(by).map(([k, v]) => <div key={k} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800"><span className="text-slate-400">{k}</span> <b className="text-emerald-300">{pkr(v)}</b></div>)}<div className="px-3 py-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30"><span className="text-indigo-200">Total</span> <b className="text-white">{pkr(sum(list, (p) => p.amt))}</b> <span className="text-slate-400">({list.length})</span></div></div></div>
      <Tbl key={from + to} empty="No receipts in this range" cols={[{ l: 'Receipt', c: 'font-mono text-slate-400' }, 'Date', { l: 'Student', m: true }, 'Voucher', 'Method', 'Amount', { l: '', a: true }]} rows={list.map((p) => { const s = S(p.sid)!, v = Vo(p.vid); return { k: p.id, c: [p.receipt, fmtDate(p.date), <span key="s"><b className="text-slate-200">{s.name}</b> <span className="text-slate-500">· {clsShort(s.classId)}</span></span>, <span key="v" className="text-slate-400">{v ? monthLabel(v.month) : '—'}</span>, <Badge key="m" c="sky">{p.method}</Badge>, <b key="a" className="text-emerald-300">{pkr(p.amt)}</b>, <button key="p" aria-label="Print receipt" title="Print receipt" className="btn btn-s btn-sm" onClick={() => printHTML(receiptHTML(p.id))}><Ic n="print" c="w-3 h-3" /></button>] }; })} />
    </>
  );
}
function Defaulters() {
  const rows = defaulters();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 glass-panel p-4 rounded-2xl"><p className="text-xs text-slate-300"><b className="text-rose-300">{rows.length}</b> <span>students with overdue fees · total</span> <b className="text-amber-300">{pkr(sum(rows, (x) => x.bal))}</b></p><button onClick={noticeOverdue} className="btn btn-g"><Ic n="chat" /> <span>Remind All</span></button></div>
      <Tbl empty="No defaulters. Alhamdulillah!" cols={[{ l: 'Roll', c: 'font-mono text-slate-400' }, { l: 'Student', m: true }, 'Class', { l: 'Months Pending', f: true }, 'Oldest Overdue', 'Outstanding', { l: 'Actions', a: true }]} rows={rows.map((x) => ({ k: x.s.id, c: [x.s.id, <div key="s"><p className="font-bold text-slate-200">{x.s.name}</p><p className="text-[10px] text-slate-500">{x.s.father} · {x.s.phone}</p></div>, <span key="c" className="text-slate-400">{clsShort(x.s.classId)}</span>, <div key="m" className="flex flex-wrap gap-1">{x.vs.map((v) => <Badge key={v.id} c="amber">{monthLabel(v.month)}</Badge>)}</div>, <b key="d" className="text-rose-300">{x.days} days</b>, <b key="o" className="text-rose-400">{pkr(x.bal)}</b>, <><button className="btn btn-g btn-sm" onClick={() => remindStudent(x.s.id)}><Ic n="chat" c="w-3 h-3" /> Remind</button><a aria-label="Call guardian" className="btn btn-s btn-sm" href={`tel:${x.s.phone.replace(/\s/g, '')}`}><Ic n="phone" c="w-3 h-3" /></a><button className="btn btn-i btn-sm" onClick={() => openCollectFor(x.s.id)}>Collect</button></>] }))} />
    </>
  );
}
function Structure() {
  const sc = DB.school, set = (o: any, k: string, msg: string) => (n: number) => { o[k] = n; save(); toast(msg); };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6">
      <Panel t="Monthly Tuition by Class"><div className="space-y-3">{DB.classes.map((c) => <NumBox key={c.id} l={c.name} v={c.fee} on={set(c, 'fee', `Tuition updated for ${clsShort(c.id)}`)} />)}<p className="text-[11px] text-slate-500">Changes apply to vouchers generated from now on.</p></div></Panel>
      <div className="space-y-5 md:space-y-6"><Panel t="Other Fee Heads (PKR)"><div className="space-y-3">{[['admission', 'Admission Fee'], ['annual', 'Annual Charges'], ['exam', 'Exam Fee (per term)'], ['transport', 'Transport (monthly)']].map(([k, l]) => <NumBox key={k} l={l} v={DB.feeHeads[k]} on={set(DB.feeHeads, k, 'Updated')} />)}</div></Panel><Panel t="Late Fee Rules"><div className="space-y-3"><NumBox l="Fine per day (PKR)" v={sc.finePerDay} on={set(sc, 'finePerDay', 'Rule updated')} /><NumBox l="Due day of month" v={sc.dueDay} max={28} on={set(sc, 'dueDay', 'Rule updated')} /><NumBox l="Max fine per voucher (0 = no limit)" v={sc.fineCap} on={set(sc, 'fineCap', 'Rule updated')} /></div></Panel></div>
    </div>
  );
}
function Expenses() {
  const m = UI.expMonth || curMonth(), ex = DB.expenses.filter((e) => e.date.startsWith(m)).sort((a, b) => b.date.localeCompare(a.date)), inc = collectedIn(m), pay = payrollPaidIn(m), oth = expensesIn(m), net = inc - pay - oth, ms = lastMonths(3);
  const months = [...new Set([...DB.expenses.map((e) => monthKey(e.date)), curMonth()])].sort().reverse(), f = useForm({ date: TODAY(), cat: 'Utilities', title: '', amt: '' });
  function add() {
    const t = f.s('title'), a = f.n('amt');
    if (!t || a <= 0) return toast('Enter description and amount', 'err');
    DB.expenses.push({ id: 'E-' + nextId('E'), date: f.v.date || TODAY(), cat: f.v.cat, title: t, amt: a }); logAct(`Expense recorded: ${t} (${pkr(a)})`, 'wallet'); save(); f.up({ title: '', amt: '' }); toast('Expense recorded');
  }
  return (
    <>
      <div className="glass-panel p-3 sm:p-4 rounded-2xl"><label className="flex items-center gap-3 text-xs text-slate-400"><span>Month</span><Sel className="!w-40" value={m} onChange={(e) => setUI({ expMonth: e.target.value })} o={months.map((x) => [x, monthLabel(x)])} /></label></div>
      <Stats big cols="grid-cols-2 lg:grid-cols-4" items={[['Fee Income', pkr(inc), 'emerald'], ['Payroll Paid', pkr(pay), 'violet'], ['Other Expenses', pkr(oth), 'amber'], ['Net Balance', pkr(net), net >= 0 ? 'sky' : 'rose']]} />
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 md:gap-6"><Panel t="Income vs Spending" c="h-fit"><Chart alt="Income and spending in the last three months" type="bar" c="h-56" labels={ms.map(monthLabel)} series={[{ label: 'Income', color: '#10b981', data: ms.map(collectedIn) }, { label: 'Spending', color: '#f59e0b', data: ms.map((x) => expensesIn(x) + payrollPaidIn(x)) }]} /></Panel>
        <div className="xl:col-span-2 space-y-4 min-w-0"><form className="glass-panel p-4 rounded-2xl border border-slate-800 grid grid-cols-2 md:grid-cols-5 gap-2 items-end" onSubmit={(e) => { e.preventDefault(); add(); }}><F l="Date"><In type="date" max={TODAY()} {...f.r('date')} /></F><F l="Category"><Sel {...f.r('cat')} o={['Utilities', 'Stationery', 'Maintenance', 'Events', 'Marketing', 'Other']} /></F><F l="Description" c="col-span-2 md:col-span-1"><In {...f.r('title')} /></F><F l="Amount"><In type="number" min="1" {...f.r('amt')} /></F><button className="btn btn-p"><Ic n="plus" /> <span>Add</span></button></form>
          <Tbl empty="No expenses this month" cols={['Date', 'Category', { l: 'Description', m: true, c: 'text-slate-200' }, 'Amount', { l: '', a: true }]} rows={ex.map((e) => ({ k: e.id, c: [fmtDate(e.date), <Badge key="c" c="indigo">{e.cat}</Badge>, e.title, <b key="a" className="text-amber-300">{pkr(e.amt)}</b>, <button key="d" aria-label="Delete expense" title="Delete expense" onClick={() => confirmBox('Delete expense', <>Remove <b>{e.title}</b> ({pkr(e.amt)})?</>, () => { DB.expenses = DB.expenses.filter((x) => x !== e); save(); toast('Expense removed'); }, 'Delete', true)} className="btn btn-s btn-sm"><Ic n="trash" c="w-3.5 h-3.5" /></button>] }))} /></div></div>
    </>
  );
}
export function Fees() {
  const Tab = { vouchers: Vouchers, receipts: Receipts, defaulters: Defaulters, structure: Structure, expenses: Expenses }[UI.feeTab] || Vouchers;
  return (
    <>
      <Head t="Fee Management" s="Vouchers, collection, receipts, defaulters, fee structure and school expenses."><button onClick={openFineEngine} className="btn btn-a"><Ic n="alert" /> <span>PKR {DB.school.finePerDay}/Day Auto-Fine Engine</span></button><button onClick={openGenVouchers} className="btn btn-p"><Ic n="plus" /> <span>Generate Vouchers</span></button></Head>
      <Seg v={UI.feeTab} on={(feeTab) => setUI({ feeTab })} items={[['vouchers', 'Vouchers & Collection'], ['receipts', 'Receipts / Day Book'], ['defaulters', 'Defaulters'], ['structure', 'Fee Structure'], ['expenses', 'Expenses & Accounts']]} />
      <Tab />
    </>
  );
}
