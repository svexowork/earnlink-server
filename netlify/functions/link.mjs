import {initializeApp,cert} from "firebase-admin/app";
import {getAuth} from "firebase-admin/auth";
import {getFirestore,FieldValue,Timestamp} from "firebase-admin/firestore";
import {randomBytes} from "node:crypto";
initializeApp({credential:cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
const db=getFirestore();
const out=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"content-type":"application/json"}});
const dayN=()=>Math.floor((Date.now()+20700000)/864e5);

export default async req=>{try{
 if(req.method!=="POST")return out({err:"server"},405);
 const me=await getAuth().verifyIdToken((req.headers.get("authorization")||"").slice(7));
 const uid=me.uid,{action,li,tk}=await req.json(),day=dayN();
 const [us,st]=await Promise.all([db.doc("users/"+uid).get(),db.doc("settings/main").get()]);
 const u=us.data(),S=st.data()||{};
 if(!u||(u.banActive&&(!u.banUntil||u.banUntil>Date.now())))return out({err:"ban"});
 if(S.ft?.link===false)return out({err:"off"});
 const mine=db.collection("claims").where("uid","==",uid).where("day","==",day);
 const max=S.dayMax||5;

 if(action==="start"){
  if(!Number.isInteger(li)||li<0||li>99)return out({err:"server"});
  const c=await mine.get();
  if(c.size>=max||c.docs.some(d=>d.data().li===li))return out({err:"lim"});
  const ref=db.doc(`tokens/${uid}_${day}_${li}`),old=(await ref.get()).data();
  if(old){await ref.update({at:Timestamp.now()});return out({url:old.url})}
  const k=randomBytes(16).toString("hex");
  const dest=`${process.env.URL}/?tk=${k}`;
  const r=await(await fetch(`https://vplink.in/api?api=${process.env.VPLINK_TOKEN}&url=${encodeURIComponent(dest)}`)).json();
  if(r.status!=="success"){console.error("vplink",r.message);return out({err:"vp"})}
  await ref.set({uid,day,li,k,url:r.shortenedUrl,at:Timestamp.now()});
  return out({url:r.shortenedUrl});
 }

 if(action==="finish"){
  return out(await db.runTransaction(async tx=>{
   const q=await tx.get(db.collection("tokens").where("k","==",String(tk)).limit(1));
   const t=q.docs[0]?.data();
   if(!t||t.uid!==uid||t.day!==day)return{err:"bad"};
   const c=await tx.get(mine);
   if(c.size>=max||c.docs.some(d=>d.data().li===t.li))return{err:"lim"};
   const sec=(Date.now()-t.at.toMillis())/1000,min=S.minSec||45;
   if(sec<min)return{wait:Math.ceil(min-sec)};
   const amt=S.claimPts;
   tx.create(db.doc(`claims/${uid}_${day}_${c.size}`),{uid,name:u.name||"",email:me.email||"",amt,day,li:t.li,status:"completed",at:Date.now(),ts:FieldValue.serverTimestamp()});
   tx.update(db.doc("users/"+uid),{points:FieldValue.increment(amt)});
   tx.delete(q.docs[0].ref);
   return{ok:amt};
  }));
 }
 return out({err:"server"},400);
}catch(e){console.error(e);return out({err:"server"},500)}};
