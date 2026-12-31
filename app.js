{
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CV=[['sev','Overall severity'],['rou','Roughness'],['bre','Breathiness'],['str','Strain'],['pit','Pitch'],['lou','Loudness']];
const GR=[['G','Grade'],['R','Roughness'],['B','Breathiness'],['A','Asthenia'],['S','Strain']];
const gdef=k=>{const t=DEF[k].replace(/^[A-Za-z]+: /,'');return t[0].toUpperCase()+t.slice(1)};
const DEF={
 sev:'Your overall impression of how far the voice is from normal, taking everything you hear into account. It is a global judgment, not the average of the other dimensions.',
 rou:'Perceived irregularity in the voice source: an uneven, bumpy or grating quality caused by aperiodic vocal fold vibration.',
 bre:'Audible air escaping through the voice: a breathy, whispery noise that comes from incomplete closure of the vocal folds.',
 str:'Perceived excessive vocal effort: a pressed, tight, effortful voice that sounds as if it is being pushed out.',
 pit:'How far the perceived pitch departs from what you expect for the speaker\'s age and sex (too high or too low), including pitch breaks or a lack of normal pitch variation.',
 lou:'How far the perceived loudness departs from what you expect for the speaker\'s age and sex (too soft or too loud), including loudness that fades or fluctuates.',
 G:'Grade: the overall degree of voice abnormality, the GRBAS counterpart of CAPE-V overall severity.',
 R:'Roughness: an irregular, uneven quality caused by irregular vocal fold vibration.',
 B:'Breathiness: audible air leakage and turbulent noise in the voice.',
 A:'Asthenia: weakness or lack of power; a thin, feeble voice with little energy.',
 S:'Strain: a hyperfunctional voice that sounds tense, pressed and effortful.'
};
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const r1=x=>Math.round(x*10)/10;
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const SS={get(k,d){try{const v=sessionStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{sessionStorage.removeItem(k)}catch(e){}}};
const fmtDue=iso=>new Date(iso).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const fmtShort=iso=>iso?new Date(iso).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'–';
function rel(ms){const a=Math.abs(ms),m=60e3,h=60*m,d=24*h;const v=a<h?Math.round(a/m)+' min':a<2*d?Math.round(a/h)+' h':Math.round(a/d)+' days';return ms>0?'in '+v:v+' ago'}

let S=[],BY={},ME={trials:[],assign:[],recs:[]},cur=null,scale='both',plays=0,ACTIVE=null,EXPRT=0;

/* ================= backend ================= */
const CFG=window.VLAB_CONFIG||{};
const REMOTE=!!(CFG.supabaseUrl&&CFG.supabaseKey&&!/YOUR-PROJECT|PASTE/i.test(CFG.supabaseUrl+CFG.supabaseKey));
const BASE=(CFG.supabaseUrl||'').replace(/\/+$/,'');
class ApiErr extends Error{constructor(m,st){super(m);this.status=st}}
async function call(path,body,bearer){
 const h={'Content-Type':'application/json',apikey:CFG.supabaseKey};if(bearer)h.Authorization='Bearer '+bearer;
 let r;try{r=await fetch(BASE+path,{method:'POST',headers:h,body:JSON.stringify(body||{})})}catch(e){throw new ApiErr('network',0)}
 const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch(e){}
 if(!r.ok)throw new ApiErr((j&&(j.message||j.msg||j.error_description))||('HTTP '+r.status),r.status);
 return j;
}
const rpc=(fn,a,b)=>call('/rest/v1/rpc/'+fn,a,b);

/* local stand-in, used only when config.js is empty (preview) */
const LOCAL={
 async login(code,no,pin){
  if(!/^\d{6}$/.test(no))return{error:'bad_number'};
  if(String(code).trim().toLowerCase()!=='demo2026')return{error:'bad_code'};
  const pins=LS.get('vlab:demo:pins',{});
  if(pin==null)return{status:pins[no]?'need_pin':'set_pin',section:'Demo'};
  if(!/^\d{4}$/.test(pin))return{error:'bad_pin_format'};
  if(!pins[no]){pins[no]=pin;LS.set('vlab:demo:pins',pins)}else if(pins[no]!==pin)return{error:'wrong_pin',left:7};
  return{token:'local-'+no,section:'Demo (preview, saved in this browser only)',student_no:no};
 },
 async state(tok){const no=tok.slice(6);const now=Date.now();return{measures:LS.get('vlab:demo:m:'+no,[]),recordings:LS.get('vlab:demo:r:'+no,[]),max_recordings:2,trials:LS.get('vlab:demo:t:'+no,[]),assignments:[{id:'demo',title:'Demo assignment · 5 guided samples',notes:'Preview only. Real assignments come from the instructor dashboard.',kind:'guided',n_required:5,sample_ids:[],opens_at:new Date(now-864e5).toISOString(),due_at:new Date(now+6*864e5).toISOString()}]}},
 async saveRec(tok,p){const no=tok.slice(6),k='vlab:demo:r:'+no,a=LS.get(k,[]);if(a.length>=2)return{error:'limit',max:2};const row={...p,created_at:new Date().toISOString()};a.push(row);LS.set(k,a);return{created_at:row.created_at}},
 async saveMeas(tok,task,p){const no=tok.slice(6),k='vlab:demo:m:'+no,a=LS.get(k,[]);const row={task,m:p,created_at:new Date().toISOString()};a.push(row);LS.set(k,a);return{created_at:row.created_at}},
 async submit(tok,p){const no=tok.slice(6),k='vlab:demo:t:'+no,a=LS.get(k,[]);const row={...p,created_at:new Date().toISOString()};a.push(row);LS.set(k,a);return{created_at:row.created_at}},
 async logout(){}
};
const API=REMOTE?{
 login:(c,n,p)=>rpc('student_login',{p_code:c,p_no:n,p_pin:p??null}),
 state:t=>rpc('student_state',{p_token:t}),
 submit:(t,p)=>rpc('submit_trial',{p_token:t,p}),
 saveRec:(t,p)=>rpc('submit_recording',{p_token:t,p}),
 saveMeas:(t,task,p)=>rpc('submit_measure',{p_token:t,p_task:task,p}),
 logout:t=>rpc('student_logout',{p_token:t}).catch(()=>{})
}:LOCAL;

let SESSION=LS.get('vlab:session',null);
const fromRow=r=>({sid:r.sample_id,t:Date.parse(r.created_at),mode:r.mode,retest:!!r.retest,cv:r.cv||undefined,gr:r.gr||undefined,plays:r.plays,scale:r.scale,sec:r.secs});
const toRow=t=>({sample_id:t.sid,mode:t.mode,retest:!!t.retest,cv:t.cv||null,gr:t.gr||null,plays:t.plays,secs:t.sec,scale:t.scale});

/* sync status + outbox (keeps ratings if the connection drops) */
function setSync(s){const e=$('sync');if(!e)return;e.textContent=s;e.style.opacity=s?1:0}
const obKey=()=>'vlab:outbox:'+(SESSION&&SESSION.student_no);
async function flush(){
 if(!SESSION)return;const q=LS.get(obKey(),[]);if(!q.length){setSync('');return}
 setSync('Saving…');
 while(q.length){
  try{const r=await API.submit(SESSION.token,toRow(q[0]));const t=ME.trials.find(x=>x.pending&&x.t===q[0].t);if(t){t.pending=false;t.t=Date.parse(r.created_at)}q.shift();LS.set(obKey(),q)}
  catch(e){if(e.status===401||/invalid_session/.test(e.message)){setSync('Signed out: sign in again to save');expire();return}
   if(e.status>=400&&e.status<500){q.shift();LS.set(obKey(),q);continue}
   setSync('Offline · '+q.length+' rating'+(q.length>1?'s':'')+' waiting to save');setTimeout(flush,15000);return}
 }
 setSync('All work saved ✓');setTimeout(()=>{if(!LS.get(obKey(),[]).length)setSync('')},2500);
}
addEventListener('online',flush);
function expire(){SESSION=null;LS.del('vlab:session');location.hash='login';route()}

async function loadState(){
 const st=await API.state(SESSION.token);
 ME.trials=(st.trials||[]).map(fromRow).filter(t=>BY[t.sid]||!S.length);
 for(const p of LS.get(obKey(),[]))ME.trials.push({...p,pending:true});
 ME.assign=(st.assignments||[]).map(asgIn);
 ME.recs=st.recordings||[];ME.meas=st.measures||[];MAXREC=st.max_recordings??2;
 if(st.name)SESSION.name=st.name;
}

/* ================= assignments ================= */
const MLAB={mpt:'MPT',vq:'CPPS & HNR',sz:'s/z ratio',glide:'Pitch range',speech:'Speaking F0',ddk:'DDK'};
/* Measure-page assignments are stored as kind "list" with ids "measure:<task>", so no database change is needed */
const asgIn=a=>{const all=a.sample_ids||[],test=all.includes('flag:test'),ids=all.filter(x=>x!=='flag:test');a={...a,sample_ids:ids,test};return a.kind==='list'&&ids.length&&ids.every(x=>String(x).startsWith('measure:'))?{...a,kind:'measure',sample_ids:ids.map(x=>x.slice(8))}:a};
/* test mode: expert answers for the assignment's samples stay hidden until its deadline */
const testHides=a=>!!(a&&a.test&&a.kind==='list'&&Date.now()<Date.parse(a.due_at));
function hiddenSid(sid){return (ME.assign||[]).some(a=>testHides(a)&&(a.sample_ids||[]).includes(sid))}
function hiddenUntil(sid){const a=(ME.assign||[]).find(a=>testHides(a)&&(a.sample_ids||[]).includes(sid));return a?fmtDue(a.due_at):''}
/* grade out of 5 for a rating assignment; used by the dashboard and shown to students after the deadline */
const GRADE={acc:[[70,2],[50,1.5],[30,1],[10,.5]],done:[[10,2],[8,1.5],[5,1],[1,.5]],minPlays:2,minSec:30};
const gband=(x,tab)=>{for(const[t,v]of tab)if(x>=t)return v;return 0};
function asgCount(a,t){if(!a||t.retest||a.kind==='measure')return'';const o=Date.parse(a.opens_at),d=Date.parse(a.due_at);
 if(t.t<o||(a.kind==='guided'&&t.mode!=='guided')||(a.kind==='list'&&!(a.sample_ids||[]).includes(t.sid)))return'';return t.t<=d?'on time':'late'}
function accOf(F){let w=0,n=0,gw=0,gn=0;for(const t of F){const s=BY[t.sid];if(!s)continue;const cv=t.cv||{},gr=t.gr||{};for(const[k]of CV){n++;if(cv[k]!=null&&Math.abs(cv[k]-s.m[k])<=10)w++}for(const[k]of GR){gn++;if(gr[k]!=null&&Math.abs(gr[k]-s.m[k])<=.5)gw++}}
 return{cv:n?Math.round(100*w/n):null,gr:gn?Math.round(100*gw/gn):null,all:n+gn?Math.round(100*(w+gw)/(n+gn)):null}}
function gradeFor(a,T){
 if(!a||a.kind==='measure')return null;
 const seen=new Set(),F=[];for(const t of T.slice().sort((x,y)=>x.t-y.t))if(BY[t.sid]&&asgCount(a,t)==='on time'&&!seen.has(t.sid)){seen.add(t.sid);F.push(t)}
 const need=a.kind==='list'?(a.sample_ids||[]).length:a.n_required,use=F.slice(0,need),n=use.length;
 const done=gband(Math.round(10*n/Math.max(1,need)),GRADE.done),ac=accOf(use),acc=n?gband(ac.all,GRADE.acc):0;
 const ser=use.filter(t=>(t.plays||0)>=GRADE.minPlays&&(t.sec||0)>=GRADE.minSec).length,sf=need?ser/need:0,lis=sf>=1?1:sf>=.7?.5:0;
 return{total:done+acc+lis,done,acc,lis,n,need,ser,accPct:ac.all,cvPct:ac.cv,grPct:ac.gr};
}
function progress(a,trials,meas){
 if(a.kind==='measure'){const o=Date.parse(a.opens_at),d=Date.parse(a.due_at),need=(a.sample_ids||[]).filter(k=>MLAB[k]),on=new Set(),late=new Set();
  for(const m of meas||[]){const t=Date.parse(m.created_at);if(!need.includes(m.task)||t<o)continue;(t<=d?on:late).add(m.task)}
  for(const k of on)late.delete(k);
  return{on:on.size,late:late.size,need:need.length,done:on.size>=need.length,doneLate:on.size<need.length&&on.size+late.size>=need.length,ids:new Set([...on,...late]),tasks:need}}
 const o=Date.parse(a.opens_at),d=Date.parse(a.due_at),list=a.sample_ids||[];
 const ok=t=>!t.retest&&t.t>=o&&(a.kind!=='guided'||t.mode==='guided')&&(a.kind!=='list'||list.includes(t.sid));
 const on=new Set(),late=new Set();
 for(const t of trials)if(ok(t))(t.t<=d?on:late).add(t.sid);
 for(const s of on)late.delete(s);
 const need=a.kind==='list'?list.length:a.n_required;
 return{on:on.size,late:late.size,need,done:on.size>=need,doneLate:on.size<need&&on.size+late.size>=need,ids:new Set([...on,...late])};
}
function gradeCard(a){const g=gradeFor(a,ME.trials);if(!g)return'';
 return `<div class="gcard"><div class="gtot"><b>${g.total}</b><span>/ 5</span></div><ul>
 <li><b>Completion ${g.done} / 2</b>: ${g.n} of ${g.need} samples rated before the deadline.</li>
 <li><b>Accuracy ${g.acc} / 2</b>: ${g.accPct??0}% of your ratings were close to the expert mean (CAPE-V within 10 points: ${g.cvPct??0}%, GRBAS within 0.5: ${g.grPct??0}%). 70% or more = 2, 50–69% = 1.5, 30–49% = 1, 10–29% = 0.5.</li>
 <li><b>Careful listening ${g.lis} / 1</b>: ${g.ser} of ${g.need} samples were played at least twice and rated in at least 30 seconds. All = 1, 70% or more = 0.5.</li></ul></div>`}
function renderAssign(){
 const now=Date.now(),A=ME.assign.slice().sort((a,b)=>Date.parse(a.due_at)-Date.parse(b.due_at));
 if(!A.length){$('hasg').innerHTML='';return}
 $('hasg').innerHTML='<h2 style="margin-top:20px">Assignments</h2><div class="asg">'+A.map(a=>{
  const p=progress(a,ME.trials,ME.meas),o=Date.parse(a.opens_at),d=Date.parse(a.due_at),closed=now>d,soon=now<o;
  const pct=Math.min(100,Math.round(100*p.on/Math.max(1,p.need)));
  const status=p.done?'Complete ✓':soon?'Opens '+fmtDue(a.opens_at):closed?(p.doneLate?'Completed late':a.test&&a.kind==='list'?'Deadline passed':'Deadline passed · late work is marked late'):`${p.need-p.on} to go · due ${rel(d-now)}`;
  const what=(a.test&&a.kind==='list'?(now<d?'<b>Test</b>: you see the expert answers after the deadline. ':'<b>Test</b>: the expert answers are now open. '):'')+(a.kind==='measure'?`Save on the Measure page: ${p.tasks.map(k=>(p.ids.has(k)?'✓ ':'')+MLAB[k]).join(' · ')}`:a.kind==='list'?`Rate the ${p.need} samples chosen for you`:a.kind==='guided'?`Rate ${p.need} samples in guided practice`:`Rate ${p.need} different samples`);
  return `<div class="as${p.done?' done':''}${closed&&!p.done?' closed':''}"><div><h3>${esc(a.title)}</h3><p>${what} · deadline <b>${esc(fmtDue(a.due_at))}</b></p>${a.notes?`<p>${esc(a.notes)}</p>`:''}<p><b>${p.on} / ${p.need}</b>${p.late?` (+${p.late} late)`:''} · ${esc(status)}</p>${a.test&&a.kind==='list'&&closed?gradeCard(a):''}</div><div>${a.test&&a.kind==='list'&&closed&&p.on+p.late>0?`<button data-review="${esc(a.id)}">Review answers</button>`:''}${soon||p.done||(a.test&&closed)?'':`<button data-asg="${esc(a.id)}">${a.kind==='measure'?'Open Measure':p.on?'Continue':'Start'}</button>`}</div><div class="bar"><i style="width:${pct}%"></i></div></div>`}).join('')+'</div>';
}
let REVIEW=null;
function nextReview(){if(!REVIEW||!REVIEW.length){REVIEW=null;cur=null;location.hash='home';route();return}const t=REVIEW.shift();cur={sid:t.sid,cv:t.cv||{},gr:t.gr||{},mode:'review',retest:false,done:true,trial:t};const a=$('aud');a.pause();a.src=BY[t.sid].audio;a.load();if(location.hash!=='#practice')location.hash='practice';else{show('reveal');renderReveal()}}
document.addEventListener('click',e=>{const r=e.target.closest('[data-review]');if(!r)return;const a=ME.assign.find(x=>x.id===r.dataset.review);if(!a)return;const o=Date.parse(a.opens_at),seen=new Set();REVIEW=ME.trials.filter(t=>!t.retest&&t.t>=o&&(a.sample_ids||[]).includes(t.sid)&&BY[t.sid]).sort((x,y)=>x.t-y.t).filter(t=>!seen.has(t.sid)&&seen.add(t.sid));ACTIVE=null;nextReview()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-asg]');if(!b)return;const a=ME.assign.find(x=>x.id===b.dataset.asg)||null;
 if(a&&a.kind==='measure'){Measure.preset(a.sample_ids||[]);location.hash='measure';return}
 ACTIVE=a;cur=null;nextSample()});

/* ================= data ================= */
function prep(s){s.m={};s.lo={};s.hi={};for(const k in s.r){const v=s.r[k].map(x=>x[2]);s.m[k]=mean(v);s.lo[k]=Math.min(...v);s.hi[k]=Math.max(...v)}s.diff=s.sd<7?1:s.sd<13?2:3;return s}
function expertRetest(){const d=[];for(const s of S){const r=s.r.sev;for(const a of r)if(a[1]===1){const b=r.find(x=>x[0]===a[0]&&x[1]===2);if(b)d.push(Math.abs(a[2]-b[2]))}}EXPRT=mean(d)}

/* ================= routing ================= */
const VIEWS=['login','home','rate','reveal','library','profile','instructor','guide','voice','measure','production'];
function show(v){for(const x of VIEWS)$('v-'+x).classList.toggle('hide',x!==v);document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+v||(v==='rate'||v==='reveal')&&a.hash==='#practice'));window.scrollTo(0,0)}
function header(){
 const w=$('who');w.textContent='';
 const tl=$('tourl');if(tl)tl.classList.toggle('hide',!SESSION);
 if(!SESSION){$('nav').classList.add('hide');return}
 $('nav').classList.remove('hide');
 w.append(SESSION.student_no+' · '+SESSION.section+' · ');
 const a=document.createElement('a');a.href='#';a.textContent='Sign out';a.style.color='#fff';
 a.onclick=async e=>{e.preventDefault();if(LS.get(obKey(),[]).length){setSync('Saving before sign-out…');await flush();if(LS.get(obKey(),[]).length){setSync('Some ratings could not be saved yet. Connect to the internet, then sign out.');return}}API.logout(SESSION.token);ME={trials:[],assign:[],recs:[],meas:[]};cur=null;ACTIVE=null;expire()};
 w.append(a);
}
/* the way back at the top and in the footer: one step up from the page that is open */
function wayUp(h){
 const lab=/^production(\/|$)/.test(h),sub=/^production\/(?!overview$)./.test(h),S0='/';
 const[u,t]=sub?['#production/overview','Voice Production Lab']:lab?['#instructor','Instructor dashboard']:h==='home'||h==='instructor'||!SESSION&&h!=='guide'?[S0+'#projects','Projects']:['#home','Voice Listening Lab'];
 const w=$('way-up');w.href=u;w.querySelector('span').textContent=t;
 $('foot-cr').href=S0+'credits/#'+(lab?'voice-production-lab':'voice-listening-lab');
}
window.wayUp=wayUp;
function route(){
 const h=location.hash.slice(1)||'home';wayUp(h);
 if(h==='instructor'){header();show('instructor');Admin.enter();return}
 if(/^production(\/|$)/.test(h)){header();Production.enter();return}
 if(h==='guide'){header();renderGuide();show('guide');return}
 header();
 if(!SESSION){show('login');return}
 if(h==='measure'){show('measure');if(typeof Measure!=='undefined')Measure.enter();return}
 if(!S.length){show('home');return}
 if(h==='practice'){if(cur&&!cur.done){show('rate');drawPlayer()}else if(cur&&cur.done){show('reveal');renderReveal()}else nextSample();return}
 if(h==='library'){renderLib();show('library');return}
 if(h==='voice'){show('voice');Voice.enter();return}
 if(h==='profile'){show('profile');renderProfile();return}
 renderHome();show('home');
}
addEventListener('hashchange',()=>{if(!/^#production(\/|$)/.test(location.hash)){Production.leave();Admin.next=null}if(location.hash!=='#voice')Voice.stopIfRecording();if(location.hash!=='#measure'&&typeof Measure!=='undefined')Measure.stopAc&&Measure.stopAc();if(location.hash!=='#measure'&&typeof Measure!=='undefined')Measure.stopIfRecording();route()});
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){if(g.dataset.go==='practice'){cur=null;ACTIVE=null}location.hash=g.dataset.go;if(location.hash==='#'+g.dataset.go)route()}});

