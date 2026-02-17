// ============================================
// script.js — Interactive Portfolio for Aditya Mishra
// ============================================

// ===== 1. Custom Cursor =====
(function initCursor() {
    const dot = document.getElementById('cursor-dot');
    const ring = document.getElementById('cursor-ring');
    if (!dot || !ring || window.innerWidth < 768) return;

    let mx = 0, my = 0, rx = 0, ry = 0;

    document.addEventListener('mousemove', e => {
        mx = e.clientX;
        my = e.clientY;
        dot.style.left = mx - 3 + 'px';
        dot.style.top = my - 3 + 'px';
    });

    function animateRing() {
        rx += (mx - rx) * 0.15;
        ry += (my - ry) * 0.15;
        ring.style.left = rx - 18 + 'px';
        ring.style.top = ry - 18 + 'px';
        requestAnimationFrame(animateRing);
    }
    animateRing();

    // Expand cursor on interactive elements
    document.querySelectorAll('a, button, input, .chip, .arch-node, .ach-card, .contact-tile, .pipeline-stage').forEach(el => {
        el.addEventListener('mouseenter', () => ring.classList.add('hover'));
        el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
    });
})();

// ===== 2. Particle Network Background =====
(function initParticles() {
    const canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let W, H, particles = [], mouse = { x: null, y: null };
    const PARTICLE_COUNT = 55; // Reduced for performance
    const CONNECTION_DIST = 140;
    const CONN_DIST_SQ = CONNECTION_DIST * CONNECTION_DIST; // Pre-compute squared
    const MOUSE_DIST = 180;
    const CELL_SIZE = CONNECTION_DIST;
    let grid = {};

    let resizeTimeout;
    function resize() {
        W = canvas.width = window.innerWidth;
        H = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(resize, 150);
    });

    document.addEventListener('mousemove', e => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    }, { passive: true });

    class Particle {
        constructor() {
            this.x = Math.random() * W;
            this.y = Math.random() * H;
            this.vx = (Math.random() - 0.5) * 0.4;
            this.vy = (Math.random() - 0.5) * 0.4;
            this.r = Math.random() * 1.5 + 0.5;
        }
        update() {
            if (mouse.x !== null) {
                const dx = this.x - mouse.x;
                const dy = this.y - mouse.y;
                const distSq = dx * dx + dy * dy;
                if (distSq < MOUSE_DIST * MOUSE_DIST) {
                    const dist = Math.sqrt(distSq);
                    const force = (MOUSE_DIST - dist) / MOUSE_DIST * 0.015;
                    this.vx += dx * force;
                    this.vy += dy * force;
                }
            }
            this.vx *= 0.99;
            this.vy *= 0.99;
            this.x += this.vx;
            this.y += this.vy;
            if (this.x < 0 || this.x > W) this.vx *= -1;
            if (this.y < 0 || this.y > H) this.vy *= -1;
        }
    }

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push(new Particle());
    }

    // Spatial grid for O(n) connection lookups
    function buildGrid() {
        grid = {};
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const cx = (p.x / CELL_SIZE) | 0;
            const cy = (p.y / CELL_SIZE) | 0;
            const key = cx + ',' + cy;
            if (!grid[key]) grid[key] = [];
            grid[key].push(i);
        }
    }

    function drawConnections() {
        buildGrid();
        const drawn = new Set();
        ctx.lineWidth = 0.5;
        for (let i = 0; i < particles.length; i++) {
            const pi = particles[i];
            const cx = (pi.x / CELL_SIZE) | 0;
            const cy = (pi.y / CELL_SIZE) | 0;
            // Check 3x3 neighbour cells
            for (let ox = -1; ox <= 1; ox++) {
                for (let oy = -1; oy <= 1; oy++) {
                    const cell = grid[(cx + ox) + ',' + (cy + oy)];
                    if (!cell) continue;
                    for (let k = 0; k < cell.length; k++) {
                        const j = cell[k];
                        if (j <= i) continue;
                        const pairKey = i * PARTICLE_COUNT + j;
                        if (drawn.has(pairKey)) continue;
                        const pj = particles[j];
                        const dx = pi.x - pj.x;
                        const dy = pi.y - pj.y;
                        const distSq = dx * dx + dy * dy;
                        if (distSq < CONN_DIST_SQ) {
                            const alpha = 0.08 * (1 - Math.sqrt(distSq) / CONNECTION_DIST);
                            ctx.beginPath();
                            ctx.moveTo(pi.x, pi.y);
                            ctx.lineTo(pj.x, pj.y);
                            ctx.strokeStyle = `rgba(56,189,248,${alpha})`;
                            ctx.stroke();
                            drawn.add(pairKey);
                        }
                    }
                }
            }
        }
    }

    // Batch draw particles
    function drawParticles() {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function animate() {
        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < particles.length; i++) particles[i].update();
        drawParticles();
        drawConnections();
        requestAnimationFrame(animate);
    }
    animate();
})();

