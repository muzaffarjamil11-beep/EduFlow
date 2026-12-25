'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { can, clsShort, isAdmin, meLabel, meName, myClass, NAV, navOf, role, upcoming, visibleStudents } from '@/lib/core';
import { onTrial, paidLeft, planOver, trialLeft } from '@/lib/plans';
import { changePassword, go, homeView, setRouter, signOut } from '@/lib/session';
import { STATE } from '@/lib/sync';
import { CLOUD, closeModal, currentUser, DB, lastCode, MODAL, openModal, save, toast, useReady } from '@/lib/store';
import { applyTheme, curMode, themeColor, THEMES } from '@/lib/theme';
import { ago, fmtDate, plural } from '@/lib/util';
import { InstallButton } from './install';
import { openProfile } from './people';
import { TopCtl } from './public';
import { Av, F, Ic, In, Logo, Modal, Pw } from './ui';
import { openUpgrade, TrialOver } from './upgrade';

const TABS: Record<string, [string, string][]> = {
  principal: [['dashboard', 'Home'], ['attendance', 'Attendance'], ['students', 'Students'], ['fees', 'Fees']],
  accountant: [['adash', 'Home'], ['fees', 'Fees'], ['teachers', 'Salaries'], ['students', 'Students']],
  teacher: [['tdash', 'Home'], ['myclass', 'My Class'], ['attendance', 'Attendance'], ['tmarks', 'Marks'], ['syllabus', 'Syllabus'], ['timetable', 'Timetable']],
  parent: [['sdash', 'Home'], ['sdiary', 'Diary'], ['sfees', 'Fees'], ['timetable', 'Timetable'], ['notices', 'Events']],
};

function ForcePass() {
  const [a, setA] = useState(''), [b, setB] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return (
    <Modal t="Set your own password" i="lock" size="max-w-sm" lock foot={<><button className="btn btn-s" onClick={signOut}>Sign out</button><button form="fpForm" disabled={busy} className="btn btn-p">{busy ? 'Saving...' : 'Save password'}</button></>}>
      <form id="fpForm" className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (busy) return; setBusy(true); const m = await changePassword(a, b); setBusy(false); setErr(m || ''); if (!m) { closeModal(); toast('Password updated'); } }}>
        <p className="text-slate-400">You signed in with a temporary password. Choose a new password to continue.</p>
        <F l="New password"><Pw autoFocus value={a} onChange={(e) => setA(e.target.value)} autoComplete="new-password" /></F>
        <F l="Confirm new password"><Pw value={b} onChange={(e) => setB(e.target.value)} autoComplete="new-password" /></F>
        {err && <p role="alert" className="text-rose-400">{err}</p>}
      </form>
    </Modal>
  );
}

/** Button with a panel that closes on outside click or Escape. */
function Drop({ btn, label, c, w, onOpen, children }: { btn: ReactNode; label: string; c: string; w: string; onOpen?: () => void; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="relative" ref={ref}><button aria-expanded={open} aria-label={label} title={label} onClick={() => { if (!open) onOpen?.(); setOpen(!open); }} className={c}>{btn}</button>
      {open && <div className={`fixed sm:absolute inset-x-3 sm:inset-x-auto sm:right-0 top-16 sm:top-full sm:mt-2 ${w} glass-panel !bg-slate-900 rounded-xl border border-slate-700 shadow-2xl pop z-30`}>{children(() => setOpen(false))}</div>}</div>
  );
}

