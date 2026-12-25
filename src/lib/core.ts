'use client';
/** School rules: lookups, access, fees, attendance, results and payroll. No UI in here. */
import { promoteOnline } from './sync';
import { CLOUD, currentUser, DB, nextId, save, toast, UI } from './store';
import type { AttRec, ClassRoom, FeeItem, PayRecord, Role, Student, Teacher, Tone, User, Voucher } from './types';
import { addDays, curMonth, DAYS, diffDays, fmtDate, MON, monthKey, monthLabel, num, pad, sum, TODAY, wkMon } from './util';

/* ---------- lookups ---------- */
export const S = (id: string) => DB.students.find((s) => s.id === id);
export const Cl = (id: string) => DB.classes.find((c) => c.id === id);
export const Te = (id: string) => DB.teachers.find((t) => t.id === id);
export const Vo = (id: string) => DB.vouchers.find((v) => v.id === id);
export const activeStudents = () => DB.students.filter((s) => s.status === 'Active');
export const classStudents = (cid: string) => DB.students.filter((s) => s.status === 'Active' && s.classId === cid);
export const clsName = (id: string) => Cl(id)?.name || id;
export const clsShort = (id: string) => clsName(id).replace(/\s*\(.*\)/, '');
export const first = (name: string) => name.split(' ')[0];

/* ---------- who is signed in and what they may open ---------- */
export const ROLES: Record<Role, { label: string; short: string; icon: string }> = {
  principal: { label: 'School Admin', short: 'Admin', icon: 'shield' },
  accountant: { label: 'Accountant', short: 'Accountant', icon: 'wallet' },
  teacher: { label: 'Teacher', short: 'Teacher', icon: 'brief' },
  parent: { label: 'Parent / Student', short: 'Parent', icon: 'users' },
};
export const role = (): Role | null => currentUser()?.role || null;
export const isAdmin = () => role() === 'principal';
export const isFin = () => role() === 'principal' || role() === 'accountant';
export const canNotice = isFin;
export const meT = () => (role() === 'teacher' ? Te(currentUser()!.ref) || null : null);
export const inchargeOf = (tid: string) => DB.classes.find((c) => c.teacher === tid) || null;
export const myClass = () => { const t = meT(); return t ? inchargeOf(t.id) : null; };
export const myAssign = () => meT()?.assign || [];
/** A parent login shows every active child registered with the same guardian phone. */
export const childIds = () => {
  const b = role() === 'parent' ? S(currentUser()!.ref) : null;
  return b ? DB.students.filter((s) => s.status === 'Active' && (s.id === b.id || (!!b.phone && s.phone === b.phone))).map((s) => s.id) : [];
};
export const meS = (): Student | null => {
  const ids = childIds();
  if (!ids.length) return null;
  const ref = currentUser()!.ref;
  return S(ids.includes(UI.child) ? UI.child : ids.includes(ref) ? ref : ids[0]) || null;
};
export const meName = () => {
  const u = currentUser();
  if (!u) return '';
  return (u.role === 'teacher' ? Te(u.ref)?.name : u.role === 'parent' ? S(u.ref)?.father : u.name) || u.name;
};
export const meLabel = () => {
  const u = currentUser();
  if (!u) return '';
  if (u.role === 'teacher') { const c = myClass(); return c ? 'Class Incharge · ' + clsShort(c.id) : 'Subject Teacher'; }
  if (u.role === 'parent') { const b = S(u.ref); return b ? 'Parent of ' + first(b.name) : 'Parent'; }
  return ROLES[u.role].label;
};
const hasDiary = () => role() === 'parent' ? childIds().some((id) => Cl(S(id)!.classId)?.diary) : !!myClass()?.diary;

