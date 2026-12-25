import {getApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getFirestore,doc,getDoc,setDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
const db=getFirestore(getApp()),auth=getAuth(getApp()),ref=doc(db,"settings","media");
const ADMIN="ffcrs139@gmail.com",isAdminPage=!!document.getElementById("adnav"),MAX=8e6,CH=900000;
const SLOTS={login:"ग्राहक Login page",home:"ग्राहक Home page",alogin:"Admin Login page",admin:"Admin Panel"};
let C={},user=null,cur="",quiet=false,seq=0,loaded=false;
try{quiet=localStorage.getItem("elm_q")=="1"}catch(e){}

const css=document.createElement("style");
css.textContent=`html{background:#06100c}video#elm-bg,#lbg video,#hbg video{object-fit:var(--fit,contain)!important;object-position:center}
#elm-bg:not(.elm-blur),#lbg img,#lbg video:not(.elm-blur),#hbg img,#hbg video:not(.elm-blur){filter:blur(var(--bgblur,0px)) brightness(.7)!important}
video.elm-blur,#lbg video.elm-blur,#hbg video.elm-blur{position:fixed;inset:0;width:100%;height:100%;object-fit:cover!important;z-index:-1;pointer-events:none;filter:blur(24px) brightness(.75)!important;transform:scale(1.15)}
#lbg video.elm-blur,#hbg video.elm-blur{position:absolute;z-index:0}#lbg video:not(.elm-blur),#hbg video:not(.elm-blur){position:relative}
body.elm-on{background:transparent!important}body.elm-on #lbg,body.elm-on #hbg{display:none}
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
 document.querySelectorAll("video.elm-blur").forEach(b=>{if(!full||!b.of.isConnected||b.getAttribute("src")!=b.of.getAttribute("src"))b.remove()});
 if(full)document.querySelectorAll("video#elm-bg,#lbg video:not(.elm-blur),#hbg video:not(.elm-blur)").forEach(v=>{
  if(v.previousElementSibling?.of===v||!v.getAttribute("src"))return;
  const b=document.createElement("video");b.className="elm-blur";b.of=v;b.muted=b.loop=b.autoplay=b.playsInline=true;b.src=v.getAttribute("src");v.before(b);b.play().catch(()=>{})});
}
setInterval(blurFill,500);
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
 gs.textContent=`html body .card,html body .kpi,html body #adnav,html body #nav,html body .au,html body .mb,html body .savebar{backdrop-filter:blur(${b}px)!important;-webkit-backdrop-filter:blur(${b}px)!important;background-color:rgba(10,18,16,${o})!important;background-image:linear-gradient(140deg,rgba(255,255,255,.08),rgba(255,255,255,.01))!important}`};
onSnapshot(ref,d=>{C=d.data()||{};loaded=true;glass();tag();document.documentElement.style.setProperty("--acc",C.accent||"#facc15");cur=slot();apply()},()=>{});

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
const COLORS=["#facc15","#22c55e","#38bdf8","#a78bfa","#f472b6","#fb923c","#f87171","#ffffff"];
const swatches=(key,val)=>COLORS.map(c=>`<button data-mc="${key}:${c}" style="background:${c};width:32px;height:32px;margin:3px;border:${val==c?"3px solid #fff":"1px solid #0008"};border-radius:9px"></button>`).join("")+`<input type="color" data-mk="${key}" value="${val||"#22c55e"}" style="width:100%;height:36px">`;
const range=(k,v,label)=>`<label>${label}: <b>${v}</b></label><input type="range" data-mv="${k}" min="0" max="100" value="${v}" style="width:100%">`;
const hosts={};
function body(k){
 if(k.startsWith("glass")){const g=C[k]||{};return range(k+".blur",g.blur??30,"धमिलो (blur), 0 = सफा")+range(k+".dark",g.dark??35,"गाढापन, 0 = पारदर्शी")}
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
  if(d.ms){const url=el.querySelector(`[data-mu="${d.ms}"]`).value.trim();if(!/^(https:\/\/|\/)/.test(url))return say("https:// वा / बाट सुरु हुने URL लेख्नुहोस्");return set(d.ms,{url,type:d.ms=="audio"?"audio":/\.(mp4|webm)(\?|$)/i.test(url)?"video":"image"})}});
 el.oninput=e=>{const t=e.target;if(t.dataset.mv)t.previousElementSibling.querySelector("b").textContent=t.value};
 el.onchange=safe(async e=>{const t=e.target,d=t.dataset;
  if(d.mk){await save({[d.mk]:t.value});return redo()}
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
onAuthStateChanged(auth,u=>{user=u});
