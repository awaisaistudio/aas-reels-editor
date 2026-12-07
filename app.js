'use strict';
/* ===== AAS REELS EDITOR : Awais AI Studio ===== */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const uid=()=>Math.random().toString(36).slice(2,9),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rd=v=>Math.round(v*100)/100;
const get=(o,p)=>p.split('.').reduce((a,k)=>a[k],o),set=(o,p,v)=>{const a=p.split('.'),l=a.pop();a.reduce((x,k)=>x[k],o)[l]=v};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=t=>{t=Math.max(0,t);return String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0')};
const IS_APP=!!window.aas,NARROW=()=>innerWidth<=900;
let P=null,AC,EXPDEST,EXP=null,tt;
const S={t:0,playing:false,sel:null,pps:80,zoom:1,url:{},els:{},undo:[],redo:[],tab:'media',dirty:1,last:'',pt0:0,pb:0,auto:false};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2800)};

const RATIOS={'9:16':[1080,1920],'16:9':[1920,1080],'1:1':[1080,1080],'4:5':[1080,1350],'3:4':[1080,1440],'4:3':[1440,1080]};
const FONTS=['Montserrat','Poppins','Arial Black','Arial','Impact','Segoe UI','Bahnschrift','Verdana','Tahoma','Trebuchet MS','Georgia','Times New Roman','Courier New','Comic Sans MS','Noto Nastaliq Urdu','Jameel Noori Nastaleeq'];
const ANIMS=[['none','None'],['fade','Fade'],['zoom','Zoom in'],['zoomout','Zoom out'],['left','Slide left'],['right','Slide right'],['up','Slide up'],['down','Slide down'],['pop','Pop']];
const MOTIONS=[['none','None'],['zin','Slow zoom in'],['zout','Slow zoom out'],['pl','Pan left'],['pr','Pan right'],['pulse','Pulse'],['shake','Shake']];
['400 20px Poppins','700 20px Poppins','800 20px Montserrat'].forEach(f=>document.fonts.load(f));
const FXD={br:100,co:100,sa:100,bl:0,gr:0,se:0,hu:0};
const FILTERS={Normal:{},Vivid:{sa:140,co:110},'B&W':{gr:100,co:110},Sepia:{se:80},Warm:{se:30,sa:120,br:105},Cool:{hu:-20,sa:110},Faded:{co:80,br:110,sa:80},Dramatic:{co:140,br:90,sa:110},Soft:{bl:1.5,br:108},Vintage:{se:50,co:90,sa:80}};
const TXD={s:'Your text',font:'Poppins',size:80,fill:'#ffffff',stroke:'#000000',sw:0,sh:false,bg:'#000000',bo:0,b:false,i:false,al:'center',w:.86,bs:'round',bp:1};
const TEXTP={Plain:{},Title:{sw:7,b:true,size:100,sh:true,font:'Arial Black'},'Yellow pop':{fill:'#FFD60A',sw:9,b:true,size:100,an:'pop',sh:true,font:'Arial Black'},Neon:{fill:'#7DF9FF',stroke:'#0044ff',sw:5,b:true,sh:true},Boxed:{bo:.8,b:true,size:70},Subtitle:{font:'Poppins',size:56,bg:'#000000',bo:.55,b:true},Banner:{bg:'#E11D48',bo:1,b:true,size:64},Soft:{font:'Georgia',i:true,size:72,sw:0}};
const CAPS={Classic:{fill:'#ffffff',sw:8,bo:0},Yellow:{fill:'#FFD60A',sw:9,bo:0,an:'pop'},Box:{fill:'#ffffff',sw:0,bo:.75},Neon:{fill:'#7DF9FF',stroke:'#0044ff',sw:5,bo:0}};

/* ---------- storage ---------- */
const DB=new Promise((ok,no)=>{const q=indexedDB.open('aas-reels',1);q.onupgradeneeded=()=>['blobs','proj'].forEach(n=>q.result.createObjectStore(n));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const idb=(st,mode,fn)=>DB.then(d=>new Promise((ok,no)=>{const tx=d.transaction(st,mode),q=fn(tx.objectStore(st));tx.oncomplete=()=>ok(q&&q.result);tx.onerror=()=>no(tx.error)}));
const snap=()=>JSON.stringify(P,(k,v)=>k[0]==='_'?undefined:v);
let svT;const saveSoon=()=>{clearTimeout(svT);svT=setTimeout(saveNow,500)};
function saveNow(){if(!P)return;P.updated=Date.now();P.cover=(P.media.find(m=>m.thumb)||{}).thumb||'';idb('proj','readwrite',s=>s.put(JSON.parse(snap()),P.id)).catch(()=>{})}
const mediaUrl=p=>'aasfile://m/'+encodeURIComponent(p);
const getM=id=>P.media.find(m=>m.id===id);

/* ---------- audio / splash ---------- */
const ensureAC=()=>{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();EXPDEST=AC.createMediaStreamDestination()}return AC};
function chime(a){const t=a.currentTime,m=a.createGain(),lp=a.createBiquadFilter();m.gain.value=.5;lp.type='lowpass';lp.frequency.value=1800;m.connect(lp);lp.connect(a.destination);
 [[392,0],[523.25,.35],[659.25,.7],[784,1.05]].forEach(([f,d])=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.06,t+d+.5);g.gain.exponentialRampToValueAtTime(.0001,t+d+2.4);o.connect(g);g.connect(m);o.start(t+d);o.stop(t+d+2.6)})}
function splash(){try{chime(ensureAC())}catch(e){}
 addEventListener('pointerdown',()=>{AC&&AC.state==='suspended'&&AC.resume()},{once:true});
 const go=()=>{const s=$('#splash');if(!s)return;s.classList.add('out');setTimeout(()=>{s.remove();showHome()},700)};
 setTimeout(go,3900);$('#splash').onclick=go}

/* ---------- home ---------- */
async function showHome(){P=null;S.playing=false;$('#ed').classList.add('hidden');$('#home').classList.remove('hidden');
 const list=(await idb('proj','readonly',s=>s.getAll()))||[];list.sort((a,b)=>b.updated-a.updated);
 $('#projList').innerHTML=list.length?list.map(p=>`<div class="pc" data-id="${p.id}" tabindex="0"><div class="cov" style="${p.cover?`background-image:url(${p.cover})`:''}"></div><b>${esc(p.name)}</b><small>${p.w}×${p.h} · ${p.fps} fps</small><button class="x" data-del="${p.id}" aria-label="Delete project">×</button></div>`).join(''):'<p class="empty">No projects yet. Start one and it saves here automatically.</p>'}
$('#home').addEventListener('click',async e=>{const d=e.target.closest('[data-del]');
 if(d){e.stopPropagation();if(confirm('Delete this project?')){await idb('proj','readwrite',s=>s.delete(d.dataset.del));showHome()}return}
 const c=e.target.closest('.pc');if(c){const p=await idb('proj','readonly',s=>s.get(c.dataset.id));openProject(p);return}
 const n=e.target.closest('[data-nav]');if(n){$$('.nv').forEach(x=>x.classList.toggle('on',x===n));const t=n.dataset.nav==='home'?$('#hmain'):$('#'+n.dataset.nav);t.scrollIntoView({behavior:'smooth',block:'start'});return}
 const t=e.target.closest('[data-tab]');if(t){S.tab=t.dataset.tab;newDlg();return}
 if(e.target.closest('#newBtn')){S.tab='media';newDlg()}if(e.target.closest('#impBtn'))$('#startIn').click()});
$('#startIn').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)newDlg(f)};
function modal(h,mount){$('#mbody').className='';$('#mbody').innerHTML=h;$('#modal').classList.remove('hidden');mount&&mount()}
const closeModal=()=>{$('#modal').classList.add('hidden');$('#mbody').className=''};
function newDlg(files){let ratio='9:16';
 modal(`<h3>New project</h3><label class="f"><b>Name</b><input id="npn" value="Reel ${new Date().toLocaleDateString()}"></label><b class="mu">Canvas</b><div class="seg" id="npr">${Object.keys(RATIOS).map(r=>`<button data-r="${r}" class="${r===ratio?'on':''}">${r}</button>`).join('')}</div><label class="f"><b>Frame rate</b><select id="npf"><option>24<option selected>30<option>60</select></label><div class="row2"><button id="npx">Cancel</button><button class="cta" id="npg">Create</button></div>`,()=>{
  $('#npr').onclick=e=>{const b=e.target.closest('button');if(!b)return;ratio=b.dataset.r;$$('#npr button').forEach(x=>x.classList.toggle('on',x===b))};
  $('#npx').onclick=closeModal;
  $('#npg').onclick=async()=>{const [w,h]=RATIOS[ratio];const p={id:uid(),name:$('#npn').value||'Untitled',w,h,fps:+$('#npf').value,bg:'#000000',tracks:[{id:uid(),clips:[]},{id:uid(),clips:[]}],media:[],updated:Date.now()};closeModal();await openProject(p);if(files)importFiles(files,true)}})}
