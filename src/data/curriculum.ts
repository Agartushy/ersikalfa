export interface MentorInfo {
  id: string;
  username: string;
  name: string;
  title: string;
  series: string;
  specialty: string;
  avatar: string;
  accent: string;
  quote: string;
}

export interface AcademyLesson {
  id: string;
  module: string;
  order: number;
  title: string;
  duration: string;
  mentorId: string;
  summary: string;
  objectives: string[];
  explanation: string;
  starterHtml: string;
  starterCss: string;
  starterJs: string;
  challenge: string;
}

export interface HtmlDocItem {
  tag: string;
  category: 'Structure' | 'Text' | 'Media' | 'Forms' | 'Interactive';
  summary: string;
  attributes: string[];
  exampleHtml: string;
  exampleCss: string;
}

export interface LearningResourceItem {
  id: string;
  title: string;
  category: 'Starter Kit' | 'Layout Guide' | 'Accessibility' | 'Cheatsheet';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  readTime: string;
  html: string;
  css: string;
  js: string;
}

export const MENTORS: MentorInfo[] = [
  {
    id: 'luffy',
    username: 'luffy_dev',
    name: 'Monkey D. Luffy',
    title: 'Captain of Semantic HTML5',
    series: 'One Piece',
    specialty: 'Document Structure, Landmarks & Navigation',
    avatar: '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg',
    accent: '#E11D48',
    quote:
      'Every great voyage starts with solid landmarks. Build your HTML hull strong before hoisting CSS sails!',
  },
  {
    id: 'zoro',
    username: 'santoryu_css',
    name: 'Roronoa Zoro',
    title: 'Three-Sword Layout Master',
    series: 'One Piece',
    specialty: 'CSS Grid, Flexbox & Responsive Architecture',
    avatar: '/gallery/ronoroa%20zoro.jpg',
    accent: '#10B981',
    quote:
      'One sword for Flexbox, one for Grid, one for clean media queries. Zero wasted wrappers.',
  },
  {
    id: 'mikasa',
    username: 'mikasa_dom',
    name: 'Mikasa Ackerman',
    title: 'Forms & Accessibility Tactician',
    series: 'Attack on Titan',
    specialty: 'Semantic Forms, Labels, ARIA & Validation',
    avatar:
      '/gallery/Mikasa%20Ackerman%20Art%20-%20Attack%20on%20Titan_%20Wings%20of%20Freedom%20Art%20Gallery.jpg',
    accent: '#0EA5E9',
    quote:
      'Precision matters. Every input deserves an explicit label, clear focus ring, and reliable validation.',
  },
  {
    id: 'giorno',
    username: 'gold_experience',
    name: 'Giorno Giovanna',
    title: 'Typography & Component Architect',
    series: "JoJo's Bizarre Adventure",
    specialty: 'Editorial Typography, Cards & Design Systems',
    avatar: '/gallery/giorno%20giovanna%20png.jpg',
    accent: '#F59E0B',
    quote:
      'Give every element purpose and visual balance. Good design speaks without clutter.',
  },
  {
    id: 'ryuk',
    username: 'shinigami_js',
    name: 'Ryuk',
    title: 'Interactive DOM & Canvas Guide',
    series: 'Death Note',
    specialty: 'JavaScript Events, Canvas & Sandboxed Experiments',
    avatar: '/gallery/Riuk%20-%20Death%20note%20Illustration%20L_Vu.jpg',
    accent: '#A855F7',
    quote:
      'Static pages are boring—let us attach event listeners and bring the DOM to life!',
  },
];

