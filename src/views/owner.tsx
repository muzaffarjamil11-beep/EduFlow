'use client';
import { useCallback, useEffect, useState } from 'react';
import { copy } from '@/components/people';
import { TopCtl, usePublicPage } from '@/components/public';
import { Badge, Bar, Brand, Cancel, confirmBox, F, Ic, In, Line, Modal, Panel, Pw, Search, Sel, Seg, Tbl, useForm } from '@/components/ui';
import { type OwnerData, ownerApi, ownerCall, ownerIn, ownerLeave, type OwnerSchool, ownerSignIn } from '@/lib/owner';
import type { AppInfo, PlanRequest } from '@/lib/sync';
import { CLOUD, closeModal, openModal, toast } from '@/lib/store';
import type { Tone } from '@/lib/types';
import { addDays, ago, fmtDate, pkr, plural, TODAY, waLink } from '@/lib/util';

type Reload = () => Promise<void>;
const fail = (e: any) => toast(e?.code === '42501' ? 'This login is not the owner.' : e?.message || 'Please try again.', 'err');
const ST: Record<PlanRequest['status'], Tone> = { pending: 'amber', approved: 'emerald', rejected: 'rose' };
const stateOf = (s: OwnerSchool): [string, Tone] => !s.active ? ['Switched off', 'rose'] : s.level === 'none' ? [s.plan?.status === 'Trial' ? 'Trial over' : 'Plan over', 'amber'] : s.plan.status === 'Trial' ? ['Trial', 'sky'] : [s.plan.name, 'emerald'];
const until = (s: OwnerSchool) => (s.plan?.status === 'Trial' ? s.plan.trialEnds : s.plan?.paidUntil) || '';

function Login({ on, note }: { on: () => void; note: string }) {
  const f = useForm({ email: '', pass: '' }), [err, setErr] = useState(note), [busy, setBusy] = useState(false);
  return (
    <form className="glass-panel rounded-2xl p-6 max-w-md mx-auto space-y-4 mt-10" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const m = await ownerSignIn(f.s('email'), f.v.pass).catch(() => 'No connection to the server. Please try again.'); setBusy(false); setErr(m); if (!m) on(); }}>
      <div><h1 className="text-2xl font-extrabold text-white">Owner panel</h1><p className="text-sm text-slate-400 mt-1">Only for the owner of EduFlow. Schools sign in on their own link.</p></div>
      <F l="Email"><In type="email" required {...f.r('email')} autoComplete="username" /></F><F l="Password"><Pw required {...f.r('pass')} autoComplete="current-password" /></F>
      {err && <p role="alert" className="text-sm text-rose-400">{err}</p>}<button disabled={busy} className="btn btn-p w-full !py-3">{busy ? 'Signing in...' : 'Sign in'}</button>
    </form>
  );
}

function Manage({ s, reload }: { s: OwnerSchool; reload: Reload }) {
  const f = useForm({ plan: s.plan?.status === 'Active' ? s.plan.name : 'Standard', until: until(s) > TODAY() ? until(s) : addDays(TODAY(), 30), code: '' }), [login, setLogin] = useState<{ username: string; pass: string }>(), [busy, setBusy] = useState(false);
  const run = async (go: () => Promise<unknown>, msg: string, close = true) => { setBusy(true); try { await go(); await reload(); toast(msg); if (close) closeModal(); } catch (e) { fail(e); } finally { setBusy(false); } };
  const school = (p: object, msg: string) => run(() => ownerCall('owner_school', { p_school: s.id, p }), msg);
  return (
    <Modal t={s.name} i="building" size="max-w-xl">
      <div data-notr><Line a="School code" b={s.code} /><Line a="Admin" b={`${s.admin} (${s.username})`} /><Line a="Phone" b={s.phone || '—'} /><Line a="Email" b={s.email || '—'} /><Line a="Registered" b={fmtDate(s.created.slice(0, 10))} /><Line a="Last sign-in" b={s.last ? ago(s.last) : 'Never'} /></div>
      <div className="p-3 rounded-xl border border-slate-800 space-y-3"><p className="text-sm font-bold text-slate-200">Plan</p><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="Plan"><Sel {...f.r('plan')} o={['Standard', 'Premium', ['Trial', 'Free trial']]} /></F><F l="Until"><In type="date" min={addDays(TODAY(), 1)} {...f.r('until')} /></F></div><button disabled={busy || !f.v.until} className="btn btn-p" onClick={() => school(f.v.plan === 'Trial' ? { trial: f.v.until } : { plan: f.v.plan, until: f.v.until }, 'Plan saved')}>Save plan</button></div>
      <div className="p-3 rounded-xl border border-slate-800 space-y-3"><p className="text-sm font-bold text-slate-200">Admin forgot the password</p>
        {login ? <div data-notr className="space-y-2"><p>Username: <b className="font-mono text-white">{login.username}</b></p><p>Temporary password: <b className="font-mono text-white">{login.pass}</b></p><button className="btn btn-s btn-sm" onClick={() => copy(`School code: ${s.code}\nUsername: ${login.username}\nTemporary password: ${login.pass}\n${location.origin}/s/${s.code}`, 'Copied')}><Ic n="copy" c="w-3.5 h-3.5" /> <span>Copy</span></button><p className="text-slate-400">Shown only now. The admin chooses a new password at the next sign-in.</p></div>
          : <><p className="text-slate-400">Before you give a new password, call the phone number above and make sure it is really the admin.</p><button disabled={busy} className="btn btn-s" onClick={async () => { setBusy(true); try { setLogin(await ownerApi({ op: 'pass', school: s.id })); } catch (e) { fail(e); } finally { setBusy(false); } }}>Make a temporary password</button></>}</div>
      <div className="p-3 rounded-xl border border-slate-800 space-y-3"><p className="text-sm font-bold text-slate-200">{s.active ? 'Switch the school off' : 'Switch the school on'}</p><p className="text-slate-400">{s.active ? 'Nobody of this school can sign in. All data stays.' : 'All logins of this school work again.'}</p><button disabled={busy} className={`btn ${s.active ? 'btn-a' : 'btn-g'}`} onClick={() => school({ active: !s.active }, s.active ? 'School switched off' : 'School switched on')}>{s.active ? 'Switch off' : 'Switch on'}</button></div>
      <div className="p-3 rounded-xl border border-rose-500/30 space-y-3"><p className="text-sm font-bold text-rose-300">Delete the school for good</p><p className="text-slate-400">All students, fees, documents and logins are deleted. This cannot be undone.</p><F l={`Type ${s.code} to confirm`}><In {...f.r('code')} autoComplete="off" /></F><button disabled={busy || f.s('code').toUpperCase() !== s.code} className="btn btn-r" onClick={() => run(() => ownerApi({ op: 'delete', school: s.id, code: f.s('code') }), 'School deleted')}>Delete school</button></div>
    </Modal>
  );
}

