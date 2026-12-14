import test from 'node:test';
import assert from 'node:assert/strict';
import {openStore} from '../src/store.mjs';
const input={title:'Laptop',amount:'100.00',currency:'TRY',dueDate:'2027-01-31',mode:'installment',count:3,requestId:'test-request-0001'};
function withStore(fn){const db=openStore(':memory:');try{fn(db);}finally{db.close();}}
test('installment plan creates exact amounts and anchored dates',()=>withStore(db=>{
 const r=db.addPlan(input);assert.equal(r.count,3);
 assert.deepEqual(db.list().map(x=>x.amount_minor),[3334,3333,3333]);
 assert.deepEqual(db.list().map(x=>x.due_date),['2027-01-31','2027-02-28','2027-03-31']);
}));
test('monthly plan repeats the full amount',()=>withStore(db=>{
 db.addPlan({...input,mode:'monthly'});assert.deepEqual(db.list().map(x=>x.amount_minor),[10000,10000,10000]);
}));
test('same request is replayed without duplicate payments',()=>withStore(db=>{
 const first=db.addPlan(input),second=db.addPlan(input);assert.equal(second.replayed,true);assert.deepEqual(first.ids,second.ids);assert.equal(db.list().length,3);
}));
test('changed payload with reused request ID is rejected',()=>withStore(db=>{
 db.addPlan(input);assert.throws(()=>db.addPlan({...input,amount:'200.00'}));assert.equal(db.list().length,3);
}));
test('invalid plans never partially insert',()=>withStore(db=>{
 for(const changes of [{count:0},{count:121},{count:1.5},{mode:'weekly'},{dueDate:'9999-12-31'},{amount:'0.01'},{requestId:'x'}])assert.throws(()=>db.addPlan({...input,...changes}));
 assert.equal(db.list().length,0);
}));
test('deleting a generated payment does not allow replay to recreate it',()=>withStore(db=>{
 const first=db.addPlan(input);db.remove(first.ids[0]);db.addPlan(input);assert.equal(db.list().length,2);
}));
