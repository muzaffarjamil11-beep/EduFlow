'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ThemeDots, TopCtl, usePublicPage } from '@/components/public';
import { Brand, Cancel, F, Ic, In, Modal, Pw, Sel } from '@/components/ui';
import { LogoPick } from '@/components/print';
import { copy } from '@/components/people';
import { portalLink } from '@/lib/core';
import { genCode, LEVELS, LV_GROUPS, newSchoolDB, type Registration } from '@/lib/schools';
import { homeView } from '@/lib/session';
import { flatten } from '@/lib/records';
import { api, enter } from '@/lib/sync';
import { CLOUD, DB, emit, openModal, registerSchool, setSession, toast } from '@/lib/store';
import { applyTheme, curMode } from '@/lib/theme';

const Ready = ({ code }: { code: string }) => (
  <Modal t="Your school is ready" i="check" size="max-w-md" foot={<><button className="btn btn-s" onClick={() => copy(portalLink(code), 'Sign-in link copied')}>Copy link</button><Cancel>Go to my dashboard</Cancel></>}>
    <div className="text-center space-y-2"><p className="text-slate-400">Your school code is</p><p className="font-display text-4xl font-extrabold text-white tracking-wider">{code}</p><p className="text-sm text-slate-400">Send this link to teachers, parents and the accountant:</p><p className="text-sm font-bold text-indigo-400 break-all">{portalLink(code)}</p></div>
    <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5 text-sm text-slate-300"><p><b>Next steps</b></p><p>1. Set the monthly fee of each class (Fee Management).</p><p>2. Add teachers (Faculty &amp; Payroll).</p><p>3. Enroll students (Students). Parents get a login automatically.</p><p>4. Add your accountant (Accounts &amp; Access).</p></div>
  </Modal>
);

