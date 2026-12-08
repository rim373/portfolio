(() => {
  'use strict';

  // ================================================================ setup
  const cfg = window.PORTFOLIO_CONFIG || {};
  // Backend address; empty means "same address as this site".
  const apiBase = /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(String(cfg.apiBase || '')) ? cfg.apiBase : '';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const UI = {
    en: {
      skip: 'Skip to content',
      'nav.about': 'About', 'nav.experience': 'Experience', 'nav.projects': 'Projects',
      'nav.skills': 'Skills', 'nav.education': 'Education', 'nav.contact': 'Contact',
      'cta.projects': 'See my projects', 'cta.contact': 'Get in touch',
      'facts.degree': 'Degree', 'facts.languages': 'Languages',
      video: 'Demo video', enlarge: 'Open full size',
      details: 'View details', code: 'Code on GitHub', demo: 'Try the live demo', close: 'Close',
      prev: 'Previous project', next: 'Next project',
      certifications: 'Certifications', certificate: 'View certificate',
      'contact.title': 'Let\'s work together.',
      'contact.lead': 'Open to AI and data science roles. Write to me, I answer quickly.',
      email: 'Email',
      'form.name': 'Name', 'form.email': 'Email', 'form.message': 'Message', 'form.send': 'Send message',
      'form.sending': 'Sending…',
      'form.ok': 'Thank you, your message was sent.',
      'form.invalid': 'Please fill in your name, a valid email and a message of at least 10 characters.',
      'form.error': 'The message could not be sent. Please email me directly.',
      'form.rate': 'Too many messages. Please try again later.',
      'load.wait': 'Loading content…', 'load.slow': 'The server is waking up, one moment…',
      'load.fail': 'Content could not be loaded. Please refresh the page in a minute.',
      switchLabel: 'Passer en français', switchTo: 'FR',
      title: 'Rim Barnat | AI & Data Science Engineer',
    },
    fr: {
      skip: 'Aller au contenu',
      'nav.about': 'À propos', 'nav.experience': 'Expérience', 'nav.projects': 'Projets',
      'nav.skills': 'Compétences', 'nav.education': 'Formation', 'nav.contact': 'Contact',
      'cta.projects': 'Voir mes projets', 'cta.contact': 'Me contacter',
      'facts.degree': 'Diplôme', 'facts.languages': 'Langues',
      video: 'Vidéo démo', enlarge: 'Ouvrir en grand',
      details: 'Voir les détails', code: 'Code sur GitHub', demo: 'Tester la démo', close: 'Fermer',
      prev: 'Projet précédent', next: 'Projet suivant',
      certifications: 'Certifications', certificate: 'Voir le certificat',
      'contact.title': 'Travaillons ensemble.',
      'contact.lead': 'Ouverte aux opportunités en IA et data science. Écrivez-moi, je réponds rapidement.',
      email: 'E-mail',
      'form.name': 'Nom', 'form.email': 'E-mail', 'form.message': 'Message', 'form.send': 'Envoyer',
      'form.sending': 'Envoi…',
      'form.ok': 'Merci, votre message a bien été envoyé.',
      'form.invalid': 'Merci d\'indiquer votre nom, un e-mail valide et un message d\'au moins 10 caractères.',
      'form.error': 'Le message n\'a pas pu être envoyé. Écrivez-moi directement par e-mail.',
      'form.rate': 'Trop de messages. Merci de réessayer plus tard.',
      'load.wait': 'Chargement du contenu…', 'load.slow': 'Le serveur démarre, un instant…',
      'load.fail': 'Le contenu n\'a pas pu être chargé. Merci d\'actualiser la page dans une minute.',
      switchLabel: 'Switch to English', switchTo: 'EN',
      title: 'Rim Barnat | Ingénieure IA & Data Science',
    },
  };

  // Icon shapes are fixed here in the code, never taken from content.
  const ICONS = {
    mail: { box: '0 0 24 24', stroke: true, d: 'M3 5.5h18v13H3zM3 6.5l9 6.5 9-6.5' },
    github: { box: '0 0 16 16', d: 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z' },
    linkedin: { box: '0 0 24 24', d: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
    whatsapp: { box: '0 0 24 24', d: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z' },
  };

  let lang = 'en';
  try {
    const saved = localStorage.getItem('lang');
    lang = saved === 'fr' || saved === 'en' ? saved : (navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  } catch { /* storage blocked: keep default */ }

  let data = null;

  // ================================================================ helpers
  const $ = (id) => document.getElementById(id);
  const ui = (key) => UI[lang][key] || UI.en[key] || '';

  // Picks the current language out of {"en": ..., "fr": ...}.
  const tr = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value[lang] ?? value.en ?? '' : value ?? '');

  // All content is inserted as text (never as HTML), so database content cannot inject markup.
  function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value == null) continue;
      if (key === 'text') node.textContent = value;
      else if (key === 'class') node.className = value;
      else node.setAttribute(key, value);
    }
    for (const child of children) if (child) node.append(child);
    return node;
  }

  function icon(name) {
    const def = ICONS[name];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', def.box);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', def.stroke ? 'icon icon-stroke' : 'icon');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', def.d);
    svg.append(path);
    return svg;
  }

  // Links from content: https and mailto only.
  function safeUrl(value) {
    try {
      const url = new URL(String(value));
      return url.protocol === 'https:' || url.protocol === 'mailto:' ? url.href : null;
    } catch {
      return null;
    }
  }

  // Images and videos: content stores "media/<file>"; the file itself is served by the
  // backend, which reads it from the private Supabase bucket.
  function safeMedia(value) {
    const match = typeof value === 'string' && /^media\/([A-Za-z0-9][A-Za-z0-9._-]*)$/.exec(value);
    return match && !match[1].includes('..') ? `${apiBase}/api/media/${match[1]}` : null;
  }

  const external = (href, props, children) => el('a', { href, target: '_blank', rel: 'noopener noreferrer', ...props }, children);
  const chips = (items) => el('ul', { class: 'chips' }, (items || []).map((item) => el('li', { text: item })));
  const bullets = (items) => el('ul', { class: 'bullets' }, (tr(items) || []).map((item) => el('li', { text: item })));
  const pad = (n) => String(n).padStart(2, '0');

  // ================================================================ rendering
  function renderStatic() {
    document.documentElement.lang = lang;
    document.title = ui('title');
    for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = ui(node.dataset.i18n);
    const toggle = $('lang-toggle');
    toggle.textContent = ui('switchTo');
    toggle.setAttribute('aria-label', ui('switchLabel'));
    showLoadState();
    $('project-prev').setAttribute('aria-label', ui('prev'));
    $('project-next').setAttribute('aria-label', ui('next'));
  }

  function renderHero(p) {
    $('hero-name').textContent = p.name || '';
    $('hero-headline').textContent = tr(p.headline);
  }

  function renderAbout(p) {
    $('about-summary').textContent = tr(p.summary);

    // Latest diploma as a highlighted card.
    const latest = (data.education || [])[0];
    $('degree-card').replaceChildren(...(latest ? [
      el('p', { class: 'dc-label', text: ui('facts.degree') }),
      el('h3', { text: tr(latest.degree) }),
      el('p', { class: 'dc-school', text: tr(latest.school) }),
      el('p', { class: 'dc-foot' }, [
        el('span', { text: latest.period }),
        latest.note && el('strong', { text: tr(latest.note) }),
      ]),
    ] : []));

    const photo = safeMedia(p.photo);
    const frame = $('about-photo');
    frame.hidden = !photo;
    frame.replaceChildren(...(photo ? [el('img', { src: photo, alt: p.name || '', width: '227', height: '262' })] : []));
    frame.parentElement.classList.toggle('has-photo', Boolean(photo));

    // Languages in one band: "Arabic Native • French B2 • ..."
    $('language-list').replaceChildren(...(p.languages || []).map((l) =>
      el('li', {}, [el('strong', { text: tr(l.name) }), el('span', { text: tr(l.level) })])));
  }

  function renderExperience() {
    $('experience-list').replaceChildren(...(data.experiences || []).map((e) =>
      el('li', {}, [
        el('span', { class: 'tl-dot' }),
        el('article', { class: 'tl-card' }, [
          el('div', { class: 'tl-head' }, [
            el('div', {}, [
              el('span', { class: 'tl-date', text: tr(e.period) }),
              el('span', { class: 'tl-place', text: e.location }),
              el('h3', { text: e.company }),
              el('p', { class: 'role', text: tr(e.role) }),
            ]),
          ]),
          bullets(e.bullets),
          chips(e.stack),
        ]),
      ])));
  }

  function renderProjects() {
    $('project-list').replaceChildren(...(data.projects || []).map((x, i) => {
      const cover = safeMedia((x.images || [])[0]);
      const clip = safeMedia(x.video);
      const open = el('button', { class: 'btn btn-green', type: 'button', text: `${ui('details')} →` });
      open.addEventListener('click', () => openProject(x));
      return el('article', { class: 'pcard' }, [
        el('div', { class: 'pcover' }, [
          clip ? el('video', { src: `${clip}#t=2`, muted: '', preload: 'metadata', playsinline: '', tabindex: '-1', 'aria-hidden': 'true' })
            : cover ? el('img', { src: cover, alt: '', loading: 'lazy' })
              : el('span', { class: 'pnum', text: pad(i + 1) }),
          x.badge && el('span', { class: 'ptag', text: tr(x.badge).split(' · ')[0] }),
          clip && el('span', { class: 'ptag', text: `▶ ${ui('video')}` }),
        ]),
        el('div', { class: 'pbody' }, [
          x.period && el('p', { class: 'period', text: tr(x.period) }),
          el('h3', { text: tr(x.title) }),
          el('p', { class: 'summary', text: tr(x.summary) }),
          chips((x.stack || []).slice(0, 4)),
          open,
        ]),
      ]);
    }));
    updateCarousel();
  }

  function openProject(x) {
    const dialog = $('project-dialog');
    const close = el('button', { class: 'd-close', type: 'button', 'aria-label': ui('close'), text: '✕' });
    close.addEventListener('click', () => dialog.close());

    const video = safeMedia(x.video);
    const images = (x.images || []).map(safeMedia).filter(Boolean);
    const media = [
      video && el('video', { src: video, controls: '', preload: 'metadata', playsinline: '' }),
      ...images.map((src) => el('a', { href: src, target: '_blank', rel: 'noopener', title: ui('enlarge') },
        [el('img', { src, alt: tr(x.title), loading: 'lazy' })])),
    ].filter(Boolean);

    const github = safeUrl(x.github);
    const demo = safeUrl(x.demo);

    dialog.replaceChildren(
      close,
      media.length ? el('div', { class: 'd-media' }, media) : '',
      el('div', { class: 'd-body' }, [
        x.period && el('p', { class: 'period', text: tr(x.period) }),
        el('h3', { id: 'dialog-title', text: tr(x.title) }),
        x.badge && el('p', { class: 'd-badge', text: tr(x.badge) }),
        el('p', { class: 'summary', text: tr(x.summary) }),
        bullets(x.bullets),
        chips(x.stack),
        (github || demo) && el('div', { class: 'd-actions' }, [
          demo && external(demo, { class: 'btn btn-green' }, [`${ui('demo')} ↗`]),
          github && external(github, { class: 'btn' }, [icon('github'), ui('code')]),
        ]),
      ]),
    );
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  // One line per category: the category is a label on the line, each skill a point along it.
  function renderSkills() {
    $('skill-list').replaceChildren(...(data.skills || []).map((s) => {
      const line = el('div', { class: 'sgroup', tabindex: '0' }, [
        el('h3', {}, [el('span', { text: tr(s.category) })]),
        el('ul', {}, (s.items || []).map((item) => el('li', {}, [el('span', { text: item })]))),
      ]);
      dragToScroll(line);
      line.addEventListener('scroll', () => markSkillLine(line), { passive: true });
      return line;
    }));
    markSkillLines();
  }

  // A line that is wider than the screen fades out on the right until its end is reached.
  function markSkillLine(line) {
    line.classList.toggle('more', line.scrollWidth > line.clientWidth + 1);
    line.classList.toggle('at-end', line.scrollLeft + line.clientWidth >= line.scrollWidth - 2);
  }
  function markSkillLines() {
    document.querySelectorAll('.sgroup').forEach(markSkillLine);
  }

  // Touch screens scroll the band natively; this adds the same gesture for a mouse.
  function dragToScroll(band) {
    let startX = null;
    let startLeft = 0;
    band.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      startX = event.clientX;
      startLeft = band.scrollLeft;
      band.setPointerCapture(event.pointerId);
      band.classList.add('dragging');
    });
    band.addEventListener('pointermove', (event) => {
      if (startX !== null) band.scrollLeft = startLeft - (event.clientX - startX);
    });
    const stop = () => { startX = null; band.classList.remove('dragging'); };
    band.addEventListener('pointerup', stop);
    band.addEventListener('pointercancel', stop);
  }

  function renderEducation() {
    // Oldest first: the timeline reads left to right.
    $('education-list').replaceChildren(...[...(data.education || [])].reverse().map((d) =>
      el('li', {}, [
        el('p', { class: 'year', text: d.period }),
        el('h3', { text: tr(d.school) }),
        el('p', { text: tr(d.degree) }),
        d.note && el('p', { class: 'note', text: tr(d.note) }),
      ])));

    $('certification-list').replaceChildren(...(data.certifications || []).map((c) => {
      const href = safeUrl(c.url);
      const score = c.score && Number(c.score.value) > 0 && Number(c.score.max) > 0 ? c.score : null;
      const body = score
        ? [
          el('span', { class: 'issuer', text: `${c.issuer} · ${tr(c.name)}` }),
          el('span', { class: 'value' }, [String(score.value), el('small', { text: ` / ${score.max}` })]),
          (() => {
            const fill = el('span');
            fill.style.width = `${Math.min(100, (score.value / score.max) * 100)}%`;
            return el('span', { class: 'bar' }, [fill]);
          })(),
        ]
        : [el('span', { class: 'issuer', text: c.issuer }), el('span', { class: 'cname', text: tr(c.name) })];
      if (href) body.push(el('span', { class: 'more', text: `${ui('certificate')} ↗` }));
      const cls = score ? 'cert cert-score' : 'cert';
      return el('li', { class: score ? 'score-item' : null }, [
        href ? external(href, { class: cls }, body) : el('div', { class: cls }, body),
      ]);
    }));
  }

  function renderContact(p) {
    const phone = String(p.whatsapp || '').replace(/\D/g, '');
    const links = [
      p.email && ['mail', ui('email'), p.email, `mailto:${p.email}`],
      p.linkedin && ['linkedin', 'LinkedIn', String(p.linkedin).replace(/^https:\/\/(www\.)?linkedin\.com/, ''), p.linkedin],
      p.github && ['github', 'GitHub', String(p.github).replace(/^https:\/\/github\.com\//, '@'), p.github],
      phone.length >= 8 && ['whatsapp', 'WhatsApp', `+${phone}`, `https://wa.me/${phone}`],
    ].filter(Boolean);
    $('contact-links').replaceChildren(...links.map(([name, label, value, url]) => {
      const href = safeUrl(url);
      return href && el('li', {}, [
        external(href, {}, [icon(name), el('span', { class: 'label', text: label }), el('span', { class: 'value', text: value })]),
      ]);
    }).filter(Boolean));
  }

  function render() {
    renderStatic();
    if (!data) return;
    const p = data.profile || {};
    renderHero(p);
    renderAbout(p);
    renderExperience();
    renderProjects();
    renderSkills();
    renderEducation();
    renderContact(p);
  }

  // ================================================================ interactions
  function updateCarousel() {
    const track = $('project-list');
    const shown = track.scrollWidth ? (track.scrollLeft + track.clientWidth) / track.scrollWidth : 1;
    $('project-progress').style.transform = `scaleX(${Math.min(1, shown)})`;
  }

  function setupCarousel() {
    const track = $('project-list');
    const step = () => (track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 20 : 320);
    const move = (direction) => track.scrollBy({ left: direction * step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    $('project-prev').addEventListener('click', () => move(-1));
    $('project-next').addEventListener('click', () => move(1));
    track.addEventListener('scroll', updateCarousel, { passive: true });
    window.addEventListener('resize', updateCarousel);
    track.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    });

    // Click on the dark area around the dialog closes it.
    const dialog = $('project-dialog');
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    // Stop a playing video when the dialog closes.
    dialog.addEventListener('close', () => { if (!dialog.open) dialog.replaceChildren(); });
  }

  // Highlights the nav link of the section on screen.
  function setupNav() {
    const links = new Map([...document.querySelectorAll('.nav-links a')].map((a) => [a.getAttribute('href').slice(1), a]));
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const [id, link] of links) link.classList.toggle('active', id === entry.target.id);
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    for (const id of links.keys()) { const section = $(id); if (section) observer.observe(section); }
    const top = $('top');
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) for (const link of links.values()) link.classList.remove('active');
    }, { rootMargin: '-45% 0px -50% 0px' }).observe(top);
  }

  function setupReveal() {
    const targets = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) { targets.forEach((t) => t.classList.add('in')); return; }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach((target) => observer.observe(target));
  }

  // Animated network of nodes behind the hero; reacts to the pointer.
  function setupHeroCanvas() {
    const canvas = $('hero-canvas');
    const hero = $('top');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const LINK = 140;
    let width = 0, height = 0, points = [], frameId = 0, onScreen = true;
    const pointer = { x: -9999, y: -9999 };

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width; height = rect.height;
      canvas.width = width * ratio; canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.max(18, Math.min(80, Math.round((width * height) / 15000)));
      points = Array.from({ length: count }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 2 + 1.2, solid: Math.random() < 0.3,
      }));
      draw();
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      for (const p of points) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
      }
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const b = points[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            ctx.strokeStyle = `rgba(179, 190, 130, ${0.28 * (1 - d / LINK)})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        const dp = Math.hypot(a.x - pointer.x, a.y - pointer.y);
        if (dp < 200) {
          ctx.strokeStyle = `rgba(243, 240, 231, ${0.55 * (1 - dp / 200)})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
        }
      }
      for (const p of points) {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        if (p.solid) { ctx.fillStyle = 'rgba(179, 190, 130, .9)'; ctx.fill(); }
        else { ctx.strokeStyle = 'rgba(179, 190, 130, .7)'; ctx.lineWidth = 1; ctx.stroke(); }
      }
    }

    function loop() {
      draw();
      frameId = onScreen && !reduceMotion ? requestAnimationFrame(loop) : 0;
    }

    hero.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left; pointer.y = event.clientY - rect.top;
    });
    hero.addEventListener('pointerleave', () => { pointer.x = pointer.y = -9999; });
    window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        if (onScreen && !frameId && !reduceMotion) loop();
      }).observe(hero);
    }
    resize();
    if (!reduceMotion) loop();
  }

  // ================================================================ data
  async function fetchJson(url, options = {}, timeoutMs = 15000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // All content comes from the backend (FastAPI -> Supabase); nothing is stored in the site.
  // Free hosting may need up to a minute to wake the backend, so we keep trying for a while.
  let loadState = 'load.wait';
  function showLoadState() {
    $('load-status').textContent = data ? '' : ui(loadState);
  }

  async function load() {
    for (let attempt = 1; attempt <= 30; attempt += 1) {
      try {
        const fresh = await fetchJson(`${apiBase}/api/portfolio`);
        if (fresh && fresh.profile) {
          data = fresh;
          document.documentElement.classList.remove('loading');
          render();
          $('contact-form').hidden = false;
          return;
        }
      } catch (error) {
        console.info(`Backend not ready (attempt ${attempt}):`, error.message);
      }
      loadState = 'load.slow';
      showLoadState();
      await new Promise((resolve) => setTimeout(resolve, 4000));
    }
    loadState = 'load.fail';
    showLoadState();
  }

  // ================================================================ contact form
  function setupForm() {
    const form = $('contact-form');
    // The form stays hidden until load() has reached the backend.
    const status = $('form-status');
    const say = (key, isError) => {
      status.textContent = ui(key);
      status.classList.toggle('error', Boolean(isError));
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const fields = new FormData(form);
      const name = String(fields.get('name') || '').trim();
      const email = String(fields.get('email') || '').trim();
      const message = String(fields.get('message') || '').trim();

      if (fields.get('website')) { form.reset(); say('form.ok'); return; } // bot
      if (!name || name.length > 100 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254
          || message.length < 10 || message.length > 2000) {
        say('form.invalid', true);
        return;
      }

      const button = form.querySelector('button');
      button.disabled = true;
      say('form.sending');
      try {
        const response = await fetch(`${apiBase}/api/contact`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, message, website: '' }),
        });
        if (response.status === 429) { say('form.rate', true); return; }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        form.reset();
        say('form.ok');
      } catch {
        say('form.error', true);
      } finally {
        button.disabled = false;
      }
    });
  }

  // ================================================================ start
  document.documentElement.classList.add('js', 'loading');
  $('year').textContent = new Date().getFullYear();

  $('lang-toggle').addEventListener('click', () => {
    lang = lang === 'en' ? 'fr' : 'en';
    try { localStorage.setItem('lang', lang); } catch { /* ignore */ }
    $('form-status').textContent = '';
    render();
  });

  renderStatic();
  setupNav();
  setupReveal();
  setupCarousel();
  window.addEventListener('resize', markSkillLines);
  setupHeroCanvas();
  setupForm();
  load();
})();
