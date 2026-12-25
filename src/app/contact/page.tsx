import type { Metadata } from 'next';
import { Contact, LegalPage } from '@/components/legal';

export const metadata: Metadata = { title: 'Contact' };
export default function Page() {
  return (
    <LegalPage t="Contact" s="We help school admins with registration, plans and payments.">
      <section><h2>EduFlow support</h2><Contact /></section>
      <section><h2>Admin forgot the password?</h2><p>Send us your school code from the phone number you gave when you registered the school. We call back to check that it is you, then give you a temporary password.</p></section>
      <section><h2>Teachers, parents and accountants</h2><p>Please ask your school office. The school admin makes your login and can reset your password.</p></section>
    </LegalPage>
  );
}
