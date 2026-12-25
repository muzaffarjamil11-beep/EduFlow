'use client';
import { useRef, useState } from 'react';
import { Check, Chip, F, Ic, In, Panel, Sel, useForm } from '@/components/ui';
import { logAct, myAssign, role } from '@/lib/core';
import { markStyle, printHTML } from '@/lib/print';
import { openQuestions } from '@/components/questions';
import { bankOf, chaptersOf, type Kind, subjectsAll } from '@/lib/bank';
import type { Tagged } from '@/lib/questions';
import { currentUser, DB, emit, save, toast } from '@/lib/store';
import { ago, shuffle } from '@/lib/util';

interface Cfg { title: string; cls: string; sub: string; chs: number[]; tps: string[]; scope: string; board: string; time: string; mcq: number; shT: number; shA: number; loT: number; loA: number; key: boolean }
interface PaperDoc { cfg: Cfg; mcq: any[]; short: any[]; long: any[]; uid: string }
/** Last compiled paper: stays while the user visits other modules. */
let PAPER: PaperDoc | null = null;
const KINDS: Kind[] = ['mcq', 'short', 'long'];

const subjects = () => { const all = subjectsAll(), mine = role() === 'teacher' ? [...new Set(myAssign().map((a) => a.sub))].filter((x) => all.includes(x)) : []; return mine.length ? mine : all; };
function poolFor(sub: string, chs: number[], tps: string[]) {
  const ok = (x: Tagged) => !chs.length || (chs.includes(x.c) && (!tps.some((k) => k.startsWith(x.c + ':')) || tps.includes(x.c + ':' + x.t)));
  return Object.fromEntries(KINDS.map((k) => [k, bankOf(sub, k).filter(ok).map((x) => x.q)])) as Record<Kind, any[]>;
}
const counts = (o: Record<Kind, any[]>) => `${o.mcq.length} MCQ · ${o.short.length} Short · ${o.long.length} Long`;
const scopeText = (sub: string, chs: number[], tps: string[]) => !chs.length ? 'Full syllabus' : chs.map((i) => { const t = tps.filter((x) => x.startsWith(i + ':')).map((x) => chaptersOf(sub)[i].t[+x.split(':')[1]]); return `Chapter ${i + 1}: ${chaptersOf(sub)[i].n}${t.length ? ` (${t.join(', ')})` : ''}`; }).join(' · ');

