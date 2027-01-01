// need = what the step uses up, counted as in GOODS. When the heaps on the land are too small, the step begins with a lorry trip.
// What the twelve steps of building are, what they cost, what can go wrong, and every word that is said about it.
export const DAYS = [
  { n: 'Cement, sand and bricks', does: 'Hire the lorry. Cement comes from the hardware shop in town, bricks from the kiln, sand and stones from the river.', pay: 0, trip: true, need: { cement: 6, sand: 2, stones: 1, bricks: 5 }, si: 'අපි ගෙයක් හදමු! මුලින්ම හාඩ්වෙයාර් එකෙන් සිමෙන්ති. ඊට පස්සේ පෝරණුවෙන් ගඩොල්, ගඟෙන් වැලි.', en: 'So you want a house? First cement from the hardware shop. Then bricks from the kiln, and sand from the river.', end: 'Everything is on your land. Now we can dig!', endSi: 'බඩු ඔක්කොම ඉඩමේ. දැන් අත්තිවාරම හාරමු!' },
  { n: 'The foundation', does: 'Dig the trenches, mix the concrete and pour it.', pay: 40, need: { cement: 3, sand: 1, stones: 1 }, si: 'අත්තිවාරම ශක්තිමත් නම් ගෙයත් ශක්තිමත්. මුලින්ම හාරමු, ඊට පස්සේ කොන්ක්‍රීට් අනමු.', en: 'A house is only as strong as its foundation. Dig first, then we mix concrete.', end: 'The foundation is flat and hard. Now the walls can begin.', endSi: 'අත්තිවාරම හොඳට තද වුණා. දැන් බිත්ති බඳිමු.' },
  { n: 'Walls, the first half', does: 'Mix mortar and lay the red bricks, one set at a time.', pay: 50, need: { cement: 3, sand: 1, bricks: 5 }, si: 'දැන් ගඩොල් බඳිමු! බදාම, ගඩොල්, ඊට පස්සේ බිත්තිය කෙළින්ද බලමු.', en: 'Mortar, bricks, then check that the wall is straight. Five sets.', end: 'Half the wall is up. Now we go higher!', endSi: 'බිත්තියෙන් භාගයක් ඉවරයි. දැන් උඩට යමු!' },
  { n: 'Walls, up to the roof', does: 'Climb the scaffold and finish the walls.', pay: 50, need: { cement: 3, sand: 1, bricks: 5 }, si: 'දැන් පලංචියට නගිමු! දොර ජනෙල්වලට ඉඩ තියන්න.', en: 'Up on the scaffold now. Leave the doors and windows open!', end: 'The walls are finished! Next, goods for the roof.', endSi: 'බිත්ති ඉවරයි! ඊළඟට වහලට බඩු.' },
  { n: 'Timber, tiles and doors', does: 'A lorry trip for the roof, the doors and the windows.', pay: 0, trip: true, need: { timber: 2, tiles: 2, doors: 1 }, si: 'දැන් ලී, උළු, දොර ජනෙල් ඕන. උළුවල පාට තෝරන්නේ ඔයා.', en: 'Now we need timber, roof tiles, doors and windows. You choose the colour of the tiles.', end: 'All the goods are here. Now for the roof!', endSi: 'බඩු ඔක්කොම ආවා. දැන් වහල!' },
  { n: 'The roof', does: 'Nail the timber and pass the tiles up, row by row.', pay: 60, need: { timber: 2, tiles: 2 }, si: 'ලී ඇණ ගහලා, උළු මට උඩට විසි කරන්න. බිම දාන්න එපා!', en: 'Hammer the beams, then throw me the tiles. Do not drop them!', end: 'You have a roof over your head!', endSi: 'දැන් ඔයාගේ හිසට වහලක් තියෙනවා!' },
  { n: 'Plastering the walls', does: 'Spread cement over the bricks with a trowel, until the wall is smooth.', pay: 60, need: { cement: 3, sand: 1 }, si: 'දැන් කපරාරු කරමු! හොඳට අනලා, මුළු බිත්තියේම ගාලා, සිනිඳු කරන්න.', en: 'Now the plaster. Mix it well, spread it over the whole front wall, then make it smooth.', end: 'Smooth as butter!', endSi: 'බටර් වගේ සිනිඳුයි!' },
  { n: 'Doors and windows', does: 'Choose your door and windows and fix them.', pay: 60, need: { doors: 1 }, si: 'කොයි දොරටද කැමති? තෝරන්න, ඊට පස්සේ කෙළින් හයි කරමු.', en: 'Which door do you like? Choose, then we fix them straight.', end: 'Now you can close your own front door!', endSi: 'දැන් තමන්ගෙම දොර වහන්න පුළුවන්!' },
  { n: 'The floor', does: 'Choose a colour and polish the cement floor with half a coconut.', pay: 60, need: { cement: 3, sand: 1 }, si: 'ආච්චිලාගේ කාලේ වගේ සිමෙන්ති පොළවක්. පොල් කට්ටෙන් ඔප දමමු!', en: 'A polished cement floor, like Grandmother had. We shine it with half a coconut!', end: 'It shines like a mirror!', endSi: 'කණ්ණාඩියක් වගේ දිලිසෙනවා!' },
  { n: 'Painting', does: 'Choose the colours of your home and roll on the paint.', pay: 60, need: { paint: 4 }, si: 'හොඳම වැඩේ! පාට තෝරලා රෝලරේ ගන්න.', en: 'The best part! Choose your colours, then take the roller.', end: 'The whole village is looking at your house!', endSi: 'මුළු ගමම බලන්නේ ඔයාගේ ගේ දිහා!' },
  { n: 'The garden', does: 'Put plants and decorations in front. You choose which.', pay: 0, si: 'මල් වත්තක් නැතුව ගෙදරක් නෑ. අඩුම තරමේ දේවල් තුනක් තෝරන්න.', en: 'A house is not a home without a garden. Choose at least three things.', end: 'What a garden! Now everybody may come.', endSi: 'ලස්සන මල් වත්තක්! දැන් හැමෝටම එන්න පුළුවන්.' },
  { n: 'The housewarming', does: 'Give the house a name and invite the village.', pay: 120, si: 'ගේ ලෑස්තියි! නමක් දාලා, මුළු ගමටම කන්න දෙමු.', en: 'The house is ready! Give it a name, and let us feed the whole village.', end: 'Welcome home!', endSi: 'ගෙදරට සාදරයෙන් පිළිගන්නවා!' },
];
export const GIFT = 500, HIRE = 50, SWEEP = 15;       // what Achchi gives at the start, what a lorry trip costs, what a daily look at the finished house pays
// [name, name, how it is counted, rupees for one]. How it is counted: [how many things one tap buys, one, many, one, many, the rest of the name]
export const GOODS = {
  cement: ['Cement', 'සිමෙන්ති', [1, 'bag', 'bags', 'මල්ලක්', 'මලු', ' of cement'], 20], sand: ['Sand', 'වැලි', [1, 'heap', 'heaps', 'ගොඩක්', 'ගොඩවල්', ' of sand'], 30], stones: ['Stones', 'ගල්', [1, 'heap', 'heaps', 'ගොඩක්', 'ගොඩවල්', ' of stones'], 50], bricks: ['Red bricks', 'ගඩොල්', [100, 'brick', 'bricks', '', '', ''], 14],
  timber: ['Roof timber', 'ලී', [5, 'beam', 'beams', '', '', ''], 55], tiles: ['Roof tiles', 'උළු', [400, 'tile', 'tiles', '', '', ''], 65], doors: ['Doors and windows', 'දොර ජනෙල්', [1, 'set', 'sets', 'කට්ටලයක්', 'කට්ටල', ' of doors and windows'], 110], paint: ['Paint', 'තීන්ත', [1, 'tin', 'tins', 'ටින් එකක්', 'ටින්', ' of paint'], 20],
};
// "6 bags", "6 bags of cement", and the same in Sinhala
export const amount = (g, n) => { const [m, one, many] = GOODS[g][2], q = n * m; return `${q.toLocaleString('en')} ${q === 1 ? one : many}`; };
export const amountOf = (g, n) => amount(g, n) + GOODS[g][2][5];
export const amountSi = (g, n) => { const [m, , , one, many] = GOODS[g][2], q = n * m; return `${GOODS[g][1]} ${q === 1 ? one : `${many ? many + ' ' : ''}${q.toLocaleString('en')}ක්`}`; };
export const TILE = [['red', '#b8512e', 'Red tiles'], ['brown', '#7d4a34', 'Brown tiles'], ['green', '#3f8a5c', 'Green tiles']];
export const PAINT = {
  wall: ['Walls', [['#f0c04e', 'Yellow'], ['#5cc0b4', 'Sea green'], ['#ee9a86', 'Coral'], ['#8fc7e0', 'Sky blue'], ['#fff4dc', 'Cream'], ['#b7d67a', 'Lime'], ['#c9a8e0', 'Lilac'], ['#f28a4a', 'Orange']]],
  low: ['Base', [['#8f4a34', 'Red brown'], ['#2f7f86', 'Teal'], ['#3b5f9a', 'Blue'], ['#5a4a42', 'Brown'], ['#2f7f5a', 'Green'], ['#6a3f7a', 'Purple']]],
  wood: ['Doors', [['#2f7f5a', 'Green'], ['#c0452f', 'Red'], ['#3b5f9a', 'Blue'], ['#7a4a2a', 'Wood'], ['#fffaf0', 'White'], ['#e8a03a', 'Mustard']]],
  trim: ['Frames', [['#fff4dc', 'Cream'], ['#ffffff', 'White'], ['#ffc61e', 'Yellow'], ['#5fe0cf', 'Mint'], ['#d9b98a', 'Sand']]],
};
export const FLOOR = [['#a8321f', 'Red'], ['#2f6f5a', 'Green'], ['#3a3a44', 'Black'], ['#c98a3a', 'Ochre']];
export const NAMES = [['සඳගිරි', 'Sandagiri'], ['මල් උයන', 'Mal Uyana'], ['නෙළුම් විලා', 'Nelum Villa'], ['සුවඳ', 'Suwanda'], ['සිහිනය', 'Sihinaya'], ['අපේ ගෙදර', 'Ape Gedara']];
// what happens to a house that nobody looks after: [what the player reads, the button, how many times, rupees, tool, pose, where to stand (u, v, heading, height)]
export const WRONG = {
  weeds: ['Weeds have grown all over the land', 'Pull', 5, 0, '', 'pull', [0, 8.6, 0]], cement: ['The cement got wet and turned to stone', 'Swap', 3, 30, '', 'lift', [4.6, 7.4, 0]], water: ['Rain water is standing in the trenches', 'Scoop', 5, 0, 'bucket', 'scoop', [0, 6.4, 0]],
  crack: ['A crack runs up the front wall', 'Fill', 5, 15, 'trowel', 'low', [1.85, 3.75, 0, 1]], top: ['A crack has opened above the window', 'Fill', 5, 15, 'trowel', 'wall', [-1.5, 3.75, 0, 1]], tiles: ['Tiles have slipped off the roof', 'Throw', 4, 20, 'tile', 'throw', [-1.9, 7.6, 0]],
  peel: ['The paint is peeling', 'Paint', 5, 15, 'roller', 'wall', [3.3, 3.75, 0, 1]], dry: ['The flowers are dry', 'Water', 5, 0, 'can', 'pour', [1.3, 6.9, 0]], nest: ['Cobwebs under the roof', 'Sweep', 5, 0, 'shovel', 'high', [-.9, 3.9, 0, 1]],
};
// in this order, the first that fit the state of the house
export const spoils = (n, deco) => [n < 2 && 'cement', n < 2 && 'water', n >= 10 && 'peel', n >= 11 && deco.includes('pots') && 'dry', n >= 3 && 'crack', n >= 6 && 'tiles', n >= 4 && 'top', n >= 6 && 'nest', 'weeds'].filter(Boolean);