export const ACADEMY_LESSONS: AcademyLesson[] = [
  {
    id: 'lesson-01-landmarks',
    module: 'Module 01 · Foundations',
    order: 1,
    title: 'Semantic HTML5 Document & Landmarks',
    duration: '12 min',
    mentorId: 'luffy',
    summary:
      'Replace generic nested <div> soup with meaningful <header>, <nav>, <main>, <article>, and <footer> landmarks.',
    objectives: [
      'Structure a page with a single <main> landmark',
      'Group navigation links inside <nav aria-label="...">',
      'Use proper heading hierarchy (<h1> followed by <h2>)',
    ],
    explanation:
      'Screen readers, search crawlers, and keyboard users rely on semantic HTML5 elements to understand your page layout immediately. Instead of wrapping everything in <div>, choose tags that describe the role of the content.',
    starterHtml: `<header class="site-header">
  <strong>Grand Line Log</strong>
  <nav aria-label="Main Navigation">
    <a href="#east-blue">East Blue</a>
    <a href="#water-seven">Water 7</a>
  </nav>
</header>
<main>
  <article>
    <h1>Charting Semantic Landmarks</h1>
    <p>Each landmark tells browsers and assistive tools exactly what section holds primary content.</p>
  </article>
</main>
<footer>
  <small>Voyage Log · Semantic HTML5</small>
</footer>`,
    starterCss: `body { margin: 0; font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; padding: 24px; }
.site-header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 16px; border-bottom: 1px solid #334155; }
nav { display: flex; gap: 16px; }
a { color: #38bdf8; text-decoration: none; font-size: 14px; }
main { padding: 28px 0; }
h1 { margin: 0 0 10px; font-size: 1.6rem; }
p { color: #cbd5e1; max-width: 55ch; line-height: 1.6; }
footer { border-top: 1px solid #334155; padding-top: 14px; color: #94a3b8; }`,
    starterJs: ``,
    challenge:
      'Add an <aside> element inside <main> listing two ship supplies using an unordered list <ul>.',
  },
  {
    id: 'lesson-02-typography-lists',
    module: 'Module 01 · Foundations',
    order: 2,
    title: 'Headings, Editorial Text & Structured Lists',
    duration: '10 min',
    mentorId: 'giorno',
    summary:
      'Learn when to use ordered lists <ol>, unordered lists <ul>, description lists <dl>, and <blockquote />.',
    objectives: [
      'Differentiate <ol>, <ul>, and <dl> for structured data',
      'Maintain a single <h1> per document',
      'Style readable line lengths (60–75ch)',
    ],
    explanation:
      'Clean typography starts in HTML. Description lists (<dl>, <dt>, <dd>) are ideal for key-value specifications, while <ol> conveys sequential steps.',
    starterHtml: `<main class="editorial">
  <h1>Shipyard Specification</h1>
  <p class="lead">Using semantic list elements creates clean structure without manual bullet characters.</p>
  <h2>Key Specifications</h2>
  <dl class="specs">
    <dt>Hull Material</dt><dd>Adam Wood</dd>
    <dt>Propulsion</dt><dd>Coup de Burst + Twin Paddles</dd>
    <dt>Navigation</dt><dd>Log Pose + Eternal Pose</dd>
  </dl>
</main>`,
    starterCss: `body { margin: 0; padding: 28px; background: #fafaf9; color: #1c1917; font-family: system-ui, sans-serif; }
.editorial { max-width: 600px; margin: 0 auto; }
h1 { margin: 0 0 8px; font-size: 1.8rem; }
.lead { color: #57534e; margin: 0 0 24px; }
h2 { font-size: 1.05rem; margin: 0 0 12px; }
.specs { display: grid; grid-template-columns: 140px 1fr; gap: 10px 16px; border-top: 1px solid #e7e5e4; padding-top: 14px; }
dt { font-weight: 600; color: #44403c; }
dd { margin: 0; color: #1c1917; }`,
    starterJs: ``,
    challenge:
      'Add a 3-step ordered list <ol> below the <dl> showing pre-departure checks.',
  },
  {
    id: 'lesson-03-forms-validation',
    module: 'Module 02 · Interactive Markup',
    order: 3,
    title: 'Accessible Forms, Labels & Native Validation',
    duration: '15 min',
    mentorId: 'mikasa',
    summary:
      'Build bulletproof forms using <label for>, required attributes, input types, and <fieldset> grouping.',
    objectives: [
      'Bind every <input> to a matching <label for="...">',
      'Use semantic input types (email, url, number)',
      'Handle submit events cleanly without full-page reloads',
    ],
    explanation:
      'Never use placeholder text as a substitute for <label>. Explicit labels increase click target size and ensure assistive technologies announce each field accurately.',
    starterHtml: `<form id="crewForm" class="panel">
  <h2>Crew Registry</h2>
  <div class="field">
    <label for="memberName">Member Name</label>
    <input id="memberName" type="text" required minlength="2" placeholder="Nami" />
  </div>
  <div class="field">
    <label for="memberEmail">Contact Email</label>
    <input id="memberEmail" type="email" required placeholder="nami@grandline.academy" />
  </div>
  <button type="submit">Register Member</button>
  <p id="formOut" aria-live="polite"></p>
</form>`,
    starterCss: `body { margin: 0; padding: 28px; background: #18181b; color: #f4f4f5; font-family: system-ui, sans-serif; }
.panel { max-width: 380px; margin: 0 auto; background: #27272a; padding: 22px; border-radius: 12px; border: 1px solid #3f3f46; }
h2 { margin: 0 0 16px; font-size: 1.2rem; }
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
label { font-size: 13px; font-weight: 600; }
input { padding: 9px 11px; border-radius: 8px; border: 1px solid #52525b; background: #18181b; color: #fff; }
button { width: 100%; padding: 10px; border-radius: 8px; border: none; background: #0ea5e9; color: #082f49; font-weight: 700; cursor: pointer; }
#formOut { margin: 12px 0 0; font-size: 13px; color: #38bdf8; }`,
    starterJs: `document.getElementById('crewForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('memberName').value;
  document.getElementById('formOut').textContent = 'Registered ' + name + ' successfully.';
});`,
    challenge:
      'Add a <select> dropdown for Crew Role (Navigator, Cook, Doctor) with its own <label>.',
  },
  {
    id: 'lesson-04-grid-flexbox',
    module: 'Module 03 · Layout Mastery',
    order: 4,
    title: 'Three-Sword CSS Grid & Flexbox Architecture',
    duration: '16 min',
    mentorId: 'zoro',
    summary:
      'Combine CSS Grid for 2D page layouts with Flexbox for 1D component alignment.',
    objectives: [
      'Use repeat(auto-fit, minmax(220px, 1fr)) for zero-media-query grids',
      'Align card internals vertically using flex-direction: column',
      'Keep spacing consistent with gap instead of hacky margins',
    ],
    explanation:
      'Grid excels at overarching page and card grids; Flexbox shines inside toolbars, headers, and button rows. Mastering both eliminates brittle float and positioning hacks.',
    starterHtml: `<section class="grid">
  <article class="card"><h3>Log Pose</h3><p>Tracks magnetic fields between islands.</p><button type="button">Inspect</button></article>
  <article class="card"><h3>Vivre Card</h3><p>Points toward allied crewmates across seas.</p><button type="button">Inspect</button></article>
  <article class="card"><h3>Den Den Mushi</h3><p>Long-range real-time voice communication.</p><button type="button">Inspect</button></article>
</section>`,
    starterCss: `body { margin: 0; padding: 24px; background: #052e16; color: #ecfdf5; font-family: system-ui, sans-serif; }
.grid { max-width: 820px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; }
.card { background: #064e3b; border: 1px solid #059669; border-radius: 12px; padding: 18px; display: flex; flex-direction: column; justify-content: space-between; gap: 12px; }
h3 { margin: 0; }
p { margin: 0; font-size: 14px; color: #a7f3d0; flex: 1; }
button { align-self: flex-start; background: #34d399; color: #022c22; border: none; border-radius: 6px; padding: 7px 14px; font-weight: 700; cursor: pointer; }`,
    starterJs: ``,
    challenge:
      'Make the first card span 2 columns on desktop using .card:first-child { grid-column: span 2; }.',
  },
  {
    id: 'lesson-05-dom-events',
    module: 'Module 04 · Dynamic Web',
    order: 5,
    title: 'Interactive DOM Events & Safe Text Rendering',
    duration: '14 min',
    mentorId: 'ryuk',
    summary:
      'Update the DOM dynamically using textContent and createElement instead of unsafe innerHTML string concatenation.',
    objectives: [
      'Attach addEventListener handlers cleanly',
      'Use textContent instead of innerHTML for user input',
      'Create and append elements safely with document.createElement',
    ],
    explanation:
      'Whenever you render user-supplied text in JavaScript, always assign element.textContent rather than element.innerHTML. That single habit prevents Cross-Site Scripting (XSS) bugs.',
    starterHtml: `<div class="app">
  <h2>Safe Note Board</h2>
  <form id="noteForm" class="row">
    <input id="noteInput" type="text" placeholder="Write a note..." required />
    <button type="submit">Add</button>
  </form>
  <ul id="noteList"></ul>
</div>`,
    starterCss: `body { margin: 0; padding: 28px; background: #09090b; color: #fafafa; font-family: system-ui, sans-serif; }
.app { max-width: 440px; margin: 0 auto; }
.row { display: flex; gap: 8px; margin-bottom: 16px; }
input { flex: 1; padding: 9px 12px; border-radius: 8px; border: 1px solid #3f3f46; background: #18181b; color: #fff; }
button { padding: 9px 16px; border-radius: 8px; border: none; background: #a855f7; color: #fff; font-weight: 600; cursor: pointer; }
ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
li { padding: 10px 12px; border-radius: 8px; background: #18181b; border: 1px solid #27272a; font-size: 14px; }`,
    starterJs: `const form = document.getElementById('noteForm');
const input = document.getElementById('noteInput');
const list = document.getElementById('noteList');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const li = document.createElement('li');
  li.textContent = input.value.trim();
  list.prepend(li);
  input.value = '';
});`,
    challenge:
      'Add a Clear All button that removes all child <li> nodes safely using list.replaceChildren().',
  },
];

