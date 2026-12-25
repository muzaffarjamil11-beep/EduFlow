import type { Metadata } from 'next';
import { Contact, LegalPage } from '@/components/legal';

export const metadata: Metadata = { title: 'Privacy Policy' };
export default function Page() {
  return (
    <LegalPage english t="Privacy Policy" s="Last updated: 25 December 2026">
      <section><h2>Who is responsible</h2><p>Your school decides which data of students, parents and staff is entered and what it is used for. EduFlow stores and shows this data for the school.</p></section>
      <section><h2>What is stored</h2><ul><li>School: name, city, phone, email, logo and settings.</li><li>Students: name, guardian name and phone, class, date of birth, B-Form number, address, attendance, marks, fees, and the documents the school uploads.</li><li>Staff: name, phone, subjects, attendance and salary.</li><li>Logins: username, time of the last sign-in, and the password in scrambled form. Nobody can read the password.</li><li>Plan payments of the school: amount, method and transaction ID.</li></ul></section>
      <section><h2>Who can see it</h2><ul><li>Only people with a login of the same school. Every school is kept separate in the database.</li><li>Parents see only their own children. Teachers see only their own classes. The accountant sees fees and salaries, but no documents.</li><li>EduFlow sees totals for each school, such as the number of students. We open the data of a school only when the school asks for help, to fix a fault, or when the law requires it.</li></ul></section>
      <section><h2>What we do not do</h2><ul><li>We do not sell data and we show no advertising.</li><li>We do not send messages to parents by ourselves. WhatsApp and SMS messages are sent by the school from its own phone.</li></ul></section>
      <section><h2>Where it is kept</h2><p>The database and files are kept by Supabase in the region Mumbai, India. The website runs on Vercel. Both companies process the data only to provide their service. Messages you send with WhatsApp or SMS also pass through those services.</p></section>
      <section><h2>This device</h2><p>The app saves your sign-in, language and colours in your browser. It uses no tracking cookies.</p></section>
      <section><h2>How long it is kept</h2><p>As long as the school uses EduFlow. The admin can download a copy and delete all school data in Settings at any time. When a school asks us to close its account, we delete its data. Copies in backups can stay for a short time.</p></section>
      <section><h2>Your rights</h2><p>Parents and staff can ask the school to show, correct or delete their data. The school can ask us for help.</p></section>
      <section><h2>Contact</h2><Contact /></section>
    </LegalPage>
  );
}
