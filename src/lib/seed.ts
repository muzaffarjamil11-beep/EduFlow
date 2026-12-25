import { addDays, addMonths, DAYS, diffDays, fmtDate, mkRng, monthKey, monthLabel, pad, pd, TODAY, wkMon } from './util';
import type { SchoolDB } from './types';

/** Builds the demo school (Crescent College) with realistic, repeatable data. */
export function seedDB(): SchoolDB {
  const R=mkRng(2026),t=TODAY(),cm=monthKey(t),pick=a=>a[Math.floor(R()*a.length)];
  const db: any={v:4,users:[],markLog:[],diary:{},diaryDone:{},seq:{},seen:0,plan:{name:'Standard',status:'Trial',trialEnds:addDays(t,14)},
    school:{name:'Crescent College & Higher Secondary School',short:'Crescent College',code:'PK-LHR-992',theme:'indigo',city:'Lahore',phone:'+92 300 1234567',session:'2026-27',finePerDay:50,dueDay:10,fineCap:2000,autoFine:true,lateAfter:'08:00',autoAbsentAlert:true,whatsappOn:true,bank:'HBL A/C 0123-4567-8901 (Crescent College)'},
    feeHeads:{admission:5000,annual:3000,exam:1000,transport:2500},
    teachers:[],classes:[],students:[],inquiries:[],attendance:{},tAttendance:{},attSub:{},vouchers:[],payments:[],payroll:{},expenses:[],exams:[],marks:{},timetable:{},notices:[],messages:[],activity:[],papers:[],
    templates:{
      fee:'Assalamu Alaikum {guardian}, fee voucher of {student} ({class}) for {month} is pending. Amount due: PKR {amount}. Due date: {due}. Late fine of PKR 50/day applies after the due date. - {school}',
      absent:'Assalamu Alaikum {guardian}, your child {student} ({class}) is marked ABSENT today ({date}). Please inform the school if there is a reason. - {school}',
      fine:'Assalamu Alaikum {guardian}, a fine (Jurmana) of PKR {amount} has been applied on {student}: {reason}. - {school}',
      result:'Assalamu Alaikum {guardian}, result of {student} for {exam}: {percent}% (Grade {grade}), position {position}. - {school}',
      ptm:'Assalamu Alaikum {guardian}, a Parent-Teacher Meeting for {student} ({class}) will be held soon. Your presence is requested. - {school}',
      notice:'Assalamu Alaikum, {title}: {body} Date: {date}. - {school}',
      custom:''}};
  const nid=(k)=>{db.seq[k]=(db.seq[k]||0)+1;return db.seq[k]};
  db.seq={V:1000,R:5000,P:0,E:0,N:0,M:0,X:0,Q:0,T:8,C:0,A:0,I:0,S:0,U:0};
  // teachers
  [['T1','Prof. Usman Ali','Computer Science',['Computer Science'],85000,10000,'4.9'],['T2','Maam Ayesha Khan','Chemistry',['Chemistry'],75000,0,'4.8'],['T3','Dr. Bilal Ahmed','Biology',['Biology'],95000,15000,'5.0'],['T4','Prof. Kamran Raza','Mathematics',['Mathematics'],80000,0,'4.7'],['T5','Maam Sadia Iqbal','English',['English'],68000,5000,'4.6'],['T6','Sir Naveed Akhtar','Urdu',['Urdu'],60000,0,'4.5'],['T7','Dr. Rubina Aslam','Physics',['Physics'],90000,0,'4.8'],['T8','Qari Abdul Rehman','Islamic Studies',['Islamiat','Pak Studies'],55000,0,'4.4']]
  .forEach((x,i)=>db.teachers.push({id:x[0],name:x[1],dept:x[2],subjects:x[3],salary:x[4],advance:x[5],rating:x[6],phone:'+92 300 11100'+pad(i+1),joined:`20${15+i}-0${1+(i%8)}-01`}));
  const SUB_M=['English','Urdu','Mathematics','Physics','Chemistry','Computer Science','Islamiat'];
  db.classes=[
    {id:'9th-A',name:'Class 9th (Science)',teacher:'T1',room:'Room 101',cap:45,fee:6500,rollBase:900,subjects:SUB_M},
    {id:'10th-A',name:'Class 10th (Science)',teacher:'T2',room:'Room 104',cap:45,fee:7000,rollBase:1000,subjects:SUB_M},
    {id:'F.Sc-1',name:'F.Sc 1st Year (Pre-Med)',teacher:'T3',room:'Lab 2',cap:55,fee:9000,rollBase:1100,subjects:['English','Urdu','Physics','Chemistry','Biology','Pak Studies']},
    {id:'ICS-2',name:'ICS 2nd Year (Comp Sci)',teacher:'T4',room:'CS Lab 1',cap:50,fee:9500,rollBase:1200,subjects:['English','Urdu','Mathematics','Physics','Computer Science','Pak Studies']}];
  db.classes.push({id:'Prep-A',name:'Prep',teacher:'T5',room:'Room 102',cap:30,fee:3000,rollBase:1300,diary:true,subjects:['English','Urdu','Mathematics','Islamiat']},{id:'3rd-A',name:'Class 3rd',teacher:'T6',room:'Room 105',cap:35,fee:3500,rollBase:1400,diary:true,subjects:['English','Urdu','Mathematics','Islamiat']},{id:'Nur-A',name:'Nursery',teacher:'T8',room:'Room 103',cap:30,fee:2500,rollBase:1500,diary:true,subjects:['English','Urdu','Mathematics','Islamiat']});
  // students
  const M=['Muhammad Ali Khan','Bilal Hussain','Usman Raza','Ahmed Farooq','Hassan Mehmood','Hamza Tariq','Abdullah Shah','Talha Javed','Saad Iqbal','Zain ul Abideen','Fahad Nawaz','Daniyal Aslam','Hassaan Butt','Rehan Malik','Waqas Ahmad','Shayan Ali','Ibrahim Qureshi','Taimoor Sultan','Haris Anwar','Junaid Akram'];
  const Fm=['Zainab Fatima','Ayesha Siddiqui','Maryam Noor','Hira Khalid','Sana Pervaiz','Sara Tariq Khan','Fatima Zahra','Noor ul Ain','Iqra Bashir','Areeba Shahid','Laiba Riaz','Mahnoor Asif','Rabia Tahir','Amna Yousaf','Hafsa Ghafoor','Kinza Amjad','Eman Fatima','Rida Naeem','Alishba Tahir','Mehwish Arif'];
  const FA=['Tariq Khan','Rashid Mahmood','Hussain Asghar','Raza Hussain','Farooq Ahmed','Tariq Javed','Mehmood Shah','Javed Iqbal','Iqbal Hussain','Nawaz Sharif Butt','Aslam Pervaiz','Khalid Mahmood','Pervaiz Akhtar','Tariq Khan','Asghar Ali','Shahid Hameed','Riaz Ahmed','Naeem Akhtar','Bashir Ahmad','Zahid Mehmood','Munir Hussain','Altaf Hussain','Ghafoor Ahmed','Yousaf Raza','Sultan Ahmed','Amjad Ali','Arif Mehmood','Anwar Baig','Akram Khan','Tahir Mahmood','Hameed Ullah','Saeed Anwar','Ejaz Ahmed','Latif Butt','Shafiq Ahmad','Zubair Khan','Naveed Ahmed','Imtiaz Ali','Rafiq Ahmed','Kamran Saeed'];
  const AREA=['Johar Town','Model Town','Gulberg III','Iqbal Town','Wapda Town','Samanabad','Garden Town','Township','DHA Phase 4','Bahria Town'];
  const ph: any={0:'+92 301 5551234',1:'+92 302 4443210',2:'+92 303 9998877',10:'+92 305 1112233'};
  for(let i=0;i<40;i++){
    const k=Math.floor(i/10),j=i%10,c=db.classes[k],male=i%2===0,nm=male?M[i/2]:Fm[(i-1)/2];
    let phone=ph[i]||('+92 3'+pad(10+Math.floor(R()*30))+' '+(1000000+Math.floor(R()*8999999)));
    if(nm==='Sara Tariq Khan')phone=ph[0];
    const age=14+k;
    db.students.push({id:String(c.rollBase+j+1),name:nm,father:FA[i],classId:c.id,gender:male?'M':'F',phone,
      bform:'35202-'+(1000000+Math.floor(R()*8999999))+'-'+Math.floor(R()*9),dob:`${2026-age}-${pad(1+Math.floor(R()*12))}-${pad(1+Math.floor(R()*27))}`,
      address:`House ${10+Math.floor(R()*480)}, ${pick(AREA)}, Lahore`,admDate:`${2024-(k>1?1:0)}-04-01`,concession:nm==='Sara Tariq Khan'?500:0,concNote:nm==='Sara Tariq Khan'?'Sibling discount':'',status:'Active'});
  }
  const JB=['Hadi Raza','Moiz Ahmed','Ayan Khan','Zayan Ali','Rayyan Malik','Arham Shah','Ibad Hussain','Muneeb Tariq'],JG=['Inaya Fatima','Zoya Noor','Amal Bashir','Hoorain Ali','Mahira Khan','Anabia Asif','Eshal Raza','Dua Fatima'],JF=['Raza Hussain','Ahmed Bilal','Imran Khan','Ali Zafar','Malik Aslam','Shah Nawaz','Hussain Butt','Tariq Mehmood','Bashir Ahmad','Asif Mahmood','Riaz Ali','Kashif Raza','Yasir Khan','Adnan Shah','Naeem Ullah','Sajid Hussain'];
  ([['Prep-A',1300,5],['3rd-A',1400,8]] as any[]).forEach(([cid,rb,age],ci)=>{for(let j=0;j<8;j++){const male=j%2===0,nm=male?JB[ci*4+j/2]:JG[ci*4+(j-1)/2];
    db.students.push({id:String(rb+j+1),name:nm,father:JF[ci*8+j],classId:cid,gender:male?'M':'F',phone:'+92 3'+pad(10+Math.floor(R()*30))+' '+(1000000+Math.floor(R()*8999999)),bform:'35202-'+(1000000+Math.floor(R()*8999999))+'-'+Math.floor(R()*9),dob:`${2026-age}-${pad(1+Math.floor(R()*12))}-${pad(1+Math.floor(R()*27))}`,address:`House ${10+Math.floor(R()*480)}, ${pick(AREA)}, Lahore`,admDate:'2025-04-01',concession:0,concNote:'',status:'Active'})}});
  const BF=['Ahmed','Ali','Hassan','Hussain','Usman','Bilal','Hamza','Zain','Talha','Saad','Fahad','Danish','Rehan','Waqas','Shayan','Haris','Junaid','Taimoor','Adeel','Faizan','Kashif','Imran','Shoaib','Noman','Arslan','Owais','Yasir','Mubashir','Sohaib','Hammad'],GF=['Ayesha','Fatima','Zainab','Maryam','Hira','Sana','Iqra','Noor','Areeba','Laiba','Mahnoor','Rabia','Amna','Hafsa','Kinza','Eman','Rida','Alishba','Mehwish','Saba','Sidra','Nimra','Anum','Bushra','Komal','Faiza','Zara','Maha','Aiman','Hoor'],SN=['Khan','Malik','Butt','Raza','Sheikh','Qureshi','Chaudhry','Ansari','Mirza','Siddiqui','Javed','Iqbal','Shah','Akhtar','Bhatti','Gill','Rana','Cheema','Awan','Abbasi','Baig','Dar','Lodhi','Niazi','Mughal','Rehman','Saeed','Yousaf','Farooqi','Hashmi'],AGE={'9th-A':14,'10th-A':15,'F.Sc-1':16,'ICS-2':17,'Prep-A':5,'3rd-A':8,'Nur-A':4};
  const usedN=new Set(db.students.map(x=>x.name));
  db.classes.forEach(c=>{const n=db.students.filter(x=>x.classId===c.id).length,tgt=22+Math.floor(R()*7);
    for(let j=n;j<tgt;j++){let male,f,sn,nm;do{male=R()<.5;f=(male?BF:GF)[Math.floor(R()*BF.length)];sn=SN[Math.floor(R()*SN.length)];nm=f+' '+sn}while(usedN.has(nm));usedN.add(nm);
      db.students.push({id:String(c.rollBase+j+1),name:nm,father:BF[Math.floor(R()*BF.length)]+' '+sn,classId:c.id,gender:male?'M':'F',phone:'+92 3'+pad(10+Math.floor(R()*30))+' '+(1000000+Math.floor(R()*8999999)),bform:'35202-'+(1000000+Math.floor(R()*8999999))+'-'+Math.floor(R()*9),dob:`${2026-AGE[c.id]}-${pad(1+Math.floor(R()*12))}-${pad(1+Math.floor(R()*27))}`,address:`House ${10+Math.floor(R()*480)}, ${pick(AREA)}, Lahore`,admDate:'2025-04-01',concession:0,concNote:'',status:'Active'})}});
  // inquiries
  [['Ammar Yasir','Yasir Mehmood','+92 311 2345671','9th-A','Inquiry','Walk-in, wants hostel info'],['Hoor ul Ain','Shakeel Ahmed','+92 312 5551230','F.Sc-1','Inquiry','Via Facebook ad'],['Mustafa Kamal','Kamal Hussain','+92 333 4120098','10th-A','Test Scheduled','Transfer from city school'],['Anaya Rehman','Rehman Ali','+92 321 8765432','ICS-2','Test Scheduled','Scored 88% in Matric'],['Shehryar Khan','Imran Khan','+92 345 1239870','F.Sc-1','Approved','Merit scholarship request'],['Laraib Fatima','Naseer Ahmed','+92 300 7776655','9th-A','Approved','Sibling of Roll 901']]
  .forEach((x,i)=>db.inquiries.push({id:'Q-'+(i+1),name:x[0],father:x[1],phone:x[2],classId:x[3],stage:x[4],note:x[5],date:addDays(t,-(12-i*2)),test:x[4]==='Test Scheduled'?addDays(t,3+i):'',rollNo:''}));
  db.seq.Q=6;
  // attendance (last 21 days)
  const sCls=s=>s.classId;
  for(let d=-20;d<=0;d++){
    const date=addDays(t,d);if(pd(date).getDay()===0)continue;
    db.attendance[date]={};
    db.students.forEach(s=>{
      if(date===t&&s.classId==='ICS-2')return;
      const r=R();let st=r<.9?'P':r<.96?'A':r<.99?'L':'Lv',inn='',out='';
      if(st==='P'){inn=`07:${pad(28+Math.floor(R()*30))}`}
      if(st==='L'){inn=`08:${pad(8+Math.floor(R()*30))}`}
      if(inn&&date!==t)out=`13:${pad(30+Math.floor(R()*10))}`;
      if(inn&&date===t)out='';
      db.attendance[date][s.id]={s:st,in:inn,out,alerted:st==='A'};
    });
    db.classes.forEach(c=>{if(!(date===t&&c.id==='ICS-2'))db.attSub[date+'|'+c.id]=true});
    db.tAttendance[date]={};
    db.teachers.forEach(x=>{const r=R();let st=r<.94?'P':r<.97?'A':'L';if(date===t&&x.id==='T6')st='Lv';
      db.tAttendance[date][x.id]={s:st,in:st==='P'?`07:${pad(15+Math.floor(R()*30))}`:st==='L'?'08:20':'',out:date!==t&&st!=='A'?'14:00':''}});
    db.attSub[date+'|STAFF']=true;
  }
  db.diary={};db.diaryDone={};
  const JD=[['English','Learn spellings 1 to 5 and write them two times.'],['Urdu','Read page 14 aloud and write 5 new words.'],['Mathematics','Do exercise 3.2 in the copy.'],['Islamiat','Learn the dua for sleeping.']];
  for(let d=-5;d<=0;d++){const date=addDays(t,d);if(pd(date).getDay()===0)continue;db.classes.filter(c=>c.diary).forEach(c=>{
    db.diary[date+'|'+c.id]={items:c.subjects.map(sb=>({sub:sb,text:(JD.find(x=>x[0]===sb)||[0,"Revise today's lesson."])[1]})),note:d===0?'Please bring colour pencils tomorrow.':'',by:c.teacher,ts:new Date(Date.now()+d*864e5).toISOString()};
    if(d<0)db.students.filter(s=>s.classId===c.id).forEach(s=>{if(R()<.8)db.diaryDone[date+'|'+s.id]=true})})}
  for(let d=-62;d<-20;d++){const date=addDays(t,d);if(pd(date).getDay()===0)continue;db.tAttendance[date]={};db.teachers.forEach(x=>{const r=R();const st=r<.93?'P':r<.97?'A':'L';db.tAttendance[date][x.id]={s:st,in:st==='P'?`07:${pad(15+Math.floor(R()*30))}`:st==='L'?'08:20':'',out:st!=='A'?'14:00':''}})}
  // vouchers & payments
  const months=[addMonths(cm,-2),addMonths(cm,-1),cm];
  months.forEach((mk,mi)=>db.students.forEach(s=>{
    const c=db.classes.find(x=>x.id===s.classId);
    const v={id:'V-'+nid('V'),sid:s.id,month:mk,items:[{label:'Tuition Fee',amt:c.fee}],concession:s.concession,due:`${mk}-10`,paid:0,settled:false,fineFrozen:0};
    if(mi===0&&s.id===db.students[0].id)v.items.push({label:'Annual Charges',amt:3000});
    db.vouchers.push(v);
    const pr=mi===0?.94:mi===1?.86:.55;
    if(R()<pr){
      let pdte=`${mk}-${pad(2+Math.floor(R()*8))}`;
      if(R()<.12)pdte=`${mk}-${pad(13+Math.floor(R()*5))}`;
      if(pdte>t)pdte=t;
      const late=Math.max(0,diffDays(v.due,pdte));
      const fine=Math.min(late*db.school.finePerDay,db.school.fineCap);
      const total=v.items.reduce((a,i)=>a+i.amt,0)-v.concession+fine;
      v.paid=total;v.settled=true;v.fineFrozen=fine;
      db.payments.push({id:'P-'+nid('P'),receipt:'R-'+nid('R'),vid:v.id,sid:s.id,amt:total,method:pick(['Cash','JazzCash','EasyPaisa','Bank Deposit']),date:pdte,ref:''});
    }
  }));
  // payroll history + expenses
  [months[0],months[1]].forEach((mk,mi)=>{db.payroll[mk]={};db.teachers.forEach(x=>{if(mi===1&&x.id==='T7')return;db.payroll[mk][x.id]={paid:true,paidOn:`${mk}-28`,gross:x.salary,advance:0,ded:0,net:x.salary,method:'Bank Transfer'}})});
  months.forEach((mk,mi)=>{[['Utilities','Electricity bill (LESCO)',68000+mi*4000],['Utilities','Internet & PTCL',9500],['Stationery','Chalk, markers & registers',14500],['Maintenance','Generator fuel & repair',22000+mi*1500],['Other','Cleaning staff wages',30000]]
    .forEach((e,i)=>db.expenses.push({id:'E-'+nid('E'),date:`${mk}-${pad(4+i*4)}`,cat:e[0],title:e[1],amt:e[2]}))});
  // exams + marks
  db.exams=[{id:'EX1',name:'Monthly Test - '+monthLabel(months[1]).split(' ')[0],date:`${months[1]}-15`,total:100},{id:'EX2',name:'First Term Examination',date:`${cm}-05`,total:100},{id:'EX3',name:'Mid-Term Examination 2026',date:`${addMonths(cm,1)}-10`,total:100}];
  db.seq.X=3;
  const AB: any={};['EX1','EX2'].forEach((eid,ei)=>{db.marks[eid]={};db.students.forEach(s=>{
    AB[s.id]=AB[s.id]??(55+R()*33);const ab=AB[s.id];const c=db.classes.find(x=>x.id===s.classId);db.marks[eid][s.id]={};
    c.subjects.forEach(sub=>{db.marks[eid][s.id][sub]=Math.max(18,Math.min(98,Math.round(ab+ei*3+(R()-.5)*26)))});});});
  // subject-wise tests (entered by subject teachers, visible to class incharge automatically)
  const tm0: any={};db.teachers.forEach(x=>x.subjects.forEach(s=>tm0[s]=x.id));
  db.teachers.forEach(x=>x.assign=[]);
  db.classes.forEach(c=>c.subjects.forEach(sb=>{if(tm0[sb])db.teachers.find(x=>x.id===tm0[sb]).assign.push({cid:c.id,sub:sb})}));
  db.syllabus={};db.teachers.forEach(x=>x.assign.forEach((a,i)=>{db.syllabus[wkMon(t)+'|'+a.cid+'|'+a.sub]={text:'Chapter '+(i+2)+': main concepts and class examples\nExercise at the end of the chapter\nShort revision test on Thursday',by:x.id,ts:new Date().toISOString()}}));
  let tsn=0;
  ([['Mathematics',50,-9],['Physics',25,-4]] as any[]).forEach(([sub,tot,off],k)=>{db.classes.forEach(c=>{if(!c.subjects.includes(sub))return;
    const id='TS'+(++tsn);db.exams.push({id,name:`${sub} Unit Test ${k+1}`,date:addDays(t,off),total:tot,scope:{cid:c.id,sub}});db.marks[id]={};
    db.students.filter(s=>s.classId===c.id).forEach(s=>{db.marks[id][s.id]={[sub]:Math.max(Math.round(tot*.28),Math.min(tot,Math.round(tot*(AB[s.id]+(R()-.5)*22)/100)))}});
    db.markLog.push({ts:new Date(Date.now()-864e5*Math.abs(off)+36e5).toISOString(),eid:id,cid:c.id,sub,tid:tm0[sub],n:db.students.filter(s=>s.classId===c.id).length})})});
  db.seq.S=tsn;
  // portal accounts (demo): everyone starts with a working login
  const slug=n=>n.toLowerCase().replace(/\b(prof|dr|sir|maam|mr|qari)\.?\s/g,'').trim().split(/\s+/).slice(0,2).join('.').replace(/[^a-z.]/g,'');
  db.users.push({id:'U1',role:'principal',ref:'',name:'Prof. Shahbaz Ahmed',username:'admin',email:'admin@crescent.edu.pk',pass:'admin123',active:true,must:false,created:addDays(t,-60)});
  db.users.push({id:'U2',role:'accountant',ref:'',name:'Mr. Imran Sheikh',username:'imran.sheikh',email:'imran@crescent.edu.pk',pass:'acc123',active:true,must:false,created:addDays(t,-60)});
  db.teachers.forEach(x=>db.users.push({id:'U'+(db.users.length+1),role:'teacher',ref:x.id,name:x.name,username:slug(x.name),email:slug(x.name)+'@crescent.edu.pk',pass:'teach123',active:true,must:false,created:addDays(t,-45)}));
  db.students.forEach(x=>db.users.push({id:'U'+(db.users.length+1),role:'parent',ref:x.id,name:x.father,username:x.id,pass:'parent123',active:true,must:false,created:addDays(t,-30)}));
  db.seq.U=db.users.length;
  // timetable
  const tmap: any={};db.teachers.forEach(x=>x.subjects.forEach(s=>tmap[s]=x.id));
  const busy: any={};
  db.classes.forEach((c,k)=>{db.timetable[c.id]={};DAYS.forEach((d,di)=>{db.timetable[c.id][d]=[];for(let p=0;p<7;p++){
    let sub=null,tid=null;
    for(let tr=0;tr<c.subjects.length;tr++){const sb=c.subjects[(p+di*2+k*3+tr)%c.subjects.length],tt=tmap[sb],key=d+p+tt;if(!busy[key]){busy[key]=1;sub=sb;tid=tt;break}}
    db.timetable[c.id][d].push(sub?{sub,tid}:null)}})});
  // notices
  const nm=addMonths(cm,1);
  db.notices=[
    {id:'N-1',type:'Exam',title:'Mid-Term BISE Pattern Examinations 2026',body:'Official syllabus coverage and roll number slips will be issued for Class 9th, 10th and F.Sc. Students must carry their slips.',date:`${nm}-10`,audience:'ALL'},
    {id:'N-2',type:'PTM',title:'Parent-Teacher Meeting (PTM)',body:'Discussion regarding first-term marksheet performance and daily punctuality. Guardians are requested to attend.',date:`${nm}-18`,audience:'ALL'},
    {id:'N-3',type:'Sports',title:'Annual Sports Day',body:'Races, cricket and tug-of-war for all classes. Sports kit is mandatory.',date:`${nm}-25`,audience:'ALL'},
    {id:'N-4',type:'Holiday',title:'Quaid-e-Azam Day / Christmas Holiday',body:'The campus will remain closed on 25 December.',date:`${addMonths(cm,2)}-25`,audience:'ALL'},
    {id:'N-5',type:'General',title:'Fee Due Date Reminder',body:'Monthly fee is due on the 10th. A late fine of PKR 50 per day applies after the due date.',date:addDays(t,-3),audience:'ALL'},
    {id:'N-6',type:'General',title:'Staff Meeting',body:'All faculty to assemble in the staff room after Zuhr break to finalise the Mid-Term datesheet.',date:addDays(t,2),audience:'STAFF'}];
  db.seq.N=6;
  db.messages=[{id:'M-1',ts:new Date(Date.now()-36e5*5).toISOString(),to:'Tariq Khan',phone:'+92 301 5551234',type:'Fee Reminder',text:db.templates.fee.replace('{guardian}','Tariq Khan').replace('{student}','Muhammad Ali Khan').replace('{class}','Class 9th').replace('{month}',monthLabel(cm)).replace('{amount}','6,500').replace('{due}',fmtDate(`${cm}-10`)).replace('{school}',db.school.short),status:'Demo'},
    {id:'M-2',ts:new Date(Date.now()-36e5*26).toISOString(),to:'Hussain Asghar',phone:'+92 303 9998877',type:'Absent Alert',text:'Assalamu Alaikum Hussain Asghar, your child Bilal Hussain is marked ABSENT today. - '+db.school.short,status:'Demo'}];
  db.seq.M=2;
  db.activity=[{ts:new Date(Date.now()-36e5*1).toISOString(),text:'Attendance submitted for Class 9th (Science)',icon:'clipcheck'},{ts:new Date(Date.now()-36e5*2).toISOString(),text:'Fee collected: Zainab Fatima - PKR 6,500 (JazzCash)',icon:'wallet'},{ts:new Date(Date.now()-36e5*5).toISOString(),text:'WhatsApp fee reminder sent to Tariq Khan',icon:'chat'},{ts:new Date(Date.now()-36e5*20).toISOString(),text:'New inquiry: Hoor ul Ain (F.Sc 1st Year)',icon:'userplus'},{ts:new Date(Date.now()-36e5*28).toISOString(),text:'First Term Examination marks published',icon:'award'}];
  return db;
}
