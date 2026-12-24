import {getApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getFirestore,doc,getDoc,setDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
const db=getFirestore(getApp()),auth=getAuth(getApp()),ref=doc(db,"settings","media");
const ADMIN="ffcrs139@gmail.com",isAdminPage=!!document.getElementById("adnav"),MAX=8e6,CH=900000;
const SLOTS={login:"ग्राहक Login page",home:"ग्राहक Home page",alogin:"Admin Login page",admin:"Admin Panel"};
let C={},user=null,cur="",quiet=false,seq=0;
try{quiet=localStorage.getItem("elm_q")=="1"}catch(e){}

const css=document.createElement("style");
css.textContent=`body.elm-on{background:transparent!important}body.elm-on #lbg,body.elm-on #hbg{display:none}
#elm-bg{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;pointer-events:none;filter:brightness(.65)}
.elm-b{position:fixed;z-index:45;border:1px solid #fff5;border-radius:99px;background:#000a;color:#fff;font:600 13px system-ui;padding:8px 12px}
#elm-p{position:fixed;inset:0;z-index:80;background:#07120e;color:#fff;overflow:auto;padding:16px;font:14px system-ui}
#elm-p section{border:1px solid #fff2;border-radius:14px;padding:12px;margin:10px 0}#elm-p input,#elm-p select{max-width:100%;margin:6px 0}
#elm-p input[type=text]{width:100%;box-sizing:border-box;padding:9px;border-radius:9px;border:1px solid #fff3;background:#0006;color:#fff}
#elm-p button{padding:8px 12px;border-radius:9px;border:0;background:#16a34a;color:#fff;font-weight:700;margin:3px}`;
document.head.append(css);
const audio=new Audio();audio.loop=true;
const mute=document.createElement("button");mute.className="elm-b";mute.style.cssText="left:10px;top:10px;display:none";document.body.append(mute);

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
 if(v){v.muted=quiet||!s.sound;v.volume=(s.vol??60)/100;play(v)}
 audio.volume=(s.vol??60)/100;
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
mute.onclick=()=>{quiet=!quiet;try{localStorage.setItem("elm_q",quiet?"1":"0")}catch(e){}sync()};
// browser ले पहिलो touch अघि आवाज बजाउन दिँदैन
document.addEventListener("click",e=>{if(e.target!==mute)sync()},{once:false,capture:false});
document.addEventListener("visibilitychange",sync);
const title=()=>document.querySelectorAll("[data-earn]").forEach(h=>{h.dataset.d??=h.textContent;const c=C.earnTitle,t=(typeof c=="string"?c:c?.[h.dataset.earn])||h.dataset.d;if(h.textContent!=t)h.textContent=t});
new MutationObserver(title).observe(document.body,{childList:true,subtree:true});
setInterval(()=>{title();const n=slot();if(n!=cur){cur=n;apply()}},600);
const gs=document.createElement("style");document.head.append(gs);
const glass=()=>{const g=C.glass;gs.textContent=g==null?"":`.card,.kpi,#adnav,#nav,.au,.mb,.savebar{backdrop-filter:blur(${g*.35}px) saturate(${100+g}%)!important;-webkit-backdrop-filter:blur(${g*.35}px) saturate(${100+g}%)!important;background-color:rgba(10,22,17,${(100-g)*.009})!important${g?"":";background-image:none!important"}}`};
onSnapshot(ref,d=>{C=d.data()||{};glass();title();document.documentElement.style.setProperty("--acc",C.accent||"#facc15");cur=slot();apply()},()=>{});

/* ---------- admin controls ---------- */
const save=data=>setDoc(ref,data,{merge:true});
const drop=async m=>{if(m?.id)for(let i=0;i<m.n;i++)await deleteDoc(doc(db,"settings",`mf_${m.id}_${i}`)).catch(()=>{})};
const seconds=f=>new Promise((res,rej)=>{const v=document.createElement("video");v.preload="metadata";v.onloadedmetadata=()=>res(v.duration);v.onerror=()=>rej(Error("Video पढ्न सकिएन"));v.src=URL.createObjectURL(f)});
async function upload(f,type,say){
 if(f.size>MAX)throw Error("8 MB भन्दा सानो file राख्नुहोस्, वा URL प्रयोग गर्नुहोस्");
 if(type=="video"&&await seconds(f)>30.5)throw Error("Video ३० सेकेन्डभन्दा लामो भयो");
 const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)});
 const id=Date.now().toString(36),n=Math.ceil(data.length/CH);
 for(let i=0;i<n;i++){say(`Upload ${i+1}/${n}…`);await setDoc(doc(db,"settings",`mf_${id}_${i}`),{d:data.slice(i*CH,(i+1)*CH)})}
 return {id,n,type};
}
function panel(sel="login"){
 document.getElementById("elm-p")?.remove();
 const s=C[sel]||{},p=document.createElement("div");p.id="elm-p";
 const has=m=>m?(m.url?"URL राखिएको":"File राखिएको")+" ✓":"खाली";
 p.innerHTML=`<button data-x>✕ बन्द</button> <b>Media र रंग</b>
 <section><b>"कमाइ कहाँबाट आयो" को नाम</b><br>${[["en","English"],["ne","नेपाली"],["hi","हिन्दी"]].map(([k,n])=>`<input type="text" data-et="${k}" maxlength="30" placeholder="${n} (खाली छोडे पुरानै नाम)">`).join("")}<button data-t>नाम Save गर्ने</button></section>
 <section><b>Liquid glass कति राख्ने</b> (0 = बन्द)<br><input type="range" id="eg" min="0" max="100" value="${C.glass??60}" style="width:100%"></section>
 <section><b>Login page को रंग</b><br>${["#facc15","#22c55e","#38bdf8","#a78bfa","#f472b6","#fb923c","#f87171","#ffffff"].map(c=>`<button data-c="${c}" style="background:${c};width:34px;height:34px;border:${(C.accent||"#facc15")==c?"3px solid #fff":"1px solid #0008"}"></button>`).join("")} <input type="color" id="ec" value="${C.accent||"#facc15"}"></section>
 <select id="es">${Object.entries(SLOTS).map(([k,n])=>`<option value="${k}" ${k==sel?"selected":""}>${n}</option>`).join("")}</select>
 ${[["bg","Background (photo वा ३०s video)","image/*,video/mp4,video/webm"],["audio","Audio / गीत","audio/*"]].map(([k,n,a])=>`<section><b>${n}</b>: ${has(s[k])}<br><input type="file" data-f="${k}" accept="${a}"><input type="text" data-u="${k}" placeholder="वा URL (जस्तै /song.mp3)"><button data-s="${k}">URL राख्ने</button><button data-r="${k}">हटाउने</button></section>`).join("")}
 <section><label><input type="checkbox" id="ev" ${s.sound?"checked":""}> Video को आवाज खोल्ने</label><br>आवाज: <input type="range" id="eo" min="0" max="100" value="${s.vol??60}"></section><p id="em"></p>`;
 document.body.append(p);p.querySelectorAll("[data-et]").forEach(i=>i.value=C.earnTitle?.[i.dataset.et]||"");
 const say=t=>{const e=p.querySelector("#em");e.textContent=t;e.scrollIntoView()};
 const set=async(k,v)=>{const old=C[sel]?.[k];await save({[sel]:{[k]:v}});await drop(old);panel(sel)};
 const safe=f=>async e=>{try{await f(e)}catch(x){say("Error: "+(x.code||x.message))}};
 p.onclick=safe(async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  if("x" in d)return p.remove();
  if("t" in d){await save({earnTitle:Object.fromEntries([...p.querySelectorAll("[data-et]")].map(i=>[i.dataset.et,i.value.trim()]))});return say("✓ Save भयो")}
  if(d.c){await save({accent:d.c});return panel(sel)}
  if(d.r)return set(d.r,null);
  if(d.s){const url=p.querySelector(`[data-u="${d.s}"]`).value.trim();if(!/^(https:\/\/|\/)/.test(url))return say("https:// वा / बाट सुरु हुने URL लेख्नुहोस्");return set(d.s,{url,type:d.s=="audio"?"audio":/\.(mp4|webm)(\?|$)/i.test(url)?"video":"image"})}});
 p.onchange=safe(async e=>{const t=e.target;
  if(t.id=="es")return panel(t.value);
  if(t.id=="eg")return save({glass:+t.value});
  if(t.id=="ec"){await save({accent:t.value});return panel(sel)}
  if(t.id=="ev")return save({[sel]:{sound:t.checked}});
  if(t.id=="eo")return save({[sel]:{vol:+t.value}});
  const f=t.files?.[0];if(!f)return;
  const k=t.dataset.f,type=f.type.split("/")[0];await set(k,await upload(f,type,say))});
}
if(isAdminPage){
 const b=document.createElement("button");b.className="elm-b";b.textContent="🎵 Media र रंग";b.style.cssText="right:10px;bottom:92px;display:none";b.onclick=()=>panel();document.body.append(b);
 onAuthStateChanged(auth,u=>{user=u;b.style.display=u?.email?.toLowerCase()==ADMIN?"":"none"});
}else onAuthStateChanged(auth,u=>{user=u});