export const NAV: Record<string, [label: string, icon: string, group: string]> = {
  dashboard: ['Dashboard Overview', 'dash', 'Overview'], adash: ['Finance Dashboard', 'dash', 'Overview'], tdash: ['My Dashboard', 'dash', 'Overview'],
  sdash: ['My Child', 'users', 'Overview'], sdiary: ['Daily Diary', 'bookopen', 'Overview'], ssyllabus: ['Weekly Syllabus', 'calcheck', 'Overview'],
  myclass: ['My Class', 'users', 'Academics'], admissions: ['Admissions Pipeline', 'userplus', 'Academics'], classes: ['Classes & Sections', 'layers', 'Academics'],
  attendance: ['Attendance', 'clipcheck', 'Academics'], students: ['Student Profiles', 'grad', 'Academics'], tmarks: ['Marks & Tests', 'award', 'Academics'],
  timetable: ['Timetable', 'grid', 'Academics'], exams: ['Exams & Results', 'award', 'Academics'], paper: ['Exam Paper Builder', 'spark', 'Academics'],
  diary: ['Daily Diary', 'bookopen', 'Academics'], syllabus: ['Weekly Syllabus', 'calcheck', 'Academics'],
  fees: ['Fee Management', 'wallet', 'Finance'], sfees: ['Fees', 'wallet', 'Finance'], teachers: ['Faculty & Payroll', 'brief', 'Finance'],
  notices: ['Events & Notices', 'cal', 'Communication'], messages: ['WhatsApp Center', 'chat', 'Communication'],
  accounts: ['Accounts & Access', 'key', 'System'], settings: ['Settings & SaaS', 'sliders', 'System'],
};
const ADMIN_NAV = ['dashboard', 'admissions', 'classes', 'attendance', 'students', 'timetable', 'exams', 'paper', 'diary', 'syllabus', 'fees', 'teachers', 'notices', 'messages', 'accounts', 'settings'];
export function navOf(r = role()): string[] {
  if (r === 'principal') return ADMIN_NAV;
  if (r === 'accountant') return ['adash', 'students', 'fees', 'teachers', 'notices', 'messages'];
  if (r === 'teacher') return ['tdash', ...(myClass() ? ['myclass', 'attendance'] : []), 'tmarks', ...(myAssign().length || myClass() ? ['syllabus'] : []), ...(hasDiary() ? ['diary'] : []), 'paper', 'timetable', 'notices'];
  if (r === 'parent') return ['sdash', ...(hasDiary() ? ['sdiary'] : []), 'ssyllabus', 'timetable', 'sfees', 'notices'];
  return [];
}
/** Everything a role can ever see, for the permissions table. */
export const navPreview = (r: Role) =>
  r === 'teacher' ? ['tdash', 'myclass', 'attendance', 'tmarks', 'syllabus', 'diary', 'paper', 'timetable', 'notices']
    : r === 'parent' ? ['sdash', 'sdiary', 'ssyllabus', 'timetable', 'sfees', 'notices'] : navOf(r);
export const can = (v: string) => navOf().includes(v);
export const visibleStudents = () => (isFin() ? activeStudents() : myClass() ? classStudents(myClass()!.id) : []);
export const canViewProfile = (sid: string) => isFin() || (!!myClass() && S(sid)?.classId === myClass()!.id);

/* ---------- activity and WhatsApp log ---------- */
export function logAct(text: string, icon = 'bell') { DB.activity = [{ ts: new Date().toISOString(), text, icon }, ...DB.activity].slice(0, 40); }
/** Adds a message to the WhatsApp log. Real delivery needs the WhatsApp API on a server. */
export function sendWA(to: string, phone: string, text: string, type: string) {
  if (!DB.school.whatsappOn) { toast('WhatsApp gateway is OFF in Settings', 'warn'); return false; }
  logMsg(to, phone, text, type);
  return true;
}
export function logMsg(to: string, phone: string, text: string, type: string, status = 'Logged') {
  DB.messages = [{ id: 'M-' + nextId('M'), ts: new Date().toISOString(), to, phone, text, type, status }, ...DB.messages].slice(0, 300);
}

