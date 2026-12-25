export type Role = 'principal' | 'accountant' | 'teacher' | 'parent';
export type AttStatus = 'P' | 'A' | 'L' | 'Lv';
export type Tone = 'emerald' | 'amber' | 'rose' | 'indigo' | 'sky' | 'slate' | 'violet' | 'teal';

export interface AttRec { s: AttStatus; in: string; out: string; alerted?: boolean }
export interface Assign { cid: string; sub: string }
export interface User {
  id: string; role: Role; ref: string; name: string; username: string; pass: string;
  email?: string; phone?: string; active: boolean; must: boolean; created: string; last?: string;
}
export interface Teacher {
  id: string; name: string; dept: string; subjects: string[]; salary: number; advance: number;
  rating: string; phone: string; joined: string; assign: Assign[];
}
export interface ClassRoom {
  id: string; name: string; teacher: string; room: string; cap: number; fee: number;
  rollBase: number; subjects: string[]; diary?: boolean;
}
export interface Student {
  id: string; name: string; father: string; classId: string; gender: string; phone: string; bform: string;
  dob: string; address: string; admDate: string; concession: number; concNote: string;
  status: 'Active' | 'Left'; leaveDate?: string; addedBy?: string; docs?: StudentDoc[];
}
export interface StudentDoc { id: string; type: string; name: string; mime: string; size: number; date: string }
export interface Inquiry {
  id: string; name: string; father: string; phone: string; classId: string;
  stage: 'Inquiry' | 'Test Scheduled' | 'Approved' | 'Enrolled'; note: string; date: string; test: string; rollNo: string;
}
export interface FeeItem { label: string; amt: number; kind?: string }
export interface Voucher {
  id: string; sid: string; month: string; items: FeeItem[]; concession: number; due: string;
  paid: number; settled: boolean; fineFrozen: number;
}
export interface Payment { id: string; receipt: string; vid: string; sid: string; amt: number; method: string; date: string; ref: string }
export interface PayRecord { paid: boolean; paidOn?: string; gross: number; advance: number; ded: number; net: number; absent?: number; present?: number; method?: string }
export interface Expense { id: string; date: string; cat: string; title: string; amt: number }
export interface Exam { id: string; name: string; date: string; total: number; scope?: Assign }
export interface Cell { sub: string; tid: string }
export interface Notice { id: string; type: string; title: string; body: string; date: string; audience: string }
export interface Message { id: string; ts: string; to: string; phone: string; text: string; type: string; status: string }
export interface Activity { ts: string; text: string; icon: string }
export interface Diary { items: { sub: string; text: string }[]; note: string; by: string; ts: string }
export interface MarkLog { ts: string; eid: string; cid: string; sub: string; tid: string; n: number }

/** A question the school added to the exam paper bank. For mcq: four options and the number of the right one. */
export interface OwnQuestion { id: string; sub: string; ch: string; type: 'mcq' | 'short' | 'long'; q: string; opts?: string[]; ans?: number; by: string }
/** Logo and print design. A record of its own, because the picture is much larger than the rest of the profile. */
export interface Brand {
  logo?: string; mark?: 'light' | 'dark' | 'off';
  card?: Partial<{ title: string; color: string; note: string; photo: boolean; father: boolean; cls: boolean; session: boolean; phone: boolean; address: boolean; bform: boolean }>;
}
export interface SchoolDB {
  brand?: Brand;
  v: number;
  users: User[]; markLog: MarkLog[]; diary: Record<string, Diary>; diaryDone: Record<string, boolean>;
  seq: Record<string, number>; seen: number;
  plan: { name: string; status: string; trialEnds: string; paidUntil?: string };
  questions?: OwnQuestion[];
  school: {
    name: string; short: string; code: string; theme: string; city: string; phone: string; session: string;
    finePerDay: number; dueDay: number; fineCap: number; autoFine: boolean; lateAfter: string;
    autoAbsentAlert: boolean; whatsappOn: boolean; bank: string; email?: string; kind?: string;
  };
  feeHeads: Record<string, number>;
  teachers: Teacher[]; classes: ClassRoom[]; students: Student[]; inquiries: Inquiry[];
  attendance: Record<string, Record<string, AttRec>>; tAttendance: Record<string, Record<string, AttRec>>;
  attSub: Record<string, boolean>; vouchers: Voucher[]; payments: Payment[];
  payroll: Record<string, Record<string, PayRecord>>; expenses: Expense[]; exams: Exam[];
  marks: Record<string, Record<string, Record<string, number>>>;
  timetable: Record<string, Record<string, (Cell | null)[]>>;
  notices: Notice[]; messages: Message[]; activity: Activity[]; papers: { title: string; ts: string }[];
  templates: Record<string, string>;
  syllabus: Record<string, { text: string; by: string; ts: string }>;
}
