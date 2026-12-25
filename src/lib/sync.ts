'use client';
/**
 * Online data layer (Supabase). The screens change `DB` and call save(); this file sends only the changed records,
 * and brings in what others changed. What a user may read or write is decided by the database rules in supabase/schema.sql.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { assemble, flatten, LOGS, type Row, rowKey } from './records';
import { currentUser, DB, emit, MODAL, openSession, REG, toast } from './store';
import type { SchoolDB, User } from './types';
import { addDays, TODAY } from './util';

export const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fwkgxtfyjldfcltyjbjt.supabase.co';
/** The publishable key is meant to be public. The secret key is only ever on the server. */
export const KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || 'sb_publishable_I09wOoQOYJdof2X5COhQ0Q_XvCD_b-M';
let client: Promise<SupabaseClient> | undefined;
export const sb = () => (client ||= import('@supabase/supabase-js').then((m) => m.createClient(URL_, KEY, { auth: { storageKey: 'eduflow_next_auth', detectSessionInUrl: false } })));

/* ---------- state ---------- */
type Rec = { k: string; i: string; d: any; rev: number };
let rows = new Map<string, Rec>();                    // what the server has
let base = new Map<string, string>();                 // the same as the screens see it, to find local changes
let baseUsers = new Map<string, { f: string; pass: string }>();
let since = '', from = '', me = '', mates: SchoolDB['students'] = [], mateMarks: [string, string, string, number][] = [];
const days = new Set<string>();
export let SCHOOL_ID = '';
export let STATE: 'ok' | 'saving' | 'offline' = 'ok';
const setState = (s: typeof STATE) => { if (s !== STATE) { STATE = s; emit(); } };
const FIELDS = ['name', 'ref', 'username', 'email', 'phone', 'active'] as const;
const fieldsOf = (u: User) => JSON.stringify(FIELDS.map((f) => u[f] ?? ''));
const seenKey = () => 'eduflow_next_seen_' + SCHOOL_ID;

function rebuild(users: User[]) {
  const db = assemble(rows.values(), users);
  // classmates of a child: no names or roll numbers, only for the class average and position
  mates.forEach((m) => db.students.push({ ...m }));
  mateMarks.forEach(([e, id, sub, v]) => { ((db.marks[e] ||= {})[id] ||= {})[sub] = v; });
  try { db.seen = +(localStorage.getItem(seenKey()) || 0); } catch { /* private mode */ }
  base = new Map([...flatten(db)].map(([k, r]) => [k, JSON.stringify(r.d)]));
  baseUsers = new Map(users.map((u) => [u.id, { f: fieldsOf(u), pass: u.pass || '' }]));
  openSession(db, me);
}
function changes() {
  const out: Row[] = [], now = flatten(DB);
  for (const [k, r] of now) if (base.get(k) !== JSON.stringify(r.d)) out.push([r.k, r.i, rows.get(k)?.rev ?? null, r.d]);
  for (const k of base.keys()) if (!now.has(k)) {
    const [kind, id] = k.split('\n'), r = rows.get(k);
    if (r && (!LOGS.includes(kind) || (kind === 'messages' && !DB.messages.length && currentUser()?.role === 'principal'))) out.push([kind, id, r.rev, null]);
  }
  return out;
}
const userChanges = () => DB.users.filter((u) => { const b = baseUsers.get(u.id); return !b || b.f !== fieldsOf(u) || (!!u.pass && b.pass !== u.pass); });
const dirty = () => !!DB && !!me && (changes().length > 0 || userChanges().length > 0);

