'use client';
import { useEffect, useState } from 'react';
import { openModal, toast } from '@/lib/store';
import { Cancel, Ic, Modal } from './ui';

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const saved = () => (window as unknown as { __install?: InstallEvent });

const How = () => (
  <Modal t="Install EduFlow" i="download" size="max-w-md" foot={<Cancel>Close</Cancel>}>
    <div className="space-y-3 text-sm text-slate-300">{[['iPhone or iPad', 'Open this page in Safari. Tap the Share button, then "Add to Home Screen".'], ['Android phone or tablet', 'Open this page in Chrome. Tap the menu (three dots), then "Install app" or "Add to Home screen".'], ['Windows or Mac computer', 'Open this page in Chrome or Edge. Press the install icon in the address bar, or menu, then "Install EduFlow".']].map((x) => <div key={x[0]} className="p-3 rounded-xl bg-slate-900/60 border border-slate-800"><p className="font-bold text-slate-100">{x[0]}</p><p className="mt-0.5">{x[1]}</p></div>)}</div>
  </Modal>
);
/** Installs the site as an app. Hidden when it already runs as one. */
export function InstallButton({ className }: { className: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(!matchMedia('(display-mode: standalone)').matches && !(navigator as { standalone?: boolean }).standalone); }, []);
  if (!show) return null;
  async function run() {
    const e = saved().__install;
    if (!e) return openModal(<How />);
    saved().__install = undefined;
    await e.prompt();
    if ((await e.userChoice).outcome === 'accepted') { setShow(false); toast('EduFlow is being installed'); }
  }
  return <button type="button" onClick={run} className={className}><Ic n="download" /> <span>Install app</span></button>;
}
