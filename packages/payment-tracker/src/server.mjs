import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openStore } from './store.mjs';
const host='127.0.0.1';
const assets={'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8']};
function json(res,status,payload){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(payload));}
async function body(req){let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size<=8192)chunks.push(chunk);}if(size>8192)throw new Error('Request too large');return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
export function createPaymentServer(store){
 const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const expectedHost=host+':'+server.address().port, origin='http://'+expectedHost;
  if(req.headers.host!==expectedHost||(req.headers.origin&&req.headers.origin!==origin))return json(res,403,{error:'Forbidden origin or host'});
  const path=req.url;
  try{
   if(req.method==='GET'&&Object.hasOwn(assets,path)){const [file,type]=assets[path];res.writeHead(200,{'Content-Type':type});return res.end(readFileSync(new URL('../public/'+file,import.meta.url)));}
   if(req.method==='GET'&&path==='/api/payments')return json(res,200,store.list());
   if(['POST','PATCH','PUT','DELETE'].includes(req.method)){
    if(req.headers.origin!==origin)return json(res,403,{error:'Same-origin request required'});
    if(req.method!=='DELETE'&&req.headers['content-type']?.split(';')[0]!=='application/json')return json(res,415,{error:'JSON required'});
    if(req.method==='POST'&&path==='/api/payment-plans'){
      const result=store.addPlan(await body(req));return json(res,result.replayed?200:201,result);
    }
    if(req.method==='POST'&&path==='/api/payments')return json(res,201,{id:store.add(await body(req))});
    const match=/^\/api\/payments\/(\d+)$/.exec(path);
    if(match){
     const id=Number(match[1]);let ok;
     if(req.method==='PATCH'){const payload=await body(req);ok=store.setPaid(id,payload?.paid);}
     else if(req.method==='PUT')ok=store.update(id,await body(req));
     else if(req.method==='DELETE')ok=store.remove(id);
     else return json(res,405,{error:'Method not allowed'});
     return ok?json(res,200,{ok:true}):json(res,404,{error:'Payment not found'});
    }
   }
   return json(res,404,{error:'Not found'});
  }catch(e){if(!res.headersSent)return json(res,400,{error:e instanceof SyntaxError?'Invalid JSON':e.message});res.destroy();}
 });
 server.requestTimeout=15000;server.headersTimeout=10000;
 return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const data=fileURLToPath(new URL('../data/',import.meta.url));mkdirSync(data,{recursive:true,mode:0o700});
 const store=openStore(join(data,'payments.sqlite'));const server=createPaymentServer(store);
 server.listen(8787,host,()=>console.log('Payment Tracker: http://127.0.0.1:8787'));
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>store.close()));
}
