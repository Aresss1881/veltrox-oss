import { DatabaseSync } from 'node:sqlite';
import { buildPlan } from './plans.mjs';
const currencies = new Set(['TRY','USD','EUR','GBP']);
export function validate(input) {
  if (!input || typeof input !== 'object') throw new Error('Invalid payment');
  const { title, amount, currency, dueDate } = input;
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) throw new Error('Title must contain 1–120 characters');
  if (typeof amount !== 'string' || !/^\d{1,9}(?:\.\d{1,2})?$/.test(amount)) throw new Error('Enter a positive decimal amount with up to two decimal places');
  const [whole, cents=''] = amount.split('.');
  const minor = Number(whole)*100 + Number(cents.padEnd(2,'0'));
  if (minor <= 0) throw new Error('Amount must be positive');
  if (!currencies.has(currency)) throw new Error('Unsupported currency');
  if (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || dueDate.slice(0,4)==='0000') throw new Error('Invalid due date');
  const date = new Date(dueDate+'T00:00:00Z');
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0,10)!==dueDate) throw new Error('Invalid due date');
  return {title:title.trim(),minor,currency,dueDate};
}
export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec('CREATE TABLE IF NOT EXISTS payments (id INTEGER PRIMARY KEY, title TEXT NOT NULL, amount_minor INTEGER NOT NULL CHECK(amount_minor>0), currency TEXT NOT NULL, due_date TEXT NOT NULL, paid INTEGER NOT NULL DEFAULT 0 CHECK(paid IN (0,1))) STRICT');
  db.exec('CREATE TABLE IF NOT EXISTS payment_plan_requests (request_id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, result_json TEXT NOT NULL) STRICT');
  function checkId(id) { if (!Number.isSafeInteger(id)||id<1) throw new Error('Invalid payment ID'); }
  return {
    addPlan(input) {
      const {payment,entries,mode,count,requestId}=buildPlan(input,validate);
      const fingerprint=JSON.stringify([payment,mode,count]);
      db.exec('BEGIN IMMEDIATE');
      try {
        const prior=db.prepare('SELECT fingerprint,result_json FROM payment_plan_requests WHERE request_id=?').get(requestId);
        if(prior){
          if(prior.fingerprint!==fingerprint)throw new Error('Request ID already used with different plan');
          db.exec('COMMIT');
          return {...JSON.parse(prior.result_json),replayed:true};
        }
        const insert=db.prepare('INSERT INTO payments(title,amount_minor,currency,due_date) VALUES (?,?,?,?)');
        const ids=entries.map(e=>Number(insert.run(payment.title,e.amountMinor,payment.currency,e.dueDate).lastInsertRowid));
        const result={ids,count,mode};
        db.prepare('INSERT INTO payment_plan_requests VALUES (?,?,?)').run(requestId,fingerprint,JSON.stringify(result));
        db.exec('COMMIT');
        return {...result,replayed:false};
      }catch(error){db.exec('ROLLBACK');throw error;}
    },
    update(id,input) { checkId(id); const p=validate(input); return Number(db.prepare('UPDATE payments SET title=?,amount_minor=?,currency=?,due_date=? WHERE id=?').run(p.title,p.minor,p.currency,p.dueDate,id).changes)===1; },
    remove(id) { checkId(id); return Number(db.prepare('DELETE FROM payments WHERE id=?').run(id).changes)===1; },
    add(input) { const p=validate(input); const r=db.prepare('INSERT INTO payments(title,amount_minor,currency,due_date) VALUES (?,?,?,?)').run(p.title,p.minor,p.currency,p.dueDate); return Number(r.lastInsertRowid); },
    list() { return db.prepare('SELECT * FROM payments ORDER BY paid,due_date,id').all(); },
    setPaid(id, paid) { if (!Number.isSafeInteger(id)||id<1||typeof paid!=='boolean') throw new Error('Invalid status change'); return Number(db.prepare('UPDATE payments SET paid=? WHERE id=?').run(Number(paid),id).changes)===1; },
    close() { db.close(); }
  };
}
