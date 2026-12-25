'use client';
import { useEffect, useState } from 'react';
import { isAdmin, logAct } from '@/lib/core';
import { type Extra, EXTRAS, fullAccess, type LimitKey, LIMITS, onTrial, PLANS, priceOf, used } from '@/lib/plans';
import { signOut } from '@/lib/session';
import { type AppInfo, appInfo, myRequests, type PlanRequest, reload, requestPlan } from '@/lib/sync';
import { CLOUD, closeModal, DB, openModal, save, toast } from '@/lib/store';
import { copy } from './people';
import { Cancel, F, Ic, In, Modal, Sel, useForm } from './ui';

export const PlanPoints = ({ l }: { l: string[] }) => <ul className="space-y-2">{l.map((x) => <li key={x} className="flex items-start gap-2 text-sm text-slate-300"><span className="text-emerald-400 mt-0.5"><Ic n="check" /></span><span>{x}</span></li>)}</ul>;

const Pick = ({ v, on }: { v: string; on: (n: string) => void }) => <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{PLANS.map((x) => <label key={x.name} className={`glass-card rounded-xl p-4 cursor-pointer block ${x.name === v ? '!border-indigo-500 ring-1 ring-indigo-500' : ''}`}><input type="radio" name="plan" className="sr-only" checked={x.name === v} onChange={() => on(x.name)} /><p className="font-bold text-slate-100 text-sm">{x.name}</p><p className="text-lg font-black text-white mb-3">PKR {x.price.toLocaleString('en-US')}<span className="text-xs text-slate-400 font-normal"> / month</span></p><PlanPoints l={x.points} /></label>)}</div>;
const BILL: [string, string][] = [['1', 'Monthly'], ['12', 'Yearly (2 months free)']];
const Due = ({ plan, months }: { plan: string; months: number }) => <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between"><span className="text-slate-400">Amount due</span><b className="text-emerald-300">PKR {priceOf(plan, months).toLocaleString('en-US')}{months === 12 ? ' / year' : ' / month'}</b></div>;
const Why = ({ t }: { t?: string }) => (t ? <p className="p-3 rounded-xl bg-amber-500/10 text-sm text-amber-300">{t}</p> : null);

