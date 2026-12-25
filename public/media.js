import {getApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getFirestore,doc,getDoc,setDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
const app=getApp(document.getElementById("adnav")?"admin":undefined),db=getFirestore(app),auth=getAuth(app),ref=doc(db,"settings","media");
const ADMIN="ffcrs139@gmail.com",isAdminPage=!!document.getElementById("adnav"),MAX=8e6,CH=900000;
const SLOTS={login:"ग्राहक Login page",home:"ग्राहक Home page",alogin:"Admin Login page",admin:"Admin Panel"};
let C={},user=null,cur="",quiet=false,seq=0,loaded=false;
try{quiet=localStorage.getItem("elm_q")=="1"}catch(e){}

const css=document.createElement("style");
css.textContent=`html{background:#06100c}video#elm-bg,#lbg video,#hbg video{object-fit:var(--fit,contain)!important;object-position:center}
#elm-bg:not(.elm-blur),#lbg img,#lbg video:not(.elm-blur),#hbg img,#hbg video:not(.elm-blur){filter:blur(var(--bgblur,0px)) brightness(.7)!important}
.elm-blur{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;pointer-events:none;filter:blur(18px) brightness(.7)}
#lbg .elm-blur,#hbg .elm-blur{position:absolute;z-index:0}
#lbg video:not(.elm-blur),#hbg video:not(.elm-blur){position:relative}
body.elm-on{background:transparent!important}body.elm-on #lbg,body.elm-on #hbg{display:none}
#elm-bg{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;pointer-events:none;filter:brightness(.65)}
.elm-b{position:fixed;z-index:45;border:1px solid #fff5;border-radius:99px;background:#000a;color:#fff;font:600 13px system-ui;padding:8px 12px}
#elm-p{position:fixed;inset:0;z-index:80;background:#07120e;color:#fff;overflow:auto;padding:16px;font:14px system-ui}
#elm-p section{border:1px solid #fff2;border-radius:14px;padding:12px;margin:10px 0}#elm-p input,#elm-p select{max-width:100%;margin:6px 0}
#elm-p input[type=text]{width:100%;box-sizing:border-box;padding:9px;border-radius:9px;border:1px solid #fff3;background:#0006;color:#fff}
#elm-p button{padding:8px 12px;border-radius:9px;border:0;background:#16a34a;color:#fff;font-weight:700;margin:3px}`;
document.head.append(css);
const audio=new Audio();audio.loop=true;
const mute=document.createElement("button");mute.className="elm-b";mute.style.cssText="left:12px;bottom:calc(96px + env(safe-area-inset-bottom,0px));width:44px;height:44px;padding:0;font-size:19px;display:none";document.body.append(mute);

async function source(m){
 if(!m)return"";if(m.url)return m.url;
 const key="/elm/"+m.id;let cache=null;
 try{cache=await caches.open("elm");const hit=await cache.match(key);if(hit)return URL.createObjectURL(await hit.blob())}catch(e){}
 const parts=await Promise.all(Array.from({length:m.n},(_,i)=>getDoc(doc(db,"settings",`mf_${m.id}_${i}`))));
 const blob=await(await fetch(parts.map(p=>p.data().d).join(""))).blob();
 try{await cache?.put(key,new Response(blob))}catch(e){}
 return URL.createObjectURL(blob);
}
const slot=()=>isAdminPage?(document.getElementById("adnav").style.display=="none"?"alogin":"admin"):(user&&!document.querySelector(".au")?"home":"login");
const play=el=>el.play().catch(()=>{if(el.tagName=="VIDEO"){el.muted=true;el.play().catch(()=>{})}});
function sync(){
 const s=C[cur]||{},v=document.querySelector("video#elm-bg");
 document.documentElement.style.setProperty("--fit",s.fit||"contain");
 document.documentElement.style.setProperty("--bgblur",(s.blur||0)+"px");
 if(v){v.muted=quiet||!s.sound;v.volume=(s.vvol??60)/100;play(v)}
 audio.volume=(s.avol??60)/100;
 if(audio.src&&!quiet&&!document.hidden)play(audio);else audio.pause();
 mute.style.display=audio.src||(v&&s.sound)?"":"none";mute.textContent=quiet?"🔇":"🔊";
}
async function apply(){
 const my=++seq,s=C[cur]||{};
 try{
  const [b,a]=await Promise.all([source(s.bg),source(s.audio)]);if(my!=seq)return;
  document.getElementById("elm-bg")?.remove();
  document.body.classList.toggle("elm-on",!!b);
  if(b){const video=s.bg.type=="video",el=document.createElement(video?"video":"img");el.id="elm-bg";if(video){el.loop=el.autoplay=el.muted=el.playsInline=true}el.src=b;document.body.prepend(el)}
  if(a){if(audio.src!=new URL(a,location.href).href)audio.src=a}else{audio.pause();audio.removeAttribute("src")}
  sync();
 }catch(e){console.warn("media",e)}
}
// पूरा video को पछाडि धमिलो copy: कालो भाग देखिँदैन
function blurFill(){
 const full=getComputedStyle(document.documentElement).getPropertyValue("--fit").trim()!="cover";
 document.querySelectorAll(".elm-blur").forEach(b=>{if(!full||!b.of.isConnected||b.src0!=b.of.getAttribute("src"))b.remove()});
 if(full)document.querySelectorAll("video#elm-bg,#lbg video,#hbg video").forEach(v=>{
  if(v.previousElementSibling?.of===v||v.readyState<2)return;
  const c=document.createElement("canvas");c.width=32;c.height=Math.round(32*v.videoHeight/v.videoWidth)||56;c.getContext("2d").drawImage(v,0,0,c.width,c.height);
  c.className="elm-blur";c.of=v;c.src0=v.getAttribute("src");v.before(c)});
}
setInterval(blurFill,1000);
mute.onclick=()=>{quiet=!quiet;try{localStorage.setItem("elm_q",quiet?"1":"0")}catch(e){}sync()};
// browser ले पहिलो touch अघि आवाज बजाउन दिँदैन
document.addEventListener("click",e=>{if(e.target!==mute)sync()},{once:false,capture:false});
document.addEventListener("visibilitychange",sync);
setInterval(()=>{const n=slot();if(n!=cur){cur=n;apply()}},600);
const ts=document.createElement("style");document.head.append(ts);
const tag=()=>{const c=C.tagColor;ts.textContent=c?`.tagbig{color:color-mix(in srgb,${c} 30%,#fff)!important;-webkit-text-fill-color:color-mix(in srgb,${c} 30%,#fff)!important;background:none!important;text-shadow:0 0 8px ${c},0 0 20px ${c},0 0 36px ${c},0 1px 3px #000!important}`:""};
const gs=document.createElement("style");document.head.append(gs);
const glass=()=>{const g=C[isAdminPage?"glassAdmin":"glassWeb"];if(!g){gs.textContent="";return}
 const b=(g.blur??30)*.24,o=(g.dark??35)*.009;
 gs.textContent=`html body .card,html body .kpi,html body #adnav,html body #nav,html body .au,html body .bal,html body .sts>div,html body .mb,html body .savebar{backdrop-filter:blur(${b}px)!important;-webkit-backdrop-filter:blur(${b}px)!important;background-color:rgba(10,18,16,${o})!important;background-image:linear-gradient(140deg,rgba(255,255,255,.08),rgba(255,255,255,.01))!important}`};
const paint=()=>{document.documentElement.style.setProperty("--acc",C.accent||"#facc15");glass();tag();maint()};
function maint(){
 if(isAdminPage)return;const on=!location.pathname.startsWith("/reset")&&C.maint?.on&&user?.email?.toLowerCase()!=ADMIN;let o=document.getElementById("elm-mt");
 document.body.classList.toggle("elm-mtn",!!on);
 if(!on){o?.remove();return}
 if(!o){o=document.createElement("div");o.id="elm-mt";o.style.cssText="position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;color:#fff;font:16px system-ui";o.innerHTML='<div class="lqg" style="padding:30px 24px;max-width:340px"><div class="lqi" style="font-size:54px">🛠️</div><h2 style="margin:8px 0">Under Maintenance</h2><p style="color:#e2e8f0;margin:0"></p></div>';document.body.append(o)}
 o.querySelector("p").textContent=C.maint.text||"We are working on an update. Please come back soon.";quiet=true;audio.pause();
}
let booted=false,seen;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// सबै settings, background र photo आइसकेपछि मात्र पेज देखाउने
async function settle(){
 await Promise.race([wait(7000),(async()=>{cur=slot();await Promise.allSettled([apply(),...["main","badges","banner","loginbg","homebg","anim"].map(i=>getDoc(doc(db,"settings",i)))]);await wait(600);
  await Promise.allSettled([...document.images].filter(i=>i.src).map(i=>i.decode()));
  const v=document.querySelector("video#elm-bg,#lbg video,#hbg video");if(v&&v.readyState<2)await Promise.race([wait(2500),new Promise(r=>v.addEventListener("loadeddata",r,{once:true}))])})()]);
}
function cover(){
 if(document.getElementById("boot"))return;const b=document.createElement("div");b.id="boot";b.textContent="EarnLink";
 b.style.cssText="position:fixed;inset:0;z-index:998;background:#06100c;display:grid;place-content:center;color:#22c55e;font:800 26px system-ui;transition:opacity .3s";document.body.append(b);settle().then(ready);
}
/* हिउँ, सिक्का, फूल */
const cv=document.createElement("canvas");cv.style.cssText="position:fixed;inset:0;width:100%;height:100%;z-index:44;pointer-events:none";
let raf=0,key="";
function snow(){
 const f=C.fx||{},on=f.type&&f.type!="off"&&(!isAdminPage||f.admin)&&!matchMedia("(prefers-reduced-motion:reduce)").matches;
 const k=on?f.type+(f.amount??40):"";if(k==key)return;key=k;cancelAnimationFrame(raf);cv.remove();if(!on)return;
 document.body.append(cv);const x=cv.getContext("2d"),s=document.createElement("canvas"),g=s.getContext("2d");s.width=s.height=64;
 g.font="48px system-ui";g.textAlign="center";g.textBaseline="middle";g.shadowColor=f.type=="snow"?"#7dd3fc":"#22c55e";g.shadowBlur=10;g.fillStyle="#fff";
 g.fillText({snow:"❄\uFE0E",coin:"🪙",flower:"🌸",star:"✨"}[f.type]||"❄",32,34);
 const P=Array.from({length:Math.min(lite?25:90,f.amount??40)},()=>({x:Math.random(),y:Math.random(),r:10+Math.random()*16,v:.03+Math.random()*.06,p:Math.random()*7}));
 let last=performance.now();
 const step=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;if(cv.width!=innerWidth||cv.height!=innerHeight){cv.width=innerWidth;cv.height=innerHeight}
  x.clearRect(0,0,cv.width,cv.height);for(const p of P){p.y+=p.v*dt*(p.r/16);p.p+=dt;if(p.y>1.05){p.y=-.05;p.x=Math.random()}
  x.save();x.translate(p.x*cv.width+Math.sin(p.p)*18,p.y*cv.height);x.rotate(Math.sin(p.p*.7)*.6);x.drawImage(s,-p.r/2,-p.r/2,p.r,p.r);x.restore()}raf=requestAnimationFrame(step)};
 raf=requestAnimationFrame(step);
}
const lite=(navigator.deviceMemory||8)<=3||(navigator.hardwareConcurrency||8)<=4;
document.body.classList.toggle("lite",lite);
// पेज बदलिँदा card एकपछि अर्को उफ्रिँदै आउने
function enter(){
 if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;
 [...(document.getElementById("app")?.children||[])].slice(0,8).forEach((el,i)=>el.animate([{opacity:0,transform:"translateY(28px) scale(.94)"},{opacity:1,transform:"none"}],{duration:420,delay:i*55,easing:"cubic-bezier(.34,1.56,.64,1)",fill:"backwards"}));
}
document.addEventListener("click",e=>{if(e.target.closest("#nav button,#adnav button"))requestAnimationFrame(enter)});
const ready=()=>{const b=document.getElementById("boot");if(b){b.style.opacity=0;setTimeout(()=>b.remove(),300);enter()}};
try{C=JSON.parse(localStorage.getItem("elm_c"))||{};paint();snow()}catch(e){}
onSnapshot(ref,d=>{C=d.data()||{};loaded=true;try{localStorage.setItem("elm_c",JSON.stringify(C))}catch(e){}maint();snow();if(!booted){booted=true;settle().then(ready)}glass();tag();document.documentElement.style.setProperty("--acc",C.accent||"#facc15");cur=slot();apply()},()=>{});

