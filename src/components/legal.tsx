'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { type AppInfo, appInfo } from '@/lib/sync';
import { CLOUD } from '@/lib/store';
import { waLink } from '@/lib/util';
import { TopCtl, usePublicPage } from './public';
import { Brand, Ic } from './ui';

export const LegalLinks = () => <nav aria-label="Legal" className="w-full flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300 pt-4 border-t border-white/10">{[['/privacy', 'Privacy Policy'], ['/terms', 'Terms'], ['/contact', 'Contact']].map(([h, l]) => <a key={h} href={h} className="hover:text-white">{l}</a>)}</nav>;

export function Contact() {
  const [i, setI] = useState<AppInfo>();
  useEffect(() => { if (CLOUD) void appInfo().then(setI); else setI({}); }, []);
  if (!i) return <p>Loading…</p>;
  if (!i.whatsapp && !i.email) return <p>Contact details will be added here soon.</p>;
  return <div data-notr className="flex flex-wrap gap-3">{i.whatsapp && <a className="btn btn-g" target="_blank" rel="noopener" href={waLink(i.whatsapp, 'Assalamu Alaikum, I need help with EduFlow.')}><Ic n="chat" /> <span>WhatsApp {i.whatsapp}</span></a>}{i.email && <a className="btn btn-s" href={`mailto:${i.email}`}><Ic n="send" /> <span>{i.email}</span></a>}</div>;
}
export function LegalPage({ t, s, english, children }: { t: string; s?: string; english?: boolean; children: ReactNode }) {
  usePublicPage();
  return (
    <div className="min-h-dvh flex flex-col"><div className="hero-bg on-brand"><div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3"><a href="/" aria-label="EduFlow home"><Brand c="text-lg" logo="w-9 h-9" /></a><TopCtl /></div><div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-10"><h1 className="text-3xl sm:text-4xl font-extrabold text-white">{t}</h1>{s && <p className="text-sm text-slate-300 mt-2">{s}</p>}</div></div>
      <main {...(english ? { dir: 'ltr', 'data-notr': '' } : {})} className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 text-sm leading-relaxed text-slate-300 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-white [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5">{children}</main>
      <footer className="hero-bg on-brand"><div className="max-w-3xl mx-auto px-4 sm:px-6 pb-6"><LegalLinks /></div></footer></div>
  );
}
