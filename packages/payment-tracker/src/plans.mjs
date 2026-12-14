import { installmentSchedule, monthlyDate } from '../../installment-engine/index.mjs';

export function buildPlan(input, validate){
  const payment=validate(input);
  const {count,mode,requestId}=input;
  if(!Number.isInteger(count)||count<1||count>120)throw new Error('Count must be 1–120');
  if(typeof requestId!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(requestId))throw new Error('Invalid request ID');
  if(mode!=='installment'&&mode!=='monthly')throw new Error('Invalid plan type');
  const entries=mode==='installment'
    ?installmentSchedule({totalMinor:payment.minor,count,firstDueDate:payment.dueDate})
    :Array.from({length:count},(_,i)=>({number:i+1,amountMinor:payment.minor,dueDate:monthlyDate(payment.dueDate,i)}));
  return {payment,entries,mode,count,requestId};
}
