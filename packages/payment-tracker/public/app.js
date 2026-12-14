const el=id=>document.getElementById(id);let records=[],editing=null,busy=false;
function node(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;}
function decimal(minor){const m=BigInt(minor);return String(m/100n)+'.'+String(m%100n).padStart(2,'0');}
function money(minor,currency){return currency+' '+decimal(minor);}
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
async function api(url,method='GET',payload){const r=await fetch(url,{method,...(payload!==undefined?{headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})});const result=await r.json();if(!r.ok)throw new Error(result.error||'Request failed');return result;}
function reset(){editing=null;el('form').reset();el('form-title').textContent='Add payment';el('save').textContent='Add payment';el('cancel').hidden=true;}
function edit(r){editing=r.id;const form=el('form');for(const [key,value] of Object.entries({title:r.title,amount:decimal(r.amount_minor),currency:r.currency,dueDate:r.due_date}))form.elements.namedItem(key).value=value;el('form-title').textContent='Edit payment';el('save').textContent='Save changes';el('cancel').hidden=false;form.elements.namedItem('title').focus();}
async function change(action,message){if(busy)return;busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);try{await action();el('message').textContent=message;await refresh();}catch(e){el('message').textContent=e.message;}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);}}
function render(){
 const totals=new Map();for(const r of records)if(!r.paid)totals.set(r.currency,(totals.get(r.currency)||0n)+BigInt(r.amount_minor));
 el('totals').replaceChildren(...(totals.size?[...totals].map(([c,m])=>node('span',money(m,c),'total')):[node('p','No outstanding payments.')]));
 const list=el('records');list.replaceChildren();const filter=el('filter').value;
 for(const r of records){const late=!r.paid&&r.due_date<today();if(filter==='open'&&r.paid||filter==='paid'&&!r.paid||filter==='overdue'&&!late)continue;
  const row=node('div','','record'),actions=node('div','','actions'),toggle=node('button',r.paid?'Reopen':'Mark paid'),modify=node('button','Edit','secondary'),remove=node('button','Delete','danger');
  toggle.addEventListener('click',()=>change(()=>api('/api/payments/'+r.id,'PATCH',{paid:!r.paid}),'Status updated.'));
  modify.addEventListener('click',()=>edit(r));
  remove.addEventListener('click',()=>{if(confirm('Delete this payment permanently?'))change(async()=>{await api('/api/payments/'+r.id,'DELETE');if(editing===r.id)reset();},'Payment deleted.');});
  actions.append(toggle,modify,remove);row.append(node('strong',r.title),node('span',money(r.amount_minor,r.currency)),node('span',r.due_date),node('span',r.paid?'Paid':late?'Overdue':'Unpaid',late?'late':''),actions);list.append(row);
 }if(!list.children.length)list.append(node('p','No matching records.'));
}
async function refresh(){records=await api('/api/payments');render();}
el('filter').addEventListener('change',render);el('cancel').addEventListener('click',reset);
el('form').addEventListener('submit',e=>{e.preventDefault();const payload=Object.fromEntries(new FormData(e.target)),id=editing;change(async()=>{await api(id===null?'/api/payments':'/api/payments/'+id,id===null?'POST':'PUT',payload);reset();},id===null?'Payment added.':'Payment updated.');});
refresh().catch(e=>el('message').textContent=e.message);

let pendingPlan=null;
el('plan-form').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;
 const form=e.target;const fields=Object.fromEntries(new FormData(form));fields.count=Number(fields.count);
 const fingerprint=JSON.stringify(fields);
 if(!pendingPlan||pendingPlan.fingerprint!==fingerprint){
   const random=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
   pendingPlan={fingerprint,requestId:random};
 }
 busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);
 try{
   const result=await api('/api/payment-plans','POST',{...fields,requestId:pendingPlan.requestId});
   pendingPlan=null;form.reset();el('plan-message').textContent=result.count+' payments created.';await refresh();
 }catch(error){el('plan-message').textContent=error.message;}
 finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);}
});
