// The "Send me a message" box in the footer of every page (the footer is in each page; its styles
// are in /footer.css). Loaded with defer at the end of each page.
{
  // The contact box: "Send me a message" opens the form in a <dialog>. It sends without leaving the
  // page; field problems from the sender go under each field (read out through aria-describedby).
  // Once a message is sent the box says so and closes itself after 3 seconds. Without the script
  // (or without <dialog> support) the button stays a link to the /contact/ page.
  const box = document.getElementById('contact-box');
  const form = document.getElementById('contact-form');
  const opener = document.getElementById('contact-open');
  if (box && box.showModal && form && opener && window.fetch && window.URLSearchParams) {
    const button = form.querySelector('.cb-send');
    const status = form.querySelector('.formstatus');
    const done = document.getElementById('contact-done');
    const count = document.getElementById('contact-count');
    const fields = ['name', 'email', 'message'];
    const said = {
      'slow-down': "You've sent a few messages in a short time. Please try again in a few minutes.",
      'busy': "The form has reached its limit for today. Please try again tomorrow, or reach me on LinkedIn.",
      'too-large': "That message is too long to send. Please shorten it."
    };
    let opened = 0, closer = 0;
    const clear = () => fields.forEach(f => {
      form.elements[f].removeAttribute('aria-invalid');
      document.getElementById('cb-' + f + '-err').textContent = '';
    });
    const reset = () => {
      clearInterval(closer);
      clear();
      status.textContent = '';
      button.disabled = false;
      button.textContent = 'Send message';
      form.hidden = false;
      done.hidden = true;
    };
    opener.addEventListener('click', e => {
      e.preventDefault();
      reset();
      opened = performance.now();
      box.showModal();
      form.elements.name.focus();
    });
    box.addEventListener('click', e => { if (e.target.closest('[data-close]')) box.close(); });
    box.addEventListener('close', () => { clearInterval(closer); opener.focus(); });
    const finish = () => {
      form.reset();
      form.hidden = true;
      done.hidden = false;
      document.getElementById('cb-done-title').focus();
      let left = 3;
      count.textContent = 'This closes in 3 seconds';
      closer = setInterval(() => {
        left -= 1;
        if (left <= 0) box.close();
        else count.textContent = 'This closes in ' + left + (left === 1 ? ' second' : ' seconds');
      }, 1000);
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (button.disabled) return;
      clear();
      form.elements.elapsed.value = Math.round(performance.now() - opened);
      button.disabled = true;
      button.textContent = 'Sending\u2026';
      status.textContent = '';
      const stop = new AbortController();
      const timer = setTimeout(() => stop.abort(), 20000);
      fetch(form.action, {method: 'POST', body: new URLSearchParams(new FormData(form)),
                          headers: {Accept: 'application/json'}, signal: stop.signal})
        .then(r => r.json().catch(() => ({})))
        .catch(() => ({}))
        .then(a => {
          clearTimeout(timer);
          button.disabled = false;
          button.textContent = 'Send message';
          if (!box.open) return;
          if (a.status === 'sent') {
            finish();
          } else if (a.status === 'invalid' && a.errors) {
            let first = null;
            fields.forEach(f => {
              if (!a.errors[f]) return;
              form.elements[f].setAttribute('aria-invalid', 'true');
              document.getElementById('cb-' + f + '-err').textContent = a.errors[f];
              first = first || form.elements[f];
            });
            status.textContent = 'Please check the marked fields.';
            if (first) first.focus();
          } else {
            status.textContent = said[a.status] ||
              "Sorry, that didn't go through. Please try again later, or reach me on LinkedIn.";
          }
        });
    });
  }
}