/* ================= student sign in ================= */
let LG={};
const MSG={bad_number:'Your student number must be exactly 6 digits.',bad_code:'That section code is not recognised. Check it with your instructor.',bad_pin_format:'The PIN must be exactly 4 digits.',network:'Cannot reach the server. Check your internet connection and try again.'};
function loginErr(r){
 if(r.error==='not_on_roster')return`This student number is not on the list for ${r.section}. Check it, or ask your instructor to add you.`;
 if(r.error==='wrong_pin')return r.left>0?`Wrong PIN. ${r.left} more ${r.left>1?'tries':'try'} before a 15-minute lock.`:'Wrong PIN. Sign-in is now locked for 15 minutes.';
 if(r.error==='locked')return`Too many wrong PINs. Try again after ${new Date(r.until).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}, or ask your instructor to reset your PIN.`;
 return MSG[r.error]||'Something went wrong: '+r.error;
}
function busy(b,on){b.disabled=on;b.dataset.t=b.dataset.t||b.textContent;b.textContent=on?'Please wait…':b.dataset.t}
$('lform1').addEventListener('submit',async e=>{
 e.preventDefault();$('lerr').textContent='';
 const no=$('lid').value.replace(/\s+/g,''),code=$('lcode').value.trim();
 if(!/^\d{6}$/.test(no)){$('lerr').textContent=MSG.bad_number;return}
 busy($('lbtn1'),true);
 try{const r=await API.login(code,no,null);
  if(r.error){$('lerr').textContent=loginErr(r);return}
  LG={no,code,mode:r.status};
  $('lform1').classList.add('hide');$('lform2').classList.remove('hide');$('lpin').value=$('lpin2').value='';
  const first=r.status==='set_pin';$('lpin2w').classList.toggle('hide',!first);$('lpin2').required=first;
  $('ltitle').textContent=first?'Create your PIN':'Enter your PIN';
  $('lpinlab').textContent=first?'Choose a 4-digit PIN':'Your 4-digit PIN';
  $('lpin').autocomplete=first?'new-password':'current-password';
  $('lpinmsg').textContent=first?`First time in ${r.section}. Choose a PIN you will remember: you need it every time you sign in, and it keeps others from working under your number.`:`${no} · ${r.section}`;
  $('lpin').focus();
 }catch(err){$('lerr').textContent=err.status===0?MSG.network:'Error: '+err.message}
 finally{busy($('lbtn1'),false)}
});
$('lform2').addEventListener('submit',async e=>{
 e.preventDefault();$('lerr').textContent='';
 const pin=$('lpin').value.trim();
 if(!/^\d{4}$/.test(pin)){$('lerr').textContent=MSG.bad_pin_format;return}
 if(LG.mode==='set_pin'&&pin!==$('lpin2').value.trim()){$('lerr').textContent='The two PINs do not match.';return}
 busy($('lbtn2'),true);
 try{const r=await API.login(LG.code,LG.no,pin);
  if(r.error){$('lerr').textContent=loginErr(r);$('lpin').value='';return}
  SESSION={token:r.token,section:r.section,student_no:r.student_no,name:r.name};LS.set('vlab:session',SESSION);
  await loadState();flush();
  $('lform2').classList.add('hide');$('lform1').classList.remove('hide');$('ltitle').textContent='Sign in';$('lcode').value='';$('lpin').value=$('lpin2').value='';
  location.hash='home';route();
 }catch(err){$('lerr').textContent=err.status===0?MSG.network:'Error: '+err.message}
 finally{busy($('lbtn2'),false)}
});
$('lback').addEventListener('click',e=>{e.preventDefault();$('lform2').classList.add('hide');$('lform1').classList.remove('hide');$('ltitle').textContent='Sign in';$('lerr').textContent=''});
for(const i of['lid','lpin','lpin2'])$(i).addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'')});

/* ================= home ================= */
function summary(){
 const firsts=ME.trials.filter(t=>t.cv&&t.cv.sev!=null&&!t.retest&&BY[t.sid]&&!hiddenSid(t.sid));
 const d=firsts.map(t=>Math.abs(t.cv.sev-BY[t.sid].m.sev));
 const allD=[];for(const t of firsts)for(const[k]of CV)if(t.cv[k]!=null)allD.push(Math.abs(t.cv[k]-BY[t.sid].m[k]));
 const gr=ME.trials.filter(t=>t.gr&&t.gr.G!=null&&!t.retest&&BY[t.sid]&&!hiddenSid(t.sid)).map(t=>Math.abs(t.gr.G-BY[t.sid].m.G)<=.5);
 return{n:new Set(ME.trials.map(t=>t.sid)).size,sev:d.length?r1(mean(d)):null,w10:allD.length?Math.round(100*allD.filter(x=>x<=10).length/allD.length):null,g:gr.length?Math.round(100*gr.filter(Boolean).length/gr.length):null};
}
function statsHtml(m){return[[m.n,'samples rated (of 296)'],[m.w10==null?'–':m.w10+'%','CAPE-V ratings within 10 points'],[m.sev==null?'–':m.sev,'average distance on severity'],[m.g==null?'–':m.g+'%','GRBAS grades within half a point']].map(([b,s])=>`<div class="stat"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}
/* first name from the roster name (Arabic or English); keeps compound names such as عبد الله together */
function firstName(n){const w=String(n||'').trim().split(/\s+/).filter(Boolean);if(!w.length)return'';if(/^(dr\.?|prof\.?|د\.?|أ\.?د\.?)$/i.test(w[0])&&w[1])return w[0]+' '+w[1];const pre=/^(عبد|عبدال|ابو|أبو|أبي|abd|abdel|abu|al)$/i;return pre.test(w[0])&&w[1]?w[0]+' '+w[1]:w[0]}
/* ================= welcome tour: offered on a student's first 3 visits ================= */
const Tour=(()=>{
 const STEPS=[
  {t:'#nav a[href="#home"]',h:'Home',p:'Your starting point. Your assignments, their deadlines and your overall numbers are here.'},
  {t:'#hasg .asg',h:'Assignments',p:'Work set by Dr. Ebdah appears here with its deadline. Press <b>Start</b> or <b>Open Measure</b> to do it. Work after the deadline is marked late.',opt:true},
  {t:'#nav a[href="#practice"]',h:'Practice',p:'Guided listening. Play a voice, rate it on CAPE-V and GRBAS, then see where you sit among the expert clinicians. Voices start easy and get harder, and some come back later, unannounced, to check your consistency.'},
  {t:'#nav a[href="#library"]',h:'Library',p:'All 296 voices of the database. Filter by difficulty and rate any voice you choose.'},
  {t:'#nav a[href="#profile"]',h:'My profile',p:'How close you are to the experts, on which dimensions you rate too high or too low, and how consistent you are with yourself.'},
  {t:'#nav a[href="#voice"]',h:'My voice',p:'Record your own vowel and speech, see their spectrogram, and rate your own voice. The recording never leaves your device.'},
  {t:'#nav a[href="#measure"]',h:'Measure',p:'Voice measures with no equipment: MPT, CPPS and HNR, s/z ratio, pitch range, speaking F0 and DDK. Pick the ones you need at the top of the page.'},
  {t:'#nav a[href="#guide"]',h:'Rating guide',p:'Definitions of every CAPE-V and GRBAS dimension. Open it whenever you are unsure what to listen for.'},
  {t:'#who',h:'Your account',p:'Your number and section. Everything saves automatically. On a shared computer, sign out here when you finish.'}
 ];
 let i=0,list=[],box=null,hl=null,pop=null;
 const key=k=>'vlab:'+k+':'+(SESSION&&SESSION.student_no);
 function close(mark){if(mark)LS.set(key('tour'),mark);box&&box.remove();hl&&hl.remove();pop&&pop.remove();box=hl=pop=null;removeEventListener('resize',place);removeEventListener('keydown',keys)}
 function modal(html){close();box=document.createElement('div');box.className='tour-block';box.innerHTML=`<div class="tour-modal" role="dialog" aria-modal="true" aria-labelledby="tourh">${html}</div>`;document.body.append(box);addEventListener('keydown',keys);const b=box.querySelector('button');b&&b.focus()}
 function offer(){const nm=firstName(SESSION&&SESSION.name);
  modal(`<div class="tour-logo" aria-hidden="true">👋</div><h2 id="tourh">Welcome${nm?', <span dir="auto">'+esc(nm)+'</span>':''}!</h2><p>This is the Voice Listening Lab of Dr. Soud Ebdah. Would you like a one-minute tour of what is here?</p><div class="tour-btns"><button class="pri" data-tour="go">Take the tour</button><button data-tour="later">Not now</button></div><p class="small"><a href="#" data-tour="never">Don't show this again</a></p>`)}
 function begin(){list=STEPS.filter(s=>{const e=document.querySelector(s.t);return e&&e.getClientRects().length});i=0;close();
  box=document.createElement('div');box.className='tour-block clear';hl=document.createElement('div');hl.className='tour-hl';pop=document.createElement('div');pop.className='tour-pop';pop.setAttribute('role','dialog');pop.setAttribute('aria-live','polite');
  document.body.append(box,hl,pop);addEventListener('resize',place);addEventListener('keydown',keys);step()}
 function step(){const s=list[i];if(!s){finish();return}const e=document.querySelector(s.t);if(!e){i++;step();return}
  e.scrollIntoView({block:'nearest',inline:'center'});
  pop.innerHTML=`<p class="tour-n">${i+1} of ${list.length}</p><h3>${s.h}</h3><p>${s.p}</p><div class="tour-btns">${i?'<button data-tour="back">Back</button>':''}<button class="pri" data-tour="next">${i===list.length-1?'Finish':'Next'}</button><a href="#" data-tour="skip">Skip tour</a></div>`;
  place();pop.querySelector('[data-tour="next"]').focus()}
 function place(){if(!hl||!list[i])return;const e=document.querySelector(list[i].t);if(!e)return;const r=e.getBoundingClientRect(),m=6;
  Object.assign(hl.style,{left:r.left-m+'px',top:r.top-m+'px',width:r.width+2*m+'px',height:r.height+2*m+'px'});
  const pw=Math.min(340,innerWidth-24),ph=pop.offsetHeight||200;let x=Math.min(Math.max(12,r.left+r.width/2-pw/2),innerWidth-pw-12),y=r.bottom+14;if(y+ph>innerHeight-12)y=Math.max(12,r.top-ph-14);
  Object.assign(pop.style,{left:x+'px',top:y+'px',width:pw+'px'})}
 function finish(){LS.set(key('tour'),'done');modal(`<div class="tour-logo" aria-hidden="true">✓</div><h2 id="tourh">You're ready</h2><p>Start with guided practice: the first voices are ones the experts agreed on closely. You can replay this tour any time from the link at the bottom of the page.</p><div class="tour-btns"><button class="pri" data-tour="practice">Start guided practice</button><button data-tour="close">Close</button></div>`)}
 function keys(e){if(e.key==='Escape'){e.preventDefault();close(pop?'skipped':LS.get(key('tour'),null)||'later')}else if(pop&&e.key==='ArrowRight'){i++;step()}else if(pop&&e.key==='ArrowLeft'&&i){i--;step()}}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-tour]');if(!b)return;e.preventDefault();const a=b.dataset.tour;
  if(a==='go'||a==='replay'){if(a==='replay'&&location.hash!=='#home'&&location.hash!==''){location.hash='home';setTimeout(begin,250)}else begin()}
  else if(a==='later')close();else if(a==='never')close('never');else if(a==='skip')close('skipped');else if(a==='close')close();
  else if(a==='practice'){close();cur=null;ACTIVE=null;location.hash='practice';route()}
  else if(a==='next'){i++;step()}else if(a==='back'&&i){i--;step()}});
 /* count visits (one per browser session) and offer the tour on the first three */
 function maybe(){if(!SESSION||box)return;const sk='vlab:visited:'+SESSION.student_no;let n=LS.get(key('visits'),0);
  if(!SS.get(sk,false)){SS.set(sk,true);n++;LS.set(key('visits'),n)}else return;
  const st=LS.get(key('tour'),null);if(n<=3&&st!=='done'&&st!=='never')setTimeout(()=>{if(location.hash.replace('#','')==='home'||location.hash==='')offer()},400)}
 return{maybe,begin,offer,firstName};
})();
function renderHome(){const m=summary();const fn=firstName(SESSION&&SESSION.name);$('hgreet').innerHTML=(m.n?'Welcome back':'Welcome to the lab')+(fn?', <span dir="auto" style="white-space:nowrap">'+esc(fn)+'</span>':'')+'.';$('hsub').textContent=m.n?'Pick up where you left off.':'Start with guided practice: the first voices are ones the experts agreed on closely.';renderAssign();$('hstats').innerHTML=statsHtml(m);Tour.maybe()}

/* ================= picking samples ================= */
function nextSample(){
 if(ACTIVE&&ACTIVE.kind==='list'){
  const p=progress(ACTIVE,ME.trials);const left=(ACTIVE.sample_ids||[]).filter(id=>BY[id]&&!p.ids.has(id));
  if(!left.length){const t=ACTIVE.title;ACTIVE=null;cur=null;location.hash='home';route();setSync('“'+t+'” complete ✓');setTimeout(()=>setSync(''),4000);return}
  startRate(BY[left[0]],{mode:'list'});return;
 }
 if(ACTIVE&&progress(ACTIVE,ME.trials).done&&!ACTIVE._toldDone){ACTIVE._toldDone=1;setSync('“'+ACTIVE.title+'” complete ✓ · you can keep practising');setTimeout(()=>setSync(''),5000)}
 nextGuided();
}
function nextGuided(){
 const firsts=ME.trials.filter(t=>!t.retest&&BY[t.sid]);const rated=new Set(ME.trials.map(t=>t.sid));
 if(firsts.length>=6&&ME.trials.length%7===6){
  const done=new Set(ME.trials.filter(t=>t.retest).map(t=>t.sid));
  const cand=firsts.slice(0,-4).filter(t=>!done.has(t.sid)&&!hiddenSid(t.sid));
  if(cand.length){startRate(BY[cand[Math.floor(Math.random()*cand.length)].sid],{mode:'guided',retest:true});return}
 }
 let tier=1;const rec=firsts.filter(t=>t.cv&&t.cv.sev!=null);
 for(const lv of[1,2]){const at=rec.filter(t=>BY[t.sid].diff===lv).slice(-6);if(at.length>=5&&at.filter(t=>Math.abs(t.cv.sev-BY[t.sid].m.sev)<=10).length>=3)tier=lv+1}
 const okS=S.filter(s=>!hiddenSid(s.id));let pool=okS.filter(s=>!rated.has(s.id)&&s.diff===tier);
 if(!pool.length)pool=okS.filter(s=>!rated.has(s.id));
 if(!pool.length)pool=okS;
 const rb=rec.slice(-3).map(t=>Math.min(3,Math.floor(BY[t.sid].m.sev/25)));
 const fresh=pool.filter(s=>!rb.includes(Math.min(3,Math.floor(s.m.sev/25))));
 const p=fresh.length?fresh:pool;
 startRate(p[Math.floor(Math.random()*p.length)],{mode:'guided',tier});
}

/* ================= rating ================= */
function buildForms(){
 $('cvf').innerHTML=CV.map(([k,n])=>`<div class="vas"><div class="lab"><label for="cv-${k}" style="color:var(--ink);font-size:15px;margin:0">${n}</label><span id="cvv-${k}" class="unset">not rated</span></div><p class="def">${DEF[k]}</p><input type="range" id="cv-${k}" min="0" max="100" step="1" value="0" data-k="${k}"><div class="vticks"><span>0 normal</span><span>100 extreme</span></div></div>`).join('');
 $('grf').innerHTML=GR.map(([k,n])=>`<div class="gr"><b>${k} · ${n}</b><div class="seg" role="radiogroup" aria-label="${n}">${[0,1,2,3].map(v=>`<button type="button" data-g="${k}" data-v="${v}" role="radio" aria-checked="false">${v}</button>`).join('')}</div><p class="def">${gdef(k)}</p></div>`).join('');
}
buildForms();
{const on=LS.get('vlab:defs',true);$('defs').checked=on;document.querySelector('.forms').classList.toggle('nodefs',!on);$('defs').addEventListener('change',e=>{LS.set('vlab:defs',e.target.checked);document.querySelector('.forms').classList.toggle('nodefs',!e.target.checked)})}
$('cvf').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k||!cur)return;cur.cv[k]=+e.target.value;const sp=$('cvv-'+k);sp.textContent=e.target.value;sp.classList.remove('unset');checkReady()});
$('grf').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b||!cur)return;cur.gr[b.dataset.g]=+b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-checked',x===b)});checkReady()});
$('scales').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;scale=b.dataset.s;LS.set('vlab:scale',scale);applyScale();checkReady()});
function applyScale(){$('scales').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.s===scale));$('cvbox').classList.toggle('hide',scale==='gr');$('grbox').classList.toggle('hide',scale==='cv')}
function checkReady(){
 if(!cur)return;const okCv=scale==='gr'||cur.cv.sev!=null,okGr=scale==='cv'||cur.gr.G!=null;
 $('rsub').disabled=!(plays>0&&okCv&&okGr);
 $('rhint').textContent=plays===0?'Listen at least once, then rate.':!okCv?'Rate overall severity at least.':!okGr?'Give at least a Grade (G).':'Ready when you are.';
}
function startRate(s,o){
 cur={sid:s.id,cv:{},gr:{},mode:o.mode,retest:!!o.retest,tier:o.tier,done:false,t0:Date.now()};
 plays=0;$('rplays').textContent='Plays: 0';
 const hidden=cur.mode!=='library';
 $('rtitle').textContent=hidden?(cur.mode==='list'?'Assigned sample':'Guided sample'):s.id;
 let tag=cur.mode==='library'?'Library':cur.mode==='list'?'Identity hidden':'Level '+(o.tier||'·')+' · identity hidden';
 if(ACTIVE){const p=progress(ACTIVE,ME.trials);tag=ACTIVE.title+' · '+p.on+'/'+p.need+(testHides(ACTIVE)?' · test: answers open after '+fmtDue(ACTIVE.due_at):'')}
 $('rmode').textContent=tag;
 buildForms();applyScale();
 const a=$('aud');a.pause();a.src=s.audio;a.load();PEAKS=null;drawPlayer();checkReady();peaks(s);
 if(location.hash!=='#practice')location.hash='practice';else show('rate');
}
const aud=$('aud');
$('pbtn').addEventListener('click',()=>{if(aud.paused)aud.play().catch(()=>{});else aud.pause()});
aud.addEventListener('play',()=>{$('pbtn').textContent='❚❚';$('pbtn').setAttribute('aria-label','Pause');if(cur&&!cur.done){plays++;$('rplays').textContent='Plays: '+plays;checkReady()}});
aud.addEventListener('pause',()=>{$('pbtn').textContent='▶';$('pbtn').setAttribute('aria-label','Play')});
aud.addEventListener('timeupdate',drawPlayer);aud.addEventListener('loadedmetadata',drawPlayer);
$('pcan').addEventListener('click',e=>{if(!aud.duration)return;const r=e.target.getBoundingClientRect();aud.currentTime=(e.clientX-r.left)/r.width*aud.duration});
const fmt=t=>isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00';
let PEAKS=null;
function drawPlayer(){
 const c=$('pcan'),w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=w*devicePixelRatio;c.height=h*devicePixelRatio;const g=c.getContext('2d');g.scale(devicePixelRatio,devicePixelRatio);
 const p=aud.duration?aud.currentTime/aud.duration:0,n=Math.floor(w/4);
 for(let i=0;i<n;i++){const v=PEAKS&&cur&&PEAKS.id===cur.sid?PEAKS.v[Math.floor(i/n*PEAKS.v.length)]:.25+.2*Math.abs(Math.sin(i*.7));const bh=Math.max(2,v*h*.92);g.fillStyle=i/n<p?'#d03f2b':'rgba(255,255,255,.35)';g.fillRect(i*4,(h-bh)/2,2.4,bh)}
 $('ptime').textContent=fmt(aud.currentTime)+' / '+fmt(aud.duration);
}
new ResizeObserver(drawPlayer).observe($('pcan'));
let AC=null;const BUF={};
async function decode(s){if(BUF[s.id])return BUF[s.id];AC=AC||new(window.AudioContext||window.webkitAudioContext)();const ab=await(await fetch(s.audio)).arrayBuffer();const b=await AC.decodeAudioData(ab);BUF[s.id]=b;return b}
async function peaks(s){try{const b=await decode(s),d=b.getChannelData(0),n=200,st=Math.floor(d.length/n),v=[];let mx=0;for(let i=0;i<n;i++){let m=0;for(let j=i*st;j<(i+1)*st;j+=8)m=Math.max(m,Math.abs(d[j]));v.push(m);mx=Math.max(mx,m)}PEAKS={id:s.id,v:v.map(x=>x/(mx||1))};drawPlayer()}catch(e){}}

$('rsub').addEventListener('click',()=>{
 if(!cur||$('rsub').disabled)return;
 const t={sid:cur.sid,t:Date.now(),mode:cur.mode,retest:cur.retest,plays,scale,sec:Math.round((Date.now()-cur.t0)/1000),pending:true};
 if(scale!=='gr'){t.cv={};for(const[k]of CV)if(cur.cv[k]!=null)t.cv[k]=cur.cv[k]}
 if(scale!=='cv'){t.gr={};for(const[k]of GR)if(cur.gr[k]!=null)t.gr[k]=cur.gr[k]}
 ME.trials.push(t);const q=LS.get(obKey(),[]);const{pending,...clean}=t;q.push(clean);LS.set(obKey(),q);flush();
 cur.done=true;cur.trial=t;
 if(cur.mode==='list'&&testHides(ACTIVE)){const due=fmtDue(ACTIVE.due_at);cur=null;setSync('Saved ✓ · the expert answers open after '+due);setTimeout(()=>setSync(''),4000);nextSample();return}
 show('reveal');renderReveal();
});

