/* Public pages on the server, no login:
   - the online store and the quote request form, from the shop's own link (settings.ptok)
   - each contractor's page, from their own link (cons[].tok)
   Each page reads only what it needs, and each form adds one new thing to the shop. */
'use strict';
const crypto=require('crypto');
const PORTAL=require('./portal.js');
const clone=x=>JSON.parse(JSON.stringify(x));
const str=(x,n)=>typeof x==='string'?x.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').slice(0,n).trim():'';
const text=(x,n)=>typeof x==='string'?x.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/\r\n?/g,'\n').slice(0,n).trim():'';
const arr=x=>Array.isArray(x)?x:[];
const pick=(o,keys)=>{const r={};if(o&&typeof o==='object')for(const k of keys)if(o[k]!==undefined)r[k]=clone(o[k]);return r};
const okDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)?d:'';
const okEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const newTok=()=>crypto.randomBytes(12).toString('base64url');

/* the shop's name, contact details, look and product prices; no customers, jobs or money */
function shopSlice(data){const s=PORTAL.slice(data,{id:'\u0000none'});s.customers=[];return s}

/* the online store and quote form */
const LEAD_KINDS=['Vehicle wrap','Fleet graphics','Sign','Window graphics','Wall mural','Boat','Something else'];
const WHEN=['ASAP','Within 2 weeks','Within a month','Just planning'];
const BUDGET=['Not sure yet','Under $1,000','$1,000 to $5,000','$5,000 to $10,000','Over $10,000'];
function addLead(data,b){b=b&&typeof b==='object'?b:{};
 const name=str(b.name,100),phone=str(b.phone,40);if(!name||!phone)return {error:'Please add your name and phone.'};
 const email=str(b.email,200);if(email&&!okEmail(email))return {error:'That email does not look right.'};
 if(!Array.isArray(data.leads))data.leads=[];if(!data.seq||typeof data.seq!=='object')data.seq={};
 const used=data.leads.map(l=>+(String(l&&l.id).match(/^L-(\d+)$/)||[])[1]||0),n=Math.max(+data.seq.lead||0,Math.max(0,...used)+1,1);
 data.seq.lead=n+1;
 const kind=LEAD_KINDS.includes(b.kind)?b.kind:'Something else',veh=/wrap|fleet|boat/i.test(kind);
 const l={id:'L-'+n,t:Date.now(),name,company:str(b.company,120),phone,email,kind,veh:veh?str(b.veh,200):'',size:veh?'':str(b.size,200),details:text(b.details,4000),
  when:WHEN.includes(b.when)?b.when:'ASAP',budget:BUDGET.includes(b.budget)?b.budget:'Not sure yet',files:arr(b.files).slice(0,20).map(f=>str(f,200)).filter(Boolean),
  heard:str(b.heard,200),src:'Website form',st:'new',notes:[]};
 data.leads.unshift(l);return {lead:{id:l.id,name:l.name}}}

