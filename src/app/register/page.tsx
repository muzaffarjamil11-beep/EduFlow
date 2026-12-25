import type { Metadata } from 'next';
import Register from '@/views/register';

export const metadata: Metadata = { title: 'Register your school' };

export default function Page() {
  return <Register />;
}
