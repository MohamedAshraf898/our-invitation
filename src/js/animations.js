/* ==========================================================================
   animations.js — GSAP choreography
   --------------------------------------------------------------------------
   · splitText()         – licence-free character / word splitter
   · playIntro()         – the first 10 seconds
   · enter()             – the "Enter our story" transition
   · initScrollScenes()  – each section's own animation identity, plus the
                           WebGL scene state synced to scroll
   ========================================================================== */

const gsap = () => window.gsap;

/* ------------------------------------------------------------ text split */
export function splitText(el, mode = 'chars') {
  if (el.dataset.splitDone) return { chars: [...el.querySelectorAll('.split-char')], words: [...el.querySelectorAll('.split-word')] };
  const text = el.textContent.trim().replace(/\s+/g, ' ');
  el.setAttribute('aria-label', text);
  el.textContent = '';
  const chars = [];
  const words = [];
  text.split(' ').forEach((word, wi, arr) => {
    const w = document.createElement('span');
    w.className = 'split-word';
    w.setAttribute('aria-hidden', 'true');
    if (mode === 'words') {
      const wrap = document.createElement('span');
      wrap.className = 'split-char-wrap';
      const inner = document.createElement('span');
      inner.className = 'split-char';
      inner.textContent = word;
      wrap.appendChild(inner);
      w.appendChild(wrap);
      chars.push(inner);
    } else {
      [...word].forEach((ch) => {
        const wrap = document.createElement('span');
        wrap.className = 'split-char-wrap';
        const c = document.createElement('span');
        c.className = 'split-char';
        c.textContent = ch;
        wrap.appendChild(c);
        w.appendChild(wrap);
        chars.push(c);
      });
    }
    words.push(w);
    el.appendChild(w);
    if (wi < arr.length - 1) {
      const sp = document.createElement('span');
      sp.className = 'split-space';
      sp.setAttribute('aria-hidden', 'true');
      sp.textContent = ' ';
      el.appendChild(sp);
    }
  });
  el.dataset.splitDone = '1';
  return { chars, words };
}

export function splitAll() {
  const out = new Map();
  document.querySelectorAll('[data-split]').forEach((el) => {
    const mode = el.dataset.split === 'words' ? 'words' : 'chars';
    out.set(el, splitText(el, mode));
  });
  return out;
}

/* ------------------------------------------------------------ scene states */
function sceneStates(mobile) {
  return {
    hero: {
      camZ: 10, camX: 0, camY: 0, lookY: 0, roll: 0, fitWidth: 6.8, parallax: 0.55,
      heartX: 0, heartY: mobile ? 0.2 : 0, heartZ: -1.5, heartScale: 0.82, heartOpacity: 0.8, heartGlow: 1, spin: 1,
      ringsOpacity: 1, ringsScale: 1.15, arch: 0, archGlow: 0,
      coreGlow: 0.3, coreScale: 1.4, haloOpacity: 0.2, starOpacity: 1, spinSpeed: 1, exposure: 1.15,
    },
    story: {
      camZ: 11, camX: 0, camY: 0, lookY: 0, roll: -0.03, fitWidth: mobile ? 6.2 : 10,
      heartX: 0, heartY: mobile ? 0.6 : 0.4, heartZ: -7, heartScale: 0.9,
      heartOpacity: 0.3, heartGlow: 0.8, spin: 0.7,
      ringsOpacity: 0.55, ringsScale: 1.2, arch: 0, archGlow: 0,
      coreGlow: 0.35, coreScale: 1.2, haloOpacity: 0.12, starOpacity: 0.85, spinSpeed: 1.4, exposure: 1.1,
    },
    date: {
      camZ: 12, camX: 0, camY: -0.4, lookY: 0, roll: 0.02, fitWidth: 7,
      heartX: 0, heartY: 0, heartZ: -5, heartScale: 1.25, heartOpacity: 0.32, heartGlow: 0.6, spin: 0.5,
      ringsOpacity: 0.45, ringsScale: 1.3, arch: 0, archGlow: 0,
      coreGlow: 0.22, coreScale: 2, haloOpacity: 0.14, starOpacity: 1, spinSpeed: 2.2, exposure: 1.1,
    },
    venue: {
      camZ: 9, camX: mobile ? 0 : 1.7, camY: 0.2, lookY: 0.9, roll: 0, fitWidth: 4.6, parallax: 0.35,
      heartX: 0, heartY: 1.4, heartZ: -46, heartScale: mobile ? 1.6 : 2.6, heartOpacity: mobile ? 0.45 : 0.9, heartGlow: 1.4, spin: 0.6,
      ringsOpacity: mobile ? 0.35 : 0.7, ringsScale: 1, arch: mobile ? 0.55 : 1, archGlow: 1,
      coreGlow: 1, coreScale: 3.2, haloOpacity: 0.3, starOpacity: 0.55, spinSpeed: 0.6, exposure: 1.2,
    },
    note: {
      camZ: 12, camX: 0, camY: 0, lookY: 0, roll: 0, fitWidth: 7, parallax: 0.55,
      heartX: 0, heartY: mobile ? 1.2 : 0.4, heartZ: -6, heartScale: 1, heartOpacity: 0.3, heartGlow: 1, spin: 0.8,
      ringsOpacity: 0.35, ringsScale: 1.6, arch: 0, archGlow: 0,
      coreGlow: 0.45, coreScale: 2.2, haloOpacity: 0.22, starOpacity: 0.9, spinSpeed: 1, exposure: 1.15,
    },
    rsvp: {
      camZ: 12, camX: 0, camY: 0.3, lookY: 0, roll: 0, fitWidth: mobile ? 6 : 11,
      heartX: mobile ? 0 : -3.6, heartY: mobile ? 2.2 : 0, heartZ: -4, heartScale: 0.8, heartOpacity: 0.32, heartGlow: 0.8, spin: 0.6,
      ringsOpacity: 0.3, ringsScale: 1, arch: 0, archGlow: 0,
      coreGlow: 0.25, coreScale: 1.4, haloOpacity: 0.1, starOpacity: 0.7, spinSpeed: 0.8, exposure: 1.05,
    },
    finale: {
      camZ: 13, camX: 0, camY: 0, lookY: 0, roll: 0, fitWidth: 8.6, parallax: 0.8,
      heartX: 0, heartY: 0, heartZ: 0, heartScale: 0.34, heartOpacity: 0.55, heartGlow: 1.6, spin: 1.4,
      ringsOpacity: 0, ringsScale: 0.6, arch: 0, archGlow: 0,
      coreGlow: 1.15, coreScale: 2.6, haloOpacity: 0.38, starOpacity: 1, spinSpeed: 0.3, exposure: 1.3,
    },
  };
}

