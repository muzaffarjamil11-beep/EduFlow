import type { Metadata } from 'next';
import Owner from '@/views/owner';

export const metadata: Metadata = { title: 'Owner panel', robots: { index: false, follow: false } };
export default function Page() { return <Owner />; }
