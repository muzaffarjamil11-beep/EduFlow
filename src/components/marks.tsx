'use client';
import { In } from './ui';

/** Marks input. Values stay between 0 and the total; Enter moves to the next box. */
export const MarkBox = ({ v, max, on, label, c = '!w-14 sm:!w-16 !px-1 !py-1' }: { v: number | null; max: number; on: (v: number | null) => void; label: string; c?: string }) => (
  <In type="number" inputMode="numeric" min="0" max={max} value={v ?? ''} aria-label={label} className={`mk text-center ${c}`}
    onChange={(e) => on(e.target.value === '' ? null : Math.max(0, Math.min(max, +e.target.value)))} onWheel={(e) => e.currentTarget.blur()}
    onKeyDown={(e) => { if (e.key !== 'Enter') return; const l = [...document.querySelectorAll<HTMLInputElement>('input.mk')]; l[l.indexOf(e.currentTarget) + 1]?.focus(); }} />
);
