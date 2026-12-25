import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-dvh flex items-center justify-center p-6"><div className="glass-panel rounded-2xl p-8 text-center space-y-4 max-w-sm"><p className="text-5xl font-extrabold text-white">404</p><p className="text-sm text-slate-400">This page does not exist.</p><Link href="/" className="btn btn-p">Go to EduFlow home</Link></div></main>
  );
}
