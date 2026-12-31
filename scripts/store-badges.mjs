// The official store download badges, one row per app. Artwork: public/media/badges/ (unchanged files from Apple, Google and Microsoft).
// Store rules: never redraw, recolour, tilt or crop a badge, keep clear space around it, App Store first, and show the
// trademark line once on every page that carries badges. A badge is only shown for a store page that is public (src/apps.js).
import { STORE_LINKS } from '../src/apps.js';

const BADGE = {
  apple: ['App Store', 'Download on the App Store', '/media/badges/app-store.svg', 135, 40],
  google: ['Google Play', 'Get it on Google Play', '/media/badges/google-play.svg', 135, 40],
  microsoft: ['Microsoft Store', 'Get it from Microsoft', '/media/badges/microsoft.svg', 111, 40],
};
export const storeName = key => BADGE[key][0];
export const storeLink = (slug, key) => (STORE_LINKS[slug] || {})[key] || '';
export const storeLinks = slug => Object.values(STORE_LINKS[slug] || {});

// Google Play and Microsoft report where a visit came from when the link says so; Apple needs an account token, so its link stays plain.
const tracked = (key, url) => key === 'google' ? `${url}&referrer=utm_source%3Dgrittech.io` : key === 'microsoft' ? `${url}?cid=grittech` : url;

export function badge(slug, key, app) {
  const [, alt, src, w, h] = BADGE[key];
  return `<a href="${tracked(key, storeLink(slug, key)).replace(/&/g, '&amp;')}" class="sb-badge" target="_blank" rel="noopener" aria-label="${alt}: ${app}"><img src="${src}" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async" /></a>`;
}
export const badges = (slug, app, cls = '') => `<div class="sb-row${cls ? ` ${cls}` : ''}">${Object.keys(BADGE).filter(k => storeLink(slug, k)).map(k => badge(slug, k, app)).join('')}</div>`;

export const badgeCredit = `<p class="sb-credit">Apple, the Apple logo and App Store are trademarks of Apple Inc., registered in the U.S. and other countries. Google Play and the Google Play logo are trademarks of Google LLC. Microsoft, Windows and the Microsoft Store badge are trademarks of the Microsoft group of companies.</p>`;