async function openProject(p){P=p;S.t=0;S.playing=false;S.sel=null;S.undo=[];S.redo=[];S.zoom=1;Object.values(S.els).forEach(e=>{try{e.pause()}catch(x){}});S.els={};S.url={};
 for(const m of P.media){if(m.path)S.url[m.id]=mediaUrl(m.path);else{const b=await idb('blobs','readonly',s=>s.get(m.id));if(b)S.url[m.id]=URL.createObjectURL(b)}}
 S.last=snap();$('#home').classList.add('hidden');$('#ed').classList.remove('hidden');$('#pname').value=P.name;renderAll()}
function renderAll(){sizeCanvas();renderPanel();renderTL();buildInsp();updUI()}

/* ---------- import ---------- */
const thumb=(src,w,h)=>{const c=document.createElement('canvas');c.width=96;c.height=Math.round(96*h/w)||54;try{c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.6)}catch(e){return ''}};
const probe=(m,url)=>new Promise(res=>{
 if(m.type==='image'){const i=new Image();i.onload=()=>{m.w=i.naturalWidth;m.h=i.naturalHeight;m.thumb=thumb(i,m.w,m.h);res()};i.onerror=res;i.src=url;return}
 const e=document.createElement(m.type);e.preload='metadata';e.muted=true;e.crossOrigin='anonymous';
 e.onloadedmetadata=()=>{m.dur=isFinite(e.duration)?e.duration:5;m.w=e.videoWidth||0;m.h=e.videoHeight||0;if(m.type==='video')e.currentTime=Math.min(.5,m.dur/2);else res()};
 e.onseeked=()=>{m.thumb=thumb(e,m.w,m.h);res()};e.onerror=()=>res();e.src=url;setTimeout(res,8000)});
async function importFiles(files,auto){const added=[];
 for(const f of files){const type=f.type.startsWith('video')?'video':f.type.startsWith('audio')?'audio':f.type.startsWith('image')?'image':null;
  if(!type){toast('Unsupported file: '+f.name);continue}
  const id=uid(),path=IS_APP?aas.pathOf(f):'';let url;
  if(path)url=mediaUrl(path);else{url=URL.createObjectURL(f);idb('blobs','readwrite',s=>s.put(f,id))}
  S.url[id]=url;const m={id,name:f.name,type,path,dur:5,w:0,h:0,thumb:''};await probe(m,url);P.media.push(m);added.push(m)}
 if(auto)added.forEach(m=>{S.t=dur();addMedia(m.id,true)});
 commit();renderPanel()}
$('#fileIn').onchange=e=>{importFiles([...e.target.files]);e.target.value=''};

/* ---------- model helpers ---------- */
const baseClip=o=>({id:uid(),start:0,dur:3,in:0,x:.5,y:.5,scale:1,rot:0,op:1,crop:{l:0,r:0,t:0,b:0},fx:{...FXD},vol:1,speed:1,ain:{t:'none',d:.5},aout:{t:'none',d:.5},mo:'none',...o});
const dur=()=>P?Math.max(0,...P.tracks.flatMap(t=>t.clips.map(c=>c.start+c.dur))):0;
const allClips=()=>P.tracks.flatMap(t=>t.clips);
const findClip=id=>allClips().find(c=>c.id===id);
const selClip=()=>P&&S.sel?findClip(S.sel)||null:null;
const trackOf=id=>P.tracks.findIndex(t=>t.clips.some(c=>c.id===id));
const locked=ti=>!!(P.tracks[ti]&&P.tracks[ti].locked);
const free=(ti,s,d,id)=>P.tracks[ti].clips.every(c=>c.id===id||s>=c.start+c.dur-1e-6||s+d<=c.start+1e-6);
function place(cl){let from=0;
 if(cl.type==='text'){P.tracks.forEach((t,i)=>{if(t.clips.some(c=>c.type==='video'||c.type==='image'))from=i+1})}
 let ti=-1;for(let i=from;i<P.tracks.length;i++)if(free(i,cl.start,cl.dur,cl.id)&&!locked(i)){ti=i;break}
 if(ti<0){P.tracks.push({id:uid(),clips:[]});ti=P.tracks.length-1}P.tracks[ti].clips.push(cl)}
function addMedia(id,quiet){const m=getM(id);if(!m)return;const d=m.type==='image'?5:m.dur;
 const cl=baseClip({type:m.type,mediaId:id,start:S.t,dur:d});place(cl);S.sel=cl.id;if(!quiet){commit();renderTL();buildInsp()}S.dirty=1}
function addText(k){const {an,...pr}=TEXTP[k];const cl=baseClip({type:'text',start:S.t,dur:3,tx:{...TXD,...pr}});if(an)cl.ain={t:an,d:.4};place(cl);S.sel=cl.id;commit();renderTL();buildInsp();S.dirty=1}
function select(id){S.sel=id;renderTL();buildInsp();S.dirty=1;}
function commit(){const s=snap();if(s===S.last)return;S.undo.push(S.last);if(S.undo.length>60)S.undo.shift();S.redo=[];S.last=s;saveSoon();updUI()}
function restore(s){P=JSON.parse(s);S.last=s;if(!selClip())S.sel=null;renderAll();S.dirty=1;saveSoon()}
const undo=()=>{if(S.undo.length){S.redo.push(S.last);restore(S.undo.pop())}},redo=()=>{if(S.redo.length){S.undo.push(S.last);restore(S.redo.pop())}};
function split(){let cl=selClip();if(!cl)cl=P.tracks.flatMap(t=>t.locked?[]:t.clips).filter(c=>c.type!=='audio'&&S.t>c.start&&S.t<c.start+c.dur).pop();
 if(!cl||S.t<=cl.start+.05||S.t>=cl.start+cl.dur-.05)return toast('Move the playhead inside a clip to split it');
 const a=JSON.parse(JSON.stringify(cl));a.id=uid();const d=S.t-cl.start;a.start=S.t;a.dur=cl.dur-d;a.in=cl.in+d*cl.speed;cl.dur=d;
 P.tracks[trackOf(cl.id)].clips.push(a);S.sel=a.id;commit();renderTL();buildInsp();S.dirty=1}
function removeMedia(id){const m=getM(id);if(!m)return;const n=allClips().filter(c=>c.mediaId===id).length;
 if(!confirm('Remove "'+m.name+'" from this project?'+(n?'\nIts '+n+' clip(s) on the timeline will be removed too.':'')))return;
 P.tracks.forEach(t=>t.clips=t.clips.filter(c=>c.mediaId!==id));P.media=P.media.filter(x=>x.id!==id);if(S.sel&&!selClip())S.sel=null;
 commit();renderPanel();renderTL();buildInsp();S.dirty=1}
function placePen(){const pen=$('#pen'),cl=selClip();
 if(!cl||cl.type!=='text'||!cl._b||!inR(cl)||!$('#modal').classList.contains('hidden')){pen.classList.add('hidden');return}
 const rc=$('#cv').getBoundingClientRect(),b=cl._b;let x=rc.left+(b.x+b.w/2)*rc.width+6,y=rc.top+(b.y-b.h/2)*rc.height-44;
 x=clamp(x,8,innerWidth-46);y=clamp(y,56,innerHeight-70);pen.style.left=x+'px';pen.style.top=y+'px';pen.classList.remove('hidden')}
function textEdit(){const cl=selClip();if(!cl||cl.type!=='text')return;
 modal(`<h3>Edit text</h3><textarea id="etx" rows="4" style="font-size:16px">${esc(cl.tx.s)}</textarea><div class="row2"><button class="cta" id="edn">Done</button></div>`,()=>{const t=$('#etx');setTimeout(()=>{t.focus();t.select()},50);t.oninput=()=>{cl.tx.s=t.value||' ';S.dirty=1};$('#edn').onclick=()=>{closeModal();commit();renderTL();buildInsp();S.dirty=1}})}
$('#pen').onclick=textEdit;$('#cv').addEventListener('dblclick',e=>{if(!P)return;const[px,py]=cvp(e),c=hit(px,py);if(c&&c.type==='text'){if(c.id!==S.sel)select(c.id);textEdit()}});
function dupe(){const cl=selClip();if(!cl)return;const a=JSON.parse(JSON.stringify(cl));a.id=uid();a.start=cl.start+cl.dur;place(a);S.sel=a.id;commit();renderTL();buildInsp();S.dirty=1}
function del(){const cl=selClip();if(!cl)return;const t=P.tracks[trackOf(cl.id)];t.clips=t.clips.filter(c=>c!==cl);const e=S.els[cl.id];if(e){try{e.pause()}catch(x){}}S.sel=null;commit();renderTL();buildInsp();S.dirty=1}
function fillClip(mode){const cl=selClip(),m=cl&&getM(cl.mediaId);if(!m||!m.w)return;const cr=cl.crop,w=m.w*(1-cr.l-cr.r),h=m.h*(1-cr.t-cr.b),a=P.w/w,b=P.h/h;cl.scale=mode==='fill'?Math.max(a,b)/Math.min(a,b):1;cl.x=cl.y=.5;commit();buildInsp();S.dirty=1}

