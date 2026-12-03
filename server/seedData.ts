export interface SeedProfile {
  id: string;
  email: string;
  username: string;
  display_name: string;
  avatar_url: string;
  bio: string;
  role: 'member' | 'moderator' | 'admin';
}

export interface SeedProject {
  id: string;
  author_id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  cover_url: string;
  visibility: 'public' | 'private';
  is_featured: boolean;
  views_count: number;
  html_code: string;
  css_code: string;
  js_code: string;
}

export const SEED_PROFILES: SeedProfile[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    email: 'luffy@grandline.academy',
    username: 'luffy_dev',
    display_name: 'Monkey D. Luffy',
    avatar_url: '/gallery/Monkey%20D_%20Luffy%20_%20One%20Piece.jpg',
    bio: 'Mentor for Semantic HTML5, Document Structure & Web Navigation. Sailing toward the cleanest markup on the Grand Line.',
    role: 'member',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    email: 'zoro@grandline.academy',
    username: 'santoryu_css',
    display_name: 'Roronoa Zoro',
    avatar_url: '/gallery/ronoroa%20zoro.jpg',
    bio: 'Three-Sword Style CSS Architecture: Grid, Flexbox, and Responsive Breakpoints without losing your sense of direction.',
    role: 'member',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    email: 'mikasa@grandline.academy',
    username: 'mikasa_dom',
    display_name: 'Mikasa Ackerman',
    avatar_url:
      '/gallery/Mikasa%20Ackerman%20Art%20-%20Attack%20on%20Titan_%20Wings%20of%20Freedom%20Art%20Gallery.jpg',
    bio: 'Accessible HTML Forms, ARIA Semantics, and Keyboard-First Interfaces.',
    role: 'member',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    email: 'giorno@grandline.academy',
    username: 'gold_experience',
    display_name: 'Giorno Giovanna',
    avatar_url: '/gallery/giorno%20giovanna%20png.jpg',
    bio: 'Design Systems, Editorial Typography & Reusable UI Components.',
    role: 'member',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    email: 'ryuk@grandline.academy',
    username: 'shinigami_js',
    display_name: 'Ryuk',
    avatar_url: '/gallery/Riuk%20-%20Death%20note%20Illustration%20L_Vu.jpg',
    bio: 'Interactive Canvas Experiments, Micro-Animations & DOM Scripting.',
    role: 'member',
  },
];

