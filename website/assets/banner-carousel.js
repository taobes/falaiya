'use strict';
(() => {
  const root = document.querySelector('.banner-carousel');
  if (!root) return;
  const slides = [...root.querySelectorAll('.banner-slide')];
  const dots = [...root.querySelectorAll('.banner-dot')];
  const playButton = root.querySelector('.banner-play');
  const counter = root.querySelector('.banner-counter');
  const status = root.querySelector('.banner-status');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lang = document.documentElement.lang;
  const labels = lang === 'ru'
    ? {start: 'Запустить автоматическую смену баннеров', pause: 'Приостановить автоматическую смену баннеров'}
    : lang === 'ar'
      ? {start: 'تشغيل تبديل الشرائح تلقائياً', pause: 'إيقاف تبديل الشرائح تلقائياً'}
      : {start: 'Start automatic slide rotation', pause: 'Pause automatic slide rotation'};
  let current = 0;
  let paused = motion.matches;
  let hovered = false;
  let focused = false;
  let timer = null;
  const stopTimer = () => { if (timer !== null) { clearInterval(timer); timer = null; } };
  function updateTimer() {
    stopTimer();
    if (!paused && !hovered && !focused && !document.hidden && slides.length > 1) {
      timer = setInterval(() => showSlide(current + 1, false), 7000);
    }
  }
  function showSlide(index, announce = true) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('is-active', i === current);
      slide.setAttribute('aria-hidden', String(i !== current));
      dots[i].classList.toggle('is-active', i === current);
      if (i === current) dots[i].setAttribute('aria-current', 'true');
      else dots[i].removeAttribute('aria-current');
    });
    counter.textContent = (current + 1) + ' / ' + slides.length;
    if (announce) status.textContent = slides[current].getAttribute('aria-label');
    updateTimer();
  }
  function updatePlayButton() {
    playButton.setAttribute('aria-label', paused ? labels.start : labels.pause);
    playButton.querySelector('span').textContent = paused ? '▶' : 'Ⅱ';
  }
  root.querySelector('.banner-ui').hidden = false;
  root.querySelector('.banner-prev').addEventListener('click', () => showSlide(current - 1));
  root.querySelector('.banner-next').addEventListener('click', () => showSlide(current + 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => showSlide(i)));
  playButton.addEventListener('click', () => { paused = !paused; updatePlayButton(); updateTimer(); });
  root.addEventListener('mouseenter', () => { hovered = true; updateTimer(); });
  root.addEventListener('mouseleave', () => { hovered = false; updateTimer(); });
  root.addEventListener('focusin', () => { focused = true; updateTimer(); });
  root.addEventListener('focusout', event => { if (!root.contains(event.relatedTarget)) { focused = false; updateTimer(); } });
  const rtl = lang === 'ar';
  root.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); showSlide(current + (rtl ? 1 : -1)); }
    if (event.key === 'ArrowRight') { event.preventDefault(); showSlide(current + (rtl ? -1 : 1)); }
  });
  document.addEventListener('visibilitychange', updateTimer);
  motion.addEventListener('change', event => { if (event.matches) { paused = true; updatePlayButton(); updateTimer(); } });
  window.addEventListener('pagehide', stopTimer);
  window.addEventListener('pageshow', updateTimer);
  updatePlayButton();
  updateTimer();
})();
