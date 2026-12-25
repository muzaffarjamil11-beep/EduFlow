'use client';
/** Data of the owner panel (/owner). Its sign-in is kept apart from the school logins of the same browser. */
import type { SupabaseClient } from '@supabase/supabase-js';
import { type AppInfo, KEY, type PlanRequest, URL_ } from './sync';

let client: Promise<SupabaseClient> | undefined;
const sb = () => (client ||= import('@supabase/supabase-js').then((m) => m.createClient(URL_, KEY, { auth: { storageKey: 'eduflow_owner_auth', detectSessionInUrl: false } })));
export interface OwnerSchool { id: string; code: string; active: boolean; created: string; name: string; city: string; phone: string; plan: { name: string; status: string; trialEnds: string; paidUntil?: string }; level: 'full' | 'standard' | 'none'; admin: string; username: string; email: string; last: string | null; students: number; teachers: number }
export interface OwnerData { settings: AppInfo; db: number; files: number; requests: PlanRequest[]; schools: OwnerSchool[] }

export async function ownerCall<T = void>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await (await sb()).rpc(fn, args);
  if (error) throw Object.assign(new Error(error.message), { code: error.code });
  return data as T;
}
export async function ownerApi<T>(body: object): Promise<T> {
  const { data } = await (await sb()).auth.getSession();
  const r = await fetch('/api/owner', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + (data.session?.access_token || '') }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'The server did not answer. Please try again.');
  return j;
}
export const ownerIn = async () => !!(await (await sb()).auth.getSession()).data.session;
export const ownerLeave = async () => { await (await sb()).auth.signOut({ scope: 'local' }).catch(() => {}); };
export async function ownerSignIn(email: string, password: string) {
  const { error } = await (await sb()).auth.signInWithPassword({ email, password });
  return !error ? '' : error.status === 400 ? 'The email or password is wrong.' : error.status === 429 ? 'Too many tries. Please wait a few minutes.' : 'No connection to the server. Please try again.';
}
