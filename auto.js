/* Automations on the server.
   The rules live in the app (index.html). This runs that same code in a sandbox with no page,
   on a shop's data, and returns the changes it made as a change list, so it can be saved
   like any other change. The app does not run them itself when it is signed in to a server. */
'use strict';
const vm=require('vm'),crypto=require('crypto');
const SYNC=require('./sync.js');

const START="window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});";
const HOOK="globalThis.SC_AUTO=(d,me)=>{CL.out=true;CL.user=null;CL.pub=null;const had=!!(d&&d.auto&&d.auto.on);prep(d);state.me=me;const ch=autoRun();delete state.me;return ch||!had?JSON.stringify(state):''};";

/* anything the page touches that does not exist here answers quietly and does nothing */
const stub=()=>{const f=function(){};return new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?function*(){}:k==='length'?0:stub(),apply:()=>stub(),construct:()=>stub(),set:()=>true,has:()=>true})};
const store=()=>({getItem:()=>null,setItem(){},removeItem(){},clear(){}});

let run=null,why='';
function init(html){
 const a=html.indexOf('<script>\n{'),b=html.lastIndexOf('</script>');
 let src=a>=0&&b>a?html.slice(a+9,b):'';
 if(!src.includes(START)){why='The app page changed, so automations cannot run on the server.';return false}
 src=src.replace(START,HOOK);
 const ctx={console:{log(){},warn(){},error(){},info(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){},queueMicrotask,
  document:stub(),navigator:{language:'en-US',clipboard:stub(),onLine:true},location:{hash:'',href:'http://localhost/',pathname:'/',search:'',origin:'http://localhost',reload(){},replace(){}},
  localStorage:store(),sessionStorage:store(),history:stub(),addEventListener(){},removeEventListener(){},matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),
  innerWidth:1280,innerHeight:900,scrollY:0,scrollTo(){},alert(){},confirm:()=>false,prompt:()=>null,crypto:crypto.webcrypto,Intl,URL,URLSearchParams,TextEncoder,TextDecoder,
  fetch:()=>Promise.reject(new Error('offline')),Blob:class{},File:class{},FileReader:class{},Image:class{},HTMLElement:class{},Element:class{},Node:class{},Event:class{},
  getComputedStyle:()=>stub(),atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64')};
 ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;ctx.top=ctx;ctx.parent=ctx;
 try{vm.createContext(ctx);vm.runInContext(src,ctx,{filename:'shop-command-app.js',timeout:20000});if(typeof ctx.SC_AUTO!=='function')throw new Error('no hook')}
 catch(e){why='Automations could not start on the server: '+e.message;return false}
 run=ctx.SC_AUTO;return true}

const okTz=tz=>{if(typeof tz!=='string'||!tz||tz.length>64)return false;try{new Intl.DateTimeFormat('en-US',{timeZone:tz});return true}catch(e){return false}};
const ownerOf=d=>{const l=Array.isArray(d&&d.people)?d.people:[];return (l.find(p=>p&&p.acct==='owner'&&p.active!==false)||l.find(p=>p&&p.active!==false)||{}).id};

/* run the shop's automations on its data; returns the change list, or null when nothing happened */
function runShop(data){if(!run||!data||data.v!==2||!Array.isArray(data.jobs))return null;
 const me=ownerOf(data);if(!me)return null;
 const tz=okTz(data.settings&&data.settings.tz)?data.settings.tz:'UTC',tz0=process.env.TZ;
 let out='';
 try{process.env.TZ=tz;out=run(JSON.parse(JSON.stringify(data)),me)}
 catch(e){console.error('automations',e&&e.message);return null}
 finally{if(tz0===undefined)delete process.env.TZ;else process.env.TZ=tz0}
 if(!out)return null;
 const after=JSON.parse(out);delete after.me;
 const ops=SYNC.diff(data,after);return ops.length?ops:null}

module.exports={init,runShop,okTz,ready:()=>!!run,why:()=>why};
