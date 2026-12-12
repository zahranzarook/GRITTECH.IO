// After a new deploy, a page that was already open can ask for a script file from the previous
// build, which no longer exists ("Importing a module script failed" in Safari). Reload the page
// once to pick up the current build; the session flag stops a reload loop if something else is wrong.
const KEY = 'grit-stale-reload';
addEventListener('vite:preloadError', (e) => {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 60000) return; // already reloaded in the last minute: let the error show
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch { /* storage blocked: still reload once */ }
  e.preventDefault();
  location.reload();
});