// ===== 3. Rotating Text =====
(function initRotatingText() {
    const el = document.getElementById('rotating-text');
    if (!el) return;

    const phrases = [
        'event-driven microservices',
        'high-throughput data pipelines',
        'search infrastructure at scale',
        'real-time recommendation engines',
        'developer tools that delight',
    ];
    let phraseIdx = 0, charIdx = 0, deleting = false;

    function type() {
        const phrase = phrases[phraseIdx];
        if (!deleting) {
            el.textContent = phrase.substring(0, charIdx + 1);
            charIdx++;
            if (charIdx === phrase.length) {
                deleting = true;
                setTimeout(type, 2000);
                return;
            }
            setTimeout(type, 50 + Math.random() * 30);
        } else {
            el.textContent = phrase.substring(0, charIdx - 1);
            charIdx--;
            if (charIdx === 0) {
                deleting = false;
                phraseIdx = (phraseIdx + 1) % phrases.length;
                setTimeout(type, 400);
                return;
            }
            setTimeout(type, 25);
        }
    }
    setTimeout(type, 1000);
})();

// ===== 4. Interactive Terminal =====
(function initTerminal() {
    const input = document.getElementById('term-input');
    const body = document.getElementById('term-body');
    const clearBtn = document.getElementById('term-clear');
    if (!input || !body) return;

    const commands = {
        help: () => `Available commands:
  <span class="r-key">whoami</span>      — about me
  <span class="r-key">skills</span>      — tech stack
  <span class="r-key">experience</span>  — work history
  <span class="r-key">projects</span>    — things I built
  <span class="r-key">education</span>   — academic background
  <span class="r-key">achievements</span>— milestones
  <span class="r-key">contact</span>     — reach out
  <span class="r-key">goto &lt;section&gt;</span> — scroll to a section
  <span class="r-key">clear</span>       — clear terminal
  <span class="r-key">sudo hire</span>   — 😉
  <span class="r-key">neofetch</span>    — system info`,

        whoami: () => `<span class="r-key">Name:</span>     <span class="r-val">Aditya Mishra</span>
<span class="r-key">Role:</span>     <span class="r-val">Backend Engineer @ Info Edge (Naukri.com)</span>
<span class="r-key">Location:</span> <span class="r-val">Noida, India</span>
<span class="r-key">Focus:</span>    <span class="r-val">Event-driven systems, Search infra, Performance</span>
<span class="r-key">Fun fact:</span> <span class="r-val">Cut processing from 8hrs to &lt;1min with Kafka</span>`,

        skills: () => `<table class="term-table">
<tr><th>Category</th><th>Technologies</th></tr>
<tr><td><span class="r-key">Backend</span></td><td>Spring Boot, FastAPI, Node.js, Express, Flask</td></tr>
<tr><td><span class="r-key">Messaging</span></td><td>Kafka, RabbitMQ</td></tr>
<tr><td><span class="r-key">Search</span></td><td>Elasticsearch</td></tr>
<tr><td><span class="r-key">Languages</span></td><td>Java, C++, Python, JavaScript</td></tr>
<tr><td><span class="r-key">Cloud</span></td><td>GCP, Docker, Kubernetes</td></tr>
<tr><td><span class="r-key">Databases</span></td><td>MySQL, MongoDB</td></tr>
<tr><td><span class="r-key">Frontend</span></td><td>React, Next.js, Tailwind</td></tr>
</table>`,

        experience: () => `<span class="r-val">▸ Software Engineer</span> @ Info Edge · Jan 2025–Present
  10M+ daily recs · 80% latency cut · Spring Boot 3 + Java 21

<span class="r-val">▸ SDE Intern</span> @ SproutsAI · May–Dec 2024
  Scheduling APIs · Google Calendar/Outlook/Teams integration

<span class="r-val">▸ Backend Intern</span> @ GrowthFarm · May–Jul 2023
  FastAPI + Vision AI + Playwright scraping pipeline`,

        projects: () => `<span class="r-val">▸ Precollege</span> <span class="r-comment">(Node.js, Express, Next.js)</span>
  100K+ users · 200+ mentor bookings · 35% bandwidth reduction
  Mentorship platform for college aspirants`,

        education: () => `<span class="r-val">🎓 B.Tech CSE (DS & AI)</span> — IIIT Ranchi
   CGPA: <span class="r-num">9.22</span> | 2021–2025 | 🥈 Silver Medalist

<span class="r-val">📚 HSC Science</span> — St. Johns School
   Score: <span class="r-num">93.20%</span> | 2018–2020`,

        achievements: () => `🥈 Institute <span class="r-val">Silver Medalist</span> — CSE (DS & AI), 2025
🧠 <span class="r-num">900+</span> DSA problems solved (LeetCode rating: <span class="r-num">1849</span>)
🌐 <span class="r-val">2 accepted PRs</span> to NeetCode (C++ solutions)
🎨 Graphic Design Coordinator — Octocon 3.0, Newsletter v1.0`,

        contact: () => `<span class="r-key">📧 Email:</span>    <span class="r-val">aditya.infoedge@gmail.com</span>
<span class="r-key">📱 Phone:</span>    <span class="r-val">+91 9450075409</span>
<span class="r-key">💼 LinkedIn:</span> <span class="r-val">linkedin.com/in/adityaiiitr</span>
<span class="r-key">🐙 GitHub:</span>   <span class="r-val">github.com/adityaiiitr</span>
<span class="r-key">🏆 LeetCode:</span> <span class="r-val">leetcode.com/adityaiiitr</span>
<span class="r-key">🌐 Website:</span>  <span class="r-val">adityaiiitr.in</span>`,

        neofetch: () => `<span class="r-val">       ___       ___</span>      <span class="r-key">aditya</span>@<span class="r-key">portfolio</span>
<span class="r-val">      / _ | ____/ (_)</span>     ──────────────────
<span class="r-val">     / __ |/ _  / /</span>      <span class="r-key">OS:</span> Backend Engineering
<span class="r-val">    /_/ |_/\\_,_/_/</span>       <span class="r-key">Kernel:</span> Java 21 + Spring Boot 3
                         <span class="r-key">Shell:</span> Kafka + Elasticsearch
                         <span class="r-key">CPU:</span> 900+ DSA Problems
                         <span class="r-key">Memory:</span> 9.22 CGPA
                         <span class="r-key">Uptime:</span> Since Jan 2025`,

        'sudo hire': () => `<span class="r-val">🎉 Great choice! Let's connect:</span>
   📧 aditya.infoedge@gmail.com
   💼 linkedin.com/in/adityaiiitr
<span class="r-comment">// I promise I don't cause prod incidents... often 😄</span>`,

        clear: () => '__CLEAR__',
    };

    function addOutput(html, isCommand = false) {
        const line = document.createElement('div');
        line.className = 'term-output-line';
        line.innerHTML = html;
        body.appendChild(line);
        body.scrollTop = body.scrollHeight;
    }

    function handleCommand(raw) {
        const cmd = raw.trim().toLowerCase();
        if (!cmd) return;

        // Echo command
        addOutput(`<div class="term-cmd-echo">❯ <span class="echo-cmd">${escapeHtml(raw)}</span></div>`);

        // Goto command
        if (cmd.startsWith('goto ')) {
            const section = cmd.replace('goto ', '').trim();
            const target = document.getElementById(section);
            if (target) {
                addOutput(`<div class="term-result"><span class="r-val">Navigating to ${section}...</span></div>`);
                setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
            } else {
                addOutput(`<div class="term-error">Section "${section}" not found. Try: about, architecture, skills, experience, projects, achievements, contact</div>`);
            }
            return;
        }

        if (commands[cmd]) {
            const result = commands[cmd]();
            if (result === '__CLEAR__') {
                body.innerHTML = '';
                return;
            }
            // Convert newlines to <br> for proper line display
            const formatted = result.replace(/\n/g, '<br>');
            addOutput(`<div class="term-result">${formatted}</div>`);
        } else {
            addOutput(`<div class="term-error">Command not found: ${escapeHtml(cmd)}. Type <span class="cmd-hint">help</span> for available commands.</div>`);
        }
    }

    function escapeHtml(s) {
        return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            handleCommand(input.value);
            input.value = '';
        }
    });

    if (clearBtn) {
        clearBtn.addEventListener('click', () => { body.innerHTML = ''; });
    }

    // Auto-play demo sequence after 3s
    let autoPlayed = false;
    const demoObserver = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting && !autoPlayed) {
            autoPlayed = true;
            setTimeout(async () => {
                const demoCmd = 'whoami';
                for (let i = 0; i < demoCmd.length; i++) {
                    input.value += demoCmd[i];
                    await new Promise(r => setTimeout(r, 80));
                }
                await new Promise(r => setTimeout(r, 300));
                handleCommand(demoCmd);
                input.value = '';
            }, 2500);
        }
    }, { threshold: 0.5 });
    const heroSection = document.getElementById('hero');
    if (heroSection) demoObserver.observe(heroSection);
})();

