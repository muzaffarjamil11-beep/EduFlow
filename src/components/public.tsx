'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { DEMOS, homeView, ROLE_OPTS, setRouter, signIn, type PortalKey } from '@/lib/session';
import { currentUser, DB, DEMO_CODE, emit, lastCode, openModal, REG, useReady, useStore } from '@/lib/store';
import { applyTheme, curLang, curMode, curTheme, storeLang, themeColor, THEMES } from '@/lib/theme';
import { Brand, Cancel, F, Ic, In, Modal } from './ui';

/** Language and light/dark switches. */
export function TopCtl({ compact }: { compact?: boolean }) {
  const v = useStore(), lang = v ? curLang() : 'en', mode = v ? curMode() : 'dark';
  const setLang = (l: 'en' | 'ur') => { storeLang(l); emit(); };
  return (
    <div className="flex items-center gap-2">
      <div className={`seg lang-seg p-1 bg-slate-900 rounded-xl border border-slate-800 ${compact ? 'hidden sm:flex' : 'flex'}`} data-notr role="group" aria-label="Language"><button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button><button lang="ur" className={lang === 'ur' ? 'on' : ''} onClick={() => setLang('ur')}>اردو</button></div>
      <button className="mode-ico" title="Light / dark mode" aria-label="Light / dark mode" onClick={() => { applyTheme(currentUser() ? DB.school.theme : curTheme(), mode === 'dark' ? 'light' : 'dark'); emit(); }}><Ic n={mode === 'dark' ? 'sun' : 'moon'} /></button>
    </div>
  );
}
export const ThemeDots = ({ v, on }: { v: string; on: (k: string) => void }) => (
  <div className="flex flex-wrap gap-2.5">{Object.entries(THEMES).map(([k, t]) => <button type="button" key={k} aria-pressed={k === v} onClick={() => on(k)} className="flex flex-col items-center gap-1"><span className={`w-9 h-9 rounded-full ring-2 ring-offset-2 ring-offset-slate-900 ${k === v ? 'ring-slate-300' : 'ring-transparent'} flex items-center justify-center`} style={{ background: themeColor(k), color: '#fff' }}>{k === v && <Ic n="check" />}</span><span className="text-[10px] text-slate-400">{t.name}</span></button>)}</div>
);
export const PortalTabs = ({ v, on }: { v: PortalKey; on: (k: PortalKey) => void }) => (
  <div className="portal-tabs">{ROLE_OPTS.map((x) => <button type="button" key={x.k} aria-pressed={x.k === v} onClick={() => on(x.k)} className={`portal-tab ${x.k === v ? 'on' : ''}`}><span className="pt-ico"><Ic n={x.i} c="w-5 h-5" /></span><span><b>{x.t}</b><small>{x.s}</small></span></button>)}</div>
);
export const usePublicPage = () => {
  const router = useRouter(), ready = useReady();
  useEffect(() => { setRouter((u) => router.push(u)); }, [router]);
  return ready;
};