function addOrder(data,b){b=b&&typeof b==='object'?b:{};const st=(data.settings&&data.settings.store)||{};
 if(!st.open)return {error:'The online store is closed right now.'};
 const g=b.guest&&typeof b.guest==='object'?b.guest:{},name=str(g.name,100),email=str(g.email,200);
 if(!name)return {error:'Please add your name.'};
 if(!okEmail(email))return {error:'Please add an email so we can confirm your order.'};
 const how=['pickup','deliver','install'].includes(b.how)&&st[b.how==='install'?'inst':b.how==='deliver'?'deliv':'pick']?b.how:null;
 if(!how)return {error:'Pick how you want your order.'};
 const addr=str(b.addr,300);if(how!=='pickup'&&!addr)return {error:how==='install'?'Please add where it goes.':'Please add the delivery address.'};
 const tpls=new Map(arr(data.settings&&data.settings.ptpl).filter(t=>t&&t.web!==0).map(t=>[t.id,t]));
 const lines=arr(b.lines).slice(0,30).filter(l=>l&&tpls.has(l.tid)&&l.inp&&typeof l.inp==='object'&&JSON.stringify(l.inp).length<4000)
  .map(l=>({tid:l.tid,inp:clone(l.inp),title:str(tpls.get(l.tid).n,200)||str(l.title,200)||'Product',sum:str(l.sum,400),total:Math.max(0,Math.min(1e7,Math.round((+l.total||0)*100)/100))}));
 if(!lines.length)return {error:'Your cart is empty.'};
 if(!Array.isArray(data.worders))data.worders=[];
 const nums=data.worders.map(w=>+(String(w&&w.id).match(/^W-(\d+)$/)||[])[1]||0),id='W-'+(Math.max(300,...nums)+1);
 const em=email.toLowerCase(),c=arr(data.customers).find(x=>x&&typeof x.email==='string'&&x.email.toLowerCase()===em);
 const w={id,cid:c?c.id:null,guest:{name,company:str(g.company,120),email,phone:str(g.phone,40)},kind:'store',t:Date.now(),lines,
  title:lines.length===1?lines[0].title:`${lines[0].title} and ${lines.length-1} more`,qty:lines.length,how,addr:how==='pickup'?'':addr,
  fee:how==='deliver'?Math.max(0,+st.dfee||0):0,need:okDate(b.need),notes:text(b.notes,4000),files:arr(b.files).slice(0,20).map(f=>str(f,200)).filter(Boolean),st:'new',by:'store'};
 data.worders.unshift(w);return {order:{id,guest:{name}}}}

/* the contractor's page: only their own jobs, where and when, the customer's contact, the approved proof */
function findCon(data,tok){return arr(data&&data.cons).find(k=>k&&typeof k.tok==='string'&&k.tok===tok&&k.active!==false)}
const SUB_KEYS=['id','con','jobId','svc','amt','date','done','paid','paidOn'];
const SJOB_KEYS=['id','cid','cust','title','type','kind','paint','accent','spec','stage','install','time','proofs'];
function subSlice(data,k){const s=shopSlice(data);
 s.cons=[pick(k,['id','name','co','trade','phone','email','tok','active'])];
 s.subs=arr(data.subs).filter(x=>x&&x.con===k.id).map(x=>pick(x,SUB_KEYS));
 const jids=new Set(s.subs.map(x=>x.jobId).filter(Boolean));
 s.jobs=arr(data.jobs).filter(j=>j&&jids.has(j.id)).map(j=>{const x=pick(j,SJOB_KEYS),p=arr(j.proofs).filter(p=>p&&p.st==='approved').slice(-1);
  x.proofs=p;x.check=[];x.log=[];x.notes=[];x.who=[];x.files=[];x.costs=[];x.due=j.due;return x});
 const cids=new Set(s.jobs.map(j=>j.cid).filter(Boolean));
 s.customers=arr(data.customers).filter(c=>c&&cids.has(c.id)).map(c=>pick(c,['id','name','contact','phone','addr']));
 return s}
function subDone(data,k,b){b=b&&typeof b==='object'?b:{};
 const x=arr(data.subs).find(s=>s&&s.id===b.sid&&s.con===k.id);if(!x)return {error:'That job is not on your list anymore.'};
 if(x.done||x.paid)return {ok:1,same:1};
 const photos=arr(b.photos).slice(0,8).filter(u=>typeof u==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u)&&u.length<1.5e6);
 x.done={t:Date.now(),note:text(b.note,2000),photos};
 const j=x.jobId&&arr(data.jobs).find(j=>j&&j.id===x.jobId);
 if(j){if(!Array.isArray(j.log))j.log=[];const nm=k.co||k.name||'Contractor';
  j.log.unshift({who:null,text:`${nm} marked "${x.svc}" done on their page${photos.length?` with ${photos.length} photo${photos.length>1?'s':''}`:''}`,cust:str(nm,100),t:Date.now()})}
 return {ok:1}}

module.exports={newTok,shopSlice,addLead,addOrder,findCon,subSlice,subDone};
