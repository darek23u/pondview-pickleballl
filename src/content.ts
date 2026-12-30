// Daily hours and prices shown on Play and in the facility FAQ.
export const courtHours = 'Monday–Sunday · 6 AM–11 PM';
export const courtRates = {
  rentals: {
    text: 'Rates per court',
    rows: [
      ['6 AM–12 noon', '₱300'],
      ['12 noon–11 PM', '₱500 / hr'],
    ],
    promo: '3-hour promo: ₱1,200 between noon and 11 PM.',
  },
  openPlay: {
    text: 'Per person, per session',
    rows: [
      ['6 AM–9 AM', '₱100'],
      ['9 AM–12 noon', '₱100'],
      ['12 noon–3 PM', '₱120'],
      ['3 PM–6 PM', '₱120'],
      ['6 PM–11 PM', '₱190'],
    ],
  },
  coaching: {
    text: 'Hourly rates are for the whole group, up to 4 students.',
    rows: [
      ['Private (1-on-1)', '₱1,000 / hr'],
      ['2 students', '₱500 / hr'],
      ['3 students', '₱850 / hr'],
      ['4 students', '₱1,000 / hr'],
    ],
    detail: 'Coach Byron is RPO Pickleball Level 1 Certified.',
  },
} as const;

// Each row: heading, text, optional link to the skill matrix.
export const rules: [string, string, boolean?][] = [
  [
    'Safety First',
    'Safety is our first priority. Stop playing when an unsafe situation arises, such as a stray ball or a player getting injured. Warn adjacent courts if you hit a ball onto their court, and alert a staff when someone needs help.',
  ],
  [
    'Basic Manners',
    'Treat all players, officials, volunteers, staff, and spectators with courtesy and respect.',
  ],
  [
    'Dress for safe play',
    'Wear safe and proper attire, including shirts and non-marking shoes made for court sports. Proper eye protection is strongly recommended.',
  ],
  [
    'Be honest about health',
    'Tell Coach Byron or a staff member privately about any health condition or injury that could affect your safety on court. Sit out or stop playing if you feel unwell.',
  ],
  [
    'Look after your guests',
    'Accept responsibility for your guests and family members in attendance.',
  ],
  ['Keep the court clear', 'Keep the court and surrounding play area clean and free of debris.'],
  ['Leave shared spaces clean', 'Clean up after yourself and your guests in café or social areas.'],
  [
    'Play with a clear head',
    'Do not play if your movement or judgment is impaired by alcohol or other drugs.',
  ],
  [
    'Choose the right level',
    'When registering for leagues and tournaments, sign up for the appropriate level according to USA Pickleball standards. Pondview Pickleball reserves the right to move players to the proper competitive level of play.',
    true,
  ],
  [
    'Practice good sportsmanship',
    'Never direct any form of negativity or abuse at others. Always strive to make fair line calls. If in doubt, you must call the ball in.',
  ],
  [
    'Encourage every player',
    'Don’t belittle players of lesser ability. Avoid hitting excessively to a weaker player.',
  ],
  [
    'Wait before entering',
    'Never go onto a court while a point is in progress if you are not part of the game.',
  ],
];
export const faq: [string, string, boolean?][] = [
  ['What are your opening hours?', courtHours],
  [
    'I’m new to pickleball. Can I learn at Pondview?',
    'Beginners are welcome! Coach Byron is RPO Pickleball Level 1 Certified. Check Reclub for posted sessions, or contact us about learning the basics.',
  ],
  [
    'Are showers and bathrooms available?',
    'Yes. At Pondview, shower and bathroom facilities are available on site, along with covered courts.',
  ],
  [
    'How do I schedule court time?',
    'Reclub is our main court scheduler. Check our club page for current sessions and booking details.',
  ],
  [
    'How do I find my skill level?',
    'Use the USA Pickleball Player Skill Level Matrix as a guide when choosing a session. If you are unsure, ask Coach Byron for help finding a suitable level.',
    true,
  ],
  [
    'Are lockers available?',
    'Public lockers are available on site. Let us know if you need somewhere to store your belongings. You don’t have to worry about your luggage while you’re here.',
  ],
  [
    'Is equipment provided or available to rent?',
    'We have training equipment on site. Contact us for current paddle availability and what is included with your session.',
  ],
];
