/* Larynx camera view: a real larynx picture (frame of J. P. Thomas's stroboscopy video, CC BY 3.0) used as a texture.
   The two-mass model in production-model.js moves its edges. Orientation is that of a scope: back of the larynx on top,
   front at the bottom, patient's right on the left. Lengths are pixels of the 1153 x 648 frame. */
window.ImagingScope = (() => {
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform sampler2D T; uniform vec2 R, C, P0, P1, ab, bow, amp, wav; uniform float Z, yE, cover, pg, gain, red, fv, ap, soft, time, dark, mem, edem;
uniform vec4 W[10]; uniform float PH[10]; uniform int N; uniform vec4 LA[4], LB[4]; uniform vec4 cl;
const float WF=112., WA=330.;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*noise(p)+.25*noise(p*2.03)+.125*noise(p*4.1)+.0625*noise(p*8.3);}
float cell(vec2 p){vec2 i=floor(p),f=fract(p);float m=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(hash(i+g),hash(i+g+37.));m=min(m,length(g+o-f));}return m;}
vec3 tex(vec2 p){vec2 u=abs(p/vec2(1153.,648.)); u=1.-abs(1.-u); u=clamp(u,vec2(.002),vec2(.998));return texture2D(T,vec2(u.x,u.y),soft).rgb;}
float shape(float s){float m=clamp((s-.34)/.66,0.,1.);return pow(max(0.,sin(3.14159*m)),.75);}
float axis(float s){return mix(P0.x,P1.x,s);}
float pick(vec2 v,float sd){return sd<0.?v.x:v.y;}
/* half gap at one level of one fold; y component is the part that comes from the resting position */
vec2 edge(float s,float sd,float u){
  float a=pick(ab,sd), open=max(ab.x,ab.y)/170.;
  float ga=s<0.?a*exp(-pow(s/.42,2.)):a*max(0.,1.-s);
  float m=clamp((s-.12)/.88,0.,1.);
  float rest=ga+pick(bow,sd)*sin(3.14159*m)+pg*clamp(1.-s/.3,0.,1.1)*step(s,1.)
    +cl.x*smoothstep(.62,.95,s)*(1.-smoothstep(.97,1.,s))+cl.y*step(0.,s)*step(s,1.)*(1.-smoothstep(.93,1.,s));
  for(int j=0;j<4;j++){if(LA[j].w>.5&&LA[j].w<3.5||LA[j].w>4.5&&LA[j].w<5.5){float pr=max(0.,LB[j].x-LA[j].z)*LB[j].w;float ds=(s-LA[j].y);rest+=pr*.5*(1.-exp(-pow(ds/.11,2.)))*smoothstep(-.02,.3,s)*max(0.,1.-smoothstep(.86,1.,s))*(1.-clamp(open,0.,1.));}}
  float vib=shape(s)*u*pick(amp,sd);
  for(int j=0;j<4;j++)if(LA[j].w>.5&&sign(LA[j].x)==sign(sd))vib*=1.-LB[j].w*.75*exp(-pow((s-LA[j].y)/.13,2.));
  return vec2(max(0.,rest+vib),rest);
}
vec3 lesion(vec2 p,vec3 col,vec4 w,float t){
  for(int j=0;j<4;j++){ vec4 a=LA[j],b=LB[j]; if(a.w<.5)continue;
    float sd=sign(a.x), y=mix(P0.y,P1.y,a.y), e=edge(a.y,sd,sd<0.?w.x:w.y).x;
    vec2 c=vec2(axis(a.y)+sd*(e+a.z),y), q=(p-c)/b.xy; int k=int(a.w+.5);
    float n=0.;
    if(k==3||k==6)n=.42*(fbm(q*2.3+a.y*9.)-.45); else if(k==4)n=.20*(.6-cell(q*1.7+a.y*7.))+.34*(noise(q*1.9+a.y*19.)-.5); else n=(k==7?.38:k==2?.20:.10)*(noise(q*1.5+a.y*20.)-.5);
    float rr=length(q)-n*1.6; if(rr>1.)continue;
    float h=sqrt(max(0.,1.-rr*rr)); vec3 nrm=normalize(vec3(q*b.z,h+.15));
    if(k==4){vec2 g=q*3.1+a.y*7.;float d0=cell(g),dx=cell(g+vec2(.08,0.))-d0,dy=cell(g+vec2(0.,.08))-d0;nrm=normalize(nrm+vec3(dx,dy,0.)*4.2);}
    if(k==3||k==6){vec2 g=q*5.+a.y*9.;float d0=fbm(g),dx=fbm(g+vec2(.1,0.))-d0,dy=fbm(g+vec2(0.,.1))-d0;nrm=normalize(nrm+vec3(dx,dy,0.)*-4.);}
    vec3 L=normalize(vec3(-.25,-.45,.85)); float df=clamp(dot(nrm,L),0.,1.), sp=pow(clamp(dot(reflect(-L,nrm),vec3(0.,0.,1.)),0.,1.),k==3?8.:42.);
    vec3 tc=tex(vec2(axis(a.y)+sd*(52.+q.x*20.),y+q.y*30.));
    float pc=cell(q*3.1+a.y*7.);
    vec3 base=k==1?vec3(.88,.74,.70):k==2?mix(vec3(.66,.15,.15),vec3(.88,.46,.42),noise(q*2.2+4.)):k==5?vec3(.90,.80,.62):k==3?vec3(.90,.88,.85):k==4?mix(vec3(.88,.56,.53),vec3(.70,.25,.25),smoothstep(.22,.02,pc)):k==6?mix(vec3(.80,.70,.64),vec3(.50,.13,.12),smoothstep(.36,.66,fbm(q*2.2+7.))):k==7?mix(vec3(.90,.74,.62),vec3(.82,.44,.40),smoothstep(.25,.8,noise(q*1.9+2.))):mix(vec3(.80,.66,.65),vec3(.86,.54,.52),noise(q*1.4));
    base=mix(base,tc,k==1?.55:k==2?.12:k==5?.30:k==8?.62:k==7?.15:k==4?.15:k==6?.22:.08);
    float ves=smoothstep(.52,.5,abs(noise(q*vec2(6.,2.)+a.y*7.)-.5)*9.)*0.; 
    vec3 lc=base*(k==8||k==1?.58+.46*df:.36+.72*df)*(.84+.24*fbm(q*4.))+sp*vec3(.75)*(k==3?.2:k==6?.35:k==8?.5:k==1?.55:.8);
    if(k==8){ float v=1.-smoothstep(0.,.03,abs(fbm(q*vec2(2.6,1.3)+5.)-.46)); lc=mix(lc,vec3(.62,.2,.2),v*.22); }
    float lat=smoothstep(-.35,.45,q.x*sd); float al=smoothstep(1.,k==3?.86:k==8?mix(.95,.3,lat):k==1?mix(.9,.35,lat):k==5?.55:mix(.93,.7,lat),rr)*(k==8?.92:.97);
    if(k==3||k==5){float ad=(p.x-axis((p.y-P0.y)/(P1.y-P0.y)))*sd; float s=(p.y-P0.y)/(P1.y-P0.y); al*=smoothstep(-1.,3.,ad-edge(s,sd,sd<0.?w.x:w.y).x);}
    col=mix(col,lc,al);
  }
  return col;
}
vec3 look(vec2 p,vec4 w,float ph){
  float yc=yE-cover-min(1.,cover/30.)*.0005*pow(p.x-670.,2.);
  float tq=(p.y-yc)/(646.-yc); float ye=yE+(646.-yE)*(tq<.5?tq:.95-.45*exp((.5-tq)/.45)); if(p.y>yc+2.)return tex(vec2(p.x,ye))*(1.-.3*smoothstep(1.,4.,tq)); // the picture ends here, so its front edge is stretched and never repeated
  float s=(p.y-P0.y)/(P1.y-P0.y), cx=axis(clamp(s,-.6,1.)), d=p.x-cx, sd=d<0.?-1.:1., ad=abs(d);
  float open=max(ab.x,ab.y)/170., uU=sd<0.?w.x:w.y, uL=sd<0.?w.z:w.w;
  vec2 E=edge(s,sd,uU); float eL=edge(s,sd,uL).x, e=E.x, eA=E.y;
  float back=.035+.17*clamp(open,0.,1.), g=e; bool in_=s<1.&&s>-back;
  if(s<0.){g*=sqrt(max(0.,1.-pow(s/back,2.)));eA=min(eA,g);e=g;}
  vec3 col;
  if(in_&&ad<g&&g>.6){
    vec2 k=(p-vec2(cx,mix(P0.y,P1.y,.42)))/vec2(60.+170.*open,300.); float r=length(k);
    vec3 far=mix(vec3(.10,.050,.045),vec3(.30,.155,.12),clamp(open,0.,1.)*smoothstep(.05,.9,r));
    float ring=smoothstep(-.4,1.,sin(r*21.-1.2+noise(p*.02)*1.4))*clamp(open*1.4,0.,1.); far*=1.+.34*ring*smoothstep(.12,.6,r); far*=.85+.3*noise(p*.03);
    col=far; float lip=smoothstep(0.,2.,ad-eL)*step(eL,g); col=mix(col,vec3(.52,.36,.34)*(.7+.3*noise(p*.05)),lip*.8);
    col*=mix(.45,1.,smoothstep(0.,9.,g-ad)*.6+.4);
  } else {
    float d1=ad<WA?WA*max(0.,ad-min(eA,ad))/(WA-min(eA,WA-20.)):ad; d1=ad<WA?WA*max(0.,ad-eA)/(WA-eA):ad;
    float ev=max(-20.,e-eA); if(s>0.&&s<1.)d1=d1<WF?WF*(d1-ev)/(WF-ev):d1;
    d1=max(0.,d1);
    float wf=WF*mix(.62,1.,smoothstep(-.02,.2,s))*mix(1.,.74,smoothstep(.4,1.,s)), k=wf*(1.-fv);
    float d2=d1; float fvs=fv*smoothstep(-.05,.16,s); k=wf*(1.-fvs); if(fvs>.01&&d1>k)d2=wf+(d1-k)*(WA-wf)/(WA-k);
    col=tex(vec2(cx+sd*d2,p.y));
    if(fvs>.01)col*=1.-.34*smoothstep(0.,.3,fvs)*exp(-pow((d1-k)/5.,2.))*step(d1,k+2.);
    float onf=smoothstep(-.02,.04,s)*(1.-smoothstep(.97,1.,s))*(1.-smoothstep(wf-8.,wf+4.,d2)); 
    col=mix(col,col*vec3(1.12,.60,.58),red*onf); col=mix(col,col*vec3(1.05,.74,.72),red*.8*(1.-onf));
    float hz=ad-e;                                                       // distance from the free edge
    col*=1.-mix(.16,.42,smoothstep(.5,5.,g))*exp(-max(0.,hz)/4.)*step(-back,s)*step(s,1.);
    float env=shape(s)*pick(wav,sd), lp=clamp(ph/.82,0.,1.), q0=(.10+.80*lp*(.55+.45*min(1.,pick(wav,sd))))*wf, en=sin(3.14159*lp)*env*mem;
    for(int j=0;j<4;j++)if(LA[j].w>.5&&sign(LA[j].x)==sign(sd))en*=1.-LB[j].w*exp(-pow((s-LA[j].y)/.16,2.));
    float x=(hz-q0-5.*noise(vec2(p.y*.03,sd*3.)))/(15.+6.*lp); col*=1.-.17*en*x*exp(-x*x)*2.; col+=col*.09*en*exp(-pow((x+.7)*1.3,2.))*onf*(.6+.8*noise(p*vec2(.12,.05)));
  }
  col=lesion(p,col,w,time);
  if(p.y>yc-3.)col=mix(col,tex(vec2(p.x,ye)),smoothstep(yc-3.,yc+2.,p.y));
  return col;
}
void main(){
  vec2 q=(gl_FragCoord.xy/R)*2.-1.; q.y=-q.y; float r=length(q);
  if(r>1.){gl_FragColor=vec4(0.);return;}
  vec2 p=C+q*Z*(.94+.10*r*r); p.y-=ap*90.*(1.-smoothstep(P0.y-30.,P0.y+230.,p.y));
  vec3 c=vec3(0.); float n=0.;
  for(int i=0;i<10;i++){if(i>=N)break;c+=look(p,W[i],PH[i]);n+=1.;}
  c/=n; c*=gain*(1.05-.42*r*r); c=mix(c,c*vec3(1.,.97,.93),dark);
  c+=(hash(gl_FragCoord.xy+time)-.5)*.022; c=pow(max(c,0.),vec3(.94));
  gl_FragColor=vec4(c*smoothstep(1.,.985,r),smoothstep(1.,.985,r));
}`;
/* one entry per view: where the glottis starts and ends in the picture and where the epiglottis hides it */
const TEX = {
  a: { src: 'larynx-a.jpg', P0: [689, 176], P1: [671, 600], yE: 531, marks: { ary: [[500, 175], [868, 160]], vf: [[610, 380], [742, 380]], ff: [[450, 370], [905, 370]], epi: [660, 590], ac: null, post: [690, 90], pyr: [[90, 130], [1040, 60]], aef: [[250, 330], [1010, 250]] } },
  b: { src: 'larynx-b.jpg', P0: [658, 150], P1: [679, 594], yE: 594, marks: { ary: [[395, 130], [865, 100]], vf: [[600, 330], [735, 330]], ff: [[400, 400], [900, 400]], epi: [640, 632], ac: [679, 590], post: [640, 60], pyr: [[70, 60], [1130, 20]], aef: [[90, 310], [1090, 320]] } }
};
function make(canvas, base, V) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const U = {}, u = n => U[n] || (U[n] = gl.getUniformLocation(pr, n)), tx = {};
  for (const k in TEX) { const im = new Image(); im.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); tx[k] = t; }; im.src = base + TEX[k].src; }
  return {
    ready: () => !!(tx.a && tx.b),
    /* v: tex, C, Z, size, ab[2], samples [[uR,uL,lR,lL,phase]...], case settings */
    draw(v) {
      const t = TEX[v.tex]; if (!tx[v.tex]) return;
      if (canvas.width !== v.size) canvas.width = canvas.height = v.size;
      gl.viewport(0, 0, v.size, v.size); gl.bindTexture(gl.TEXTURE_2D, tx[v.tex]);
      gl.uniform2f(u('R'), v.size, v.size); gl.uniform2fv(u('C'), v.C); gl.uniform2fv(u('P0'), t.P0); gl.uniform2fv(u('P1'), t.P1);
      for (const k of ['ab', 'bow', 'amp', 'wav']) gl.uniform2fv(u(k), v[k]);
      for (const k of ['Z', 'cover', 'pg', 'gain', 'red', 'fv', 'ap', 'soft', 'time', 'dark', 'mem']) gl.uniform1f(u(k), v[k] || 0);
      gl.uniform1f(u('yE'), t.yE); gl.uniform4f(u('cl'), v.agap || 0, v.allgap || 0, 0, 0);
      const W = new Float32Array(40), PH = new Float32Array(10); v.samples.forEach((s, i) => { W.set(s.slice(0, 4), i * 4); PH[i] = s[4]; });
      gl.uniform4fv(u('W'), W); gl.uniform1fv(u('PH'), PH); gl.uniform1i(u('N'), v.samples.length);
      const A = new Float32Array(16), B = new Float32Array(16); (v.lesions || []).forEach((l, i) => { A.set([l.side, l.s, l.off, l.type], i * 4); B.set([l.rx, l.ry, l.h, l.stiff], i * 4); });
      gl.uniform4fv(u('LA'), A); gl.uniform4fv(u('LB'), B);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
}
/* Vibration from the two-mass model, stored as whole cycles so that a flash can pick any moment of any cycle. */
function record(p) {
  const f = new V0.Folds(); f.set(p); const dt = .02, K = 215 * 1.55, a = [], marks = []; let last = 0;
  for (let i = 0; i < 26000; i++) { f.step(dt); if (i > 9000 && i % 4 === 0) { const s = f.s, g = p.gap / 2.8; a.push([(g + s[6]) * K, (g + s[2]) * K, (g + s[4]) * K, (g + s[0]) * K]); } }
  const top = a.map(v => v[0] + v[1]), hi = Math.max(...top), lo = Math.min(...top), vib = hi - lo > 3;
  if (vib) for (let i = 2; i < a.length - 2; i++) if (top[i] >= top[i - 1] && top[i] > top[i + 1] && top[i] > lo + .5 * (hi - lo) && i - last > 12) { marks.push(i); last = i; }
  const n = marks.length - 1, f0 = n > 0 ? 1000 * n / ((marks[n] - marks[0]) * .08) : 0;
  return { vib, f0, cycles: n, at(c, ph) { if (!vib || n < 1) return [0, 0, 0, 0, 0]; const i = ((c % n) + n) % n, x = marks[i] + ph * (marks[i + 1] - marks[i]), j = Math.floor(x), t = x - j, A = a[j], B = a[j + 1]; return [0, 1, 2, 3].map(k => A[k] + (B[k] - A[k]) * t).concat(ph); } };
}
const V0 = window.VoiceModel;
return { make, record, TEX };
})();