/* ---------- media elements ---------- */
function el(cl){let e=S.els[cl.id];if(e)return e;const url=S.url[cl.mediaId];if(!url)return null;
 if(cl.type==='image'){e=new Image();e.crossOrigin='anonymous';e.onload=()=>S.dirty=1;e.src=url}
 else{e=document.createElement(cl.type);e.crossOrigin='anonymous';e.preload='auto';e.playsInline=true;e.src=url;
  const a=ensureAC(),src=a.createMediaElementSource(e),g=a.createGain();src.connect(g);g.connect(a.destination);g.connect(EXPDEST);e._g=g;
  e.addEventListener('seeked',()=>S.dirty=1);e.addEventListener('loadeddata',()=>S.dirty=1)}
 S.els[cl.id]=e;return e}
function syncMedia(t,play){allClips().forEach(cl=>{if(cl.type==='text'||cl.type==='image')return;const e=el(cl);if(!e)return;
 const on=t>=cl.start&&t<cl.start+cl.dur;
 if(on){const want=cl.in+(t-cl.start)*cl.speed;e.playbackRate=clamp(cl.speed,.25,4);if(e._g)e._g.gain.value=cl.vol;
  if(play){if(Math.abs(e.currentTime-want)>.3)e.currentTime=want;if(e.paused)e.play().catch(()=>{})}
  else{if(Math.abs(e.currentTime-want)>.03)e.currentTime=want;if(!e.paused)e.pause()}}
 else if(!e.paused)e.pause()})}

/* ---------- renderer ---------- */
function anim(cl,lt){const A={a:1,s:1,dx:0,dy:0,r:0},ease=p=>1-Math.pow(1-p,3);
 const ap=(an,p)=>{const e=ease(p);switch(an.t){case'fade':A.a*=p;break;case'zoom':A.s*=.5+.5*e;A.a*=p;break;case'zoomout':A.s*=1.5-.5*e;A.a*=p;break;
  case'left':A.dx-=1-e;break;case'right':A.dx+=1-e;break;case'up':A.dy-=1-e;break;case'down':A.dy+=1-e;break;
  case'pop':{const b=1.70158,q=p-1;A.s*=Math.max(.01,1+(b+1)*q*q*q+b*q*q);A.a*=Math.min(1,p*4)}}};
 if(cl.ain.t!=='none'&&lt<cl.ain.d)ap(cl.ain,clamp(lt/cl.ain.d,0,1));
 const rem=cl.dur-lt;if(cl.aout.t!=='none'&&rem<cl.aout.d)ap(cl.aout,clamp(rem/cl.aout.d,0,1));
 const u=lt/cl.dur;switch(cl.mo){case'zin':A.s*=1+.25*u;break;case'zout':A.s*=1.25-.25*u;break;case'pl':A.dx+=.06-.12*u;break;case'pr':A.dx-=.06-.12*u;break;case'pulse':A.s*=1+.04*Math.sin(lt*7);break;case'shake':A.dx+=.006*Math.sin(lt*45);A.dy+=.006*Math.cos(lt*37)}
 return A}
function wrap(c,s,mw){const out=[];s.split('\n').forEach(p=>{let ln='';p.split(' ').forEach(w=>{const t=ln?ln+' '+w:w;if(c.measureText(t).width>mw&&ln){out.push(ln);ln=w}else ln=t});out.push(ln)});return out}
function draw(c,W,H,t,prev,still){c.save();c.globalAlpha=1;c.filter='none';c.fillStyle=P.bg||'#000';c.fillRect(0,0,W,H);const k=W/P.w;
 P.tracks.forEach(tr=>tr.clips.forEach(cl=>{if(cl.type!=='audio'&&t>=cl.start&&t<cl.start+cl.dur)drawClip(c,W,H,k,cl,t,prev,still)}));c.restore()}
function drawClip(c,W,H,k,cl,t,prev,still){const lt=t-cl.start,A=still?{a:1,s:1,dx:0,dy:0,r:0}:anim(cl,lt),sc=cl.scale*A.s;let bw=0,bh=0;
 c.save();c.translate((cl.x+A.dx)*W,(cl.y+A.dy)*H);c.rotate((cl.rot+A.r)*Math.PI/180);c.globalAlpha=clamp(cl.op*A.a,0,1);
 const f=cl.fx;if(f.br!==100||f.co!==100||f.sa!==100||f.bl||f.gr||f.se||f.hu)c.filter=`brightness(${f.br}%) contrast(${f.co}%) saturate(${f.sa}%) blur(${f.bl*k}px) grayscale(${f.gr}%) sepia(${f.se}%) hue-rotate(${f.hu}deg)`;
 if(cl.type==='text'){const T=cl.tx,px=T.size*k,pad=px*.28*(T.bp||1);c.scale(sc,sc);
  c.font=`${T.i?'italic ':''}${T.b?'bold ':''}${px}px "${T.font}","Segoe UI","Noto Naskh Arabic",sans-serif`;c.textBaseline='middle';c.textAlign=T.al;
  c.direction=/[\u0600-\u06FF]/.test(T.s)?'rtl':'ltr';
  const lines=wrap(c,T.s,T.w*W),lh=px*1.25,lw=lines.map(l=>c.measureText(l).width),mw=T.fw?T.w*W:Math.max(...lw,px*.5),n=lines.length;
  bw=(mw+pad*2)*sc;bh=(n*lh+pad)*sc;
  const bs=T.bs||'round';
  if(T.bo>0&&bs!=='none'){const rad=bs==='rect'?0:bs==='pill'?1e4:px*.18,X=-mw/2-pad,Y=-n*lh/2-pad/2,Wd=mw+pad*2,Hd=n*lh+pad;c.save();c.globalAlpha*=T.bo;c.fillStyle=T.bg;c.strokeStyle=T.bg;
   if(bs==='line'){lines.forEach((l,i)=>{const w=lw[i]+pad*2,x0=T.al==='left'?-mw/2-pad:T.al==='right'?mw/2+pad-w:-w/2;c.beginPath();c.roundRect(x0,(i-(n-1)/2)*lh-lh/2-pad*.15,w,lh+pad*.3,px*.18);c.fill()})}
   else if(bs==='outline'){c.lineWidth=px*.07;c.beginPath();c.roundRect(X,Y,Wd,Hd,px*.18);c.stroke()}
   else if(bs==='hard'){c.fillStyle='#000';c.beginPath();c.roundRect(X+px*.1,Y+px*.1,Wd,Hd,px*.06);c.fill();c.fillStyle=T.bg;c.beginPath();c.roundRect(X,Y,Wd,Hd,px*.06);c.fill()}
   else{c.beginPath();c.roundRect(X,Y,Wd,Hd,rad);c.fill()}
   c.restore()}
  const ax=T.al==='left'?-mw/2:T.al==='right'?mw/2:0;
  lines.forEach((l,i)=>{const y=(i-(n-1)/2)*lh;
   if(T.sh){c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=px*.12;c.shadowOffsetY=px*.04}
   if(T.sw>0){c.lineJoin='round';c.lineWidth=T.sw*k*2;c.strokeStyle=T.stroke;c.strokeText(l,ax,y)}
   c.shadowColor='transparent';c.fillStyle=T.fill;c.fillText(l,ax,y)})}
 else{const e=el(cl),ok=e&&(cl.type==='image'?e.complete&&e.naturalWidth:e.readyState>=2);
  if(ok){const sw=cl.type==='image'?e.naturalWidth:e.videoWidth,sh=cl.type==='image'?e.naturalHeight:e.videoHeight,cr=cl.crop,csw=sw*(1-cr.l-cr.r),csh=sh*(1-cr.t-cr.b),fit=Math.min(W/csw,H/csh);
   bw=csw*fit*sc;bh=csh*fit*sc;c.drawImage(e,sw*cr.l,sh*cr.t,csw,csh,-bw/2,-bh/2,bw,bh)}}
 c.restore();if(prev&&bw)cl._b={x:cl.x+A.dx,y:cl.y+A.dy,w:bw/W,h:bh/H,r:(cl.rot+A.r)*Math.PI/180}}
