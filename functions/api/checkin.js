import {dates,expirySQL} from '../../lib/validity.js';
import agreement from '../../waiver/agreement.json';
// An authenticated form; player details never appear in URLs or shared caches.
export async function onRequest({request,env}){
 const headers={'Cache-Control':'no-store','Referrer-Policy':'same-origin','Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'"};
 const respond=(s,status=200)=>new Response(s,{headers,status});
 if(!env.WAIVERS||!env.CHECKIN_PASSWORD)return respond('Staff access is not configured.',503);
 if(request.headers.get('Authorization')!=='Basic '+btoa('staff:'+env.CHECKIN_PASSWORD)){
 headers['WWW-Authenticate']='Basic realm="Pondview staff"';return respond('Staff sign-in required.',401)}
 const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const listButton=(offset=0)=>'<form method="post"><input type="hidden" name="list" value="current"><input type="hidden" name="offset" value="'+offset+'"><button>'+(offset?'Next 50':'Show all current waivers')+'</button></form>';
 const base='<meta name="viewport" content="width=device-width,initial-scale=1"><title>Pondview check-in</title><h1>Pondview staff check-in</h1><form method="post"><label>Email, phone or confirmation code <input name="q" maxlength="254" required></label> <button>Find waiver</button></form>'+listButton();
 if(request.method==='GET')return respond(base);
 if(request.method!=='POST'||!(request.headers.get('Origin')===new URL(request.url).origin || (['null',null].includes(request.headers.get('Origin')) && request.headers.get('Sec-Fetch-Site')==='same-origin')))return respond('Forbidden',403);
 const f=await request.formData(),q=String(f.get('q')||'').trim().toLowerCase();
 if(f.get('list')==='current'){
  const offset=Number(f.get('offset')||0);
  if(!Number.isSafeInteger(offset)||offset<0)return respond('Invalid page',400);
  const {results}=await env.WAIVERS.prepare(`SELECT participant,signed_at,confirmed_at FROM waivers WHERE version IN (?,?) AND ${expirySQL} >= date('now','+8 hours') ORDER BY signed_at DESC,receipt LIMIT 51 OFFSET ?`).bind(agreement.version,'PV-2026-12-10-1',offset).all();
  const rows=results.slice(0,50).map(r=>'<tr><td>'+esc(r.participant)+'</td><td>'+dates(r.signed_at).signedDate+'</td><td>'+dates(r.signed_at).expiresOn+'</td><td>'+(r.confirmed_at?'Confirmed':'Awaiting first check-in')+'</td></tr>').join('');
  return respond(base+'<h2>Current waivers</h2>'+(rows?'<table><tr><th>Player</th><th>Signed</th><th>Valid through (PH)</th><th>Check-in</th></tr>'+rows+'</table>':'<p>No current waivers on this page.</p>')+(results.length>50?listButton(offset+50):''));
 }
 if(!q||q.length>254)return respond('Invalid search',400);
 if(f.get('confirm')==='yes')await env.WAIVERS.prepare('UPDATE waivers SET confirmed_at=COALESCE(confirmed_at,CURRENT_TIMESTAMP) WHERE receipt=? AND '+expirySQL+" >= date('now','+8 hours') AND version IN (?,?)").bind(q,agreement.version,'PV-2026-12-10-1').run();
 const {results}=await env.WAIVERS.prepare('SELECT participant,signer,version,signed_at,confirmed_at,receipt FROM waivers WHERE contact=? OR receipt=? ORDER BY signed_at DESC LIMIT 50').bind(q.includes('@')?q:q.replace(/[ ()-]/g,''),q).all();
 return respond(base+results.map(r=>'<p><b>'+esc(r.participant)+'</b> · Signed by '+esc(r.signer)+' · '+dates(r.signed_at).signedDate+' · Valid through '+dates(r.signed_at).expiresOn+' · '+(dates(r.signed_at).expiresOn<dates(new Date().toISOString()).signedDate||![agreement.version,'PV-2026-12-10-1'].includes(r.version)?'Renewal required':r.confirmed_at?'Confirmed':(q===r.receipt?'<form method="post"><input type="hidden" name="q" value="'+esc(q)+'"><button name="confirm" value="yes">I checked the signer’s identity and code in person</button></form>':'Ask for the signer’s code to confirm in person.'))+'</p>').join('')+(results.length?'':'<p>No waiver found.</p>'));
}
