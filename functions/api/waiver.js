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
 const receipt=crypto.randomUUID(),signed=new Date().toISOString();
 try{await env.WAIVERS.prepare('INSERT INTO waivers(receipt,participant,signer,role,contact,version,agreement,signed_at) VALUES(?,?,?,?,?,?,?,?)').bind(receipt,(d.role==='adult'?d.signer:d.child).trim(),d.signer.trim(),d.role,contact,agreement.version,JSON.stringify(agreement),signed).run()}catch{return reply({},503)}
 return reply({receipt},201)
}
