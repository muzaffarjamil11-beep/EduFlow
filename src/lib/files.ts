/**
 * Student documents. The files sit in IndexedDB, because localStorage is only about 5 MB;
 * the student record keeps the list (type, name, size). Later this moves to private server storage.
 */
import { DB, save } from './store';
import type { StudentDoc } from './types';

export const DOC_TYPES = ['Student photo', 'B-Form', 'Birth certificate', 'Father ID card (CNIC)', 'Mother ID card (CNIC)', 'Result card', 'School leaving certificate', 'Other document'];
export const DOC_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
export const MAX_MB = 10;
export interface NewDoc { type: string; file: File }

const STORE = 'files';
let opening: Promise<IDBDatabase> | undefined;
const open = () => (opening ||= new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('eduflow_next_files', 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { opening = undefined; no(r.error); };
}));
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const t = (await open()).transaction(STORE, mode), r = f(t.objectStore(STORE));
  return new Promise((ok, no) => { t.oncomplete = () => ok(r ? r.result : undefined); t.onerror = t.onabort = () => no(t.error); });
}
const key = (code: string, id: string) => `${code}/${id}`;

/** Why a file cannot be added, or '' when it is fine. */
export const fileProblem = (f: File) => !DOC_ACCEPT.split(',').includes(f.type) ? 'Only JPG, PNG, WebP or PDF files' : f.size > MAX_MB * 1048576 ? `File is larger than ${MAX_MB} MB` : !f.size ? 'This file is empty' : '';

/** Phone photos are several MB. Make large ones smaller, still clear enough to read and print. */
async function shrink(f: File): Promise<Blob> {
  if (!f.type.startsWith('image/') || f.size < 700_000) return f;
  try {
    const b = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close();
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return out && out.size < f.size ? out : f;
  } catch { return f; }
}
/** Stores the files first, then lists them on the student, so a listed document always has its file. */
export async function addDocs(sid: string, list: NewDoc[]) {
  const code = DB.school.code, docs: StudentDoc[] = [], blobs: Blob[] = [];
  for (const d of list) {
    const b = await shrink(d.file);
    blobs.push(b);
    docs.push({ id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`, type: d.type, name: d.file.name, mime: b.type, size: b.size, date: new Date().toISOString() });
  }
  await run('readwrite', (s) => { docs.forEach((d, i) => s.put(blobs[i], key(code, d.id))); });
  const st = DB.school.code === code ? DB.students.find((x) => x.id === sid) : undefined;
  if (!st) { await run('readwrite', (s) => { docs.forEach((d) => s.delete(key(code, d.id))); }); throw new Error('student not open'); }
  st.docs = [...(st.docs || []), ...docs];
  save();
}
export const readDoc = (id: string) => run<Blob>('readonly', (s) => s.get(key(DB.school.code, id)));
export async function removeDoc(sid: string, id: string) {
  const st = DB.students.find((x) => x.id === sid);
  if (st?.docs) { st.docs = st.docs.filter((d) => d.id !== id); save(); }
  await run('readwrite', (s) => { s.delete(key(DB.school.code, id)); });
}
/** Every stored file of one school. */
export const clearDocs = (code: string) => run('readwrite', (s) => { s.delete(IDBKeyRange.bound(code + '/', code + '/\uffff')); });
export const sizeText = (n: number) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