const WAYS: [keyof AppInfo, string, string][] = [['whatsapp', 'Support WhatsApp', '0300 1234567'], ['email', 'Support email', ''], ['jazzcash', 'JazzCash number', ''], ['jazzcashName', 'JazzCash account name', ''], ['easypaisa', 'EasyPaisa number', ''], ['easypaisaName', 'EasyPaisa account name', ''], ['bankName', 'Bank name', ''], ['bank', 'Bank account title', ''], ['iban', 'Account number or IBAN', '']];
function Setup({ d, reload }: { d: OwnerData; reload: Reload }) {
  const f = useForm(() => Object.fromEntries(WAYS.map(([k]) => [k, d.settings?.[k] || ''])) as Record<string, string>), [busy, setBusy] = useState(false);
  return (
    <Panel t="Where schools pay, and support"><form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { await ownerCall('owner_settings', { p: Object.fromEntries(WAYS.map(([k]) => [k, f.s(k)]).filter((x) => x[1])) }); await reload(); toast('Saved'); } catch (x) { fail(x); } finally { setBusy(false); } }}>
      <p className="text-slate-400 text-xs">Everybody can see these details: support on the contact page, the accounts in the plan window. Leave a field empty to hide it. Never enter a PIN or password here.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{WAYS.map(([k, l, ph]) => <F key={k} l={l}><In {...f.r(k)} placeholder={ph} maxLength={100} type={k === 'email' ? 'email' : 'text'} /></F>)}</div><button disabled={busy} className="btn btn-p">Save</button></form></Panel>
  );
}

