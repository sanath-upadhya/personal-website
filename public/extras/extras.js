// Starts the hidden extras (/extras/main.js) once the page has finished loading, so they never
// slow the page down. Every page loads this with <script src="/extras/extras.js" defer></script>.
(() => {
  // A quiet visit, started by the quick view for recruiters (/highlights/), leaves all of it out.
  try { if (sessionStorage.getItem('quiet') === '1') return; } catch (e) { /* ignore */ }
  const go = () => {
    const s = document.createElement('script');
    s.src = '/extras/main.js';
    document.body.append(s);
    // the site's calendar: festival and fun-day moments (/calendar/today.js)
    const c = document.createElement('script');
    c.src = '/calendar/today.js';
    document.body.append(c);
  };
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
})();