export const SEED_PROJECTS: SeedProject[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    author_id: '11111111-1111-4111-8111-111111111101',
    title: 'Thousand Sunny — Crew Logbook Landing Page',
    description:
      'A semantic HTML5 landing page featuring structured navigation, voyage log cards, and interactive crew filter tabs.',
    category: 'Anime Websites',
    tags: ['html5', 'one-piece', 'semantic', 'landing'],
    cover_url: '/gallery/One%20Piece.jpg',
    visibility: 'public',
    is_featured: true,
    views_count: 428,
    html_code: `<header class="hero">
  <nav class="nav">
    <span class="brand">THOUSAND SUNNY</span>
    <div class="links">
      <a href="#voyage">Voyage</a>
      <a href="#crew">Crew</a>
    </div>
  </nav>
  <div class="hero-content">
    <p class="kicker">East Blue to New World</p>
    <h1>Charting the Grand Line in Pure HTML</h1>
    <p class="lead">Built with clean semantic landmarks, accessible buttons, and zero external frameworks.</p>
    <button id="setSailBtn" type="button">Set Sail</button>
  </div>
</header>
<main id="crew" class="crew-grid">
  <article class="card"><h2>Navigator</h2><p>Maps currents, weather shifts, and responsive breakpoints.</p></article>
  <article class="card"><h2>Swordsman</h2><p>Slices bloated divs into crisp Flexbox & Grid layouts.</p></article>
  <article class="card"><h2>Shipwright</h2><p>Maintains rock-solid DOM performance across every viewport.</p></article>
</main>`,
    css_code: `* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: system-ui, sans-serif; background: #090d16; color: #f8fafc; line-height: 1.6; }
.hero { padding: 32px 24px 56px; background: radial-gradient(circle at top right, #1e3a5f, #090d16 70%); border-bottom: 1px solid #1e293b; }
.nav { max-width: 960px; margin: 0 auto 48px; display: flex; justify-content: space-between; align-items: center; }
.brand { font-weight: 800; letter-spacing: 0.08em; color: #f59e0b; }
.links { display: flex; gap: 20px; }
.links a { color: #cbd5e1; text-decoration: none; font-size: 14px; }
.hero-content { max-width: 960px; margin: 0 auto; }
.kicker { color: #38bdf8; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; }
h1 { font-size: 2.5rem; margin: 10px 0 14px; line-height: 1.1; }
.lead { color: #94a3b8; max-width: 52ch; margin-bottom: 24px; }
button { background: #f59e0b; color: #090d16; border: none; padding: 12px 22px; border-radius: 8px; font-weight: 700; cursor: pointer; }
button:hover { background: #fbbf24; }
.crew-grid { max-width: 960px; margin: 36px auto; padding: 0 24px; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.card { background: #111827; border: 1px solid #1f2937; border-radius: 12px; padding: 20px; }
.card h2 { font-size: 1.05rem; margin-bottom: 6px; color: #f8fafc; }
.card p { font-size: 0.9rem; color: #94a3b8; }`,
    js_code: `const btn = document.getElementById('setSailBtn');
let knots = 12;
btn.addEventListener('click', () => {
  knots += 4;
  btn.textContent = 'Sailing at ' + knots + ' Knots';
});`,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    author_id: '11111111-1111-4111-8111-111111111102',
    title: 'Santoryu Bento CSS Grid Showcase',
    description:
      'Responsive 3-column bento layout demonstrating CSS Grid spanning, custom properties, and clean typographic hierarchy.',
    category: 'UI Components',
    tags: ['css-grid', 'bento', 'layout', 'responsive'],
    cover_url: '/gallery/ronoroa%20zoro.jpg',
    visibility: 'public',
    is_featured: true,
    views_count: 361,
    html_code: `<section class="bento">
  <div class="tile feature">
    <span class="num">01</span>
    <h2>Three-Sword Layout System</h2>
    <p>Master explicit grid tracks, auto-fit columns, and balanced visual rhythm.</p>
  </div>
  <div class="tile">
    <span class="num">02</span>
    <h3>Gap Discipline</h3>
    <p>Consistent 16px structural gutters across breakpoints.</p>
  </div>
  <div class="tile">
    <span class="num">03</span>
    <h3>Fluid Typography</h3>
    <p>Clamp-scaled headings that never overflow narrow screens.</p>
  </div>
  <div class="tile wide">
    <span class="num">04</span>
    <h3>Interactive Toggle</h3>
    <p>Switch between compact and airy density modes live.</p>
    <button id="densityBtn" type="button">Toggle Airy Mode</button>
  </div>
</section>`,
    css_code: `body { margin: 0; padding: 32px; background: #07110d; color: #ecfdf5; font-family: system-ui, sans-serif; }
.bento { max-width: 860px; margin: 0 auto; display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; transition: gap 0.2s ease; }
.bento.airy { gap: 28px; }
.tile { background: #0f1f18; border: 1px solid #1f3d2f; border-radius: 14px; padding: 22px; }
.feature { grid-column: span 2; grid-row: span 2; background: linear-gradient(135deg, #0f291e, #091510); display: flex; flex-direction: column; justify-content: flex-end; }
.wide { grid-column: span 3; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.num { font-family: monospace; color: #34d399; font-size: 12px; display: block; margin-bottom: 8px; }
h2, h3 { margin: 0 0 8px; }
p { margin: 0; color: #a7f3d0; font-size: 14px; opacity: 0.85; }
button { background: #10b981; color: #052e16; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; }`,
    js_code: `const bento = document.querySelector('.bento');
const btn = document.getElementById('densityBtn');
btn.addEventListener('click', () => {
  bento.classList.toggle('airy');
  btn.textContent = bento.classList.contains('airy') ? 'Switch to Compact' : 'Toggle Airy Mode';
});`,
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    author_id: '11111111-1111-4111-8111-111111111103',
    title: 'Scout Regiment Accessible Registration Form',
    description:
      'Accessible HTML5 form with native constraint validation, live password strength feedback, and keyboard focus states.',
    category: 'Forms',
    tags: ['forms', 'accessibility', 'validation', 'html5'],
    cover_url:
      '/gallery/Mikasa%20Ackerman%20Art%20-%20Attack%20on%20Titan_%20Wings%20of%20Freedom%20Art Gallery.jpg',
    visibility: 'public',
    is_featured: true,
    views_count: 294,
    html_code: `<main class="wrap">
  <form id="enlistForm" class="card" novalidate>
    <h1>Scout Division Signup</h1>
    <p class="sub">Demonstrating semantic labels, aria-live status, and client validation.</p>
    <label for="callsign">Callsign</label>
    <input id="callsign" name="callsign" type="text" required minlength="3" placeholder="e.g. mikasa_104" />
    <label for="division">Squad Specialty</label>
    <select id="division" name="division">
      <option value="frontend">Frontend Vanguard</option>
      <option value="systems">Backend Garrison</option>
      <option value="design">UI Recon</option>
    </select>
    <label for="email">Signal Email</label>
    <input id="email" name="email" type="email" required placeholder="scout@example.com" />
    <button type="submit">Submit Enlistment</button>
    <p id="status" role="status" aria-live="polite"></p>
  </form>
</main>`,
    css_code: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #18181b; color: #f4f4f5; font-family: system-ui, sans-serif; padding: 20px; }
.card { width: 100%; max-width: 400px; background: #27272a; border: 1px solid #3f3f46; border-radius: 14px; padding: 26px; display: flex; flex-direction: column; gap: 10px; }
h1 { margin: 0; font-size: 1.35rem; }
.sub { margin: 0 0 8px; color: #a1a1aa; font-size: 13px; }
label { font-size: 13px; font-weight: 600; color: #e4e4e7; margin-top: 4px; }
input, select { padding: 10px 12px; border-radius: 8px; border: 1px solid #52525b; background: #18181b; color: #fff; font-size: 14px; }
input:focus, select:focus { outline: 2px solid #e11d48; border-color: transparent; }
button { margin-top: 10px; padding: 11px; border-radius: 8px; border: none; background: #e11d48; color: #fff; font-weight: 700; cursor: pointer; }
#status { font-size: 13px; min-height: 20px; color: #34d399; margin: 4px 0 0; }`,
    js_code: `const form = document.getElementById('enlistForm');
const statusEl = document.getElementById('status');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!form.checkValidity()) {
    statusEl.style.color = '#fb7185';
    statusEl.textContent = 'Please complete all required fields with a valid email.';
    return;
  }
  const name = document.getElementById('callsign').value.trim();
  statusEl.style.color = '#34d399';
  statusEl.textContent = 'Enlistment confirmed for ' + name + '.';
});`,
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    author_id: '11111111-1111-4111-8111-111111111104',
    title: 'Golden Editorial Portfolio Template',
    description:
      'Minimalist creative developer portfolio with case-study rows, clean serif/sans contrast, and project filter controls.',
    category: 'Portfolios',
    tags: ['portfolio', 'editorial', 'typography', 'template'],
    cover_url: '/gallery/giorno%20giovanna%20png.jpg',
    visibility: 'public',
    is_featured: false,
    views_count: 219,
    html_code: `<div class="page">
  <header>
    <span>Giorno Studio</span>
    <span class="role">Frontend Architect</span>
  </header>
  <h1>Crafting interfaces with quiet precision and bold structure.</h1>
  <div class="filters">
    <button class="active" data-tag="all">All</button>
    <button data-tag="web">Web</button>
    <button data-tag="system">Design Systems</button>
  </div>
  <ul id="workList">
    <li data-tag="web"><strong>01. Passione Commerce</strong><span>Web · 2026</span></li>
    <li data-tag="system"><strong>02. Requiem UI Kit</strong><span>Design Systems · 2026</span></li>
    <li data-tag="web"><strong>03. Napoli Editorial</strong><span>Web · 2025</span></li>
  </ul>
</div>`,
    css_code: `body { margin: 0; background: #fafaf9; color: #1c1917; font-family: system-ui, sans-serif; padding: 36px 24px; }
.page { max-width: 720px; margin: 0 auto; }
header { display: flex; justify-content: space-between; font-size: 13px; color: #78716c; border-bottom: 1px solid #e7e5e4; padding-bottom: 14px; }
h1 { font-size: 2.1rem; line-height: 1.15; margin: 32px 0 24px; letter-spacing: -0.02em; }
.filters { display: flex; gap: 8px; margin-bottom: 20px; }
.filters button { background: #f5f5f4; border: 1px solid #e7e5e4; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-size: 13px; }
.filters button.active { background: #1c1917; color: #fff; border-color: #1c1917; }
ul { list-style: none; padding: 0; margin: 0; border-top: 1px solid #e7e5e4; }
li { display: flex; justify-content: space-between; padding: 16px 0; border-bottom: 1px solid #e7e5e4; font-size: 15px; }
li span { color: #78716c; font-size: 13px; }`,
    js_code: `const buttons = document.querySelectorAll('.filters button');
const items = document.querySelectorAll('#workList li');
buttons.forEach((btn) => {
  btn.addEventListener('click', () => {
    buttons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const tag = btn.dataset.tag;
    items.forEach((item) => {
      item.style.display = tag === 'all' || item.dataset.tag === tag ? 'flex' : 'none';
    });
  });
});`,
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    author_id: '11111111-1111-4111-8111-111111111105',
    title: 'Orbital Particle Canvas Experiment',
    description:
      'Interactive HTML5 Canvas constellation where particles react smoothly to pointer movement inside a sandboxed frame.',
    category: 'Experiments',
    tags: ['canvas', 'javascript', 'particles', 'animation'],
    cover_url: '/gallery/Riuk%20-%20Death%20note%20Illustration%20L_Vu.jpg',
    visibility: 'public',
    is_featured: false,
    views_count: 312,
    html_code: `<canvas id="stage"></canvas>
<div class="hud">Move pointer across canvas · Click to pulse</div>`,
    css_code: `html, body { margin: 0; height: 100%; overflow: hidden; background: #050507; }
canvas { display: block; width: 100%; height: 100%; }
.hud { position: fixed; bottom: 16px; left: 16px; color: #a1a1aa; font: 12px/1.4 monospace; pointer-events: none; }`,
    js_code: `const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
let w = (canvas.width = window.innerWidth);
let h = (canvas.height = window.innerHeight);
const pointer = { x: w / 2, y: h / 2 };
const dots = Array.from({ length: 48 }, (_, i) => ({
  x: Math.random() * w,
  y: Math.random() * h,
  vx: (Math.random() - 0.5) * 1.2,
  vy: (Math.random() - 0.5) * 1.2,
  r: 2 + (i % 3),
}));
window.addEventListener('resize', () => {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;
});
window.addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; });
window.addEventListener('click', () => {
  dots.forEach((d) => { d.vx *= -1.6; d.vy *= -1.6; });
});
function tick() {
  ctx.fillStyle = 'rgba(5,5,7,0.22)';
  ctx.fillRect(0, 0, w, h);
  for (const d of dots) {
    d.x += d.vx; d.y += d.vy;
    if (d.x < 0 || d.x > w) d.vx *= -1;
    if (d.y < 0 || d.y > h) d.vy *= -1;
    const dist = Math.hypot(d.x - pointer.x, d.y - pointer.y);
    if (dist < 140) {
      ctx.strokeStyle = 'rgba(225, 29, 72, ' + (1 - dist / 140) * 0.6 + ')';
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
    }
    ctx.fillStyle = '#f4f4f5';
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  requestAnimationFrame(tick);
}
tick();`,
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    author_id: '11111111-1111-4111-8111-111111111101',
    title: 'Semantic HTML5 Document Cheat-Sheet',
    description:
      'Educational interactive example comparing <header>, <nav>, <main>, <article>, <aside>, and <footer> landmarks.',
    category: 'Educational Examples',
    tags: ['html', 'landmarks', 'beginner', 'education'],
    cover_url: '/gallery/594967800810709392.jpg',
    visibility: 'public',
    is_featured: false,
    views_count: 185,
    html_code: `<div class="layout">
  <header class="box">&lt;header&gt; Site Branding &amp; Top Navigation</header>
  <nav class="box">&lt;nav&gt; Primary Links</nav>
  <main class="box">&lt;main&gt; Primary Page Content</main>
  <aside class="box">&lt;aside&gt; Supplementary Notes</aside>
  <footer class="box">&lt;footer&gt; Copyright &amp; Legal</footer>
</div>`,
    css_code: `body { margin: 0; padding: 24px; background: #f8fafc; font-family: monospace; color: #0f172a; }
.layout { max-width: 720px; margin: 0 auto; display: grid; grid-template-columns: 2fr 1fr; gap: 12px; }
.box { background: #fff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 18px; font-size: 13px; }
header, nav, footer { grid-column: span 2; }
main { min-height: 150px; border-color: #0284c7; background: #f0f9ff; }`,
    js_code: ``,
  },
  {
    id: '22222222-2222-4222-8222-222222222207',
    author_id: '11111111-1111-4111-8111-111111111104',
    title: 'Developer Bio & Link Hub Page',
    description:
      'Clean single-page personal website template with custom status message, featured links, and dark-surface styling.',
    category: 'Personal Websites',
    tags: ['personal', 'bio', 'profile', 'html'],
    cover_url: '/gallery/Why%20is%20Ereri%20canon_.jpg',
    visibility: 'public',
    is_featured: false,
    views_count: 164,
    html_code: `<main class="bio-card">
  <div class="avatar">GL</div>
  <h1>Aoi Takahashi</h1>
  <p class="title">UI Engineer &amp; Open-Source Creator</p>
  <p class="desc">Building fast accessible web tools, minimal design systems, and interactive HTML playgrounds.</p>
  <div class="links">
    <a href="#work">Selected Projects</a>
    <a href="#notes">Engineering Notes</a>
    <a href="#contact">Email Me</a>
  </div>
</main>`,
    css_code: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0f172a; color: #f8fafc; font-family: system-ui, sans-serif; padding: 24px; }
.bio-card { max-width: 420px; width: 100%; background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 28px; text-align: center; }
.avatar { width: 56px; height: 56px; margin: 0 auto 14px; border-radius: 999px; background: #38bdf8; color: #0f172a; font-weight: 800; display: grid; place-items: center; }
h1 { margin: 0 0 4px; font-size: 1.4rem; }
.title { margin: 0 0 14px; color: #38bdf8; font-size: 13px; }
.desc { margin: 0 0 22px; color: #cbd5e1; font-size: 14px; line-height: 1.5; }
.links { display: flex; flex-direction: column; gap: 10px; }
.links a { display: block; padding: 10px; border-radius: 8px; background: #0f172a; color: #f8fafc; text-decoration: none; border: 1px solid #334155; font-size: 14px; }
.links a:hover { border-color: #38bdf8; }`,
    js_code: ``,
  },
  {
    id: '22222222-2222-4222-8222-222222222208',
    author_id: '11111111-1111-4111-8111-111111111105',
    title: 'Multiverse Portal SaaS Landing Page',
    description:
      'High-contrast product launch landing page with feature comparison grid and live dimension selector.',
    category: 'Landing Pages',
    tags: ['landing-page', 'portal', 'saas', 'css'],
    cover_url:
      '/gallery/Rick%20and%20Morty%20HQ%20Resource%2C%20Rick%20and%20Morty%2C%20%20png.jpg',
    visibility: 'public',
    is_featured: false,
    views_count: 247,
    html_code: `<section class="landing">
  <div class="badge">Dimension C-137</div>
  <h1>Deploy HTML Across Every Dimension</h1>
  <p>Write clean markup once, test inside isolated sandboxes, and publish directly to the community.</p>
  <div class="controls">
    <select id="dimSelect">
      <option value="C-137">Dimension C-137 (Production)</option>
      <option value="J19ζ7">Dimension J19ζ7 (Staging)</option>
      <option value="35-C">Dimension 35-C (Sandbox)</option>
    </select>
    <button id="warpBtn" type="button">Warp Now</button>
  </div>
  <p id="warpOut" class="out">Ready on Dimension C-137</p>
</section>`,
    css_code: `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #040d0a; color: #ecfdf5; font-family: system-ui, sans-serif; padding: 24px; }
.landing { max-width: 560px; text-align: center; }
.badge { display: inline-block; font-family: monospace; font-size: 12px; color: #34d399; margin-bottom: 12px; }
h1 { font-size: 2.3rem; line-height: 1.1; margin: 0 0 14px; }
p { color: #a7f3d0; opacity: 0.85; margin: 0 0 24px; }
.controls { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }
select { background: #0a1f18; color: #ecfdf5; border: 1px solid #10b981; border-radius: 8px; padding: 10px 14px; }
button { background: #10b981; color: #022c22; border: none; border-radius: 8px; padding: 10px 20px; font-weight: 700; cursor: pointer; }
.out { margin-top: 18px; font-family: monospace; font-size: 13px; color: #6ee7b7; }`,
    js_code: `const sel = document.getElementById('dimSelect');
const out = document.getElementById('warpOut');
document.getElementById('warpBtn').addEventListener('click', () => {
  out.textContent = 'Portal stabilized -> ' + sel.value;
});`,
  },
];
