/** Turns the school document the screens work with into database records, and back. */
import type { AttRec, SchoolDB, User } from './types';

export type Row = [kind: string, id: string, rev: number | null, data: any];
export const rowKey = (kind: string, id: string) => kind + '\n' + id;

const LISTS = ['classes', 'teachers', 'students', 'inquiries', 'vouchers', 'payments', 'expenses', 'exams', 'notices', 'messages', 'questions'] as const;
const CONF = ['school', 'plan', 'feeHeads', 'templates'] as const;
/** Private fields sit in their own record, so the database can hide them from roles that must not see them. */
const PRIVATE: Record<string, [kind: string, defaults: Record<string, unknown>]> = {
  students: ['studentInfo', { phone: '', bform: '', dob: '', address: '', concession: 0, concNote: '' }],
  teachers: ['teacherPay', { salary: 0, advance: 0, rating: '—', phone: '' }],
};
/** Logs only grow: an entry missing on this device is never deleted from the server. */
export const LOGS = ['activity', 'messages', 'markLog', 'papers'];

const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const slim = (a: AttRec) => ({ s: a.s, ...(a.in ? { in: a.in } : {}), ...(a.out ? { out: a.out } : {}), ...(a.alerted ? { alerted: true } : {}) });

export function flatten(db: SchoolDB) {
  const o = new Map<string, { k: string; i: string; d: any }>(), put = (k: string, i: string, d: any) => { o.set(rowKey(k, i), { k, i, d }); };
  CONF.forEach((c) => put('conf', c, db[c]));
  if (db.brand) put('conf', 'brand', db.brand);
  for (const l of LISTS) for (const x of (db[l] || []) as any[]) {
    const p = PRIVATE[l];
    if (!p) { put(l, x.id, x); continue; }
    const open: any = {}, priv: any = {};
    for (const f in x) if (x[f] !== undefined && f !== 'docs') (f in p[1] ? priv : open)[f] = x[f];
    put(l, x.id, open); put(p[0], x.id, priv);
    if (x.docs) put('studentDocs', x.id, { docs: x.docs });
  }
  for (const k of ['attendance', 'tAttendance'] as const) for (const d in db[k]) for (const i in db[k][d]) put(k, d + '|' + i, slim(db[k][d][i]));
  for (const e in db.marks) for (const s in db.marks[e]) for (const b in db.marks[e][s]) put('marks', `${e}|${s}|${b}`, db.marks[e][s][b]);
  for (const m in db.payroll) for (const t in db.payroll[m]) put('payroll', m + '|' + t, db.payroll[m][t]);
  for (const k of ['attSub', 'diary', 'diaryDone', 'syllabus', 'timetable'] as const) for (const i in db[k]) if (db[k][i]) put(k, i, db[k][i]);
  db.activity.forEach((a) => put('activity', a.ts + '~' + hash(a.text), a));
  db.papers.forEach((a) => put('papers', a.ts, a));
  db.markLog.forEach((a) => put('markLog', `${a.eid}|${a.cid}|${a.sub}|${a.tid}`, a));
  return o;
}

export function assemble(rows: Iterable<{ k: string; i: string; d: any }>, users: User[]): SchoolDB {
  const db: any = {
    v: 4, users, seq: {}, seen: 0, school: {}, plan: {}, feeHeads: { admission: 0, annual: 0, exam: 0, transport: 0 }, templates: {},
    attendance: {}, tAttendance: {}, attSub: {}, marks: {}, payroll: {}, diary: {}, diaryDone: {}, syllabus: {}, timetable: {}, activity: [], papers: [], markLog: [],
  };
  LISTS.forEach((l) => { db[l] = []; });
  const priv = new Map<string, any>(), list = [...rows];
  for (const r of list) if (r.k === 'studentInfo' || r.k === 'teacherPay' || r.k === 'studentDocs') priv.set(rowKey(r.k, r.i), r.d);
  for (const { k, i, d } of list) {
    // the screens edit these objects in place, so they get their own copy
    const x = d && typeof d === 'object' ? structuredClone(d) : d, [a, b] = i.split('|');
    if (k === 'conf') db[i] = x;
    else if (PRIVATE[k]) {
      const [pk, def] = PRIVATE[k], docs = k === 'students' && priv.get(rowKey('studentDocs', i));
      db[k].push({ ...x, ...def, ...priv.get(rowKey(pk, i)), ...(docs ? structuredClone(docs) : {}) });
    } else if (k === 'attendance' || k === 'tAttendance') (db[k][a] ||= {})[b] = { in: '', out: '', ...x };
    else if (k === 'marks') ((db.marks[a] ||= {})[b] ||= {})[i.slice(a.length + b.length + 2)] = x;
    else if (k === 'payroll') (db.payroll[a] ||= {})[b] = x;
    else if (Array.isArray(db[k])) db[k].push(x);
    else if (db[k]) db[k][i] = x;
  }
  LOGS.forEach((l) => db[l].sort((a: any, b: any) => b.ts.localeCompare(a.ts)));
  return db;
}
