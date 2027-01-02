// Our published apps: where each one can be downloaded, and the pages of the apps that are not in GRIT Tools (our games).
// Shown on /our-apps/, on the homepage (@tiles:apps), on each app's own page (/products/<slug>/) and on the game development page.
// STORE_LINKS is the only place store links live. Add a link only once that store page is really public:
// a store without a link shows as "Coming soon" with an email form, never as a badge.
export const STORE_LINKS = {
  // Village Life is still in review at Apple. When it is public: add `apple: 'https://apps.apple.com/app/id6850895328'`.
  'village-life': { google: 'https://play.google.com/store/apps/details?id=io.grittech.villagelife', microsoft: 'https://apps.microsoft.com/detail/9MTPNVTN6JCH' },
  'village-cricket': { apple: 'https://apps.apple.com/app/id6850894999', google: 'https://play.google.com/store/apps/details?id=io.grittech.villagecricket' },
  'poop-break': { apple: 'https://apps.apple.com/app/id6849860555', google: 'https://play.google.com/store/apps/details?id=io.grittech.poopbreak' },
  'grit-receipts': { apple: 'https://apps.apple.com/app/id6850111485', google: 'https://play.google.com/store/apps/details?id=io.grittech.receipts' },
  waqt: { apple: 'https://apps.apple.com/app/id6850181144', google: 'https://play.google.com/store/apps/details?id=io.grittech.waqt' },
  'grit-film-studio': { microsoft: 'https://apps.microsoft.com/detail/9NNQJDFXWD3T' },
};

// The cards on /our-apps/ and the homepage, in order: the first one is the large card.
export const APP_CARDS = [
  { slug: 'village-life', name: 'Village Life', kind: 'Open world game', icon: '/media/games/village-life/icon.webp', pic: '/media/games/village-life/menu.webp', alt: 'The Village Life start screen: a village house, bicycles and a kite',
    line: 'Go back to the village for an evening. Ride with friends, go fishing, help your neighbours and play cricket until it is too dark to see the ball.',
    where: 'On Android, Windows and in any browser. Coming soon to iPhone.', play: 'https://villagelife.grittech.io/' },
  { slug: 'poop-break', name: 'Poop Break', kind: 'Mini games', icon: '/media/games/poop-break/icon.webp', line: '20 one-thumb games for a toilet break, and a battle for two on one phone.', where: 'On iPhone and Android.' },
  { slug: 'grit-receipts', name: 'GRIT Invoice Keyboard', kind: 'Business', icon: '/media/products/grit-receipts/icon.webp', line: 'An invoice maker in your keyboard: send an invoice in WhatsApp, Instagram or any chat.', where: 'On iPhone and Android.' },
  { slug: 'waqt', name: 'Waqt', kind: 'Prayer times', icon: '/media/products/waqt/icon.webp', line: 'The next prayer at a glance, reminders before the time ends and a private streak.', where: 'On iPhone and Android.' },
  { slug: 'village-cricket', name: 'Village Cricket', kind: 'Cricket game', icon: '/media/games/village-cricket/icon.webp', line: 'Bat, bowl and settle it with friends, from the village green to big stadiums.', where: 'On iPhone and Android.' },
];