function overlay(c,W,H){const cl=selClip();if(!cl||!cl._b||cl.type==='audio'||S.t<cl.start||S.t>=cl.start+cl.dur)return;const b=cl._b,u=Math.max(1,W/540);
 c.save();c.translate(b.x*W,b.y*H);c.rotate(b.r);c.strokeStyle='#FFD400';c.lineWidth=2*u;c.strokeRect(-b.w*W/2,-b.h*H/2,b.w*W,b.h*H);
 c.fillStyle='#FFD400';c.beginPath();c.arc(b.w*W/2,b.h*H/2,7*u,0,7);c.fill();if(cl.type==='text')for(const sx of[-1,1]){c.beginPath();c.roundRect(sx*b.w*W/2-4*u,-12*u,8*u,24*u,4*u);c.fill()}c.restore()}

/* ---------- loop / transport ---------- */
function loop(ts){requestAnimationFrame(loop);if(!P||$('#ed').classList.contains('hidden'))return;
 if(S.playing){S.t=S.pb+(ts-S.pt0)/1000;if(S.t>=dur()){S.t=dur();S.playing=false;updUI()}syncMedia(S.t,S.playing);S.dirty=1}
 else if(S.dirty)syncMedia(S.t,false);
 if(S.dirty){const cv=$('#cv'),c=cv.getContext('2d');draw(c,cv.width,cv.height,S.t,true,!S.playing);overlay(c,cv.width,cv.height);placePen();updPH();$('#tcur').textContent=fmt(S.t);S.dirty=0}
 if(EXP){draw(EXP.ctx,EXP.W,EXP.H,S.t,false,false);xProgress(Math.min(99,S.t/Math.max(.1,dur())*100));if(!S.playing&&!EXP.fin){EXP.fin=1;EXP.done()}}}
requestAnimationFrame(loop);
function play(on){if(!P)return;if(on===undefined)on=!S.playing;if(on&&!dur())return;ensureAC();AC.resume();if(on&&S.t>=dur()-.02)S.t=0;S.playing=on;S.pb=S.t;S.pt0=performance.now();if(!on)syncMedia(S.t,false);updUI();S.dirty=1}
function seek(t){S.t=clamp(t,0,Math.max(dur(),0));S.pb=S.t;S.pt0=performance.now();S.dirty=1}
function updUI(){$('#playB').innerHTML=`<svg class="ic"><use href="#i-${S.playing?'pause':'play'}"/></svg>`;$('#tdur').textContent=fmt(dur());$('#undoB').disabled=!S.undo.length;$('#redoB').disabled=!S.redo.length}
function sizeCanvas(){if(!P)return;const st=$('#stage'),ar=P.w/P.h,w=st.clientWidth-24,h=st.clientHeight-24,bw=Math.max(60,Math.min(w,h*ar)),cw=bw*S.zoom,cv=$('#cv'),iw=clamp(Math.round(cw*devicePixelRatio),240,1920);
 cv.style.width=cw+'px';cv.style.height=cw/ar+'px';cv.width=iw;cv.height=Math.round(iw/ar);$('#zl').textContent=Math.round(S.zoom*100)+'%';S.dirty=1}
new ResizeObserver(sizeCanvas).observe($('#stage'));
const setZoom=z=>{S.zoom=clamp(z,.25,8);sizeCanvas()};

/* ---------- canvas interaction ---------- */
const cvp=e=>{const r=$('#cv').getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
const inR=c=>S.t>=c.start&&S.t<c.start+c.dur;
function hit(px,py){const ar=P.w/P.h;for(let i=P.tracks.length-1;i>=0;i--){const cs=P.tracks[i].clips;for(let j=cs.length-1;j>=0;j--){const c=cs[j];if(!c._b||c.type==='audio'||!inR(c)||P.tracks[i].locked)continue;
 const b=c._b,dx=(px-b.x)*ar,dy=py-b.y,co=Math.cos(b.r),si=Math.sin(b.r),lx=dx*co+dy*si,ly=-dx*si+dy*co;if(Math.abs(lx)<=b.w*ar/2&&Math.abs(ly)<=b.h/2)return c}}return null}
$('#cv').addEventListener('pointerdown',e=>{if(!P)return;const[px,py]=cvp(e),ar=P.w/P.h,cl=selClip();let mode=null,tg=null;
 if(cl&&cl._b&&inR(cl)){const b=cl._b,w=b.w*ar,h=b.h,co=Math.cos(b.r),si=Math.sin(b.r),hx=b.x*ar+(w/2*co-h/2*si),hy=b.y+(w/2*si+h/2*co);const dc=Math.hypot(px*ar-hx,py-hy);let ds=9;if(cl.type==='text')for(const sx of[-1,1])ds=Math.min(ds,Math.hypot(px*ar-(b.x*ar+sx*w/2*co),py-(b.y+sx*w/2*si)));if(ds<.04&&ds<=dc){mode='w';tg=cl}else if(dc<.04){mode='s';tg=cl}}
 if(!mode){tg=hit(px,py);if(!tg){if(S.sel)select(null);return}mode='m';if(tg.id!==S.sel)select(tg.id)}
 const o={x:tg.x,y:tg.y,s:tg.scale},b=tg._b,d0=Math.hypot((px-b.x)*ar,py-b.y)||.01;let moved=0;
 const mv=ev=>{const[qx,qy]=cvp(ev);moved=1;if(mode==='m'){tg.x=o.x+qx-px;tg.y=o.y+qy-py;if(Math.abs(tg.x-.5)<.012)tg.x=.5;if(Math.abs(tg.y-.5)<.012)tg.y=.5}else if(mode==='w'){const lx=((qx-b.x)*ar)*Math.cos(b.r)+(qy-b.y)*Math.sin(b.r),f=2*Math.abs(lx)/ar;tg.tx.fw=true;tg.tx.w=clamp(f/tg.scale-.56*(tg.tx.bp||1)*tg.tx.size/P.w,.08,3)}else tg.scale=clamp(o.s*Math.hypot((qx-b.x)*ar,qy-b.y)/d0,.05,8);S.dirty=1},
  up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(moved){commit();buildInsp()}};
 addEventListener('pointermove',mv);addEventListener('pointerup',up);e.preventDefault()});
$('#stage').addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();setZoom(S.zoom*(e.deltaY<0?1.15:1/1.15))}else if(e.shiftKey){const c=selClip();if(c){e.preventDefault();c.scale=clamp(c.scale*(e.deltaY<0?1.05:.95),.05,8);S.dirty=1;clearTimeout(S._w);S._w=setTimeout(()=>{commit();buildInsp()},300)}}},{passive:false});

/* ---------- timeline ---------- */
const LW=56,lbl=c=>c.type==='text'?c.tx.s.replace(/\n/g,' '):(getM(c.mediaId)||{}).name||c.type;
function renderTL(){const sc=$('#tlScroll'),n=P.tracks.length,D=Math.max(dur()+8,(sc.clientWidth-LW)/S.pps),W=Math.ceil(D*S.pps);
 const st=[.5,1,2,5,10,15,30,60,120].find(s=>s*S.pps>=70)||120;let h=`<div id="ruler" style="width:${LW+W}px">`;
 for(let t=0;t<=D;t+=st)h+=`<i style="left:${LW+t*S.pps}px"><b>${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}${t%1?'.5':''}</b></i>`;h+='</div>';
 for(let i=n-1;i>=0;i--){h+=`<div class="row" data-ti="${i}" style="width:${LW+W}px"><span class="lab"><button class="lk${P.tracks[i].locked?' on':''}" data-ti="${i}" title="${P.tracks[i].locked?'Unlock layer':'Lock layer'}" aria-label="Lock layer ${i+1}"><svg class="ic"><use href="#i-${P.tracks[i].locked?'lock':'unlock'}"/></svg></button><i>${i+1}</i></span>`;
  P.tracks[i].clips.forEach(c=>{const m=getM(c.mediaId),bg=c.type==='video'&&m&&m.thumb?`background-image:url(${m.thumb});`:'';
   h+=`<div class="clip ${c.type}${c.id===S.sel?' sel':''}${P.tracks[i].locked?' lockd':''}" data-id="${c.id}" style="${bg}left:${LW+c.start*S.pps}px;width:${Math.max(8,c.dur*S.pps)}px"><span>${esc(lbl(c))}</span><u class="hl"></u><u class="hr"></u></div>`});h+='</div>'}
 $('#tlInner').innerHTML=h+'<div id="ph"></div>';updPH()}
