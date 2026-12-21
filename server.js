/* Shop Command server: serves the app and keeps each shop's data in Postgres, with logins.
   Start: DATABASE_URL=postgres://... node server.js */
'use strict';
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {Pool}=require('pg');
const SYNC=require('./sync.js');
const PORTAL=require('./portal.js');
const PUB=require('./pub.js');
const AUTO=require('./auto.js');

const PORT=+process.env.PORT||3000;
const DB=process.env.DATABASE_URL;
if(!DB){console.error('DATABASE_URL is not set');process.exit(1)}
/* Render's internal database address has no dots in its host name and needs no SSL; outside addresses do */
const dbHost=(()=>{try{return new URL(DB).hostname}catch(e){return ''}})();
const useSSL=process.env.PGSSL?process.env.PGSSL!=='0':(dbHost.includes('.')&&!/^(localhost|127\.0\.0\.1)$/.test(dbHost));
const pool=new Pool({connectionString:DB,ssl:useSSL?{rejectUnauthorized:false}:false,max:5});

const MAX_BODY=30*1024*1024,DAY=864e5,SESSION_DAYS=30;
const RAW=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
if(!AUTO.init(RAW))console.error(AUTO.why());
/* run the shop's automations on data about to be saved; true when they changed something */
const autoApply=data=>{const ops=AUTO.runShop(data);if(!ops)return false;SYNC.apply(data,ops);return true};
const PAGE=RAW.replace('<head>','<head>\n<script>window.SC_SERVER=1</script>');
const PAGE_ETAG='"'+crypto.createHash('sha1').update(PAGE).digest('hex').slice(0,16)+'"';

async function setup(){
 await pool.query(`create table if not exists shops(id serial primary key,name text not null,data jsonb not null,version integer not null default 1,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
 create table if not exists users(id serial primary key,shop_id integer not null references shops(id) on delete cascade,email text not null unique,pass text not null,person text not null,created_at timestamptz not null default now(),last_login timestamptz);
 create table if not exists sessions(token text primary key,user_id integer not null references users(id) on delete cascade,expires timestamptz not null);
 create index if not exists users_shop on users(shop_id);
 create index if not exists shops_customers on shops using gin ((data->'customers') jsonb_path_ops);
 create index if not exists shops_cons on shops using gin ((data->'cons') jsonb_path_ops);
 create index if not exists shops_ptok on shops ((data->'settings'->>'ptok'));
 delete from sessions where expires<now();`)}

/* passwords: scrypt with a random salt */
const hashPass=pw=>new Promise((res,rej)=>{const salt=crypto.randomBytes(16);crypto.scrypt(pw,salt,64,{N:16384,r:8,p:1},(e,k)=>e?rej(e):res('s1$'+salt.toString('hex')+'$'+k.toString('hex')))});
const checkPass=(pw,stored)=>new Promise(res=>{const [v,s,h]=String(stored).split('$');if(v!=='s1'||!s||!h)return res(false);
 crypto.scrypt(pw,Buffer.from(s,'hex'),64,{N:16384,r:8,p:1},(e,k)=>{if(e)return res(false);const want=Buffer.from(h,'hex');res(want.length===k.length&&crypto.timingSafeEqual(want,k))})});
const tokHash=t=>crypto.createHash('sha256').update(t).digest('hex');

/* simple limits on sign in attempts, per address and per email */
const tries=new Map();
function limited(k){const now=Date.now(),l=(tries.get(k)||[]).filter(t=>now-t<15*6e4);tries.set(k,l);return l.length>=10}
function tried(k){const l=tries.get(k)||[];l.push(Date.now());tries.set(k,l)}
setInterval(()=>{const now=Date.now();for(const [k,l] of tries)if(!l.some(t=>now-t<15*6e4))tries.delete(k)},10*6e4).unref();

const send=(res,code,obj,head)=>{const body=obj===undefined?'':JSON.stringify(obj);res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...(head||{})});res.end(body)};
const fail=(res,code,msg)=>send(res,code,{error:msg});
function readJSON(req,max){max=max||MAX_BODY;return new Promise((res,rej)=>{let n=0;const parts=[];
 req.on('data',c=>{n+=c.length;if(n>max){rej(Object.assign(new Error('too big'),{code:413}));req.destroy();return}parts.push(c)});
 req.on('end',()=>{try{res(n?JSON.parse(Buffer.concat(parts).toString('utf8')):{})}catch(e){rej(Object.assign(new Error('bad json'),{code:400}))}});
 req.on('error',rej)})}
