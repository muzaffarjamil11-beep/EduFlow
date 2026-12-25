/**
 * Student documents. Online they sit in private storage, one folder per school; otherwise in IndexedDB,
 * because localStorage is only about 5 MB. The student record keeps the list (type, name, size).
 */
import { CLOUD, DB, save } from './store';
import { SCHOOL_ID, sb } from './sync';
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
const bucket = async () => (await sb()).storage.from('student-docs');
const cloudPath = (id: string) => `${SCHOOL_ID}/${id}`;
const key = (code: string, id: string) => `${code}/${id}`;

/** Why a file cannot be added, or '' when it is fine. */
export const fileProblem = (f: File) => !DOC_ACCEPT.split(',').includes(f.type) ? 'Only JPG, PNG, WebP or PDF files' : f.size > MAX_MB * 1048576 ? `File is larger than ${MAX_MB} MB` : !f.size ? 'This file is empty' : '';

/** Phone photos are several MB. Make large ones smaller, still clear enough to read and print. */
async function shrink(f: File): Promise<Blob> {
  if (!f.type.startsWith('image/') || f.size < 300_000) return f;
  try {
    const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas');
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d')!;
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close();
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.8));
    return out && out.size < f.size ? out : f;
  } catch { return f; }
}
/** Cuts empty (white or transparent) margins off a logo, so it prints as large as its space allows. */
async function trim(f: Blob) {
  const b = await createImageBitmap(f), k = Math.min(1, 800 / Math.max(b.width, b.height)), w = Math.max(1, Math.round(b.width * k)), h = Math.max(1, Math.round(b.height * k)), c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  x.drawImage(b, 0, 0, w, h); b.close();
  const d = x.getImageData(0, 0, w, h).data;
  let l = w, t = h, r = -1, e = -1;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 12 && (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245)) { const q = i / 4, X = q % w, Y = (q - X) / w; if (X < l) l = X; if (X > r) r = X; if (Y < t) t = Y; if (Y > e) e = Y; }
  if (r < l || r - l < 8 || e - t < 8) return f;
  const o = document.createElement('canvas');
  o.width = r - l + 1; o.height = e - t + 1;
  o.getContext('2d')!.drawImage(c, -l, -t);
  return new Promise<Blob>((ok) => o.toBlob((z) => ok(z || f)));
}
async function draw(f: Blob, max: number, type: string, q: number) {
  const b = await createImageBitmap(f), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
  const x = c.getContext('2d')!;
  if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(b, 0, 0, c.width, c.height); b.close();
  return c.toDataURL(type, q);
}
/** School logo as a small picture that is saved with the school settings (one record may hold 60 KB). */
export async function logoFrom(file: File) {
  let f: Blob = file;
  if (!f.type.startsWith('image/')) throw new Error('not a picture');
  f = await trim(f);
  for (const max of [400, 300, 200]) for (const type of ['image/png', 'image/webp', 'image/jpeg']) { const u = await draw(f, max, type, 0.88); if (u.length < 48_000) return u; }
  return draw(f, 120, 'image/jpeg', 0.8);
}
/** Student photo for the card, or '' when there is none or this login may not open it. */
export async function photoOf(sid: string) {
  const d = DB.students.find((x) => x.id === sid)?.docs?.filter((x) => x.type === DOC_TYPES[0] && x.mime.startsWith('image/')).pop();
  if (!d) return '';
  try { const b = await readDoc(d.id); return b ? await draw(b, 360, 'image/jpeg', 0.85) : ''; } catch { return ''; }
}
/** Stores the files first, then lists them on the student, so a listed document always has its file. */
export async function addDocs(sid: string, list: NewDoc[]) {
  const code = DB.school.code, docs: StudentDoc[] = [], blobs: Blob[] = [];
  for (const d of list) {
    const b = await shrink(d.file);
    blobs.push(b);
    docs.push({ id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`, type: d.type, name: d.file.name, mime: b.type, size: b.size, date: new Date().toISOString() });
  }
  if (CLOUD) { const b = await bucket(); for (let i = 0; i < docs.length; i++) { const { error } = await b.upload(cloudPath(docs[i].id), blobs[i], { contentType: docs[i].mime }); if (error) throw error; } }
  else await run('readwrite', (s) => { docs.forEach((d, i) => s.put(blobs[i], key(code, d.id))); });
  const st = DB.school.code === code ? DB.students.find((x) => x.id === sid) : undefined;
  if (!st) { if (!CLOUD) await run('readwrite', (s) => { docs.forEach((d) => s.delete(key(code, d.id))); }); throw new Error('student not open'); }
  st.docs = [...(st.docs || []), ...docs];
  save();
}
export const readDoc = async (id: string) => CLOUD ? (await (await bucket()).download(cloudPath(id))).data || undefined : run<Blob>('readonly', (s) => s.get(key(DB.school.code, id)));
export async function removeDoc(sid: string, id: string) {
  if (CLOUD) { const { error } = await (await bucket()).remove([cloudPath(id)]); if (error) throw error; }
  const st = DB.students.find((x) => x.id === sid);
  if (st?.docs) { st.docs = st.docs.filter((d) => d.id !== id); save(); }
  if (!CLOUD) await run('readwrite', (s) => { s.delete(key(DB.school.code, id)); });
}
/** Every stored file of one school. */
export const clearDocs = (code: string) => run('readwrite', (s) => { s.delete(IDBKeyRange.bound(code + '/', code + '/\uffff')); });
export const sizeText = (n: number) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
