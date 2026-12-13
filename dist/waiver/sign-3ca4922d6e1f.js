document.querySelector('#sign-date').textContent=new Intl.DateTimeFormat('en-PH',{dateStyle:'long',timeZone:'Asia/Manila'}).format(new Date());
const f=document.querySelector('#sign'), b=f.querySelector('button'), out=document.querySelector('#result');
const toggle=()=>{const minor=f.elements.role.value==='guardian';document.querySelector('#child').hidden=!minor;f.elements.child.disabled=!minor;f.elements.child.required=minor};
toggle();f.elements.role.onchange=toggle;b.disabled=false;
f.onsubmit=async e=>{e.preventDefault();b.disabled=true;out.textContent='Saving…';
try {
  const data = new FormData(f);
  const promotions = data.get('marketing') === 'on';
  const r = await fetch('/api/waiver', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({...Object.fromEntries(data), version: f.dataset.version})
  });
  if (!r.ok) throw Error(r.status === 409 ? 'The agreement has changed. Reload and review it before signing.' :
    r.status === 400 ? 'Check your name and enter a valid email address.' : 'Could not confirm your submission. Please ask staff for help.');
  const {receipt, renewed, emailStatus} = await r.json();
  if (!receipt) throw Error('No confirmation received. Please ask staff.');

  f.reset();
  f.querySelectorAll('input,select,button').forEach(x => x.disabled = true);

  const code = `Show staff this code on your first visit: ${receipt}.`;
  const status = renewed ? 'Waiver renewed.' : 'Waiver saved.';
  const sent = 'Your copy of the waiver has been sent.';
  const email = emailStatus === 'accepted'
    ? (promotions ? sent : sent + ' Check your inbox or spam folder.')
    : emailStatus === 'limited'
      ? 'The daily receipt limit has been reached; save this confirmation.'
      : 'Email receipt is unavailable right now; your waiver is saved.';

  const firstLine = promotions
    ? 'Thank you for subscribing with Pondview Pickleball Club. We look forward to seeing you on court!'
    : `${status} ${code}`;
  const secondLine = promotions ? `${code} ${email}` : email;
  out.replaceChildren(firstLine, document.createElement('br'), secondLine);
}
catch(err){out.textContent=err.message;b.disabled=false}};
