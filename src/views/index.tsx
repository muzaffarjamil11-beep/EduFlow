'use client';
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import { PaperLocked } from '@/components/upgrade';
import { fullAccess } from '@/lib/plans';
import { useStore } from '@/lib/store';

const loading = () => <div className="py-24 text-center"><span className="loader" role="status" aria-label="Loading" /></div>;
/** Each group is its own bundle, so a parent never downloads the admin screens. */
const VIEWS: Record<string, ComponentType> = {
  dashboard: dynamic(() => import('./dashboards').then((m) => m.Dashboard), { loading }),
  adash: dynamic(() => import('./dashboards').then((m) => m.FinanceDashboard), { loading }),
  admissions: dynamic(() => import('./admissions').then((m) => m.Admissions), { loading }),
  classes: dynamic(() => import('./classes').then((m) => m.Classes), { loading }),
  attendance: dynamic(() => import('./attendance').then((m) => m.Attendance), { loading }),
  students: dynamic(() => import('./students').then((m) => m.Students), { loading }),
  timetable: dynamic(() => import('./timetable').then((m) => m.Timetable), { loading }),
  exams: dynamic(() => import('./exams').then((m) => m.Exams), { loading }),
  paper: dynamic(() => import('./paper').then((m) => m.Paper), { loading }),
  fees: dynamic(() => import('./fees').then((m) => m.Fees), { loading }),
  teachers: dynamic(() => import('./faculty').then((m) => m.Faculty), { loading }),
  notices: dynamic(() => import('./notices').then((m) => m.Notices), { loading }),
  messages: dynamic(() => import('./messages').then((m) => m.Messages), { loading }),
  accounts: dynamic(() => import('./accounts').then((m) => m.Accounts), { loading }),
  settings: dynamic(() => import('./settings').then((m) => m.Settings), { loading }),
  diary: dynamic(() => import('./diary').then((m) => m.DiaryEditor), { loading }),
  sdiary: dynamic(() => import('./diary').then((m) => m.ChildDiary), { loading }),
  syllabus: dynamic(() => import('./syllabus').then((m) => m.Syllabus), { loading }),
  ssyllabus: dynamic(() => import('./syllabus').then((m) => m.ChildSyllabus), { loading }),
  tdash: dynamic(() => import('./teacher').then((m) => m.TeacherDashboard), { loading }),
  myclass: dynamic(() => import('./teacher').then((m) => m.MyClass), { loading }),
  tmarks: dynamic(() => import('./teacher').then((m) => m.EnterMarks), { loading }),
  sdash: dynamic(() => import('./parent').then((m) => m.ChildDashboard), { loading }),
  sfees: dynamic(() => import('./parent').then((m) => m.ChildFees), { loading }),
};
export function View({ name }: { name: string }) {
  useStore();
  const V = VIEWS[name];
  return name === 'paper' && !fullAccess() ? <PaperLocked /> : <V />;
}
