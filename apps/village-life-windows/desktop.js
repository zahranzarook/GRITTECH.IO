// Tells the game that it runs as an installed app, not on the website: every ground is open and friend matches call villagelife.grittech.io.
// There are no ads and nothing to buy in this version.
window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'windows', Plugins: {} };
