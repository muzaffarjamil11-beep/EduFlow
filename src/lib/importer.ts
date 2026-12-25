/** Reads a student list copied from Excel or saved as CSV. Nothing is saved here: the screen shows the result first. */
import { classStudents, createLogin, logAct, nextRoll, S } from './core';
import { DB, save } from './store';
import type { Student, User } from './types';
import { normPhone, TODAY } from './util';

export interface ImportRow { line: number; name: string; father: string; phone: string; classId: string; cls: string; gender: 'M' | 'F'; dob: string; bform: string; address: string; roll: string; error: string }
export const COLUMNS = ['Name', 'Father', 'Class', 'Phone', 'Gender', 'Date of birth', 'B-Form', 'Address', 'Roll No'];
const HEADS: [keyof ImportRow, RegExp][] = [['roll', /roll|^id$|^gr/], ['father', /father|guardian|parent|walid/], ['cls', /class|grade|section/], ['phone', /phone|mobile|whatsapp|contact|cell/], ['gender', /gender|sex/], ['dob', /birth|dob/], ['bform', /b.?form|cnic/], ['address', /address/], ['name', /name|student/]];

function cells(text: string) {
  const first = text.slice(0, (text + '\n').indexOf('\n')), sep = first.includes('\t') ? '\t' : first.includes(';') && !first.includes(',') ? ';' : ',';
  const out: string[][] = [[]]; let cur = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cur += c; else if (text[i + 1] === '"') { cur += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cur) quoted = true;
    else if (c === sep) { out[out.length - 1].push(cur.trim()); cur = ''; }
    else if (c === '\n') { out[out.length - 1].push(cur.trim()); cur = ''; out.push([]); }
    else if (c !== '\r') cur += c;
  }
  out[out.length - 1].push(cur.trim());
  return out;
}
const key = (s: string) => s.toLowerCase().replace(/class|grade|section|[^a-z0-9]/g, '').replace(/(\d)(st|nd|rd|th)/, '$1');
function classOf(t: string) {
  const k = key(t), l = DB.classes;
  if (!t.trim()) return '';
  const exact = l.filter((c) => key(c.id) === k); if (exact.length) return exact[0].id;
  const byName = l.filter((c) => key(c.name) === k || key(c.id.replace(/-[^-]*$/, '')) === k);
  return byName.length === 1 ? byName[0].id : '';
}
/** 5/3/2015, 05-03-2015 (day first, as written in Pakistan) or 2015-03-05. */
function dateOf(t: string) {
  const a = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/), b = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/), p = a ? [+a[1], +a[2], +a[3]] : b ? [+b[3], +b[2], +b[1]] : null;
  if (!p) return null;
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  return d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2] ? d.toISOString().slice(0, 10) : null;
}
export function readList(text: string): { rows: ImportRow[]; problem: string } {
  const all = cells(text.replace(/^\uFEFF/, '')).map((r, i) => ({ r, line: i + 1 })).filter((x) => x.r.some(Boolean));
  if (all.length < 2) return { rows: [], problem: 'Paste the list with its heading row: Name, Father, Class, Phone.' };
  const at: Partial<Record<keyof ImportRow, number>> = {};
  all[0].r.forEach((h, i) => { const f = HEADS.find(([k, re]) => at[k] === undefined && re.test(h.toLowerCase())); if (f) at[f[0]] = i; });
  const miss = ([['name', 'Name'], ['father', 'Father'], ['cls', 'Class'], ['phone', 'Phone']] as [keyof ImportRow, string][]).filter(([k]) => at[k] === undefined).map((x) => x[1]);
  if (miss.length) return { rows: [], problem: `Missing in the heading row: ${miss.join(', ')}` };
  const seen = new Set<string>(), room = new Map<string, number>(), have = new Set(DB.students.filter((s) => s.status === 'Active').map((s) => `${s.name}|${s.father}|${s.classId}`.toLowerCase()));
  const rows = all.slice(1).map(({ r, line }) => {
    const g = (k: keyof ImportRow) => (at[k] === undefined ? '' : r[at[k]!] || ''), classId = classOf(g('cls')), dob = g('dob') ? dateOf(g('dob')) : '', phone = normPhone(g('phone')), roll = g('roll'), e: string[] = [];
    if (!g('name')) e.push('No name'); if (!g('father')) e.push('No father name');
    if (!classId) e.push(`Class not found: ${g('cls') || '-'}`);
    if (!/^\+92 3\d\d \d{7}$/.test(phone)) e.push(`Check the phone: ${g('phone') || '-'}`);
    if (dob === null) e.push(`Check the date: ${g('dob')}`);
    if (roll && !/^\d{1,9}$/.test(roll)) e.push('Roll No must be a number'); else if (roll && (S(roll) || seen.has(roll))) e.push(`Roll No ${roll} is already used`);
    const me = `${g('name')}|${g('father')}|${classId}`.toLowerCase();
    if (have.has(me)) e.push('Already in the list');
    if (classId && !e.length) {
      const c = DB.classes.find((x) => x.id === classId)!, left = room.get(classId) ?? c.cap - classStudents(classId).length;
      if (left <= 0) e.push(`${c.name} is full (${c.cap} seats)`); else room.set(classId, left - 1);
    }
    if (!e.length) { have.add(me); if (roll) seen.add(roll); }
    return { line, name: g('name'), father: g('father'), phone, classId, cls: g('cls'), gender: /^(f|g|girl|w)/i.test(g('gender')) ? 'F' : 'M', dob: dob || '', bform: g('bform'), address: g('address'), roll, error: e.join('. ') } as ImportRow;
  });
  return { rows, problem: '' };
}
/** Adds the good rows. Returns the new logins, whose passwords can be read only now. */
export function addList(rows: ImportRow[], login: boolean) {
  const out: { s: Student; u?: User }[] = [];
  // given roll numbers first, so an automatic number never takes one of them
  for (const r of [...rows.filter((x) => x.roll), ...rows.filter((x) => !x.roll)]) {
    const s: Student = { id: r.roll || nextRoll(r.classId), name: r.name, father: r.father, phone: r.phone, classId: r.classId, gender: r.gender, dob: r.dob, bform: r.bform, address: r.address, admDate: TODAY(), concession: 0, concNote: '', status: 'Active' };
    DB.students.push(s);
    out.push({ s, u: login ? createLogin('parent', s.id, s.father, s.phone) : undefined });
  }
  logAct(`${out.length} students added from a list`, 'userplus'); save();
  return out;
}
