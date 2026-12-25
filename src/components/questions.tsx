'use client';
import { useState } from 'react';
import { isAdmin, logAct } from '@/lib/core';
import { chaptersOf, subjectsAll } from '@/lib/bank';
import { currentUser, DB, nextId, openModal, save, toast } from '@/lib/store';
import type { OwnQuestion } from '@/lib/types';
import { Badge, Cancel, Empty, F, Ic, In, Modal, Sel, useForm } from './ui';

const TYPES: [OwnQuestion['type'], string][] = [['mcq', 'MCQ (1 mark)'], ['short', 'Short (2 marks)'], ['long', 'Long (5 marks)']];
function Own({ sub, only }: { sub: string; only: string[] | null }) {
  const f = useForm({ sub, ch: '', type: 'short', q: '', a: '', b: '', c: '', d: '', ans: '0' }), [, tick] = useState(0), list = (DB.questions || []).filter((x) => x.sub === f.s('sub'));
  function add() {
    const opts = [f.s('a'), f.s('b'), f.s('c'), f.s('d')], mcq = f.v.type === 'mcq';
    if (!f.s('sub') || !f.s('ch') || f.s('q').length < 5) return toast('Enter the subject, chapter and question', 'err');
    if (mcq && (opts.some((x) => !x) || new Set(opts).size < 4)) return toast('Enter four different options', 'err');
    if (list.some((x) => x.q.toLowerCase() === f.s('q').toLowerCase())) return toast('This question is already in your bank', 'warn');
    const known = chaptersOf(f.s('sub')).find((x) => x.n.toLowerCase() === f.s('ch').toLowerCase());
    (DB.questions ||= []).push({ id: 'Q' + nextId('Q'), sub: f.s('sub'), ch: known?.n || f.s('ch'), type: f.v.type as OwnQuestion['type'], q: f.s('q'), ...(mcq ? { opts, ans: +f.v.ans } : {}), by: currentUser()!.id });
    logAct(`Question added: ${f.s('sub')}`, 'edit'); save(); f.up({ q: '', a: '', b: '', c: '', d: '' }); toast('Question saved');
  }
  const del = (id: string) => { DB.questions = DB.questions!.filter((x) => x.id !== id); save(); tick((n) => n + 1); toast('Question deleted'); };
  return (
    <Modal t="My questions" i="edit" size="max-w-2xl" foot={<Cancel>Close</Cancel>}>
      <p className="text-slate-400">Questions you add here are used in the papers of your school, together with the built-in ones.</p>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><F l="Subject">{only ? <Sel {...f.r('sub')} o={only} /> : <In {...f.r('sub')} list="oqSub" maxLength={60} />}</F><F l="Chapter"><In {...f.r('ch')} list="oqCh" maxLength={80} placeholder="Chapter name" /></F><F l="Type"><Sel {...f.r('type')} o={TYPES} /></F></div>
        <datalist id="oqSub">{subjectsAll().map((x) => <option key={x} value={x} />)}</datalist><datalist id="oqCh">{chaptersOf(f.s('sub')).map((x) => <option key={x.n} value={x.n} />)}</datalist>
        <F l="Question"><textarea dir="auto" className="inp" rows={2} maxLength={1000} {...f.r('q')} /></F>
        {f.v.type === 'mcq' && <><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{(['a', 'b', 'c', 'd'] as const).map((k) => <F key={k} l={`Option ${k}`}><In dir="auto" maxLength={200} {...f.r(k)} /></F>)}</div><F l="Right answer"><Sel {...f.r('ans')} o={[['0', 'a'], ['1', 'b'], ['2', 'c'], ['3', 'd']]} /></F></>}
        <button className="btn btn-p"><Ic n="plus" /> <span>Add question</span></button>
      </form>
      <div className="space-y-2">{list.map((x) => <div key={x.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800"><Badge c="indigo">{x.type === 'mcq' ? 'MCQ' : x.type}</Badge><div data-notr dir="auto" className="flex-1 min-w-0"><p className="text-slate-200 break-words">{x.q}</p><p className="text-slate-500">{x.ch}</p></div>{isAdmin() && <button aria-label="Delete question" onClick={() => del(x.id)} className="btn btn-s btn-sm"><Ic n="trash" c="w-3.5 h-3.5" /></button>}</div>)}{!list.length && <Empty>You have no questions in this subject yet.</Empty>}</div>
    </Modal>
  );
}
export const openQuestions = (sub: string, only: string[] | null) => openModal(<Own sub={sub} only={only} />);
