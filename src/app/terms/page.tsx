import type { Metadata } from 'next';
import { Contact, LegalPage } from '@/components/legal';

export const metadata: Metadata = { title: 'Terms' };
export default function Page() {
  return (
    <LegalPage english t="Terms" s="Last updated: 25 December 2026">
      <section><h2>The service</h2><p>EduFlow is an online system to manage a school or college. The person who registers a school must be allowed to act for that school.</p></section>
      <section><h2>Free trial and plans</h2><ul><li>A new school can use everything free for 7 days. No card is needed.</li><li>After that the school chooses a plan. The prices are on the home page. The Standard plan has limits for students, teachers and accountants.</li><li>The school pays in advance for a month or a year. The plan starts when we have checked the payment.</li><li>Nothing is renewed or charged automatically. When a plan ends, the school has 3 more days. After that the data stays saved, but can only be used again after renewal.</li><li>If you paid by mistake or twice, contact us within 7 days.</li></ul></section>
      <section><h2>Duties of the school</h2><ul><li>Enter only data the school is allowed to use, and tell parents and staff about it.</li><li>Keep passwords private and switch off logins of people who leave.</li><li>Check fees, marks and printed documents before giving them out.</li><li>Download a backup regularly.</li></ul></section>
      <section><h2>Not allowed</h2><p>Trying to open the data of another school, disturbing the service, or using it for anything against the law. We may switch off a school that does this.</p></section>
      <section><h2>Availability</h2><p>We work to keep EduFlow running and the data safe, but we cannot promise that it always works without a break or a fault. As far as the law allows, our liability is limited to the amount the school paid in the last 3 months.</p></section>
      <section><h2>Ending</h2><p>A school can stop at any time and ask us to delete its data. We tell schools in the app before important changes of these terms or prices.</p></section>
      <section><h2>Law</h2><p>The law of Pakistan applies.</p></section>
      <section><h2>Contact</h2><Contact /></section>
    </LegalPage>
  );
}