/* ================= reveal ================= */
const cat=m=>m<.6?'normal':m<1.6?'mild':m<2.6?'moderate':'severe';
function renderReveal(){
 const s=BY[cur.sid],t=cur.trial;
 $('vtitle').textContent=(cur.retest?'Hidden re-rating: ':'')+'Sample '+s.id;
 $('vnext').textContent=cur.mode==='review'?(REVIEW&&REVIEW.length?'Next answer ('+REVIEW.length+' left)':'Done'):ACTIVE&&ACTIVE.kind==='list'?'Next assigned sample':'Next sample';
 let big='';
 if(t.cv){const ks=CV.map(c=>c[0]).filter(k=>t.cv[k]!=null);const w=ks.filter(k=>Math.abs(t.cv[k]-s.m[k])<=10).length;const d=t.cv.sev-s.m.sev;
  big=`<div class="n">${w} of ${ks.length}</div><p>CAPE-V dimensions within 10 points of the expert mean.</p><p>Overall severity: you said <b>${t.cv.sev}</b>, the experts averaged <b>${Math.round(s.m.sev)}</b> (their ratings ran ${Math.round(s.lo.sev)}–${Math.round(s.hi.sev)}). ${Math.abs(d)<=10?'That is adequate agreement.':d>0?'You heard it as more severe than they did.':'You heard it as milder than they did.'}</p>`}
 else{const g=t.gr.G,m=s.m.G;big=`<div class="n">G${g}</div><p>Experts averaged G${r1(m)} (${cat(m)}). ${Math.abs(g-m)<=.5?'You are in line with them.':g>m?'You graded it more severe.':'You graded it milder.'}</p>`}
 if(cur.retest){const first=ME.trials.find(x=>x.sid===s.id&&!x.retest&&x!==t);if(first&&first.cv&&t.cv&&first.cv.sev!=null&&t.cv.sev!=null){const dd=Math.abs(first.cv.sev-t.cv.sev);big+=`<p>You rated this same voice before and gave severity <b>${first.cv.sev}</b>. Difference now: <b>${dd}</b> points. Experts re-rating their own samples differed by ${r1(EXPRT)} points on average.</p>`}}
 $('vbig').innerHTML=big;
 const dx=s.dx?esc(s.dx):'<span class="mut">Not given</span>';
 $('vpt').innerHTML=`<dt>Sex</dt><dd>${s.sex==='F'?'Female':s.sex==='M'?'Male':'–'}</dd><dt>Age</dt><dd>${s.age??'–'}</dd><dt>Group</dt><dd>${esc(s.cat)}</dd><dt>Diagnosis</dt><dd>${dx}</dd><dt>Expert spread</dt><dd>SD ${s.sd} on severity · ${'●'.repeat(s.diff)}</dd><dt>Raters</dt><dd>${new Set(s.r.sev.map(x=>x[0])).size} clinicians, each rated twice</dd>`;
 $('vcv').classList.toggle('hide',!t.cv);
 if(t.cv)$('vcvrows').innerHTML=CV.map(([k,n])=>{
  const m=s.m[k],y=t.cv[k];const dots=s.r[k].map(([r,tm,v])=>`<span class="dot${tm===2?' t2':''}" style="left:${v}%" title="Rater ${r}, rating ${tm}: ${v}"></span>`).join('');
  const lo=Math.max(0,m-10),hi=Math.min(100,m+10);
  const me=y!=null?`<span class="meL" style="left:${y}%"></span><span class="me" style="left:${y}%"></span>`:'';
  const df=y==null?'<span class="mut">not rated</span>':`<b style="color:${Math.abs(y-m)<=10?'var(--ok)':'var(--you)'}">${y-m>0?'+':''}${Math.round(y-m)}</b> vs mean ${Math.round(m)}`;
  return `<div class="srow"><span class="nm">${n}</span><div class="track"><span class="ax"></span><span class="band" style="left:${lo}%;width:${hi-lo}%"></span>${dots}<span class="mean" style="left:${m}%"></span>${me}</div><span class="df">${df}</span></div>`}).join('');
 $('vgr').classList.toggle('hide',!t.gr);
 if(t.gr){const tot=s.r.G.length;$('vgrt').innerHTML='<thead><tr><th></th><th>0</th><th>1</th><th>2</th><th>3</th><th>Mean</th><th>You</th></tr></thead><tbody>'+GR.map(([k,n])=>{const c=[0,0,0,0];for(const x of s.r[k])c[Math.round(x[2])]++;const y=t.gr[k];return `<tr><td>${k} · ${n}</td>${c.map((v,i)=>`<td><span class="cnt" style="--a:${Math.round(v/tot*70)};${y===i?'outline:2px solid var(--you)':''}">${v}</span></td>`).join('')}<td>${r1(s.m[k])}</td><td class="you">${y??'–'}</td></tr>`}).join('')+'</tbody>'}
 $('vnote').innerHTML=teach(s,t);
 drawSpec(s);
}
function teach(s,t){
 const out=[];
 if(s.sd>=13)out.push(`<b>Experts disagreed on this one</b> (severity SD ${s.sd}). Look at the spread of blue dots: even experienced clinicians were up to ${Math.round(s.hi.sev-s.lo.sev)} points apart. Aim to land inside the cloud, not on one exact number.`);
 const rt=s.r.sev.filter(x=>x[1]===1).map(a=>{const b=s.r.sev.find(x=>x[0]===a[0]&&x[1]===2);return b?Math.abs(a[2]-b[2]):null}).filter(x=>x!=null);
 if(rt.length&&Math.max(...rt)>=15)out.push(`At least one expert changed their own severity rating by ${Math.round(Math.max(...rt))} points between the two sessions. Filled and hollow dots of the same rater show this.`);
 if(t.cv){const big=CV.map(([k,n])=>[n,t.cv[k]==null?0:t.cv[k]-s.m[k]]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0];if(Math.abs(big[1])>15)out.push(`Your largest gap was on <b>${big[0]}</b> (${big[1]>0?'+':''}${Math.round(big[1])}). Replay and listen for that quality alone.`)}
 if(t.cv&&t.gr&&t.cv.sev!=null&&t.gr.G!=null){const exp=t.cv.sev<20?0:t.cv.sev<45?1:t.cv.sev<70?2:3;if(Math.abs(exp-t.gr.G)>=2)out.push(`Your CAPE-V severity (${t.cv.sev}) and GRBAS grade (G${t.gr.G}) tell different stories. The two scales measure the same overall impression; check that your mental mapping between them is consistent.`)}
 if(!out.length)out.push('Good listening. Before moving on, replay once and check that what you hear matches the dimension you rated highest.');
 return out.map(x=>`<p style="margin:.3em 0">${x}</p>`).join('');
}
$('vreplay').addEventListener('click',()=>{aud.currentTime=0;aud.play().catch(()=>{})});
$('vnext').addEventListener('click',()=>{aud.pause();const m=cur&&cur.mode;cur=null;if(m==='review'){nextReview();return}if(m==='library')location.hash='library';else nextSample()});
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){const ur=re[i+j],ui=im[i+j],vr=re[i+j+len/2]*cr-im[i+j+len/2]*ci,vi=re[i+j+len/2]*ci+im[i+j+len/2]*cr;re[i+j]=ur+vr;im[i+j]=ui+vi;re[i+j+len/2]=ur-vr;im[i+j+len/2]=ui-vi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
async function drawSpec(s){
 const c=$('spec');if(!c.clientWidth)return;specLoading(c);
 let b;try{b=await decode(s)}catch(e){return}
 if(!cur||cur.sid!==s.id)return;
 paintSpec(c,b.getChannelData(0),b.sampleRate);
}
function specLoading(c){const w=c.clientWidth,h=c.clientHeight;c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#0b0a10';g.fillRect(0,0,w,h);g.fillStyle='#bbb';g.font='13px Inter';g.fillText('Loading…',12,22)}
function paintSpec(c,d,sr,off=0){
 const w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=w;c.height=h;const g=c.getContext('2d');
 const N=1024,bins=Math.floor(8000/sr*N),cols=w,hop=Math.max(1,Math.floor((d.length-N)/cols)),dur=d.length/sr;
 const img=g.createImageData(cols,h),win=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));
 const mags=[];let mx=-1e9;
 for(let x=0;x<cols;x++){const re=new Float32Array(N),im=new Float32Array(N),o=x*hop;for(let i=0;i<N;i++)re[i]=(d[o+i]||0)*win[i];fft(re,im);const col=new Float32Array(bins);for(let k=0;k<bins;k++){col[k]=10*Math.log10(re[k]*re[k]+im[k]*im[k]+1e-12);if(col[k]>mx)mx=col[k]}mags.push(col)}
 for(let x=0;x<cols;x++)for(let y=0;y<h;y++){const k=Math.floor((h-1-y)/h*bins),v=Math.max(0,Math.min(1,(mags[x][k]-mx+70)/70)),p=(y*cols+x)*4;img.data[p]=Math.round(255*Math.min(1,v*1.5));img.data[p+1]=Math.round(255*Math.max(0,v*1.6-.6));img.data[p+2]=Math.round(255*(v<.35?v*1.4:Math.max(0,.49-(v-.35)*1.2)));img.data[p+3]=255}
 g.putImageData(img,0,0);g.fillStyle='rgba(255,255,255,.75)';g.font='12px "Hanken Grotesk"';for(const f of[2000,4000,6000])g.fillText(f/1000+' kHz',6,h-f/8000*h+4);const stp=dur>30?10:dur>12?5:dur>4?1:dur>2?.5:dur>.8?.2:.1;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,0,w,18);g.fillStyle='rgba(255,255,255,.85)';g.textAlign='center';for(let T=Math.ceil((off+1e-6)/stp)*stp;T<off+dur-stp/3;T+=stp){const x=(T-off)/dur*w;if(x<14)continue;g.fillRect(x,0,1,4);g.fillText((Math.round(T*100)/100)+' s',x,13)}g.textAlign='start';
}

/* ================= my voice: record on this device, analyse, save measurements ================= */
const Voice=(()=>{
 const st={A:null,B:null};let rec=null;
 const fmtS=x=>x==null?'–':(Math.round(x*10)/10)+' s';
 const NOTES=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
 const note=f=>{const m=Math.round(69+12*Math.log2(f/440));return NOTES[(m%12+12)%12]+(Math.floor(m/12)-1)};
 /* F0 track: FFT autocorrelation, 40 ms frames, 10 ms hop, 60–600 Hz */
 function analyse(d,sr){
  const N=2048,L=Math.round(.04*sr),hop=Math.round(.01*sr),minLag=Math.floor(sr/600),maxLag=Math.min(Math.ceil(sr/60),L-1);
  let peak=0;for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>peak)peak=a}
  const rmsAll=[];for(let o=0;o+L<=d.length;o+=hop){let e=0;for(let i=0;i<L;i++)e+=d[o+i]*d[o+i];rmsAll.push(Math.sqrt(e/L))}
  const loud=rmsAll.slice().sort((a,b)=>b-a)[Math.floor(rmsAll.length*.1)]||0,thr=loud*.08;
  const win=new Float32Array(L).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/(L-1)));
  const wre=new Float32Array(N),wim=new Float32Array(N);for(let i=0;i<L;i++)wre[i]=win[i];fft(wre,wim);for(let k=0;k<N;k++){wre[k]=wre[k]*wre[k]+wim[k]*wim[k];wim[k]=0}
  fft(wre,wim);const wac=Array.from(wre,(v,i)=>v/wre[0]);
  const f0=[];let j=0;
  for(let o=0;o+L<=d.length;o+=hop,j++){
   if(rmsAll[j]<thr){f0.push(0);continue}
   const re=new Float32Array(N),im=new Float32Array(N);let m=0;for(let i=0;i<L;i++)m+=d[o+i];m/=L;for(let i=0;i<L;i++)re[i]=(d[o+i]-m)*win[i];
   fft(re,im);for(let k=0;k<N;k++){re[k]=re[k]*re[k]+im[k]*im[k];im[k]=0}fft(re,im);
   const r0=re[0]||1,pk=[];let best=0,bl=0;for(let l=minLag;l<=maxLag;l++){if(re[l]>=re[l-1]&&re[l]>=re[l+1]){const v=re[l]/r0/(wac[l]||1);pk.push([l,v]);if(v>best)best=v}}
   for(const[l,v]of pk)if(v>=best*.85){bl=l;break}
   if(best<.3||!bl){f0.push(0);continue}
   const a=re[bl-1],b=re[bl],c=re[bl+1],sh=(a-c)/(2*(a-2*b+c))||0;f0.push(sr/(bl+sh));
  }
  /* clean octave jumps against the median */
  const v=f0.filter(x=>x>0).sort((a,b)=>a-b);if(!v.length)return{dur:d.length/sr,voiced:0,peak};
  const med=v[Math.floor(v.length/2)];const ok=f0.map(x=>x>0&&x>med/1.8&&x<med*1.8?x:0);const vv=ok.filter(x=>x>0);
  /* longest continuous voiced stretch (gaps under 100 ms allowed) */
  let run=0,best=0,gap=0,rs=0,bs=0,be=0;ok.forEach((x,i)=>{if(x>0){if(run===0)rs=i;run+=1+gap;gap=0;if(run>best){best=run;bs=rs;be=i}}else if(run>0&&gap<10)gap++;else{run=0;gap=0}});
  const cut=Math.floor((be-bs)*.1),core=ok.slice(bs+cut,be-cut+1).filter(x=>x>0),use=core.length>=20?core:vv;
  const st12=use.map(x=>12*Math.log2(x/med)),mu=st12.reduce((a,b)=>a+b,0)/st12.length,sd=Math.sqrt(st12.reduce((a,b)=>a+(b-mu)**2,0)/st12.length);
  const q=p=>vv.slice().sort((a,b)=>a-b)[Math.floor(p*(vv.length-1))];
  return{dur:d.length/sr,voiced:vv.length*.01,longest:best*.01,f0:vv.reduce((a,b)=>a+b,0)/vv.length,f0lo:q(.05),f0hi:q(.95),sdST:sd,peak};
 }
 function encodeWav(d,sr){const b=new ArrayBuffer(44+d.length*2),v=new DataView(b);const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+d.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,d.length*2,true);for(let i=0;i<d.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,d[i]))*32767,true);return new Blob([b],{type:'audio/wav'})}
 async function start(k){
  const btn=$('vr-'+k);if(rec){if(rec.k===k)stop();return}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}})}
  catch(e){$('vmsg').textContent=e&&e.name==='NotAllowedError'?'The browser blocked the microphone. Allow microphone access for this site (the icon in the address bar), then try again.':'No microphone was found. Connect one, or use a phone or laptop with a built-in microphone.';return}
  AC=AC||new(window.AudioContext||window.webkitAudioContext)();await AC.resume();
  const src=AC.createMediaStreamSource(stream),proc=AC.createScriptProcessor(4096,1,1),mute=AC.createGain();mute.gain.value=0;
  const chunks=[];proc.onaudioprocess=e=>{chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));const t=chunks.length*4096/AC.sampleRate;$('vt-'+k).textContent=t.toFixed(1)+' s';let m=0;const x=e.inputBuffer.getChannelData(0);for(let i=0;i<x.length;i+=16)m=Math.max(m,Math.abs(x[i]));$('vl-'+k).style.width=Math.min(100,m*140)+'%';if(t>=(k==='A'?30:60))stop()};
  src.connect(proc);proc.connect(mute);mute.connect(AC.destination);
  rec={k,stream,src,proc,mute,chunks,sr:AC.sampleRate};btn.textContent='■ Stop';btn.classList.add('on');$('vmsg').textContent='';
  document.querySelectorAll('.vrec').forEach(b=>{if(b!==btn)b.disabled=true});
 }
 function stop(){
  if(!rec)return;const{k,stream,src,proc,mute,chunks,sr}=rec;rec=null;
  try{proc.disconnect();src.disconnect();mute.disconnect()}catch(e){}stream.getTracks().forEach(t=>t.stop());
  document.querySelectorAll('.vrec').forEach(b=>{b.disabled=false});const btn=$('vr-'+k);btn.textContent='● Record again';btn.classList.remove('on');$('vl-'+k).style.width='0';
  const n=chunks.reduce((a,c)=>a+c.length,0),d=new Float32Array(n);let o=0;for(const c of chunks){d.set(c,o);o+=c.length}
  if(n<sr*.5){$('vmsg').textContent='That was too short. Press Record, speak, then press Stop.';return}
  const m=analyse(d,sr),url=URL.createObjectURL(encodeWav(d,sr));
  if(st[k]&&st[k].url)URL.revokeObjectURL(st[k].url);st[k]={d,sr,m,url};
  show(k);check();
 }
 function show(k){
  const x=st[k],box=$('vres-'+k);box.classList.remove('hide');
  $('vp-'+k).src=x.url;$('vd-'+k).href=x.url;$('vd-'+k).download='my-voice-'+(k==='A'?'vowel':'speech')+'.wav';
  paintSpec($('vs-'+k),x.d,x.sr);
  const m=x.m,warn=m.peak>.98?'Your recording clipped (too loud). Move a little further from the microphone and record again.':m.peak<.03?'Your recording is very quiet. Move closer to the microphone and record again.':!m.f0?'No clear voicing was found. Record again in a quiet room.':'';
  const rows=k==='A'?[['Recording length',fmtS(m.dur)],['Longest continuous voicing',fmtS(m.longest),'For a full breath this is the maximum phonation time.'],['Average pitch (mean F0)',m.f0?Math.round(m.f0)+' Hz · '+note(m.f0):'–'],['Pitch steadiness (F0 SD)',m.f0?m.sdST.toFixed(2)+' semitones':'–','Lower means a steadier vowel.']]
   :[['Recording length',fmtS(m.dur)],['Time with voicing',fmtS(m.voiced)],['Average pitch (mean F0)',m.f0?Math.round(m.f0)+' Hz · '+note(m.f0):'–'],['Pitch range (5th–95th percentile)',m.f0?Math.round(m.f0lo)+'–'+Math.round(m.f0hi)+' Hz':'–'],['Pitch variability (F0 SD)',m.f0?m.sdST.toFixed(1)+' semitones':'–','In speech, some variation is normal: very low values sound monotone.']];
  $('vm-'+k).innerHTML=(warn?`<p class="vwarn">${warn}</p>`:'')+'<dl>'+rows.map(([a,b,c])=>`<dt>${a}</dt><dd><b>${b}</b>${c?`<span>${c}</span>`:''}</dd>`).join('')+'</dl>';
 }
 function forms(){
  $('mycv').innerHTML=CV.map(([k,n])=>`<div class="vas"><div class="lab"><label for="vcv-${k}" style="color:var(--ink);font-size:15px;margin:0">${n}</label><span id="vcvv-${k}" class="unset">not rated</span></div><input type="range" id="vcv-${k}" min="0" max="100" value="0" data-vk="${k}"><div class="vticks"><span>0 normal</span><span>100 extreme</span></div></div>`).join('');
  $('mygr').innerHTML=GR.map(([k,n])=>`<div class="gr"><b>${k} · ${n}</b><div class="seg">${[0,1,2,3].map(v=>`<button type="button" data-vg="${k}" data-v="${v}">${v}</button>`).join('')}</div></div>`).join('');
 }
 const self={cv:{},gr:{}};
 function check(){const ok=st.A&&st.A.m.f0&&self.cv.sev!=null&&self.gr.G!=null,left=MAXREC-ME.recs.length;$('vsave').disabled=!ok||left<=0;$('vsavehint').textContent=left<=0?'You have used all your saves. You can still record and listen as often as you like.':!st.A?'Record the vowel first.':!st.A.m.f0?'Record the vowel again: no clear voicing was found.':self.cv.sev==null||self.gr.G==null?'Rate at least overall severity and Grade.':`This uses ${left===1?'your last save':'1 of your '+left+' remaining saves'}.`}
 function renderList(){
  $('vcount').textContent=`${ME.recs.length} of ${MAXREC} saved`;
  $('vlist').innerHTML=ME.recs.length?'<table class="hist"><thead><tr><th>Saved</th><th>Vowel: mean F0</th><th>Longest voicing</th><th>Your severity</th><th>Your G</th></tr></thead><tbody>'+ME.recs.slice().reverse().map(r=>{const m=(r.m||{}).A||{};return `<tr><td>${esc(new Date(r.created_at).toLocaleString('en-GB'))}</td><td>${m.f0?Math.round(m.f0)+' Hz':'–'}</td><td>${fmtS(m.longest)}</td><td>${r.self_cv&&r.self_cv.sev!=null?esc(r.self_cv.sev):'–'}</td><td>${r.self_gr&&r.self_gr.G!=null?esc(r.self_gr.G):'–'}</td></tr>`}).join('')+'</tbody></table>':'<p class="small mut">Nothing saved yet.</p>';
 }
 function enter(){forms();self.cv={};self.gr={};renderList();check();if(st.A)show('A');if(st.B)show('B')}
 $('vr-A').addEventListener('click',()=>start('A'));$('vr-B').addEventListener('click',()=>start('B'));
 $('mycv').addEventListener('input',e=>{const k=e.target.dataset.vk;if(!k)return;self.cv[k]=+e.target.value;$('vcvv-'+k).textContent=e.target.value;$('vcvv-'+k).classList.remove('unset');check()});
 $('mygr').addEventListener('click',e=>{const b=e.target.closest('[data-vg]');if(!b)return;self.gr[b.dataset.vg]=+b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));check()});
 $('vsave').addEventListener('click',async()=>{
  const r2=x=>x==null?null:Math.round(x*100)/100,pick=m=>m?{dur:r2(m.dur),voiced:r2(m.voiced),longest:r2(m.longest),f0:r2(m.f0),f0lo:r2(m.f0lo),f0hi:r2(m.f0hi),sdST:r2(m.sdST)}:null;
  const p={m:{A:pick(st.A&&st.A.m),B:pick(st.B&&st.B.m),sr:st.A.sr},self_cv:self.cv,self_gr:self.gr};
  $('vsave').disabled=true;
  try{const r=await API.saveRec(SESSION.token,p);if(r.error==='limit'){$('vmsg').textContent='You have already used all '+r.max+' saves.';return}
   ME.recs.push({...p,created_at:r.created_at});renderList();check();$('vmsg').textContent='Saved. Your instructor can see that you recorded, your measurements and your self-rating; the audio stays on this device.';$('vmsg').classList.add('okmsg')}
  catch(e){$('vmsg').textContent=e.status===0?MSG.network:'Could not save: '+e.message;check()}
 });
 return{enter,stopIfRecording:()=>{if(rec)stop()}};
})();
let MAXREC=2;

/* ================= rating guide ================= */
function renderGuide(){
 $('gcv').innerHTML=CV.map(([k,n])=>`<div class="gd"><h3>${n}</h3><p>${DEF[k]}</p></div>`).join('');
 $('ggr').innerHTML=GR.map(([k,n])=>`<div class="gd"><h3><span class="gl">${k}</span>${n}</h3><p>${gdef(k)}</p></div>`).join('');
}
/* ================= library ================= */
['fq','fd','fs','fc'].forEach(i=>$(i).addEventListener('input',renderLib));
function renderLib(){
 const q=$('fq').value.trim().toUpperCase(),d=$('fd').value,st=$('fs').value,showc=$('fc').value==='1';
 const done=new Set(ME.trials.map(t=>t.sid));
 const L=S.filter(s=>!hiddenSid(s.id)&&(!q||s.id.includes(q))&&(!d||s.diff==d)&&(!st||(st==='done')===done.has(s.id)));
 $('lcount').textContent=L.length+' samples';
 $('lgrid').innerHTML=L.map(s=>{const k=done.has(s.id);const info=k||showc?`${s.sex==='F'?'Female':s.sex==='M'?'Male':''}${s.age?', '+s.age:''} · ${esc(s.cat)}`:'Clinical info hidden';return `<button class="smp${k?' done':''}" data-sid="${esc(s.id)}"><b>${esc(s.id)}</b><span class="dots">${'●'.repeat(s.diff)}</span><span>${info}</span>${k?'<span>✓ rated</span>':''}</button>`}).join('');
}
$('lgrid').addEventListener('click',e=>{const b=e.target.closest('[data-sid]');if(b){ACTIVE=null;startRate(BY[b.dataset.sid],{mode:'library'})}});

