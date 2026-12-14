export function splitMinor(total,count){
  if(!Number.isSafeInteger(total)||total<1)throw new RangeError('total must be a positive safe integer in minor units');
  if(!Number.isInteger(count)||count<1||count>120||count>total)throw new RangeError('count must be 1–120 and no greater than total');
  const q=Math.floor(total/count),r=total%count;
  return Array.from({length:count},(_,i)=>q+(i<r?1:0));
}
export function monthlyDate(start,offset){
  if(typeof start!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(start)||start.startsWith('0000'))throw new RangeError('Invalid date');
  const d=new Date(start+'T00:00:00Z');
  if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==start)throw new RangeError('Invalid date');
  if(!Number.isInteger(offset)||offset<0||offset>119)throw new RangeError('Invalid month offset');
  const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+offset);
  const end=new Date(+d);end.setUTCMonth(end.getUTCMonth()+1,0);
  d.setUTCDate(Math.min(day,end.getUTCDate()));
  if(d.getUTCFullYear()>9999)throw new RangeError('Date out of range');
  return d.toISOString().slice(0,10);
}
export function installmentSchedule({totalMinor,count,firstDueDate}){
  return splitMinor(totalMinor,count).map((amountMinor,i)=>({number:i+1,amountMinor,dueDate:monthlyDate(firstDueDate,i)}));
}
