'use client';
import { save, openModal } from '@/lib/store';
import { loadSampleData } from '@/lib/sample';
import type { User } from '@/lib/types';
import { SampleLogins } from './people';
import { Cancel, confirmBox, Modal } from './ui';

const Done = ({ l }: { l: Record<string, User> }) => <Modal t="Sample data is ready" i="check" size="max-w-md" foot={<Cancel>Done</Cancel>}><p className="text-slate-400">Every class now has 22 to 28 students. Use these logins to test each portal.</p><SampleLogins l={l} /></Modal>;
export const askSample = () => confirmBox('Load sample data', 'This adds sample teachers, 22 to 28 students in every class, parent logins, fees, attendance, a term exam with marks and a timetable, so you can test every portal.', () => { const l = loadSampleData(); save(); if (l) openModal(<Done l={l} />); }, 'Load sample data');
