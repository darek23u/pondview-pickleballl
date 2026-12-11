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
 const signed=new Date().toISOString();
 for(let attempt=0;attempt<12;attempt++){
 const digits=crypto.getRandomValues(new Uint32Array(1))[0]%1000000;
 const receipt='pondviewpb'+String(digits).padStart(6,'0');
 try{const saved=await env.WAIVERS.prepare('INSERT INTO waivers(receipt,participant,signer,role,contact,version,agreement,signed_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(receipt) DO NOTHING').bind(receipt,(d.role==='adult'?d.signer:d.child).trim(),d.signer.trim(),d.role,contact,agreement.version,JSON.stringify(agreement),signed).run();if(saved.meta.changes===1)return reply({receipt,...dates(signed)},201)}catch{return reply({},503)}
 }
 return reply({},503)
}
