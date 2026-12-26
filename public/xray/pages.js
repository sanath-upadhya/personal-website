/* Inner-page annotations. Section numbers refer to direct children of <main>.
   The homepage keeps its original annotations in annotations.js. */
(() => {
  'use strict';
  const section = n => 'main > section:nth-of-type(' + n + ')';
  const entry = (target, label, tech, purpose, detail, files = '') =>
    ({ target: typeof target === 'number' ? section(target) : target, label, tech, purpose, detail, files });
  const pages = {
    '/post-mortems/': [
      entry('#texas-holdem', 'Poker case study', 'HTML, CSS', 'Explains the poker reliability incident.',
        'A semantic timeline and static figure describe the contributing factors and follow-up.', 'public/post-mortems/index.html · public/post-mortems/post-mortems.css'),
      entry('#churn-of-ages', 'Churn case study', 'HTML, CSS', 'Explains the Churn backup failure and the misleading alert.',
        'A timeline from the public PRs and a static figure describe the two causes and the follow-up.', 'public/post-mortems/index.html · public/post-mortems/post-mortems.css')
    ],
    '/readme/': [
      entry('#reviews', 'Code reviews', 'HTML, CSS', 'Explains review criteria.',
        'A static section links the review principle to the AI Agents write-up.', 'public/projects/project.css'),
      entry('#verification', 'Verification', 'HTML, CSS', 'Describes testing at several boundaries.',
        'The section connects deterministic rules with integration and browser checks.', 'public/readme/readme.css'),
      entry('#postmortems', 'Post-mortems', 'HTML, CSS', 'Describes learning from failures.',
        'The example links to the documented browser issue in the site build notes.', 'public/built-with-ai/index.html'),
      entry('#architecture', 'Architecture', 'HTML, CSS', 'Connects design principles to projects.',
        'The links open the project decision logs.', 'public/projects/project.css'),
      entry('#documentation', 'Documentation', 'HTML, CSS', 'Explains the role of review in AI-assisted work.',
        'The section links to the site build notes for the documented workflow.', 'public/built-with-ai/index.html')
    ],
    '/about/': [
      entry(2, 'Story', 'SVG, CSS, JavaScript', 'Connects the story to a moving illustration.',
        'trip.js compares paragraph positions with the picture and sets CSS properties for the illustration and place marker. Reduced motion leaves the still pictures visible.', 'public/about/trip.js · public/about/trip.svg · public/about/about.css'),
      entry(3, 'Shelf', 'HTML, SVG, CSS', 'Displays favorite books, games and movies.',
        'The shelf uses list items with CSS shapes and original inline SVG illustrations. The page contains the titles and artwork directly.', 'public/about/index.html · public/about/about.css'),
      entry(4, 'Places and game', 'SVG, JavaScript', 'Explores places on two maps and offers a guessing game.',
        'places.js selects the nearest map dot for pointer or keyboard focus. guess.js reads coordinates from the map entries and loads the game interface when Play is pressed.', 'public/about/places.js · public/about/guess.js · public/about/guess.css'),
      entry(5, 'Base Camp trek', 'SVG, JavaScript, CSS', 'Illustrates the climb to Everest Base Camp.',
        'trek.js loads the SVG drawing as the section approaches and uses scroll position to move the hiker and altitude display. The still drawing remains available with reduced motion.', 'public/about/trek.js · public/about/trek.svg · public/about/trek.css')
    ],
    '/experience/': [
      entry(2, 'Career timeline', 'HTML, CSS', 'Places jobs and degrees on a shared timeline.',
        'Each role has a text date for screen readers. The decorative track bars use inline left and width percentages against the 2014–2027 axis.', 'public/experience/experience.css')
    ],
    '/resume/': [
      entry(2, 'Skills', 'HTML, CSS', 'Groups technical skills by category.',
        'The page uses definition-style rows in a shared stack layout, with the resume stylesheet adjusting the presentation.', 'public/resume/resume.css · public/projects/project.css'),
      entry(3, 'Experience', 'HTML, CSS', 'Lists roles and their accomplishments.',
        'Ordered lists with the cv class hold each role, date and description. Other experience, projects and education use the same list pattern.', 'public/resume/resume.css')
    ],
    '/highlights/': [
      entry('.hl-me', 'Profile', 'HTML, CSS, JavaScript', 'Provides a compact recruiter view.',
        'The profile contains a definition list and resume links. highlights.js starts a quiet tab session and clears it when See the full site is selected.', 'public/highlights/highlights.css · public/highlights/highlights.js'),
      entry('[aria-labelledby="hl-apps"]', 'App summary', 'HTML, CSS Grid', 'Links to the three project write-ups.',
        'The app list is a three-column grid that stacks below 1100px. Each item contains its own description and links.', 'public/highlights/highlights.css')
    ],
    '/built-with-ai/': [
      entry(2, 'Design process', 'HTML, CSS', 'Shows the steps from pictures to a working page.',
        'The flow is an ordered list in the page. The shared project stylesheet supplies the section layout and built.css styles the process presentation.', 'public/built-with-ai/built.css · public/projects/project.css'),
      entry(3, 'Project chronology', 'HTML, CSS', 'Describes the site-building sequence.',
        'The chronology is written directly into the page as structured content, with page-specific styles layered on project.css.', 'public/built-with-ai/built.css'),
      entry(4, 'Editing decisions', 'HTML, CSS', 'Records what was changed or removed.',
        'The section uses the shared row and body styles to keep the explanation aligned with the other page bands.', 'public/projects/project.css')
    ],
    '/server-map/': [
      entry(2, 'Interactive map', 'HTML, CSS, JavaScript', 'Explores the components shown in the diagram.',
        'how.js uses the map entries to display the selected box and its description. The page also offers guided paths through the diagram.', 'public/server-map/how.js · public/server-map/how.css'),
      entry(3, 'Page lifecycle', 'HTML, CSS', 'Explains the publishing sequence in a readable list.',
        'The flow list is static HTML styled by how.css. It remains readable without the interactive map script.', 'public/server-map/how.css')
    ],
    '/status/': [
      entry(2, 'Service checks', 'JavaScript, Fetch', 'Displays the latest service results.',
        'status.js calls the shared siteStatus checker, updates each row and schedules another check every minute while the page is visible.', 'public/status/status.js · public/status/check.js'),
      entry(3, 'History', 'JSON, JavaScript, CSS', 'Shows daily availability for the last 90 days.',
        'history.js reads the same-site history file, builds daily bars and updates the summary for the selected day. Missing data is shown separately.', 'public/status/history.js · public/status/history.css'),
      entry(5, 'Practice drill', 'HTML dialog, JavaScript', 'Runs a pretend incident sequence.',
        'drill.js drives the dialog and its timed stages. The drill uses local content and labels the sequence as pretend.', 'public/status/drill.js · public/status/drill.css')
    ],
    '/accessibility/': [
      entry(2, 'Ways to use the site', 'HTML, CSS', 'Describes available accessibility controls.',
        'The page uses headings and structured rows to explain keyboard, motion and other interaction options. The text is present in HTML without scripts.', 'public/projects/project.css'),
      entry(4, 'Known gaps', 'HTML, CSS', 'Documents limitations of the current experience.',
        'The limitations are written as labeled rows using the shared stack styling. The page also links to the contact form for feedback.', 'public/projects/project.css')
    ],
    '/credits/': [
      entry(2, 'Credits list', 'HTML, JavaScript', 'Shows discovered lines and hints.',
        'The extras script fills the credits list from its line definitions and the browser’s saved discoveries.', 'public/extras/main.js · public/credits/index.html'),
      entry(3, 'After the credits', 'HTML, JavaScript', 'Shows the final extra’s progress.',
        'The extras script fills the final credits row using the saved achievement and boss state.', 'public/extras/main.js · public/extras/boss.js')
    ],
    '/contact/': [
      entry(1, 'Contact form', 'HTML forms, CSS', 'Provides a message form that works without JavaScript.',
        'The form submits its named fields to the same-site contact route using POST. Browser validation checks required fields before submission.', 'public/contact/contact.css')
    ],
    '/contact/sent/': [
      entry(1, 'Message confirmation', 'HTML, CSS', 'Confirms a successful form submission.',
        'This static result page provides links back to the homepage and apps. It shares the project stylesheet with the contact page.', 'public/projects/project.css')
    ],
    '/contact/not-sent/': [
      entry(1, 'Message result', 'HTML, CSS', 'Explains that the form was not sent.',
        'This static result page offers a route back to the contact form and uses the shared project styles.', 'public/projects/project.css')
    ],
    '/404.html': [
      entry(2, 'Camp game', 'SVG, JavaScript, CSS', 'Offers a short game on the not-found page.',
        'raid.js animates the board and handles keyboard or pointer moves. The SVG and initial game controls are in the page.', 'public/extras/raid.js · public/extras/raid.css'),
      entry(3, 'Recovery links', 'HTML, CSS', 'Provides routes back into the site.',
        'The links are ordinary anchors in a list styled by the shared project stylesheet.', 'public/projects/project.css')
    ],
    '/projects/ai-agents/': [
      entry(2, 'Agent groups', 'HTML, CSS', 'Groups the agent write-up by task.',
        'The page uses labeled rows and links to individual projects. The content is static HTML.', 'public/projects/project.css'),
      entry(3, 'Model and program diagram', 'Inline SVG, CSS', 'Illustrates how the program and model interact.',
        'The diagram is an inline SVG with an accessible description. Its frame can scroll horizontally on narrow screens.', 'public/projects/project.css'),
      entry(4, 'Implementation notes', 'HTML, CSS', 'Explains selected design decisions.',
        'An ordered list with the parts class presents the notes using the shared write-up styles.', 'public/projects/project.css'),
      entry('#decision-log', 'Decision log', 'HTML, CSS', 'Compares architectural choices.',
        'Native details and summary elements expand each record without JavaScript.', 'public/decision-log.css')
    ],
    '/projects/churn-of-ages/': [
      entry(2, 'Game overview', 'HTML, CSS', 'Describes the strategy game.',
        'The write-up uses a labeled row and readable body text for the game rules and progression.', 'public/projects/project.css'),
      entry(3, 'Rules diagram', 'Inline SVG, CSS', 'Illustrates the inputs and outputs of the rules.',
        'The inline SVG connects state, command and time to the rules and their outputs. The diagram has a text description for assistive technology.', 'public/projects/project.css'),
      entry('[aria-labelledby="state-explorer-title"]', 'State explorer', 'HTML, CSS, JavaScript',
        'Illustrates the states and conditions in a fixed game example.',
        'The explorer shows the chapter-one treasure lifecycle, independent rope shifts and separate camp and raid resumption examples.', 'public/state-explorer/data.js · public/state-explorer/explorer.js · public/state-explorer/explorer.css'),
      entry(5, 'Implementation notes', 'HTML, CSS', 'Explains selected design decisions.',
        'The parts list uses shared numbered write-up styles.', 'public/projects/project.css'),
      entry('#decision-log', 'Decision log', 'HTML, CSS', 'Compares architectural choices.',
        'Native details and summary elements expand each record without JavaScript.', 'public/decision-log.css'),
      entry('#post-mortem', 'Post-mortem', 'HTML, CSS', 'Links to the production case study.',
        'The short summary links directly to the corresponding case study.', 'public/post-mortems/index.html')
    ],
    '/projects/texas-holdem-poker/': [
      entry(2, 'Poker overview', 'HTML, CSS', 'Describes the poker site and its features.',
        'The write-up uses a labeled row and body text for the overview.', 'public/projects/project.css'),
      entry(3, 'Server diagram', 'Inline SVG, CSS', 'Illustrates the relationship between the browser and game servers.',
        'An inline SVG draws the connections and includes an accessible description. The diagram frame allows horizontal scrolling on phones.', 'public/projects/project.css'),
      entry('[aria-labelledby="state-explorer-title"]', 'State explorer', 'HTML, CSS, JavaScript',
        'Illustrates the states and conditions in a fixed game example.',
        'The explorer shows betting streets, actions, early endings and a separate shared-table recovery example.', 'public/state-explorer/data.js · public/state-explorer/explorer.js · public/state-explorer/explorer.css'),
      entry(5, 'Implementation notes', 'HTML, CSS', 'Explains selected design decisions.',
        'The parts list uses shared numbered write-up styles.', 'public/projects/project.css'),
      entry('#decision-log', 'Decision log', 'HTML, CSS', 'Compares architectural choices.',
        'Native details and summary elements expand each record without JavaScript.', 'public/decision-log.css'),
      entry('#post-mortem', 'Post-mortem', 'HTML, CSS', 'Links to the production case study.',
        'The short summary links directly to the corresponding case study.', 'public/post-mortems/index.html')
    ]
  };
  let path = location.pathname.replace(/index\.html$/, '');
  if (!path.endsWith('/') && path !== '/404.html') path += '/';
  if (document.querySelector('[data-raid]')) path = '/404.html';
  const list = pages[path];
  if (!list) return;
  const file = path === '/404.html' ? 'public/404.html' : 'public' + path + 'index.html';
  const footer = path === '/status/' ? null : entry('#contact', 'Contact footer', 'HTML dialog, JavaScript, Fetch',
    'Provides contact and site links.',
    'The shared contact script opens the message dialog and submits the form with fetch. Without the dialog enhancement the link opens the contact page.',
    'public/contact/box.js');
  window.xrayPageAnnotations = [...list, ...(footer ? [footer] : [])].map(({ files, ...item }) =>
    ({ ...item, source: [file, files].filter(Boolean).join(' · ') }));
})();
