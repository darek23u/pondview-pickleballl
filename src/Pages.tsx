/// <reference types="vite/client" />
import { rules, faq, courtHours, courtRates } from './content';
import {
  RECLUB,
  FACEBOOK,
  CONTACT_EMAIL,
  SUPPORT_EMAIL,
  reasons,
  COURT_MAP,
  COURT_EMBED,
  SKILL_MATRIX,
} from '../lib/site.js';
import { useEffect, useState, type FormEvent } from 'react';
import { Award, ShowerHead, Toilet, CircleDot, MapPin } from 'lucide-react';
import { ExternalLink, Photo, Awning, ScheduleButton } from './UI';

function Play() {
  return (
    <>
      <p className="eyebrow">MAKE TIME FOR THE GAME</p>
      <h1>
        Your kind
        <br />
        <em>of play.</em>
      </h1>
      <p className="page-intro">
        <span className="court-hours">{courtHours}</span>
      </p>
      <div className="play-grid">
        {[
          {
            title: 'Court rentals',
            ...courtRates.rentals,
          },
          {
            title: 'Open play',
            ...courtRates.openPlay,
            detail: 'Check Reclub for posted sessions and player limits.',
          },
          {
            title: 'Lessons and coaching',
            ...courtRates.coaching,
          },
        ].map((x) => (
          <article className="play-card" key={x.title}>
            <h2>{x.title}</h2>
            <p>{x.text}</p>
            {'rows' in x && (
              <dl className="court-prices">
                {x.rows.map(([label, price]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{price}</dd>
                  </div>
                ))}
              </dl>
            )}
            {'promo' in x && <p className="court-promo">{x.promo}</p>}
            <div className="card-bottom">
              {'detail' in x && <small>{x.detail}</small>}
              {x.title === 'Lessons and coaching' ? (
                <a className="text-link" href="/coach/">
                  Meet the Coach
                </a>
              ) : (
                <ExternalLink className="text-link" href={RECLUB}>
                  View on Reclub
                </ExternalLink>
              )}
            </div>
          </article>
        ))}
      </div>
      <div className="booking-note">
        <div>
          <h2>Ready for your next game?</h2>
          <p>Reclub is our main court scheduler.</p>
        </div>
        <ScheduleButton />
      </div>
      <figure className="class-photo">
        <Photo
          src="/images/play-overview.webp"
          width={1736}
          height={1038}
          alt="Front view of Pondview’s two blue pickleball courts under the arched canopy"
          loading="lazy"
        />
      </figure>
    </>
  );
}
function Coach() {
  return (
    <>
      <p className="eyebrow">MEET THE COACH</p>
      <h1>
        Coach <em>Byron.</em>
      </h1>
      <div className="coach-page-grid">
        <figure>
          <Photo
            src="/images/byron-training.png"
            width={1364}
            height={1365}
            alt="Coach Byron in a white shirt and blue cap, holding a paddle and ball at RPO training"
          />
        </figure>
        <div className="coach-bio">
          <p className="coach-achievement">
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx={12} cy={8} r={6} />
              <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
            </svg>
            <span>UAAP Table Tennis Silver Medalist</span>
          </p>
          <p className="page-intro">
            Byron brings a lifelong table tennis background to professional pickleball.
          </p>

          <div className="certification">
            <Award size={76} />
            <div>
              <strong>RPO Pickleball</strong>
              <span>Level 1 Certified</span>
            </div>
          </div>
          <p className="coach-cpr">CPR certification is coming soon.</p>
          <p>
            Byron John Abuiza started playing table tennis in elementary school, and continued
            competing through college, where he earned a UAAP silver medal. Today, he brings that
            competitive foundation to pickleball coaching. DUPR Rating 4.1
          </p>
          <p>
            At Pondview, Byron pairs his experience in timing, spin, and quick reactions with his
            RPO Pickleball Level 1 certification to help players build a strong foundation.
          </p>
          <p>Start with the fundamentals and build your confidence, one rally at a time.</p>
          <ExternalLink className="text-link" href="/images/byron-certificate.jpg">
            View certificate <span className="sr-only">(opens in a new tab)</span>
          </ExternalLink>
          <div className="actions">
            <ScheduleButton />
          </div>
        </div>
      </div>
      <figure className="coach-training-full wrap">
        <Photo
          src="/images/class.jpg"
          width={2047}
          height={1143}
          alt="Coach Byron's RPO training class with participants and instructors"
          loading="lazy"
        />
      </figure>
    </>
  );
}
function Facility() {
  return (
    <>
      <p className="eyebrow">BEYOND THE BASELINE</p>
      <h1>
        Room to play.
        <br />
        <em>Room to recharge.</em>
      </h1>
      <div className="facility-grid">
        <figure className="equipment-photo">
          <Photo
            src="/images/play-courts.webp"
            alt="Courtside view of Pondview’s blue courts and nets beneath the arched canopy"
          />
        </figure>
        <div className="amenities">
          {[
            {
              icon: Awning,
              title: 'Covered Courts',
              text: 'Enjoy your game on our covered courts.',
            },
            { icon: ShowerHead, title: 'On-site showers', text: 'Refresh after your session.' },
            {
              icon: Toilet,
              title: 'Bathroom facilities',
              text: 'On-site bathrooms for your visit.',
            },
            {
              icon: CircleDot,
              title: 'Training equipment',
              text: 'Practice balls, a dink board, targets, and more. Ask our team about equipment use.',
            },
          ].map((x) => (
            <div className="amenity" key={x.title}>
              <x.icon />
              <div>
                <h2>{x.title}</h2>
                <p>{x.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <section className="facility-faq" id="faq">
        <p className="eyebrow">BEFORE YOU VISIT</p>
        <h2>A few helpful details.</h2>
        <div className="faq-items">
          {faq.map(([q, a, showMatrix]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
              {showMatrix && (
                <ExternalLink className="text-link" href={SKILL_MATRIX}>
                  View player skill level matrix (PDF)
                </ExternalLink>
              )}
            </details>
          ))}
        </div>
      </section>
      <section className="area-map">
        <div>
          <p className="eyebrow">FIND US IN ZAMBALES</p>
          <h2>Pondview Pickleball</h2>
          <p>
            9XC4+G7V
            <br />
            Iba, Zambales, Philippines
          </p>
          <ExternalLink className="text-link" href={COURT_MAP}>
            <MapPin size={18} />
            Get directions
          </ExternalLink>
        </div>
        <iframe
          title="Pondview Pickleball Court location in Iba, Zambales"
          src={COURT_EMBED}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </section>
    </>
  );
}
function Contact() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.onerror = () =>
      setError('Verification could not load. Please refresh or email us directly.');
    document.head.append(script);
    return () => script.remove();
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!data.get('cf-turnstile-response'))
      return setError(
        'Please wait for the security check, or complete it if prompted, then try again.',
      );
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      if (response.ok) {
        window.location.assign('/thank-you/');
        return;
      }
      setError(
        response.status === 429
          ? 'Too many inquiries. Try again in ten minutes.'
          : response.status === 403
            ? 'Verification failed. Please verify again.'
            : response.status === 400
              ? 'Please check your contact details.'
              : 'Could not send your inquiry. Please email us directly.',
      );
    } catch {
      setError('Could not confirm delivery. Please check your connection.');
    }
    setBusy(false);
    (window as Window & { turnstile?: { reset: () => void } }).turnstile?.reset();
  }
  return (
    <>
      <p className="eyebrow">LET’S CONNECT</p>
      <h1>
        Contact <em>Us.</em>
      </h1>
      <p className="page-intro">
        A question, an idea, or a way to grow the game together? We’d love to hear from you.
      </p>
      <div className="contact-grid">
        <form method="post" action="/api/contact" onSubmit={submit}>
          <label className="form-trap" aria-hidden="true">
            Leave this field empty
            <input type="text" name="_honey" tabIndex={-1} autoComplete="off" />
          </label>
          <label>
            Your name{' '}
            <span className="required-mark" aria-hidden="true">
              *
            </span>
            <input name="name" autoComplete="name" required maxLength={120} />
          </label>
          <label>
            Your email{' '}
            <span className="required-mark" aria-hidden="true">
              *
            </span>
            <input name="email" type="email" autoComplete="email" required maxLength={254} />
          </label>
          <label>
            Reason for Contacting?{' '}
            <span className="required-mark" aria-hidden="true">
              *
            </span>
            <select name="reason" required defaultValue="">
              <option value="" disabled>
                Select a reason
              </option>
              {reasons.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Tell us more{' '}
            <span className="required-mark" aria-hidden="true">
              *
            </span>
            <textarea name="message" rows={6} required maxLength={5000} />
          </label>
          <div
            className="cf-turnstile"
            data-sitekey={import.meta.env.VITE_TURNSTILE_SITE_KEY.trim()}
            data-theme="dark"
            data-size="flexible"
            data-appearance="interaction-only"
            data-action="contact"
          />
          {error && <p role="alert">{error}</p>}
          <button className="button" disabled={busy} type="submit">
            {busy ? 'Sending…' : 'Submit'}
          </button>
        </form>
        <aside>
          <h2>
            See you
            <br />
            <em>at Pondview.</em>
          </h2>
          <p>Iba, Zambales, Philippines</p>
          <p>
            <a className="text-link" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </p>
          <ExternalLink className="text-link" href={FACEBOOK}>
            Contact us on Facebook
          </ExternalLink>
          <h3>Ready to play?</h3>
          <ScheduleButton className="button outline" />
        </aside>
      </div>
    </>
  );
}
function Waiver() {
  return <a href="/waiver/">Open the participation agreement</a>;
}
function About() {
  return (
    <>
      <p className="eyebrow">OUR STORY</p>
      <h1>
        By Pickleballers.
        <br />
        <em>For Pickleballers.</em>
      </h1>
      <div className="story-page-grid">
        <figure className="story-photo">
          <Photo
            src="/images/our-story.jpg"
            width={2048}
            height={1536}
            alt="Five people posing between the nets at Pondview Pickleball"
          />
        </figure>
        <div className="story">
          <p className="page-intro">
            We believe a great game starts with a place where people feel welcome.
          </p>
          <p>
            Pondview Pickleball grew from a simple desire: to share the game we love and make it
            easier for more people in the Philippines to pick up a paddle.
          </p>
          <p>
            Here in Iba, Zambales, our goal is to create a welcoming space for first-time players,
            regular doubles partners, and everyone in between. We want learning the basics to feel
            approachable, finding a game to feel simple, and time on court to bring people together.
          </p>
          <p>
            With RPO Pickleball Level 1 Certified coaching, every introduction to the game is a
            chance to build confidence, friendships, and a community that keeps coming back for
            another rally.
          </p>
          <p>
            Making pickleball more accessible is an ongoing ambition. We’re starting with our court,
            our community, and the belief that there’s always room for one more player.
          </p>
          <ScheduleButton />
        </div>
      </div>
    </>
  );
}
function Privacy() {
  return (
    <>
      <p className="eyebrow">YOUR INFORMATION MATTERS</p>
      <h1>
        Privacy <em>Policy.</em>
      </h1>
      <p className="page-intro">
        Pondview Pickleball, Iba, Zambales, Philippines, respects your privacy. This notice explains
        how we handle personal information when you use our website, contact us, or participate in
        activities at Pondview.
      </p>
      <div className="conduct-list">
        <section>
          <h2>Information we collect</h2>
          <p>
            When you sign a waiver, we collect your name, email address, whether you are signing for
            yourself or as a parent or legal guardian, the child's name if applicable, your
            electronic signature, the accepted agreement, signing date and time, confirmation code,
            and check-in status. When you contact us, we collect your name, email address, reason
            for contacting us and message. Our security services may process technical information
            such as your IP address and browser or device information.
          </p>
        </section>
        <section>
          <h2>How we use your information</h2>
          <p>
            We use your information to administer participation, verify signed agreements, send
            waiver receipts, respond to inquiries, protect our website against abuse, and maintain
            records related to the safety and operation of Pondview. These purposes are based on
            providing requested services, our legitimate operational and security interests,
            applicable legal obligations, and consent where required. We request separate, optional
            consent for promotional emails, and you may unsubscribe at any time.
          </p>
        </section>
        <section>
          <h2>Cookies and website services</h2>
          <p>
            Cloudflare hosts and protects our website, including security checks through Turnstile.
            These services may use essential cookies and similar technologies to prevent automated
            abuse. Our embedded Google Maps may process information and use cookies according to{' '}
            <ExternalLink className="text-link" href="https://policies.google.com/privacy">
              Google’s privacy policy
            </ExternalLink>
            . You can manage cookies through your browser settings; blocking necessary cookies may
            affect some features. We do not use Google Analytics or Meta Pixel on this website.
          </p>
        </section>
        <section>
          <h2>Sharing your information</h2>
          <p>
            Authorized Pondview staff access waiver and inquiry records as needed. Cloudflare
            provides hosting, security and data storage, and Brevo delivers our waiver receipts,
            inquiries and subscribed emails. Service providers may process information outside the
            Philippines. We may disclose information where required by law or to establish, exercise
            or defend legal claims. Scheduling through Reclub and visits to external social media
            websites are subject to their respective privacy policies.
          </p>
          <p>
            Learn more:{' '}
            <ExternalLink className="text-link" href="https://www.cloudflare.com/privacypolicy/">
              Cloudflare
            </ExternalLink>{' '}
            ·{' '}
            <ExternalLink className="text-link" href="https://www.brevo.com/legal/privacypolicy/">
              Brevo
            </ExternalLink>
            .
          </p>
        </section>
        <section>
          <h2>Retention and security</h2>
          <p>
            Waivers are valid for six months, but signed agreements and renewal history may remain
            on record after expiry for verification, recordkeeping and related claims. Inquiries and
            subscription information are retained as needed for correspondence, communication
            preferences and applicable legal obligations. Technical abuse-prevention records are
            used for short-term security purposes. We use access controls and security measures to
            protect personal information. You may contact us to inquire about retention or request
            deletion of information that is no longer needed.
          </p>
        </section>
        <section>
          <h2>Your privacy rights</h2>
          <p>
            Under the Philippine Data Privacy Act of 2012 (Republic Act No. 10173), you have the
            right to be informed, request access to or correction of your personal information,
            object to processing, withdraw consent where applicable, and request erasure, blocking
            or data portability subject to legal requirements. You may also lodge a complaint with
            the{' '}
            <ExternalLink className="text-link" href="https://privacy.gov.ph/">
              National Privacy Commission
            </ExternalLink>
            .
          </p>
        </section>
        <section>
          <h2>Contact us</h2>
          <p>
            For privacy questions or to exercise your rights, email{' '}
            <a className="text-link" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
            . If this notice changes, we will update this page.
          </p>
          <p>Last updated: December 17, 2026.</p>
        </section>
      </div>
    </>
  );
}
function Conduct() {
  return (
    <>
      <p className="eyebrow">A GREAT GAME STARTS WITH RESPECT</p>
      <h1>
        Code of <em>Conduct.</em>
      </h1>
      <p className="page-intro">
        Help us keep Pondview safe, welcoming, and enjoyable for every player and guest.
      </p>
      <div className="conduct-list">
        {rules.map(([heading, text, showMatrix], i) => (
          <section key={heading} className={i === 0 ? 'safety-priority' : ''}>
            <h2>{heading}</h2>
            <p>{text}</p>
            {showMatrix && (
              <ExternalLink className="text-link" href={SKILL_MATRIX}>
                USA Pickleball player skill level matrix (PDF)
              </ExternalLink>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
export function InformationPage({ page }: { page: string }) {
  return (
    <div className="wrap information-page">
      {page === '/play' ? (
        <Play />
      ) : page === '/coach' ? (
        <Coach />
      ) : page === '/facility' ? (
        <Facility />
      ) : page === '/about' ? (
        <About />
      ) : page === '/contact' ? (
        <Contact />
      ) : page === '/privacy' ? (
        <Privacy />
      ) : page === '/code-of-conduct' ? (
        <Conduct />
      ) : page === '/waiver' ? (
        <Waiver />
      ) : page === '/thank-you' ? (
        <>
          <p className="eyebrow">THANK YOU FOR GETTING IN TOUCH</p>
          <h1>
            See you <em>courtside.</em>
          </h1>
          <p className="page-intro">
            Thanks for your inquiry. If you need to follow up, email {CONTACT_EMAIL}.
          </p>
          <a className="button" href="/">
            Return to Pondview
          </a>
        </>
      ) : (
        <>
          <h1>Page not found.</h1>
          <a className="button" href="/">
            Return to Pondview
          </a>
        </>
      )}
    </div>
  );
}