const cookies=req=>Object.fromEntries(String(req.headers.cookie||'').split(';').map(x=>x.trim().split('=')).filter(x=>x[0]).map(([k,...v])=>[k,decodeURIComponent(v.join('='))]));
const secure=req=>req.headers['x-forwarded-proto']==='https';
const sessCookie=(req,tok,days)=>`sc_session=${tok}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.round(days*86400)}${secure(req)?'; Secure':''}`;
const ip=req=>String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'').split(',')[0].trim();
const okEmail=e=>typeof e==='string'&&e.length<=200&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const okPass=p=>typeof p==='string'&&p.length>=8&&p.length<=200;
const clean=s=>String(s||'').replace(/\s+/g,' ').trim();

async function newSession(req,res,userId){const tok=crypto.randomBytes(32).toString('base64url');
 await pool.query('insert into sessions(token,user_id,expires) values($1,$2,$3)',[tokHash(tok),userId,new Date(Date.now()+SESSION_DAYS*DAY)]);
 return sessCookie(req,tok,SESSION_DAYS)}
async function who(req){const t=cookies(req).sc_session;if(!t||t.length>100)return null;
 const r=await pool.query('select u.id,u.shop_id,u.email,u.person,s.name shop from sessions x join users u on u.id=x.user_id join shops s on s.id=u.shop_id where x.token=$1 and x.expires>now()',[tokHash(t)]);
 return r.rows[0]||null}
const personOf=(data,id)=>(data&&Array.isArray(data.people)?data.people:[]).find(p=>p&&p.id===id);
const isOwner=(data,u)=>{const p=personOf(data,u.person);return !!(p&&p.acct==='owner'&&p.active!==false)};

/* changes only the owner may make: account levels, adding, removing or turning off people, what each level can do */
function ownerOnly(op){const p=op.p||[];
 if(p[0]==='people'){if(p.length===1)return true;if(p.length===2&&(op.set!==undefined||op.del))return true;if(p.includes('acct')||p.includes('active')||(p.length===2&&op.set&&(op.set.acct||op.set.active!==undefined)))return true}
 if(p[0]==='settings'&&(p.length===1||(p[1]==='cust'&&(p.length===2||p[2]==='perms'))))return true;
 if(p.length===0)return true;
 return false}
/* employees also leave shop settings, the bank and who can do what alone */
function staffOnly(op){const p=op.p||[];return p[0]==='settings'||p[0]==='bank'||(p[0]==='people'&&(p.includes('extra')||p.includes('deny')))}

/* customer page: read their part of the shop, or send their answers */
const portalTries=new Map();
setInterval(()=>{const now=Date.now();for(const [k,l] of portalTries)if(!l.some(t=>now-t<10*6e4))portalTries.delete(k)},10*6e4).unref();
const shopByTok=(q,tok,lock)=>q.query(`select id,version,data from shops where data->'customers' @> $1::jsonb order by id limit 1${lock?' for update':''}`,[JSON.stringify([{tok}])]);
async function portalApi(req,res,url,tok){const m=req.method;
 if(m==='GET'){const r=await shopByTok(pool,tok),s=r.rows[0],c=s&&PORTAL.findCustomer(s.data,tok);
  if(!c)return fail(res,404,'This link no longer works. Ask the shop to send you a new one.');
  const v=+url.searchParams.get('v')||0;if(v&&v===s.version){res.writeHead(204,{'Cache-Control':'no-store'});return res.end()}
  return send(res,200,{version:s.version,state:PORTAL.slice(s.data,c)})}
 if(m!=='POST')return fail(res,405,'Not allowed.');
 const now=Date.now(),k=tok+'|'+ip(req),l=(portalTries.get(k)||[]).filter(t=>now-t<10*6e4);
 if(l.length>=60)return fail(res,429,'Too many changes at once. Wait a few minutes and try again.');l.push(now);portalTries.set(k,l);
 const b=await readJSON(req,512*1024),c0=await pool.connect();
 try{await c0.query('begin');const r=await shopByTok(c0,tok,true),s=r.rows[0],c=s&&PORTAL.findCustomer(s.data,tok);
  if(!c){await c0.query('rollback');return fail(res,404,'This link no longer works. Ask the shop to send you a new one.')}
  const out=PORTAL.merge(s.data,c,b.ops);let ver=s.version;if(out.changed)autoApply(s.data);
  if(out.changed){ver++;await c0.query('update shops set data=$1,version=$2,updated_at=now() where id=$3',[s.data,ver,s.id])}
  await c0.query('commit');
  return send(res,200,{version:ver,state:PORTAL.slice(s.data,c),ren:out.ren})}
 catch(e){await c0.query('rollback').catch(()=>{});throw e}finally{c0.release()}}