/* ---------- admin controls ---------- */
const save=data=>setDoc(ref,data,{merge:true});
const drop=async m=>{if(m?.id)for(let i=0;i<m.n;i++)await deleteDoc(doc(db,"settings",`mf_${m.id}_${i}`)).catch(()=>{})};
const seconds=f=>new Promise((res,rej)=>{const v=document.createElement("video");v.preload="metadata";v.onloadedmetadata=()=>res(v.duration);v.onerror=()=>rej(Error("Video पढ्न सकिएन"));v.src=URL.createObjectURL(f)});
async function shrink(f){
 if(f.type=="image/gif")return f;
 const im=await createImageBitmap(f),k=Math.min(1,1280/Math.max(im.width,im.height)),c=document.createElement("canvas");
 c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);
 const out=await new Promise(r=>c.toBlob(r,"image/webp",.8));return out&&out.size<f.size?out:f;
}
async function upload(f,type,say){
 if(type=="image")f=await shrink(f);
 if(f.size>MAX)throw Error("8 MB भन्दा सानो file राख्नुहोस्, वा URL प्रयोग गर्नुहोस्");
 if(type=="video"&&await seconds(f)>30.5)throw Error("Video ३० सेकेन्डभन्दा लामो भयो");
 const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
 const id=Date.now().toString(36),n=Math.ceil(data.length/CH);
 for(let i=0;i<n;i++){say(`Upload ${i+1}/${n}…`);await setDoc(doc(db,"settings",`mf_${id}_${i}`),{d:data.slice(i*CH,(i+1)*CH)})}
 return {id,n,type};
}
const COLORS=["#facc15","#22c55e","#38bdf8","#a78bfa","#f472b6","#fb923c","#f87171","#ffffff"];
const hsl=(h,l)=>{const a=.9*Math.min(l/100,1-l/100),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l/100-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,"0")};return "#"+f(0)+f(8)+f(4)};
const bar="width:100%;height:28px;border-radius:99px;-webkit-appearance:none;appearance:none;border:1px solid #fff5;";
const swatches=(key,val)=>`<div data-cp="${key}" style="border:1px solid #fff2;border-radius:18px;padding:12px;background:#0005">
<div data-pv style="height:54px;border-radius:14px;display:grid;place-content:center;font-weight:800;color:#000;background:${val||"#22c55e"};box-shadow:0 0 24px ${val||"#22c55e"}">${val||"default"}</div>
<p>रंग (slide गर्नुहोस्)</p><input type="range" data-h min="0" max="360" value="140" style="${bar}background:linear-gradient(90deg,red,#ff0,#0f0,#0ff,#00f,#f0f,red)">
<p>उज्यालो</p><input type="range" data-l min="35" max="90" value="60" style="${bar}background:linear-gradient(90deg,#222,#888,#fff)"></div>`;
const range=(k,v,label)=>`<label>${label}: <b>${v}</b></label><input type="range" data-mv="${k}" min="0" max="100" value="${v}" style="width:100%">`;
const hosts={};
function body(k){
 if(k.startsWith("glass")){const g=C[k]||{},bl=g.blur??30,dk=g.dark??35;return `<p><b>Preview</b></p><div style="padding:22px;border-radius:18px;background:radial-gradient(circle at 20% 30%,#f43f5e 0 18%,transparent 19%),radial-gradient(circle at 75% 65%,#facc15 0 22%,transparent 23%),repeating-linear-gradient(45deg,#0ea5e9 0 14px,#14532d 14px 28px)"><div data-gp style="padding:20px;border-radius:18px;border:1px solid #fff5;backdrop-filter:blur(${bl*.24}px);background:rgba(10,18,16,${dk*.009})"><b>EarnLink</b><br>यस्तो देखिनेछ</div></div>`+range(k+".blur",bl,"धमिलो (blur), 0 = सफा")+range(k+".dark",dk,"गाढापन, 0 = पारदर्शी")}
 if(k=="fx"){const f=C.fx||{};return `<p><b>Screen मा के झार्ने?</b></p>${[["off","बन्द"],["snow","❄️ हिउँ"],["coin","🪙 सिक्का"],["flower","🌸 फूल"],["star","✨ तारा"]].map(([v,n])=>`<button class="btn s ${(f.type||"off")==v?"g":""}" data-fx="${v}">${n}</button> `).join("")}<label>कति धेरै: <b>${f.amount??40}</b></label><input type="range" data-fa min="10" max="90" value="${f.amount??40}" style="width:100%"><label><input type="checkbox" data-fad ${f.admin?"checked":""} style="width:auto"> Admin panel मा पनि देखाउने</label>`}
 if(k=="maint"){const x=C.maint||{};return `<label><input type="checkbox" data-mm ${x.on?"checked":""} style="width:auto"> Maintenance mode ON</label><input type="text" data-mt maxlength="160" value="${String(x.text||"").replace(/[&<>"]/g,c=>"&#"+c.charCodeAt(0)+";")}" placeholder="We are working on an update. Please come back soon." style="width:100%"><p class="mu">ON हुँदा ग्राहकले वेब चलाउन पाउँदैनन्।</p>`}
 const s=C[k]||{},has=x=>x?"राखिएको ✓":"खाली";
 const file=(f,n,a)=>`<p><b>${n}</b>: ${has(s[f])}</p><input type="file" data-mf="${f}" accept="${a}"><input type="text" data-mu="${f}" placeholder="वा URL" style="width:100%"><button class="btn s g" data-ms="${f}">URL राख्ने</button> <button class="btn s r" data-mr="${f}">हटाउने</button>`;
 return (k=="login"?`<p><b>Login page को रंग</b></p>${swatches("accent",C.accent||"#facc15")}<p><b>तलको लेखाइको चमक रंग</b></p>${swatches("tagColor",C.tagColor)}`:"")
  +file("bg","Video (३०s) वा photo","image/*,video/mp4,video/webm")
  +`<p><label><input type="checkbox" data-mb="sound" ${s.sound?"checked":""} style="width:auto"> Video को आवाज खोल्ने</label></p>`+`<p><label><input type="checkbox" data-mfit ${s.fit=="cover"?"checked":""} style="width:auto"> Screen भर्ने (किनारा काटिन्छ)</label></p>`+range("vvol",s.vvol??60,"Video को volume")
  +range("blur",s.blur??0,"Background blur (0 = सफा)").replace('max="100"','max="30"')
  +file("audio","Music / Audio","audio/*")+range("avol",s.avol??60,"Music को volume")+`<p class="mu" data-say></p>`;
}
function wire(el,k){
 const say=t=>{const e=el.querySelector("[data-say]");if(e)e.textContent=t};
 const redo=()=>el.innerHTML=body(k);
 const set=async(f,v)=>{const old=C[k]?.[f];await save({[k]:{[f]:v}});await drop(old);redo()};
 const safe=fn=>async e=>{try{await fn(e)}catch(x){say("Error: "+(x.code||x.message))}};
 el.onclick=safe(async e=>{const d=e.target.closest("button")?.dataset;if(!d)return;
  if(d.mc){const [key,c]=d.mc.split(":");await save({[key]:c});return redo()}
  if(d.mr)return set(d.mr,null);
  if(d.fx){await save({fx:{type:d.fx}});return redo()}
  if(d.ms){const url=el.querySelector(`[data-mu="${d.ms}"]`).value.trim();if(!/^(https:\/\/|\/)/.test(url))return say("https:// वा / बाट सुरु हुने URL लेख्नुहोस्");return set(d.ms,{url,type:d.ms=="audio"?"audio":/\.(mp4|webm)(\?|$)/i.test(url)?"video":"image"})}});
 const picked=t=>{const w=t.closest("[data-cp]");return [w,hsl(+w.querySelector("[data-h]").value,+w.querySelector("[data-l]").value)]};
 el.oninput=e=>{const t=e.target;
  if(t.closest("[data-cp]")){const [w,c]=picked(t),p=w.querySelector("[data-pv]");p.textContent=c;p.style.background=c;p.style.boxShadow="0 0 24px "+c;return}
  if(!t.dataset.mv)return;t.previousElementSibling.querySelector("b").textContent=t.value;
  const g=el.querySelector("[data-gp]");if(g){const v=x=>el.querySelector(`[data-mv$=".${x}"]`).value;g.style.backdropFilter=`blur(${v("blur")*.24}px)`;g.style.background=`rgba(10,18,16,${v("dark")*.009})`}};
 el.onchange=safe(async e=>{const t=e.target,d=t.dataset;
  if(t.closest("[data-cp]")){const [w,c]=picked(t);return save({[w.dataset.cp]:c})}
  if("fa" in d)return save({fx:{amount:+t.value}});
  if("fad" in d)return save({fx:{admin:t.checked}});
  if("mm" in d)return save({maint:{on:t.checked}});
  if("mt" in d)return save({maint:{text:t.value.trim()}});
  if(d.mv){const [g,x]=d.mv.split(".");return save(x?{[g]:{[x]:+t.value}}:{[k]:{[g]:+t.value}})}
  if(d.mb)return save({[k]:{sound:t.checked}});
  if("mfit" in d)return save({[k]:{fit:t.checked?"cover":"contain"}});
  const f=t.files?.[0];if(!f||!d.mf)return;
  await set(d.mf,await upload(f,f.type.split("/")[0],say))});
}
function mount(){
 document.querySelectorAll("[data-elm]").forEach(h=>{const k=h.dataset.elm;if(!hosts[k]){hosts[k]=document.createElement("div");wire(hosts[k],k)}
  if(hosts[k].parentElement!==h){if(!hosts[k].dataset.ready){hosts[k].innerHTML=body(k);if(loaded)hosts[k].dataset.ready=1}h.append(hosts[k])}});
}
if(isAdminPage)new MutationObserver(mount).observe(document.getElementById("app"),{childList:true,subtree:true});
onAuthStateChanged(auth,u=>{const now=u?.uid||"";if(seen!==undefined&&seen!==now)cover();seen=now;user=u;maint()});
