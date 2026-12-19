document.querySelector('#sign-date').textContent = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'long',
  timeZone: 'Asia/Manila',
}).format(new Date());
const f = document.querySelector('#sign'),
  b = f.querySelector('button'),
  out = document.querySelector('#result');
const toggle = () => {
  const minor = f.elements.role.value === 'guardian';
  document.querySelector('#child').hidden = !minor;
  f.elements.child.disabled = !minor;
  f.elements.child.required = minor;
};
toggle();
f.elements.role.onchange = toggle;
const guard = document.createElement('div');
guard.innerHTML =
  '<div hidden><input name="_honey" tabindex="-1" autocomplete="off"></div><div class="cf-turnstile" data-theme="dark" data-size="flexible" data-appearance="interaction-only" data-action="waiver"></div>';
guard.lastElementChild.dataset.sitekey = f.dataset.sitekey;
b.before(guard);
const loader = document.createElement('script');
loader.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
loader.onerror = () => {
  out.textContent = 'Verification could not load. Refresh or ask staff for help.';
};
document.head.append(loader);
b.disabled = false;
f.onsubmit = async (e) => {
  e.preventDefault();
  b.disabled = true;
  out.textContent = 'Saving…';
  try {
    const data = new FormData(f);
    if (!data.get('cf-turnstile-response')) {
      out.textContent =
        'Please wait for the security check, or complete it if prompted, then try again.';
      b.disabled = false;
      return;
    }
    const requested = data.get('marketing') === 'on';
    const r = await fetch('/api/waiver', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...Object.fromEntries(data), version: f.dataset.version }),
    });
    if (r.status === 403) throw Error('Verification expired or failed. Please verify again.');
    if (r.status === 429)
      throw Error('Too many submissions. Please wait ten minutes or ask staff for help.');
    if (!r.ok)
      throw Error(
        r.status === 409
          ? 'The agreement has changed. Reload and review it before signing.'
          : r.status === 400
            ? 'Use letters and normal name punctuation, and enter a valid email address.'
            : 'Could not confirm your submission. Please ask staff for help.',
      );
    const { receipt, renewed, emailStatus, marketingStatus } = await r.json();
    const promotions = requested && marketingStatus === 'subscribed';
    if (!receipt) throw Error('No confirmation received. Please ask staff.');

    f.reset();
    f.querySelectorAll('input,select,button').forEach((x) => (x.disabled = true));

    const code = `Show staff this code on your first visit: ${receipt}.`;
    const status = renewed ? 'Waiver renewed.' : 'Waiver saved.';
    const sent = 'Your copy of the waiver has been sent.';
    const email =
      emailStatus === 'accepted'
        ? promotions
          ? sent
          : sent + ' Check your inbox or spam folder.'
        : emailStatus === 'limited'
          ? 'The daily receipt limit has been reached; save this confirmation.'
          : 'Email receipt is unavailable right now; your waiver is saved.';

    const firstLine = promotions
      ? 'Thank you for subscribing with Pondview Pickleball Club. We look forward to seeing you on court!'
      : `${status} ${code}`;
    const secondLine = promotions ? `${code} ${email}` : email;
    out.replaceChildren(firstLine, document.createElement('br'), secondLine);
    if (requested && !promotions)
      out.append(document.createElement('br'), 'Your subscription could not be confirmed.');
  } catch (err) {
    out.textContent = err.message;
    b.disabled = false;
    window.turnstile?.reset();
  }
};
