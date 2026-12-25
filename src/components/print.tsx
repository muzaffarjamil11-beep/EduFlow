'use client';
import { useEffect, useRef, useState } from 'react';
import { DOC_ACCEPT, logoFrom } from '@/lib/files';
import { activeStudents, logAct } from '@/lib/core';
import { CARD, idCardHTML, SAMPLE } from '@/lib/print';
import { closePrint, DB, type PrintJob, save, toast } from '@/lib/store';
import { themeColor } from '@/lib/theme';
import type { Brand } from '@/lib/types';
import { Check, F, Ic, In, Panel, Sel } from './ui';

/** Edits stay until the page is reloaded, so closing the preview by mistake loses nothing. */
const edits = new Map<string, string>();
const PAGE = { p: 794, l: 1123 };

/** Every document opens here first: look at it, change the text if allowed, then print. */
export function PrintPreview({ job }: { job: PrintJob }) {
  const page = useRef<HTMLDivElement>(null), area = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const [edit, setEdit] = useState(false), [changed, setChanged] = useState(edits.has(job.html)), [fit, setFit] = useState(1), w = job.landscape ? PAGE.l : PAGE.p;
  useEffect(() => {
    page.current!.innerHTML = edits.get(job.html) || job.html;
    const f = () => setFit(Math.min(1, (area.current!.clientWidth - 24) / w)), prev = document.activeElement as HTMLElement | null, overflow = document.body.style.overflow;
    f(); addEventListener('resize', f); box.current?.focus(); document.body.style.overflow = 'hidden';
    return () => { removeEventListener('resize', f); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [job, w]);
  const reset = () => { page.current!.innerHTML = job.html; edits.delete(job.html); setChanged(false); };
  async function print() {
    let st = document.getElementById('pgStyle');
    if (!st) { st = document.createElement('style'); st.id = 'pgStyle'; document.head.appendChild(st); }
    st.textContent = `@page{size:A4 ${job.landscape ? 'landscape' : 'portrait'};margin:10mm}`;
    const out = document.getElementById('printableArea')!, title = document.title;
    out.innerHTML = page.current!.innerHTML;
    await Promise.all([...out.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
    if (changed) { logAct(`Text changed before printing: ${job.title}`, 'edit'); save(); }
    document.title = `${job.title} - ${DB.school.short}`; // suggested file name for "Save as PDF"
    window.print();
    document.title = title;
  }
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Print preview" className="fixed inset-0 z-[60] bg-slate-950 flex flex-col outline-none">
      {edit && <p className="px-3 sm:px-5 py-2 text-xs text-amber-300 bg-amber-500/10 shrink-0">Tap any text and type. Changes are only for this print, the saved record stays the same.</p>}
      <div ref={area} className="flex-1 overflow-auto p-3">
        <div className="mx-auto bg-white shadow-xl w-fit" style={{ zoom: edit ? Math.max(fit, 0.85) : fit }}>
          <div ref={page} data-notr className={`print-page ${edit ? 'editing' : ''}`} style={{ width: w, minHeight: job.landscape ? 700 : 1000 }} contentEditable={edit} suppressContentEditableWarning spellCheck={false}
            onInput={() => { edits.set(job.html, page.current!.innerHTML); setChanged(true); }}
            onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }} onDrop={(e) => e.preventDefault()} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-3 sm:px-5 py-3 shrink-0">
        <div className="min-w-0"><p className="font-bold text-white text-sm">Print preview</p><p className="text-[11px] text-slate-400 truncate">{job.title}</p></div>
        <div className="flex flex-wrap gap-2">{changed && <button onClick={reset} className="btn btn-s"><Ic n="refresh" /> <span>Undo changes</span></button>}{job.edit && <button aria-pressed={edit} onClick={() => { setEdit(!edit); if (!edit) setTimeout(() => page.current?.focus(), 50); }} className={`btn ${edit ? 'btn-g' : 'btn-s'}`}><Ic n={edit ? 'check' : 'edit'} /> <span>{edit ? 'Done' : 'Edit text'}</span></button>}<button onClick={print} className="btn btn-p"><Ic n="print" /> <span>Print now</span></button><button onClick={closePrint} aria-label="Close preview" className="btn btn-s"><Ic n="x" /></button></div>
      </div>
    </div>
  );
}

export function LogoPick({ v, on }: { v?: string; on: (logo: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const pick = (f?: File) => { if (ref.current) ref.current.value = ''; if (f) logoFrom(f).then(on, () => toast('This file is not a picture. Choose a JPG, PNG or WebP logo.', 'err')); };
  return (
    <div className="flex items-center gap-3"><div className="w-16 h-16 shrink-0 rounded-xl border border-slate-700 bg-white flex items-center justify-center overflow-hidden text-slate-400">{v ? <img src={v} alt="School logo" className="max-w-full max-h-full object-contain" /> : <Ic n="building" c="w-6 h-6" />}</div>
      <div className="min-w-0"><p className="text-xs text-slate-400 mb-2">Printed at the top of every document. JPG, PNG or WebP.</p><div className="flex flex-wrap gap-2"><button type="button" onClick={() => ref.current?.click()} className="btn btn-s btn-sm"><Ic n="upload" c="w-3.5 h-3.5" /> <span>{v ? 'Change logo' : 'Choose logo'}</span></button>{v && <button type="button" onClick={() => on('')} className="btn btn-s btn-sm">Remove logo</button>}</div></div>
      <input ref={ref} type="file" accept={DOC_ACCEPT.replace(',application/pdf', '')} className="hidden" aria-label="Logo file" onChange={(e) => pick(e.target.files?.[0])} /></div>
  );
}

const SHOW: [keyof typeof CARD, string][] = [['photo', 'Photo'], ['father', 'Father name'], ['cls', 'Class'], ['session', 'Session'], ['phone', 'Contact'], ['address', 'Address'], ['bform', 'B-Form']];
/** Settings: logo, watermark and the design of the student card. */
export function PrintDesign() {
  const b = DB.brand || {}, c = { ...CARD, ...b.card }, put = (p: Partial<Brand>) => { DB.brand = { ...DB.brand, ...p }; save(); }, card = (p: Partial<typeof CARD>) => put({ card: { ...DB.brand?.card, ...p } });
  const st = activeStudents()[0] || SAMPLE();
  return (
    <Panel t="Logo and print design"><div className="space-y-4">
      <LogoPick v={b.logo} on={(logo) => { put({ logo }); toast(logo ? 'Logo saved' : 'Logo removed'); }} />
      <F l="School name behind exam papers"><Sel value={b.mark || 'light'} onChange={(e) => put({ mark: e.target.value as Brand['mark'] })} o={[['light', 'Light'], ['dark', 'A little darker'], ['off', 'Off']]} /></F>
      <div className="pt-3 border-t border-slate-800 space-y-3"><p className="text-sm font-bold text-slate-200">Student card</p>
        <div className="grid sm:grid-cols-2 gap-3"><F l="Card title"><In value={c.title} maxLength={40} onChange={(e) => card({ title: e.target.value })} /></F><F l="Card colour"><div className="flex gap-2"><input type="color" aria-label="Card colour" className="h-9 w-14 rounded-lg bg-transparent cursor-pointer" value={c.color || hex(themeColor(DB.school.theme || 'indigo'))} onChange={(e) => card({ color: e.target.value })} />{c.color && <button type="button" onClick={() => card({ color: '' })} className="btn btn-s btn-sm">Use brand colour</button>}</div></F><F l="Text on the back" c="sm:col-span-2"><In value={c.note} maxLength={160} onChange={(e) => card({ note: e.target.value })} placeholder="If found, please return to the school." /></F></div>
        <div className="flex flex-wrap gap-x-4 gap-y-2">{SHOW.map(([k, l]) => <Check key={k} box={false} checked={!!c[k]} onChange={(e) => card({ [k]: e.target.checked })}>{l}</Check>)}</div>
        <div data-notr className="card-demo overflow-x-auto rounded-xl bg-white p-2" dangerouslySetInnerHTML={{ __html: idCardHTML(st) }} />
        <p className="text-[11px] text-slate-400">Print one card from the student profile, or a whole class from Student Profiles. The photo comes from the student&apos;s documents (type: Student photo).</p></div>
    </div></Panel>
  );
}
const hex = (rgb: string) => '#' + (rgb.match(/\d+/g) || []).slice(0, 3).map((x) => (+x).toString(16).padStart(2, '0')).join('');