export interface Login { portal: PortalKey; code: string; user: string; pass: string }
export function useLogin(code = '') {
  const [v, set] = useState<Login>({ portal: 'principal', code, user: '', pass: '' });
  const up = (p: Partial<Login>) => set((o) => ({ ...o, ...p }));
  return { v, up, pick: (portal: PortalKey) => up({ portal, user: '', pass: '' }) };
}
export function SignInCard({ login, sub, lock, demo, foot }: { login: ReturnType<typeof useLogin>; sub: string; lock?: boolean; demo?: boolean; foot?: ReactNode }) {
  const { v, up } = login, ro = ROLE_OPTS.find((x) => x.k === v.portal)!, ready = useReady();
  const [err, setErr] = useState(''), [show, setShow] = useState(false);
  useEffect(() => setErr(''), [v.portal]);
  const me = ready ? currentUser() : null;
  return (
    <>
      <div className="glass-panel rounded-2xl p-5 sm:p-7 shadow-xl">
        <div className="flex items-center gap-3 mb-1"><span className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0"><Ic n={ro.i} c="w-5 h-5" /></span><h3 className="text-xl font-bold text-white">{`Sign in as ${ro.t}`}</h3></div>
        <p className="text-sm text-slate-400 mt-2 mb-5">{sub}</p>
        {me && <a href={homeView()} className="btn btn-i w-full mb-4 !whitespace-normal">Continue as {me.name} <Ic n="arrow" /></a>}
        <form className="space-y-3.5" onSubmit={(e) => { e.preventDefault(); setErr(signIn(v.code || (lock ? '' : lastCode()), v.user, v.pass, v.portal) || ''); }}>
          <F l="School code">{lock
            ? <span className="inp !flex items-center justify-between"><b className="tracking-wider">{v.code}</b><Ic n="lock" c="w-3.5 h-3.5 text-slate-500" /></span>
            : <In id="liCode" value={v.code} onChange={(e) => up({ code: e.target.value })} placeholder="PK-LHR-992" autoComplete="off" style={{ textTransform: 'uppercase' }} />}</F>
          <F l={`${ro.t} username`}><In value={v.user} onChange={(e) => up({ user: e.target.value })} autoComplete="username" autoCapitalize="none" placeholder={ro.ph} /></F>
          <p className="text-xs text-slate-500 !mt-1.5">{ro.hint}</p>
          <div className="relative"><F l="Password"><In type={show ? 'text' : 'password'} value={v.pass} onChange={(e) => up({ pass: e.target.value })} autoComplete="current-password" placeholder="Your password" className="!pr-10" /></F><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className={`absolute right-1 bottom-0.5 p-2 ${show ? 'text-indigo-400' : 'text-slate-500'}`}><Ic n="eye" /></button></div>
          {err && <p role="alert" className="text-sm text-rose-400">{err}</p>}
          <button disabled={!ready} className="btn btn-p w-full !py-3 !text-sm">{`Sign in as ${ro.t}`}</button>
        </form>
        {foot}
      </div>
      {demo && <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 mt-4"><p className="text-sm font-bold text-slate-100 mb-1">Test logins for the demo school</p><p className="text-xs text-slate-400 mb-3">School code <b className="text-slate-200">{DEMO_CODE}</b>. Tap Use to fill the form.</p><div className="divide-y divide-slate-800">{DEMOS.map((d) => <div key={d.k} className="flex items-center justify-between gap-3 py-2 text-xs"><div className="min-w-0"><p className="font-bold text-slate-100">{d.t}</p><p className="text-slate-400 font-mono truncate">{d.u} / {d.p}</p></div><button type="button" onClick={() => up({ portal: d.portal, code: DEMO_CODE, user: d.u, pass: d.p })} className="btn btn-s btn-sm">Use</button></div>)}</div></div>}
    </>
  );
}
function DemoSignIn({ d }: { d: (typeof DEMOS)[number] }) {
  const [u, setU] = useState(d.u), [p, setP] = useState(''), [err, setErr] = useState('');
  const ok = () => setErr(signIn(DEMO_CODE, u, p, d.portal) || '');
  return (
    <Modal t={'Sign in · ' + d.t} i="lock" size="max-w-sm" foot={<><Cancel /><button form="demoForm" className="btn btn-p">Sign in</button></>}>
      <form id="demoForm" className="space-y-3" onSubmit={(e) => { e.preventDefault(); ok(); }}>
        <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-sm"><span className="text-slate-400">School</span> <b className="text-white">Crescent College</b> <span className="text-slate-500">· {DEMO_CODE}</span></div>
        <F l="Username or email"><In value={u} onChange={(e) => setU(e.target.value)} autoComplete="off" /></F>
        <F l="Password"><In autoFocus type="password" value={p} onChange={(e) => setP(e.target.value)} autoComplete="off" /></F>
        {err && <p role="alert" className="text-sm text-rose-400">{err}</p>}
        <div className="p-3 rounded-xl bg-amber-500/10 text-sm text-amber-300 flex items-center justify-between gap-2"><span>Demo password: <b>{d.p}</b></span><button type="button" className="btn btn-a btn-sm" onClick={() => setP(d.p)}>Use</button></div>
      </form>
    </Modal>
  );
}
export const openDemo = (d: (typeof DEMOS)[number]) => openModal(<DemoSignIn d={d} />);

export function SchoolPortal({ code }: { code: string }) {
  const ready = usePublicPage(), login = useLogin(code), r = ready ? REG.find((x) => x.code === code) : undefined;
  const router = useRouter();
  return (
    <div className="min-h-dvh flex flex-col">
      <div className="hero-bg"><div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 on-brand"><Brand c="text-lg" logo="w-9 h-9" /><div className="flex items-center gap-2"><TopCtl /><button onClick={() => router.push('/')} className="btn btn-ghost"><Ic n="left" /><span className="hidden sm:inline">EduFlow home</span></button></div></div>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-28 on-brand"><p className="text-sm text-slate-300">School portal</p><h1 className="text-3xl md:text-5xl font-extrabold text-white mt-2 leading-tight">{!ready ? 'Loading…' : r ? r.name : 'School not found'}</h1>
          {r && <div className="mt-7"><p className="text-sm font-semibold text-slate-200 mb-3">Choose your portal</p><PortalTabs v={login.v.portal} on={login.pick} /></div>}
          {ready && <p className="text-sm text-slate-300 mt-3 max-w-xl">{r ? 'Sign in with the username and password your school gave you. Teachers, parents and the accountant each see their own portal.' : 'This school link is not valid on this device. Check the link with your school office.'}</p>}</div></div>
      <div className="max-w-md w-full mx-auto px-4 sm:px-6 -mt-14 pb-16 relative">
        {r && <SignInCard login={login} lock demo={code === DEMO_CODE} sub="Enter your username (or email) and password." foot={<p className="text-xs text-slate-500 mt-4">Forgot your password? Ask the school office to reset it.</p>} />}
        {ready && !r && <div className="glass-panel rounded-2xl p-6 text-center space-y-3"><p className="text-sm text-slate-400">We could not find a school with code <b className="text-white">{code}</b>.</p><button onClick={() => router.push('/')} className="btn btn-p">Go to EduFlow home</button></div>}
      </div>
    </div>
  );
}
