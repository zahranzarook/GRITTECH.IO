// need = what the day uses up. When the heaps on the land are too small, the day begins with a lorry trip to the hardware shop.
// What the twelve days of building are, what they cost, what can go wrong, and every word that is said about it.
export const DAYS = [
  { n: 'Cement, sand and bricks', does: 'Hire the lorry. Cement comes from the hardware shop in town, bricks from the kiln, sand and stones from the river.', pay: 0, trip: true, need: { cement: 2, sand: 2, stones: 1, bricks: 1 }, si: 'අපි ගෙයක් හදමු!', en: 'So you want a house? First cement from the hardware shop. Then bricks from the kiln, and sand from the river.', end: 'Everything is on your land. Tomorrow we dig.' },
  { n: 'The foundation', does: 'Dig the trenches, mix the concrete and pour it.', pay: 40, need: { cement: 1, sand: 1, stones: 1 }, si: 'අත්තිවාරම තමයි මුල!', en: 'A house is only as strong as its foundation. Dig first, then we mix concrete.', end: 'The concrete must dry tonight. Tomorrow the walls begin.' },
  { n: 'Walls, the first half', does: 'Mix mortar and lay the red bricks, one set at a time.', pay: 50, need: { cement: 1, sand: 1, bricks: 1 }, si: 'දැන් ගඩොල් බඳිමු!', en: 'Mortar, bricks, then check that the wall is straight. Five sets today.', end: 'Half the wall is up. Let it set before we go higher.' },
  { n: 'Walls, up to the roof', does: 'Climb the scaffold and finish the walls.', pay: 50, need: { cement: 1, sand: 1, bricks: 1 }, si: 'අද උඩට යමු!', en: 'Up on the scaffold today. Leave the doors and windows open!', end: 'The walls are finished! Tomorrow, goods for the roof.' },
  { n: 'Timber, tiles and doors', does: 'A lorry trip for the roof, the doors and the windows.', pay: 0, trip: true, need: { timber: 1, tiles: 1, doors: 1 }, si: 'වහලට බඩු ගේමු!', en: 'Now we need timber, roof tiles, doors and windows. You choose the colour of the tiles.', end: 'All the goods are here. Hope it does not rain tonight.' },
  { n: 'The roof', does: 'Nail the timber and pass the tiles up, row by row.', pay: 60, need: { timber: 1, tiles: 1 }, si: 'වහල ගහමු!', en: 'Hammer the beams, then throw me the tiles. Do not drop them!', end: 'You have a roof over your head!' },
  { n: 'Plastering the walls', does: 'Spread cement over the bricks with a trowel, until the wall is smooth.', pay: 60, need: { cement: 1, sand: 1 }, si: 'කපරාරු කරමු!', en: 'Today is plastering. Mix it well, spread it over the whole front wall, then make it smooth.', end: 'Smooth as butter. The plaster dries tonight.' },
  { n: 'Doors and windows', does: 'Choose your door and windows and fix them.', pay: 60, need: { doors: 1 }, si: 'දොර ජනෙල් හයි කරමු!', en: 'Which door do you like? Choose, then we fix them straight.', end: 'Now you can close your own front door!' },
  { n: 'The floor', does: 'Choose a colour and polish the cement floor with half a coconut.', pay: 60, need: { cement: 1, sand: 1 }, si: 'සිමෙන්ති පොළව ඔප දමමු!', en: 'A polished cement floor, like Grandmother had. We shine it with half a coconut!', end: 'Do not step on it until tomorrow!' },
  { n: 'Painting', does: 'Choose the colours of your home and roll on the paint.', pay: 60, need: { paint: 1 }, si: 'පාට තෝරමු!', en: 'The best day! Choose your colours, then take the roller.', end: 'The whole village is looking at your house!' },
  { n: 'The garden', does: 'Put plants and decorations in front. You choose which.', pay: 0, si: 'මල් වත්තක් හදමු!', en: 'A house is not a home without a garden. Choose at least three things.', end: 'Water the plants well. Tomorrow everybody comes!' },
  { n: 'The housewarming', does: 'Give the house a name and invite the village.', pay: 120, si: 'අද ගෙට පදිංචි වෙමු!', en: 'The house is ready! Give it a name, and let us feed the whole village.', end: 'Welcome home!' },
];
export const GIFT = 400, HIRE = 50, SWEEP = 15;       // what Achchi gives on the first day, what the lorry costs, what a daily look at the finished house pays
export const GOODS = {
  cement: ['Cement', 'සිමෙන්ති', '3 bags', 60], sand: ['Sand', 'වැලි', '1 heap', 30], stones: ['Stones', 'ගල්', '1 heap', 50], bricks: ['Red bricks', 'ගඩොල්', '500 bricks', 70],
  timber: ['Roof timber', 'ලී', '10 beams', 110], tiles: ['Roof tiles', 'උළු', '800 tiles', 130], doors: ['Doors and windows', 'දොර ජනෙල්', '2 doors, 5 windows', 110], paint: ['Paint', 'තීන්ත', '4 tins', 80],
};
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
