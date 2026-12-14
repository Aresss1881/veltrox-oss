import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStore } from './store.mjs';
const data = fileURLToPath(new URL('../data/',import.meta.url));
mkdirSync(data,{recursive:true,mode:0o700});
const store=openStore(join(data,'payments.sqlite'));
const host='127.0.0.1', port=8787, origin='http://'+host+':'+port;
const assets = {'/':['index.html','text/html; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8'],'/style.css':['style.css','text/css; charset=utf-8']};
function json(res,status,payload){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(payload));}
async function body(req){let size=0; const chunks=[]; for await(const chunk of req){size+=chunk.length;if(size>8192)throw new Error('Request too large');chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
const server=createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
 if(req.headers.host!==host+':'+port || (req.headers.origin && req.headers.origin!==origin)) return json(res,403,{error:'Forbidden origin or host'});
 const path=req.url;
 try {
  if(req.method==='GET'&&Object.hasOwn(assets,path)){const [file,type]=assets[path];res.writeHead(200,{'Content-Type':type});return res.end(readFileSync(new URL('../public/'+file,import.meta.url)));}
  if(req.method==='GET'&&path==='/api/payments') return json(res,200,store.list());
  if(['POST','PATCH'].includes(req.method)){
   if(req.headers.origin!==origin || req.headers['content-type']?.split(';')[0]!=='application/json') return json(res,403,{error:'Same-origin JSON required'});
   if(req.method==='POST'&&path==='/api/payments')return json(res,201,{id:store.add(await body(req))});
   const match=/^\/api\/payments\/(\d+)$/.exec(path);
   if(req.method==='PATCH'&&match){const payload=await body(req);return store.setPaid(Number(match[1]),payload.paid)?json(res,200,{ok:true}):json(res,404,{error:'Payment not found'});}
  }
  return json(res,404,{error:'Not found'});
 } catch(e){return json(res,400,{error:e instanceof SyntaxError?'Invalid JSON':e.message});}
});
server.listen(port,host,()=>console.log('Payment Tracker: '+origin));
