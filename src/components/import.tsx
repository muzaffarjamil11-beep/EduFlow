'use client';
import { useMemo, useRef, useState } from 'react';
import { clsShort, portalLink } from '@/lib/core';
import { addList, COLUMNS, readList } from '@/lib/importer';
import { fullAccess, LIMITS, used } from '@/lib/plans';
import { closeModal, CLOUD, DB, openModal, toast } from '@/lib/store';
import { csvCell, download, plural, TODAY } from '@/lib/util';
import { roomFor } from './upgrade';
import { Cancel, Check, Ic, Modal, Tbl } from './ui';

const csv = (name: string, rows: (string | number | undefined)[][]) => download(name, '\uFEFF' + rows.map((r) => r.map((x) => csvCell(x ?? '')).join(',')).join('\r\n'), 'text/csv;charset=utf-8');

function Done({ list }: { list: ReturnType<typeof addList> }) {
  const n = list.filter((x) => x.u).length;
  const save = () => { csv(`parent-logins-${TODAY()}.csv`, [['Class', 'Roll No', 'Student', 'Father', 'Phone', 'School code', 'Username', 'Temporary password', 'Sign in at'], ...list.filter((x) => x.u).map(({ s, u }) => [clsShort(s.classId), s.id, s.name, s.father, s.phone, DB.school.code, u!.username, u!.pass, portalLink(DB.school.code)])]); };
  return (
    <Modal t={`${plural(list.length, 'student')} added`} i="check" size="max-w-md" foot={<Cancel>Close</Cancel>}>
      {n > 0 ? <><p className="text-sm text-slate-300">Download the parent logins now. The passwords cannot be shown again later, only reset.</p><button className="btn btn-p w-full" onClick={save}><Ic n="download" /> <span>Download parent logins</span></button>{CLOUD && <p className="text-slate-400">Keep this page open until &quot;Saving...&quot; at the top is gone. {n > 50 && 'With many students this takes a few minutes.'}</p>}</> : <p className="text-sm text-slate-300">You can create parent logins later in Accounts &amp; Access.</p>}
      <p className="text-slate-400">Fee vouchers: Fee Management, then Generate Vouchers.</p>
    </Modal>
  );
}
function Import() {
  const [text, setText] = useState(''), [login, setLogin] = useState(true), file = useRef<HTMLInputElement>(null);
  const { rows, problem } = useMemo(() => (text.trim() ? readList(text) : { rows: [], problem: '' }), [text]);
  const good = rows.filter((r) => !r.error), bad = rows.filter((r) => r.error);
  async function pick(f?: File) {
    if (file.current) file.current.value = '';
    if (!f) return;
    if (/\.xlsx?$/i.test(f.name)) return toast('Open the file in Excel, select the list, copy it and paste it here. Or save it as CSV.', 'warn');
    if (f.size > 2_000_000) return toast('This file is too large', 'err');
    const b = await f.arrayBuffer();
    // Excel saves CSV in the Windows encoding unless "CSV UTF-8" is chosen
    try { setText(new TextDecoder('utf-8', { fatal: true }).decode(b)); } catch { setText(new TextDecoder('windows-1252').decode(b)); }
  }
  function go() {
    if (!fullAccess() && used().students + good.length > LIMITS.students) return toast(`The Standard plan allows ${LIMITS.students} students. You have room for ${Math.max(0, LIMITS.students - used().students)}.`, 'err');
    const l = addList(good, login);
    closeModal(); openModal(<Done list={l} />);
  }
  return (
    <Modal t="Import students" i="upload" size="max-w-3xl" foot={<><Cancel /><button className="btn btn-p" disabled={!good.length} onClick={go}>{good.length ? `Add ${plural(good.length, 'student')}` : 'Add students'}</button></>}>
      <p className="text-sm text-slate-300">In Excel select your list with the heading row, copy it and paste it below. Name, Father, Class and Phone are needed.</p>
      <div className="flex flex-wrap gap-2"><button className="btn btn-s btn-sm" onClick={() => csv('students-example.csv', [COLUMNS, ['Ali Ahmad', 'Muhammad Ahmad', DB.classes[0].id, '0300 1234567', 'M', '05/03/2015', '35202-1234567-1', 'House 12, Street 4', '']])}><Ic n="download" c="w-3.5 h-3.5" /> <span>Example file</span></button><button className="btn btn-s btn-sm" onClick={() => file.current?.click()}><Ic n="upload" c="w-3.5 h-3.5" /> <span>Choose CSV file</span></button><input ref={file} type="file" accept=".csv,.txt,.xls,.xlsx,text/csv" className="hidden" aria-label="Student list file" onChange={(e) => pick(e.target.files?.[0])} /></div>
      <textarea aria-label="Student list" className="inp font-mono !text-xs min-h-32" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Name\tFather\tClass\tPhone'} />
      <p className="text-slate-400">Your classes: <span data-notr>{DB.classes.map((c) => c.id).join(', ')}</span></p>
      {problem && <p role="alert" className="text-rose-400">{problem}</p>}
      {rows.length > 0 && <><p className="text-sm"><b className="text-emerald-300">{good.length} ready</b>{bad.length > 0 && <b className="text-rose-300"> · {bad.length} with a problem, these are left out</b>}</p>
        <div className="max-h-72 overflow-y-auto"><Tbl pad="p-2.5" cols={['Line', { l: 'Student', m: true }, 'Class', 'Phone', 'Status']} rows={[...bad, ...good].slice(0, 100).map((r) => ({ k: String(r.line), c: [r.line, <span key="n" data-notr><b className="text-slate-100">{r.name || '-'}</b> <span className="text-slate-500">{r.father}</span></span>, r.classId ? clsShort(r.classId) : r.cls || '-', r.phone || '-', r.error ? <span key="e" className="text-rose-300">{r.error}</span> : <span key="e" className="text-emerald-300">Ready</span>] }))} /></div>{rows.length > 100 && <p className="text-slate-500">The first 100 lines are shown.</p>}
        <Check checked={login} onChange={(e) => setLogin(e.target.checked)}>Create a parent login for every student</Check></>}
    </Modal>
  );
}
export function openImport() {
  if (!DB.classes.length) return toast('Add classes first', 'warn');
  if (roomFor('students')) openModal(<Import />);
}
