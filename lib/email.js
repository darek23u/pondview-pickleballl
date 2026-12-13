export const marketingConsent = "I'd like to receive monthly offers, events and club news from Pondview Pickleball by email. I can unsubscribe at any time.";
export const sender = {name:'Pondview Pickleball',email:'support@pondviewpb.com'};
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brand = '<img src="https://pondviewpb.com/images/pondview-symbol.png" width="54" height="54" alt="" style="vertical-align:middle;border-radius:50%"><span style="color:#e5bf75;font-family:Georgia,serif;font-size:20px;letter-spacing:2px"> PONDVIEW PICKLEBALL</span>';
export function receiptEmail({participant,signer,role,email,receipt,signedDate,expiresOn,renewed,agreement,firstVisit=false}) {
  const greeting=esc(signer.split(' ')[0]);
  const row=(label,value)=>'<tr><td style="padding:6px 0;color:#cfd3c9">'+label+'</td><td align="right" style="padding:6px 0;color:#f8f5ea">'+esc(value)+'</td></tr>';
  const title=renewed?'Waiver renewed':'Waiver confirmed';
  const welcome=firstVisit&&!renewed;
  const headline=welcome?`Welcome to <em style="color:#e5bf75">Pondview, ${greeting}.</em>`:`You’re <em style="color:#e5bf75">all set, ${greeting}.</em>`;
  const greetingText=welcome?'Welcome to the Pondview community! We’re excited to have you join us. By pickleballers, for pickleballers, we’re here to make the game more accessible, one rally at a time.':'Thanks for signing your waiver.';
  const nextSteps=welcome?`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #363d33;margin-top:24px"><tr><td style="padding-top:20px"><h2 style="font:normal 26px Georgia,serif;color:#f8f5ea;margin:0 0 12px">Your first visit.</h2><p style="line-height:1.6;color:#cfd3c9">Find available court rentals, open play and lessons on Reclub. Bring suitable court shoes and show staff your confirmation code when you arrive.</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" bgcolor="#e2bd73" style="border-radius:7px"><a href="https://reclub.co/clubs/@pondview-pickleball" style="display:block;padding:14px;color:#121710;text-decoration:none;font-weight:bold">Schedule on Reclub →</a></td></tr></table><p style="color:#cfd3c9;font-size:14px;text-align:center"><a href="https://pondviewpb.com/facility/" style="color:#e5bf75">Facility &amp; FAQs</a> &nbsp;·&nbsp; <a href="https://pondviewpb.com/code-of-conduct/" style="color:#e5bf75">Court rules</a></p></td></tr></table>`:'';
  const subject=welcome?`Welcome to Pondview! Your waiver is confirmed — ${receipt}`:`Your Pondview ${title} — ${receipt}`;
  const textContent=`${welcome?greetingText+" ":""}${title}. Hello ${signer}, your check-in code is ${receipt}. Participant: ${participant}. Signed: ${signedDate}. Valid through: ${expiresOn} (Philippines). Show staff your code on your first visit. Keep this receipt for your records. Questions? support@pondviewpb.com.${welcome?" Schedule on Reclub: https://reclub.co/clubs/@pondview-pickleball.":""}`;
  const htmlContent=`<!doctype html><html><body style="margin:0;background:#e9e8e1;font:16px Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:20px 8px"><table role="presentation" width="100%" style="max-width:560px;background:#101410;color:#f8f5ea;border-radius:12px" cellspacing="0" cellpadding="0"><tr><td style="padding:22px;border-bottom:1px solid #363d33">${brand}</td></tr><tr><td style="padding:28px 22px"><p style="color:#e5bf75;font-size:12px;letter-spacing:2px;text-transform:uppercase">${title}</p><h1 style="font:normal 38px Georgia,serif;margin:12px 0">${headline}</h1><p style="line-height:1.6;color:#cfd3c9">${greetingText} Show this code to staff on your first visit to Pondview.</p><table role="presentation" width="100%" cellpadding="16" cellspacing="0" style="background:#232b20;border:1px solid #806b45;border-radius:10px"><tr><td align="center"><p style="font-size:12px;letter-spacing:2px;color:#e5bf75">YOUR CHECK-IN CODE</p><strong style="font-size:46px;letter-spacing:4px;color:#f6d490">${esc(receipt)}</strong><p style="color:#cfd3c9">Save this email for your records.</p></td></tr><tr><td style="border-top:1px dashed #806b45"><table width="100%" role="presentation">${row('Participant',participant)}${role==='guardian'?row('Signed by',signer):''}${row('Signed',signedDate)}${row('Valid through',expiresOn)}</table></td></tr></table><p style="color:#cfd3c9;line-height:1.5">You won’t need to sign again until your waiver expires. All dates follow Philippine time. Your signed agreement is attached.</p>${nextSteps}</td></tr><tr><td align="center" style="padding:20px;border-top:1px solid #363d33;font-size:13px;color:#b5b9ae">Questions? <a style="color:#e5bf75" href="mailto:support@pondviewpb.com">support@pondviewpb.com</a><p>© 2026 Pondview Pickleball - All rights reserved.</p></td></tr></table></td></tr></table></body></html>`;
  const snapshot=['PONDVIEW PICKLEBALL — WAIVER AND RELEASE OF LIABILITY',...Object.entries(agreement.terms).map(([k,v])=>k+' '+v),agreement.privacy,agreement.consent,'Participant: '+participant,'Signed electronically by: '+signer,'Role: '+role,'Email: '+email,'Signed (PH): '+signedDate,'Valid through: '+expiresOn,'Code: '+receipt,'Agreement version: '+agreement.version].join('\n\n');
  const content=btoa(Array.from(new TextEncoder().encode(snapshot),b=>String.fromCharCode(b)).join(''));
  return {sender,to:[{email}],replyTo:sender,subject,htmlContent,textContent,attachment:[{name:'Pondview-waiver-'+receipt+'.txt',content}],tags:[welcome?'welcome-waiver':'waiver-receipt']};
}
export async function brevo(env,path,body){
  const response=await fetch('https://api.brevo.com/v3/'+path,{method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
  return response.ok;
}
// Limit repeated automated sends to a single address independently of renewal.
async function reserve(db,email,kind){
  const day=new Date().toISOString().slice(0,10);
  await db.prepare('DELETE FROM email_dispatch WHERE day < ?').bind(day).run();
  const result=await db.prepare("INSERT INTO email_dispatch(email,day,kind) SELECT ?,?,? WHERE (SELECT coalesce(sum(attempts),0) FROM email_dispatch WHERE day=?) < 240 ON CONFLICT(email,day,kind) DO UPDATE SET attempts=attempts+1 WHERE attempts < ?").bind(email,day,kind,day,kind==='receipt'?8:1).run();
  return result.meta.changes===1;
}
export async function sendSigningEmails(env,record,optIn){
  let emailStatus='not_configured',marketingStatus=optIn?'not_configured':'not_requested';
  if(!env.BREVO_API_KEY)return {emailStatus,marketingStatus};
  try{
    if(await reserve(env.WAIVERS,record.email,'receipt')){
      emailStatus=await brevo(env,'smtp/email',receiptEmail(record))?'accepted':'failed';
      
    }else emailStatus='limited';
  }catch{emailStatus='failed'}
  const list=Number(env.BREVO_MARKETING_LIST_ID),template=Number(env.BREVO_DOI_TEMPLATE_ID);
  if(optIn&&Number.isSafeInteger(list)&&list>0&&Number.isSafeInteger(template)&&template>0){
    try{
      if(await reserve(env.WAIVERS,record.email,'marketing')){
        marketingStatus=await brevo(env,'contacts/doubleOptinConfirmation',{email:record.email,includeListIds:[list],templateId:template,redirectionUrl:'https://pondviewpb.com/',contactPixelTrackingConsent:false})?'confirmation_requested':'failed';
        
      }else marketingStatus='limited';
    }catch{marketingStatus='failed'}
  }
  return {emailStatus,marketingStatus};
}
