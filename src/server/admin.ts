import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Server only. The secret key can read every school, so each route first asks the database what the caller may do. */
let c: SupabaseClient | undefined;
export function admin() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Fail('The online database is not set up yet.', 503);
  return (c ||= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fwkgxtfyjldfcltyjbjt.supabase.co', key, { auth: { persistSession: false, autoRefreshToken: false } }));
}
export class Fail extends Error { constructor(m: string, public status = 400) { super(m); } }
/** Id of the signed-in caller, checked with Supabase. */
export async function caller(req: Request) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  const { data } = t ? await admin().auth.getUser(t) : { data: { user: null } };
  if (!data.user) throw new Fail('Please sign in again.', 401);
  return data.user.id;
}
export async function call<T = unknown>(fn: string, args: object): Promise<T> {
  const { data, error } = await admin().rpc(fn, args);
  if (!error) return data as T;
  if (error.code === '42501') throw new Fail('Your login is not allowed to do this.', 403);
  if (/LIMIT accountants/.test(error.message)) throw new Fail('The Standard plan allows 1 accountant login. Premium has no limit.', 403);
  throw Object.assign(new Error(error.message), { code: error.code });
}
/** Auth account with an internal address. No email is ever sent to it. */
export async function newAccount(pass: unknown) {
  if (typeof pass !== 'string' || pass.length < 6 || pass.length > 72) throw new Fail('The password must have 6 to 72 characters.');
  const email = crypto.randomUUID().replace(/-/g, '') + '@eduflow.invalid', { data, error } = await admin().auth.admin.createUser({ email, password: pass, email_confirm: true });
  if (error || !data.user) throw new Fail(error?.code === 'weak_password' ? 'This password is too easy to guess. Choose another one.' : 'The login could not be created. Please try again.', 502);
  return { id: data.user.id, email };
}
export const drop = (id: string) => admin().auth.admin.deleteUser(id).catch(() => null);
export const text = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const route = (f: (req: Request, body: any) => Promise<object>) => async (req: Request) => {
  try { return Response.json(await f(req, await req.json().catch(() => ({})))); }
  catch (e: any) {
    if (e instanceof Fail) return Response.json({ error: e.message }, { status: e.status });
    console.error('api', e?.code || '', e?.message);
    return Response.json({}, { status: 500 });
  }
};