/** Online: the school sends the money itself, reports it here, and the owner of EduFlow approves it. */
function PayPlan({ why, pick }: { why?: string; pick?: string }) {
  const f = useForm({ plan: pick || (onTrial() ? 'Standard' : DB.plan.name), months: '1', method: '', ref: '' }), [info, setInfo] = useState<AppInfo>(), [old, setOld] = useState<PlanRequest[]>([]), [busy, setBusy] = useState(false);
  useEffect(() => { void appInfo().then(setInfo); myRequests().then(setOld, () => {}); }, []);
  const ways = (info ? [['JazzCash', info.jazzcash, info.jazzcashName], ['EasyPaisa', info.easypaisa, info.easypaisaName], ['Bank transfer', info.iban, [info.bankName, info.bank].filter(Boolean).join(' · ')]] : []).filter((x) => x[1]) as [string, string, string?][];
  const way = ways.find((x) => x[0] === f.v.method) || ways[0], months = +f.v.months, last = old[0];
  async function send() {
    if (f.s('ref').length < 4) return toast('Enter the transaction ID from your payment message', 'err');
    setBusy(true);
    try { await requestPlan({ plan: f.v.plan, months, method: way[0], ref: f.s('ref') }); setOld(await myRequests()); f.up({ ref: '' }); toast('Payment reported. Your plan starts after EduFlow has checked it.'); }
    catch (e: any) { toast(/BUSY/.test(e.message) ? 'Too many reports today. Please contact EduFlow.' : 'This could not be sent. Please try again.', 'err'); } finally { setBusy(false); }
  }
  return (
    <Modal t="Choose your plan" i="crown" size="max-w-2xl" foot={<><Cancel>Close</Cancel>{way && <button className="btn btn-p" disabled={busy} onClick={send}>{busy ? 'Please wait' : 'I have paid'}</button>}</>}>
      <Why t={why} />
      {last && <div className={`p-3 rounded-xl text-sm ${last.status === 'approved' ? 'bg-emerald-500/10 text-emerald-300' : last.status === 'pending' ? 'bg-amber-500/10 text-amber-300' : 'bg-rose-500/10 text-rose-300'}`}><p><b>{last.plan}</b> · PKR {last.amount.toLocaleString('en-US')} · {last.method} {last.ref}</p><p className="text-xs mt-1">{last.status === 'pending' ? 'EduFlow is checking this payment.' : last.status === 'approved' ? 'Approved. Your plan is active.' : `Not approved. ${last.note}`}</p>{last.status !== 'rejected' && <button className="btn btn-s btn-sm mt-2" onClick={() => reload().then(() => myRequests()).then(setOld, () => toast('No connection to the server. Please try again.', 'err'))}>Check again</button>}</div>}
      <Pick v={f.v.plan} on={(plan) => f.up({ plan })} />
      <F l="Billing"><Sel {...f.r('months')} o={BILL} /></F><Due plan={f.v.plan} months={months} />
      {!info ? <p className="text-slate-400">Loading…</p> : !way ? <p className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-300">To pay for a plan, please contact EduFlow. <a className="text-indigo-400 hover:underline" href="/contact" target="_blank">Contact</a></p>
        : <><div className="p-4 rounded-xl border border-indigo-500/40 bg-indigo-500/10 space-y-3"><p className="text-sm font-bold text-slate-100">1. Send the money to this account</p><div className="flex flex-wrap gap-2">{ways.map((x) => <button key={x[0]} type="button" onClick={() => f.up({ method: x[0] })} aria-pressed={x === way} className={`btn btn-sm ${x === way ? 'btn-p' : 'btn-s'}`}>{x[0]}</button>)}</div><div className="flex flex-wrap items-center gap-2"><b data-notr className="text-lg text-white break-all">{way[1]}</b><button type="button" className="btn btn-s btn-sm" onClick={() => copy(way[1], 'Copied')}><Ic n="copy" c="w-3.5 h-3.5" /> <span>Copy</span></button></div>{way[2] && <p data-notr className="text-slate-300">{way[2]}</p>}</div>
          <F l="2. Transaction ID from the payment message"><In {...f.r('ref')} maxLength={60} autoComplete="off" /></F><p className="text-slate-500">EduFlow checks every payment by hand. Your data stays safe while you wait.</p></>}
    </Modal>
  );
}
/** Browser-only mode: nothing is charged. */
function TestPlan({ why, pick }: { why?: string; pick?: string }) {
  const f = useForm({ plan: pick || (onTrial() ? 'Standard' : DB.plan.name), months: '1', method: 'JazzCash', acc: '' }), [busy, setBusy] = useState(false);
  function pay() {
    if (f.v.acc.replace(/\D/g, '').length < 10) return toast('Enter a valid mobile or account number', 'err');
    setBusy(true);
    setTimeout(() => { DB.plan = { ...DB.plan, name: f.v.plan, status: 'Active' }; logAct(`Subscription changed to ${f.v.plan} via ${f.v.method} (test, no money charged)`, 'crown'); save(); closeModal(); toast(`${f.v.plan} plan activated (test only, no money was charged)`); }, 900);
  }
  return (
    <Modal t="Choose your plan" i="crown" size="max-w-2xl" foot={<><Cancel /><button className="btn btn-p" disabled={busy} onClick={pay}>{busy ? <><span className="loader" /> Please wait</> : 'Pay & Activate'}</button></>}>
      <Why t={why} /><Pick v={f.v.plan} on={(plan) => f.up({ plan })} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Billing"><Sel {...f.r('months')} o={BILL} /></F><F l="Pay with"><Sel {...f.r('method')} o={['JazzCash', 'EasyPaisa', 'Bank Transfer']} /></F><F l="Mobile / Account No." c="sm:col-span-2"><In {...f.r('acc')} inputMode="tel" placeholder="0300 1234567" /></F></div>
      <Due plan={f.v.plan} months={+f.v.months} /><p className="text-slate-500">Prototype only: no real payment is made.</p>
    </Modal>
  );
}
const Upgrade = CLOUD ? PayPlan : TestPlan;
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
export const TrialOver = () => <div className="min-h-dvh flex items-center justify-center p-4"><Card i="crown" t={onTrial() ? 'Your free trial has ended' : 'Your plan has ended'} s={isAdmin() ? 'Your data is safe. Choose a plan to continue using EduFlow.' : 'Your data is safe. Please ask the school admin to choose a plan.'}>{isAdmin() && <button onClick={openUpgrade} className="btn btn-p">Choose a plan</button>}<button onClick={signOut} className="btn btn-s">Sign out</button></Card></div>;
