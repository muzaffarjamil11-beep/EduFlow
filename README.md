# EduFlow

School and college management app for Pakistani schools, built with Next.js, React, TypeScript and Tailwind CSS.

**Status: front end only.** There is no server or database yet. Each school's data is saved in the browser it was created in, sign-in is checked in the browser, WhatsApp messages are only logged, and online payments are a demo. Do not enter real student data.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. The demo school's test logins are listed on the home page.

Other commands: `npm run build`, `npm start`, `npm run typecheck`.

## Where things are

- `src/app`: pages (home, register, school sign-in link `/s/[code]`, portal)
- `src/views`: one file per module (fees, attendance, exams...)
- `src/components`: shared UI, dialogs and the portal shell
- `src/lib`: data, business rules, print layouts, Urdu dictionary