export default function Register() {
  const ready = usePublicPage(), router = useRouter(), [step, setStep] = useState(1);
  const [r, set] = useState({ name: '', short: '', kind: 'School', city: '', phone: '', email: '', levels: ['Nur', 'Prep', '1', '2', '3', '4', '5', '6', '7', '8', '9th', '10th'], theme: 'indigo', adminName: '', adminEmail: '', adminUser: '', adminPass: '', pass2: '', logo: '' });
  const up = (p: Partial<typeof r>) => set((o) => ({ ...o, ...p }));
  const f = (k: keyof typeof r) => ({ value: r[k] as string, onChange: (e: { target: { value: string } }) => up({ [k]: e.target.value }) });
  const toggle = (ks: string[], on: boolean) => up({ levels: on ? [...new Set([...r.levels, ...ks])] : r.levels.filter((k) => !ks.includes(k)) });
  const home = () => router.push('/');
  const [busy, setBusy] = useState(false);
  async function next() {
    if (busy) return;
    if (step === 1 && (!r.name.trim() || !r.city.trim())) return toast('Enter the school name and city', 'err');
    if (step === 2 && !r.levels.length) return toast('Choose at least one class', 'err');
    if (step < 3) { setStep(step + 1); scrollTo(0, 0); return; }
    if (!r.adminName.trim() || !r.adminUser.trim() || r.adminPass.length < 6) return toast('Enter your name, a username and a password of 6 or more characters', 'err');
    if (r.adminPass !== r.pass2) return toast('The two passwords do not match', 'err');
    const t = (k: keyof Registration) => String(r[k]).trim(), reg = { ...r, name: t('name'), short: t('short'), city: t('city'), adminName: t('adminName'), adminUser: t('adminUser').replace(/\s/g, '') };
    let code = genCode(r.city);
    if (CLOUD) {
      setBusy(true);
      try {
        code = (await api('register', { city: reg.city, admin: { name: reg.adminName, username: reg.adminUser, email: reg.adminEmail.trim() }, pass: reg.adminPass, rows: [...flatten(newSchoolDB(reg, code)).values()].map((x) => [x.k, x.i, null, x.d]) })).code;
        const err = await enter(code, reg.adminUser, reg.adminPass);
        if (err) return toast(err, 'err');
      } catch (e: any) { return toast(e.shown ? e.message : 'No connection to the server. Please try again.', 'err'); } finally { setBusy(false); }
    } else { registerSchool(newSchoolDB(reg, code)); setSession(DB.users[0].id); }
    router.push(homeView());
    setTimeout(() => openModal(<Ready code={code} />), 600);
  }
  const Back = () => <button type="button" onClick={() => setStep(step - 1)} className="btn btn-s !py-3">Back</button>;
  return (
    <div className="min-h-dvh grid lg:grid-cols-5">
      <div className="lg:col-span-2 hero-bg p-5 sm:p-8 lg:p-12 flex flex-col justify-between gap-8 lg:gap-10 on-brand"><div><div className="flex flex-wrap items-center justify-between gap-2"><button onClick={home} className="btn btn-ghost"><Ic n="left" /><span>Back to home</span></button><TopCtl /></div><div className="mt-8 lg:mt-10"><Brand c="text-2xl" logo="w-11 h-11" /></div><h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mt-6 lg:mt-8 leading-tight">Set up your school in about three minutes.</h1></div>
        <div className="hidden sm:block space-y-4">{[['shield', 'Only the school admin does this, once.'], ['layers', 'Pick your classes from Play Group to Class 10 and college.'], ['key', 'You get a school code and a sign-in link to share with teachers and parents.'], ['check', '7-day free trial. No card needed.']].map((x) => <div key={x[0]} className="flex items-start gap-3"><span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 !text-white"><Ic n={x[0]} /></span><p className="text-sm text-slate-200 pt-1">{x[1]}</p></div>)}</div></div>
      <div className="lg:col-span-3 p-4 sm:p-6 lg:p-14 flex items-start lg:items-center"><div className="w-full max-w-xl mx-auto"><form className="glass-panel rounded-2xl p-5 sm:p-8 shadow-xl" onSubmit={(e) => { e.preventDefault(); next(); }}>
        <div className="flex items-center gap-2 mb-6">{['School', 'Classes', 'Admin login'].map((x, i) => <div key={x} className={`flex items-center gap-2 ${i < 2 ? 'flex-1' : ''} ${i < step ? 'text-white' : 'text-slate-500'}`}><span className={`w-7 h-7 shrink-0 rounded-full text-xs font-bold flex items-center justify-center ${i < step ? 'bg-indigo-600 !text-white' : 'bg-slate-800 text-slate-400'}`}>{i + 1 < step ? <Ic n="check" c="w-3.5 h-3.5" /> : i + 1}</span><span className="text-sm font-semibold hidden sm:inline whitespace-nowrap">{x}</span>{i < 2 && <span className="flex-1 h-px bg-slate-800" />}</div>)}</div>
        {step === 1 && <><h2 className="text-2xl font-extrabold text-white">Tell us about your school</h2><p className="text-sm text-slate-400 mt-1 mb-5">You enter this once. Teachers, parents and students never fill it in.</p>
          <div className="space-y-3.5"><F l="School or college name *"><In {...f('name')}  /></F><div className="grid sm:grid-cols-2 gap-3"><F l="Short name"><In {...f('short')}  /></F><F l="Type"><Sel {...f('kind')} o={['School', 'College', 'School and College']} /></F><F l="City *"><In {...f('city')} placeholder="Lahore" /></F><F l="School phone"><In type="tel" {...f('phone')} placeholder="0300 1234567" /></F></div><F l="School email"><In type="email" {...f('email')} placeholder="info@yourschool.pk" /></F><div><p className="text-[11px] text-slate-400 font-medium mb-1">School logo (optional)</p><LogoPick v={r.logo} on={(logo) => up({ logo })} /></div></div>
          <button className="btn btn-p w-full !py-3 !text-sm mt-6">Next: choose classes</button></>}
        {step === 2 && <><h2 className="text-2xl font-extrabold text-white">Which classes do you have?</h2><p className="text-sm text-slate-400 mt-1 mb-5"><span>Tick the classes. You can add or change them later.</span> <b className="text-slate-200">{r.levels.length}</b> selected.</p>
          <div className="space-y-4">{LV_GROUPS.map((g) => { const ls = LEVELS.filter((l) => l.g === g[0]), all = ls.every((l) => r.levels.includes(l.k)); return <div key={g[0]} className="rounded-xl border border-slate-800 overflow-hidden"><div className="flex items-center justify-between gap-3 px-4 py-3 bg-slate-900/60"><div><p className="text-sm font-bold text-white">{g[1]}</p><p className="text-xs text-slate-400">{g[2]}</p></div><button type="button" onClick={() => toggle(ls.map((l) => l.k), !all)} className="btn btn-s btn-sm">{all ? 'Clear' : 'Select all'}</button></div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3">{ls.map((l) => { const on = r.levels.includes(l.k); return <label key={l.k} className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-sm ${on ? 'border-indigo-500 bg-indigo-500/10 text-white font-semibold' : 'border-slate-800 text-slate-300 hover:bg-slate-900'}`}><input type="checkbox" className="accent-indigo-600" checked={on} onChange={() => toggle([l.k], !on)} /> <span>{l.n}</span></label>; })}</div></div>; })}</div>
          <div className="flex gap-3 mt-6"><Back /><button className="btn btn-p flex-1 !py-3 !text-sm">Next: admin login</button></div></>}
        {step === 3 && <><h2 className="text-2xl font-extrabold text-white">Create the admin login</h2><p className="text-sm text-slate-400 mt-1 mb-5">You will use this to sign in and to create logins for teachers, parents and the accountant.</p>
          <div className="space-y-3.5"><F l="Your full name *"><In {...f('adminName')} autoComplete="name" /></F><F l="Your email"><In type="email" {...f('adminEmail')} placeholder="you@yourschool.pk" /></F><div className="grid sm:grid-cols-2 gap-3"><F l="Username *"><In {...f('adminUser')} autoComplete="off" autoCapitalize="none" /></F><F l="Password * (6+ characters)"><Pw {...f('adminPass')} autoComplete="new-password" /></F></div><F l="Confirm password *"><Pw {...f('pass2')} autoComplete="new-password" /></F>
            <div className="pt-2"><p className="text-sm font-semibold text-slate-200 mb-2">Brand colour</p><ThemeDots v={r.theme} on={(theme) => { applyTheme(theme, curMode()); up({ theme }); emit(); }} /><p className="text-xs text-slate-500 mt-3">You can change the colour any time from the top bar.</p></div></div>
          <label className="flex items-start gap-2 text-xs text-slate-400 mt-5 cursor-pointer"><input type="checkbox" required className="accent-indigo-600 mt-0.5" /><span>I agree to the <a href="/terms" target="_blank" className="text-indigo-400 hover:underline">Terms</a> and the <a href="/privacy" target="_blank" className="text-indigo-400 hover:underline">Privacy Policy</a>, and I may enter the data of my students.</span></label>
          <div className="flex gap-3 mt-6"><Back /><button disabled={!ready || busy} className="btn btn-p flex-1 !py-3 !text-sm">{busy ? 'Creating your school...' : 'Create my school'}</button></div></>}
      </form><p className="text-sm text-slate-400 text-center mt-5"><span>Already registered?</span> <button onClick={home} className="font-bold text-indigo-400 hover:underline">Sign in</button></p></div></div>
    </div>
  );
}
