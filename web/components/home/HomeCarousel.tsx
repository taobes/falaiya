'use client';

import {useEffect} from 'react';
import {useTranslations} from 'next-intl';

export function HomeCarousel({locale}: {locale: string}) {
  const t = useTranslations();

  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.banner-carousel');
    if (!root) return;

    const slides = [...root.querySelectorAll<HTMLElement>('.banner-slide')];
    const dots = [...root.querySelectorAll<HTMLElement>('.banner-dot')];
    const playButton = root.querySelector<HTMLButtonElement>('.banner-play');
    const counter = root.querySelector<HTMLElement>('.banner-counter');
    const status = root.querySelector<HTMLElement>('.banner-status');
    const ui = root.querySelector<HTMLElement>('.banner-ui');
    if (!slides.length) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const labels = {start: t('carousel.start'), pause: t('carousel.pause')};
    const rtl = locale === 'ar';
    const controller = new AbortController();
    const {signal} = controller;

    let current = 0;
    let paused = motion.matches;
    let hovered = false;
    let focused = false;
    let timer: number | null = null;

    const stopTimer = () => {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    const updateTimer = () => {
      stopTimer();
      if (!paused && !hovered && !focused && !document.hidden && slides.length > 1) {
        timer = window.setInterval(() => showSlide(current + 1, false), 7000);
      }
    };

    const updatePlayButton = () => {
      if (!playButton) return;
      playButton.setAttribute('aria-label', paused ? labels.start : labels.pause);
      const icon = playButton.querySelector('span');
      if (icon) icon.textContent = paused ? '▶' : 'Ⅱ';
    };

    function showSlide(index: number, announce = true) {
      current = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === current);
        slide.setAttribute('aria-hidden', String(i !== current));
        const dot = dots[i];
        if (!dot) return;
        dot.classList.toggle('is-active', i === current);
        if (i === current) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
      if (counter) counter.textContent = `${current + 1} / ${slides.length}`;
      if (announce && status) status.textContent = slides[current].getAttribute('aria-label') ?? '';
      updateTimer();
    }

    if (ui) ui.hidden = false;
    root.querySelector('.banner-prev')?.addEventListener('click', () => showSlide(current - 1), {signal});
    root.querySelector('.banner-next')?.addEventListener('click', () => showSlide(current + 1), {signal});
    dots.forEach((dot, i) => dot.addEventListener('click', () => showSlide(i), {signal}));
    playButton?.addEventListener(
      'click',
      () => {
        paused = !paused;
        updatePlayButton();
        updateTimer();
      },
      {signal},
    );

    root.addEventListener('mouseenter', () => {
      hovered = true;
      updateTimer();
    }, {signal});
    root.addEventListener('mouseleave', () => {
      hovered = false;
      updateTimer();
    }, {signal});
    root.addEventListener('focusin', () => {
      focused = true;
      updateTimer();
    }, {signal});
    root.addEventListener('focusout', (event) => {
      if (!root.contains(event.relatedTarget as Node | null)) {
        focused = false;
        updateTimer();
      }
    }, {signal});
    root.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showSlide(current + (rtl ? 1 : -1));
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        showSlide(current + (rtl ? -1 : 1));
      }
    }, {signal});

    document.addEventListener('visibilitychange', updateTimer, {signal});
    motion.addEventListener('change', (event) => {
      if (event.matches) {
        paused = true;
        updatePlayButton();
        updateTimer();
      }
    }, {signal});
    window.addEventListener('pagehide', stopTimer, {signal});
    window.addEventListener('pageshow', updateTimer, {signal});

    updatePlayButton();
    updateTimer();

    return () => {
      controller.abort();
      stopTimer();
    };
  }, [locale, t]);

  return null;
}