/* ---------- fees ---------- */
function lateFine(v: Voucher) {
  const sc = DB.school;
  if (!sc.autoFine) return 0;
  const f = Math.max(0, diffDays(v.due, TODAY())) * sc.finePerDay;
  return sc.fineCap > 0 ? Math.min(f, sc.fineCap) : f;
}
export const vBase = (v: Voucher) => Math.max(0, sum(v.items, (i) => i.amt) - (v.concession || 0));
export const vFine = (v: Voucher) => (v.settled ? v.fineFrozen || 0 : lateFine(v));
export const vTotal = (v: Voucher) => vBase(v) + vFine(v);
export const vBal = (v: Voucher) => (v.settled ? 0 : Math.max(0, vTotal(v) - v.paid));
export const daysLate = (v: Voucher) => Math.max(0, diffDays(v.due, TODAY()));
export function vStatus(v: Voucher) {
  if (v.settled || vBal(v) <= 0) return 'Paid';
  if (v.paid > 0) return 'Partial';
  return daysLate(v) > 0 ? 'Overdue' : 'Unpaid';
}
export const ST_COL: Record<string, Tone> = { Paid: 'emerald', Unpaid: 'amber', Overdue: 'rose', Partial: 'sky', Pending: 'amber' };
export const stuVouchers = (sid: string) => DB.vouchers.filter((v) => v.sid === sid).sort((a, b) => b.month.localeCompare(a.month));
export const openVouchers = (sid: string) => DB.vouchers.filter((v) => v.sid === sid && vStatus(v) !== 'Paid').sort((a, b) => a.month.localeCompare(b.month));
export const stuOutstanding = (sid: string) => sum(DB.vouchers.filter((v) => v.sid === sid), vBal);
export const monthlyFee = (s: Student) => Math.max(0, (Cl(s.classId)?.fee || 0) - (s.concession || 0));
export const hasTuition = (sid: string, month: string) => DB.vouchers.some((v) => v.sid === sid && v.month === month && v.items.some((i) => i.label === 'Tuition Fee'));
/** Paid only when this month's fee was billed and cleared. No voucher yet means the fee is still unpaid. */
export function stuFeeState(sid: string) {
  const vs = openVouchers(sid), s = S(sid)!;
  if (vs.some((v) => daysLate(v) > 0)) return 'Overdue';
  if (vs.length) return vs.some((v) => v.paid > 0) ? 'Partial' : 'Unpaid';
  const free = !!Cl(s.classId)?.fee && monthlyFee(s) === 0;
  return free || hasTuition(sid, curMonth()) ? 'Paid' : 'Unpaid';
}
export const oldestOverdue = (sid: string) => Math.max(0, ...openVouchers(sid).map(daysLate));
export const defaulters = () => activeStudents()
  .map((s) => ({ s, vs: openVouchers(s.id).filter((v) => daysLate(v) > 0) })).filter((x) => x.vs.length)
  .map((x) => ({ ...x, bal: sum(x.vs, vBal), days: Math.max(...x.vs.map(daysLate)) })).sort((a, b) => b.bal - a.bal);
export const dueDate = (month: string) => `${month}-${pad(Math.min(28, Math.max(1, DB.school.dueDay || 10)))}`;
export function makeVoucher(s: Student, month: string, items: FeeItem[], due?: string): Voucher {
  const v = { id: 'V-' + nextId('V'), sid: s.id, month, items, concession: s.concession || 0, due: due || dueDate(month), paid: 0, settled: false, fineFrozen: 0 };
  DB.vouchers.push(v);
  return v;
}
export function applyPayment(v: Voucher, amt: number, method: string, ref = '', date = TODAY()) {
  const fine = vFine(v), total = vTotal(v);
  const p = { id: 'P-' + nextId('P'), receipt: 'R-' + nextId('R'), vid: v.id, sid: v.sid, amt, method, date, ref };
  DB.payments.push(p);
  v.paid += amt;
  if (v.paid >= total - 0.5) { v.settled = true; v.fineFrozen = fine; }
  return p;
}
export const collectedIn = (m: string) => sum(DB.payments.filter((p) => monthKey(p.date) === m), (p) => p.amt);
export const expensesIn = (m: string) => sum(DB.expenses.filter((e) => e.date.startsWith(m)), (e) => e.amt);
export const payrollPaidIn = (m: string) => sum(Object.values(DB.payroll[m] || {}).filter((x) => x.paid), (x) => x.net);
/** Values for the {placeholders} in WhatsApp templates. */
export function ctxFor(s: Student) {
  const vs = openVouchers(s.id);
  return {
    student: s.name, guardian: s.father, class: clsShort(s.classId), date: fmtDate(TODAY()), school: DB.school.short, amount: num(stuOutstanding(s.id)),
    month: vs.length ? vs.map((v) => monthLabel(v.month)).join(', ') : monthLabel(curMonth()), due: vs.length ? fmtDate(vs[0].due) : '-',
  };
}

