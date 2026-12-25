import { call } from '@/server/admin';

export const dynamic = 'force-dynamic';
/** Vercel calls this once a day (vercel.json). A free Supabase project that nobody uses for a week is paused; one small question a day prevents that. */
export async function GET() {
  try { await call('app_info', {}); return Response.json({ ok: true }); } catch { return Response.json({ ok: false }, { status: 503 }); }
}
