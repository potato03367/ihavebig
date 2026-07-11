(function () {
  "use strict";

  const header = document.getElementById("site-header");
  const navToggle = document.getElementById("nav-toggle");
  const scrollProgress = document.getElementById("scroll-progress");
  const heroOrb = document.getElementById("hero-orb");
  const heroScene = document.getElementById("hero-scene");
  const bgCanvas = document.getElementById("bg-canvas");
  const cursorGlow = document.getElementById("cursor-glow");
  const stackScroll = document.getElementById("stack-scroll");
  const yearEl = document.getElementById("year");
  const navLinks = document.querySelectorAll("[data-nav]");

  let lastScrollY = 0;
  let ticking = false;
  let parallaxX = 0;
  let parallaxY = 0;
  let cursorX = 0;
  let cursorY = 0;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  function closeNav() {
    if (!header || !navToggle) return;
    header.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "開啟選單");
  }

  function openNav() {
    if (!header || !navToggle) return;
    header.classList.add("is-open");
    navToggle.setAttribute("aria-expanded", "true");
    navToggle.setAttribute("aria-label", "關閉選單");
  }

  function toggleNav() {
    if (!header) return;
    if (header.classList.contains("is-open")) {
      closeNav();
    } else {
      openNav();
    }
  }

  function initNav() {
    if (!navToggle) return;
    navToggle.addEventListener("click", toggleNav);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });

    window.addEventListener("resize", function () {
      if (window.matchMedia("(min-width: 768px)").matches) {
        closeNav();
      }
    });
  }

  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]:not(.skip-link)').forEach(function (anchor) {
      anchor.addEventListener("click", function (e) {
        const id = anchor.getAttribute("href");
        if (!id || id === "#") return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        closeNav();
        if (history.replaceState) {
          history.replaceState(null, "", id);
        }
      });
    });
  }

  function initReveal() {
    const elements = document.querySelectorAll(".reveal");
    if (!elements.length) return;

    if (prefersReducedMotion) {
      elements.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: "0px 0px -6% 0px", threshold: 0.12 }
    );

    elements.forEach(function (el) {
      observer.observe(el);
    });
  }

  function initCounters() {
    const stats = document.querySelectorAll(".stat__value[data-count]");
    if (!stats.length) return;

    function animateCounter(el) {
      const target = Number(el.getAttribute("data-count"));
      const duration = 1400;
      const start = performance.now();

      function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = String(Math.round(target * eased));
        if (progress < 1) {
          requestAnimationFrame(step);
        }
      }

      requestAnimationFrame(step);
    }

    if (prefersReducedMotion) {
      stats.forEach(function (el) {
        el.textContent = el.getAttribute("data-count");
      });
      return;
    }

    const observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    stats.forEach(function (el) {
      observer.observe(el);
    });
  }

  function updateScrollEffects() {
    const scrollY = window.scrollY;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? scrollY / docHeight : 0;

    if (scrollProgress) {
      scrollProgress.style.width = progress * 100 + "%";
    }

    if (header) {
      header.classList.toggle("is-scrolled", scrollY > 40);
      if (scrollY > lastScrollY && scrollY > 200) {
        header.classList.add("is-hidden");
      } else {
        header.classList.remove("is-hidden");
      }
    }

    if (heroOrb && !prefersReducedMotion) {
      const rotateY = scrollY * 0.08 + parallaxX * 0.04;
      const rotateX = -18 + scrollY * 0.03 + parallaxY * -0.03;
      const scale = Math.max(0.75, 1 - scrollY / 1800);
      heroOrb.style.transform =
        "rotateX(" +
        rotateX +
        "deg) rotateY(" +
        rotateY +
        "deg) scale(" +
        scale +
        ")";
    }

    if (heroScene && !prefersReducedMotion) {
      heroScene.style.transform = "translateY(" + scrollY * 0.25 + "px)";
    }

    updateStackCards(scrollY);
    updateActiveNav();

    lastScrollY = scrollY;
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(updateScrollEffects);
      ticking = true;
    }
  }

  function updateStackCards() {
    if (!stackScroll || prefersReducedMotion) return;

    const cards = stackScroll.querySelectorAll("[data-stack]");
    const total = cards.length;

    cards.forEach(function (card, index) {
      const rect = card.getBoundingClientRect();
      const stickyTop = parseFloat(getComputedStyle(card).top) || 0;
      const offset = rect.top - stickyTop;
      const depth = index / Math.max(total - 1, 1);

      if (offset < -20) {
        const shrink = Math.min(1, Math.abs(offset) / 280);
        const scale = 1 - shrink * 0.06 * (1 - depth * 0.3);
        const opacity = 1 - shrink * 0.35;
        card.style.transform = "scale(" + scale + ")";
        card.style.opacity = String(Math.max(0.45, opacity));
      } else {
        card.style.transform = "";
        card.style.opacity = "";
      }
    });
  }

  function updateActiveNav() {
    const sections = ["about", "projects", "skills", "experience", "contact"];
    let current = "";

    sections.forEach(function (id) {
      const section = document.getElementById(id);
      if (!section) return;
      const top = section.getBoundingClientRect().top;
      if (top <= 120) {
        current = id;
      }
    });

    navLinks.forEach(function (link) {
      const href = link.getAttribute("href");
      link.classList.toggle("is-active", href === "#" + current);
    });
  }

  function initCanvas() {
    if (!bgCanvas || prefersReducedMotion) return;

    const ctx = bgCanvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let particles = [];
    const count = 48;

    function resize() {
      width = bgCanvas.width = window.innerWidth;
      height = bgCanvas.height = window.innerHeight;
      particles = Array.from({ length: count }, function () {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.5 + 0.5,
        };
      });
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(180, 197, 228, 0.35)";
        ctx.fill();
      });

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 140) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle =
              "rgba(48, 102, 190, " + (1 - dist / 140) * 0.12 + ")";
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    draw();
  }

  function initCursor() {
    if (!cursorGlow || prefersReducedMotion) return;
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;

    document.body.classList.add("is-loaded");

    document.addEventListener("mousemove", function (e) {
      cursorX = e.clientX;
      cursorY = e.clientY;
      parallaxX = (e.clientX / window.innerWidth - 0.5) * 2;
      parallaxY = (e.clientY / window.innerHeight - 0.5) * 2;
      cursorGlow.style.left = cursorX + "px";
      cursorGlow.style.top = cursorY + "px";
    });

  }

  function initProjectsDrag() {
    const track = document.getElementById("projects-track");
    if (!track || prefersReducedMotion) return;
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;

    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;

    track.addEventListener("mousedown", function (e) {
      isDown = true;
      track.style.cursor = "grabbing";
      startX = e.pageX - track.offsetLeft;
      scrollLeft = track.scrollLeft;
    });

    track.addEventListener("mouseleave", function () {
      isDown = false;
      track.style.cursor = "";
    });

    track.addEventListener("mouseup", function () {
      isDown = false;
      track.style.cursor = "";
    });

    track.addEventListener("mousemove", function (e) {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - track.offsetLeft;
      track.scrollLeft = scrollLeft - (x - startX) * 1.2;
    });
  }

  function initYear() {
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    initSmoothScroll();
    initReveal();
    initCounters();
    initCanvas();
    initCursor();
    initProjectsDrag();
    initYear();

    window.addEventListener("scroll", onScroll, { passive: true });
    updateScrollEffects();
  });
})();