/* ---------- reading ---------- */
async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error, status } = await (await sb()).rpc(fn, args);
  if (error) throw Object.assign(new Error(error.message), { code: error.code, status });
  return data as T;
}
interface Pulled { off?: boolean; now: string; school: string; me: string; members: User[]; rows: Row[]; mates: [string, [string, string, number][]][] | null }
const put = (l: Row[]) => l.forEach(([k, i, rev, d]) => { const key = rowKey(k, i); if (d === null) rows.delete(key); else rows.set(key, { k, i, d, rev: rev! }); });
/** Loads everything this login may see. Returns false when the login is switched off. */
export async function load() {
  const f = addDays(TODAY(), -45), p = await rpc<Pulled>('pull', { p_from: f });
  if (p.off) return false;
  from = f; since = p.now; me = p.me; SCHOOL_ID = p.school; days.clear(); rows = new Map(); mates = []; mateMarks = [];
  put(p.rows);
  (p.mates || []).forEach(([classId, l], n) => { const id = '~' + n; mates.push({ id, classId, name: '', father: '', gender: '', phone: '', bform: '', dob: '', address: '', admDate: '', concession: 0, concNote: '', status: 'Active' }); l.forEach(([e, sub, v]) => mateMarks.push([e, id, sub, v])); });
  rebuild(p.members.map((u) => ({ ...u, pass: '' })));
  return true;
}
/** Brings in changes of other users. Waits while a form is open or something is unsaved. */
async function refresh() {
  if (!me || busy || MODAL || document.hidden || dirty()) return;
  try {
    const p = await rpc<Pulled>('pull', { p_from: from, p_since: since });
    if (p.off) { toast('This account is switched off. Please contact the school office.', 'err'); return leave(); }
    if (busy || MODAL || dirty()) return;
    since = p.now;
    const news = p.rows.filter(([k, i, rev, d]) => { const r = rows.get(rowKey(k, i)); return d === null ? !!r : r?.rev !== rev; });
    const old = new Map(DB.users.map((u) => [u.id, u])), users = p.members.map((u) => ({ ...u, pass: old.get(u.id)?.pass || '' }));
    const strip = (l: User[]) => JSON.stringify(l.map((u) => [u.id, fieldsOf(u), u.must]));
    if (!news.length && strip(users) === strip(DB.users)) return;
    put(news); rebuild(users);
  } catch { /* the next round tries again */ }
}
/** Attendance older than 45 days is loaded only when someone opens that day. */
export async function needDay(d: string) {
  if (d >= from || days.has(d)) return true;
  try {
    await flush();
    const l = await rpc<Row[]>('pull_day', { p_day: d });
    if (dirty()) return false;
    days.add(d); put(l); rebuild(DB.users);
    return true;
  } catch { toast('Could not load this day. Check the internet connection.', 'err'); return false; }
}
/** Complete copy of the school for a backup file. No passwords: the database only keeps them in scrambled form. */
export async function fullCopy(): Promise<SchoolDB> {
  await flush();
  const p = await rpc<Pulled>('pull', { p_from: '0' });
  return assemble(p.rows.map(([k, i, , d]) => ({ k, i, d })), p.members);
}

/* ---------- writing ---------- */
let busy: Promise<void> | null = null, timer: ReturnType<typeof setTimeout> | undefined, fails = 0;
export function saveSoon() { clearTimeout(timer); timer = setTimeout(() => { void flush(); }, 400); }
export function flush(): Promise<void> { clearTimeout(timer); return (busy ||= send().finally(() => { busy = null; })); }

export async function api(path: string, body: unknown) {
  const { data } = await (await sb()).auth.getSession();
  const r = await fetch('/api/' + path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (data.session?.access_token || '') }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'The server did not answer. Please try again.'), { status: r.status, shown: !!j.error });
  return j;
}
async function send() {
  if (!DB || !me) return;
  try { if (DB.seen) localStorage.setItem(seenKey(), String(DB.seen)); } catch { /* private mode */ }
  try {
    for (;;) {
      const l = changes().slice(0, 3000);
      if (!l.length) break;
      setState('saving');
      const sent = l.map((c) => JSON.stringify(c[3])), revs = await rpc<number[]>('push', { p_changes: l });
      l.forEach(([k, i, , d], n) => { const key = rowKey(k, i); if (d === null) { rows.delete(key); base.delete(key); } else { rows.set(key, { k, i, d: JSON.parse(sent[n]), rev: revs[n] }); base.set(key, sent[n]); } });
    }
    const l = userChanges();
    for (let i = 0; i < l.length; i += 4) { setState('saving'); await Promise.all(l.slice(i, i + 4).map(sendUser)); }
    fails = 0; setState('ok');
    if (dirty()) saveSoon();
  } catch (e: any) {
    const msg = String(e?.message || '');
    if (/CONFLICT/.test(msg)) await again('Someone else changed the same record just now. The newest data is loaded: please check it and try again.');
    else if (/EXPIRED/.test(msg)) await again('The plan of this school has ended. Nothing can be saved until it is renewed.');
    else if (/LIMIT/.test(msg)) await again('The limit of the Standard plan is reached. Premium has no limit.');
    else if (e?.code === '42501' || /BAD_CHANGE/.test(msg)) await again('This change could not be saved: your login is not allowed to make it.');
    else if (e?.status === 401) { toast('Please sign in again.', 'err'); await leave(); }
    else { setState('offline'); if (!fails++) toast('Not saved yet: no connection to the server. Keep this page open, it keeps trying.', 'err'); clearTimeout(timer); timer = setTimeout(() => { void flush(); }, Math.min(30000, 3000 * fails)); }
  }
}
async function again(msg: string) { toast(msg, 'err'); try { await load(); setState('ok'); } catch { setState('offline'); } }
async function sendUser(u: User) {
  const b = baseUsers.get(u.id), done = () => baseUsers.set(u.id, { f: fieldsOf(u), pass: u.pass });
  try {
    if (!b) { await api('users', { op: 'add', user: { id: u.id, role: u.role, ref: u.ref, name: u.name, username: u.username, email: u.email || '', phone: u.phone || '' }, pass: u.pass }); return void done(); }
    if (u.pass && b.pass !== u.pass) await api('users', { op: 'pass', uid: u.id, pass: u.pass });
    if (u.id === me && u.pass && b.pass !== u.pass) await signAgain(u.username, u.pass);
    if (b.f !== fieldsOf(u)) await rpc('member_update', { p_uid: u.id, p: Object.fromEntries(FIELDS.map((f) => [f, u[f] ?? ''])) });
    done();
  } catch (e: any) {
    if (!e.shown && !e.code) throw e; // no connection: keep it and try again
    toast(`${u.name}: ${e.shown ? e.message : 'the login could not be saved'}`, 'err');
    if (!b) { DB.users = DB.users.filter((x) => x !== u); emit(); } else { u.pass = b.pass; done(); }
  }
}

