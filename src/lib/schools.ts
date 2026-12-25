import { seedDB } from './seed';
import { REG } from './store';
import type { SchoolDB } from './types';
import { addDays, DAYS, TODAY } from './util';

export interface Registration {
  name: string; short: string; kind: string; city: string; phone: string; email: string; levels: string[]; theme: string; sample: boolean;
  adminName: string; adminEmail: string; adminUser: string; adminPass: string;
}
const schoolSession = () => { const y = new Date().getFullYear(); return y + '-' + String(y + 1).slice(2); };
export function genCode(city: string) {
  const L = (city || '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'X');
  let c: string;
  do { c = 'PK-' + L + '-' + (100 + Math.floor(Math.random() * 900)); } while (REG.some((r) => r.code === c));
  return c;
}


/* class levels offered when a school is registered */
const SJ=['English','Urdu','Mathematics','Islamiat','Drawing'],SP=['English','Urdu','Mathematics','Science','Islamiat','Social Studies'],SM=['English','Urdu','Mathematics','Science','Islamiat','Social Studies','Computer Science'],SB=['English','Urdu','Mathematics','Physics','Chemistry','Computer Science','Islamiat'],SC=['English','Urdu','Physics','Chemistry','Biology','Pak Studies'];
export const LEVELS: { k: string; n: string; g: string; fee: number; s: string[]; d?: number }[] = [{k:'PG',n:'Play Group',g:'junior',fee:2500,s:SJ,d:1},{k:'Nur',n:'Nursery',g:'junior',fee:2500,s:SJ,d:1},{k:'Prep',n:'Prep',g:'junior',fee:3000,s:SJ,d:1},
 ...[1,2,3,4,5].map(i=>({k:String(i),n:'Class '+i,g:'junior',fee:3500,s:SP,d:1})),
 ...[6,7,8].map(i=>({k:String(i),n:'Class '+i,g:'middle',fee:4500,s:SM})),
 {k:'9th',n:'Class 9th (Board)',g:'board',fee:6500,s:SB},{k:'10th',n:'Class 10th (Board)',g:'board',fee:7000,s:SB},
 {k:'FSc1',n:'F.Sc 1st Year',g:'college',fee:9000,s:SC},{k:'FSc2',n:'F.Sc 2nd Year',g:'college',fee:9500,s:SC}];
export const LV_GROUPS=[['junior','Junior classes','Play Group to Class 5. The daily diary is switched on for these.'],['middle','Middle classes','Class 6 to 8'],['board','Board classes','Class 9 and 10'],['college','College','F.Sc 1st and 2nd year']];
export function newSchoolDB(r: Registration, code: string): SchoolDB {const d: any=seedDB();
  ['teachers','classes','students','inquiries','vouchers','payments','expenses','exams','notices','messages','activity','papers','markLog','users'].forEach(k=>d[k]=[]);
  ['attendance','tAttendance','attSub','payroll','marks','timetable','diary','diaryDone'].forEach(k=>d[k]={});
  d.seq={V:1000,R:5000,P:0,E:0,N:0,M:0,X:0,Q:0,T:0,C:0,A:0,I:0,S:0,U:1};
  d.school=Object.assign({},d.school,{name:r.name,short:r.short||r.name,code,city:r.city,phone:r.phone||'',session:schoolSession(),theme:r.theme,email:r.email||'',kind:r.kind||'School',bank:''});
  d.plan={name:'Standard',status:'Trial',trialEnds:addDays(TODAY(),14)};
  LEVELS.filter(l=>r.levels.includes(l.k)).forEach((l,i)=>{const id=l.k+'-A';d.classes.push({id,name:l.n,teacher:'',room:'',cap:40,fee:l.fee,rollBase:1000+i*100,subjects:[...l.s],diary:!!l.d});d.timetable[id]={};DAYS.forEach(x=>d.timetable[id][x]=Array(7).fill(null))});
  d.users.push({id:'U1',role:'principal',ref:'',name:r.adminName,username:r.adminUser.toLowerCase(),email:(r.adminEmail||'').toLowerCase(),pass:r.adminPass,active:true,must:false,created:TODAY()});
  d.syllabus={};return d}


const DEMO_CRED={principal:['admin','admin123'],accountant:['imran.sheikh','acc123'],incharge:['usman.ali','teach123'],subject:['rubina.aslam','teach123'],parent:['901','parent123'],junior:['1301','parent123']};
const prettyLink=c=>'eduflow.pk/s/'+c;
const portalLink=c=>location.href.split('#')[0].split('?')[0]+'#school='+c;
