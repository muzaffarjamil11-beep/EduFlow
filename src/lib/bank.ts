/** Built-in questions and the school's own ones as one bank. */
import { CHAP, QI, type Tagged } from './questions';
import { DB } from './store';

export type Kind = 'mcq' | 'short' | 'long';
const own = (sub: string) => (DB.questions || []).filter((q) => q.sub === sub);
export const subjectsAll = () => [...new Set([...Object.keys(QI), ...(DB.questions || []).map((q) => q.sub)])];
/** The built-in chapters keep their numbers, new chapter names of the school follow. */
export function chaptersOf(sub: string): { n: string; t: string[] }[] {
  const base = CHAP[sub] || [];
  return [...base, ...[...new Set(own(sub).map((q) => q.ch))].filter((n) => !base.some((c) => c.n === n)).map((n) => ({ n, t: [] }))];
}
export function bankOf(sub: string, k: Kind): Tagged[] {
  const ch = chaptersOf(sub);
  return [...(QI[sub]?.[k] || []), ...own(sub).filter((q) => q.type === k).map((q) => ({ q: k === 'mcq' ? [q.q, q.opts, q.ans] : q.q, c: ch.findIndex((c) => c.n === q.ch), t: -1 }))];
}
