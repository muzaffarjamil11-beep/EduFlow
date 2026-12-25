import { admin, call, caller, drop, Fail, newAccount, route, text } from '@/server/admin';

/** New logins and new passwords. The database decides who may do this for whom. */
export const POST = route(async (req, b) => {
  const me = await caller(req);
  if (b.op === 'add') {
    const p = { id: text(b.user?.id, 40), role: text(b.user?.role, 20), ref: text(b.user?.ref, 40), name: text(b.user?.name), username: text(b.user?.username, 60).toLowerCase(), email: text(b.user?.email).toLowerCase(), phone: text(b.user?.phone, 30) };
    if (!p.id || !p.username) throw new Fail('Name and username are required.');
    if (!(await call<boolean>('srv_can_add', { p_actor: me, p_role: p.role, p_ref: p.ref }))) throw new Fail('Your login is not allowed to do this.', 403);
    const u = await newAccount(b.pass);
    try { await call('srv_add', { p_actor: me, p_user: u.id, p_login: u.email, p }); }
    catch (e: any) { await drop(u.id); if (e.code === '23505') throw new Fail(`The username "${p.username}" is already taken.`, 409); throw e; }
    return { ok: true };
  }
  if (b.op === 'pass') {
    if (typeof b.pass !== 'string' || b.pass.length < 6 || b.pass.length > 72) throw new Fail('The password must have 6 to 72 characters.');
    const id = await call<string>('srv_pass', { p_actor: me, p_uid: text(b.uid, 40) }), { error } = await admin().auth.admin.updateUserById(id, { password: b.pass });
    if (error) throw new Fail(error.code === 'weak_password' ? 'This password is too easy to guess. Choose another one.' : 'The password could not be saved. Please try again.', 502);
    await call('srv_pass_done', { p_actor: me, p_user: id });
    return { ok: true };
  }
  throw new Fail('Unknown request.');
});
