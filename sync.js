/* Shop Command data sync: the same code runs in the browser (inside index.html) and on the server.
   diff(a,b) lists what changed from a to b; apply(doc,ops) makes those changes on another copy.
   Lists of things with an id (jobs, invoices, people) change one item at a time, so two people
   working on different jobs, or on different parts of the same job, don't undo each other. */
const SYNC=(()=>{
 const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const eq=(a,b)=>{if(a===b)return true;if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false;
  const aa=Array.isArray(a);if(aa!==Array.isArray(b))return false;
  if(aa){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(!eq(a[i],b[i]))return false;return true}
  const ka=Object.keys(a);if(ka.length!==Object.keys(b).length)return false;
  for(const k of ka){if(!Object.prototype.hasOwnProperty.call(b,k)||!eq(a[k],b[k]))return false}return true};
 const idOf=x=>isObj(x)&&(typeof x.id==='string'||typeof x.id==='number')?x.id:undefined;
 const idArr=a=>a.every(x=>idOf(x)!==undefined)&&new Set(a.map(idOf)).size===a.length;
 const key=id=>typeof id+':'+id;
 function diff(a,b,p,ops){p=p||[];ops=ops||[];
  if(eq(a,b))return ops;
  if(Array.isArray(a)&&Array.isArray(b)){
   if((a.length||b.length)&&idArr(a)&&idArr(b)){
    const ma=new Map(a.map(x=>[key(idOf(x)),x])),mb=new Set(b.map(x=>key(idOf(x))));
    a.forEach(x=>{if(!mb.has(key(idOf(x))))ops.push({p,rm:idOf(x)})});
    b.forEach((x,i)=>{const o=ma.get(key(idOf(x)));if(o===undefined)ops.push({p,put:x,i,nw:1});else diff(o,x,p.concat([{id:idOf(x)}]),ops)});
    const ca=a.map(x=>key(idOf(x))).filter(k=>mb.has(k)),cb=b.map(x=>key(idOf(x))).filter(k=>ma.has(k));
    if(ca.join('\u0001')!==cb.join('\u0001'))ops.push({p,order:b.map(idOf)});
    return ops}
   if(b.length>a.length&&a.every((x,i)=>eq(x,b[i]))){ops.push({p,add:b.slice(a.length),at:'end'});return ops}
   const d=b.length-a.length;
   if(d>0&&a.every((x,i)=>eq(x,b[i+d]))){ops.push({p,add:b.slice(0,d),at:'start'});return ops}
   ops.push({p,set:b});return ops}
  if(isObj(a)&&isObj(b)){
   for(const k of Object.keys(b))diff(a[k],b[k],p.concat([k]),ops);
   for(const k of Object.keys(a))if(!Object.prototype.hasOwnProperty.call(b,k))ops.push({p:p.concat([k]),del:1});
   return ops}
  if(b===undefined){ops.push({p,del:1});return ops}
  ops.push({p,set:b});return ops}
 function walk(doc,p){let o=doc;for(const s of p){if(o===null||typeof o!=='object')return undefined;
  if(isObj(s)){if(!Array.isArray(o))return undefined;o=o.find(x=>idOf(x)===s.id)}else{if(Array.isArray(o))return undefined;o=o[s]}}return o}
 const bad=k=>k==='__proto__'||k==='constructor'||k==='prototype';
 function one(doc,op){const p=Array.isArray(op.p)?op.p:null;if(!p)return;
  if(p.some(s=>typeof s==='string'&&bad(s)))return;
  if(op.set!==undefined||op.del){if(!p.length)return;const par=walk(doc,p.slice(0,-1)),k=p[p.length-1];if(par===null||typeof par!=='object')return;
   if(isObj(k)){if(!Array.isArray(par))return;const i=par.findIndex(x=>idOf(x)===k.id);if(i<0)return;if(op.del)par.splice(i,1);else par[i]=op.set;return}
   if(Array.isArray(par)||typeof k!=='string')return;
   if(op.del)delete par[k];else par[k]=op.set;return}
  const arr=walk(doc,p);if(!Array.isArray(arr))return;
  if(op.rm!==undefined){const i=arr.findIndex(x=>idOf(x)===op.rm);if(i>=0)arr.splice(i,1);return}
  if(op.put!==undefined){const id=idOf(op.put);if(id===undefined)return;const i=arr.findIndex(x=>idOf(x)===id);
   if(i>=0)arr[i]=op.put;else arr.splice(Math.max(0,Math.min(typeof op.i==='number'?op.i:arr.length,arr.length)),0,op.put);return}
  if(Array.isArray(op.order)){const pos=new Map(op.order.map((id,i)=>[key(id),i])),at=x=>{const v=pos.get(key(idOf(x)));return v===undefined?1e9:v};arr.sort((x,y)=>at(x)-at(y));return}
  if(Array.isArray(op.add)){if(op.at==='start')arr.unshift(...op.add);else arr.push(...op.add)}}
 function apply(doc,ops){for(const op of ops||[]){try{one(doc,op)}catch(e){}}return doc}
 return {diff,apply,eq}})();
if(typeof module!=='undefined')module.exports=SYNC;
