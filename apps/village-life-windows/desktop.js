// Tells the game that it runs as an installed app, not on the website: every ground is open and friend matches call villagelife.grittech.io.
// There are no ads. The one thing to buy, all jerseys and bats, goes through the Microsoft Store (preload.js).
window.RADIO = true;      // the radio of the open world (radio.js asks for this)
window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'windows', Plugins: {} };
