import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TITLES } from '@/lib/titles';
import { View } from '@/views';

type Props = { params: Promise<{ view: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: TITLES[(await params).view] };
}
export const generateStaticParams = () => Object.keys(TITLES).map((view) => ({ view }));

export default async function Page({ params }: Props) {
  const { view } = await params;
  if (!TITLES[view]) notFound();
  return <View name={view} />;
}
