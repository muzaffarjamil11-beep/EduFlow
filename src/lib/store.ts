'use client';
/**
 * The open school. Views only read `DB` and change it through functions that end in `save()`.
 * Online (CLOUD) the data lives in Supabase, see sync.ts. Without a server it stays in this browser: one JSON document per school in localStorage.
 */
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import * as sync from './sync';
import { applyTheme, curMode } from './theme';
import { TODAY } from './util';
import type { SchoolDB, User } from './types';

const REG_KEY = 'eduflow_next_schools', LAST_KEY = 'eduflow_next_last', CLEAN_KEY = 'eduflow_next_no_demo', SES_KEY = 'eduflow_next_session';
const dbKey = (c: string) => 'eduflow_next_db_' + c;
const VERSION = 4;
/** On as soon as the server has its Supabase secret key (see next.config.ts). */
export const CLOUD = process.env.NEXT_PUBLIC_CLOUD === '1';

export let DB: SchoolDB = null as unknown as SchoolDB;
export let REG: { code: string; name: string; city: string }[] = [];
/** Signed-in user of this browser tab. Kept per tab so two portals can be open side by side. */
let session: { code: string; uid: string } | null = null;
let ready = false, booting = false;

/* ---------- change notification ---------- */
let version = 0;
const subs = new Set<() => void>();
export const emit = () => { version++; subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useStore = () => useSyncExternalStore(subscribe, () => version, () => 0);
/** Loads browser data after hydration. Returns false until it is safe to read DB. */
export function useReady() {
  useStore();
  useEffect(boot, []);
  return ready;
}

/* ---------- persistence ---------- */
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
let timer: ReturnType<typeof setTimeout> | undefined;
let warned = false;
function flush() {
  if (timer === undefined) return;
  clearTimeout(timer); timer = undefined;
  if (DB && !write(dbKey(DB.school.code), JSON.stringify(DB)) && !warned) {
    warned = true;
    toast('This browser is out of storage space. New changes are not being saved.', 'err');
  }
}
export function save() {
  if (CLOUD) { sync.saveSoon(); return emit(); }
  clearTimeout(timer);
  timer = setTimeout(flush, 150);
  emit();
}
function loadDB(c: string): SchoolDB | null {
  try { const d = JSON.parse(read(dbKey(c)) || 'null'); return d && d.v === VERSION ? d : null; } catch { return null; }
}
export function isBackup(d: any): d is SchoolDB {
  return !!d && d.v === VERSION && !!d.school?.code && !!d.seq &&
    ['students', 'teachers', 'classes', 'users', 'vouchers', 'payments', 'exams', 'notices', 'messages', 'activity', 'expenses', 'inquiries', 'papers', 'markLog'].every((k) => Array.isArray(d[k])) &&
    ['attendance', 'tAttendance', 'attSub', 'marks', 'timetable', 'payroll', 'diary', 'diaryDone', 'templates', 'feeHeads', 'plan'].every((k) => d[k] && typeof d[k] === 'object');
}
export function setDB(d: SchoolDB) { DB = d; save(); }
export function nextId(k: string): string | number {
  if (!CLOUD) return (DB.seq[k] = (DB.seq[k] || 0) + 1);
  if (k === 'T') return Math.max(0, ...DB.teachers.map((t) => +t.id.slice(1) || 0)) + 1;
  // several people work at the same time, so numbers cannot be counted on one device
  const a = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  return Math.floor((Date.now() - 1.76e12) / 1000).toString(36).toUpperCase() + Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => a[x % 32]).join('');
}
/** Online: opens the loaded data for the signed-in login, or closes it (null). */
export function openSession(d: SchoolDB | null, uid: string) {
  const fresh = !session;
  if (!d) { session = null; return emit(); }
  DB = d; session = { code: d.school.code, uid };
  if (!REG.some((r) => r.code === d.school.code)) REG = [...REG, { code: d.school.code, name: d.school.name, city: d.school.city }];
  write(LAST_KEY, d.school.code); applyTheme(d.school.theme || 'indigo', curMode());
  if (fresh) resetUI();
  emit();
}