// ===== 5. Navbar Scroll =====
(function initNavbar() {
    const nav = document.getElementById('navbar');
    const toggle = document.getElementById('nav-toggle');
    const links = document.getElementById('nav-links');
    if (!nav) return;

    let lastY = 0;
    window.addEventListener('scroll', () => {
        const y = window.pageYOffset;
        if (y > lastY && y > 200) nav.classList.add('hidden');
        else nav.classList.remove('hidden');
        lastY = y;
    }, { passive: true });

    if (toggle && links) {
        toggle.addEventListener('click', () => links.classList.toggle('active'));
        links.querySelectorAll('.nav-link').forEach(l => l.addEventListener('click', () => links.classList.remove('active')));
    }
})();

// ===== 6. Scroll Reveal =====
(function initScrollReveal() {
    const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry, i) => {
            if (entry.isIntersecting) {
                setTimeout(() => entry.target.classList.add('visible'), i * 100);
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });

    document.querySelectorAll('.animate-in').forEach(el => obs.observe(el));
})();

// ===== 7. Pipeline Progress Indicator =====
(function initPipeline() {
    const stages = document.querySelectorAll('.pipeline-stage');
    const connectors = document.querySelectorAll('.pipeline-connector');
    if (!stages.length) return;

    const sectionIds = Array.from(stages).map(s => s.dataset.section);

    const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.id;
                const idx = sectionIds.indexOf(id);
                stages.forEach((s, i) => {
                    s.classList.remove('active', 'passed');
                    if (i < idx) s.classList.add('passed');
                    if (i === idx) s.classList.add('active');
                });
                connectors.forEach((c, i) => {
                    c.classList.toggle('active', i < idx);
                });
            }
        });
    }, { threshold: 0.3, rootMargin: '-20% 0px -50% 0px' });

    sectionIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) obs.observe(el);
    });
})();

