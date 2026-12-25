'use client';
import { can, inchargeOf, logAct, navOf, ROLES, Te } from './core';
import { api, enter, flush, leave } from './sync';
import { CLOUD, closeModal, currentUser, DB, enterSchool, REG, resetUI, save, setSession, toast } from './store';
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
  { k: 'accountant', t: 'Accountant', i: 'wallet', s: 'Fees and salaries', ph: 'firstname.lastname', hint: 'The school admin creates it for you (usually firstname.lastname).' },
  { k: 'incharge', t: 'Class Incharge', i: 'users', s: 'Own class', ph: 'firstname.lastname', hint: 'The school admin gives it to you (firstname.lastname).' },
  { k: 'subject', t: 'Subject Teacher', i: 'bookopen', s: 'Own subject', ph: 'firstname.lastname', hint: 'The school admin gives it to you (firstname.lastname).' },
  { k: 'parent', t: 'Parent / Student', i: 'grad', s: 'Child portal', ph: 'Roll number', hint: 'Your roll number. The school sends it on WhatsApp.' },
];
const portalLabel = (x: User) => (x.role === 'teacher' ? (inchargeOf(x.ref) ? 'Class Incharge' : 'Subject Teacher') : ROLES[x.role].label);
const portalMatch = (x: User, sel: PortalKey) => x.role !== 'teacher' ? x.role === sel : sel === 'incharge' ? !!inchargeOf(x.ref) : sel === 'subject' && !!Te(x.ref) && (!!Te(x.ref)!.assign?.length || !inchargeOf(x.ref));

let lastPass = '';
/** Returns an error message, or null after a successful sign-in. */
export async function signIn(rawCode: string, rawUser: string, pass: string, portal: PortalKey): Promise<string | null> {
  const code = rawCode.toUpperCase().replace(/\s/g, ''), u = rawUser.trim().toLowerCase();
  if (!code) return 'Enter your school code. The school office gives it to you.';
  if (CLOUD) {
    if (!u || !pass) return 'Enter your username and password.';
    const err = await enter(code, u, pass);
    if (err) return err;
    const x = currentUser()!;
    if (!portalMatch(x, portal)) { const l = portalLabel(x); await leave(); return `"${u}" is a ${l} login. Choose "${l}" above and sign in again.`; }
    lastPass = pass; resetUI(); push(homeView());
    return null;
  }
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
export function signOut() { const code = DB.school.code; closeModal(); lastPass = ''; if (CLOUD) { void leave().then(() => push('/s/' + code)); return; } setSession(null); push('/s/' + code); }
export async function changePassword(a: string, b: string): Promise<string | null> {
  const u = currentUser();
  if (!u) return 'Please sign in again.';
  if (a.length < 6) return 'Use at least 6 characters';
  if (a !== b) return 'Passwords do not match';
  if (a === (CLOUD ? lastPass : u.pass)) return 'Choose a password that is different from the temporary one';
  if (CLOUD) {
    try { await flush(); await api('users', { op: 'pass', uid: u.id, pass: a }); } catch (e: any) { return e.shown ? e.message : 'No connection to the server. Please try again.'; }
    const code = DB.school.code, name = u.username;
    logAct(`${u.name} set a new password`, 'lock');
    const err = await enter(code, name, a);
    lastPass = a;
    return err || null;
  }
  u.pass = a; u.must = false; logAct(`${u.name} set a new password`, 'lock'); save();
  return null;
}