function Panels({ d, reload, out }: { d: OwnerData; reload: Reload; out: () => void }) {
  const wait = d.requests.filter((r) => r.status === 'pending'), [tab, setTab] = useState(wait.length ? 'pay' : 'schools'), [q, setQ] = useState('');
  const by = new Map(d.schools.map((s) => [s.id, s])), l = d.schools.filter((s) => `${s.name} ${s.city} ${s.code} ${s.phone} ${s.admin}`.toLowerCase().includes(q.toLowerCase().trim()));
  const decide = (r: PlanRequest, ok: boolean) => confirmBox(ok ? 'Approve this payment' : 'Reject this payment', ok ? <>Did <b>{pkr(r.amount)}</b> with transaction ID <b>{r.ref}</b> really arrive in your {r.method} account? The plan of {by.get(r.school)?.name} starts now.</> : <>The school sees that transaction ID <b>{r.ref}</b> was not found.</>, () => { ownerCall('owner_decide', { p_id: r.id, p_ok: ok, p_note: ok ? '' : 'The transaction was not found. Check the ID and report it again.' }).then(reload).then(() => toast(ok ? 'Plan is active' : 'Payment rejected'), fail); }, ok ? 'Yes, approve' : 'Reject', !ok);
  const month = d.requests.filter((r) => r.status === 'approved' && r.at.slice(0, 7) === TODAY().slice(0, 7)).reduce((a, r) => a + r.amount, 0), mb = (n: number) => (n / 1048576).toFixed(0);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-extrabold text-white">Owner panel</h1><div className="flex gap-2"><button className="btn btn-s" onClick={() => reload().catch(fail)}><Ic n="refresh" /> <span>Refresh</span></button><button className="btn btn-s" onClick={out}><Ic n="logout" /> <span>Sign out</span></button></div></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{([['Schools', d.schools.length, `${d.schools.filter((s) => s.active && s.plan?.status === 'Active' && s.level !== 'none').length} on a paid plan`], ['Payments to check', wait.length, `${pkr(month)} approved this month`]] as const).map((x) => <div key={x[0]} className="glass-panel rounded-2xl p-4"><p className="text-xs text-slate-400">{x[0]}</p><p className="text-2xl font-black text-white mt-1">{x[1]}</p><p className="text-xs text-slate-500 mt-1">{x[2]}</p></div>)}
        {([['Database', d.db, 500], ['Documents', d.files, 1024]] as const).map(([t, n, max]) => { const p = n / 1048576 / max * 100; return <div key={t} className="glass-panel rounded-2xl p-4"><p className="text-xs text-slate-400">{t}</p><p className="text-2xl font-black text-white mt-1">{mb(n)} <span className="text-xs font-normal text-slate-400">of {max} MB used</span></p><div className="mt-2"><Bar p={p} c={p > 80 ? 'bg-rose-500' : 'bg-emerald-500'} /></div></div>; })}</div>
      <Seg v={tab} on={setTab} items={[['schools', 'Schools'], ['pay', wait.length ? `Payments (${wait.length})` : 'Payments'], ['setup', 'Accounts and support']]} />
      {tab === 'schools' && <><Search v={q} on={setQ} ph="School, city, code, phone..." /><Tbl empty="No schools yet" cols={[{ l: 'School', m: true }, 'Plan', 'Until', 'Students', 'Teachers', { l: '', a: true }]} rows={l.map((s) => { const [t, c] = stateOf(s); return { k: s.id, c: [<span key="n" data-notr><b className="block text-slate-100">{s.name}</b><span className="text-slate-500">{s.city} · {s.code}</span></span>, <Badge key="p" c={c}>{t}</Badge>, until(s) ? fmtDate(until(s)) : '—', s.students, s.teachers, <><button className="btn btn-i btn-sm" onClick={() => openModal(<Manage s={s} reload={reload} />)}>Manage</button>{s.phone && <a className="btn btn-s btn-sm" target="_blank" rel="noopener" aria-label="Open WhatsApp" href={waLink(s.phone, `Assalamu Alaikum ${s.admin},`)}><Ic n="chat" c="w-3 h-3" /></a>}</>] }; })} /><p className="text-xs text-slate-500">{plural(l.length, 'school')}. You see only these totals here, never the students of a school.</p></>}
      {tab === 'pay' && <><p className="text-xs text-slate-400">First look in your JazzCash, EasyPaisa or bank app: the amount and the transaction ID must match. Then approve.</p><Tbl empty="No payments reported yet" cols={[{ l: 'School', m: true }, 'Plan', 'Amount', 'Paid with', 'Transaction ID', 'Status', { l: '', a: true }]} rows={d.requests.map((r) => ({ k: String(r.id), c: [<span key="n" data-notr><b className="block text-slate-100">{by.get(r.school)?.name || '—'}</b><span className="text-slate-500">{ago(r.at)}</span></span>, `${r.plan}, ${r.months === 12 ? '1 year' : '1 month'}`, pkr(r.amount), r.method, <span key="r" data-notr className="font-mono break-all">{r.ref}</span>, <Badge key="s" c={ST[r.status]}>{r.status}</Badge>, r.status === 'pending' ? <><button className="btn btn-g btn-sm" onClick={() => decide(r, true)}>Approve</button><button className="btn btn-s btn-sm" onClick={() => decide(r, false)}>Reject</button></> : null] }))} /></>}
      {tab === 'setup' && <Setup d={d} reload={reload} />}
    </div>
  );
}

export default function Owner() {
  const ready = usePublicPage(), [st, setSt] = useState<'wait' | 'login' | 'in'>('wait'), [d, setD] = useState<OwnerData>(), [note, setNote] = useState('');
  const reload = useCallback(async () => { setD(await ownerCall<OwnerData>('owner_data')); }, []);
  const out = useCallback(async (m = '') => { await ownerLeave(); setD(undefined); setNote(m); setSt('login'); }, []);
  const open = useCallback(async () => { setSt('wait'); try { await reload(); setSt('in'); } catch (e: any) { await out(e?.code === '42501' ? 'This login is not the owner of EduFlow.' : e?.code === 'PGRST202' ? 'Run the newest supabase/schema.sql first.' : 'No connection to the server. Please try again.'); } }, [reload, out]);
  useEffect(() => { if (CLOUD) void ownerIn().then((x) => (x ? open() : setSt('login'))); }, [open]);
  return (
    <div className="min-h-dvh"><div className="hero-bg on-brand"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3"><Brand c="text-lg" logo="w-9 h-9" /><TopCtl /></div></div>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">{!CLOUD ? <p className="text-slate-400 text-center py-20">The online database is not switched on.</p> : !ready || st === 'wait' ? <div className="py-20 text-center"><span className="loader" role="status" aria-label="Loading" /></div> : st === 'login' ? <Login key={note} note={note} on={open} /> : d && <Panels d={d} reload={reload} out={() => void out()} />}</div></div>
  );
}
