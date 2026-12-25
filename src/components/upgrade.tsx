'use client';
import { useState } from 'react';
import { isAdmin, logAct } from '@/lib/core';
import { type Extra, EXTRAS, fullAccess, type LimitKey, LIMITS, onTrial, PLANS, used } from '@/lib/plans';
import { signOut } from '@/lib/session';
import { closeModal, DB, openModal, save, toast } from '@/lib/store';
import { Cancel, F, Ic, In, Modal, Sel, useForm } from './ui';

export const PlanPoints = ({ l }: { l: string[] }) => <ul className="space-y-2">{l.map((x) => <li key={x} className="flex items-start gap-2 text-sm text-slate-300"><span className="text-emerald-400 mt-0.5"><Ic n="check" /></span><span>{x}</span></li>)}</ul>;

function Upgrade({ why, pick }: { why?: string; pick?: string }) {
  const f = useForm({ plan: pick || (onTrial() ? 'Standard' : DB.plan.name), bill: 'M', method: 'JazzCash', acc: '' }), [busy, setBusy] = useState(false);
  const p = PLANS.find((x) => x.name === f.v.plan) || PLANS[0], y = f.v.bill === 'Y';
  function pay() {
    if (f.v.acc.replace(/\D/g, '').length < 10) return toast('Enter a valid mobile or account number', 'err');
    setBusy(true);
    setTimeout(() => { DB.plan = { ...DB.plan, name: p.name, status: 'Active' }; logAct(`Subscription changed to ${p.name} via ${f.v.method} (test, no money charged)`, 'crown'); save(); closeModal(); toast(`${p.name} plan activated (test only, no money was charged)`); }, 900);
  }
  return (
    <Modal t="Choose your plan" i="crown" size="max-w-2xl" foot={<><Cancel /><button className="btn btn-p" disabled={busy} onClick={pay}>{busy ? <><span className="loader" /> Please wait</> : 'Pay & Activate'}</button></>}>
      {why && <p className="p-3 rounded-xl bg-amber-500/10 text-sm text-amber-300">{why}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{PLANS.map((x) => <label key={x.name} className={`glass-card rounded-xl p-4 cursor-pointer block ${x === p ? '!border-indigo-500 ring-1 ring-indigo-500' : ''}`}><input type="radio" name="plan" className="sr-only" checked={x === p} onChange={() => f.up({ plan: x.name })} /><p className="font-bold text-slate-100 text-sm">{x.name}</p><p className="text-lg font-black text-white mb-3">PKR {x.price.toLocaleString('en-US')}<span className="text-xs text-slate-400 font-normal"> / month</span></p><PlanPoints l={x.points} /></label>)}</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Billing"><Sel {...f.r('bill')} o={[['M', 'Monthly'], ['Y', 'Yearly (2 months free)']]} /></F><F l="Pay with"><Sel {...f.r('method')} o={['JazzCash', 'EasyPaisa', 'Bank Transfer']} /></F><F l="Mobile / Account No." c="sm:col-span-2"><In {...f.r('acc')} inputMode="tel" placeholder="0300 1234567" /></F></div>
      <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between"><span className="text-slate-400">Amount due</span><b className="text-emerald-300">PKR {(y ? p.price * 10 : p.price).toLocaleString('en-US')}{y ? ' / year' : ' / month'}</b></div>
      <p className="text-slate-500">Prototype only: no real payment is made.</p>
    </Modal>
  );
}
export const openUpgrade = () => openModal(<Upgrade />);
function deny(why: string) {
  if (isAdmin()) openModal(<Upgrade why={why} pick="Premium" />); else toast(`${why} Please ask the school admin.`, 'warn');
  return false;
}
/** Call before a Premium-only action. Shows the plans and returns false on Standard. */
export const allow = (x: Extra) => fullAccess() || deny(`${EXTRAS[x]} is part of the Premium plan.`);
/** Call before adding one more student, teacher or accountant. */
export const roomFor = (k: LimitKey) => fullAccess() || used()[k] < LIMITS[k] || deny(`The Standard plan allows ${LIMITS[k]} ${LIMITS[k] === 1 ? k.slice(0, -1) : k}. Premium has no limit.`);

const Card = ({ i, t, s, children }: { i: string; t: string; s: string; children: React.ReactNode }) => <div className="glass-panel rounded-2xl p-8 max-w-md w-full mx-auto text-center space-y-4"><span className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto"><Ic n={i} c="w-7 h-7" /></span><h2 className="text-xl font-bold text-white">{t}</h2><p className="text-sm text-slate-400">{s}</p><div className="flex flex-wrap justify-center gap-2">{children}</div></div>;
export const PaperLocked = () => <div className="py-10"><Card i="lock" t="Exam Paper Builder" s={isAdmin() ? 'This module is part of the Premium plan.' : 'This module is part of the Premium plan. Please ask the school admin.'}>{isAdmin() && <button onClick={() => allow('paper')} className="btn btn-p">See Premium</button>}</Card></div>;
export const TrialOver = () => <div className="min-h-dvh flex items-center justify-center p-4"><Card i="crown" t="Your free trial has ended" s={isAdmin() ? 'Your data is safe. Choose a plan to continue using EduFlow.' : 'Your data is safe. Please ask the school admin to choose a plan.'}>{isAdmin() && <button onClick={openUpgrade} className="btn btn-p">Choose a plan</button>}<button onClick={signOut} className="btn btn-s">Sign out</button></Card></div>;
