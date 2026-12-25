'use client';
import { can, inchargeOf, logAct, navOf, ROLES, Te } from './core';
import { closeModal, currentUser, DB, DEMO_CODE, enterSchool, REG, resetUI, save, setSession, toast } from './store';
import type { User } from './types';

let push: (url: string) => void = () => {};
export const setRouter = (f: (url: string) => void) => { push = f; };
export const goto = (url: string) => push(url);
/** Opens a module, if the signed-in role may see it. */
export function go(view: string) {
  if (!can(view)) return toast('Your role does not have access to this module', 'warn');
  closeModal();
  push('/portal/' + view);
}
export const homeView = () => '/portal/' + navOf()[0];

export type PortalKey = 'principal' | 'accountant' | 'incharge' | 'subject' | 'parent';
export const ROLE_OPTS: { k: PortalKey; t: string; i: string; s: string; ph: string; hint: string }[] = [
  { k: 'principal', t: 'School Admin', i: 'shield', s: 'Run the school', ph: 'Your admin username or email', hint: 'You chose it when the school was registered.' },
  { k: 'accountant', t: 'Accountant', i: 'wallet', s: 'Fees and salaries', ph: 'e.g. imran.sheikh', hint: 'The school admin creates it for you (usually firstname.lastname).' },
  { k: 'incharge', t: 'Class Incharge', i: 'users', s: 'Own class', ph: 'e.g. usman.ali', hint: 'The school admin gives it to you (firstname.lastname).' },
  { k: 'subject', t: 'Subject Teacher', i: 'bookopen', s: 'Own subject', ph: 'e.g. rubina.aslam', hint: 'The school admin gives it to you (firstname.lastname).' },
  { k: 'parent', t: 'Parent / Student', i: 'grad', s: 'Child portal', ph: 'Roll number, e.g. 901', hint: 'Your roll number. The school sends it on WhatsApp.' },
];
export const DEMOS: { k: string; portal: PortalKey; t: string; s: string; i: string; u: string; p: string }[] = [
  { k: 'principal', portal: 'principal', t: 'School Admin', s: 'Manages the whole school', i: 'shield', u: 'admin', p: 'admin123' },
  { k: 'accountant', portal: 'accountant', t: 'Accountant', s: 'Fees, salaries and events', i: 'wallet', u: 'imran.sheikh', p: 'acc123' },
  { k: 'incharge', portal: 'incharge', t: 'Class Incharge', s: 'Prof. Usman Ali · 9th-A', i: 'users', u: 'usman.ali', p: 'teach123' },
  { k: 'subject', portal: 'subject', t: 'Subject Teacher', s: 'Dr. Rubina Aslam · Physics', i: 'bookopen', u: 'rubina.aslam', p: 'teach123' },
  { k: 'parent', portal: 'parent', t: 'Parent / Student', s: 'Muhammad Ali Khan · 9th-A', i: 'grad', u: '901', p: 'parent123' },
  { k: 'junior', portal: 'parent', t: 'Parent · Junior class', s: 'Prep · with daily diary', i: 'bookopen', u: '1301', p: 'parent123' },
];
const portalLabel = (x: User) => (x.role === 'teacher' ? (inchargeOf(x.ref) ? 'Class Incharge' : 'Subject Teacher') : ROLES[x.role].label);
const portalMatch = (x: User, sel: PortalKey) => x.role !== 'teacher' ? x.role === sel : sel === 'incharge' ? !!inchargeOf(x.ref) : sel === 'subject' && !!Te(x.ref) && (!!Te(x.ref)!.assign?.length || !inchargeOf(x.ref));

/** Returns an error message, or null after a successful sign-in. */
export function signIn(rawCode: string, rawUser: string, pass: string, portal: PortalKey): string | null {
  const code = rawCode.toUpperCase().replace(/\s/g, ''), u = rawUser.trim().toLowerCase();
  if (!code) return 'Enter your school code. The school office gives it to you.';
  if (!REG.some((r) => r.code === code)) return 'This school code was not found. Check it with the school office.';
  if (!u) return 'Enter your username or email.';
  if (!enterSchool(code)) return 'This school could not be opened on this device.';
  const x = DB.users.find((a) => a.username.toLowerCase() === u || (!!a.email && a.email.toLowerCase() === u));
  if (!x || x.pass !== pass) return 'The username or password is wrong. Please try again.';
  if (!portalMatch(x, portal)) return `"${u}" is a ${portalLabel(x)} login. Choose "${portalLabel(x)}" above and sign in again.`;
  if (!x.active) return 'This account is switched off. Please contact the school office.';
  x.last = new Date().toISOString();
  resetUI(); setSession(x.id); save();
  push(homeView());
  return null;
}
export function signOut() { const code = DB.school.code; closeModal(); setSession(null); push(code === DEMO_CODE ? '/' : '/s/' + code); }
export function changePassword(a: string, b: string): string | null {
  const u = currentUser();
  if (!u) return 'Please sign in again.';
  if (a.length < 6) return 'Use at least 6 characters';
  if (a !== b) return 'Passwords do not match';
  if (a === u.pass) return 'Choose a password that is different from the temporary one';
  u.pass = a; u.must = false; logAct(`${u.name} set a new password`, 'lock'); save();
  return null;
}
