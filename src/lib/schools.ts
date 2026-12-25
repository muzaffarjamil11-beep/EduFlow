import { TRIAL_DAYS } from './plans';
import { DB, REG } from './store';
import type { SchoolDB } from './types';
import { addDays, DAYS, TODAY } from './util';

export interface Registration {
  name: string; short: string; kind: string; city: string; phone: string; email: string; levels: string[]; theme: string;
  adminName: string; adminEmail: string; adminUser: string; adminPass: string; logo?: string;
}
const schoolSession = () => { const y = new Date().getFullYear(); return y + '-' + String(y + 1).slice(2); };
export function genCode(city: string) {
  const L = (city || '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X');
  let c: string;
  do { c = 'PK-' + L + '-' + (100 + Math.floor(Math.random() * 900)); } while (REG.some((r) => r.code === c));
  return c;
}


/* class levels offered when a school is registered */
const SJ=['English','Urdu','Mathematics','Islamiat','Drawing'],SP=['English','Urdu','Mathematics','Science','Islamiat','Social Studies'],SM=['English','Urdu','Mathematics','Science','Islamiat','Social Studies','Computer Science'],SB=['English','Urdu','Mathematics','Physics','Chemistry','Computer Science','Islamiat'],SC=['English','Urdu','Physics','Chemistry','Biology','Pak Studies'];
export const LEVELS: { k: string; n: string; g: string; s: string[]; d?: number }[] = [{k:'PG',n:'Play Group',g:'junior',s:SJ,d:1},{k:'Nur',n:'Nursery',g:'junior',s:SJ,d:1},{k:'Prep',n:'Prep',g:'junior',s:SJ,d:1},
 ...[1,2,3,4,5].map(i=>({k:String(i),n:'Class '+i,g:'junior',s:SP,d:1})),
 ...[6,7,8].map(i=>({k:String(i),n:'Class '+i,g:'middle',s:SM})),
 {k:'9th',n:'Class 9th (Board)',g:'board',s:SB},{k:'10th',n:'Class 10th (Board)',g:'board',s:SB},
 {k:'FSc1',n:'F.Sc 1st Year',g:'college',s:SC},{k:'FSc2',n:'F.Sc 2nd Year',g:'college',s:SC}];
export const LV_GROUPS=[['junior','Junior classes','Play Group to Class 5. The daily diary is switched on for these.'],['middle','Middle classes','Class 6 to 8'],['board','Board classes','Class 9 and 10'],['college','College','F.Sc 1st and 2nd year']];

/** Everything a school collects over time. All of it starts empty: only the school's own entries are ever shown. */
const emptyRecords = () => ({
  markLog: [], diary: {}, diaryDone: {}, seq: { V: 1000, R: 5000, U: 1 }, seen: 0,
  teachers: [], students: [], inquiries: [], attendance: {}, tAttendance: {}, attSub: {}, vouchers: [], payments: [], payroll: {}, expenses: [],
  exams: [], marks: {}, notices: [], messages: [], activity: [], papers: [], syllabus: {}, questions: [],
});
const emptyWeek = () => Object.fromEntries(DAYS.map((x) => [x, Array(7).fill(null)]));
const TEMPLATES = {
  fee: 'Assalamu Alaikum {guardian}, fee voucher of {student} ({class}) for {month} is pending. Amount due: PKR {amount}. Due date: {due}. A late fine applies after the due date. - {school}',
  absent: 'Assalamu Alaikum {guardian}, your child {student} ({class}) is marked ABSENT today ({date}). Please inform the school if there is a reason. - {school}',
  fine: 'Assalamu Alaikum {guardian}, a fine (Jurmana) of PKR {amount} has been applied on {student}: {reason}. - {school}',
  result: 'Assalamu Alaikum {guardian}, result of {student} for {exam}: {percent}% (Grade {grade}), position {position}. - {school}',
  ptm: 'Assalamu Alaikum {guardian}, a Parent-Teacher Meeting for {student} ({class}) will be held soon. Your presence is requested. - {school}',
  notice: 'Assalamu Alaikum, {title}: {body} Date: {date}. - {school}',
  custom: '',
};
export function newSchoolDB(r: Registration, code: string): SchoolDB {
  const levels = LEVELS.filter((l) => r.levels.includes(l.k));
  return {
    ...emptyRecords(), v: 4, ...(r.logo ? { brand: { logo: r.logo } } : {}),
    plan: { name: 'Standard', status: 'Trial', trialEnds: addDays(TODAY(), TRIAL_DAYS) },
    school: { name: r.name, short: r.short || r.name, code, theme: r.theme, city: r.city, phone: r.phone || '', email: r.email || '', kind: r.kind || 'School', session: schoolSession(), bank: '', finePerDay: 50, dueDay: 10, fineCap: 2000, autoFine: true, lateAfter: '08:00', autoAbsentAlert: true, whatsappOn: true },
    feeHeads: { admission: 0, annual: 0, exam: 0, transport: 0 },
    templates: { ...TEMPLATES },
    classes: levels.map((l, i) => ({ id: l.k + '-A', name: l.n, teacher: '', room: '', cap: 40, fee: 0, rollBase: 1000 + i * 100, subjects: [...l.s], diary: !!l.d })),
    timetable: Object.fromEntries(levels.map((l) => [l.k + '-A', emptyWeek()])),
    users: [{ id: 'U1', role: 'principal', ref: '', name: r.adminName, username: r.adminUser.toLowerCase(), email: (r.adminEmail || '').toLowerCase(), pass: r.adminPass, active: true, must: false, created: TODAY() }],
  };
}
/** Fresh start for the open school: keeps the profile, classes, fee settings, plan and admin login. */
export const clearedSchool = (): SchoolDB => ({
  ...DB, ...emptyRecords(), seq: { ...DB.seq },
  users: DB.users.filter((u) => u.role === 'principal'),
  classes: DB.classes.map((c) => ({ ...c, teacher: '' })),
  timetable: Object.fromEntries(DB.classes.map((c) => [c.id, emptyWeek()])),
});
