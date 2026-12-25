import { admin, call, caller, drop, route } from '@/server/admin';

export const maxDuration = 60;
/** Settings > Clear School Data. Only the admin, only the own school. */
export const POST = route(async (req) => {
  const r = await call<{ users: string[]; files: string[] }>('srv_clear', { p_actor: await caller(req) });
  for (let i = 0; i < r.files.length; i += 500) await admin().storage.from('student-docs').remove(r.files.slice(i, i + 500));
  for (let i = 0; i < r.users.length; i += 10) await Promise.all(r.users.slice(i, i + 10).map(drop));
  return { ok: true };
});