/* online store, quote form and contractor pages: their own links, no login */
const pubTries=new Map();
setInterval(()=>{const now=Date.now();for(const [k,l] of pubTries)if(!l.some(t=>now-t<10*6e4))pubTries.delete(k)},10*6e4).unref();
const pubLimited=(k,n)=>{const now=Date.now(),l=(pubTries.get(k)||[]).filter(t=>now-t<10*6e4);if(l.length>=n)return true;l.push(now);pubTries.set(k,l);return false};
const GONE='This link no longer works. Ask the shop to send you a new one.';
const shopByPtok=(q,tok,lock)=>q.query(`select id,version,data from shops where data->'settings'->>'ptok'=$1 order by id limit 1${lock?' for update':''}`,[tok]);
const shopByCon=(q,tok,lock)=>q.query(`select id,version,data from shops where data->'cons' @> $1::jsonb order by id limit 1${lock?' for update':''}`,[JSON.stringify([{tok}])]);
async function pubWrite(res,find,tok,fn){const c0=await pool.connect();
 try{await c0.query('begin');const r=await find(c0,tok,true),s=r.rows[0];
  const out=s&&fn(s.data);if(!out){await c0.query('rollback');return fail(res,404,GONE)}
  if(out.error){await c0.query('rollback');return fail(res,400,out.error)}
  if(!out.same){autoApply(s.data);await c0.query('update shops set data=$1,version=version+1,updated_at=now() where id=$2',[s.data,s.id])}
  if(out.k){out.state=PUB.subSlice(s.data,out.k);delete out.k}
  await c0.query('commit');return out}
 catch(e){await c0.query('rollback').catch(()=>{});throw e}finally{c0.release()}}
async function pubApi(req,res,kind,tok){const m=req.method;
 if(kind==='shop'){if(m!=='GET')return fail(res,405,'Not allowed.');
  const s=(await shopByPtok(pool,tok)).rows[0];if(!s)return fail(res,404,GONE);return send(res,200,{state:PUB.shopSlice(s.data)})}
 if(kind==='sub'&&m==='GET'){const s=(await shopByCon(pool,tok)).rows[0],k=s&&PUB.findCon(s.data,tok);if(!k)return fail(res,404,GONE);return send(res,200,{state:PUB.subSlice(s.data,k)})}
 if(m!=='POST')return fail(res,405,'Not allowed.');
 if(pubLimited(kind+'|'+tok+'|'+ip(req),kind==='sub'?30:10))return fail(res,429,'Too many tries. Wait a few minutes and try again.');
 if(kind==='request'){const b=await readJSON(req,64*1024),out=await pubWrite(res,shopByPtok,tok,d=>PUB.addLead(d,b));if(out&&!res.headersSent)send(res,200,out);return}
 if(kind==='store'){const b=await readJSON(req,256*1024),out=await pubWrite(res,shopByPtok,tok,d=>PUB.addOrder(d,b));if(out&&!res.headersSent)send(res,200,out);return}
 if(kind==='sub'){const b=await readJSON(req,12*1024*1024);let k=null;
  const out=await pubWrite(res,shopByCon,tok,d=>{k=PUB.findCon(d,tok);if(!k)return null;const o=PUB.subDone(d,k,b);if(!o.error)o.k=k;return o});
  if(out&&!res.headersSent)send(res,200,out);return}
 return fail(res,404,'Not found.')}
