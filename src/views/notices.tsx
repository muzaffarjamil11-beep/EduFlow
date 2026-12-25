'use client';
import { askBroadcast, editNotice, openNoticeForm } from '@/components/notice';
import { Badge, confirmBox, Head, Ic, T, WeekHead } from '@/components/ui';
import { audLabel, canNotice, NTC, visibleNotices } from '@/lib/core';
import { DB, save, setUI, UI } from '@/lib/store';
import { addMonths, curMonth, fmtDate, monthCells, monthLabel, TODAY } from '@/lib/util';

export function Notices() {
  const f = UI.noticeFilter, m = UI.calMonth || curMonth(), all = visibleNotices(), edit = canNotice(), list = all.filter((n) => f === 'ALL' || n.type === f).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <Head t="Campus Events & Notices" s={edit ? 'Broadcast exam schedules, Sports Days, holidays and Parent-Teacher Meetings (PTM).' : 'Exam schedules, Sports Days, holidays and Parent-Teacher Meetings (PTM).'}>{edit && <button onClick={openNoticeForm} className="btn btn-p"><Ic n="plus" /> <span>New Announcement</span></button>}</Head>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
        <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-slate-800 h-fit"><div className="flex items-center justify-between mb-3"><button aria-label="Previous month" onClick={() => setUI({ calMonth: addMonths(m, -1) })} className="btn btn-s btn-sm"><Ic n="left" c="w-3.5 h-3.5" /></button><p className="font-bold text-slate-200 text-sm">{monthLabel(m)}</p><button aria-label="Next month" onClick={() => setUI({ calMonth: addMonths(m, 1) })} className="btn btn-s btn-sm"><Ic n="right" c="w-3.5 h-3.5" /></button></div>
          <div className="grid grid-cols-7 gap-1"><WeekHead />{monthCells(m).map((d, i) => { if (!d) return <div key={i} />; const ev = all.filter((x) => x.date === d); return <div key={i} title={ev.map((e) => e.title).join(', ') || undefined} className={`aspect-square rounded-lg flex flex-col items-center justify-center text-[11px] ${d === TODAY() ? 'ring-1 ring-indigo-400 text-white font-bold' : 'text-slate-400'} ${ev.length ? 'bg-indigo-500/15' : ''}`}>{+d.slice(8)}{ev.length > 0 && <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${T[NTC[ev[0].type]].bar}`} />}</div>; })}</div></div>
        <div className="lg:col-span-2 space-y-4 min-w-0"><div className="flex flex-wrap gap-2">{['ALL', ...Object.keys(NTC)].map((t) => <button key={t} aria-pressed={t === f} onClick={() => setUI({ noticeFilter: t })} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${t === f ? 'bg-indigo-600 !text-white' : 'bg-slate-900 text-slate-400 hover:bg-slate-800'}`}>{t === 'ALL' ? 'All' : t}</button>)}</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{list.map((x) => <article key={x.id} className="glass-card p-5 rounded-2xl border border-slate-800 space-y-2.5 flex flex-col"><div className="flex items-center justify-between"><Badge c={NTC[x.type]}><span className="uppercase">{x.type}</span></Badge><span className="text-[10px] text-slate-500">{audLabel(x.audience)}</span></div><h3 className="font-bold text-white text-sm">{x.title}</h3><p className="text-xs text-slate-400 flex-1 whitespace-pre-line">{x.body}</p><div className="flex items-center justify-between pt-1 gap-2"><p className="text-xs text-indigo-400 font-semibold flex items-center gap-1"><Ic n="cal" c="w-3.5 h-3.5" /> {fmtDate(x.date)}</p>{edit && <div className="flex gap-1.5"><button onClick={() => askBroadcast(x)} className="btn btn-g btn-sm" title="Broadcast on WhatsApp" aria-label="Broadcast on WhatsApp"><Ic n="chat" c="w-3 h-3" /></button><button onClick={() => editNotice(x)} className="btn btn-s btn-sm" title="Edit" aria-label="Edit"><Ic n="edit" c="w-3 h-3" /></button><button title="Delete" aria-label="Delete" onClick={() => confirmBox('Delete announcement', 'Remove this announcement for everyone?', () => { DB.notices = DB.notices.filter((n) => n !== x); save(); }, 'Delete', true)} className="btn btn-s btn-sm"><Ic n="trash" c="w-3 h-3" /></button></div>}</div></article>)}{!list.length && <p className="text-xs text-slate-500 md:col-span-2 text-center py-10">No notices.</p>}</div></div>
      </div>
    </>
  );
}
