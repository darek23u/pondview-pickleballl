import {dates} from '../../lib/validity.js';
import agreement from '../../waiver/agreement.json';
export async function onRequestPost({request,env}){
 const reply=(body,status)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
 if(request.headers.get('Origin')!==new URL(request.url).origin || !request.headers.get('Content-Type')?.startsWith('application/json'))return reply({},403);
 if(!env.WAIVERS)return reply({},503);
 let d;try{const raw=await request.text();if(raw.length>4096)return reply({},413);d=JSON.parse(raw)}catch{return reply({},400)}
 if(!d||d.version!==agreement.version)return reply({},409);
 const name=x=>typeof x==='string'&&x.trim().length>=2&&x.length<=120&&!/[\x00-\x1f]/.test(x);
 if(!name(d.signer)||!['adult','guardian'].includes(d.role)||d.role==='guardian'&&!name(d.child)||d.accept!=='on'||typeof d.contact!=='string')return reply({},400);
 let contact=d.contact.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)){contact=contact.replace(/[ ()-]/g,'');if(!/^\+?\d{7,15}$/.test(contact))return reply({},400)}
 if(contact.length>254)return reply({},400);
 const clean=x=>x.trim().replace(/\s+/gu,' ');
 const participant=clean(d.role==='adult'?d.signer:d.child), signer=clean(d.signer);
 const local=/^(?:\+?63|0)(9[0-9]{9})$/.exec(contact);
 const contacts=local?['0'+local[1],'63'+local[1],'+63'+local[1]]:[contact,contact,contact];
 // D1 batches are transactional. Select the same record for archiving and renewal.
 const match="SELECT receipt FROM waivers WHERE contact IN (?,?,?) AND lower(trim(participant))=lower(?) ORDER BY signed_at DESC,receipt LIMIT 1";
 const key=[...contacts,participant];
 const db=env.WAIVERS;
 const history="CREATE TABLE IF NOT EXISTS waiver_signings (receipt TEXT NOT NULL REFERENCES waivers(receipt) ON DELETE CASCADE, participant TEXT NOT NULL, signer TEXT NOT NULL, role TEXT NOT NULL, contact TEXT NOT NULL, version TEXT NOT NULL, agreement TEXT NOT NULL, signed_at TEXT NOT NULL, confirmed_at TEXT)";
 const signed=new Date().toISOString();
 for(let attempt=0;attempt<12;attempt++){
 const digits=crypto.getRandomValues(new Uint32Array(1))[0]%10000;
 const receipt='PV'+String(digits).padStart(4,'0');
 try{
  const terms=JSON.stringify(agreement);
  const [, , updated, inserted]=await db.batch([
   db.prepare(history),
   db.prepare('INSERT INTO waiver_signings SELECT receipt,participant,signer,role,contact,version,agreement,signed_at,confirmed_at FROM waivers WHERE receipt=('+match+')').bind(...key),
   db.prepare('UPDATE waivers SET participant=?,signer=?,role=?,contact=?,version=?,agreement=?,signed_at=?,confirmed_at=NULL WHERE receipt=('+match+') RETURNING receipt').bind(participant,signer,d.role,contact,agreement.version,terms,signed,...key),
   db.prepare('INSERT INTO waivers(receipt,participant,signer,role,contact,version,agreement,signed_at) SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS ('+match+') ON CONFLICT(receipt) DO NOTHING RETURNING receipt').bind(receipt,participant,signer,d.role,contact,agreement.version,terms,signed,...key)
  ]);
  const existing=updated.results[0],record=existing||inserted.results[0];
  if(record)return reply({receipt:record.receipt,renewed:!!existing,...dates(signed)},existing?200:201);
 }catch{return reply({},503)}
 }
 return reply({},503)
}
