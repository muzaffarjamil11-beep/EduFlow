import { admin, call, caller, drop, Fail, route, text } from '@/server/admin';

export const maxDuration = 60;
/** Two jobs of the EduFlow owner that need the secret key. The database checks that the caller is the owner. */
export const POST = route(async (req, b) => {
  const me = await caller(req), school = text(b.school, 40);
  if (!/^[0-9a-f-]{36}$/.test(school)) throw new Fail('Unknown school.');
  if (b.op === 'pass') {
    const u = await call<{ id: string; username: string } | null>('srv_owner_pass', { p_actor: me, p_school: school });
    if (!u) throw new Fail('Your login is not allowed to do this.', 403);
    const a = 'abcdefghjkmnpqrstuvwxyz23456789', pass = Array.from(crypto.getRandomValues(new Uint32Array(10)), (x) => a[x % a.length]).join('');
    const { error } = await admin().auth.admin.updateUserById(u.id, { password: pass });
    if (error) throw new Fail('The password could not be saved. Please try again.', 502);
    await call('srv_pass_done', { p_actor: me, p_user: u.id });
    return { username: u.username, pass };
  }
  if (b.op === 'delete') {
    const r = await call<{ users: string[]; files: string[] }>('srv_owner_delete', { p_actor: me, p_school: school, p_code: text(b.code, 20) });
    for (let i = 0; i < r.files.length; i += 500) await admin().storage.from('student-docs').remove(r.files.slice(i, i + 500));
    for (let i = 0; i < r.users.length; i += 10) await Promise.all(r.users.slice(i, i + 10).map(drop));
    return { ok: true };
  }
  throw new Fail('Unknown request.');
});
