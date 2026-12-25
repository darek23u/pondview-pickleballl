import { useEffect } from 'react';
import { ShowerHead, Toilet, CircleDot, ArrowUpRight } from 'lucide-react';
import { Header, Footer, Photo, Palms, Awning, ScheduleButton } from './UI';
import { InformationPage } from './Pages';
import { titles as pageTitles } from '../lib/site.js';
const titles: Record<string, string> = pageTitles;

// December 18 through 30 every year, Philippine time (UTC+8).
function isChristmasSeason(now = Date.now()) {
  const local = new Date(now + 8 * 60 * 60 * 1000);
  const day = local.getUTCDate();
  return local.getUTCMonth() === 11 && day >= 18 && day <= 30;
}

function ChristmasBall() {
  return (
    <svg aria-hidden="true" viewBox="0 0 90 92" className="christmas-ball">
      <g stroke="#102d24" strokeWidth="3" strokeLinejoin="round">
        <circle cx="45" cy="55" r="31" fill="#efaa29" />
        <circle cx="45" cy="52" r="29" fill="#ffda54" stroke="none" />
        <path d="M17 37Q26 -4 54 8Q69 13 77 33L61 26L64 39Z" fill="#ed4942" />
        <circle cx="78" cy="32" r="9" fill="#fff8de" />
        <rect x="10" y="28" width="59" height="14" rx="7" fill="#fff8de" transform="rotate(-10 40 35)" />
        <path d="M38 62Q45 72 53 61" fill="none" strokeLinecap="round" />
      </g>
      <g fill="#423321">
        <ellipse cx="32" cy="55" rx="3.4" ry="5" />
        <ellipse cx="57" cy="53" rx="3.4" ry="5" />
      </g>
      <g fill="#ad711b">
        <ellipse cx="20" cy="54" rx="2" ry="5" />
        <ellipse cx="68" cy="46" rx="2" ry="5" transform="rotate(-20 68 46)" />
        <ellipse cx="33" cy="74" rx="5" ry="3" transform="rotate(25 33 74)" />
        <ellipse cx="58" cy="72" rx="5" ry="3" transform="rotate(-25 58 72)" />
      </g>
      <path fill="#ff8970" d="M24 63a5 3 0 1 0 10 0a5 3 0 1 0-10 0M56 61a5 3 0 1 0 10 0a5 3 0 1 0-10 0" />
      <path fill="#ffdc77" d="M8 7l2 7 6 2-6 2-2 7-2-7-6-2 6-2zM80 61l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" />
    </svg>
  );
}

function ChristmasBanner() {
  if (!isChristmasSeason()) return null;
  return (
    <aside className="christmas-banner">
      <ChristmasBall />
      <strong>Merry <span>Christmas!</span></strong>
      <ChristmasBall />
    </aside>
  );
}

function Home() {
  return (
    <>
      <ChristmasBanner />
      <section className="hero">
        <div className="hero-photo">
          <Photo
            src="/images/pondside-terrace.webp"
            alt="Shaded courtside table surrounded by flowers overlooking the pond at Pondview"
            fetchPriority="high"
          />
        </div>
        <div className="hero-shade" />
        <div className="hero-copy wrap">
          <p className="eyebrow">
            <span />
            IBA, ZAMBALES · PHILIPPINES
          </p>
          <h1>
            Rally.
            <br />
            Recharge.
            <br />
            <em>Repeat.</em>
          </h1>
          <p className="hero-description">Find your rhythm at Pondview.</p>
          <div className="actions">
            <ScheduleButton />
          </div>
        </div>
      </section>
      <div className="amenity-strip">
        <span>
          <ShowerHead />
          On-site showers
        </span>
        <span>
          <Toilet />
          Bathroom facilities
        </span>
        <span>
          <Awning />
          Covered Courts
        </span>
        <span>
          <CircleDot />
          Training equipment
        </span>
      </div>
      <section className="home-discover wrap">
        <p className="eyebrow">MAKE YOURSELF AT HOME</p>
        <div className="discover-grid">
          {[
            {
              href: '/play/',
              title: 'Find your game',
              copy: 'Court rentals, open play, and lessons.',
            },
            { href: '/coach/', title: 'Meet the Coach', copy: 'Get to know Coach Byron.' },
            {
              href: '/facility/',
              title: 'Explore the facility',
              copy: 'Court comforts and answers before your visit.',
            },
          ].map((x) => (
            <a className="discover-card" key={x.href} href={x.href}>
              <h2>{x.title}</h2>
              <p>{x.copy}</p>
              <ArrowUpRight aria-hidden="true" />
            </a>
          ))}
        </div>
      </section>
      <section className="home-story wrap" id="our-story" aria-labelledby="story-title">
        <figure className="story-photo">
          <Photo
            src="/images/our-story.jpg"
            width={2048}
            height={1536}
            alt="Five people posing between the nets at Pondview Pickleball"
            loading="lazy"
          />
        </figure>
        <div>
          <p className="eyebrow">OUR STORY</p>
          <h2 id="story-title">
            By Pickleballers.
            <br />
            <em>For Pickleballers.</em>
          </h2>
          <p>
            Pondview began with a simple idea: share the game we love and make pickleball more
            accessible in the Philippines.
          </p>
          <p>
            Here in Iba, Zambales, we’re building a welcoming place to learn, find a game, and make
            new friends. Whether it’s your first rally or your hundredth, there’s room for you on
            our court.
          </p>
          <a className="text-link" href="/about/">
            Read our story
          </a>
        </div>
      </section>
      <figure className="home-banner wrap">
        <Photo
          src="/images/home-courtside.webp"
          width={1989}
          height={790}
          alt="Blue pickleball court with shaded seating and palm trees beyond the net at Pondview"
          loading="lazy"
        />
      </figure>
    </>
  );
}
export default function App() {
  const page = window.location.pathname.replace(/\/$/, '');
  useEffect(() => {
    document.title = page
      ? `${titles[page] ?? 'Page not found'} | Pondview Pickleball`
      : 'Pondview Pickleball | Iba, Zambales';
    if (!page && window.location.hash) {
      const paths: Record<string, string> = {
        '#play': '/play/',
        '#rates': '/play/',
        '#schedule': '/play/',
        '#coaching': '/coach/',
        '#facility': '/facility/',
        '#visit': '/contact/',
      };
      const to = paths[window.location.hash];
      if (to) window.location.replace(to);
    }
  }, [page]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header page={page} />
      <main id="main" className={page ? 'page-main' : 'home-main'}>
        <Palms />
        {page ? <InformationPage page={page} /> : <Home />}
      </main>
      <Footer />
    </>
  );
}
