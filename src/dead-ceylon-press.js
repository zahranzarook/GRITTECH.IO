// Press kit of Dead Ceylon: the Copy buttons next to the ready texts.
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  const p = b.previousElementSibling;
  try { await navigator.clipboard.writeText(p.textContent); b.textContent = 'Copied'; }
  catch { getSelection().selectAllChildren(p); b.textContent = 'Selected, now copy'; }
  setTimeout(() => { b.textContent = 'Copy'; }, 2500);
}));
