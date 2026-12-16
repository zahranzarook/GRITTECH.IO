// GRIT Animated Icons — Fitness & Wellness pack (25 icons). Original designs on a 24×24 grid.
export const pack = { id: 'icons-fitness', title: 'Fitness & Wellness Animated Icons', cover: 'Fitness and wellness' };

export const icons = [
  { name: 'dumbbell', label: 'Dumbbell', motion: 'swing', body: `
<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>` },
  { name: 'kettlebell', label: 'Kettlebell', motion: 'bob', body: `
<path d="M8 10a4 4 0 0 1 8 0"/><path class="m" d="M5 11h14a2 2 0 0 1 2 2v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-3a2 2 0 0 1 2-2z"/>` },
  { name: 'running', label: 'Running', motion: 'bob', body: `
<circle cx="14" cy="5" r="2"/><path class="m" d="M11 9l-2 4 3 2-1 4M11 9l4 1 2 4M9 13l-3 1M14 12l-1 4 3 3"/>` },
  { name: 'heartbeat', label: 'Heart rate', motion: 'pulse', body: `
<path class="m" d="M12 20s-8-4.5-8-10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.5-8 10-8 10z"/><path class="d" d="M2 12h4l2-3 3 6 2-3h9"/>` },
  { name: 'yoga-pose', label: 'Yoga', motion: 'sway', body: `
<circle cx="12" cy="5" r="2"/><path class="m" d="M12 8v6M12 11l-5 2M12 11l5 2M12 14l-3 6M12 14l3 6"/>` },
  { name: 'water-bottle', label: 'Water bottle', motion: 'bob', body: `
<path d="M9 3h6v3l1 2v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l1-2z"/><path class="m" d="M9 13h6"/>` },
  { name: 'apple-fresh', label: 'Healthy snack', motion: 'bounce', body: `
<path d="M12 7c-3 0-6 2-6 6.5S8 21 10 21c1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 4-2.5 4-7.5S15 7 12 7z"/><path class="m" d="M12 7c0-2 1-3.5 3-4"/>` },
  { name: 'sleep-moon', label: 'Sleep', motion: 'pulse', body: `
<path class="m" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/><path d="M16 4h3l-3 3h3"/>` },
  { name: 'meditation', label: 'Meditation', motion: 'pulse', body: `
<circle class="m" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>` },
  { name: 'stopwatch', label: 'Workout timer', motion: 'sway', body: `
<circle cx="12" cy="13" r="8"/><path d="M12 9v4M10 2h4M18 6l1.5-1.5"/><path class="m" d="M12 13l3 -2"/>` },
  { name: 'footsteps', label: 'Daily steps', motion: 'draw', body: `
<path class="d" d="M7 21v-4a2 2 0 0 1 2-2h0"/><path class="d" d="M11 13l3-3-2-1"/><path class="d" d="M16 6l2 2"/><circle class="m" cx="6" cy="6" r="1.5"/>` },
  { name: 'trophy', label: 'Goal reached', motion: 'bounce', body: `
<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 21h6M10 17h4"/><path class="m" d="M10 8h4"/>` },
  { name: 'bike', label: 'Cycling', motion: 'bounce', body: `
<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16l4-7h5l3 7M10 9l2 7h-2M15 9l-1-3h-2"/>` },
  { name: 'swim', label: 'Swimming', motion: 'wave', body: `
<circle cx="16" cy="6" r="2"/><path class="m" d="M4 16c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><path d="M4 20c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>` },
  { name: 'lotus', label: 'Balance', motion: 'sway', body: `
<path class="m" d="M12 19c-4 0-7-3-7-6 3 0 5 1.5 7 4 2-2.5 4-4 7-4 0 3-3 6-7 6z"/><path d="M12 19v-4"/><path class="m" d="M12 15c0-4 1.5-7 4-9-2 3-3 6-4 9zM12 15c0-4-1.5-7-4-9 2 3 3 6 4 9z"/>` },
  { name: 'lungs-breath', label: 'Breathe', motion: 'pulse', body: `
<path class="m" d="M12 4v7M9 6c-2 2-3 5-3 9 0 1 1 2 2 2h2V11M15 6c2 2 3 5 3 9 0 1-1 2-2 2h-2V11"/>` },
  { name: 'protein-shake', label: 'Protein shake', motion: 'wave', body: `
<path d="M8 3h8l-1 4 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9l2-2z"/><path class="m" d="M7 13h10"/>` },
  { name: 'stretch-person', label: 'Stretch', motion: 'swing', body: `
<circle cx="12" cy="4" r="2"/><path class="m" d="M12 7v6l-4 3M12 13l4 3M6 6l6 2 6-2M12 13l-2 8M12 13l2 8"/>` },
  { name: 'calorie-flame', label: 'Energy', motion: 'pulse', body: `
<path class="m" d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-11 2 2 3 4 3 6 1-1 1.5-2 1.5-3 2 2 3.5 4 3.5 8 0 4-2.5 6-6 6z"/>` },
  { name: 'shoe-sneaker', label: 'Sneaker', motion: 'bob', body: `
<path d="M3 16c4 0 6-1 8-4l3 1 4 3v1H3z"/><path class="m" d="M3 19h18"/>` },
  { name: 'calendar-class', label: 'Class schedule', motion: 'tick', body: `
<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path class="m" d="M8 15h3M13 15h3"/>` },
  { name: 'muscle-arm', label: 'Strength', motion: 'bounce', body: `
<path d="M5 15c0-4 2-6 4-6l2-3c1 0 2 1 2 2l-1 3c2 0 4 1 4 4 0 3-2 5-5 5H9c-2 0-4-2-4-5z"/><path class="m" d="M10 10c1 1 2 2 2 4"/>` },
  { name: 'health-cross', label: 'Check-up', motion: 'pulse', body: `
<rect x="3" y="3" width="18" height="18" rx="4"/><path class="m" d="M12 7v10M7 12h10"/>` },
  { name: 'spa-candle', label: 'Recovery', motion: 'bob', body: `
<rect x="8" y="10" width="8" height="11" rx="1"/><path d="M12 10V7"/><path class="m" d="M12 2c1.5 2 1.5 3.5 0 5-1.5-1.5-1.5-3 0-5z"/>` },
  { name: 'body-scan', label: 'Progress scan', motion: 'draw', body: `
<circle cx="12" cy="5" r="2"/><path class="d" d="M10 9h4l1 6-1 6h-1l-1-6-1 6H9l-1-6z"/><path class="d" d="M3 3v4M3 3h4M21 21v-4M21 21h-4"/>` },
];