function updPH(){const ph=$('#ph');if(!ph)return;const x=LW+S.t*S.pps;ph.style.left=x+'px';const sc=$('#tlScroll');if(S.playing&&(x>sc.scrollLeft+sc.clientWidth-40||x<sc.scrollLeft+LW))sc.scrollLeft=x-LW-80}
function seekDrag(e){const inner=$('#tlInner'),f=ev=>{seek((ev.clientX-inner.getBoundingClientRect().left-LW)/S.pps)};f(e);const up=()=>{removeEventListener('pointermove',f);removeEventListener('pointerup',up)};addEventListener('pointermove',f);addEventListener('pointerup',up)}
$('#tlInner').addEventListener('pointerdown',e=>{if(e.target.closest('#edgeBtn'))return;const eb=$('#edgeBtn');if(eb)eb.remove();const lk=e.target.closest('.lk');if(lk){toggleLock(+lk.dataset.ti);return}const ce=e.target.closest('.clip');
 if(!ce){if(e.target.closest('.lab'))return;if(!e.target.closest('#ruler')&&S.sel){S.sel=null;buildInsp();renderTL()}seekDrag(e);return}
 const cl=findClip(ce.dataset.id);if(locked(trackOf(cl.id))){toast('This layer is locked. Tap its lock icon to edit it.');seekDrag(e);return}if(cl.id!==S.sel)select(cl.id);
 const mode=e.target.classList.contains('hl')?'l':e.target.classList.contains('hr')?'r':'m',o={start:cl.start,dur:cl.dur,in:cl.in},x0=e.clientX,y0=e.clientY,av=cl.type==='video'||cl.type==='audio';let moved=0;
 const snapT=(s,d)=>{const cs=[S.t];allClips().forEach(c=>{if(c!==cl){cs.push(c.start,c.start+c.dur)}});for(const c of cs){if(Math.abs(c-s)*S.pps<8)return c;if(Math.abs(c-(s+d))*S.pps<8)return c-d}return s};
 const mv=ev=>{if(!moved&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<5)return;const d=(ev.clientX-x0)/S.pps;moved=1;const cur=trackOf(cl.id);
  if(mode==='m'){const s=Math.max(0,snapT(o.start+d,cl.dur));let ti=cur;const row=[...document.querySelectorAll('.row')].find(r=>{const b=r.getBoundingClientRect();return ev.clientY>=b.top&&ev.clientY<b.bottom});if(row)ti=+row.dataset.ti;if(locked(ti))ti=cur;
   if(free(ti,s,cl.dur,cl.id)){cl.start=s;if(ti!==cur){P.tracks[cur].clips=P.tracks[cur].clips.filter(c=>c!==cl);P.tracks[ti].clips.push(cl)}}else if(free(cur,s,cl.dur,cl.id))cl.start=s}
  else if(mode==='l'){let nd=clamp(d,-o.start,o.dur-.1);if(av)nd=Math.max(nd,-o.in/cl.speed);if(free(cur,o.start+nd,o.dur-nd,cl.id)){cl.start=o.start+nd;cl.dur=o.dur-nd;if(av)cl.in=o.in+nd*cl.speed}}
  else{let nd=Math.max(.1,o.dur+d);if(av){const m=getM(cl.mediaId);if(m)nd=Math.min(nd,(m.dur-cl.in)/cl.speed)}if(free(cur,cl.start,nd,cl.id))cl.dur=nd}
  renderTL();S.dirty=1},
  up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(moved){commit();buildInsp()}else if(mode!=='m')edgePop(cl.id,mode)};
 addEventListener('pointermove',mv);addEventListener('pointerup',up);e.preventDefault()});
function toggleLock(ti){const t=P.tracks[ti];if(!t)return;t.locked=!t.locked;if(t.locked&&S.sel&&trackOf(S.sel)===ti)S.sel=null;commit();renderTL();buildInsp();S.dirty=1;toast(t.locked?'Layer '+(ti+1)+' locked':'Layer '+(ti+1)+' unlocked')}
function edgePop(id,mode){const cl=findClip(id);if(!cl)return;const row=$('.row[data-ti="'+trackOf(id)+'"]');if(!row)return;
 const b=document.createElement('button');b.id='edgeBtn';b.className='cta sm';b.textContent=mode==='l'?'⇤ To video start':'To video end ⇥';
 b.style.top=(row.offsetTop+40)+'px';b.style.left=(LW+(mode==='l'?cl.start:cl.start+cl.dur)*S.pps)+'px';b.style.transform=mode==='r'?'translateX(-100%)':'none';
 b.onclick=()=>{edgeSnap(id,mode);b.remove()};$('#tlInner').appendChild(b)}
function edgeSnap(id,mode){const cl=findClip(id);if(!cl)return;const others=P.tracks[trackOf(id)].clips.filter(c=>c.id!==id),av=cl.type==='video'||cl.type==='audio',m=getM(cl.mediaId),end=cl.start+cl.dur;let limited=false;
 if(mode==='l'){let ns=Math.max(0,...others.filter(c=>c.start+c.dur<=cl.start+1e-6).map(c=>c.start+c.dur));if(ns>0)limited=true;
  if(av){const lim=cl.start-cl.in/cl.speed;if(ns<lim){ns=Math.max(0,lim);limited=ns>0}}
  if(av)cl.in=Math.max(0,cl.in-(cl.start-ns)*cl.speed);cl.start=ns;cl.dur=end-ns}
 else{let ne=Math.max(end,...allClips().filter(c=>c.id!==id).map(c=>c.start+c.dur));const nx=Math.min(Infinity,...others.filter(c=>c.start>=end-1e-6).map(c=>c.start));if(nx<ne){ne=nx;limited=true}
  if(av&&m){const lim=cl.start+(m.dur-cl.in)/cl.speed;if(lim<ne){ne=lim;limited=true}}cl.dur=Math.max(.1,ne-cl.start)}
 if(limited)toast('Stopped where the footage ends or another clip starts on this layer');commit();renderTL();buildInsp();S.dirty=1}
$('#tz').oninput=e=>{S.pps=+e.target.value;renderTL()};
$('#addL').onclick=()=>{P.tracks.push({id:uid(),clips:[]});commit();renderTL()};
$('#splitB').onclick=split;$('#dupB').onclick=dupe;$('#delB').onclick=del;

/* ---------- panels ---------- */
function renderPanel(){const p=$('#panel');$$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.tab));let h='';
 if(S.tab==='media')h=`<button class="cta" id="imp">+ Import media</button><p class="hint">Photos, videos and audio. Tap an item to add it at the playhead.</p><div class="mg">${P.media.map(m=>`<div class="mw"><button class="mi" data-m="${m.id}">${m.thumb?`<img src="${m.thumb}" alt="">`:'<span class="ic">♪</span>'}<span>${esc(m.name)}</span><small>${m.type==='image'?'photo':fmt(m.dur).slice(0,5)}</small></button><button class="mx" data-md="${m.id}" title="Remove from project" aria-label="Remove from project">×</button></div>`).join('')}</div>`;
 else if(S.tab==='text')h=`<button class="cta" data-tp="Plain">+ Add text</button><p class="hint">Styles</p><div class="pg">${Object.entries(TEXTP).map(([k,v])=>`<button class="pv" data-tp="${k}" style="color:${v.fill||'#fff'};background:${v.bo?(v.bg||'#000'):'var(--p2)'}">${k}</button>`).join('')}</div><button id="impFont">Import font file…</button><p class="hint">Urdu text works too. Pick a font that has Urdu letters, such as Noto Nastaliq Urdu.</p>`;
 else if(S.tab==='fx')h=`<p class="hint">Select a video or photo on the timeline, then pick a look. Fine controls are in Properties.</p><div class="pg">${Object.keys(FILTERS).map(k=>`<button class="pv" data-fx="${k}">${k}</button>`).join('')}</div>`;
 else if(S.tab==='anim'){const g=(t,s,l)=>`<div class="grp"><h5>${t}</h5><div class="pg">${l.map(([v,n])=>`<button data-an="${s}:${v}">${n}</button>`).join('')}</div></div>`;h=`<p class="hint">Select a clip, then pick. Transitions are the in and out animations at the clip edges.</p>${g('Transition in','ain',ANIMS)}${g('Transition out','aout',ANIMS)}${g('Motion while playing','mo',MOTIONS)}`}
 else h=`<h4 style="color:var(--acc)">Auto captions</h4><p class="hint">Listens to the selected clip (or the first video or audio) and adds timed text. Works offline after the first model download.</p>
  <label class="f"><b>Spoken language</b><select id="clang"><option value="auto">Detect automatically<option value="urdu">Urdu<option value="hindi">Hindi<option value="english">English<option value="arabic">Arabic<option value="punjabi">Punjabi</select></label>
  <label class="f"><b>Accuracy</b><select id="cmod"><option value="tiny">Fast (40 MB)<option value="base" selected>Balanced (80 MB)<option value="small">Best (250 MB)</select></label>
  <label class="f"><b>Words per caption</b><select id="cw"><option>2<option selected>3<option>4<option>5<option>7</select></label>
  <label class="f"><b>Style</b><select id="csty">${Object.keys(CAPS).map(k=>`<option>${k}`).join('')}</select></label>
  <button class="cta" id="gen" style="width:100%">Generate captions</button><div class="pbar"><i id="cbar"></i></div><p class="hint" id="cst"></p>`;
 p.innerHTML=h}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){S.tab=b.dataset.t;renderPanel()}};
