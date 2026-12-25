import { DB } from './store';
import { diffDays, TODAY } from './util';

export const TRIAL_DAYS = 7;
/** Limits of the Standard plan. The free trial and Premium have no limits. */
export const LIMITS = { students: 300, teachers: 20, accountants: 1 };
export type LimitKey = keyof typeof LIMITS;
export type Extra = 'paper' | 'bulk' | 'online';

export const PLANS: { name: string; price: number; about: string; points: string[] }[] = [
  { name: 'Standard', price: 2000, about: 'For small and medium schools', points: [`Up to ${LIMITS.students} students`, `Up to ${LIMITS.teachers} teachers`, `${LIMITS.accountants} accountant login`, 'Attendance, fees, exams, timetable, diary and syllabus', 'Portals for teachers and parents', 'Absent alerts and single messages on WhatsApp and SMS'] },
  { name: 'Premium', price: 3000, about: 'Everything, with no limits', points: ['Unlimited students and teachers', 'Unlimited accountant logins', 'Everything in Standard', 'Exam Paper Builder', 'Bulk messages: one list for the whole school', 'Parents can pay fees online'] },
];
export const EXTRAS: Record<Extra, string> = { paper: 'The Exam Paper Builder', bulk: 'Bulk messaging', online: 'Online fee payment' };

export const onTrial = () => DB.plan.status === 'Trial';
export const trialLeft = () => Math.max(0, diffDays(TODAY(), DB.plan.trialEnds));
export const trialOver = () => onTrial() && trialLeft() === 0;
/** True on the free trial and on Premium. */
export const fullAccess = () => onTrial() || DB.plan.name === 'Premium';
export const used = (): Record<LimitKey, number> => ({
  students: DB.students.filter((s) => s.status === 'Active').length,
  teachers: DB.teachers.length,
  accountants: DB.users.filter((u) => u.role === 'accountant' && u.active).length,
});