/* ---------- signing in and out ---------- */
interface Info { name: string; city: string; theme: string; login: string }
export async function findSchool(code: string, user = '') {
  const i = await rpc<Info | null>('login_info', { p_code: code, p_user: user });
  if (i && !REG.some((r) => r.code === code)) REG.push({ code, name: i.name, city: i.city });
  return i;
}
/** Forgets the old session first: after a password change the server no longer accepts it. */
const forget = async () => { await (await sb()).auth.signOut({ scope: 'local' }).catch(() => {}); };
async function signAgain(user: string, pass: string) {
  await forget();
  const i = await findSchool(DB.school.code, user);
  await (await sb()).auth.signInWithPassword({ email: i!.login, password: pass });
}
/** Returns an error message, or '' when the data of the school is loaded. */
export async function enter(code: string, user: string, pass: string): Promise<string> {
  try {
    await forget();
    const i = await findSchool(code, user);
    if (!i) return 'This school code was not found. Check it with the school office.';
    const { error } = await (await sb()).auth.signInWithPassword({ email: i.login, password: pass });
    if (error) return error.status === 429 ? 'Too many tries. Please wait a few minutes.' : error.status === 400 ? 'The username or password is wrong. Please try again.' : 'No connection to the server. Please try again.';
    if (!(await load())) { await leave(); return 'This account is switched off. Please contact the school office.'; }
    void rpc('seen').catch(() => {});
    return '';
  } catch { return 'No connection to the server. Please try again.'; }
}
/** Ends the session on this device. */
export async function leave() {
  if (me) await Promise.race([flush(), new Promise((r) => setTimeout(r, 4000))]);
  me = ''; rows = new Map(); base = new Map(); baseUsers = new Map(); mates = []; mateMarks = []; STATE = 'ok';
  openSession(null, '');
  await forget();
}
export async function promoteOnline(to: string, pairs: [string, string][]) { await flush(); await rpc('promote_students', { p_to: to, p_pairs: pairs }); await load(); }
export async function clearOnline() { await flush(); await api('clear', {}); await load(); }

/* ---------- plan payments ---------- */
/** What the owner of EduFlow filled in: where to pay and how to get help. Empty until then. */
export type AppInfo = Partial<Record<'whatsapp' | 'email' | 'jazzcash' | 'jazzcashName' | 'easypaisa' | 'easypaisaName' | 'bank' | 'bankName' | 'iban', string>>;
let info: Promise<AppInfo> | undefined;
export const appInfo = () => (info ||= rpc<AppInfo | null>('app_info').then((x) => x || {}).catch(() => { info = undefined; return {}; }));
export interface PlanRequest { id: number; school: string; plan: string; months: number; amount: number; method: string; ref: string; status: 'pending' | 'approved' | 'rejected'; note: string; at: string }
export const myRequests = () => rpc<PlanRequest[]>('my_requests');
export const requestPlan = (p: { plan: string; months: number; method: string; ref: string }) => rpc<void>('plan_request', { p });
/** Loads the plan again after the payment was approved. */
export async function reload() { await flush(); await load(); }

/* ---------- backup reminder ---------- */
const backupKey = () => 'eduflow_next_backup_' + SCHOOL_ID;
export const backupDone = () => { try { localStorage.setItem(backupKey(), TODAY()); } catch { /* private mode */ } emit(); };
/** True when this device has not downloaded a backup for a week and there is something to lose. */
export const backupDue = () => { try { return !!SCHOOL_ID && DB.students.length > 0 && (localStorage.getItem(backupKey()) || '') < addDays(TODAY(), -7); } catch { return false; } };

/** Restores the session of this device, then keeps the data fresh. */
export async function start() {
  for (let n = 0; ; n++) {
    try {
      const { data } = await (await sb()).auth.getSession();
      if (data.session && !(await load())) await leave();
      break;
    } catch (e: any) {
      if (e?.status === 401 || e?.status === 403) { await leave(); break; }
      if (!n) toast('No connection to the server. Trying again...', 'err');
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
  setInterval(() => { void refresh(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) void flush(); else void refresh(); });
  addEventListener('online', () => { void flush(); });
  addEventListener('beforeunload', (e) => { if (dirty()) { void flush(); e.preventDefault(); } });
}
