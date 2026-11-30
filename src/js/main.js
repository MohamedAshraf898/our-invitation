/* ==========================================================================
   main.js — boot sequence
   1. environment + quality tier       4. intro plays while the page waits
   2. atmosphere (grain, viewport)     5. "Enter" → transition, smooth scroll,
   3. WebGL scene (lazy-loaded)           scroll scenes, interactions
   ========================================================================== */

import { CONFIG } from './config.js';
import { splitAll, playIntro, enter, initScrollScenes, initExtras, celebrate } from './animations.js';
import { initCountdown } from './countdown.js';
import { initCursor, initMagnetic, initSoundToggles, initAnchors, initCalendar } from './interactions.js';
import { AudioEngine } from './audio.js';

const html = document.documentElement;

/* ------------------------------------------------------------ environment */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia('(pointer: coarse)').matches;
const mobile = coarse || window.innerWidth < 820;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (reduced) html.classList.add('reduced-motion');
if (finePointer && !reduced) html.classList.add('has-cursor');

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

/* real viewport height for mobile browsers with collapsing toolbars */
function setVh() { html.style.setProperty('--vh', `${window.innerHeight * 0.01}px`); }
setVh();
window.addEventListener('resize', setVh);

/* film grain — generated once, no image download */
function makeGrain() {
  const c = document.createElement('canvas');
  c.width = c.height = 180;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(180, 180);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  html.style.setProperty('--grain-url', `url(${c.toDataURL('image/png')})`);
}
makeGrain();

const setLoad = (p) => document.querySelector('.intro__loader')?.style.setProperty('--load', p);

/* ------------------------------------------------------------ WebGL */
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (_) {
    return false;
  }
}

async function loadScene() {
  if (!webglAvailable()) {
    html.classList.add('no-webgl');
    return null;
  }
  try {
    const { createScene } = await import('./three-scene.js');
    const scene = createScene(document.getElementById('webgl'), { mobile, reducedMotion: reduced });
    scene.start();
    // let the first frame land before fading the canvas in
    requestAnimationFrame(() => html.classList.add('webgl-ready'));
    return scene;
  } catch (err) {
    console.warn('[scene] WebGL unavailable, using the CSS fallback.', err);
    html.classList.add('no-webgl');
    return null;
  }
}

/* ------------------------------------------------------------ boot */
async function boot() {
  const g = window.gsap;
  if (!g || !window.ScrollTrigger) {
    // libraries failed to load: show the content statically, never a blank page
    html.classList.remove('is-loading', 'is-intro');
    document.getElementById('intro')?.remove();
    document.querySelector('.chrome')?.style.setProperty('opacity', '1');
    return;
  }
  g.registerPlugin(window.ScrollTrigger);
  html.classList.add('is-intro');
  setLoad(0.2);

  splitAll();
  const audio = new AudioEngine(CONFIG.audio);
  const sound = initSoundToggles(audio);
  setLoad(0.35);

  // fonts + scene in parallel; never wait more than a few seconds
  const fontsReady = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]) : Promise.resolve();
  const [scene] = await Promise.all([loadScene(), fontsReady]);
  setLoad(1);
  html.classList.remove('is-loading');
  html.classList.add('is-ready');

  const intro = playIntro(scene, { reduced });

  initCountdown(CONFIG.wedding, { reduced, onZero: () => celebrate(scene) });
  initCalendar(CONFIG, audio);
  if (html.classList.contains('has-cursor')) initCursor();
  if (finePointer && !reduced) initMagnetic();

  const enterBtn = document.getElementById('enter');
  let entered = false;
  const go = () => {
    if (entered) return;
    entered = true;
    sound?.markEntered();
    if (audio.enabled) {
      audio.unlock();
      audio.setEnabled(true);
      audio.play('enter');
    }
    intro.kill();
    const tl = enter(scene, { reduced, mobile });
    startScrolling(scene, tl, audio);
  };
  enterBtn.addEventListener('click', go);
  // keyboard users can also press Enter/Space anywhere on the intro once the button is shown
  document.getElementById('intro').addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === document.getElementById('intro')) go();
  });
  intro.eventCallback('onComplete', () => enterBtn.focus({ preventScroll: true }));
}

function startScrolling(scene, enterTl, audio) {
  const g = window.gsap;
  const ST = window.ScrollTrigger;

  // Lenis smooth scroll (desktop); native momentum on touch devices
  let lenis = null;
  if (window.Lenis && !reduced) {
    try {
      lenis = new window.Lenis({ duration: 1.25, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true, syncTouch: false });
      lenis.on('scroll', ST.update);
      g.ticker.add((time) => lenis.raf(time * 1000));
      g.ticker.lagSmoothing(0);
      lenis.stop();
    } catch (e) {
      console.warn('[scroll] Lenis failed, using native scrolling.', e);
      lenis = null;
    }
  }

  initScrollScenes(scene, { mobile, reduced, audio });
  initExtras({ mobile, reduced });
  initAnchors(lenis);

  // unlock scrolling once the hero is mostly revealed
  g.delayedCall(reduced ? 0.6 : 2.4, () => {
    lenis?.start();
    ST.refresh();
    const hash = window.location.hash;
    if (hash && hash.length > 1 && document.querySelector(hash)) {
      g.delayedCall(0.6, () => (lenis ? lenis.scrollTo(hash, { duration: 2.4 }) : document.querySelector(hash).scrollIntoView({ behavior: 'smooth' })));
    }
  });

  // keep ScrollTrigger honest when fonts or the viewport settle
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastW) > 40) { lastW = window.innerWidth; ST.refresh(); }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
