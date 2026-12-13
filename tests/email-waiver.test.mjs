import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {onRequestPost} from '../functions/api/waiver.js';
import {onRequest} from '../functions/api/checkin.js';
import {ensureEmailSchema} from '../lib/email-schema.js';
import agreement from '../waiver/agreement.json' with {type:'json'};

const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../migrations/0001_waivers.sql',import.meta.url),'utf8'));
sql.exec('PRAGMA foreign_keys=ON');
sql.prepare('INSERT INTO waivers VALUES (?,?,?,?,?,?,?,?,?)').run('PV1001','Old Player','Old Player','adult','09123456789','PV-2026-12-11-3','original snapshot','2026-12-11T12:00:00Z',null);
sql.prepare('INSERT INTO waivers VALUES (?,?,?,?,?,?,?,?,?)').run('PV1002','Existing Player','Existing Player','adult','EXISTING@example.test','PV-2026-12-11-3','original email snapshot','2026-12-11T12:00:00Z',null);
function prepared(query,args=[]){
 const execute=()=>{const stmt=sql.prepare(query);const before=sql.prepare('select total_changes() as n').get().n;const results=stmt.columns().length?stmt.all(...args):(stmt.run(...args),[]);return {results,meta:{changes:sql.prepare('select total_changes() as n').get().n-before}}};
 return {bind:(...args)=>prepared(query,args),execute,all:async()=>execute(),run:async()=>execute(),first:async()=>execute().results[0]};
}
const db={prepare:prepared,batch:async statements=>{sql.exec('BEGIN');try{const results=statements.map(s=>s.execute());sql.exec('COMMIT');return results}catch(e){sql.exec('ROLLBACK');throw e}}};
await ensureEmailSchema(db);await ensureEmailSchema(db);
assert.equal(sql.prepare("select email,agreement from waivers where receipt='PV1001'").get().email,'');
assert.equal(sql.prepare("select agreement from waivers where receipt='PV1001'").get().agreement,'original snapshot');
assert.equal(sql.prepare("select email from waivers where receipt='PV1002'").get().email,'existing@example.test');
const env={WAIVERS:db,TURNSTILE_SECRET_KEY:'test',CHECKIN_PASSWORD:'test-only',BREVO_API_KEY:'mock',BREVO_MARKETING_LIST_ID:'123',BREVO_DOI_TEMPLATE_ID:'456'};
const calls=[];
function verifyToken(opts){
 const token=JSON.parse(opts.body).response;
 return Response.json({success:token!=='bad',hostname:'pondviewpb.com',action:token});
}
globalThis.fetch=async(url,opts)=>{
 if(url.endsWith('/siteverify'))return verifyToken(opts);
 calls.push({url,body:JSON.parse(opts.body)});return new Response('{}',{status:201})};
const base={'cf-turnstile-response':'waiver',version:agreement.version,role:'adult',signer:'Mika Santos',email:'MIKA@example.test',accept:'on'};
const sign=async(params,override=env)=>{
 const res=await onRequestPost({request:new Request('https://pondviewpb.com/api/waiver',{method:'POST',headers:{Origin:'https://pondviewpb.com','Content-Type':'application/json'},body:JSON.stringify({...base,...params})}),env:override});
 return {status:res.status,...await res.json()};
};
assert.equal((await sign({email:'09123456789'})).status,400);
for(const fields of [{_honey:'spam'},{'cf-turnstile-response':''},{'cf-turnstile-response':'contact'},{'cf-turnstile-response':'bad'}]){
 assert.equal((await sign(fields)).status,403);
}
assert.equal(calls.length,0);
let result=await sign({});
assert.equal(result.status,201);assert.match(result.receipt,/^PV\d{4}$/);assert.equal(result.emailStatus,'accepted');assert.equal(calls.length,1);
assert.equal(calls[0].body.to[0].email,'mika@example.test');
assert.match(calls[0].body.subject,/Welcome to Pondview/);
assert.match(calls[0].body.htmlContent,/Your first visit/);
assert.ok(calls[0].body.attachment[0].content);
assert.match(Buffer.from(calls[0].body.attachment[0].content,'base64').toString(),/Signed electronically by: Mika Santos/);
const renew=await sign({email:'mika@example.test',marketing:'on'});
assert.equal(renew.status,200);assert.equal(renew.receipt,result.receipt);assert.equal(renew.renewed,true);
assert.equal(calls.length,3);assert.match(calls[1].body.subject,/Waiver renewed/);assert.doesNotMatch(calls[1].body.htmlContent,/Your first visit/);assert.match(calls[2].url,/doubleOptinConfirmation$/);
assert.equal(sql.prepare('select count(*) n from waiver_signings').get().n,1);
assert.equal(sql.prepare('select count(*) n from marketing_requests').get().n,1);
const child=await sign({role:'guardian',child:'Other Player'});
assert.notEqual(child.receipt,result.receipt);assert.doesNotMatch(calls[3].body.subject,/Welcome/);
const existing=await sign({signer:'Existing Player',email:'existing@example.test'});
assert.equal(existing.receipt,'PV1002');
assert.equal((await sign({signer:'No Config',email:'unconfigured@example.test'},{WAIVERS:db,TURNSTILE_SECRET_KEY:'test'})).emailStatus,'not_configured');
globalThis.fetch=async(url,opts)=>url.endsWith('/siteverify')?verifyToken(opts):new Response('{}',{status:429});
assert.equal((await sign({signer:'Delivery Failure',email:'fail@example.test'})).emailStatus,'failed');
const request=new Request('https://pondviewpb.com/api/checkin',{method:'POST',headers:{Origin:'https://pondviewpb.com',Authorization:'Basic '+btoa('staff:test-only')},body:new URLSearchParams({q:'MIKA@example.test'})});
const response=await onRequest({request,env});assert.equal(response.status,200);assert.match(await response.text(),/Mika Santos/);
console.log('Migration, validation, renewal/history, family records, receipt attachment, optional confirmation, missing config, provider failure, staff email search: PASS');

const {onRequestPost:contact}=await import('../functions/api/contact.js');
const origin='https://pondviewpb.com';
const inquiry=async token=>contact({env,request:new Request(origin+'/api/contact',{
 method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},
 body:JSON.stringify({name:'Test',email:'user@example.test',reason:'Questions',message:'Hello','cf-turnstile-response':token})})});
let delivered=0;
globalThis.fetch=async(url,opts)=>{
 if(url.endsWith('/siteverify'))return verifyToken(opts);
 assert.equal(JSON.parse(opts.body).to[0].email,'contact@pondviewpb.com');
 delivered++;
 return Response.json({});
};
assert.equal((await inquiry('waiver')).status,403);
for(let i=0;i<5;i++)assert.equal((await inquiry('contact')).status,200);
assert.equal((await inquiry('contact')).status,429);
assert.equal(delivered,5);
const login=async auth=>onRequest({env,request:new Request(origin+'/api/checkin',{headers:{Authorization:'Basic '+btoa('staff:'+auth)}})});
for(let i=0;i<10;i++)assert.equal((await login('wrong')).status,401);
assert.equal((await login('test-only')).status,429);
console.log('Turnstile, honeypot, contact routing and rate limits: PASS');
