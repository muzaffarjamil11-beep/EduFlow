'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { logAct, S } from '@/lib/core';
import { addDocs, DOC_ACCEPT, DOC_TYPES, fileProblem, MAX_MB, type NewDoc, readDoc, removeDoc, sizeText } from '@/lib/files';
import { save, toast } from '@/lib/store';
import type { StudentDoc } from '@/lib/types';
import { fmtDate } from '@/lib/util';
import { Empty, F, Ic, Sel } from './ui';

/** Document type + file button. On a phone the button also offers the camera. */
function AddDoc({ on, busy }: { on: (d: NewDoc[]) => void; busy?: boolean }) {
  const [type, setType] = useState(DOC_TYPES[0]), ref = useRef<HTMLInputElement>(null);
  function pick(l: FileList | null) {
    const ok: NewDoc[] = [];
    for (const file of Array.from(l || [])) { const p = fileProblem(file); if (p) toast(`${file.name}: ${p}`, 'err'); else ok.push({ type, file }); }
    if (ref.current) ref.current.value = '';
    if (ok.length) on(ok);
  }
  return (
    <div className="flex flex-col sm:flex-row sm:items-end gap-2.5"><F l="Document type" c="flex-1"><Sel value={type} onChange={(e) => setType(e.target.value)} o={DOC_TYPES} /></F>
      <input ref={ref} type="file" multiple accept={DOC_ACCEPT} className="hidden" aria-label="Document file" onChange={(e) => pick(e.target.files)} />
      <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="btn btn-i"><Ic n="upload" /> <span>{busy ? 'Saving...' : 'Choose file or photo'}</span></button></div>
  );
}
const Row = ({ type, sub, thumb, children }: { type: string; sub: string; thumb?: string; children: ReactNode }) => (
  <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">{thumb ? <img src={thumb} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0" /> : <span className="w-11 h-11 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0"><Ic n="file" c="w-5 h-5" /></span>}
    <div className="flex-1 min-w-0"><p className="font-bold text-slate-200">{type}</p><p data-notr className="text-slate-500 truncate">{sub}</p></div><div className="flex gap-1.5 shrink-0">{children}</div></div>
);

/** Used inside the enrol form: files wait here until the student is saved. */
export function PickDocs({ list, set }: { list: NewDoc[]; set: (l: NewDoc[]) => void }) {
  return (
    <section className="p-3 sm:p-4 rounded-xl border border-slate-800 space-y-3"><div><h4 className="font-bold text-slate-100 text-sm">Documents (optional)</h4><p className="text-slate-400">{`B-Form, ID cards, result card and others. JPG, PNG or PDF, up to ${MAX_MB} MB each. You can also add them later from the profile.`}</p></div>
      <AddDoc on={(d) => set([...list, ...d])} />
      {list.map((d, i) => <Row key={i} type={d.type} sub={`${d.file.name} · ${sizeText(d.file.size)}`}><button type="button" aria-label={`Remove ${d.type}`} onClick={() => set(list.filter((_, k) => k !== i))} className="btn btn-s btn-sm"><Ic n="x" c="w-3.5 h-3.5" /></button></Row>)}
    </section>
  );
}

function Saved({ sid, d }: { sid: string; d: StudentDoc }) {
  const [url, setUrl] = useState<string | null>(), [ask, setAsk] = useState(false);
  useEffect(() => {
    let u = '', off = false;
    readDoc(d.id).then((b) => { if (off) return; if (b) u = URL.createObjectURL(b); setUrl(u || null); }, () => { if (!off) setUrl(null); });
    return () => { off = true; if (u) URL.revokeObjectURL(u); };
  }, [d.id]);
  const del = () => removeDoc(sid, d.id).then(() => { logAct(`Document removed: ${S(sid)?.name} (${d.type})`, 'trash'); save(); toast('Document deleted'); }, () => toast('Could not delete the document', 'err'));
  return (
    <Row type={d.type} thumb={url && d.mime.startsWith('image/') ? url : undefined} sub={url === null ? 'File is not in this browser' : `${d.name} · ${sizeText(d.size)} · ${fmtDate(d.date.slice(0, 10))}`}>
      {ask ? <><button type="button" onClick={() => setAsk(false)} className="btn btn-s btn-sm">Keep</button><button type="button" onClick={del} className="btn btn-r btn-sm">Delete</button></>
        : <>{url && <><a href={url} target="_blank" rel="noopener" className="btn btn-i btn-sm" aria-label={`Open ${d.type}`}><Ic n="eye" c="w-3.5 h-3.5" /></a><a href={url} download={d.name} className="btn btn-s btn-sm" aria-label={`Download ${d.type}`}><Ic n="download" c="w-3.5 h-3.5" /></a></>}<button type="button" onClick={() => setAsk(true)} className="btn btn-s btn-sm" aria-label={`Delete ${d.type}`}><Ic n="trash" c="w-3.5 h-3.5" /></button></>}
    </Row>
  );
}
/** Documents tab of the student profile. */
export function StudentDocs({ sid }: { sid: string }) {
  const [busy, setBusy] = useState(false), docs = S(sid)?.docs || [];
  const add = (l: NewDoc[]) => { setBusy(true); addDocs(sid, l).then(() => toast(l.length > 1 ? `${l.length} documents saved` : 'Document saved'), () => toast('Documents could not be saved in this browser', 'err')).finally(() => setBusy(false)); };
  return <div className="space-y-3"><AddDoc on={add} busy={busy} />{docs.map((d) => <Saved key={d.id} sid={sid} d={d} />)}{!docs.length && <Empty>No documents yet.</Empty>}<p className="text-slate-500">Only the admin and the class incharge can see these documents.</p></div>;
}