// ===== 8. Animated Counters =====
(function initCounters() {
    function animateCounter(el) {
        // Check self first, then parent for data-value (hero metrics store it on parent .hm)
        const rawValue = el.getAttribute('data-value') || el.parentElement.getAttribute('data-value');
        const target = parseInt(rawValue);
        if (isNaN(target)) return; // Bail if no valid number
        const suffix = el.getAttribute('data-suffix') || el.parentElement.getAttribute('data-suffix') || '';
        const duration = 2000;
        const start = performance.now();

        function tick(now) {
            const p = Math.min((now - start) / duration, 1);
            const ease = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.floor(ease * target) + suffix;
            if (p < 1) requestAnimationFrame(tick);
            else el.textContent = target + suffix;
        }
        requestAnimationFrame(tick);
    }

    const obs = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.querySelectorAll('.hm-value, .impact-num').forEach(el => animateCounter(el));
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });

    document.querySelectorAll('.hero-metrics, .project-impact').forEach(el => obs.observe(el));
})();

// ===== 9. Skill Radar Chart =====
(function initRadar() {
    const canvas = document.getElementById('radar-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const size = 450;
    const center = size / 2;
    const maxRadius = 170;

    const skills = [
        { label: 'Backend', value: 0.95, color: '#38bdf8' },
        { label: 'Kafka/MQ', value: 0.90, color: '#a78bfa' },
        { label: 'Search', value: 0.90, color: '#34d399' },
        { label: 'Java/C++', value: 0.93, color: '#fb923c' },
        { label: 'Python', value: 0.85, color: '#f472b6' },
        { label: 'Cloud', value: 0.80, color: '#38bdf8' },
        { label: 'Databases', value: 0.85, color: '#a78bfa' },
        { label: 'Frontend', value: 0.75, color: '#34d399' },
    ];

    const n = skills.length;
    const angleStep = (Math.PI * 2) / n;
    let animProgress = 0;
    let animating = false;

    function getPoint(i, r) {
        const angle = angleStep * i - Math.PI / 2;
        return {
            x: center + Math.cos(angle) * r,
            y: center + Math.sin(angle) * r
        };
    }

    function draw() {
        ctx.clearRect(0, 0, size, size);

        // Grid rings
        for (let ring = 1; ring <= 4; ring++) {
            const r = (maxRadius / 4) * ring;
            ctx.beginPath();
            for (let i = 0; i <= n; i++) {
                const p = getPoint(i % n, r);
                i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
            }
            ctx.closePath();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Axis lines
        for (let i = 0; i < n; i++) {
            const p = getPoint(i, maxRadius);
            ctx.beginPath();
            ctx.moveTo(center, center);
            ctx.lineTo(p.x, p.y);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
            ctx.stroke();
        }

        // Data polygon
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
            const skill = skills[i % n];
            const r = maxRadius * skill.value * animProgress;
            const p = getPoint(i % n, r);
            i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();

        // Fill gradient
        const grad = ctx.createRadialGradient(center, center, 0, center, center, maxRadius);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
        grad.addColorStop(1, 'rgba(167, 139, 250, 0.05)');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Data points and labels
        for (let i = 0; i < n; i++) {
            const skill = skills[i];
            const r = maxRadius * skill.value * animProgress;
            const p = getPoint(i, r);

            // Dot
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = skill.color;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.3)';
            ctx.lineWidth = 1;
            ctx.stroke();

            // Label
            const lp = getPoint(i, maxRadius + 24);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '12px "JetBrains Mono"';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(skill.label, lp.x, lp.y);
        }
    }

    function animateIn() {
        if (animating) return;
        animating = true;
        const start = performance.now();
        const duration = 1500;

        function tick(now) {
            const p = Math.min((now - start) / duration, 1);
            animProgress = 1 - Math.pow(1 - p, 3); // ease out cubic
            draw();
            if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    // Trigger on scroll
    const obs = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting) {
            animateIn();
            obs.unobserve(canvas);
        }
    }, { threshold: 0.3 });
    obs.observe(canvas);
})();

