import test from 'node:test';import assert from 'node:assert/strict';import {openStore,validate} from '../src/store.mjs';
const sample={title:'Internet',amount:'10.05',currency:'TRY',dueDate:'2027-01-10'};
test('exact minor units',()=>assert.equal(validate(sample).minor,1005));
test('reject invalid amounts',()=>{for(const amount of ['0','-1','1.234','1e2',1.5])assert.throws(()=>validate({...sample,amount}));});
test('reject invalid calendar dates',()=>{for(const dueDate of ['2026-02-29','2027-04-31','not a date'])assert.throws(()=>validate({...sample,dueDate}));});
test('reject unsupported currency and empty title',()=>{assert.throws(()=>validate({...sample,currency:'XYZ'}));assert.throws(()=>validate({...sample,title:' '}));});
test('create, list and toggle payment',()=>{const db=openStore(':memory:');try{const id=db.add(sample);assert.equal(db.list()[0].amount_minor,1005);assert.equal(db.list()[0].paid,0);assert.equal(db.setPaid(id,true),true);assert.equal(db.list()[0].paid,1);assert.equal(db.setPaid(id,false),true);assert.equal(db.list()[0].paid,0);assert.equal(db.setPaid(999,true),false);assert.throws(()=>db.setPaid(id,'true'));}finally{db.close();}});
test('sort unpaid first and by due date',()=>{const db=openStore(':memory:');try{const first=db.add({...sample,dueDate:'2027-01-01'});const second=db.add(sample);assert.equal(db.list()[0].id,first);db.setPaid(first,true);assert.equal(db.list()[0].id,second);}finally{db.close();}});