export const HTML_REFERENCE_DOCS: HtmlDocItem[] = [
  {
    tag: '<main>',
    category: 'Structure',
    summary:
      'Represents the dominant content of the <body>. There should only be one visible <main> element per page.',
    attributes: ['id', 'class', 'aria-label'],
    exampleHtml: `<main>\n  <h1>Main Voyage Content</h1>\n  <p>Primary content lives inside this landmark.</p>\n</main>`,
    exampleCss: `main { padding: 24px; font-family: system-ui, sans-serif; background: #111827; color: #f8fafc; border-radius: 10px; }`,
  },
  {
    tag: '<article>',
    category: 'Structure',
    summary:
      'Self-contained composition intended to be independently distributable or reusable (blog post, project card, comment).',
    attributes: ['id', 'class'],
    exampleHtml: `<article class="post">\n  <h2>Grand Line Dispatch</h2>\n  <p>Standalone editorial card content.</p>\n</article>`,
    exampleCss: `.post { padding: 20px; border: 1px solid #334155; border-radius: 10px; background: #0f172a; color: #f8fafc; font-family: system-ui; }`,
  },
  {
    tag: '<nav>',
    category: 'Structure',
    summary:
      'Section of a page whose purpose is to provide navigation links, either within the document or to other pages.',
    attributes: ['aria-label', 'class'],
    exampleHtml: `<nav aria-label="Primary">\n  <a href="#academy">Academy</a>\n  <a href="#community">Community</a>\n</nav>`,
    exampleCss: `nav { display: flex; gap: 16px; padding: 14px; background: #1e293b; border-radius: 8px; } a { color: #38bdf8; text-decoration: none; font-family: system-ui; }`,
  },
  {
    tag: '<figure> & <figcaption>',
    category: 'Media',
    summary:
      'Encapsulates self-contained media such as illustrations, diagrams, or code listings with an optional caption.',
    attributes: ['class'],
    exampleHtml: `<figure>\n  <div class="box">Visual Diagram</div>\n  <figcaption>Figure 1: Sandboxed Iframe Architecture</figcaption>\n</figure>`,
    exampleCss: `figure { margin: 0; font-family: system-ui; color: #e2e8f0; } .box { padding: 28px; background: #1e293b; border-radius: 8px; text-align: center; } figcaption { margin-top: 8px; font-size: 13px; color: #94a3b8; }`,
  },
  {
    tag: '<form> & <label>',
    category: 'Forms',
    summary:
      'Interactive section for submitting user data. Always pair controls with <label for="..."> for accessibility.',
    attributes: ['action', 'method', 'novalidate'],
    exampleHtml: `<form>\n  <label for="u">Username</label>\n  <input id="u" type="text" required />\n  <button type="submit">Save</button>\n</form>`,
    exampleCss: `form { display: flex; gap: 8px; align-items: center; font-family: system-ui; color: #fff; } input { padding: 6px 10px; border-radius: 6px; border: 1px solid #475569; background: #0f172a; color: #fff; } button { padding: 7px 14px; border-radius: 6px; border: none; background: #e11d48; color: #fff; }`,
  },
  {
    tag: '<details> & <summary>',
    category: 'Interactive',
    summary:
      'Native disclosure widget that toggles additional content open and closed with zero JavaScript required.',
    attributes: ['open'],
    exampleHtml: `<details open>\n  <summary>View HTML5 Accessibility Tip</summary>\n  <p>Native disclosure elements work out of the box with keyboard navigation.</p>\n</details>`,
    exampleCss: `details { padding: 14px; background: #18181b; color: #f4f4f5; border: 1px solid #3f3f46; border-radius: 8px; font-family: system-ui; } summary { cursor: pointer; font-weight: 600; }`,
  },
  {
    tag: '<dialog>',
    category: 'Interactive',
    summary:
      'Native modal or non-modal dialog box with built-in backdrop, focus management, and Escape key closing.',
    attributes: ['open'],
    exampleHtml: `<dialog open>\n  <p>Native HTML Dialog Box</p>\n</dialog>`,
    exampleCss: `dialog { border: 1px solid #334155; border-radius: 10px; background: #0f172a; color: #f8fafc; padding: 18px 24px; font-family: system-ui; }`,
  },
  {
    tag: '<picture>',
    category: 'Media',
    summary:
      'Provides multiple <source> media queries or formats (WebP/AVIF + fallback <img>) for art direction and performance.',
    attributes: ['media', 'srcset', 'type'],
    exampleHtml: `<p>Use <code>&lt;picture&gt;</code> with <code>&lt;source srcset="..."&gt;</code> and a fallback <code>&lt;img alt="..."&gt;</code>.</p>`,
    exampleCss: `p { font-family: system-ui; color: #e2e8f0; } code { background: #1e293b; padding: 2px 6px; border-radius: 4px; }`,
  },
];

