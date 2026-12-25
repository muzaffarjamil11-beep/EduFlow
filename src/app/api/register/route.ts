import { call, drop, Fail, newAccount, route, text } from '@/server/admin';

/** A new school: its admin login and its empty data. */
export const POST = route(async (_req, b) => {
  const a = { name: text(b.admin?.name), username: text(b.admin?.username, 60).toLowerCase(), email: text(b.admin?.email).toLowerCase() };
  if (!a.name || !a.username || !Array.isArray(b.rows) || b.rows.length > 200 || JSON.stringify(b.rows).length > 300_000) throw new Fail('Please fill in the form again.');
  const city = text(b.city).replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X'), u = await newAccount(b.pass);
  for (let n = 0; n < 6; n++) {
    const code = `PK-${city}-${1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)}`;
    try { await call('srv_register', { p_code: code, p_user: u.id, p_login: u.email, p_admin: a, p_rows: b.rows }); return { code }; }
    catch (e: any) {
      if (e.code === '23505') continue; // code already taken: try another one
      await drop(u.id);
      if (/BUSY/.test(e.message)) throw new Fail('Many schools are registering right now. Please try again in an hour.', 429);
      throw e;
    }
  }
  await drop(u.id);
  throw new Fail('The school could not be created. Please try again.', 500);
});
