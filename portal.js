/* Customer page on the server.
   slice(): the part of a shop a customer may see through their private link: their own jobs, proofs,
   quotes, sent invoices, orders and messages, plus the shop's name, contact details, look and product prices.
   merge(): takes the customer's changes and keeps only what a customer may do: answer a proof or quote,
   place an order, send a message, mark messages read. Everything else is ignored. */
'use strict';
const SYNC=require('./sync.js');
const clone=x=>JSON.parse(JSON.stringify(x));
const str=(x,n)=>typeof x==='string'?x.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,n).trim():'';
const pick=(o,keys)=>{const r={};if(o&&typeof o==='object')for(const k of keys)if(o[k]!==undefined)r[k]=clone(o[k]);return r};
const arr=x=>Array.isArray(x)?x:[];
const last=a=>arr(a)[arr(a).length-1];

const SET_KEYS=['shop','addr','phone','email','web','tax','rate','qterms','inotes','catalog','store','ptpl','ptg2','prod1','cust','look','lookc','logo'];
const JOB_KEYS=['id','cid','cust','title','type','kind','paint','accent','spec','stage','due','install','time','dropoff','dtime','rush','proofs','price','dep','doneAt','created','hold'];
const Q_KEYS=['id','cid','title','type','status','created','expires','disc','tax','notes','jobId','sig','decided'];
const V_KEYS=['id','cid','title','jobId','issued','due','sent','disc','tax','notes'];
const C_KEYS=['id','name','contact','phone','email','addr','tok','mseen','cseen'];
const items=l=>arr(l).map(i=>pick(i,['d','qty','price','u']));

function findCustomer(data,tok){return arr(data&&data.customers).find(c=>c&&typeof c.tok==='string'&&c.tok===tok)}

function slice(data,c){
 const s={v:2};
 /* empty lists and the shop's setup flags, so the page never fills in sample data */
 for(const k of Object.keys(data)){const v=data[k];if(Array.isArray(v))s[k]=[];else if(v===null||typeof v!=='object')s[k]=v}
 delete s.me;
 const st=pick(data.settings||{},SET_KEYS);
 st.ptpl=arr(st.ptpl).map(t=>({...t,c:0,hr:0,shr:0,opts:arr(t.opts).map(o=>({...o,c:0}))}));
 if(st.store)delete st.store.notes;
 s.settings=st;
 s.people=arr(data.people).map(p=>pick(p,['id','name','c','active']));
 s.customers=[pick(c,C_KEYS)];
 s.jobs=arr(data.jobs).filter(j=>j&&j.cid===c.id).map(j=>({...pick(j,JOB_KEYS),check:[],log:[],notes:[],who:[],files:[],costs:[]}));
 s.quotes=arr(data.quotes).filter(q=>q&&q.cid===c.id&&q.status!=='draft').map(q=>({...pick(q,Q_KEYS),items:items(q.items)}));
 s.invoices=arr(data.invoices).filter(v=>v&&v.cid===c.id&&v.sent).map(v=>({...pick(v,V_KEYS),items:items(v.items),pay:arr(v.pay).map(p=>pick(p,['amt','date']))}));
 s.cact=arr(data.cact).filter(x=>x&&x.cid===c.id).map(clone);
 s.worders=arr(data.worders).filter(w=>w&&w.cid===c.id).map(w=>{const x=clone(w);delete x.qid;return x});
 s.pmsg=arr(data.pmsg).filter(x=>x&&x.cid===c.id).map(clone);
 for(const k of ['seq','auto','daily','mach','fu','comm','seen','bank'])s[k]={};
 s.bank={accts:[],lines:[],rules:{}};
 return s}

const today=()=>new Date(Date.now()-864e5).toISOString().slice(0,10);
const okDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)?d:'';

