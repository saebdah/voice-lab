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
 async state(tok){const no=tok.slice(6);const now=Date.now();return{recordings:LS.get('vlab:demo:r:'+no,[]),max_recordings:2,trials:LS.get('vlab:demo:t:'+no,[]),assignments:[{id:'demo',title:'Demo assignment · 5 guided samples',notes:'Preview only. Real assignments come from the instructor dashboard.',kind:'guided',n_required:5,sample_ids:[],opens_at:new Date(now-864e5).toISOString(),due_at:new Date(now+6*864e5).toISOString()}]}},
 async saveRec(tok,p){const no=tok.slice(6),k='vlab:demo:r:'+no,a=LS.get(k,[]);if(a.length>=2)return{error:'limit',max:2};const row={...p,created_at:new Date().toISOString()};a.push(row);LS.set(k,a);return{created_at:row.created_at}},
 async submit(tok,p){const no=tok.slice(6),k='vlab:demo:t:'+no,a=LS.get(k,[]);const row={...p,created_at:new Date().toISOString()};a.push(row);LS.set(k,a);return{created_at:row.created_at}},
 async logout(){}
};
const API=REMOTE?{
 login:(c,n,p)=>rpc('student_login',{p_code:c,p_no:n,p_pin:p??null}),
 state:t=>rpc('student_state',{p_token:t}),
 submit:(t,p)=>rpc('submit_trial',{p_token:t,p}),
 saveRec:(t,p)=>rpc('submit_recording',{p_token:t,p}),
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
 ME.assign=st.assignments||[];
 ME.recs=st.recordings||[];MAXREC=st.max_recordings??2;
 if(st.name)SESSION.name=st.name;
}

/* ================= assignments ================= */
function progress(a,trials){
 const o=Date.parse(a.opens_at),d=Date.parse(a.due_at),list=a.sample_ids||[];
 const ok=t=>!t.retest&&t.t>=o&&(a.kind!=='guided'||t.mode==='guided')&&(a.kind!=='list'||list.includes(t.sid));
 const on=new Set(),late=new Set();
 for(const t of trials)if(ok(t))(t.t<=d?on:late).add(t.sid);
 for(const s of on)late.delete(s);
 const need=a.kind==='list'?list.length:a.n_required;
 return{on:on.size,late:late.size,need,done:on.size>=need,doneLate:on.size<need&&on.size+late.size>=need,ids:new Set([...on,...late])};
}
function renderAssign(){
 const now=Date.now(),A=ME.assign.slice().sort((a,b)=>Date.parse(a.due_at)-Date.parse(b.due_at));
 if(!A.length){$('hasg').innerHTML='';return}
 $('hasg').innerHTML='<h2 style="margin-top:20px">Assignments</h2><div class="asg">'+A.map(a=>{
  const p=progress(a,ME.trials),o=Date.parse(a.opens_at),d=Date.parse(a.due_at),closed=now>d,soon=now<o;
  const pct=Math.min(100,Math.round(100*p.on/Math.max(1,p.need)));
  const status=p.done?'Complete ✓':soon?'Opens '+fmtDue(a.opens_at):closed?(p.doneLate?'Completed late':'Deadline passed · late work is marked late'):`${p.need-p.on} to go · due ${rel(d-now)}`;
  const what=a.kind==='list'?`Rate the ${p.need} samples chosen for you`:a.kind==='guided'?`Rate ${p.need} samples in guided practice`:`Rate ${p.need} different samples`;
  return `<div class="as${p.done?' done':''}${closed&&!p.done?' closed':''}"><div><h3>${esc(a.title)}</h3><p>${what} · deadline <b>${esc(fmtDue(a.due_at))}</b></p>${a.notes?`<p>${esc(a.notes)}</p>`:''}<p><b>${p.on} / ${p.need}</b>${p.late?` (+${p.late} late)`:''} · ${esc(status)}</p></div><div>${soon||p.done?'':`<button data-asg="${esc(a.id)}">${p.on?'Continue':'Start'}</button>`}</div><div class="bar"><i style="width:${pct}%"></i></div></div>`}).join('')+'</div>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-asg]');if(!b)return;ACTIVE=ME.assign.find(a=>a.id===b.dataset.asg)||null;cur=null;nextSample()});

