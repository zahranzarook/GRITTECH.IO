// The two games with their own rules (formats.js has their grounds) and what is different in each. The match screen (journey.js) shows it before the first ball.
const NO = '<path d="M5 18a13 13 0 1026 0a13 13 0 10-26 0M9 27L27 9" stroke="#ee4630" stroke-width="3.500" fill="none"/>', ico = (d) => `<svg viewBox="0 0 36 36" aria-hidden="true">${d}</svg>`, ball = (x, y, c = '#ee4630') => `<circle cx="${x}" cy="${y}" r="4.500" fill="${c}" stroke="#1b1a2b" stroke-width="1.800"/>`, ST = '<path d="M13 32V13M18 32V13M23 32V13" stroke="#b5772c" stroke-width="2.800"/><path d="M12 12h12" stroke="#ee4630" stroke-width="3"/>', word = (t, c, s = 17) => `<rect x="2" y="7" width="32" height="22" rx="7" fill="${c}" stroke="#1b1a2b" stroke-width="2.200"/><text x="18" y="24.500" text-anchor="middle" font-family="Bangers" font-size="${s}" fill="${c === '#ffc61e' ? '#1b1a2b' : '#fff'}">${t}</text>`;
export const FORMATS = {
  indoor: { name: 'Indoor cricket', sub: '8 a side in the nets', go: 'Play indoor', rules: [
    [ico(`<text x="18" y="25" text-anchor="middle" font-family="Bangers" font-size="22" fill="#1b1a2b">6</text>${NO}`), 'No sixes', 'Everything stays inside the nets.'],
    [ico(word('+1 +2', '#14978f', 14)), 'Side nets give bonus runs', 'Hit the net, then run. +1 near you, +2 further away.'],
    [ico(word('4', '#d8311f', 20)), 'Straight net is four', 'The red net behind the bowler.'],
    [ico(`<path d="M31 3v30" stroke="#1b1a2b" stroke-width="2.500" stroke-dasharray="3 3"/><path d="M4 8L29 14L17 22" stroke="#1b1a2b" stroke-width="2.200" stroke-dasharray="4 3" fill="none"/>${ball(16, 23, '#ffc61e')}<path d="M7 27q9 8 18 0" stroke="#b9713f" stroke-width="4.500" stroke-linecap="round" fill="none"/>`), 'Strict catches', 'Caught off a net is out too, before it touches the floor.'],
    [ico(word('-5', '#1b1a2b', 18)), 'Out costs 5 runs', 'You stay in. Four pairs share the overs.'],
    [ico(`${[9, 18, 27].map(x => `<circle cx="${x}" cy="18" r="3.600" fill="#1b1a2b"/>`).join('')}`), 'Three dot balls in a row is out', 'So keep running.']] },
  test: { name: 'Test match', sub: '5 days, all in white', go: 'Play Test match', rules: [
    [ico(word('5', '#ffc61e', 20)), 'Five days, two innings each', '90 overs a day, with lunch and tea.'],
    [ico(ST), 'All ten wickets', 'No over limit. Bat as long as you can.'],
    [ico(`<path d="M6 19l8 8L30 9" stroke="#14978f" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`), 'Win, lose, tie or draw', 'If time runs out, nobody wins.'],
    [ico(`<path d="M9 5v27" stroke="#8a6234" stroke-width="3"/><path d="M10 6h20l-5 6 5 6H10z" fill="#ee4630" stroke="#1b1a2b" stroke-width="2"/>`), 'Declare and follow on', 'Close your innings when you like. A lead of 200 can make them bat again.'],
    [ico(ball(18, 18, '#c8372a').replace('4.500', '12') + '<path d="M13 8q5 10 0 20M17 6.500q5 11 0 23" stroke="#f3dcc0" stroke-width="1.800" fill="none" stroke-dasharray="3 2"/>'), 'A new ball after 80 overs', 'It swings when new, and turns when old.'],
    [ico(`<rect x="4" y="8" width="28" height="18" rx="4" fill="#1f3f52" stroke="#1b1a2b" stroke-width="2.200"/><path d="M8 13q8 1 12 9" stroke="#ffc61e" stroke-width="2.400" fill="none"/>${ball(21, 21)}`), 'Three wrong reviews each innings', 'LBW counts.']] },
};
