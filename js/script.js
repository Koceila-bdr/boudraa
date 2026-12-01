/* ============================================================
   PORTFOLIO — KOCEILA BOUDRAA
   - fond réseau neuronal (canvas)
   - avatar : charge automatiquement assets/avatar.(glb|webm|mp4|png|webp)
   - effet 3D au curseur, machine à écrire, compteurs, reveal
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- Année ---------- */
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Navbar, progression, retour en haut ---------- */
  const navbar = $('#navbar'), progress = $('#scrollProgress'), backToTop = $('#backToTop');
  const onScroll = () => {
    const y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    navbar.classList.toggle('scrolled', y > 40);
    backToTop.classList.toggle('visible', y > 500);
    progress.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  };
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
  backToTop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Menu mobile ---------- */
  const toggle = $('#navToggle');
  toggle.addEventListener('click', () => {
    const open = navbar.classList.toggle('mobile-open');
    toggle.classList.toggle('active', open);
    toggle.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('#navLinks a').forEach(a => a.addEventListener('click', () => {
    navbar.classList.remove('mobile-open'); toggle.classList.remove('active');
  }));

  /* ---------- Langue FR / EN ---------- */
  const META = {
    fr: {
      title: 'Koceila Boudraa — Chef de Projet AI & Data · Alternance',
      desc: "Portfolio de Koceila Boudraa, étudiant en Mastère IA & Big Data (ESGI). Je conçois des agents IA en production : n8n, Python/SQL, LLM, RAG, Docker, Azure. Recherche alternance Chef de Projet AI & Data.",
      ogDesc: 'Agents IA en production, pipelines Data, aide à la décision. Alternance 3 semaines entreprise / 1 semaine école.',
      words: ['Chef de Projet AI & Data', 'Concepteur d’agents IA', 'Data & AI Engineer', 'Optimisation & aide à la décision']
    },
    en: {
      title: 'Koceila Boudraa — Data & AI Project Manager · Work-study',
      desc: "Portfolio of Koceila Boudraa, MSc student in AI & Big Data (ESGI). I design AI agents in production: n8n, Python/SQL, LLMs, RAG, Docker, Azure. Looking for a work-study contract as Data & AI Project Manager.",
      ogDesc: 'AI agents in production, data pipelines, decision support. Work-study: 3 weeks company / 1 week school.',
      words: ['Data & AI Project Manager', 'AI Agent Designer', 'Data & AI Engineer', 'Optimization & decision support']
    }
  };
  let lang = 'fr';
  const fmtNum = (v, dec) => v.toFixed(dec).replace('.', lang === 'fr' ? ',' : '.');
  const typed = $('#typed');
  let typeToken = 0;

  const startTyping = () => {
    if (!typed) return;
    const words = META[lang].words, token = ++typeToken;
    typed.textContent = words[0];
    if (reduce) return;
    let w = 0, c = words[0].length, del = true;
    const tick = () => {
      if (token !== typeToken) return;
      if (del) { c--; if (c <= 0) { del = false; w = (w + 1) % words.length; } }
      else { c++; if (c >= words[w].length) { del = true; typed.textContent = words[w]; return setTimeout(tick, 2200); } }
      typed.textContent = words[w].slice(0, Math.max(c, 0)) || ' ';
      setTimeout(tick, del ? 35 : 70);
    };
    setTimeout(tick, 2400);
  };

  const setLang = (l, persist = true) => {
    lang = (l === 'en') ? 'en' : 'fr';
    const dict = (window.I18N || {}), fr = dict.fr || {}, en = dict.en || {};
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.dataset.i18n;
      const v = lang === 'en' ? (en[k] ?? fr[k]) : fr[k];
      if (v !== undefined) el.innerHTML = v;
    });
    document.documentElement.lang = lang;
    document.title = META[lang].title;
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.setAttribute('content', v); };
    set('metaDesc', META[lang].desc); set('ogTitle', META[lang].title); set('ogDesc', META[lang].ogDesc);
    document.querySelectorAll('.lang-switch button').forEach(b => {
      const on = b.dataset.lang === lang;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
    });
    document.querySelectorAll('[data-count]').forEach(el => {
      el.textContent = fmtNum(parseFloat(el.dataset.count), +el.dataset.dec || 0);
    });
    if (persist) { try { localStorage.setItem('lang', lang); } catch (e) {} }
    startTyping();
    // Prévient les autres modules (ex. js/pareto.js) du changement de langue
    window.__lang = lang;
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  };
  document.querySelectorAll('.lang-switch button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

  /* ---------- Reveal + compteurs ---------- */
  const countUp = (el) => {
    const target = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0;
    if (reduce) { el.textContent = fmtNum(target, dec); return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtNum(target * e, dec);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-visible');
    en.target.querySelectorAll('[data-count]').forEach(countUp);
    io.unobserve(en.target);
  }), { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* ---------- Lien actif ---------- */
  const links = document.querySelectorAll('.nav-links a');
  const navIO = new IntersectionObserver((entries) => entries.forEach(en => {
    if (!en.isIntersecting) return;
    links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach(s => navIO.observe(s));

  /* ---------- Langue initiale : choix mémorisé > ?lang= > langue du navigateur ---------- */
  (() => {
    let l = null;
    try { l = localStorage.getItem('lang'); } catch (e) {}
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'fr' || q === 'en') l = q;
    if (l !== 'fr' && l !== 'en') l = (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
    setLang(l, false);
  })();

  /* ---------- Avatar : détection automatique du fichier ---------- */
  const stage = $('#avatarStage'), fallback = $('#avatarFallback');
  const exists = (url) => fetch(url, { method: 'HEAD' }).then(r => r.ok).catch(() => false);
  (async () => {
    const base = 'assets/avatar.';
    if (await exists(base + 'glb')) {
      await import('https://unpkg.com/@google/model-viewer@3.5.0/dist/model-viewer.min.js');
      const mv = document.createElement('model-viewer');
      mv.setAttribute('src', base + 'glb');
      mv.setAttribute('alt', 'Avatar 3D de Koceila Boudraa');
      mv.setAttribute('camera-controls', ''); mv.setAttribute('auto-rotate', '');
      mv.setAttribute('auto-rotate-delay', '1500'); mv.setAttribute('rotation-per-second', '18deg');
      mv.setAttribute('interaction-prompt', 'none'); mv.setAttribute('shadow-intensity', '0.6');
      mv.setAttribute('environment-image', 'neutral'); mv.setAttribute('camera-orbit', '0deg 80deg 105%');
      mv.setAttribute('disable-zoom', '');
      stage.replaceChildren(mv); return;
    }
    for (const ext of ['webm', 'mp4']) if (await exists(base + ext)) {
      const v = document.createElement('video');
      Object.assign(v, { src: base + ext, autoplay: true, loop: true, muted: true, playsInline: true });
      v.setAttribute('aria-label', 'Avatar de Koceila Boudraa');
      stage.replaceChildren(v); v.play().catch(() => {}); return;
    }
    for (const ext of ['png', 'webp']) if (await exists(base + ext)) {
      const i = document.createElement('img');
      i.src = base + ext; i.alt = 'Avatar de Koceila Boudraa'; i.className = 'is-avatar';
      stage.replaceChildren(i); return;
    }
    // sinon : la photo (repli) reste affichée
  })();

  /* ---------- Inclinaison 3D de la carte avatar ---------- */
  const heroStage = $('.hero-stage');
  if (heroStage && !reduce && matchMedia('(hover: hover)').matches) {
    heroStage.addEventListener('mousemove', (e) => {
      const r = heroStage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      stage.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 8}deg)`;
    });
    heroStage.addEventListener('mouseleave', () => { stage.style.transform = ''; });
  }

  /* ---------- Fond : réseau neuronal ---------- */
  const cv = $('#bgCanvas');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d'); let W, H, pts = [];
    const mouse = { x: -999, y: -999 };
    const resize = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = cv.width = innerWidth * d; H = cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(Math.min(95, innerWidth * innerHeight / 16000));
      pts = Array.from({ length: n }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 }));
    };
    resize(); addEventListener('resize', resize);
    addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
    const draw = () => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > innerWidth) p.vx *= -1;
        if (p.y < 0 || p.y > innerHeight) p.vy *= -1;
      }
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        ctx.fillStyle = 'rgba(130,180,255,.7)'; ctx.beginPath(); ctx.arc(a.x, a.y, 1.6, 0, 6.283); ctx.fill();
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 130) { ctx.strokeStyle = `rgba(100,160,255,${.22 * (1 - d / 130)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (dm < 170) { ctx.strokeStyle = `rgba(25,211,190,${.5 * (1 - dm / 170)})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      }
      requestAnimationFrame(draw);
    };
    draw();
  }
});
