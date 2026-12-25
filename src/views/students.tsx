'use client';
import { openImport } from '@/components/import';
import { openCollectFor } from '@/components/money';
import { openEnroll, openProfile } from '@/components/people';
import { Badge, clsOpts, Head, Ic, Person, Search, Sel, Tbl } from '@/components/ui';
import { activeStudents, attCol, Cl, clsName, clsShort, isAdmin, role, ST_COL, stuAttPct, stuFeeState, stuOutstanding } from '@/lib/core';
import { printCards } from '@/lib/print';
import { DB, setUI, toast, UI } from '@/lib/store';
import { csvCell, download, pkr, plural, TODAY, waLink } from '@/lib/util';

function exportCSV() {
  const rows = [['Roll', 'Name', 'Father', 'Class', 'Phone', 'B-Form', 'DOB', 'Address', 'Monthly Fee', 'Outstanding'], ...activeStudents().map((s) => [s.id, s.name, s.father, clsName(s.classId), s.phone, s.bform, s.dob, s.address, Cl(s.classId)?.fee, Math.round(stuOutstanding(s.id))])];
  download(`students-${TODAY()}.csv`, '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8'); toast('Student list exported');
}
export function Students() {
  const f = UI.stu, up = (p: Partial<typeof f>) => setUI({ stu: { ...f, ...p } }), q = f.q.toLowerCase().trim(), qd = q.replace(/\s/g, ''), acc = role() === 'accountant';
  const list = activeStudents().filter((s) => (f.cls === 'ALL' || s.classId === f.cls) && (f.fee === 'ALL' || stuFeeState(s.id) === f.fee) && (!q || s.name.toLowerCase().includes(q) || s.id.includes(q) || s.father.toLowerCase().includes(q) || s.phone.replace(/\s/g, '').includes(qd)));
  return (
    <>
      <Head t="Student Directory & Fee Ledgers" s="Search, filter, open profiles, enroll new students and manage guardians."><button onClick={exportCSV} className="btn btn-s"><Ic n="download" /> <span>Export CSV</span></button>{isAdmin() && <button onClick={openImport} className="btn btn-s"><Ic n="upload" /> <span>Import list</span></button>}{isAdmin() && <button onClick={() => { if (!list.length) return toast('No students yet', 'warn'); if (list.length > 100) return toast('Choose a class first, then print its cards', 'warn'); toast('Preparing cards...'); void printCards(list.map((s) => s.id)); }} className="btn btn-s"><Ic n="idcard" /> <span>Print ID cards</span></button>}{isAdmin() && <button onClick={() => openEnroll()} className="btn btn-p"><Ic n="plus" /> <span>Enroll New Student</span></button>}</Head>
      <div className="glass-panel p-3 sm:p-4 rounded-2xl grid sm:grid-cols-2 lg:flex gap-3 items-center"><div className="sm:col-span-2 lg:flex-1"><Search v={f.q} on={(x) => up({ q: x })} ph="Name, roll no, guardian, phone..." /></div><Sel aria-label="Class" className="lg:!w-56" value={f.cls} onChange={(e) => up({ cls: e.target.value })} o={clsOpts(true)} /><Sel aria-label="Fee Status" className="lg:!w-52" value={f.fee} onChange={(e) => up({ fee: e.target.value })} o={[['ALL', 'All Fee Statuses'], 'Paid', 'Unpaid', ['Partial', 'Partly paid'], ['Overdue', 'Overdue (fine active)']]} /><span aria-live="polite" className="text-xs text-slate-400 whitespace-nowrap">{plural(list.length, 'student')}</span></div>
      <Tbl key={f.cls + f.fee + q} empty={DB.students.length ? 'No students match your filters' : 'No students yet'} cols={[{ l: 'Roll No', c: 'font-mono text-slate-400' }, { l: 'Student', m: true }, 'Class', { l: 'Guardian Phone', c: 'whitespace-nowrap' }, ...(acc ? [] : ['Att. 30d']), 'Outstanding', 'Fee Status', { l: 'Actions', a: true }]} rows={list.map((s) => { const o = stuOutstanding(s.id), st = stuFeeState(s.id), p = stuAttPct(s.id); return { k: s.id, c: [s.id, <Person key="n" name={s.name} sub={`${s.gender === 'M' ? 'S/o' : 'D/o'} ${s.father}`} />, <span key="c" className="text-slate-400">{clsShort(s.classId)}</span>, <span key="p" className="text-slate-400">{s.phone}</span>, ...(acc ? [] : [<b key="a" className={attCol(p)}>{p === null ? '—' : p + '%'}</b>]), <b key="o" className={o > 0 ? 'text-rose-400' : 'text-slate-500'}>{o > 0 ? pkr(o) : '—'}</b>, <Badge key="s" c={ST_COL[st]}>{st}</Badge>, <><button onClick={() => openProfile(s.id)} className="btn btn-i btn-sm">Profile</button>{st !== 'Paid' && <button onClick={() => openCollectFor(s.id)} className="btn btn-g btn-sm">Collect</button>}<a aria-label="Open WhatsApp" href={waLink(s.phone, `Assalamu Alaikum ${s.father},`)} target="_blank" rel="noopener" className="btn btn-s btn-sm"><Ic n="chat" c="w-3 h-3" /></a></>] }; })} />
    </>
  );
}