/* After the opening, the photography carries the story: the glass heart and
   rings dissolve into the star dust, petals keep falling, and the finale
   writes the heart again — in stars. */
function photographic(states) {
  for (const k in states) {
    Object.assign(states[k], {
      heartOpacity: 0, heartScale: 0.6, ringsOpacity: 0, arch: 0, archGlow: 0,
      coreGlow: 0, haloOpacity: 0, petals: k === 'finale' ? 0.75 : 0.9,
      starOpacity: k === 'finale' ? 1 : 0.75,
    });
  }
  return states;
}

let STATES = null;
let current = null;
export function goTo(scene, name, duration = 2.4) {
  if (!scene || !STATES || !STATES[name] || current === name) return;
  current = name;
  gsap().to(scene.rig, { ...STATES[name], duration, ease: 'power3.inOut', overwrite: 'auto' });
}

/* ------------------------------------------------------------ the opening */
export function playIntro(scene, { reduced }) {
  const g = gsap();
  const line = document.querySelector('.intro__line');
  const chars = line.querySelectorAll('.split-char');
  const tl = g.timeline({ defaults: { ease: 'power2.out' } });
  const speed = reduced ? 0.25 : 1;
  tl.timeScale(1 / speed);

  if (scene) {
    const { rig, uniforms } = scene;
    // 0.0 — darkness. 0.4 — one tiny golden light
    tl.to(rig, { coreGlow: 0.9, coreScale: 0.45, duration: 1.6, ease: 'sine.inOut' }, 0.4)
      // 1.2 — the stars emerge
      .to(uniforms.stars.uReveal, { value: 1, duration: 5.5, ease: 'sine.inOut' }, 1.2)
      // 2.4 — the glass heart materialises, the camera drifts in
      .to(rig, { heartOpacity: 1, heartScale: 0.78, heartY: scene.aspect < 0.9 ? 1.1 : 0.55, coreScale: 0.8, coreGlow: 0.25, duration: 3.6, ease: 'power2.inOut' }, 2.4)
      .to(rig, { ringsOpacity: 0.85, duration: 3 }, 3.6)
      .to(rig, { camZ: 12.5, duration: 9, ease: 'sine.inOut' }, 0.6)
      .to(rig, { petals: 0.8, duration: 4 }, 4.2);
  } else {
    tl.to('.intro__light', { opacity: 1, scale: 1, duration: 2, ease: 'sine.inOut' }, 0.4);
  }

  tl.to('.intro__eyebrow', { opacity: 1, duration: 1.4 }, 4)
    .fromTo(chars, { opacity: 0, yPercent: 40, filter: 'blur(6px)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 1.4, stagger: 0.035, ease: 'power3.out' }, 4.4)
    .to(['.intro__enter', '.intro__sound'], { autoAlpha: 1, duration: 1.2, stagger: 0.25 }, 6.2)
    .fromTo('.intro__enter-ring', { scale: 0.6 }, { scale: 1, duration: 1.6, ease: 'expo.out' }, 6.2);

  return tl;
}

/* ------------------------------------------------------------ the transition */
export function enter(scene, { reduced, mobile }) {
  const g = gsap();
  const tl = g.timeline();
  const states = photographic(sceneStates(mobile));

  // UI out
  tl.to('.intro__content', { autoAlpha: 0, y: -24, duration: 0.9, ease: 'power2.in' }, 0);

  if (scene) {
    const { rig, uniforms } = scene;
    tl.to(uniforms.stars.uReveal, { value: 1, duration: 1.5, ease: 'sine.out' }, 0);
    if (!reduced) {
      // slow-motion burst + camera push
      tl.to(uniforms.stars.uExplode, { value: 1, duration: 2.2, ease: 'expo.out' }, 0.1)
        .to(uniforms.dust.uExplode, { value: 1, duration: 2.2, ease: 'expo.out' }, 0.1)
        .to(rig, { coreGlow: 2.2, coreScale: 4, duration: 0.7, ease: 'power2.out' }, 0.05)
        .to(rig, { exposure: 1.6, duration: 0.6, ease: 'power2.out' }, 0.05)
        .to(rig, { camZ: 6.5, roll: 0.06, duration: 1.6, ease: 'power3.in' }, 0.1)
        .to(uniforms.stars.uExplode, { value: 0, duration: 3.6, ease: 'power3.inOut' }, 2.0)
        .to(uniforms.dust.uExplode, { value: 0, duration: 3.6, ease: 'power3.inOut' }, 2.0);
    }
    tl.add(() => { current = 'hero'; }, 1.55)
      .to(rig, { ...states.hero, duration: reduced ? 1 : 2.8, ease: 'power3.out' }, reduced ? 0.2 : 1.55);
  }

  // the intro layer dissolves; the page appears underneath
  tl.add(() => document.documentElement.classList.remove('is-intro'), reduced ? 0.6 : 1.3)
    .to('#intro', { autoAlpha: 0, duration: 0.8 }, reduced ? 0.6 : 1.3)
    .add(heroReveal(reduced), reduced ? 0.7 : 1.7)
    .to('.chrome', { opacity: 1, y: 0, duration: 1.4, ease: 'power3.out' }, reduced ? 0.8 : 2.6);

  return tl;
}

function heroReveal(reduced) {
  const g = gsap();
  const tl = g.timeline();
  const groom = document.querySelectorAll('.hero__name--groom .split-char');
  const bride = document.querySelectorAll('.hero__name--bride .split-char');
  const d = reduced ? 0.4 : 1;

  tl.fromTo('.hero__media', { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 2.2 * d, ease: 'expo.inOut' }, 0)
    .fromTo('.hero__img', { scale: 1.45 }, { scale: 1.12, duration: 3.2 * d, ease: 'expo.out' }, 0)
    .fromTo('.hero__eyebrow > span', { yPercent: 110 }, { yPercent: 0, duration: 1.2 * d, ease: 'expo.out' }, 0)
    .fromTo(groom, { yPercent: 115, rotate: 6, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 1.6 * d, stagger: 0.07 * d, ease: 'expo.out' }, 0.15)
    .fromTo('.hero__amp', { opacity: 0, scale: 0.6, rotate: -12 }, { opacity: 1, scale: 1, rotate: 0, duration: 1.8 * d, ease: 'expo.out' }, 0.6)
    .fromTo(bride, { yPercent: -115, rotate: -6, opacity: 0 }, { yPercent: 0, rotate: 0, opacity: 1, duration: 1.6 * d, stagger: { each: 0.07 * d, from: 'end' }, ease: 'expo.out' }, 0.5)
    .fromTo('.hero__rule', { scaleX: 0 }, { scaleX: 1, duration: 1.4 * d, ease: 'expo.inOut' }, 1.1)
    .fromTo('.hero__date > span', { yPercent: 110 }, { yPercent: 0, duration: 1.2 * d, ease: 'expo.out' }, 1.3)
    .fromTo('.hero__tagline > span', { yPercent: 110 }, { yPercent: 0, duration: 1.2 * d, ease: 'expo.out' }, 1.5)
    .fromTo('.scroll-cue', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1.2 }, 2)
    .add(() => document.querySelector('.hero__names')?.classList.add('is-revealed'), 2.2);
  return tl;
}

/* ------------------------------------------------------------ scroll scenes */
export function initScrollScenes(scene, { mobile, reduced, audio }) {
  const g = gsap();
  const ST = window.ScrollTrigger;
  STATES = photographic(sceneStates(mobile));
  if (current === null) current = 'hero';

  // ---- global progress line
  g.to('.chrome__progress span', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.page', start: 'top top', end: 'bottom bottom', scrub: 0.3 } });

  // ---- velocity feeds the star field
  if (scene) ST.create({ onUpdate: (self) => scene.setVelocity(self.getVelocity()) });

  heroScroll(reduced);
  storyScroll(scene, { mobile, reduced });
  dateScroll(reduced);
  venueScroll(scene, { reduced });
  noteScroll({ reduced, mobile, audio });
  rsvpScroll(reduced);
  finaleScroll(scene, { reduced });

  // ---- WebGL state per section (created last so they account for the story pin)
  document.querySelectorAll('[data-scene]').forEach((section) => {
    const name = section.dataset.scene;
    ST.create({
      trigger: section,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => { if (self.isActive) goTo(scene, name); },
    });
  });

}

const words = (sel) => document.querySelectorAll(`${sel} .split-char`);

function heroScroll(reduced) {
  if (reduced) return;
  const g = gsap();
  g.to('.hero__names', { yPercent: -18, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  g.to(['.hero__meta', '.hero__tagline', '.hero__eyebrow'], { y: -60, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '20% top', end: '80% top', scrub: true } });
  g.to('.hero__img', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  g.to('.scroll-cue', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '25% top', scrub: true } });
}

function storyScroll(scene, { mobile, reduced }) {
  const g = gsap();
  const chapters = [...document.querySelectorAll('.chapter')];
  const dots = document.querySelectorAll('.story__rail-dot');

  // headline — words rise through a mask
  g.fromTo(words('.story__title'), { yPercent: 110 }, {
    yPercent: 0, duration: 1.3, stagger: 0.06, ease: 'expo.out',
    scrollTrigger: { trigger: '.story', start: 'top 75%', toggleActions: 'play none none reverse' },
  });
  g.fromTo('.story__head .kicker', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, scrollTrigger: { trigger: '.story', start: 'top 75%', toggleActions: 'play none none reverse' } });

  const parts = (ch) => ({
    art: ch.querySelector('.chapter__art'),
    img: ch.querySelector('.chapter__img'),
    num: ch.querySelector('.chapter__num'),
    lines: ch.querySelectorAll('.mask > span'),
  });

  if (reduced) {
    chapters.forEach((ch) => {
      const p = parts(ch);
      g.set(p.art, { clipPath: 'inset(0% 0% 0% 0%)' });
    });
    if (scene) ST().create({ trigger: '.story', start: 'top 55%', end: 'bottom 55%', onEnter: () => (scene.rig.ringsSeparate = 0) });
    return;
  }

  const chapterIn = (tl, ch, at) => {
    const p = parts(ch);
    tl.fromTo(p.art, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut' }, at)
      .fromTo(p.img, { scale: 1.35 }, { scale: 1.04, duration: 2, ease: 'power2.out' }, at)
      .fromTo(p.num, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, ease: 'power3.out' }, at + 0.1)
      .fromTo(p.lines, { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.12, ease: 'power3.out' }, at + 0.3);
  };
  const chapterOut = (tl, ch, at) => {
    const p = parts(ch);
    tl.fromTo(p.lines, { yPercent: 0 }, { yPercent: -110, duration: 0.8, stagger: 0.06, ease: 'power3.in', immediateRender: false }, at)
      .fromTo(p.num, { yPercent: 0, opacity: 1 }, { yPercent: -40, opacity: 0, duration: 0.8, ease: 'power3.in', immediateRender: false }, at)
      .fromTo(p.art, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'power3.inOut', immediateRender: false }, at + 0.1);
  };

  // initial hidden state
  chapters.forEach((ch) => {
    const p = parts(ch);
    g.set(p.lines, { yPercent: 110 });
    g.set(p.num, { opacity: 0 });
  });

  // pinned journey through all three chapters (one timeline → no conflicting tweens)
  const tl = g.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.story',
      pin: '.story__pin',
      start: 'top top',
      end: () => `+=${window.innerHeight * (mobile ? 3 : 3.4)}`,
      scrub: 0.8,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const idx = self.progress < 0.33 ? 0 : self.progress < 0.66 ? 1 : 2;
        dots.forEach((d, i) => d.classList.toggle('is-active', i <= idx));
        // the two orbits drift apart, then find each other
        if (scene) scene.rig.ringsSeparate = self.progress < 0.3 ? 0.9 : Math.max(0, 0.9 - ((self.progress - 0.3) / 0.5) * 0.9);
      },
      onEnter: () => dots[0].classList.add('is-active'),
      onLeave: () => scene && g.to(scene.rig, { ringsSeparate: 0, duration: 1.4, overwrite: 'auto' }),
      onLeaveBack: () => scene && g.to(scene.rig, { ringsSeparate: 0, duration: 1.4, overwrite: 'auto' }),
    },
  });
  chapterIn(tl, chapters[0], 0);
  chapterOut(tl, chapters[0], 2.2);
  chapterIn(tl, chapters[1], 2.9);
  chapterOut(tl, chapters[1], 5.0);
  chapterIn(tl, chapters[2], 5.7);
  tl.to({}, { duration: 1 }, 7.2);
  tl.fromTo('.story__rail-fill', { scaleY: 0 }, { scaleY: 1, duration: 8.2 }, 0);
  // gentle parallax drift on the art within the pin
  chapters.forEach((ch, i) => tl.fromTo(ch.querySelector('.chapter__art'), { y: 30 }, { y: -30, duration: 2.8 }, i * 2.8));
}

