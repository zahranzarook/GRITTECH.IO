// GRIT demo guard. Runs on every live theme / app demo (not part of the products buyers download).
// - Works only on grittech.io, GRIT's Firebase hosts and localhost. A saved or copied demo,
//   opened anywhere else (another domain, a file on disk, a frame on someone else's site),
//   is replaced by a notice pointing to the licensed version.
// - On GRIT's own hosts: copied text carries an attribution line, and images can't be
//   right-click-saved or dragged out.
// Plain script with no imports/exports, so it can be imported as a module or prepended to classic scripts.
(function () {
  if (window.__gritGuard) return;
  window.__gritGuard = 1;

  var HOSTS = /^(?:(?:[a-z0-9-]+\.)*grittech\.io|grittech-io(?:--[a-z0-9-]+)?\.(?:web\.app|firebaseapp\.com)|localhost|127\.0\.0\.1)$/i;
  var host = location.hostname || '';
  var allowed = location.protocol !== 'file:' && HOSTS.test(host);

  // Shown in a frame on another site? (Our own pages may frame demos.)
  if (allowed && window.top !== window.self) {
    var ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { ref = ''; }
    if (ref && !HOSTS.test(ref)) allowed = false;
  }

  if (!allowed) {
    var notice =
      '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>GRIT Technologies demo</title></head>' +
      '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#101211;color:#e9ece7;font:16px/1.6 system-ui,-apple-system,Segoe UI,sans-serif;text-align:center;padding:24px;box-sizing:border-box">' +
      '<div style="max-width:440px"><p style="margin:0 0 10px;font:700 11px ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:#83a94b">GRIT Technologies</p>' +
      '<h1 style="margin:0 0 12px;font-weight:600;font-size:26px;line-height:1.2">This is a live demo, not a licensed copy.</h1>' +
      '<p style="margin:0 0 22px;color:#c5cbc3">The full theme, with clean source files, documentation and a commercial licence, is available from GRIT.</p>' +
      '<a href="https://grittech.io/market/" style="display:inline-block;padding:11px 20px;border-radius:99px;background:#83a94b;color:#101211;font-weight:600;text-decoration:none">Get the licensed version</a></div></body>';
    var block = function () {
      try { window.stop(); } catch (e) { /* ignore */ }
      if (document.documentElement && document.documentElement.getAttribute('data-grit-blocked') !== '1') {
        document.documentElement.innerHTML = notice;
        document.documentElement.setAttribute('data-grit-blocked', '1');
      }
    };
    block();
    document.addEventListener('DOMContentLoaded', block);
    window.addEventListener('load', block);
    throw new Error('GRIT demo: unlicensed host');
  }

  // Allowed host: light deterrents only (the demo stays fully usable).
  document.addEventListener('copy', function (e) {
    var sel = String(window.getSelection ? window.getSelection() : '');
    if (!sel || !e.clipboardData) return;
    e.clipboardData.setData('text/plain', sel + '\n\nDemo content by GRIT Technologies · grittech.io');
    e.preventDefault();
  });
  var isMedia = function (el) { return el && el.closest && el.closest('img, picture, video, svg image'); };
  document.addEventListener('contextmenu', function (e) { if (isMedia(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { if (isMedia(e.target)) e.preventDefault(); });
  if (window.console && console.info) console.info('%cGRIT Technologies demo — get the licensed theme at https://grittech.io/market/', 'color:#83a94b;font-weight:600');
})();
