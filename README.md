# EduFlow

School and college management app for Pakistani schools, built with Next.js, React, TypeScript and Tailwind CSS.

**Status: testing.** The app runs in one of two modes:

- **Online** (when the server has `SUPABASE_SECRET_KEY`): data, logins and documents are in Supabase, and each school can only reach its own rows.
- **Browser only** (without that key): each school's data stays in the browser it was created in.

WhatsApp and SMS open with the message ready and are sent by hand. Plan payments are a test. Do not enter real student data yet.

## Switch the online database on

1. Supabase > SQL Editor > New query: paste all of [supabase/schema.sql](supabase/schema.sql) and press Run. It is safe to run again after an update.
2. Vercel > Project > Settings > Environment Variables: add `SUPABASE_SECRET_KEY` with the secret key from Supabase (Project Settings > API Keys). Never put this key in the code or in a chat.
3. Vercel > Deployments > Redeploy.

How it fits together: `src/lib/sync.ts` sends changed records and loads new ones, `src/lib/records.ts` maps the school document to records, `src/app/api` creates logins and passwords with the secret key, and the rules in `supabase/schema.sql` decide who may read or write what.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. Register a school to begin; it starts empty.

Other commands: `npm run build`, `npm start`, `npm run typecheck`.

## Where things are

- `src/app`: pages (home, register, school sign-in link `/s/[code]`, portal)
- `src/views`: one file per module (fees, attendance, exams...)
- `src/components`: shared UI, dialogs and the portal shell
- `src/lib`: data, business rules, print layouts, Urdu dictionary