// App pages for our games, in the same shape as a TOOLS entry with `launch` (scripts/launch-page.mjs). They are not GRIT Tools,
// so they do not appear in the Tools grid. Every picture is a real screen from the game. Keep every fact true.
export const APPS = [
  { slug: 'village-life', icon: 'i-game', name: 'Village Life', label: 'Open world game', status: 'Free to play', mediaDir: '/media/games/village-life',
    seoTitle: 'Village Life: free open world village game with cricket | GRIT', seoDesc: 'Village Life is a free open world game set in a Sri Lankan village, with 30 missions, bicycles, fishing and cricket. For Android, Windows and any browser.',
    app: { category: 'GameApplication', os: 'Android, Windows 10 or 11, web browser', offers: [{ name: 'Village Life (free)', price: 0 }] },
    media: '/media/games/village-life/menu.webp',
    line: 'One village, and an evening with nothing to rush for.',
    title: 'Go back to the village for an evening.',
    tagline: 'Paddy fields, a river, the market, the little shop on the corner and a cricket match that never really ends. Ride, fish, explore and help your neighbours. Free, with no ads.',
    features: [
      ['i-globe', 'A whole village to explore', 'Walk, cycle or drive a tuk-tuk. Take the bus to town, jump off the bridge or climb the hill and find the cave.'],
      ['i-check', '30 missions', 'Find a lost puppy, catch fish for dinner, chase down a thief and find a friend who went missing on the hill.'],
      ['i-play', 'A full cricket game inside', 'The village green, the city car park, the flats, the school ground, the main road and big stadiums, all in the same game.'],
      ['i-user', 'Play with friends', 'Send a link and play one against one, or make two teams of up to three. Friend matches are free.'],
      ['i-theme', 'Earn your kit', 'Your runs open new shirts, bats and badges, and everyone you play with can see them.'],
      ['i-phone', 'Plays offline too', 'Play solo without a connection. Friend matches and the leaderboard need the internet.'],
    ],
    faq: [
      ['Is Village Life free?', 'Yes. Village Life is free to play with no ads. There are optional purchases, such as opening all shirts and bats at once, and nothing you need to pay for to play.'],
      ['Can I build my own house in Village Life?', 'Yes, in the browser version at villagelife.grittech.io; the apps get it in an update. Earn money with jobs in the village, hire a lorry, buy cement and bricks, then dig, mix, lay the bricks, put on the roof and paint. It takes 12 steps, and you can build again from the beginning.'],
      ['How big is the Village Life map?', 'In the browser version the country is about 1 km wide. Around the home village lie a town, a big lake, a river, a hill with a cave and nine named villages with their own houses and trees, such as a coconut estate, a rubber estate, paddy country and a tea estate. By bicycle most of them are 30 to 70 seconds away. The apps get it in an update.'],
      ['Where can I download Village Life?', 'Village Life is on Google Play for Android and in the Microsoft Store for Windows. You can also play it in any browser at villagelife.grittech.io, on a phone, Mac or PC.'],
      ['Is Village Life on iPhone?', 'Not in the App Store yet; it is on its way. Until then, open villagelife.grittech.io in your iPhone\'s browser and play there. Leave your email on this page and we tell you when the app is live.'],
      ['Can I play with friends on other devices?', 'Yes. Send your match link and friends can join from an Android phone, a Windows computer or a browser.'],
      ['What is Throw and catch?', 'A small ball game inside the cricket part of Village Life. Choose a friend, aim with the arrow, pull the button for strength and let go. Friends stand farther away after every catch, and challenges come in between: hit the mango tree, knock down the tins, break the clay pot. Ten throws earn you village money. Play it in your browser now; the apps get it with an update.'],
      ['Do I need an account?', 'No. You can start playing straight away.'],
    ],
    idealFor: 'Free on Android and Windows, or straight in your browser.',
    launch: {
      storeName: 'Village Life', subtitle: 'Open world and village cricket', play: 'https://villagelife.grittech.io/',
      facts: [['Free', 'Price'], ['None', 'Ads'], ['30', 'Missions'], ['Up to 6', 'Friends in a match']],
      stores: [
        { os: 'Android', store: 'google', note: 'For Android phones and tablets, from Google Play.' },
        { os: 'Windows', store: 'microsoft', note: 'For Windows computers, with keyboard and mouse or touch.' },
        { os: 'iPhone', store: 'apple', note: 'Village Life for iPhone is on its way to the App Store. Leave your email and we tell you the day it is live. Until then, play it in your browser.' },
      ],
      wide: [['menu', 'Home, with the bicycles waiting'], ['race-start', 'The village bicycle race'], ['fishing', 'Fishing at the lake'], ['cricket', 'Cricket on the village green'], ['hill', 'Up the hill'], ['town', 'A walk into town']],
      video: 'gameplay.mp4', poster: 'race',
      screensTitle: 'A small place with a lot to do.',
      highlights: [],
      privacy: { title: 'No account, no ads.', text: 'Village Life has no ads and needs no account. Your name on the leaderboard is one you choose yourself.', label: 'Play without signing up', href: '/village-life/privacy/',
        points: [['No account', 'Open it and play.'], ['No ads', 'None in the game.'], ['Your own name', 'The leaderboard shows the name you pick.'], ['Plays offline', 'Solo play works without a connection.']] },
      getTitle: 'Get Village Life.',
    } },
  { slug: 'poop-break', icon: 'i-game', name: 'Poop Break', label: 'Mini games', status: 'Out now', mediaDir: '/media/games/poop-break',
    seoTitle: 'Poop Break: 20 toilet mini games for iPhone and Android | GRIT', seoDesc: 'Poop Break has 20 one-thumb mini games for a toilet break, a two-player Bathroom Battle and a throne timer. Free on the App Store and Google Play.',
    app: { category: 'GameApplication', os: 'iOS 15 or later, Android', offers: [{ name: 'Poop Break (free with ads)', price: 0 }, { name: 'Poop Break Pro (one-time upgrade)', price: 2.99 }] },
    media: '/media/games/poop-break/cover.webp',
    line: 'Sit down. Start the clock. Play.',
    title: 'Everyone plays on the toilet.',
    tagline: 'So we made 20 one-thumb games for it, a throne timer, and a report card you will want to send to your friends. Free on iPhone and Android.',
    features: [
      ['i-play', '20 quick games', 'Swat, unroll, dodge and match. Each one works with one thumb.'],
      ['i-user', 'Bathroom Battle', 'One bathroom, two people, one phone. The winner goes first.'],
      ['i-check', 'Throne timer', 'Start the clock when you sit down and see how long you really take.'],
      ['i-social', 'Throne Report', 'Your time, your title and your best game on a card you can share.'],
      ['i-theme', 'King Loo\'s wardrobe', 'Unlock hats and seats as you play.'],
      ['i-tools', 'Pro, once', 'A one-time $2.99 upgrade removes the ads. No subscription.'],
    ],
    faq: [
      ['Is Poop Break free?', 'Yes. Poop Break is free with ads. A one-time $2.99 Pro upgrade removes the ads, and there is no subscription.'],
      ['Where can I download Poop Break?', 'On the App Store for iPhone and on Google Play for Android. The download buttons are on this page.'],
      ['Can two people play Poop Break?', 'Yes. Bathroom Battle is for two players on one phone, one at each end of the screen.'],
      ['How many games are in it?', '20 mini games, all played with one thumb, plus Bathroom Battle and a daily challenge.'],
    ],
    idealFor: 'Free on iPhone and Android.',
    launch: {
      storeName: 'Poop Break: Toilet Mini Games', subtitle: '20 one-thumb games',
      facts: [['Free', 'Price'], ['20', 'Mini games'], ['$2.99', 'Pro, once'], ['2', 'Players, one phone']],
      stores: [
        { os: 'iPhone', store: 'apple', note: 'For iPhone with iOS 15 or later.' },
        { os: 'Android', store: 'google', note: 'For Android phones, from Google Play.' },
      ],
      screens: [['home', 'Start the clock and pick a game'], ['battle', 'Bathroom Battle for two'], ['game', 'One of the 20 mini games'], ['wardrobe', 'Dressing King Loo'], ['report', 'The Throne Report share card']],
      screensTitle: 'A game for every visit.', highlights: [],
      privacy: { title: 'No account needed.', text: 'You can play without signing up. The free version shows ads from Google AdMob; the privacy policy explains what that means and what you can choose.', label: 'Free with ads', href: '/poop-break/privacy/',
        points: [['No account', 'Nothing to sign up for.'], ['Ads by Google', 'Only in the free version.'], ['Pro removes ads', 'One payment, no subscription.'], ['Policy in plain words', 'Read it before you play.']] },
      getTitle: 'Get Poop Break on your phone.',
    } },
  { slug: 'village-cricket', icon: 'i-game', name: 'Village Cricket', label: 'Cricket game', status: 'Out now', mediaDir: '/media/games/village-cricket',
    seoTitle: 'Village Cricket: free cricket game for iPhone and Android | GRIT', seoDesc: 'Village Cricket is a free cricket game: bat, bowl and play friends by link, from the village green to big stadiums. No ads. On the App Store and Google Play.',
    app: { category: 'GameApplication', os: 'iOS 16 or later, Android', offers: [{ name: 'Village Cricket (free)', price: 0 }] },
    media: '/media/games/village-cricket/stadium.webp',
    line: 'Play until it is too dark to see the ball.',
    title: 'Cricket the way you played it.',
    tagline: 'A dusty pitch, a bat with a worn grip and house rules that everybody argued about. Bat, bowl and send a friend a link to settle it. Free, with no ads.',
    features: [
      ['i-play', 'Bat with your thumb', 'Aim, pick your shot and time it, then tap to sprint between the wickets.'],
      ['i-tools', 'Bowl your way', 'Choose the line and length, go fast, slow it down or spin it, and place your fielders.'],
      ['i-globe', 'Village to stadium', 'From the village green, a city car park and the main road to London, Melbourne, Cape Town and Dharamshala.'],
      ['i-user', 'Play with friends', 'Send a link for one against one, or make two teams of up to three.'],
      ['i-check', 'Your rules', 'Village rules or international ones, with a target and length you set yourself.'],
      ['i-theme', 'Something to play for', 'The Village Cup, a daily challenge, a leaderboard, and shirts and bats to earn.'],
    ],
    faq: [
      ['Is Village Cricket free?', 'Yes. Village Cricket is free with no ads. There are optional purchases, such as opening all shirts and bats at once.'],
      ['Where can I download Village Cricket?', 'On the App Store for iPhone and iPad, and on Google Play for Android. The download buttons are on this page.'],
      ['Is every ground on both phones?', 'New grounds arrive as updates, and they can reach one store before the other. The moon, indoor cricket and Test match are on Android first and come to iPhone with the next update.'],
      ['Is Village Cricket part of Village Life?', 'Yes. The same cricket game is inside Village Life, our open world village game. Village Cricket is for when you only want the cricket.'],
    ],
    idealFor: 'Free on iPhone, iPad and Android.',
    launch: {
      storeName: 'Village Cricket', subtitle: 'Bat, bowl, play your friends',
      facts: [['Free', 'Price'], ['None', 'Ads'], ['Up to 6', 'Friends in a match'], ['Yes', 'Solo play offline']],
      stores: [
        { os: 'iPhone and iPad', store: 'apple', note: 'For iPhone and iPad with iOS 16 or later.' },
        { os: 'Android', store: 'google', note: 'For Android phones and tablets, from Google Play.' },
      ],
      screens: [['batting', 'Batting on the village green'], ['home', 'Everything in one place'], ['ground', 'Choose your ground'], ['match', 'Set up your match']],
      screensTitle: 'Pick a ground and play.', highlights: [],
      getTitle: 'Get Village Cricket.',
    } },
];
