import type { Metadata } from 'next';
import { SchoolPortal } from '@/components/public';

export const metadata: Metadata = { title: 'School portal' };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <SchoolPortal code={decodeURIComponent((await params).code).toUpperCase()} />;
}