/* every shop gets its own link for the store and quote form */
async function ensurePtok(id){await pool.query(`update shops set data=jsonb_set(data,'{settings}',coalesce(data->'settings','{}'::jsonb)||jsonb_build_object('ptok',$1::text)),version=version+1 where id=$2 and coalesce(data->'settings'->>'ptok','')=''`,[PUB.newTok(),id])}

async function api(req,res,url){
 const m=req.method,route=url.pathname;
 if(m!=='GET'&&!/^application\/json/.test(req.headers['content-type']||''))return fail(res,415,'Send JSON.');
 if(route==='/api/me'&&m==='GET'){const u=await who(req);return send(res,200,{server:1,user:u?{email:u.email,person:u.person,shop:u.shop}:null})}

 if(route==='/api/signup'&&m==='POST'){const b=await readJSON(req),email=clean(b.email).toLowerCase(),shop=clean(b.shop).slice(0,80),name=clean(b.name).slice(0,60),st=b.state;
  if(limited('ip:'+ip(req)))return fail(res,429,'Too many tries. Wait a few minutes and try again.');tried('ip:'+ip(req));
  if(!shop||!name)return fail(res,400,'Add your shop name and your name.');
  if(!okEmail(email))return fail(res,400,'That email does not look right.');
  if(!okPass(b.password))return fail(res,400,'Use a password with at least 8 characters.');
  if(!st||typeof st!=='object'||st.v!==2||!Array.isArray(st.people))return fail(res,400,'Something went wrong setting up the shop. Reload the page and try again.');
  const me=personOf(st,b.person);if(!me||me.acct!=='owner')return fail(res,400,'Something went wrong setting up the shop. Reload the page and try again.');
  delete st.me;st.settings=st.settings||{};st.settings.shop=shop;
  const pass=await hashPass(b.password),c=await pool.connect();
  try{await c.query('begin');
   const ex=await c.query('select 1 from users where email=$1',[email]);if(ex.rowCount){await c.query('rollback');return fail(res,409,'There is already an account with this email. Sign in instead.')}
   st.settings.ptok=PUB.newTok();if(!AUTO.okTz(st.settings.tz))delete st.settings.tz;
   autoApply(st);
   const s=await c.query('insert into shops(name,data) values($1,$2) returning id',[shop,st]);
   const u=await c.query('insert into users(shop_id,email,pass,person,last_login) values($1,$2,$3,$4,now()) returning id',[s.rows[0].id,email,pass,me.id]);
   await c.query('commit');
   return send(res,200,{ok:1},{'Set-Cookie':await newSession(req,res,u.rows[0].id)})}
  catch(e){await c.query('rollback').catch(()=>{});throw e}finally{c.release()}}

 if(route==='/api/login'&&m==='POST'){const b=await readJSON(req),email=clean(b.email).toLowerCase();
  if(limited('ip:'+ip(req))||limited('em:'+email))return fail(res,429,'Too many tries. Wait 15 minutes and try again.');
  const r=await pool.query('select id,pass,shop_id,person from users where email=$1',[email]),u=r.rows[0];
  if(!u||!(await checkPass(String(b.password||''),u.pass))){tried('ip:'+ip(req));tried('em:'+email);return fail(res,401,'That email and password do not match.')}
  const s=await pool.query('select data from shops where id=$1',[u.shop_id]),p=personOf(s.rows[0]&&s.rows[0].data,u.person);
  if(!p||p.active===false)return fail(res,403,'This login is turned off. Ask the shop owner.');
  await pool.query('update users set last_login=now() where id=$1',[u.id]);
  return send(res,200,{ok:1},{'Set-Cookie':await newSession(req,res,u.id)})}

 /* the customer page: a private link per customer, no login */
 {const pm=route.match(/^\/api\/portal\/([A-Za-z0-9_-]{6,64})$/);if(pm)return portalApi(req,res,url,pm[1])}
 /* the online store, quote form and contractor pages */
 {const pm=route.match(/^\/api\/pub\/(shop|request|store|sub)\/([A-Za-z0-9_-]{6,64})$/);if(pm)return pubApi(req,res,pm[1],pm[2])}

 if(route==='/api/logout'&&m==='POST'){const t=cookies(req).sc_session;if(t)await pool.query('delete from sessions where token=$1',[tokHash(t)]);
  return send(res,200,{ok:1},{'Set-Cookie':sessCookie(req,'',0)})}

 const u=await who(req);if(!u)return fail(res,401,'Sign in again.');

 if(route==='/api/shop'&&m==='GET'){const v=+url.searchParams.get('v')||0;let r=await pool.query('select version,data from shops where id=$1',[u.shop_id]),s=r.rows[0];
  if(!s)return fail(res,404,'Shop not found.');
  if(!(s.data.settings&&s.data.settings.ptok)){await ensurePtok(u.shop_id);r=await pool.query('select version,data from shops where id=$1',[u.shop_id]);s=r.rows[0]}
  const p=personOf(s.data,u.person);if(!p||p.active===false)return fail(res,403,'This login is turned off. Ask the shop owner.');
  if(v&&v===s.version){res.writeHead(204,{'Cache-Control':'no-store'});return res.end()}
  return send(res,200,{version:s.version,state:s.data,me:u.person,email:u.email})}

 /* run the automations now (the Run now button) */
 if(route==='/api/auto'&&m==='POST'){if(!AUTO.ready())return fail(res,503,AUTO.why()||'Automations are not running on the server.');
  const r=await autoShop(u.shop_id);return send(res,200,{ok:1,ran:r})}

 if(route==='/api/shop/patch'&&m==='POST'){const b=await readJSON(req),ops=Array.isArray(b.ops)?b.ops:null;if(!ops)return fail(res,400,'No changes sent.');
  const c=await pool.connect();
  try{await c.query('begin');const r=await c.query('select version,data from shops where id=$1 for update',[u.shop_id]),s=r.rows[0];
   if(!s){await c.query('rollback');return fail(res,404,'Shop not found.')}
   const p=personOf(s.data,u.person);if(!p||p.active===false){await c.query('rollback');return fail(res,403,'This login is turned off. Ask the shop owner.')}
   const pt0=s.data.settings&&s.data.settings.ptok;
   const own=isOwner(s.data,u),emp=!own&&p.acct!=='manager',use=own?ops:ops.filter(o=>!ownerOnly(o)&&!(emp&&staffOnly(o))),data=SYNC.apply(s.data,use);
   if(!data||data.v!==2||!Array.isArray(data.people)){await c.query('rollback');return fail(res,400,'Those changes would break the shop data, so they were not saved.')}
   delete data.me;
   /* the store and quote form link stays the same, even after a restore */
   let kept=false;
   if(pt0&&data.settings&&typeof data.settings==='object'&&data.settings.ptok!==pt0){data.settings.ptok=pt0;kept=true}
   if(!personOf(data,u.person)){await c.query('rollback');return fail(res,400,'You cannot remove yourself from the shop.')}
   const ran=autoApply(data);
   const nv=s.version+1;await c.query('update shops set data=$1,version=$2,updated_at=now(),name=$3 where id=$4',[data,nv,clean(data.settings&&data.settings.shop)||'Shop',u.shop_id]);
   await c.query('commit');
   const same=+b.v===s.version&&use.length===ops.length&&!kept&&!ran;
   return send(res,200,same?{version:nv}:{version:nv,state:data,me:u.person})}
  catch(e){await c.query('rollback').catch(()=>{});throw e}finally{c.release()}}

 if(route==='/api/password'&&m==='POST'){const b=await readJSON(req);if(!okPass(b.password))return fail(res,400,'Use a password with at least 8 characters.');
  const r=await pool.query('select pass from users where id=$1',[u.id]);if(!(await checkPass(String(b.old||''),r.rows[0].pass)))return fail(res,401,'Your current password is not right.');
  await pool.query('update users set pass=$1 where id=$2',[await hashPass(b.password),u.id]);
  await pool.query('delete from sessions where user_id=$1 and token<>$2',[u.id,tokHash(cookies(req).sc_session)]);
  return send(res,200,{ok:1})}

 /* logins for the team: owner only */
 if(route.startsWith('/api/users')){const s=(await pool.query('select data from shops where id=$1',[u.shop_id])).rows[0];
  if(!s||!isOwner(s.data,u))return fail(res,403,'Only the owner can manage logins.');
  if(route==='/api/users'&&m==='GET'){const r=await pool.query('select id,email,person,last_login from users where shop_id=$1 order by id',[u.shop_id]);return send(res,200,{users:r.rows})}
  if(route==='/api/users'&&m==='POST'){const b=await readJSON(req),email=clean(b.email).toLowerCase();
   if(!okEmail(email))return fail(res,400,'That email does not look right.');if(!okPass(b.password))return fail(res,400,'Use a password with at least 8 characters.');
   if(!personOf(s.data,b.person))return fail(res,400,'Pick a person on your team.');
   const has=await pool.query('select 1 from users where shop_id=$1 and person=$2',[u.shop_id,b.person]);if(has.rowCount)return fail(res,409,'This person already has a login.');
   const ex=await pool.query('select 1 from users where email=$1',[email]);if(ex.rowCount)return fail(res,409,'That email is already used by another login.');
   await pool.query('insert into users(shop_id,email,pass,person) values($1,$2,$3,$4)',[u.shop_id,email,await hashPass(b.password),b.person]);return send(res,200,{ok:1})}
  if(route==='/api/users/password'&&m==='POST'){const b=await readJSON(req);if(!okPass(b.password))return fail(res,400,'Use a password with at least 8 characters.');
   const r=await pool.query('update users set pass=$1 where id=$2 and shop_id=$3 returning id',[await hashPass(b.password),+b.id,u.shop_id]);if(!r.rowCount)return fail(res,404,'Login not found.');
   if(+b.id!==u.id)await pool.query('delete from sessions where user_id=$1',[+b.id]);return send(res,200,{ok:1})}
  if(route==='/api/users/remove'&&m==='POST'){const b=await readJSON(req);if(+b.id===u.id)return fail(res,400,'You cannot remove your own login.');
   const r=await pool.query('delete from users where id=$1 and shop_id=$2 returning id',[+b.id,u.shop_id]);if(!r.rowCount)return fail(res,404,'Login not found.');return send(res,200,{ok:1})}}
 return fail(res,404,'Not found.')}