export const LEARNING_RESOURCES: LearningResourceItem[] = [
  {
    id: 'res-semantic-boilerplate',
    title: 'Production HTML5 Document Starter',
    category: 'Starter Kit',
    level: 'Beginner',
    readTime: '4 min',
    description:
      'Clean baseline document with viewport meta, OpenGraph tags, semantic landmarks, and accessible skip-to-content link.',
    html: `<a class="skip" href="#main">Skip to main content</a>
<header><strong>Starter App</strong></header>
<main id="main">
  <h1>Ready for Production</h1>
  <p>Includes accessible landmarks and responsive CSS reset.</p>
</main>`,
    css: `*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #0b0f17; color: #f8fafc; padding: 24px; }
.skip { position: absolute; left: -9999px; }
.skip:focus { position: static; display: inline-block; margin-bottom: 12px; color: #38bdf8; }`,
    js: ``,
  },
  {
    id: 'res-responsive-bento',
    title: 'CSS Grid Bento & Responsive Gutters',
    category: 'Layout Guide',
    level: 'Intermediate',
    readTime: '7 min',
    description:
      'Modern asymmetric bento card layout with zero media queries using CSS Grid auto-fit and minmax.',
    html: `<div class="grid">
  <div class="box span2">Featured Module</div>
  <div class="box">Metric A</div>
  <div class="box">Metric B</div>
</div>`,
    css: `body { margin: 0; padding: 24px; background: #09090b; color: #fff; font-family: system-ui; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; }
.box { background: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 20px; }
.span2 { grid-column: span 2; background: #1e1b4b; border-color: #4338ca; }`,
    js: ``,
  },
  {
    id: 'res-wcag-checklist',
    title: 'Accessible Contrast & Keyboard Focus Patterns',
    category: 'Accessibility',
    level: 'Intermediate',
    readTime: '6 min',
    description:
      'Essential focus-visible outlines, ARIA live announcements, and 4.5:1 contrast pairings for interactive UI.',
    html: `<button class="cta" type="button">Keyboard Focusable Action</button>`,
    css: `body { margin: 0; padding: 32px; background: #09090b; font-family: system-ui; }
.cta { padding: 12px 20px; border-radius: 8px; border: none; background: #e11d48; color: #fff; font-weight: 600; cursor: pointer; }
.cta:focus-visible { outline: 3px solid #38bdf8; outline-offset: 3px; }`,
    js: ``,
  },
  {
    id: 'res-iframe-security',
    title: 'Sandboxed Iframe Rendering Cheatsheet',
    category: 'Cheatsheet',
    level: 'Advanced',
    readTime: '5 min',
    description:
      'How to isolate user-authored HTML/CSS/JS inside sandbox="allow-scripts" without exposing cookies or parent DOM.',
    html: `<section class="note">
  <h2>Iframe Sandbox Isolation</h2>
  <p>Never combine <code>allow-scripts</code> with <code>allow-same-origin</code> when rendering untrusted user code.</p>
</section>`,
    css: `body { margin: 0; padding: 24px; background: #0f172a; color: #e2e8f0; font-family: system-ui; }
.note { border: 1px solid #334155; border-radius: 10px; padding: 20px; }
code { background: #1e293b; padding: 2px 6px; border-radius: 4px; color: #38bdf8; }`,
    js: ``,
  },
];

export const PROJECT_CATEGORIES = [
  'Personal Websites',
  'Anime Websites',
  'Portfolios',
  'Landing Pages',
  'Forms',
  'UI Components',
  'Experiments',
  'Educational Examples',
] as const;

export const PRESET_AVATARS = [
  {
    label: 'Monkey D. Luffy',
    url: '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg',
  },
  {
    label: 'Roronoa Zoro',
    url: '/gallery/ronoroa%20zoro.jpg',
  },
  {
    label: 'Mikasa Ackerman',
    url: '/gallery/Mikasa%20Ackerman%20Art%20-%20Attack%20on%20Titan_%20Wings%20of%20Freedom%20Art%20Gallery.jpg',
  },
  {
    label: 'Giorno Giovanna',
    url: '/gallery/giorno%20giovanna%20png.jpg',
  },
  {
    label: 'Ryuk',
    url: '/gallery/Riuk%20-%20Death%20note%20Illustration%20L_Vu.jpg',
  },
  {
    label: 'Rick & Morty',
    url: '/gallery/Rick%20and%20Morty%20HQ%20Resource%2C%20Rick%20and%20Morty%2C%20%20png.jpg',
  },
];
