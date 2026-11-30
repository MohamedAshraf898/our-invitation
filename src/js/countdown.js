/* ==========================================================================
   countdown.js — real-time countdown to the wedding in Africa/Cairo time
   ========================================================================== */

/* Offset (ms) of `timeZone` from UTC at a given instant, via Intl — handles DST
   without hard-coding Egypt's rules. */
function tzOffset(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date);
  const v = Object.fromEntries(parts.filter((p) => p.type !== 'literal').map((p) => [p.type, +p.value]));
  const asUTC = Date.UTC(v.year, v.month - 1, v.day, v.hour, v.minute, v.second);
  return asUTC - (date.getTime() - date.getMilliseconds());
}

/* "2027-01-28" + "00:00" in Africa/Cairo → UTC epoch ms */
export function zonedTime(dateStr, timeStr, timeZone) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm, 0);
  let utc = guess - tzOffset(new Date(guess), timeZone);
  utc = guess - tzOffset(new Date(utc), timeZone); // second pass settles DST edges
  return utc;
}

export function initCountdown({ date, localTime, timeZone }, { onZero, reduced } = {}) {
  const root = document.getElementById('countdown');
  if (!root) return () => {};
  const section = root.closest('.date');
  const done = document.getElementById('countdown-done');
  const els = {
    days: root.querySelector('[data-unit="days"]'),
    hours: root.querySelector('[data-unit="hours"]'),
    minutes: root.querySelector('[data-unit="minutes"]'),
    seconds: root.querySelector('[data-unit="seconds"]'),
  };
  const rings = {
    days: root.querySelector('[data-ring="days"]'),
    hours: root.querySelector('[data-ring="hours"]'),
    minutes: root.querySelector('[data-ring="minutes"]'),
    seconds: root.querySelector('[data-ring="seconds"]'),
  };
  const CIRC = 289.03;
  const target = zonedTime(date, localTime, timeZone);
  function setRing(k, frac) {
    const el = rings[k];
    if (!el) return;
    const off = CIRC * (1 - Math.max(0, Math.min(1, frac)));
    // when a ring wraps back to full, jump instead of sweeping backwards
    const prev = +el.dataset.off || CIRC;
    if (window.gsap && !reduced && off <= prev + 1) window.gsap.to(el, { strokeDashoffset: off, duration: 0.9, ease: 'power2.out' });
    else el.style.strokeDashoffset = off;
    el.dataset.off = off;
  }
  const last = {};
  let timer = 0;
  let finished = false;

  const pad = (n, len = 2) => String(n).padStart(len, '0');

  function roll(el, value) {
    const g = window.gsap;
    const old = el.querySelector('.roll');
    const next = document.createElement('span');
    next.className = 'roll';
    next.textContent = value;
    if (!old || !g || reduced || document.hidden) {
      el.textContent = '';
      el.appendChild(next);
      return;
    }
    next.style.position = 'absolute';
    next.style.left = '0';
    next.style.right = '0';
    next.style.top = '0';
    el.appendChild(next);
    g.fromTo(next, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: 'expo.out', onComplete: () => { next.style.position = ''; } });
    g.to(old, { yPercent: -100, opacity: 0, duration: 0.6, ease: 'expo.out', onComplete: () => old.remove() });
  }

  function finish(daysSince) {
    finished = true;
    section.classList.add('is-today');
    done.hidden = false;
    if (daysSince >= 1) {
      done.querySelector('.countdown__done-title').textContent = 'Forever began on January 28, 2027.';
      done.querySelector('.countdown__done-sub').textContent = 'Thank you for being part of our story.';
    }
    window.gsap?.fromTo(done, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1.6, ease: 'expo.out' });
    onZero?.();
  }

  function tick() {
    const now = Date.now();
    let diff = target - now;
    if (diff <= 0) {
      if (!finished) finish(Math.floor(-diff / 86400000));
      return;
    }
    const s = Math.floor(diff / 1000);
    const vals = {
      days: pad(Math.floor(s / 86400), 3),
      hours: pad(Math.floor((s % 86400) / 3600)),
      minutes: pad(Math.floor((s % 3600) / 60)),
      seconds: pad(s % 60),
    };
    for (const k in vals) {
      if (vals[k] !== last[k]) {
        roll(els[k], vals[k]);
        last[k] = vals[k];
      }
    }
    // each dial fills as its unit runs out (a full ring = a fresh minute / hour / day)
    setRing('seconds', (s % 60) / 60);
    setRing('minutes', (s % 3600) / 3600);
    setRing('hours', (s % 86400) / 86400);
    setRing('days', Math.floor(s / 86400) / 365); // share of a year left
    root.setAttribute('aria-label', `${+vals.days} days, ${+vals.hours} hours, ${+vals.minutes} minutes until the wedding`);
    // align the next tick with the next whole second
    timer = setTimeout(tick, 1000 - (now % 1000) + 8);
  }

  tick();
  return () => clearTimeout(timer);
}
