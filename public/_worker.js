// EarnLink: Cloudflare Pages Worker
const API_KEY="AIzaSyCkUr8jz6dT13Uu_vA38b3nJMTLzniOMdg";
const out=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json"}});
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const str=s=>b64(new TextEncoder().encode(s));
let cache={t:"",exp:0};
async function token(sa){
  if(Date.now()<cache.exp)return cache.t;
  const n=Math.floor(Date.now()/1000);
  const body=str(JSON.stringify({alg:"RS256",typ:"JWT"}))+"."+str(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit",aud:"https://oauth2.googleapis.com/token",iat:n,exp:n+3600}));
  const der=Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g,"")),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey("pkcs8",der,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const sig=b64(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(body)));
  const r=await(await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:`grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${body}.${sig}`})).json();
  if(!r.access_token)throw new Error("auth "+r.error);
  cache={t:r.access_token,exp:Date.now()+3000e3};return cache.t;
}
const enc=v=>typeof v=="string"?{stringValue:v}:typeof v=="boolean"?{booleanValue:v}:v instanceof Date?{timestampValue:v.toISOString()}:Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,enc(v)]));
const dec=v=>"integerValue" in v?Number(v.integerValue):"mapValue" in v?obj(v.mapValue.fields):"timestampValue" in v?new Date(v.timestampValue):"nullValue" in v?null:Object.values(v)[0];
const obj=f=>Object.fromEntries(Object.entries(f||{}).map(([k,v])=>[k,dec(v)]));

