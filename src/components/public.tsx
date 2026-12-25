'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { homeView, ROLE_OPTS, setRouter, signIn, type PortalKey } from '@/lib/session';
import { findSchool } from '@/lib/sync';
import { CLOUD, currentUser, DB, emit, lastCode, REG, useReady, useStore } from '@/lib/store';
import { applyTheme, curLang, curMode, curTheme, storeLang, themeColor, THEMES } from '@/lib/theme';
import { Brand, Cancel, F, Ic, In, Modal, Pw } from './ui';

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
export function SignInCard({ login, sub, lock, foot }: { login: ReturnType<typeof useLogin>; sub: string; lock?: boolean; foot?: ReactNode }) {
  const { v, up } = login, ro = ROLE_OPTS.find((x) => x.k === v.portal)!, ready = useReady();
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => setErr(''), [v.portal]);
  const me = ready ? currentUser() : null;
  return (
    <>
      <div className="glass-panel rounded-2xl p-5 sm:p-7 shadow-xl">
        <div className="flex items-center gap-3 mb-1"><span className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 shrink-0"><Ic n={ro.i} c="w-5 h-5" /></span><h3 className="text-xl font-bold text-white">{`Sign in as ${ro.t}`}</h3></div>
        <p className="text-sm text-slate-400 mt-2 mb-5">{sub}</p>
        {me && <a href={homeView()} className="btn btn-i w-full mb-4 !whitespace-normal">Continue as {me.name} <Ic n="arrow" /></a>}
        <form className="space-y-3.5" onSubmit={(e) => { e.preventDefault(); if (busy) return; setBusy(true); void signIn(v.code || (lock ? '' : lastCode()), v.user, v.pass, v.portal).then((m) => setErr(m || '')).finally(() => setBusy(false)); }}>
          <F l="School code">{lock
            ? <span className="inp !flex items-center justify-between"><b className="tracking-wider">{v.code}</b><Ic n="lock" c="w-3.5 h-3.5 text-slate-500" /></span>
            : <In id="liCode" value={v.code} onChange={(e) => up({ code: e.target.value })} placeholder="PK-XXX-000" autoComplete="off" style={{ textTransform: 'uppercase' }} />}</F>
          <F l={`${ro.t} username`}><In value={v.user} onChange={(e) => up({ user: e.target.value })} autoComplete="username" autoCapitalize="none" placeholder={ro.ph} /></F>
          <p className="text-xs text-slate-500 !mt-1.5">{ro.hint}</p>
          <F l="Password"><Pw value={v.pass} onChange={(e) => up({ pass: e.target.value })} autoComplete="current-password" placeholder="Your password" /></F>
          {err && <p role="alert" className="text-sm text-rose-400">{err}</p>}
          <button disabled={!ready || busy} className="btn btn-p w-full !py-3 !text-sm">{busy ? 'Signing in...' : `Sign in as ${ro.t}`}</button>
        </form>
        {foot}
      </div>
    </>
  );
}
export function SchoolPortal({ code }: { code: string }) {
  const booted = usePublicPage(), [asked, setAsked] = useState(!CLOUD), ready = booted && asked, login = useLogin(code);
  useEffect(() => { if (CLOUD) findSchool(code).catch(() => null).then(() => setAsked(true)); }, [code]);
  const r = ready ? REG.find((x) => x.code === code) : undefined;
  const router = useRouter();
  return (
    <div className="min-h-dvh flex flex-col">
      <div className="hero-bg"><div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 on-brand"><Brand c="text-lg" logo="w-9 h-9" /><div className="flex items-center gap-2"><TopCtl /><button onClick={() => router.push('/')} className="btn btn-ghost"><Ic n="left" /><span className="hidden sm:inline">EduFlow home</span></button></div></div>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-28 on-brand"><p className="text-sm text-slate-300">School portal</p><h1 className="text-3xl md:text-5xl font-extrabold text-white mt-2 leading-tight">{!ready ? 'Loading…' : r ? r.name : 'School not found'}</h1>
          {r && <div className="mt-7"><p className="text-sm font-semibold text-slate-200 mb-3">Choose your portal</p><PortalTabs v={login.v.portal} on={login.pick} /></div>}
          {ready && <p className="text-sm text-slate-300 mt-3 max-w-xl">{r ? 'Sign in with the username and password your school gave you. Teachers, parents and the accountant each see their own portal.' : 'This school link is not valid. Check the link with your school office.'}</p>}</div></div>
      <div className="max-w-md w-full mx-auto px-4 sm:px-6 -mt-14 pb-16 relative">
        {r && <SignInCard login={login} lock sub="Enter your username (or email) and password." foot={<p className="text-xs text-slate-500 mt-4">Forgot your password? Ask the school office to reset it. School admins can ask <a href="/contact" className="text-indigo-400 hover:underline">EduFlow support</a>.</p>} />}
        {ready && !r && <div className="glass-panel rounded-2xl p-6 text-center space-y-3"><p className="text-sm text-slate-400">We could not find a school with code <b className="text-white">{code}</b>.</p><button onClick={() => router.push('/')} className="btn btn-p">Go to EduFlow home</button></div>}
      </div>
    </div>
  );
}