/* ================= profile ================= */
function renderProfile(){
 $('pstats').innerHTML=statsHtml(summary());
 const F=ME.trials.filter(t=>!t.retest&&t.cv&&BY[t.sid]&&!hiddenSid(t.sid));
 $('pbias').innerHTML=CV.map(([k,n])=>{const d=F.filter(t=>t.cv[k]!=null).map(t=>t.cv[k]-BY[t.sid].m[k]);if(!d.length)return `<div class="brow"><span>${n}</span><div class="bt"><span class="z"></span></div><span class="v mut">no data</span></div>`;const b=mean(d),w=Math.min(50,Math.abs(b)/40*50);return `<div class="brow"><span>${n}</span><div class="bt"><span class="z"></span><span class="b${b<0?' neg':''}" style="${b<0?'right:50%':'left:50%'};width:${w}%"></span></div><span class="v">${b>0?'+':''}${r1(b)} <span class="mut small">n=${d.length}</span></span></div>`}).join('');
 drawTrend(F.filter(t=>t.cv.sev!=null).map(t=>Math.abs(t.cv.sev-BY[t.sid].m.sev)));
 const R=ME.trials.filter(t=>t.retest&&t.cv&&t.cv.sev!=null).map(t=>{const f=ME.trials.find(x=>x.sid===t.sid&&!x.retest&&x.cv&&x.cv.sev!=null);return f?Math.abs(f.cv.sev-t.cv.sev):null}).filter(x=>x!=null);
 $('pretest').innerHTML=R.length?`<b>Your consistency:</b> on ${R.length} hidden re-rating${R.length>1?'s':''}, your severity changed by ${r1(mean(R))} points on average. The PVQD experts changed by ${r1(EXPRT)} points when they re-rated their own samples.`:`<b>Consistency:</b> during guided practice some voices come back later without warning. Your re-rating consistency will appear here after the first one.`;
 const H=[...ME.trials].filter(t=>BY[t.sid]).reverse().slice(0,60);
 $('phist').innerHTML='<thead><tr><th>When</th><th>Sample</th><th>Type</th><th>Severity: you / experts</th><th>G: you / experts</th></tr></thead><tbody>'+H.map(t=>{const s=BY[t.sid];if(hiddenSid(t.sid))return `<tr><td>${esc(new Date(t.t).toLocaleString('en-GB'))}${t.pending?' · saving':''}</td><td>Test sample</td><td>Assigned (test)</td><td colspan="2" class="mut">Expert answers open after ${esc(hiddenUntil(t.sid))}</td></tr>`;return `<tr><td>${esc(new Date(t.t).toLocaleString('en-GB'))}${t.pending?' · saving':''}</td><td>${esc(t.sid)}</td><td>${t.retest?'Re-rating':t.mode==='guided'?'Guided':t.mode==='list'?'Assigned':'Library'}</td><td>${t.cv&&t.cv.sev!=null?t.cv.sev+' / '+Math.round(s.m.sev):'–'}</td><td>${t.gr&&t.gr.G!=null?t.gr.G+' / '+r1(s.m.G):'–'}</td></tr>`}).join('')+'</tbody>';
}
addEventListener('themechange',()=>{if($('trend').clientWidth)renderProfile()});
function drawTrend(d){
 const c=$('trend'),w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=w*devicePixelRatio;c.height=h*devicePixelRatio;const g=c.getContext('2d');g.scale(devicePixelRatio,devicePixelRatio);
 g.font='12px "Hanken Grotesk"';g.fillStyle=getComputedStyle(document.body).color;
 if(d.length<5){g.globalAlpha=.6;g.fillText('Rate at least 5 samples to see a trend.',8,h/2);return}
 const ma=d.map((_,i)=>i<4?null:mean(d.slice(i-4,i+1))).filter(x=>x!=null);const top=Math.max(30,...ma);
 const X=i=>34+i/(Math.max(1,ma.length-1))*(w-44),Y=v=>10+(1-v/top)*(h-30);
 g.strokeStyle='rgba(127,127,127,.35)';g.beginPath();g.moveTo(34,Y(10));g.lineTo(w-10,Y(10));g.stroke();g.globalAlpha=.7;g.fillText('10',8,Y(10)+4);g.fillText(Math.round(top),8,Y(top)+8);g.globalAlpha=1;
 g.strokeStyle='#d03f2b';g.lineWidth=2.5;g.beginPath();ma.forEach((v,i)=>i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v)));g.stroke();
 g.globalAlpha=.7;g.fillText('samples →',w-80,h-4);
}

