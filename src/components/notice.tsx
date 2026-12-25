'use client';
import { activeStudents, logAct, NTC, sendWA } from '@/lib/core';
import { fullAccess } from '@/lib/plans';
import { closeModal, DB, nextId, openModal, save, toast } from '@/lib/store';
import type { Notice } from '@/lib/types';
import { addDays, fill, fmtDate, TODAY } from '@/lib/util';
import { allow } from './upgrade';
import { Cancel, Check, confirmBox, F, In, Modal, Sel, useForm } from './ui';

/** One message per family, even with two children in the school. */
function people(a: string) {
  if (a === 'STAFF') return DB.teachers.map((t) => ({ to: t.name, phone: t.phone }));
  const m = new Map<string, { to: string; phone: string }>();
  activeStudents().filter((s) => a === 'ALL' || s.classId === a).forEach((s) => { if (!m.has(s.phone)) m.set(s.phone, { to: s.father, phone: s.phone }); });
  return [...m.values()];
}
function broadcast(n: Notice) {
  let c = 0;
  for (const r of people(n.audience)) { if (!sendWA(r.to, r.phone, fill(DB.templates.notice, { title: n.title, body: n.body, date: fmtDate(n.date), school: DB.school.short }), 'Notice')) break; c++; }
  return c;
}
export const askBroadcast = (n: Notice) => allow('bulk') && confirmBox('Broadcast on WhatsApp', <>Send <b>{n.title}</b> to <b>{people(n.audience).length}</b> contacts?</>, () => { const c = broadcast(n); if (!c) return; logAct(`Notice broadcast to ${c} contacts: ${n.title}`, 'chat'); save(); toast(`Broadcast sent to ${c} contacts`); }, 'Send');

function NoticeForm({ n }: { n?: Notice }) {
  const f = useForm({ type: n?.type || 'Exam', date: n?.date || addDays(TODAY(), 7), title: n?.title || '', body: n?.body || '', audience: n?.audience || 'ALL', wa: !n && fullAccess() });
  function submit() {
    if (!f.s('title')) return toast('Title is required', 'err');
    const d = { type: f.v.type, title: f.s('title'), body: f.s('body'), date: f.v.date || TODAY(), audience: f.v.audience };
    const x: Notice = n ? Object.assign(n, d) : { id: 'N-' + nextId('N'), ...d };
    if (!n) DB.notices.push(x);
    const c = f.v.wa ? broadcast(x) : 0;
    logAct(`Notice ${n ? 'updated' : 'published'}: ${x.title}`, 'cal'); save(); closeModal(); toast(`Announcement ${n ? 'updated' : 'published'}${c ? ` · WhatsApp sent to ${c} contacts` : ''}`);
  }
  return (
    <Modal t={n ? 'Edit Announcement' : 'New Announcement'} i="cal" foot={<><Cancel /><button form="nf" className="btn btn-p">{n ? 'Save Changes' : 'Publish'}</button></>}>
      <form id="nf" className="space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}><div className="grid grid-cols-2 gap-3"><F l="Type"><Sel {...f.r('type')} o={Object.keys(NTC)} /></F><F l="Date"><In type="date" {...f.r('date')} /></F></div><F l="Title"><In {...f.r('title')} /></F><F l="Details"><textarea rows={3} className="inp" {...f.r('body')} /></F><F l="Audience"><Sel {...f.r('audience')} o={[['ALL', 'Everyone (all guardians)'], ['STAFF', 'Faculty only'], ...DB.classes.map((c): [string, string] => [c.id, c.name])]} /></F><Check box={false} checked={f.v.wa} onChange={(e) => f.up({ wa: e.target.checked && (fullAccess() || (toast('Bulk WhatsApp is part of the Premium plan.', 'warn'), false)) })}>Also broadcast on WhatsApp</Check></form>
    </Modal>
  );
}
export const openNoticeForm = () => openModal(<NoticeForm />);
export const editNotice = (n: Notice) => openModal(<NoticeForm n={n} />);
