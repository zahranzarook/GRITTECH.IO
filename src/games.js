// The games we have built and the kinds of games we take on, shown on /services/game-development/ (scripts/games-page.mjs).
// This is the only place on the site where our games appear. Media: public/media/games/<slug>/ (wide pictures 1376x774
// with an -800.webp copy; phone screens 660 wide with a -400.webp copy). Every picture is a real screen from the game.
// Keep every fact true: status, platforms and features come from the game itself. The games are written for adults;
// never describe them as made for kids.
const M = '/media/games';

export const GAMES = [
  {
    slug: 'village-life', cover: 'race', name: 'Village Life', kind: 'Open world adventure', status: 'Out now',
    line: 'One evening back in the village. Race bicycles, catch the bus to town, find a lost puppy and play cricket until it is too dark to see the ball.',
    seo: 'A small open world set in a Sri Lankan village, with 30 missions, bicycles, buses, a tuk-tuk and a full cricket game.',
    facts: [['Type', '3D open world'], ['Runs on', 'Android, Windows, web'], ['Next', 'iPhone app'], ['Built with', 'Three.js']],
    made: ['A whole country of nine villages, a town, a lake and a river that load in a web page', '30 missions with a map, a route and short scenes', 'A house you build yourself: fetch the cement, mix it, lay the bricks and paint the walls', 'Village Cricket inside, with village grounds, big stadiums and 3 a side matches by one link', 'Online leaderboards with no account needed'],
    video: `${M}/village-life/gameplay.mp4`,
    shots: [['race-start', 'The village bicycle race'], ['race', 'Racing friends through the village'], ['cricket', 'Village Cricket, ready to bat'], ['town', 'Walking into town'], ['paddy', 'The paddy fields']],
    play: 'https://villagelife.grittech.io/', links: [['About Village Life', '/products/village-life/'], ['Village Cricket', '/products/village-cricket/']],
    genre: ['Adventure', 'Sports'], platform: ['Android', 'Windows', 'Web browser'], live: true,
  },
  {
    slug: 'dead-ceylon', cover: 'shootout', name: 'Dead Ceylon', kind: '3D first-person shooter', status: 'In development',
    line: 'Colombo, after dark. The power is out, the streets are not empty, and the last boat leaves from Galle Face. Fight your way there.',
    seo: 'A zombie first-person shooter set on real Colombo streets, from Pettah to Galle Face, built in Unity.',
    facts: [['Type', 'First-person shooter'], ['Made for', 'Phones, Mac and PC'], ['Set in', 'Colombo, Sri Lanka'], ['Built with', 'Unity + Blender']],
    made: ['Real places: Keyzer Street, Fort station, Old Parliament and Galle Face', 'Rain, torchlight and street lamps that set the mood', 'Six kinds of infected, and sudden rushes', 'A bus you drive through the city yourself'],
    video: `${M}/dead-ceylon/gameplay.mp4`,
    shots: [['shootout', 'Holding Keyzer Street'], ['evacuation', 'The evacuation point at Galle Face'], ['clock-tower', 'The clock tower, lights out'], ['bus', 'Driving the bus out of Pettah'], ['brute', 'A brute outside Old Parliament']],
    links: [['Join the beta', '/dead-ceylon/'], ['Watch the trailer', 'https://youtu.be/RoCz2OoJQ7A']], credit: 'Map data © OpenStreetMap contributors, Overture Maps Foundation.',
    genre: ['Shooter', 'Survival horror'], platform: ['iOS', 'Android', 'macOS', 'Windows'],
  },
  {
    slug: 'poop-break', cover: 'cover', name: 'Poop Break', kind: 'Arcade mini games', status: 'Out now',
    line: 'Everyone plays on the toilet. So we made 20 one-thumb games for it, a throne timer, and a report card you will want to send to your friends.',
    seo: 'Twenty one-thumb arcade games for a toilet break, with a two-player battle, a throne timer and a share card.',
    facts: [['Type', '20 mini games'], ['Runs on', 'iPhone and Android'], ['Idea to App Store', '5 days'], ['Built with', 'Flutter + Blender']],
    made: ['20 quick games you play with one thumb', 'Bathroom Battle: two players on one phone', 'King Loo and his wardrobe, made in 3D', 'Free with ads, or a one-time $2.99 Pro'],
    phones: [['home', 'Start the clock and pick a game'], ['battle', 'Bathroom Battle for two'], ['game', 'One of the 20 mini games'], ['wardrobe', 'Dressing King Loo'], ['report', 'The Throne Report share card']],
    links: [['About Poop Break', '/products/poop-break/']], genre: ['Arcade', 'Casual'], platform: ['iOS', 'Android'], live: true,
  },
  {
    slug: 'boomer-code', cover: 'title', name: 'Boomer Code', kind: 'Retro maze game', status: 'Play free in your browser',
    line: 'You are the vibe coder. They think AI is slop. Catch them, line them up and cage them before your tokens run out. All in good fun, 1990s DOS style.',
    seo: 'A light-hearted 1990s DOS style maze game about AI hate. Catch the boomer coders, take them to the cage and do not run out of tokens.',
    facts: [['Type', 'Retro maze game'], ['Runs on', 'Any browser'], ['Idea to live', 'The same evening'], ['Built with', 'JavaScript']],
    made: ['Six boomer coders, each with their own trick', 'Seven levels that repeat, harder each time', 'Boosts named after AI models', 'Square wave sound made in code, no files to load'],
    video: `${M}/boomer-code/gameplay.mp4`,
    shots: [['title', 'The vibe coder and four boomer coders'], ['maze', 'Leading a line of caught coders'], ['boost', 'An AI model boost in the Legacy Basement'], ['cage', 'The cage filling up'], ['monitor', 'The whole game on its old monitor']],
    play: 'https://boomercode.grittech.io/', links: [],
    genre: ['Arcade', 'Maze'], platform: ['Web browser'], live: true,
  },
];