const ST = () => window.ScrollTrigger;

function dateScroll(reduced) {
  const g = gsap();
  const tl = g.timeline({ scrollTrigger: { trigger: '.date', start: 'top 65%', toggleActions: 'play none none reverse' } });
  tl.fromTo('.date__kicker > span', { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out' }, 0)
    .fromTo('.date__digit > span', { yPercent: 105 }, { yPercent: 0, duration: 1.6, stagger: 0.14, ease: 'expo.out' }, 0.1)
    .fromTo('.date__month .mask > span', { yPercent: 110 }, { yPercent: 0, duration: 1.2, ease: 'expo.out' }, 0.45)
    .fromTo('.date__year .mask > span', { yPercent: -110 }, { yPercent: 0, duration: 1.2, ease: 'expo.out' }, 0.55)
    .fromTo('.date__weekday .mask > span', { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out' }, 0.8)
    .fromTo('.countdown > *', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07, ease: 'power3.out' }, 0.9)
    .fromTo('.countdown__note', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 1.4);

  if (reduced) return;
  // editorial parallax: the numerals and words slide against each other
  g.fromTo('.date__day', { yPercent: 8 }, { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.date', start: 'top bottom', end: 'bottom top', scrub: true } });
  g.fromTo('.date__month', { xPercent: -12 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: '.date', start: 'top bottom', end: 'bottom top', scrub: true } });
  g.fromTo('.date__year', { xPercent: 12 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: '.date', start: 'top bottom', end: 'bottom top', scrub: true } });
}

function venueScroll(scene, { reduced }) {
  const g = gsap();
  // the arch opens like a doorway
  g.fromTo('.venue__arch-frame', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 0px 0px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 999px 999px 0px 0px)', ease: 'power2.out',
    scrollTrigger: { trigger: '.venue', start: 'top 80%', end: 'top 15%', scrub: reduced ? false : 0.8, toggleActions: 'play none none reverse' },
  });
  if (!reduced) {
    g.fromTo('.venue__arch-frame', { rotateY: 14, scale: 0.92 }, { rotateY: -6, scale: 1, ease: 'none', scrollTrigger: { trigger: '.venue', start: 'top bottom', end: 'bottom top', scrub: true } });
    g.fromTo('.venue__img', { yPercent: -6 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.venue', start: 'top bottom', end: 'bottom top', scrub: true } });
    document.querySelectorAll('.section-bg__img').forEach((im) => g.fromTo(im, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: im.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } }));
    g.fromTo('.venue__arch-light', { yPercent: -20 }, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.venue', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  const tl = g.timeline({ scrollTrigger: { trigger: '.venue__text', start: 'top 75%', toggleActions: 'play none none reverse' } });
  tl.fromTo('.venue .kicker > span', { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out' }, 0)
    .fromTo(words('.venue__title'), { yPercent: 110, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.4, stagger: 0.035, ease: 'expo.out' }, 0.1)
    .fromTo('.venue__place > span', { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out' }, 0.5)
    .fromTo('.venue__details', { '--draw': 0 }, { '--draw': 1, duration: 1 }, 0.6)
    .fromTo('.venue__detail', { autoAlpha: 0, x: -20 }, { autoAlpha: 1, x: 0, duration: 1, stagger: 0.12, ease: 'power3.out' }, 0.7)
    .fromTo('.venue__desc', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1 }, 0.9)
    .fromTo('#directions', { autoAlpha: 0, y: 20, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1, ease: 'power3.out' }, 1.05);

  // camera flies down the colonnade while the venue is on screen
  if (scene && !reduced) {
    ST().create({
      trigger: '.venue',
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => { if (self.isActive) scene.rig.dolly = -18 * self.progress; },
      onLeave: () => g.to(scene.rig, { dolly: 0, duration: 2, ease: 'power3.inOut', overwrite: 'auto' }),
      onLeaveBack: () => g.to(scene.rig, { dolly: 0, duration: 2, ease: 'power3.inOut', overwrite: 'auto' }),
    });
  }
}

function noteScroll({ reduced, mobile, audio }) {
  const g = gsap();
  const intro = g.timeline({ scrollTrigger: { trigger: '.note', start: 'top 65%', toggleActions: 'play none none reverse' } });
  intro.fromTo('.note .kicker > span', { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out' }, 0)
    .fromTo(words('.note__title'), { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.08, ease: 'expo.out' }, 0.1)
    .fromTo('.envelope-wrap', { autoAlpha: 0, y: 80 }, { autoAlpha: 1, y: 0, duration: 1.6, ease: 'expo.out' }, 0.35);

  const wrap = document.querySelector('.envelope-wrap');
  const env = document.getElementById('envelope');
  const flap = env.querySelector('.envelope__flap');
  const seal = env.querySelector('.envelope__seal');
  const letter = env.querySelector('.letter');
  const inner = letter.querySelectorAll('.letter__inner > *');
  const hint = document.querySelector('.envelope__hint');

  // the letter opens as the visitor scrolls (scrubbed, fully reversible)
  const tl = g.timeline({ defaults: { ease: 'power2.inOut' }, paused: reduced });
  tl.fromTo(env, { rotateX: 32, rotateZ: -4, scale: 0.86, y: 30 }, { rotateX: 0, rotateZ: 0, scale: 1, y: 0, duration: 1.5, ease: 'power2.out' }, 0)
    .to(hint, { autoAlpha: 0, y: 10, duration: 0.6 }, 0.3)
    .to(seal, { scale: 1.2, duration: 0.5, ease: 'power1.out' }, 1.5)
    .to(seal, { scale: 0, rotate: -120, opacity: 0, duration: 0.6, ease: 'back.in(2)' }, 2.0)
    .to(flap, { rotateX: 180, duration: 1.4 }, 2.5)
    .set(flap, { zIndex: 1 }, 3.2)
    .to(letter, { top: '-72%', bottom: '40%', duration: 1.5 }, 3.9)
    .set(letter, { zIndex: 8 }, 5.4)
    .to(letter, { top: '-80%', bottom: '4%', rotateZ: -1.5, duration: 1.5, ease: 'power3.out' }, 5.4)
    .to(env, { y: () => Math.min(150, env.offsetHeight * 0.55), duration: 1.5, ease: 'power3.out' }, 5.4)
    .fromTo(inner, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.22, ease: 'power2.out' }, 5.8)
    .to(letter, { rotateZ: 0, scale: 1.04, duration: 1.4, ease: 'sine.inOut' }, 7.2)
    .to('.note .section-bg__img', { scale: 1.12, duration: 8.6, ease: 'none' }, 0);

  if (reduced) { tl.progress(1); wrap.classList.add('is-opening'); return; }

  let last = 0;
  g.timeline({
    scrollTrigger: {
      trigger: '.note',
      pin: true,
      start: 'top top',
      end: () => `+=${window.innerHeight * (mobile ? 2 : 2.4)}`,
      scrub: 1,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const p = self.progress;
        wrap.classList.toggle('is-opening', p > 0.01);
        // the seal breaks → sparks + chime (once each time it is crossed going down)
        if (last < 0.25 && p >= 0.25) { sparkBurst(); audio?.play('chime'); }
        if (last < 0.68 && p >= 0.68) sparkBurst();
        last = p;
      },
    },
  }).add(tl);
}

function sparkBurst() {
  const g = gsap();
  const host = document.querySelector('.envelope__sparks');
  if (!host) return;
  const n = window.innerWidth < 700 ? 26 : 44;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    host.appendChild(s);
    const a = Math.random() * Math.PI * 2;
    const d = 70 + Math.random() * 200;
    g.fromTo(s, { x: 0, y: 0, scale: 0.4 + Math.random() * 1.4, opacity: 1 }, {
      x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8 - 60, opacity: 0, scale: 0,
      duration: 1.6 + Math.random() * 1.4, ease: 'expo.out', delay: Math.random() * 0.2,
      onComplete: () => s.remove(),
    });
  }
}

function rsvpScroll() {
  const g = gsap();
  const tl = g.timeline({ scrollTrigger: { trigger: '.rsvp', start: 'top 65%', toggleActions: 'play none none reverse' } });
  tl.fromTo('.rsvp .kicker > span', { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out' }, 0)
    .fromTo('.rsvp__photo', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 6px 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 6px 6px)', duration: 1.6, ease: 'expo.inOut' }, 0)
    .fromTo('.rsvp__img', { scale: 1.3 }, { scale: 1, duration: 2.2, ease: 'expo.out' }, 0)
    .fromTo(words('.rsvp__title'), { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.07, ease: 'expo.out' }, 0.1)
    .fromTo('.rsvp__text', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out' }, 0.5)
    .fromTo('.rsvp__actions > *', { autoAlpha: 0, y: 24, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1, stagger: 0.12, ease: 'expo.out' }, 0.7);
}

function finaleScroll(scene, { reduced }) {
  const g = gsap();
  const chars = words('.finale__line');
  const tl = g.timeline({ scrollTrigger: { trigger: '.finale', start: 'top 55%', toggleActions: 'play none none reverse' } });
  tl.fromTo(chars, { opacity: 0, yPercent: 60, rotateX: -70 }, { opacity: 1, yPercent: 0, rotateX: 0, duration: 1.8, stagger: 0.035, ease: 'expo.out' }, 0)
    .fromTo('.finale__names .mask > span', { yPercent: 110 }, { yPercent: 0, duration: 1.4, ease: 'expo.out' }, 0.9)
    .fromTo('.finale__date .mask > span', { yPercent: 110 }, { yPercent: 0, duration: 1.2, ease: 'expo.out' }, 1.1)
    .fromTo('.finale__glow', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 3, ease: 'sine.out' }, 0.4)
    .fromTo('.finale__thanks', { autoAlpha: 0, y: 20, letterSpacing: '0.2em' }, { autoAlpha: 1, y: 0, letterSpacing: '0.02em', duration: 2.4, ease: 'power3.out' }, 1.6);

  // the stars slowly write a heart
  if (scene) {
    g.fromTo(scene.uniforms.stars.uMorph, { value: 0 }, {
      value: 1, ease: 'none',
      scrollTrigger: { trigger: '.finale', start: 'top 85%', end: reduced ? 'top 40%' : 'center center', scrub: reduced ? true : 1.5 },
    });
  }
  if (!reduced) {
    g.to('.finale__glow', { scale: 1.25, ease: 'none', scrollTrigger: { trigger: '.finale', start: 'center center', end: 'bottom bottom', scrub: true } });
  }
}

/* small celebratory burst used when the countdown reaches zero */
export function celebrate(scene) {
  if (!scene) return;
  const g = gsap();
  g.timeline()
    .to(scene.uniforms.stars.uExplode, { value: 0.35, duration: 1.4, ease: 'expo.out' })
    .to(scene.rig, { coreGlow: 1.8, duration: 0.8 }, 0)
    .to(scene.uniforms.stars.uExplode, { value: 0, duration: 3, ease: 'power2.inOut' })
    .to(scene.rig, { coreGlow: 0.5, duration: 2 }, '<');
}

/* ==========================================================================
   Extra motion layer — marquees, flourishes, write-on script, photo
   tilt + velocity skew, Ken Burns, hover waves. Skipped for reduced motion.
   ========================================================================== */
const FLOURISH = `<svg class="flourish" viewBox="0 0 320 28" aria-hidden="true">
  <path class="flourish__line" d="M4 14 H128" />
  <path class="flourish__line" d="M316 14 H192" />
  <path class="flourish__curl" d="M128 14 C 140 2, 152 2, 160 14 C 168 26, 180 26, 192 14" />
  <path class="flourish__curl" d="M128 14 C 140 26, 152 26, 160 14 C 168 2, 180 2, 192 14" />
  <circle class="flourish__gem" cx="160" cy="14" r="2.6" />
  <circle class="flourish__gem" cx="4" cy="14" r="1.6" />
  <circle class="flourish__gem" cx="316" cy="14" r="1.6" />
</svg>`;

export function initExtras({ mobile, reduced }) {
  const g = gsap();
  const ST = window.ScrollTrigger;

  /* --- flourishes draw themselves as each section arrives (also in reduced motion, statically) */
  document.querySelectorAll('[data-flourish]').forEach((section) => {
    const anchor = section.querySelector('.finale__line') || section.querySelector('.kicker');
    if (!anchor) return;
    anchor.insertAdjacentHTML('beforebegin', FLOURISH);
    const svg = anchor.previousElementSibling;
    if (reduced) return;
    const paths = svg.querySelectorAll('path');
    paths.forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
    g.timeline({ scrollTrigger: { trigger: svg, start: 'top 88%', toggleActions: 'play none none reverse' } })
      .to(svg.querySelectorAll('.flourish__line'), { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0)
      .to(svg.querySelectorAll('.flourish__curl'), { strokeDashoffset: 0, duration: 1.6, stagger: 0.15, ease: 'power2.inOut' }, 0.3)
      .fromTo(svg.querySelectorAll('.flourish__gem'), { scale: 0 }, { scale: 1, duration: 0.7, stagger: 0.08, ease: 'back.out(3)' }, 0.9);
  });

  if (reduced) return;

  /* --- marquees: endless loop that speeds up and follows scroll direction */
  document.querySelectorAll('.marquee').forEach((m) => {
    const track = m.querySelector('.marquee__track');
    const group = track.querySelector('.marquee__group');
    // enough copies to cover wide screens twice
    const copies = Math.max(2, Math.ceil((window.innerWidth * 2) / Math.max(group.offsetWidth, 1)));
    for (let i = 1; i < copies; i++) track.appendChild(group.cloneNode(true));
    const dir = m.classList.contains('marquee--right') ? 1 : -1;
    const loop = g.fromTo(track, { xPercent: dir < 0 ? 0 : -100 / copies }, { xPercent: dir < 0 ? -100 / copies : 0, duration: mobile ? 22 : 30, ease: 'none', repeat: -1 });
    g.to(m.querySelectorAll('.marquee__star'), { rotate: 360, duration: 6, ease: 'none', repeat: -1 });
    ST.create({
      trigger: m,
      start: 'top bottom',
      end: 'bottom top',
      // scrolling kicks the band forward (or backward), then it eases back to cruising speed
      onUpdate: (self) => {
        const d = self.direction === -1 ? -1 : 1;
        const kick = 1 + Math.min(5, Math.abs(self.getVelocity()) / 300);
        g.to(loop, {
          timeScale: d * kick, duration: 0.2, overwrite: true,
          onComplete: () => g.to(loop, { timeScale: d, duration: 1.4, ease: 'power2.out', overwrite: true }),
        });
      },
    });
    g.fromTo(m, { opacity: 0 }, { opacity: 1, duration: 1.2, scrollTrigger: { trigger: m, start: 'top 95%', toggleActions: 'play none none reverse' } });
  });

  /* --- script headings write themselves on, left to right */
  document.querySelectorAll('.script-kicker').forEach((el) => {
    g.fromTo(el, { clipPath: 'inset(-20% 100% -40% 0%)' }, {
      clipPath: 'inset(-20% 0% -40% 0%)', duration: 1.8, ease: 'power2.inOut',
      scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
    });
  });

  /* --- velocity skew on photos and the big date */
  const skewTargets = g.utils.toArray('.chapter__art, .venue__arch-frame, .rsvp__photo, .date__day, .marquee__track');
  const setters = skewTargets.map((el) => g.quickTo(el, 'skewY', { duration: 0.6, ease: 'power3' }));
  ST.create({
    onUpdate: (self) => {
      const sk = g.utils.clamp(-4, 4, self.getVelocity() / -380);
      setters.forEach((set) => set(sk));
      clearTimeout(initExtras._t);
      initExtras._t = setTimeout(() => setters.forEach((set) => set(0)), 120);
    },
  });

  /* --- rotating text badges: steady spin, faster with scroll */
  const spins = g.utils.toArray('.badge__ring').map((el) => g.to(el, { rotate: 360, duration: 16, ease: 'none', repeat: -1 }));
  ST.create({
    onUpdate: (self) => {
      const k = 1 + Math.min(6, Math.abs(self.getVelocity()) / 250);
      spins.forEach((t) => g.to(t, { timeScale: k * self.direction, duration: 0.2, overwrite: true, onComplete: () => g.to(t, { timeScale: self.direction, duration: 1.2, overwrite: true }) }));
    },
  });
  g.fromTo('.badge--hero', { autoAlpha: 0, scale: 0.5, rotate: -90 }, { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.6, ease: 'expo.out', delay: 3.2 });
  g.fromTo('.badge--rsvp', { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 1.4, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.rsvp__photo-wrap', start: 'top 70%', toggleActions: 'play none none reverse' } });

  /* --- paragraphs bloom in word by word, out of a soft blur */
  document.querySelectorAll('.venue__desc, .rsvp__text').forEach((el) => {
    const { chars } = splitText(el, 'words');
    g.fromTo(chars, { opacity: 0, filter: 'blur(8px)', yPercent: 30 }, {
      opacity: 1, filter: 'blur(0px)', yPercent: 0, duration: 1.1, stagger: 0.045, ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 85%', toggleActions: 'play none none reverse' },
    });
  });

  /* --- venue rows: hairlines draw across */
  g.to(['.venue__details', '.venue__detail'], { '--line-p': 1, duration: 1.4, stagger: 0.15, ease: 'power3.inOut', scrollTrigger: { trigger: '.venue__details', start: 'top 85%', toggleActions: 'play none none reverse' } });

  /* --- hero letters float gently, like they are hanging in the air */
  g.utils.toArray('.hero__name .split-char').forEach((c, i) => {
    g.to(c, { y: -6, duration: 2.4 + (i % 3) * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 4 + i * 0.12 });
  });

  /* --- the countdown dials draw their tracks when they arrive */
  g.fromTo('.countdown__track', { strokeDasharray: 289.03, strokeDashoffset: 289.03 }, { strokeDashoffset: 0, duration: 1.6, stagger: 0.12, ease: 'power2.inOut', scrollTrigger: { trigger: '.countdown', start: 'top 85%', toggleActions: 'play none none reverse' } });

  /* --- hero: slow continuous Ken Burns once revealed */
  g.to('.hero__img', { scale: 1.22, xPercent: -2, duration: 22, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 5.5 });

  if (mobile) return;

  /* --- desktop: mouse parallax on hero type, inner parallax on photos */
  const hx = g.quickTo('.hero__names', 'x', { duration: 1.2, ease: 'power3' });
  const ax = g.quickTo('.hero__amp', 'x', { duration: 1.4, ease: 'power3' });
  const ay = g.quickTo('.hero__amp', 'y', { duration: 1.4, ease: 'power3' });
  window.addEventListener('pointermove', (e) => {
    const px = e.clientX / window.innerWidth - 0.5;
    const py = e.clientY / window.innerHeight - 0.5;
    hx(px * -18); ax(px * 36); ay(py * 20);
  }, { passive: true });

  // the big "28" tilts toward the cursor
  const day = document.querySelector('.date__day');
  if (day) {
    const rx = g.quickTo(day, 'rotationX', { duration: 1, ease: 'power3' });
    const ry = g.quickTo(day, 'rotationY', { duration: 1, ease: 'power3' });
    g.set(day, { transformPerspective: 900 });
    document.querySelector('.date').addEventListener('pointermove', (e) => {
      ry((e.clientX / window.innerWidth - 0.5) * 18);
      rx((e.clientY / window.innerHeight - 0.5) * -12);
    });
    document.querySelector('.date').addEventListener('pointerleave', () => { rx(0); ry(0); });
  }

  document.querySelectorAll('.chapter__art, .venue__arch-frame, .rsvp__photo').forEach((frame) => {
    const img = frame.querySelector('img');
    if (!img) return;
    const ix = g.quickTo(img, 'x', { duration: 0.9, ease: 'power3' });
    const iy = g.quickTo(img, 'y', { duration: 0.9, ease: 'power3' });
    frame.addEventListener('pointermove', (e) => {
      const r = frame.getBoundingClientRect();
      ix(((e.clientX - r.left) / r.width - 0.5) * -22);
      iy(((e.clientY - r.top) / r.height - 0.5) * -22);
    });
    frame.addEventListener('pointerleave', () => { ix(0); iy(0); });
  });

  /* --- letters ripple when hovered */
  document.querySelectorAll('.hero__name, .venue__title, .finale__line').forEach((el) => {
    const chars = el.querySelectorAll('.split-char');
    let busy = false;
    el.addEventListener('pointerenter', () => {
      if (busy) return;
      busy = true;
      g.timeline({ onComplete: () => { busy = false; } })
        .to(chars, { yPercent: -14, duration: 0.35, stagger: 0.03, ease: 'sine.out' })
        .to(chars, { yPercent: 0, duration: 0.6, stagger: 0.03, ease: 'elastic.out(1, 0.45)' }, 0.25);
    });
  });
}
