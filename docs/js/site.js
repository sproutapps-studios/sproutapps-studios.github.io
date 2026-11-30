// sproutapps: small enhancements. The page reads and works without this file.

/* ───── The one place to set your GitHub name. ───── */
const GITHUB_USER = 'sproutapps-studios';

(() => {
  /* 0. Complete every GitHub link from GITHUB_USER (links carry data-gh="path"). */
  document.querySelectorAll('a[data-gh]').forEach((a) => {
    const path = a.dataset.gh;
    a.href = `https://github.com/${GITHUB_USER}${path ? `/${path}` : ''}`;
  });

  /* 0b. Download buttons point straight at the newest Windows installer.
     Asks the GitHub API once the button comes near the screen. If that fails
     (offline, rate limit, no release yet) the link stays on /releases/latest. */
  const dl = [...document.querySelectorAll('a[data-download]')];
  const fetchRelease = (repo) => {
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 6000);
    return fetch(`https://api.github.com/repos/${GITHUB_USER}/${repo}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' }, signal: ctrl.signal,
    }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  };
  const applyRelease = (repo, rel) => {
    const assets = rel.assets || [];
    const exe = assets.find((x) => /setup\.exe$/i.test(x.name)) || assets.find((x) => /\.exe$/i.test(x.name));
    if (!exe) return;
    document.querySelectorAll(`a[data-download="${repo}"]`).forEach((a) => {
      a.href = exe.browser_download_url;
      a.setAttribute('download', '');
    });
    const mb = (exe.size / 1048576).toFixed(1);
    const version = String(rel.tag_name || '').replace(/^v/, '');
    document.querySelectorAll(`[data-release-info="${repo}"]`).forEach((el) => {
      el.textContent = `Version ${version}, ${mb} MB. `;
    });
  };
  if (dl.length && 'fetch' in window) {
    const repos = [...new Set(dl.map((a) => a.dataset.download))];
    const load = () => repos.forEach((repo) => fetchRelease(repo).then((rel) => applyRelease(repo, rel)).catch(() => {}));
    if ('IntersectionObserver' in window) {
      const seen = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { seen.disconnect(); load(); }
      }, { rootMargin: '800px 0px' });
      dl.forEach((a) => seen.observe(a));
    } else { load(); }
  }

  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = mqReduce.matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const raf = window.requestAnimationFrame.bind(window);

  /* 1. Scroll reveal, staggered when several items enter together. */
  const items = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      let n = 0;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.style.setProperty('--d', reduce ? '0ms' : `${n * 70}ms`);
        e.target.classList.add('is-in');
        io.unobserve(e.target);
        n++;
      }
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0 });
    items.forEach((el) => io.observe(el));
  }

  /* 2. Header compacts after scrolling; back-to-top appears further down. */
  const top = document.querySelector('.top');
  const fab = document.querySelector('.fab');
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    top && top.classList.toggle('is-compact', y > 24);
    fab && fab.classList.toggle('is-on', y > window.innerHeight * 1.2);
    ticking = false;
  };
  onScroll();

  /* 3. Parallax on app screenshots, max 20 px each way. */
  const plx = [...document.querySelectorAll('[data-parallax]')];
  const parallax = () => {
    const vh = window.innerHeight;
    for (const el of plx) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2); // -1 .. 1
      el.style.setProperty('--py', `${(p * 20).toFixed(2)}px`);
    }
  };

  /* 3b. The hero stage settles from 95 % to full size as you scroll toward it. */
  const stage = document.querySelector('[data-stage]');
  const settle = () => {
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.6))); // 0 when it enters, 1 when well in view
    stage.style.setProperty('--sc', (0.95 + 0.05 * p).toFixed(4));
  };

  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    raf(() => { onScroll(); if (!reduce) { parallax(); settle(); } });
  }, { passive: true });
  if (!reduce) { parallax(); settle(); }

  if (!reduce && fine) {
    /* 4. Dot field leans a few pixels toward the pointer (eased, stops when idle). */
    const field = document.querySelector('.dots__field');
    let tx = 0, ty = 0, cx = 0, cy = 0, running = false;
    const step = () => {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      field.style.setProperty('--dx', `${cx.toFixed(2)}px`);
      field.style.setProperty('--dy', `${cy.toFixed(2)}px`);
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) raf(step);
      else running = false;
    };
    window.addEventListener('pointermove', (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * -12;
      ty = (e.clientY / window.innerHeight - 0.5) * -12;
      if (!running && field) { running = true; raf(step); }
    }, { passive: true });

    /* 5. Soft light follows the pointer inside cards. */
    document.querySelectorAll('[data-spot]').forEach((card) => {
      let q = null;
      card.addEventListener('pointermove', (e) => {
        q = e;
        raf(() => {
          if (!q) return;
          const r = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${q.clientX - r.left}px`);
          card.style.setProperty('--my', `${q.clientY - r.top}px`);
          q = null;
        });
      });
    });

    /* 6. Magnetic buttons: pulled a few pixels toward the pointer. */
    document.querySelectorAll('.btn').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        b.style.setProperty('--tx', `${(x * 5).toFixed(2)}px`);
        b.style.setProperty('--ty', `${(y * 4).toFixed(2)}px`);
      });
      b.addEventListener('pointerleave', () => {
        b.style.setProperty('--tx', '0px');
        b.style.setProperty('--ty', '0px');
      });
    });
  }

  /* 7. thock demo keyboard: types by itself once in view, plays only when you press. */
  const kb = document.getElementById('kb');
  if (!kb) return;
  const out = document.getElementById('kb-out');
  const mute = document.getElementById('mute');
  const keys = new Map();
  kb.querySelectorAll('span').forEach((s) => keys.set(s.dataset.k ?? s.textContent.trim().toLowerCase(), s));

  let muted = false;
  let typed = '';
  let userTyped = false;
  const write = (ch) => {
    typed = (typed + ch).slice(-28);
    out.textContent = typed;
  };
  const flash = (el, ms = 120) => {
    el.classList.add('is-down');
    setTimeout(() => el.classList.remove('is-down'), ms);
  };

  // Web Audio: a short, quiet keystroke synthesised on the spot.
  let ctx = null, noise = null;
  const audio = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      const len = Math.floor(ctx.sampleRate * 0.12);
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const env = (ac, g, t, peak, a, d) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  };
  const thock = (space) => {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime + 0.005;
    const v = 1 + (Math.random() - 0.5) * 0.12;
    const low = space ? 0.8 : 1;
    const out = ac.createGain();
    out.gain.value = 0.3;
    out.connect(ac.destination);

    const osc = ac.createOscillator();
    const og = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190 * v * low, t);
    osc.frequency.exponentialRampToValueAtTime(70 * v * low, t + 0.07);
    env(ac, og, t, 0.9, 0.003, 0.09);
    osc.connect(og).connect(out);
    osc.start(t); osc.stop(t + 0.1);

    const src = ac.createBufferSource();
    src.buffer = noise;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 2400 * v * low; bp.Q.value = 0.9;
    const ng = ac.createGain();
    env(ac, ng, t, 0.5, 0.002, 0.035);
    src.connect(bp).connect(ng).connect(out);

    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 520;
    const lg = ac.createGain();
    env(ac, lg, t, 0.7, 0.004, 0.06);
    src.connect(lp).connect(lg).connect(out);
    src.start(t); src.stop(t + 0.12);
  };

  // Pointer: press the key under the finger or mouse.
  kb.addEventListener('pointerdown', (e) => {
    const k = e.target.closest('span');
    if (!k) return;
    userTyped = true;
    k.classList.add('is-down');
    const ch = k.dataset.k ?? k.textContent.trim().toLowerCase();
    write(ch);
    thock(ch === ' ');
    const release = () => k.classList.remove('is-down');
    k.addEventListener('pointerup', release, { once: true });
    k.addEventListener('pointerleave', release, { once: true });
  });

  // Keyboard: focus the demo and type.
  kb.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const ch = e.key.toLowerCase();
    if (e.key === 'Backspace') { typed = typed.slice(0, -1); out.textContent = typed; e.preventDefault(); return; }
    if (e.key.length !== 1) return;
    e.preventDefault();
    userTyped = true;
    const k = keys.get(ch);
    if (k) k.classList.add('is-down');
    write(e.key);
    if (!e.repeat) thock(ch === ' ');
  });
  kb.addEventListener('keyup', (e) => {
    const k = keys.get(e.key.toLowerCase());
    if (k) k.classList.remove('is-down');
  });

  mute.addEventListener('click', () => {
    muted = !muted;
    mute.setAttribute('aria-pressed', String(muted));
    mute.querySelector('.mute__label').textContent = muted ? 'Sound off' : 'Sound on';
  });

  // Self-typing, silently, once the keyboard is in view: a few words, keys pressed one after another,
  // ending on "thock". It stops for good as soon as you press a key yourself.
  const word = 'thock';
  const words = ['thock', 'free', 'no subscription', 'thock'];
  let autoTimer = null;
  let autoDone = false;
  const autoType = () => {
    if (userTyped || autoTimer || autoDone) return;
    typed = ''; out.textContent = '';
    let w = 0, i = 0;
    const step = (fn, ms) => { autoTimer = setTimeout(() => { if (!userTyped) fn(); else autoTimer = null; }, ms); };
    const erase = () => {
      if (typed.length) { typed = typed.slice(0, -1); out.textContent = typed; step(erase, 45); }
      else { w++; i = 0; step(type, 260); }
    };
    const type = () => {
      const s = words[w];
      if (i < s.length) {
        const ch = s[i++];
        const k = keys.get(ch);
        if (k) flash(k, 130);
        write(ch);
        step(type, 120 + Math.random() * 90);
      } else if (w < words.length - 1) {
        step(erase, 1300);
      } else { autoTimer = null; autoDone = true; }
    };
    step(type, 450);
  };
  if (reduce) {
    write(word);
  } else if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) autoType();
    }, { threshold: 0.6 }).observe(kb);
  } else {
    write(word);
  }
})();