/* every few minutes, and when the server wakes up: time-based automations for every shop */
async function autoShop(id){const c=await pool.connect();
 try{await c.query('begin');const r=await c.query('select version,data from shops where id=$1 for update',[id]),s=r.rows[0];
  if(!s||!autoApply(s.data)){await c.query('rollback');return false}
  await c.query('update shops set data=$1,version=version+1,updated_at=now() where id=$2',[s.data,id]);await c.query('commit');return true}
 catch(e){await c.query('rollback').catch(()=>{});console.error('automations for shop',id,e.message);return false}finally{c.release()}}
let autoBusy=false;
async function autoAll(){if(autoBusy||!AUTO.ready())return;autoBusy=true;
 try{const r=await pool.query('select id from shops order by id');for(const x of r.rows)await autoShop(x.id)}
 catch(e){console.error('automations',e.message)}finally{autoBusy=false}}
const AUTO_EVERY=Math.max(1,+process.env.AUTO_MINUTES||5)*6e4;

const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','SAMEORIGIN');
 let url;try{url=new URL(req.url,'http://x')}catch(e){res.writeHead(400);return res.end()}
 try{
  if(url.pathname.startsWith('/api/'))return await api(req,res,url);
  if(url.pathname==='/healthz'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end('ok')}
  if((req.method==='GET'||req.method==='HEAD')&&(url.pathname==='/'||url.pathname==='/index.html')){
   if(req.headers['if-none-match']===PAGE_ETAG){res.writeHead(304);return res.end()}
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','ETag':PAGE_ETAG});return res.end(req.method==='HEAD'?undefined:PAGE)}
  res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found')}
 catch(e){if(e&&(e.code===413||e.code===400))return fail(res,e.code,e.code===413?'That is too much to save at once. Try smaller photos.':'Bad request.');
  console.error(e);if(!res.headersSent)fail(res,500,'Something went wrong on the server. Try again.');else res.end()}});

setup().then(()=>server.listen(PORT,()=>{console.log('Shop Command on port '+PORT+(AUTO.ready()?', automations on':''));setTimeout(autoAll,3000);setInterval(autoAll,AUTO_EVERY).unref()})).catch(e=>{console.error('Database setup failed:',e.message);process.exit(1)});