$('#panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.id==='imp')$('#fileIn').click();else if(d.md)removeMedia(d.md);else if(d.m){addMedia(d.m);if(NARROW())sheet(null)}else if(d.tp){addText(d.tp);if(NARROW())sheet('i')}
 else if(d.fx){const c=selClip();if(!c||(c.type!=='video'&&c.type!=='image'&&c.type!=='text'))return toast('Select a video or photo first');c.fx={...FXD,...FILTERS[d.fx]};commit();buildInsp();S.dirty=1}
 else if(d.an){const c=selClip();if(!c)return toast('Select a clip first');const[k,v]=d.an.split(':');if(k==='mo')c.mo=v;else c[k].t=v;commit();buildInsp();S.dirty=1}
 else if(b.id==='gen')genCaptions();else if(b.id==='impFont')$('#fontIn').click()});
$('#fontIn').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const n=f.name.replace(/\.[^.]+$/,'');try{const ff=new FontFace(n,await f.arrayBuffer());await ff.load();document.fonts.add(ff);FONTS.unshift(n);const c=selClip();if(c&&c.type==='text'){c.tx.font=n;commit()}buildInsp();S.dirty=1;toast('Font added: '+n+' (re-import after restarting the app)')}catch(x){toast('Could not load that font')}};

/* ---------- inspector ---------- */
function buildInsp(){const cl=selClip(),box=$('#inspIn');
 if(!cl){box.innerHTML=`<h4>Canvas (player shape)</h4><div class="seg" id="pr">${Object.keys(RATIOS).map(r=>`<button data-r="${r}" class="${RATIOS[r][0]===P.w&&RATIOS[r][1]===P.h?'on':''}">${r}</button>`).join('')}<button data-r="orig">Original</button></div><label class="f"><b>Background colour</b><input type="color" data-p="bg" value="${P.bg||'#000000'}"></label><label class="f"><b>Frame rate</b><select data-p="fps">${[24,30,60].map(f=>`<option ${f===P.fps?'selected':''}>${f}`).join('')}</select></label><p class="hint">Pick a canvas shape: videos of any size fit inside it. Select a clip and use Fit or Fill to change how it sits. Tap a clip on the preview or timeline to edit it. Drag to move and drag the yellow dot to resize.</p>`;return}
 const R=(l,k,mn,mx,st,u='')=>{const v=get(cl,k);return`<label class="f"><b>${l}</b><output>${rd(v)}${u}</output><input type="range" data-k="${k}" data-u="${u}" min="${mn}" max="${mx}" step="${st}" value="${v}"></label>`};
 const N=(l,k)=>`<label class="f"><b>${l}</b><input type="number" step="0.1" min="0" data-k="${k}" value="${rd(get(cl,k))}"></label>`;
 const C=(l,k)=>`<label class="f"><b>${l}</b><input type="color" data-k="${k}" value="${get(cl,k)}"></label>`;
 const K=(l,k)=>`<label class="f ck"><input type="checkbox" data-k="${k}" ${get(cl,k)?'checked':''}><b>${l}</b></label>`;
 const SEL=(l,k,o)=>`<label class="f"><b>${l}</b><select data-k="${k}">${o.map(x=>{const[v,n]=Array.isArray(x)?x:[x,x];return`<option value="${esc(v)}" ${get(cl,k)==v?'selected':''}>${esc(n)}`}).join('')}</select></label>`;
 const vis=cl.type!=='audio',av=cl.type==='video'||cl.type==='audio';let h='';
 if(cl.type==='text'){const T=cl.tx;if(!T.bs)T.bs='round';if(!T.bp)T.bp=1;h+=`<h4>Text</h4><textarea rows="3" data-k="tx.s">${esc(T.s)}</textarea>${SEL('Font','tx.font',FONTS)}${R('Size','tx.size',16,300,1)}${C('Colour','tx.fill')}${C('Outline','tx.stroke')}${R('Outline width','tx.sw',0,20,1)}${K('Shadow','tx.sh')}${SEL('Box style','tx.bs',[['none','No box'],['rect','Square'],['round','Rounded'],['pill','Pill'],['line','Line highlight'],['outline','Outline'],['hard','Hard shadow']])}${C('Box colour','tx.bg')}${R('Box opacity','tx.bo',0,1,.05)}${R('Box padding','tx.bp',.3,2,.05)}${SEL('Align','tx.al',['left','center','right'])}${R('Wrap width','tx.w',.2,1,.02)}${K('Bold','tx.b')}${K('Italic','tx.i')}`}
 h+=`<h4>Timing</h4>${N('Start (s)','start')}${N('Length (s)','dur')}`;
 if(vis){h+=`<h4>Layout</h4>${R('Position X','x',-.5,1.5,.005)}${R('Position Y','y',-.5,1.5,.005)}${R('Size','scale',.05,6,.01)}${R('Rotate','rot',-180,180,1,'°')}${R('Opacity','op',0,1,.01)}`;
  if(cl.type!=='text')h+=`<div class="row2"><button data-a="fit">Fit</button><button data-a="fill">Fill</button></div><h4>Crop</h4>${R('Left','crop.l',0,.9,.01)}${R('Right','crop.r',0,.9,.01)}${R('Top','crop.t',0,.9,.01)}${R('Bottom','crop.b',0,.9,.01)}`;
  h+=`<h4>Colour</h4>${R('Brightness','fx.br',0,200,1,'%')}${R('Contrast','fx.co',0,200,1,'%')}${R('Saturation','fx.sa',0,250,1,'%')}${R('Blur','fx.bl',0,30,.5)}${R('Black & white','fx.gr',0,100,1,'%')}${R('Sepia','fx.se',0,100,1,'%')}${R('Hue','fx.hu',-180,180,1,'°')}`}
 if(av)h+=`<h4>Audio</h4>${R('Volume','vol',0,2,.01)}${R('Speed','speed',.25,4,.05,'×')}`;
 if(vis)h+=`<h4>Animation</h4>${SEL('In','ain.t',ANIMS)}${R('In length (s)','ain.d',.1,3,.1)}${SEL('Out','aout.t',ANIMS)}${R('Out length (s)','aout.d',.1,3,.1)}${SEL('Motion','mo',MOTIONS)}`;
 h+=`<div class="row2" style="margin-top:14px"><button data-a="split">Split</button><button data-a="dup">Duplicate</button><button data-a="del">Delete</button></div>`;box.innerHTML=h}
$('#insp').addEventListener('input',e=>{const t=e.target,cl=selClip();if(t.dataset.p){P[t.dataset.p]=t.dataset.p==='fps'?+t.value:t.value;S.dirty=1;return}
 if(!cl||!t.dataset.k)return;const k=t.dataset.k;let v=t.type==='checkbox'?t.checked:(t.type==='range'||t.type==='number')?+t.value:t.value;
 if(t.type==='number'&&(k==='dur'&&v<.1))v=.1;set(cl,k,v);if(k==='tx.bs'&&v!=='none'&&cl.tx.bo===0)cl.tx.bo=.85;const o=t.parentNode.querySelector('output');if(o)o.textContent=rd(v)+(t.dataset.u||'');S.dirty=1});
$('#insp').addEventListener('change',e=>{const t=e.target;if(t.dataset.p){commit();return}const k=t.dataset.k;if(!k)return;commit();if(k==='start'||k==='dur'||k==='tx.s')renderTL();if(t.tagName==='SELECT')buildInsp()});
$('#insp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
 if(a==='split')split();else if(a==='dup')dupe();else if(a==='del')del();else if(a==='fit'||a==='fill')fillClip(a);
 else if(b.dataset.r){let w,h;if(b.dataset.r==='orig'){const c=allClips().find(c=>c.type==='video'||c.type==='image'),m=c&&getM(c.mediaId);if(!m||!m.w)return toast('Add a video or photo first');const r=m.w/m.h;if(r<1){w=1080;h=Math.round(1080/r/2)*2}else{h=1080;w=Math.round(1080*r/2)*2}}else[w,h]=RATIOS[b.dataset.r];P.w=w;P.h=h;commit();sizeCanvas();buildInsp()}});

