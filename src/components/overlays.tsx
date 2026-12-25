'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { closeModal, closePrint, MODAL, PRINT, TOASTS, useStore } from '@/lib/store';
import { curLang } from '@/lib/theme';
import { trUr } from '@/lib/urdu';
import { PrintPreview } from './print';
import { Ic } from './ui';

/* ---------- Urdu: translates visible text from the dictionary, English stays the source ---------- */
type Tn = Text & { en?: string; ur?: string };
const ATTRS = ['placeholder', 'title', 'aria-label', 'data-label'];
const swap = (o: string) => { const t = o.replace(/\s+/g, ' ').trim(); if (!t) return o; const u = trUr(t); return u === t ? o : (o.match(/^\s*/)![0] + u + o.match(/\s*$/)![0]); };
function text(n: Tn, ur: boolean) {
  if (n.parentElement?.closest('script,style,textarea,#printableArea,.paper,[data-notr]')) return;
  if (n.ur === undefined || n.data !== n.ur) n.en = n.data; // new text from React
  const next = ur ? swap(n.en!) : n.en!;
  n.ur = ur ? next : undefined;
  if (n.data !== next) n.data = next;
}
function attrs(e: Element, ur: boolean) {
  const m = ((e as any).__tr ||= {}) as Record<string, { en: string; ur: string }>;
  ATTRS.forEach((a) => {
    const v = e.getAttribute(a);
    if (v === null) return;
    const en = m[a] && m[a].ur === v ? m[a].en : v, next = ur ? swap(en) : en;
    if (ur) m[a] = { en, ur: next }; else delete m[a];
    if (v !== next) e.setAttribute(a, next);
  });
}
function walk(root: Node, ur: boolean) {
  if (root.nodeType === 3) return text(root as Tn, ur);
  if (root.nodeType !== 1) return;
  const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  attrs(root as Element, ur);
  while (it.nextNode()) { const n = it.currentNode; if (n.nodeType === 3) text(n as Tn, ur); else attrs(n as Element, ur); }
}
function useLanguage(lang: string) {
  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang !== 'ur') return;
    walk(document.body, true);
    const ob = new MutationObserver((ms) => ms.forEach((m) => {
      if (m.type === 'childList') m.addedNodes.forEach((n) => walk(n, true));
      else if (m.type === 'characterData') text(m.target as Tn, true);
      else attrs(m.target as Element, true);
    }));
    ob.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => { ob.disconnect(); walk(document.body, false); };
  }, [lang]);
}

export function Overlays() {
  const v = useStore(), path = usePathname();
  useLanguage(v ? curLang() : 'en');
  useEffect(() => { closePrint(); if (!MODAL?.locked) closeModal(); }, [path]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; if (PRINT) closePrint(); else if (!MODAL?.locked) closeModal(); };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, []);
  return (
    <>
      <div aria-live="polite" className="fixed top-3 inset-x-3 sm:left-auto sm:top-5 sm:right-5 z-[100] flex flex-col items-stretch sm:items-end gap-3 pointer-events-none">
        {TOASTS.map((t) => <div key={t.id} className="glass-panel !bg-slate-900 px-4 py-3 rounded-xl border border-indigo-500/30 text-xs font-semibold text-white shadow-xl flex items-center gap-3 pop sm:max-w-sm"><span className={t.type === 'err' ? 'text-rose-400' : t.type === 'warn' ? 'text-amber-400' : 'text-emerald-400'}><Ic n={t.type === 'ok' ? 'check' : 'alert'} /></span><span>{t.msg}</span></div>)}
      </div>
      {MODAL && <div key={MODAL.id}>{MODAL.node}</div>}
      {PRINT && <PrintPreview key={PRINT.html} job={PRINT} />}
    </>
  );
}
