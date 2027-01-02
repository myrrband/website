// The first screen: the band photo and the news, 1 after the other. The lines at the bottom choose one, and a button stops them. On a
// phone a swipe changes them. They wait while the page is not at the top, while a link in them has the keyboard, and for people who turned off animations
const hero = document.querySelector('.hero'), slides = [...hero.querySelectorAll('.slide')], steps = hero.querySelector('.steps');
const lines = [...steps.querySelectorAll('button:not(.hold)')], hold = steps.querySelector('.hold');
const TIME = 8000; // the same as in home.css
let at = 0, timer, held = calm.matches, waiting = false; // calm: home.js
function show(n) {
  at = (n + slides.length) % slides.length;
  slides.forEach((slide, i) => { slide.classList.toggle('on', i === at); slide.inert = i !== at; });
  lines.forEach((line, i) => (i === at ? line.setAttribute('aria-current', 'true') : line.removeAttribute('aria-current')));
  plan();
}
function plan() {
  clearTimeout(timer);
  const still = held || waiting;
  steps.classList.toggle('held', held);
  hold.setAttribute('aria-label', held ? 'Start the pictures' : 'Pause the pictures');
  steps.classList.toggle('still', still);
  if (!still) timer = setTimeout(() => show(at + 1), TIME);
}
function look() {
  const now = scrollY > innerHeight / 2 || document.hidden || !!hero.querySelector('.slide :focus-visible');
  if (now !== waiting) { waiting = now; plan(); }
}
lines.forEach((line, i) => line.addEventListener('click', () => show(i)));
hold.addEventListener('click', () => { held = !held; plan(); });
addEventListener('scroll', look, { passive: true });
document.addEventListener('visibilitychange', look);
hero.addEventListener('focusin', look);
hero.addEventListener('focusout', () => setTimeout(look));
let from;
hero.addEventListener('touchstart', e => { from = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
hero.addEventListener('touchend', e => {
  if (!from) return;
  const x = e.changedTouches[0].clientX - from.clientX, y = e.changedTouches[0].clientY - from.clientY;
  if (Math.abs(x) > 50 && Math.abs(x) > 2 * Math.abs(y)) show(at + (x < 0 ? 1 : -1));
});
steps.hidden = false;
show(0);