/* apply the customer's changes; returns {changed, ren} */
function merge(data,c,ops){
 if(!Array.isArray(ops)||ops.length>200)return {changed:false,ren:{}};
 const s0=slice(data,c);let s1;
 try{s1=SYNC.apply(clone(s0),ops)}catch(e){return {changed:false,ren:{}}}
 if(!s1||typeof s1!=='object')return {changed:false,ren:{}};
 const now=Date.now(),ren={},refs=new Set();let changed=false;
 for(const k of ['jobs','quotes','cact','worders','pmsg'])if(!Array.isArray(data[k]))data[k]=[];
 const cname=c.contact||c.name||'Customer';

 /* reading their messages */
 const c1=arr(s1.customers).find(x=>x&&x.id===c.id);
 if(c1&&typeof c1.cseen==='number'&&c1.cseen!==c.cseen){c.cseen=Math.min(now,c1.cseen);changed=true}

 /* answering a proof */
 for(const j0 of s0.jobs){const j1=arr(s1.jobs).find(x=>x&&x.id===j0.id),J=data.jobs.find(x=>x&&x.id===j0.id);if(!j1||!J)continue;
  const p0=last(j0.proofs),p1=last(j1.proofs),P=last(J.proofs);
  if(!p0||!p1||!P||p0.st!=='sent'||P.st!=='sent'||p1.v!==p0.v||P.v!==p0.v||!['approved','changes'].includes(p1.st))continue;
  P.st=p1.st;P.fb=str(p1.fb,2000);P.at=now;P.sig={name:str(p1.sig&&p1.sig.name,100)||cname,t:now,online:1};
  if(P.st==='approved'){arr(J.check).forEach(k=>{if(k&&/proof approved/i.test(k.t||''))k.d=true});if(['intake','design','proof'].includes(J.stage)){J.stage='ready';J.run=null;J.doneAt=null}}
  else if(J.stage==='proof'){J.stage='design';J.run=null;J.doneAt=null}
  const logs=arr(j1.log).slice(0,4).filter(l=>l&&typeof l.text==='string').map(l=>({who:null,text:str(l.text,600),t:now,...(l.cust?{cust:str(l.cust,100)}:{})}));
  if(!Array.isArray(J.log))J.log=[];J.log.unshift(...logs);
  refs.add('p:'+J.id);changed=true}

 /* answering a quote */
 for(const q0 of s0.quotes){const q1=arr(s1.quotes).find(x=>x&&x.id===q0.id),Q=data.quotes.find(x=>x&&x.id===q0.id);if(!q1||!Q)continue;
  if(q0.status!=='sent'||Q.status!=='sent'||!['approved','declined'].includes(q1.status))continue;
  if(Q.expires&&String(Q.expires)<today())continue;
  Q.status=q1.status;Q.sig={name:str(q1.sig&&q1.sig.name,100)||cname,t:now,online:1,fb:str(q1.sig&&q1.sig.fb,2000)};
  refs.add('q:'+Q.id);changed=true}

 /* a new order */
 const had=new Set(s0.worders.map(w=>w.id)),mine=new Set(s0.jobs.map(j=>j.id)),tpls=new Set(arr(data.settings&&data.settings.ptpl).map(t=>t&&t.id));
 const nums=()=>data.worders.map(w=>+(String(w&&w.id).match(/^W-(\d+)$/)||[])[1]||0);
 for(const w of arr(s1.worders).filter(w=>w&&!had.has(w.id)).slice(0,2)){
  let id=String(w.id||'');if(!/^W-\d{1,9}$/.test(id)||data.worders.some(x=>x&&x.id===id))id='W-'+(Math.max(300,...nums())+1);
  if(id!==w.id)ren[w.id]=id;
  const W={id,cid:c.id,t:now,kind:'new',title:str(w.title,200)||'Order',qty:Math.max(1,Math.min(1e6,Math.round(+w.qty||1))),need:okDate(w.need),notes:str(w.notes,4000),
   files:arr(w.files).slice(0,20).map(f=>str(f,200)).filter(Boolean),st:'new',by:str(w.by,100)||cname};
  if(w.kind==='re'&&mine.has(+w.job)){W.kind='re';W.job=+w.job}
  else{if(typeof w.tid==='string'&&tpls.has(w.tid)&&w.inp&&typeof w.inp==='object'&&JSON.stringify(w.inp).length<4000){W.tid=w.tid;W.inp=clone(w.inp)}if(w.desc)W.desc=str(w.desc,4000)}
  data.worders.unshift(W);refs.add('w:'+w.id);changed=true}

 /* what happened, for the customer's history (only for answers made just now) */
 const n=arr(s1.cact).length-s0.cact.length;
 if(n>0&&n<=6){const add=arr(s1.cact).slice(0,n).filter(x=>x&&refs.has(String(x.ref))).map(x=>{let ref=String(x.ref);if(ref.startsWith('w:')&&ren[ref.slice(2)])ref='w:'+ren[ref.slice(2)];
   return {cid:c.id,text:str(x.text,600),kind:['ok','chg','no','ord'].includes(x.kind)?x.kind:'ord',ref,t:now}});
  if(add.length){data.cact.unshift(...add);changed=true}}

 /* messages */
 const m=arr(s1.pmsg).slice(s0.pmsg.length).slice(0,3);
 for(const x of m){const text=str(x&&x.text,4000);if(!text)continue;data.pmsg.push({cid:c.id,from:'c',who:str(x.who,100)||cname,text,t:now});changed=true}
 return {changed,ren}}

module.exports={findCustomer,slice,merge};
