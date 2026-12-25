'use client';
import { useRef } from 'react';
import { PrintDesign } from '@/components/print';
import { ThemePick } from '@/components/shell';
import { openUpgrade } from '@/components/upgrade';
import { Badge, Check, confirmBox, F, Head, Ic, In, Panel, useForm } from '@/components/ui';
import { NAV, navPreview, ROLES } from '@/lib/core';
import { fullAccess, LIMITS, onTrial, PLANS, trialLeft, used } from '@/lib/plans';
import { clearDocs } from '@/lib/files';
import { clearedSchool } from '@/lib/schools';
import { backupDone, clearOnline, fullCopy } from '@/lib/sync';
import { CLOUD, currentUser, DB, isBackup, save, setDB, setSession, toast } from '@/lib/store';
import { applyTheme, curMode } from '@/lib/theme';
import type { Role } from '@/lib/types';
import { download, fmtDate, plural, TODAY } from '@/lib/util';

const Tg = ({ l, s, k }: { l: string; s: string; k: 'whatsappOn' | 'autoAbsentAlert' | 'autoFine' }) => <Check checked={DB.school[k]} onChange={(e) => { DB.school[k] = e.target.checked; save(); toast(`${l}: ${e.target.checked ? 'ON' : 'OFF'}`); }}><b className="block text-xs text-slate-200">{l}</b><span className="text-[10px] text-slate-400">{s}</span></Check>;
function Profile() {
  const s = DB.school, f = useForm({ name: s.name, short: s.short, city: s.city, phone: s.phone, session: s.session, late: s.lateAfter, bank: s.bank });
  return <Panel t="School Profile"><form className="space-y-3" onSubmit={(e) => { e.preventDefault(); Object.assign(s, { name: f.s('name') || s.name, short: f.s('short') || s.short, city: f.s('city'), phone: f.s('phone'), session: f.s('session'), lateAfter: f.v.late || '08:00', bank: f.s('bank') }); save(); toast('School profile saved'); }}><div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><F l="School / College Name" c="sm:col-span-2"><In {...f.r('name')} /></F><F l="Short Name"><In {...f.r('short')} /></F><F l="Campus Code"><In value={s.code} disabled readOnly /></F><F l="City"><In {...f.r('city')} /></F><F l="Phone / WhatsApp"><In type="tel" {...f.r('phone')} /></F><F l="Academic Session"><In {...f.r('session')} /></F><F l="Late after (check-in)"><In type="time" {...f.r('late')} /></F><F l="Bank details on vouchers" c="sm:col-span-2"><In {...f.r('bank')} /></F></div><button className="btn btn-p">Save Profile</button></form></Panel>;
}
export function Settings() {
  const s = DB.school, on = s.whatsappOn, trial = onTrial(), n = used(), file = useRef<HTMLInputElement>(null);
  async function restore(f?: File) {
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (!isBackup(d)) throw 0;
      if (d.school.code !== s.code) return toast(`This backup belongs to another school (${d.school.code})`, 'err');
      confirmBox('Import backup', 'All current data will be replaced by this backup.', () => { const me = currentUser()!.username; setDB(d); const u = d.users.find((x) => x.username === me) || d.users.find((x) => x.role === 'principal')!; setSession(u.id); applyTheme(d.school.theme, curMode()); toast('Backup restored'); }, 'Import', true);
    } catch { toast('Invalid backup file', 'err'); } finally { if (file.current) file.current.value = ''; }
  }
  return (
    <>
      <Head t="WhatsApp & Auto-Rules" s="Configure the school profile, automated fines, notification rules, roles and subscription." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6 items-start">
        <div className="space-y-5 md:space-y-6 min-w-0"><Panel><div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4"><div className="flex items-center gap-3"><span className="text-emerald-400"><Ic n="chat" c="w-7 h-7" /></span><div><h3 className="font-bold text-slate-200 text-sm">WhatsApp</h3><p className={`text-[10px] ${on ? 'text-emerald-400' : 'text-rose-400'}`}>{on ? `${s.phone || "No phone number yet"} · one tap per message` : 'Disconnected'}</p></div></div><Badge c={on ? 'emerald' : 'rose'}>{on ? 'ONLINE' : 'OFFLINE'}</Badge></div><div className="space-y-3"><Tg l="WhatsApp Enabled" s="Shows WhatsApp buttons. SMS keeps working when this is off." k="whatsappOn" /><Tg l="Absent Alerts after Attendance" s="Opens the WhatsApp and SMS alerts as soon as attendance is submitted" k="autoAbsentAlert" /><Tg l={`Auto PKR ${s.finePerDay}/Day Late Fee Scheduler`} s={`Adds PKR ${s.finePerDay} fine daily after the ${s.dueDay}th of every month`} k="autoFine" /></div></Panel><Profile /><Panel t="Brand colour"><ThemePick /></Panel><PrintDesign /></div>
        <div className="space-y-5 md:space-y-6 min-w-0"><Panel t="SaaS Subscription"><div className="p-4 rounded-xl border border-indigo-500/40 bg-indigo-500/10 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold text-indigo-300">{trial ? 'Free trial' : DB.plan.name + ' plan'}</p><p className="text-lg font-black text-white">PKR {(trial ? 0 : PLANS.find((p) => p.name === DB.plan.name)?.price || 0).toLocaleString('en-US')} <span className="text-xs text-slate-400 font-normal">/ month</span></p><p className="text-[10px] text-slate-400">{trial ? `${plural(trialLeft(), 'day')} left · all Premium features included` : DB.plan.paidUntil ? `Paid until ${fmtDate(DB.plan.paidUntil)}` : 'Active subscription'}</p></div><button onClick={openUpgrade} className="btn btn-p">{trial ? 'Select Plan' : DB.plan.paidUntil ? 'Renew or change' : 'Change Plan'}</button></div><div className="grid grid-cols-3 gap-2 mt-3 text-center">{(['students', 'teachers', 'accountants'] as const).map((k) => <div key={k} className="p-2 rounded-lg bg-slate-900/60 border border-slate-800"><p className="text-[10px] text-slate-400 capitalize">{k}</p><p className="text-sm font-bold text-white">{n[k]} <span className="text-slate-500 font-normal">/ {fullAccess() ? '∞' : LIMITS[k]}</span></p></div>)}</div></Panel>
          <Panel t="Roles & Permissions"><div className="overflow-x-auto"><table className="w-full text-[11px]"><thead><tr className="text-slate-400"><th className="text-left py-1.5">Module</th>{Object.values(ROLES).map((r) => <th key={r.label} className="py-1.5 px-1">{r.short}</th>)}</tr></thead><tbody className="divide-y divide-slate-800/60">{Object.keys(NAV).map((k) => <tr key={k}><td className="py-1.5 text-slate-300">{NAV[k][0]}</td>{(Object.keys(ROLES) as Role[]).map((r) => { const y = navPreview(r).includes(k); return <td key={r} className={`text-center ${y ? 'text-emerald-400' : 'text-slate-600'}`}><span className="sr-only">{y ? 'Yes' : 'No'}</span><span aria-hidden="true">{y ? '●' : '–'}</span></td>; })}</tr>)}</tbody></table></div></Panel>
          <Panel t="Data & Backup"><p className="text-[11px] text-slate-400 mb-3">{CLOUD ? 'Your data is saved online and only your school can open it. Download a backup often. It does not include student documents (photos and PDFs).' : 'All prototype data lives in this browser only. The backup does not include student documents (photos and PDFs).'}</p><div className="flex flex-wrap gap-2"><button onClick={async () => { try { download(`eduflow-backup-${TODAY()}.json`, JSON.stringify(CLOUD ? await fullCopy() : DB), 'application/json'); backupDone(); toast('Backup downloaded. Keep it private, it contains personal data.'); } catch { toast('The backup could not be made. Please try again.', 'err'); } }} className="btn btn-s"><Ic n="download" /> <span>Export Backup</span></button>{!CLOUD && <button onClick={() => file.current?.click()} className="btn btn-s"><Ic n="upload" /> <span>Import Backup</span></button>}<input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Backup file" onChange={(e) => restore(e.target.files?.[0])} /><button onClick={() => confirmBox('Clear all school data', <>This permanently deletes every student, teacher, fee, mark, message, document and login of <b>{s.name}</b>. The school profile, classes, fee settings and your admin login stay. Export a backup first if you may need the data.</>, () => { if (CLOUD) { clearOnline().then(() => toast('School data cleared'), (e) => toast(e.shown ? e.message : 'The data could not be cleared. Please try again.', 'err')); return; } const me = currentUser()!.id; setDB(clearedSchool()); setSession(me); clearDocs(s.code).catch(() => toast('Student documents could not be deleted', 'err')); toast('School data cleared'); }, 'Delete everything', true)} className="btn btn-r"><Ic n="trash" /> <span>Clear School Data</span></button></div></Panel></div>
      </div>
    </>
  );
}