/* ================= instructor ================= */
const Admin=(()=>{
 let tok=SS.get('vlab:admin',null),OV=null,SEC=null,D=null,ROS=null,EDIT=null,started=false;
 const msg=(id,t,ok)=>{const e=$(id);e.textContent=t||'';e.className='imsg'+(t?(ok?' ok':' err'):'')};
 async function arpc(fn,a){
  try{return await rpc(fn,a,tok&&tok.at)}
  catch(e){if(e.status===401&&tok&&tok.rt){try{const r=await call('/auth/v1/token?grant_type=refresh_token',{refresh_token:tok.rt});tok={...tok,at:r.access_token,rt:r.refresh_token};SS.set('vlab:admin',tok);return await rpc(fn,a,tok.at)}catch(_){}}
   if(e.status===401){tok=null;SS.del('vlab:admin');lock()}throw e}
 }
 function lock(){$('ilock').classList.remove('hide');$('ibody').classList.add('hide');$('iout').classList.add('hide');$('iwho').textContent=''}
 async function enter(){
  if(!REMOTE){$('inocfg').classList.remove('hide');return}
  if(!tok){lock();return}
  try{const ok=await arpc('is_instructor',{});if(!ok){msg('ierr','This account is signed in but is not listed as an instructor. Add its e-mail to the instructors table (see the setup guide).');tok=null;SS.del('vlab:admin');lock();return}}
  catch(e){if(e.status!==401)msg('ierr',e.status===0?MSG.network:e.message);lock();return}
  $('ilock').classList.add('hide');$('ibody').classList.remove('hide');$('iout').classList.remove('hide');$('iwho').textContent=tok.email||'';
  if(!started){started=true;setDefaults()}
  if(API_ADMIN.next){const n=API_ADMIN.next;API_ADMIN.next=null;if(location.hash==='#'+n)route();else location.hash=n;return}
  await loadOverview();
 }
 /* true only for a signed-in account that the database lists as an instructor */
 async function isInstructor(){if(!REMOTE||!tok)return false;try{return !!(await arpc('is_instructor',{}))}catch(e){return false}}
 $('iform').addEventListener('submit',async e=>{e.preventDefault();msg('ierr','');const em=$('iemail').value.trim(),pw=$('ipass').value;
  try{const r=await call('/auth/v1/token?grant_type=password',{email:em,password:pw});tok={at:r.access_token,rt:r.refresh_token,email:em};SS.set('vlab:admin',tok);$('ipass').value='';enter()}
  catch(err){msg('ierr',err.status===0?MSG.network:/invalid/i.test(err.message)?'Wrong e-mail or password.':err.message)}});
 $('iout').addEventListener('click',()=>{tok=null;SS.del('vlab:admin');lock()});
 async function loadOverview(keep){
  OV=await arpc('admin_overview',{});
  const sel=$('isec');const prev=keep||SEC||LS.get('vlab:admin:sec',null);
  sel.innerHTML=OV.sections.length?OV.sections.map(s=>`<option value="${esc(s.id)}">${esc(s.name)} · ${s.n_students} students${s.active?'':' · closed'}</option>`).join(''):'<option value="">No sections yet: create one</option>';
  if(prev&&OV.sections.some(s=>s.id===prev))sel.value=prev;
  SEC=sel.value||null;if(!OV.sections.length)$('inewform').classList.remove('hide');
  await loadSection();
 }
 $('isec').addEventListener('change',()=>{SEC=$('isec').value;LS.set('vlab:admin:sec',SEC);loadSection()});
 $('irefresh').addEventListener('click',()=>loadOverview());
 $('inewsec').addEventListener('click',()=>$('inewform').classList.toggle('hide'));
 $('nscancel').addEventListener('click',()=>$('inewform').classList.add('hide'));
 $('nssave').addEventListener('click',async()=>{const n=$('nsname').value.trim(),c=$('nscode').value.trim();if(!n||c.length<4){msg('nsmsg','Give a name and a code of at least 4 characters.');return}
  try{const id=await arpc('admin_save_section',{p_id:null,p_name:n,p_code:c,p_active:true});$('nsname').value=$('nscode').value='';$('inewform').classList.add('hide');LS.set('vlab:admin:sec',id);await loadOverview(id);tab('ros')}
  catch(e){msg('nsmsg',/duplicate|unique/i.test(e.message)?'Another section already uses that code.':e.message)}});
 async function loadSection(){
  D=SEC?await arpc('admin_section_data',{p_section:SEC}):{students:[],trials:[],assignments:[]};
  D.assignments=(D.assignments||[]).map(asgIn);
  D.tr=D.trials.map(r=>({...fromRow(r),no:r.no}));
  renderProg();renderAsgList();renderRoster();renderSettings();fillRef();
  if(typeof MeasureAdmin!=='undefined'){const sc=OV&&OV.sections.find(x=>x.id===SEC);MeasureAdmin.render(D,sc&&sc.name)}
 }
 /* tabs */
 function tab(t){document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));for(const x of['prog','meas','asg','ros','set'])$('t-'+x).classList.toggle('hide',x!==t)}
 document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)tab(b.dataset.t)});
 /* progress */
 /* scope: '' = all activity, an assignment id = only the ratings that count for it, ALLASG = ratings that count for any assignment */
 const ALLASG='__allasg';
 function inScope(aid,t){if(!aid)return true;if(aid===ALLASG)return D.assignments.some(a=>a.kind!=='measure'&&forAsg(a,t));const a=D.assignments.find(x=>x.id===aid);return !!(a&&forAsg(a,t))}
 const gradeOf=gradeFor;
 function rowsFor(aid){
  const a=D.assignments.find(x=>x.id===aid);
  return D.students.map(st=>{
   const ALL=D.tr.filter(t=>t.no===st.no),T=ALL.filter(t=>inScope(aid,t));
   const F=T.filter(t=>!t.retest&&BY[t.sid]),FS=F.filter(t=>t.cv&&t.cv.sev!=null);
   const dist=FS.map(t=>Math.abs(t.cv.sev-BY[t.sid].m.sev)),ac=accOf(F.filter(t=>t.cv||t.gr));
   const RC=(D.recordings||[]).filter(r=>r.no===st.no);
   const last=Math.max(T.length?Math.max(...T.map(t=>t.t)):0,!aid&&RC.length?Math.max(...RC.map(r=>Date.parse(r.created_at))):0)||null;
   const base={recs:RC.length,no:st.no,name:st.name||'',pin:st.pin,n:new Set(T.map(t=>t.sid)).size,w10:dist.length?Math.round(100*dist.filter(x=>x<=10).length/dist.length):null,cv10:ac.cv,gr05:ac.gr,dist:dist.length?r1(mean(dist)):null,plays:T.length?r1(mean(T.map(t=>t.plays||0))):null,mins:Math.round(T.reduce((x,t)=>x+(t.sec||0),0)/60),last};
   if(!a)return{...base,status:T.length?'Active':'Not started',cls:T.length?'c-prog':'c-none'};
   const p=progress(a,ALL,(D.measures||[]).filter(m=>m.no===st.no));
   const st2=p.done?['Complete','c-ok']:p.doneLate?['Complete (late)','c-late']:p.on+p.late>0?['In progress','c-prog']:['Not started','c-none'];
   return{...base,on:p.on,late:p.late,need:p.need,status:st2[0],cls:st2[1],grade:gradeOf(a,ALL)};
  });
 }
 function renderProg(){
  const sel=$('pasg'),prev=sel.value;
  sel.innerHTML='<option value="">All activity (everything each student did)</option>'+D.assignments.map(a=>`<option value="${esc(a.id)}">${esc(a.title)} · due ${esc(fmtShort(a.due_at))}</option>`).join('')+(D.assignments.length>1?`<option value="${ALLASG}">All assignments together</option>`:'');
  if(prev&&(prev===ALLASG||D.assignments.some(a=>a.id===prev)))sel.value=prev;else if(D.assignments.length){const now=Date.now();const up=D.assignments.find(a=>Date.parse(a.due_at)>now)||D.assignments[D.assignments.length-1];sel.value=up.id}
  drawProg();
 }
 $('pasg').addEventListener('change',drawProg);
 const pc=v=>v==null?'–':v+'%';
 function drawProg(){
  const aid=$('pasg').value,R=rowsFor(aid),a=D.assignments.find(x=>x.id===aid),g=a&&a.kind!=='measure';
  const cnt={};for(const r of R)cnt[r.status]=(cnt[r.status]||0)+1;
  const scope=!aid?'Numbers use everything each student has rated.':aid===ALLASG?'Numbers use only the ratings that count for an assignment.':'Numbers use only the ratings that count for this assignment (on time and late).';
  $('psum').innerHTML=Object.entries(cnt).map(([k,v])=>`<span class="chip ${R.find(r=>r.status===k).cls}">${v} · ${esc(k)}</span>`).join('')+(a?`<span class="small mut">Deadline ${esc(fmtDue(a.due_at))} · ${a.kind==='list'?a.sample_ids.length+' assigned samples'+(a.test?' · test mode':''):a.n_required+' samples'+(a.kind==='guided'?' in guided practice':'')}</span>`:'')+`<span class="small mut" style="display:block;width:100%">${scope}${g?' Grade /5: completion 2 (on time) + accuracy 2 (CAPE-V within 10 and GRBAS within 0.5 of the expert mean, together: 70% or more = 2, 50–69 = 1.5, 30–49 = 1, 10–29 = 0.5) + careful listening 1 (each sample played at least twice and at least 30 s: all = 1, 70% or more = 0.5).':''}</span>`;
  $('ptab').innerHTML=`<thead><tr><th>#</th><th>Student no.</th><th>Name</th>${a?'<th>Done</th>':''}${g?'<th>Grade /5</th>':''}<th>Status</th><th>Samples rated</th><th>CAPE-V within 10</th><th>GRBAS within 0.5</th><th>Severity within 10</th><th>Severity distance</th><th>Avg plays</th><th>Minutes</th>${aid?'':'<th>My voice saves</th>'}<th>Last activity</th></tr></thead><tbody>`+
   R.map((r,i)=>`<tr><td>${i+1}</td><td><button type="button" class="linkb" data-stu="${esc(r.no)}" title="See every sample this student rated">${esc(r.no)}</button></td><td dir="auto"><button type="button" class="linkb" data-stu="${esc(r.no)}">${esc(r.name)||'–'}</button></td>${a?`<td><b>${r.on}/${r.need}</b>${r.late?` <span class="small mut">+${r.late} late</span>`:''}</td>`:''}${g?`<td><b>${r.grade.total}</b><br><span class="small mut" style="white-space:nowrap">done ${r.grade.done} · acc ${r.grade.acc} · listen ${r.grade.lis}</span></td>`:''}<td><span class="chip ${r.cls}">${esc(r.status)}</span>${r.pin?'':'<br><span class="small mut">no PIN yet</span>'}</td><td>${r.n}</td><td>${pc(r.cv10)}</td><td>${pc(r.gr05)}</td><td>${pc(r.w10)}</td><td>${r.dist??'–'}</td><td>${r.plays??'–'}</td><td>${r.mins}</td>${aid?'':`<td>${r.recs?r.recs+' / '+(D.max_recordings??2):'–'}</td>`}<td>${r.last?esc(fmtShort(new Date(r.last).toISOString())):'–'}</td></tr>`).join('')+'</tbody>';
  const per={};for(const t of D.tr)if(!t.retest&&t.cv&&t.cv.sev!=null&&BY[t.sid]&&inScope(aid,t))(per[t.sid]=per[t.sid]||[]).push(t.cv.sev-BY[t.sid].m.sev);
  const hard=Object.entries(per).filter(([,v])=>v.length>=2).map(([k,v])=>[k,mean(v),v.length]).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1])).slice(0,10);
  $('phard').innerHTML=hard.length?`<thead><tr><th>Sample</th><th>Section bias</th><th>Students</th><th>Expert mean</th><th>Expert SD</th></tr></thead><tbody>${hard.map(([k,b,n])=>`<tr><td>${esc(k)}</td><td>${b>0?'+':''}${r1(b)}</td><td>${n}</td><td>${Math.round(BY[k].m.sev)}</td><td>${BY[k].sd}</td></tr>`).join('')}</tbody>`:'<tbody><tr><td class="mut">Not enough ratings yet.</td></tr></tbody>';
 }
 /* ---- one student's ratings in detail, and a file of every rating ---- */
 const KCV=CV.map(c=>c[0]),KGR=GR.map(g=>g[0]);
 function forAsg(a,t){if(!a||t.retest)return'';if(a.kind==='measure')return'';const o=Date.parse(a.opens_at),d=Date.parse(a.due_at);
  if(t.t<o||(a.kind==='guided'&&t.mode!=='guided')||(a.kind==='list'&&!(a.sample_ids||[]).includes(t.sid)))return'';return t.t<=d?'on time':'late'}
 let SHOWALL=false;
 function stuDetail(no){
  const st=D.students.find(x=>x.no===no);if(!st)return;const aid=$('pasg').value,a=D.assignments.find(x=>x.id===aid);
  const ALLT=D.tr.filter(t=>t.no===no&&BY[t.sid]).sort((x,y)=>y.t-x.t),T=SHOWALL?ALLT:ALLT.filter(t=>inScope(aid,t));const gd=gradeOf(a,ALLT);
  const F=T.filter(t=>!t.retest);
  const dimStat=k=>{const d=F.filter(t=>t.cv&&t.cv[k]!=null).map(t=>t.cv[k]-BY[t.sid].m[k]);return d.length?{n:d.length,w:Math.round(100*d.filter(x=>Math.abs(x)<=10).length/d.length),b:r1(mean(d))}:null};
  const g=F.filter(t=>t.gr&&t.gr.G!=null).map(t=>Math.abs(t.gr.G-BY[t.sid].m.G)<=.5);
  const rt=T.filter(t=>t.retest&&t.cv&&t.cv.sev!=null).map(t=>{const f=F.find(x=>x.sid===t.sid&&x.cv&&x.cv.sev!=null);return f?Math.abs(f.cv.sev-t.cv.sev):null}).filter(x=>x!=null);
  const cell=(you,exp)=>you==null?'<td class="mut">–</td>':`<td class="${Math.abs(you-exp)<=10?'okc':'offc'}"><b>${you}</b><span>${Math.round(exp)} · ${you-exp>0?'+':''}${Math.round(you-exp)}</span></td>`;
  const gcell=(you,exp)=>you==null?'<td class="mut">–</td>':`<td class="${Math.abs(you-exp)<=.5?'okc':'offc'}"><b>${you}</b><span>${r1(exp)}</span></td>`;
  const rows=T.map(t=>{const s=BY[t.sid],fa=forAsg(a,t);return`<tr><td>${esc(fmtShort(new Date(t.t).toISOString()))}</td><td><b>${esc(t.sid)}</b>${t.retest?'<br><span class="small mut">hidden re-rating</span>':''}</td><td>${esc(t.mode||'')}</td>${a?`<td>${fa==='on time'?'<span class="chip c-ok">✓ on time</span>':fa==='late'?'<span class="chip c-late">late</span>':'<span class="mut">–</span>'}</td>`:''}${KCV.map(k=>cell(t.cv&&t.cv[k],s.m[k])).join('')}${KGR.map(k=>gcell(t.gr&&t.gr[k],s.m[k])).join('')}<td>${t.plays??'–'}</td><td>${t.sec!=null?Math.round(t.sec)+' s':'–'}</td></tr>`}).join('');
  const stats=CV.map(([k,n])=>{const x=dimStat(k);return x?`<div class="sd1"><b>${n}</b><span>${x.w}% within 10 <span style="display:inline">(${x.n} rating${x.n>1?'s':''})</span></span><span>bias ${x.b>0?'+':''}${x.b} ${x.b>3?'(rates higher)':x.b<-3?'(rates lower)':''}</span></div>`:''}).join('');
  const box=document.createElement('div');box.className='tour-block';box.id='stubox';
  box.innerHTML=`<div class="stumodal" role="dialog" aria-modal="true" aria-labelledby="stuh"><div class="stuhead"><div><h2 id="stuh" dir="auto">${esc(st.name||st.no)}</h2><p class="mut" style="margin:0">${esc(st.no)} · ${T.length} ratings of ${new Set(T.map(t=>t.sid)).size} samples${a?' · '+(SHOWALL?'all ratings (rows that count for “'+esc(a.title)+'” are marked)':'only ratings for “'+esc(a.title)+'”'):aid===ALLASG?' · only ratings for assignments':''}${aid?` · <a href="#" data-stuall="${esc(no)}">${SHOWALL?'Show only this scope':'Show all ratings'}</a>`:''}</p>${gd?`<p style="margin:6px 0 0"><b>Grade ${gd.total} / 5</b> <span class="mut small">completion ${gd.done} (${gd.n}/${gd.need} on time) · accuracy ${gd.acc} (${gd.accPct??'–'}% within: CAPE-V ${gd.cvPct??'–'}%, GRBAS ${gd.grPct??'–'}%) · careful listening ${gd.lis} (${gd.ser}/${gd.need} samples played ≥${GRADE.minPlays}× and ≥${GRADE.minSec} s)</span></p>`:''}</div><div class="stubtns"><button class="dark" data-stucsv="${esc(no)}">Download for Excel</button><button data-stuclose aria-label="Close">✕</button></div></div>
   ${T.length?`<div class="sdgrid">${stats}<div class="sd1"><b>GRBAS Grade</b><span>${g.length?Math.round(100*g.filter(Boolean).length/g.length)+'% within 0.5':'–'}</span></div><div class="sd1"><b>Re-rating consistency</b><span>${rt.length?'differs by '+r1(mean(rt))+' on severity ('+rt.length+')':'no re-ratings yet'}</span><span>experts: ${r1(EXPRT)}</span></div></div>
   <p class="small mut">Each cell: the student's rating, then the expert mean and the difference. Green = within 10 points (CAPE-V) or 0.5 (GRBAS). Newest first.</p>
   <div class="scroll"><table class="ctab sdtab"><thead><tr><th>When</th><th>Sample</th><th>Mode</th>${a?'<th>Counts for assignment</th>':''}${CV.map(([,n])=>`<th>${n}</th>`).join('')}${GR.map(([k])=>`<th>${k}</th>`).join('')}<th>Plays</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="mut">No ratings yet.</p>'}</div>`;
  document.body.append(box);box.querySelector('[data-stuclose]').focus();
 }
 function ratingsCsv(nos,label){
  const a=D.assignments.find(x=>x.id===$('pasg').value),names=Object.fromEntries(D.students.map(s=>[s.no,s.name||'']));
  const head=['Student no','Name','Date and time','Sample','Mode','Hidden re-rating',...(a?['Counts for "'+a.title+'"']:[]),...CV.flatMap(([,n])=>[n+' (student)',n+' (expert mean)',n+' (difference)']),...GR.flatMap(([k,n])=>[k+' '+n+' (student)',k+' '+n+' (expert mean)']),'Plays','Seconds'];
  const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const T=D.tr.filter(t=>nos.includes(t.no)&&BY[t.sid]).sort((x,y)=>x.no<y.no?-1:x.no>y.no?1:x.t-y.t);
  const lines=[head,...T.map(t=>{const s=BY[t.sid];return[t.no,names[t.no],new Date(t.t).toLocaleString('en-GB'),t.sid,t.mode,t.retest?'yes':'',...(a?[forAsg(a,t)]:[]),...KCV.flatMap(k=>{const y=t.cv&&t.cv[k];return[y??'',r1(s.m[k]),y!=null?r1(y-s.m[k]):'']}),...KGR.flatMap(k=>[t.gr&&t.gr[k]!=null?t.gr[k]:'',r1(s.m[k])]),t.plays??'',t.sec??'']})].map(l=>l.map(q).join(','));
  const sec=OV.sections.find(s=>s.id===SEC);const fn=((sec?sec.name:'section')+' - '+label).replace(/[^\p{L}\p{N} _-]+/gu,' ').replace(/\s+/g,' ').trim()+'.csv';
  const u=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const el=document.createElement('a');el.href=u;el.download=fn;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-stu]');if(b){SHOWALL=false;stuDetail(b.dataset.stu);return}
  const sa=e.target.closest('[data-stuall]');if(sa){e.preventDefault();SHOWALL=!SHOWALL;const x=$('stubox');x&&x.remove();stuDetail(sa.dataset.stuall);return}
  const c=e.target.closest('[data-stucsv]');if(c){const st=D.students.find(x=>x.no===c.dataset.stucsv);ratingsCsv([c.dataset.stucsv],'ratings of '+(st&&st.name||c.dataset.stucsv));return}
  if(e.target.closest('[data-stuclose]')||e.target.id==='stubox'){const x=$('stubox');x&&x.remove();return}
  if(e.target.closest('#pcsvall'))ratingsCsv(D.students.map(s=>s.no),'all ratings');
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const x=$('stubox');x&&x.remove()}});
 $('pcsv').addEventListener('click',()=>{
  const aid=$('pasg').value,R=rowsFor(aid),a=D.assignments.find(x=>x.id===aid);
  const g=a&&a.kind!=='measure';const head=['Student no','Name',...(a?['Done (on time)','Required','Late samples']:[]),...(g?['Grade /5','Completion /2','Accuracy /2','Careful listening /1','Accuracy (% within)','Samples played ≥2× and ≥30 s']:[]),'Status','Samples rated','CAPE-V within 10 (%)','GRBAS within 0.5 (%)','Severity within 10 (%)','Severity distance','Avg plays','Minutes',...(aid?[]:['My voice saves']),'Last activity'];
  const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const lines=[head,...R.map(r=>[r.no,r.name,...(a?[r.on,r.need,r.late]:[]),...(g?[r.grade.total,r.grade.done,r.grade.acc,r.grade.lis,r.grade.accPct,r.grade.ser]:[]),r.status,r.n,r.cv10,r.gr05,r.w10,r.dist,r.plays,r.mins,...(aid?[]:[r.recs]),r.last?new Date(r.last).toLocaleString('en-GB'):''])].map(l=>l.map(q).join(','));
  const sec=OV.sections.find(s=>s.id===SEC);const fn=((sec?sec.name:'section')+(a?' - '+a.title:aid===ALLASG?' - all assignments':'')).replace(/[^\p{L}\p{N} _-]+/gu,' ').replace(/\s+/g,' ').trim()+'.csv';
  const u=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const el=document.createElement('a');el.href=u;el.download=fn;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
 });
 /* assignments */
 const dl=d=>{const z=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`};
 function setDefaults(){const o=new Date();o.setSeconds(0,0);const d=new Date(o.getTime()+7*864e5);d.setHours(22,0,0,0);$('aopen').value=dl(o);$('adue').value=dl(d)}
 /* matched set: for each voice of a reference assignment, the unheard voice with the closest expert severity and agreement */
 function fillRef(){const L=D.assignments.filter(a=>a.kind==='list'&&a.sample_ids.length);$('amref').innerHTML=L.length?L.map(a=>`<option value="${esc(a.id)}">${esc(a.title)} (${a.sample_ids.length})</option>`).join(''):'<option value="">No earlier assignment with chosen samples</option>'}
 $('amatch').addEventListener('click',()=>{
  const ref=D.assignments.find(a=>a.id===$('amref').value);if(!ref){$('amatchmsg').textContent='Choose an earlier assignment that has chosen samples.';return}
  const heard=new Set(D.tr.map(t=>t.sid));for(const a of D.assignments)if(a.kind==='list')for(const x of a.sample_ids)heard.add(x);
  const R=ref.sample_ids.filter(x=>BY[x]).map(x=>BY[x]).sort((a,b)=>b.m.sev-a.m.sev),used=new Set(),out=[];
  for(const r of R){let best=null,bs=1e9;for(const s of S){if(heard.has(s.id)||used.has(s.id))continue;const sc=Math.abs(s.m.sev-r.m.sev)+.5*Math.abs(s.sd-r.sd)+(s.sex!==r.sex?2:0);if(sc<bs){bs=sc;best=s}}if(best){used.add(best.id);out.push(best)}}
  $('alist').value=out.map(s=>s.id).join(', ');
  const ms=a=>r1(mean(a.map(s=>s.m.sev))),md=a=>r1(mean(a.map(s=>s.sd)));
  $('amatchmsg').textContent=`${out.length} voices picked, none rated before in this section. Expert severity: earlier set ${ms(R)}, new set ${ms(out)} (mean). Expert SD: ${md(R)} vs ${md(out)}.`;
 });
 $('akind').addEventListener('change',()=>{const k=$('akind').value,l=k==='list',m=k==='measure';$('alistw').classList.toggle('hide',!l);$('anw').classList.toggle('hide',l||m);$('ameasw').classList.toggle('hide',!m)});
 $('arand').addEventListener('click',()=>{const n=Math.max(1,Math.min(50,+$('arn').value||10)),d=$('ard').value;const pool=S.filter(s=>!d||s.diff==d).map(s=>s.id).sort(()=>Math.random()-.5).slice(0,n);$('alist').value=pool.join(', ')});
 function clearForm(){EDIT=null;$('atest').checked=false;$('aftitle').textContent='New assignment';$('atitle').value=$('anotes').value=$('alist').value='';$('akind').value='guided';$('an').value=15;document.querySelectorAll('#ameasw input').forEach(i=>i.checked=false);$('akind').dispatchEvent(new Event('change'));setDefaults();$('acancel').classList.add('hide')}
 $('acancel').addEventListener('click',clearForm);
 $('asave').addEventListener('click',async()=>{
  if(!SEC){msg('amsg','Create a section first.');return}
  const kind=$('akind').value,title=$('atitle').value.trim();
  const mt=[...document.querySelectorAll('#ameasw input:checked')].map(i=>i.value);
  const ids=kind==='measure'?mt:[...new Set($('alist').value.toUpperCase().split(/[\s,;]+/).filter(Boolean))].filter(x=>x!=='FLAG:TEST'),bad=kind==='measure'?[]:ids.filter(i=>!BY[i]);
  if(kind==='measure'&&!ids.length){msg('amsg','Tick at least one measure students must save.');return}
  if(!title){msg('amsg','Give the assignment a title.');return}
  if(kind==='list'&&!ids.length){msg('amsg','List at least one sample ID, or use “Fill with random samples”.');return}
  if(bad.length){msg('amsg','These sample IDs do not exist: '+bad.join(', '));return}
  if(!$('adue').value){msg('amsg','Set a deadline.');return}
  const due=new Date($('adue').value),open=$('aopen').value?new Date($('aopen').value):new Date();
  if(due<=open){msg('amsg','The deadline must be after the opening time.');return}
  const p={id:EDIT,section_id:SEC,title,notes:$('anotes').value.trim()||null,kind:kind==='measure'?'list':kind,n_required:kind==='list'||kind==='measure'?ids.length:Math.max(1,Math.min(296,+$('an').value||1)),sample_ids:kind==='measure'?ids.map(k=>'measure:'+k):kind==='list'?($('atest').checked?[...ids,'flag:test']:ids):[],opens_at:open.toISOString(),due_at:due.toISOString()};
  try{await arpc('admin_save_assignment',{p});msg('amsg',EDIT?'Assignment updated.':'Assignment created. Students see it on their home page.',true);clearForm();await loadSection()}catch(e){msg('amsg',e.message)}
 });
 function renderAsgList(){
  const now=Date.now();
  $('atab').innerHTML=D.assignments.length?'<thead><tr><th>Title</th><th>What counts</th><th>Opens</th><th>Deadline</th><th>Complete</th><th></th></tr></thead><tbody>'+D.assignments.map(a=>{const R=rowsFor(a.id);const c=R.filter(r=>r.status==='Complete').length;return `<tr><td><b>${esc(a.title)}</b>${a.notes?`<br><span class="small mut">${esc(a.notes)}</span>`:''}</td><td>${a.kind==='measure'?'Measures: '+(a.sample_ids||[]).map(k=>MLAB[k]||k).join(', '):a.kind==='list'?a.sample_ids.length+' chosen samples'+(a.test?' · <b>test mode</b> (answers hidden until the deadline)':''):a.n_required+(a.kind==='guided'?' guided':' any')+' samples'}</td><td>${esc(fmtShort(a.opens_at))}</td><td>${esc(fmtShort(a.due_at))}${Date.parse(a.due_at)<now?' <span class="chip c-none">closed</span>':''}</td><td>${c} / ${R.length}</td><td style="white-space:nowrap"><button data-ae="${esc(a.id)}">Edit</button> <button data-ad="${esc(a.id)}">Delete</button></td></tr>`}).join('')+'</tbody>':'<tbody><tr><td class="mut">No assignments yet.</td></tr></tbody>';
 }
 $('atab').addEventListener('click',async e=>{
  const ed=e.target.closest('[data-ae]'),de=e.target.closest('[data-ad]');
  if(ed){const a=D.assignments.find(x=>x.id===ed.dataset.ae);EDIT=a.id;$('aftitle').textContent='Edit assignment';$('atitle').value=a.title;$('anotes').value=a.notes||'';$('akind').value=a.kind;$('akind').dispatchEvent(new Event('change'));$('an').value=a.n_required;$('alist').value=a.kind==='measure'?'':(a.sample_ids||[]).join(', ');document.querySelectorAll('#ameasw input').forEach(i=>i.checked=a.kind==='measure'&&(a.sample_ids||[]).includes(i.value));$('aopen').value=dl(new Date(a.opens_at));$('adue').value=dl(new Date(a.due_at));$('atest').checked=!!a.test;$('acancel').classList.remove('hide');$('atitle').focus()}
  if(de){if(de.dataset.sure!=='1'){de.dataset.sure='1';de.textContent='Click again to delete';setTimeout(()=>{de.dataset.sure='';de.textContent='Delete'},4000);return}
   try{await arpc('admin_delete_assignment',{p_id:de.dataset.ad});await loadSection()}catch(err){msg('amsg',err.message)}}
 });
 /* roster */
 function renderRoster(){
  const n=D.students.length,pin=D.students.filter(s=>s.pin).length;
  $('rsum').innerHTML=`<span class="chip c-prog">${n} students</span><span class="chip c-ok">${pin} have signed in and set a PIN</span>${n-pin?`<span class="chip c-none">${n-pin} not yet</span>`:''}`;
  $('rtab').innerHTML=n?'<thead><tr><th>#</th><th>Student no.</th><th>Name</th><th>PIN</th><th>Last seen</th><th></th></tr></thead><tbody>'+D.students.map((s,i)=>`<tr><td>${i+1}</td><td>${esc(s.no)}</td><td dir="auto">${esc(s.name||'')}</td><td>${s.locked?'<span class="chip c-none">locked</span>':s.pin?'<span class="chip c-ok">set '+esc(fmtShort(s.pin_set_at))+'</span>':'<span class="chip c-prog">not set</span>'}</td><td>${esc(fmtShort(s.last_seen))}</td><td style="white-space:nowrap">${s.pin||s.locked?`<button data-rp="${esc(s.no)}">Reset PIN</button> `:''}${D.tr.some(t=>t.no===s.no)?`<button data-rc="${esc(s.no)}">Clear work</button> `:''}<button data-rr="${esc(s.no)}">Remove</button></td></tr>`).join('')+'</tbody>':'<tbody><tr><td class="mut">No students yet. Upload the course list above.</td></tr></tbody>';
 }
 $('rtab').addEventListener('click',async e=>{
  const rp=e.target.closest('[data-rp]'),rr=e.target.closest('[data-rr]'),rc=e.target.closest('[data-rc]'),b=rp||rr||rc;if(!b)return;
  if(b.dataset.sure!=='1'){b.dataset.sure='1';b.dataset.t0=b.textContent;b.textContent=rp?'Confirm reset':rc?'Confirm: clear all ratings':'Confirm: deletes their work';setTimeout(()=>{b.dataset.sure='';b.textContent=b.dataset.t0},4000);return}
  try{if(rc){const n=await arpc('admin_clear_work',{p_section:SEC,p_no:rc.dataset.rc});msg('rmsg',`Cleared ${n} rating${n===1?'':'s'} for ${rc.dataset.rc}. The student and PIN are kept; assignments start again from 0.`,true)}
   else if(rp){await arpc('admin_reset_pin',{p_section:SEC,p_no:rp.dataset.rp});msg('rmsg',`PIN for ${rp.dataset.rp} cleared. The student chooses a new one at the next sign-in.`,true)}
   else{await arpc('admin_remove_student',{p_section:SEC,p_no:rr.dataset.rr});msg('rmsg',`${rr.dataset.rr} removed.`,true)}
   await loadSection()}catch(err){msg('rmsg',err.message)}
 });
 function loadXLSX(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Could not load the spreadsheet reader. Reload the page, or paste the numbers instead.'));document.head.append(s)})}
 function parseRows(rows){
  let hi=-1,nc=-1,mc=-1;
  for(let i=0;i<Math.min(rows.length,40)&&hi<0;i++){const r=rows[i]||[];r.forEach((c,j)=>{const v=String(c??'');if(/الرقم الجامعي|student\s*(no|number|id)|^id$/i.test(v.trim())){hi=i;nc=j}});if(hi>=0)r.forEach((c,j)=>{if(/^\s*(الاسم|name|student name)\s*$/i.test(String(c??'')))mc=j})}
  const out=new Map();
  if(hi>=0){for(const r of rows.slice(hi+1)){const n=String(r[nc]??'').trim().replace(/\.0+$/,'');if(/^\d{6}$/.test(n))out.set(n,{no:n,name:mc>=0?String(r[mc]??'').trim():''})}}
  else for(const r of rows)(r||[]).forEach((c,j)=>{const n=String(c??'').trim().replace(/\.0+$/,'');if(/^\d{6}$/.test(n)&&!out.has(n)){const nm=(r||[]).slice(j+1).find(x=>typeof x==='string'&&/\p{L}{2}/u.test(x));out.set(n,{no:n,name:nm?nm.trim():''})}});
  return[...out.values()];
 }
 $('rfile').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f)return;msg('rmsg','Reading '+f.name+'…',true);
  try{await loadXLSX();const wb=XLSX.read(await f.arrayBuffer(),{type:'array'});let all=[];for(const n of wb.SheetNames)all=all.concat(parseRows(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:false})));
   const m=new Map(all.map(x=>[x.no,x]));ROS=[...m.values()];
   msg('rmsg',ROS.length?`Found ${ROS.length} students (${ROS.filter(x=>x.name).length} with names). Click “Save students”.`:'No 6-digit student numbers found in this file.',!!ROS.length);$('rsave').disabled=!ROS.length}
  catch(err){msg('rmsg',err.message)}
 });
 $('rpaste').addEventListener('input',()=>{
  /* one student per line: a 6-digit number, optionally followed by a name (e.g. "900001 Dr. Obada Al-Qasem"); bare numbers can also be separated by spaces or commas */
  const by=new Map(),bad=[];
  for(const line of $('rpaste').value.split(/\n+/)){const t=line.trim();if(!t)continue;const m=t.match(/^(\d{6})\s*[,;\t ]\s*(.*\D.*)$/);
   if(m&&!/^[\d\s,;]+$/.test(m[2])){by.set(m[1],m[2].trim().slice(0,80));continue}
   for(const x of t.split(/[\s,;]+/).filter(Boolean)){if(/^\d{6}$/.test(x)){if(!by.has(x))by.set(x,'')}else bad.push(x)}}
  ROS=[...by].map(([no,name])=>({no,name}));const named=ROS.filter(r=>r.name).length;
  $('rsave').disabled=!ROS.length||bad.length>0;msg('rmsg',bad.length?'Not 6-digit numbers: '+bad.slice(0,8).join(', '):ROS.length?ROS.length+' student numbers ready'+(named?` (${named} with a name)`:'')+'.':'',!bad.length)});
 $('rsave').addEventListener('click',async()=>{
  if(!SEC||!ROS||!ROS.length)return;
  const rm=$('rremove').checked;
  try{const r=await arpc('admin_set_roster',{p_section:SEC,p_students:ROS,p_remove_missing:rm});msg('rmsg',`Saved: ${r.added} added, ${r.updated} updated${rm?', '+r.removed+' removed':''}.`,true);ROS=null;$('rsave').disabled=true;$('rfile').value='';$('rpaste').value='';$('rremove').checked=false;await loadOverview()}
  catch(e){msg('rmsg',e.message)}
 });
 /* settings */
 function renderSettings(){const s=OV&&OV.sections.find(x=>x.id===SEC);if(!s)return;$('sname').value=s.name;$('scode').value=s.code;$('sact').checked=s.active;$('smax').value=D.max_recordings??2}
 $('ssave').addEventListener('click',async()=>{try{await arpc('admin_save_section',{p_id:SEC,p_name:$('sname').value,p_code:$('scode').value,p_active:$('sact').checked});await arpc('admin_set_max_recordings',{p_section:SEC,p_max:+$('smax').value||0});msg('smsg','Saved.',true);await loadOverview()}catch(e){msg('smsg',/duplicate|unique/i.test(e.message)?'Another section already uses that code.':e.message)}});
 $('sdel').addEventListener('click',async()=>{const s=OV.sections.find(x=>x.id===SEC);if(!s)return;if($('sdelc').value.trim().toLowerCase()!==s.code){msg('sdmsg','Type the section code exactly to confirm.');return}
  try{await arpc('admin_delete_section',{p_id:SEC});$('sdelc').value='';SEC=null;LS.del('vlab:admin:sec');msg('sdmsg','Section deleted.',true);await loadOverview();tab('prog')}catch(e){msg('sdmsg',e.message)}});
 const API_ADMIN={enter,isInstructor,next:null};
 return API_ADMIN;
})();

/* ================= voice production lab: instructors only, files load on demand ================= */
const Production=(()=>{
 const V='11';let files=null;
 const add=(tag,o)=>new Promise((ok,no)=>{const e=Object.assign(document.createElement(tag),o);e.onload=ok;e.onerror=no;document.head.append(e)});
 async function enter(){
  if(!(await Admin.isInstructor())){if(/^#production(\/|$)/.test(location.hash)){Admin.next='production';show('instructor');Admin.enter()}return}
  try{await(files=files||(async()=>{for(const f of['production.css','production-strobe.css','production-larynx.css','production-assess.css'])await add('link',{rel:'stylesheet',href:f+'?v='+V});await add('script',{src:'production-model.js?v='+V});for(const f of['imaging-scope.js','production-imaging.js','production-strobe.js','production-power.js','production-larynx.js','production-cases.js','production-signals.js','production-assess.js','production-acoustics.js','production-aero.js','production-electro.js','production.js'])await add('script',{src:f+'?v='+V})})())}
  catch(e){files=null;setSync('Could not load the page. Check the connection and try again.');return}
  if(!/^#production(\/|$)/.test(location.hash))return;
  show('production');window.ProductionLab.enter();
 }
 return{enter,leave(){if(window.ProductionLab)window.ProductionLab.leave()}};
})();

/* ================= art + boot ================= */
{const H=170;let p='';for(let i=0;i<120;i++){const x=i*5+2,a=Math.abs(Math.sin(i*.21)*Math.sin(i*.053+1))*70+Math.abs(Math.sin(i*1.7))*12+4;p+=`<rect x="${x}" y="${H/2-a/2}" width="2.6" height="${a}" rx="1.3" fill="${i>40&&i<78?'#0b2a55':'rgba(255,255,255,.35)'}"/>`}const dots=[[260,.3],[300,.45],[330,.38],[355,.6]].map(([x,o])=>`<circle cx="${x}" cy="18" r="6" fill="#fff" opacity="${o+.4}"/>`).join('');$('wave').innerHTML=p+dots+'<path d="M315 30 l-9 -14 h18z" fill="#d03f2b"/>'}
if(!REMOTE)$('lnote').textContent='Preview mode: use section code demo2026. Ratings stay in this browser.';
scale=LS.get('vlab:scale','both');
/* =====================================================================
   Voice Listening Lab · Measure
   Equipment-free voice measures recorded in the browser:
   maximum phonation time, s/z ratio, pitch range, speaking F0, DDK rates.
   Audio stays on the device; only the numbers are saved.
   Uses globals from app.js: $, esc, AC, fft, paintSpec, SESSION, API, ME, MSG, LS, rpc, REMOTE
   ===================================================================== */
const Measure=(()=>{
 const HOP=.01;                      /* analysis frame step: 10 ms */
 const r1=x=>x==null||!isFinite(x)?null:Math.round(x*10)/10;
 const r2=x=>x==null||!isFinite(x)?null:Math.round(x*100)/100;
 const fmtS=x=>x==null?'–':r1(x).toFixed(1)+' s';
 const NOTES=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
 const note=f=>{if(!f)return'';const m=Math.round(69+12*Math.log2(f/440));return NOTES[(m%12+12)%12]+(Math.floor(m/12)-1)};
 const pct=(a,p)=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.max(0,Math.round(p*(s.length-1))))]};
 const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;

 /* ---------- frame analysis: energy, zero crossings, F0 by normalised autocorrelation ---------- */
 function frames(d,sr,o={}){
  const fmin=o.fmin||60,fmax=o.fmax||600,vthr=o.vthr||.3;
  const L=Math.round(.04*sr),hop=Math.round(HOP*sr),N=1<<Math.ceil(Math.log2(2*L));
  const minLag=Math.max(2,Math.floor(sr/fmax)),maxLag=Math.min(Math.ceil(sr/fmin),L-2);
  const win=new Float32Array(L).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/(L-1)));
  const wre=new Float32Array(N),wim=new Float32Array(N);for(let i=0;i<L;i++)wre[i]=win[i];fft(wre,wim);for(let k=0;k<N;k++){wre[k]=wre[k]*wre[k]+wim[k]*wim[k];wim[k]=0}fft(wre,wim);
  const wac=Float32Array.from(wre,v=>v/wre[0]);
  const rms=[],hf=[],zcr=[],f0=[],vs=[];let peak=0;
  for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>peak)peak=a}
  const re=new Float32Array(N),im=new Float32Array(N);
  for(let o2=0;o2+L<=d.length;o2+=hop){
   let m=0;for(let i=0;i<L;i++)m+=d[o2+i];m/=L;
   let e=0,z=0,prev=d[o2]-m;for(let i=0;i<L;i++){const x=d[o2+i]-m;e+=x*x;if((x>=0)!==(prev>=0))z++;prev=x}
   let eh=0;for(let i=2;i<L;i++){const y=d[o2+i]-2*d[o2+i-1]+d[o2+i-2];eh+=y*y}
   rms.push(Math.sqrt(e/L));hf.push(Math.sqrt(eh/L));zcr.push(z/L);
   re.fill(0);im.fill(0);for(let i=0;i<L;i++)re[i]=(d[o2+i]-m)*win[i];
   fft(re,im);for(let k=0;k<N;k++){re[k]=re[k]*re[k]+im[k]*im[k];im[k]=0}fft(re,im);
   const r0=re[0]||1;let best=0,bl=0;const pk=[];
   for(let l=minLag;l<=maxLag;l++)if(re[l]>=re[l-1]&&re[l]>=re[l+1]){const v=re[l]/r0/(wac[l]||1);pk.push([l,v]);if(v>best)best=v}
   for(const[l,v]of pk)if(v>=best*.85){bl=l;break}
   vs.push(best);
   if(best<vthr||!bl){f0.push(0);continue}
   const a=re[bl-1],b=re[bl],c=re[bl+1],den=a-2*b+c,sh=den?(a-c)/(2*den):0;f0.push(sr/(bl+sh));
  }
  /* noise floor: quietest 200 ms; activity threshold well above it */
  /* activity: threshold set between the room's noise floor and the level of the sustained sound itself,
     so it still works when the student starts at once (no silence) or the sound is quiet or uneven */
  const gate=a=>{const sm=a.map((_,i)=>{let s=0,n=0;for(let j=Math.max(0,i-10);j<=Math.min(a.length-1,i+10);j++){s+=a[j];n++}return s/n});
   const noise=Math.max(1e-6,pct(sm,.02)||0),ref=pct(a,.7)||0,thr=Math.min(Math.max(noise*2.5,ref*.12),ref*.35);
   const raw=a.map(x=>x>thr);return{noise,ref,thr,on:raw.map((_,i)=>{let n=0,k=0;for(let j=Math.max(0,i-3);j<=Math.min(raw.length-1,i+3);j++){k++;if(raw[j])n++}return n*2>k})}};
  const G=gate(rms),H=gate(hf),loud=pct(rms,.95)||0;
  return{rms,hf,zcr,f0,vs,act:G.on,hact:H.on,noise:G.noise,loud,peak,sr,dur:d.length/sr,snr:loud>0?20*Math.log10(loud/G.noise):0};
 }
 /* longest run of frames meeting test, bridging gaps up to maxGap frames */
 function longestRun(ok,maxGap=10){
  let best=[0,-1],s=-1,last=-1;
  for(let i=0;i<ok.length;i++){if(!ok[i])continue;if(s<0||i-last-1>maxGap)s=i;last=i;if(last-s>best[1]-best[0])best=[s,last]}
  return best[1]<best[0]?{len:0,s:0,e:-1}:{len:(best[1]-best[0]+1)*HOP,s:best[0],e:best[1]};
 }
 /* remove octave errors: keep frames within ±k semitones of a running median */
 function cleanTrack(f0,k=5,w=7){
  const out=f0.slice();
  for(let i=0;i<f0.length;i++){if(!f0[i])continue;const nb=[];for(let j=Math.max(0,i-w);j<=Math.min(f0.length-1,i+w);j++)if(f0[j])nb.push(f0[j]);const md=pct(nb,.5);if(Math.abs(12*Math.log2(f0[i]/md))>k)out[i]=0}
  /* drop voiced islands shorter than 50 ms */
  let s=-1;for(let i=0;i<=out.length;i++){if(i<out.length&&out[i]){if(s<0)s=i}else if(s>=0){if(i-s<5)for(let j=s;j<i;j++)out[j]=0;s=-1}}
  return out;
 }

 /* ---------- CPPS (smoothed cepstral peak prominence), following Praat's PowerCepstrogram method:
    resample to 10 kHz, pre-emphasis from 50 Hz, Gaussian windows (3 periods of 60 Hz) every 2 ms,
    power cepstrum in dB, smoothed over 10 ms and 1 ms quefrency, peak searched for 60–330 Hz,
    minus a straight trend line fitted from 1 ms quefrency upwards; averaged over frames ---------- */
 function resample10k(d,sr){
  const fs=10000;if(sr<=fs)return{x:d,fs:sr};
  const fc=4800/sr,M=64,h=new Float32Array(2*M+1);let hs=0;
  for(let i=-M;i<=M;i++){const w=.42+.5*Math.cos(Math.PI*i/M)+.08*Math.cos(2*Math.PI*i/M),v=i?Math.sin(2*Math.PI*fc*i)/(Math.PI*i):2*fc;h[i+M]=v*w;hs+=h[i+M]}
  for(let i=0;i<h.length;i++)h[i]/=hs;
  const n=Math.floor(d.length*fs/sr),x=new Float32Array(n),r=sr/fs;
  for(let k=0;k<n;k++){const t=k*r,c=Math.floor(t),f=t-c;let a=0,b=0;for(let i=-M;i<=M;i++){const j=c+i;if(j<0||j>=d.length)continue;a+=d[j]*h[i+M];if(j+1<d.length)b+=d[j+1]*h[i+M]}x[k]=a+(b-a)*f}
  return{x,fs};
 }
 function cpps(d,sr,o={}){
  const{x:x0,fs}=resample10k(d,sr),x=new Float32Array(x0.length),al=Math.exp(-2*Math.PI*50/fs);
  x[0]=x0[0];for(let i=1;i<x0.length;i++)x[i]=x0[i]-al*x0[i-1];
  const W=Math.round(2*(3/60)*fs),N=1<<Math.ceil(Math.log2(W)),step=Math.round(.004*fs),half=N/2;
  const g=new Float32Array(W);const e12=Math.exp(-12);for(let i=0;i<W;i++){const t=(i-(W-1)/2)/(W/2);g[i]=(Math.exp(-12*t*t)-e12)/(1-e12)}
  const frames=[],re=new Float32Array(N),im=new Float32Array(N);
  for(let o2=0;o2+W<=x.length;o2+=step){
   re.fill(0);im.fill(0);for(let i=0;i<W;i++)re[i]=x[o2+i]*g[i];fft(re,im);
   for(let k=0;k<N;k++){re[k]=Math.log(re[k]*re[k]+im[k]*im[k]+1e-30);im[k]=0}
   fft(re,im);const c=new Float32Array(half);for(let q=0;q<half;q++)c[q]=re[q]*re[q]+im[q]*im[q];frames.push(c)}
  if(frames.length<10)return null;
  /* smooth: 10 ms across frames, 1 ms across quefrency, then to dB */
  const nt=Math.max(1,Math.round(.01/.004)),nq=Math.max(1,Math.round(.001*fs)),F=frames.length,S=[];
  for(let f=0;f<F;f++){const a=Math.max(0,f-Math.floor(nt/2)),b=Math.min(F-1,a+nt-1),acc=new Float32Array(half);for(let j=a;j<=b;j++){const c=frames[j];for(let q=0;q<half;q++)acc[q]+=c[q]}
   const cs=new Float32Array(half+1);for(let q=0;q<half;q++)cs[q+1]=cs[q]+acc[q];const db=new Float32Array(half);
   for(let q=0;q<half;q++){const l=Math.max(0,q-Math.floor(nq/2)),r=Math.min(half,l+nq);db[q]=10*Math.log10((cs[r]-cs[l])/(r-l)/(b-a+1)+1e-30)}S.push(db)}
  const dq=1/fs,q0=Math.round(.001/dq),qlo=Math.floor(1/330/dq),qhi=Math.ceil(1/60/dq),out=[];
  for(let fi=0;fi<S.length;fi++){const db=S[fi];
   /* robust trend line (bisquare-weighted least squares), close to Praat's "Robust" fit */
   let m=0,b0=0,wq=null;for(let it=0;it<4;it++){let n=0,sx=0,sy=0,sxx=0,sxy=0;for(let q=q0;q<half;q++){const w=wq?wq[q]:1;if(!w)continue;const t=q*dq;n+=w;sx+=w*t;sy+=w*db[q];sxx+=w*t*t;sxy+=w*t*db[q]}
    m=(n*sxy-sx*sy)/(n*sxx-sx*sx);b0=(sy-m*sx)/n;const res=[];for(let q=q0;q<half;q++)res.push(Math.abs(db[q]-(m*q*dq+b0)));const mad=pct(res,.5)||1e-6,c=4.685*mad/.6745;
    wq=new Float32Array(half);for(let q=q0;q<half;q++){const u=(db[q]-(m*q*dq+b0))/c;wq[q]=Math.abs(u)<1?(1-u*u)**2:0}}
   let bq=qlo;for(let q=qlo;q<=qhi;q++)if(db[q]>db[bq])bq=q;
   let pq=bq,pv=db[bq];if(bq>qlo&&bq<qhi){const y1=db[bq-1],y2=db[bq],y3=db[bq+1],den=y1-2*y2+y3;if(den<0){const dd=.5*(y1-y3)/den;pq=bq+dd;pv=y2-.25*(y1-y3)*dd}}
   out.push(pv-(m*pq*dq+b0))}
  return{cpps:avg(out),frames:out.length};
 }
 /* harmonics-to-noise ratio from the normalised autocorrelation of voiced frames */
 function hnrOf(F,track){const v=[];F.vs.forEach((r,i)=>{if((track?track[i]:F.f0[i])>0&&F.act[i]){const rr=Math.min(.9999,Math.max(1e-4,r));v.push(10*Math.log10(rr/(1-rr)))}});return v.length?avg(v):null}

 /* ---------- DDK protocols ----------
    count5: 7-second recording, first and last second ignored, syllables in the middle 5 s ÷ 5
    time20: time taken for 20 syllables (10 × “puh-tuh-kuh” = 30 syllables), rate = syllables ÷ time */
 let DDKMODE=LS.get('vlab:ddkmode','count5');
 const ddkTarget=sub=>sub==='ptk'?30:20;
 const cvOf=a=>{const iv=a.slice(1).map((t,i)=>t-a[i]);return iv.length>2?Math.sqrt(avg(iv.map(x=>(x-avg(iv))**2)))/avg(iv)*100:null};
 function ddkApply(base,sub){
  const{on,off,dur,peak}=base;
  if(DDKMODE==='time20'){const T0=ddkTarget(sub),n=on.length;
   if(n<T0)return{base,mode:'time20',target:T0,n,rate:null,used:on,t0:on[0]??0,t1:on[0]??0,dur,peak,few:true};
   const used=on.slice(0,T0),time=n>T0?on[T0]-on[0]:off[T0-1]-on[0];
   return{base,mode:'time20',target:T0,n:T0,time,rate:T0/time,cv:cvOf(used),used,t0:on[0],t1:on[0]+time,dur,peak}}
  const W0=1,W1=6,short=dur<W1+.3,used=on.filter(t=>t>=W0&&t<W1);
  return{base,mode:'count5',n:used.length,rate:!short&&used.length>=5?used.length/(W1-W0):null,cv:cvOf(used),used,t0:W0,t1:W1,dur,short,peak};
 }
 const ddkMax=()=>DDKMODE==='time20'?15:7;

 /* ---------- task analysers ---------- */
 const AN={
  vowel(d,sr){const F=frames(d,sr,{fmin:60,fmax:700,vthr:.25});const tr=cleanTrack(F.f0,6);const ok=tr.map((x,i)=>x>0&&F.act[i]);const r=longestRun(ok,15);
   const core=tr.slice(r.s,r.e+1).filter(x=>x);const f0=core.length?pct(core,.5):null;
   return{F,track:tr,val:r.len,f0,seg:r}},
  /* /s/: frication energy present and no clear voicing */
  s(d,sr){const F=frames(d,sr,{fmin:70,fmax:600});const ok=F.hact.map((a,i)=>a&&F.vs[i]<.55&&(F.zcr[i]>.08||F.hf[i]>F.rms[i]*.8));const r=longestRun(ok,25);return{F,val:r.len,seg:r}},
  /* /z/: sound present with voicing; short dips in voicing (under 0.25 s) do not end it */
  z(d,sr){const F=frames(d,sr,{fmin:70,fmax:600,vthr:.2});const tr=cleanTrack(F.f0,6);const ok=tr.map((x,i)=>F.act[i]&&(x>0||F.vs[i]>.2));const r=longestRun(ok,25);return{F,track:tr,val:r.len,seg:r}},
  glide(d,sr){const F=frames(d,sr,{fmin:50,fmax:1300});const tr=cleanTrack(F.f0,4,5).map((x,i)=>F.act[i]?x:0);const v=tr.filter(x=>x);
   if(v.length<30)return{F,track:tr,lo:null,hi:null};const lo=pct(v,.01),hi=pct(v,.99);return{F,track:tr,lo,hi,st:12*Math.log2(hi/lo)}},
  speech(d,sr){const F=frames(d,sr,{fmin:60,fmax:500});let tr=F.f0.map((x,i)=>F.act[i]?x:0);const v0=tr.filter(x=>x);if(v0.length<30)return{F,track:tr,f0:null};
   const md=pct(v0,.5);tr=cleanTrack(tr.map(x=>x&&x>md/1.9&&x<md*1.9?x:0),5);const v=tr.filter(x=>x);
   const med=pct(v,.5),st=v.map(x=>12*Math.log2(x/med)),mu=avg(st),sd=Math.sqrt(avg(st.map(x=>(x-mu)**2)));
   const actN=F.act.filter(Boolean).length;
   /* CPPS of the connected speech, from the first to the last sound */
   const ai=F.act.indexOf(true),bi=F.act.lastIndexOf(true),cs=ai>=0&&bi-ai>100?cpps(d.subarray(Math.floor(ai*HOP*sr),Math.min(d.length,Math.ceil((bi*HOP+.04)*sr))),sr):null;
   return{F,track:tr,f0:avg(v),med,sdST:sd,lo:pct(v,.05),hi:pct(v,.95),voiced:v.length*HOP,vpct:actN?100*v.length/actN:null,cppsS:cs&&cs.cpps}},
  /* voice quality on a comfortable sustained vowel: steady middle part (up to 3 s) of the longest voiced stretch */
  vq(d,sr){const v=AN.vowel(d,sr),F=v.F;if(!v.val||v.val<1.2)return{F,track:v.track,seg:v.seg,val:v.val,cpps:null,short:true};
   const s0=v.seg.s,e0=v.seg.e,mg=Math.max(25,Math.round((e0-s0)*.1));let a=s0+mg,b=e0-mg;if((b-a)*HOP>3){const m=(a+b)/2;a=Math.round(m-150);b=Math.round(m+150)}
   const c=cpps(d.subarray(Math.floor(a*HOP*sr),Math.min(d.length,Math.ceil((b*HOP+.04)*sr))),sr);
   const hv=[];for(let i=a;i<=b;i++)if(v.track[i]>0){const rr=Math.min(.9999,Math.max(1e-4,F.vs[i]));hv.push(10*Math.log10(rr/(1-rr)))}
   const tv=v.track.slice(a,b+1).filter(x=>x),med=pct(tv,.5),stv=tv.map(x=>12*Math.log2(x/med)),mu=avg(stv);
   return{F,track:v.track,seg:{s:a,e:b},val:(b-a+1)*HOP,cpps:c&&c.cpps,hnr:hv.length?avg(hv):null,f0:avg(tv),sdST:Math.sqrt(avg(stv.map(x=>(x-mu)**2)))}},
  ddk(d,sr,sub){
   /* syllable nuclei = peaks of the energy envelope in dB that stand out from the dips on both sides.
      Working in dB with a prominence test (not a fixed loudness threshold) keeps soft syllables,
      a voice that fades, and rooms with echo where the closures never go fully silent. */
   const hop=Math.round(.005*sr),L=Math.round(.02*sr),db=[];
   for(let o=0;o+L<=d.length;o+=hop){let e=0;for(let i=0;i<L;i++)e+=d[o+i]*d[o+i];db.push(10*Math.log10(e/L+1e-12))}
   const sm=db.map((_,i)=>{let s=0,n=0;for(let j=Math.max(0,i-2);j<=Math.min(db.length-1,i+2);j++){s+=db[j];n++}return s/n});
   const noise=pct(sm,.05),top=pct(sm,.98),floor=Math.max(noise+8,top-32),PROM=3.5,MIN=.065/.005;
   let pk=[];for(let i=1;i<sm.length-1;i++)if(sm[i]>floor&&sm[i]>=sm[i-1]&&sm[i]>sm[i+1])pk.push(i);
   /* merge neighbours that are too close or not separated by a clear dip */
   let changed=true;while(changed&&pk.length>1){changed=false;const out=[pk[0]];
    for(let k=1;k<pk.length;k++){const a=out[out.length-1],b=pk[k];let v=Infinity;for(let j=a;j<=b;j++)v=Math.min(v,sm[j]);
     if(b-a<MIN||Math.min(sm[a],sm[b])-v<PROM){if(sm[b]>sm[a])out[out.length-1]=b;changed=true}else out.push(b)}pk=out}
   /* time each syllable at its onset (rise to within 6 dB of its peak), which is steadier than the peak itself */
   const on=pk.map((p,k)=>{const lim=k?pk[k-1]:0;let j=p;while(j>lim&&sm[j-1]>sm[p]-6)j--;return j*.005+.01});
   /* end of each syllable: energy 10 dB below its peak (used when timing the last of 20 syllables) */
   const off=pk.map((p,k)=>{const lim=k<pk.length-1?pk[k+1]:sm.length-1;let j=p;while(j<lim&&sm[j+1]>sm[p]-10)j++;return j*.005+.01});
   let peak=0;for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>peak)peak=a}
   return ddkApply({on,off,dur:d.length/sr,peak},sub)}
 };

 /* ---------- tasks ---------- */
 const DDK=[['pa','“puh puh puh”','AMR'],['ta','“tuh tuh tuh”','AMR'],['ka','“kuh kuh kuh”','AMR'],['ptk','“puh-tuh-kuh”','SMR'],['la','“ee-ee-ee” /ʔi/','Laryngeal']];
 const T={
  mpt:{title:'Maximum phonation time (MPT)',max:60,sub:[['a','Sustained “ah”']],why:'How long you can sustain voicing on one breath. It reflects how efficiently the larynx turns breath into voice.',
   steps:['Sit or stand upright. Take the deepest breath you can.','Press <b>Record</b>, wait about one second, then say “ah” /a/ at a comfortable pitch and loudness for as long as you can.','Keep going until you run out of air, then press <b>Stop</b>. Do not push past the point where your voice changes.','Do <b>3 trials</b> with a short rest between them. The longest one counts.'],timed:false},
  sz:{title:'s/z ratio',max:40,sub:[['s','Longest /s/'],['z','Longest /z/']],why:'Compares a voiceless sound (/s/) with its voiced partner (/z/). Both use the same airflow, so if /z/ is much shorter, the vocal folds may not be closing efficiently.',
   steps:['Take a deep breath and sustain “sss” as long as you can at a steady, comfortable level. Press <b>Stop</b> when you run out.','Then do the same with “zzz”, keeping it voiced the whole time.','Do <b>3 trials of each</b>. The ratio uses your longest /s/ divided by your longest /z/.'],timed:false},
  glide:{title:'Pitch range',max:20,sub:[['g','Pitch glide']],why:'The distance between the lowest and highest pitch you can produce, in semitones.',
   steps:['On “ah”, start at your lowest comfortable note and slide smoothly up to your highest note (falsetto counts), then slide back down.','Keep the loudness moderate. Do not strain.','Do <b>2–3 glides</b>. The widest range counts.'],timed:false},
  vq:{title:'Voice quality: CPPS and HNR',max:10,sub:[['v','Comfortable “ah”']],why:'Acoustic measures of how clear (periodic) the voice is. CPPS, the smoothed cepstral peak prominence, is the acoustic measure most closely linked to overall dysphonia severity. HNR compares the harmonic part of the voice with the noise.',
   steps:['Take a comfortable breath and say “ah” /a/ at your normal pitch and loudness, as steadily as you can, for about <b>5 seconds</b>, then press <b>Stop</b> (it stops by itself at 10 s).','This is not the MPT task: do not push for length. Only the steady middle part (up to 3 s, shaded green) is analysed.','Do <b>3 trials</b>. Your result is the average of the trials you keep.'],timed:false},
  speech:{title:'Speaking fundamental frequency and CPPS',max:60,sub:[['sp','Connected speech']],why:'Your habitual speaking pitch, how much it varies, and the CPPS of your connected speech.',
   steps:['Read the six CAPE-V sentences from your course materials, or count from 1 to 20, in your normal speaking voice.','Speak at your usual pitch and loudness, as if talking to a classmate.','One good recording is enough. Record again if you stumble.'],timed:false},
  ddk:{title:'Diadochokinetic rate (DDK)',max:7,sub:DDK.map(([k,n])=>[k,n]),why:'How quickly and evenly you can repeat syllables: alternating motion rates (AMR) for single syllables, the sequential motion rate (SMR) for “puh-tuh-kuh”, and the laryngeal DDK for “ee-ee-ee”, which tests how fast the vocal folds can stop and start voicing.',
   steps:()=>DDKMODE==='time20'?['Take a breath. Press <b>Record</b>, then repeat the syllable as fast and as clearly as you can.','Keep going: the counter shows how many syllables have been heard, and the recording <b>stops by itself</b> after the <b>20th syllable</b> (for “puh-tuh-kuh”, after <b>10 sequences</b>). The time from your first syllable to the end of the 20th is measured.','For the laryngeal DDK, say “ee-ee-ee” with a clear glottal stop before each “ee” (/ʔi ʔi ʔi/), not one long sliding vowel.','Do each task at least once. You can repeat a trial and keep the best one.']
    :['Take a breath. Press <b>Record</b> and start straight away: repeat the syllable as fast and as clearly as you can.','Keep going until the recording stops by itself after <b>7 seconds</b>. The first and last second are ignored; syllables are counted in the middle 5 seconds.','For the laryngeal DDK, say “ee-ee-ee” with a clear glottal stop before each “ee” (/ʔi ʔi ʔi/), not one long sliding vowel.','Do each task at least once. You can repeat a trial and keep the best one.'],timed:true}
 };
 const ORDER=['mpt','vq','sz','glide','speech','ddk'];
 const NORM={
  mpt:{F:'Typical adult women: about 15–25 s.',M:'Typical adult men: about 20–35 s.',all:'Values under about 10 s are generally considered reduced.'},
  sz:{all:'Typical speakers: close to 1.0. A ratio of 1.4 or more may point to a laryngeal problem such as a vocal fold lesion (Eckel & Boone, 1981).'},
  glide:{all:'Healthy young adults often cover about 2–3 octaves (24–36 semitones). Untrained voices are often at the lower end.'},
  vq:{all:'CPPS (Praat method) on sustained /a/: a cut-off of about 14.5 dB best separated speakers with voice disorders from healthy speakers (Murton et al., 2020); lower values mean a less clear voice. HNR: a healthy sustained vowel is typically around 20 dB or higher.'},
  speech:{F:'Typical adult women: about 165–255 Hz.',M:'Typical adult men: about 85–155 Hz.',all:'Variability of about 2–4 semitones is common in normal reading; much lower can sound monotone. CPPS in connected speech: about 9.3 dB was the cut-off for the Rainbow Passage (Murton et al., 2020); values for other texts differ a little.'},
  ddk:{all:'Healthy adults usually produce about 5–7 syllables per second on AMRs. SMRs are usually a little slower, and the laryngeal DDK is often slower again. Even rhythm (low variability) matters as much as speed.'}
 };

 /* ---------- state ---------- */
 const st={};for(const k of ORDER)st[k]={};   /* st[task][sub] = [{d,sr,res,url,on}] */
 let rec=null,norm=LS.get('vlab:normsex','');

 /* ---------- recording ---------- */
 async function start(task,sub){
  if(rec){const same=rec.task===task&&rec.sub===sub;stop();if(same)return}
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1}})}
  catch(e){say(e&&e.name==='NotAllowedError'?'The browser blocked the microphone. Allow microphone access for this site (the icon in the address bar), then try again.':'No microphone was found. Connect one, or use a phone or laptop with a built-in microphone.');return}
  AC=AC||new(window.AudioContext||window.webkitAudioContext)();await AC.resume();
  const src=AC.createMediaStreamSource(stream),proc=AC.createScriptProcessor(4096,1,1),mute=AC.createGain();mute.gain.value=0;
  const chunks=[],id=task+'-'+sub,max=task==='ddk'?ddkMax():T[task].max,timed=task==='ddk'&&DDKMODE==='count5';
  proc.onaudioprocess=e=>{const x=e.inputBuffer.getChannelData(0);chunks.push(new Float32Array(x));const t=chunks.length*4096/AC.sampleRate;
   const tm=$('mt-'+id);if(tm&&!(task==='ddk'&&DDKMODE==='time20'&&t>.8))tm.textContent=(timed?Math.max(0,max-t):t).toFixed(1)+' s';
   let m=0;for(let i=0;i<x.length;i+=16)m=Math.max(m,Math.abs(x[i]));const lv=$('ml-'+id);if(lv)lv.style.width=Math.min(100,m*140)+'%';
   /* "time 20 syllables": count syllables while recording and stop by itself once the 20th has ended */
   if(task==='ddk'&&DDKMODE==='time20'&&chunks.length%4===0&&t>.8){
    const n0=chunks.reduce((a,c)=>a+c.length,0),buf=new Float32Array(n0);let o=0;for(const c of chunks){buf.set(c,o);o+=c.length}
    const r=AN.ddk(buf,AC.sampleRate,sub),T0=ddkTarget(sub),n=r.base.on.length;
    if(tm)tm.textContent=Math.min(n,T0)+' / '+T0+' syllables';
    if(n>T0||(n===T0&&r.base.off[T0-1]<t-.3)){stop();return}
   }
   if(t>=max)stop()};
  src.connect(proc);proc.connect(mute);mute.connect(AC.destination);
  rec={task,sub,stream,src,proc,mute,chunks,sr:AC.sampleRate};
  const b=$('mr-'+id);b.textContent='■ Stop';b.classList.add('on');
  document.querySelectorAll('.mrec').forEach(x=>{if(x!==b)x.disabled=true});say('');
 }
 function stop(){
  if(!rec)return;const{task,sub,stream,src,proc,mute,chunks,sr}=rec;rec=null;
  try{proc.disconnect();src.disconnect();mute.disconnect()}catch(e){}stream.getTracks().forEach(t=>t.stop());
  const id=task+'-'+sub;document.querySelectorAll('.mrec').forEach(x=>{x.disabled=false});
  const b=$('mr-'+id);b.textContent='● Record trial';b.classList.remove('on');$('ml-'+id).style.width='0';
  const n=chunks.reduce((a,c)=>a+c.length,0),d=new Float32Array(n);let o=0;for(const c of chunks){d.set(c,o);o+=c.length}
  if(n<sr*.6){say('That was too short. Press Record, do the task, then press Stop.');return}
  const kind=task==='mpt'?'vowel':task==='vq'?'vq':task==='sz'?sub:task==='glide'?'glide':task==='speech'?'speech':'ddk';
  if(task==='vq'||task==='speech'){say('Analysing…');setTimeout(()=>finish(task,sub,id,d,sr,AN[kind](d,sr,sub)),30);return}
  finish(task,sub,id,d,sr,AN[kind](d,sr,sub));
 }
 function finish(task,sub,id,d,sr,res){if($('mmsg').textContent==='Analysing…')say('');
  const L=(st[task][sub]=st[task][sub]||[]);
  if(L.length>=6){const x=L.shift();URL.revokeObjectURL(x.url)}
  const tr={d,sr,res,url:URL.createObjectURL(encodeWav(d,sr)),on:true};L.push(tr);st[task].view=tr;
  if(task==='ddk'&&res.mode==='time20'){const tm=$('mt-'+id);if(tm)tm.textContent=res.few?res.base.on.length+' / '+res.target+' syllables':res.target+' in '+(Math.round(res.time*100)/100).toFixed(2)+' s'}
  renderTask(task);
 }
 function encodeWav(d,sr){const b=new ArrayBuffer(44+d.length*2),v=new DataView(b);const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};w(0,'RIFF');v.setUint32(4,36+d.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,d.length*2,true);for(let i=0;i<d.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,d[i]))*32767,true);return new Blob([b],{type:'audio/wav'})}
 const say=(t,ok)=>{const e=$('mmsg');e.textContent=t||'';e.classList.toggle('okmsg',!!ok)};

 /* ---------- results ---------- */
 const trialVal=(task,res)=>task==='glide'?res.st:task==='speech'?res.f0:task==='ddk'?res.rate:task==='vq'?res.cpps:res.val;
 const fmtVal=(task,v)=>v==null?'–':task==='glide'?r1(v)+' ST':task==='speech'?Math.round(v)+' Hz':task==='ddk'?r1(v).toFixed(1)+' /s':task==='vq'?r1(v).toFixed(1)+' dB':fmtS(v);
 function quality(x,task){
  if(task==='ddk'){const r=x.res;if(r.short)return'Keep going until the recording stops by itself: the 5-second count needs the full 7 seconds.';
   if(r.few)return`Only ${r.base.on.length} syllables were found. Keep going until you have said at least ${r.target===30?'10 “puh-tuh-kuh” (30 syllables)':'20 syllables'}, then press Stop.`;if(r.peak>.98)return'This trial clipped (too loud). Move a little further from the microphone.';if(r.peak<.02)return'This trial is very quiet. Move closer to the microphone.';if(r.rate==null)return'Too few syllables were found in the middle 5 seconds. Record again.';return''}
  const F=x.res.F;if(!F)return'';
  if(F.peak>.98)return'This trial clipped (too loud). Move a little further from the microphone.';
  if(F.peak<.02)return'This trial is very quiet. Move closer to the microphone.';
  if(F.snr<20)return'There is a lot of background noise. Find a quieter room for a more accurate result.';
  if(task==='vq'&&x.res.short)return'No steady vowel of at least 1.5 seconds was found. Hold “ah” steadily for about 5 seconds.';
  if(trialVal(task,x.res)==null||trialVal(task,x.res)===0)return task==='speech'||task==='glide'?'No clear voicing was found in this trial.':'Nothing usable was detected. Record again.';
  return'';
 }
 function best(task,sub){if(task==='vq')return null;const L=(st[task][sub]||[]).filter(x=>x.on);let b=null;for(const x of L){const v=trialVal(task,x.res);if(v!=null&&(b==null||v>trialVal(task,b.res)))b=x}return b}
 function summary(task){
  const B=s=>best(task,s);
  if(task==='mpt'){const b=B('a');if(!b)return null;const L=(st.mpt.a||[]).filter(x=>x.on).map(x=>r2(x.res.val));return{best:r2(b.res.val),trials:L,f0:r2(b.res.f0)}}
  if(task==='sz'){const s=B('s'),z=B('z');if(!s||!z)return s||z?{partial:true,smax:s&&r2(s.res.val),zmax:z&&r2(z.res.val)}:null;return{smax:r2(s.res.val),zmax:r2(z.res.val),ratio:z.res.val?r2(s.res.val/z.res.val):null,s:(st.sz.s||[]).filter(x=>x.on).map(x=>r2(x.res.val)),z:(st.sz.z||[]).filter(x=>x.on).map(x=>r2(x.res.val))}}
  if(task==='glide'){const b=B('g');if(!b||!b.res.st)return null;return{lo:r1(b.res.lo),hi:r1(b.res.hi),st:r1(b.res.st)}}
  if(task==='speech'){const b=B('sp');if(!b||!b.res.f0)return null;const r=b.res;return{f0:r1(r.f0),med:r1(r.med),sdST:r2(r.sdST),lo:r1(r.lo),hi:r1(r.hi),vpct:r1(r.vpct),cppsS:r2(r.cppsS)}}
  if(task==='vq'){const L=(st.vq.v||[]).filter(x=>x.on&&x.res.cpps!=null);if(!L.length)return null;const m=k=>{const a=L.map(x=>x.res[k]).filter(y=>y!=null);return a.length?avg(a):null};
   return{cpps:r2(m('cpps')),hnr:r2(m('hnr')),f0:r1(m('f0')),n:L.length,trials:L.map(x=>r2(x.res.cpps))}}
  if(task==='ddk'){const o={mode:DDKMODE};let any=false;for(const[k]of DDK){const b=B(k);if(b&&b.res.rate){o[k]=r2(b.res.rate);o[k+'_cv']=r1(b.res.cv);if(b.res.time)o[k+'_t']=r2(b.res.time);any=true}}return any?o:null}
 }
 function resultHtml(task){
  const s=summary(task);if(!s)return'<p class="small mut">Your result appears here after your first usable trial.</p>';
  const nm=NORM[task],sex=norm,ref=`<p class="mnorm">${[sex&&nm[sex],nm.all].filter(Boolean).map(esc).join(' ')}</p>`;
  let big='',extra='';
  if(task==='mpt'){big=fmtS(s.best);extra=`Longest of ${s.trials.length} trial${s.trials.length>1?'s':''}${s.f0?` · pitch ${Math.round(s.f0)} Hz`:''}`}
  if(task==='sz'){if(s.partial){big='–';extra=s.smax==null?'Now record /s/.':'Now record /z/.'}else{big=s.ratio==null?'–':s.ratio.toFixed(2);extra=`Longest /s/ ${fmtS(s.smax)} ÷ longest /z/ ${fmtS(s.zmax)}`+(s.ratio>=1.4?' · <b>at or above 1.4</b>':'')}}
  if(task==='glide'){big=r1(s.st)+' semitones';extra=`${Math.round(s.lo)} Hz (${note(s.lo)}) to ${Math.round(s.hi)} Hz (${note(s.hi)}) · about ${r1(s.st/12)} octaves`}
  if(task==='speech'){big=Math.round(s.f0)+' Hz';extra=`${note(s.f0)} · variability ${s.sdST.toFixed(1)} semitones · 90% of your pitch between ${Math.round(s.lo)} and ${Math.round(s.hi)} Hz${s.cppsS!=null?`<br><b>CPPS (speech): ${s.cppsS.toFixed(1)} dB</b>`:''}`}
  if(task==='vq'){big=s.cpps.toFixed(1)+' dB <span style="font-size:15px;font-weight:600">CPPS</span>';extra=`<b>HNR ${s.hnr!=null?s.hnr.toFixed(1)+' dB':'–'}</b> · average of ${s.n} trial${s.n>1?'s':''}${s.f0?` · pitch ${Math.round(s.f0)} Hz`:''}`}
  if(task==='ddk'){big='';const tm=DDKMODE==='time20';extra=`<p class="small mut" style="margin:0 0 6px">${tm?'Time for 20 syllables (for “puh-tuh-kuh”: 10 sequences)':'Syllables in the middle 5 s of a 7-s recording'}</p><table class="mddk"><thead><tr><th>Task</th>${tm?'<th>Time</th>':''}<th>Rate</th><th>Rhythm variability</th></tr></thead><tbody>`+DDK.map(([k,n,t])=>`<tr><td>${n} <span class="mut small">${t}</span></td>${tm?`<td style="white-space:nowrap">${s[k+'_t']!=null?s[k+'_t'].toFixed(2)+' s':'–'}</td>`:''}<td style="white-space:nowrap"><b>${s[k]!=null?r1(s[k]).toFixed(1)+' syll/s':'–'}</b></td><td>${s[k+'_cv']!=null?s[k+'_cv']+'%':'–'}</td></tr>`).join('')+'</tbody></table>'}
  return(big?`<div class="mbig">${big}</div>`:'')+`<div class="small">${extra}</div>`+ref;
 }
 function trialsHtml(task,sub){
  const L=st[task][sub]||[];if(!L.length)return'';
  const b=best(task,sub);
  return'<div class="mtr">'+L.map((x,i)=>{const v=trialVal(task,x.res),q=quality(x,task);return `<span class="mtrial${x.on?'':' off'}${x===b?' best':''}${x===st[task].view?' view':''}" title="${esc((x===st[task].view?'On screen. ':'')+(x===b?'Best trial. ':'')+(q||''))}"><button type="button" class="mplay" data-play="${task}|${sub}|${i}" aria-label="Show trial ${i+1}">${i+1}</button><b>${fmtVal(task,v)}</b>${x===b?'<span class="mbest">best</span>':''}${q?' ⚠':''}<button type="button" class="mx" data-tog="${task}|${sub}|${i}" aria-label="${x.on?'Leave out':'Use'} trial ${i+1}">${x.on?'×':'↺'}</button></span>`}).join('')+'</div>';
 }
 function renderTask(task){
  const t=T[task];
  for(const[sub]of t.sub){$('mtl-'+task+'-'+sub).innerHTML=trialsHtml(task,sub)}
  $('mres-'+task).innerHTML=resultHtml(task);
  const L=t.sub.flatMap(([s])=>(st[task][s]||[]).map(x=>[s,x]));const last=L[L.length-1];
  if(last&&!st[task].view)st[task].view=last[1];
  if(last&&L.every(([,x])=>x!==st[task].view))st[task].view=last[1];
  drawView(task);
  const s=summary(task);$('msave-'+task).disabled=!s||s.partial||!REMOTE&&!SESSION;
  renderSaved(task);
  if((task==='vq'||task==='speech')&&AC_DATA)renderAc();
 }
 function drawView(task){
  const x=st[task].view,box=$('mview-'+task);if(!x){box.classList.add('hide');return}
  box.classList.remove('hide');
  const q=quality(x,task);$('mq-'+task).textContent=q;$('mq-'+task).classList.toggle('hide',!q);
  const au=$('mp-'+task);if(au.dataset.u!==x.url){au.src=x.url;au.dataset.u=x.url;st[task].zoom=null}
  const dur=x.d.length/x.sr,z=st[task].zoom,a=z?z.a:0,b=z?z.b:dur;
  const c=$('ms-'+task);paintSpec(c,z?x.d.subarray(Math.floor(a*x.sr),Math.ceil(b*x.sr)):x.d,x.sr,a);overlay(c,task,x,a,b);
  $('mz-'+task).innerHTML=z?`<span>Showing ${a.toFixed(2)}–${b.toFixed(2)} s · play stays inside this part</span><button type="button" data-zoom="${task}|out">Zoom out</button><button type="button" data-zoom="${task}|all">Show all</button>`:'<span>Drag across the spectrogram to zoom in · click to jump there</span>';
  head(task);
 }
 /* playhead: a vertical line that follows the audio; inside a zoom, playback stays in the zoomed part */
 function head(task){
  const au=$('mp-'+task),x=st[task].view,ln=$('mh-'+task);if(!x||!ln)return;
  const dur=x.d.length/x.sr,z=st[task].zoom,a=z?z.a:0,b=z?z.b:dur,t=au.currentTime||0;
  if(z&&!au.paused&&t>=b-.01){au.pause();au.currentTime=a}
  const p=(t-a)/(b-a);ln.style.left=(p*100)+'%';ln.classList.toggle('hide',!(t>0&&p>=0&&p<=1));
  if(!au.paused)requestAnimationFrame(()=>head(task));
 }
 function spanAt(task,clientX){const c=$('ms-'+task),r=c.getBoundingClientRect(),x=st[task].view,dur=x.d.length/x.sr,z=st[task].zoom,a=z?z.a:0,b=z?z.b:dur;
  return Math.max(a,Math.min(b,a+(clientX-r.left)/r.width*(b-a)))}
 let drag=null;
 document.addEventListener('pointerdown',e=>{const c=e.target.closest('.mcanv');if(!c||e.button>0)return;const task=c.dataset.task;if(!st[task].view)return;
  drag={task,x0:e.clientX,t0:spanAt(task,e.clientX),moved:false};c.setPointerCapture(e.pointerId)});
 document.addEventListener('pointermove',e=>{if(!drag)return;const sel=$('msel-'+drag.task),c=$('ms-'+drag.task).getBoundingClientRect();
  if(Math.abs(e.clientX-drag.x0)>6)drag.moved=true;if(!drag.moved)return;
  const l=Math.max(c.left,Math.min(drag.x0,e.clientX)),r=Math.min(c.right,Math.max(drag.x0,e.clientX));sel.style.left=(l-c.left)+'px';sel.style.width=(r-l)+'px';sel.classList.remove('hide')});
 document.addEventListener('pointerup',e=>{if(!drag)return;const{task,t0,moved}=drag;drag=null;$('msel-'+task).classList.add('hide');
  const t1=spanAt(task,e.clientX),au=$('mp-'+task);
  if(moved&&Math.abs(t1-t0)>=.12){st[task].zoom={a:Math.min(t0,t1),b:Math.max(t0,t1)};au.currentTime=Math.min(t0,t1);drawView(task)}
  else{au.currentTime=t1;head(task)}});
 document.addEventListener('pointercancel',()=>{if(drag){$('msel-'+drag.task).classList.add('hide');drag=null}});
 document.addEventListener('play',e=>{const au=e.target;if(!au.id||!au.id.startsWith('mp-'))return;const task=au.id.slice(3),z=st[task].zoom;if(z&&(au.currentTime<z.a||au.currentTime>=z.b-.02))au.currentTime=z.a;head(task)},true);
 document.addEventListener('seeked',e=>{const au=e.target;if(au.id&&au.id.startsWith('mp-'))head(au.id.slice(3))},true);
 /* mark what was measured on top of the spectrogram */
 function overlay(c,task,x){
  const g=c.getContext('2d'),w=c.width,h=c.height,r=x.res,A=arguments[3]||0,B=arguments[4]||x.d.length/x.sr,dur=B-A,X=t=>(t-A)/dur*w;
  g.save();
  if(r.seg&&r.seg.e>=r.seg.s){const a=Math.max(0,X(r.seg.s*HOP)),b=Math.min(w,X((r.seg.e+1)*HOP));if(b>a){g.fillStyle='rgba(79,211,156,.22)';g.fillRect(a,18,b-a,h-18);g.fillStyle='#4fd39c';g.fillRect(a,h-5,b-a,5);g.font='600 12px "Hanken Grotesk"';g.fillText(fmtS(r.val),Math.min(w-50,a+6),34)}}
  if(r.track){g.strokeStyle='#ffd166';g.lineWidth=2;g.beginPath();let pen=false;const top=task==='glide'?1300:task==='mpt'?700:500,bot=50,ly=f=>h-(Math.log(f/bot)/Math.log(top/bot))*(h-24)-4;
   r.track.forEach((f,i)=>{const px=X(i*HOP+.02);if(f&&px>=-2&&px<=w+2){const Y=ly(f);pen?g.lineTo(px,Y):g.moveTo(px,Y);pen=true}else pen=false});g.stroke();
   g.fillStyle='#ffd166';g.font='11px "Hanken Grotesk"';g.fillText('pitch (yellow)',w-92,32)}
  if(r.base){const a=Math.max(0,Math.min(w,X(r.t0))),b=Math.max(0,Math.min(w,X(r.t1))),U=new Set(r.used);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,18,a,h-18);g.fillRect(b,18,w-b,h-18);
   for(const t of r.base.on){const px=X(t);if(px<0||px>w)continue;g.fillStyle=U.has(t)?'#4fd39c':'rgba(255,255,255,.35)';g.fillRect(px-1,18,2,h-18)}
   g.font='600 12px "Hanken Grotesk"';const lb=r.mode==='time20'?(r.few?'only '+r.base.on.length+' of '+r.target+' syllables':r.target+' syllables in '+(Math.round(r.time*100)/100).toFixed(2)+' s'):r.n+' syllables in the middle 5 s',tw=g.measureText(lb).width;const lx=Math.min(Math.max(a,0),w-tw-14);g.fillStyle='rgba(0,0,0,.75)';g.fillRect(lx+3,22,tw+10,18);g.fillStyle='#4fd39c';g.fillText(lb,lx+8,35)}
  g.restore();
 }
 function renderSaved(task){
  const L=(ME.meas||[]).filter(m=>m.task===task).slice(-3).reverse();
  $('msaved-'+task).innerHTML=L.length?'Saved: '+L.map(m=>`<span>${esc(new Date(m.created_at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))} · ${esc(savedLine(task,m.m))}</span>`).join(''):'';
 }
 function savedLine(task,m){if(!m)return'';
  if(task==='mpt')return fmtS(m.best);if(task==='vq')return'CPPS '+(m.cpps??'–')+' dB, HNR '+(m.hnr??'–')+' dB';if(task==='sz')return'ratio '+(m.ratio??'–');if(task==='glide')return r1(m.st)+' ST';if(task==='speech')return Math.round(m.f0)+' Hz';
  if(task==='ddk')return DDK.filter(([k])=>m[k]!=null).map(([k])=>({pa:'puh',ta:'tuh',ka:'kuh',ptk:'puh-tuh-kuh',la:'ee'})[k]+' '+r1(m[k]).toFixed(1)+'/s').join(', ');return''}
 async function save(task){
  const s=summary(task);if(!s||s.partial)return;const p={...s,norm:norm||null};
  $('msave-'+task).disabled=true;
  try{const r=await API.saveMeas(SESSION.token,task,p);if(r&&r.error){say(r.error==='limit'?'You have reached the saving limit for this task.':'Could not save: '+r.error);return}
   (ME.meas=ME.meas||[]).push({task,m:p,created_at:r.created_at||new Date().toISOString()});renderSaved(task);applySel();say('Saved. Your instructor can see these numbers; the recordings stay on this device.',true)}
  catch(e){say(e.status===0?MSG.network:'Could not save: '+e.message)}
  finally{$('msave-'+task).disabled=false}
 }

 /* ---------- page ---------- */
 function build(){
  $('mtasks').innerHTML=ORDER.map((k,i)=>{const t=T[k];return `<article class="mtask" id="mt-${k}"><div class="mhead"><span class="mnum">${i+1}</span><div><h3>${t.title}</h3><p class="mut">${t.why}</p></div></div>
  ${k==='ddk'?'<div class="mmode" role="group" aria-label="DDK method"><span>Method</span><button type="button" data-ddkmode="count5">Count in 5 s (7-s recording)</button><button type="button" data-ddkmode="time20">Time 20 syllables (stops by itself)</button></div>':''}
  <details class="mhow"${i===0?' open':''}><summary>Instructions</summary><ol id="mhow-${k}">${(typeof t.steps==='function'?t.steps():t.steps).map(s=>`<li>${s}</li>`).join('')}</ol></details>
  <div class="mbody"><div>${t.sub.map(([s,n])=>`<div class="msub"><div class="msubh">${t.sub.length>1?`<b>${n}</b>`:''}</div><div class="vctl"><button class="vrec mrec" id="mr-${k}-${s}" data-rec="${k}|${s}">● Record trial</button><span class="vtime" id="mt-${k}-${s}">${k==='ddk'&&DDKMODE==='count5'?'7.0':'0.0'} s</span><div class="vlev" aria-hidden="true"><i id="ml-${k}-${s}"></i></div></div><div id="mtl-${k}-${s}"></div></div>`).join('')}
   <div class="mview hide" id="mview-${k}"><p class="vwarn hide" id="mq-${k}"></p><div class="mcanv" data-task="${k}"><canvas id="ms-${k}" aria-label="Spectrogram of the selected trial. Drag to zoom, click to jump."></canvas><i class="mph hide" id="mh-${k}"></i><i class="msel hide" id="msel-${k}"></i></div><div class="mzoom small mut" id="mz-${k}"></div><audio id="mp-${k}" controls></audio></div></div>
   <div class="mresult"><div id="mres-${k}"></div><button class="pri" id="msave-${k}" data-save="${k}" disabled>Save result</button><div class="msaved small mut" id="msaved-${k}"></div></div></div></article>`}).join('');
 }
 /* checklist: which tasks are shown (remembered on this device); assignments can preset it */
 let SEL=LS.get('vlab:msel',null);
 function preset(tasks){const t=tasks.filter(k=>ORDER.includes(k));if(t.length){SEL=t;LS.set('vlab:msel',SEL)}}
 function applySel(){const on=SEL&&SEL.length?SEL:ORDER;let n=0;
  for(const k of ORDER){const el=$('mt-'+k);if(!el)continue;const show=on.includes(k);el.classList.toggle('hide',!show);if(show)el.querySelector('.mnum').textContent=++n}
  const saved=new Set((ME.meas||[]).map(m=>m.task));
  $('mpick').innerHTML='<span>Show</span>'+ORDER.map(k=>`<button type="button" data-pick="${k}" aria-pressed="${on.includes(k)}" class="${on.includes(k)?'on':''}">${on.includes(k)?'✓ ':''}${MLAB[k]}${saved.has(k)?' <i title="You have saved this one">●</i>':''}</button>`).join('')+`<button type="button" data-pick="all" class="mall">${on.length===ORDER.length?'Show all ✓':'Show all'}</button>`;
  const now=Date.now(),A=(ME.assign||[]).filter(a=>a.kind==='measure'&&Date.parse(a.opens_at)<=now).sort((a,b)=>Date.parse(a.due_at)-Date.parse(b.due_at));
  $('masg').innerHTML=A.map(a=>{const p=progress(a,ME.trials,ME.meas),closed=now>Date.parse(a.due_at);return `<div class="masg${p.done?' done':''}"><div><b>${esc(a.title)}</b> · due ${esc(fmtDue(a.due_at))}${closed&&!p.done?' · <span>deadline passed, work now counts as late</span>':''}${a.notes?`<br><span class="small">${esc(a.notes)}</span>`:''}</div><div class="mreq">${p.tasks.map(k=>`<span class="${p.ids.has(k)?'ok':''}">${p.ids.has(k)?'✓':'○'} ${MLAB[k]}</span>`).join('')}</div>${p.done?'<b class="mdone">Complete ✓</b>':`<button type="button" data-mpreset="${esc(a.id)}">Show only these</button>`}</div>`}).join('');
 }
 /* ---------- PVQD acoustics chart: CPPS/HNR of every database voice against the experts' severity ---------- */
 let AC_DATA=null,AC_KEY='v',AC_PICK=null;const AC_AUDIO=new Audio();
 const ACM={v:{i:0,name:'CPPS, sustained /a/',unit:'dB',cut:14.45,cutLab:'cut-off 14.45 dB'},s:{i:2,name:'CPPS, connected speech',unit:'dB',cut:9.33,cutLab:'cut-off 9.33 dB (Rainbow Passage)'},h:{i:1,name:'HNR, sustained /a/',unit:'dB',cut:null}};
 function myAc(){const sv=summary('vq'),ss=summary('speech'),last=t=>{const L=(ME.meas||[]).filter(m=>m.task===t);return L.length?L[L.length-1].m:null},lv=last('vq'),ls=last('speech');
  return{v:sv?sv.cpps:lv&&lv.cpps,h:sv?sv.hnr:lv&&lv.hnr,s:ss&&ss.cppsS!=null?ss.cppsS:ls&&ls.cppsS}}
 async function renderAc(){
  const box=$('acchart');if(!box)return;
  if(!AC_DATA){try{AC_DATA=await(await fetch('acoustics.json')).json()}catch(e){box.innerHTML='<p class="small mut">Could not load the PVQD acoustics.</p>';return}}
  if(!S.length){box.innerHTML='<p class="small mut">Loading…</p>';return}
  const M=ACM[AC_KEY],pts=S.map(x=>({id:x.id,x:x.m.sev,y:AC_DATA[x.id]&&AC_DATA[x.id][M.i]})).filter(p=>p.y!=null);
  const rated=new Set(ME.trials.map(t=>t.sid)),me=myAc()[AC_KEY];
  const ys=pts.map(p=>p.y).concat(me!=null?[me]:[]),y0=Math.floor(Math.min(...ys)-1),y1=Math.ceil(Math.max(...ys)+1);
  const W=680,H=380,L=52,Rm=16,T=18,B=46,X=v=>L+v/100*(W-L-Rm),Y=v=>T+(y1-v)/(y1-y0)*(H-T-B);
  const xs=pts.map(p=>p.x),yv=pts.map(p=>p.y),mx=avg(xs),my=avg(yv),r=xs.reduce((a,x,i)=>a+(x-mx)*(yv[i]-my),0)/Math.sqrt(xs.reduce((a,x)=>a+(x-mx)**2,0)*yv.reduce((a,y)=>a+(y-my)**2,0));
  let g=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${M.name} of ${pts.length} PVQD voices against expert severity">`;
  for(let v=0;v<=100;v+=20)g+=`<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H-B}" class="acg"/><text x="${X(v)}" y="${H-B+18}" text-anchor="middle" class="act">${v}</text>`;
  const st=(y1-y0)>20?5:2;for(let v=Math.ceil(y0/st)*st;v<=y1;v+=st)g+=`<line x1="${L}" x2="${W-Rm}" y1="${Y(v)}" y2="${Y(v)}" class="acg"/><text x="${L-8}" y="${Y(v)+4}" text-anchor="end" class="act">${v}</text>`;
  g+=`<text x="${(L+W-Rm)/2}" y="${H-6}" text-anchor="middle" class="acl">Experts' overall severity (CAPE-V, 0 = normal)</text><text transform="translate(14 ${(T+H-B)/2}) rotate(-90)" text-anchor="middle" class="acl">${M.name} (${M.unit})</text>`;
  if(M.cut!=null&&M.cut>y0&&M.cut<y1)g+=`<line x1="${L}" x2="${W-Rm}" y1="${Y(M.cut)}" y2="${Y(M.cut)}" class="accut"/><text x="${W-Rm-4}" y="${Y(M.cut)-6}" text-anchor="end" class="accutt">${M.cutLab}</text>`;
  for(const p of pts){const k=rated.has(p.id);g+=`<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${k?5.5:3.6}" class="${k?'acd on':'acd'}${AC_PICK===p.id?' pick':''}"${k?` data-acid="${p.id}" tabindex="0"`:''}><title>${k?p.id+' · severity '+Math.round(p.x)+' · '+p.y+' '+M.unit:'Rate this voice in the Library to unlock it'}</title></circle>`}
  if(me!=null)g+=`<line x1="${L}" x2="${W-Rm}" y1="${Y(me)}" y2="${Y(me)}" class="acme"/><text x="${L+6}" y="${Y(me)-6}" class="acmet">You: ${me.toFixed(1)} ${M.unit}</text>`;
  g+='</svg>';box.innerHTML=g;
  $('acstat').innerHTML=`${pts.length} voices · correlation with expert severity r = ${r.toFixed(2)} · <b>${[...rated].filter(id=>pts.some(p=>p.id===id)).length}</b> you have rated are bigger and can be played${me==null?' · record and keep a trial in '+(AC_KEY==='s'?'task “Speaking F0 and CPPS”':'task “Voice quality”')+' to see your own line':''}`;
  document.querySelectorAll('[data-ac]').forEach(b=>b.classList.toggle('on',b.dataset.ac===AC_KEY));
  showAcPick();
 }
 function showAcPick(){const e=$('acinfo');if(!AC_PICK||!BY[AC_PICK]){e.innerHTML='';return}const s=BY[AC_PICK],a=AC_DATA[AC_PICK]||[],t=ME.trials.filter(x=>x.sid===AC_PICK&&x.cv&&x.cv.sev!=null);
  e.innerHTML=`<div class="acpick"><button type="button" class="pri" data-acplay>${AC_AUDIO.dataset.id===AC_PICK&&!AC_AUDIO.paused?'■ Stop':'▶ Play'}</button><div><b>${esc(AC_PICK)}</b> · experts' severity <b>${Math.round(s.m.sev)}</b>${t.length?` · yours ${t[t.length-1].cv.sev}`:''}<br><span class="small">CPPS /a/ ${a[0]!=null?a[0]+' dB':'–'} · HNR ${a[1]!=null?a[1]+' dB':'–'} · CPPS speech ${a[2]!=null?a[2]+' dB':'–'} · ${esc(s.cat)}</span></div></div>`}
 document.addEventListener('click',e=>{
  const d=e.target.closest('[data-acid]');if(d){AC_PICK=d.dataset.acid;renderAc();return}
  const k=e.target.closest('[data-ac]');if(k){AC_KEY=k.dataset.ac;renderAc();return}
  if(e.target.closest('[data-acplay]')){if(AC_AUDIO.dataset.id===AC_PICK&&!AC_AUDIO.paused){AC_AUDIO.pause()}else{AC_AUDIO.src=BY[AC_PICK].audio;AC_AUDIO.dataset.id=AC_PICK;AC_AUDIO.play().catch(()=>{})}setTimeout(showAcPick,50)}
 });
 document.addEventListener('keydown',e=>{const d=e.target.closest&&e.target.closest('[data-acid]');if(d&&(e.key==='Enter'||e.key===' ')){e.preventDefault();AC_PICK=d.dataset.acid;renderAc()}});
 AC_AUDIO.addEventListener('ended',showAcPick);AC_AUDIO.addEventListener('pause',showAcPick);
 function enter(){
  if(!$('mtasks').children.length)build();
  applySel();renderAc();
  document.querySelectorAll('#mnorm button').forEach(b=>b.classList.toggle('on',b.dataset.n===norm));
  ddkModeUI();
  for(const k of ORDER)renderTask(k);
 }
 function ddkModeUI(){document.querySelectorAll('[data-ddkmode]').forEach(b=>{const on=b.dataset.ddkmode===DDKMODE;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.textContent=(on?'✓ ':'')+(b.dataset.ddkmode==='count5'?'Count in 5 s (7-s recording)':'Time 20 syllables (stops by itself)')});
  $('mhow-ddk').innerHTML=T.ddk.steps().map(s=>`<li>${s}</li>`).join('');
  for(const[sub]of T.ddk.sub){const e=$('mt-ddk-'+sub);if(e)e.textContent=(DDKMODE==='count5'?'7.0':'0.0')+' s'}}
 function setDdkMode(m){if(rec&&rec.task==='ddk')stop();DDKMODE=m;LS.set('vlab:ddkmode',m);
  for(const[sub]of T.ddk.sub)for(const x of(st.ddk[sub]||[]))x.res=ddkApply(x.res.base,sub);
  ddkModeUI();renderTask('ddk')}
 document.addEventListener('click',e=>{
  const r=e.target.closest('[data-rec]');if(r){const[t,s]=r.dataset.rec.split('|');start(t,s);return}
  const p=e.target.closest('[data-play]');if(p){const[t,s,i]=p.dataset.play.split('|');st[t].view=st[t][s][+i];for(const[sb]of T[t].sub)$('mtl-'+t+'-'+sb).innerHTML=trialsHtml(t,sb);drawView(t);return}
  const zb=e.target.closest('[data-zoom]');if(zb){const[t,how]=zb.dataset.zoom.split('|'),x=st[t].view,z=st[t].zoom;if(!x)return;const dur=x.d.length/x.sr;
   if(how==='all'||!z)st[t].zoom=null;else{const m=(z.a+z.b)/2,hw=Math.min(dur/2,(z.b-z.a));const a=Math.max(0,m-hw),b=Math.min(dur,m+hw);st[t].zoom=b-a>=dur-.01?null:{a,b}}drawView(t);return}
  const x=e.target.closest('[data-tog]');if(x){const[t,s,i]=x.dataset.tog.split('|');const tr=st[t][s][+i];tr.on=!tr.on;renderTask(t);return}
  const sv=e.target.closest('[data-save]');if(sv){save(sv.dataset.save);return}
  const dm=e.target.closest('[data-ddkmode]');if(dm){setDdkMode(dm.dataset.ddkmode);return}
  const pk=e.target.closest('[data-pick]');if(pk){const k=pk.dataset.pick;let on=SEL&&SEL.length?SEL.slice():ORDER.slice();
   if(k==='all')on=ORDER.slice();else if(on.length===ORDER.length)on=[k];else if(on.includes(k)){if(on.length>1)on=on.filter(x=>x!==k)}else on=ORDER.filter(x=>x===k||on.includes(x));
   SEL=on;LS.set('vlab:msel',SEL);applySel();return}
  const mp=e.target.closest('[data-mpreset]');if(mp){const a=(ME.assign||[]).find(x=>x.id===mp.dataset.mpreset);if(a){preset(a.sample_ids||[]);applySel()}return}
  const n=e.target.closest('#mnorm button');if(n){norm=n.dataset.n===norm?'':n.dataset.n;LS.set('vlab:normsex',norm);document.querySelectorAll('#mnorm button').forEach(b=>b.classList.toggle('on',b.dataset.n===norm));for(const k of ORDER)$('mres-'+k).innerHTML=resultHtml(k)}
 });
 return{enter,preset,renderAc,stopAc:()=>{AC_AUDIO.pause()},stopIfRecording:()=>{if(rec)stop()},AN,frames,summary,_st:st,DDK,ORDER,savedLine,cpps,hnrOf};
})();

