// All page behaviour. Bundled to an external file so the strict CSP (script-src 'self') holds.
document.documentElement.classList.remove('no-js');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = <T extends Element>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/* 1. Signal field: a dot grid that bends toward the cursor. */
function field() {
  const c = document.getElementById('field') as HTMLCanvasElement | null;
  const ctx = c?.getContext('2d');
  if (!c || !ctx) return;
  let w = 0, h = 0, dots: { x: number; y: number }[] = [];
  const m = { x: -9999, y: -9999 };
  const gap = 34, dpr = Math.min(devicePixelRatio || 1, 2);
  const size = () => {
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dots = [];
    for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) dots.push({ x, y });
  };
  const draw = (t: number) => {
    ctx.clearRect(0, 0, w, h);
    for (const d of dots) {
      const dx = m.x - d.x, dy = m.y - d.y, dist = Math.hypot(dx, dy);
      const pull = Math.max(0, 1 - dist / 220);
      const wave = still ? 0 : Math.sin(t / 1400 + d.x / 140 + d.y / 180) * 0.5 + 0.5;
      const x = d.x + dx * pull * 0.18, y = d.y + dy * pull * 0.18;
      ctx.fillStyle = pull > 0.02 ? `rgba(255,176,32,${0.25 + pull * 0.7})` : `rgba(255,255,255,${0.05 + wave * 0.06})`;
      ctx.fillRect(x, y, 1.6 + pull * 2, 1.6 + pull * 2);
    }
    if (!still) requestAnimationFrame(draw);
  };
  addEventListener('resize', size);
  addEventListener('pointermove', (e) => { m.x = e.clientX; m.y = e.clientY; if (still) draw(0); });
  addEventListener('pointerleave', () => { m.x = m.y = -9999; });
  size(); requestAnimationFrame(draw);
}

/* 2. Headline decrypts from noise into text. */
function decrypt() {
  if (still) return;
  const glyphs = '!<>-_\\/[]{}=+*^?#01';
  $$<HTMLElement>('[data-decrypt]').forEach((el, i) => {
    const text = el.textContent || '';
    el.setAttribute('aria-label', text);
    let frame = 0;
    const total = 26 + i * 10;
    const tick = () => {
      const done = Math.floor((frame / total) * text.length);
      el.textContent = [...text].map((ch, k) => (k < done || ch === ' ' ? ch : glyphs[(Math.random() * glyphs.length) | 0])).join('');
      if (frame++ < total) requestAnimationFrame(tick); else el.textContent = text;
    };
    tick();
  });
}

/* 3. Status console types a short, true activity log. */
function consoleLog() {
  const log = document.querySelector<HTMLElement>('[data-log]');
  if (!log) return;
  const lines = [
    ['$', 'scan --site client.ng', 'hi'], ['✓', '88 backdoors removed · site clean', 'ok'],
    ['$', 'deploy --wp --cloudflare --waf', 'hi'], ['✓', 'SSL enforced · DDoS shield on', 'ok'],
    ['$', 'audit --seo nigeriahealthwatch.com', 'hi'], ['✓', '11,000+ issues resolved', 'ok'],
    ['$', 'flutter build --app sahel-ride', 'hi'], ['…', 'in development', 'hi'],
  ];
  if (still) return;
  let i = 0;
  setInterval(() => {
    const [p, t, cls] = lines[i++ % lines.length];
    const el = document.createElement('p');
    el.innerHTML = `<span class="${cls}">${p}</span> `;
    el.append(t);
    log.append(el);
    while (log.children.length > 5) log.firstElementChild?.remove();
  }, 1600);
}

/* 4. Count-up metrics when they come into view. */
function counters() {
  if (still) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target as HTMLElement; io.unobserve(el);
    const end = parseFloat(el.dataset.count!), suf = el.dataset.suffix || '', dec = end % 1 ? 1 : 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400), v = end * (1 - Math.pow(1 - k, 3));
      el.textContent = v.toLocaleString('en-GB', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  $$('[data-count]').forEach((el) => io.observe(el));
}

/* 5. Project filters with a sliding pill. */
function filters() {
  const group = document.querySelector<HTMLElement>('.filters');
  if (!group) return;
  const pill = group.querySelector<HTMLElement>('.pill')!;
  const buttons = $$<HTMLButtonElement>('button', group);
  const move = (b: HTMLElement) => { pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px'; };
  const apply = (key: string, push = true) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === key)));
    $$<HTMLElement>('[data-grid] .card').forEach((c) => {
      c.classList.toggle('out', key !== 'all' && !c.dataset.cats!.split(' ').includes(key));
      c.classList.add('in');
    });
    move(buttons.find((b) => b.dataset.filter === key)!);
    if (push) history.replaceState(null, '', key === 'all' ? location.pathname : `#${key}`);
  };
  buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.filter!)));
  addEventListener('resize', () => move(buttons.find((b) => b.getAttribute('aria-pressed') === 'true')!));
  const fromHash = location.hash.slice(1);
  requestAnimationFrame(() => apply(buttons.some((b) => b.dataset.filter === fromHash) ? fromHash : 'all', false));
}

/* 6. Cards: cursor spotlight, and scroll-video preview on hover. */
function cards() {
  $$<HTMLElement>('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
    const v = card.querySelector<HTMLVideoElement>('video[data-src]');
    if (!v || still) return;
    card.addEventListener('pointerenter', () => {
      if (!v.src) { v.src = v.dataset.src!; v.addEventListener('canplay', () => v.classList.add('ready'), { once: true }); }
      v.play().catch(() => {});
    });
    card.addEventListener('pointerleave', () => v.pause());
  });
}

/* 7. Reveal on scroll. */
function reveal() {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
}

/* 8. Command palette (Ctrl/Cmd+K or /). */
function palette() {
  const root = document.querySelector<HTMLElement>('[data-palette]');
  const data = document.getElementById('cmd-data');
  if (!root || !data) return;
  const items: { label: string; href: string; kind: string }[] = JSON.parse(data.textContent || '[]');
  const input = root.querySelector('input')!, list = root.querySelector('ul')!;
  let shown = items, sel = 0, last: Element | null = null;
  const render = () => {
    list.replaceChildren(...shown.map((it, i) => {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = it.href; a.setAttribute('role', 'option'); a.setAttribute('aria-selected', String(i === sel));
      a.textContent = it.label;
      const k = document.createElement('span'); k.className = 'k'; k.textContent = it.kind; a.append(k);
      li.append(a); return li;
    }));
    if (!shown.length) list.innerHTML = '<li class="empty">No match. Try "wordpress" or "security".</li>';
    list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  };
  const open = () => { last = document.activeElement; root.classList.add('open'); input.value = ''; shown = items; sel = 0; render(); input.focus(); };
  const close = () => { root.classList.remove('open'); (last as HTMLElement | null)?.focus?.(); };
  input.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim();
    shown = items.filter((it) => (it.label + ' ' + it.kind).toLowerCase().includes(q)); sel = 0; render();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, shown.length - 1); render(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); render(); e.preventDefault(); }
    else if (e.key === 'Enter' && shown[sel]) { close(); location.href = shown[sel].href; }
    else if (e.key === 'Escape') close();
  });
  root.addEventListener('click', (e) => { if (e.target === root) close(); });
  $$('[data-palette-open]').forEach((b) => b.addEventListener('click', open));
  addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName);
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); open(); }
  });
}

field(); decrypt(); consoleLog(); counters(); filters(); cards(); reveal(); palette();
