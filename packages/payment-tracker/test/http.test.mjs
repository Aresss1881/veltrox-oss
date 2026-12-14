import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openStore } from '../src/store.mjs';
import { createPaymentServer } from '../src/server.mjs';
const sample={title:'Internet',amount:'10.05',currency:'TRY',dueDate:'2027-01-10'};
async function fixture(t){
 const store=openStore(':memory:');const server=createPaymentServer(store);
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const origin='http://127.0.0.1:'+server.address().port;
 t.after(async()=>{await new Promise(resolve=>server.close(resolve));store.close();});
 return {origin,call:(path,method='GET',payload,headers={})=>fetch(origin+path,{method,headers:{Origin:origin,...(payload!==undefined?{'Content-Type':'application/json'}:{}),...headers},...(payload!==undefined?{body:typeof payload==='string'?payload:JSON.stringify(payload)}:{})})};
}
test('HTTP create, list, mark paid, update and delete',async t=>{
 const {call}=await fixture(t);let r=await call('/api/payments','POST',sample);assert.equal(r.status,201);const {id}=await r.json();const path='/api/payments/'+id;
 assert.equal((await call(path,'PATCH',{paid:true})).status,200);
 assert.equal((await call(path,'PUT',{...sample,amount:'99.01'})).status,200);
 const rows=await (await call('/api/payments')).json();assert.equal(rows[0].amount_minor,9901);assert.equal(rows[0].paid,1);
 assert.equal((await call(path,'DELETE')).status,200);assert.equal((await call(path,'DELETE')).status,404);assert.deepEqual(await (await call('/api/payments')).json(),[]);
});
test('HTTP rejects malformed JSON, invalid input and oversized body',async t=>{
 const {call}=await fixture(t);assert.equal((await call('/api/payments','POST','{')).status,400);
 assert.equal((await call('/api/payments','POST',{...sample,amount:'0'})).status,400);
 assert.equal((await call('/api/payments','POST','x'.repeat(8193))).status,400);
 assert.equal((await call('/api/payments','POST',sample,{'Content-Type':'text/plain'})).status,415);
});
test('HTTP rejects foreign origins and missing origin on mutations',async t=>{
 const {call,origin}=await fixture(t);assert.equal((await call('/api/payments','POST',sample,{Origin:'https://example.com'})).status,403);
 assert.equal((await fetch(origin+'/api/payments/1',{method:'DELETE'})).status,403);
});
test('SQLite persists across reopening',()=>{const dir=mkdtempSync(join(tmpdir(),'veltrox-'));try{const path=join(dir,'db.sqlite');let db=openStore(path);db.add(sample);db.close();db=openStore(path);try{assert.equal(db.list()[0].amount_minor,1005);}finally{db.close();}}finally{rmSync(dir,{recursive:true,force:true});}});
