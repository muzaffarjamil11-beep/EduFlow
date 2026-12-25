'use client';
import { openAdvance, openPay, payAll } from '@/components/money';
import { openAssign, openFaculty } from '@/components/people';
import { Badge, Head, Ic, Person, Sel, Stats, Tbl } from '@/components/ui';
import { isAdmin, payCalc } from '@/lib/core';
import { printHTML, slipHTML } from '@/lib/print';
import { DB, setUI, UI } from '@/lib/store';
import { curMonth, lastMonths, monthLabel, pkr, shortDate, sum } from '@/lib/util';

export function Faculty() {
  const m = UI.payMonth || curMonth(), rows = DB.teachers.map((t) => ({ t, c: payCalc(t, m) })), tot = sum(rows, (x) => x.c.net), paid = sum(rows.filter((x) => x.c.paid), (x) => x.c.net);
  return (
    <>
      <Head t="Faculty Directory & Payroll Ledger" s="Track salaries, advances, absence deductions and monthly dispatches."><Sel aria-label="Month" className="!w-32" value={m} onChange={(e) => setUI({ payMonth: e.target.value })} o={lastMonths(3).reverse().map((x) => [x, monthLabel(x)])} />{isAdmin() && <button onClick={() => openFaculty()} className="btn btn-s"><Ic n="plus" /> <span>Add Faculty</span></button>}<button onClick={() => payAll(m)} className="btn btn-p"><Ic n="wallet" /> <span>Pay All Pending</span></button></Head>
      <Stats big cols="grid-cols-2 lg:grid-cols-4" items={[['Faculty Members', DB.teachers.length, 'violet'], ['Payroll Total', pkr(tot), 'indigo'], ['Disbursed', pkr(paid), 'emerald'], ['Remaining', pkr(tot - paid), 'amber']]} />
      <Tbl empty="No teachers yet" cols={[{ l: 'Faculty', m: true }, 'Department', 'Base Salary', 'Advance', 'Absence Ded.', 'Net Payable', 'Rating', 'Status', { l: 'Actions', a: true }]} rows={rows.map(({ t, c }) => ({ k: t.id, c: [<Person key="n" name={t.name} sub={t.phone} />, <div key="d" className="text-slate-400">{t.dept || '—'}<p className="text-[10px] text-slate-500">{t.subjects.join(', ')}</p></div>, <b key="s" className="text-slate-200 whitespace-nowrap">{pkr(t.salary)}</b>, <span key="a" className="text-rose-400">{c.advance ? pkr(c.advance) : '—'}</span>, <span key="x" className="text-amber-400">{c.ded ? <>{pkr(c.ded)} <span className="text-[10px] text-slate-500">({c.absent}d)</span></> : '—'}</span>, <b key="p" className="text-emerald-400 whitespace-nowrap">{pkr(c.net)}</b>, <b key="r" className="text-amber-400 inline-flex items-center gap-1"><Ic n="star" c="w-3 h-3" /> {t.rating}</b>, <Badge key="b" c={c.paid ? 'emerald' : 'amber'}>{c.paid ? `Paid ${shortDate(c.paidOn)}` : 'Unpaid'}</Badge>, <div className="flex flex-wrap md:justify-end gap-1.5 md:min-w-[11.5rem]">{!c.paid && <button onClick={() => openPay(t.id, m)} className="btn btn-g btn-sm">Pay</button>}<button onClick={() => printHTML(slipHTML(t.id, m))} className="btn btn-i btn-sm">Payroll Slip</button>{isAdmin() && <><button onClick={() => openAssign(t)} className="btn btn-s btn-sm">Assign</button><button onClick={() => openAdvance(t.id)} className="btn btn-s btn-sm">Advance</button><button aria-label="Edit faculty" title="Edit faculty" onClick={() => openFaculty(t)} className="btn btn-s btn-sm"><Ic n="edit" c="w-3 h-3" /></button></>}</div>] }))} />
    </>
  );
}