// 6 अंकको कोड: इमेल verify र पासवर्ड reset
async function otp(req,env){
 if(req.method!=="POST")return out({err:"bad"},405);
 if(!env.EMAILJS_SERVICE_ID||!env.EMAILJS_TEMPLATE_ID||!env.EMAILJS_PUBLIC_KEY||!env.EMAILJS_PRIVATE_KEY)return out({err:"setup"});
 const {action,email,code,password}=await req.json().catch(()=>({}))||{},em=String(email||"").trim().toLowerCase();
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)||em==="ffcrs139@gmail.com"||!["send","verify","reset","link"].includes(action))return out({err:"bad"});
 const sa=JSON.parse(env.FIREBASE_SERVICE_ACCOUNT),auth="Bearer "+await token(sa);
 const root=`projects/${sa.project_id}/databases/(default)/documents`,fs="https://firestore.googleapis.com/v1/";
 const api=async(u,body,method="POST")=>{const r=await fetch(u,{method,headers:{authorization:auth,"content-type":"application/json"},body:body&&JSON.stringify(body)});if(r.status===404)return null;const j=await r.json();if(!r.ok)throw new Error(JSON.stringify(j));return j};
 const sha=async s=>b64(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
 const id=await sha(em),name=`${root}/otp/${id}`,idp=`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:`;
 const bump=async(doc,field)=>Number((await api(fs+root+":commit",{writes:[{transform:{document:doc,fieldTransforms:[{fieldPath:field,increment:{integerValue:"1"}}]}}]})).writeResults[0].transformResults[0].integerValue);
 const user=(await api(idp+"lookup",{email:[em]}))?.users?.[0];
 // logo सहितको password reset email
 if(action==="link"){
  if(!env.EMAILJS_RESET_TEMPLATE_ID)return out({err:"setup"});
  if(!user)return out({ok:1});
  const today=Math.floor(Date.now()/86400000),ip=await sha(req.headers.get("cf-connecting-ip")||"x");
  if(await bump(`${root}/otpn/ip_${ip}_${today}`,"n")>10||await bump(`${root}/otpn/link_${id}_${today}`,"n")>3)return out({err:"limit"});
  const g=await api(idp+"sendOobCode",{requestType:"PASSWORD_RESET",email:em,returnOobLink:true});
  const oob=new URL(g.oobLink).searchParams.get("oobCode"),origin=new URL(req.url).origin;
  const link=`${origin}/reset?mode=resetPassword&oobCode=${encodeURIComponent(oob)}`;
  const m=await fetch("https://api.emailjs.com/api/v1.0/email/send",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({service_id:env.EMAILJS_SERVICE_ID,template_id:env.EMAILJS_RESET_TEMPLATE_ID,user_id:env.EMAILJS_PUBLIC_KEY,accessToken:env.EMAILJS_PRIVATE_KEY,template_params:{email:em,to_email:em,user_email:em,link,logo:origin+"/logo.png"}})});
  if(!m.ok){console.error("emailjs",m.status,await m.text());return out({err:"mail"})}
  return out({ok:1});
 }
 if(action==="send"){
  if(!user)return out({ok:1});
  const old=await api(fs+name,null,"GET"),od=old&&obj(old.fields);
  // पुरानो कोड अझै चल्छ भने नयाँ email नपठाउने
  if(od&&od.exp>Date.now()&&od.tries<5)return out({ok:1});
  const today=Math.floor(Date.now()/86400000),ip=await sha(req.headers.get("cf-connecting-ip")||"x");
  if(await bump(`${root}/otpn/ip_${ip}_${today}`,"n")>10)return out({err:"limit"});
  const count=`${root}/otpn/${id}_${today}`;
  if(await bump(count,"n")>3)return out({err:"limit"});
  const c=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,"0");
  await api(fs+name,{fields:fields({h:await sha(c+em+env.EMAILJS_PRIVATE_KEY),exp:Date.now()+900000,tries:0})},"PATCH");
  const m=await fetch("https://api.emailjs.com/api/v1.0/email/send",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({service_id:env.EMAILJS_SERVICE_ID,template_id:env.EMAILJS_TEMPLATE_ID,user_id:env.EMAILJS_PUBLIC_KEY,accessToken:env.EMAILJS_PRIVATE_KEY,template_params:{email:em,to_email:em,user_email:em,passcode:c,code:c,time:new Date(Date.now()+900000).toLocaleTimeString("en-US",{timeZone:"Asia/Kathmandu",hour:"numeric",minute:"2-digit"})}})});
  if(!m.ok){const et=await m.text();console.error("emailjs",m.status,et);await api(fs+name,null,"DELETE");
   await api(fs+root+":commit",{writes:[{transform:{document:count,fieldTransforms:[{fieldPath:"n",increment:{integerValue:"-1"}}]}}]});return out({err:"mail",st:m.status})}
  return out({ok:1});
 }
 const d=await api(fs+name,null,"GET");
 if(!user||!d)return out({err:"code"});
 const o=obj(d.fields);
 if(Date.now()>o.exp||await bump(name,"tries")>5)return out({err:"code"});
 if(o.h!==await sha(String(code||"").trim()+em+env.EMAILJS_PRIVATE_KEY))return out({err:"code"});
 if(action==="reset"&&String(password||"").trim().length<6)return out({err:"pw"});
 await api(idp+"update",{localId:user.localId,emailVerified:true,...(action==="reset"?{password:String(password),validSince:String(Math.floor(Date.now()/1000))}:{})});
 await api(fs+name,null,"DELETE");
 return out({ok:1});
}

