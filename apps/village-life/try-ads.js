// Test builds only (VILLAGE_ADTEST=1 ./sync.sh), never in a store build: Google's test ads, and an ended match that nobody has to play.
window.ADTEST = 1; localStorage.setItem('app-met', '1');
if (window.CRICKET) setTimeout(() => { document.getElementById('end').className = 'panel show win'; document.getElementById('menu').classList.remove('show'); dispatchEvent(new CustomEvent('matchend', { detail: { win: true, more: false } })); setTimeout(() => document.getElementById('home').click(), 40e3); }, 90e3);
