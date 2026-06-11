/* ============================================================
   ANDREA SIMIONI — PORTFOLIO SCRIPT (v2 premium)
   ============================================================ */

/* ---- Scroll progress on sidebar --------------------------- */
(function initScrollProgress() {
  const sidebar = document.querySelector('.sidebar');
  if (!sidebar) return;
  function update() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max * 100).toFixed(1) + '%' : '0%';
    sidebar.style.setProperty('--scroll-pct', pct);
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

/* ---- Active sidebar nav ----------------------------------- */
(function initActiveNav() {
  const links    = document.querySelectorAll('.sidebar-nav-list a');
  const sections = document.querySelectorAll('section[id]');
  if (!links.length) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const id = e.target.id;
        links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + id));
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

  sections.forEach(s => io.observe(s));
})();

/* ---- Scroll reveal ---------------------------------------- */
(function initReveal() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
})();

/* ---- Theme toggle ----------------------------------------- */
(function initTheme() {
  const btns = document.querySelectorAll('[data-theme-toggle]');
  const html = document.documentElement;
  const saved = localStorage.getItem('as-theme');
  if (saved) {
    html.setAttribute('data-theme', saved);
    btns.forEach(b => b.textContent = saved === 'light' ? '🌙' : '☀️');
  }
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      html.setAttribute('data-theme', next);
      localStorage.setItem('as-theme', next);
      btns.forEach(b => b.textContent = next === 'light' ? '🌙' : '☀️');
    });
  });
})();

/* ---- Fixed neural depth background ------------------------ */
(function initNeuralBackground() {
  const canvas = document.getElementById('neural-bg');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const html = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, active: false };

  let width = 0;
  let height = 0;
  let dpr = 1;
  let nodes = [];
  let raf = 0;
  let scrollTarget = window.scrollY;
  let scrollEase = scrollTarget;
  let palette = getPalette();

  function getPalette() {
    const light = html.getAttribute('data-theme') === 'light';
    return light
      ? {
          node: [18, 32, 42],
          nodeHot: [0, 122, 156],
          line: [0, 118, 150],
          lineAlt: [16, 130, 105]
        }
      : {
          node: [226, 244, 247],
          nodeHot: [0, 220, 255],
          line: [0, 200, 240],
          lineAlt: [74, 222, 128]
        };
  }

  function rgba(rgb, alpha) {
    return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
  }

  function createNodes() {
    const area = width * height;
    const minNodes = width < 640 ? 42 : 58;
    const target = Math.round(Math.min(110, Math.max(minNodes, area / 15000)));

    nodes = Array.from({ length: target }, () => {
      const depth = 0.32 + Math.random() * 0.68;
      return {
        x: Math.random() * width * 1.18 - width * 0.09,
        y: Math.random() * height * 1.22 - height * 0.11,
        vx: (Math.random() - 0.5) * (0.06 + depth * 0.08),
        vy: (Math.random() - 0.5) * (0.04 + depth * 0.06),
        depth,
        radius: 0.75 + depth * 1.35,
        phase: Math.random() * Math.PI * 2
      };
    });
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.ceil(width * dpr);
    canvas.height = Math.ceil(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    createNodes();
    render(performance.now(), false);
  }

  function wrapNode(node) {
    const pad = 90;
    if (node.x < -pad) node.x = width + pad;
    if (node.x > width + pad) node.x = -pad;
    if (node.y < -pad) node.y = height + pad;
    if (node.y > height + pad) node.y = -pad;
  }

  function render(time, animate = true) {
    const reduced = reduceMotion.matches;
    const t = time * 0.001;
    const points = [];

    ctx.clearRect(0, 0, width, height);
    scrollEase += (scrollTarget - scrollEase) * (reduced ? 1 : 0.08);

    nodes.forEach(node => {
      if (animate && !reduced) {
        node.x += node.vx;
        node.y += node.vy;
        wrapNode(node);
      }

      const driftX = Math.sin(t * (0.18 + node.depth * 0.24) + node.phase) * (3 + node.depth * 8);
      const driftY = Math.cos(t * (0.16 + node.depth * 0.2) + node.phase) * (2 + node.depth * 5);
      const scrollDepth = scrollEase * 0.025 * (node.depth - 0.55);
      let x = node.x + driftX;
      let y = node.y + driftY + scrollDepth;

      if (pointer.active && animate && !reduced) {
        const dx = x - pointer.x;
        const dy = y - pointer.y;
        const dist = Math.hypot(dx, dy) || 1;
        const influence = Math.max(0, 1 - dist / 190) * node.depth;
        x += (dx / dist) * influence * 14;
        y += (dy / dist) * influence * 10;
      }

      points.push({ node, x, y });
    });

    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const a = points[i];
        const b = points[j];
        const depthGap = Math.abs(a.node.depth - b.node.depth);
        if (depthGap > 0.48) continue;

        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        const depth = (a.node.depth + b.node.depth) / 2;
        const limit = 86 + depth * 86;
        if (dist > limit) continue;

        const alpha = (1 - dist / limit) * (0.035 + depth * 0.16);
        const color = (i + j) % 7 === 0 ? palette.lineAlt : palette.line;

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineWidth = 0.35 + depth * 0.75;
        ctx.strokeStyle = rgba(color, alpha);
        ctx.stroke();
      }
    }

    points
      .sort((a, b) => a.node.depth - b.node.depth)
      .forEach(point => {
        const { node, x, y } = point;
        const hot = node.depth > 0.72;
        const glowColor = hot ? palette.nodeHot : palette.line;

        ctx.beginPath();
        ctx.arc(x, y, node.radius * 3.4, 0, Math.PI * 2);
        ctx.fillStyle = rgba(glowColor, hot ? 0.055 : 0.035);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(x, y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = rgba(hot ? palette.nodeHot : palette.node, 0.34 + node.depth * 0.28);
        ctx.fill();
      });

    raf = animate && !reduced ? requestAnimationFrame(render) : 0;
  }

  function start() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    render(performance.now(), !reduceMotion.matches);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('scroll', () => {
    scrollTarget = window.scrollY;
  }, { passive: true });
  window.addEventListener('pointermove', event => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  }, { passive: true });
  window.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', start);
  } else {
    reduceMotion.addListener(start);
  }
  new MutationObserver(() => {
    palette = getPalette();
    if (!raf) render(performance.now(), false);
  }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });

  resize();
  start();
})();

