/* Homepage annotations, checked against index.html and the referenced local modules. */
window.xrayAnnotations = [
  {
    target: '.hero', label: 'Hero', tech: 'HTML, SVG, JavaScript',
    purpose: 'Introduces the site and links to the featured work.',
    detail: 'The inline stream SVG contains three paths. An inline script measures each path and moves circles along it with requestAnimationFrame. It pauses the animation off screen and leaves the circles still when reduced motion is requested.',
    source: 'public/index.html'
  },
  {
    target: '#skyline', label: 'New York skyline', tech: 'SVG, JavaScript',
    purpose: 'Shows an illustrated skyline that responds to New York daylight and weather.',
    detail: 'The inline script calculates the sun’s position from the date and updates the SVG colors every minute. skyline-weather.js reads the local weather file and adds weather effects when a recent reading is available.',
    source: 'public/index.html · public/skyline-weather.js'
  },
  {
    target: '#apps', label: 'Apps', tech: 'CSS Grid, video, JavaScript',
    purpose: 'Presents project cards, demo clips and links to write-ups.',
    detail: 'The homepage uses a responsive grid for cards. IntersectionObserver loads and plays nearby clips, with a play/pause button. The shared status script checks same-site status routes and leaves the original label when no answer is available.',
    source: 'public/index.html · public/status/check.js'
  },
  {
    target: '#work', label: 'Work', tech: 'HTML, CSS Grid, JavaScript',
    purpose: 'Summarizes professional work in a set of short entries.',
    detail: 'An inline script maps the wins array into heading and paragraph elements inside the wins container. CSS lays out the entries in a responsive grid.',
    source: 'public/index.html'
  },
  {
    target: '#stack', label: 'Stack', tech: 'HTML, JavaScript',
    purpose: 'Groups tools and reveals where each tool was used.',
    detail: 'The script turns list items with data-note into buttons. A live note below each group displays the selected item’s text and optional link. Only one note stays open at a time.',
    source: 'public/index.html'
  },
  {
    target: '.more', label: 'Earlier projects', tech: 'HTML, JavaScript, CSS Grid',
    purpose: 'Lists earlier projects with their year and a short description.',
    detail: 'The inline projects array supplies the year, title and description. The script renders these entries in the plist container, which uses a responsive grid.',
    source: 'public/index.html'
  },
  {
    target: '#github', label: 'GitHub activity', tech: 'Fetch, JSON, JavaScript',
    purpose: 'Shows recent activity from locally stored repository data.',
    detail: 'The homepage fetches github-activity.json, filters the entries and renders up to five repositories using DOM elements and textContent. The section stays hidden if there are no usable entries.',
    source: 'public/index.html · public/github-activity.json'
  },
  {
    target: '#contact', label: 'Contact', tech: 'HTML dialog, Fetch, JavaScript',
    purpose: 'Provides the shared contact form and footer links.',
    detail: 'The contact script opens a native dialog from the message link. It submits the form with fetch and displays field errors or a confirmation. The link leads to the contact page when the dialog enhancement is unavailable.',
    source: 'public/contact/box.js · public/index.html'
  }
];
