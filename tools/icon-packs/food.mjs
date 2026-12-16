// GRIT Animated Icons — Food & Restaurant pack (25 icons). Original designs on a 24×24 grid.
export const pack = { id: 'icons-food', title: 'Food & Restaurant Animated Icons', cover: 'Food and restaurant' };

export const icons = [
  { name: 'burger', label: 'Burger', motion: 'bounce', body: `
<path d="M4 11a8 6 0 0 1 16 0z"/><path class="m" d="M3 14h18"/><path d="M4 17h16a1 1 0 0 1 0 2H4a1 1 0 0 1 0-2z"/>` },
  { name: 'pizza-slice', label: 'Pizza slice', motion: 'sway', body: `
<path d="M12 21L3 6a16 16 0 0 1 18 0z"/><circle class="m" cx="10" cy="9" r="1"/><circle class="m" cx="13.5" cy="12" r="1"/>` },
  { name: 'coffee-steam', label: 'Hot coffee', motion: 'steam', body: `
<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path class="m" d="M8 2c-1 1.5 1 2.5 0 4"/><path class="m" d="M12 2c-1 1.5 1 2.5 0 4"/>` },
  { name: 'chef-hat', label: 'Chef hat', motion: 'bob', body: `
<path d="M7 14a4 4 0 0 1 0-8 5 5 0 0 1 10 0 4 4 0 0 1 0 8z"/><path d="M6 14v6h12v-6"/>` },
  { name: 'cloche', label: 'Served dish', motion: 'bob', body: `
<path d="M3 17h18"/><path d="M5 17a7 7 0 0 1 14 0"/><circle class="m" cx="12" cy="6" r="1.5"/>` },
  { name: 'fork-knife', label: 'Cutlery', motion: 'swing', body: `
<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9"/><path d="M17 21V3c-2 1-3 3-3 6s1 4 3 4"/>` },
  { name: 'wine-glass', label: 'Wine glass', motion: 'sway', body: `
<path d="M7 3h10c0 5-2 8-5 8S7 8 7 3z"/><path class="m" d="M8 6h8c0 2.5-1.5 4.5-4 4.5S8 8.5 8 6z" fill="currentColor" stroke="none" opacity=".35"/><path d="M12 11v9M8 21h8"/>` },
  { name: 'ice-cream', label: 'Ice cream', motion: 'bob', body: `
<path d="M7 11a5 5 0 0 1 10 0z"/><path class="m" d="M7 11a2.5 2.5 0 0 1 5 0 2.5 2.5 0 0 1 5 0"/><path d="M9 11l3 10 3-10"/>` },
  { name: 'donut', label: 'Donut', motion: 'spin', body: `
<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path class="m" d="M7 7l1.5.5M16 9l-1 1.5M8 15l1-.5M15.5 16l-1-1"/>` },
  { name: 'cupcake', label: 'Cupcake', motion: 'bounce', body: `
<path d="M4 12h16l-2 9H6z"/><path class="m" d="M6 12c0-4 2.5-7 6-7s6 3 6 7"/><path d="M12 5V3"/><circle class="m" cx="12" cy="2" r="1"/>` },
  { name: 'sushi', label: 'Sushi', motion: 'bob', body: `
<ellipse cx="12" cy="14" rx="9" ry="4"/><path d="M5 12c0-4 3-7 7-7s7 3 7 7"/><path class="m" d="M9 12h6"/>` },
  { name: 'salad-bowl', label: 'Salad bowl', motion: 'bob', body: `
<path d="M3 11h18a9 7 0 0 1-18 0z"/><path class="m" d="M8 11c0-2 1-3 2-3s1 1 2 0 1 0 2 0 2 1 2 3"/><path d="M8 17l1-2M14 17l1-1" />` },
  { name: 'taco', label: 'Taco', motion: 'swing', body: `
<path d="M3 16a9 9 0 0 1 18 0z"/><path class="m" d="M7 13c1-1 2 0 3-1s2 0 3-1 2 0 3 1"/>` },
  { name: 'bread-loaf', label: 'Bakery loaf', motion: 'pop', body: `
<path d="M4 12a8 6 0 0 1 16 0v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path class="m" d="M8 9l2 3M13 8l2 3"/>` },
  { name: 'cooking-pot', label: 'Cooking pot', motion: 'steam', body: `
<path d="M4 11h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M2 11h2M20 11h2"/><path class="m" d="M9 7c-1-1.5 1-2.5 0-4M13 7c-1-1.5 1-2.5 0-4"/>` },
  { name: 'order-bell', label: 'Service bell', motion: 'swing', body: `
<path d="M4 17h16a8 8 0 0 0-16 0z"/><path d="M12 9V7M3 21h18"/><circle class="m" cx="12" cy="6" r="1"/>` },
  { name: 'delivery-scooter', label: 'Food delivery', motion: 'bob', body: `
<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l3-7h6l3 7M9 10l-1-4h3"/><path class="m" d="M14 10h3"/>` },
  { name: 'takeaway-box', label: 'Takeaway box', motion: 'tick', body: `
<path d="M4 9l8-4 8 4v10l-8 4-8-4z"/><path d="M4 9l8 4 8-4M12 13v10"/><path class="m" d="M8 6.5l8 4"/>` },
  { name: 'menu-card', label: 'Menu', motion: 'draw', body: `
<rect x="5" y="3" width="14" height="18" rx="1"/><path class="d" d="M9 8h6M9 12h6M9 16h4"/>` },
  { name: 'apple', label: 'Fresh fruit', motion: 'bounce', body: `
<path d="M12 7c-3 0-6 2-6 6.5S8 21 10 21c1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 4-2.5 4-7.5S15 7 12 7z"/><path class="m" d="M12 7c0-2 1-3.5 3-4"/>` },
  { name: 'vegan-leaf', label: 'Plant based', motion: 'sway', body: `
<path class="m" d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14z"/><path d="M5 19l7-7"/>` },
  { name: 'chili', label: 'Spicy', motion: 'sway', body: `
<path d="M16 4c2 0 3 2 2 5-1.5 5-5 11-9 11-2 0-3-1-2-3 2-4 4-9 9-13z"/><path class="m" d="M14 4c0-1 1-2 2-2"/>` },
  { name: 'table-reserve', label: 'Table reserved', motion: 'bob', body: `
<path d="M4 9h16M6 9v11M18 9v11"/><circle class="m" cx="12" cy="6" r="2"/>` },
  { name: 'star-review', label: 'Five-star review', motion: 'pulse', body: `
<path class="m" d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>` },
  { name: 'tea-cup', label: 'Herbal tea', motion: 'steam', body: `
<path d="M3 11h14v3a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6z"/><path d="M17 12h1a2.5 2.5 0 0 1 0 5h-1"/><path class="m" d="M7 3c-1 1.5 1 2.5 0 4M11 3c-1 1.5 1 2.5 0 4"/>` },
];