function Search() {
  const [q, setQ] = useState(''), ref = useRef<HTMLDivElement>(null), s = q.trim().toLowerCase(), digits = s.replace(/\s/g, '');
  useEffect(() => { const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setQ(''); }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f); }, []);
  const ss = s ? visibleStudents().filter((x) => x.name.toLowerCase().includes(s) || x.id.includes(s) || x.father.toLowerCase().includes(s) || x.phone.replace(/\s/g, '').includes(digits)).slice(0, 6) : [];
  const tt = s && can('teachers') ? DB.teachers.filter((t) => t.name.toLowerCase().includes(s) || t.dept.toLowerCase().includes(s)).slice(0, 3) : [];
  const row = (k: string, n: string, sub: string, on: () => void) => <button key={k} onClick={() => { setQ(''); on(); }} className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800 text-left text-xs"><Av name={n} /><span className="min-w-0"><span className="block font-bold text-slate-200 truncate">{n}</span><span className="block text-slate-400 truncate">{sub}</span></span></button>;
  return (
    <div className="relative w-full min-w-0" ref={ref}><span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"><Ic n="search" /></span>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setQ('')} aria-label="Search" placeholder="Search students, roll no, guardian, teachers..." className="inp !pl-10 !py-2.5" />
      {s && <div className="absolute top-full mt-2 left-0 right-0 glass-panel !bg-slate-900 rounded-xl border border-slate-700 shadow-2xl overflow-hidden pop z-30">{ss.map((x) => row(x.id, x.name, `Roll ${x.id} · ${clsShort(x.classId)} · ${x.father}`, () => openProfile(x.id)))}{tt.map((t) => row(t.id, t.name, `Faculty · ${t.dept}`, () => go('teachers')))}{!ss.length && !tt.length && <p className="p-4 text-xs text-slate-500">No matches found</p>}</div>}</div>
  );
}

function Sidebar({ view, open, close }: { view: string; open: boolean; close: () => void }) {
  const left = trialLeft(), trial = onTrial(), paid = paidLeft();
  let last = '';
  return (
    <>
      {open && <div onClick={close} className="fixed inset-0 bg-black/60 z-30 lg:hidden" />}
      <aside id="sidebar" className={`side-premium fixed lg:static inset-y-0 left-0 z-40 w-[17rem] lg:w-60 xl:w-[17rem] flex flex-col shrink-0 lg:translate-x-0 transition-transform ${open ? 'translate-x-0' : '-translate-x-full max-lg:invisible'}`}>
        <div className="px-5 pt-6 pb-4 flex items-center gap-3"><Logo /><div className="flex-1"><p className="font-extrabold text-lg text-white tracking-wide">EduFlow<span className="text-indigo-400">.pk</span></p><p className="text-[9px] text-slate-400 font-medium tracking-wider uppercase">Pakistani School &amp; College ERP</p></div><button onClick={close} aria-label="Close menu" className="lg:hidden user-out"><Ic n="x" /></button></div>
        <nav aria-label="Modules" className="px-3 pb-3 space-y-0.5 text-[13px] font-semibold flex-1 overflow-y-auto">
          {navOf().map((id) => { const [l, i, g] = NAV[id], h = g !== last; last = g; return <div key={id}>{h && <p className="nav-group">{g}</p>}<button onClick={() => { close(); go(id); }} aria-current={view === id ? 'page' : undefined} className={`nav-item ${view === id ? 'on' : ''}`}><span className="nav-ico"><Ic n={i} c="w-[18px] h-[18px]" /></span><span>{l}</span>{view === id && <span className="nav-dot" />}</button></div>; })}
        </nav>
        <div className="px-3 pb-3 pt-2 space-y-3">
          <div className="plan-card p-4 rounded-2xl text-xs">{isAdmin()
            ? <><div className="flex items-center justify-between mb-2"><span className="plan-badge">{trial ? 'Free trial' : `${DB.plan.name} plan`}</span><span className="text-[11px] text-slate-300">{trial ? `${plural(left, 'day')} left` : paid === null ? 'Active' : paid < 0 ? 'Please renew' : `${plural(paid, 'day')} left`}</span></div><div className="flex items-center gap-2 min-w-0">{DB.brand?.logo && <img src={DB.brand.logo} alt="" className="w-8 h-8 rounded-lg bg-white object-contain p-0.5 shrink-0" />}<p className="font-bold text-white text-sm truncate">{DB.school.short}</p></div><p className="text-slate-400 text-[11px] mb-3">{DB.school.code}</p><button onClick={openUpgrade} className="plan-btn"><Ic n="crown" /> <span>{trial ? 'Upgrade plan' : 'Manage plan'}</span></button></>
            : <><div className="flex items-center gap-2 min-w-0">{DB.brand?.logo && <img src={DB.brand.logo} alt="" className="w-8 h-8 rounded-lg bg-white object-contain p-0.5 shrink-0" />}<p className="font-bold text-white text-sm truncate">{DB.school.short}</p></div><p className="text-slate-400 text-[11px] truncate">{DB.school.name}</p></>}</div>
          <div className="user-card flex items-center gap-3 min-w-0"><Av name={meName()} c="w-9 h-9 text-xs" /><div className="min-w-0 flex-1"><p className="text-[13px] font-bold text-white truncate">{meName()}</p><p className="text-[11px] text-slate-400 truncate">{meLabel()}</p></div><button onClick={signOut} title="Sign out" aria-label="Sign out" className="user-out"><Ic n="logout" /></button></div>
        </div>
      </aside>
    </>
  );
}

