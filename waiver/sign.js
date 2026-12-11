document.querySelector('#sign-date').textContent=new Intl.DateTimeFormat('en-PH',{dateStyle:'long',timeZone:'Asia/Manila'}).format(new Date());
const f=document.querySelector('#sign'), b=f.querySelector('button'), out=document.querySelector('#result');
const toggle=()=>{const minor=f.elements.role.value==='guardian';document.querySelector('#child').hidden=!minor;f.elements.child.disabled=!minor;f.elements.child.required=minor};
toggle();f.elements.role.onchange=toggle;b.disabled=false;
f.onsubmit=async e=>{e.preventDefault();b.disabled=true;out.textContent='Saving…';
try{const r=await fetch('/api/waiver',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(f)),version:f.dataset.version})});
if(!r.ok)throw Error(r.status===409?'The agreement has changed. Reload and review it before signing.':r.status===400?'Check your name and enter a valid email or phone number.':'Could not confirm your submission. Please ask staff for help.');
const {receipt,signedDate,expiresOn,renewed}=await r.json();if(!receipt)throw Error('No confirmation received. Please ask staff.');
f.reset();f.querySelectorAll('input,select,button').forEach(x=>x.disabled=true);out.textContent=(renewed?'Waiver renewed.':'Waiver saved.')+' Show staff this code on your first visit: '+receipt+'. Signed: '+signedDate+'. Valid through: '+expiresOn+' (Philippines). Save a screenshot for your records.'}
catch(err){out.textContent=err.message;b.disabled=false}};