export function enterSchool(code: string) {
  if (DB?.school.code === code) return true;
  flush();
  const d = loadDB(code);
  if (!d) return false;
  DB = d;
  write(LAST_KEY, code);
  applyTheme(d.school.theme || 'indigo', curMode());
  resetUI();
  save();
  return true;
}
/** The school last used on this device, or '' before the first one is registered. */
export const lastCode = () => { const c = read(LAST_KEY); if (CLOUD) return c || ''; return c && REG.some((r) => r.code === c) ? c : REG[REG.length - 1]?.code || ''; };
export function registerSchool(d: SchoolDB) {
  flush();
  REG = [...REG, { code: d.school.code, name: d.school.name, city: d.school.city }];
  write(REG_KEY, JSON.stringify(REG)); write(LAST_KEY, d.school.code);
  DB = d; applyTheme(d.school.theme, curMode()); resetUI(); save();
}
function loadReg() {
  try { REG = JSON.parse(read(REG_KEY) || '[]'); } catch { REG = []; }
  // earlier builds stored a demo school in the browser: remove it once
  if (!read(CLEAN_KEY)) {
    REG = REG.filter((r) => r.code !== 'PK-LHR-992' || r.name !== 'Crescent College & Higher Secondary School');
    if (!REG.some((r) => r.code === 'PK-LHR-992')) try { localStorage.removeItem(dbKey('PK-LHR-992')); } catch { /* private mode */ }
    write(REG_KEY, JSON.stringify(REG)); write(CLEAN_KEY, '1');
  }
}

export const currentUser = (): User | null => (session && DB && DB.school.code === session.code && DB.users.find((u) => u.id === session!.uid)) || null;
export function setSession(uid: string | null) {
  session = uid ? { code: DB.school.code, uid } : null;
  try { if (session) sessionStorage.setItem(SES_KEY, JSON.stringify(session)); else sessionStorage.removeItem(SES_KEY); } catch { /* private mode */ }
  emit();
}

function boot() {
  if (ready || booting) return;
  booting = true;
  if (CLOUD) { void sync.start().then(() => { ready = true; emit(); }); return; }
  ready = true;
  loadReg();
  try { session = JSON.parse(sessionStorage.getItem(SES_KEY) || 'null'); } catch { session = null; }
  if (!session || !enterSchool(session.code)) { session = null; if (lastCode()) enterSchool(lastCode()); }
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  // another tab saved the same school: pick up its data so tabs do not overwrite each other
  addEventListener('storage', (e) => {
    if (e.key === REG_KEY) loadReg();
    else if (DB && e.key === dbKey(DB.school.code)) { const d = loadDB(DB.school.code); if (d) { clearTimeout(timer); timer = undefined; DB = d; } }
    else return;
    emit();
  });
  emit();
}

/* ---------- screen state that must survive moving between modules ---------- */
const freshUI = () => ({
  attMode: 'student' as 'student' | 'teacher', attDate: TODAY(), attClass: '',
  stu: { q: '', cls: 'ALL', fee: 'ALL' },
  feeTab: 'vouchers', fee: { q: '', month: '', cls: 'ALL', status: 'ALL' }, rcpt: { from: '', to: '' }, expMonth: '', payMonth: '',
  ttView: '', exam: { id: '', cls: '' }, msgTab: 'compose', noticeFilter: 'ALL', calMonth: '', child: '', acTab: 'students', acCls: 'ALL',
  tm: { key: '', eid: '' }, mc: '', dy: { cid: '', date: TODAY() }, sylWk: '', sylCls: '',
});
export type UIState = ReturnType<typeof freshUI>;
export let UI: UIState = freshUI();
export function resetUI() {
  UI = freshUI();
  const c0 = DB?.classes[0]?.id || '';
  UI.attClass = c0;
  const past = DB?.exams.filter((e) => !e.scope && e.date <= TODAY());
  UI.exam = { id: (past?.[past.length - 1] || DB?.exams.find((e) => !e.scope))?.id || '', cls: c0 };
}
export const setUI = (p: Partial<UIState>) => { Object.assign(UI, p); emit(); };

/* ---------- toasts and dialogs ---------- */
export type ToastType = 'ok' | 'warn' | 'err';
export let TOASTS: { id: number; msg: string; type: ToastType }[] = [];
let uid = 0;
export function toast(msg: string, type: ToastType = 'ok') {
  const id = ++uid;
  TOASTS = [...TOASTS.slice(-2), { id, msg, type }];
  emit();
  setTimeout(() => { TOASTS = TOASTS.filter((t) => t.id !== id); emit(); }, 3800);
}
export let MODAL: { id: number; node: ReactNode; locked: boolean } | null = null;
export const openModal = (node: ReactNode, locked = false) => { MODAL = { id: ++uid, node, locked }; emit(); };
/** A document in the print preview. It lies over an open dialog, so the dialog is still there afterwards. */
export interface PrintJob { html: string; landscape: boolean; title: string; edit: boolean }
export let PRINT: PrintJob | null = null;
export const openPrint = (j: PrintJob) => { PRINT = j; emit(); };
export const closePrint = () => { if (PRINT) { PRINT = null; emit(); } };
export const closeModal = () => { if (MODAL) { MODAL = null; emit(); } };