const ICO = 'w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center relative';
function Header({ view, menu }: { view: string; menu: () => void }) {
  const router = useRouter(), admin = isAdmin(), unread = admin ? DB.activity.filter((a) => new Date(a.ts).getTime() > (DB.seen || 0)).length : 0, atHome = view === navOf()[0];
  const seen = () => { if (admin && unread) { DB.seen = new Date(DB.activity[0].ts).getTime(); save(); } };
  const search = role() === 'principal' || role() === 'accountant' || !!myClass();
  return (
    <header className="app-header h-16 px-3 sm:px-4 md:px-6 flex items-center justify-between shrink-0 z-20 gap-2 sm:gap-3">
      <div className="flex items-center gap-2 sm:gap-4 flex-1 max-w-2xl min-w-0">
        <button onClick={menu} aria-label="Open menu" className="lg:hidden text-slate-300 hover:text-white p-1"><Ic n="menu" c="w-6 h-6" /></button>
        {!atHome && <button onClick={() => (history.length > 1 ? router.back() : go(navOf()[0]))} title="Go back" aria-label="Go back" className="hidden sm:flex h-9 px-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white items-center gap-1.5 shrink-0 text-xs font-semibold"><Ic n="left" /><span className="hidden lg:inline">Back</span></button>}
        <h1 className={`${search ? 'hidden xl:block' : ''} text-sm sm:text-base font-bold text-white truncate shrink-0`}>{NAV[view][0]}</h1>
        {search && <Search />}
      </div>
      <div className="flex items-center gap-2 md:gap-3 shrink-0">
        {can('messages') && <button onClick={() => go('messages')} className="hidden lg:flex btn btn-g"><Ic n="chat" /> <span>WhatsApp Center</span></button>}
        {CLOUD && STATE !== 'ok' && <span role="status" className={`text-[10px] sm:text-xs font-semibold ${STATE === 'offline' ? 'text-rose-400' : 'text-slate-400'}`}>{STATE === 'offline' ? 'Not saved' : 'Saving...'}</span>}
        <TopCtl compact />
        {admin && <Drop label="Brand colour" c={`${ICO} !hidden sm:!flex`} w="sm:w-72" btn={<Ic n="palette" />}>{(close) => <div className="p-4"><p className="text-sm font-bold text-slate-100 mb-1">Brand colour</p><p className="text-xs text-slate-400 mb-3">Everyone in your school sees this colour.</p><ThemePick after={close} /></div>}</Drop>}
        <Drop label={admin ? 'Recent Activity' : 'Upcoming Events'} c={ICO} w="sm:w-80" onOpen={seen} btn={<><Ic n="bell" />{unread > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-[9px] font-bold flex items-center justify-center" style={{ color: '#fff' }}>{Math.min(unread, 9)}</span>}</>}>
          {(close) => <><p className="px-4 py-3 border-b border-slate-800 text-xs font-bold text-slate-200">{admin ? 'Recent Activity' : 'Upcoming Events'}</p><div className="max-h-72 overflow-y-auto divide-y divide-slate-800/60">
            {(admin ? DB.activity.slice(0, 10).map((a) => ({ i: a.icon, t: a.text, s: ago(a.ts) })) : upcoming(6).map((n) => ({ i: 'cal', t: n.title, s: fmtDate(n.date) }))).map((a, i) => <div key={i} className="px-4 py-2.5 flex gap-3 text-xs"><span className="text-indigo-400 mt-0.5"><Ic n={a.i} /></span><div><p className="text-slate-200">{a.t}</p><p className="text-[10px] text-slate-500">{a.s}</p></div></div>)}
            {admin && !DB.activity.length && <p className="p-4 text-slate-500 text-xs">No activity yet</p>}</div>{!admin && <button className="btn btn-s w-full !rounded-t-none" onClick={() => { close(); go('notices'); }}>Events & Notices</button>}</>}</Drop>
        <Drop label="Account" c="flex items-center gap-3 text-left sm:border-l border-slate-800 sm:pl-3" w="sm:w-56" btn={<><span className="text-right hidden xl:block"><span className="block text-xs font-bold text-slate-200">{meName()}</span><span className="block text-[10px] text-slate-400">{meLabel()}</span></span><Av name={meName()} c="w-9 h-9 text-xs" /></>}>
          {() => <div className="p-1.5 text-xs"><div className="px-3 py-2"><p className="font-bold text-slate-100 truncate">{meName()}</p><p className="text-[11px] text-slate-400">{meLabel()}</p><p className="text-[10px] text-slate-500 mt-0.5">{DB.school.short} · {DB.school.code}</p></div><div className="border-t border-slate-800 my-1" /><InstallButton className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800 text-left text-slate-200" /><button onClick={signOut} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800 text-left text-rose-400"><Ic n="logout" /><span>Sign out</span></button></div>}</Drop>
      </div>
    </header>
  );
}
export const ThemePick = ({ after }: { after?: () => void }) => (
  <div className="grid grid-cols-3 sm:grid-cols-3 gap-2">{Object.entries(THEMES).map(([k, t]) => <button key={k} aria-pressed={k === DB.school.theme} onClick={() => { DB.school.theme = k; applyTheme(k, curMode()); save(); after?.(); toast('Brand colour changed'); }} className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border ${k === DB.school.theme ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-800 hover:bg-slate-800'}`}><span className="w-7 h-7 rounded-full" style={{ background: themeColor(k) }} /><span className="text-[11px] text-slate-300">{t.name}</span></button>)}</div>
);

export function Shell({ children }: { children: ReactNode }) {
  const ready = useReady(), router = useRouter(), path = usePathname(), view = path.split('/')[2] || '', [menu, setMenu] = useState(false), main = useRef<HTMLDivElement>(null);
  const u = ready ? currentUser() : null, ok = !!u && u.active, allowed = ok && can(view), must = ok && u.must, r = u?.role;
  useEffect(() => { setRouter((x) => router.push(x)); }, [router]);
  useEffect(() => {
    if (!ready) return;
    if (!ok) { if (currentUser()) signOut(); else router.replace(lastCode() ? '/s/' + lastCode() : '/'); }
    else if (!allowed) router.replace(homeView());
  }, [ready, ok, allowed, router]);
  useEffect(() => { if (must && !MODAL?.locked) openModal(<ForcePass />, true); }, [must]);
  useEffect(() => { document.body.classList.toggle('easy', !!r && r !== 'principal'); return () => document.body.classList.remove('easy'); }, [r]);
  useEffect(() => { main.current?.scrollTo(0, 0); }, [path]);
  if (!allowed) return <div className="h-dvh flex items-center justify-center"><span className="loader" role="status" aria-label="Loading" /></div>;
  if (planOver()) return <TrialOver />;
  const tabs = TABS[r!].filter(([k]) => can(k)).slice(0, 4);
  return (
    <div className="h-dvh flex overflow-hidden">
      <Sidebar view={view} open={menu} close={() => setMenu(false)} />
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header view={view} menu={() => setMenu(true)} />
        <div ref={main} id="content" key={u.id} className="content-area flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 xl:p-8 space-y-5 md:space-y-6">{children}</div>
      </main>
      <nav className="tabbar" aria-label="Quick access">{tabs.map(([k, l]) => <button key={k} className={k === view ? 'on' : ''} onClick={() => go(k)}><Ic n={NAV[k][1]} c="w-5 h-5" /><span>{l}</span></button>)}<button onClick={() => setMenu(true)}><Ic n="menu" c="w-5 h-5" /><span>Menu</span></button></nav>
    </div>
  );
}