/* ---- Mobile menu ------------------------------------------ */
(function initMobile() {
  const btn    = document.getElementById('hamburger');
  const drawer = document.getElementById('mobile-drawer');
  if (!btn || !drawer) return;

  let open = false;
  btn.addEventListener('click', () => {
    open = !open;
    drawer.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    const bars = btn.querySelectorAll('span');
    bars[0].style.transform = open ? 'rotate(45deg) translate(4px, 4px)' : '';
    bars[1].style.opacity   = open ? '0' : '';
    bars[2].style.transform = open ? 'rotate(-45deg) translate(4px, -4px)' : '';
  });

  drawer.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      open = false;
      drawer.classList.remove('open');
      btn.setAttribute('aria-expanded', false);
      btn.querySelectorAll('span').forEach(s => { s.style.transform = ''; s.style.opacity = ''; });
    });
  });
})();

/* ---- Smooth scroll with offset ---------------------------- */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const mobileNav = document.querySelector('.mobile-nav');
    const offset = (mobileNav && getComputedStyle(mobileNav).display !== 'none')
      ? mobileNav.offsetHeight + 8 : 0;
    window.scrollTo({ top: target.offsetTop - offset, behavior: 'smooth' });
  });
});

/* ---- Project row expand ----------------------------------- */
(function initProjects() {
  document.querySelectorAll('.project-row').forEach(row => {
    const detail = row.nextElementSibling;
    if (!detail || !detail.classList.contains('project-detail')) return;

    row.addEventListener('click', () => {
      const isOpen = detail.classList.contains('open');
      // close all others
      document.querySelectorAll('.project-detail.open').forEach(d => d.classList.remove('open'));
      document.querySelectorAll('.project-row.expanded').forEach(r => r.classList.remove('expanded'));
      if (!isOpen) {
        detail.classList.add('open');
        row.classList.add('expanded');
      }
    });
  });
})();

/* ---- Waveform bars ---------------------------------------- */
document.querySelectorAll('.wf-bar').forEach((bar, i) => {
  bar.style.animationDelay = (i * 0.08) + 's';
});

/* ---- Contact form ----------------------------------------- */
(function initForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const btn = form.querySelector('.form-submit');
    const orig = btn.innerHTML;
    btn.textContent = 'Sending…';
    btn.disabled = true;
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('Formspree error');
      form.reset();
      btn.textContent = 'Sent ✓';
      setTimeout(() => { btn.innerHTML = orig; btn.disabled = false; }, 3000);
    } catch {
      btn.textContent = 'Error — try again';
      setTimeout(() => { btn.innerHTML = orig; btn.disabled = false; }, 3000);
    }
  });
})();
