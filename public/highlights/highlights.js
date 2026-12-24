// The quick view for recruiters (/highlights/). Opening it starts a quiet visit: for the rest of
// this tab's visit the other pages leave out the hidden extras, the calendar touches and the
// floating Terminal and Jump to buttons (see /extras/extras.js, /terminal.js and /cmdk.js).
// "See the full site" ends it, and so does closing the tab (it's kept in sessionStorage, key
// "quiet"). Nothing is sent anywhere.
(() => {
  try { sessionStorage.setItem('quiet', '1'); } catch (e) { /* ignore */ }
  document.querySelectorAll('[data-quiet-off]').forEach((a) => a.addEventListener('click', () => {
    try { sessionStorage.removeItem('quiet'); } catch (e) { /* ignore */ }
  }));
})();
