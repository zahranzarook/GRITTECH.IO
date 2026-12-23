// One responsive picture for the generated pages: the -800.webp copy for phones, the full file for wide screens,
// fixed width/height so nothing jumps while it loads, and lazy loading unless it is the first thing on screen.
// Every image passed here must have a <name>-800.webp copy next to it.
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function pic(src, alt, { w, h, eager = false, cls = '', sizes = '(min-width: 768px) 50vw, 100vw' }) {
  const small = src.replace(/\.webp$/i, '-800.webp');
  return `<img src="${src}" srcset="${small} 800w, ${src} ${w}w" sizes="${sizes}" width="${w}" height="${h}" alt="${attr(alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"${eager ? ' fetchpriority="high"' : ''} class="${cls}" />`;
}

// The cover picture of each service (slide 1 of its slideshow), with words that say what the picture shows.
export const SERVICE_PIC = {
  websites: ['/media/websites-1.webp', 'A business website shown on a laptop and a phone'],
  'mobile-apps': ['/media/mobile-apps-1.webp', 'Three phones showing a booking app: treatments, a time picker and a calendar'],
  'game-development': ['/media/games/village-life/race.webp', 'Friends racing bicycles through a village in our game Village Life'],
  'ai-automation': ['/media/ai-automation-1.webp', 'A phone where an AI assistant books an appointment in chat, next to a week calendar'],
  'ads-video': ['/media/ads-video-1.webp', 'An AI-made ad for a perfume: the bottle on a plinth and the same ad on a phone'],
};