// ===== 10. Magnetic Buttons =====
(function initMagnetic() {
    if (window.innerWidth < 768) return;
    document.querySelectorAll('.magnetic-btn').forEach(btn => {
        btn.addEventListener('mousemove', e => {
            const rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            btn.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
        });
        btn.addEventListener('mouseleave', () => {
            btn.style.transform = '';
        });
    });
})();

// ===== 11. Smooth Scroll =====
document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
        e.preventDefault();
        const target = document.querySelector(a.getAttribute('href'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
});

// ===== 12. Active Nav =====
(function initActiveNav() {
    const sections = document.querySelectorAll('.section, .hero');
    const links = document.querySelectorAll('.nav-link');

    const obs = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.id;
                links.forEach(l => {
                    l.classList.toggle('active', l.getAttribute('href') === `#${id}`);
                });
            }
        });
    }, { threshold: 0.3, rootMargin: '-64px 0px -50% 0px' });

    sections.forEach(s => obs.observe(s));
})();

// ===== 13. Scroll Cue Hide =====
(function () {
    const cue = document.getElementById('scroll-cue');
    if (!cue) return;
    window.addEventListener('scroll', () => {
        cue.style.opacity = window.pageYOffset > 100 ? '0' : '1';
        cue.style.pointerEvents = window.pageYOffset > 100 ? 'none' : 'auto';
    }, { passive: true });
})();

// ===== 14. Pipeline Click-to-Scroll =====
document.querySelectorAll('.pipeline-stage').forEach(stage => {
    stage.addEventListener('click', () => {
        const target = document.getElementById(stage.dataset.section);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
});
