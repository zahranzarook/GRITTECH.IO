// Nicknames for the leaderboard: which are allowed, and when two are the same name.
export const clean = (s) => String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} \u200d]/gu, '').replace(/\s+/g, ' ').trim();

// Letters that look alike count as the same letter: KAMAL, kamal, ka mal, Kámal and Cyrillic lookalikes are all one name.
const ALIKE = { а: 'a', в: 'b', е: 'e', к: 'k', м: 'm', н: 'h', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x', і: 'l', ї: 'l', ј: 'j', ѕ: 's', ԁ: 'd', ӏ: 'l', α: 'a', β: 'b', ε: 'e', η: 'n', ι: 'l', κ: 'k', μ: 'm', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x', ı: 'l', ł: 'l', ø: 'o', đ: 'd', ß: 'ss', æ: 'ae', œ: 'oe', 0: 'o', 1: 'l', i: 'l' };
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u200b-\u200d\s]/g, '').normalize('NFC');
export const keyOf = (s) => Array.from(plain(s), (c) => ALIKE[c] ?? c).join('');

// Whole = rude only on its own (Hassan and Kariyawasam are fine names); part = rude anywhere.
const WHOLE = 'ass arse cum tit tits anal anus sex sexy porn poop piss crap damn hell rape hoe dick cock balls nude nudes kill nazi isis paka puka wesi vesi vesa kariya kimbi balla baduwa hukan otha gandu punda shit ommala randi lund kutta kutti saala kuss admin grit moderator system player anonymous null undefined'.split(' ');
const PART = 'fuck fuk bullshit bitch cunt nigger nigga faggot whore slut penis vagina pussy bastard wank dildo porno pedo rapist asshole arsehole motherf hitler jihad terrorist bollock hutta huththa huttha huththo hutti ponnaya ponnaia pakaya hukanna hukapan kariyo wesige vesige wesawa vesawi balligeputha hukahan pundai thevdiya thevidiya koothi sootha oombu chutiya chutia madarchod madharchod behenchod bhenchod bhosdi bhosad gaandu haramkhor sharmout sharmut kosomak kusomak manyak villagelife grittech හුත්ත හුත්ති පොන්නය පකය වේස වේසි හුකන හුකපන් කැරි புண்டை தேவிடியா வேசி ஓத்தா கூதி சுன்னி चूतिया मादरचोद भोसड़ी شرموطة كسمك'.split(' ');
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
const once = (s) => s.replace(/(.)\1+/gu, '$1'), fold = (s) => Array.from(plain(s), (c) => ALIKE[c] && !/[a-z0-9]/.test(c) ? ALIKE[c] : c).join('');
const twice = (s) => s.replace(/(.)\1+/gu, '$1$1'), parts = PART.map(fold), whole = new Set(WHOLE);

// a line of chat: at most 80 letters, and rude words become stars
export const chat = (s) => Array.from(String(s ?? '').replace(/[\p{C}<>]/gu, (c) => (c === '\u200d' ? c : ' ')).replace(/\s+/g, ' ').trim()).slice(0, 80).join('').replace(/[\p{L}\p{M}\p{N}\u200d@$*]+/gu, (w) => {
  const f = fold(w), forms = [f, Array.from(f, (c) => LEET[c] ?? c).join('')].flatMap((x) => [once(x), twice(x)]), mild = /^(admin|system|player|grit|moderator|anonymous|null|undefined|kill|hell|damn|crap|balls|balla)$/i.test(w);
  return !mild && forms.some((x) => whole.has(x) || parts.some((p) => x.includes(p) && !/^(grittech|villagelife)$/.test(p))) ? '***' : w;
});

// why a name can't be used, or '' when it is fine
export function wrong(name) {
  const n = Array.from(name).length; if (n < 2 || n > 12 || !/\p{L}/u.test(name) || keyOf(name).length < 2) return 'bad';
  if ((name.match(/\p{N}/gu) ?? []).length > 4) return 'number';                 // no phone numbers
  // fuuuck is one word with letters repeated; hutta is rude and Shuta is not, so doubled letters are looked at as well
  const f = fold(name), forms = [f, Array.from(f, (c) => LEET[c] ?? c).join(''), f.replace(/\d/g, '')].flatMap((s) => [once(s), twice(s)]);
  if (forms.some((s) => whole.has(s) || /^shit(?!h)/.test(s) || parts.some((p) => s.includes(p)))) return 'rude';
  return '';
}
// a team's own name: '' when it is empty (the colour is used), null when it can't be used
export const crew = (s) => { const t = Array.from(clean(s)).slice(0, 12).join('').trim(); return !t ? '' : wrong(t) ? null : t; };
// the shirt, bat and badge a player wears: short names only, the game itself knows what they mean
export const wear = (w) => { const id = (x) => (/^[a-z]{2,12}$/.test(x) ? x : ''); return { shirt: id(w?.shirt), bat: id(w?.bat), badge: Number.isInteger(w?.badge) && w.badge > 0 && w.badge < 50 ? w.badge : 0 }; };