export default{async fetch(req,env){
 const url=new URL(req.url);
 if(url.pathname==="/api/code")try{return await otp(req,env)}catch(e){console.error(e.message);return out({err:"server"},500)}
 if(url.pathname!=="/.netlify/functions/link")return env.ASSETS.fetch(req);
 try{
  if(req.method!=="POST")return out({err:"server"},405);
  const h=req.headers.get("authorization")||"",idToken=h.startsWith("Bearer ")?h.slice(7).trim():"";
  if(!idToken)return out({err:"server"},401);
  const lk=await(await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+API_KEY,{method:"POST",headers:{"content-type":"application/json",referer:url.origin+"/"},body:JSON.stringify({idToken})})).json();
  const me=lk.users?.[0];if(!me||me.disabled){console.error("token",lk.error?.message);return out({err:"server"},401)}
  const uid=me.localId,{action,li,tk,task}=await req.json().catch(()=>({}))||{},day=Math.floor((Date.now()+20700000)/864e5);

  const sa=JSON.parse(env.FIREBASE_SERVICE_ACCOUNT),auth="Bearer "+await token(sa);
  const root=`projects/${sa.project_id}/databases/(default)/documents`,base="https://firestore.googleapis.com/v1/";
  const call=async(path,body,method)=>{const r=await fetch(base+path,{method:method||(body?"POST":"GET"),headers:{authorization:auth,"content-type":"application/json"},body:body&&JSON.stringify(body)});if(r.status==404)return null;const j=await r.json();if(!r.ok)throw new Error(JSON.stringify(j));return j};
  const get=async p=>{const d=await call(root+"/"+p);return d&&obj(d.fields)};
  const query=async(col,where,transaction)=>{const f=Object.entries(where).map(([k,v])=>({fieldFilter:{field:{fieldPath:k},op:"EQUAL",value:enc(v)}}));
   const r=await call(root+":runQuery",{structuredQuery:{from:[{collectionId:col}],where:{compositeFilter:{op:"AND",filters:f}}},transaction});
   return r.filter(x=>x.document).map(x=>({name:x.document.name,data:obj(x.document.fields)}))};

  if(action==="wipe"){
   if(me.email!=="ffcrs139@gmail.com"||!me.emailVerified)return out({err:"denied"},403);
   const id=String(task||"");if(!/^[A-Za-z0-9]{10,128}$/.test(id)||id===uid)return out({err:"bad"},400);
   const delAuth=async()=>{const del=await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:delete`,{method:"POST",headers:{authorization:auth,"content-type":"application/json"},body:JSON.stringify({localId:id})});
   if(!del.ok){const t=await del.text();if(!t.includes("USER_NOT_FOUND"))throw new Error(t)}};
   const names=[],old=await get("users/"+id);
   for(const c of ["claims","reqs","rdm","tokens","taskSubmissions","loginLogs","locHist"])names.push(...(await query(c,{uid:id})).map(x=>x.name));
   names.push(...(await query("transferRequests",{fromUid:id})).map(x=>x.name));
   for(const [c,f] of [["transferRequests","toUid"],["transfers","fromUid"],["transfers","toUid"]])names.push(...(await query(c,{[f]:id})).map(x=>x.name));
   for(const c of ["badges","msgs","locations","presence","sess"])names.push(`${root}/${c}/${id}`);
   if(old?.pid)names.push(`${root}/uidDirectory/${old.pid}`);
   names.push(`${root}/users/${id}`);
   const all=[...new Set(names)];
   for(let i=0;i<all.length;i+=400)await call(root+":commit",{writes:all.slice(i,i+400).map(n=>({delete:n}))});
   await delAuth();
   return out({ok:1});
  }
  const [u,st]=await Promise.all([get("users/"+uid),get("settings/main")]),S=st||{};
  if(!u||(u.banActive&&(!u.banUntil||u.banUntil>Date.now())))return out({err:"ban"});
  if(me.email!=="ffcrs139@gmail.com"){
   if((await get("settings/media"))?.maint?.on)return out({err:"off"});
  }
  // Task: थिच्ने बित्तिकै पोइन्ट, एक खाताले एक पटक मात्र
  if(action==="task"){
   if(S.ft?.task===false||!/^[A-Za-z0-9_-]{1,60}$/.test(task||""))return out({err:"off"});
   const k=await get("manualTasks/"+task);
   if(!k||!k.active||k.auto!==true||!/^https:\/\//.test(k.url||"")||!Number.isInteger(k.reward)||k.reward<1)return out({err:"off"});
   const path=`taskSubmissions/${uid}_${task}`;
   if(await get(path))return out({err:"done"});
   await call(root+":commit",{writes:[
    {update:{name:`${root}/${path}`,fields:fields({uid,taskId:task,status:"approved",reward:k.reward,auto:true,submittedAt:new Date()})},currentDocument:{exists:false}},
    {transform:{document:`${root}/users/${uid}`,fieldTransforms:[{fieldPath:"points",increment:enc(k.reward)}]}}]});
   return out({ok:k.reward});
  }
  if(S.ft?.link===false)return out({err:"off"});
  const max=S.dayMax||5,mine=(t,d=day)=>query("claims",{uid,day:d},t);
  const urlLen=(S.vpUrls?.values||[]).filter(x=>x&&x.stringValue).length;

  if(action==="start"){
   if(!Number.isInteger(li)||li<0||li>99||(urlLen>0&&li>=urlLen))return out({err:"server"});
   const c=await mine();
   if(c.length>=max||c.some(d=>d.data.li===li))return out({err:"lim"});
   const path=`tokens/${uid}_${day}_${li}`,old=await get(path);
   if(old)return out({url:old.url});
   const k=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,"0")).join("");
   const dest=`${env.URL||url.origin}/?tk=${k}`;
   const r=await(await fetch(`https://vplink.in/api?api=${env.VPLINK_TOKEN}&url=${encodeURIComponent(dest)}`)).json();
   if(r.status!=="success"){console.error("vplink",r.message);return out({err:"vp"})}
   await call(`${root}/${path}`,{fields:fields({uid,day,li,k,url:r.shortenedUrl,at:new Date()})},"PATCH");
   return out({url:r.shortenedUrl});
  }

  if(action==="finish"){
   if(!/^[a-f0-9]{32}$/.test(String(tk)))return out({err:"bad"});
   const {transaction}=await call(root+":beginTransaction",{});
   const stop=async o=>{await call(root+":rollback",{transaction});return out(o)};
   const t=(await query("tokens",{k:String(tk)},transaction))[0];
   if(!t||t.data.uid!==uid||(t.data.day!==day&&!(t.data.day===day-1&&(Date.now()+20700000)%864e5<72e5)))return stop({err:"bad"});
   const c=await mine(transaction,t.data.day);
   if(c.length>=max||c.some(d=>d.data.li===t.data.li))return stop({err:"lim"});
   const sec=(Date.now()-t.data.at.getTime())/1000,min=S.minSec||45;
   if(sec<min)return stop({wait:Math.ceil(min-sec)});
   const bdoc=await call(`${root}/badges/${uid}?transaction=${encodeURIComponent(transaction)}`),bd=bdoc?obj(bdoc.fields):{},nums=v=>v?.values?.map(x=>Number(x.integerValue||0));
   const pm=nums(S.primeMin)||[500,1000,2000,3500,5000,7500,10000,20000],pb=nums(S.primeBonus)||[];
   const earned=bd.earned??(await query("claims",{uid,status:"completed"},transaction)).reduce((a,x)=>a+Number(x.data.amt||0),0);
   const base_=S.primeKeep===false?(u.points||0):earned;
   let pr=0;pm.forEach((v,i)=>{if(v>0&&base_>=v)pr=i+1});pr=Math.max(pr,Math.min(8,bd.prime||0));
   const amt=(Number(S.claimPts)||0)+(pr?pb[pr-1]||0:0);
   await call(root+":commit",{transaction,writes:[
    {update:{name:`${root}/claims/${uid}_${t.data.day}_${t.data.li}`,fields:fields({uid,name:u.name||"",email:me.email||"",amt,day:t.data.day,li:t.data.li,status:"completed",at:Date.now()})},currentDocument:{exists:false},updateTransforms:[{fieldPath:"ts",setToServerValue:"REQUEST_TIME"}]},
    {transform:{document:`${root}/users/${uid}`,fieldTransforms:[{fieldPath:"points",increment:enc(amt)}]}},
    {update:{name:`${root}/badges/${uid}`,fields:fields({earned:earned+amt})},updateMask:{fieldPaths:["earned"]}},
    {delete:t.name,currentDocument:{exists:true}}]});
   return out({ok:amt});
  }
  return out({err:"server"},400);
 }catch(e){console.error(e.message);return out({err:"server"},500)}
}};