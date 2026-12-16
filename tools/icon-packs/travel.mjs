// GRIT Animated Icons — Travel pack (25 icons). Original designs on a 24×24 grid, 1.75 stroke.
// `body` is the inner SVG markup. Parts with class "m" move together, parts with class "d" draw on.
export const pack = {
  id: 'icons-travel',
  title: 'Travel Animated Icons',
  count: 25,
};

export const icons = [
  { name: 'airplane', label: 'Airplane', motion: 'fly', body: `
<path class="m" d="M3 13l8-1 4-7h2l-2 7 5 0 2-2h2l-2 4 2 4h-2l-2-2-5 0 2 7h-2l-4-7-8-1z"/>` },
  { name: 'globe', label: 'Globe', motion: 'spin', body: `
<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>` },
  { name: 'suitcase', label: 'Suitcase', motion: 'bob', body: `
<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>` },
  { name: 'passport', label: 'Passport', motion: 'tick', body: `
<rect x="5" y="3" width="14" height="18" rx="2"/><circle class="m" cx="12" cy="10" r="3"/><path d="M9 17h6"/>` },
  { name: 'boarding-pass', label: 'Boarding pass', motion: 'draw', body: `
<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z"/><path class="d" d="M14 6v12"/><path class="d" d="M6 10h5M6 14h5"/>` },
  { name: 'map-pin', label: 'Destination pin', motion: 'bounce', body: `
<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>` },
  { name: 'compass', label: 'Compass', motion: 'swing', body: `
<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>` },
  { name: 'hotel-bed', label: 'Hotel bed', motion: 'bob', body: `
<path d="M3 18V7M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-6v6"/><circle cx="7" cy="11" r="1.5"/>` },
  { name: 'luggage-tag', label: 'Luggage tag', motion: 'sway', body: `
<path d="M4 8l6-5h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-8z" transform="translate(-2 0)"/><circle cx="16" cy="8" r="1.5"/>` },
  { name: 'train', label: 'Train', motion: 'bob', body: `
<rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 11h14M8 19l-2 2M16 19l2 2"/><circle class="m" cx="9" cy="14" r="1"/><circle class="m" cx="15" cy="14" r="1"/>` },
  { name: 'car', label: 'Car', motion: 'bounce', body: `
<path d="M4 15l2-6h12l2 6v3H4z"/><circle cx="8" cy="18" r="2"/><circle cx="16" cy="18" r="2"/>` },
  { name: 'ship', label: 'Cruise ship', motion: 'wave', body: `
<path class="m" d="M3 14h18l-2 6H5z"/><path d="M6 14V9h12v5M9 9V6h6v3"/><path d="M2 21c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/>` },
  { name: 'tent', label: 'Camping tent', motion: 'draw', body: `
<path class="d" d="M2 20L12 4l10 16z"/><path class="d" d="M12 20l-3-8 3-4 3 4-3 8"/>` },
  { name: 'mountain', label: 'Mountain trek', motion: 'draw', body: `
<path class="d" d="M2 20l6-10 4 6 3-4 7 8z"/><path class="d" d="M8 10l2-3 2 3"/>` },
  { name: 'beach-umbrella', label: 'Beach umbrella', motion: 'sway', body: `
<path d="M3 11a9 9 0 0 1 18 0z"/><path d="M12 11v9M9 20h6"/>` },
  { name: 'sun-lounger', label: 'Sun and sea', motion: 'pulse', body: `
<circle class="m" cx="8" cy="8" r="3"/><path d="M2 17c2-1 4-1 6 0s4 1 6 0 4-1 6 0"/><path d="M2 21c2-1 4-1 6 0s4 1 6 0 4-1 6 0"/>` },
  { name: 'camera', label: 'Travel camera', motion: 'pop', body: `
<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle class="m" cx="12" cy="13" r="3.5"/>` },
  { name: 'ticket', label: 'Flight ticket', motion: 'sway', body: `
<path d="M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3z"/><path d="M14 4v16" stroke-dasharray="2 2"/>` },
  { name: 'coffee-cup', label: 'Airport coffee', motion: 'steam', body: `
<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path class="m" d="M8 2c-1 1.5 1 2.5 0 4"/><path class="m" d="M12 2c-1 1.5 1 2.5 0 4"/>` },
  { name: 'hotel-key', label: 'Room key', motion: 'swing', body: `
<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>` },
  { name: 'taxi', label: 'Taxi sign', motion: 'flicker', body: `
<rect x="3" y="9" width="18" height="6" rx="2"/><path d="M8 9V6h8v3"/><path class="m" d="M7 12h10"/>` },
  { name: 'calendar-trip', label: 'Trip calendar', motion: 'tick', body: `
<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path class="m" d="M9 15l2 2 4-4"/>` },
  { name: 'binoculars', label: 'Sightseeing', motion: 'sway', body: `
<circle cx="7" cy="16" r="4"/><circle cx="17" cy="16" r="4"/><path d="M10 16h4M5 12l2-7h2l1 7M19 12l-2-7h-2l-1 7"/>` },
  { name: 'wifi-airport', label: 'Airport Wi-Fi', motion: 'pulse', body: `
<path class="m" d="M2 9a14 14 0 0 1 20 0"/><path class="m" d="M5 12.5a9.5 9.5 0 0 1 14 0"/><path class="m" d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/>` },
  { name: 'passport-stamp', label: 'Visa stamp', motion: 'pop', body: `
<circle class="m" cx="12" cy="12" r="8"/><path class="m" d="M8 12l3 3 5-6"/>` },
];