/* ---------- captions (Whisper in the browser) ---------- */
async function genCaptions(){const st=t=>$('#cst').textContent=t,bar=p=>$('#cbar').style.width=p+'%';
 let cl=selClip();if(!cl||(cl.type!=='video'&&cl.type!=='audio'))cl=allClips().find(c=>c.type==='video'||c.type==='audio');
 if(!cl)return toast('Add a video or audio clip first');
 const lang=$('#clang').value,model=$('#cmod').value,per=+$('#cw').value,sty=CAPS[$('#csty').value];$('#gen').disabled=true;
 try{st('Reading audio…');bar(5);const buf=await(await fetch(S.url[cl.mediaId])).arrayBuffer();
  const tmp=new AudioContext(),ab=await tmp.decodeAudioData(buf);tmp.close();
  const sr=ab.sampleRate,s0=Math.floor(cl.in*sr),s1=Math.min(ab.length,Math.floor((cl.in+cl.dur*cl.speed)*sr)),len=Math.max(1,s1-s0);
  const b2=new AudioContext().createBuffer(ab.numberOfChannels,len,sr);for(let c=0;c<ab.numberOfChannels;c++)b2.copyToChannel(ab.getChannelData(c).subarray(s0,s1),c);
  const off=new OfflineAudioContext(1,Math.ceil(len/sr*16000),16000),src=off.createBufferSource();src.buffer=b2;src.connect(off.destination);src.start();
  const pcm=(await off.startRendering()).getChannelData(0);bar(15);st('Loading speech model (first time needs internet)…');
  const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');env.allowLocalModels=false;
  const asr=await pipeline('automatic-speech-recognition','Xenova/whisper-'+model,{progress_callback:p=>{if(p.status==='progress'){bar(15+p.progress*.5);st('Downloading model '+Math.round(p.progress)+'%')}}});
  bar(70);st('Listening… this can take a minute');
  const out=await asr(pcm,{chunk_length_s:30,stride_length_s:5,return_timestamps:true,task:'transcribe',...(lang==='auto'?{}:{language:lang})});
  const items=[];(out.chunks||[]).forEach(ch=>{const words=ch.text.trim().split(/\s+/).filter(Boolean);if(!words.length)return;const a=ch.timestamp[0]||0,b=ch.timestamp[1]==null?cl.dur*cl.speed:ch.timestamp[1],n=Math.ceil(words.length/per);
   for(let i=0;i<n;i++){const ws=words.slice(i*per,(i+1)*per),t0=a+(b-a)*i/n,t1=a+(b-a)*(i+1)/n;items.push({s:ws.join(' '),a:cl.start+t0/cl.speed,d:Math.max(.2,(t1-t0)/cl.speed)})}});
  if(!items.length){st('No speech found.');$('#gen').disabled=false;return}
  const {an,...cs}=sty;const tr={id:uid(),clips:[]};P.tracks.push(tr);
  items.forEach(it=>{const c=baseClip({type:'text',start:it.a,dur:it.d,y:.74,tx:{...TXD,size:84,b:true,sh:true,...cs,s:it.s}});if(an)c.ain={t:an,d:.15};tr.clips.push(c)});
  commit();renderTL();S.dirty=1;bar(100);st(`Done. Added ${items.length} captions on a new layer. Edit any caption by selecting it.`)}
 catch(err){console.error(err);st('Captions failed: '+(err.message||err)+'. Check your internet connection for the first download.');bar(0)}
 $('#gen').disabled=false}

