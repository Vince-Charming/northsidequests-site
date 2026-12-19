// Site-wide settings for NorthSideQuests.
export const site = {
  name: 'NorthSideQuests',
  url: 'https://northsidequests.com',
  description: 'Cincinnati web design for small businesses, nonprofits and neighbors: a fast website you own, monthly upkeep and a security checkup. Based in Northside.',
  place: 'Northside, Cincinnati',
  // Public Turnstile site key for the contact form (spam check). It is tied to the hostnames listed in the
  // Cloudflare Turnstile widget (northsidequests.com, www, and the pages.dev address). Its secret key lives only
  // in Cloudflare as TURNSTILE_SECRET, never in this file.
  turnstileSiteKey: '0x4AAAAAAGWn13dAB-_UTOHE',
  links: {
    poolsideconvo: 'https://www.poolsideconvo.com',
    commonwild: 'https://commonwildcincy.org',
  },
};
