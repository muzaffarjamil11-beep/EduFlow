'use client';
import { useState } from 'react';
import { logAct } from '@/lib/core';
import { PLANS } from '@/lib/plans';
import { closeModal, DB, openModal, save, toast } from '@/lib/store';
import { Cancel, F, In, Modal, Sel, useForm } from './ui';

function Upgrade() {
  const f = useForm({ plan: DB.plan.name, bill: 'M', method: 'JazzCash', acc: '' }), [busy, setBusy] = useState(false);
  const p = PLANS.find((x) => x[0] === f.v.plan)!, y = f.v.bill === 'Y';
  function pay() {
    if (f.v.acc.replace(/\D/g, '').length < 10) return toast('Enter a valid mobile or account number', 'err');
    setBusy(true);
    setTimeout(() => { DB.plan = { ...DB.plan, name: p[0], status: 'Active' }; logAct(`Subscription changed to ${p[0]} via ${f.v.method} (demo)`, 'crown'); save(); closeModal(); toast(`${p[0]} plan activated (demo, no money was charged)`); }, 900);
  }
  return (
    <Modal t="Upgrade EduFlow SaaS Account" i="crown" size="max-w-xl" foot={<><Cancel /><button className="btn btn-p" disabled={busy} onClick={pay}>{busy ? <><span className="loader" /> Please wait</> : 'Pay & Upgrade'}</button></>}>
      <p className="text-slate-400">Unlock unlimited WhatsApp messages, the exam paper builder and multi-branch management.</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{PLANS.map((x) => <label key={x[0]} className={`glass-card rounded-xl p-3 cursor-pointer block ${x[0] === p[0] ? '!border-indigo-500 ring-1 ring-indigo-500' : ''}`}><input type="radio" name="plan" className="sr-only" checked={x[0] === p[0]} onChange={() => f.up({ plan: x[0] })} /><p className="font-bold text-slate-100">{x[0]}</p><p className="text-base font-black text-white">PKR {x[1].toLocaleString('en-US')}<span className="text-[10px] text-slate-400 font-normal">/mo</span></p><p className="text-[10px] text-slate-400 mt-1">{x[2]}</p></label>)}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Billing"><Sel {...f.r('bill')} o={[['M', 'Monthly'], ['Y', 'Yearly (2 months free)']]} /></F><F l="Pay with"><Sel {...f.r('method')} o={['JazzCash', 'EasyPaisa', 'Bank Transfer']} /></F><F l="Mobile / Account No." c="sm:col-span-2"><In {...f.r('acc')} inputMode="tel" placeholder="0300 1234567" /></F></div>
      <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between"><span className="text-slate-400">Amount due</span><b className="text-emerald-300">PKR {(y ? p[1] * 10 : p[1]).toLocaleString('en-US')}{y ? ' / year' : ' / month'}</b></div>
      <p className="text-slate-500">Prototype only: no real payment is made.</p>
    </Modal>
  );
}
export const openUpgrade = () => openModal(<Upgrade />);
