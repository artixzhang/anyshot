(() => {
  'use strict';

  /* 1. Sparse holographic aiming reticles snapped to the 28px dot-matrix */
  const initAimBackground = () => {
    const svg = document.getElementById('bgAimLayer');
    if (!svg) return;

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const GRID = 28;
    const CYAN_RGB = '24, 230, 255';
    const MAGENTA_RGB = '255, 46, 168';
    const SLATE_RGB = '138, 168, 202';

    const sessionSeed = 4037;
    const makeRng = (seed) => {
      let s = seed % 2147483647;
      if (s <= 0) s += 2147483646;
      return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    };

    const el = (tag, attrs) => {
      const node = document.createElementNS(SVG_NS, tag);
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
      return node;
    };

    let lastWidth = 0;
    let lastHeight = 0;

    const render = () => {
      const w = document.documentElement.clientWidth;
      const h = Math.max(document.body.scrollHeight, window.innerHeight);

      if (Math.abs(w - lastWidth) < 2 && Math.abs(h - lastHeight) < 20) return;
      lastWidth = w;
      lastHeight = h;

      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.setAttribute('width', String(w));
      svg.setAttribute('height', String(h));
      svg.replaceChildren();

      if (w < 680) return;

      const rng = makeRng(sessionSeed);
      const cols = Math.floor(w / GRID);
      const rows = Math.floor(h / GRID);

      const contentHalf = Math.min(520, w * 0.44);
      const centerX = w / 2;

      const points = [];
      const minSpacingSq = (GRID * 7.2) ** 2;
      const targetCount = Math.min(34, Math.max(10, Math.round((w * h) / 185000)));
      let attempts = 0;

      while (points.length < targetCount && attempts < targetCount * 30) {
        attempts += 1;
        const gx = 1 + Math.floor(rng() * Math.max(1, cols - 2));
        const gy = 1 + Math.floor(rng() * Math.max(1, rows - 2));
        const x = gx * GRID + 1;
        const y = gy * GRID + 1;

        const distFromCenter = Math.abs(x - centerX);
        const inMargin = distFromCenter > contentHalf + 24;

        if (!inMargin && rng() > 0.05) continue;

        let tooClose = false;
        for (let i = 0; i < points.length; i += 1) {
          const dx = points[i].x - x;
          const dy = points[i].y - y;
          if (dx * dx + dy * dy < minSpacingSq) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const roll = rng();
        let kind = 'dot';
        if (roll > 0.74 && inMargin) {
          kind = 'reticle';
        } else if (roll > 0.45) {
          kind = 'crosshair';
        }

        points.push({ x, y, kind, inMargin, alt: rng() > 0.72 });
      }

      const frag = document.createDocumentFragment();

      const reticles = points.filter((p) => p.kind === 'reticle');
      reticles.forEach((a) => {
        let best = null;
        let bestDist = 360;
        for (let j = 0; j < points.length; j += 1) {
          const b = points[j];
          if (a === b) continue;
          if ((a.x < centerX) !== (b.x < centerX)) continue;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 140 && d < bestDist) {
            bestDist = d;
            best = b;
          }
        }
        if (best) {
          const midX = (a.x + best.x) / 2;
          const midY = Math.min(a.y, best.y) - 26;
          frag.appendChild(
            el('path', {
              d: `M ${best.x} ${best.y} Q ${midX} ${midY} ${a.x} ${a.y}`,
              fill: 'none',
              stroke: `rgba(${a.alt ? MAGENTA_RGB : CYAN_RGB}, 0.14)`,
              'stroke-width': 1,
              'stroke-dasharray': '3 6',
            })
          );
        }
      });

      points.forEach((p) => {
        const alpha = p.inMargin ? 1 : 0.35;
        const accent = p.alt ? MAGENTA_RGB : CYAN_RGB;

        if (p.kind === 'dot') {
          frag.appendChild(
            el('circle', {
              cx: p.x,
              cy: p.y,
              r: 5,
              fill: `rgba(${accent}, ${(0.12 * alpha).toFixed(3)})`,
            })
          );
          frag.appendChild(
            el('circle', {
              cx: p.x,
              cy: p.y,
              r: 1.8,
              fill: `rgba(${accent}, ${(0.52 * alpha).toFixed(3)})`,
            })
          );
        } else if (p.kind === 'crosshair') {
          const gap = 3.5;
          const arm = 7.5;
          frag.appendChild(
            el('path', {
              d: `M ${p.x - arm} ${p.y} H ${p.x - gap} M ${p.x + gap} ${p.y} H ${p.x + arm} M ${p.x} ${p.y - arm} V ${p.y - gap} M ${p.x} ${p.y + gap} V ${p.y + arm}`,
              stroke: `rgba(${SLATE_RGB}, ${(0.32 * alpha).toFixed(3)})`,
              'stroke-width': 1,
            })
          );
          frag.appendChild(
            el('circle', {
              cx: p.x,
              cy: p.y,
              r: 1.5,
              fill: `rgba(${accent}, ${(0.55 * alpha).toFixed(3)})`,
            })
          );
        } else if (p.kind === 'reticle') {
          frag.appendChild(
            el('circle', {
              cx: p.x,
              cy: p.y,
              r: 9.5,
              fill: 'none',
              stroke: `rgba(${accent}, ${(0.28 * alpha).toFixed(3)})`,
              'stroke-width': 1,
            })
          );
          frag.appendChild(
            el('path', {
              d: `M ${p.x - 13.5} ${p.y} H ${p.x - 10.5} M ${p.x + 10.5} ${p.y} H ${p.x + 13.5} M ${p.x} ${p.y - 13.5} V ${p.y - 10.5} M ${p.x} ${p.y + 10.5} V ${p.y + 13.5}`,
              stroke: `rgba(${accent}, ${(0.36 * alpha).toFixed(3)})`,
              'stroke-width': 1,
            })
          );
          frag.appendChild(
            el('circle', {
              cx: p.x,
              cy: p.y,
              r: 2.1,
              fill: `rgba(${accent}, ${(0.62 * alpha).toFixed(3)})`,
            })
          );
        }
      });

      svg.appendChild(frag);
    };

    let resizeTimer;
    const scheduleRender = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(render, 120);
    };

    window.addEventListener('resize', scheduleRender);
    if ('ResizeObserver' in window) {
      new ResizeObserver(scheduleRender).observe(document.body);
    }

    render();
  };

  /* 2. Viewport-aware muted autoplay loop + hover/tap controls + audio toggle */
  const initVideos = () => {
    const videos = document.querySelectorAll('.showcase-video');
    if (videos.length === 0) return;

    const isFullscreen = () =>
      Boolean(document.fullscreenElement || document.webkitFullscreenElement);

    const tryPlay = (video) => {
      video.loop = true;
      const promise = video.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    };

    videos.forEach((video) => {
      video.muted = true;
      video.loop = true;
      video.controls = false;

      video.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') {
          video.controls = true;
        }
      });

      video.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse' && !isFullscreen()) {
          video.controls = false;
        }
      });

      video.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' && !video.controls) {
          video.controls = true;
        }
      });

      video.addEventListener('focus', () => {
        video.controls = true;
      });
      video.addEventListener('blur', () => {
        if (!isFullscreen()) {
          video.controls = false;
        }
      });
    });

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      videos.forEach((video) => {
        if (!video.contains(e.target) && !isFullscreen()) {
          video.controls = false;
        }
      });
    });

    document.querySelectorAll('[data-audio-for]').forEach((btn) => {
      const target = document.getElementById(btn.dataset.audioFor);
      if (!target) return;
      const label = btn.querySelector('.audio-label');

      const syncState = () => {
        const unmuted = !target.muted;
        btn.classList.toggle('is-unmuted', unmuted);
        btn.setAttribute('aria-label', unmuted ? 'Mute video audio' : 'Unmute video audio');
        if (label) label.textContent = unmuted ? 'Sound On' : 'Muted';
      };

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        target.muted = !target.muted;
        if (!target.muted) {
          tryPlay(target);
        }
        syncState();
      });

      target.addEventListener('volumechange', syncState);
      syncState();
    });

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              tryPlay(entry.target);
            } else {
              entry.target.pause();
            }
          });
        },
        { threshold: 0.2 }
      );

      videos.forEach((video) => observer.observe(video));
    } else {
      videos.forEach(tryPlay);
    }
  };

  /* 3. Scroll-position active highlight for floating nav pill */
  const initNavSpy = () => {
    const links = Array.from(document.querySelectorAll('[data-nav]'));
    if (links.length === 0) return;

    const sections = links
      .map((a) => document.getElementById(a.dataset.nav))
      .filter(Boolean);

    const setActive = (id) => {
      links.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === id));
    };

    const update = () => {
      if (window.scrollY < 260) {
        setActive(sections[0].id);
        return;
      }

      const anchorY = window.innerHeight * 0.34;
      let current = sections[0].id;
      for (let i = 0; i < sections.length; i += 1) {
        if (sections[i].getBoundingClientRect().top <= anchorY) {
          current = sections[i].id;
        }
      }
      setActive(current);
    };

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  };

  /* 4. Back-to-top button */
  const initBackToTop = () => {
    const backToTop = document.querySelector('.back-to-top');
    if (!backToTop) return;

    const toggleVisibility = () => {
      backToTop.classList.toggle('visible', window.scrollY > 420);
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    toggleVisibility();

    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  initAimBackground();
  initVideos();
  initNavSpy();
  initBackToTop();
})();
