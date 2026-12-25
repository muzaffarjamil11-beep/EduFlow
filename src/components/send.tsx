'use client';
import { logMsg } from '@/lib/core';
import { DB, openModal, save, useStore } from '@/lib/store';
import { smsLink, waLink } from '@/lib/util';
import { Badge, Cancel, Ic, Modal } from './ui';

export interface Outgoing { to: string; phone: string; text: string; type: string; about?: string; sent?: string; onSent?: () => void }

/**
 * Real sending without a server: each button opens WhatsApp or the phone's SMS app with the message ready.
 * A message counts as sent only after its button was pressed.
 */
function Sender({ t, list, note }: { t: string; list: Outgoing[]; note?: string }) {
  useStore();
  const n = list.filter((x) => x.sent).length, wa = DB.school.whatsappOn;
  const mark = (x: Outgoing, via: 'WhatsApp' | 'SMS') => { x.sent = via; logMsg(x.to, x.phone, x.text, x.type, via); x.onSent?.(); save(); };
  return (
    <Modal t={t} i="chat" size="max-w-xl" foot={<Cancel>Done</Cancel>}>
      <p className="text-sm text-slate-300">{note || 'Tap WhatsApp or SMS. The message opens ready to send, then press send there.'}</p>
      <p className="text-xs text-slate-400">{`${n} of ${list.length} opened`}</p>
      <div className="divide-y divide-slate-800/60">{list.map((x, i) => { const ok = x.phone.replace(/\D/g, '').length >= 10; return (
        <div key={i} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"><div className="min-w-0"><p className="font-bold text-slate-100 text-sm">{x.about || x.to} {x.sent && <Badge c="emerald">{x.sent}</Badge>}</p><p className="text-xs text-slate-400">{x.about ? x.to + ' · ' : ''}{x.phone || 'No phone number'}</p></div>
          {ok ? <div className="grid grid-cols-2 sm:flex gap-2 shrink-0">{wa && <a className="btn btn-g" target="_blank" rel="noopener" href={waLink(x.phone, x.text)} onClick={() => mark(x, 'WhatsApp')}><Ic n="chat" /> <span>WhatsApp</span></a>}<a className="btn btn-s" href={smsLink(x.phone, x.text)} onClick={() => mark(x, 'SMS')}><Ic n="phone" /> <span>SMS</span></a></div> : <Badge c="rose">Add a phone number</Badge>}</div>); })}</div>
      <p className="text-xs text-slate-500">SMS opens on a phone, or on a computer that is linked to a phone. Normal SMS charges apply.</p>
    </Modal>
  );
}
export const openSender = (t: string, list: Outgoing[], note?: string) => openModal(<Sender t={t} list={list} note={note} />);
