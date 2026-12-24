// Starts the hidden extras (/extras/main.js) once the page has finished loading, so they never
// slow the page down. Every page loads this with <script src="/extras/extras.js" defer></script>.
(() => {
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