// Game types: the clickable boxes. [key, name, short line, longer text, features, picture, picture text]
export const GAME_TYPES = [
  ['arcade', 'Arcade game', 'Easy to start, hard to put down.', 'One thumb, thirty seconds, one more try. Small games are the quickest to make and the easiest to share.',
    ['Tap, dodge and match', 'High scores', 'Daily challenge', 'Two players, one phone'], `${M}/poop-break/cover.webp`, 'Poop Break, our arcade game: three phone screens'],
  ['racing', 'Racing game', 'Cars, bikes, boats, anything that moves.', 'Speed, corners and somebody to beat. We build the track, the feel of the ride and the rivals.',
    ['Your own tracks', 'Rivals that race back', 'Upgrades', 'Best lap times'], `${M}/village-life/race-start.webp`, 'The start of the bicycle race in Village Life'],
  ['promo', 'Promotional game', 'Your brand, played instead of skipped.', 'A short game in your colours, opened from a link or a QR code. Made for launches, events, shops and campaigns.',
    ['Your logo and products', 'No download', 'Leaderboard for prizes', 'See how many played'], `${M}/brand-racer.webp`, 'A racing game with a brand name on the billboards'],
  ['3d', '3D action game', 'Big worlds, real atmosphere.', 'Characters, weapons, weather and light. For ideas that need to look and feel like a full game.',
    ['First or third person', 'Enemies that hunt you', 'Missions', 'Sound and voices'], `${M}/dead-ceylon/shootout.webp`, 'Dead Ceylon, our 3D shooter, on a wet Colombo street'],
  ['world', 'Open world and story', 'A place people want to come back to.', 'A town, an island or a memory. Players explore, meet people and find things to do at their own pace.',
    ['A map to explore', 'Missions and scenes', 'Shops and rewards', 'Vehicles to drive'], `${M}/village-life/town.webp`, 'Walking into town in Village Life'],
  ['multi', 'Sports and multiplayer', 'Better with somebody to beat.', 'Friends join from a link and play from their own phones. Add leaderboards and they will come back to defend their place.',
    ['Play a friend by link', 'Leaderboards', 'Tournaments and cups', 'Chat'], `${M}/village-life/cricket.webp`, 'Village Cricket, a batter waiting for the ball'],
];
