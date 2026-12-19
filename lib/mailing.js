// Brevo list IDs. Never store API keys here.
const monthlyOffers = 5;
export const openingList = 6;
const openingCutoff = Date.parse('2026-12-20T23:00:00+08:00');
export const marketingList = (env) => Number(env.BREVO_MARKETING_LIST_ID || monthlyOffers);
export const eligibleForOpening = (list, now) => list === monthlyOffers && now < openingCutoff;