/* ================= data ================= */
function prep(s){s.m={};s.lo={};s.hi={};for(const k in s.r){const v=s.r[k].map(x=>x[2]);s.m[k]=mean(v);s.lo[k]=Math.min(...v);s.hi[k]=Math.max(...v)}s.diff=s.sd<7?1:s.sd<13?2:3;return s}
function expertRetest(){const d=[];for(const s of S){const r=s.r.sev;for(const a of r)if(a[1]===1){const b=r.find(x=>x[0]===a[0]&&x[1]===2);if(b)d.push(Math.abs(a[2]-b[2]))}}EXPRT=mean(d)}

/* ================= routing ================= */
const VIEWS=['login','home','rate','reveal','library','profile','instructor','guide','voice'];
function show(v){for(const x of VIEWS)$('v-'+x).classList.toggle('hide',x!==v);document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+v||(v==='rate'||v==='reveal')&&a.hash==='#practice'));window.scrollTo(0,0)}
function header(){
 const w=$('who');w.textContent='';
 if(!SESSION){$('nav').classList.add('hide');return}
 $('nav').classList.remove('hide');
 w.append(SESSION.student_no+' · '+SESSION.section+' · ');
 const a=document.createElement('a');a.href='#';a.textContent='Sign out';a.style.color='#fff';
 a.onclick=async e=>{e.preventDefault();if(LS.get(obKey(),[]).length){setSync('Saving before sign-out…');await flush();if(LS.get(obKey(),[]).length){setSync('Some ratings could not be saved yet. Connect to the internet, then sign out.');return}}API.logout(SESSION.token);ME={trials:[],assign:[],recs:[]};cur=null;ACTIVE=null;expire()};
 w.append(a);
}
function route(){
 const h=location.hash.slice(1)||'home';
 if(h==='instructor'){header();show('instructor');Admin.enter();return}
 if(h==='guide'){header();renderGuide();show('guide');return}
 header();
 if(!SESSION){show('login');return}
 if(!S.length){show('home');return}
 if(h==='practice'){if(cur&&!cur.done){show('rate');drawPlayer()}else if(cur&&cur.done){show('reveal');renderReveal()}else nextSample();return}
 if(h==='library'){renderLib();show('library');return}
 if(h==='voice'){show('voice');Voice.enter();return}
 if(h==='profile'){show('profile');renderProfile();return}
 renderHome();show('home');
}
addEventListener('hashchange',()=>{if(location.hash!=='#voice')Voice.stopIfRecording();route()});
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
 const firsts=ME.trials.filter(t=>t.cv&&t.cv.sev!=null&&!t.retest&&BY[t.sid]);
 const d=firsts.map(t=>Math.abs(t.cv.sev-BY[t.sid].m.sev));
 const allD=[];for(const t of firsts)for(const[k]of CV)if(t.cv[k]!=null)allD.push(Math.abs(t.cv[k]-BY[t.sid].m[k]));
 const gr=ME.trials.filter(t=>t.gr&&t.gr.G!=null&&!t.retest&&BY[t.sid]).map(t=>Math.abs(t.gr.G-BY[t.sid].m.G)<=.5);
 return{n:new Set(ME.trials.map(t=>t.sid)).size,sev:d.length?r1(mean(d)):null,w10:allD.length?Math.round(100*allD.filter(x=>x<=10).length/allD.length):null,g:gr.length?Math.round(100*gr.filter(Boolean).length/gr.length):null};
}
function statsHtml(m){return[[m.n,'samples rated (of 296)'],[m.w10==null?'–':m.w10+'%','CAPE-V ratings within 10 points'],[m.sev==null?'–':m.sev,'average distance on severity'],[m.g==null?'–':m.g+'%','GRBAS grades within half a point']].map(([b,s])=>`<div class="stat"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}
function renderHome(){const m=summary();$('hgreet').textContent=m.n?'Welcome back.':'Welcome to the lab.';$('hsub').textContent=m.n?'Pick up where you left off.':'Start with guided practice: the first voices are ones the experts agreed on closely.';renderAssign();$('hstats').innerHTML=statsHtml(m)}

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
  const cand=firsts.slice(0,-4).filter(t=>!done.has(t.sid));
  if(cand.length){startRate(BY[cand[Math.floor(Math.random()*cand.length)].sid],{mode:'guided',retest:true});return}
 }
 let tier=1;const rec=firsts.filter(t=>t.cv&&t.cv.sev!=null);
 for(const lv of[1,2]){const at=rec.filter(t=>BY[t.sid].diff===lv).slice(-6);if(at.length>=5&&at.filter(t=>Math.abs(t.cv.sev-BY[t.sid].m.sev)<=10).length>=3)tier=lv+1}
 let pool=S.filter(s=>!rated.has(s.id)&&s.diff===tier);
 if(!pool.length)pool=S.filter(s=>!rated.has(s.id));
 if(!pool.length)pool=S;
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
 if(ACTIVE){const p=progress(ACTIVE,ME.trials);tag=ACTIVE.title+' · '+p.on+'/'+p.need}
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
 for(let i=0;i<n;i++){const v=PEAKS&&cur&&PEAKS.id===cur.sid?PEAKS.v[Math.floor(i/n*PEAKS.v.length)]:.25+.2*Math.abs(Math.sin(i*.7));const bh=Math.max(2,v*h*.92);g.fillStyle=i/n<p?'#e5462a':'rgba(255,255,255,.35)';g.fillRect(i*4,(h-bh)/2,2.4,bh)}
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
 cur.done=true;cur.trial=t;show('reveal');renderReveal();
});

/* ================= reveal ================= */
const cat=m=>m<.6?'normal':m<1.6?'mild':m<2.6?'moderate':'severe';
function renderReveal(){
 const s=BY[cur.sid],t=cur.trial;
 $('vtitle').textContent=(cur.retest?'Hidden re-rating: ':'')+'Sample '+s.id;
 $('vnext').textContent=ACTIVE&&ACTIVE.kind==='list'?'Next assigned sample':'Next sample';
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
$('vnext').addEventListener('click',()=>{aud.pause();const m=cur&&cur.mode;cur=null;if(m==='library')location.hash='library';else nextSample()});
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}for(let len=2;len<=n;len<<=1){const a=-2*Math.PI/len,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let j=0;j<len/2;j++){const ur=re[i+j],ui=im[i+j],vr=re[i+j+len/2]*cr-im[i+j+len/2]*ci,vi=re[i+j+len/2]*ci+im[i+j+len/2]*cr;re[i+j]=ur+vr;im[i+j]=ui+vi;re[i+j+len/2]=ur-vr;im[i+j+len/2]=ui-vi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
async function drawSpec(s){
 const c=$('spec');if(!c.clientWidth)return;specLoading(c);
 let b;try{b=await decode(s)}catch(e){return}
 if(!cur||cur.sid!==s.id)return;
 paintSpec(c,b.getChannelData(0),b.sampleRate);
}
function specLoading(c){const w=c.clientWidth,h=c.clientHeight;c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#0b0a10';g.fillRect(0,0,w,h);g.fillStyle='#bbb';g.font='13px Inter';g.fillText('Loading…',12,22)}
function paintSpec(c,d,sr){
 const w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=w;c.height=h;const g=c.getContext('2d');
 const N=1024,bins=Math.floor(8000/sr*N),cols=w,hop=Math.max(1,Math.floor((d.length-N)/cols)),dur=d.length/sr;
 const img=g.createImageData(cols,h),win=new Float32Array(N).map((_,i)=>.5-.5*Math.cos(2*Math.PI*i/(N-1)));
 const mags=[];let mx=-1e9;
 for(let x=0;x<cols;x++){const re=new Float32Array(N),im=new Float32Array(N),o=x*hop;for(let i=0;i<N;i++)re[i]=(d[o+i]||0)*win[i];fft(re,im);const col=new Float32Array(bins);for(let k=0;k<bins;k++){col[k]=10*Math.log10(re[k]*re[k]+im[k]*im[k]+1e-12);if(col[k]>mx)mx=col[k]}mags.push(col)}
 for(let x=0;x<cols;x++)for(let y=0;y<h;y++){const k=Math.floor((h-1-y)/h*bins),v=Math.max(0,Math.min(1,(mags[x][k]-mx+70)/70)),p=(y*cols+x)*4;img.data[p]=Math.round(255*Math.min(1,v*1.5));img.data[p+1]=Math.round(255*Math.max(0,v*1.6-.6));img.data[p+2]=Math.round(255*(v<.35?v*1.4:Math.max(0,.49-(v-.35)*1.2)));img.data[p+3]=255}
 g.putImageData(img,0,0);g.fillStyle='rgba(255,255,255,.75)';g.font='12px Inter';for(const f of[2000,4000,6000])g.fillText(f/1000+' kHz',6,h-f/8000*h+4);const stp=dur>30?10:dur>12?5:dur>4?1:.5;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,0,w,18);g.fillStyle='rgba(255,255,255,.85)';g.textAlign='center';for(let t=stp;t<dur-stp/3;t+=stp){const x=t/dur*w;g.fillRect(x,0,1,4);g.fillText((Math.round(t*10)/10)+' s',x,13)}g.textAlign='start';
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
 const L=S.filter(s=>(!q||s.id.includes(q))&&(!d||s.diff==d)&&(!st||(st==='done')===done.has(s.id)));
 $('lcount').textContent=L.length+' samples';
 $('lgrid').innerHTML=L.map(s=>{const k=done.has(s.id);const info=k||showc?`${s.sex==='F'?'Female':s.sex==='M'?'Male':''}${s.age?', '+s.age:''} · ${esc(s.cat)}`:'Clinical info hidden';return `<button class="smp${k?' done':''}" data-sid="${esc(s.id)}"><b>${esc(s.id)}</b><span class="dots">${'●'.repeat(s.diff)}</span><span>${info}</span>${k?'<span>✓ rated</span>':''}</button>`}).join('');
}
$('lgrid').addEventListener('click',e=>{const b=e.target.closest('[data-sid]');if(b){ACTIVE=null;startRate(BY[b.dataset.sid],{mode:'library'})}});

/* ================= profile ================= */
function renderProfile(){
 $('pstats').innerHTML=statsHtml(summary());
 const F=ME.trials.filter(t=>!t.retest&&t.cv&&BY[t.sid]);
 $('pbias').innerHTML=CV.map(([k,n])=>{const d=F.filter(t=>t.cv[k]!=null).map(t=>t.cv[k]-BY[t.sid].m[k]);if(!d.length)return `<div class="brow"><span>${n}</span><div class="bt"><span class="z"></span></div><span class="v mut">no data</span></div>`;const b=mean(d),w=Math.min(50,Math.abs(b)/40*50);return `<div class="brow"><span>${n}</span><div class="bt"><span class="z"></span><span class="b${b<0?' neg':''}" style="${b<0?'right:50%':'left:50%'};width:${w}%"></span></div><span class="v">${b>0?'+':''}${r1(b)} <span class="mut small">n=${d.length}</span></span></div>`}).join('');
 drawTrend(F.filter(t=>t.cv.sev!=null).map(t=>Math.abs(t.cv.sev-BY[t.sid].m.sev)));
 const R=ME.trials.filter(t=>t.retest&&t.cv&&t.cv.sev!=null).map(t=>{const f=ME.trials.find(x=>x.sid===t.sid&&!x.retest&&x.cv&&x.cv.sev!=null);return f?Math.abs(f.cv.sev-t.cv.sev):null}).filter(x=>x!=null);
 $('pretest').innerHTML=R.length?`<b>Your consistency:</b> on ${R.length} hidden re-rating${R.length>1?'s':''}, your severity changed by ${r1(mean(R))} points on average. The PVQD experts changed by ${r1(EXPRT)} points when they re-rated their own samples.`:`<b>Consistency:</b> during guided practice some voices come back later without warning. Your re-rating consistency will appear here after the first one.`;
 const H=[...ME.trials].filter(t=>BY[t.sid]).reverse().slice(0,60);
 $('phist').innerHTML='<thead><tr><th>When</th><th>Sample</th><th>Type</th><th>Severity: you / experts</th><th>G: you / experts</th></tr></thead><tbody>'+H.map(t=>{const s=BY[t.sid];return `<tr><td>${esc(new Date(t.t).toLocaleString('en-GB'))}${t.pending?' · saving':''}</td><td>${esc(t.sid)}</td><td>${t.retest?'Re-rating':t.mode==='guided'?'Guided':t.mode==='list'?'Assigned':'Library'}</td><td>${t.cv&&t.cv.sev!=null?t.cv.sev+' / '+Math.round(s.m.sev):'–'}</td><td>${t.gr&&t.gr.G!=null?t.gr.G+' / '+r1(s.m.G):'–'}</td></tr>`}).join('')+'</tbody>';
}
function drawTrend(d){
 const c=$('trend'),w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=w*devicePixelRatio;c.height=h*devicePixelRatio;const g=c.getContext('2d');g.scale(devicePixelRatio,devicePixelRatio);
 g.font='12px Inter';g.fillStyle=getComputedStyle(document.body).color;
 if(d.length<5){g.globalAlpha=.6;g.fillText('Rate at least 5 samples to see a trend.',8,h/2);return}
 const ma=d.map((_,i)=>i<4?null:mean(d.slice(i-4,i+1))).filter(x=>x!=null);const top=Math.max(30,...ma);
 const X=i=>34+i/(Math.max(1,ma.length-1))*(w-44),Y=v=>10+(1-v/top)*(h-30);
 g.strokeStyle='rgba(127,127,127,.35)';g.beginPath();g.moveTo(34,Y(10));g.lineTo(w-10,Y(10));g.stroke();g.globalAlpha=.7;g.fillText('10',8,Y(10)+4);g.fillText(Math.round(top),8,Y(top)+8);g.globalAlpha=1;
 g.strokeStyle='#e5462a';g.lineWidth=2.5;g.beginPath();ma.forEach((v,i)=>i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v)));g.stroke();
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
  await loadOverview();
 }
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
  D.tr=D.trials.map(r=>({...fromRow(r),no:r.no}));
  renderProg();renderAsgList();renderRoster();renderSettings();
 }
 /* tabs */
 function tab(t){document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));for(const x of['prog','asg','ros','set'])$('t-'+x).classList.toggle('hide',x!==t)}
 document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)tab(b.dataset.t)});
 /* progress */
 function rowsFor(aid){
  const a=D.assignments.find(x=>x.id===aid);
  return D.students.map(st=>{
   const T=D.tr.filter(t=>t.no===st.no);const F=T.filter(t=>!t.retest&&t.cv&&t.cv.sev!=null&&BY[t.sid]);
   const dist=F.map(t=>Math.abs(t.cv.sev-BY[t.sid].m.sev));
   const last=T.length?Math.max(...T.map(t=>t.t)):null;
   const RC=(D.recordings||[]).filter(r=>r.no===st.no);
   const base={recs:RC.length,recLast:RC.length?Math.max(...RC.map(r=>Date.parse(r.created_at))):null,no:st.no,name:st.name||'',pin:st.pin,n:new Set(T.map(t=>t.sid)).size,w10:dist.length?Math.round(100*dist.filter(x=>x<=10).length/dist.length):null,dist:dist.length?r1(mean(dist)):null,plays:T.length?r1(mean(T.map(t=>t.plays||0))):null,mins:Math.round(T.reduce((x,t)=>x+(t.sec||0),0)/60),last:Math.max(last||0,RC.length?Math.max(...RC.map(r=>Date.parse(r.created_at))):0)||null};
   if(!a)return{...base,status:T.length?'Active':'Not started',cls:T.length?'c-prog':'c-none'};
   const p=progress(a,T);
   const st2=p.done?['Complete','c-ok']:p.doneLate?['Complete (late)','c-late']:p.on+p.late>0?['In progress','c-prog']:['Not started','c-none'];
   return{...base,on:p.on,late:p.late,need:p.need,status:st2[0],cls:st2[1]};
  });
 }
 function renderProg(){
  const sel=$('pasg'),prev=sel.value;
  sel.innerHTML='<option value="">All activity (no assignment)</option>'+D.assignments.map(a=>`<option value="${esc(a.id)}">${esc(a.title)} · due ${esc(fmtShort(a.due_at))}</option>`).join('');
  if(prev&&D.assignments.some(a=>a.id===prev))sel.value=prev;else if(D.assignments.length){const now=Date.now();const up=D.assignments.find(a=>Date.parse(a.due_at)>now)||D.assignments[D.assignments.length-1];sel.value=up.id}
  drawProg();
 }
 $('pasg').addEventListener('change',drawProg);
 function drawProg(){
  const aid=$('pasg').value,R=rowsFor(aid),a=D.assignments.find(x=>x.id===aid);
  const cnt={};for(const r of R)cnt[r.status]=(cnt[r.status]||0)+1;
  $('psum').innerHTML=Object.entries(cnt).map(([k,v])=>`<span class="chip ${R.find(r=>r.status===k).cls}">${v} · ${esc(k)}</span>`).join('')+(a?`<span class="small mut">Deadline ${esc(fmtDue(a.due_at))} · ${a.kind==='list'?a.sample_ids.length+' assigned samples':a.n_required+' samples'+(a.kind==='guided'?' in guided practice':'')}</span>`:'');
  $('ptab').innerHTML=`<thead><tr><th>#</th><th>Student no.</th><th>Name</th>${a?'<th>Done</th>':''}<th>Status</th><th>Samples rated (all)</th><th>Severity within 10</th><th>Mean distance</th><th>Avg plays</th><th>Minutes</th><th>My voice saves</th><th>Last activity</th></tr></thead><tbody>`+
   R.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.no)}</td><td dir="auto">${esc(r.name)}</td>${a?`<td><b>${r.on}/${r.need}</b>${r.late?` <span class="small mut">+${r.late} late</span>`:''}</td>`:''}<td><span class="chip ${r.cls}">${esc(r.status)}</span>${r.pin?'':'<br><span class="small mut">no PIN yet</span>'}</td><td>${r.n}</td><td>${r.w10==null?'–':r.w10+'%'}</td><td>${r.dist??'–'}</td><td>${r.plays??'–'}</td><td>${r.mins}</td><td>${r.recs?r.recs+' / '+(D.max_recordings??2):'–'}</td><td>${r.last?esc(fmtShort(new Date(r.last).toISOString())):'–'}</td></tr>`).join('')+'</tbody>';
  const per={};for(const t of D.tr)if(!t.retest&&t.cv&&t.cv.sev!=null&&BY[t.sid])(per[t.sid]=per[t.sid]||[]).push(t.cv.sev-BY[t.sid].m.sev);
  const hard=Object.entries(per).filter(([,v])=>v.length>=2).map(([k,v])=>[k,mean(v),v.length]).sort((x,y)=>Math.abs(y[1])-Math.abs(x[1])).slice(0,10);
  $('phard').innerHTML=hard.length?`<thead><tr><th>Sample</th><th>Section bias</th><th>Students</th><th>Expert mean</th><th>Expert SD</th></tr></thead><tbody>${hard.map(([k,b,n])=>`<tr><td>${esc(k)}</td><td>${b>0?'+':''}${r1(b)}</td><td>${n}</td><td>${Math.round(BY[k].m.sev)}</td><td>${BY[k].sd}</td></tr>`).join('')}</tbody>`:'<tbody><tr><td class="mut">Not enough ratings yet.</td></tr></tbody>';
 }
 $('pcsv').addEventListener('click',()=>{
  const aid=$('pasg').value,R=rowsFor(aid),a=D.assignments.find(x=>x.id===aid);
  const head=['Student no','Name',...(a?['Done (on time)','Required','Late samples']:[]),'Status','Samples rated (all)','Severity within 10 (%)','Mean distance','Avg plays','Minutes','My voice saves','Last activity'];
  const q=v=>{v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const lines=[head,...R.map(r=>[r.no,r.name,...(a?[r.on,r.need,r.late]:[]),r.status,r.n,r.w10,r.dist,r.plays,r.mins,r.recs,r.last?new Date(r.last).toLocaleString('en-GB'):''])].map(l=>l.map(q).join(','));
  const sec=OV.sections.find(s=>s.id===SEC);const fn=((sec?sec.name:'section')+(a?' - '+a.title:'')).replace(/[^\p{L}\p{N} _-]+/gu,' ').replace(/\s+/g,' ').trim()+'.csv';
  const u=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const el=document.createElement('a');el.href=u;el.download=fn;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
 });
 /* assignments */
 const dl=d=>{const z=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`};
 function setDefaults(){const o=new Date();o.setSeconds(0,0);const d=new Date(o.getTime()+7*864e5);d.setHours(22,0,0,0);$('aopen').value=dl(o);$('adue').value=dl(d)}
 $('akind').addEventListener('change',()=>{const l=$('akind').value==='list';$('alistw').classList.toggle('hide',!l);$('anw').classList.toggle('hide',l)});
 $('arand').addEventListener('click',()=>{const n=Math.max(1,Math.min(50,+$('arn').value||10)),d=$('ard').value;const pool=S.filter(s=>!d||s.diff==d).map(s=>s.id).sort(()=>Math.random()-.5).slice(0,n);$('alist').value=pool.join(', ')});
 function clearForm(){EDIT=null;$('aftitle').textContent='New assignment';$('atitle').value=$('anotes').value=$('alist').value='';$('akind').value='guided';$('an').value=15;$('akind').dispatchEvent(new Event('change'));setDefaults();$('acancel').classList.add('hide')}
 $('acancel').addEventListener('click',clearForm);
 $('asave').addEventListener('click',async()=>{
  if(!SEC){msg('amsg','Create a section first.');return}
  const kind=$('akind').value,title=$('atitle').value.trim();
  const ids=[...new Set($('alist').value.toUpperCase().split(/[\s,;]+/).filter(Boolean))],bad=ids.filter(i=>!BY[i]);
  if(!title){msg('amsg','Give the assignment a title.');return}
  if(kind==='list'&&!ids.length){msg('amsg','List at least one sample ID, or use “Fill with random samples”.');return}
  if(bad.length){msg('amsg','These sample IDs do not exist: '+bad.join(', '));return}
  if(!$('adue').value){msg('amsg','Set a deadline.');return}
  const due=new Date($('adue').value),open=$('aopen').value?new Date($('aopen').value):new Date();
  if(due<=open){msg('amsg','The deadline must be after the opening time.');return}
  const p={id:EDIT,section_id:SEC,title,notes:$('anotes').value.trim()||null,kind,n_required:kind==='list'?ids.length:Math.max(1,Math.min(296,+$('an').value||1)),sample_ids:kind==='list'?ids:[],opens_at:open.toISOString(),due_at:due.toISOString()};
  try{await arpc('admin_save_assignment',{p});msg('amsg',EDIT?'Assignment updated.':'Assignment created. Students see it on their home page.',true);clearForm();await loadSection()}catch(e){msg('amsg',e.message)}
 });
 function renderAsgList(){
  const now=Date.now();
  $('atab').innerHTML=D.assignments.length?'<thead><tr><th>Title</th><th>What counts</th><th>Opens</th><th>Deadline</th><th>Complete</th><th></th></tr></thead><tbody>'+D.assignments.map(a=>{const R=rowsFor(a.id);const c=R.filter(r=>r.status==='Complete').length;return `<tr><td><b>${esc(a.title)}</b>${a.notes?`<br><span class="small mut">${esc(a.notes)}</span>`:''}</td><td>${a.kind==='list'?a.sample_ids.length+' chosen samples':a.n_required+(a.kind==='guided'?' guided':' any')+' samples'}</td><td>${esc(fmtShort(a.opens_at))}</td><td>${esc(fmtShort(a.due_at))}${Date.parse(a.due_at)<now?' <span class="chip c-none">closed</span>':''}</td><td>${c} / ${R.length}</td><td style="white-space:nowrap"><button data-ae="${esc(a.id)}">Edit</button> <button data-ad="${esc(a.id)}">Delete</button></td></tr>`}).join('')+'</tbody>':'<tbody><tr><td class="mut">No assignments yet.</td></tr></tbody>';
 }
 $('atab').addEventListener('click',async e=>{
  const ed=e.target.closest('[data-ae]'),de=e.target.closest('[data-ad]');
  if(ed){const a=D.assignments.find(x=>x.id===ed.dataset.ae);EDIT=a.id;$('aftitle').textContent='Edit assignment';$('atitle').value=a.title;$('anotes').value=a.notes||'';$('akind').value=a.kind;$('akind').dispatchEvent(new Event('change'));$('an').value=a.n_required;$('alist').value=(a.sample_ids||[]).join(', ');$('aopen').value=dl(new Date(a.opens_at));$('adue').value=dl(new Date(a.due_at));$('acancel').classList.remove('hide');$('atitle').focus()}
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
 $('rpaste').addEventListener('input',()=>{const all=$('rpaste').value.split(/[\s,;]+/).filter(Boolean),ok=[...new Set(all.filter(x=>/^\d{6}$/.test(x)))],bad=all.filter(x=>!/^\d{6}$/.test(x));ROS=ok.map(n=>({no:n,name:''}));$('rsave').disabled=!ok.length||bad.length>0;msg('rmsg',bad.length?'Not 6-digit numbers: '+bad.slice(0,8).join(', '):ok.length?ok.length+' student numbers ready.':'',!bad.length)});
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
 return{enter};
})();

