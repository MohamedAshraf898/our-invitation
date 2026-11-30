/* ==========================================================================
   interactions.js — cursor, magnetic hovers, sound toggles, the sealed letter
   ========================================================================== */

/* ------------------------------------------------------------ cursor */
export function initCursor() {
  const g = window.gsap;
  const root = document.querySelector('.cursor');
  if (!root || !g) return;
  const dot = root.querySelector('.cursor__dot');
  const ring = root.querySelector('.cursor__ring');
  const dx = g.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
  const dy = g.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
  const rx = g.quickTo(ring, 'x', { duration: 0.55, ease: 'power3' });
  const ry = g.quickTo(ring, 'y', { duration: 0.55, ease: 'power3' });
  g.set([dot, ring], { x: innerWidth / 2, y: innerHeight / 2 });

  // golden sparkle trail
  let lastSpark = 0, lastX = 0, lastY = 0, alive = 0;
  function spark(x, y) {
    if (alive > 28) return;
    alive++;
    const s = document.createElement('span');
    s.className = Math.random() < 0.3 ? 'trail trail--star' : 'trail';
    document.body.appendChild(s);
    g.fromTo(s, { x, y, scale: 0.6 + Math.random() * 0.8, opacity: 1, rotate: Math.random() * 90 }, {
      x: x + (Math.random() - 0.5) * 30,
      y: y + 14 + Math.random() * 26,
      scale: 0,
      opacity: 0,
      rotate: '+=120',
      duration: 0.9 + Math.random() * 0.6,
      ease: 'power2.out',
      onComplete: () => { s.remove(); alive--; },
    });
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    const now = performance.now();
    const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
    if (now - lastSpark > 45 && dist > 14) {
      lastSpark = now; lastX = e.clientX; lastY = e.clientY;
      spark(e.clientX, e.clientY);
    }
  }, { passive: true });

  const interactive = 'a, button, label, input, textarea, [data-cursor]';
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest(interactive);
    if (!t) return;
    const label = t.getAttribute('data-cursor');
    root.classList.toggle('is-label', !!label);
    root.classList.toggle('is-hover', !label);
    ring.setAttribute('data-label', label || '');
  });
  document.addEventListener('pointerout', (e) => {
    const t = e.target.closest(interactive);
    if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
    root.classList.remove('is-hover', 'is-label');
  });
  document.addEventListener('mouseleave', () => g.to(root, { opacity: 0, duration: 0.3 }));
  document.addEventListener('mouseenter', () => g.to(root, { opacity: 1, duration: 0.3 }));
}

/* ------------------------------------------------------------ magnetic */
export function initMagnetic() {
  const g = window.gsap;
  document.querySelectorAll('.magnetic').forEach((el) => {
    const strength = el.classList.contains('intro__enter') ? 0.35 : 0.25;
    const xTo = g.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    const yTo = g.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

/* ------------------------------------------------------------ sound */
export function initSoundToggles(audio) {
  const introBtn = document.getElementById('intro-sound');
  const chromeBtn = document.getElementById('sound-toggle');
  const introLabel = introBtn?.querySelector('.intro__sound-label');

  if (!audio.supported) {
    introBtn?.setAttribute('hidden', '');
    chromeBtn?.setAttribute('hidden', '');
    return;
  }

  // Before entering, the intro toggle only records the preference — no audio yet.
  let entered = false;
  audio.onChange((on) => {
    [introBtn, chromeBtn].forEach((b) => b?.setAttribute('aria-pressed', String(on)));
    if (introLabel) introLabel.textContent = on ? 'Sound on' : 'Sound off';
    chromeBtn?.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
  });
  introBtn?.addEventListener('click', () => audio.setEnabled(!audio.enabled, { fromGesture: entered }));
  chromeBtn?.addEventListener('click', () => audio.toggle());

  document.addEventListener('visibilitychange', () => (document.hidden ? audio.pause() : audio.resume()));
  return { markEntered: () => { entered = true; } };
}

/* ------------------------------------------------------------ anchors */
export function initAnchors(lenis) {
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id === '#top' ? 0 : document.querySelector(id);
      if (target === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 2.2 });
      else if (target === 0) window.scrollTo({ top: 0, behavior: 'smooth' });
      else target.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

/* ------------------------------------------------------------ add to calendar
   Builds an .ics file in the browser — nothing is sent anywhere. */
export function initCalendar(config, audio) {
  const btn = document.getElementById('add-calendar');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const d = config.wedding.date.replace(/-/g, '');
    const next = new Date(`${config.wedding.date}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    const end = next.toISOString().slice(0, 10).replace(/-/g, '');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mohamed & Aliaa//Wedding//EN', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:mohamed-aliaa-${d}@wedding`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${d}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${config.couple.groom} & ${config.couple.bride} — Wedding`,
      `LOCATION:${config.venue.name}\\, ${config.venue.place}\\, Alexandria\\, Egypt`,
      'DESCRIPTION:Some stories are written in the stars.',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mohamed-aliaa-wedding.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    audio?.play('success');
  });
}