/* ---------- export ---------- */
const dims=s=>{const ar=P.w/P.h;let w,h;if(ar<1){w=s;h=s/ar}else{h=s;w=s*ar}return[Math.round(w/2)*2,Math.round(h/2)*2]};
const NATIVE=()=>{const C=window.Capacitor;return !!(C&&C.isNativePlatform&&C.isNativePlatform())};
const nat=n=>{try{const C=window.Capacitor;return C.registerPlugin?C.registerPlugin(n):C.Plugins[n]}catch(e){return null}};
const b64=blob=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]||'');f.readAsDataURL(blob)});
const safeName=n=>String(n||'').replace(/[\\/:*?"<>|]+/g,'_').trim()||'AAS REELS EDITOR';
const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return ''+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'_'+p(d.getHours())+p(d.getMinutes())};
function exportDlg(){if(!dur())return toast('Add something to the timeline first');play(false);
 modal(`<h3>Export</h3><label class="f"><b>File name</b><input id="xn" value="AAS REELS EDITOR_${stamp()}" autocomplete="off"></label><p class="hint">The part after the underscore is your video ID. Keep it or change it. Your video is saved in the folder <b>AAS REELS EDITOR</b>${NATIVE()?' inside Movies, so it shows up in your gallery':''}.</p><label class="f"><b>Resolution</b><select id="xr"><option value="720">720p HD<option value="1080" selected>1080p Full HD<option value="1440">1440p 2K<option value="2160">2160p 4K</select></label><label class="f"><b>Frame rate</b><select id="xf">${[24,30,60].map(f=>`<option ${f===P.fps?'selected':''}>${f}`).join('')}</select></label><p class="hint">Rendering runs at playback speed. Keep the app open and the screen on until it finishes.</p><div class="row2"><button id="xc">Cancel</button><button class="cta" id="xg">Start export</button></div>`,()=>{
  $('#xc').onclick=closeModal;$('#xg').onclick=()=>startExport(+$('#xr').value,+$('#xf').value,$('#xn').value)})}
const MASCOT=`<svg class="mc" viewBox="0 0 160 160" aria-hidden="true"><ellipse cx="80" cy="150" rx="30" ry="6" fill="#000" opacity=".45"/>
<g class="lines" fill="#FFD400"><rect x="2" y="64" width="28" height="4" rx="2"/><rect x="0" y="84" width="32" height="4" rx="2"/><rect x="6" y="104" width="24" height="4" rx="2"/></g>
<g class="flag"><rect x="144" y="40" width="4" height="86" rx="2" fill="#ddd"/><path class="fl" d="M148 42h-24l8 9-8 9h24z" fill="#FF5D73"/></g>
<g class="conf"><rect class="cf" x="18" y="0" width="7" height="11" fill="#FF5D73" style="animation-delay:0s"/><rect class="cf" x="46" y="0" width="7" height="11" fill="#7DF9FF" style="animation-delay:.35s"/><rect class="cf" x="74" y="0" width="7" height="11" fill="#FFD400" style="animation-delay:.12s"/><rect class="cf" x="100" y="0" width="7" height="11" fill="#9b7bff" style="animation-delay:.55s"/><rect class="cf" x="126" y="0" width="7" height="11" fill="#5df09a" style="animation-delay:.25s"/><rect class="cf" x="60" y="0" width="7" height="11" fill="#FF8A4C" style="animation-delay:.7s"/><rect class="cf" x="138" y="0" width="7" height="11" fill="#FF5D73" style="animation-delay:.45s"/></g>
<g class="stars"><g transform="translate(24,34)"><path class="st" d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2z" fill="#FFF3A0"/></g><g transform="translate(138,30)"><path class="st st2" d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2z" fill="#FFF3A0"/></g><g transform="translate(130,100)"><path class="st" d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5z" fill="#FFF3A0"/></g></g>
<g class="hero"><g class="legs"><rect class="limb leg ll" x="61" y="112" width="15" height="28" rx="7"/><rect class="limb leg lr" x="85" y="112" width="15" height="28" rx="7"/></g>
<g class="arm al"><rect class="limb" x="29" y="80" width="14" height="32" rx="7"/><circle class="hand" cx="36" cy="114" r="8"/></g>
<g class="arm ar"><rect class="limb" x="117" y="80" width="14" height="32" rx="7"/><circle class="hand" cx="124" cy="114" r="8"/></g>
<circle class="body" cx="80" cy="76" r="44"/><path class="tuft" d="M70 34c-1-11 8-15 15-10-3 3-2 6 4 8-7 3-14 4-19 2z"/>
<g class="eye el"><ellipse cx="64" cy="72" rx="9" ry="11" fill="#fff"/><circle cx="66" cy="74" r="5" fill="#111"/></g><g class="eye er"><ellipse cx="96" cy="72" rx="9" ry="11" fill="#fff"/><circle cx="98" cy="74" r="5" fill="#111"/></g>
<ellipse class="cheek" cx="50" cy="90" rx="7" ry="4"/><ellipse class="cheek" cx="110" cy="90" rx="7" ry="4"/>
<path class="mouth m1" d="M66 94q14 13 28 0"/><path class="mouth m2" d="M63 90q17 27 34 0z"/>
<path class="sweat" d="M122 56c4 7 7 11 7 15a7 7 0 0 1-14 0c0-4 3-8 7-15z" fill="#7DD3FC"/></g></svg>`;
const XMSG={start:'Export started!',way:"You're on the way!",half:'Halfway there, great work!',near:"You're almost there!",done:'Done! Your video has been exported'};
let xs='';
function exportUI(){xs='';const m=$('#mbody');m.className='xm';
 m.innerHTML=`<div class="xbox" id="xbox" data-s="start"><button class="xk" id="xk" aria-label="Cancel export">✕</button><b class="xpct" id="xpct">0%</b><div class="xmc">${MASCOT}</div><p class="xmsg pop" id="xmsg">${XMSG.start}</p><div class="pbar" id="xbar"><i id="xp"></i></div><div class="xacts hidden" id="xacts"></div><div class="xfoot"><svg class="lg"><use href="#logo"/></svg><div><b>AAS REELS EDITOR</b><small>Awais AI Studio</small></div></div></div>`;
 $('#modal').classList.remove('hidden');$('#xk').onclick=()=>{if(EXP){EXP.cancel=1;S.playing=false}else closeModal()}}
function setX(st,p,msg){const box=$('#xbox');if(!box)return;if(st!==xs){xs=st;box.dataset.s=st;const mm=$('#xmsg');mm.textContent=msg||XMSG[st];mm.classList.remove('pop');void mm.offsetWidth;mm.classList.add('pop')}
 $('#xpct').textContent=Math.round(p)+'%';$('#xp').style.width=p+'%'}
function xProgress(p){if(!$('#xbox'))return;setX(p<5?'start':p<40?'way':p<62?'half':'near',p)}
function xErr(msg){const m=$('#mbody');m.className='';m.innerHTML=`<h3>Export problem</h3><p class="hint">${esc(msg)}</p><button class="cta" id="xok">OK</button>`;$('#xok').onclick=closeModal}
function xDone(info,uri){setX('done',100);$('#xk').classList.add('hidden');$('#xbar').classList.add('hidden');const a=$('#xacts');a.classList.remove('hidden');
 a.innerHTML=`<small class="mu">${esc(info)}</small><div class="row2"><button class="cta sm" id="xok">Close</button>${uri?'<button id="xsh">Share</button>':''}</div>`;$('#xok').onclick=closeModal;
 if(uri)$('#xsh').onclick=async()=>{try{await nat('AasSave').share({uri,mime:'video/mp4'})}catch(e){toast('Could not open share')}}}
async function probeMime(cands,W,H,fps){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
 for(const t of cands){if(!MediaRecorder.isTypeSupported(t))continue;
  try{const st=c.captureStream(fps),rc=new MediaRecorder(st,{mimeType:t,videoBitsPerSecond:clamp(W*H*fps*.08,3e6,4e7)});let n=0;rc.ondataavailable=e=>{n+=e.data.size};
   const stopped=new Promise(res=>rc.onstop=res);rc.start(150);const t0=performance.now();
   while(performance.now()-t0<650){x.fillStyle='hsl('+(performance.now()/4%360)+',60%,45%)';x.fillRect(0,0,W,H);await new Promise(r=>requestAnimationFrame(r))}
   try{rc.requestData()}catch(e){}rc.stop();await stopped;st.getTracks().forEach(k=>k.stop());if(n>0)return t}catch(e){}}
 return null}
async function startExport(short,fps,rawName){const [W,H]=dims(short),name=safeName(rawName),keep=S.t;
 if(IS_APP&&!(await aas.expStart(name))){closeModal();return}
 exportUI();setX('start',0,'Getting ready…');
 const cands=IS_APP?['video/webm;codecs=h264,opus','video/webm;codecs=vp9,opus','video/webm']:['video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
 const mt=await probeMime(cands,W,H,fps);
 if(!mt){if(IS_APP)await aas.expFinish({cancel:true});xErr('This device could not start the video encoder at '+W+'×'+H+'. Please try a lower resolution such as 720p.');return}
 const ext=mt.includes('mp4')?'.mp4':'.webm',fname=name+ext,mime=mt.split(';')[0];let sink=null,pl=null;
 if(!IS_APP&&NATIVE()){pl=nat('AasSave');if(pl){try{await pl.begin({name:fname,mime});sink='native'}catch(e){sink=null}}}
 ensureAC();try{await AC.resume()}catch(e){}
 const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d'),vs=c.captureStream(fps);
 const osc=AC.createOscillator(),og=AC.createGain();og.gain.value=0;osc.connect(og);og.connect(EXPDEST);osc.start();
 EXPDEST.stream.getAudioTracks().forEach(t=>vs.addTrack(t));
 let wl=null;try{wl=await navigator.wakeLock.request('screen')}catch(e){}
 const rec=new MediaRecorder(vs,{mimeType:mt,videoBitsPerSecond:clamp(W*H*fps*.1,4e6,6e7),audioBitsPerSecond:192000}),parts=[];let q=Promise.resolve(),total=0,werr=null;
 rec.ondataavailable=e=>{if(!e.data.size)return;total+=e.data.size;
  if(IS_APP)q=q.then(async()=>aas.expChunk(await e.data.arrayBuffer())).catch(x=>werr=x);
  else if(sink==='native')q=q.then(async()=>pl.append({data:await b64(e.data)})).catch(x=>werr=x);
  else parts.push(e.data)};
 EXP={ctx,W,H,cancel:0,fin:0,done:async()=>{const x=EXP;S.playing=false;syncMedia(S.t,false);
   try{try{rec.requestData()}catch(e){}const stopped=new Promise(r=>rec.onstop=r);rec.stop();await stopped;await q}catch(e){}
   try{osc.stop()}catch(e){}try{wl&&wl.release()}catch(e){}EXP=null;S.t=keep;S.pb=keep;S.dirty=1;updUI();
   try{
    if(x.cancel){if(IS_APP)await aas.expFinish({cancel:true});else if(sink==='native')await pl.abort();closeModal();toast('Export cancelled');return}
    if(!total||werr){if(sink==='native')await pl.abort();if(IS_APP)await aas.expFinish({cancel:true});xErr(werr?'Saving failed: '+(werr.message||werr):'No video data was produced. Please try 720p or export again.');return}
    if(IS_APP){setX('near',99,'Converting to MP4…');const r=await aas.expFinish({fps});if(r.ok)xDone('Saved as MP4. Its folder was opened.');else{console.error(r.error);xErr('Conversion failed. '+(r.error||''))}}
    else if(sink==='native'){const r=await pl.finish();xDone('Saved in Movies / AAS REELS EDITOR',r&&r.uri)}
    else{const where=await saveBlob(new Blob(parts,{type:mime}),fname);xDone(where)}
   }catch(err){xErr('Export failed: '+(err.message||err))}}};
 S.t=0;S.pb=0;S.pt0=performance.now();syncMedia(0,false);draw(ctx,W,H,0,false,false);rec.start(1000);S.playing=true;updUI()}
async function saveBlob(b,name){
 if(NATIVE()){const C=window.Capacitor,{Filesystem}=C.Plugins,d=await b64(b);await Filesystem.writeFile({path:'AAS REELS EDITOR/'+name,data:d,directory:'DOCUMENTS',recursive:true});return 'Saved in Documents / AAS REELS EDITOR'}
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();return 'Saved to your downloads as '+name}

/* ---------- wiring ---------- */
$('#back').onclick=()=>{play(false);saveNow();showHome()};
$('#pname').oninput=e=>{P.name=e.target.value};$('#pname').onchange=()=>commit();
$('#undoB').onclick=undo;$('#redoB').onclick=redo;$('#exportB').onclick=exportDlg;
$('#playB').onclick=()=>play();$('#toStart').onclick=()=>seek(0);
$('#zi').onclick=()=>setZoom(S.zoom*1.25);$('#zo').onclick=()=>setZoom(S.zoom/1.25);$('#zf').onclick=()=>setZoom(1);
function sheet(w){const e=$('#ed');e.classList.toggle('sl',w==='l');e.classList.toggle('si',w==='i')}
$$('.sc').forEach(b=>b.onclick=()=>sheet(null));
$('#mtools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.mt;
 if(['media','text','fx','anim','cap'].includes(k)){S.tab=k;renderPanel();sheet('l')}
 else if(k==='canvas'){S.sel=null;renderTL();buildInsp();S.dirty=1;sheet('i')}
 else if(k==='props'){if(!selClip())return toast('Tap a clip on the timeline first');buildInsp();sheet('i')}
 else if(k==='split')split();else if(k==='dup')dupe();else if(k==='del')del();
 else if(k==='layer'){P.tracks.push({id:uid(),clips:[]});commit();renderTL();toast('New layer added')}});
addEventListener('keydown',e=>{if(!P||$('#ed').classList.contains('hidden')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&e.target.type!=='range')return;
 const k=e.key.toLowerCase();
 if(k===' '){e.preventDefault();play()}else if(k==='s'&&!e.ctrlKey)split();else if(k==='delete'||k==='backspace')del();
 else if(e.ctrlKey&&k==='z'){e.preventDefault();e.shiftKey?redo():undo()}else if(e.ctrlKey&&k==='y'){e.preventDefault();redo()}else if(e.ctrlKey&&k==='d'){e.preventDefault();dupe()}
 else if(k==='arrowleft')seek(S.t-1/P.fps);else if(k==='arrowright')seek(S.t+1/P.fps);else if(k==='home')seek(0)});
addEventListener('beforeunload',saveNow);
splash();
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js').catch(()=>{});