/* ---------- attendance ---------- */
export const ATT: Record<string, [string, Tone]> = { P: ['Present', 'emerald'], L: ['Late', 'amber'], A: ['Absent', 'rose'], Lv: ['Leave', 'sky'] };
export const attOn = (date: string, sid: string): AttRec | undefined => DB.attendance[date]?.[sid];
export const isPres = (a?: AttRec) => !!a && (a.s === 'P' || a.s === 'L');
const pctOf = (recs: (AttRec | undefined)[]) => { const m = recs.filter(Boolean); return m.length ? (m.filter(isPres).length / m.length) * 100 : null; };
const lastDays = (n: number, from = 0) => Array.from({ length: n }, (_, i) => addDays(TODAY(), -i - from));
const rnd = (p: number | null) => (p === null ? null : Math.round(p));
export const stuAttPct = (sid: string, days = 30) => rnd(pctOf(lastDays(days).map((d) => attOn(d, sid))));
export const clsAttPct = (cid: string, days = 30) => { const ds = lastDays(days); return rnd(pctOf(classStudents(cid).flatMap((s) => ds.map((d) => attOn(d, s.id))))); };
export function dayPct(date: string) {
  const m = DB.attendance[date];
  if (!m) return null;
  const p = pctOf(activeStudents().map((s) => m[s.id]));
  return p === null ? null : Math.round(p * 10) / 10;
}
export const stuWeeks = (sid: string) => [2, 1, 0].map((w) => {
  const lbl = (d: string) => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`;
  return { label: `${lbl(addDays(TODAY(), -(7 * w + 6)))} – ${lbl(addDays(TODAY(), -7 * w))}`, pct: rnd(pctOf(lastDays(7, 7 * w).map((d) => attOn(d, sid)))) };
});
export const attCol = (p: number | null) => (p === null ? 'text-slate-500' : p >= 90 ? 'text-emerald-400' : p >= 75 ? 'text-amber-400' : 'text-rose-400');

/* ---------- exams and results ---------- */
export const gradeOf = (p: number): [string, Tone] => p >= 80 ? ['A1', 'emerald'] : p >= 70 ? ['A', 'emerald'] : p >= 60 ? ['B', 'sky'] : p >= 50 ? ['C', 'amber'] : p >= 40 ? ['D', 'amber'] : p >= 33 ? ['E', 'rose'] : ['F', 'rose'];
export const Ex = (id: string) => DB.exams.find((e) => e.id === id);
export const markOf = (eid: string, sid: string, sub: string): number | null => { const v: any = DB.marks[eid]?.[sid]?.[sub]; return v === undefined || v === '' || v === null ? null : +v; };
export function setMark(eid: string, sid: string, sub: string, v: number | null) {
  const row = ((DB.marks[eid] ||= {})[sid] ||= {});
  if (v === null) delete row[sub]; else row[sub] = v;
}
export function resultOf(eid: string, sid: string) {
  const ex = Ex(eid)!, c = Cl(S(sid)!.classId);
  const subs = (ex.scope ? [ex.scope.sub] : c?.subjects || []).map((sub) => ({ sub, m: markOf(eid, sid, sub) }));
  const done = subs.filter((x) => x.m !== null), tot = sum(done, (x) => x.m!), max = subs.length * ex.total;
  const complete = done.length === subs.length && subs.length > 0;
  const pct = done.length ? (tot / (done.length * ex.total)) * 100 : 0;
  return { subs, tot, max, pct, complete, pass: complete && subs.every((x) => x.m! >= ex.total * 0.33), grade: gradeOf(pct), entered: done.length };
}
/** Class positions; equal totals share a position. */
export function ranks(eid: string, cid: string) {
  const list = classStudents(cid).map((s) => ({ id: s.id, r: resultOf(eid, s.id) })).filter((x) => x.r.complete).sort((a, b) => b.r.tot - a.r.tot);
  const o: Record<string, number> = {};
  list.forEach((x, i) => { o[x.id] = i > 0 && list[i - 1].r.tot === x.r.tot ? o[list[i - 1].id] : i + 1; });
  return o;
}
export const examHasMarks = (eid: string) => Object.keys(DB.marks[eid] || {}).length > 0;
export const examsOfClass = (cid: string) => DB.exams.filter((e) => !e.scope || e.scope.cid === cid).sort((a, b) => a.date.localeCompare(b.date));
export const testsFor = (sid: string) => DB.exams.filter((e) => Object.keys(DB.marks[e.id]?.[sid] || {}).length > 0).sort((a, b) => a.date.localeCompare(b.date));
export const latestTerm = (sid: string) => testsFor(sid).reverse().find((e) => !e.scope);
export function examPct(eid: string, sid: string) {
  const ex = Ex(eid), v = Object.values(DB.marks[eid]?.[sid] || {});
  return v.length && ex ? (sum(v, Number) / (v.length * ex.total)) * 100 : null;
}
const across = (sid: string, only?: string) => {
  let g = 0, m = 0;
  DB.exams.forEach((e) => Object.entries(DB.marks[e.id]?.[sid] || {}).forEach(([sub, v]) => { if (!only || only === sub) { g += +v; m += e.total; } }));
  return m ? (g / m) * 100 : null;
};
export const subjPct = (sid: string, sub: string) => across(sid, sub);
export const overallPct = (sid: string) => across(sid);
export const pctTxt = (p: number | null | undefined) => (p == null ? '—' : p.toFixed(1) + '%');
export const pctCol = (p: number | null | undefined) => (p == null ? 'text-slate-500' : p >= 70 ? 'text-emerald-400' : p >= 50 ? 'text-amber-400' : 'text-rose-400');
export const barCol = (p: number | null, hi = 70) => (p === null ? '' : p >= hi ? 'bg-emerald-500' : p >= 50 ? 'bg-amber-500' : 'bg-rose-500');
export const statWord = (p: number | null | undefined): [string, Tone] => p == null ? ['No data yet', 'slate'] : p >= 85 ? ['Very good', 'emerald'] : p >= 65 ? ['Okay', 'amber'] : ['Needs attention', 'rose'];
export const teacherFor = (cid: string, sub: string) => DB.teachers.find((t) => t.assign?.some((a) => a.cid === cid && a.sub === sub));
export function pendingMarks(t: Teacher) {
  return (t.assign || []).flatMap((a) => {
    const studs = classStudents(a.cid);
    return examsOfClass(a.cid).filter((e) => e.date <= TODAY() && (!e.scope || e.scope.sub === a.sub) && studs.some((s) => markOf(e.id, s.id, a.sub) === null)).map((e) => ({ e, a }));
  });
}

/* ---------- payroll ---------- */
export function payCalc(t: Teacher, m: string): PayRecord & { absent: number } {
  const rec = DB.payroll[m]?.[t.id];
  if (rec?.paid) return { ...rec, absent: rec.absent || 0 };
  let absent = 0;
  Object.entries(DB.tAttendance).forEach(([d, mm]) => { if (d.startsWith(m) && mm[t.id]?.s === 'A') absent++; });
  const ded = Math.round((t.salary / 26) * absent), advance = m === curMonth() ? Math.min(t.advance, Math.max(0, t.salary - ded)) : 0;
  return { paid: false, gross: t.salary, advance, ded, net: Math.max(0, t.salary - advance - ded), absent };
}
export function tAttMonth(tid: string, m: string) {
  let p = 0, a = 0;
  Object.entries(DB.tAttendance).forEach(([d, mm]) => { const x = mm[tid]; if (!d.startsWith(m) || !x || x.s === 'Lv') return; if (isPres(x)) p++; else a++; });
  return { pct: p + a ? Math.round((p / (p + a)) * 100) : null, p, a, t: p + a };
}

/* ---------- timetable, notices, syllabus ---------- */
export const PERIODS = ['08:00 - 08:40', '08:40 - 09:20', '09:20 - 10:00', '10:00 - 10:40', '11:00 - 11:40', '11:40 - 12:20', '12:20 - 13:00'];
/** view is "C:<class id>" or "T:<teacher id>" */
export function ttCells(view: string, day: string): ({ sub: string; who: string } | null)[] {
  const k = view[0], id = view.slice(2);
  return PERIODS.map((_, p) => {
    if (k === 'C') { const c = DB.timetable[id]?.[day]?.[p]; return c ? { sub: c.sub, who: Te(c.tid)?.name || 'Unassigned' } : null; }
    const cl = DB.classes.find((x) => DB.timetable[x.id]?.[day]?.[p]?.tid === id);
    return cl ? { sub: DB.timetable[cl.id][day][p]!.sub, who: clsShort(cl.id) } : null;
  });
}
export const todayName = () => DAYS[new Date().getDay() - 1] as string | undefined;
export const NTC: Record<string, Tone> = { Exam: 'violet', PTM: 'emerald', Sports: 'sky', Holiday: 'amber', General: 'indigo' };
export const audLabel = (a: string) => (a === 'ALL' ? 'Everyone' : a === 'STAFF' ? 'Faculty only' : clsShort(a));
export function visibleNotices() {
  const r = role();
  if (r === 'parent') { const ids = childIds().map((x) => S(x)!.classId); return DB.notices.filter((n) => n.audience === 'ALL' || ids.includes(n.audience)); }
  if (r === 'teacher') { const ids = [myClass()?.id, ...myAssign().map((a) => a.cid)]; return DB.notices.filter((n) => n.audience === 'ALL' || n.audience === 'STAFF' || ids.includes(n.audience)); }
  return DB.notices;
}
export const upcoming = (n: number) => visibleNotices().filter((x) => x.date >= TODAY()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, n);
export const sylKey = (wk: string, cid: string, sub: string) => `${wk}|${cid}|${sub}`;
export const sylGet = (wk: string, cid: string, sub: string) => DB.syllabus?.[sylKey(wk, cid, sub)];
export const sylWeek = () => UI.sylWk || wkMon(TODAY());

/* ---------- enrolment and logins ---------- */
export function nextRoll(cid: string) {
  const c = Cl(cid)!;
  let n = Math.max(c.rollBase, ...DB.students.filter((s) => s.classId === cid).map((s) => +s.id || 0)) + 1;
  while (S(String(n))) n++;
  return String(n);
}
export const seatsLeft = (c: ClassRoom) => c.cap - classStudents(c.id).length;
export const slugName = (n: string) => n.toLowerCase().replace(/\b(prof|dr|sir|maam|mr|qari)\.?\s/g, '').trim().split(/\s+/).slice(0, 2).join('.').replace(/[^a-z.]/g, '');
export const userOf = (r: Role, ref: string) => DB.users.find((u) => u.role === r && u.ref === ref);
export function genPass() {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint32Array(8)), (x) => a[x % a.length]).join('');
}
export function uniqUser(base: string) {
  const b = base || 'user';
  let u = b, i = 1;
  while (DB.users.some((x) => x.username.toLowerCase() === u.toLowerCase())) u = b + ++i;
  return u;
}
export function createLogin(r: Role, ref: string, name: string, phone = '', email = ''): User {
  const u: User = { id: 'U' + nextId('U'), role: r, ref, name, phone, email, username: uniqUser(r === 'parent' ? ref : slugName(name)), pass: genPass(), active: true, must: true, created: TODAY() };
  DB.users.push(u);
  logAct(`Portal login created: ${name} (${ROLES[r].label})`, 'key');
  return u;
}
export const credPhone = (u: User) => (u.role === 'parent' ? S(u.ref)?.phone : u.role === 'teacher' ? Te(u.ref)?.phone : u.phone) || '';
export const portalLink = (c: string) => `${location.origin}/s/${c}`;
export const credMsg = (u: User) => {
  const kid = u.role === 'parent' ? S(u.ref) : null, link = portalLink(DB.school.code);
  return `Assalamu Alaikum ${kid?.father || u.name}, your EduFlow portal${kid ? ' for ' + kid.name : ''} at ${DB.school.short} is ready. Open ${link} and sign in. School code: ${DB.school.code}, Username: ${u.username}, Temporary password: ${u.pass}. You will choose a new password the first time you sign in. - ${DB.school.short}`;
};

/** Moves a student to a new roll number and keeps every linked record attached. */
function reRoll(s: Student, to: string) {
  const old = s.id;
  s.id = to;
  DB.vouchers.forEach((v) => { if (v.sid === old) v.sid = to; });
  DB.payments.forEach((p) => { if (p.sid === old) p.sid = to; });
  DB.inquiries.forEach((i) => { if (i.rollNo === old) i.rollNo = to; });
  [...Object.values(DB.attendance), ...Object.values(DB.marks)].forEach((m: any) => { if (m[old]) { m[to] = m[old]; delete m[old]; } });
  Object.keys(DB.diaryDone).filter((k) => k.endsWith('|' + old)).forEach((k) => { DB.diaryDone[k.slice(0, -old.length) + to] = true; delete DB.diaryDone[k]; });
  const u = userOf('parent', old);
  if (u) { u.ref = to; if (u.username === old) u.username = uniqUser(to); }
}
export function promote(from: string, to: string) {
  const list = classStudents(from), c = Cl(to)!;
  if (from === to) return toast('Choose different classes', 'err');
  if (!list.length) return toast('No students in source class', 'warn');
  if (list.length > seatsLeft(c)) return toast('Target class capacity would be exceeded', 'err');
  if (CLOUD) {
    let n = +nextRoll(to) - 1;
    const pairs = list.map((s): [string, string] => { do n++; while (S(String(n))); return [s.id, String(n)]; });
    promoteOnline(to, pairs).then(() => { logAct(`${list.length} students promoted to ${c.name}`, 'trend'); save(); toast(`${list.length} students promoted to ${c.name}`); }, () => toast('The students could not be promoted. Please try again.', 'err'));
    return true;
  }
  list.forEach((s) => { const id = nextRoll(to); s.classId = to; reRoll(s, id); });
  logAct(`${list.length} students promoted to ${c.name}`, 'trend');
  save();
  toast(`${list.length} students promoted to ${c.name}`);
  return true;
}