/* ================= art + boot ================= */
{const H=170;let p='';for(let i=0;i<120;i++){const x=i*5+2,a=Math.abs(Math.sin(i*.21)*Math.sin(i*.053+1))*70+Math.abs(Math.sin(i*1.7))*12+4;p+=`<rect x="${x}" y="${H/2-a/2}" width="2.6" height="${a}" rx="1.3" fill="${i>40&&i<78?'#e5462a':'rgba(255,255,255,.35)'}"/>`}const dots=[[260,.3],[300,.45],[330,.38],[355,.6]].map(([x,o])=>`<circle cx="${x}" cy="18" r="6" fill="#9b93ff" opacity="${o+.4}"/>`).join('');$('wave').innerHTML=p+dots+'<path d="M315 30 l-9 -14 h18z" fill="#e5462a"/>'}
if(!REMOTE)$('lnote').textContent='Preview mode: use section code demo2026. Ratings stay in this browser.';
scale=LS.get('vlab:scale','both');
route();
(async()=>{
 try{S=(await(await fetch('samples.json')).json()).map(prep);for(const s of S)BY[s.id]=s;expertRetest()}catch(e){document.body.insertAdjacentHTML('afterbegin','<p style="padding:12px;background:#e5462a;color:#fff;margin:0">Could not load the sample data. Reload the page.</p>')}
 if(SESSION){try{await loadState();flush()}catch(e){if(e.status===401||/invalid_session/.test(e.message)){expire();return}setSync('Offline · showing work saved on this device')}}
 const hot=window.claude?.hot;
 hot?.snapshot(()=>cur&&!cur.done&&SESSION?{u:SESSION.student_no,sid:cur.sid,cv:cur.cv,gr:cur.gr,mode:cur.mode,retest:cur.retest,tier:cur.tier}:{});
 const restore=d=>{if(d&&d.sid&&SESSION&&d.u===SESSION.student_no&&BY[d.sid]){startRate(BY[d.sid],{mode:d.mode,retest:d.retest,tier:d.tier});Object.assign(cur.cv,d.cv);Object.assign(cur.gr,d.gr);for(const k in d.cv){const i=$('cv-'+k);if(i){i.value=d.cv[k];$('cvv-'+k).textContent=d.cv[k];$('cvv-'+k).classList.remove('unset')}}for(const k in d.gr)$('grf').querySelector(`[data-g="${k}"][data-v="${d.gr[k]}"]`)?.classList.add('on');checkReady()}else route()};
 hot?.ready?hot.ready(restore):restore(hot?.data);
})();
}