window.VLabMeasure=Measure; /* exposed for automated tests */
/* ---------- instructor view: measures tab ---------- */
const MeasureAdmin=(()=>{
 const f1=x=>x==null?null:Math.round(x*10)/10;
 const cols=[['mpt','MPT (s)',m=>f1(m.best)],['vq','CPPS vowel (dB)',m=>f1(m.cpps)],['vq','HNR (dB)',m=>f1(m.hnr)],['sz','s/z ratio',m=>m.ratio],['glide','Pitch range (ST)',m=>f1(m.st)],['glide','Glide low–high (Hz)',m=>m.lo!=null?Math.round(m.lo)+'–'+Math.round(m.hi):null],['speech','Speaking F0 (Hz)',m=>m.f0!=null?Math.round(m.f0):null],['speech','F0 variability (ST)',m=>f1(m.sdST)],['speech','CPPS speech (dB)',m=>f1(m.cppsS)],['ddk','AMR puh (/s)',m=>f1(m.pa)],['ddk','AMR tuh (/s)',m=>f1(m.ta)],['ddk','AMR kuh (/s)',m=>f1(m.ka)],['ddk','SMR puh-tuh-kuh (/s)',m=>f1(m.ptk)],['ddk','Laryngeal ee (/s)',m=>f1(m.la)],['ddk','DDK method',m=>m.mode==='time20'?'Time 20 syllables':m.mode?'Count in 5 s':null]];
 let rows=[],sec='section';
 function build(D,secName){
  sec=secName||'section';const M=D.measures||[];
  rows=D.students.map(s=>{const mine=M.filter(m=>m.no===s.no);const last={};for(const m of mine)last[m.task]=m;
   return{no:s.no,name:s.name,norm:(mine.find(m=>m.m&&m.m.norm)||{m:{}}).m.norm||'',vals:cols.map(([t,,f])=>last[t]?f(last[t].m||{}):null),n:mine.length,when:mine.length?mine[mine.length-1].created_at:null}});
 }
 function render(D,secName){
  build(D,secName);const box=$('mtab');if(!box)return;
  const done=rows.filter(r=>r.n).length;
  const med=cols.map((_,j)=>{const v=rows.map(r=>r.vals[j]).filter(x=>typeof x==='number').sort((a,b)=>a-b);if(!v.length)return null;const n=v.length,m=n%2?v[(n-1)/2]:(v[n/2-1]+v[n/2])/2;return j===1?Math.round(m*100)/100:Math.round(m*10)/10});
  $('msum').innerHTML=`<span><b>${done}</b> of ${rows.length} students saved at least one measure</span>`;
  /* class distribution: one strip per measure, each dot a student, line at the median (for showing in class) */
  const strips=cols.map((c,j)=>{const v=rows.map(r=>r.vals[j]).filter(x=>typeof x==='number');if(v.length<1)return'';const lo=Math.min(...v),hi=Math.max(...v),pad=(hi-lo)*.08||1,a=lo-pad,b=hi+pad,W=260,X=x=>8+(x-a)/(b-a)*(W-16);
   const sv=v.slice().sort((p,q)=>p-q),md=sv.length%2?sv[(sv.length-1)/2]:(sv[sv.length/2-1]+sv[sv.length/2])/2,seen={};
   const dots=v.map(x=>{const k=Math.round(X(x)/6);seen[k]=(seen[k]||0)+1;return`<circle cx="${X(x).toFixed(1)}" cy="${30-(seen[k]-1)*7}" r="3.6"/>`}).join('');
   return`<div class="mstrip"><b>${c[1]}</b><span>n = ${v.length} · median <b>${Math.round(md*100)/100}</b> · ${Math.round(lo*100)/100}–${Math.round(hi*100)/100}</span><svg viewBox="0 0 ${W} 44"><line x1="8" x2="${W-8}" y1="36" y2="36" class="msax"/><line x1="${X(md)}" x2="${X(md)}" y1="4" y2="40" class="msmd"/>${dots}</svg></div>`}).join('');
  $('mdist').innerHTML=strips?`<h3 style="margin:18px 0 8px">Class distribution</h3><div class="mstrips">${strips}</div>`:'';
  box.innerHTML='<thead><tr><th>Student no.</th><th>Name</th><th>Norms</th>'+cols.map(c=>`<th>${c[1]}</th>`).join('')+'<th>Last saved</th></tr></thead><tbody>'+
   `<tr class="mmed"><td colspan="3"><b>Section median</b></td>${med.map(v=>`<td><b>${v??'–'}</b></td>`).join('')}<td></td></tr>`+
   rows.map(r=>`<tr><td>${esc(r.no)}</td><td dir="auto">${esc(r.name)}</td><td>${r.norm==='F'?'Female':r.norm==='M'?'Male':'–'}</td>${r.vals.map(v=>`<td>${v??'–'}</td>`).join('')}<td>${r.when?esc(new Date(r.when).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})):'–'}</td></tr>`).join('')+'</tbody>';
 }
 function csv(){
  const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const lines=[['Student no','Name','Norms',...cols.map(c=>c[1]),'Last saved'],...rows.map(r=>[r.no,r.name,r.norm,...r.vals,r.when?new Date(r.when).toLocaleString('en-GB'):''])].map(l=>l.map(q).join(','));
  const u=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=(sec+' - voice measures').replace(/[^\p{L}\p{N} _-]+/gu,' ').replace(/\s+/g,' ').trim()+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
 }
 document.addEventListener('click',e=>{if(e.target.closest('#mcsv'))csv()});
 return{render};
})();


