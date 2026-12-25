'use client';
import { useState } from 'react';
import { Badge, confirmBox, F, Head, Ic, Panel, Seg, Sel, Tbl, useForm } from '@/components/ui';
import { allow } from '@/components/upgrade';
import { activeStudents, attOn, ctxFor, logAct, sendWA, stuFeeState } from '@/lib/core';
import { DB, save, setUI, toast, UI } from '@/lib/store';
import { ago, fill, fmtDate, plural, TODAY, waLink } from '@/lib/util';

const TPL: Record<string, string> = { fee: 'Fee Reminder', absent: 'Absent Alert', fine: 'Fine Notice', result: 'Result', ptm: 'PTM Invite', notice: 'Notice', custom: 'Custom' };
function recips(a: string) {
  if (a === 'STAFF') return DB.teachers.map((t) => ({ to: t.name, phone: t.phone, ctx: { student: '', guardian: t.name, class: '', date: fmtDate(TODAY()), school: DB.school.short, amount: '', month: '', due: '' } as Record<string, string> }));
  return activeStudents().filter((s) => a === 'ALL' || (a === 'DEF' ? stuFeeState(s.id) === 'Overdue' : a === 'ABS' ? attOn(TODAY(), s.id)?.s === 'A' : s.classId === a)).map((s) => ({ to: s.father, phone: s.phone, ctx: ctxFor(s) as Record<string, string> }));
}
function Compose() {
  const f = useForm({ aud: 'ALL', tpl: 'fee', text: DB.templates.fee }), r = recips(f.v.aud), n = r.length;
  function send() {
    if (!allow('bulk')) return;
    if (!n) return toast('No recipients for this audience', 'warn');
    if (!f.s('text')) return toast('Write a message first', 'err');
    confirmBox('Send WhatsApp messages', <>Send this message to <b>{n}</b> {n === 1 ? 'recipient' : 'recipients'}?</>, () => {
      let c = 0;
      for (const x of r) { if (!sendWA(x.to, x.phone, fill(f.s('text'), x.ctx), TPL[f.v.tpl])) break; c++; }
      if (!c) return;
      logAct(`WhatsApp ${TPL[f.v.tpl]} sent to ${c} recipients`, 'chat'); save(); setUI({ msgTab: 'log' }); toast(`Sent to ${plural(c, 'recipient')}`);
    }, 'Send');
  }
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6"><div className="glass-panel p-4 sm:p-5 rounded-2xl border border-slate-800 space-y-3"><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Audience"><Sel {...f.r('aud')} o={[['ALL', 'All guardians'], ['DEF', 'Fee defaulters'], ['ABS', 'Absent today'], ['STAFF', 'Faculty & staff'], ...DB.classes.map((c): [string, string] => [c.id, 'Class: ' + c.name])]} /></F><F l="Template"><Sel value={f.v.tpl} onChange={(e) => f.up({ tpl: e.target.value, text: DB.templates[e.target.value] || '' })} o={[['fee', 'Fee Reminder'], ['absent', 'Absent Alert'], ['ptm', 'PTM Invite'], ['custom', 'Custom message']]} /></F></div>
      <F l="Message (placeholders: {guardian} {student} {class} {amount} {month} {due} {school})"><textarea rows={6} className="inp" {...f.r('text')} /></F><div className="flex flex-wrap gap-2"><button onClick={send} className="btn btn-g"><Ic n="send" /> <span>{`Send to ${plural(n, 'recipient')}`}</span></button><button onClick={() => (n ? window.open(waLink(r[0].phone, fill(f.v.text, r[0].ctx)), '_blank', 'noopener') : toast('No recipients', 'warn'))} className="btn btn-s"><Ic n="ext" /> <span>Open first in WhatsApp</span></button></div></div>
      <Panel><p className="text-xs font-bold text-slate-300 mb-3"><span>Live Preview</span> <span className="text-slate-500 font-normal">· previewing {r[0]?.to || '—'}</span></p><div className="rounded-xl p-4 border border-slate-800 min-h-[200px]" style={{ background: '#0b141a' }}><div data-notr className="max-w-[85%] w-fit ml-auto rounded-lg rounded-tr-none p-3 text-[13px] whitespace-pre-wrap break-words shadow" style={{ background: '#005c4b', color: '#fff' }}>{n ? fill(f.v.text, r[0].ctx) : 'No recipients match this audience.'}</div></div></Panel></div>
  );
}
const Log = () => (
  <>{DB.messages.length > 0 && <div className="flex justify-end"><button onClick={() => confirmBox('Clear message log', 'Delete all logged messages?', () => { DB.messages = []; save(); }, 'Clear', true)} className="btn btn-s btn-sm">Clear log</button></div>}
    <Tbl empty="No messages sent yet" cols={['Time', { l: 'To', m: true }, 'Type', { l: 'Message', f: true }, { l: '', a: true }]} rows={DB.messages.map((m) => ({ k: m.id, c: [<span key="t" className="text-slate-400 whitespace-nowrap">{ago(m.ts)}</span>, <div key="n"><p className="font-bold text-slate-200">{m.to}</p><p className="text-[10px] text-slate-500 whitespace-nowrap">{m.phone}</p></div>, <Badge key="b" c="indigo">{m.type}</Badge>, <p key="m" data-notr className="text-slate-300 max-w-md line-clamp-2" title={m.text}>{m.text}</p>, <a key="a" aria-label="Open in WhatsApp" title="Open in WhatsApp" className="btn btn-g btn-sm" target="_blank" rel="noopener" href={waLink(m.phone, m.text)}><Ic n="ext" c="w-3 h-3" /></a>] }))} /></>
);
function Tpl({ k }: { k: string }) {
  const [t, set] = useState(DB.templates[k] || '');
  return <div className="glass-panel p-4 rounded-2xl border border-slate-800 space-y-2"><div className="flex items-center justify-between"><p className="font-bold text-slate-200 text-sm">{TPL[k]}</p><button disabled={t === DB.templates[k]} onClick={() => { DB.templates[k] = t; save(); toast('Template saved'); }} className="btn btn-i btn-sm">Save</button></div><textarea aria-label={TPL[k]} rows={4} className="inp" value={t} onChange={(e) => set(e.target.value)} /></div>;
}
export function Messages() {
  const tab = UI.msgTab, on = DB.school.whatsappOn;
  return (
    <>
      <Head t="WhatsApp Center" s="Send bulk or individual WhatsApp messages to guardians and staff with live preview."><Badge c={on ? 'emerald' : 'rose'}>{on ? `Gateway ONLINE · ${DB.school.phone}` : 'Gateway OFF'}</Badge></Head>
      <p className="text-xs text-amber-300 flex items-start gap-2 p-3 rounded-xl bg-amber-500/10"><Ic n="alert" /><span>Messages are not sent automatically yet. They are saved in the log. To send one for real, use the green button beside it and it opens in WhatsApp.</span></p>
      <Seg v={tab} on={(msgTab) => setUI({ msgTab })} items={[['compose', 'Compose'], ['log', `Message Log (${DB.messages.length})`], ['templates', 'Templates']]} />
      {tab === 'compose' ? <Compose /> : tab === 'log' ? <Log /> : <><div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">{['fee', 'absent', 'fine', 'result', 'ptm', 'notice'].map((k) => <Tpl key={k} k={k} />)}</div><p className="text-[11px] text-slate-500">Placeholders are replaced automatically per recipient: {'{guardian} {student} {class} {date} {school} {amount} {month} {due} {reason} {exam} {percent} {grade} {position} {title} {body}'}</p></>}
    </>
  );
}