const Bar = ({ en, ur, mt }: { en: string; ur: string; mt: number }) => <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #000', borderBottom: '1px solid #000', padding: '3px 0', margin: `${mt}px 0 6px`, fontWeight: 'bold', gap: 8 }}><span>{en}</span><span className="urdu" lang="ur" style={{ fontSize: 12 }}>{ur}</span></div>;
function Sheet({ p }: { p: PaperDoc }) {
  const c = p.cfg, L = ['a', 'b', 'c', 'd'], R = ['i', 'ii', 'iii', 'iv', 'v', 'vi'];
  function swap(t: Kind, i: number) {
    const id = (q: any) => (t === 'mcq' ? q[0] : q), left = poolFor(c.sub, c.chs, c.tps)[t].filter((b) => !p[t].some((x) => id(x) === id(b)));
    if (!left.length) return toast('No unused questions left in this chapter scope', 'warn');
    p[t] = p[t].map((x, j) => (j === i ? left[Math.floor(Math.random() * left.length)] : x)); emit();
  }
  const Sw = ({ t, i }: { t: Kind; i: number }) => <button className="noprint" onClick={() => swap(t, i)} title="Swap this question" aria-label="Swap this question" style={{ border: '1px solid #bbb', borderRadius: 4, fontSize: 12, padding: '0 6px', marginLeft: 6, color: '#555', background: '#f5f5f5' }}>↻</button>;
  const P = { margin: '2px 0 6px' };
  return (
    <div className="paper" data-doc={`${c.title} ${c.sub}`} style={{ padding: 'clamp(14px,3vw,26px)', fontSize: 13, lineHeight: 1.6, ...markStyle() }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, textAlign: 'center', borderBottom: '2px solid #000', paddingBottom: 8, marginBottom: 10 }}>{DB.brand?.logo && <img src={DB.brand.logo} alt="" style={{ width: 72, height: 72, objectFit: 'contain', flexShrink: 0 }} />}<div style={{ minWidth: 0 }}><div style={{ fontSize: 18, fontWeight: 'bold', textTransform: 'uppercase' }}>{DB.school.name}</div><div style={{ fontSize: 14, fontWeight: 'bold' }}>{c.title}</div><div>{c.board} Pattern · {c.cls} · <b>{c.sub}</b></div>{c.scope !== 'Full syllabus' && <div style={{ fontSize: 12 }}>{c.scope}</div>}</div></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span>Time Allowed: <b>{c.time}</b></span><span>Maximum Marks: <b>{c.mcq + c.shA * 2 + c.loA * 5}</b></span></div><div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}><span>Name: ____________________</span><span>Roll No: ________</span><span>Section: ______</span></div>
      {c.mcq > 0 && <><Bar en={`SECTION A: MULTIPLE CHOICE QUESTIONS (MCQs) [${c.mcq} Marks]`} ur="حصہ اول: معروضی سوالات" mt={0} /><p style={P}><b>Q.1</b> Choose the correct answer. ({c.mcq}×1 = {c.mcq})</p>{p.mcq.map((q, i) => <div key={i} style={{ marginBottom: 6 }}><b>{i + 1}.</b> {q[0]}<Sw t="mcq" i={i} /><div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 22px', marginLeft: 18 }}>{q[1].map((o: string, j: number) => <span key={j}>({L[j]}) {o}</span>)}</div></div>)}</>}
      {c.shT > 0 && <><Bar en={`SECTION B: SHORT QUESTIONS [${c.shA * 2} Marks]`} ur="حصہ دوم: مختصر سوالات" mt={12} /><p style={P}><b>Q.2</b> Attempt any <b>{c.shA}</b> of the following {c.shT} questions. ({c.shA}×2 = {c.shA * 2})</p>{p.short.map((q, i) => <div key={i} style={{ marginBottom: 4 }}><b>({R[i]})</b> {q}<Sw t="short" i={i} /></div>)}</>}
      {c.loT > 0 && <><Bar en={`SECTION C: DETAILED QUESTIONS [${c.loA * 5} Marks]`} ur="حصہ سوم: تفصیلی سوالات" mt={12} /><p style={P}>Attempt any <b>{c.loA}</b> of the following {c.loT} questions. ({c.loA}×5 = {c.loA * 5})</p>{p.long.map((q, i) => <div key={i} style={{ marginBottom: 6 }}><b>Q.{i + 3}</b> {q} <b>(5)</b><Sw t="long" i={i} /></div>)}</>}
      <div style={{ textAlign: 'center', marginTop: 14, fontStyle: 'italic' }}>*** End of Paper ***</div>
      {c.key && c.mcq > 0 && <div style={{ marginTop: 18, borderTop: '2px dashed #000', paddingTop: 8 }}><b>MCQ Answer Key (Teacher copy)</b><div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 18px' }}>{p.mcq.map((q, i) => <span key={i}>{i + 1}. ({L[q[2]]})</span>)}</div></div>}
    </div>
  );
}

export function Paper() {
  const subs = subjects(), uid = DB.school.code + currentUser()!.id, paper = PAPER?.uid === uid ? PAPER : null, last = paper?.cfg, out = useRef<HTMLDivElement>(null), [busy, setBusy] = useState(false), [typed, setTyped] = useState('');
  const [sub, setSub] = useState(last && subs.includes(last.sub) ? last.sub : subs[0]), [chs, setChs] = useState<number[]>(last?.chs || []), [tps, setTps] = useState<string[]>(last?.tps || []);
  const f = useForm({ title: last?.title || `Mid-Term Examination ${new Date().getFullYear()}`, cls: last?.cls || 'Class 9th', board: last?.board || 'BISE Lahore / Punjab', time: last?.time || '2 Hours', mcq: '8', shT: '6', shA: '4', loT: '3', loA: '2', key: last?.key || false });
  const ch = chaptersOf(sub), pool = poolFor(sub, chs, tps), none = KINDS.every((k) => !pool[k].length);
  const toggle = (i: number) => { if (chs.includes(i)) { setChs(chs.filter((x) => x !== i)); setTps(tps.filter((x) => !x.startsWith(i + ':'))); } else setChs([...chs, i].sort((a, b) => a - b)); };
  function addTyped() {
    const q = typed.trim().toLowerCase(), m = q.match(/^(?:ch(?:apter)?\.?\s*)?(\d+)(?::.*)?$/);
    if (!q) return;
    const i = m ? +m[1] - 1 : ch.findIndex((c) => c.n.toLowerCase().includes(q));
    if (!ch[i]) return toast(`No chapter matches "${typed}". Chapters: ${ch.map((c, k) => `${k + 1} ${c.n}`).join(', ')}`, 'warn');
    if (!chs.includes(i)) toggle(i);
    setTyped('');
  }
  function build(cfg: Cfg, msg: string, warn = false) {
    const p = poolFor(cfg.sub, cfg.chs, cfg.tps);
    setBusy(true);
    setTimeout(() => { PAPER = { cfg, uid, mcq: shuffle(p.mcq).slice(0, cfg.mcq), short: shuffle(p.short).slice(0, cfg.shT), long: shuffle(p.long).slice(0, cfg.loT) }; setBusy(false); save(); toast(msg, warn ? 'warn' : 'ok'); if (innerWidth < 1024) out.current?.scrollIntoView({ behavior: 'smooth' }); }, 400);
  }
  function compile() {
    const w = { mcq: +f.v.mcq, shT: +f.v.shT, shA: +f.v.shA, loT: +f.v.loT, loA: +f.v.loA };
    if (w.shA > w.shT) return toast('Short questions to attempt cannot exceed the total', 'err');
    if (w.loA > w.loT) return toast('Long questions to attempt cannot exceed the total', 'err');
    if (none) return toast('No questions match this chapter or topic selection', 'err');
    const mcq = Math.min(w.mcq, pool.mcq.length), shT = Math.min(w.shT, pool.short.length), loT = Math.min(w.loT, pool.long.length), less = mcq < w.mcq || shT < w.shT || loT < w.loT, scope = scopeText(sub, chs, tps);
    DB.papers = [{ title: `${sub} · ${scope.length > 38 ? scope.slice(0, 36) + '…' : scope}`, ts: new Date().toISOString() }, ...DB.papers].slice(0, 10); logAct(`Paper built: ${sub} (${scope})`, 'spark');
    build({ title: f.s('title'), cls: f.v.cls, sub, chs, tps, scope, board: f.v.board, time: f.v.time, key: f.v.key, mcq, shT, shA: Math.min(w.shA, shT), loT, loA: Math.min(w.loA, loT) }, less ? `Paper built from the ${mcq} MCQs, ${shT} short and ${loT} long questions available for this scope` : 'Paper compiled successfully', less);
  }
  return (
    <>
      <div className="glass-panel p-5 sm:p-6 rounded-2xl border border-indigo-500/20"><div className="flex items-center gap-3 mb-2"><span className="text-amber-400"><Ic n="spark" c="w-6 h-6" /></span><h2 className="text-xl font-bold text-white">Exam Paper Builder</h2></div><p className="text-xs text-slate-400">Build BISE Punjab and Federal board pattern papers from the full syllabus, a single chapter, or only the topics you tick. Choose a chapter and leave topics empty to get a paper on the whole chapter. Click ↻ beside any question to swap it.</p></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 md:gap-6">
        <Panel t="Paper Config" c="h-fit"><div className="space-y-3 text-xs"><F l="Exam Title"><In {...f.r('title')} /></F><div className="grid grid-cols-2 gap-3"><F l="Class"><Sel {...f.r('cls')} o={[...new Set(['Class 9th', 'Class 10th', 'F.Sc 1st Year', 'F.Sc 2nd Year', 'ICS 1st Year', 'ICS 2nd Year', ...DB.classes.map((c) => c.name)])]} /></F><F l="Subject"><Sel value={sub} onChange={(e) => { setSub(e.target.value); setChs([]); setTps([]); }} o={subs} /></F></div>
          <div><p className="text-sm font-semibold text-slate-200 mb-2">Which chapter?</p><form className="flex gap-2 mb-3" onSubmit={(e) => { e.preventDefault(); addTyped(); }}><In aria-label="Chapter name or number" list="ppCh" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type chapter name or number" /><datalist id="ppCh">{ch.map((c, i) => <option key={i} value={`Chapter ${i + 1}: ${c.n}`} />)}</datalist><button className="btn btn-s">Add</button></form><p className="text-[11px] text-slate-400 mb-2">Or tap to choose. Leave empty for the full syllabus.</p>
            <div className="space-y-2"><Chip c="w-full" on={!chs.length} set={() => { setChs([]); setTps([]); }}>Full syllabus <span className="font-normal opacity-80">· all {ch.length} chapters</span></Chip>{ch.map((c, i) => <Chip key={sub + i} c="w-full" on={chs.includes(i)} set={() => toggle(i)}><span className="block">Chapter {i + 1} · {c.n}</span><span className="block font-normal opacity-75 text-[10px]">{counts(poolFor(sub, [i], []))}</span></Chip>)}</div>
            {chs.length > 0 && <div className="mt-4"><p className="text-[11px] text-slate-400 mb-1"><span>Topics</span> <span className="text-slate-500">(optional)</span></p><p className="text-[10px] text-slate-500 mb-2">Leave every topic unticked to use the whole chapter. Tick topics only to narrow it down.</p>{chs.map((i) => <div key={i} className="mb-2"><p className="text-[11px] font-bold text-slate-300 mb-1">Chapter {i + 1}</p><div className="flex flex-wrap gap-1.5">{ch[i].t.map((tp, j) => { const k = i + ':' + j; return <Chip key={k} c="!px-2.5 !py-1.5 !rounded-lg" on={tps.includes(k)} set={() => setTps(tps.includes(k) ? tps.filter((x) => x !== k) : [...tps, k])}>{tp}</Chip>; })}</div></div>)}</div>}
            <div className="mt-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-300"><b>Questions available:</b> {counts(pool)}{none && <p className="text-rose-300">Nothing matches this selection.</p>}</div></div>
          <F l="Board Pattern"><Sel {...f.r('board')} o={['BISE Lahore / Punjab', 'Federal Board (FBISE)']} /></F><div className="grid grid-cols-2 gap-3 items-end"><F l="MCQs (1 mark)"><Sel {...f.r('mcq')} o={[8, 6, 5, 4]} /></F><F l="Time Allowed"><Sel {...f.r('time')} o={['1 Hour', '1.5 Hours', '2 Hours', '2.5 Hours']} /></F><F l="Short Qs: total"><Sel {...f.r('shT')} o={[6, 5, 4, 3]} /></F><F l="Short Qs: attempt (2 marks)"><Sel {...f.r('shA')} o={[5, 4, 3, 2]} /></F><F l="Long Qs: total"><Sel {...f.r('loT')} o={[3, 2, 1]} /></F><F l="Long Qs: attempt (5 marks)"><Sel {...f.r('loA')} o={[2, 1]} /></F></div>
          <Check box={false} {...f.ck('key')}>Include answer key for MCQs</Check><button onClick={compile} disabled={busy} className="btn btn-p w-full !py-3">{busy ? <><span className="loader" /> <span>Compiling paper...</span></> : <><Ic n="spark" /> <span>Compile Paper Now</span></>}</button>
          {DB.papers.length > 0 && <div className="pt-3 border-t border-slate-800"><p className="text-[11px] text-slate-400 mb-2">Recently generated</p>{DB.papers.slice(0, 4).map((p, i) => <p key={i} className="text-[11px] text-slate-500">• {p.title} · {ago(p.ts)}</p>)}</div>}</div></Panel>
        <div ref={out} className="lg:col-span-2 glass-panel p-3 sm:p-5 rounded-2xl border border-slate-800 min-w-0 h-fit scroll-mt-4"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4"><span className="text-xs font-bold text-slate-300">Generated Exam Document</span><div className="flex flex-wrap gap-2"><button onClick={() => openQuestions(sub, role() === 'teacher' ? [...new Set(myAssign().map((a) => a.sub))] : null)} className="btn btn-s btn-sm"><Ic n="edit" c="w-3 h-3" /> <span>My questions</span></button><button disabled={!paper || busy} onClick={() => paper && build(paper.cfg, 'Questions shuffled')} className="btn btn-s btn-sm"><Ic n="refresh" c="w-3 h-3" /> <span>Shuffle</span></button><button onClick={() => { const e = out.current?.querySelector('.paper'); if (e) { const k = e.cloneNode(true) as Element; k.querySelectorAll('.noprint').forEach((x) => x.remove()); printHTML(k.outerHTML, false, true); } else toast('Compile a paper first', 'warn'); }} className="btn btn-s btn-sm"><Ic n="print" c="w-3 h-3" /> <span>Edit or print paper</span></button></div></div><div className="rounded-xl overflow-hidden min-h-[350px]">{paper ? <Sheet p={paper} /> : <div className="italic text-center text-xs px-6 py-24 rounded-xl" style={{ background: '#fff', color: '#64748b' }}>Your paper will appear here after you compile it.</div>}</div></div>
      </div>
    </>
  );
}
