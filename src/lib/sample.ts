import { Cl, logAct, makeVoucher, slugName, uniqUser, userOf, vBase } from './core';
import { DB, nextId, save, toast } from './store';
import type { Student, User } from './types';
import { addDays, addMonths, DAYS, diffDays, mkRng, monthKey, pad, pd, TODAY } from './util';

/** Fills a new school with teachers, students, logins, fees, attendance and marks for testing. */
const S_BF=['Ahmed','Ali','Hassan','Hussain','Usman','Bilal','Hamza','Zain','Talha','Saad','Fahad','Danish','Rehan','Waqas','Shayan','Haris','Junaid','Taimoor','Adeel','Faizan','Kashif','Imran','Shoaib','Noman','Arslan','Owais','Yasir','Mubashir','Sohaib','Hammad'],S_GF=['Ayesha','Fatima','Zainab','Maryam','Hira','Sana','Iqra','Noor','Areeba','Laiba','Mahnoor','Rabia','Amna','Hafsa','Kinza','Eman','Rida','Alishba','Mehwish','Saba','Sidra','Nimra','Anum','Bushra','Komal','Faiza','Zara','Maha','Aiman','Hoor'],S_SN=['Khan','Malik','Butt','Raza','Sheikh','Qureshi','Chaudhry','Ansari','Mirza','Siddiqui','Javed','Iqbal','Shah','Akhtar','Bhatti','Gill','Rana','Cheema','Awan','Abbasi','Baig','Dar','Lodhi','Niazi','Mughal','Rehman','Saeed','Yousaf','Farooqi','Hashmi'],S_TN=['Prof. Usman Ali','Maam Ayesha Khan','Dr. Bilal Ahmed','Prof. Kamran Raza','Maam Sadia Iqbal','Sir Naveed Akhtar','Dr. Rubina Aslam','Qari Abdul Rehman','Maam Hina Tariq','Sir Faisal Mehmood','Maam Nadia Hussain','Prof. Tahir Mahmood','Maam Sobia Anwar','Sir Adnan Qureshi','Dr. Saima Farooq','Prof. Waseem Abbas','Maam Rabia Nawaz','Sir Imtiaz Gill'],S_AREA=['Johar Town','Model Town','Gulberg III','Iqbal Town','Wapda Town','Samanabad','Garden Town','Township','DHA Phase 4','Bahria Town'];
export function loadSampleData(): Record<string, User> | null {const classes=DB.classes;if(!classes.length){toast('Add classes first','warn');return null}
  const R=mkRng(4242+DB.students.length),pk=a=>a[Math.floor(R()*a.length)],t=TODAY(),cm=monthKey(t),logins: Record<string, User>={};
  // teachers + their logins
  if(!DB.teachers.length){const nT=Math.max(8,classes.length+2),subs=[...new Set(classes.flatMap(c=>c.subjects))];
    for(let i=0;i<nT;i++){const id='T'+nextId('T'),nm=S_TN[i%S_TN.length]+(i>=S_TN.length?' '+(i+1):'');DB.teachers.push({id,name:nm,dept:'',subjects:[],salary:55000+Math.floor(R()*40)*1000,advance:0,rating:'4.'+(5+Math.floor(R()*5)),phone:'+92 300 11'+(10000+i),joined:addDays(t,-400-i*30),assign:[]})}
    classes.forEach((c,i)=>{c.teacher=DB.teachers[i].id});
    subs.forEach((sb,si)=>{const tt=DB.teachers[(si+2)%nT];classes.forEach(c=>{if(c.subjects.includes(sb))tt.assign.push({cid:c.id,sub:sb})});if(!tt.subjects.includes(sb))tt.subjects.push(sb);if(!tt.dept)tt.dept=sb});
    DB.teachers.forEach(x=>{if(!x.dept)x.dept='General';if(!userOf('teacher',x.id)){const u: User={id:'U'+nextId('U'),role:'teacher',ref:x.id,name:x.name,phone:x.phone,email:'',username:uniqUser(slugName(x.name)),pass:'teach123',active:true,must:false,created:t};DB.users.push(u);if(!logins.teacher)logins.teacher=u}})}
  if(!DB.users.some(u=>u.role==='accountant')){const u: User={id:'U'+nextId('U'),role:'accountant',ref:'',name:'Mr. Imran Sheikh',phone:'',email:'',username:uniqUser('accountant'),pass:'acc123',active:true,must:false,created:t};DB.users.push(u);logins.accountant=u}
  // students: 22-28 per class, each with a parent login
  const used=new Set(DB.students.map(x=>x.name)),AGE=i=>4+Math.min(i,12);
  classes.forEach((c,ci)=>{const n=DB.students.filter(x=>x.classId===c.id).length,tgt=22+Math.floor(R()*7);
    for(let j=n;j<tgt;j++){let male,f,sn,nm;do{male=R()<.5;f=pk(male?S_BF:S_GF);sn=pk(S_SN);nm=f+' '+sn}while(used.has(nm));used.add(nm);
      const s: Student={id:String(c.rollBase+j+1),name:nm,father:pk(S_BF)+' '+sn,classId:c.id,gender:male?'M':'F',phone:'+92 3'+pad(10+Math.floor(R()*30))+' '+(1000000+Math.floor(R()*8999999)),bform:'35202-'+(1000000+Math.floor(R()*8999999))+'-'+Math.floor(R()*9),dob:`${2026-AGE(ci)}-${pad(1+Math.floor(R()*12))}-${pad(1+Math.floor(R()*27))}`,address:`House ${10+Math.floor(R()*480)}, ${pk(S_AREA)}, ${DB.school.city||'Lahore'}`,admDate:addDays(t,-200),concession:0,concNote:'',status:'Active'};
      DB.students.push(s);const u: User={id:'U'+nextId('U'),role:'parent',ref:s.id,name:s.father,phone:s.phone,email:'',username:uniqUser(s.id),pass:'parent123',active:true,must:false,created:t};DB.users.push(u);if(!logins.parent&&ci===0)logins.parent=u}});
  // timetable
  const busy: any={};classes.forEach((c,ci)=>{DB.timetable[c.id]={};DAYS.forEach((d,di)=>{DB.timetable[c.id][d]=[];for(let p=0;p<7;p++){let cell: any=null;for(let tr=0;tr<c.subjects.length;tr++){const sb=c.subjects[(p+di*2+ci*3+tr)%c.subjects.length],tc=DB.teachers.find(x=>(x.assign||[]).some(a=>a.cid===c.id&&a.sub===sb));if(!tc)continue;const key=d+p+tc.id;if(!busy[key]){busy[key]=1;cell={sub:sb,tid:tc.id};break}}DB.timetable[c.id][d].push(cell)}})});
  // attendance (last 14 days) for students and teachers
  for(let d=-13;d<=0;d++){const date=addDays(t,d);if(pd(date).getDay()===0)continue;DB.attendance[date]=DB.attendance[date]||{};DB.tAttendance[date]=DB.tAttendance[date]||{};
    DB.students.forEach(s=>{if(DB.attendance[date][s.id])return;const r=R();let st: any=r<.9?'P':r<.96?'A':r<.99?'L':'Lv',inn='',out='';if(st==='P')inn=`07:${pad(28+Math.floor(R()*30))}`;if(st==='L')inn=`08:${pad(8+Math.floor(R()*30))}`;if(inn&&date!==t)out=`13:${pad(30+Math.floor(R()*10))}`;DB.attendance[date][s.id]={s:st,in:inn,out,alerted:st==='A'}});
    classes.forEach(c=>{DB.attSub[date+'|'+c.id]=true});
    DB.teachers.forEach(x=>{if(DB.tAttendance[date][x.id])return;const r=R(),st: any=r<.94?'P':r<.97?'A':'L';DB.tAttendance[date][x.id]={s:st,in:st==='P'?`07:${pad(15+Math.floor(R()*30))}`:st==='L'?'08:20':'',out:date!==t&&st!=='A'?'14:00':''}});DB.attSub[date+'|STAFF']=true}
  // fee vouchers and payments (3 months)
  [addMonths(cm,-2),addMonths(cm,-1),cm].forEach((mk,mi)=>DB.students.forEach(s=>{if(DB.vouchers.some(v=>v.sid===s.id&&v.month===mk))return;const c=Cl(s.classId)!,v=makeVoucher(s,mk,[{label:'Tuition Fee',amt:c.fee}]);
    if(R()<(mi===0?.94:mi===1?.86:.55)){let pdte=`${mk}-${pad(2+Math.floor(R()*8))}`;if(R()<.12)pdte=`${mk}-${pad(13+Math.floor(R()*5))}`;if(pdte>t)pdte=t;const late=Math.max(0,diffDays(v.due,pdte)),fine=Math.min(late*DB.school.finePerDay,DB.school.fineCap),total=vBase(v)+fine;v.paid=total;v.settled=true;v.fineFrozen=fine;DB.payments.push({id:'P-'+nextId('P'),receipt:'R-'+nextId('R'),vid:v.id,sid:s.id,amt:total,method:pk(['Cash','JazzCash','EasyPaisa','Bank Deposit']),date:pdte,ref:''})}}));
  // salaries for the last two months
  [addMonths(cm,-2),addMonths(cm,-1)].forEach(mk=>{DB.payroll[mk]=DB.payroll[mk]||{};DB.teachers.forEach(x=>{if(!DB.payroll[mk][x.id])DB.payroll[mk][x.id]={paid:true,paidOn:`${mk}-28`,gross:x.salary,advance:0,ded:0,net:x.salary,method:'Bank Transfer'}})});
  // an exam with marks for everyone
  if(!DB.exams.some(e=>!e.scope)){const id='EX'+nextId('X');DB.exams.push({id,name:'First Term Examination',date:addDays(t,-10),total:100});DB.marks[id]={};const AB: any={};DB.students.forEach(s=>{AB[s.id]=AB[s.id]??(52+R()*34);DB.marks[id][s.id]={};Cl(s.classId)!.subjects.forEach(sb=>{DB.marks[id][s.id][sb]=Math.max(18,Math.min(98,Math.round(AB[s.id]+(R()-.5)*26)))})})}
  // diary for junior classes, events
  const JD=['Learn spellings 1 to 5 and write them two times.','Read page 14 aloud and write 5 new words.','Do exercise 3.2 in the copy.','Learn the dua for sleeping.'];
  for(let d=-3;d<=0;d++){const date=addDays(t,d);if(pd(date).getDay()===0)continue;classes.filter(c=>c.diary).forEach(c=>{if(!DB.diary[date+'|'+c.id])DB.diary[date+'|'+c.id]={items:c.subjects.map((sb,i)=>({sub:sb,text:JD[i%JD.length]})),note:'',by:c.teacher,ts:new Date(Date.now()+d*864e5).toISOString()}})}
  if(!DB.notices.length){const nm=addMonths(cm,1);DB.notices=[{id:'N-1',type:'Exam',title:'Mid-Term Examinations',body:'Roll number slips will be issued a week before the exams.',date:`${nm}-10`,audience:'ALL'},{id:'N-2',type:'PTM',title:'Parent-Teacher Meeting',body:'Guardians are requested to attend.',date:`${nm}-18`,audience:'ALL'},{id:'N-3',type:'Sports',title:'Annual Sports Day',body:'Races and team games for all classes.',date:`${nm}-25`,audience:'ALL'}];DB.seq.N=3}
  logAct(`Sample data loaded: ${DB.students.length} students, ${DB.teachers.length} teachers`,'users');save();
  return logins}