route();
(async()=>{
 try{S=(await(await fetch('samples.json')).json()).map(prep);for(const s of S)BY[s.id]=s;expertRetest()}catch(e){document.body.insertAdjacentHTML('afterbegin','<p style="padding:12px;background:#d03f2b;color:#fff;margin:0">Could not load the sample data. Reload the page.</p>')}
 if(SESSION){try{await loadState();flush()}catch(e){if(e.status===401||/invalid_session/.test(e.message)){expire();return}setSync('Offline · showing work saved on this device')}}
 const hot=window.claude?.hot;
 hot?.snapshot(()=>cur&&!cur.done&&SESSION?{u:SESSION.student_no,sid:cur.sid,cv:cur.cv,gr:cur.gr,mode:cur.mode,retest:cur.retest,tier:cur.tier}:{});
 const restore=d=>{if(d&&d.sid&&SESSION&&d.u===SESSION.student_no&&BY[d.sid]){startRate(BY[d.sid],{mode:d.mode,retest:d.retest,tier:d.tier});Object.assign(cur.cv,d.cv);Object.assign(cur.gr,d.gr);for(const k in d.cv){const i=$('cv-'+k);if(i){i.value=d.cv[k];$('cvv-'+k).textContent=d.cv[k];$('cvv-'+k).classList.remove('unset')}}for(const k in d.gr)$('grf').querySelector(`[data-g="${k}"][data-v="${d.gr[k]}"]`)?.classList.add('on');checkReady()}else route()};
 hot?.ready?hot.ready(restore):restore(hot?.data);
})();
}
